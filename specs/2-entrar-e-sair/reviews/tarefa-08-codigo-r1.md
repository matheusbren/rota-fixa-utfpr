# Parecer de Código — Tarefa 8

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

O que conferi:
- **Diff:** li o `git diff 2adaaec1c13d71abf6b540885554191da3b054c0` inteiro.
  - São 11 arquivos, todos no índice. Nenhum fica fora dos "Arquivos previstos" da Tarefa 8, inclusive o `app.routes.ts`, que entrou pela nota da triagem da Tarefa 5.
  - O `fake-supabase.ts` não mudou. Está certo assim: a nota da triagem da Tarefa 7 só pedia o ajuste se o "Sair" usasse o `global`, e ele usa o `local`.
  - O `specs/2-entrar-e-sair/reviews/tarefa-08-conformidade-r1.md`, que não está no índice, não faz parte do diff.
- **`npm test`:** 23 arquivos e 270 testes, todos passando. Rodei a suíte três vezes e o resultado não mudou. A Tarefa 7 fechou com 256 testes. Os 14 a mais:
  - +2 no `auth.service.spec.ts` ("a saída");
  - +3 no `side-nav.spec.ts`;
  - +9 no `app-shell.spec.ts`: os 5 testes antigos foram para o grupo "a gaveta", e entraram 3 testes do menu, 3 do "Sair" e 3 do fim da sessão.
  - Os três testes da Tarefa 2 foram reescritos e a contagem deles não mudou.
  - Nenhuma pasta `apps/web/.vitest/` foi criada.
- **`npm run lint`:** "All files pass linting.".
- **Camada (`architecture.md` §2.1 e §3):**
  - Só o `AuthService` chama o SDK: `signOut({ scope: 'local' })`, em `/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.ts:97-99`.
  - O `AppShell` (`core/layout/`) importa só de `core/auth/`. Nada de `core/` importa de `features/`.
  - O `side-nav` continua sem Service: recebe o `showSignOut` por `input()` e avisa o toque por `output()`, como manda a decisão "Menu" do plano.
- **Sintaxe (§2 e regra Angular):**
  - Usa `inject()`, `signal`, `computed`, `effect()` para o efeito colateral (a navegação), `@if`, `input()` e `output()`.
  - Não há `subscribe()`, `any` nem `standalone: true`.
  - As classes do botão "Sair" usam os mesmos tokens dos links (`hover:bg-surface-dark-active`, `focus-visible:outline-primary`, `text-body-strong`).
- **O `scope: 'local'` no SDK instalado (2.119.2):**
  - A sessão é apagada antes do pedido ao servidor (`/home/guibondezan/rota-fixa-utfpr/node_modules/@supabase/auth-js/src/GoTrueClient.ts:4132-4142`).
  - O `_removeSession` anuncia o `SIGNED_OUT` (`:5341-5349`).
  - Então o comentário de `auth.service.ts:92-96` está certo. Ignorar o `{ error }` não engole falha: o que a pessoa precisa, sair deste navegador, já aconteceu. É a mesma conclusão da revisão da Tarefa 7.
- **A reação ao fim da sessão** (`/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.ts:65-77`):
  - Só o `signedIn` é acompanhado, e ele é um `computed` booleano. O `TOKEN_REFRESHED`, que troca a sessão sem mudar o booleano, não dispara a reação.
  - A flag e o roteador são lidos dentro de `untracked`.
  - A primeira execução não erra:
    - nas telas atrás do `authGuard`, o `AppShell` só nasce depois de o guard esperar o `whenReady()`;
    - nas telas públicas, `isBehindAuthGuard` devolve `false`.
  - O teste "não vale para o fim de sessão seguinte" prova que a flag `signingOut` é zerada.
- **As notas das triagens:**
  - **Tarefa 5:** foi escolhida a opção do comentário. O texto de `/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/app.routes.ts:16-19` está correto: a rota mãe reaproveitada não roda o `canActivate` de novo. A dependência "a casca reconhece a tela pelo `canActivate`" está escrita dos dois lados (`app.routes.ts:16-19` e `app-shell.ts:20-22`).
  - **Tarefa 2:** a cobertura do CA13 continua.
    - Em `my-routes.spec.ts`, o `expectNone` vem depois do "Sair", e a conta B entra pela tela de entrar, busca com o próprio `driverId` e vê só o próprio cartão.
    - Em `route-form.spec.ts`, o toque no mesmo instante do `SIGNED_OUT` continua sem gravar nada.
    - As telas de verdade, pelo `app.routes.ts` real, provam que o `isBehindAuthGuard` acha o `authGuard` na rota mãe `minhas-rotas`.
- **Testes:**
  - Acham os elementos pelo texto. O único espião fica na borda do SDK (`FakeSupabase.auth.signOut`).
  - O "a conexão cai" do `auth.service.spec.ts` prova o `local` pelo efeito. Com `global` ou `others`, o falso manteria a sessão e o teste falharia. Por isso a conferência do parâmetro, que também está lá, não deixa o teste preso ao jeito de chamar.

## Sugestões (não bloqueiam)

