# Plano — Issue #2

## Decisões técnicas

- **Dependência nova:** `@supabase/supabase-js` (linha 2) no `apps/web`, só para o Auth
  (`docs/architecture.md` §2). O CRUD continua por `HttpClient` no json-server.
- **Ambientes** (`apps/web/src/environments/`): os dois arquivos ganham `supabaseUrl`
  (`https://sbjiwxsmafbvqzeqxfld.supabase.co`) e `supabasePublishableKey` (a chave
  `sb_publishable_…` do botão Connect). O `apiUrl` continua `http://localhost:3000`. Nenhuma
  chave `sb_secret_` entra no repositório.
- **O cliente** (`core/auth/supabase.ts`): um `InjectionToken` `SUPABASE`, fornecido na
  raiz, cuja fábrica chama o `createClient` com o `supabaseUrl` e a
  `supabasePublishableKey` do `environment`. Só o `AuthService` o injeta.
- **O cliente falso dos testes** (`core/auth/testing/fake-supabase.ts`):
  `provideFakeSupabase(...)` troca o `SUPABASE` por um objeto com o mesmo `auth`
  (`onAuthStateChange`, `signInWithPassword`, `signUp`, `signOut`, `resend`), que começa
  com ou sem sessão e deixa o teste disparar os eventos e escolher a resposta de cada
  método. **Todo `.spec.ts` que chega ao `AuthService` usa o falso**: nenhum teste chama
  o Supabase de verdade (Atividade 14, conferência final).
- **A sessão no `AuthService`** (`architecture.md` §2.1): um signal privado com a
  `Session | null`, atualizado só pelo `onAuthStateChange` (callback síncrono, sem chamar o
  Supabase dentro dele). Leituras públicas, todas somente leitura: `currentUserId`
  (`computed`, o `user.id` ou `null`), `accessToken` (`computed`), `signedIn`
  (`computed`) e `ready`, que vira `true` no primeiro evento (`INITIAL_SESSION`, quando a
  sessão guardada no navegador já foi lida). `whenReady(): Promise<void>` espera o
  `ready`. A pessoa de exemplo (`sample-user`) e o `TODO #2` saem.
- **Entrar:** `AuthService.signIn(email, password)` devolve `Observable<SignInResult>`,
  com `'signed-in' | 'invalid' | 'unverified' | 'failed'`. O e-mail é normalizado como no
  cadastro. A tradução é pelo `error.code`: `invalid_credentials` → `invalid`,
  `email_not_confirmed` → `unverified`, qualquer outro erro ou falha de rede → `failed`.
  A tela não recebe o erro técnico.
- **Tela de entrar** (`features/auth/sign-in/`, `app-sign-in`), na rota `entrar` do
  `auth.routes.ts`: formulário reativo (e-mail, senha), o mesmo padrão de envio da US01
  (signal do envio, `exhaustMap`, `toSignal` do resultado, `computed` do "Entrando…"). O
  caminho de volta chega como `voltar = input<string>()` (query param, pelo
  `withComponentInputBinding()`). Com `signed-in`, a tela navega para
  `safeReturnUrl(voltar())`.
- **`safeReturnUrl(url)`** (`core/auth/safe-return-url.ts`): função pura; aceita só
  caminho que começa com `/` e não com `//` nem `/\`; o resto vira `/minhas-rotas`.
- **Guards** (`core/auth/auth.guards.ts`), funções `CanActivateFn` assíncronas, com
  `inject()` antes do `await auth.whenReady()`:
  - `authGuard`: sem sessão, devolve o `UrlTree` de `/entrar?voltar=<url pedida>`;
  - `guestGuard`: com sessão, devolve o `UrlTree` de `/minhas-rotas`.
- **Rotas** (`app.routes.ts` e `auth.routes.ts`): a raiz `/` passa a redirecionar para
  `minhas-rotas`; `minhas-rotas` (e as filhas) ganha `canActivate: [authGuard]`; `entrar`
  e `criar-conta` ganham `canActivate: [guestGuard]`. O coringa `**` continua levando ao
  cadastro (`TODO #5`).
