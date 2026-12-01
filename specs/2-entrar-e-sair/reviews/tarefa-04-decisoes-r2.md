# Decisões — Tarefa 4, rodada 2

Os dois pareceres da rodada 2 vieram **APROVADO**, sem apontamento bloqueante. Os apontamentos
aceitos na rodada 1 (`tarefa-04-decisoes-r1.md`) foram corrigidos como o Matheus escolheu. A
tarefa está pronta para o commit.

Os revisores deixaram duas sugestões e uma nota. Os destinos abaixo foram propostos pelo
orquestrador e **aceitos pelo Matheus** em 01/12/2026 ("Aceito, vão para a Tarefa 7").

| Sugestão ou nota (resumo)                                                                                                                                                                               | Parecer               | Destino decidido                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| O `exhaustMap` do reenvio é da página inteira: se o reenvio de uma tentativa anterior ainda não voltou (ou travou, já que o SDK não tem tempo limite), o toque da tentativa nova é ignorado em silêncio | código e conformidade | Tarefa 7: a caixa de reenvio comum, recriada a cada tentativa, com o próprio fluxo de pedidos; teste com um `resend` que não responde |
| Só o `sent` tem teste provando que pertence à tentativa; o `failed` usa o mesmo `computed`, mas sem teste próprio                                                                                       | código                | Tarefa 7: teste de que o "Não foi possível reenviar agora. Tente de novo." some numa nova tentativa                                   |
| A frase de falha do reenvio vale para a tela de entrar e para a de cadastro, mas o CA3 só fala da tela de entrar                                                                                        | conformidade          | Commit de documentação do fechamento: a frase entra no CA3 dizendo que vale também para o cadastro (US01, CA7)                        |
