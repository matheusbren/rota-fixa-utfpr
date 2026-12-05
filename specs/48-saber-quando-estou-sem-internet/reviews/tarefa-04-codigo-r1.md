# Parecer de Código — Tarefa 4

**Veredito:** APROVADO

Base do julgamento (rodada 1): `git diff a65add5b415500b371d92f9fb64dbab11026c0aa`, com 6 arquivos (+226 −19), todos nas duas pastas previstas:
- `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/my-routes/` (`my-routes.ts`, `my-routes.html` e `my-routes.spec.ts`)
- `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/search/route-detail/` (`route-detail.ts`, `route-detail.html` e `route-detail.spec.ts`)

As referências `arquivo:linha` abaixo são dessas pastas. Nada em `features/auth/` nem em `features/driver/route-form/`, como pede o "Não mexe em". O trabalho está todo no índice, sem diferença solta na pasta de trabalho e sem arquivo fora do Git.

Verificação:
- **Testes:** `CI=1 npm test -- --watch=false` passou, com 31 arquivos e 439 testes. São 3 a mais que os 436 do parecer da Tarefa 3, rodada 2: 1 em `my-routes.spec.ts` e 2 em `route-detail.spec.ts`.
- **Lint:** `npm run lint` devolveu no meu terminal só "JSON parse failed", o ruído do filtro de terminal já registrado em `tarefa-01-decisoes-r1.md`. Rodei o mesmo alvo direto (`ng lint` em `apps/web`): "All files pass linting.", com saída 0.
- **Formatação:** `prettier --check` nos seis arquivos passou, e `git diff --check` não acusou nada.

## Apontamentos (bloqueiam)

Nenhum.

O que conferi contra o `docs/architecture.md` e o `.agents/rules/01-angular-strict-rules.md`:
- **Regra de dependência (§3):** as duas telas importam `ConnectivityService` de `core/http/` (`my-routes.ts:7` e `route-detail.ts:20`) e `OFFLINE_ACTION_HINT` de `shared/ui/offline-banner/` (`my-routes.ts:10` e `route-detail.ts:23`). É feature para core e feature para shared. Nenhuma feature importa outra.
- **Estado da conexão (§2.1, US20):** o diff faz o que o parágrafo descreve, ponto por ponto.
  - A tela só lê o signal somente leitura `online`, com `inject()` em inicializador de campo (`my-routes.ts:65` e `route-detail.ts:87`), sem alterá-lo.
  - O `!online()` soma à regra que o botão já tinha: `searching || !online()` em `route-detail.html:86`. Em `my-routes.html:23` o botão não tinha regra, e fica só `!online()`.
  - A frase vem da constante única, num `<p>` com `id` próprio terminado em `-offline-hint` (`my-routes.html:30` e `route-detail.html:98`), e o botão aponta para ele com `aria-describedby` (`my-routes.html:24` e `route-detail.html:87`).
  - O `<p>` fica fora de região viva: é irmão do aviso `role="alert"`, não filho dele, e nem o host das telas nem o `<main>` da casca têm `role` ou `aria-live`.
  - Os dois `id`s novos não se repetem no app. Os onze parágrafos da frase aparecem numa busca só por `offline-hint`.
- **Camada (§2.1):** nenhum acesso direto a `HttpClient` e nenhum `subscribe()` manual. A busca de "Minhas rotas" continua no `toSignal` que já existia, e a da tela da rota continua no resolver.
- **Sintaxe (§2):** `@if`, `inject()` e signals. Não há `*ngIf`, injeção por construtor, `BehaviorSubject`, decorator de `@Input()`/`@Output()` nem `any`.
- **Botão e estilo (§3, "Botão não vira componente", e `design-tokens.md`, estado "desabilitado"):**
  - O "Tentar de novo" de "Minhas rotas" ganhou `disabled:bg-disabled disabled:text-text-disabled` (`my-routes.html:22`), igual ao da tela da rota.
  - O motivo aparece em texto perto do botão, com `text-caption text-text-muted`.
  - O `<div class="flex flex-col gap-3">` novo (`my-routes.html:19` e `route-detail.html:82`) tem razão de existir: o host das duas telas separa os filhos com `gap-6`, e sem o `div` a frase ficaria a 24 px do botão. Com ele fica a 12 px, o passo `3` da escala. Com internet o `div` só tem o botão, e o desenho é o de antes.
  - Não há valor solto, `style` nem CSS novo.
