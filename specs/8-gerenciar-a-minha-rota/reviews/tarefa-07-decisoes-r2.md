# Decisões — Tarefa 7, rodada 2

Os dois pareceres da rodada 2 vieram **APROVADO**, sem apontamento. A tarefa fecha aqui.

O apontamento 1 da rodada 1 foi resolvido: depois de "Tentar de novo", o aviso sai, o botão
mostra "Buscando…" e fica desligado, e uma nova falha mostra o aviso de novo, como outro
elemento. As quatro sugestões marcadas "Rodada 2" entraram.

**Limite de TDD:** no teste do histórico, o implementador estourou as duas rodadas de TDD numa
conferência a mais que ele mesmo tinha posto (o título da tela depois do `back()`). Parou e
relatou. O orquestrador decidiu, com a permissão do Matheus de 05/12/2026 ("Pode fazer tudo"),
que o teste fica só com o `Location.path()` antes e depois do `back()`, que é a prova pedida na
triagem. O motivo de a tela não se redesenhar depois do `back()` no ambiente de teste não foi
investigado.

Os revisores usaram os números do orquestrador: `npm test` com 28 arquivos e 368 testes, e
`npm run lint`, passando.

| Sugestão ou observação (resumo)                                                            | Parecer                   | Destino decidido                                                     |
| ------------------------------------------------------------------------------------------ | ------------------------- | -------------------------------------------------------------------- |
| O título do teste do histórico diz "leva à tela de antes", e o teste confere só o endereço | código                    | **Tarefa 6**: o título passa a dizer "ao endereço de antes"          |
| O foco no "Tentar de novo" desligado durante a busca, e quando a busca dá certo            | código                    | Candidata a uma Issue de manutenção só, sobre o foco na tela da rota |
| Comentário de 117 colunas no `route-form.html`                                             | código e conformidade     | **Tarefa 6**                                                         |
| O `aria-describedby` só existe quando o botão está desligado pela rota que sumiu           | conformidade (observação) | Fica como está: é o escopo da triagem                                |
