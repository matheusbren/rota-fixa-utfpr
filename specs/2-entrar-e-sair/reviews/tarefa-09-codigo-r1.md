# Parecer de Código — Tarefa 9

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

O que conferi:

- **Diff:** li o `git diff b79d7f88090d723f22f7910c7e4cba02cd53ad5b` inteiro.
  - São 3 arquivos, todos no índice, os mesmos dos "Arquivos previstos" da Tarefa 9: `app.config.ts`, mais `core/http/auth.interceptor.ts` (novo, 35 linhas) e `.spec.ts` (novo, 148 linhas).
  - O `specs/2-entrar-e-sair/reviews/tarefa-09-conformidade-r1.md` não está no índice e não faz parte do diff.
- **`npm test`:** 24 arquivos e 279 testes, todos passando.
  - A Tarefa 8 fechou com 23 arquivos e 270 testes. Os 9 testes a mais são todos do `auth.interceptor.spec.ts`.
  - Rodando só esse arquivo (`--include`), os 9 passam: com sessão; sem sessão; o ViaCEP; os dois endereços parecidos do `it.each`; a sessão ainda sendo lida; a renovação; a saída; e "no app".
  - Nenhuma pasta `apps/web/.vitest/` foi criada.
- **`npm run lint`:** "All files pass linting."
- **Camada e pasta (§2.1 e §3):**
  - O interceptor está em `core/http/`, a pasta que a §3 reserva para o `authInterceptor`.
  - Ele importa só de `core/auth/auth.service` e de `environments`. Não importa o SDK, e a §2.1 diz que o `AuthService` é "a única classe do app que importa o SDK".
  - Ele lê só o que o `AuthService` deixa ler: o `accessToken()` e o `whenReady()`. A §2.1 diz que esses sinais somente leitura são lidos pelos "guards, o interceptor e as telas".
  - Nada de `core/` importa de `features/`.
  - O spec importa o `app.config`, o mesmo padrão de `app.spec.ts:6`, `route-detail.spec.ts:9`, `my-routes.spec.ts:11` e `route-form.spec.ts:11`.
- **Sintaxe (§2.1 e regra Angular):**
  - É um `HttpInterceptorFn` funcional, registrado com `provideHttpClient(withInterceptors([authInterceptor]))` (`/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/app.config.ts:26`). É a forma escrita na §2.1 (ID23).
  - O `inject()` está no corpo síncrono da função, dentro do contexto de injeção.
  - Não há `any`, classe nem injeção por construtor.
- **URL (§5.3):**
  - O interceptor lê o `environment.apiUrl` (`/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/http/auth.interceptor.ts:12`). Nenhuma URL está escrita à mão.
  - O endereço do ViaCEP aparece só no teste (`auth.interceptor.spec.ts:19`), como dado de teste. Os specs que já existiam fazem o mesmo (`postal-code.service.spec.ts:8`, `route-form.spec.ts:119`).
  - No código de produção, o endereço do ViaCEP continua só no `PostalCodeService` (`postal-code.service.ts:26`).
- **Conferência do endereço** (§2.1: os interceptors "só agem nas requisições que começam por `environment.apiUrl`"):
  - O código pede o `apiUrl` seguido de `/` (`auth.interceptor.ts:11-13`). É mais rígido que o texto da §2.1, mas cabe nele.
  - Toda URL que os Services montam é `${environment.apiUrl}/<coleção>` (`fixed-routes.service.ts:124`, `campuses.service.ts:16`). Na Atividade 15 continua assim: o `apiUrl` vira a URL do projeto + `/rest/v1` (§5.3).
  - O ganho é concreto. Sem a barra, o token iria para `http://localhost:30001` ou para `http://localhost:3000.exemplo.com`. Os dois casos estão no `it.each` (`auth.interceptor.spec.ts:85-96`).
- **Tratamento de erro:**
  - O interceptor não captura nada. O erro do `next()` segue para quem fez a requisição, como a §2.1 manda enquanto o `errorInterceptor` não existe.
  - O `whenReady()` nunca rejeita (`auth.service.ts:48` e `:72-74`).
  - A espera pelo `INITIAL_SESSION` é a mesma de que os guards já dependem (`auth.guards.ts:16` e `:27`).
- **Espera da sessão:**
  - É `from(auth.whenReady())` + `switchMap` (`auth.interceptor.ts:25-34`), como diz a decisão "Interceptor" do plano. O `AuthService.signIn` usa o mesmo padrão (`auth.service.ts:83-86`).
  - O ViaCEP sai antes do `whenReady()` (`:22-24`), então não espera a sessão.
  - Se quem pediu cancelar antes de a sessão ser lida, o `from` da Promise não emite e nada sai.
