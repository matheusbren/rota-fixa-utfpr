# Decisões — Tarefa 6, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. A tarefa fecha na rodada 1.

Os dois revisores julgaram o desvio declarado pelo implementador (o `fetch` do SDK avisa também
quando a resposta é 504, porque no build de produção o service worker do Angular transforma o
pedido que não sai numa resposta 504) e o acharam conforme. Antes da revisão, o orquestrador
conferiu o conserto no build de produção: com o token vencido e sem internet, "Entrar" com o
aviso apareceu em 0,27 s (antes, 25,5 s de tela em branco); com o token válido, a faixa "O
servidor não respondeu" não apareceu mais junto do aviso. A conferência entra no registro da
Tarefa 5, na rodada 2.

A triagem foi feita pelo orquestrador em 05/12/2026, com a permissão que o Matheus deu no mesmo
dia ("Voce tem permissao pra fazer tudo nessa sessao"). Ele recebe a lista no relato da tarefa e
pode mudar qualquer destino.

## Destino das sugestões e observações

| Item                                                                                                                     | Destino                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Código, sugestão 1: falta um teste da ligação da `factory` do `SUPABASE` com os ouvintes                                 | Issue #57 (manutenção)                                                                                                                    |
| Código, sugestão 2: o `architecture.md` (§2.1 e §4) ainda descreve a espera antiga e não fala do 504                     | Aceita: entra no commit de documentação da história, antes da rodada 2 da Tarefa 5                                                        |
| Código, sugestão 3: nos últimos 90 s do token, quem abre sem internet vai para `/entrar` e lá fica quando a sessão volta | Issue #56 (bug, manutenção), junto da observação da casca                                                                                 |
| Código, sugestão 4: a regra "504 do service worker = falta de rede" em dois lugares                                      | Issue #57                                                                                                                                 |
| Código, sugestão 5: o contrato do `onNetworkFailure` (sem cancelar a inscrição; ouvinte dentro do `fetch`)               | Issue #57                                                                                                                                 |
| Código, observação: a casca só reage ao fim da sessão                                                                    | Issue #56                                                                                                                                 |
| Código, observação: o `npm run lint` da raiz terminou sem mostrar nada                                                   | Não procede: neste ambiente um hook resume a saída dos comandos; o `ng lint` mostra "All files pass linting", e os dois terminam sem erro |

## Confirmação do Matheus

Li esta triagem em 05/12/2026, depois da revisão do Guilherme no PR #58, e assumo cada decisão como minha.
