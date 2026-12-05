# Parecer de Código — Tarefa 7

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

O que conferi:
- **Diff:** li o `git diff --cached d049c23 -- apps/` inteiro.
  - São 15 arquivos, todos no índice. O `git status` não mostra nenhuma mudança fora do índice em `apps/`.
  - Os 15 são os "Arquivos previstos" da Tarefa 7, e nenhum fica fora deles:
    - `auth.service.ts` e `.spec.ts`, `supabase.ts`, `testing/fake-supabase.ts`;
    - `users.service.ts`, apagado, e `models/user.ts`;
    - a caixa nova (`features/auth/resend-verification/`: `.ts`, `.html` e `.spec.ts`);
    - `sign-in.ts`, `.html` e `.spec.ts`, e `sign-up.ts`, `.html` e `.spec.ts`.
  - O `plan.md` modificado fora do índice não entrou na revisão.
- **`npm test`:** 23 arquivos e 256 testes, todos passando. Rodei a suíte três vezes e o resultado não mudou. A Tarefa 6 fechou com 22 arquivos e 247 testes. Os 9 a mais:
  - +6 no cadastro do `auth.service.spec.ts`: saíram 2 e entraram 8;
  - +3 no `resend-verification.spec.ts`, que é novo;
  - +1 no `sign-in.spec.ts`: 1 caso foi para a caixa e entraram 2;
  - −1 no `sign-up.spec.ts`: saíram os dois casos da conta pendente (US01, CA7) e entrou o da conta já ativa.
- **`ng lint`:** "All files pass linting.".
- **`ng build`:** passa. O pacote inicial tem 606,94 kB, abaixo do aviso de 700 kB, e o `auth-routes` tem 9,83 kB.
- Não rodei o `prettier --check`, porque este despacho não o lista entre os comandos permitidos.
- **Camada (`architecture.md` §2.1 e §3):**
  - Só o `AuthService` chama o SDK. O `signUp` e o `signOut` entraram no `Pick` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/supabase.ts:8-13`), e o falso, que implementa esse tipo, ganhou os dois.
  - O cadastro não usa mais `HttpClient`. Procurei `UsersService`, `users.service` e `emailVerified` em `apps/web/src` e não há mais nenhum uso. A coleção `users` do `db.json` continua lá, como o plano manda.
  - A tradução usa o `error.code` (`user_already_exists` vira `active`), nunca a `message`.
  - O erro devolvido na resposta e o erro lançado viram `failed` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.ts:114-126`), no mesmo formato do `signIn` e do `resendVerification`.
  - A caixa nova mora em `features/auth/` e injeta o `AuthService` de `core/auth/`, o que a §3 permite a um componente de feature. Ela não importa outra feature, e a tela de entrar a importa de dentro da mesma feature.
- **Sintaxe (§2 e regra Angular):**
  - `input.required()`, `inject()`, `signal`, `toObservable`/`toSignal` e `@else if (…; as email)`.
  - Não há `subscribe()` em componente, `any` nem `standalone: true`.
  - O seletor tem o prefixo `app-` e os arquivos não têm o sufixo `.component`.
  - As cores são tokens do `design-tokens.md`, sem valor solto.
- **Os destinos que vieram para esta tarefa foram cumpridos:**
  - **A caixa comum** (`tarefa-04-decisoes-r2.md`) tem o próprio `exhaustMap` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/resend-verification/resend-verification.ts:29-34`).
    - Ela é recriada a cada tentativa pelo `@else if (unverifiedEmail(); as email)` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.html:26-33`).
    - O `toSignal` da caixa usa o `DestroyRef` dela, então o reenvio preso é cancelado quando a caixa some.
    - O teste "um reenvio que não responde não impede o reenvio da tentativa seguinte" (`sign-in.spec.ts`) prova a recriação: sem ela, o `exhaustMap` ignoraria o segundo toque e o `toHaveBeenCalledTimes(2)` falharia.
  - **O aviso de falha some numa nova tentativa:** teste "depois de um reenvio que falhou, uma nova tentativa pendente não mostra o aviso da falha".
  - **Os comentários velhos do cadastro:** saiu o `TODO #2` velho do `sign-up.html`, e o `provideFakeSupabase()` sem sessão saiu do `sign-up.spec.ts` (destino da `tarefa-02-decisoes-r1.md`).
  - **A decisão de 01/12** foi seguida:
    - o `pending` saiu do `SignUpResult`;
    - saiu também o estado "Falta verificar o e-mail", junto com o reenvio do cadastro;
    - só a tela de entrar usa a caixa.
- **Testes:**
  - Acham os elementos pelo texto e pelo `role`.
  - O cadastro passa pela cadeia inteira: tela, `AuthService` e cliente falso.
  - Nenhum teste confere o `scope: 'local'` pelo parâmetro. Quem prova a escolha é o efeito, no teste "com a conta já ativa e a conexão caindo na saída": com `global`, o falso guardaria a sessão e esse teste falharia. O teste não fica preso ao jeito de chamar.