- **Abstração:** o `isApiRequest` é uma função local de uma linha, que não é exportada. Ela dá nome à regra da barra e guarda o comentário que explica o motivo. Não cria camada nem indireção sem ganho.
- **Duplicação:** procurei `apiUrl`, `startsWith(` e `Authorization` em `apps/web/src`. A conferência do endereço e o cabeçalho só existem neste arquivo.
- **Testes:**
  - Conferem a requisição como ela sai do app (`HttpTestingController` e `request.headers.get('Authorization')`), não o modo como o interceptor foi escrito. Trocar o `from` + `switchMap` por outra forma de esperar não quebra nenhum deles.
  - Cada teste falharia com o defeito que ele descreve:
    - sem a espera, o teste "ainda sendo lida" acha a requisição no `expectNone` (`spec:104`);
    - sem a barra, a requisição do `it.each` sai com o cabeçalho;
    - sem o registro no `app.config.ts`, a requisição do teste "no app" (`spec:139-147`) sai sem token. É esse teste que prova que o interceptor está ligado ao app, e não só que a função funciona.
  - O único ponto de controle dos testes é a borda do SDK: `delayInitialSession`, `emitInitialSession` e `emit` do `FakeSupabase`. É o padrão da §2.
  - O `settle()` espera uma volta do `setTimeout`. Isso esvazia todas as microtarefas pendentes, então o teste não depende de quantas existem.
  - A renovação (`TOKEN_REFRESHED`) e a saída (`SIGNED_OUT`) também têm teste, e provam que o token é lido a cada requisição.

## Sugestões (não bloqueiam)

1. **Depois da Atividade 15, uma requisição pode sair com o token vencido** — `/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/http/auth.interceptor.ts:27` (`auth.accessToken()`).
   - **O que acontece:**
     - O interceptor lê o token guardado no signal, como a §2.1 desenha.
     - O SDK só renova esse token em segundo plano, e só com a aba visível. Com a aba escondida, a renovação automática para (`/home/guibondezan/rota-fixa-utfpr/node_modules/@supabase/auth-js/dist/module/GoTrueClient.js:4846-4848`; o comentário em `:4817-4818` diz que ela "runs only on focused tabs").
     - Quando a aba volta, a recuperação é assíncrona e depende da rede (`_recoverAndRefresh`, `:4825-4842`).
     - Uma requisição que sai nesse intervalo leva o JWT vencido. Exemplo: o notebook acorda depois de uma hora e a tela busca os dados de novo.
     - O próprio `supabase-js` não lê o token guardado nas requisições que ele faz. Ele pede o `auth.getSession()` a cada uma (`/home/guibondezan/rota-fixa-utfpr/node_modules/@supabase/supabase-js/dist/index.mjs:885-896`), e o `getSession()` renova o token vencido antes de devolvê-lo (`GoTrueClient.js:2537-2544`).
   - **Prejuízo hoje:** nenhum. O json-server ignora o cabeçalho (spec, "Assume que").
   - **Prejuízo depois da #20:**
     - O PostgREST responde 401 a essa requisição.
     - Com o `errorInterceptor` da §2.1 ("401 encerra a sessão e leva para `/entrar`"), a pessoa sairia da conta sem ter pedido.
   - **Proposta:** registrar na #20.
     - Uma saída que mantém o SDK só no `AuthService`: um método nele que devolve o token pelo `getSession()`.
     - O interceptor esperaria esse método, no lugar do `whenReady()` + `accessToken()`. O `getSession()` também espera a sessão guardada ser lida, então cobriria os dois casos.

2. **Duas regras do interceptor estão só no código, e não no `docs/architecture.md`** — `auth.interceptor.ts:7-13` e `:15-19`.
   - **A barra depois do `apiUrl`.** A §2.1 diz que os dois interceptors "conferem o endereço e só agem nas requisições que começam por `environment.apiUrl`". O `isApiRequest` não é exportado. Quem escrever o `errorInterceptor` lendo só a §2.1 tende a fazer um `startsWith(environment.apiUrl)` sem a barra. Para a tradução de erro o prejuízo seria pequeno, mas as duas regras ficariam diferentes.
   - **A espera pela leitura da sessão guardada** antes de qualquer requisição ao `apiUrl`. É a mesma regra dos guards, mas a §2.1 não a menciona no interceptor.
   - **Proposta:**
     - no commit de documentação do fechamento, acrescentar as duas regras à §2.1;
     - quando o `errorInterceptor` nascer, mover o `isApiRequest` para um arquivo comum em `core/http/`. Mover agora seria uma abstração para um caso só.

3. **Mais uma cópia do `settle()`** — `/home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/http/auth.interceptor.spec.ts:48-50`.
   - A mesma função já existe em `auth.guards.spec.ts:75` e em `auth.service.spec.ts:32`, e escrita direto no código em `app.spec.ts:69` e `:158`.
   - É uma linha de teste, e a correção já tem destino: o item 5 de `/home/guibondezan/rota-fixa-utfpr/specs/2-entrar-e-sair/reviews/tarefa-03-decisoes-r1.md`, um arquivo de funções de teste compartilhado ao lado de `core/auth/testing/`.
   - Registro só que a contagem cresceu, para a Issue de manutenção contar esta cópia também.

## Observações fora do escopo deste diff

- Nenhuma nova. As observações da revisão da Tarefa 8 continuam valendo: o falso que imita o `scope: 'global'` de um jeito diferente do SDK, e a §4 sem a reação da casca ao fim da sessão. Esta tarefa não as tocou.
