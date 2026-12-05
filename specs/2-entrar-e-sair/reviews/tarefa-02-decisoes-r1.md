# Decisões — Tarefa 2, rodada 1

O parecer de conformidade veio **APROVADO**. O parecer de código trouxe **um apontamento
bloqueante**. A triagem é do Matheus, feita em 30/11/2026: ele aceitou o apontamento e
promoveu a sugestão do botão a apontamento aceito ("Aceitar + sugestão (a)"). A tarefa volta
para a rodada 2, com um implementador novo.

| #   | Apontamento (resumo)                                                                                                                                                                                                                                   | Parecer                      | Decisão | Justificativa |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- | ------- | ------------- |
| 1   | O teste "usa o cliente falso do Supabase sem que o teste o escolha" está em `route-detail.spec.ts`, não ao lado do arquivo que ele testa (`src/test-providers.ts`); se esse spec um dia escolher uma sessão, o teste passa mesmo sem o `providersFile` | código                       | aceito  | —             |
| 2   | No teste "não confere nem grava a rota quando a sessão acaba com a tela aberta" (`route-form.spec.ts`), conferir que o botão "Publicar" está ligado **antes** do `SIGNED_OUT`, para o toque provar que chega ao ramo `driverId === null`               | código (sugestão, promovida) | aceito  | —             |

## Destino das outras sugestões do revisor de código

Propostos pelo orquestrador e aceitos pelo Matheus na mesma resposta da triagem.

| Sugestão (resumo)                                                                                                                                      | Destino decidido                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Três testes novos (`route-form` "sem sessão" e `my-routes` A → B e "sem sessão") fixam a tela aberta depois do `SIGNED_OUT`, que a Tarefa 8 vai trocar | Nota na Tarefa 8 do `plan.md`: esses testes serão reescritos lá (o cenário A → B passa por `/entrar`), sem perder a cobertura do CA13 |
| O `test-providers.ts` (e o `core/auth/testing/fake-supabase.ts`) é compilado pelo `tsconfig.app.json`, não pelo `tsconfig.spec.json`                   | Candidata a Issue de manutenção: mexe em dois `tsconfig` que a tarefa não previa                                                      |
| Os `provideFakeSupabase()` sem sessão de `app.spec.ts` e `sign-up.spec.ts` repetem o padrão                                                            | Saem quando a tarefa que toca cada arquivo passar por ele: `app.spec.ts` na Tarefa 5, `sign-up.spec.ts` na Tarefa 7                   |
| O `architecture.md` não diz que o cliente falso é o padrão de todos os testes                                                                          | Uma linha na §2 ("Testes e lint"), no commit de documentação do fechamento da história                                                |

Das observações fora do escopo do diff: a diferença entre `route-form.spec.ts` (URL inteira) e
`my-routes.spec.ts` (parâmetro por parâmetro) na conferência da busca das rotas ativas fica
como candidata a Issue de manutenção.
