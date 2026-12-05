-- Rota Fixa UTFPR: as tabelas, as regras por linha (RLS) e os 13 câmpus no Supabase.
--
-- O banco não lê este arquivo: ele é a cópia versionada do que foi colado no painel
-- (SQL Editor → New query → colar o bloco inteiro → Run). O `begin` e o `commit` fazem tudo
-- valer junto: se uma linha der erro, nada fica pela metade.
--
-- Roda uma vez só, no projeto novo: numa segunda vez, o `create table` e o `create policy` dão
-- erro porque já existem, e nada muda. O `on conflict (id) do nothing` dos câmpus não quer dizer
-- que o arquivo roda de novo.
--
-- Os nomes são os do docs/architecture.md §5.1 e §5.2: tabela e coluna em snake_case. O app
-- traduz para o camelCase do modelo só no mapeador de cada Service (§2.1).

begin;

-- ───────────────────────── 1. Tabelas ─────────────────────────

-- Os câmpus da UTFPR. Tabela de referência: o app só lê.
create table public.campuses (
  id   text primary key,
  name text not null,
  city text not null
);

-- As rotas fixas. Cada linha é de um motorista (driver_id), que é uma conta do Supabase Auth.
create table public.fixed_routes (
  id                   uuid primary key default gen_random_uuid(),
  driver_id            uuid not null default auth.uid()
                         references auth.users (id) on delete cascade,
  campus_id            text not null references public.campuses (id),
  direction            text not null check (direction in ('to_campus', 'from_campus')),
  neighborhood         text not null check (char_length(btrim(neighborhood)) between 3 and 60),
  meeting_point        text not null check (char_length(btrim(meeting_point)) between 5 and 120),
  weekdays             smallint[] not null
                         check (cardinality(weekdays) between 1 and 5
                                and weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  departure_time       time not null,
  seats                smallint not null check (seats between 1 and 4),
  suggested_fare_cents integer check (suggested_fare_cents >= 0),
  status               text not null default 'active' check (status in ('active', 'closed')),
  closed_at            timestamptz,
  created_at           timestamptz not null default now(),
  -- Rota encerrada tem a data do encerramento; rota ativa não tem.
  constraint fixed_routes_closed_has_date
    check ((status = 'closed') = (closed_at is not null))
);

-- "Minhas rotas" e as regras por linha filtram pelo motorista.
create index fixed_routes_driver_id_idx on public.fixed_routes (driver_id);

-- ───────────────── 2. Quem alcança cada tabela (grant) ─────────────────

-- Primeiro tira tudo, depois dá só o necessário. Assim o resultado é o mesmo, qualquer que
-- seja o padrão do projeto para tabela nova.
revoke all on table public.campuses, public.fixed_routes from anon, authenticated;

grant select on table public.campuses to anon, authenticated;

-- O visitante (anon) pode consultar fixed_routes, mas nenhuma regra abaixo o deixa ver linha
-- alguma: ele recebe lista vazia, e o app mostra a página não encontrada em vez de erro.
grant select on table public.fixed_routes to anon, authenticated;
grant insert, update, delete on table public.fixed_routes to authenticated;

-- ───────────────── 3. Regras por linha (RLS) ─────────────────

alter table public.campuses     enable row level security;
alter table public.fixed_routes enable row level security;

-- Câmpus: qualquer pessoa lê. Ninguém grava pela API (não há regra de escrita).
create policy campuses_select_all on public.campuses
  for select to anon, authenticated
  using (true);

-- Rotas: só o motorista dono lê as suas. A linha traz o ponto de encontro, que o PRD (RN17) só
-- mostra ao motorista e a quem tem vaga. `(select auth.uid())`, e não `auth.uid()` puro: o
-- Postgres calcula a conta uma vez por consulta, e não uma vez por linha.
create policy fixed_routes_select_own on public.fixed_routes
  for select to authenticated
  using ((select auth.uid()) = driver_id);

-- Rotas: só dá para publicar em nome da própria conta.
create policy fixed_routes_insert_own on public.fixed_routes
  for insert to authenticated
  with check ((select auth.uid()) = driver_id);

-- Rotas: só o dono altera, e a rota alterada continua sendo dele.
create policy fixed_routes_update_own on public.fixed_routes
  for update to authenticated
  using ((select auth.uid()) = driver_id)
  with check ((select auth.uid()) = driver_id);

-- Rotas: só o dono apaga.
create policy fixed_routes_delete_own on public.fixed_routes
  for delete to authenticated
  using ((select auth.uid()) = driver_id);

-- ──────────── 4. Os 13 câmpus (os mesmos do db.json do MVP) ────────────

insert into public.campuses (id, name, city) values
  ('apucarana',         'Apucarana',         'Apucarana'),
  ('campo-mourao',      'Campo Mourão',      'Campo Mourão'),
  ('cornelio-procopio', 'Cornélio Procópio', 'Cornélio Procópio'),
  ('curitiba',          'Curitiba',          'Curitiba'),
  ('dois-vizinhos',     'Dois Vizinhos',     'Dois Vizinhos'),
  ('francisco-beltrao', 'Francisco Beltrão', 'Francisco Beltrão'),
  ('guarapuava',        'Guarapuava',        'Guarapuava'),
  ('londrina',          'Londrina',          'Londrina'),
  ('medianeira',        'Medianeira',        'Medianeira'),
  ('pato-branco',       'Pato Branco',       'Pato Branco'),
  ('ponta-grossa',      'Ponta Grossa',      'Ponta Grossa'),
  ('santa-helena',      'Santa Helena',      'Santa Helena'),
  ('toledo',            'Toledo',            'Toledo')
on conflict (id) do nothing;

commit;

-- ───────────────── Conferência (numa segunda consulta) ─────────────────
--
-- Três resultados esperados: 13 câmpus; as duas tabelas com `rowsecurity = true`; cinco regras.
--
-- select count(*) as campuses from public.campuses;
--
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;
--
-- select tablename, policyname, cmd, roles from pg_policies
-- where schemaname = 'public' order by tablename, policyname;
--
-- Se o app responder "tabela não encontrada" (404, código PGRST205) logo depois de criar as
-- tabelas, rode `notify pgrst, 'reload schema';` no SQL Editor: é o aviso para a API reler o
-- banco.