- **Menu** (`AppShell` + `side-nav`): os links viram `computed` do `signedIn`. Sem sessão,
  "Entrar" e "Criar conta"; com sessão, "Minhas rotas", "Publicar uma rota fixa" e o
  botão "Sair". O `side-nav` continua sem Service: recebe por `input()` se mostra o
  "Sair" e avisa o toque por `output()`; quem chama `AuthService.signOut()` e navega para
  `/entrar` é o `AppShell`.
- **Interceptor** (`core/http/auth.interceptor.ts`, a pasta da §3 do `architecture.md`): `authInterceptor`
  (`HttpInterceptorFn`), registrado com `provideHttpClient(withInterceptors([...]))`.
  Só age quando a URL começa com `environment.apiUrl`: espera a sessão ser lida
  (`from(auth.whenReady())` + `switchMap`) e, havendo token, clona a requisição com
  `Authorization: Bearer <accessToken>`. O ViaCEP passa sem cabeçalho.
- **Cadastro:** `AuthService.signUp` passa a chamar `auth.signUp` com o e-mail
  normalizado, a senha e `options.data.full_name`. O resultado:
  - `user_already_exists` → `active` ("Este e-mail já tem conta");
  - conta com sessão (verificação desligada) → o app encerra essa sessão
    (`auth.signOut()`) e devolve `created-active` ("Conta criada. Agora é só entrar.");
  - conta sem sessão (verificação ligada) → `created` (a mensagem de verificação de hoje);
  - outro erro ou falha de rede → `failed`.
- **Reenvio e `UsersService`:** o `resendVerification(email)` passa a chamar
  `auth.resend({ type: 'signup', email })`. O `UsersService` deixa de ser usado pelo
  cadastro e sai do código; a coleção `users` do `db.json` fica como está até a #20.
- **Quem publica e de quem é a lista:** `route-form` e `my-routes` continuam lendo
  `auth.currentUserId()`, agora a conta que entrou. As duas telas só abrem atrás do
  `authGuard`; se a sessão sumir no meio (saída em outra aba), a gravação e a busca não
  saem sem dono.
- **Contrato com o json-server:** nenhuma coleção nova. O `driverId` de `fixed_routes`
  passa a guardar o id da conta do Supabase (um UUID, nunca só dígitos, então o filtro do
  json-server funciona — `architecture.md` §2). As rotas criadas testando pela tela não
  entram em commit (`git restore db.json`).
- **Quem faz:** Matheus, tarefas 1 a 7; Guilherme, tarefas 8 e 9. As tarefas são em
  sequência na mesma branch: antes de começar a sua, cada um faz `git pull`.

## Tarefas

- [x] **Tarefa 1 — Ler a sessão do Supabase no `AuthService`**
  - Cobre: passo técnico (destrava CA1, CA7, CA12 e CA13)
  - Teste primeiro: `auth.service.spec.ts` com o cliente falso. Sem sessão guardada,
    `ready` fica `true` e `currentUserId` é `null`; com sessão guardada, `currentUserId` é o
    `user.id` dela e `accessToken` é o token; o evento `SIGNED_OUT` zera os dois. Falha
    antes porque o `AuthService` devolve sempre `sample-user` e não conhece o Supabase.
  - Arquivos previstos: `apps/web/package.json`, `package-lock.json`,
    `apps/web/src/environments/environment.ts`, `environment.development.ts`,
    `core/auth/supabase.ts`, `core/auth/testing/fake-supabase.ts`, `core/auth/auth.service.ts`
    e `.spec.ts`, e os `.spec.ts` que já injetam o `AuthService` (passam a usar o falso).