1. **O "Sair" não espera a Promise, e a flag `signingOut` pode ficar presa** — `/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.ts:49-50` e `:90-94` (`this.auth.signOut();` sem `catch`).
   - No SDK instalado, o `signOut({ scope: 'local' })` ainda tem dois caminhos ruins:
     - **(a) Lança erro.** Acontece quando o armazenamento falha ao apagar a sessão ou quando um inscrito do `SIGNED_OUT` lança; o `_signOut` relança depois do pedido (`GoTrueClient.ts:4126-4130`). Nesse caso o `SIGNED_OUT` não sai.
     - **(b) Demora.** Com o token vencido (uma aba que ficou parada), o SDK renova a sessão pela rede antes de apagá-la (`__loadSession`, `GoTrueClient.ts:3066-3081`). O `fetch` do SDK não tem tempo limite (sugestão 1 da revisão da Tarefa 7).
   - **O que acontece em (a):**
     - O erro vai só para o console, pelo `provideBrowserGlobalErrorListeners` (`app.config.ts:21`).
     - A pessoa vê a gaveta fechar e continua dentro. É o cenário do computador da faculdade que o CA8 quer evitar.
     - A `signingOut` fica `true`. O próximo fim de sessão por outro motivo (outra aba, renovação recusada) é tratado como "Sair": numa tela pública leva a `/entrar`, e numa tela que pede conta perde o `voltar`.
   - **O que acontece em (b):** o "Sair" parece não responder até a rede responder.
   - **Prejuízo:** raro (as mesmas condições da sugestão 1 da Tarefa 7), mas sem teste e invisível para a pessoa.
   - **Correção possível:**
     - zerar a `signingOut` quando a Promise falhar;
     - decidir com o usuário se a falha merece mensagem. A spec não tem texto para isso, então seria uma questão de conformidade, não de código;
     - o `fetch` com tempo limite no `createClient`, que já é candidata a Issue de manutenção, resolve o (b).

2. **A regra "sem sessão, `/entrar?voltar=<url>`" passou a ser escrita em dois lugares** — `app-shell.ts:74` (`this.router.navigate(['/entrar'], { queryParams: { voltar: this.router.url } })`) e `/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.guards.ts:18`.
   - O próprio comentário (`app-shell.ts:57-58`) diz "como o `authGuard` faria".
   - **Por que não bloqueia:** hoje os testes das telas de "Minhas rotas" conferem o `voltar=`, e uma divergência apareceria lá.
   - **Por que vale corrigir:** quem mexe no guard não vê a cópia. A equipe já juntou num lugar só um caso parecido, o `SIGNED_IN_HOME` (Tarefa 6).
   - **Correção possível:** uma função em `core/auth/` que monte o endereço de `/entrar` com o caminho de volta, usada pelos dois. Se o `errorInterceptor` (§2.1) também navegar quando nascer, ele seria o terceiro lugar.

3. **O menu de quem não entrou aparece antes de a sessão ser lida** — `app-shell.ts:44-45`.
   - O `navLinks` e o `showSignOut` leem o `signedIn()`, que é `false` enquanto o `ready()` é `false`.
   - Nas telas atrás de guard isso não aparece, porque o guard espera a sessão. Na tela pública `/rotas/:routeId`, quem já entrou vê "Entrar" e "Criar conta" até chegar o `INITIAL_SESSION`. Com o token vencido, esse evento espera a renovação pela rede.
   - Tocar em "Entrar" nesse intervalo leva a "Minhas rotas" pelo `guestGuard`. Não há dano: o menu só pisca.
   - O `ready` existe para esse caso. O que mostrar enquanto a sessão não foi lida é decisão de produto.

4. **O estilo do item de menu ficou em dois lugares** — `/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/layout/side-nav/side-nav.html:6` e `:20`.
   - O botão "Sair" repete a lista de classes dos links, mais `w-full cursor-pointer`.
   - Mudar o hover ou o foco dos links e esquecer o botão deixa o "Sair" diferente dos outros itens.

## Observações fora do escopo deste diff

- **O falso ainda imita o `scope: 'global'` diferente do SDK** — `/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/auth/testing/fake-supabase.ts:137-147`.
  - Esse é o caminho do `global` e do `others`, e ninguém no app o usa mais: as duas chamadas são `local` (`auth.service.ts:98` e `:132`).
  - O comentário "Como o SDK" segue errado para o `global`: no SDK, 401, 403 e 404 contam como "já saiu" (sugestão 2 da revisão da Tarefa 7).
  - A nota da Tarefa 8 só pedia o ajuste com `global`. Proposta para o commit de fechamento ou para uma Issue de manutenção: imitar só o `local` ou alinhar o `global` ao SDK.
- **O `docs/architecture.md` não registra o que esta tarefa criou:**
  - **§4, "Guards e resolvers":**
    - não diz que a casca leva a `/entrar` quem perde a sessão numa tela que pede conta;
    - não diz que, para isso, a tela precisa ter o `authGuard` no `canActivate` dela ou de uma rota mãe. O `isBehindAuthGuard` não reconhece `canMatch` nem `canActivateChild`;
    - hoje o aviso está só nos comentários de `app.routes.ts` e `app-shell.ts`. Quem criar `/agenda` (US08) ou `/perfil` lê a §4 primeiro.
  - **§2.1:** o `errorInterceptor` "encerra a sessão e leva para `/entrar`". Com a casca, encerrar a sessão já basta; navegar também daria duas navegações.
  - Proposta: entrar no commit de documentação do fechamento.
- **As funções auxiliares de teste ganharam mais cópias:**
  - o `fillIn` agora também está em `my-routes.spec.ts`;
  - `menuItems`, `signOutButton` e `menuButton` estão em `app-shell.spec.ts`, `side-nav.spec.ts` e `my-routes.spec.ts`;
  - os testes de `features/driver/` passaram a depender dos textos da tela de entrar: "E-mail institucional", "Senha", o botão "Entrar" e o título "Entrar". O plano pediu a troca de conta por `/entrar`, então isso é esperado;
  - soma ao item 5 de `tarefa-03-decisoes-r1.md`. Uma função compartilhada "entrar pela tela" deixaria esses textos num lugar só.
