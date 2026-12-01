# Parecer de Código — Tarefa 4

**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)

1. **A falha do reenvio some em silêncio: a pessoa toca no botão e nada muda na tela** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.ts:119-127` (lido pela tela em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.ts:80-91`)
   Regra violada:
   - `docs/architecture.md` §2.1: até o `errorInterceptor` nascer, "o Service converte a falha no resultado que a tela espera, como o `AuthService` faz no cadastro (US01)".
   - §2.1: o erro do SDK "vira frase em português pelo `error.code`".
   - §2.1, "Gravação": a tela mostra "sucesso ou erro (PRD §7 — 'retorno visível em toda gravação')".
   - O PRD §7 vai além: "Qualquer ação que exija rede e falhe avisa explicitamente — nunca falha em silêncio nem finge que gravou".
   - Item da lista do revisor: "tratamento de erro que engole a falha silenciosamente".

   O que o código faz:
   - O `resendVerification` descarta a resposta com erro (`:123`) e troca o erro lançado por `EMPTY` (`:125`).
   - O `Observable<void>` termina sem valor e sem erro. A tela não consegue distinguir "falhou" de "ainda esperando".
   - No mesmo Service, o `signIn` e o `signUp` devolvem `'failed'`.

   Prejuízo concreto:
   - **Quando acontece.** A conta pendente do CA3 só existe com o Confirm email ligado. Com ele ligado, o servidor de e-mail padrão do Supabase manda "no máximo dois por hora" (§2.1). A partir do terceiro e-mail, a resposta esperada é o 429 `over_email_send_rate_limit`. O 500 e a queda de conexão dão o mesmo efeito.
   - **O que a pessoa vê.** Ela toca em "Reenviar e-mail de verificação" e a tela continua igual: nem erro, nem "E-mail reenviado", e nada fica registrado em lugar nenhum. Para ela, o botão está quebrado.
   - **Sucesso fingido.** Se um reenvio anterior deu certo, o "E-mail reenviado" continua na tela depois do que falhou. É exatamente o "finge que gravou".
   - **O cadastro também.** A tela de cadastro usa o mesmo método (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.ts:67`), então herda o mesmo silêncio.
   - **Custo de corrigir depois.** Avisar a falha mais tarde muda o contrato do Service e as duas telas. Também derruba os cinco testes que hoje fixam o silêncio:
     - quatro em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.spec.ts:186-212`;
     - um em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.spec.ts:158-176`.
   - **Quem decidiu.** O silêncio foi decidido num comentário de código (`auth.service.ts:116-118`, "A spec não diz o que a tela mostra quando o reenvio falha"). Essa decisão cabe ao usuário. A spec não fala do caso, mas o PRD §7 já dá o princípio.

   Caminho possível, sem decidir o texto: o reenvio devolve um resultado com a falha, como o `SignInResult` faz (por exemplo `'sent' | 'failed'`). A frase de falha entra na spec pelo usuário.

2. **O reenvio foi copiado do cadastro e levou junto uma premissa que só vale lá: "E-mail reenviado" aparece numa nova tentativa de entrar, sem toque e sem pedido** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.ts:74-95` e `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.html:28-43`
   Regra violada:
   - Item da lista do revisor: "duplicação de regra que já existe em outro lugar do repo".
   - `docs/architecture.md` §3: "se duas precisam da mesma peça, ela sobe", e "as outras caixas de um domínio só ficam na feature". Aqui as duas telas estão na mesma feature, então o lugar único é `features/auth/`.
   - O efeito fere o §2.1 ("sucesso ou erro") e o PRD §7 ("nem finge que gravou").

   De onde vem a cópia:
   - A lógica é praticamente a de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.ts:56-75`: o contador, o `exhaustMap`, o e-mail tirado do `submission` e o `resent` que só vira `true`.
   - A caixa com o botão e o "E-mail reenviado" é a de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.html:27-47`.

   Por que no cadastro funciona e aqui não:
   - No cadastro, o formulário sai da tela quando o resultado chega (`sign-up.html:3-48`, `@else { <form> }`). Não existe segunda tentativa, e o `resent` nunca sobrevive ao envio a que pertence.
   - Na tela de entrar, o formulário continua na tela. O `resent` mora na página e nunca volta a `false`.

   Prejuízo concreto, num caminho comum:
   1. A pessoa entra com a conta pendente, toca em "Reenviar" e vê "E-mail reenviado".
   2. Ela toca em "Entrar" de novo. O botão está ligado, porque com `unverified` o `submitting` é `false` (`sign-in.ts:48-51`).
   3. O aviso volta já com "E-mail reenviado", sem que ela tenha tocado no botão e sem nenhum pedido.
   4. Se a nova tentativa usou outro e-mail (ela corrigiu um erro de digitação), a tela diz que reenviou para um endereço que não recebeu nada. A pessoa não tem motivo para tocar no botão.

   - O CA3 pede o "E-mail reenviado" só "quando toco nele".
   - Nenhum teste faz uma segunda entrada depois do reenvio.
   - Com a cópia, o apontamento 1 também teria de ser corrigido do mesmo jeito em duas telas.

   Caminhos possíveis:
   - **Uma caixa só em `features/auth/`**, usada pelas duas telas, com o texto por `<ng-content>` e o e-mail por `input()`. Como ela fica dentro do `@if` do resultado, é recriada a cada tentativa, e o "E-mail reenviado" volta a `false` sozinho.
   - **Zerar o `resent` a cada envio.** Resolve o sintoma, mas a regra continua em dois lugares.

O que conferi, e está de acordo com a régua:
- **Diff:** li o `git diff ccc8dde` inteiro. São 7 arquivos, todos no índice, e são exatamente os "Arquivos previstos" da Tarefa 4. O `git diff` sem argumento sai vazio.
- **`npm test`:** 20 arquivos e 217 testes, todos passando. A Tarefa 3 fechou com 210. Os 7 novos são 5 no `auth.service.spec.ts` e 2 no `sign-in.spec.ts`.
- **`ng lint`:** "All files pass linting.".
- **`ng build`:** passa. O `auth-routes` ficou com 9,69 kB.
- **`prettier --check`:** nada a apontar nos 7 arquivos.
- **Camada (§2.1):** o reenvio passa só pelo `AuthService`, que continua sendo a única classe que chama o SDK.
  - O tipo `SupabaseAuth` ganhou o `resend` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/supabase.ts:9-12`), e o falso o implementa.
  - A chamada `{ type: 'signup', email }` bate com o `ResendParams` do SDK instalado, `@supabase/auth-js` 2.119.2 (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@supabase/auth-js/dist/main/lib/types.d.ts:744-752`).
  - O falso devolve o erro na resposta, sem lançar, como o SDK faz (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@supabase/auth-js/dist/main/GoTrueClient.js:2289-2303` e `:2322-2327`).
- **Sintaxe (§2 e regra Angular):** `@if`, `inject()` e `toObservable`/`toSignal`. Não há `subscribe()` nem `any`.
- **Visual (`design-tokens.md`):** a caixa e o "E-mail reenviado" usam as mesmas classes do cadastro, sem valor solto.
- **Texto:** a frase do CA3 está exata.
- **Ramos:** o `TODO #2` da Tarefa 3 saiu, e o `failed` ganhou ramo próprio.
- **Estado intermediário que o plano prevê:** até a Tarefa 7, a conta pendente do cadastro vem do `db.json` e não existe no Supabase Auth, mas o reenvio dela já vai ao Supabase. É a ordem que o plano escolheu, não um apontamento.

## Sugestões (não bloqueiam)

- **O botão de reenvio não tem o estado "carregando".** Arquivo: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.html:33-39`.
  - Antes, o reenvio era `of(undefined)` e respondia na hora. Agora ele vai pela rede.
  - Enquanto o pedido não volta, o toque não mostra nada. O `exhaustMap` (`sign-in.ts:87`) ignora os toques seguintes sem avisar.
  - O `design-tokens.md` ("Estados de botão", linha "carregando") pede o ícone girando e o verbo no gerúndio. A mesma tela já faz isso no "Entrando…".
  - O texto (por exemplo "Reenviando…") não está na spec. Vale para o cadastro também.
- **Dois botões primários ao mesmo tempo.** Arquivo: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.html:35` e `:51`.
  - Com a conta pendente, "Reenviar e-mail de verificação" e "Entrar" aparecem um embaixo do outro, os dois amarelos e de largura total.
  - O `design-tokens.md` reserva a primária para a "ação principal". No cadastro isso não acontecia, porque o formulário sai da tela.
  - Se a equipe quiser hierarquia, a candidata é a secundária do `design-tokens.md` (branca, borda de 2 px em `text`), que ainda não tem uso no código. A decisão visual é do usuário.
- **Um comentário do cadastro ficou falso com este diff.** Arquivo: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.spec.ts:212-213`.
  - O comentário diz "Na E2 o reenvio não sai pela rede", mas desde este diff o reenvio do cadastro vai ao Supabase Auth.
  - A Tarefa 7 já mexe nesse arquivo.

## Observações fora do escopo deste diff

- **`TODO #2` velho desde a Tarefa 3.** Arquivo: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.html:17-20`.
  - O comentário diz "a tela de entrar nasce com a US02. Até lá, `/entrar` cai na rota coringa".
  - O `/entrar` existe desde a Tarefa 3 (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/auth.routes.ts:6`).
  - A Tarefa 7 mexe no `sign-up.html`, então pode tirá-lo lá. Se não tirar, é candidata a Issue de manutenção.
