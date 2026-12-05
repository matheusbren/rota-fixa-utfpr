# Parecer de Código — Tarefa 5

**Veredito:** APONTAMENTOS

## Apontamentos (bloqueiam)

1. **Os testes da lista "Minhas rotas" passaram a depender do que a tela de publicar busca ao abrir** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/my-routes/my-routes.spec.ts:117-131` (junto com o `afterEach` da linha 135)
   - **O que o diff faz.** O `beforeEach` abre o app em `/minhas-rotas` e responde à busca da lista, como o Matheus decidiu em 01/12. Depois vai além do que a decisão descreve: toca em "Publicar uma rota fixa" (linha 130) e responde à busca de câmpus do `RouteForm` (linha 131). Só assim o toque no menu "Minhas rotas" de cada teste volta a navegar.
   - **Quem precisa do desvio.** Ele vale para os 10 casos do arquivo. Só um deles precisa chegar à lista pelo menu, vindo de outra tela: "abre pelo menu e mostra 'Carregando as suas rotas…'…" (linha 210). Os outros 9 podem tratar a própria abertura em `/minhas-rotas` como a abertura da tela, respondendo a ela do jeito que cada teste quer (lista vazia, duas rotas, falha).
   - Regra violada: "teste acoplado a detalhe de implementação, que quebra em qualquer refatoração", da lista "O que reprova" do papel do revisor. O `architecture.md` §2 ("Testes e lint", ID33) põe o teste ao lado do arquivo que ele testa. Aqui o spec da lista passa a fixar o que a tela vizinha pede à rede quando abre.
   - Prejuízo concreto: a US03 está `Ready` no PRD. O `TODO #3` de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.ts:198-199` diz que a tela de publicar vai conferir o veículo e convidar a cadastrá-lo em vez de mostrar o formulário. Quando isso entrar, os 10 casos de `my-routes.spec.ts` quebram, sem nenhuma mudança na lista. Há dois jeitos de quebrar:
     - A busca do veículo fica sem resposta, e o `httpTesting.verify()` da linha 135 a acusa. Ela conta mesmo depois de cancelada pela troca de tela, porque o `verify` é chamado sem `ignoreCancelled` (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@angular/common/fesm2022/http-testing.mjs:207-215`).
     - O convite toma o lugar do formulário, e a busca de câmpus que a linha 131 espera nem sai.

     Quem implementar a US03 vai ter de consertar o spec de outra tela. Antes deste diff, a abertura era em `/criar-conta`, tela que não busca nada ao abrir.

O que conferi:
- **Diff:** li o `git diff 9b1d83a` inteiro.
  - São 12 arquivos de código, todos no índice, mais o `plan.md` fora do índice (o registro de escopo). Fora o `plan.md`, o `git diff` sem argumento sai vazio.
  - Os 12 são os "Arquivos previstos" da Tarefa 5 mais os 3 acrescentados pelo Matheus em 01/12. Nenhum arquivo ficou de fora do que o plano permite.
- **`npm test`:** 21 arquivos e 237 testes, todos passando. A Tarefa 4 fechou com 20 e 220. Os 17 testes novos são:
  - 10 no `auth.guards.spec.ts` (o arquivo novo);
  - 5 a mais no `app.spec.ts` (de 3 para 8 casos);
  - 1 no `auth.service.spec.ts`;
  - 1 no `sign-in.spec.ts`.
- **`ng lint`:** "All files pass linting.".
- **`ng build`:** passa.
  - O pacote inicial tem 606,12 kB, abaixo do novo aviso de 700 kB (o erro continua em 1 MB).
  - O SDK saiu do chunk lazy e foi para o pacote inicial, como o registro do Matheus explica.
- **Formatação:** o `prettier --check` (que só confere, não altera) não acusou nada nos 12 arquivos.
- **Camadas e sintaxe:**
  - Os guards estão em `core/auth/` e são funções `CanActivateFn`, nunca classes (§4). Fazem o `inject()` antes do `await` e não importam o SDK (§2.1).
  - O `auth.routes.ts` (feature) importa de `core/`, o que a §3 permite.
  - O `voltar` está em português, como o `publicada` da US04 (§4). Ele chega por `input()` com o `withComponentInputBinding()`, que o `app.spec.ts` agora pega do próprio `appConfig`.
- **Destinos anteriores:**
  - O `signIn` agora espera o `whenReady()` (sugestão 1 da Tarefa 3). O teste novo do `auth.service.spec.ts` falharia sem a espera.
  - O `app.spec.ts` não repete mais o `provideFakeSupabase()` sem sessão (destino da Tarefa 2).
- **SDK instalado:** o comentário do `signIn` está certo. O `signInWithPassword` guarda a sessão e anuncia o `SIGNED_IN` antes de responder (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@supabase/auth-js/dist/module/GoTrueClient.js:965-968`).

