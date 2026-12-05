# Decisões — Tarefa 5, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não há o que aceitar ou
recusar: a tarefa não volta para a rodada 2.

Os dois revisores não rodaram os testes: usaram os números do orquestrador, que rodou
`npm test` (27 arquivos, 359 testes) e `npm run lint` antes da revisão. O implementador rodou o
`npm run build` (abertura de 612,49 kB). A spec já estava `aprovada` (commit `6d127e2`, do
Matheus, de 05/12/2026).

Os pareceres registraram três pendências que não são do diff. O estado de cada uma em
05/12/2026:

- **Nenhum `PATCH` nem `DELETE` foi enviado ao Supabase com uma conta de verdade**, e nada foi
  visto no navegador com conta. O painel do Supabase mostrava nenhuma conta cadastrada no
  projeto: o Matheus cria a dele em "Criar conta". Encerrar uma rota e excluir outra, olhando a
  linha no Table Editor, entra na "Conferência no navegador" do PR. A resposta `200 []` para o
  `PATCH` e o `DELETE` que não atingem linha nenhuma é conferida no passo 6 da prova da
  Tarefa 6.
- **O texto escondido do "Editar" (`sr-only`) aparece pela primeira vez no app**, e o jsdom não
  aplica CSS. O orquestrador conferiu que a classe `sr-only` está no CSS gerado pelo build
  (`apps/web/dist/web/browser/styles-*.css`). Falta ver na tela, na mesma conferência.
- **A Tarefa 3 não está na branch**, e os comentários do Service já falam do
  `errorInterceptor`. Fecha com a Tarefa 3.

O revisor de conformidade deixou quatro sugestões, e o de código, cinco sugestões e quatro
observações. Nenhuma foi promovida a apontamento. Os destinos abaixo foram decididos pelo
orquestrador em 05/12/2026, com a permissão que o Matheus deu em 04/12/2026 ("voce tem permissao
pra continuar da onde paramos e fazer tudo"). Ele recebe a lista no relato da tarefa e pode
mudar qualquer destino.

| Sugestão ou observação (resumo)                                                                                                                                                                                      | Parecer                                         | Destino decidido                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Depois do aviso "Não achamos esta rota", "Salvar alterações" continua ligado, logo acima do aviso: salvar ali recria a rota excluída ou reabre a encerrada                                                           | conformidade (sugestão 3) e código (sugestão 1) | **Tarefa 7**: o botão fica desligado nesse estado, com uma linha no teste do "não achamos". O risco das duas abas continua aceito (triagem da Tarefa 4); aqui a tela já sabe que a rota não existe |
| O foco se perde no "não achamos" (o botão "Sim, …" sai da tela) e pode se perder na falha (o botão ficou desligado durante o envio)                                                                                  | conformidade (sugestão 2) e código (sugestão 2) | **Tarefa 7**: o foco vai para o link "Minhas rotas" no "não achamos" e para o botão de confirmar na falha, com um teste de cada caso                                                               |
| Comentários do Service e títulos de dois testes dizem "devolve a rota encerrada" e "a rota excluída", e o resultado só traz o estado                                                                                 | código (sugestão 5)                             | **Tarefa 7**: acertar os textos                                                                                                                                                                    |
| Durante o salvar, "Manter a rota", "Encerrar rota" e "Excluir rota" ficam bloqueados, e eles não enviam nada                                                                                                         | conformidade (sugestão 1)                       | Fica como está. A janela dura o tempo de uma resposta, nada é gravado nem perdido, e o bloqueio evita que a tela diga uma coisa enquanto a requisição faz outra (parecer de código, ponto b)       |
| Excluir uma rota que foi encerrada em outra aba apaga a linha e mostra "Rota excluída", e não "Não achamos esta rota"                                                                                                | conformidade (sugestão 4)                       | Fica como está: excluir vale para qualquer rota da pessoa, ativa ou encerrada, e o `DELETE` só filtra pelo id, como o plano pede. O "não achei" do CA11 é para a rota que já foi excluída          |
| O `design-tokens.md` não diz o que a borda do botão secundário vira quando ele é desligado, e diz que `danger` serve para "cancelar e encerrar", mas "Encerrar rota" é secundário (só o "Sim, encerrar" é de perigo) | código (sugestão 3)                             | **Tarefa 6**: uma linha no `docs/design-tokens.md` para cada decisão                                                                                                                               |
| A lista de classes do botão secundário está em quatro lugares                                                                                                                                                        | código (sugestão 4)                             | Candidata a Issue de manutenção no fechamento (um `@utility` no `styles.css`), junto da #32                                                                                                        |
| A resposta `200 []` do PostgREST para o `PATCH` e o `DELETE` sem linha é premissa, não foi vista                                                                                                                     | código (observação)                             | Passo 6 da prova da Tarefa 6. Se o servidor responder com erro, a tela mostra a falha em vez do "não achamos", sem quebrar                                                                         |
| O `closed_at` é a hora do aparelho de quem encerra                                                                                                                                                                   | código (observação)                             | Candidata a Issue no fechamento: a data passa a ser dada pelo banco, junto das conferências da #43                                                                                                 |
| Nenhum botão primário usa `hover:bg-primary-hover`, que o `design-tokens.md` pede                                                                                                                                    | código (observação)                             | Candidata a Issue de manutenção no fechamento. Já era assim antes desta história                                                                                                                   |
