# Parecer de Código — Tarefa 3

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

O que conferi:
- **Diff:** li o `git diff 1384f5f` inteiro.
  - São 8 arquivos, todos no índice. `git diff` sem argumento sai vazio, então não há nada fora do índice.
  - Os 8 arquivos são exatamente os "Arquivos previstos" da Tarefa 3 no `plan.md`. Nenhum arquivo ficou de fora.
- **`npm test`:** 20 arquivos e 210 testes, todos passando. A Tarefa 2 fechou com 19 e 194. Os 16 testes novos são 9 no `sign-in.spec.ts` (o arquivo novo) e 7 no `auth.service.spec.ts`.
- **`ng lint`:** "All files pass linting.".
- **`ng build`:** passa. A tela foi para o chunk lazy `auth-routes` (8,70 kB). O SDK continua num chunk lazy à parte (277,71 kB).
- **Formatação:** o `prettier --check` (que só confere, não altera) não acusou nada nos 8 arquivos.
- **SDK instalado (`@supabase/auth-js` 2.119.2):** conferi que o falso imita o SDK.
  - Com a senha certa, o `signInWithPassword` guarda a sessão e anuncia o `SIGNED_IN` antes de responder (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@supabase/auth-js/dist/main/GoTrueClient.js:967-974`).
  - Erro de API ou de rede volta dentro da resposta, sem lançar (`:976-980`).
  - A queda de rede vira `AuthRetryableFetchError` com status 0 e sem `code` (`lib/fetch.js:130`, `lib/errors.js:238-241`).
  - É isso que o `fakeNetworkError` e o `fakeAuthError` reproduzem.

O diff segue a régua:
- **Camada (§2.1):** a tela fala só com o `AuthService`. O `AuthService` continua sendo a única classe do app que chama o SDK. A tela recebe um `SignInResult` e não importa nada do `@supabase/supabase-js`.
- **Erro do SDK (§2.1):** a tradução é pelo `error.code` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.ts:22-34`), nunca pela `message`.
  - A frase em português fica no template, no mesmo padrão do `SignUpResult` da US01.
  - O erro lançado vira `failed` (`:83`) e aparece para a pessoa. Nada some em silêncio.
- **Assíncrono ↔ reativo (§2.1):** o Service devolve `Observable` (`defer` sobre a Promise do SDK).
  - A página usa `toObservable` → `exhaustMap` → `toSignal`, sem `subscribe()` manual. É o mesmo padrão de envio do `sign-up.ts` e do `route-form.ts`, como o plano pede.
  - O `effect()` é usado só para efeito colateral: navegar e apagar a senha (§2, "`effect()` para efeitos colaterais").
- **Sintaxe (§2 e regra Angular):**
  - `inject()` em todo lugar e `@if` no template.
  - Reactive Forms com `nonNullable` e `Validators.required`. O botão fica desabilitado com o formulário inválido (ID24).
  - Sem `any`, sem `standalone: true` e sem `.css` próprio.
- **Visual (`design-tokens.md` e cadastro):** a tela segue a de cadastro.
  - Classes da tela: `text-title-1`, `btn btn-primary`, `text-button`, o anel `outline-focus`, `disabled:bg-disabled disabled:text-text-disabled`, o ícone girando e o gerúndio "Entrando…".
  - O aviso de erro usa `border-error bg-danger-soft text-error`.
  - Nenhum valor solto.
- **Estrutura (§3):** a tela mora em `features/auth/sign-in/` e entra pelo `auth.routes.ts`, que já é carregado com `loadChildren`.
  - Nenhuma feature importa outra. O spec usa um `FakeMyRoutes` local para não importar `features/driver`.
- **Segredos (§5.3):** nenhuma chave e nenhuma URL nova.
- **Sugestão 3 da Tarefa 1 (`tarefa-01-decisoes-r1.md`): cumprida.**
  - O token agora é `InjectionToken<SupabaseAuth>` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/supabase.ts:9-16`), com `Pick<SupabaseClient['auth'], 'onAuthStateChange' | 'signInWithPassword'>`.
  - Por isso o `AuthService` não compila mais chamando `from()` ou `storage`, o que atende ao "apenas para o Auth" da §2.
  - O `FakeSupabase` faz `implements SupabaseAuth` e anota `readonly auth: SupabaseAuth['auth']` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/testing/fake-supabase.ts:35` e `:49`). Se faltar um método no objeto literal, o TypeScript acusa a propriedade ausente (TS2741).
  - Esse arquivo entra no `tsconfig.app.json` e nos specs, então o erro aparece tanto no `ng build` quanto no `ng test`.
