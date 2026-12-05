# Parecer de Conformidade — Tarefa 3

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA15: sem conexão (status 0) mostra "Sem conexão. Confira a internet e tente de novo." | atendido | `apps/web/src/app/core/http/error.interceptor.ts:11-13`, `:53`; `apps/web/src/app/core/layout/app-shell/app-shell.ts:24`; testes `error.interceptor.spec.ts:116`, `app-shell.spec.ts:322` |
| CA15: erro do servidor (500 ou mais) mostra "O servidor não respondeu. Tente de novo em instantes." | atendido | `error.interceptor.ts:14-16`; `app-shell.ts:25`; testes `error.interceptor.spec.ts:116` (500 e 503), `app-shell.spec.ts:322` |
| CA15: 403 mostra "Você não tem permissão para fazer isso." | atendido | `error.interceptor.ts:17-19`; `app-shell.ts:26`; testes `error.interceptor.spec.ts:116`, `app-shell.spec.ts:322` |
| CA15: a frase da tela continua lá (o erro chega ao Service sem mudar) | atendido | `error.interceptor.ts:58` (`throwError(() => error)`); teste `error.interceptor.spec.ts:182` confere que é o mesmo objeto (`toBe(errorFromServer)`); os specs das telas, que montam o `appConfig` e agora passam pelo `errorInterceptor`, continuam verdes |
| CA15: a próxima resposta do servidor de dados sem esses erros apaga a faixa | atendido | `error.interceptor.ts:43-47` (sucesso) e `:50-51` (outro 4xx); testes `error.interceptor.spec.ts:158`, `:170`; `app-shell.spec.ts:340` |
| CA15 / contrato: a faixa fica entre o cabeçalho e o `<main>`, fora do `<main>`, em qualquer tela | atendido | `app-shell.html:14-18`; teste `app-shell.spec.ts:322` (o irmão anterior é `APP-TOP-BAR` e o seguinte é `MAIN`); todas as telas são filhas da `AppShell` (`app.routes.ts`) |
| CA16: o 401 encerra a sessão e mostra "A sua sessão acabou. Entre de novo." | atendido | `error.interceptor.ts:20-22`, `:55-57`; `app-shell.ts:27`; testes `error.interceptor.spec.ts:116`, `:129` (`signOut` chamado uma vez e `signedIn()` vira `false`), `:143` (as outras falhas não encerram a sessão) |
| CA16: leva para `/entrar`, com o caminho de volta numa tela que pede conta (§4) | atendido, pela casca que já existia, como o contrato manda | efeito em `app-shell.ts:83-95`, provado pelos testes de fim de sessão que já existiam em `app-shell.spec.ts:270-305`; o interceptor só chama `signOut` (`error.interceptor.ts:56`), sem navegar (plano, linhas 308-310) |
| CA16: a falha do ViaCEP não acende a faixa | atendido | `error.interceptor.ts:39-41`; teste `error.interceptor.spec.ts:197` (ViaCEP e o endereço parecido `…/rest/v11`), `:210` |
| CA16: a resposta que é assunto da tela (406, 400 do id inválido) não acende a faixa | atendido | `error.interceptor.ts:23`, `:50-51`; teste `error.interceptor.spec.ts:170` (400, 406 e 409) |
| Contrato: `is-api-request.ts`, `ApiStatusService` (`problem`, `report`, `clear`, signal privado), `inject()` no começo, registro `[authInterceptor, errorInterceptor]` | atendido | `is-api-request.ts:7-9`; `api-status.service.ts:4-23`; `error.interceptor.ts:37-38`; `app.config.ts:29`; o registro é provado em `error.interceptor.spec.ts:222` |
| Contrato: `api-status.service.spec.ts` (`problem` começa `null`, muda com `report`, volta com `clear`) | atendido | `api-status.service.spec.ts:12`, `:16`, `:24` |
| "Não mexe em" (`auth.interceptor.ts`, `core/data/`, `features/`, `app.routes.ts`, `app.spec.ts`) | atendido | `git diff 6d127e2 --stat` lista só os 9 arquivos previstos |
| `npm test` e `npm run lint` passam | atendido | 29 arquivos e 361 testes passando, entre eles os 35 desta tarefa (rodei 3 vezes, todas verdes); lint: "All files pass linting." |

## Apontamentos

---

Notas para quem chamou (fora do parecer):
- O item "com a rede desligada no navegador" do "Pronto quando" é conferência manual. Não verifiquei esse item. O que dá para ver no código está de acordo: o "Tentar de novo" de "Minhas rotas" refaz o GET, e a resposta de sucesso cai em `error.interceptor.ts:44-45` e apaga a faixa.
- Não é falha de conformidade, só um ponto para o revisor de código: o teste `error.interceptor.spec.ts:222` monta o `appConfig` sem o `provideFakeSupabase`. Por isso ele cria o cliente de verdade do Supabase (`core/auth/supabase.ts`), mesmo que o "Teste primeiro" da tarefa fale em usar o cliente falso. Sem sessão guardada, esse cliente não faz nenhuma requisição, e o `route-detail.spec.ts:72` já fazia a mesma coisa antes desta tarefa.
- Não alterei nenhum arquivo. Usei o shell só para `git diff`, `grep`, `npm test` e `npm run lint`.
