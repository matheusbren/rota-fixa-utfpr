# Parecer de Código — Tarefa 1

**Veredito:** APROVADO

Rodada 1. Revisei o `git diff --cached` (14 arquivos) contra o `docs/architecture.md` 1.5.0 e o `.agents/rules/01-angular-strict-rules.md`. Rodei eu mesmo `npm test` (25 arquivos, 287 testes, todos passaram) e `npm run lint` (passou). Os caminhos abaixo partem da raiz do repositório.

**Ressalva, que não é de código:** o `supabase/schema.sql` foi revisado só por leitura. Ele ainda não foi executado, e os dois `environment` já apontam para o Supabase: até o SQL rodar, o app deste commit não tem de onde ler. A leitura não achou erro, mas não substitui as três consultas de conferência do fim do arquivo (`supabase/schema.sql:117-122`).

## Apontamentos (bloqueiam)

Nenhum.

## O que foi conferido

- **Camadas e regras de código:** nenhuma tela mudou (o comando do "Pronto quando" do plano não lista nada). A URL e a chave estão só nos dois `environment`. Não há `any`, e a injeção é por `inject()`.
- **Mapeador:** `toFixedRoute` e `toFixedRouteRow` (`apps/web/src/app/core/data/fixed-routes.service.ts:125-156`) são funções puras ao lado do Service, e o Service continua devolvendo só o modelo. As 13 colunas batem, uma a uma, com o `create table` (`supabase/schema.sql:22-42`).
- **Hora:** `07:30:00` vira `07:30` em `fixed-routes.service.ts:134`. Isso está provado no Service (`fixed-routes.service.spec.ts:207-214`) e nas três telas, que recebem `07:30:00` do servidor de mentira e mostram `07:30`.
- **Cabeçalhos:** `apikey` e `Authorization` saem só do interceptor (`apps/web/src/app/core/http/auth.interceptor.ts:33-37`). `Prefer` e `Accept` saem só do Service (`fixed-routes.service.ts:195` e `:270`). Nenhum Service lê a chave. O `apikey` vai com e sem sessão e nunca para o ViaCEP nem para endereço parecido com o `apiUrl`, e cada caso tem teste.
- **"Não achei":** quem decide é o `code` do corpo, e não o número da resposta (`fixed-routes.service.ts:106`, `:110-121`, `:204-208`). O teste do 400 com `PGRST100` (`fixed-routes.service.spec.ts:292-313`) prova que um 400 qualquer não vira `not-found`. O `catchError` de dentro (`:201`) impede que a falha dos câmpus seja lida como `not-found`.
- **SQL, tipos e `check`:** os limites são os do formulário e da §5.2: bairro de 3 a 60, ponto de encontro de 5 a 120, 1 a 4 vagas, 1 a 5 dias. O `cardinality` recusa a lista vazia. Os 13 câmpus são os do `db.json`, com os mesmos ids.
- **SQL, `grant`:** o `revoke` vem antes do `grant`, então o resultado não depende do padrão do projeto. `campuses` só tem `select`. O visitante tem `select` em `fixed_routes` sem nenhuma regra, e por isso recebe lista vazia, e não erro, como o plano pede.
- **SQL, RLS:** está ligada nas duas tabelas. Nenhuma das cinco regras deixa uma conta ler, alterar, apagar ou publicar em nome de outra. O `with check` do `update` (`supabase/schema.sql:83-86`) impede passar a rota para outra conta.
- **Testes:** conferem o que sai e o que volta na fronteira HTTP, com linhas e modelos escritos à mão, e não montados pelo próprio mapeador. Os predicados de `apps/web/src/app/core/data/testing/fixed-routes-requests.ts` olham os parâmetros pelo nome, e não a URL inteira, então não quebram com a ordem deles.

## Sugestões (não bloqueiam)

1. **Comentário que já contradiz a arquitetura nova** — `fixed-routes.service.ts:231-232` e `:251-253`
   Os dois dizem "até o `errorInterceptor` nascer, é aqui que a falha vira o resultado". A §2.1 deste mesmo diff (`docs/architecture.md:176-179`) diz o contrário: o interceptor não substitui o Service. O plano deixa o acerto para a Tarefa 6, mas a frase já é falsa neste commit, e a Tarefa 3 cria o interceptor antes disso. Quem a ler pode tirar o `catchError`.
