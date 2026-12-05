# Parecer de Código — Tarefa 1

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

O que conferi: o diff `git diff 9a20fff` inteiro, sem o `package-lock.json` (dele li só os pacotes novos: `@supabase/supabase-js` 2.119.2 e as dependências dele, nenhum `apps/web/node_modules` aninhado). Comparei com a §2, a §2.1 e a §5.3 do `docs/architecture.md` da `origin/chore/supabase-auth` e com as regras de `.agents/rules/01-angular-strict-rules.md`.
- `npm test`: 18 arquivos, 190 testes, todos passam.
- `npm run build`: passa, sem aviso de budget. O SDK foi para um chunk lazy de 277 kB.
- `npm run lint`: na raiz, o comando passou por um wrapper de shell do ambiente (`rtk`), que imprimiu "ESLint output (JSON parse failed…)" e saiu com código 2. Rodei `ng lint` direto em `apps/web` e o resultado foi "All files pass linting.". A falha é do wrapper, não do código.

O diff segue a régua:
- **Cliente:** `SUPABASE` é um `InjectionToken` na raiz, com `createClient` lendo o `environment`.
- **Sessão:** um signal privado, alterado só no `onAuthStateChange`, por um callback síncrono que não chama o Supabase.
- **Leituras públicas:** só `computed`/`asReadonly`. Nenhum tipo do SDK sai do `AuthService`.
- **Código:** `inject()` em todo lugar, sem `any`. A limpeza da inscrição fica no `DestroyRef`.
- **Ambientes:** os dois arquivos têm só a URL e a chave `sb_publishable_`, nenhuma `sb_secret_`.
- **Testes:** todo `.spec.ts` que chega ao `AuthService` usa o falso. O `route-detail.spec.ts` usa o `appConfig`, mas não chega ao `AuthService`.

A mudança em `my-routes.ts` e `route-form.ts`, que são arquivos da Tarefa 2, era obrigatória: o `currentUserId` passou a ser `string | null`.

## Sugestões (não bloqueiam)

- **"Sem sessão" não dá nenhum retorno visível nas duas telas.** Arquivos: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.ts:203-208` e `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/my-routes/my-routes.ts:32-36`.
  - Com `currentUserId()` nulo, "Publicar" não faz nada e não mostra nada.
  - "Minhas rotas" fica para sempre em "Carregando as suas rotas…": o `of(undefined)` é o mesmo valor que o template lê como carregando.
  - O plano pede só que a gravação e a busca não saiam sem dono, e isso está cumprido. Por isso não bloqueio. A §2.1 ("Gravação… a página mostra carregando, depois sucesso ou erro") fica arranhada.
  - Hoje, na branch, esse é o caminho de todo mundo, porque ainda não há como entrar (só na Tarefa 3).
  - Depois da Tarefa 5, sobra o caso da sessão que acaba com a tela aberta. Exemplos: um `SIGNED_OUT` vindo de outra aba (o SDK avisa as outras abas) ou o refresh token recusado.
  - Proposta: decidir num lugar só o que acontece quando a sessão acaba numa tela atrás do `authGuard` (por exemplo, ir para `/entrar?voltar=…`, na Tarefa 5 ou 8) e registrar a decisão. No mínimo, não usar o valor de "carregando" para dizer "sem sessão".
- **Os dois ramos novos (`driverId === null`) não têm teste.** São os mesmos trechos do item anterior.
  - O TypeScript obriga a checagem a existir, porque `lookupActiveByDriver` e o envio pedem `string`. Mas nenhum teste confere o comportamento escolhido: nenhuma busca, nenhum POST.
  - Nenhuma tarefa do plano prevê esse teste. Ele cabe na Tarefa 2, que já mexe em `my-routes.spec.ts` e `route-form.spec.ts`: emitir `SIGNED_OUT` e conferir com `httpTesting.expectNone(...)`.
- **O token tem o tipo do `SupabaseClient` inteiro, e o falso entra por `useExisting`.** Arquivos: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/supabase.ts:8` e `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/testing/fake-supabase.ts:10` e `:80-84`.
  - O compilador não compara um provider com o tipo do token, então ninguém confere que `FakeSupabase` bate com `SupabaseClient`.
  - Consequência 1: o `AuthService` compila chamando `supabase.from()` ou `storage`, e a §2 diz "apenas para o Auth".
  - Consequência 2: quando a Tarefa 3 puser `signInWithPassword` no `AuthService` sem pôr no falso, o erro só aparece no teste, como `TypeError: … is not a function`, e não na compilação.
  - Proposta: criar em `supabase.ts` um tipo com só o pedaço do `auth` que o app usa. Por exemplo, `{ auth: Pick<SupabaseClient['auth'], 'onAuthStateChange'> }`, crescendo a cada tarefa, como o comentário do falso já prevê. Tipar o token com ele e fazer `FakeSupabase implements` esse tipo.
- **"Nenhum teste chama o Supabase de verdade" depende de cada spec lembrar do falso.**
  - Esquecer o `provideFakeSupabase()` não quebra nada. A fábrica real cria o cliente no jsdom; com o `localStorage` vazio, ele emite `INITIAL_SESSION` com `null` e o teste passa.
  - As Tarefas 5, 8 e 9 criam ou alteram specs que vão chegar ao `AuthService`. O `app-shell.spec.ts`, por exemplo, hoje usa só `provideRouter(routes)`.
  - O builder `@angular/build:unit-test` tem a opção `providersFile` (no `angular.json`), que pode entregar o falso por padrão a todos os testes. A outra saída é fazer a fábrica real falhar em teste.
  - Se for pelo `providersFile`, conferir que o `provideFakeSupabase({ session })` de cada spec continua valendo por cima do padrão.

## Observações fora do escopo deste diff

- **Pasta do interceptor diverge entre o plano e a arquitetura.** A §3 do `architecture.md` põe o `authInterceptor` e o `errorInterceptor` em `core/http/`. A Tarefa 9 do plano prevê `core/auth/auth.interceptor.ts`. Vale resolver antes da Tarefa 9, ajustando um dos dois, para o revisor dela não apontar divergência de estrutura.
- **§5.1, "Conta pendente", está desatualizada.** Ela ainda diz que "na E2 o `db.json` simula com o campo `emailVerified`… que o `AuthService` confere ao entrar". Isso contradiz a §2.1 da versão 1.3.0 (conta pendente pelo `email_not_confirmed` do Supabase Auth) e a Tarefa 4. Candidata a ajuste do documento.
- **Cabeçalho do `architecture.md` atrasado.** Ele mostra "Versão 1.2.1 / 26/11/2026", mas a §7 já registra a 1.3.0, de 29/11/2026.
- **§4 ainda fala em `/agenda`.** A §4 diz que a raiz `/` e o `guestGuard` levam a `/agenda`. A spec justifica `/minhas-rotas` enquanto a US08 não existe, mas só promete corrigir o PRD. A §4 também precisa da nota no fechamento da história.
