# Decisões — Tarefa 1, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. O revisor de código deixou
três sugestões e duas observações. A primeira sugestão foi **promovida a apontamento e aceita**,
o que leva a tarefa à rodada 2 (o `utf-task.md`, Passo 5, deixa o usuário promover uma sugestão).

A triagem foi feita pelo orquestrador em 05/12/2026, com a permissão que o Matheus deu no mesmo
dia ("voce tem permissao pra fazer todas suas recomendacoes nesse projeto"). Ele recebe a lista
no relato da tarefa e pode mudar qualquer destino.

| #   | Apontamento (resumo)                                                                                                                                                                                                                  | Parecer                        | Decisão | Justificativa                                                                                                                                                                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Se um pedido falha sem rede, o `ApiStatusService` guarda `offline`; quando a internet volta, o aviso do CA1 some e a frase "Sem conexão. Confira a internet e tente de novo." aparece no lugar, falsa, até o próximo pedido dar certo | código (sugestão 1, promovida) | aceito  | Contradiz o CA3 na prática: a conexão voltou e a tela diz que não há conexão. A correção: quando a conexão volta, a falha `offline` guardada deixa de valer; as outras falhas (`server`, `forbidden`, `session-expired`) continuam até o próximo pedido |

## Destino das outras sugestões e observações

| Item                                                                                              | Destino                                                                                                                                            |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sugestão 2: o teste do CA1 confere a classe `bg-neutral`                                          | Fica como está. A spec pede a faixa `surface-dark`, e a classe é o jeito de o teste provar a cor; uma troca de token deve mesmo quebrar o teste    |
| Sugestão 3: o `OFFLINE_ACTION_HINT` mora no arquivo do componente sem ser usado por ele           | Fica como está, como o plano decidiu. As Tarefas 2 a 4 conferem lint e build ao importar só a constante                                            |
| Observação 1: `npm run lint` com "JSON parse failed" no ambiente do revisor                       | Não se reproduz: o implementador e o orquestrador rodam `npm run lint` com "All files pass linting." (o erro vem do filtro do terminal do revisor) |
| Observação 2: a árvore do `architecture.md` §3 ainda descreve `core/http/` só com os interceptors | Entra no commit de documentação da história, junto com o `connectivity.service.ts`                                                                 |

## Confirmação do Matheus

Li esta triagem em 05/12/2026, depois da revisão do Guilherme no PR #58, e assumo cada decisão como minha.
