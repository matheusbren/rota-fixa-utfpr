# Parecer de Código: Tarefa 2

**Veredito:** APROVADO

Base do julgamento: `git diff ce8e4e8404e95acf85033ce22a2c506cd4042c18`, com 9 arquivos, todos em `apps/web/src/app/features/auth/{sign-in,sign-up,resend-verification}/`. Nada em `core/`, `shared/` ou `features/driver/`, como pede o "Não mexe em". Rodei `CI=1 npm test -- --watch=false`: 31 arquivos e 426 testes passaram. `npm run lint` respondeu "All files pass linting."

## Apontamentos (bloqueiam)

Nenhum.

O que conferi contra o `docs/architecture.md`:
- **Regra de dependência (§3):** as três telas importam `ConnectivityService` de `core/http/` e `OFFLINE_ACTION_HINT` de `shared/ui/offline-banner/`, ou seja, feature para core e feature para shared, que é permitido. Nenhuma feature importa outra. O `ResendVerification` continua sendo da própria `features/auth/`.
- **Camada e estado (§2.1):** as telas leem o signal somente leitura `online` que o Service expõe, com `inject()`, sem alterá-lo. É o padrão de "estado compartilhado" da §2.1. Nenhum `subscribe()` manual.
- **Sintaxe (§2):** `@if`, `inject()` em inicializador de campo e signals. Não há `*ngIf`, injeção por construtor nem `BehaviorSubject`.
- **Formulário (§2.1, ID24):** a regra antiga de desligar o botão ficou inteira. O diff só soma `|| !online()` em `sign-in.html:42` e `sign-up.html:84`, que é a decisão do plano.
- **Botão (§3, "Botão não vira componente", e design-tokens.md:145):** o reenvio ganhou `disabled:bg-disabled disabled:text-text-disabled` (`resend-verification.html:8`), igual aos outros dois botões. O motivo aparece em texto perto do botão.
- **Duplicação:** a frase não foi copiada. As três telas usam a constante única `OFFLINE_ACTION_HINT`.
- **Segredos e erros:** não há segredo nem URL no diff, e nenhuma falha é engolida.
- **Testes:** observam o DOM público (o `disabled`, o texto resolvido pelo `aria-describedby`, o valor dos campos) e a fronteira do SDK falso (`signInWithPassword`, `signUpRequest`, `resend`), como os testes que já existiam. O caso dos `id`s únicos em `sign-in.spec.ts` protege a junção da tela com a caixa de reenvio.

## Sugestões (não bloqueiam)

- **A frase do reenvio fica dentro de uma região `role="status"`.** Em `resend-verification.html:16`, o `<p>` da frase está dentro do `<div role="status">` (linhas 2 a 23). Quando a conexão cai, o leitor de tela pode anunciar a frase como atualização de status, além de lê-la como descrição do botão e além do aviso da casca, que também é `role="status"`. Nas outras duas telas, a frase fica fora de região viva. Mover o `<p>` para depois do `</div>`, ou aceitar o anúncio de propósito, deixa as três telas com o mesmo comportamento. Também é bom saber: o helper `statusText()` de `resend-verification.spec.ts` passa a incluir a frase quando estiver sem internet.
- **Asserção sobre a ausência do atributo.** `expect(...getAttribute('aria-describedby')).toBeNull()` aparece em `sign-in.spec.ts:348`, `sign-up.spec.ts:297` e `resend-verification.spec.ts:136`. Ela quebra se o botão ganhar outra descrição legítima com internet, por exemplo um motivo de formulário inválido. Uma checagem como `expect(descriptionOf(button)).not.toContain(OFFLINE_ACTION_HINT)` prova a mesma regra do CA7 sem depender de o atributo sumir por inteiro.
- **Helpers de teste repetidos.** O `networkEvent` agora existe em 5 specs: `sign-in.spec.ts:316`, `sign-up.spec.ts:271`, `resend-verification.spec.ts:108`, `app-shell.spec.ts:359` e `api-status.service.spec.ts:35`. O `descriptionOf` existe em 3: `sign-in.spec.ts:322`, `resend-verification.spec.ts:114` e `sign-up.spec.ts:99`. As Tarefas 3 e 4 vão acrescentar mais cópias. Como são 3 ou 4 linhas e cada cópia espera de um jeito diferente (`fixture` ou `harness`), não chega a ser duplicação de regra. Se a forma de simular a rede mudar, porém, a mudança passa por todas as cópias. Um `core/http/testing/` com o disparo do evento, no modelo do `core/auth/testing/`, resolveria, mas só em outra tarefa: esta não pode mexer em `core/`.

## Observações fora do escopo deste diff

- `docs/architecture.md` ainda não cita o `ConnectivityService`, que nasceu na Tarefa 1. A árvore da §3 descreve `core/http/` só como "authInterceptor, errorInterceptor", embora a pasta já tenha `api-status.service.ts` e agora `connectivity.service.ts`. A §2.1 também não registra a regra de que o estado da conexão vem do navegador (`navigator.onLine` e os eventos), nem a frase única `OFFLINE_ACTION_HINT`. Nenhuma tarefa do `plan.md` atualiza o documento. Vale registrar no fechamento da issue, ou abrir manutenção.

Arquivos revisados:
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.ts, sign-in.html e sign-in.spec.ts
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.ts, sign-up.html e sign-up.spec.ts
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/features/auth/resend-verification/resend-verification.ts, resend-verification.html e resend-verification.spec.ts
