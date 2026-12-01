# Parecer de Código — Tarefa 4

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

Os dois apontamentos de código da rodada 1 foram corrigidos do jeito que o Matheus escolheu na triagem (`/home/matheus/ATVroni/rota-fixa-utfpr/specs/2-entrar-e-sair/reviews/tarefa-04-decisoes-r1.md`). O apontamento de conformidade da r1 era o mesmo defeito do segundo e foi corrigido junto.

**Apontamento 1 da r1: a falha do reenvio sumia em silêncio.** Corrigido.
- **No `AuthService`.** O service agora devolve `ResendResult = 'sent' | 'failed'` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.ts:18`). O `resendVerification` virou método, com `defer`, `map` e `catchError`, no mesmo formato do `signIn` (`:116-127`). Tanto o erro que vem na resposta quanto o erro lançado viram `failed`, e nenhum dos dois sai do service. É o que o §2.1 pede: "o Service converte a falha no resultado que a tela espera".
- **Nas duas telas.** Quando o reenvio falha, aparece "Não foi possível reenviar agora. Tente de novo." num `role="alert"`, e o "E-mail reenviado" não aparece. O botão não tem `[disabled]`, então continua disponível para outra tentativa.
  - Tela de entrar: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.html:44-51`.
  - Tela de cadastro: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.html:48-52` e `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.ts:63-71`. Sem `initialValue`, o signal fica `ResendResult | undefined`.
- **Testes do service.** O bloco do reenvio fica em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.spec.ts:165-212`. Ele usa `toArray()` para conferir que sai exatamente um valor (`['sent']` ou `['failed']`) e que o observable termina. É o oposto do `EMPTY` da r1.
- **Testes das telas.** As duas seguem o mesmo roteiro: falha, depois sucesso, depois falha de novo. Estão em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.spec.ts:191-217` e `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.spec.ts:260-290`.

**Apontamento 2 da r1: o "E-mail reenviado" sobrevivia à tentativa de entrar.** Corrigido.
- **Como ficou.** O resultado do reenvio guarda a tentativa em que foi pedido (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.ts:80-91`). O `resendResult` é um `computed` que só devolve esse resultado se a tentativa dele ainda for o `submission` atual (`:97-103`).
- **Por que a comparação funciona.** Ela é por identidade, e o `submit()` sempre grava um objeto novo (`getRawValue()`, `:70-72`). Por isso cada toque em "Entrar" conta como tentativa nova, mesmo com os mesmos dados. A regra vale para o `sent` e para o `failed`.
- **O teste pedido pela triagem.** Fica em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.spec.ts:160-186` e roda com o mesmo e-mail e com outro. Ele confere três coisas:
  - a segunda entrada de fato aconteceu (`toHaveBeenCalledTimes(2)`);
  - o aviso volta sem o "E-mail reenviado";
  - o reenvio seguinte vai para o e-mail novo.

  Pela leitura do código da r1, em que o `resent` só virava `true`, a linha 178 desse teste falharia.
- **O que continua igual, como decidido.** A regra do reenvio continua escrita nas duas telas. A triagem deixou para a Tarefa 7 juntar as duas caixas num componente só, e este diff não criou esse componente. Por isso não volta como apontamento.

O que conferi, e está de acordo com a régua:
- **Diff:** li o `git diff ccc8dde` inteiro. São 10 arquivos, todos no índice, e o `git diff` sem argumento sai vazio.
  - Sete são os "Arquivos previstos" da Tarefa 4.
  - Os outros três são da tela de cadastro (`sign-up.ts`, `.html` e `.spec.ts`), que entraram pela triagem.
  - Não há nenhum arquivo além desses.
- **`npm test`:** 20 arquivos e 220 testes, todos passando. Rodei a suíte três vezes seguidas e o resultado não mudou; conferi isso porque os testes novos do cadastro dependem do tempo das Promises. A r1 tinha 217 testes. Os 3 novos são:
  - 2 no `sign-in.spec.ts`: os dois casos do `it.each` da nova tentativa;
  - 1 no `sign-up.spec.ts`: a falha do reenvio.
- **`ng lint`:** "All files pass linting.".
- **`ng build`:** passa. O `auth-routes` foi de 9,69 kB para 10,13 kB.
- **`prettier --check`:** os 10 arquivos estão formatados.
- **Camada (§2.1):** só o `AuthService` chama o `resend`, e as telas só recebem `'sent' | 'failed'`.
  - O tipo `SupabaseAuth` inclui o `resend` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/supabase.ts:8-13`). O comentário desse arquivo deixou de listar o `resend` como pendente.
  - O falso devolve o erro dentro da resposta, sem lançar, como o SDK instalado faz, e respeita o retorno `AuthOtpResponse`. Conferi em `/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@supabase/auth-js/dist/main/lib/types.d.ts:230-234` e `/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@supabase/auth-js/dist/main/GoTrueClient.js:2277-2303`.