## Sugestões (não bloqueiam)

- **O `authGuard` não roda quando se passa de uma filha de `/minhas-rotas` para outra** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/app.routes.ts:15-19`.
  - O comentário diz que o guard "vale para a lista e para as filhas". Isso só é verdade na entrada em `/minhas-rotas`.
  - O roteador reaproveita a rota-pai quando só a filha muda, e aí o `canActivate` dela não roda de novo (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@angular/router/fesm2022/_router-chunk.mjs:2430-2437`).
  - Exemplo: com a sessão encerrada em outra aba, ir de `/minhas-rotas` para `/minhas-rotas/nova` pelo menu abre o formulário sem sessão. O envio já recusa gravar sem dono, então nada é gravado.
  - O destino da sugestão 1 da Tarefa 1 já cobre o caso: na Tarefa 8, quem está atrás do `authGuard` vai para `/entrar` quando a sessão acaba.
  - Se a Tarefa 8 quiser que o próprio guard cubra a passagem entre as filhas, basta acrescentar `canActivateChild: [authGuard]` na mesma rota. Se não, o comentário pode dizer que o guard roda ao entrar em `/minhas-rotas`.
- **A tela de quem entrou está decidida em três lugares, sem um nome comum e sem `TODO`:**
  - `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/app.routes.ts:8`;
  - `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.guards.ts:27`;
  - `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.ts:64`;
  - o `safeReturnUrl` da Tarefa 6 vai ser o quarto.

  O `TODO #2` antigo da raiz apontava para a troca pela agenda. Os comentários novos dizem "enquanto a agenda (US08) não existe", mas sem `TODO #<n>`, que é como o repositório marca o que muda quando uma Issue chegar (`TODO #3`, `#5`, `#6`, `#20`). Quando a US08 chegar, uma busca pela Issue não acha nenhum dos três. Se um deles for esquecido, a entrada leva para uma tela e o `guestGuard` para outra. Uma constante em `core/auth/`, usada pelos quatro, com um `TODO` da Issue da US08, resolve. A Tarefa 6, que cria o quarto uso, é um bom lugar para fazer isso.
- **Para a Tarefa 6: o `voltar` pode chegar como lista** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.ts:27`.
  - O `voltar` é declarado `input<string>()`, mas o `withComponentInputBinding` entrega os `queryParams` como vêm (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@angular/router/fesm2022/_router-chunk.mjs:1698`). Com `?voltar=a&voltar=b`, ele chega como `string[]`.
  - Hoje isso não faz mal: o `navigateByUrl` não consegue ler a lista e cai em `/` (`_router-chunk.mjs:4755-4761`), que leva a "Minhas rotas".
  - Um `safeReturnUrl` que chame `url.startsWith('/')` lançaria um `TypeError` dentro do `effect`. A navegação não sairia, e a tela ficaria em "Entrando…".
  - Vale um caso com o parâmetro repetido no `safe-return-url.spec.ts`, ou o `safeReturnUrl` aceitar um valor de tipo desconhecido.
- **Comentário desatualizado** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.ts:51`. Ele diz "Do toque até 'Minhas rotas' abrir". Com o `voltar`, quem abre é a tela pedida.

## Observações fora do escopo deste diff

- As funções auxiliares copiadas entre specs já têm destino: Issue de manutenção, item 5 de `/home/matheus/ATVroni/rota-fixa-utfpr/specs/2-entrar-e-sair/reviews/tarefa-03-decisoes-r1.md`. Registro só que a contagem cresceu. O `app.spec.ts` ganhou cópias de `field`, `fillIn` e de um passo de entrar, e o `settle()` agora aparece no `auth.guards.spec.ts` e no `auth.service.spec.ts`. A Issue deve contar esses também.
