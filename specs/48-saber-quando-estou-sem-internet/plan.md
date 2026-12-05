# Plano — Issue #48

## Decisões técnicas

### Como o trabalho se divide

- **Uma branch e um PR:** `feature/48-saber-quando-estou-sem-internet`, que parte da `develop`.
- **Quem faz:** Matheus, tarefas 1, 3, 4, 5 e 6; Guilherme, tarefa 2.
- **Ordem:** a Tarefa 1 vem antes de todas, porque cria o serviço e a frase que as outras usam.
  Depois dela, as Tarefas 2, 3 e 4 não mexem nos mesmos arquivos e podem andar em paralelo. A
  Tarefa 5 fecha, no build de produção. A Tarefa 6 nasceu da rodada 1 da Tarefa 5 e vem antes
  da rodada 2 dela.

```text
Matheus:    Tarefa 1 → Tarefa 3 → Tarefa 4 → Tarefa 5 (rodada 1) → Tarefa 6 → Tarefa 5 (rodada 2)
Guilherme:            Tarefa 2 (depois da Tarefa 1 estar na branch)
```

- Antes de começar e antes de enviar, cada um faz `git pull` na branch.
- Os caminhos sem pasta na frente ficam em `apps/web/src/app/`.

### Como o app sabe que está sem internet

- **Quem conta é o navegador:** `navigator.onLine` no começo, e os eventos `online` e
  `offline` da janela depois. Não há pedido de teste ao servidor (fora de escopo na spec).
- **`ConnectivityService`** em `core/http/connectivity.service.ts`, `providedIn: 'root'`. Ele
  expõe um signal somente leitura, `online`, que começa com `navigator.onLine` e muda com os
  dois eventos. A janela vem de `inject(DOCUMENT).defaultView`; os ouvintes saem no
  `DestroyRef` do injetor raiz.
- **Nos testes**, a queda e a volta são simuladas com `window.dispatchEvent(new Event('offline'))`
  e `new Event('online')`. O valor inicial é simulado trocando o getter de `navigator.onLine`
  (`vi.spyOn(navigator, 'onLine', 'get')`) antes de criar o serviço. Nenhum teste derruba a
  rede de verdade.

### O aviso e a frase

- **O aviso** é o `offline-banner`, em `shared/ui/offline-banner/`, o nome que o
  `architecture.md` §4 já reserva. Ele não recebe nada: só mostra o texto do CA1. Quem decide
  se ele aparece é a casca (`AppShell`), lendo o `online` do serviço, e ele fica entre a barra
  do app e a faixa de erro.
- **A frase dos botões** ("Sem internet: este botão volta quando a conexão voltar.") mora numa
  constante só, `OFFLINE_ACTION_HINT`, exportada pelo mesmo arquivo do `offline-banner`. As
  telas usam a constante num `<p>` com `id` próprio, e o botão aponta para ele com
  `aria-describedby`. Assim a frase não é copiada em cada tela.
- **O botão desligado** soma o `!online()` ao `[disabled]` que já existe, sem trocar a regra
  antiga: `[disabled]="form.invalid || submitting() || !online()"`. Isso cumpre a segunda
  metade do CA7.
- **CA8:** a casca não mostra a frase `offline` da faixa de erro enquanto o `online()` for
  falso. As outras frases da faixa não mudam.
- **CA9** não pede código: o `ngsw-config.json` já guarda o `index.html`, os `.js` e o `.css`
  (`installMode: prefetch`). A Tarefa 5 confere isso no build de produção.

### O que a conferência no build de produção achou (05/12)

Seção acrescentada depois da rodada 1 da Tarefa 5, pelo agente, com a permissão que o Matheus
deu em 05/12 ("Voce tem permissao pra fazer tudo nessa sessao"). O Matheus pode desfazer. A
conferência com o service worker mostrou dois casos que os testes não veem, e a frase "CA9 não
pede código" deixou de valer para quem já entrou. Os dois entram na Tarefa 6, que vem antes da
rodada 2 da Tarefa 5.

- **Token vencido (CA9).** O token de acesso vale uma hora. Sem internet, o SDK do Supabase
  tenta renovar o token vencido por cerca de 25 s antes de anunciar a sessão guardada. Os guards
  e o `authInterceptor` esperam esse anúncio (`whenReady()`), e nesse tempo a tela fica em
  branco (medido: 25,5 s). Decisão: o `fetch` que o SDK usa passa a avisar quando um pedido dele
  não sai. Se isso acontece com o navegador sem conexão e a sessão ainda não foi lida, os guards
  e o `authInterceptor` param de esperar e decidem sem sessão: a pessoa vê "Entrar", com o aviso
  do CA1. A sessão guardada não é apagada: quando a conexão volta, o SDK a renova sozinho. A
  entrada (`signIn`) continua esperando a leitura de verdade. Com o navegador dizendo que há
  conexão, nada muda (fora de escopo na spec).
- **Resposta 504 do service worker (CA8).** No build de produção, o pedido que não sai por falta
  de rede chega ao app como uma resposta 504, inventada pelo service worker do Angular, e não
  como falha sem resposta (status 0). O `errorInterceptor` a contava como servidor fora do ar, e
  a faixa "O servidor não respondeu" aparecia junto do aviso do CA1. Decisão: com o navegador
  sem conexão, o 504 conta como `offline`, a causa que a casca já esconde atrás do aviso.

## Tarefas

