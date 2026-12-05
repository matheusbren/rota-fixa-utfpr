# Decisões — Tarefa 7, rodada 1

O parecer de conformidade veio **APROVADO**. O de código veio com **um apontamento**. A
triagem foi feita pelo orquestrador em 05/12/2026, com a permissão que o Matheus deu no mesmo
dia ("Pode fazer tudo"), e ele pode mudar qualquer decisão.

Os revisores usaram os números do orquestrador: `npm test` com 28 arquivos e 367 testes, e
`npm run lint`, passando.

## Apontamentos

| Apontamento                                                                                                                                                                                                   | Decisão    | Motivo                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Depois de "Tentar de novo", a tela não muda: não mostra que está buscando, e uma nova falha não reaparece nem é anunciada de novo pelo leitor de tela (`route-detail.ts:78-83`, `route-detail.html:71-82`) | **Aceito** | A US04 (CA14) e a §2.1 pedem carregando, depois sucesso ou erro. A versão antiga da tela fazia isso, e o teste que conferia saiu nesta tarefa. Volta na rodada 2, com teste do estado durante a espera |

## Sugestões e observações

| Sugestão ou observação (resumo)                                                                      | Parecer               | Destino decidido                                                                              |
| ---------------------------------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------- |
| `RouteDetailLookup` pode vir com `import type`                                                       | código                | **Rodada 2**                                                                                  |
| Linha do `route-detail.spec.ts` acima de 100 colunas                                                 | código e conformidade | **Rodada 2**                                                                                  |
| "Salvar alterações" desligado sem o motivo ao lado                                                   | código                | **Rodada 2**: `aria-describedby` apontando para o aviso "Não achamos esta rota"               |
| Nenhum teste confere que "Tentar de novo" não cria entrada no histórico                              | código                | **Rodada 2**: um teste que lê o `Location` depois de dois toques                              |
| Dar nome ao limite de 20 voltas do `whenRequested` e dizer na mensagem que ele acabou                | código                | Candidata a Issue de manutenção no fechamento, junto da #33                                   |
| A linha de `/nao-encontrada` na §4 e o comentário do `app.routes.ts` citam só o `fixedRouteResolver` | código e conformidade | **Tarefa 6** (o `app.routes.ts` está no "Não mexe em" desta tarefa)                           |
| A spec ainda diz "Não achamos esta rota" no CA3 e na premissa                                        | conformidade          | **Tarefa 6**: a prova do CA3 confere a página não encontrada; o texto da spec é com o Matheus |
| O plano fala em "lista vazia" para o não achei; o caso real é o 406 `PGRST116`                       | conformidade          | Registrado aqui; o plano não muda                                                             |
| O foco quando "Tentar de novo" dá certo e o botão sai da tela                                        | código (observação)   | Candidata a Issue de manutenção no fechamento                                                 |
