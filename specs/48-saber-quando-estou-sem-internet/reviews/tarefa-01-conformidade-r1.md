# Parecer de Conformidade — Tarefa 1

**Veredito:** APROVADO

## Critérios verificados

| Critério (da spec)                                                                                                                                           | Situação          | Onde                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CA1: o aviso aparece quando a conexão cai, em qualquer tela, logo abaixo da barra do app, com o texto exato, numa faixa `surface-dark` e com `role="status"` | atendido          | `apps/web/src/app/shared/ui/offline-banner/offline-banner.ts:10-18`, `apps/web/src/app/core/layout/app-shell/app-shell.html:13-16`, `apps/web/src/app/core/http/connectivity.service.ts:15-18`, teste `app-shell.spec.ts` (caso "aparece logo abaixo do cabeçalho...") |
| CA2: o aviso já aparece quando o app abre sem conexão                                                                                                        | atendido          | `apps/web/src/app/core/http/connectivity.service.ts:9` (valor inicial vem de `navigator.onLine`), teste `connectivity.service.spec.ts` (`it.each([true, false])`)                                                                                                      |
| CA3: o aviso some quando a conexão volta, sem recarregar                                                                                                     | atendido          | `apps/web/src/app/core/http/connectivity.service.ts:15`, teste `app-shell.spec.ts` (caso "some quando a conexão volta...", que confere que a tela continua em "Outra tela")                                                                                            |
| CA8: sem internet, a falha `offline` da faixa de erro não aparece junto, e as outras falhas continuam aparecendo                                             | atendido          | `apps/web/src/app/core/layout/app-shell/app-shell.ts` (`apiProblemMessage`: `problem === 'offline' && !this.online()` devolve `null`), teste `app-shell.spec.ts` (caso CA8: `offline` não soma uma segunda faixa, `server` aparece junto com o aviso)                  |
| Fora de escopo: nada de "ping" ao servidor, nenhuma página `/sem-conexao`, nenhuma tela de `features/` alterada                                              | respeitado        | o diff mexe só em `core/http`, `core/layout/app-shell` e `shared/ui/offline-banner`, e o serviço só escuta `navigator.onLine` e os eventos da janela                                                                                                                   |
| CA4 a CA7 e CA9                                                                                                                                              | fora desta tarefa | o `OFFLINE_ACTION_HINT` (o texto do CA4) só foi declarado aqui, como o plano pede para esta tarefa, e ainda não é usado                                                                                                                                                |

Como foi conferido:

- **Testes:** `npm test -- -- --watch=false` passou: 31 arquivos e 411 testes.
- **Cor da faixa:** a classe `bg-neutral` é o token `surface-dark` (`docs/architecture.md:234`, `docs/design-tokens.md:44`, `styles.css:26`), e o teste confere essa classe.
- **Posição:** o teste confere que o elemento logo antes do aviso é o `APP-TOP-BAR`.
- **Nomes:** `offline-banner` está no glossário de `shared/ui/` (`docs/architecture.md:423`).
- **Testes que provam algo:** os testes despacham os eventos reais da janela e não mockam o serviço que estão testando. O CA8 é provado pelo `ApiStatusService` de verdade.

## Apontamentos
