# Parecer de Código — Tarefa 3

**Veredito:** APROVADO

Base do julgamento: `git diff 9727cf03f84650f980fba499c27ea6208da6b1ea`, com 3 arquivos, todos em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/` (`route-form.ts`, `route-form.html` e `route-form.spec.ts`). As referências `arquivo:linha` abaixo são dessa pasta. Nada em `features/auth/`, como pede o "Não mexe em". Rodei `CI=1 npm test -- --watch=false`: 31 arquivos e 432 testes passaram, 6 a mais que na Tarefa 2. `npm run lint` respondeu "All files pass linting." O `prettier --check` dos três arquivos também passou.

## Apontamentos (bloqueiam)

Nenhum.

O que conferi contra o `docs/architecture.md` e o `.agents/rules/01-angular-strict-rules.md`:
- **Regra de dependência (§3):** a tela importa `ConnectivityService` de `core/http/` (`route-form.ts:29`) e `OFFLINE_ACTION_HINT` de `shared/ui/offline-banner/` (`route-form.ts:33`). É feature para core e feature para shared, que é permitido. Nenhuma feature importa outra.
- **Camada e estado (§2.1):** a tela lê o signal somente leitura `online` do Service, com `inject()` em inicializador de campo (`route-form.ts:331`), sem alterá-lo. Não há `subscribe()` manual nem acesso direto a `HttpClient`.
- **Sintaxe (§2):** `@if`, `inject()` e signals. Não há `*ngIf`, injeção por construtor, `BehaviorSubject` nem `any`.
- **Formulário (§2.1, ID24):** a regra antiga de cada botão ficou inteira. O diff só soma `|| !online()` em `route-form.html:193`, `:267`, `:297` e `:313`, que é a decisão do plano. "Manter a rota" (`route-form.html:287`) continua só com `busy()`.
- **Botão e estilo (§3, "Botão não vira componente", e `design-tokens.md`, estado "desabilitado"):** o motivo aparece em texto perto de cada botão, com os tokens `text-caption text-text-muted`. Não há valor solto nem CSS novo.
- **Duplicação e abstração:** a frase vem da constante única, e os quatro `id`s são distintos. Nenhuma abstração nova foi criada.
- **Segredos e erros:** não há segredo nem URL no diff, e nenhuma falha é engolida.
- **Testes (`route-form.spec.ts:1911-2043`):** observam o DOM público (o `disabled`, o texto resolvido pelo `aria-describedby`, o valor dos campos) e a fronteira HTTP (`expectNone(isWrite)`). Nenhum teste cita um `id`, então renomear `id` não quebra nada. A frase escrita por extenso (`route-form.spec.ts:1913`) segue a convenção deste arquivo, que guarda os textos como estão na spec. O `ConnectivityService` é recriado a cada `TestBed`, então um teste que falhe sem internet não contamina o seguinte.

## Sugestões (não bloqueiam)

- **O foco se perde em dois caminhos sem internet. Vale decidir na triagem antes de fechar a tarefa.** Não entra como apontamento porque o `architecture.md` não tem regra de foco e julgar comportamento é do revisor de conformidade. Registro porque é o diff que cria a situação e nenhum teste novo a cobre.
  - **Fechar a pergunta:** `keep()` (`route-form.ts:452-457`) devolve o foco ao botão que abriu a pergunta. Sem internet esse botão nasce desligado (`route-form.html:297` e `:313`), e `focus()` em botão desligado não faz nada. Como "Manter a rota" acabou de sair da tela, o foco cai no `<body>`. É o caminho que a spec da US20 descreve em "Abandono no meio": a rede cai com a janela aberta e a pessoa fecha a janela.
  - **Envio que falha:** o efeito de `route-form.ts:406-413` devolve o foco ao botão de confirmar. Se a falha veio da queda da rede, o botão continua desligado (`route-form.html:267`) e o foco também se perde.
  - **Prejuízo:** quem usa teclado ou leitor de tela perde o lugar na página e recomeça do topo. O PRD §7 pede navegação completa por teclado, e a US11 já testava a volta do foco com internet (`route-form.spec.ts:1722` e `:1846`). Conferi no jsdom: depois de `focus()` num botão desligado, o `document.activeElement` é o `<body>`.
  - **Comentários:** os de `route-form.ts:402-405` e `:450-451` passam a afirmar algo que não vale sem internet.
  - **Teste que falta:** o caso novo confere que "Manter a rota" fica ligado (`route-form.spec.ts:2009`), mas não o toca. Um caso que toque "Manter a rota" sem internet e confira onde o foco fica registraria a decisão, qualquer que ela seja.
- **Ternário aninhado no `aria-describedby` do botão de enviar (`route-form.html:194-202`).** Dois motivos independentes viraram quatro ramos, com o `id` `route-form-route-gone` escrito duas vezes. Um terceiro motivo dobraria os ramos de novo. Um `computed` no componente que junte os `id`s presentes cresceria uma linha por motivo. O arquivo já tem ternário aninhado no CEP (`route-form.html:62-68`), então o trecho é coerente com o que existe.
- **Nome dos `id`s das frases.** A Tarefa 2 usou o sufixo `-offline-hint` (`sign-in-offline-hint`, `sign-up-offline-hint`, `resend-verification-offline-hint`). Aqui os quatro terminam em `-offline` (`route-form.html:212`, `:279`, `:304` e `:320`). Alinhar o sufixo antes da Tarefa 4 deixa todas as frases da história acháveis por uma busca só.

## Observações fora do escopo deste diff

- **`networkEvent` em 6 specs.** Este diff acrescentou a sexta cópia (`route-form.spec.ts:1916-1919`), como o parecer de código da Tarefa 2 previu. As outras estão em `sign-in.spec.ts`, `sign-up.spec.ts`, `resend-verification.spec.ts`, `app-shell.spec.ts` e `api-status.service.spec.ts`. Um `core/http/testing/`, no modelo do `core/auth/testing/`, resolveria. É candidata a Issue de manutenção, porque esta tarefa não prevê arquivo em `core/`.
- **O bloco da frase em 7 lugares.** O trecho `@if (!online()) { <p id="…" class="text-caption text-text-muted">{{ offlineActionHint }}</p> }` aparece 3 vezes nas telas de conta e 4 nesta, e a Tarefa 4 deve trazer mais 2. O plano decidiu assim, e o texto não é copiado. Depois da história, vale avaliar em manutenção uma peça só de apresentação em `shared/ui/`, com o `id` por `input()` e sem Service.
- **`docs/architecture.md` ainda não cita o `ConnectivityService`.** Já tem destino: o commit de documentação da história, registrado em `specs/48-saber-quando-estou-sem-internet/reviews/tarefa-01-decisoes-r2.md`. Nada novo a decidir.
- **`route-form.spec.ts` tem 2.044 linhas num `describe` só.** São dezenas de helpers compartilhados no mesmo bloco. É candidata a Issue de manutenção: dividir por modo (publicar, editar, sem internet).

Arquivos revisados:
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.html
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.spec.ts
