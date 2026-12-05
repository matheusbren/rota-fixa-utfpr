# Parecer de Código — Tarefa 6

**Veredito:** APROVADO

Conferido: o diff inteiro (`git diff --cached a28b945 -- apps/`, 11 arquivos), os testes (`CI=1 npm test -- --watch=false`: 32 arquivos, 455 testes, todos passando), o lint (`ng lint`: "All files pass linting"; o `npm run lint` da raiz terminou sem erro e sem mostrar nada) e a formatação (`prettier --check` nos arquivos do diff: tudo formatado). Para julgar o desenho, li no SDK instalado `_refreshAccessToken`, `_callRefreshToken`, `_recoverAndRefresh`, `__loadSession`, `_emitInitialSession` e `lib/fetch.js`, e no `ngsw-worker.js` li o `handleFetch` e o `safeFetch`.

O código respeita as camadas do §2.1. O SDK continua importado só em `core/auth/`. Só o `AuthService` troca a sessão, e os guards e o interceptor apenas leem. O `ConnectivityService` entra por `inject()` e não forma ciclo de injeção: ele não injeta ninguém de `core/auth/`. Nenhum erro é engolido: o `reportingFetch` repassa ao SDK o mesmo erro e a mesma resposta que recebeu, e o `errorInterceptor` continua devolvendo o mesmo erro. Os testes trocam o `fetch` com `vi.spyOn` e simulam a queda com o evento da janela. Nenhum fala com a rede.

### O que o implementador declarou

1. **O `reportingFetch` avisa quando a resposta é 504: correto.** No `ngsw-worker.js`, o `Driver.handleFetch` cai no `safeFetch` quando nenhum grupo de arquivos ou de dados atende o pedido, e isso também vale para os pedidos de outro endereço, como os do SDK ao `*.supabase.co`. O `safeFetch` troca a rejeição por `newResponse(null, { status: 504, statusText: "Gateway Timeout" })`. O próprio SDK também trata o 504 como falha de rede: em `lib/fetch.js`, o 504 está em `NETWORK_ERROR_CODES`, o corpo `null` faz o `json()` falhar, e o SDK lança `AuthRetryableFetchError` e tenta de novo. Avisar no 504 casa com o que o SDK faz. Um 504 de verdade do servidor com o navegador conectado só gera um aviso, e o `AuthService` o ignora (`auth.service.ts:81-85`).
2. **A ligação da `factory` do `SUPABASE` com os ouvintes não tem teste automatizado: procede, e não bloqueia.** Veja a sugestão 1.
3. **Depois de a espera terminar sem sessão, a pessoa continua em `/entrar` quando o SDK anuncia a sessão: procede, e não é regressão deste diff.** No SDK instalado, o `_emitInitialSession` chama o `__loadSession`, que diante do token vencido recebe a falha guardada do `_callRefreshToken` (`REFRESH_FAILURE_COOLDOWN_MS`, 60 s). O `INITIAL_SESSION` chega então com `null`. Antes deste diff, a pessoa já acabava em `/entrar` depois de uns 25 s. A sessão só volta depois, pelo `TOKEN_REFRESHED` do ciclo de renovação automática, e nada leva a pessoa de volta. O diff só encurta a espera. Há um caso estreito que é novo, descrito na sugestão 3.
4. **O `docs/architecture.md` ainda diz `whenReady()`: procede.** A decisão está registrada no plano, na seção de 05/12, e a documentação vai num commit próprio. Por isso não bloqueio o código, mas a régua precisa ser atualizada antes da rodada 2 da Tarefa 5. Veja a sugestão 2.

## Apontamentos (bloqueiam)

Nenhum.

## Sugestões (não bloqueiam)

1. **Teste para a ligação da `factory` com os ouvintes** (`apps/web/src/app/core/auth/supabase.ts:52-66`).
   - **O risco:** hoje o `reportingFetch` tem teste e o `AuthService` é testado com o falso, mas nada prova que o `global.fetch` chega ao módulo da conta e que o aviso alcança quem se inscreveu. Se uma atualização do `supabase-js` deixar de repassar o `global.fetch` ao `_initSupabaseAuthClient`, a correção do CA9 para de funcionar sem nenhum teste falhar. Só a conferência manual no build de produção perceberia.
   - **O teste possível, sem rede:**
     - troque o `globalThis.fetch` por um `vi.spyOn` que rejeita;
     - pegue o `SUPABASE` pelo `TestBed` sem o `provideFakeSupabase`;
     - inscreva um `vi.fn()` no `onNetworkFailure`;
     - chame `auth.resend(...)` ou `auth.signInWithPassword(...)`;
     - confira que o ouvinte foi chamado.

   O pedido não sai de verdade, então a regra "nunca chamar o Supabase de verdade" do §2.1 continua cumprida.