- [x] **Tarefa 2 — Publicar e listar como a conta que entrou**
  - Cobre: CA13
  - Teste primeiro: em `route-form.spec.ts`, com a sessão de uma conta `A`, a rota é
    gravada com `driverId` `A`; em `my-routes.spec.ts`, a busca vai com `driverId` da conta
    da sessão, e trocar a sessão para a conta `B` busca as rotas de `B`. Sem sessão
    (`SIGNED_OUT`), nenhuma busca e nenhuma gravação saem (`expectNone`) — sugestão 2 da
    revisão da Tarefa 1. E o cliente falso passa a ser o **padrão de todos os testes**
    (`providersFile` do `angular.json`), com cada spec ainda escolhendo a sua sessão — um
    teste sem `provideFakeSupabase` que confere que o `SUPABASE` é o falso falha antes
    (sugestão 4). Depois da Tarefa 1 o id já vem da sessão, então os testes de `A` e `B`
    podem passar de primeira; o RED desta tarefa vem do padrão dos testes.
  - Arquivos previstos: `features/driver/route-form/route-form.ts` e `.spec.ts`,
    `features/driver/my-routes/my-routes.ts` e `.spec.ts`, `features/search/route-detail/route-detail.spec.ts`
    (o `sample-user` dos dados de teste), `apps/web/angular.json` e o arquivo de providers
    dos testes.

- [x] **Tarefa 3 — Entrar com e-mail e senha**
  - Cobre: CA1 (sem o menu), CA2, CA4, CA5, CA6
  - Teste primeiro: `sign-in.spec.ts` com o cliente falso: botão desligado com campo em
    branco; com e-mail e senha certos, chega em `/minhas-rotas`; com `invalid_credentials`,
    vê "E-mail ou senha inválidos", continua em `/entrar`, o e-mail fica e a senha some;
    enquanto a resposta não chega, "Entrando…" e um só pedido; com falha de rede, "Não foi
    possível entrar agora. Tente de novo." e os campos preservados. Em
    `auth.service.spec.ts`, a tradução de cada `error.code`. Falha antes porque não existe
    tela nem `signIn`. Junto, o token `SUPABASE` passa a ter um tipo só com o pedaço do
    `auth` que o app usa, e o `FakeSupabase` o implementa: esquecer um método no falso vira
    erro de compilação (sugestão 3 da revisão da Tarefa 1).
  - Arquivos previstos: `features/auth/sign-in/sign-in.ts`, `.html` e `.spec.ts`,
    `features/auth/auth.routes.ts`, `core/auth/auth.service.ts` e `.spec.ts`,
    `core/auth/supabase.ts`, `core/auth/testing/fake-supabase.ts`.

- [x] **Tarefa 4 — Avisar a conta pendente ao entrar**
  - Cobre: CA3
  - Teste primeiro: em `sign-in.spec.ts`, com `email_not_confirmed`, aparece "Sua conta
    ainda não foi verificada. Abra o link que enviamos para o seu e-mail." com o botão
    "Reenviar e-mail de verificação"; tocar nele chama o reenvio para o e-mail digitado e
    mostra "E-mail reenviado". Falha antes porque a tela trata `unverified` como erro
    genérico.
  - Arquivos previstos: `features/auth/sign-in/sign-in.ts`, `.html` e `.spec.ts`,
    `core/auth/auth.service.ts` e `.spec.ts` (o reenvio pelo Supabase),
    `core/auth/supabase.ts` e `core/auth/testing/fake-supabase.ts` (o `resend` entra no tipo
    do cliente e no falso: desde a Tarefa 3 o tipo só tem o que o app chama).

