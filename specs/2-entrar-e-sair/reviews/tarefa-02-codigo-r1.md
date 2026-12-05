# Parecer de Código — Tarefa 2

**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)

1. **O teste que protege o padrão de todos os testes está no spec de outra tela** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/search/route-detail/route-detail.spec.ts:308-313` (e os imports das linhas 10-11)
   Regra violada: `docs/architecture.md` §2, "Testes e lint": "com os testes em `*.spec.ts` ao lado do arquivo testado (ID33)". A `.agents/rules/01-angular-strict-rules.md` repete a regra ("TESTES: … com o `*.spec.ts` ao lado do arquivo testado"). O teste `usa o cliente falso do Supabase sem que o teste o escolha` não exercita a `RouteDetail`. O que ele confere é o `src/test-providers.ts` junto com o `providersFile` do `angular.json`.
   Prejuízo concreto: o teste só prova alguma coisa enquanto o `beforeEach` do `describe('RouteDetail')` não fornecer o `SUPABASE`. A tela da rota deve ser uma das próximas a precisar da sessão: a §4 diz que `/rotas/:routeId` mostra "as partes pessoais só para quem tem vaga", e a assinatura (US07) fica na feature `search`. No dia em que alguém puser `provideFakeSupabase({ session })` nesse `beforeEach`, o teste continua verde mesmo que o `providersFile` saia do `angular.json`. A garantia criada por esta tarefa (sugestão 4 da Tarefa 1) some sem que nenhum teste falhe. Além disso, quem procura o teste do `test-providers.ts` não o encontra ao lado dele. E ele herda do `describe` um `configureTestingModule` com o `appConfig` e um `httpTesting.verify()` que não têm relação com o que ele testa.
   Direção, para a triagem decidir: mover o teste para `apps/web/src/test-providers.spec.ts`, sem `configureTestingModule`, para que a única origem possível do falso seja o `providersFile`. O `include` padrão do builder (`**/*.spec.ts`, conferido em `node_modules/@angular/build/src/builders/unit-test/schema.json`) e o `tsconfig.spec.json` (`src/**/*.spec.ts`) já pegam esse caminho. O RED continua o mesmo: sem o `providersFile`, o `TestBed.inject(SUPABASE)` usa a fábrica real e devolve um `SupabaseClient`.

O que conferi:
- **Diff:** li o `git diff bb297e6` inteiro. São 5 arquivos, todos no índice, sem alteração fora dele. O `route-form.ts` e o `my-routes.ts` ficaram de fora porque já leem o `currentUserId()` desde a Tarefa 1, como o plano previa ("podem passar de primeira").
- **`npm test`:** 18 arquivos e 194 testes, todos passando. A Tarefa 1 tinha 190; os 4 novos são 1 em `route-form`, 2 em `my-routes` e 1 em `route-detail`.
- **Lint:** `npm run lint`, na raiz, passou pelo wrapper do ambiente (`rtk`), que só imprimiu "ESLint output (JSON parse failed…)". Rodei `ng lint` direto em `apps/web` e o resultado foi "All files pass linting.".
- **Formatação:** `prettier --check` nos 5 arquivos não acusou nada.
- **Mecânica do `providersFile`:** li `node_modules/@angular/build/src/builders/unit-test/runners/vitest/build-options.js`. Os providers do arquivo entram no `NgModule` passado ao `initTestEnvironment`. O TestBed recria esse módulo a cada teste, então cada teste ganha um `FakeSupabase` novo, e o que vem do `configureTestingModule` vale por cima. Os testes das contas A e B passando confirmam essa precedência.
- **Formato do arquivo:** o `test-providers.ts` segue o exemplo do guia oficial (angular.dev/guide/testing, "Global test setup and providers"), com default export de um `Provider[]`.
- **Testes novos:** os de "sem sessão" não passam no vazio. Em `my-routes`, os cartões somem depois do `SIGNED_OUT`, o que prova que o `toObservable` emitiu antes do `expectNone`. Em `route-form`, o botão depende só de `form.invalid || submitting()` (`route-form.html:187`), então o toque chega ao `submit()`.
- **Régua:** nenhum `any`, `jasmine.*`, segredo ou URL escrita à mão. As URLs dos specs saem do `environment.apiUrl`. A feature só importa de `core/`.

## Sugestões (não bloqueiam)

- **Deixar explícito que o toque do teste "não confere nem grava" chega ao `submit()`.** Arquivo: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.spec.ts:858-867`.
  - No jsdom, `click()` em botão desabilitado não dispara o evento. Se o botão estiver desligado por outro motivo, o `expectNone` passa sem que o ramo `driverId === null` (`route-form.ts:205`) rode. Cobrir esse ramo é a razão do teste (sugestão 2 da Tarefa 1).
  - Proposta: conferir que o botão está ligado **antes** do `SIGNED_OUT`. Isso prova que o formulário publicaria, sem amarrar o teste à forma como o app trata a falta de sessão.
