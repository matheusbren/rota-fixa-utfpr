# Decisões — Tarefa 1, rodada 2

Os dois pareceres da rodada 2 vieram **APROVADO**, sem apontamento bloqueante. O apontamento
aceito na rodada 1 (a falha `offline` guardada deixa de valer quando a conexão volta) está
resolvido no `ApiStatusService`, e o CA15 da US11 continua valendo (teste novo no
`api-status.service.spec.ts`). A tarefa fecha nesta rodada.

A triagem foi feita pelo orquestrador em 05/12/2026, com a permissão que o Matheus deu no mesmo
dia ("voce tem permissao pra fazer todas suas recomendacoes nesse projeto"). Ele recebe a lista
no relato da tarefa e pode mudar qualquer destino.

## Destino das sugestões e observações

| Item                                                                                                                                                                              | Destino                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Código, sugestão 1: trocar o `effect` com `wasOnline` por um `linkedSignal`                                                                                                       | Não promovida. O `effect` funciona e tem teste (o CA15 da US11 continua valendo), e o `linkedSignal` muda a forma, não o comportamento. O único caso em que os dois diferem (a conexão cai, um pedido falha e a conexão volta antes de a reação rodar) não acontece na prática: num app sem zone.js, a reação roda logo depois do evento `offline`, bem antes de um pedido HTTP falhar, como o próprio revisor explica. Virou a Issue #52 (manutenção) |
| Código, sugestão 2: o teste do CA1 confere `bg-neutral`                                                                                                                           | Já decidida na rodada 1 (fica como está)                                                                                                                                                                                                                                                                                                                                                                                                               |
| Conformidade e código, observação: o `architecture.md` §2.1 diz que o `errorInterceptor` é o lugar único do estado da faixa, e a árvore do §3 não tem o `connectivity.service.ts` | Entra no commit de documentação da história (§2.1 e §3)                                                                                                                                                                                                                                                                                                                                                                                                |

## Confirmação do Matheus

Li esta triagem em 05/12/2026, depois da revisão do Guilherme no PR #58, e assumo cada decisão como minha.
