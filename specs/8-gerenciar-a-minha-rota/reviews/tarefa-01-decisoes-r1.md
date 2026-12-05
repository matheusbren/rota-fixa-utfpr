# Decisões — Tarefa 1, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não há o que aceitar ou
recusar: a tarefa não volta para a rodada 2.

O revisor de código rodou `npm test` (25 arquivos, 287 testes) e `npm run lint`. O de
conformidade não rodou, porque a sessão dele era somente leitura. O orquestrador rodou os dois
antes da revisão, com o mesmo resultado, e o implementador rodou o `npm run build` (abertura de
609,05 kB).

Os dois pareceres registraram três pendências que não são do diff. O estado de cada uma em
04/12/2026:

- **A spec estava em `rascunho`** quando o código foi escrito e revisado (regras 1 e 8). A linha
  de `status` é do Matheus. O commit desta tarefa só entra depois do commit de aprovação dele.
- **O `supabase/schema.sql` não tinha sido executado.** Foi executado em 04/12/2026, depois de
  os revisores começarem a ler, no SQL Editor do painel, com o Matheus logado. Não precisou de
  ajuste: o arquivo é o mesmo que os revisores leram. A conferência mostrou 13 câmpus, 13
  colunas em `fixed_routes`, RLS ligada nas duas tabelas e as 5 regras. Pela API, sem conta: os
  câmpus respondem `200` com 13 linhas, `fixed_routes` responde `[]`, e um `POST` é recusado
  (`401`, código `42501`).
- **O CA1 não foi visto no navegador com conta.** Sem conta, foi: `/rotas/<uuid que não existe>`
  e `/rotas/abc` mostram "Não achamos esta rota", e `/minhas-rotas` leva a `/entrar`. A passagem
  com conta (publicar, ver em "Minhas rotas", `apikey` e `Authorization` na aba Network, `POST`
  com 201) depende de o Matheus entrar com a conta dele e entra na "Conferência no navegador"
  do PR.

O revisor de código deixou sete sugestões e seis observações, e o de conformidade, três
sugestões. Nenhuma foi promovida a apontamento. Os destinos abaixo foram decididos pelo
orquestrador em 04/12/2026, com a permissão que o Matheus deu no mesmo dia ("voce tem permissao
pra continuar da onde paramos e fazer tudo"). Ele recebe a lista no relato da tarefa e pode
mudar qualquer destino.

| Sugestão ou observação (resumo)                                                                                                                                   | Parecer                                         | Destino decidido                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dois comentários do `fixed-routes.service.ts` dizem "até o `errorInterceptor` nascer, é aqui que a falha vira o resultado", o contrário do que a §2.1 nova diz    | código (sugestão 1)                             | **Tarefa 4**, a primeira do Matheus que edita o arquivo. O plano deixava para a Tarefa 6; adiantar evita que alguém tire o `catchError` quando a Tarefa 3 criar o interceptor                                          |
| "Só este arquivo conhece este formato" não é verdade: o arquivo de apoio dos testes declara as mesmas 13 colunas                                                  | código (sugestão 2)                             | **Tarefa 4**: acertar a frase e dizer no arquivo de apoio que a cópia é de propósito (o teste faz o papel do servidor)                                                                                                 |
| "Só ele conhece a chave" (`architecture.md` §2.1 e `auth.interceptor.ts`): o `supabase.ts` também lê a chave para criar o cliente do SDK                          | código (sugestão 3)                             | **Tarefa 6**, que já mexe no `auth.interceptor.ts` e na §2.1: a frase passa a dizer "nenhum Service escreve a chave"                                                                                                   |
| Três colunas do mapeador sem prova: em todos os testes a rota é ativa, sem data de encerramento e sem rateio                                                      | código (sugestão 4)                             | **Tarefa 4**, como primeiro teste: uma linha encerrada, com data e rateio. Fica pronto antes de a Tarefa 5 depender do `status`                                                                                        |
| O banco aceita dia repetido e o 7 (domingo) em `weekdays`, que o formulário não oferece                                                                           | código (sugestão 5)                             | Candidata a Issue de manutenção no fechamento. Nenhuma tela quebra                                                                                                                                                     |
| O `on conflict (id) do nothing` sugere que o arquivo roda duas vezes, e ele não roda                                                                              | código (sugestão 6)                             | **Tarefa 6**: o cabeçalho do `schema.sql` passa a dizer que o arquivo roda uma vez só                                                                                                                                  |
| A pasta `supabase/` não aparece na árvore da §3 do `architecture.md`, e nenhum trecho diz que o SQL e a RLS moram nela                                            | código (sugestão 7)                             | **Tarefa 6**, que já mexe na §3                                                                                                                                                                                        |
| Os testes do interceptor citam "US02, CA12", que o CA2 desta spec substitui, e os testes novos dos Services citam só a US04                                       | conformidade (sugestão 1)                       | **Tarefa 6**: citar o CA1 e o CA2 da US11                                                                                                                                                                              |
| O `on delete cascade` em `driver_id` (apagar a conta apaga as rotas dela) e as restrições além das do plano (`direction`, `status`, dias de 1 a 7, rateio `>= 0`) | conformidade (sugestão 2) e código (observação) | Ficam como estão: são coerentes com o glossário. O Matheus foi avisado do `cascade` no relato da tarefa. Quando as viagens chegarem (US07, #6), ele encosta na RN15 ("nada se apaga"): candidata a Issue no fechamento |
| Dois itens que o plano põe na Tarefa 6 já vieram aqui: o texto do `TODO #20` do conflito e o parágrafo do `authInterceptor` na §2.1                               | conformidade (sugestão 3)                       | Registrado: a Tarefa 6 não procura o que já mudou                                                                                                                                                                      |
| Pela API, sem o app, o dono consegue reabrir a própria rota encerrada, mudar o `created_at` e publicar uma rota já encerrada                                      | código (observação)                             | Candidata a Issue no fechamento. Não é vazamento entre contas, e a spec deixa "reabrir" fora                                                                                                                           |
| A arquitetura 1.5.0 descreve o que ainda não existe: o `errorInterceptor`, a rota `/nao-encontrada`, o `**` e o resolver                                          | código (observação)                             | Fecha nas Tarefas 2, 3 e 4. A auditoria final confere se o documento e o código voltaram a dizer a mesma coisa                                                                                                         |
| O README ainda manda rodar o json-server                                                                                                                          | código (observação)                             | **Tarefa 6**, como o plano já previa                                                                                                                                                                                   |