2. **Atualizar a régua antes da rodada 2 da Tarefa 5.** Três trechos ficaram para trás:
   - `docs/architecture.md:167-171` (§2.1, segunda regra do `authInterceptor`) e `docs/architecture.md:534-537` (§4, "Os dois esperam… (`whenReady()`)") descrevem a espera antiga. Precisam dizer que a espera agora é `whenSessionSettled()`, que ela termina também quando um pedido do SDK não sai com o navegador sem conexão, e que o `signIn` continua esperando o `whenReady()`.
   - O §2.1 (`docs/architecture.md:175-176`) diz que "falta de rede vira 'Sem conexão'". Vale registrar ali que, no build de produção, a falta de rede chega como 504 vinda do service worker, e que com o navegador sem conexão esse 504 também é `offline`.

   Sem isso, a próxima tarefa que mexer nos guards terá uma régua que contradiz o código.
3. **Um caso estreito em que o diff manda para `/entrar` quem ainda tem token válido** (`apps/web/src/app/core/auth/auth.service.ts:81-85`).
   - **Como acontece:** o SDK tenta renovar o token já nos últimos 90 s de validade (`EXPIRY_MARGIN_MS`). Se a pessoa abre o app sem internet nessa janela, o pedido falha, a espera dos guards termina e o `authGuard` manda para `/entrar`. Uns 25 s depois, o `__loadSession` devolve a sessão guardada, porque o token ainda vale (`GoTrueClient.js:2563-2571`), e o `INITIAL_SESSION` chega com ela. A pessoa fica em `/entrar` com a casca mostrando o menu de quem entrou e "Sair", e o caminho de volta se perde.
   - **O tamanho:** é raro, cerca de 90 s em cada hora, e o mesmo efeito do item 3 das declarações. Fica como candidato à mesma Issue de manutenção da casca, que deveria reagir também ao início da sessão estando em `/entrar`. Vale uma linha no comentário do `whenSessionSettled` para o caso não parecer impossível.
4. **A regra "504 do service worker = falta de rede" está em dois lugares** (`apps/web/src/app/core/auth/supabase.ts:21` e `apps/web/src/app/core/http/error.interceptor.ts:18`). Um usa a constante nomeada `SERVICE_WORKER_NO_NETWORK_STATUS`, e o outro usa o `504` solto. Hoje o efeito é pequeno, porque os comentários dos dois apontam para o `safeFetch`. Mas se o comportamento do service worker mudar, alguém vai trocar um lugar e esquecer o outro. Uma constante única em `core/http/`, que o `supabase.ts` importe, resolve.
5. **Para quem for mexer no `reportingFetch` depois** (`apps/web/src/app/core/auth/supabase.ts:61-63` e `:37` e `:41`). O `onNetworkFailure` não devolve como cancelar a inscrição, ao contrário do `onAuthStateChange`, que o `AuthService` cancela no `DestroyRef`. Com o `AuthService` sendo único no app, não há vazamento, mas a assimetria deveria estar escrita no comentário da interface. E o ouvinte roda dentro do caminho do `fetch`: se um dia um ouvinte lançar erro, o SDK recebe esse erro no lugar da resposta ou do erro original. Rodar cada ouvinte protegido, ou deixar a regra escrita, evita a surpresa.

## Observações fora do escopo deste diff

- **A casca só reage ao fim da sessão** (`apps/web/src/app/core/layout/app-shell/app-shell.ts:93-105`, já existia). Quem está em `/entrar` quando a sessão passa a valer, pelo `TOKEN_REFRESHED` depois de a conexão voltar ou pelo caso da sugestão 3, continua na tela de entrar, com o menu de quem entrou. É candidata a Issue de manutenção: a casca (ou o `guestGuard`, de novo) deveria levar a pessoa ao `SIGNED_IN_HOME`, ou ao `voltar`, quando a sessão começa estando em `/entrar`.
- **O `npm run lint` da raiz terminou sem erro e sem mostrar nada** no ambiente desta revisão. O `ng lint` em `apps/web` mostrou o resultado normalmente. Vale conferir se o script da raiz está engolindo a saída do ESLint.
