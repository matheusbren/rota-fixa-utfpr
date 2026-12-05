# Decisões — Tarefa 10, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não há o que aceitar ou
recusar: a tarefa não volta para a rodada 2.

A tarefa nasceu da primeira auditoria final (03/12/2026), que confirmou os 15 critérios de
aceite e deu NÃO PRONTO por documentação. O revisor de código não rodou `npm test`,
`npm run lint` nem `npm run build`, porque a sessão dele era somente leitura. O revisor de
conformidade rodou os três, e o orquestrador os rodou de novo antes do commit: 24 arquivos e
279 testes passando, lint limpo e pacote inicial de 608,98 kB.

O revisor de código deixou três sugestões e duas observações, e o de conformidade, duas
observações. Nenhuma sugestão foi promovida a apontamento: são ajustes de texto que não mudam o
que a tarefa entrega. Os destinos abaixo foram decididos pelo orquestrador em 03/12/2026, com a
permissão geral que o Matheus deu no mesmo dia para este projeto ("Nesse projeto voce tem
permissao pra fazer tudo que recomenda"). Ele recebe a lista no relato da tarefa e pode mudar
qualquer destino.

| Sugestão ou observação (resumo)                                                                                                                                                  | Parecer                             | Destino decidido                                                                                                                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| No `architecture.md` §2.1, "usa os tipos dele" diz menos do que o `fake-supabase.ts` faz: ele também cria duas classes de erro do SDK                                            | código (sugestão 1)                 | Issue de manutenção **#41**, item 3, para o PR de documentação da Atividade 15                                                                                                                                                                               |
| O "609 kB" do `architecture.md` §2 vai envelhecer na próxima história; datar ou arredondar                                                                                       | código (sugestão 2)                 | Issue **#41**, item 4                                                                                                                                                                                                                                        |
| O README não diz que rodar o app agora depende do Supabase (internet, e-mail da UTFPR, sem e-mail de verificação)                                                                | código (sugestão 3)                 | Issue **#41**, item 2                                                                                                                                                                                                                                        |
| A spec e a arquitetura não dizem a mesma coisa sobre quem fecha o Confirm email desligado: a spec aponta a #20, e a §2.1 fala em decisão adiada para a publicação (Atividade 16) | código (observação)                 | Fica a #20, como a spec diz: o "Quando estiver pronta" dela já pede a verificação de e-mail ligada. O corpo da #20 passa a dizer que ela só fecha com as três premissas desfeitas e que religar depende do servidor de e-mail da publicação. A spec não muda |
| A seção "Telas da Aplicação" do README ainda mostra o menu de antes do login, e não tem a tela de entrar                                                                         | código e conformidade (observações) | Issue **#41**, item 1                                                                                                                                                                                                                                        |
| O corpo da Issue #20 ainda diz que o `AuthService` é "a única classe do app que importa" o SDK, a frase que esta tarefa corrigiu no `architecture.md`                            | conformidade (observação)           | Corrigido no corpo da #20, na mesma atualização das três premissas                                                                                                                                                                                           |
