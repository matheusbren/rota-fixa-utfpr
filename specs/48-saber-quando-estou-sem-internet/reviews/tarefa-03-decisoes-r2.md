# Decisões — Tarefa 3, rodada 2

Os dois pareceres da rodada 2 vieram **APROVADO**, sem apontamento bloqueante. Os dois
apontamentos aceitos na rodada 1 estão resolvidos: o "envio em andamento" do CA7 tem quatro
testes novos, com o pedido sem resposta quando a conexão cai e volta, e os quatro `id`s das
frases terminam em `-offline-hint`. A tarefa fecha nesta rodada.

A triagem foi feita pelo orquestrador em 05/12/2026, com a permissão que o Matheus deu no mesmo
dia ("Voce tem permissao pra fazer tudo nessa sessao"). Ele recebe a lista no relato da tarefa e
pode mudar qualquer destino.

## Destino das sugestões e observações

| Item                                                                                                                                                              | Destino                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Código, sugestão nova: quatro asserções dos testes novos pedem `toEqual([])`, mais do que "sem a frase"                                                           | Não promovida. O CA7 pede que a frase de sem internet saia da tela, e o `expectNoOfflineHint()` da linha seguinte já prova isso. O `toEqual([])` só fica frágil se o botão em espera ganhar outra descrição, o que hoje não acontece. Comentário na Issue #50, que trata da mesma asserção nas telas de conta |
| Código, sugestões da rodada 1 (o foco perdido e o ternário aninhado)                                                                                              | Já decididas na rodada 1: Issue #49 e a Issue de manutenção do bloco da frase                                                                                                                                                                                                                                 |
| Código, observações (o `networkEvent` em 6 specs, o bloco da frase em 7 lugares, o `architecture.md` e o tamanho do `route-form.spec.ts`, agora com 2.123 linhas) | Já decididas na rodada 1                                                                                                                                                                                                                                                                                      |

## Confirmação do Matheus

Li esta triagem em 05/12/2026, depois da revisão do Guilherme no PR #58, e assumo cada decisão como minha.
