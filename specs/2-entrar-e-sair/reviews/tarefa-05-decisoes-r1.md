# Decisões — Tarefa 5, rodada 1

O parecer de conformidade veio **APROVADO**. O parecer de código trouxe **um apontamento
bloqueante**. A triagem é do Matheus, feita em 01/12/2026: ele aceitou o apontamento. A tarefa
volta para a rodada 2, com um implementador novo.

Antes da revisão, o implementador tinha parado e relatado que o guard quebrava os testes do
formulário de publicar rota; o Matheus pôs `route-form.spec.ts`, `my-routes.spec.ts` e
`angular.json` na tarefa (registro no `plan.md`, Tarefa 5, "Acrescentados pelo Matheus em
01/12").

| #   | Apontamento (resumo)                                                                                                                                                                                                                                                                                                                                          | Parecer | Decisão | Justificativa |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------- | ------------- |
| 1   | O `beforeEach` de `my-routes.spec.ts` faz os 10 casos passarem pela tela de publicar rota (toca em "Publicar uma rota fixa" e responde à busca de câmpus do `RouteForm`) para o toque no menu voltar a navegar, mas só o caso "abre pelo menu" precisa disso; quando a US03 mudar o que a tela de publicar busca ao abrir, os 10 quebram sem mudança na lista | código  | aceito  | —             |

## Como corrigir (escolha do Matheus)

Só o caso "abre pelo menu e mostra 'Carregando as suas rotas…'" chega à lista vindo de outra
tela pelo menu. Os outros 9 abrem direto em `/minhas-rotas` e tratam essa abertura como a
abertura da tela, respondendo à busca da lista do jeito que cada um quer (lista vazia, duas
rotas, falha). Um arquivo só: `features/driver/my-routes/my-routes.spec.ts`.

## Destino das sugestões e observações

Propostos pelo orquestrador e aceitos pelo Matheus na mesma triagem ("Aceito os destinos").

| Sugestão ou observação (resumo)                                                                                                                                                                                     | Parecer                         | Destino decidido                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| O `authGuard` está no `canActivate` do pai `minhas-rotas` e não roda de novo na troca entre as filhas (de `/minhas-rotas` para `/minhas-rotas/nova`); o comentário diz que ele "vale para a lista e para as filhas" | código (e nota da conformidade) | Tarefa 8: `canActivateChild: [authGuard]` na mesma rota, ou o comentário passa a dizer que o guard roda ao entrar em `/minhas-rotas` |
| A tela de quem entrou (`/minhas-rotas`, enquanto a agenda da US08 não existe) está escrita em três lugares (`app.routes.ts`, `auth.guards.ts`, `sign-in.ts`), e o `safeReturnUrl` da Tarefa 6 seria o quarto        | código                          | Tarefa 6: uma constante só em `core/auth/`, usada pelos quatro, com a nota de que muda com a US08                                    |
| O `voltar` pode chegar como lista (`?voltar=a&voltar=b`), e um `safeReturnUrl` que chame `startsWith` lançaria um `TypeError` dentro do `effect`                                                                    | código                          | Tarefa 6: o `safeReturnUrl` aceita valor de tipo desconhecido, com um caso de parâmetro repetido no `safe-return-url.spec.ts`        |
| O comentário de `sign-in.ts` diz "Do toque até 'Minhas rotas' abrir", mas com o `voltar` quem abre é a tela pedida                                                                                                  | código                          | Tarefa 6, que mexe no `sign-in.ts`                                                                                                   |
| As funções auxiliares copiadas entre specs cresceram (`app.spec.ts`, `auth.guards.spec.ts`, `auth.service.spec.ts`)                                                                                                 | código (fora do diff)           | Somam na candidata a Issue de manutenção do item 5 de `tarefa-03-decisoes-r1.md`                                                     |
