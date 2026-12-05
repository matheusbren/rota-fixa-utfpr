# Parecer de Conformidade — Tarefa 2

**Veredito:** APROVADO

O veredito vale para o diff. O que falta para a tarefa fechar está em "Pendências que não são do diff".

**Base da revisão:** rodada 1; `git diff --cached` (7 arquivos, os previstos no plano, nenhum a mais), lidos na versão do índice (`git show :<caminho>`). Ignorei a árvore de trabalho, onde a Tarefa 4 está em andamento. `spec.md` com `status: rascunho`; seção "Tarefa 2" e os contratos "O resolver" e "A página não encontrada e a rota coringa" do `plan.md`. Os caminhos partem de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/`, e as linhas são as da versão do índice.

**Testes:** não rodei a suíte, a pedido do coordenador: a árvore de trabalho está mudando com a Tarefa 4, e o resultado não seria o da Tarefa 2. Usei os números dele: `npm test` com 27 arquivos e 294 testes, e `npm run lint`, os dois passando. O que conferi lendo: há 27 `.spec.ts` no índice (25 no `HEAD` mais os 2 novos); a conta fecha com a Tarefa 1 (287 + 1 do `not-found.spec.ts` + 5 do resolver + 1 a mais no `app.spec.ts` = 294); nenhum `skip` nem `only` nos três specs. A conferência no navegador e o build (abertura de 610,80 kB, abaixo do aviso de 700 kB do `angular.json`) são relato do implementador, que não repeti.

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA14: o endereço desconhecido abre a página não encontrada dentro da casca (cabeçalho, menu e rodapé), tendo entrado ou não | atendido | `app.routes.ts:38-45` (filhas do `AppShell`); `app.spec.ts:94-119` (sem e com sessão; `app-top-bar`, `app-side-nav`, `app-footer`, e a página dentro do `main`, entre o cabeçalho e o rodapé) |
| CA14: o título, a frase e o botão, com os textos da spec | atendido | `core/layout/not-found/not-found.html:1`, `:2` e `:4-8`; `not-found.spec.ts:14-20` (texto exato) |
| CA14: "Voltar ao início" leva à raiz ("Minhas rotas" ou `/entrar`) | atendido, por composição (sugestão 1) | `not-found.html:6` (`routerLink="/"`); `not-found.spec.ts:21`; a raiz: `app.routes.ts:9` e `app.spec.ts:140-153` |
| CA14: o endereço digitado continua na barra | atendido | `app.spec.ts:108`; o `**` abre a página sem redirecionar (`app.routes.ts:42-45`) |
| CA14: o endereço desconhecido não leva mais à tela de criar conta | atendido | saiu o `{ path: '**', redirectTo: 'criar-conta' }`, com o `TODO #5`; o teste do CA1 da US01 ficou só com `/criar-conta` (`app.spec.ts:74-90`) |
| CA12 (prepara): rota que não existe, de outra conta ou encerrada abre a página não encontrada, com o endereço pedido mantido | preparado; fecha na Tarefa 4 | `features/driver/fixed-route.resolver.ts:24-26` e `:32-36`; `fixed-route.resolver.spec.ts:108-129` (três casos; destino `/nao-encontrada` e `browserUrl`) |
| CA12 (prepara): id sem formato de id, como `abc` | preparado | o `findById` já devolve `not-found` para o `22P02` (`core/data/fixed-routes.service.ts:106` e `:206`, Tarefa 1) |
| CA13 (prepara): a busca falha e a pessoa volta para "Minhas rotas" | preparado; fecha na Tarefa 4 | `fixed-route.resolver.ts:29-31`; `fixed-route.resolver.spec.ts:133-137` |
| Plano: o contrato do resolver (assinatura e corpo) | atendido | `fixed-route.resolver.ts:20-39`, igual ao bloco do plano |
| Plano: cinco testes, com o `FixedRoutesService` falso, sem `HttpTestingController`, conferindo o que o resolver devolve | atendido | `fixed-route.resolver.spec.ts:97` (rota minha e ativa, buscada pelo id da URL), `:108-129` (três), `:133` (`failed`); `:63` (`useValue`) |
| Plano: `NotFound` (`app-not-found`) em `core/layout/not-found/`, sem Service | atendido | `core/layout/not-found/not-found.ts:8-13` |
| Plano: as duas rotas, no fim dos filhos da casca, depois do caminho vazio de auth | atendido | `app.routes.ts:29-45` |
| Plano: "Não mexe em", e nada além do pedido | atendido | sem `driver.routes.ts`, `route-form.*`, `core/data/`, `core/http/`, `environments`, `app.config.ts` nem `core/layout/app-shell/` no índice; nenhuma rota usa o resolver |
| Termos do `docs/architecture.md` | atendido | `fixedRouteResolver`, `not-found`, `/nao-encontrada` e `**` como na §4 (`docs/architecture.md:485`, `:491-492` e `:521-527`) |

Os dois casos de abandono que tocam esta tarefa (o link de editar salvo de uma rota que não existe mais, e o link aberto sem internet) viram o CA12 e o CA13: o resolver trata os dois, e a prova na tela é da Tarefa 4.

## Apontamentos

Nenhum.

## Pendências que não são do diff

Não são apontamentos para o implementador.

1. **A spec continua em `rascunho`.** Já está registrado em `reviews/tarefa-01-decisoes-r1.md`: o commit desta tarefa só entra depois do commit de aprovação do dono (`.agents/rules/utf-rules.md` §8). Se o CA12, o CA13 ou o CA14 mudarem na aprovação, este parecer deixa de valer para o que mudou.
2. **O 1º item do "Pronto quando" foi visto no navegador só em parte.** O relato que recebi cobre `/abc` e `/minhas-rotas/abc/xyz` sem sessão, com a página dentro da casca e o endereço mantido. Não cobre o toque em "Voltar ao início" nem a passagem com sessão. Os testes cobrem a passagem com sessão (`app.spec.ts:96`) e o destino do link (`not-found.spec.ts:21`); o toque no botão, não (sugestão 1).

## Sugestões não bloqueantes

1. **Nenhum teste toca em "Voltar ao início".** O CA14 diz aonde o botão leva: "Minhas rotas" para quem entrou, `/entrar` para quem não entrou. A prova hoje é a soma de dois testes: o link aponta para `/`, e a raiz sem sessão leva a `/entrar` (`app.spec.ts:140-153`). A raiz aberta com a sessão já ativa não tem teste direto em nenhum spec. O plano pediu só "aponta para a raiz", e por isso não é apontamento. Um toque no botão no `app.spec.ts`, sem e com sessão, fecharia a frase do critério de ponta a ponta.
2. **Para a Tarefa 4, na prova do CA12.** Depois do `RedirectCommand` com `browserUrl`, o `router.url` passa a ser `/nao-encontrada`, e só a barra do navegador guarda o endereço pedido (conferi no `@angular/router` 22.2.4 instalado: `router.url` serializa a árvore interna, e a barra recebe o `browserUrl`). O teste do "endereço mantido" na rota de editar precisa ler o `Location.path()`. O `router.url`, usado em `app.spec.ts:108`, só serve para o `**`, que não redireciona.
3. **A §3 do `docs/architecture.md` ainda não lista o `not-found` em `core/layout/`** (linhas 379 e 413: `app-shell`, `top-bar`, `side-nav`, `footer`, `offline-page`). A §4 já está certa. O plano põe a §3 na Tarefa 6; é só registrar, para não ficar para trás.
