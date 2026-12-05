# Plano — Issue #48

## Decisões técnicas

### Como o trabalho se divide

- **Uma branch e um PR:** `feature/48-saber-quando-estou-sem-internet`, que parte da `develop`.
- **Quem faz:** Matheus, tarefas 1, 3, 4 e 5; Guilherme, tarefa 2.
- **Ordem:** a Tarefa 1 vem antes de todas, porque cria o serviço e a frase que as outras usam.
  Depois dela, as Tarefas 2, 3 e 4 não mexem nos mesmos arquivos e podem andar em paralelo. A
  Tarefa 5 fecha, no build de produção.

```text
Matheus:    Tarefa 1 → Tarefa 3 → Tarefa 4 → Tarefa 5 (precisa de todas)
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

## Critérios sem tarefa

-