- **Sintaxe (§2 e regra Angular):** `@if`, `inject()`, `toObservable`/`toSignal` e `computed`. Não há `subscribe()`, `any` nem `BehaviorSubject`.
- **Visual (`design-tokens.md`):** o aviso novo usa os mesmos tokens do aviso de erro que já existe (`rounded-md`, `border-error`, `bg-danger-soft`, `text-error`), sem valor solto. Esse aviso ganhou mais duas cópias. A repetição já tem destino (decisões da Tarefa 3, item 4: variante de erro do `app-banner`), então não volta aqui.
- **Testes:** acham os elementos pelo texto e pelo `role`. Os testes da tela de entrar e o da falha no cadastro passam pela cadeia inteira: tela, `AuthService` e cliente falso. Não dependem de detalhe de implementação.
- **Sugestão da r1 que tinha destino:** o comentário falso "Na E2 o reenvio não sai pela rede" saiu nesta rodada (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.spec.ts:238-239`). O comentário de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.ts:56-58` também deixou de dizer que o limite "só chega com o Supabase Auth".

## Sugestões (não bloqueiam)

- **Um reenvio da tentativa anterior que ainda não voltou faz a tela ignorar o toque da tentativa nova, sem mostrar nada.** Arquivo: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.ts:87-89`, junto com `:97-103`.
  1. A pessoa toca em "Reenviar". Antes da resposta chegar, toca em "Entrar" de novo e recebe `unverified` outra vez.
  2. Ela toca em "Reenviar" na tentativa nova. O `exhaustMap` é da página inteira, ainda está ocupado com o pedido anterior e ignora o toque.
  3. Quando o pedido anterior volta, o `computed` descarta o resultado, porque ele é de outra tentativa.

  No fim, a tela não mostra nem "E-mail reenviado" nem o aviso de falha, e nenhum pedido saiu para a tentativa nova.

  Normalmente isso dura pouco. O caso grave é o pedido travar: o `/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@supabase/auth-js/dist/main/lib/fetch.js` instalado não usa tempo limite nem `AbortSignal`. Nesse caso, a tela ignora em silêncio todo reenvio seguinte, até a pessoa recarregar a página.

  Não bloqueia por dois motivos: o caso é raro, e o estado "carregando", que deixaria o problema visível, já tem destino (Issue de manutenção).

  **Onde resolver.** O lugar natural é a caixa comum da Tarefa 7. Essa caixa fica dentro do `@if` e é recriada a cada tentativa. Se o fluxo dos pedidos morar dentro dela, cada tentativa ganha o próprio `exhaustMap`, e a comparação por identidade deixa de ser necessária.

  **O teste que vale lá.** Um teste com um `resend` que não responde. Hoje o falso sempre responde (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/testing/fake-supabase.ts:97-105`), mas o `signInWithPassword` já tem esse modo (`:84-89`).

- **Só o `sent` tem teste provando que pertence à tentativa.** Arquivo: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.spec.ts:160-186`.
  - Hoje o mesmo `computed` cuida do `sent` e do `failed`.
  - Se a refatoração da Tarefa 7 separar os dois, o "Não foi possível reenviar agora" pode sobreviver a uma nova tentativa sem nenhum teste falhar.
  - Bastaria mais um caso: o reenvio falha, a pessoa entra de novo, a conta continua pendente, e o aviso de falha não aparece.

## Observações fora do escopo deste diff

- Nenhuma nova. O `TODO #2` velho de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.html:17-20` continua lá, mas já tem destino: sai na Tarefa 7.
