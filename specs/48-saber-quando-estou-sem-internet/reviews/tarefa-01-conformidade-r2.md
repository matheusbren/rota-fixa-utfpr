# Parecer de Conformidade — Tarefa 1 (rodada 2)

**Veredito:** APROVADO

A Tarefa 1 atende ao CA1, CA2, CA3 e CA8. A correção pedida na rodada 1 foi feita, e o CA15 da US11 continua valendo.

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA1: quando a conexão cai, o aviso aparece logo abaixo da barra do app, com o texto exato, numa faixa `surface-dark` (`bg-neutral`) e com `role="status"` | atendido | `apps/web/src/app/shared/ui/offline-banner/offline-banner.ts:10-18`, `apps/web/src/app/core/layout/app-shell/app-shell.html` (`@if (!online())`, antes da faixa de erro), `apps/web/src/app/core/http/connectivity.service.ts:15-18`. Teste: `app-shell.spec.ts`, caso "aparece logo abaixo do cabeçalho…" (confere o texto, o `role`, a classe e que o elemento anterior é o `APP-TOP-BAR`) |
| CA2: se o app abre sem conexão, o aviso já aparece na primeira tela | atendido | `connectivity.service.ts:9`: o valor inicial vem do `navigator.onLine`. Teste: `connectivity.service.spec.ts`, `it.each([true, false])` |
| CA3: o aviso some quando a conexão volta, sem recarregar | atendido | `connectivity.service.ts:15`. Teste: `app-shell.spec.ts`, caso "some quando a conexão volta…" (a tela continua em "Outra tela") |
| CA3, apontamento aceito na rodada 1: com a conexão de volta, a falha `offline` guardada deixa de valer e as outras continuam | atendido | `apps/web/src/app/core/http/api-status.service.ts`: o `constructor` tem um `effect` que só apaga a falha na passagem de `false` para `true`, e só se ela for `offline`. Ela é lida com `untracked`. Testes: `api-status.service.spec.ts`, "deixa de ter a falha offline" e `it.each(['server','forbidden','session-expired'])` "continua com a falha %s". `app-shell.spec.ts`, "quando a conexão volta, não mostra a falha offline guardada…" e "…continua mostrando a falha server" |
| CA8: com o aviso na tela, a falha `offline` não aparece junto, e `server`, `forbidden` e `session-expired` continuam aparecendo | atendido | `app-shell.ts`, no `computed` `apiProblemMessage`: `problem === 'offline' && !this.online()` devolve `null`. Teste: `app-shell.spec.ts`, caso CA8. Ele usa o `ApiStatusService` de verdade, sem mock |
| US11 CA15 continua: com o navegador dizendo que está conectado, o pedido que falha sem rede mostra "Sem conexão…" | atendido | O `effect` não apaga a falha na primeira passada, porque `wasOnline` começa em `true`. Também não reage a um `report` novo, porque `current` é lido com `untracked`. Teste novo: `api-status.service.spec.ts`, "não apaga a falha offline avisada sem a conexão ter caído". Esse teste reprovaria uma versão ingênua que apagasse sempre que `online()` fosse `true`, porque o `TestBed.tick()` roda a primeira passada depois do `report`. Os testes que já existiam continuam passando: `app-shell.spec.ts:321-336` (`offline` mostra "Sem conexão…") e `error.interceptor.spec.ts` |
| Fora de escopo: nada de "ping" ao servidor, nenhuma página `/sem-conexao`, nenhuma tela de `features/`, nada salvo no aparelho | respeitado | O diff mexe só em `core/http/` (`api-status`, `connectivity`), `core/layout/app-shell/` e `shared/ui/offline-banner/`. O serviço só lê o `navigator.onLine` e os eventos `online` e `offline` da janela |
| CA4 a CA7 e CA9 | fora desta tarefa | O `OFFLINE_ACTION_HINT` só foi declarado, como o plano manda. As Tarefas 2 a 4 vão usá-lo |

Como conferi:
- **Diff:** li o `git diff --cached 1feb2d0` inteiro: 8 arquivos, 237 linhas a mais e 6 a menos.
- **Testes:** `npm test -- -- --watch=false` passou com 31 arquivos e 418 testes. Na rodada 1 eram 411; os 7 novos cobrem o apontamento aceito.
- **Arquivos fora da lista do plano:** `api-status.service.ts` e `.spec.ts` não estavam previstos. A mudança cabe no apontamento aceito em `tarefa-01-decisoes-r1.md`, e a triagem dessa rodada dá esse destino. Não é escopo inflado: a mudança faz só o que a triagem descreveu.
- **Glossário:** `offline-banner` está no `docs/architecture.md:423`. Nenhum termo do código diverge do glossário.

## Apontamentos

Nenhum.

Observação que não bloqueia: o `docs/architecture.md` §2.1 descreve o `errorInterceptor` como "o lugar único" que dá o estado da faixa. Agora o `ApiStatusService` também apaga a falha `offline` sozinho quando a conexão volta, e o comentário do próprio Service já diz isso. Vale incluir esse ponto no commit de documentação da história, junto com a árvore do §3 que a rodada 1 já deixou para esse commit.

### Arquivos revisados
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/api-status.service.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/api-status.service.spec.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/connectivity.service.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/connectivity.service.spec.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/error.interceptor.ts (sem mudança; usado para conferir o CA15)
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.html
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.spec.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/shared/ui/offline-banner/offline-banner.ts
