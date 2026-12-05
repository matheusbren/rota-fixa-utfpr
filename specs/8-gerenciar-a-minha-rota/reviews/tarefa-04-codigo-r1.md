# Parecer de Código — Tarefa 4

**Veredito:** APROVADO

Rodada 1. Revisei o `git diff --cached` (10 arquivos) contra o `docs/architecture.md` 1.5.0 (§2.1, §3 e §4), o `.agents/rules/01-angular-strict-rules.md` e o `docs/design-tokens.md`. Não rodei os testes: uso os números do coordenador (`npm test` com 27 arquivos e 326 testes, e `npm run lint`, os dois passando) e o build relatado pelo implementador (abertura de 611,07 kB, abaixo do aviso de 700 kB). O que digo sobre o roteador vem da leitura do `@angular/router` 22.2.4 instalado, sem execução. A raiz do repositório é `/home/matheus/ATVroni/rota-fixa-utfpr/`; os caminhos de código partem de `apps/web/src/app/`, e os outros, da raiz.

## Apontamentos (bloqueiam)

Nenhum.

## O que foi conferido

- **`update` (`core/data/fixed-routes.service.ts:327-353`):** o `PUT` vai para a tabela com um parâmetro só, `id=eq.<id>` (`:342`), o corpo com as 13 colunas e o `Prefer: return=representation` (`:343`), como o plano pede (`specs/8-gerenciar-a-minha-rota/plan.md:114` e `:138-143`). A conferência do conflito vem antes da gravação e tira a própria rota pelo id (`:335-336`); com conflito, nada é gravado. O `catchError` (`:351`) cobre a busca das ativas e a gravação: o Observable nunca termina em erro, e a tela só recebe `saved`, `conflict` ou `failed` (§2.1). A lista vazia vira `failed` (`:346-348`), com teste. O `supabase/schema.sql:57-58` e `:78-86` dá ao dono o `insert` e o `update` que o `PUT` usa.
- **Mapeadores:** sem duplicação evitável. O `toFixedRouteRow` (`:174-183`) reaproveita o `toNewFixedRouteRow` (`:159-170`), que copia campo a campo, então nada a mais vai junto, e a lista das colunas existe uma vez só no Service. O nome antigo tinha um uso só, já trocado (`:285`). A cópia das 13 colunas no apoio dos testes é de propósito, e os dois comentários dizem isso.
- **Modo de edição (`features/driver/route-form/route-form.ts`):** a rota chega por `input()` (`:120`), ligado pelo roteador à chave do `resolve`; os textos saem de um `computed` (`:123`); um `effect` preenche o formulário reativo com `reset` (`:237-251`); o envio é uma união com `action` (`:80-81`), e o `send` (`:268-272`) só chama o Service. Sem `any`, sem `subscribe()`, sem `HttpClient` e sem nome de coluna na tela. Juntar os campos por cima da rota resolvida (`:298-303`) é o contrato do plano.
- **Rota e guard:** `features/driver/driver.routes.ts:14` é filha de `minhas-rotas`, que tem o `authGuard` no `canActivate` (`app.routes.ts:20-24`), como a §4 pede (`docs/architecture.md:513-516`). O teste sem sessão prova que nenhuma rota é buscada antes de a pessoa entrar (`features/driver/route-form/route-form.spec.ts:1517-1534`).
- **"Minhas rotas":** o `aviso` chega por `input()` com o nome da URL (§4), e o texto nunca vem dela (`features/driver/my-routes/my-routes.ts:26-29`). O `Map` de um item se justifica: a Tarefa 5 traz mais dois avisos (`plan.md:344-348`). O "Editar" é um link de verdade, com as classes do botão secundário do `docs/design-tokens.md:132-139`, só de token, e com o anel de foco.
- **Testes:** passam pelo app inteiro (casca, rotas e `appConfig`), acham os campos pelo rótulo e fazem o papel do servidor. Não dependem de signal, de `effect` nem de nome de método: uma refatoração interna não os quebra. Tirar o filtro da própria rota, uma coluna do corpo, o `Prefer`, a navegação do `saved` ou o bloqueio do botão derruba um teste cada.
- **`whenRequested` (`core/data/testing/fixed-routes-requests.ts:101-116`):** a justificativa procede. Durante a navegação o app não fica estável, e o resolver só termina com a resposta que o teste ainda vai dar. O apoio é usado em dois specs, falha com mensagem clara se a requisição não sair e acusa duas requisições iguais.

## Os três pontos do implementador

- **(a) `/minhas-rotas/nova?route=x`:** sugestão 1.
- **(b) Links "Editar" com o mesmo texto:** sugestão 2.
- **(c) O `update` lê a resposta como lista:** nada a apontar. É o que o plano manda (`plan.md:114`): `Prefer`, sem o `Accept` de objeto. O `PUT` pela chave grava sempre uma linha, então a lista vazia é só defesa, e já vira `failed`, com teste (`core/data/fixed-routes.service.spec.ts`, "devolve a edição que falhou quando a resposta vem sem a linha gravada"). O `close` e o `remove` da Tarefa 5 também vão ler lista (`plan.md:115-116`).