**As quatro decisões do implementador:**
1. **`signOut({ scope: 'local' })` ignorando o erro: correta.**
   - No SDK instalado (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@supabase/auth-js/dist/module/GoTrueClient.js:3473-3486`), com `local` a sessão é apagada e o `SIGNED_OUT` é anunciado antes do pedido ao servidor.
   - O erro que volta só diz que o servidor não revogou o token de renovação, e esse token já não está guardado em lugar nenhum.
   - Não é falha engolida: o que a pessoa precisa, não ficar dentro, já aconteceu.
   - Os dois riscos que ele mesmo apontou existem, mas são raros e têm saída. Detalhes na sugestão 1.
2. **`ResendVerification`: de acordo com o plano** (ver acima). O aviso entra por projeção mesmo com uma tela só usando a caixa; o plano decidiu o componente, então isso não é indireção sem ganho.
3. **As respostas padrão do falso:**
   - O `resend` sem resposta escolhida agora não responde, como o `signInWithPassword` e o `signUp`. É coerente com o resto do falso.
   - O `signOut` responde sucesso por padrão. A diferença está documentada (`fake-supabase.ts:71`) e se justifica, porque a saída é o passo seguinte do cadastro.
   - O defeito está em como o falso imita o `global`. Detalhes na sugestão 2.
4. **`user.ts` sem uso:** ver a sugestão 3.

## Sugestões (não bloqueiam)

1. **Os dois riscos da saída depois do cadastro** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.ts:121-125`.
   - **Um `signOut` que lança.** No SDK 2.119 sem `lock` (o padrão), isso só acontece em dois casos: um inscrito do `SIGNED_OUT` lança, ou o armazenamento falha ao apagar a sessão. Nos dois, o `_signOut` relança depois de tentar o pedido (`GoTrueClient.js:3467-3469` e `:3482`).
     - A tela mostra "Não foi possível criar a conta", mas a conta já existe.
     - Se a falha foi do armazenamento, a sessão pode continuar guardada.
     - Na nova tentativa, a pessoa vê "Este e-mail já tem conta".
   - **Um `signOut` que nunca responde.** A sessão já sumiu, mas "Criando conta…" fica na tela para sempre. Recarregar volta ao formulário, e a nova tentativa mostra "Este e-mail já tem conta".
     - É o mesmo caso do `signUp`, do `signInWithPassword` e do `resend` que não respondem: o `fetch` do SDK não tem tempo limite (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@supabase/auth-js/dist/module/lib/fetch.js:109-121`).
   - **Prejuízo:** mensagem errada ou espera sem fim, só com rede ou armazenamento ruins, e a conta nunca se perde.
   - **Correção possível, num lugar só.** O `createClient` aceita `global.fetch` (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@supabase/supabase-js/dist/index.mjs:706`).
     - Um `fetch` com `AbortSignal.timeout(...)` em `core/auth/supabase.ts` transforma o pedido preso em `AuthRetryableFetchError` (`fetch.js:120`), que o `AuthService` já traduz.
     - No cadastro com sessão, a saída presa passaria a dar `created-active`.
     - A troca vale para as quatro chamadas. Por isso é candidata a Issue de manutenção, junto do estado "carregando" do reenvio, que já tem esse destino.
   - **Se ficar como está.** Hoje nenhum teste fixa o resultado desses dois casos. O comentário do `signUp` (`auth.service.ts:104-105`) já diz que o erro lançado vira `failed`, mas não diz que, nesse caso, a conta já foi criada. Uma linha a mais deixaria isso registrado.

2. **O falso imita o `scope: 'global'` de um jeito diferente do SDK** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/testing/fake-supabase.ts:137-147`.
   - O comentário diz "Como o SDK […] com `global`, ela só é apagada quando o servidor confirma".
   - No SDK instalado, um 401, 403 ou 404 do servidor (`session_not_found`, `user_not_found`) conta como "já saiu": a sessão é apagada e o `error` volta `null` (`GoTrueClient.js:3506-3515`).
   - No falso, com `answerSignOut({ error: fakeAuthError('session_not_found', 403) })` e `global`, a sessão continua e o erro volta.
   - Hoje nada no app chama `global` nem `others`. O único uso é o `local` do cadastro.
   - **Prejuízo:** a Tarefa 8 (Sair) vai testar o `signOut` com este falso e confiar no comentário. Um teste de "sessão recusada" passaria com um comportamento que o SDK não tem: a tela avisaria uma falha numa saída que, de verdade, aconteceu.
   - **Correção:** imitar só o `local`, que é o que o app usa, e deixar o `global` para a Tarefa 8; ou imitar o 401, o 403 e o 404 como o SDK faz.

3. **`core/models/user.ts` ficou sem uso** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/models/user.ts:1-12`.
   - Nenhum arquivo importa `User` nem `UserRole`; procurei `models/user`.
   - O nome é igual ao do `User` do SDK, que o `fake-supabase.ts` importa. A importação automática da IDE oferece os dois.
   - O modelo também já não tinha o `phone` do glossário (§5.1).
   - Apagar o arquivo e deixar o modelo nascer de novo com a história do perfil, com os campos da §5.1, ou mantê-lo como está, é decisão do Matheus.

4. **Um comentário do spec do service ficou errado** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.spec.ts:191`.
   - O cabeçalho do bloco de testes do reenvio diz "US02, CA3 (e US01, CA7)".
   - O diff tirou o "US01, CA7" do comentário do `resendVerification` (`auth.service.ts:129`), porque o cadastro não reenvia mais, mas não mexeu neste cabeçalho.
   - A linha não está no diff, mas ficou errada por causa dele.

## Observações fora do escopo deste diff

- **`docs/architecture.md` §6, linha `auth`.** Ela diz "`AuthService` → `UsersService` (`/users`)", o que deixa de ser verdade com este diff: o cadastro agora vai ao Supabase Auth.
  - Pode entrar no commit de documentação do fechamento, que já tem a §4, o "chega com a US02" da §6 e o motivo do aviso de 700 kB.
  - Na mesma passada, o `features/auth/` da tabela da §3 pode ganhar o `resend-verification`.
- **As funções auxiliares de teste ganharam mais uma cópia:** `button`, `tap`, `alertText` e `statusText` em `resend-verification.spec.ts`. Isso já tem destino (item 5 de `tarefa-03-decisoes-r1.md`) e só soma à mesma Issue.
