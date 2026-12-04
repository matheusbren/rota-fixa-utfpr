# Parecer de Código — Tarefa 2

**Veredito:** APROVADO

Rodada 1. Revisei o `git diff --cached` (7 arquivos, lidos na versão do índice) contra o `docs/architecture.md` 1.5.0 (§3 e §4) e o `.agents/rules/01-angular-strict-rules.md`. Não rodei os testes, porque a árvore de trabalho está mudando com a Tarefa 4. Uso os números do coordenador (`npm test` com 27 arquivos e 294 testes, e `npm run lint`, os dois passando) e o build relatado pelo implementador (abertura de 610,80 kB, abaixo do aviso de 700 kB; a página num pedaço de 780 bytes). O que digo sobre o roteador e sobre o que cada teste pega vem da leitura do código e do `@angular/router` 22.2.4 instalado, sem execução. Os caminhos de código partem de `apps/web/src/app/`; os outros, da raiz do repositório.

## Apontamentos (bloqueiam)

Nenhum.

## O que foi conferido

- **Resolver, forma:** é uma função `ResolveFn<FixedRoute>` (`features/driver/fixed-route.resolver.ts:20`), com `inject()`, sem `any`, ao lado da feature que o usa, como a §4 pede. Importa só de `core/`. O tipo do Angular já aceita `FixedRoute | RedirectCommand`.
- **Resolver, os cinco casos:** a rota ativa e de quem entrou é devolvida (`:36`). O `not-found` (`:32-34`), a rota de outra conta e a rota encerrada (`:35-36`) devolvem o `RedirectCommand` para `/nao-encontrada`, com `browserUrl: state.url` (`:24-26`). O `failed` devolve o `RedirectCommand` para `/minhas-rotas`, sem `browserUrl` (`:29-31`). É o que a §4 descreve (`docs/architecture.md:521-526`). A conta é lida dentro do `map`, quando a resposta chega.
- **Resolver, o roteador:** o 22.2.4 trata o `RedirectCommand` devolvido por um resolver e aplica o `browserUrl` dele por cima das opções da navegação. O `findById` nunca termina em erro (`core/data/fixed-routes.service.ts:197-209`), então a navegação não fica presa.
- **Rotas:** o `**` é o último filho da casca (`app.routes.ts:42-45`), e o `**` do nível de cima saiu. Nenhuma rota que existia passou a ser engolida: `minhas-rotas`, `rotas` e o caminho vazio de auth vêm antes, e o roteador tenta na ordem. As duas rotas novas usam `loadComponent` (`docs/architecture.md:472-473`). Sem `canActivate`, a casca não as trata como tela que pede conta, o que bate com "público".
- **Página:** `core/layout/not-found/` é o lugar que a §4 dá. Não tem Service, `.css` nem `standalone: true`, e o seletor é `app-not-found`. As classes do `host` e do botão são as das outras telas (`features/auth/sign-up/sign-up.html:16`), todas de token. Há um `h1`, e o "Voltar ao início" é um link de verdade (`<a routerLink="/">`), com o anel de foco do `design-tokens.md`.
- **Testes:** os do resolver trocam só o Service e conferem o retorno pela parte pública do `RedirectCommand`. Tirar a conferência de dono, a de estado ou o `browserUrl` derruba um teste cada. O ajudante `resolve` aceita valor, `Promise` ou `Observable` (`features/driver/fixed-route.resolver.spec.ts:79-80`), então não quebra se o resolver virar `async`. O `app.spec.ts:94-119` passa pelo app inteiro, com e sem sessão, e confere casca, menu, título e endereço. O teste de `/criar-conta` foi mantido.

## Sugestões (não bloqueiam)

1. **`nao-encontrada` depois do caminho vazio baixa as telas de auth sem precisar** — `app.routes.ts:38-41`
   O comentário do próprio arquivo (`:13-14`) diz por que as rotas com nome vêm antes do caminho vazio. Quem cai em `/nao-encontrada` pelo resolver baixa o pedaço de entrar e criar conta; antes do caminho vazio (`:29-32`), não baixaria. O `**` precisa continuar por último. O plano pede a ordem atual, então mudar passa por ele. Nada quebra: é um pedaço a mais na rede.
2. **A rota `nao-encontrada` não muda nada que um teste consiga ver** — `app.routes.ts:38-41`
   Sem ela, o `**` abriria o mesmo componente para `/nao-encontrada`. Não é violação, porque a §4 declara as duas linhas. Vale o comentário dizer que ela existe para dar nome ao destino do resolver.
3. **O teste do resolver cria o `ActivatedRouteSnapshot` com `new`** — `features/driver/fixed-route.resolver.spec.ts:75-76`
   O construtor é interno do Angular. Funciona porque o `paramMap` sai do `params`, mas uma atualização do Angular pode quebrar o teste sem o resolver ter mudado. O `RouterTestingHarness`, com uma rota de teste, tira essa dependência. O plano escolheu conferir o retorno; fica registrado.

## Observações fora do escopo deste diff

- **Para a Tarefa 4, que liga o resolver** (leitura do roteador, sem execução):
  - Depois do redirecionamento com `browserUrl`, o `router.url` vale `/nao-encontrada`, e o endereço pedido só está no `Location`. O teste integrado tem de conferir o `Location.path()`, e não o `router.url`, como faz o `app.spec.ts:108`.
  - O roteador guarda o endereço interno no estado do histórico. Ao recarregar ou voltar para essa entrada, a página não encontrada reabre sem o resolver buscar a rota de novo. Vale conferir à mão.
  - Vindo da lista, o `failed` manda para `/minhas-rotas`, que já é o endereço atual: o roteador ignora a navegação, e a pessoa fica na lista sem ver mudança. Quem diz a causa é a faixa da Tarefa 3, e `core/http/` ainda não tem o `errorInterceptor` nesta branch.
- **§3 da arquitetura sem o `not-found`:** a árvore (`docs/architecture.md:379`) e a tabela (`:413`) listam `app-shell`, `top-bar`, `side-nav`, `footer` e `offline-page`. A §4 (`:491-492`) já põe o `not-found` em `core/layout`.
- **"Dono da rota" na §4:** o texto diz que ele é um guard da feature `driver` (`docs/architecture.md:485` e `:518`). No código, a conferência de dono está no resolver (`features/driver/fixed-route.resolver.ts:35`), e não há guard. Ou o texto muda, ou o guard nasce com a Tarefa 4.
- **Status da spec:** `specs/8-gerenciar-a-minha-rota/spec.md:3` continua `status: rascunho` no `HEAD` (o único commit do arquivo é o `09d6a7a`), e o commit da Tarefa 1 (`02d9a61`) já entrou. A regra 8 do `utf-rules.md` só deixa implementar com `status: aprovada`, e essa linha é do usuário.