- [x] **Tarefa 5 — Guardar as telas que pedem conta**
  - Cobre: CA7, CA9, CA11
  - Teste primeiro: `auth.guards.spec.ts` e `app.spec.ts` com o cliente falso. Sem sessão,
    abrir `/minhas-rotas/nova` leva a `/entrar?voltar=%2Fminhas-rotas%2Fnova`, e entrar
    leva de volta a `/minhas-rotas/nova`; a raiz `/` leva a `/entrar` e, depois de entrar,
    a `/minhas-rotas`. Com sessão, `/entrar` e `/criar-conta` levam a `/minhas-rotas`. Com
    a sessão guardada que só chega depois (o `INITIAL_SESSION` atrasado), abrir
    `/minhas-rotas` espera e fica em `/minhas-rotas`, sem passar por `/entrar`. Falha antes
    porque nenhuma rota tem guard. Para o "entrar leva de volta", a tela de entrar recebe o
    `voltar` (`input()`, pelo `withComponentInputBinding()`) e navega para ele como veio; sem
    `voltar`, para `/minhas-rotas` (a recusa de endereço de fora é da Tarefa 6). E o
    `signIn` espera o `whenReady()` antes de chamar o Supabase, para o `signed-in` nunca
    chegar com a sessão ainda não lida (sugestão 1 da revisão da Tarefa 3): em
    `auth.service.spec.ts`, com o `INITIAL_SESSION` atrasado, o pedido de entrada só sai
    depois dele.
  - Arquivos previstos: `core/auth/auth.guards.ts` e `.spec.ts`, `app.routes.ts`,
    `app.spec.ts`, `features/auth/auth.routes.ts`, `features/auth/sign-in/sign-in.ts` e
    `.spec.ts`, `core/auth/auth.service.ts` e `.spec.ts` (destinos da revisão da Tarefa 3).
  - Acrescentados pelo Matheus em 01/12, quando o implementador parou e relatou:
    `features/driver/route-form/route-form.spec.ts` e `features/driver/my-routes/my-routes.spec.ts`
    abriam o app em `/criar-conta` já com sessão, e o `guestGuard` (CA11) passou a levá-los a
    "Minhas rotas"; eles passam a abrir em `/minhas-rotas` e a responder a busca da lista antes
    de usar o menu. E `apps/web/angular.json`: o aviso do pacote inicial sobe de 500 kB para
    700 kB (o erro continua em 1 MB), porque o guard traz o SDK do Supabase para a abertura do
    app (606 kB); o motivo entra no `architecture.md` no fechamento.