- [x] **Tarefa 1 — Mostrar o aviso de sem internet na casca**
  - Cobre: CA1, CA2, CA3 e CA8
  - Teste primeiro: `connectivity.service.spec.ts` prova que o `online` começa com o valor do
    `navigator.onLine` (CA2) e muda com os eventos `offline` e `online` (CA1, CA3).
    `app-shell.spec.ts` ganha três casos: o evento `offline` faz aparecer o texto do CA1 com
    `role="status"`; o evento `online` o tira; e, sem internet, a falha `offline` da faixa de
    erro não aparece junto (CA8), enquanto a falha `server` continua aparecendo. Os testes
    falham porque o serviço e o aviso ainda não existem.
  - Arquivos previstos: `core/http/connectivity.service.ts` e `.spec.ts`,
    `shared/ui/offline-banner/offline-banner.ts` (com o `OFFLINE_ACTION_HINT`),
    `core/layout/app-shell/app-shell.ts`, `.html` e `.spec.ts`.
  - Não mexe em: nenhuma tela de `features/`.

- [x] **Tarefa 2 — Desligar os botões das telas de conta** (Guilherme)
  - Cobre: CA4 e CA7 (telas de conta)
  - Teste primeiro: em `sign-in.spec.ts`, `sign-up.spec.ts` e `resend-verification.spec.ts`,
    com o formulário válido e preenchido, o evento `offline` deixa o botão desligado, mostra o
    `OFFLINE_ACTION_HINT` ligado por `aria-describedby`, e os campos continuam com o que foi
    digitado; o evento `online` religa o botão e tira a frase. Falham porque as telas ainda não
    leem o `ConnectivityService`.
  - Arquivos previstos: `features/auth/sign-in/`, `features/auth/sign-up/` e
    `features/auth/resend-verification/` (`.ts`, `.html` e `.spec.ts` de cada).
  - Não mexe em: `core/`, `shared/` e `features/driver/`.

- [x] **Tarefa 3 — Desligar os botões do formulário da rota**
  - Cobre: CA5 e CA7 (formulário da rota)
  - Teste primeiro: em `route-form.spec.ts`, no modo publicar e no modo editar, o evento
    `offline` desliga o botão de enviar, "Encerrar rota", "Excluir rota" e, com a janela
    aberta, o botão de confirmar, cada um com a frase; os campos não mudam; o evento `online`
    religa os botões, e um formulário inválido continua com o enviar desligado. Falham porque
    o formulário ainda não lê o `ConnectivityService`.
  - Arquivos previstos: `features/driver/route-form/route-form.ts`, `.html` e `.spec.ts`.
  - Não mexe em: `features/auth/`.

- [x] **Tarefa 4 — Desligar o "Tentar de novo"**
  - Cobre: CA6 e CA7 (listas)
  - Teste primeiro: em `my-routes.spec.ts` e `route-detail.spec.ts`, com a busca falhando, o
    evento `offline` desliga "Tentar de novo" e mostra a frase; o evento `online` religa. Falham
    porque as duas telas ainda não leem o `ConnectivityService`.
  - Arquivos previstos: `features/driver/my-routes/` e `features/search/route-detail/`
    (`.ts`, `.html` e `.spec.ts` de cada).
  - Não mexe em: `features/auth/` e `features/driver/route-form/`.

- [ ] **Tarefa 5 — Conferir o app sem internet no build de produção**
  - Cobre: CA9
  - Teste primeiro: o CA9 não tem teste automatizado, porque o service worker não roda nos
    testes nem no `ng serve`. A prova é a conferência registrada em
    `specs/48-saber-quando-estou-sem-internet/conferencia.md`: build de produção servido na
    máquina, uma abertura com internet, depois a rede desligada nas ferramentas do navegador
    (Network → Offline) e a página recarregada. Esperado: a casca abre com o aviso do CA1, e um
    botão da Tarefa 3 aparece desligado. Depois da publicação, o mesmo no celular, com o print
    da Atividade 16.
  - Arquivos previstos: `specs/48-saber-quando-estou-sem-internet/conferencia.md`. Se a
    conferência mostrar que falta algo no `ngsw-config.json`, a mudança entra aqui, com a
    explicação no mesmo arquivo.

- [x] **Tarefa 6 — Consertar o que a conferência achou: o token vencido e a resposta 504**
  - Cobre: CA9 (quem já entrou, com o token vencido) e CA8 (no build de produção)
  - Teste primeiro:
    - `supabase.spec.ts`: o `fetch` que o SDK recebe repassa a resposta sem avisar nada e, quando
      o pedido não sai, avisa e repassa o mesmo erro.
    - `auth.service.spec.ts`: com a leitura da sessão parada, o navegador sem conexão e um pedido
      do SDK que não saiu, a espera dos guards termina, sem sessão, e a espera da entrada
      (`whenReady()`) continua; com o navegador dizendo que há conexão, a espera dos guards não
      termina; quando o SDK anuncia a sessão depois, ela vale.
    - `auth.guards.spec.ts`: nesse mesmo caso, o `authGuard` leva a `/entrar` com o caminho de
      volta e o `guestGuard` deixa passar, sem esperar o SDK.
    - `auth.interceptor.spec.ts`: nesse mesmo caso, a requisição sai sem o token, em vez de ficar
      parada.
    - `error.interceptor.spec.ts`: sem conexão, a resposta 504 acende a causa `offline`; com
      conexão, continua `server`.
    - Falham porque o `fetch` do SDK ainda não avisa nada, a espera dos guards ainda é a da
      leitura da sessão, e o 504 ainda conta sempre como `server`.
  - Arquivos previstos: `core/auth/supabase.ts` e `supabase.spec.ts`,
    `core/auth/testing/fake-supabase.ts`, `core/auth/auth.service.ts`, `core/auth/auth.guards.ts`,
    `core/http/auth.interceptor.ts`, `core/http/error.interceptor.ts` e os `.spec.ts` de cada.
  - Não mexe em: `features/`, `shared/` e a casca.

## Critérios sem tarefa

-