- **Três testes novos fixam um comportamento intermediário que a Tarefa 8 vai trocar.** A decisão da Tarefa 1 (sugestão 1, destino Tarefa 8) leva para `/entrar` quem está atrás do `authGuard` quando a sessão acaba. Com isso:
  - `route-form.spec.ts:864` deve falhar no `tap(submitButton())`, porque o formulário não estará mais na tela.
  - `my-routes.spec.ts:268-277` deve falhar: depois do `SIGNED_OUT` a tela vai para `/entrar`, e o `SIGNED_IN` da conta B não leva de volta a `/minhas-rotas`. Falham a expectativa de "Carregando…" e a busca de B.
  - Hoje não há defeito. Vale registrar no plano da Tarefa 8 que esses testes serão reescritos (o cenário A → B passa por `/entrar`). Assim quem implementar não toma a falha por regressão nem perde a cobertura do CA13.
- **O `test-providers.ts` entra no programa do app, e não no dos testes.**
  - O guia do Angular (angular.dev/guide/testing) pede que o arquivo de providers esteja no tsconfig dos testes. Aqui o `tsconfig.spec.json` (linha 8) inclui só `src/**/*.d.ts` e `src/**/*.spec.ts`. O arquivo só entra no build de teste porque o builder o soma como arquivo raiz, e acaba caindo no `tsconfig.app.json` (linha 8, `src/**/*.ts`), compilado com `types: []`.
  - Hoje compila. Mas no dia em que ele usar um global do Vitest (`vi`), o `ng build` quebra por causa de um arquivo que nunca vai para o bundle.
  - Proposta: incluí-lo no `tsconfig.spec.json` e excluí-lo do `tsconfig.app.json`.
- **Dois `provideFakeSupabase()` sem sessão ficaram redundantes.** Arquivos: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/app.spec.ts:13-16` e `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.spec.ts:26`. O diff não mexeu nessas linhas, mas foi ele que tornou as chamadas redundantes.
  - Agora elas repetem o padrão. Não há prejuízo hoje, mas passam a existir dois jeitos de dizer "ninguém entrou", e quem ler pode achar que a chamada é obrigatória.
  - Proposta: tirar as chamadas ou mantê-las de propósito, e registrar a escolha.
- **O `architecture.md` não registra o novo padrão dos testes.**
  - A §2.1 diz que o cliente chega por token "para os testes trocarem o cliente por um falso", e a §2 ("Testes e lint") não diz que o falso agora é o padrão de todos os testes pelo `providersFile`.
  - Quem consultar a régua, como a constituição manda, não fica sabendo desse arquivo.
  - Proposta: uma linha na §2 ou na §2.3, no commit de documentação do fechamento da história.

## Observações fora do escopo deste diff

- **As duas specs conferem a busca das rotas ativas de jeitos diferentes.**
  - O `route-form.spec.ts:46` (`ACTIVE_ROUTES_URL`) compara a URL inteira, com os parâmetros numa ordem fixa (`?driverId=…&status=active`).
  - O `my-routes.spec.ts:87-95` compara parâmetro por parâmetro, justamente porque "a URL inteira muda com a ordem deles".
  - O diff só trocou o valor da constante; a diferença já existia. Candidata a alinhamento numa Issue de manutenção.
- **O `fake-supabase.ts`, da Tarefa 1, também é compilado com o app.** O `core/auth/testing/fake-supabase.ts` cai no programa do app pelo mesmo `include` do `tsconfig.app.json`. Se a terceira sugestão for adotada, vale excluir `src/**/testing/**` junto.
- **O `npm run lint` da raiz perde a saída no ambiente.** Passando pelo wrapper `rtk`, ele imprime "ESLint output (JSON parse failed…)" e a saída do ESLint some, como já tinha acontecido na Tarefa 1. Rodado direto, o `ng lint` passa. É problema do ambiente, não do repositório.
