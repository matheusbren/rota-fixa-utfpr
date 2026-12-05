# Parecer de Conformidade — Tarefa 6

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA8: com o aviso do CA1 na tela, um pedido que falha por falta de rede não acende "Sem conexão…" junto. No build de produção a falha chega como 504 do service worker e agora conta como `offline`, a causa que a casca já esconde | atendido | `apps/web/src/app/core/http/error.interceptor.ts:18`; teste em `apps/web/src/app/core/http/error.interceptor.spec.ts:136` |
| CA8: "as outras mensagens da faixa de erro continuam como estão". O 504 com conexão continua `server`, e o 500 sem conexão continua `server` | atendido | `apps/web/src/app/core/http/error.interceptor.ts:18`; testes em `apps/web/src/app/core/http/error.interceptor.spec.ts:145` e `:154` |
| CA9 (quem já entrou, com o token vencido): o app abre com a casca e o aviso do CA1, e não numa tela em branco. A espera dos guards (`whenSessionSettled`) termina quando um pedido do SDK não sai com o navegador sem conexão | atendido | `apps/web/src/app/core/auth/auth.service.ts:81-85`, `:99`; `apps/web/src/app/core/auth/auth.guards.ts:22`, `:33`; testes em `apps/web/src/app/core/auth/auth.service.spec.ts:137`, `apps/web/src/app/core/auth/auth.guards.spec.ts:138` e `:202` |
| CA9: a requisição à API não fica parada esperando o SDK | atendido | `apps/web/src/app/core/http/auth.interceptor.ts:29`; teste em `apps/web/src/app/core/http/auth.interceptor.spec.ts:142` |
| Plano, Tarefa 6: o `fetch` do SDK repassa a resposta sem avisar e, quando o pedido não sai, avisa e repassa o mesmo erro | atendido | `apps/web/src/app/core/auth/supabase.ts:31-44`, `:57`; testes em `apps/web/src/app/core/auth/supabase.spec.ts:16`, `:30` e `:43` |
| Plano, Tarefa 6: a entrada (`signIn`) continua esperando a leitura de verdade (`whenReady`) | atendido | `apps/web/src/app/core/auth/auth.service.ts:104-112`; o teste em `apps/web/src/app/core/auth/auth.service.spec.ts:137` confere que `ready` continua falso |
| Plano, Tarefa 6: a sessão guardada não é apagada e passa a valer quando o SDK a anuncia | atendido | `apps/web/src/app/core/auth/auth.service.ts:68-73`; teste em `apps/web/src/app/core/auth/auth.service.spec.ts:184` |
| Fora de escopo, "Wi-Fi sem internet": com o navegador dizendo que há conexão, nada muda | atendido | `apps/web/src/app/core/auth/auth.service.ts:82`; teste em `apps/web/src/app/core/auth/auth.service.spec.ts:154` |
| Plano, Tarefa 6, "Não mexe em: `features/`, `shared/` e a casca" | atendido | `git diff --cached a28b945 -- apps/` muda só arquivos de `core/auth/` e `core/http/`, que são os 11 arquivos previstos |
| Testes rodando | atendido | `CI=1 npm test -- --watch=false`: 32 arquivos e 455 testes passaram |
| Prova no build de produção (feita pelo orquestrador, fora do repositório) | atendido | `conferencia-depois-do-conserto/resultado.json`: com a sessão vencida, `/entrar` aparece com o aviso aos 267 ms (antes do conserto, aos 25.567 ms). Com a sessão válida, o print 3 mostra só o aviso do CA1, sem a faixa "O servidor não respondeu" que aparecia no print 3 de antes |

## Apontamentos

Nenhum.

Sobre o desvio declarado (o `reportingFetch` também avisa quando a resposta é 504, em `apps/web/src/app/core/auth/supabase.ts:40-42`): está conforme. O plano manda avisar quando "um pedido dele não sai", e a própria seção "O que a conferência no build de produção achou (05/12)" registra que, no build de produção, esse pedido chega ao app como uma resposta 504 do service worker. Sem esse aviso, o conserto do CA9 não funcionaria no build de produção, que é onde o CA9 é conferido. O efeito do aviso fica preso à condição `!this.online()` (`apps/web/src/app/core/auth/auth.service.ts:82`). Por isso um 504 vindo do próprio servidor, com o navegador conectado, não muda nada, como pede a seção "Fora de escopo". O teste `apps/web/src/app/core/auth/supabase.spec.ts:43` cobre esse caso, e o de `:16` confere que 200, 400 e 500 não avisam.
