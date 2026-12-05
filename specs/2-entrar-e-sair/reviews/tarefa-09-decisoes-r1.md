# Decisões — Tarefa 9, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não há o que aceitar ou
recusar: a tarefa não volta para a rodada 2.

A tarefa foi implementada pelo Guilherme (`884c466`). A decisão dele que o plano não determinava,
conferir o endereço pelo `apiUrl` seguido de `/` e não só pelo começo, foi avaliada pelos dois
revisores como mais estreita que o texto do plano e de acordo com o CA12 e com a §2.1 do
`architecture.md`.

O revisor de código deixou três sugestões, e o de conformidade, uma observação. Os destinos
abaixo foram propostos pelo orquestrador em 03/12/2026 e **aceitos pelo Matheus** no mesmo dia
("Nesse projeto voce tem permissao pra fazer tudo que recomenda").

| Sugestão ou observação (resumo)                                                                                                                                                                                               | Parecer                   | Destino decidido                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Depois da Atividade 15, uma requisição pode sair com o token vencido: o interceptor lê o token guardado, e o SDK só o renova com a aba visível. O PostgREST responderia 401, e o `errorInterceptor` tiraria a pessoa da conta | código (sugestão 1)       | Comentário na **#20** (a migração para o Supabase), com a proposta de o interceptor pedir o token a um método do `AuthService` que usa o `getSession()`. Hoje não há prejuízo: o json-server ignora o cabeçalho |
| Duas regras do interceptor estão só no código: a barra depois do `apiUrl` e a espera pela sessão guardada antes de cada requisição                                                                                            | código (sugestão 2)       | Commit de documentação do fechamento (`architecture.md` 1.4.1, §2.1). Mover o `isApiRequest` para um arquivo comum de `core/http/` fica para quando o `errorInterceptor` nascer                                 |
| Mais uma cópia do `settle()` em `auth.interceptor.spec.ts`                                                                                                                                                                    | código (sugestão 3)       | Comentário na **#33**                                                                                                                                                                                           |
| O plano diz "começa com `environment.apiUrl`", e o código exige o `apiUrl` seguido de `/`                                                                                                                                     | conformidade (observação) | Commit de documentação do fechamento: a regra da barra entra na §2.1, que passa a ser a referência                                                                                                              |