- **Duplicação e abstração:** a frase não foi copiada, e nenhuma abstração nova nasceu. O bloco do `<p>` repetido por tela é o padrão que a §2.1 declara.
- **Segredos e erros:** não há segredo nem URL no diff, e nenhuma falha é engolida. O aviso `role="alert"` da falha continua na tela enquanto o botão está desligado.
- **Comentários:** os dois comentários novos dos templates (`my-routes.html:17-18` e `route-detail.html:80-81`) e os dois das classes dizem o que o código faz. Os comentários antigos do `retrying` (`route-detail.ts:73-78`) continuam verdadeiros.
- **Testes (`my-routes.spec.ts:466-533` e `route-detail.spec.ts:463-563`):**
  - Observam o DOM público: o `disabled`, o texto do botão, a descrição resolvida pelo `aria-describedby` e a região viva em volta da frase.
  - Observam a fronteira HTTP: `expectNone` depois do toque no botão desligado e, no caso da busca em andamento, `pending.cancelled` e a resposta do único pedido.
  - Nenhum teste cita um `id` nem uma classe, então renomear `id` não quebra nada. O `id` errado no `aria-describedby` quebra, porque a descrição viria vazia.
  - A frase escrita por extenso (`my-routes.spec.ts:470` e `route-detail.spec.ts:467`) segue a convenção dos dois arquivos, que guardam os textos como estão na spec (`LOADING`, `LOAD_FAILED`).
  - O teste do "sem a frase" usa `.not.toContain(OFFLINE_HINT)` e confere que o parágrafo sumiu, como a triagem da Tarefa 2 decidiu.
  - O `networkEvent` síncrono de `route-detail.spec.ts:475-478` está explicado no comentário e repete o jeito do `retry` do arquivo: com a navegação esperando o resolver, o app não para.
  - O `ConnectivityService` é recriado a cada `TestBed`, e os três testes terminam com internet: um teste que falhe sem internet não contamina o seguinte.

## Sugestões (não bloqueiam)

- **A sexta cópia da mesma falha em `route-detail.spec.ts`.** O `failToLoad` novo (`route-detail.spec.ts:469-470`) é a função que o arquivo já escrevia cinco vezes (`:337`, `:383`, `:409`, `:424` e `:450`), duas delas com o nome `offline`. Um helper só no `describe` de fora, ao lado do `answerNotFound` (`:131-133`), serviria aos seis lugares. Sobra também uma confusão de nome: nos testes antigos `offline` é "o pedido que falha sem conexão", e no bloco novo `offline` é o evento do navegador. O conserto fica dentro dos arquivos da tarefa, mas mexe em testes da US11. Pode ir junto com o comentário da Issue #33.
- **O primeiro teste de `route-detail.spec.ts` guarda o botão antes dos eventos de rede (`:489`) e confere o mesmo nó depois (`:495` e `:515`).** Ali o rótulo não muda, então o teste pode achar o botão de novo a cada passo, como o `retryButton()` de `my-routes.spec.ts:485-487`. Se um dia o template recriar o botão quando a conexão muda (um `@if` em volta dele), a referência guardada continuaria com `disabled` falso, e o teste quebraria com a tela certa. No segundo teste a referência guardada é necessária, porque o rótulo vira "Buscando…", e segue o `retry` do arquivo (`:140-153`).

## Observações fora do escopo deste diff

- **`networkEvent` em 8 specs e `descriptionsOf` em 3.** São os números finais da história, para o comentário na Issue #33 que a triagem das Tarefas 2 e 3 já decidiu.
  - O diff traz a sétima e a oitava cópias do `networkEvent` (`my-routes.spec.ts:474-477` e `route-detail.spec.ts:475-478`). As outras estão em `sign-in.spec.ts`, `sign-up.spec.ts`, `resend-verification.spec.ts`, `route-form.spec.ts`, `app-shell.spec.ts` e `api-status.service.spec.ts`.
  - O `descriptionsOf` de `my-routes.spec.ts:480-483` e de `route-detail.spec.ts:481-484` é igual, letra por letra, ao de `route-form.spec.ts:447-450`. As três telas de conta têm ainda o `descriptionOf`, no singular.
  - O conserto pede um arquivo de apoio fora das pastas desta tarefa, como um `core/http/testing/`, no modelo do `core/auth/testing/`.
- **O bloco da frase em 9 lugares, em 5 telas.** São 3 nas telas de conta, 4 no formulário da rota e 2 neste diff. Cada tela repete o mesmo conjunto: os campos `online` e `offlineActionHint`, o `[attr.aria-describedby]`, o `@if (!online())` e o `<p>`. É a conta que a triagem da Tarefa 3 mandou fechar depois da Tarefa 4, para a Issue de manutenção já prevista: uma peça só de apresentação em `shared/ui/`, com o `id` por `input()` e sem Service. Se a peça nascer, a frase da §2.1 do `architecture.md` sobre o `<p>` com `id` próprio muda junto.

### Critical Files for Implementation

Os arquivos em que as duas sugestões e as duas observações cairiam, se forem aceitas na triagem, e a régua usada:
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/search/route-detail/route-detail.spec.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/my-routes/my-routes.spec.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/search/route-detail/route-detail.html
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/my-routes/my-routes.html
- /home/matheus/ATVroni/rota-fixa-utfpr/docs/architecture.md
