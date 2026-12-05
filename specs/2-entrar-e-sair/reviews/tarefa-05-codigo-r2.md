# Parecer de Código — Tarefa 5

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

**Aviso sobre esta revisão:** criei um arquivo sem querer. Rodei `npx vitest --version` em `apps/web` para conferir a versão. O Vitest rodou fora do `ng test` e gravou `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/.vitest/json/output.json`, com as 21 suítes falhando, porque fora do `ng test` ele não consegue rodar os specs do Angular. O arquivo não está no `.gitignore` e aparece como não rastreado no `git status`. Ele não faz parte da tarefa e não deve entrar no commit. Não o apaguei porque este despacho proíbe remover arquivos. Quem fecha a tarefa precisa tirar a pasta `apps/web/.vitest/`. Fora isso, não mudei nenhum arquivo nem o índice.

O que conferi:
- **Diff:** li o `git diff 9b1d83a` inteiro.
  - São 12 arquivos de código, todos no índice. O `git diff` sem argumento só mostra o `plan.md`, que é o registro de escopo.
  - Os 12 são os "Arquivos previstos" da Tarefa 5 mais os três acrescentados pelo Matheus em 01/12. Nenhum arquivo está fora do que o plano permite.
- **A correção da rodada 2 segue o que o Matheus mandou em `tarefa-05-decisoes-r1.md`:**
  - O `beforeEach` de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/my-routes/my-routes.spec.ts:115-127` abre em `/minhas-rotas` e não passa mais pela tela de publicar.
  - Os 9 casos que não testam o menu respondem à própria abertura, cada um do seu jeito: lista vazia, duas rotas ou falha.
  - Só o caso "abre pelo menu e mostra 'Carregando as suas rotas…'" (`:208-228`) faz o desvio. Ele responde à abertura, vai a "Publicar uma rota fixa", responde à busca de câmpus do `RouteForm` e confere que a URL é `/minhas-rotas/nova` antes do toque no menu.
  - Quando a US03 mudar o que a tela de publicar busca ao abrir, só esse caso é atingido. Esse é o resto que a triagem aceitou. Com sessão, o menu não tem outra tela para onde ir sem buscar dados: o "Criar conta" leva a `/minhas-rotas` pelo `guestGuard`.
  - Os comentários do `beforeEach` (`:112-114`) e do caso (`:203-207`) explicam o desvio. Nenhuma função auxiliar ficou sem uso.
- **`npm test`:** 21 arquivos e 237 testes, todos passando. São os mesmos números da rodada 1: a correção só mudou a forma de abrir a tela, sem tirar nem pôr caso.
- **`npx ng lint`:** "All files pass linting.".
- **`npx ng build`:** passa. O pacote inicial tem 606,12 kB, abaixo do novo aviso de 700 kB; o erro continua em 1 MB.
- **`prettier --check`** (só confere, não altera): nada a corrigir nos 12 arquivos.
- **O resto do diff, conferido contra o `architecture.md`:**
  - `authGuard` e `guestGuard` são funções `CanActivateFn` em `core/auth/`, nunca classes (§3 e §4). Fazem o `inject()` antes do `await auth.whenReady()` e não importam o SDK (§2.1).
  - O `auth.routes.ts`, que é de feature, importa de `core/`, o que a §3 permite.
  - O `voltar` chega por `input()` com o `withComponentInputBinding()` e tem o mesmo nome do parâmetro da URL (§4).
  - O `signIn` espera o `whenReady()` (`from` + `switchMap`) e continua transformando qualquer erro em `failed`, que a tela mostra. Nenhuma falha some em silêncio.
- **Sugestões da rodada 1 que já têm destino não voltam aqui:** o `canActivateChild` (Tarefa 8), a constante da tela de quem entrou, o `voltar` que chega como lista e o comentário "Do toque até 'Minhas rotas' abrir" (Tarefa 6), e as funções auxiliares copiadas entre specs (Issue de manutenção).

## Sugestões (não bloqueiam)

- **O `route-form.spec.ts` ficou com o mesmo acoplamento que a rodada 1 tirou do `my-routes.spec.ts`, no sentido contrário** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.spec.ts:145-169`.
  - O `openApp` roda no `beforeEach` dos 29 casos do arquivo e também no `closeTabAndReopen`. Ele abre em `/minhas-rotas` e responde à busca da lista antes de cada caso (`answerMyRoutesList`: as rotas ativas e, depois, os câmpus).
  - Assim, o spec do formulário passa a fixar o que a tela vizinha pede à rede quando abre.
  - Só dois casos precisam partir de outra tela:
    - "abre pelo menu com os oito campos…" (`:375`);
    - o CA17 "pelo menu" (`:389-411`).

    Os outros poderiam abrir direto em `/minhas-rotas/nova` e tratar essa abertura como a abertura da tela. É o mesmo desenho que o Matheus escolheu para o `my-routes.spec.ts`.
  - Prejuízo: se "Minhas rotas" passar a buscar outra coisa ao abrir, ou mudar a ordem das buscas, os casos do formulário quebram sem nenhuma mudança no formulário.
  - Fica como sugestão porque não achei nenhuma mudança marcada no que a lista busca ao abrir: o `my-routes.ts` não tem `TODO`. O apontamento da rodada 1 tinha o `TODO #3` da US03 (`route-form.ts:198-199`).
  - O trecho já estava no diff da rodada 1. Registro agora porque a correção do `my-routes.spec.ts` deixou a diferença entre os dois specs à vista.

## Observações fora do escopo deste diff

- Duas candidatas a Issue de manutenção que já têm destino ficaram maiores:
  - O `answerMyRoutesList` do `route-form.spec.ts` repete o `answerWithRoutes([])` do `my-routes.spec.ts`. Soma no item 5 de `tarefa-03-decisoes-r1.md` (funções de teste compartilhadas).
  - O `answerMyRoutesList` confere a busca da lista pela URL inteira (`ACTIVE_ROUTES_URL`). Soma na observação de `tarefa-02-decisoes-r1.md` sobre conferir pela URL inteira ou parâmetro por parâmetro.
- O `docs/architecture.md` §6 ainda diz:
  - na linha de `/criar-conta`: "o `guestGuard` chega com a US02";
  - na linha de `/minhas-rotas`: "o `authGuard` chega com a US02, `TODO #2`".

  Essas linhas vão para o commit de documentação do fechamento, junto com a §4 (`/agenda`) e o motivo do aviso de 700 kB que o `plan.md` já registra.
