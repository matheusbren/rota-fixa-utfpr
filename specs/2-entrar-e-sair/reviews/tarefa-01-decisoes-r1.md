# Decisões — Tarefa 1, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não há o que aceitar ou
recusar: a tarefa não volta para a rodada 2.

O revisor de código deixou quatro sugestões. Pela regra do `utf-task`, sugestão não entra na
triagem, mas o usuário pode dar destino a ela. Os destinos abaixo foram propostos pelo
orquestrador e **aceitos pelo Matheus** em 30/11/2026 ("Aceito os destinos").

| #   | Sugestão (resumo)                                                                                                                                                                | Parecer | Destino decidido                                                                                                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Sem sessão, "Publicar" não faz nada e "Minhas rotas" fica em "Carregando…" para sempre; decidir num lugar só o que acontece quando a sessão acaba numa tela atrás do `authGuard` | código  | Tarefa 8: quando a sessão acaba com a tela aberta (Sair, outra aba, sessão recusada), quem está numa tela atrás do `authGuard` vai para `/entrar` |
| 2   | Os ramos novos de "sem sessão" (`driverId === null`) em `route-form.ts` e `my-routes.ts` não têm teste                                                                           | código  | Tarefa 2: sem sessão, nenhuma busca e nenhuma gravação saem (`expectNone`)                                                                        |
| 3   | O token `SUPABASE` tem o tipo do `SupabaseClient` inteiro; o falso pode divergir do real sem o compilador avisar                                                                 | código  | Tarefa 3: o cliente passa a ter um tipo só com o pedaço do `auth` que o app usa, e o `FakeSupabase` o implementa                                  |
| 4   | "Nenhum teste chama o Supabase de verdade" depende de cada spec lembrar do falso                                                                                                 | código  | Tarefa 2: o falso passa a ser o padrão de todos os testes (`providersFile` do `angular.json`), e cada spec ainda pode escolher a sua sessão       |

Das observações fora do escopo do diff:

- **Pasta do interceptor:** a §3 do `architecture.md` põe os interceptors em `core/http/`; a
  Tarefa 9 do plano passa a prever `core/http/auth.interceptor.ts`.
- **§5.1 (conta pendente) e cabeçalho do `architecture.md` (versão 1.3.0):** corrigidos no PR
  de manutenção da documentação (`chore/supabase-auth`), que ainda não foi mesclado.
- **§4 (a raiz e o `guestGuard` levam a `/agenda`):** ajustada no commit de documentação do
  fechamento da história, junto com o PRD.
