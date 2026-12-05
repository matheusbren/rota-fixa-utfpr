# Parecer de Código: Tarefa 3

**Veredito:** APROVADO

O que fiz: li `docs/architecture.md` (§2, §2.1, §3 e §4), o contrato da Tarefa 3 no `plan.md` (linhas 243 a 330), a CA15 e a CA16 da spec, `.agents/rules/01-angular-strict-rules.md` e o diff inteiro (`git diff 6d127e2`). O diff mexe em 9 arquivos, todos previstos no plano. Não toca em nada da lista "Não mexe em": `auth.interceptor.ts`, `core/data/`, `features/`, `app.routes.ts` e `app.spec.ts` ficaram de fora.
- `npm test -- --watch=false`: 29 arquivos e 361 testes passam.
- `npm run lint`: "All files pass linting."

## Apontamentos (bloqueiam)

Nenhum. Conferi cada item da lista "O que reprova" do revisor-codigo.md:
- **Camada:** a casca injeta só o `ApiStatusService`, com `inject()`, e não fala com o servidor. O estado é um signal privado exposto com `asReadonly()`, como pede a §2.1. Nenhum arquivo de `core/` importa de `features/`.
- **Sintaxe:** usa `@if (...; as message)`, `computed()`, `inject()`, `HttpInterceptorFn` e o registro com `withInterceptors`. Não há `*ngIf`, injeção pelo construtor nem `any`.
- **Segredo ou URL de ambiente no código:** não há. O `is-api-request.ts` lê o `environment.apiUrl` com a regra da barra.
- **Erro engolido:** não há. O `catchError` devolve o mesmo erro com `throwError(() => error)`, e um teste prova isso pela identidade (`toBe(errorFromServer)`).
- **Contrato do plano:** os nomes públicos são os do plano (`ApiProblem`, `problem`, `report`, `clear`). Os dois `inject()` ficam no começo da função (`error.interceptor.ts:37-38`). A tabela de classificação está completa: status 0, 500 ou mais, 403, 401 com `signOut()` e sem navegar, e `clear()` no sucesso e no outro 4xx. A faixa fica entre o `<app-top-bar>` e o `<main>`, fora dele. As cores são todas tokens (`bg-danger-soft`, `text-error`, `border-error`, `text-body`; `danger` sobre `danger-soft` dá 5,6:1 no design-tokens.md) e repetem o padrão dos avisos de erro das telas.
- **Duplicação:** a cópia do `isApiRequest` está autorizada pelo plano até a Tarefa 6, então não entra. As quatro frases existem só em `app-shell.ts`, e o `Record<ApiProblem, string>` faz o compilador exigir as quatro.
- **Teste que vale de verdade:** o teste "no app" (`error.interceptor.spec.ts:222-228`) usa o `appConfig.providers` real. Se o interceptor sair do `app.config.ts`, esse teste fica vermelho, e é ele que impede a suíte de passar com o interceptor desligado no app.

## Sugestões (não bloqueiam)

1. **`signOut()` sem tratar a Promise:** `apps/web/src/app/core/http/error.interceptor.ts:56`. O `auth.signOut()` devolve uma Promise que ninguém espera nem trata. Se o SDK lançar um erro (o armazenamento do navegador falhando, por exemplo), ele vira uma rejeição sem tratamento. Não some em silêncio, porque o `provideBrowserGlobalErrorListeners` registra. A casca já faz o mesmo (`app-shell.ts:111`), então o padrão é consistente. Um `void auth.signOut()` com uma linha dizendo que quem reage é a sessão, não a Promise, deixaria isso escrito.

2. **O tipo do `catchError` afirma mais do que garante:** `apps/web/src/app/core/http/error.interceptor.ts:48`. Hoje o `errorInterceptor` é o último da lista, então só chega `HttpErrorResponse` do backend. Se um dia entrar um interceptor depois dele, um erro de outro tipo seria tratado como "assunto da tela" e apagaria a faixa. Um `if (!(error instanceof HttpErrorResponse)) return throwError(() => error);` deixaria isso explícito.

3. **O teste do registro está no spec do interceptor:** `apps/web/src/app/core/http/error.interceptor.spec.ts:17` e `:222-228`. Ele confere o `app.config.ts` e por isso importa a configuração do app inteiro, rotas incluídas, dentro de um spec de `core/http/`. Pela §2 (ID33), o lugar natural seria um `app.config.spec.ts` ao lado do arquivo testado. Entendo que o `app.spec.ts` é da Tarefa 2. O teste tem valor e pode ficar onde está.

4. **O teste da posição da faixa depende da vizinhança exata no DOM:** `apps/web/src/app/core/layout/app-shell/app-shell.spec.ts:335-336`. O `previousElementSibling` e o `nextElementSibling` quebram se alguém envolver a faixa num `<div>` de layout, e o contrato ("entre o cabeçalho e o `<main>`, fora dele") continuaria valendo. Comparar a posição com `compareDocumentPosition` contra o `app-top-bar` e o `main` prova o mesmo contrato com menos acoplamento. O plano pede exatamente essa posição, por isso fica como sugestão.

5. **Para o revisor de conformidade ou para o usuário, sobre comportamento:** a faixa só apaga com uma resposta do servidor de dados. Depois de um 401, a pessoa entra de novo pelo SDK, que não passa pelo `HttpClient`, e "A sua sessão acabou. Entre de novo." continua acesa até a primeira requisição da tela seguinte. O mesmo vale para qualquer faixa numa tela que não faz requisição (`/entrar`, a página não encontrada). A CA15 permite isso ("a requisição seguinte..."), então é só para saber.

## Observações fora do escopo deste diff

- A árvore da §3 do `docs/architecture.md` (linha 378: `http/  # authInterceptor, errorInterceptor`) não cita o `ApiStatusService` nem o `is-api-request.ts`, que passam a morar em `core/http/`. A §2.1 também não dá nome ao `ApiStatusService`. Vale incluir as duas coisas na atualização da §2.1 e da §3 prevista para a Tarefa 6.
- O `docs/design-tokens.md:171` descreve, para a agenda sem conexão (US17), uma "faixa escura" com outra frase "Sem conexão...". Quando a US17 chegar, podem aparecer duas faixas de "Sem conexão" com cores diferentes (a vermelha global e a escura da agenda). É candidata a decisão na spec da US17 ou a uma Issue de manutenção.

Arquivos revisados:
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/http/error.interceptor.ts
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/http/error.interceptor.spec.ts
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/http/api-status.service.ts
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/http/api-status.service.spec.ts
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/http/is-api-request.ts
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/app.config.ts
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.ts
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.html
- /home/guibondezan/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.spec.ts
