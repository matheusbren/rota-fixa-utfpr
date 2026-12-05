# Plano — Issue #8

## Decisões técnicas

### Como o trabalho se divide

- **Uma branch e um PR só:** `feature/8-gerenciar-a-minha-rota`, que parte de `a2ca9e7` (o topo
  da US02), com as 6 tarefas.
- **Mudança de 05/12/2026, dois PRs:** o enunciado completo da Atividade 15 só abriu nesse dia.
  Ele pede a troca dos services como tarefa técnica, num PR de manutenção, e a história em
  outro. Por isso a Tarefa 1 foi levada, com o mesmo código, para a branch
  `chore/20-dados-no-supabase` (#20), junto com a saída do json-server e do README, que estavam
  na Tarefa 6. Esse PR é mesclado antes; depois a `develop` entra nesta branch, e o PR da
  história mostra só o que é da história. Entrou também a Tarefa 7 (CA17, a emenda da spec),
  que roda antes da Tarefa 6.
- **Quem faz:** Matheus, tarefas 1, 2, 4, 5 e 6; Guilherme, tarefa 3.
- **Ordem:** 1 → 2 → 4 → 5 → 6. A Tarefa 3 corre em paralelo desde o começo: parte de
  `a2ca9e7` e não espera ninguém. A Tarefa 4 precisa da 1 e da 2 já na branch. A Tarefa 6
  precisa de todas.

```text
Matheus:    Tarefa 1 → Tarefa 2 → Tarefa 4 (precisa da 1 e da 2) → Tarefa 5 → Tarefa 6 (precisa de todas)
Guilherme:  Tarefa 3 (parte de a2ca9e7, sem esperar ninguém)
```

- **Para não dar conflito:** cada tarefa tem a linha "Não mexe em". As Tarefas 1, 2 e 3 não
  tocam nos mesmos arquivos, de propósito. Todos trabalham na mesma branch: antes de começar e
  antes de enviar, cada um faz `git pull`.
- **Para conferir no navegador:** enquanto a Tarefa 1 não estiver na branch, o app lê os dados
  do json-server (`npm run api` num terminal e `npm start` em outro, como hoje). Depois dela,
  basta o `npm start`, com internet. Os testes não precisam de nenhum dos dois.
- **Testes:** os testes de dados continuam com o `HttpTestingController`, o servidor de mentira
  do próprio Angular. O cliente falso do Supabase (`core/auth/testing/fake-supabase.ts`) só
  imita a conta e a sessão, e não muda. Nenhum teste fala com o Supabase de verdade.
- **O que só o Matheus faz:** rodar o SQL no painel do Supabase, criar a conta B e fazer a
  prova das duas contas, dar o OK para apagar o `db.json` e marcar o `docs/checklist.md`.
- Os caminhos sem pasta na frente ficam em `apps/web/src/app/` (`core/...`, `features/...`,
  `app.routes.ts`).

### O banco (Tarefa 1)

- **O SQL não está neste plano.** Ele mora em `supabase/schema.sql`, na raiz do repositório,
  que a Tarefa 1 cria: as tabelas, as permissões, as regras por linha (RLS) e os 13 câmpus. O
  banco não lê esse arquivo: ele é a cópia versionada do que o Matheus cola no SQL Editor do
  painel.
- **Duas tabelas:** `campuses`, com o id em texto (o mesmo do `db.json`, como `guarapuava`), e
  `fixed_routes`, com o id `uuid` gerado pelo banco. As outras tabelas do `architecture.md`
  §5.2 ainda não têm tela e não são criadas.
- **Regras por linha (RLS):** o banco decide, linha por linha, quem lê e quem muda.

| Tabela         | Ler                               | Criar                       | Alterar   | Apagar    |
| -------------- | --------------------------------- | --------------------------- | --------- | --------- |
| `campuses`     | qualquer pessoa, com ou sem conta | ninguém pela API            | ninguém   | ninguém   |
| `fixed_routes` | só o dono                         | só em nome da própria conta | só o dono | só o dono |

- **O visitante recebe lista vazia, e não erro.** Ele pode consultar `fixed_routes`, mas
  nenhuma regra o deixa ver linha alguma. É isso que faz a tela mostrar "Não achamos esta rota"
  (CA3) em vez de uma mensagem de falha.
- **O que o banco preenche:** `id`, `status` (`active`), `created_at` e, se faltar, o
  `driver_id` (a conta de quem fez a requisição). As regras do formulário também viram
  restrição no banco: vagas de 1 a 4, de 1 a 5 dias, e o tamanho do bairro e do ponto de
  encontro.

### Colunas do banco x campos do modelo

As colunas ficam em snake_case (`driver_id`) e os modelos continuam em camelCase (`driverId`).
`Campus` e `FixedRoute`, em `core/models/`, não mudam. A tradução mora só no
`fixed-routes.service.ts`, em duas funções puras: `toFixedRoute(linha)`, na leitura, e
`toFixedRouteRow(...)`, na gravação.

| Coluna de `fixed_routes` | Campo de `FixedRoute` | Observação                                                                |
| ------------------------ | --------------------- | ------------------------------------------------------------------------- |
| `id`                     | `id`                  | `uuid`, gerado pelo banco                                                 |
| `driver_id`              | `driverId`            | o id da conta do Supabase Auth                                            |
| `campus_id`              | `campusId`            | texto, como `guarapuava`                                                  |
| `direction`              | `direction`           | `to_campus` ou `from_campus`                                              |
| `neighborhood`           | `neighborhood`        | de 3 a 60 caracteres                                                      |
| `meeting_point`          | `meetingPoint`        | de 5 a 120 caracteres                                                     |
| `weekdays`               | `weekdays`            | lista de números, de 1 (segunda) a 7 (domingo)                            |
| `departure_time`         | `departureTime`       | o banco devolve `07:30:00`; o mapeador corta os segundos (`.slice(0, 5)`) |
| `seats`                  | `seats`               | de 1 a 4                                                                  |
| `suggested_fare_cents`   | `suggestedFareCents`  | `null` é "a combinar"                                                     |
| `status`                 | `status`              | `active` ou `closed`                                                      |
| `closed_at`              | `closedAt`            | `null` na rota ativa; o banco exige a data na rota encerrada, e só nela   |
| `created_at`             | `createdAt`           | preenchido pelo banco                                                     |

A tabela `campuses` tem as colunas `id`, `name` e `city`, os mesmos nomes do modelo: o
`toCampus` não muda.

### O endereço e os cabeçalhos (Tarefa 1)

- **O endereço:** nos dois arquivos de `apps/web/src/environments/`, o `apiUrl` passa de
  `http://localhost:3000` para `https://sbjiwxsmafbvqzeqxfld.supabase.co/rest/v1`. Os Services
  continuam montando `${environment.apiUrl}/fixed_routes`.
- **O `authInterceptor`** passa a pôr também o `apikey` (a `environment.supabasePublishableKey`),
  sempre que a requisição vai ao servidor de dados:

| Quem pede                            | Cabeçalhos                                 | Papel no banco  |
| ------------------------------------ | ------------------------------------------ | --------------- |
| Quem entrou                          | `apikey` + `Authorization: Bearer <token>` | `authenticated` |
| Visitante, sem sessão                | só `apikey`                                | `anon`          |
| Requisição a outro servidor (ViaCEP) | nenhum dos dois                            | —               |

- Só o `authInterceptor` conhece a chave. Nenhum Service a usa. O visitante não manda
  `Authorization`.
- A regra da barra (`isApiRequest`) e a espera pela sessão (`whenReady()`) não mudam. Sai o
  comentário `TODO #20` do arquivo: com a RLS, o token passa a proteger os dados.

### As chamadas à API do Supabase (PostgREST)

O Supabase entrega as tabelas por uma API pronta, o PostgREST, em `<apiUrl>/<tabela>`. O filtro
vai na URL, com o operador antes do valor: `status=eq.active` quer dizer "status igual a
active". Na tabela, `{id}` é o id da rota e `{conta}` é o id de quem entrou.

| Método do Service            | Requisição                                                                                                                    | Tarefa |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------ |
| `CampusesService.list()`     | `GET /campuses?select=id,name,city&order=name.asc`                                                                            | 1      |
| `findById(id)`               | `GET /fixed_routes?id=eq.{id}&select=*`, com `Accept: application/vnd.pgrst.object+json`                                      | 1      |
| `findActiveByDriver(conta)`  | `GET /fixed_routes?driver_id=eq.{conta}&status=eq.active&select=*&order=created_at.asc`                                       | 1      |
| `publish(rota)`              | o `GET` das ativas e, sem conflito, `POST /fixed_routes` com 8 campos, `Prefer: return=representation` e o `Accept` de objeto | 1      |
| `update(rota)`               | o `GET` das ativas e, sem conflito, `PUT /fixed_routes?id=eq.{id}` com as 13 colunas e `Prefer: return=representation`        | 4      |
| `close(id)`                  | `PATCH /fixed_routes?id=eq.{id}&status=eq.active` com `{ status, closed_at }` e `Prefer: return=representation`               | 5      |
| `remove(id)`                 | `DELETE /fixed_routes?id=eq.{id}` com `Prefer: return=representation`                                                         | 5      |
| `PostalCodeService.lookup()` | ViaCEP, não muda                                                                                                              | —      |

O que cada cabeçalho faz:

- `Prefer: return=representation`: sem ele, a gravação responde com o corpo vazio, e o app
  ficaria sem a linha gravada (no `POST`, sem o id da rota nova).
- `Accept: application/vnd.pgrst.object+json`: pede um objeto só, em vez de uma lista com um
  item.
- `order=`: o Postgres não garante ordem sem pedir. `created_at.asc` mantém a rota mais antiga
  primeiro, como o json-server fazia.

O que muda em cada método:

- **`findById`:** o código do erro vem no corpo da resposta (`error.error.code`). `PGRST116`
  (406, nenhuma linha) e `22P02` (400, o id não é UUID) viram `not-found`. Qualquer outra falha
  vira `failed`. A busca dos câmpus continua em seguida, como hoje.
- **`publish`:** o corpo leva `driver_id`, `campus_id`, `direction`, `neighborhood`,
  `meeting_point`, `weekdays`, `departure_time` e `seats`. Deixa de levar `status`, `closedAt`,
  `createdAt` e `suggestedFareCents`: o banco preenche. O `driver_id` continua indo, com a
  conta que a tela entrega; se alguém mandar outra conta, a RLS recusa com 403. A conferência
  de conflito continua no Service.
- **`update` (PUT):** o PostgREST aceita o `PUT` com três regras: o filtro é só a chave
  (`id=eq.`), o corpo traz **todas** as 13 colunas, e o `id` do corpo é o mesmo da URL. Os
  campos do formulário vão com os valores novos; `id`, `driver_id`, `suggested_fare_cents`,
  `status`, `closed_at` e `created_at` voltam como vieram do resolver. A conferência de
  conflito ignora a própria rota que está sendo editada. O resultado é `saved` (com a rota),
  `conflict` (com a rota que conflita) ou `failed`.
- **`close` (PATCH) e `remove` (DELETE):** o filtro vai sempre na URL: sem filtro, a requisição
  pegaria todas as minhas rotas. O `closed_at` é o instante do toque, em ISO 8601. Quando
  nenhuma linha é atingida (a rota não é minha, não existe ou já foi encerrada), a resposta é
  `200 []`, e o Service devolve `not-found`. A falha vira `failed`.
- **Riscos do `PUT`, já aceitos:** ele recria a rota apagada em outra aba (spec, "Fora de
  escopo"); e, se a tabela ganhar uma coluna que o Service não manda, ele falha. Por isso o
  teste do Service confere a lista de colunas do corpo.

### O resolver (contrato da Tarefa 2, usado pela Tarefa 4)

Resolver é uma função que o roteador chama **antes** de abrir a tela, para a tela já nascer com
o dado. O `fixedRouteResolver` mora em `features/driver/fixed-route.resolver.ts` e busca a rota
do id da URL pelo `FixedRoutesService.findById`. A Tarefa 4 o liga na rota
`/minhas-rotas/:routeId/editar`.

| O que a busca devolve                                               | O que o resolver faz                                                      |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| A rota, ativa e da conta que entrou                                 | entrega a rota, e a tela abre preenchida                                  |
| `not-found` (não existe, ou a RLS escondeu porque é de outra conta) | página não encontrada, com o endereço pedido mantido na barra             |
| A rota de outra conta, ou a rota encerrada                          | página não encontrada, com o endereço pedido mantido na barra             |
| `failed` (sem conexão ou erro do servidor)                          | volta para `/minhas-rotas`; a faixa global de erro (Tarefa 3) diz a causa |

A assinatura e o corpo, para as Tarefas 2 e 4 combinarem sem se esperar:

```ts
export const fixedRouteResolver: ResolveFn<FixedRoute> = (route, state) => {
  const fixedRoutes = inject(FixedRoutesService);
  const auth = inject(AuthService);
  const router = inject(Router);
  const notFound = new RedirectCommand(router.parseUrl('/nao-encontrada'), {
    browserUrl: state.url,
  });
  return fixedRoutes.findById(route.paramMap.get('routeId') ?? '').pipe(
    map((lookup) => {
      if (lookup.status === 'failed') {
        return new RedirectCommand(router.parseUrl('/minhas-rotas'));
      }
      if (lookup.status === 'not-found') {
        return notFound;
      }
      const mine = lookup.route.driverId === auth.currentUserId();
      return mine && lookup.route.status === 'active' ? lookup.route : notFound;
    }),
  );
};
```

- O `RedirectCommand` é o jeito de o resolver mandar o roteador para outro endereço. O
  `browserUrl: state.url` mantém na barra o endereço que a pessoa pediu.
- O `findById` nunca termina em erro (ele devolve `failed`), então o resolver sempre responde.
  Resolver que não responde deixa a navegação presa.
- A conferência de dono no resolver é conforto de navegação. A regra de verdade é a RLS.
- O `authGuard` da rota mãe (`minhas-rotas`) roda antes do resolver, então a sessão já foi lida
  quando ele pergunta quem entrou.
- A rota chega ao `RouteForm` como um `input()` chamado `route`, o mesmo nome da chave do
  `resolve` (é o `withComponentInputBinding()` que liga os dois).
- **São cinco testes para as quatro linhas da tabela:** a linha "de outra conta, ou encerrada"
  vale dois (um com a rota de outra conta, um com a rota minha encerrada). Como nenhuma rota
  usa o resolver até a Tarefa 4, o teste confere **o que ele devolve**: a rota, ou o
  `RedirectCommand` com o destino (`/nao-encontrada` ou `/minhas-rotas`) e, no primeiro, o
  `browserUrl`. Ele não confere a tela.
- O teste troca o `FixedRoutesService` por um falso
  (`{ provide: FixedRoutesService, useValue: ... }`), e não usa o `HttpTestingController`.
  Assim ele não depende do formato da URL, que a Tarefa 1 muda, e as duas tarefas não se
  atrapalham.

### A página não encontrada e a rota coringa (contrato da Tarefa 2)

Rota coringa é o `**`: o caminho que serve para qualquer endereço que nenhuma outra rota
reconheceu.

- **O componente:** `NotFound` (`app-not-found`), em `core/layout/not-found/`. É peça da
  moldura do app, como a `offline-page` prevista no `architecture.md` §3. Não injeta Service.
- **Os textos, que são estes:**
  - o título (`h1`): "Não achamos esta página";
  - a frase: "O endereço pode estar errado, ou a página pode não existir mais.";
  - o botão: "Voltar ao início", um link com `routerLink="/"`. A raiz já leva quem entrou a
    "Minhas rotas" e quem não entrou à tela de entrar.
- **As rotas**, em `app.routes.ts`: duas, as duas **filhas da casca** (`AppShell`), para a
  página aparecer com o menu. Elas vão no fim dos filhos, depois do caminho vazio das rotas de
  auth:

```ts
{
  path: 'nao-encontrada',
  loadComponent: () => import('./core/layout/not-found/not-found').then((m) => m.NotFound),
},
{
  path: '**',
  loadComponent: () => import('./core/layout/not-found/not-found').then((m) => m.NotFound),
},
```

- Sai o `{ path: '**', redirectTo: 'criar-conta' }` do nível de cima, com o `TODO #5`.
- `/nao-encontrada` existe para o resolver ter para onde mandar. O `**` cobre o endereço
  digitado errado, e nesse caso a barra mantém o endereço digitado.
- **Um teste muda:** o `app.spec.ts` hoje espera que `/endereco-que-nao-existe` abra a tela de
  criar conta (o `it.each` do CA1 da US01). Esse endereço sai da lista e ganha o teste próprio.

### O aviso global de erro (contrato da Tarefa 3)

Hoje cada Service converte a falha num resultado (`failed`), e cada tela mostra a própria
frase. Isso continua. O que nasce é um lugar só por onde passa todo erro do servidor de dados,
em quatro peças pequenas.

**1. `core/http/is-api-request.ts`** — a regra da barra, que hoje é uma função particular do
`auth.interceptor.ts`, num arquivo comum:

```ts
// A requisição vai ao servidor de dados: o endereço é o `apiUrl` seguido de `/`.
export function isApiRequest(url: string): boolean {
  return url.startsWith(`${environment.apiUrl}/`);
}
```

Na Tarefa 3, só o `errorInterceptor` usa esse arquivo. O `auth.interceptor.ts` continua com a
cópia dele até a Tarefa 6, porque a Tarefa 1 está mexendo nesse arquivo.

**2. `core/http/api-status.service.ts`** — o problema atual do servidor de dados. Os nomes
públicos são estes, para a casca e o interceptor não divergirem:

```ts
export type ApiProblem = 'offline' | 'server' | 'forbidden' | 'session-expired';

@Service()
export class ApiStatusService {
  private readonly current = signal<ApiProblem | null>(null);

  // O que a casca lê: o problema atual, ou `null` quando não há nenhum.
  readonly problem = this.current.asReadonly();

  // O que o interceptor chama.
  report(problem: ApiProblem): void {
    this.current.set(problem);
  }

  clear(): void {
    this.current.set(null);
  }
}
```

O signal é privado, e a leitura é somente leitura. Só o `errorInterceptor` chama `report` e
`clear`.

**3. `core/http/error.interceptor.ts`** — o `errorInterceptor` (`HttpInterceptorFn`):

- Só age nas requisições ao servidor de dados (`isApiRequest`). As outras, como a do ViaCEP,
  passam como vieram: a falha do CEP é de um campo só, e o formulário já avisa.
- Em toda resposta do servidor de dados, ele classifica e avisa o `ApiStatusService`:

| O que aconteceu                                    | O que o interceptor chama                      | Faixa na casca                                          |
| -------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------- |
| Sem resposta (status 0)                            | `report('offline')`                            | "Sem conexão. Confira a internet e tente de novo."      |
| Erro do servidor (500 ou mais)                     | `report('server')`                             | "O servidor não respondeu. Tente de novo em instantes." |
| 403 (a RLS recusou)                                | `report('forbidden')`                          | "Você não tem permissão para fazer isso."               |
| 401 (token inválido ou vencido)                    | `report('session-expired')` e `auth.signOut()` | "A sua sessão acabou. Entre de novo."                   |
| Sucesso, ou outro 4xx (400, 406, 409, por exemplo) | `clear()`                                      | nenhuma: a faixa acesa some                             |

- **A última linha:** quando chega uma resposta que não é falha de rede, 5xx, 403 nem 401, a
  faixa acesa some, porque o servidor respondeu. O outro 4xx é assunto da tela (a rota que não
  existe, por exemplo), e não acende faixa nenhuma.
- **Ele devolve o mesmo erro** (`throwError`), sem engolir nem trocar. Os Services continuam
  com o `catchError` deles, e as telas continuam recebendo `failed`. Nenhuma tela muda.
- **No 401**, ele chama o `auth.signOut()` e só isso. Quem leva a pessoa para `/entrar` é a
  casca, que já reage ao fim da sessão (`architecture.md` §4). Uma segunda navegação daqui
  disputaria com a dela.
- O `inject()` do `ApiStatusService` e do `AuthService` fica no começo da função, antes de
  qualquer espera.

**4. A faixa na casca** — em `app-shell.html`, **entre o `<app-top-bar>` e o `<main>`**, um
elemento com `role="status"`, que só existe quando há problema:

- A casca lê o `problem()` do `ApiStatusService` e escolhe a frase da tabela acima. As quatro
  frases moram na casca (`app-shell.ts`), numa tabela de `ApiProblem` para texto.
- A faixa fica **fora do `<main>`**. Os testes das telas procuram o aviso da tela com
  `main [role="alert"]` e `main [role="status"]`: uma faixa dentro do `<main>` quebraria esses
  testes.
- A faixa diz a **causa**, para o app inteiro. A tela diz **o que não deu certo e o que
  fazer**. São frases diferentes, e as das telas não mudam.

**O registro**, em `app.config.ts`:
`provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))`. A ordem da lista é
a da ida. Na volta, a resposta passa primeiro pelo `errorInterceptor`.

O endereço dos testes é montado a partir do `environment.apiUrl`. Assim eles valem antes e
depois da troca da Tarefa 1.

### A tela de editar (Tarefas 4 e 5)

- **A rota:** `driver.routes.ts` ganha `:routeId/editar`, com o mesmo `RouteForm` e
  `resolve: { route: fixedRouteResolver }`. Ela é filha de `minhas-rotas`, então já está atrás
  do `authGuard`.
- **O `route-form` ganha o modo de edição.** Quando o `input()` `route` chega, o formulário
  abre preenchido, o título vira "Editar rota" e o botão vira "Salvar alterações" ("Salvando…"
  durante o envio). Sem o `route`, a tela é a de publicar, como hoje.
- **As duas ações** ("Encerrar rota" e "Excluir rota") ficam abaixo do formulário, só no modo
  de edição. Cada uma pede confirmação em dois toques, na própria tela, sem `<dialog>`: é menos
  código, e o teste não depende de o jsdom saber abrir um. Os textos estão na spec (CA9, CA10 e
  CA11).
- **A volta com aviso:** depois de salvar, encerrar ou excluir, a pessoa vai para
  `/minhas-rotas?aviso=rota-salva`, `rota-encerrada` ou `rota-excluida`. É o mesmo padrão do
  `?publicada=1` da tela da rota: o `my-routes` recebe o `aviso` por `input()` e mostra
  "Alterações salvas", "Rota encerrada" ou "Rota excluída" no `app-banner`. Outro valor não
  mostra aviso nenhum.
- **O link "Editar":** um por item da lista de "Minhas rotas", ao lado do cartão. O
  `route-card` e o `route-detail` não mudam.

### A tela da rota com resolver (contrato da Tarefa 7)

- **O arquivo:** `features/search/route-detail/route-detail.resolver.ts`, com o
  `routeDetailResolver`, e o `.spec.ts` dele. Ele não reaproveita o `fixedRouteResolver`: aquele
  confere o dono e o estado da rota e manda a falha para "Minhas rotas"; a tela da rota mostra
  qualquer rota que a pessoa pode ler e trata a falha nela mesma.
- **O que ele devolve:** o resultado do `findById` quando é `found` ou `failed`, o mesmo objeto
  que a tela já usa. Quando é `not-found`, um `RedirectCommand` para `/nao-encontrada`, com
  `browserUrl: state.url`, como o resolver da tela de editar.
- **A rota:** `search.routes.ts` ganha `resolve: { lookup: routeDetailResolver }`, e a tela
  recebe o `lookup` por `input()`. Como o dado do `resolve` ganha do parâmetro da URL, um
  `?lookup=x` não muda nada. A rota continua sem `authGuard`: quem não entrou cai no
  `not-found`, porque a regra por linha não mostra rota nenhuma a ele.
- **"Tentar de novo":** refaz a navegação para o mesmo endereço, e quem busca de novo é o
  resolver (`onSameUrlNavigation: 'reload'` na navegação e `runGuardsAndResolvers: 'always'` na
  rota). A tela deixa de injetar o `FixedRoutesService` e de ter o estado "não achei": sai o
  bloco "Não achamos esta rota" do `route-detail.html`. Se esse caminho não funcionar, a saída
  é a tela refazer a busca pelo Service e navegar para `/nao-encontrada` quando não achar; o
  implementador relata qual dos dois usou.
- **O `docs/architecture.md` vem antes do código:** na §4, a linha de `/rotas/:routeId` ganha o
  `routeDetailResolver`, e o parágrafo "Resolver só nas telas que precisam do dado para abrir"
  passa a dizer que a tela da rota também tem resolver, que a rota que não existe abre a página
  não encontrada e que a falha fica na própria tela. O número da versão e o histórico ficam
  para a Tarefa 6.

### O json-server depois da troca (Tarefa 6)

- **Mudança de 05/12/2026:** esta parte passou para o PR de manutenção
  (`chore/20-dados-no-supabase`, #20), porque o enunciado pede a saída do json-server junto com
  a troca dos services. A #20 fecha com esse PR, e os três `TODO #20` que continuam passam a
  ser `TODO #43`, a Issue aberta com o que sobrou. O texto abaixo é o plano original.
- Sai do repositório depois de a prova passar, e só com o OK do Matheus: o `db.json`, o script
  `"api"` do `package.json` da raiz e a dependência (`npm uninstall json-server`, na raiz, que
  também acerta o `package-lock.json`). Os 13 câmpus passam a morar no `supabase/schema.sql`.
- A versão com json-server continua guardada no Git, na tag da Entrega 2.
- **Os `TODO #20` do código:** o do `auth.interceptor.ts` some na Tarefa 1. Os outros três
  continuam verdade, e a Issue #20 continua aberta com eles: o conflito conferido no app
  (`fixed-routes.service.ts`, com o texto atualizado, sem falar em `db.json`), a verificação de
  e-mail desligada (`auth.service.ts`) e o domínio conferido só no formulário
  (`institutional-email.ts`).

## Tarefas

- [x] **Tarefa 1 — Levar os dados para o Supabase** _(Matheus; o SQL quem roda é ele, no
      painel)_
  - Parte de: `a2ca9e7`.
  - Cobre: CA1, CA2. Cria no banco as regras do CA3 e do CA4, que a Tarefa 6 prova.
  - Teste primeiro: em `fixed-routes.service.spec.ts`, as buscas saem com `id=eq.`,
    `driver_id=eq.`, `status=eq.active`, `select` e `order`; o `POST` leva os 8 campos em
    snake_case, sem `status`, `closedAt` nem `createdAt`, com `Prefer` e `Accept`; a linha de
    mentira com `departure_time: '07:30:00'` vira `departureTime: '07:30'`; o 406 com
    `{ code: 'PGRST116' }` e o 400 com `{ code: '22P02' }` viram `not-found`. Em
    `campuses.service.spec.ts`, a busca dos câmpus sai com `select=id,name,city` e
    `order=name.asc`. Em `auth.interceptor.spec.ts`, os casos do `apikey`: com sessão, sem
    sessão, e nunca para o ViaCEP. Falha antes porque os Services falam o formato do
    json-server e o interceptor não conhece o `apikey`.
  - Passos, na ordem: conferir no painel (Table Editor) se as tabelas já existem; o Matheus
    roda o `supabase/schema.sql` no SQL Editor e as consultas de conferência do fim do
    arquivo; ajustar o `docs/architecture.md`; trocar o `apiUrl`; o `apikey` no interceptor;
    os dois Services; os specs. Se o app responder "tabela não encontrada" (404, código
    `PGRST205`) logo depois de criar as tabelas, rodar `notify pgrst, 'reload schema';` no SQL
    Editor.
  - O `docs/architecture.md` vem antes do código, porque os revisores conferem o código contra
    ele. Quatro trechos mudam: na §4, o resolver leva à página não encontrada (e não "volta
    para a lista com aviso"); na §4, o `**` abre a página não encontrada (e não "redireciona
    para `/rotas`"); na §5.2, `CAMPUSES` tem `text id` (e não `uuid id`); na §2.1, o
    `errorInterceptor` é a faixa da causa e o 401, e os Services continuam devolvendo `failed`
    (e não "o único lugar que traduz erro").
  - Arquivos previstos: `supabase/schema.sql` (novo), `docs/architecture.md`,
    `apps/web/src/environments/environment.ts` e `environment.development.ts`,
    `core/http/auth.interceptor.ts` e `.spec.ts`, `core/data/campuses.service.ts` e `.spec.ts`
    (o spec é novo), `core/data/fixed-routes.service.ts` e `.spec.ts`, e os specs das três telas
    (`features/search/route-detail/route-detail.spec.ts`,
    `features/driver/my-routes/my-routes.spec.ts` e
    `features/driver/route-form/route-form.spec.ts`), que acertam os endereços e as respostas
    de mentira em snake_case. Opcional: `core/data/testing/fixed-routes-requests.ts`, com os
    predicados de busca e a rota de mentira em formato de linha, para os quatro specs não
    repetirem a mesma coisa (Issue #33).
  - Não mexe em: os `.ts` e os `.html` das telas (`features/` e `shared/`), só os `.spec.ts`
    delas; `app.routes.ts` e `app.spec.ts` (Tarefa 2); `app.config.ts`, `core/layout/` e os
    arquivos novos de `core/http/` (Tarefa 3).
  - Pronto quando:
    - a conferência do SQL mostra 13 câmpus, as duas tabelas com RLS ligada e 5 regras;
    - `npm test` e `npm run lint` passam;
    - **sem** o `npm run api` rodando, dá para publicar uma rota, vê-la em "Minhas rotas" e
      abrir a tela dela; a linha aparece em Table Editor → `fixed_routes`;
    - na aba Network, a requisição leva `apikey` e `Authorization`, e o `POST` responde 201;
    - nenhuma tela mudou: este comando não lista nada:
      `git diff --stat a2ca9e7 -- apps/web/src/app/features apps/web/src/app/shared ':(exclude)*.spec.ts' ':(exclude)*.resolver.ts'`

- [x] **Tarefa 2 — Criar a página não encontrada, a rota coringa e o resolver** _(Matheus)_
  - Parte de: `a2ca9e7`. Não depende de nenhuma outra tarefa.
  - Cobre: CA14. Prepara o CA12 e o CA13: o resolver nasce e é testado aqui, e quem o liga na
    rota de editar é a Tarefa 4.
  - Contrato: "O resolver" e "A página não encontrada e a rota coringa", em "Decisões
    técnicas".
  - Teste primeiro: em `not-found.spec.ts`, a página mostra o título, a frase e o botão
    "Voltar ao início", que aponta para a raiz. Em `app.spec.ts`, abrir
    `/endereco-que-nao-existe` mostra a página não encontrada dentro da casca (entre o
    cabeçalho e o rodapé), com o endereço mantido, com sessão e sem sessão. Em
    `fixed-route.resolver.spec.ts`, os cinco testes do contrato, com o `FixedRoutesService`
    falso. Falha antes porque o endereço desconhecido leva a `/criar-conta` e o resolver não
    existe.
  - Arquivos previstos: `core/layout/not-found/not-found.ts`, `not-found.html` e
    `not-found.spec.ts` (novos); `features/driver/fixed-route.resolver.ts` e
    `fixed-route.resolver.spec.ts` (novos); `app.routes.ts`; `app.spec.ts`.
  - Não mexe em: `driver.routes.ts` e `route-form.*` (quem liga o resolver é a Tarefa 4; até
    lá ele existe e é testado, mas nenhuma rota o usa); `core/data/`, `core/http/` e os
    `environments` (Tarefa 1); `app.config.ts` e `core/layout/app-shell/` (Tarefa 3).
  - Pronto quando:
    - um endereço qualquer, como `/abc`, abre a página não encontrada dentro da casca, com o
      endereço mantido na barra e o botão levando ao início;
    - o teste do resolver tem os cinco casos: a rota minha e ativa, `not-found`, a rota de
      outra conta, a rota encerrada e `failed`;
    - `npm test` e `npm run lint` passam.

- [x] **Tarefa 3 — Avisar o erro no app inteiro (`errorInterceptor`)** _(Guilherme)_
  - Parte de: `a2ca9e7`. Não depende de nenhuma outra tarefa, nem da Tarefa 2.
  - Cobre: CA15, CA16.
  - Contrato: "O aviso global de erro", em "Decisões técnicas".
  - Teste primeiro: em `error.interceptor.spec.ts`, com o `HttpTestingController` e o cliente
    falso do Supabase, cada linha da tabela do contrato: o status 0, o 500, o 403 e o 401
    chamam o `report` certo; o 401 também encerra a sessão; o sucesso e o 406 apagam a faixa
    acesa; o erro chega a quem pediu sem mudar; e a falha do ViaCEP não acende nada. Em
    `api-status.service.spec.ts`, o `problem` começa `null`, muda com o `report` e volta com o
    `clear`. Em `app-shell.spec.ts`, a faixa aparece com cada uma das quatro frases, entre o
    cabeçalho e o `<main>`, fora do `<main>`, e some quando o problema acaba. Falha antes
    porque nenhuma dessas peças existe.
  - Arquivos previstos: `core/http/is-api-request.ts` (novo); `core/http/api-status.service.ts`
    e `.spec.ts` (novos); `core/http/error.interceptor.ts` e `.spec.ts` (novos);
    `app.config.ts`; `core/layout/app-shell/app-shell.ts`, `app-shell.html` e
    `app-shell.spec.ts`.
  - Não mexe em: `core/http/auth.interceptor.ts` e o spec dele (a Tarefa 1 está neles; trocar
    a cópia particular do `isApiRequest` pelo arquivo comum é da Tarefa 6); os Services de
    `core/data/`; as telas de `features/`; `app.routes.ts` e `app.spec.ts` (Tarefa 2).
  - Pronto quando:
    - com a rede desligada no navegador (F12 → Network → Offline), "Minhas rotas" mostra a
      frase dela e, acima do conteúdo, a faixa "Sem conexão. Confira a internet e tente de
      novo."; religando e tocando em "Tentar de novo", a faixa some;
    - no teste, um 401 chama o `signOut`, e a falha do ViaCEP não acende a faixa;
    - os testes antigos das telas continuam passando (a faixa está fora do `<main>`);
    - `npm test` e `npm run lint` passam.

- [x] **Tarefa 4 — Editar a rota (PUT), com o resolver ligado** _(Matheus)_
  - Depende de: Tarefa 1 e Tarefa 2 já na branch.
  - Cobre: CA5, CA6, CA7, CA8, CA12, CA13.
  - Da triagem da Tarefa 1 (`reviews/tarefa-01-decisoes-r1.md`), antes de tudo:
    - o primeiro teste novo do `fixed-routes.service.spec.ts` é uma linha encerrada, com
      `closed_at` e `suggested_fare_cents` preenchidos, para provar as três colunas do
      mapeador que hoje nenhum teste prova;
    - os dois comentários do `fixed-routes.service.ts` que dizem "até o `errorInterceptor`
      nascer" passam a dizer o que a §2.1 do `architecture.md` diz: o interceptor avisa, e o
      Service continua transformando a falha em resultado;
    - o comentário "só este arquivo conhece este formato" é acertado, e o arquivo de apoio
      dos testes passa a dizer que a cópia das 13 colunas é de propósito.
  - Primeiro passo, antes de construir a tela: um `PUT` de verdade numa rota minha, pelo
    Console do navegador, para confirmar que o projeto aceita. Se ele recusar (CORS ou regra
    do PostgREST), a saída é salvar com `PATCH` e avisar o Matheus que o `PUT` não entrou: como
    marcar o ID22 é decisão dele.
  - Teste primeiro: em `fixed-routes.service.spec.ts`, o `update` manda o `PUT` para
    `id=eq.<id>` com as 13 colunas e o `Prefer`, confere o conflito sem contar a própria rota,
    e devolve `saved`, `conflict` ou `failed`. Em `route-form.spec.ts`, a rota que chega pelo
    `route` preenche os campos, o título é "Editar rota" e o botão é "Salvar alterações";
    salvar leva a `/minhas-rotas?aviso=rota-salva`; o conflito e a falha mostram as frases da
    spec e nada é gravado; `/minhas-rotas/nova` continua publicando. Em `my-routes.spec.ts`,
    cada item tem o link "Editar" para `/minhas-rotas/<id>/editar`, e o `aviso=rota-salva`
    mostra "Alterações salvas". Com o resolver ligado, abrir o endereço de editar de uma rota
    que o servidor não acha mostra a página não encontrada, e a busca que falha leva a "Minhas
    rotas". Falha antes porque não existem o `update`, a rota de editar nem o modo de edição.
  - Arquivos previstos: `core/data/fixed-routes.service.ts` e `.spec.ts`;
    `features/driver/driver.routes.ts`; `features/driver/route-form/route-form.ts`, `.html` e
    `.spec.ts`; `features/driver/my-routes/my-routes.ts`, `.html` e `.spec.ts`.
  - Não mexe em: `route-card.*` e `route-detail.*`; `fixed-route.resolver.ts` (se o contrato
    precisar mudar, a mudança volta para a Tarefa 2); `core/http/` e `core/layout/`.
  - Pronto quando:
    - "Editar" abre o formulário preenchido, com o título "Editar rota";
    - salvar manda um `PUT` com as 13 colunas (aba Network, resposta 200) e volta para "Minhas
      rotas" com "Alterações salvas"; a lista mostra o dado novo;
    - um horário que coincide com outra rota minha mostra o aviso de conflito, e nada é
      gravado;
    - o id de uma rota de outra conta, na URL de editar, abre a página não encontrada;
    - `/minhas-rotas/nova` continua publicando como antes;
    - `npm test` e `npm run lint` passam.

- [x] **Tarefa 5 — Encerrar (PATCH) e excluir (DELETE) a rota** _(Matheus)_
  - Depende de: Tarefa 4.
  - Cobre: CA9, CA10, CA11.
  - Da triagem da Tarefa 4 (`reviews/tarefa-04-decisoes-r1.md`), antes de tudo:
    - o `input()` `route` do `route-form.ts` ganha um `transform` que só deixa passar objeto,
      com um teste: `/minhas-rotas/nova?route=x` continua abrindo a tela de publicar, em
      branco;
    - cada link "Editar" de "Minhas rotas" ganha um texto escondido (`sr-only`) que diz de qual
      rota ele é, com um teste; "Editar" continua no começo do nome do link;
    - a regra de tirar os espaços das pontas do bairro e do ponto de encontro passa para
      dentro do `toNewFixedRouteRow`, e sai do `publish` e do `update`;
    - o comentário do `route-form.ts` que fala em "dois endereços de editar seguidos" passa a
      dizer só o que a tela garante.
  - Teste primeiro: em `fixed-routes.service.spec.ts`, o `close` manda o `PATCH` para
    `id=eq.<id>&status=eq.active` com `status` e `closed_at`, e o `remove` manda o `DELETE`
    para `id=eq.<id>`, os dois com o `Prefer`; a resposta `[]` vira `not-found`, e a falha,
    `failed`. Em `route-form.spec.ts`, cada ação abre a confirmação com os textos da spec;
    "Manter a rota" fecha sem enviar nada (`expectNone`); confirmar leva a
    `/minhas-rotas?aviso=rota-encerrada` ou `rota-excluida`; a resposta vazia e a falha
    mostram as frases da spec. Em `my-routes.spec.ts`, os avisos "Rota encerrada" e "Rota
    excluída". Falha antes porque não existem o `close`, o `remove` nem as duas ações.
  - Arquivos previstos: `core/data/fixed-routes.service.ts` e `.spec.ts`;
    `features/driver/route-form/route-form.ts`, `.html` e `.spec.ts`;
    `features/driver/my-routes/my-routes.ts`, `.html` e `.spec.ts`.
  - Não mexe em: `route-card.*` e `route-detail.*`; `driver.routes.ts`; `core/http/` e
    `core/layout/`.
  - Pronto quando:
    - "Encerrar rota", confirmado, manda um `PATCH` com `status` e `closed_at`; a rota some de
      "Minhas rotas" com o aviso; no Table Editor a linha continua lá, com `status = closed`;
    - "Excluir rota", confirmado, manda um `DELETE`; a linha some do Table Editor;
    - desistir na confirmação não manda requisição nenhuma;
    - quando a resposta vem vazia (`[]`), a tela avisa que não achou a rota;
    - `npm test` e `npm run lint` passam.

- [x] **Tarefa 7 — A tela da rota ganha o resolver** _(Matheus; entrou em 05/12/2026, com a
      emenda da spec, e roda antes da Tarefa 6)_
  - Depende de: Tarefa 2 (a página não encontrada) e Tarefa 5 (as sobras da triagem dela).
  - Cobre: CA17.
  - Contrato: "A tela da rota com resolver", em "Decisões técnicas".
  - Da triagem da Tarefa 5 (`reviews/tarefa-05-decisoes-r1.md`), antes de tudo:
    - depois do aviso "Não achamos esta rota. Ela pode já ter sido encerrada ou excluída.", o
      botão "Salvar alterações" fica desligado, com uma linha no teste do "não achamos";
    - o foco vai para o link "Minhas rotas" no "não achamos" e para o botão de confirmar
      quando a gravação falha, com um teste de `document.activeElement` em cada caso;
    - os comentários do `fixed-routes.service.ts` e os títulos dos dois testes que dizem
      "devolve a rota encerrada" e "a rota excluída" passam a dizer o que o resultado traz: só
      o estado.
  - Teste primeiro: em `route-detail.resolver.spec.ts`, com o `FixedRoutesService` falso: a
    rota achada é entregue; a falha é entregue; a rota que não existe vira o `RedirectCommand`
    para `/nao-encontrada`, com o endereço pedido mantido. Em `route-detail.spec.ts`, pelo app
    inteiro: `/rotas/<id>` de uma rota que o servidor acha mostra os dados; a que ele não acha
    (lista vazia, 406 ou 400) mostra a página não encontrada, com o menu e com o endereço
    mantido (`Location.path()`), sem a frase "Não achamos esta rota"; a busca que falha mostra
    "Não foi possível carregar a rota. Tente de novo." e "Tentar de novo", que busca outra vez
    e mostra os dados quando dá certo, ou a página não encontrada quando a rota não existe; o
    `?publicada=1` continua mostrando "Rota publicada". Falha antes porque a rota não tem
    `resolve` e a tela ainda busca por conta própria.
  - Arquivos previstos: `docs/architecture.md` (§4, antes do código);
    `features/search/search.routes.ts`; `features/search/route-detail/route-detail.resolver.ts`
    e `.spec.ts` (novos); `features/search/route-detail/route-detail.ts`, `.html` e `.spec.ts`.
    Para as sobras da triagem: `features/driver/route-form/route-form.ts`, `.html` e
    `.spec.ts`; `core/data/fixed-routes.service.ts` e `.spec.ts` (só textos).
  - Não mexe em: `features/driver/fixed-route.resolver.ts`; `app.routes.ts`; `my-routes.*` e
    `route-card.*`; `upcoming-trips.*`; `core/http/` e `core/layout/`.
  - Pronto quando:
    - `/rotas/999999` e `/rotas/abc` mostram a página não encontrada, com o endereço mantido
      na barra;
    - a tela de uma rota minha abre já com os dados, e quem chega pelo envio vê "Rota
      publicada";
    - com a rede desligada, a tela da rota mostra a frase da falha e "Tentar de novo";
      religando a rede, o botão traz os dados;
    - `npm test`, `npm run lint` e `npm run build` passam.

- [x] **Tarefa 6 — Provar com duas contas e fazer a faxina** _(Matheus; a prova quem faz é
      ele)_
  - Depende de: todas.
  - Cobre: CA3, CA4 (a prova das duas contas), e a faxina, que não muda comportamento.
  - Da triagem da Tarefa 1 (`reviews/tarefa-01-decisoes-r1.md`), na faxina:
    - a frase "só ele conhece a chave" (`architecture.md` §2.1 e `auth.interceptor.ts`) passa
      a dizer "nenhum Service escreve a chave", porque o `supabase.ts` também a lê;
    - o cabeçalho do `supabase/schema.sql` diz que o arquivo roda uma vez só;
    - a árvore da §3 do `architecture.md` ganha a pasta `supabase/`, com a frase de que o SQL
      e as regras por linha moram nela e de que o banco não lê o arquivo;
    - os testes do interceptor e dos Services citam o CA1 e o CA2 desta spec;
    - o texto do `TODO #20` do conflito e o parágrafo do `authInterceptor` na §2.1 já mudaram
      na Tarefa 1: não procurar de novo.
  - Mudança de 05/12/2026: o `db.json`, o `package.json`, o `package-lock.json` e o trecho do
    README sobre o json-server saíram desta tarefa e foram para o PR de manutenção
    (`chore/20-dados-no-supabase`, #20). O `grep` do "Pronto quando" passa a procurar
    `TODO #43`. A prova ganha os dois pedidos do enunciado, feitos pelo terminal: o `DELETE`
    na rota da conta A com o token da conta B, e a lista sem token nenhum; os dois devolvem
    `[]`, e a rota da conta A continua no painel.
  - Da triagem da Tarefa 5 (`reviews/tarefa-05-decisoes-r1.md`), na faxina: o
    `docs/design-tokens.md` passa a dizer que o botão secundário desligado usa o token
    `disabled` também na borda, e que "Encerrar rota" é secundário (de perigo é só o "Sim,
    encerrar", que confirma).
  - Da triagem da Tarefa 2 (`reviews/tarefa-02-decisoes-r1.md`), na faxina:
    - um teste no `app.spec.ts` que toca em "Voltar ao início", sem e com sessão;
    - o comentário da rota `nao-encontrada` no `app.routes.ts` diz que ela existe para dar
      nome ao destino do resolver;
    - a §3 do `architecture.md` ganha o `not-found` em `core/layout/`, e a §4 passa a dizer
      que a conferência de "dono da rota" mora no resolver, e não num guard.
  - A prova, com o app rodando (`npm start`) e um print de cada passo, para o PR:
    1. Entrar com a conta A e publicar uma rota. Copiar o id dela, que é o trecho do endereço
       depois de `/rotas/` e antes do `?`.
    2. Sair, criar a conta B em "Criar conta", com outro e-mail da UTFPR, e entrar com ela.
    3. Em "Minhas rotas", a lista da conta B está vazia.
    4. Abrir `/rotas/` seguido do id copiado: aparece a página não encontrada (CA17).
    5. Abrir `/minhas-rotas/` seguido do id e de `/editar`: aparece a página não encontrada.
    6. Ainda como conta B, chamar a API direto, pelo Console do navegador (F12), contra a rota
       da conta A. Cada chamada vai para `<apiUrl>/fixed_routes`, com os cabeçalhos `apikey`,
       `Authorization: Bearer <token da conta B>`, `Content-Type: application/json` e
       `Prefer: return=representation`. O resultado esperado está na tabela abaixo.
    7. Sair, entrar com a conta A e abrir a rota: ela continua igual. No Table Editor, a linha
       está lá, com as vagas de antes.

    | Tentativa da conta B                    | Resposta esperada                                       |
    | --------------------------------------- | ------------------------------------------------------- |
    | `GET ?id=eq.<id>` (ler)                 | `200 []`: a conta B não enxerga a linha                 |
    | `PATCH ?id=eq.<id>` com `{ seats: 1 }`  | `200 []`: nenhuma linha foi alterada                    |
    | `DELETE ?id=eq.<id>`                    | `200 []`: nenhuma linha foi apagada                     |
    | `POST` com o `driver_id` de outra conta | `403`, com `new row violates row-level security policy` |

    Se alguma tentativa devolver a rota, ou o `403` não vier, a regra está errada: a tarefa
    para, e o Matheus confere as regras no painel.

  - Teste primeiro: não há teste novo. A faxina só troca uma função por outra igual, acerta
    comentários e muda documentação; a prova é a suíte, o lint e o build continuarem verdes.
  - Arquivos previstos: `core/http/auth.interceptor.ts` (passa a usar o `is-api-request.ts`
    comum); `core/data/fixed-routes.service.ts` (os comentários "até o `errorInterceptor`
    nascer" e o texto do `TODO #20` do conflito); `db.json`, `package.json` e
    `package-lock.json` (só com o OK do Matheus); `README.md` (um terminal só, `npm start`, e o
    aviso de que o app precisa de internet; saem a linha do `npm run api` e o parágrafo do
    `git restore db.json`; a linha "Dados" da Stack troca); `docs/architecture.md` (§2, §2.1,
    §3, §3.1, §4, §5.3, §6 e o histórico); `docs/prd.md` (a US11, no que foi entregue);
    `docs/checklist.md` (ID19, ID22 e ID23: quem marca é o Matheus); `specs/README.md` (a
    linha da spec #8).
  - Não mexe em: o comportamento das telas e dos Services. O que aparecer de problema novo
    vira Issue, e não entra aqui.
  - Pronto quando:
    - a prova foi feita, com os prints guardados;
    - `grep -rn "TODO #20" apps/web/src` mostra só os três que continuam (o conflito, a
      verificação de e-mail e o domínio);
    - o README roda o app com um terminal só;
    - `npm test`, `npm run lint` e `npm run build` passam.

## Critérios sem tarefa

-