2. **"Só este arquivo conhece este formato"** — `fixed-routes.service.ts:67`
   Não é verdade: `core/data/testing/fixed-routes-requests.ts:16-31` declara as mesmas 13 colunas. A cópia do teste é defensável, porque o teste faz o papel do servidor. Vale acertar a frase e dizer no arquivo de apoio que a cópia é de propósito.
3. **"Só ele conhece a chave"** — `docs/architecture.md:156-157` e `auth.interceptor.ts:19`
   `apps/web/src/app/core/auth/supabase.ts:20` também lê `supabasePublishableKey`, para criar o cliente do SDK. O que o código garante é "nenhum Service a escreve". A frase pode dizer só isso.
4. **Três colunas do mapeador sem prova** — `fixed-routes.service.spec.ts:64-78` e `testing/fixed-routes-requests.ts:46-48`
   Em todos os testes, `status` é `active`, e `closed_at` e `suggested_fare_cents` são `null`. Um mapeador que devolvesse esses três valores fixos passaria. Uma linha encerrada, com data e rateio, fecha a lacuna antes de as Tarefas 2 e 5 dependerem do `status`.
5. **`weekdays` aceita mais que o formulário** — `supabase/schema.sql:30-32`
   O banco aceita dia repetido (`{1,1}`) e o 7 (domingo), que o `weekday-picker` não oferece. Não quebra tela nenhuma, porque o pipe conhece o 7. Fica registrado.
6. **`on conflict (id) do nothing` sugere que o arquivo roda duas vezes** — `supabase/schema.sql:109`
   Não roda: o `create table` da linha 15 falha na segunda vez, e a transação desfaz tudo. É seguro, mas o cabeçalho pode dizer que o arquivo roda uma vez só.
7. **`supabase/` não aparece na arquitetura** — `docs/architecture.md:318-329`
   A árvore da §3 não tem a pasta, e nenhum trecho diz que o SQL e a RLS moram em `supabase/schema.sql`, nem que o banco não lê esse arquivo. A Tarefa 6 mexe na §3: vale garantir que isso entre, senão a próxima tabela nasce no painel e a cópia versionada fica para trás.

## Observações fora do escopo deste diff

- **Status da spec:** `specs/8-gerenciar-a-minha-rota/spec.md:3` está com `status: rascunho`, no commit `09d6a7a` e na árvore de trabalho, e o `plan.md` não está versionado. A regra 8 do `utf-rules.md` só deixa implementar com `status: aprovada`, e só o usuário troca esse campo. Não é assunto deste parecer, mas o coordenador precisa saber antes do commit.
- **A arquitetura 1.5.0 descreve o que ainda não existe:** o `errorInterceptor` (§2.1), a rota `/nao-encontrada`, o `**` abrindo a página não encontrada e o resolver (§4). No código, `apps/web/src/app/app.routes.ts:36` ainda leva o `**` para `criar-conta`. Está previsto no plano (Tarefas 2 a 4), e o histórico diz "antes do código". Até lá, o documento e o código divergem nesses pontos.
- **README:** as linhas 31, 60 e 75 ainda mandam rodar o json-server. Depois deste commit, o app não o usa mais. O acerto está na Tarefa 6.
- **O que o dono consegue pela API, sem o app:** reabrir a própria rota encerrada, mudar o `created_at` ou o `id`, e publicar uma rota já encerrada. Não é vazamento entre contas, e a spec deixa "reabrir" para outra história. Como o `update` do plano é um `PUT` da linha inteira, `grant` por coluna não serve. Candidata a Issue quando o histórico existir.
- **`on delete cascade` em `driver_id`** (`supabase/schema.sql:24-25`): apagar a conta apaga as rotas dela. Quando `trips` chegar, isso encosta na RN15 (nada se apaga). Candidata a Issue junto com a US07.
- **Conflito de horário:** continua no app (`TODO #20`, `fixed-routes.service.ts:254-255`), como a spec declara em "Assume que".
