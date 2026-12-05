# Decisões — Tarefa 6, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não há o que aceitar ou
recusar: a tarefa não volta para a rodada 2.

O revisor de código deixou duas sugestões e uma observação. Os destinos abaixo foram propostos
pelo orquestrador e **aceitos pelo Matheus** em 01/12/2026 ("Pode commitar, aceito").

| Sugestão ou observação (resumo)                                                                                                                                                                                                                                                                         | Parecer | Destino decidido                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Os comentários de `app.routes.ts` e `auth.guards.ts` repetem o valor da constante ("hoje 'Minhas rotas'"), e o de `auth.routes.ts` diz que o `guestGuard` leva "para 'Minhas rotas'"; com a US08, os três ficam errados sem nada apontar para eles                                                      | código  | Commit de documentação do fechamento: os três comentários passam a citar a `SIGNED_IN_HOME` em vez do valor                                                  |
| A garantia do `safeReturnUrl` vale para o `navigateByUrl`, que sempre fica no app; um caminho com caractere de controle (`/\t/exemplo.com`) passa na conferência e o navegador o leria como endereço de fora, se um dia o resultado fosse para um `href`, para o `location` ou para o `emailRedirectTo` | código  | Candidata a Issue de manutenção: recusar caracteres de controle no `safeReturnUrl`, com um caso a mais no spec (mudar a regra do plano é decisão do Matheus) |