- **Testes:** passam pela tela e pelo roteador de verdade (`RouterTestingHarness` em `/entrar`, campo achado pelo rótulo, `router.url`).
  - O espião fica só na fronteira com o SDK (`signInWithPassword`). Conferir o payload normalizado e "um pedido só" é o próprio CA4 e o próprio CA5, não detalhe interno.
  - O spec não chama `provideFakeSupabase`: usa o falso padrão do `providersFile`, como a triagem da Tarefa 2 decidiu.

## Sugestões (não bloqueiam)

- **O comentário do `signIn` garante uma ordem que o SDK só cumpre depois de inicializar.** Arquivo: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.ts:74-85`.
  - O comentário diz: "quando o `signed-in` chega, a conta já está na sessão".
  - No SDK instalado, o `signInWithPassword` não espera o `initialize()` (`GoTrueClient.js:929-975`).
  - Enquanto o `initialize()` roda, o `_notifyAllSubscribers` põe o `SIGNED_IN` numa fila (`:4404-4415`), que só é esvaziada no fim da inicialização (`:370-376`).
  - O caso: a resposta da entrada chega antes de o SDK terminar de ler a sessão guardada (por exemplo, uma sessão vencida sendo renovada numa rede lenta). Aí a tela recebe `signed-in` com o `signedIn()` ainda `false`. Com o `authGuard` da Tarefa 5, a ida para `/minhas-rotas` voltaria para `/entrar`.
  - Hoje a chance é pequena, e o `guestGuard` da Tarefa 5, que espera o `whenReady()`, segura o formulário até lá.
  - Proposta: o `signIn` esperar o `whenReady()` antes de chamar o SDK, por exemplo `defer(async () => { await this.whenReady(); return …signInWithPassword(…); })`. Assim a garantia não depende do guard. Se preferir deixar como está, registrar no comentário que é o `guestGuard` que segura a tela.
- **Se a navegação falhar, a tela fica em "Entrando…" para sempre.** Arquivo: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.ts:48-60`.
  - O `submitting` continua `true` com `signed-in`, e a Promise do `navigateByUrl` é ignorada.
  - Se o chunk lazy de `minhas-rotas` não carregar (a rede cai logo depois da resposta, ou um deploy novo troca o nome dos chunks), a navegação é rejeitada sem tratamento. A pessoa já entrou, mas vê o botão travado e nenhuma mensagem.
  - É a mesma escolha do `route-form.ts:161-171` e `:188-193`. Se decidirem tratar, vale tratar nas duas telas juntas, por exemplo com um `withNavigationErrorHandler` no `app.config.ts`, num lugar só.

## Observações fora do escopo deste diff

- **O aviso de erro é copiado classe por classe em cada template.** As classes `rounded-md border border-error bg-danger-soft p-4 text-body text-error` com `role="alert"` agora aparecem 7 vezes.
  - São 2 do diff em `sign-in.html:23` e `:28`, mais `sign-up.html:92`, `route-detail.html:78`, `my-routes.html:7` e `route-form.html:173` e `:179`.
  - O aviso de sucesso já tem componente próprio em `shared/ui/banner/`.
  - Candidata a Issue de manutenção: uma variante de erro do `app-banner`, para o token de erro mudar num lugar só.
- **As funções auxiliares dos testes de tela se repetem.** `field`, `button`, `fillIn` e `tap` estão copiadas em 6 specs (`sign-in`, `sign-up`, `app-shell`, `route-detail`, `my-routes` e `route-form`), com pequenas diferenças: o `tap` do `sign-in.spec.ts` espera um `setTimeout` a mais.
  - Candidata a Issue de manutenção: um arquivo de funções de teste compartilhado, junto do `core/auth/testing/`.
