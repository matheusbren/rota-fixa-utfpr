# Decisões — Tarefa 4, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. A tarefa fecha na rodada 1.

O que as triagens das Tarefas 2 e 3 decidiram para esta tarefa foi para o despacho do
implementador: a frase fora de região viva, os `id`s terminados em `-offline-hint`, o teste que
confere que a frase saiu das descrições do botão, sem exigir que o atributo suma, e a prova da
busca em andamento do CA7 na tela da rota.

A triagem foi feita pelo orquestrador em 05/12/2026, com a permissão que o Matheus deu no mesmo
dia ("Voce tem permissao pra fazer tudo nessa sessao"). Ele recebe a lista no relato da tarefa e
pode mudar qualquer destino.

## Destino das sugestões e observações

| Item                                                                                                                                                        | Destino                                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Código, sugestão 1: o `failToLoad` é a sexta cópia da mesma falha em `route-detail.spec.ts`, e o nome `offline` dos testes antigos se confunde com o evento | Não promovida: o conserto mexe em testes da US11, fora desta história. Comentário na Issue #33 (feito)                                            |
| Código, sugestão 2: o primeiro teste de `route-detail.spec.ts` guarda o botão antes dos eventos de rede                                                     | Não promovida: o teste prova o CA6 e o CA7 como está, e o risco só existe se o template passar a recriar o botão. Comentário na Issue #50 (feito) |
| Código, observação: o `networkEvent` em 8 specs e o `descriptionsOf` em 3                                                                                   | Comentário na Issue #33, com os números finais da história (feito)                                                                                |
| Código, observação: o bloco da frase em 9 lugares, em 5 telas                                                                                               | Issue #51 (manutenção), que leva também o ternário aninhado do `aria-describedby` do formulário da rota                                           |

## Confirmação do Matheus

Li esta triagem em 05/12/2026, depois da revisão do Guilherme no PR #58, e assumo cada decisão como minha.