## Sugestões (não bloqueiam)

1. **O `input()` `route` aceita o que vier da URL** — `features/driver/route-form/route-form.ts:120`
   O roteador junta os valores nesta ordem: consulta, caminho e dados do `resolve` (`node_modules/@angular/router/fesm2022/_router-chunk.mjs:1699-1703`). Na rota de editar o resolver ganha, e `?route=x` não muda nada. Em `/minhas-rotas/nova?route=x`, o tipo diz `FixedRoute` e o valor é o texto `x`: a tela vira "Editar rota" em branco, e salvar busca as rotas de `driver_id=eq.undefined`, o banco recusa (400) e a tela mostra uma falha que nunca vai passar. Nada é gravado, e só chega ali quem escreve o endereço à mão: por isso não bloqueia. É o único `input()` alimentado pela URL sem defesa: o `publicada` tem `transform` (`features/search/route-detail/route-detail.ts:32`), e o `aviso` tem a busca no `Map`, com teste. Um `transform` que só deixa passar objeto, com um teste, fecha o caso.
2. **Todos os links "Editar" têm o mesmo nome** — `features/driver/my-routes/my-routes.html:36-40`
   Não é violação: o link está no mesmo item de lista do cartão, que diz qual é a rota. O prejuízo é para quem usa a lista de links do leitor de tela, que ouve "Editar" repetido. Um texto escondido dentro do link (`sr-only`, "a rota de <bairro>") resolve e mantém "Editar" no começo do nome. Um `aria-label` trocaria o nome inteiro.
3. **A regra dos espaços das pontas está em dois lugares** — `core/data/fixed-routes.service.ts:285-289` e `:328-332`
   O `publish` e o `update` repetem o mesmo `trim` do bairro e do ponto de encontro. Cada um tem o seu teste, então hoje nada escapa. Mas quem mudar a regra num lado não é avisado do outro. Dentro do `toNewFixedRouteRow` (`:159`), por onde os dois passam, ela ficaria num lugar só.
4. **O comentário promete um caso que nenhum teste prova** — `features/driver/route-form/route-form.ts:233-236`
   "Dois endereços de editar seguidos" não tem teste. Nesse caso, o aviso de falha ou de conflito da rota anterior continuaria na tela, porque o `submissionResult` (`:201-206`) não é limpo. Hoje nenhum link leva de uma tela de editar a outra. Ou entra um teste, ou o comentário fala só do que a tela garante.
5. **O `whenRequested` é genérico e mora no arquivo das rotas** — `core/data/testing/fixed-routes-requests.ts:101-116`
   Ele não sabe nada de `fixed_routes`, e as 20 voltas não têm explicação. Quando um terceiro spec precisar dele, vale um arquivo próprio e um nome para o limite.

## Observações fora do escopo deste diff

- **O menu perde a marca de página atual depois de salvar.** O `core/layout/side-nav/side-nav.html:9` usa `{ exact: true }`, que no roteador 22.2.4 compara também os parâmetros de consulta (`_router-chunk.mjs:174-179`). Em `/minhas-rotas?aviso=rota-salva`, o item "Minhas rotas" fica sem `aria-current="page"` e sem o destaque. O mesmo já acontece em `/entrar?voltar=…`, e a Tarefa 5 traz mais dois avisos. A causa está fora do diff, e a Tarefa 4 não pode mexer em `core/layout/` (`plan.md:495-496`). Li, não executei: vale conferir no navegador. Destino sugerido: Tarefa 6 ou Issue de manutenção (ignorar a consulta nas opções do `side-nav`, com um caso no `side-nav.spec.ts`).
- **Os comentários já falam do `errorInterceptor`, que ainda não está na branch.** `core/data/fixed-routes.service.ts:258-260`, `:279-281` e `:321-323` dizem que ele avisa a causa, e `core/http/` só tem o `auth.interceptor.ts`. A troca foi pedida pelo plano (`plan.md:473-475`) e passa a ser verdade com a Tarefa 3. Conferir na Tarefa 6.
- **O `PUT` devolve o `status` e o `closed_at` lidos quando a tela abriu.** Com a Tarefa 5, encerrar a rota numa aba e salvar a edição dela em outra reabre a rota. É da mesma família do risco aceito na spec ("Fora de escopo"), mas a spec só fala da rota excluída. Decisão do Matheus, para a Tarefa 5.
- **Status da spec:** `specs/8-gerenciar-a-minha-rota/spec.md:3` continua `status: rascunho`. A pendência já está registrada em `specs/8-gerenciar-a-minha-rota/reviews/tarefa-02-decisoes-r1.md`.

### Critical Files for Implementation

- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/my-routes/my-routes.html
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/data/fixed-routes.service.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/side-nav/side-nav.html
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/data/testing/fixed-routes-requests.ts
