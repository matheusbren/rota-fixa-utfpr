# Decisões — Tarefa 4, rodada 1

O parecer de conformidade trouxe **um apontamento**, e o de código, **dois**. O apontamento de
conformidade e o segundo de código descrevem o mesmo defeito. A triagem é do Matheus, feita em
01/12/2026: ele aceitou os três, com as correções propostas pelo orquestrador. A tarefa volta
para a rodada 2, com um implementador novo.

| #   | Apontamento (resumo)                                                                                                                                                                                                              | Parecer      | Decisão | Justificativa |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------- | ------------- |
| 1   | "E-mail reenviado" aparece sem o toque quando a pessoa tenta entrar de novo: o `resent` da tela de entrar vira `true` e não volta a `false`, então uma nova tentativa (até com outro e-mail) já mostra o reenvio                  | conformidade | aceito  | —             |
| 2   | O reenvio foi copiado do cadastro e levou junto a premissa de que não existe segunda tentativa na mesma tela; o "E-mail reenviado" sobrevive à tentativa a que pertence, e a regra do reenvio fica em duas telas da mesma feature | código       | aceito  | —             |
| 3   | A falha do reenvio some em silêncio: o `resendVerification` troca o erro por `EMPTY`, a tela não distingue "falhou" de "esperando", e o PRD §7 pede que nenhuma ação de rede falhe em silêncio; o cadastro usa o mesmo método     | código       | aceito  | —             |

## Como cada apontamento aceito deve ser corrigido (escolha do Matheus)

- **1 e 2:** o "E-mail reenviado" pertence à tentativa de entrar em que o reenvio foi pedido e
  volta a não aparecer a cada novo toque em "Entrar". Um teste prova que, depois de um reenvio,
  a tentativa seguinte com `unverified` mostra o aviso **sem** o "E-mail reenviado". Juntar a
  caixa de reenvio das duas telas num componente só fica para a **Tarefa 7**, que já mexe no
  cadastro.
- **3:** o `resendVerification` devolve um resultado com a falha (por exemplo `'sent' | 'failed'`),
  como o `signIn` e o `signUp`. Na falha, a tela de entrar **e** a de cadastro mostram
  **"Não foi possível reenviar agora. Tente de novo."**, não mostram "E-mail reenviado", e o
  botão continua disponível para outra tentativa. Como o contrato do método muda, os arquivos da
  tela de cadastro (`features/auth/sign-up/sign-up.ts`, `.html` e `.spec.ts`) entram nesta
  rodada. A frase entra no CA3 da spec no commit de documentação do fechamento da história.

## Destino das sugestões e observações

Propostos pelo orquestrador e aceitos pelo Matheus na mesma triagem ("Aceito os destinos").

| Sugestão ou observação (resumo)                                                                                                          | Parecer               | Destino decidido                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------- |
| O botão de reenvio não tem o estado "carregando" (o ícone girando e o gerúndio do `design-tokens.md`), agora que o reenvio vai pela rede | código                | Candidata a Issue de manutenção, valendo para as duas telas     |
| Com a conta pendente, "Reenviar e-mail de verificação" e "Entrar" aparecem juntos, os dois primários                                     | código                | Candidata a Issue de manutenção (decisão visual)                |
| O comentário "Na E2 o reenvio não sai pela rede" do `sign-up.spec.ts` ficou falso                                                        | código                | Sai na Tarefa 7 (se a rodada 2 não o tirar ao mexer no arquivo) |
| O `TODO #2` do `sign-up.html` diz que `/entrar` ainda não existe                                                                         | código (fora do diff) | Sai na Tarefa 7                                                 |
| Com o Confirm email ligado, o limite de dois e-mails por hora torna a falha do reenvio comum (nota do revisor de conformidade)           | conformidade          | Coberta pelo apontamento 3                                      |
