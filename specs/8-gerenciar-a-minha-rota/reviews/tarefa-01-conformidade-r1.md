# Parecer de Conformidade — Tarefa 1

**Veredito:** APROVADO

O veredito vale para o diff. Pelo "Pronto quando" do plano, a tarefa ainda não está pronta: três dos cinco itens não foram conferidos (ver "Pendências que não são do diff").

**Base da revisão:** rodada 1; `git diff --cached` sobre `a2ca9e7` (14 arquivos, os previstos no plano, nenhum a mais); `spec.md` como está no commit `09d6a7a` (`status: rascunho`); seção "Tarefa 1" do `plan.md` (ainda não versionado). Caminhos relativos à raiz do repositório (`/home/matheus/ATVroni/rota-fixa-utfpr`); `core/` e `features/` ficam em `apps/web/src/app/`.

**Testes:** não rodei a suíte. Esta sessão de revisão é somente leitura e não pode executar comando que grave arquivo, e o `npm test` grava cache e artefatos. Usei o resultado conferido pelo coordenador (25 arquivos, 287 testes, lint sem apontamento). O que conferi sozinho, lendo: há 25 arquivos `.spec.ts` no índice (24 na base mais o `campuses.service.spec.ts`); nenhum `skip` nem `only`; os specs das três telas têm os mesmos blocos de teste de antes (7, 29 e 9 `it`, com os mesmos títulos) e as mesmas asserções de texto. Neles só mudaram os endereços, as respostas de mentira e o corpo esperado do `POST`.

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1: os 13 câmpus vêm da tabela `campuses` | atendido | `core/data/campuses.service.ts:22`; `core/data/campuses.service.spec.ts:26`; `supabase/schema.sql:95` (13 linhas, iguais às do `db.json`) |
| CA1: a rota é gravada em `fixed_routes` com a minha conta como motorista | atendido no app | `core/data/fixed-routes.service.ts:256`; `core/data/fixed-routes.service.spec.ts:321`; `features/driver/route-form/route-form.spec.ts:843` |
| CA1: o horário aparece como "07:30", sem os segundos | atendido | `fixed-routes.service.ts:134`; `fixed-routes.service.spec.ts:207`; `features/driver/my-routes/my-routes.spec.ts:53`; `features/search/route-detail/route-detail.spec.ts:35` |
| CA1: as três telas como antes, com os mesmos textos | atendido nos testes; no navegador, não conferido | nenhum `.ts` nem `.html` de tela no diff (o comando do "Pronto quando" não lista nada) |
| CA1: sem json-server (o `apiUrl` é a API do Supabase) | atendido | `apps/web/src/environments/environment.ts:4`; `environment.development.ts:4` |
| CA2: com sessão, `apikey` e `Authorization: Bearer` | atendido | `core/http/auth.interceptor.ts:33`; `core/http/auth.interceptor.spec.ts:78` e `:159` (este pelo `app.config.ts`) |
| CA2: sem sessão, só o `apikey` | atendido | `auth.interceptor.spec.ts:89` e `:147` |
| CA2: o ViaCEP não leva nenhum dos dois | atendido | `auth.interceptor.spec.ts:96` e `:104` |
| CA3 (regra): só o dono lê; o visitante recebe vazio, e não erro | regra escrita; prova na Tarefa 6 | `schema.sql:57` e `:73`; no app, `fixed-routes.service.ts:106` e `route-detail.spec.ts:234` |
| CA4 (regra): só o dono altera e apaga; publicar em nome de outra conta é recusado; `campuses` só leitura | regra escrita; prova na Tarefa 6 | `schema.sql:51-58` e `:66-91` |
| Plano: o banco (duas tabelas, 13 colunas, padrões, restrições do formulário, 5 regras) | escrito como o plano pede; nunca executado | `schema.sql:15-91` |
| Plano: buscas e `POST` no formato do PostgREST; `PGRST116` e `22P02` viram `not-found` | atendido | `fixed-routes.service.ts:191`, `:215` e `:269`; `fixed-routes.service.spec.ts:182`, `:232`, `:279` e `:321` |
| Plano: os quatro trechos do `docs/architecture.md` | atendido | `docs/architecture.md:168` (§2.1), `:491-492` e `:524` (§4), `:649` (§5.2) |
| Plano: "Não mexe em" | atendido | sem `.ts`/`.html` de tela, `app.routes.ts`, `app.spec.ts`, `app.config.ts`, `core/layout/` nem arquivo novo em `core/http/` |

## Apontamentos

Nenhum.

## Pendências que não são do diff

Não são apontamentos para o implementador: são portões que só o dono fecha. Sem eles a tarefa não fecha.

1. **A spec está em `rascunho`.** As regras (`.agents/rules/utf-rules.md` §8) dizem que ela só é implementável com `status: aprovada`, em commit do dono, e o `utf-task`, Passo 0, manda parar sem isso. O código foi escrito antes. O commit da tarefa precisa vir depois do commit de aprovação. Se a spec mudar na aprovação (CA1 a CA4), este parecer deixa de valer para o que mudou.
2. **O `supabase/schema.sql` nunca foi executado.** A leitura não achou erro de sintaxe nem de regra, mas leitura não é execução. Enquanto as tabelas não existirem no projeto, toda busca de dados do app com este diff falha. Falta o 1º item do "Pronto quando" (13 câmpus, duas tabelas com RLS ligada, 5 regras). Se o SQL precisar de ajuste ao rodar, o arquivo muda depois deste parecer e precisa de nova conferência.
3. **O CA1 não foi visto no navegador.** Faltam o 3º e o 4º itens do "Pronto quando": publicar, ver em "Minhas rotas" e abrir a tela sem o `npm run api`; a linha no Table Editor; e a aba Network com `apikey`, `Authorization` e o `POST` respondendo 201. Os testes provam o lado do app contra um servidor de mentira; o CA1 pede o servidor de verdade.

## Sugestões não bloqueantes

1. **Rastro do critério nos testes.** `auth.interceptor.spec.ts` (linhas 76 a 156) e `auth.interceptor.ts:16` citam "US02, CA12", que o CA2 desta spec substitui. Os testes novos dos Services citam só os critérios da US04. Citar também o CA1 e o CA2 da US11 liga o teste ao critério que ele prova hoje.
2. **Decisões do SQL que o plano não escreve.** `schema.sql:25` tem `on delete cascade` no `driver_id`: apagar a conta apaga as rotas dela. As linhas 27 a 36 têm restrições além das listadas no plano (`direction`, `status`, dias de 1 a 7, rateio `>= 0`). Todas são coerentes com o glossário (§5.1); vale o dono saber do `cascade`.
3. **Dois itens que o plano põe na Tarefa 6 já vieram aqui:** o texto do `TODO #20` do conflito (`fixed-routes.service.ts:254`) e o parágrafo do `authInterceptor` na §2.1 do `architecture.md` (`:150`, além dos quatro trechos listados). Estão coerentes com o código. É só registrar, para a Tarefa 6 não procurar o que já mudou.
