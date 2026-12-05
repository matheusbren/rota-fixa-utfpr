# Decisões — Tarefa 3, rodada 1

O parecer de código veio **APROVADO**, com três sugestões. O de conformidade veio com
**APONTAMENTOS** (um).

A triagem foi feita pelo orquestrador em 05/12/2026, com a permissão que o Matheus deu no mesmo
dia ("Voce tem permissao pra fazer tudo nessa sessao"). Ele recebe a lista no relato da tarefa e
pode mudar qualquer destino.

| #   | Apontamento (resumo)                                                                                                              | Parecer      | Decisão | Justificativa |
| --- | --------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------- | ------------- |
| 1   | O CA7 cita "envio em andamento", e o formulário da rota não tem teste que dispare `offline` e `online` com um pedido em andamento | conformidade | aceito  | —             |
| 2   | Os quatro `id`s das frases terminam em `-offline`, e os da Tarefa 2 em `-offline-hint` (sugestão promovida a apontamento)         | código       | aceito  | —             |

## Destino das sugestões e observações

| Item                                                                                        | Destino                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Código, sugestão 1: sem internet, o foco se perde ao fechar a pergunta e no envio que falha | Não promovida. Para onde o foco vai quando o botão de destino está desligado é desenho novo, que a spec e o `architecture.md` não definem, e a frase não serve de destino, porque some quando a conexão volta. Inventar esse destino dentro da tarefa seria inchar a spec (constituição §3): o lugar dele é uma Issue. Issue #49 (bug), com a evidência do revisor |
| Código, sugestão 2: ternário aninhado no `aria-describedby` do botão de enviar              | Não promovida: é coerente com o ternário do CEP, que o arquivo já tem, como o próprio revisor diz. Entra na Issue de manutenção sobre o bloco da frase repetido, aberta no fechamento da história                                                                                                                                                                  |
| Código, sugestão 3: o nome dos `id`s das frases                                             | Promovida (linha 2 da tabela acima)                                                                                                                                                                                                                                                                                                                                |
| Código, observação: o `networkEvent` em 6 specs                                             | Comentário na Issue #33, no fechamento da história                                                                                                                                                                                                                                                                                                                 |
| Código, observação: o bloco da frase em 7 lugares                                           | Issue de manutenção, aberta no fechamento da história, com a conta fechada depois da Tarefa 4                                                                                                                                                                                                                                                                      |
| Código, observação: o `architecture.md` não cita o `ConnectivityService`                    | Já decidido na Tarefa 1: commit de documentação da história                                                                                                                                                                                                                                                                                                        |
| Código, observação: o `route-form.spec.ts` tem 2.044 linhas num `describe` só               | Comentário na Issue #33, no fechamento da história                                                                                                                                                                                                                                                                                                                 |

## O que mudou antes da revisão

O parecer de código da Tarefa 2 sugeriu, para as Tarefas 3 e 4, deixar a frase fora de regiões
`role="status"` e conferir no teste que a frase sumiu, em vez de exigir que o `aria-describedby`
desapareça (`tarefa-02-decisoes-r1.md`). Na Tarefa 3 a frase já ficava fora de região viva. O
ajudante `expectOnline` e o teste do formulário inválido foram ajustados pelo orquestrador antes
de a rodada 1 começar, e os dois revisores leram o resultado.

## Confirmação do Matheus

Li esta triagem em 05/12/2026, depois da revisão do Guilherme no PR #58, e assumo cada decisão como minha.