- [x] **Tarefa 6 — Recusar a volta para fora do app**
  - Cobre: CA10
  - Teste primeiro: `safe-return-url.spec.ts` com `/minhas-rotas/nova` (aceita),
    `https://exemplo.com`, `//exemplo.com`, `/\exemplo.com`, vazio e ausente (todos viram
    `/minhas-rotas`); em `sign-in.spec.ts`, entrar com `voltar=//exemplo.com` chega em
    `/minhas-rotas`. Falha antes porque a tela usa o `voltar` como veio.
  - Junto (destinos da revisão da Tarefa 5, aceitos pelo Matheus): a tela de quem entrou
    (`/minhas-rotas`, enquanto a agenda da US08 não existe) vira uma constante só em
    `core/auth/`, usada pela raiz (`app.routes.ts`), pelo `guestGuard`, pela tela de entrar e
    pelo `safeReturnUrl`, com a nota de que muda com a US08. O `safeReturnUrl` aceita valor de
    tipo desconhecido: o `voltar` pode chegar como lista (`?voltar=a&voltar=b`), e o
    `safe-return-url.spec.ts` ganha esse caso. Sai o comentário velho de `sign-in.ts` ("Do
    toque até 'Minhas rotas' abrir").
  - Arquivos previstos: `core/auth/safe-return-url.ts` e `.spec.ts`,
    `features/auth/sign-in/sign-in.ts` e `.spec.ts`; a constante em `core/auth/`,
    `app.routes.ts` e `core/auth/auth.guards.ts`, que passam a usá-la.

- [x] **Tarefa 7 — Criar a conta no Supabase Auth**
  - Cobre: CA14, CA15
  - Teste primeiro: em `auth.service.spec.ts` e `sign-up.spec.ts` com o cliente falso:
    cadastro válido chama `auth.signUp` com o e-mail normalizado e o `full_name`, sem
    nenhuma requisição a `/users`; com sessão na resposta, a sessão é encerrada e a tela
    mostra "Conta criada. Agora é só entrar." com o link "Entrar"; sem sessão, a mensagem
    de verificação de hoje; com `user_already_exists`, "Este e-mail já tem conta" com o
    link "Entrar"; com falha, a mensagem de hoje. Falha antes porque o cadastro grava na
    coleção `users` do json-server.
  - Junto (destinos da revisão da Tarefa 4, aceitos pelo Matheus): a caixa de reenvio do
    e-mail de verificação, hoje escrita no cadastro e na entrada, vira um componente só em
    `features/auth/`, usado pelas duas telas e recriado a cada tentativa, com o próprio fluxo
    de pedidos (um `exhaustMap` por tentativa). Testes: um `resend` que não responde não
    impede o reenvio da tentativa seguinte (o falso ganha esse modo, como o
    `signInWithPassword` já tem); e o "Não foi possível reenviar agora. Tente de novo." também
    some numa nova tentativa, como o "E-mail reenviado". Sai o `TODO #2` velho do
    `sign-up.html` que diz que `/entrar` ainda não existe.
  - Arquivos previstos: `core/auth/auth.service.ts` e `.spec.ts`,
    `features/auth/sign-up/sign-up.ts`, `.html` e `.spec.ts`, `core/data/users.service.ts`
    (sai), `core/models/user.ts`, `core/auth/supabase.ts` e
    `core/auth/testing/fake-supabase.ts` (o `signUp` e o `signOut` entram no tipo do cliente e
    no falso); a caixa de reenvio comum (`.ts`, `.html` e `.spec.ts`, em `features/auth/`) e
    `features/auth/sign-in/sign-in.ts`, `.html` e `.spec.ts`, que passam a usá-la.
  - Decidido pelo Matheus em 01/12, antes da implementação: o `auth.signUp` do Supabase nunca
    diz que um e-mail tem conta pendente (devolve uma conta disfarçada, com a verificação
    ligada, ou `user_already_exists`, com ela desligada). Por isso o cadastro perde o estado
    "Falta verificar o e-mail" (US01, CA7, que o CA15 já não lista) e o resultado `pending`. A
    caixa de reenvio vira componente próprio, como acima, mas **só a tela de entrar a usa**.

- [x] **Tarefa 8 — Sair, e o menu de quem entrou** _(Guilherme)_
  - Cobre: CA1 (o menu), CA8
  - Teste primeiro: `app-shell.spec.ts` e `side-nav.spec.ts` com o cliente falso. Sem
    sessão, o menu tem "Entrar" e "Criar conta"; com sessão, "Minhas rotas", "Publicar uma
    rota fixa" e "Sair"; tocar em "Sair" chama o `signOut`, leva a `/entrar` e o menu volta
    ao de quem não entrou; depois disso, abrir `/minhas-rotas` leva a `/entrar`. Quando a
    sessão acaba com a tela aberta (`SIGNED_OUT` vindo de outra aba ou sessão recusada),
    quem está numa tela atrás do `authGuard` vai para `/entrar` (sugestão 1 da revisão da
    Tarefa 1). Falha antes porque o menu é fixo e não existe "Sair".
  - Atenção (triagem da Tarefa 5): o `authGuard` está no `canActivate` do pai `minhas-rotas`
    e não roda de novo na troca entre as filhas (de `/minhas-rotas` para `/minhas-rotas/nova`).
    Ou a mesma rota ganha `canActivateChild: [authGuard]`, ou o comentário de `app.routes.ts`
    passa a dizer que o guard roda ao entrar em `/minhas-rotas` (e quem perde a sessão com a
    tela aberta é levado a `/entrar` por esta tarefa). Por isso `app.routes.ts` entra nos
    arquivos desta tarefa.
  - Atenção (triagem da Tarefa 2): três testes da Tarefa 2 contam com a tela aberta depois
    do `SIGNED_OUT` e vão falhar aqui, sem ser regressão: em `route-form.spec.ts`, "não
    confere nem grava a rota quando a sessão acaba com a tela aberta"; em
    `my-routes.spec.ts`, "não busca rota nenhuma quando a sessão acaba com a tela aberta" e
    o cenário da conta `A` → `B`. Reescreva-os para o novo caminho (a troca de conta passa
    por `/entrar`) sem perder a cobertura do CA13: outra conta continua sem ver as rotas da
    primeira, e nenhuma busca nem gravação sai sem sessão.
  - Atenção (triagem da Tarefa 7): o `signOut` do cliente falso imita o `scope: 'global'` (o
    padrão do `signOut()`) de um jeito diferente do SDK. No SDK, um 401, 403 ou 404 do
    servidor conta como "já saiu": a sessão é apagada e o `error` volta `null`. No falso, a
    sessão continua e o erro volta. Se o "Sair" usar o `global`, acerte o falso para imitar o
    SDK antes de testar a sessão recusada; por isso `core/auth/testing/fake-supabase.ts` entra
    nos arquivos desta tarefa. Hoje o único uso é o `scope: 'local'` do cadastro (Tarefa 7).
  - Arquivos previstos: `core/layout/app-shell/app-shell.ts`, `.html` e `.spec.ts`,
    `core/layout/side-nav/side-nav.ts`, `.html` e `.spec.ts`, `core/auth/auth.service.ts` e
    `.spec.ts` (o `signOut`), e os testes citados acima em
    `features/driver/route-form/route-form.spec.ts` e `features/driver/my-routes/my-routes.spec.ts`.

- [x] **Tarefa 9 — Pôr o token em cada requisição** _(Guilherme)_
  - Cobre: CA12
  - Teste primeiro: `auth.interceptor.spec.ts` com `HttpTestingController` e o cliente
    falso. Com sessão, a requisição a `${environment.apiUrl}/fixed_routes` sai com
    `Authorization: Bearer <token>`; sem sessão, sai sem o cabeçalho; a requisição ao
    ViaCEP nunca leva o cabeçalho; com a sessão ainda sendo lida, a requisição espera e sai
    com o token. Falha antes porque não existe interceptor.
  - Arquivos previstos: `core/http/auth.interceptor.ts` e `.spec.ts` (a pasta dos
    interceptors na §3 do `architecture.md`), `app.config.ts`.

- [x] **Tarefa 10 — Declarar a dívida no código e alinhar o README e o architecture.md**
  - Cobre: as pendências da primeira auditoria final (03/12/2026), sem mudar comportamento, e
    três ajustes de precisão que ela apontou no `architecture.md`.
    (a) Cada premissa do "Assume que" da spec ganha um `// TODO #20:` no ponto do código que
    ela afeta: no comentário do `signUp` do `auth.service.ts` (a verificação de e-mail, o
    Confirm email, está desligada enquanto desenvolvemos, e religar pede um servidor de
    e-mail próprio); no comentário do `authInterceptor` (o json-server ignora o
    `Authorization`: o token viaja, mas só protege alguma coisa quando os dados forem para
    as tabelas do Supabase, com RLS); e no `institutional-email.ts` (o domínio da UTFPR só
    é conferido no formulário, e falta a mesma trava no servidor para quem chamar a API do
    Supabase Auth sem o app).
    (b) `README.md` da raiz, que ainda descreve o app de antes do login. Na Stack, o Supabase
    Auth já guarda as contas e a sessão, e os dados continuam no json-server até a troca da
    Atividade 15. Em "Como rodar": quem abre o app sem ter entrado chega na tela de entrar,
    e o menu dele tem "Entrar" e "Criar conta"; depois de entrar, o menu leva a "Minhas
    rotas", a "Publicar uma rota fixa" e ao "Sair", e quem publica é a conta que entrou (a
    pessoa de exemplo saiu). O json-server grava no `db.json` só as rotas; as contas ficam
    no Supabase Auth.
    (c) `architecture.md` §2: o tamanho do pacote inicial é o do build de hoje (609 kB, e
    não 606 kB).
    (d) `architecture.md`, três ajustes de precisão: na linha dos dados da §2, o
    `app.config.ts` registra o `authInterceptor` desde a Atividade 14 (o texto ainda fala no
    futuro); na §2.1, o SDK é importado só em `core/auth/` (o `AuthService` é a única classe
    que o chama, o `supabase.ts` cria o cliente e o `testing/fake-supabase.ts` usa os tipos
    dele), e não por uma classe só; na §4, os dois guards esperam a sessão guardada ser lida
    (`whenReady()`) antes de decidir, que é a espera que a §2.1 cita ao falar do interceptor.
    A versão do `architecture.md` sobe para 1.4.2, com linha no histórico.
    (e) `specs/README.md`: a linha da spec #2 passa a contar 10 tarefas.
  - Teste primeiro: não há. A tarefa só acrescenta comentários e muda documentação; a prova
    é a suíte, o lint e o build continuarem verdes e o `grep -rn "TODO #20" apps/web/src`
    achar os três pontos novos, além do que já existe no `fixed-routes.service.ts`.
  - Arquivos previstos: `core/auth/auth.service.ts`, `core/http/auth.interceptor.ts`,
    `shared/validators/institutional-email.ts`, `README.md`, `docs/architecture.md`,
    `specs/README.md`

## Critérios sem tarefa

-
