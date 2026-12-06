# 🛠️ Architecture / SSD

**Projeto:** Rota Fixa UTFPR
**Versão:** 1.7.2
**Última atualização:** 05/12/2026

> 🤖 **O `prd.md` responde _o quê_ o produto faz. Este responde _onde as coisas
> moram e como se chamam_.** Detalhe de tela — rota, componente, contrato —
> **não** se decide aqui: isso é trabalho da spec de cada história.
> (No texto oficial da disciplina este documento é o `ssd.md` — ID31.)
>
> ✍️ **Não preencha na mão:** rode `/utf-architecture` (depois do `/utf-prd`).
> A entrevista decide com você cada seção e garante o que o `/utf-setup` exige:
> **framework do frontend, o BaaS, a estrutura do projeto e como rodar os
> testes.**

---

## 🤖 1. Fontes de Contexto para a IA

> Onde a IDE agêntica busca a verdade. **Isto é o índice; a configuração mora
> nos arquivos** — documento não configura ferramenta.

| Fonte                    | Onde configurar                                                                                                                                              | Serve para                                                                                                                                                  |
| :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Constituição da IA       | `.agents/rules/utf-rules.md` (via `CLAUDE.md`)                                                                                                               | Regras inegociáveis: fases do SDD, 2 rodadas, revisores distintos, Gitflow                                                                                  |
| Fluxos da IA             | `.agents/workflows/`                                                                                                                                         | PRD, backlog, design, architecture, setup, ciclo por Issue, ciclo por tarefa, tutor                                                                         |
| Agentes (subagentes)     | `.agents/agents/` (cascas em `.claude/`, `.cursor/`, `.opencode/`)                                                                                           | Implementador, revisores, auditor final e tutor                                                                                                             |
| Ficha da disciplina      | `docs/checklist.md`                                                                                                                                          | Regras do projeto, IDs e entregas                                                                                                                           |
| Protótipo (Stitch/Figma) | [Figma](https://www.figma.com/design/7LUuKjXUh2FhHPhXC0XAvY/Rota-Fixa-UTFPR)                                                                                 | Telas, jornadas e hierarquia visual (ID1)                                                                                                                   |
| MCPs da IDE              | GitHub (Issues e PRs) e Context7 (documentação atual de Angular, json-server e Supabase), configurados na ferramenta de cada integrante, fora do repositório | Contexto exato do projeto para o agente (ID32); toda versão e todo padrão registrados aqui foram conferidos na documentação atual, não na memória do modelo |

---

## 📦 2. Stack Tecnológica

> Definição **estrita**: nenhuma dependência entra sem aparecer aqui. Esta
> seção e o `package.json` contam a mesma história, ou o projeto já se perdeu.
> O que a ficha fixa entra como está; o que ela deixa livre é decidido na
> entrevista.

- **Frontend:** Angular 22+ — standalone, signals e zoneless (o padrão do
  gerador desde a linha 21; não se adiciona `zone.js`). A faixa de Node aceita
  pela linha está na tabela oficial (angular.dev/reference/versions): na
  linha 24, a partir de 24.15.
- **Padrões de código exigidos** (a ficha cobra cada um — IDs 4, 6, 7, 9, 10–15):
  `@if`/`@switch`, `@for` com `track`, `@defer`, signals (writable/computed) como
  fonte de estado, `model()` para two-way, `effect()` para efeitos colaterais,
  `input()`/`output()`, `inject()`, Pipes para formatação.
- **O que não se escreve** (o agente erra por memória de versões antigas):
  `standalone: true` (já é o padrão), `NgModule`, `*ngIf`/`*ngFor`/`*ngSwitch`,
  `@Input()`/`@Output()` com decorator, injeção pelo construtor,
  `provideZoneChangeDetection()`, `BehaviorSubject` para estado de tela.
- **Nomes:** código, dados e rotas internas em inglês; texto da interface e
  URL que a pessoa vê em português (`/minhas-rotas`). Arquivos em kebab-case,
  no padrão de nome que o gerador da linha 22 usa (o `/utf-setup` ratifica);
  seletor de componente com prefixo `app-`, igual às caixas do Mapa de
  Componentes no Figma.
- **Framework CSS:** Tailwind CSS 4 + DaisyUI 5, com o tema próprio `rota-fixa` (ID5). Tokens completos em [design-tokens.md](design-tokens.md); o resumo para o Tailwind está na §2.2.
- **Dados (em duas fases):** **json-server** no MVP (E2) → **Supabase** na E3, com autenticação (JWT) e CRUD reais (IDs 21–22). A troca atinge os Services e o `app.config.ts`, que registra o `authInterceptor` desde a Atividade 14; tela nenhuma muda (§2.1). **Uma troca de cada vez:** a conta e a sessão vão para o Supabase Auth primeiro (Atividade 14), enquanto os dados continuam no json-server; as coleções vão para as tabelas do Supabase depois (Atividade 15).
  - **E2 — json-server (linha 1, ainda beta):** `db.json` na **raiz** do
    repositório, servido por `npm run api` em `http://localhost:3000`. Uma
    coleção por entidade do §5.1, com os nomes e campos de lá. Na linha 1 o
    `id` é sempre string (gerado se faltar), filtro usa operador no nome do
    parâmetro (`departsAt:gte=`), ordenação `_sort`, página `_page`/`_per_page`
    e relação `_embed`. Mas o valor de um filtro que só tem dígitos vira
    número (`driverId=123` não acha o `"123"` gravado): por isso id escrito à
    mão no `db.json` nunca é só de dígitos, como o `sample-user` (US04).
    **Saiu do repositório na Atividade 15** (#20): o `db.json`, o script `api`
    e a dependência. A versão com json-server continua guardada no Git, na
    tag `entrega-2`.
  - **E3 — Supabase:** Postgres com as tabelas do §5.2, Supabase Auth para
    conta e sessão, e Row Level Security escrita a partir da coluna "Não pode"
    do PRD §3. Escolhido porque o modelo é relacional (rota → viagem → vaga),
    o Auth já entrega verificação de e-mail (RN01) e JWT (ID21), e a RLS é o
    lugar natural das regras de visibilidade (RN17).
  - **Bibliotecas de dados:** `HttpClient` do Angular nas duas fases (é por
    ele que os interceptors passam — ID23) e, a partir da Atividade 14,
    **`@supabase/supabase-js`** (linha 2; a 2.119 quando entrou) **apenas para
    o Auth** (cadastro, entrada, saída, renovação da sessão). O CRUD continua
    por `HttpClient`: no json-server até a Atividade 15 e, depois, contra a
    API REST do Supabase. O SDK vai no pacote de abertura do app, porque os
    guards leem a sessão antes da primeira tela: o aviso de tamanho do pacote
    inicial no `angular.json` subiu de 500 kB para 700 kB por isso (o pacote
    ficou com 609 kB), e o erro continua em 1 MB (US02).
- **PWA:** `manifest.webmanifest` — ícones, cores de tema, splash, standalone, offline (ID3). Vem do pacote oficial `@angular/pwa` (`ng add`), que também instala o `@angular/service-worker`; os valores do manifest estão no `design-tokens.md` (Identidade PWA). A agenda sem conexão (US17) é um `dataGroup` do service worker com estratégia `freshness` para as leituras da agenda — nenhuma biblioteca de cache além dessa.
- **Formulários:** Reactive Forms (ID24). Os Signal Forms da linha 22 ainda são novos e a documentação recomenda Reactive Forms quando se quer estabilidade; a ficha cobra Reactive Forms pelo nome.
- **Datas, horas e dinheiro:** `DatePipe`, `CurrencyPipe` e o locale `pt-BR` do próprio Angular (`registerLocaleData` + `LOCALE_ID`). Nenhuma biblioteca de datas.
- **Fontes e ícones:** Overpass e Material Symbols Rounded pelo Google Fonts, sem pacote npm.
- **Testes e lint:** **Vitest**, o padrão do gerador do Angular (o Karma dos tutoriais antigos não entra), com os testes em `*.spec.ts` ao lado do arquivo testado (ID33). Da raiz: `npm test` roda a suíte e `npm run lint` roda o lint. O linter não vem no `ng new`: o setup instala o oficial (`ng add angular-eslint`), mais Prettier e `eslint-config-prettier` na raiz. Nenhum teste fala com o Supabase de verdade: o cliente falso (`core/auth/testing/fake-supabase.ts`) é o padrão de todos os testes, pelo `providersFile` do `angular.json` (`apps/web/src/test-providers.ts`), e o teste que precisa de uma sessão escolhe a sua com `provideFakeSupabase({ session })` (US02).
- **Deploy:** Render (Static Site), publicado a partir da `main` a cada merge, desde a Atividade 16 (E3).
- **Fora da stack, de propósito:** biblioteca de estado (NgRx e afins — signals nos Services bastam para o tamanho do app), biblioteca de componentes além do DaisyUI, biblioteca de mapa (o ponto de encontro é texto, PRD §6) e qualquer SDK de pagamento (RN16).

### 🌐 2.1. Camada de dados — regras estruturais

> Declaradas uma a uma na entrevista, percorrendo os IDs da ficha.

- **Componente não fala com o servidor:** todo acesso a dados passa por
  **Services** injetados via `inject()` (ID15) — mudança de contrato mexe só
  neles, nunca nas telas. **É esta regra que paga a migração da E3:** trocar o
  json-server pelo BaaS reescreve os Services, e nenhuma tela.
- **Quem faz o quê na camada:**
  - **Service** (`core/data/`): um por entidade principal do §5.1. É o único
    lugar que conhece URL, nome de coluna e formato do servidor. Recebe e
    devolve os **modelos** de `core/models/` (interfaces TypeScript em
    camelCase), nunca o formato cru da resposta.
  - **Mapeador:** função pura ao lado do Service que converte resposta ↔
    modelo. Na E2 é quase identidade (o `db.json` já usa os nomes do modelo);
    na E3 traduz o snake_case das tabelas para o camelCase do modelo. É ela
    que absorve a troca de fonte.
  - **Página** (componente de rota, em `features/`): injeta Services com
    `inject()`, guarda o estado da tela em signals e passa dados para baixo
    com `input()`. **Componente de `shared/` não injeta Service nenhum.**
- **Estado compartilhado:** mora em signals privados dentro do Service, expostos
  como somente leitura (`asReadonly()` ou `computed()`), e só o Service os
  altera. Exemplo: a sessão no `AuthService`, lida pela agenda, pelo perfil e
  pelos guards — é a comunicação entre telas não relacionadas do ID15.
- **Autenticação e sessão (JWT):**
  - **E2 (até a Atividade 14):** não existia autenticação real (o json-server
    não tem). O cadastro gravava a conta na coleção `users` do `db.json`, com
    a senha em texto, e a pessoa da sessão era sempre a pessoa de exemplo
    (`sample-user`). Era simulação, escrita como tal, aceitável só porque os
    dados eram fictícios.
  - **A partir da Atividade 14: Supabase Auth** com e-mail e senha. Ele guarda
    as contas, confere as senhas e emite o token (JWT) de quem entrou. O
    cadastro (US01) e a entrada e a saída (US02) passam pelo SDK; quem guarda a
    sessão no navegador e a renova antes de vencer é o próprio
    `@supabase/supabase-js`. O SDK é **importado só em `core/auth/`**: o
    `AuthService` é a única classe que o chama, o `supabase.ts` cria o
    cliente e o `testing/fake-supabase.ts` usa os tipos dele. O
    `AuthService` recebe o cliente por um `InjectionToken`
    (`SUPABASE`), para os testes trocarem o cliente por um falso e **nunca
    chamarem o Supabase de verdade**. Expõe a sessão como signals somente
    leitura (a pessoa da sessão, o `accessToken` e se a sessão já foi lida do
    navegador), que os guards, o interceptor e as telas leem. Erro do SDK vira
    frase em português pelo `error.code` (`invalid_credentials`,
    `email_not_confirmed`, `user_already_exists`…), nunca pela `message`, que
    vem em inglês. Os guards e as telas não importam o SDK.
  - **Domínio da UTFPR (RN01):** quem barra o e-mail de fora é o formulário
    (`shared/validators/`); o Supabase Auth não restringe domínio sozinho.
    **Adiado, e escrito como adiado:** a mesma trava no servidor, para quem
    chamar a API do Auth sem passar pelo app.
  - **Verificação de e-mail (RN01):** o **Confirm email** fica **desligado
    enquanto desenvolvemos**. No plano gratuito, o e-mail padrão do Supabase
    só chega a quem é membro do projeto, e no máximo dois por hora. Desligado,
    o cadastro já devolve uma sessão; ligado, devolve a conta sem sessão, que
    é a conta pendente da US01. O `AuthService` trata os dois casos, então
    religar não muda código. Religar pede um servidor de e-mail próprio (SMTP),
    decisão adiada para a publicação (Atividade 16).
- **Interceptors funcionais** (`HttpInterceptorFn`, registrados com
  `provideHttpClient(withInterceptors([...]))` — ID23). Nenhum dos dois existe
  desde o início: cada um nasce quando passa a ter o que fazer.
  - `authInterceptor`: nasce com o Supabase Auth, na Atividade 14, e coloca
    `Authorization: Bearer <accessToken>` em toda requisição a
    `environment.apiUrl` quando há sessão. Desde a Atividade 15, com os dados
    nas tabelas do Supabase, coloca também o `apikey` (a chave publicável),
    **sempre**, com ou sem sessão: quem entrou vai com os dois cabeçalhos e é
    o papel `authenticated` no banco; o visitante vai só com o `apikey`, sem
    `Authorization`, e é o papel `anon`. Nenhum Service escreve a chave:
    além dele, só o `supabase.ts` a lê, para criar o cliente do SDK. Na E2
    não existia: não teria nada a acrescentar, e criá-lo vazio seria uma
    indireção sem ganho. Duas regras dele:
    - **O endereço é o `apiUrl` seguido de `/`**, como os Services o montam
      (`${environment.apiUrl}/fixed_routes`). Sem a barra, um endereço que só
      começa com as mesmas letras (`…/rest/v11/fixed_routes`), e que não é o
      servidor de dados, receberia a chave e o token da pessoa.
    - **A requisição ao `apiUrl` espera a sessão guardada no navegador ser
      lida** (`whenSessionSettled()`, a mesma espera dos guards, §4): logo
      que o app abre, ela sairia sem o token de quem já tinha entrado. O
      token é lido na hora de cada requisição, então vai o renovado e,
      depois de "Sair", nenhum.
  - `errorInterceptor`: nasce na Atividade 15, com a história de gerenciar a
    rota (US11). É o lugar único por onde passa todo erro do servidor de
    dados: ele avisa a **causa** numa faixa da casca, para o app inteiro (sem
    código técnico na tela — PRD §7), e **devolve o mesmo erro**. Falta de
    rede vira "Sem conexão": a falha sem resposta (status 0) e, com o
    navegador sem conexão, a resposta 504, que é como o service worker do
    Angular devolve, no build de produção, o pedido que não saiu (US20);
    erro do servidor (500 ou mais), 403 e 401 têm
    cada um a sua frase em português; os outros 4xx são assunto da tela e
    não acendem a faixa. 401 também encerra a sessão, e só isso: quem leva a
    pessoa para `/entrar` é a casca, que reage ao fim da sessão (§4), e uma
    segunda navegação daqui disputaria com a dela. Ele **não substitui o
    Service**: o Service continua convertendo a falha no resultado que a tela
    espera (`failed`, `not-found`), como o `AuthService` faz no cadastro
    (US01), e a tela continua dizendo o que não deu certo e o que fazer. Os
    dois interceptors conferem o endereço pela mesma regra da barra, que mora
    num arquivo só, o `core/http/is-api-request.ts`. A causa avisada fica
    guardada no `ApiStatusService` (`core/http/api-status.service.ts`), que a
    casca lê. Quem troca esse estado é o interceptor e, num caso só, o próprio
    Service: quando o navegador avisa que a conexão voltou, o "Sem conexão"
    guardado deixa de valer (US20); as outras causas ficam até o próximo
    pedido.
  - **Estado da conexão** (US20): quem diz se há internet é o navegador, e
    não um pedido de teste ao servidor. O `ConnectivityService`
    (`core/http/connectivity.service.ts`) expõe o signal somente leitura
    `online`, que começa com o `navigator.onLine` e muda com os eventos
    `online` e `offline` da janela. A casca lê esse signal para mostrar o
    `offline-banner` logo abaixo da barra do app, e cada tela o lê para
    desligar o botão que precisa do servidor, somando o `!online()` à regra
    que o botão já tinha. A frase que explica o botão desligado é uma
    constante só, a `OFFLINE_ACTION_HINT`, exportada pelo arquivo do
    `offline-banner`: a tela a mostra num `<p>` com `id` próprio, terminado
    em `-offline-hint`, fora de região viva (`role="status"` ou
    `role="alert"`), e o botão aponta para ele com `aria-describedby` (a
    caixa de reenvio ainda tem a frase dentro de uma região viva: #50).
    Enquanto o navegador está sem conexão, a casca não mostra o "Sem
    conexão" da faixa de erro: fica um aviso só. Wi-Fi sem internet o
    navegador não percebe; nesse caso continua valendo a faixa de erro.
  - **API pública de terceiros** (o ViaCEP da US04): a falha dela não é erro
    da tela inteira, é de um campo só. Por isso o Service devolve o erro, e
    quem chama o traduz em aviso no próprio campo, sem travar o resto do
    formulário. Os dois interceptors conferem o endereço e só agem nas
    requisições ao servidor de dados (o `environment.apiUrl` seguido de `/`):
    a chamada ao ViaCEP passa por eles sem cabeçalho e sem tradução.
- **Assíncrono ↔ reativo:** Service devolve `Observable` (é o que o
  `HttpClient` entrega); a página converte para signal com `toSignal()` na
  leitura e usa `toObservable()` quando um signal precisa disparar uma busca
  (ex.: filtros da busca → requisição, com `switchMap` e `debounceTime`) —
  ID25. Nenhum `subscribe()` manual em componente.
- **Gravação:** toda operação que altera dado passa por um método do Service
  que devolve `Observable`; a página mostra carregando, depois sucesso ou erro
  (PRD §7 — "retorno visível em toda gravação").
- **Regras de negócio que dependem de dado de outras pessoas** (última vaga —
  RN04/RN08, conflito de horário — RN05, suspensão — RN10): na E2 o Service
  confere antes de gravar; na E3 a conferência vai para o banco (restrição,
  RLS ou função), porque só o servidor vê a corrida de duas pessoas pela mesma
  vaga. A tela não muda: ela continua recebendo "ficou sem vaga" como erro.
- **Formulários Reativos** com validação, mensagens claras e submit
  desabilitado quando inválido (ID24). Validação reutilizável (placa, domínio
  do e-mail, pelo menos um dia da semana) fica em `shared/validators/`.

### 🎨 2.2. Design Tokens (base do Tailwind)

> A fonte da verdade dos tokens é o [`design-tokens.md`](design-tokens.md), com a
> paleta completa, espaçamento, raios, estados de botão, breakpoints e identidade
> PWA. Aqui fica só o que o setup precisa para configurar o Tailwind e o tema do
> DaisyUI. No Tailwind 4, o antigo `tailwind.config.js` virou o bloco `@theme` do
> CSS global: cada token abaixo vira uma variável ali.

**Onde cada token mora.** O DaisyUI tem um mecanismo próprio de tema, então as
cores que ele já tem um papel para entram no bloco `@plugin "daisyui/theme"` (tema
`rota-fixa`) com o nome do DaisyUI; as que ele não tem viram variável no bloco
`@theme` do Tailwind. Nenhuma cor é declarada nos dois lugares. Os nomes estão em
inglês porque viram classe (`bg-primary`); a tabela completa, com o nome antigo do
Figma, está no `design-tokens.md`.

**Cores no tema do DaisyUI (`rota-fixa`)**

| Token             | Hex       | Variável do tema                                              | Classe de exemplo           |
| :---------------- | :-------- | :------------------------------------------------------------ | :-------------------------- |
| `primary`         | `#F5B800` | `--color-primary`                                             | `btn-primary`, `bg-primary` |
| `text-on-primary` | `#1D2226` | `--color-primary-content`                                     | `text-primary-content`      |
| `surface`         | `#FFFFFF` | `--color-base-100`                                            | `bg-base-100`               |
| `background`      | `#EDEFEA` | `--color-base-200`                                            | `bg-base-200`               |
| `border`          | `#CDD2CB` | `--color-base-300`                                            | `border-base-300`           |
| `text`            | `#1D2226` | `--color-base-content`                                        | `text-base-content`         |
| `surface-dark`    | `#1D2226` | `--color-neutral`                                             | `bg-neutral`                |
| `text-on-dark`    | `#FFFFFF` | `--color-neutral-content`                                     | `text-neutral-content`      |
| `danger`          | `#B3261E` | `--color-error` (texto branco em `--color-error-content`)     | `btn-error`, `bg-error`     |
| `success`         | `#1B6E43` | `--color-success` (texto branco em `--color-success-content`) | `bg-success`                |

Raio de caixa 12 px (`--radius-box`), de botão e campo 8 px (`--radius-field`) e de
etiqueta 4 px (`--radius-selector`); borda de 1 px e `--depth: 0` (sem sombra).

**Cores no `@theme` (o DaisyUI não tem papel para elas)**

| Token                 | Hex       | Variável no `@theme`          | Classe de exemplo        |
| :-------------------- | :-------- | :---------------------------- | :----------------------- |
| `primary-hover`       | `#DCA400` | `--color-primary-hover`       | `hover:bg-primary-hover` |
| `surface-dark-active` | `#30383E` | `--color-surface-dark-active` | `bg-surface-dark-active` |
| `text-muted`          | `#545B61` | `--color-text-muted`          | `text-text-muted`        |
| `danger-hover`        | `#921F18` | `--color-danger-hover`        | `hover:bg-danger-hover`  |
| `danger-soft`         | `#FBE9E7` | `--color-danger-soft`         | `bg-danger-soft`         |
| `success-soft`        | `#E3F1E8` | `--color-success-soft`        | `bg-success-soft`        |
| `disabled`            | `#DCDFDA` | `--color-disabled`            | `bg-disabled`            |
| `text-disabled`       | `#80867F` | `--color-text-disabled`       | `text-text-disabled`     |
| `focus`               | `#1D2226` | `--color-focus`               | `ring-focus`             |

**Fonte, tipografia e raios no `@theme`**

| Papel                                               | Valor                                                                                                                                | Variável no `@theme`                                                          |
| :-------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------- |
| Toda a interface: títulos, horários, texto e botões | Overpass, pesos 400, 600, 700, 800 e 900 (Google Fonts, no `index.html`)                                                             | `--font-sans`                                                                 |
| Ícones                                              | Material Symbols Rounded (Google Fonts, no `index.html`)                                                                             | fonte de ícones, sem variável                                                 |
| Escala de texto                                     | `display`, `time`, `title-1`, `title-2`, `body`, `body-strong`, `label`, `caption`, `tab`, `button` (tamanhos no `design-tokens.md`) | `--text-<token>`, com `--line-height` e `--font-weight`                       |
| Raios                                               | `radius-sm` 4 px, `radius-md` 8 px, `radius-lg` 12 px                                                                                | `--radius-sm`, `--radius-md`, `--radius-lg` (`rounded-full` já é do Tailwind) |

**Breakpoints:** os padrões do Tailwind (`sm` 640, `md` 768, `lg` 1024 e `xl`
1280 px), sem configuração extra.

### 🧾 2.3. O que o setup decidiu (Atividade 07)

> O `/utf-setup` gerou o app a partir deste documento. O que o documento não
> dizia, o setup decidiu, e a equipe ratificou aqui, na mesma branch do PR de
> manutenção. O `package-lock.json` guarda a versão exata de cada pacote; esta
> tabela registra a linha que vale para o semestre.

| Ferramenta                                    | Versão                | Observação                                                                                                                                  |
| :-------------------------------------------- | :-------------------- | :------------------------------------------------------------------------------------------------------------------------------------------ |
| Angular (core, router, forms, service-worker) | 22.2                  | standalone e zoneless, como a §2 pede                                                                                                       |
| Angular CLI e `@angular/build`                | 22.2                  | o `@angular/build` é quem compila, serve e roda os testes                                                                                   |
| TypeScript                                    | 6.0                   | o modo `strict` já vem ligado nesta linha                                                                                                   |
| Vitest + jsdom                                | 5.1 + 30.1            | o jsdom é o navegador simulado em que os testes rodam, no terminal                                                                          |
| Tailwind CSS + `@tailwindcss/postcss`         | 4.3                   | entra pelo PostCSS (`apps/web/.postcssrc.json`), como o `ng new --style=tailwind` gera                                                      |
| DaisyUI                                       | 5.7                   | com `themes: false`: só o tema `rota-fixa` existe, inclusive no modo escuro do aparelho                                                     |
| ESLint + angular-eslint + typescript-eslint   | 10.14 + 22.6 + 8.72.1 | o typescript-eslint fica na mesma versão que o angular-eslint usa; os dois sobem juntos, senão nasce um `node_modules` dentro de `apps/web` |
| Prettier + eslint-config-prettier             | 3.9 + 10.1            | na raiz, valendo para o repositório inteiro                                                                                                 |

- **Opções do `ng new`:** `--style=tailwind --routing --ssr=false --zoneless
--ai-config=none --test-runner=vitest`, com `--skip-git` e `--skip-install`.
  Sem SSR porque o deploy no Render é de site estático e o MVP não precisa de
  renderização no servidor.
- **Nomes de arquivo:** o guia de estilo 2025 do gerador da linha 22 (`app.ts`,
  `app.html`, `app.css`, sem o sufixo `.component`). É o padrão que a §2 deixou
  para o setup ratificar. O que não é componente leva o tipo depois de um
  ponto, `.service.ts` e `.pipe.ts` (`fixed-routes.service.ts`,
  `weekdays.pipe.ts`), e a função pura não leva sufixo (`find-conflict.ts`,
  `upcoming-trips.ts`), ratificado no fechamento da US04.
- **Formatação:** o `.prettierrc` do gerador subiu para a raiz (100 colunas,
  aspas simples, parser `angular` no HTML), junto com o `.editorconfig`
  (2 espaços, `end_of_line = lf`). O `eslint-config-prettier` é o último item
  do `apps/web/eslint.config.js`.
- **Lint:** a configuração recomendada do angular-eslint (`recommended` e
  `stylistic` do typescript-eslint no TypeScript; `templateRecommended` e
  `templateAccessibility` nos templates), com o prefixo `app` nos seletores.
- **Caminhos `$schema`:** no `angular.json` e no `ngsw-config.json` apontam para
  o `node_modules` da raiz (`../../node_modules/...`): com workspaces, não existe
  `node_modules` em `apps/web`.
- **Tema:** tokens com nomes em inglês (§2.2 e `design-tokens.md` 1.1.0), tema
  `rota-fixa` como padrão e botões e campos com 48 px pelo `--size-field`.
- **PWA:** `ng add @angular/pwa`, com o service worker registrado só fora do
  modo de desenvolvimento; manifest com a identidade do `design-tokens.md` e três
  ícones (192, 512 e 512 maskable) no lugar dos oito do gerador. O `dataGroup`
  da agenda sem conexão (US17) não entra no setup: chega com a história.
- **Proteção das branches:** o ruleset `branches protegidas` passou a exigir o
  check `explicacao`. A proteção por API que o `/utf-setup` oferece foi recusada,
  para manter o ruleset com 0 aprovações decidido na Atividade 03.
- **Arquivos do gerador mantidos:** `apps/web/.gitignore` e `apps/web/.vscode/`
  (extensões recomendadas e tarefas do VS Code).

---

## 🗂️ 3. Estrutura do Projeto

```text
.
├── .agents/               # constituição, workflows e prompts dos agentes (§1)
├── CLAUDE.md / AGENTS.md  # cascas por ferramenta (.claude/, .cursor/, .opencode/)
├── README.md              # a vitrine, na estrutura exigida pela ficha
├── docs/                  # prd.md, este arquivo, design-tokens.md, checklist.md e guias
├── specs/                 # uma pasta por história implementada
├── supabase/              # schema.sql: as tabelas, as regras por linha (RLS) e os câmpus
├── package.json           # a raiz do workspace: scripts de orquestração (§3.1)
└── apps/
    ├── web/               # o app Angular — package.json próprio
    └── api/               # reservada para uma API real, se um dia existir
```

> 📌 **Por que `apps/` com duas pastas se só uma tem código.** Nesta disciplina os
> dados vêm do json-server e depois do BaaS: não há backend para escrever. Mas a
> casca do monorepo custa nada agora e evita mover o projeto inteiro no dia em que
> uma API própria fizer sentido. **`apps/api/` nasce vazia, e continua vazia** — o
> setup não gera backend nenhum; ela só guarda o lugar (e o `db.json` do
> json-server, se o documento assim declarar).

> 📌 **A pasta `supabase/`.** O SQL do banco e as regras por linha (§5.2.1)
> moram no `supabase/schema.sql`, que roda uma vez só, colado no SQL Editor do
> painel. O banco não lê o arquivo: ele é a cópia versionada do que foi
> colado, e quem muda o banco muda também o arquivo.

### 📦 3.1. A raiz do monorepo (npm workspaces)

O `package.json` da raiz declara os subprojetos e concentra os comandos:

```json
{
  "name": "rota-fixa-utfpr",
  "private": true,
  "workspaces": ["apps/*"],
  "scripts": {
    "start": "npm run start -w apps/web",
    "build": "npm run build -w apps/web",
    "test": "npm run test -w apps/web",
    "lint": "npm run lint -w apps/web",
    "format": "prettier --write ."
  }
}
```

> 📌 **O que os workspaces resolvem aqui.** Um `npm install` na raiz instala as
> dependências de todos os `apps/*` de uma vez, num `node_modules` só: quem clona o
> repositório roda **um** comando, não um por pasta. A flag `-w` executa um script
> dentro de um subprojeto sem `cd`. O curinga `apps/*` faz qualquer pasta nova ali
> dentro ser reconhecida sem editar este arquivo, e `"private": true` impede a
> publicação acidental no npm. **`apps/api/` não tem `package.json` e é ignorada pelo
> npm** — nada a fazer nela.

### Organização interna do app (`apps/web/src/app/` — feature-driven)

```text
apps/web/src/
├── environments/        # environment.ts e environment.development.ts (§5.3)
└── app/
    ├── app.config.ts    # provideRouter, provideHttpClient, LOCALE_ID, service worker
    ├── app.routes.ts    # o mapa do §4
    ├── core/            # a fundação — existe uma vez no app
    │   ├── models/      # interfaces do §5.1 (FixedRoute, Trip, Subscription…)
    │   ├── data/        # Services de dados + mapeadores (§2.1)
    │   ├── auth/        # AuthService, authGuard, guestGuard, adminGuard
    │   ├── http/        # authInterceptor, errorInterceptor, ApiStatusService, ConnectivityService
    │   └── layout/      # casca do app: app-shell, top-bar, side-nav, footer, offline-page, not-found
    ├── shared/          # caixa de ferramentas — não conhece domínio
    │   ├── ui/          # componentes burros (só input()/output())
    │   ├── pipes/       # weekdays, fare, first-name
    │   └── validators/  # validadores de formulário reutilizáveis
    └── features/        # o negócio — uma pasta por domínio
        ├── auth/        # entrar, criar conta
        ├── agenda/      # agenda da semana, liberar vaga
        ├── search/      # procurar rotas, detalhe, assinar, reserva avulsa
        ├── driver/      # publicar e gerenciar rota, cancelar viagem, embarque
        ├── profile/     # perfil, veículo, reputação
        └── moderation/  # denúncias e suspensão (US19, Could Have)
```

**Regra de dependência** — é a que o revisor de código confere:

- `features/` importa de `core/` e de `shared/`. **Uma feature não importa de
  outra**: se duas precisam da mesma peça, ela sobe para `shared/` (se for
  visual) ou para `core/` (se for dado ou regra).
- `shared/` não importa de `features/` nem de `core/data/` — só de
  `core/models/` (para tipar o `input()`).
- `core/` não importa de `features/`.
- Cada feature expõe as próprias rotas num `<feature>.routes.ts`, carregado
  com `loadChildren` (lazy loading por domínio).

**Do Mapa de Componentes (Figma, Atividade 05) para as pastas.** Caixa que
aparece em telas de mais de um domínio sobe para `shared/ui/`, e a que não
conhece domínio nenhum (um controle genérico, que recebe e devolve valores)
também, mesmo usada num domínio só; as outras caixas de um domínio só ficam
na feature; caixa da moldura do app vai para `core/layout/`. Os seletores
são os do mapa.

| Onde mora           | Componentes (`app-…`)                                                                                                                                    | Por quê                                                                                                                                                                                             |
| :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/layout/`      | `app-shell` (o seletor já é `app-shell`), `top-bar`, `side-nav`, `footer`, `offline-page`, `not-found`                                                   | Moldura do app: uma instância, presente em quase toda tela                                                                                                                                          |
| `shared/ui/`        | `route-plate`, `weekday-strip`, `weekday-picker`, `segmented-control`, `seat-meter`, `status-tag`, `trip-list`, `form-field`, `banner`, `offline-banner` | Aparecem em dois ou mais domínios (ex.: `route-plate` na busca, no detalhe e em minhas rotas) ou não conhecem domínio nenhum (ex.: `segmented-control`, que recebe as opções e devolve a escolhida) |
| `features/auth/`    | `sign-in`, `sign-up`, `resend-verification`, `brand-hero`                                                                                                | Só existem antes de entrar (a caixa de reenvio do e-mail de verificação está só na tela de entrar, US02)                                                                                            |
| `features/agenda/`  | `agenda`, `week-board`, `trip-card`, `release-seat-dialog`                                                                                               | Só na agenda (o `week-board` é a agenda no desktop largo)                                                                                                                                           |
| `features/search/`  | `route-search`, `search-filters`, `route-list`, `route-detail`, `driver-card`, `contact-card`, `subscribe-panel`                                         | Encontrar uma rota e decidir assinar                                                                                                                                                                |
| `features/driver/`  | `route-form`, `my-routes`, `route-card`, `trip-row`, `cancel-trip-dialog`, `trip-boarding`, `trip-summary`, `passenger-list`, `passenger-row`            | Tudo o que só o motorista vê                                                                                                                                                                        |
| `features/profile/` | `profile`, `user-card`, `vehicle-form`                                                                                                                   | Perfil próprio e de terceiros                                                                                                                                                                       |

> 📌 **O que a US04 ratificou no mapa.** O `weekday-picker` (os dias da rota)
> e o `segmented-control` ("Esta semana | 4 semanas") moram em `shared/ui/`
> desde o primeiro uso, como decidido no plano da US04, pela regra acima da
> caixa que não conhece domínio nenhum. O `weekday-picker` é um campo de
> formulário próprio: implementa `ControlValueAccessor` e entra no formulário
> com `formControlName`, como um campo nativo, sem injetar Service. O
> `segmented-control` liga o valor com `model()`. O `trip-list` ainda não
> nasceu: a lista das próximas viagens é um `<ul>` na tela da rota. O
> `direction-toggle` e o `seat-stepper` do protótipo não nasceram: o sentido e
> as vagas ficaram campos nativos do `route-form` (rádio e número). O
> `route-card` é o cartão de "Minhas rotas"; quando a busca (US05) também
> mostrar a rota, a parte comum sobe para o `route-plate` de `shared/ui/`.

> 📌 **Pasta nasce com a história.** A árvore acima é o contrato, não uma lista
> para criar agora: cada pasta aparece quando a primeira história que precisa
> dela é implementada. Pasta vazia o agente lê como código que existe.

> 📌 **Botão não vira componente.** Botões usam a classe `btn` do DaisyUI com
> o tema `rota-fixa`; os estados (carregando, desabilitado com motivo) são os
> do `design-tokens.md`.

---

## 🧭 4. Roteamento e Navegação

> A ficha cobra a API funcional moderna (IDs 16–19): `provideRouter` com
> `withComponentInputBinding()`, parâmetros de rota via Signal `input()`,
> rotas filhas para hierarquia de layout, Functional Guards e Resolvers.

**Configuração** (em `app.config.ts`): `provideRouter(routes,
withComponentInputBinding())` — o parâmetro da URL chega na página como
`input()` com o mesmo nome (`routeId = input.required<string>()`), sem
`ActivatedRoute` (IDs 16–17). O nome do `input()` é o do parâmetro, e o lint
não deixa trocá-lo (`alias`): parâmetro que a pessoa vê em português fica em
português no código também (`?publicada=1` chega em `publicada = input(...)`,
na US04).

**Hierarquia de layout** (ID18): uma casca só, o `AppShell`
(`core/layout/app-shell/`), com as telas como rotas filhas, inclusive
`/criar-conta`.

- **Moldura** — o `top-bar` em cima, o palco central (o `<main>` com o
  `<router-outlet />` das rotas filhas) e o `footer` embaixo.
- **Navegação** (opção B: links na lateral, barra superior só com contexto) —
  abaixo de `lg`, o ☰ do `top-bar` abre a gaveta com o `side-nav`; a partir de
  `lg`, o mesmo `side-nav` fica fixo na lateral esquerda e o ☰ some. Quem
  escolhe os links é a casca, pela sessão: "Entrar" e "Criar conta" para quem
  não entrou; as telas de quem entrou e o "Sair" para quem entrou (US02). O
  `side-nav` continua sem Service: recebe os links e o `showSignOut` por
  `input()` e avisa o toque no "Sair" por `output()`.

**Mapa inicial** — as telas do protótipo viram rotas. Toda rota de feature é
carregada só quando a pessoa entra nela (`loadChildren` / `loadComponent`).

| URL                             | Tela (`app-…`)  | Feature       | Acesso                                                                                                                                                                              | Resolver              |
| :------------------------------ | :-------------- | :------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------- |
| `/`                             | —               | —             | redireciona para `/minhas-rotas` até a agenda existir (US08); depois, para `/agenda`                                                                                                | —                     |
| `/entrar`                       | `sign-in`       | `auth`        | `guestGuard`                                                                                                                                                                        | —                     |
| `/criar-conta`                  | `sign-up`       | `auth`        | `guestGuard`                                                                                                                                                                        | —                     |
| `/agenda`                       | `agenda`        | `agenda`      | `authGuard`                                                                                                                                                                         | —                     |
| `/rotas`                        | `route-search`  | `search`      | público (visitante vê sem dado pessoal — RN17)                                                                                                                                      | —                     |
| `/rotas/:routeId`               | `route-detail`  | `search`      | público, com as partes pessoais só para quem tem vaga                                                                                                                               | `routeDetailResolver` |
| `/minhas-rotas`                 | `my-routes`     | `driver`      | `authGuard`                                                                                                                                                                         | —                     |
| `/minhas-rotas/nova`            | `route-form`    | `driver`      | `authGuard` (sem veículo, a tela convida a cadastrar — US03)                                                                                                                        | —                     |
| `/minhas-rotas/:routeId/editar` | `route-form`    | `driver`      | `authGuard` + dono da rota                                                                                                                                                          | `fixedRouteResolver`  |
| `/viagens/:tripId/embarque`     | `trip-boarding` | `driver`      | `authGuard` + motorista da viagem                                                                                                                                                   | `tripResolver`        |
| `/perfil`                       | `profile`       | `profile`     | `authGuard`                                                                                                                                                                         | —                     |
| `/perfil/:userId`               | `profile`       | `profile`     | `authGuard`                                                                                                                                                                         | —                     |
| `/moderacao`                    | — (US19)        | `moderation`  | `authGuard` + `adminGuard`                                                                                                                                                          | —                     |
| `/sem-conexao`                  | `offline-page` (US17) | `core/layout` | público                                                                                                                                                                             | —                     |
| `/nao-encontrada`               | `not-found`     | `core/layout` | público: é para onde o `fixedRouteResolver` e o `routeDetailResolver` mandam a rota que não existe ou que a pessoa não pode ler (o primeiro, também a de outra conta e a encerrada) | —                     |
| `**`                            | `not-found`     | `core/layout` | público: o endereço que nenhuma rota reconheceu abre a página não encontrada, dentro da casca, e continua na barra                                                                  | —                     |

**Guards e resolvers** — funções (`CanActivateFn`, `ResolveFn`), nunca
classes (ID19), em `core/auth/` e ao lado da feature que os usa:

- `authGuard`: sem sessão, leva para `/entrar?voltar=<url pedida>` e, depois
  de entrar, devolve a pessoa à tela pedida (US02).
- `guestGuard`: com sessão, `/entrar` e `/criar-conta` levam para a tela de
  quem entrou, a mesma da raiz: `/minhas-rotas` até a agenda existir (US08).
  O endereço mora num lugar só, o `SIGNED_IN_HOME`
  (`core/auth/signed-in-home.ts`), que a raiz, o `guestGuard` e a tela de
  entrar usam.
- **Os dois esperam a sessão guardada no navegador ser lida**
  (`whenSessionSettled()`) antes de decidir: logo que o app abre, ela ainda
  não foi lida, e o `authGuard` levaria para `/entrar` quem já tinha entrado
  (US02, CA7). É a mesma espera do `authInterceptor` (§2.1). A espera também
  termina quando um pedido do SDK do Supabase não sai **com o navegador sem
  conexão** (US20, CA9): com o token vencido, o SDK insistiria em renová-lo
  por cerca de 25 s, com a tela em branco. Nesse caso os dois decidem sem
  sessão, e a sessão guardada não é apagada: o SDK a renova quando a conexão
  volta. Quem avisa a falha é o `fetch` que o `supabase.ts` entrega ao SDK
  (`onNetworkFailure`). A entrada (`signIn`) continua esperando a leitura de
  verdade (`whenReady()`).
- **Sessão que acaba com a tela aberta:** o guard só roda na entrada da
  tela, então quem reage é a casca (`AppShell`). Pelo "Sair", a pessoa vai
  para `/entrar`, sem caminho de volta. Por outro motivo (saiu em outra aba,
  ou o Supabase recusou a renovação), quem está numa tela que pede conta vai
  para `/entrar?voltar=<url>`, e quem está numa tela pública fica nela. A
  casca reconhece a tela que pede conta pelo `authGuard` no **`canActivate`**
  dela ou de uma rota mãe (em "Minhas rotas", na rota mãe): a tela nova que
  pedir conta (`/agenda`, `/perfil`) põe o `authGuard` ali, e não em
  `canMatch` nem em `canActivateChild`, que a casca não enxerga.
- `adminGuard`: só o papel administrador passa (US19).
- "Dono da rota" não é guard: a conferência mora no `fixedRouteResolver`, que
  já busca a rota para a tela de editar abrir (US11). "Motorista da viagem"
  ainda não existe: a spec do embarque decide onde a conferência mora. **Guard e
  resolver são conforto de navegação, não segurança:** a regra de verdade é a
  RLS do Supabase (PRD §3, coluna "Não pode").
- Resolver só nas telas que precisam do dado para abrir (a tela da rota, a
  edição da rota e o embarque): ele busca o dado pelo Service antes da tela
  abrir; se o registro não existe ou a pessoa não pode lê-lo (a RLS o
  esconde), abre a página não encontrada (`/nao-encontrada`), com o endereço
  pedido mantido na barra, em vez de abrir tela vazia.
- O `fixedRouteResolver` (a edição da rota) também manda para a página não
  encontrada a rota de outra conta e a encerrada; se a busca falha, volta
  para a lista.
- O `routeDetailResolver` (a tela da rota, `/rotas/:routeId`; US11, CA17)
  não confere o dono nem o estado, porque a tela mostra qualquer rota que a
  pessoa pode ler. Ele entrega à tela a rota achada ou a falha, e a falha
  fica na própria tela: ela avisa e oferece "Tentar de novo", que refaz a
  navegação para o mesmo endereço, e quem busca outra vez é o resolver
  (`runGuardsAndResolvers: 'always'` na rota e `onSameUrlNavigation:
'reload'` na navegação).

> 📌 As folhas de **liberar vaga** e **cancelar viagem** são diálogos sobre a
> tela de origem, não rotas: fechar o diálogo não pode mudar a URL.

---

## 🗄️ 5. Arquitetura de Dados (BaaS)

### 📖 5.1. Glossário Técnico (Mapeamento)

> A ponte entre o português do negócio (PRD §2) e o inglês do código.
> **Dados e código em inglês, interface em português.**

| Termo PRD (PT-BR)                              | Entidade/Tabela (EN)             | Atributos principais                                                                                                                                                                                 |
| :--------------------------------------------- | :------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Usuário (passageiro, motorista, administrador) | `users` · `User`                 | id, email, fullName, phone, role (`member` \| `admin`), createdAt                                                                                                                                    |
| Veículo                                        | `vehicles` · `Vehicle`           | id, ownerId, model, color, plate                                                                                                                                                                     |
| Campus                                         | `campuses` · `Campus`            | id, name, city                                                                                                                                                                                       |
| Rota fixa                                      | `fixed_routes` · `FixedRoute`    | id, driverId, campusId, direction (`to_campus` \| `from_campus`), neighborhood, meetingPoint, weekdays, departureTime, seats, suggestedFareCents, status (`active` \| `closed`), closedAt, createdAt |
| Viagem                                         | `trips` · `Trip`                 | id, routeId, departsAt, status (`scheduled` \| `cancelled` \| `completed`), cancelReason, cancelledAt, cancelledLate                                                                                 |
| Assinatura                                     | `subscriptions` · `Subscription` | id, routeId, passengerId, status (`active` \| `ended`), createdAt, endedAt                                                                                                                           |
| Liberação                                      | `seat_releases` · `SeatRelease`  | id, tripId, subscriptionId, late, createdAt                                                                                                                                                          |
| Reserva avulsa                                 | `bookings` · `Booking`           | id, tripId, passengerId, createdAt                                                                                                                                                                   |
| Falta                                          | `absences` · `Absence`           | id, userId, tripId, kind (`late_release` \| `no_show`), createdAt                                                                                                                                    |
| Avaliação                                      | `ratings` · `Rating`             | id, tripId, raterId, rateeId, score (1 a 5), comment, createdAt                                                                                                                                      |
| Denúncia                                       | `reports` · `Report`             | id, tripId, reporterId, reportedId, reason, status (`open` \| `closed`), createdAt                                                                                                                   |
| Suspensão                                      | `suspensions` · `Suspension`     | id, userId, cause (`absences` \| `moderation`), justification, startsAt, endsAt, createdBy                                                                                                           |
| Aviso de mudança (US18)                        | `notifications` · `Notification` | id, userId, tripId, kind, message, readAt, createdAt                                                                                                                                                 |
| Motorista                                      | papel, não tabela                | é o `users` que tem `vehicles`; aparece como `driverId` na rota                                                                                                                                      |
| Passageiro                                     | papel, não tabela                | é o `users` com `subscriptions` ou `bookings`; aparece como `passengerId`                                                                                                                            |
| Visitante                                      | não tem registro                 | quem não tem sessão; tratado pelos guards e pela RLS                                                                                                                                                 |
| Ponto de encontro                              | atributo                         | `FixedRoute.meetingPoint` (texto livre; nunca endereço de casa — PRD §7)                                                                                                                             |
| Rateio sugerido                                | atributo                         | `FixedRoute.suggestedFareCents` em centavos; vazio = "a combinar" (RN16)                                                                                                                             |
| Vaga                                           | calculada, não tabela            | vagas livres da viagem = `seats` − assinaturas ativas sem liberação naquela viagem − reservas avulsas                                                                                                |
| Agenda                                         | consulta, não tabela             | viagens futuras em que a pessoa é motorista, assinante sem liberação ou dona de reserva avulsa                                                                                                       |
| Histórico                                      | consulta, não tabela             | viagens concluídas ou canceladas da pessoa, com as faltas dela                                                                                                                                       |
| Reputação                                      | calculada, não tabela            | nota média dos `ratings` recebidos (`rateeId`) e número de viagens concluídas; as faltas dos últimos 30 dias só aparecem para a própria pessoa (US14, RN17)                                          |

**Convenções do modelo**

- **Nomes:** tabela em inglês, no plural e em snake_case (`fixed_routes`);
  modelo TypeScript no singular e em PascalCase (`FixedRoute`); campo em
  camelCase no modelo e no `db.json` (`driverId`) e em snake_case na tabela do
  Supabase (`driver_id`). A conversão é mecânica e mora só no mapeador do
  Service (§2.1).
- **Por que `FixedRoute` e não `Route`:** `Route` e `Routes` já são tipos do
  roteador do Angular. Nas telas, o prefixo `route-` dos seletores do Figma
  (`app-route-detail`) sempre quer dizer rota fixa.
- **Coleções do json-server (E2):** as chaves do `db.json` eram os nomes
  das tabelas (`fixed_routes`, `trips`…), então a URL da E2 já era a da E3
  (`/fixed_routes`).
- **Identificadores:** `id` é string nas duas fases — o json-server da linha 1
  gera string, e o Supabase usa `uuid`. O `id` de `users` na E3 é o mesmo do
  usuário do Supabase Auth. A exceção é `campuses`: o `id` é texto, o mesmo
  do `db.json` (`guarapuava`), para a carga inicial e a chave estrangeira
  (`campus_id`) não precisarem de tradução.
- **Conta pendente (US01, RN01):** desde a Atividade 14 a verificação do
  e-mail mora no Supabase Auth (`email_confirmed_at` do usuário de
  autenticação), fora das tabelas do app. Quem tenta entrar com a conta
  pendente recebe o erro `email_not_confirmed`, que o `AuthService` traduz
  (§2.1). Com o Confirm email desligado no desenvolvimento, nenhuma conta fica
  pendente. O campo `emailVerified` que a E2 simulava em `users` do `db.json`
  saiu de uso, e a coleção saiu junto com o `db.json`, na Atividade 15 (#20).
  Religar o Confirm email é assunto da #43.
- **Tempo:** instante em ISO 8601 com fuso (`2026-10-14T18:00:00-03:00`),
  `timestamptz` no Supabase. `departureTime` da rota é só a hora (`18:00`);
  `departsAt` da viagem é a data e a hora. `weekdays` é a lista de dias no
  padrão ISO (1 = segunda … 7 = domingo).
- **Dinheiro:** inteiro em centavos, para não somar erro de ponto flutuante.
- **Nada se apaga** do que o PRD declara imutável (RN15): viagem concluída,
  falta, avaliação e cancelamento mudam de `status`, nunca saem da tabela.
- **Geração de viagens (RN18):** na E2 as viagens não são gravadas: a tela da
  rota as calcula a partir dos dias e do horário da rota que o
  `FixedRoutesService` devolve (a função pura `upcomingTrips`), e a gravação
  em `trips` nasce com a assinatura (US07, #6). Na E3 a geração vai para uma
  função no banco, agendada. A forma da tabela `trips` não muda.

### 📊 5.2. Diagrama ER (Mermaid)

> As tabelas do BaaS e seus relacionamentos. **O diagrama mora só aqui:** o
> README aponta para esta seção em vez de copiá-lo, para que uma entidade nova
> não deixe duas versões do modelo — e o agente escolhendo uma no chute.

```mermaid
erDiagram
    USERS ||--o| VEHICLES : "dirige"
    USERS ||--o{ FIXED_ROUTES : "publica"
    CAMPUSES ||--o{ FIXED_ROUTES : "é ponta de"
    FIXED_ROUTES ||--o{ TRIPS : "gera"
    FIXED_ROUTES ||--o{ SUBSCRIPTIONS : "recebe"
    USERS ||--o{ SUBSCRIPTIONS : "assina"
    SUBSCRIPTIONS ||--o{ SEAT_RELEASES : "libera"
    TRIPS ||--o{ SEAT_RELEASES : "devolve vaga em"
    TRIPS ||--o{ BOOKINGS : "recebe"
    USERS ||--o{ BOOKINGS : "reserva"
    TRIPS ||--o{ ABSENCES : "registra"
    USERS ||--o{ ABSENCES : "acumula"
    TRIPS ||--o{ RATINGS : "permite"
    USERS ||--o{ RATINGS : "avalia"
    TRIPS ||--o{ REPORTS : "origina"
    USERS ||--o{ REPORTS : "denuncia"
    USERS ||--o{ SUSPENSIONS : "cumpre"
    USERS ||--o{ NOTIFICATIONS : "recebe"
    TRIPS ||--o{ NOTIFICATIONS : "motiva"

    USERS {
        uuid id PK
        string email
        string full_name
        string phone
        string role
        timestamptz created_at
    }
    VEHICLES {
        uuid id PK
        uuid owner_id FK
        string model
        string color
        string plate
    }
    CAMPUSES {
        text id PK
        string name
        string city
    }
    FIXED_ROUTES {
        uuid id PK
        uuid driver_id FK
        text campus_id FK
        string direction
        string neighborhood
        string meeting_point
        array weekdays
        time departure_time
        int seats
        int suggested_fare_cents
        string status
        timestamptz closed_at
        timestamptz created_at
    }
    TRIPS {
        uuid id PK
        uuid route_id FK
        timestamptz departs_at
        string status
        string cancel_reason
        timestamptz cancelled_at
        boolean cancelled_late
    }
    SUBSCRIPTIONS {
        uuid id PK
        uuid route_id FK
        uuid passenger_id FK
        string status
        timestamptz created_at
        timestamptz ended_at
    }
    SEAT_RELEASES {
        uuid id PK
        uuid trip_id FK
        uuid subscription_id FK
        boolean late
        timestamptz created_at
    }
    BOOKINGS {
        uuid id PK
        uuid trip_id FK
        uuid passenger_id FK
        timestamptz created_at
    }
    ABSENCES {
        uuid id PK
        uuid user_id FK
        uuid trip_id FK
        string kind
        timestamptz created_at
    }
    RATINGS {
        uuid id PK
        uuid trip_id FK
        uuid rater_id FK
        uuid ratee_id FK
        int score
        string comment
        timestamptz created_at
    }
    REPORTS {
        uuid id PK
        uuid trip_id FK
        uuid reporter_id FK
        uuid reported_id FK
        string reason
        string status
        timestamptz created_at
    }
    SUSPENSIONS {
        uuid id PK
        uuid user_id FK
        string cause
        string justification
        timestamptz starts_at
        timestamptz ends_at
        uuid created_by FK
    }
    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        uuid trip_id FK
        string kind
        string message
        timestamptz read_at
        timestamptz created_at
    }
```

> 📌 **Restrições que o diagrama não desenha** e que viram restrição no banco
> na E3: uma avaliação por par e por viagem (`trip_id`, `rater_id`,
> `ratee_id` únicos — RN14); uma liberação por assinatura e por viagem
> (`trip_id`, `subscription_id` únicos); uma reserva avulsa por pessoa e por
> viagem; `seats` de 1 a 4 e `weekdays` com 1 a 5 dias (RN03); `score` de 1 a 5. O diagrama tem nomes em snake_case porque mostra as tabelas do Supabase;
> no código os mesmos campos aparecem em camelCase (§5.1).

### 🛡️ 5.2.1. O dono de cada tabela e as regras por linha (RLS)

> O guard decide o que a tela mostra; a regra por linha decide o que o banco
> entrega. Tudo o que roda no navegador pode ser mudado por quem usa o app, e a
> chave publicável é pública. Por isso quem protege os dados é o banco: cada
> tabela nasce com a RLS ligada e com uma política para cada operação que o
> app faz.

Das tabelas do diagrama, duas existem no Supabase hoje: `campuses` e
`fixed_routes`. As outras nascem com as histórias delas, cada uma já com as
regras ligadas. O SQL das tabelas e das políticas mora em
`supabase/schema.sql`. O banco não lê esse arquivo: ele é a cópia versionada do
que foi rodado no SQL Editor do painel.

| Tabela         | Coluna do dono                                     | Quem lê                           | Quem cria                                  | Quem altera      | Quem apaga       |
| :------------- | :------------------------------------------------- | :-------------------------------- | :----------------------------------------- | :--------------- | :--------------- |
| `campuses`     | não tem: é tabela de referência                    | qualquer pessoa, com ou sem conta | ninguém pela API                           | ninguém pela API | ninguém pela API |
| `fixed_routes` | `driver_id`, a conta do motorista no Supabase Auth | só o dono                         | quem entrou, e só em nome da própria conta | só o dono        | só o dono        |

As regras, em português, com o nome da política de cada uma:

1. **Qualquer pessoa lê os câmpus, mesmo sem entrar** (`campuses_select_all`).
   É a lista que o formulário mostra, e não tem dado de ninguém. Não existe
   política de escrita: pelo app, ninguém cria, altera nem apaga câmpus.
2. **Só o motorista lê as próprias rotas** (`fixed_routes_select_own`). A linha
   traz o ponto de encontro, que o PRD só mostra ao motorista e a quem tem vaga
   (RN17). Enquanto a busca (US05) e a assinatura (US07) não existem, ninguém
   mais precisa ler. Quando elas chegarem, a regra de leitura muda na spec
   delas.
3. **Quem entrou publica rota só em nome da própria conta**
   (`fixed_routes_insert_own`). O banco preenche o `driver_id` com a conta de
   quem publicou e recusa a linha que traz o `driver_id` de outra pessoa.
4. **Só o motorista altera a própria rota, e ela continua sendo dele**
   (`fixed_routes_update_own`). Vale para editar e para encerrar. Não dá para
   passar a rota para outra conta.
5. **Só o motorista apaga a própria rota** (`fixed_routes_delete_own`).
6. **Quem não entrou não lê, não cria, não altera e não apaga rota nenhuma.**
   Nenhuma política de `fixed_routes` vale para o visitante.

**Como a regra aparece para o app.** A regra filtra as linhas sem avisar: ler,
alterar ou apagar a rota de outra conta devolve lista vazia (`200 []`), e nada
muda no banco. Para quem não é o dono, a rota não existe, e o app mostra "não
achamos". Criar em nome de outra conta é diferente: o banco recusa (`403`,
código `42501`). Os testes de unidade não enxergam essas regras; a prova é
feita com duas contas, pedindo direto à API, e fica registrada no PR.

### 🔒 5.3. Segredos e ambientes

> 🚨 **No front não existe segredo.** O app inteiro é baixado pelo navegador:
> tudo o que estiver em `environment.ts` qualquer pessoa lê no DevTools.
> Por isso o `environment` guarda **endereço e chave pública**, nunca segredo.
> No Supabase, a chave que vai para o app é a **publishable**
> (`sb_publishable_…`, enviada no cabeçalho `apikey`); a proteção dos dados vem
> da Row Level Security, escrita a partir da coluna "Não pode" do PRD §3. A
> **secret key** (`sb_secret_…`) e a senha do banco **nunca** entram no
> repositório nem no app.

| Fase                                     | App roda em                                         | Dados                                                                  | `environment`                                                                   |
| :--------------------------------------- | :-------------------------------------------------- | :--------------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| **Local (E2/MVP)**                       | `npm start` (`ng serve`) em `http://localhost:4200` | json-server: `npm run api`, `db.json` na raiz, `http://localhost:3000` | `apiUrl: 'http://localhost:3000'`                                               |
| **Local (Atividade 14)**                 | `npm start`                                         | contas e sessão no Supabase Auth; o resto ainda no json-server         | `apiUrl: 'http://localhost:3000'`, `supabaseUrl`, `supabasePublishableKey`      |
| **Local (E3, a partir da Atividade 15)** | `npm start`                                         | Supabase, o mesmo projeto da produção (ver abaixo)                     | `apiUrl` = URL do projeto + `/rest/v1`, `supabaseUrl`, `supabasePublishableKey` |
| **Produção (E3)**                        | Render, publicado a partir da `main`                | Supabase, projeto `rota-fixa-utfpr`                                    | os mesmos campos, em `environment.ts`                                           |

**O projeto no Supabase** (criado na Atividade 14):

- Um projeto só para a equipe: `rota-fixa-utfpr`, na organização `Rota Fixa
UTFPR`, plano gratuito, região **South America (São Paulo)**, a mais perto
  de quem usa. Todos os integrantes são membros da organização e abrem o
  projeto no painel com a conta de cada um.
- **Authentication → URL Configuration:** Site URL `http://localhost:4200`, o
  endereço do `ng serve` (o padrão do Supabase, 3000, era o do
  json-server do MVP). Muda para o endereço publicado na Atividade 16.
- **Authentication → Sign In / Providers → Email:** Confirm email
  **desligado** enquanto desenvolvemos (o porquê está na §2.1).
- O **Project URL** e a **chave publicável** (botão Connect do painel) vão
  para os dois arquivos de `apps/web/src/environments/`, nos campos
  `supabaseUrl` e `supabasePublishableKey`. Os dois são públicos por natureza:
  o navegador de qualquer visitante os recebe.

**Regras**

- Dois arquivos, gerados pelo Angular: `environment.development.ts` (usado no
  `ng serve`) e `environment.ts` (usado no build de produção). Os dois têm os
  mesmos campos; só os valores mudam. Os Services leem `environment.apiUrl` e
  nunca escrevem URL à mão. A exceção é a API pública de terceiros, sem chave
  e igual em todos os ambientes (o ViaCEP da US04): o endereço fixo mora no
  próprio Service (`PostalCodeService`), e só nele.
- Não usamos `.env` no app: no Angular ele não esconderia nada, só daria a
  falsa impressão de que esconde.
- Credencial de ferramenta (token do GitHub, chave do Context7, acesso ao
  painel do Supabase) fica na configuração de cada pessoa, fora do
  repositório. `git status` depois de configurar qualquer ferramenta não pode
  mostrar arquivo novo de configuração.
- **Adiado, e escrito como adiado:** separar um projeto Supabase de
  desenvolvimento e outro de produção. Na E3 começamos com um só (o plano
  gratuito basta para a turma testar), e a publicação no Render, na
  Atividade 16, continuou com ele.

---

## 🗺️ 6. Mapa de Domínios e Rotas

> **Este índice cresce.** Não é para preencher agora: **uma linha por história
> implementada** — a spec é que define rota e contrato. Aqui fica só o mapa de
> quem já existe.

| Domínio  | Rota                                   | Guard                                                            | Dados (service)                                                                                                                           | US         |
| :------- | :------------------------------------- | :--------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------- | :--------- |
| `auth`   | `/entrar` e `/criar-conta`             | `guestGuard`                                                     | `AuthService` → Supabase Auth (pelo SDK)                                                                                                  | US01, US02 |
| `driver` | `/minhas-rotas` e `/minhas-rotas/nova` | `authGuard`                                                      | `FixedRoutesService` (`/fixed_routes`), `CampusesService` (`/campuses`), `PostalCodeService` (ViaCEP), `AuthService` (a pessoa da sessão) | US04       |
| `search` | `/rotas/:routeId`                      | — (público; o `routeDetailResolver` busca a rota antes de abrir) | `FixedRoutesService`, `CampusesService`                                                                                                   | US04, US11 |
| `driver` | `/minhas-rotas/:routeId/editar`        | `authGuard` + `fixedRouteResolver` (dono da rota e rota ativa)   | `FixedRoutesService` (`/fixed_routes`, com `PUT`, `PATCH` e `DELETE`), `CampusesService` (`/campuses`), `AuthService` (quem entrou)       | US11       |
| `layout` | `/nao-encontrada` e `**`               | —                                                                | — (a página não encontrada não busca dado)                                                                                                | US11       |

---

## 📅 7. Histórico

| Data       | Versão | O que mudou                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| :--------- | :----- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01/10/2026 | 1.0.0  | Versão inicial (Atividade 06): stack Angular 22+, json-server → Supabase, camada de dados, estrutura core/shared/features, rotas, glossário técnico, diagrama ER e segredos                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 07/10/2026 | 1.0.1  | Revisão cruzada da Entrega 1: o diagrama ER deixa de ser copiado no README e passa a morar só na §5.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 03/11/2026 | 1.1.0  | Atividade 07: tokens com nomes em inglês e tema do DaisyUI (§2.2); decisões do setup ratificadas (§2.3)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 18/11/2026 | 1.1.1  | US01 (#1): primeira linha do mapa de domínios e rotas (§6)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 22/11/2026 | 1.1.2  | US01 (#1): a §2.1 passa a dizer quando cada interceptor nasce — o `authInterceptor` com o Supabase (E3) e o `errorInterceptor` com a primeira história que traduza 401 ou falta de rede no app inteiro                                                                                                                                                                                                                                                                                                                                                                                      |
| 22/11/2026 | 1.1.3  | US01 (#1), com o conteúdo da #21: a casca passa a ser uma só, o `AppShell` — a casca pública e a `bottom-nav` saem, e a navegação abaixo de `lg` é a gaveta do ☰ (§4); `app-shell` e `footer` entram em `core/layout/` (§3); a troca da E3 também registra o `authInterceptor` no `app.config.ts` (§2)                                                                                                                                                                                                                                                                                     |
| 26/11/2026 | 1.2.0  | US04 (#4): id à mão no `db.json` não é só de dígitos (§2); a falha de API de terceiros é traduzida por quem chama, e os interceptors só agem no `environment.apiUrl` (§2.1); sufixos `.service.ts` e `.pipe.ts` (§2.3); `weekday-picker`, `segmented-control` e `route-card` no mapa, sem `direction-toggle` e `seat-stepper` (§3); nome do parâmetro da URL no `input()` (§4); o endereço fixo do ViaCEP mora no Service (§5.3); duas linhas da US04 no mapa (§6)                                                                                                                          |
| 26/11/2026 | 1.2.1  | US04 (#4), pendências da auditoria final: a caixa que não conhece domínio nenhum também sobe para `shared/ui/`, como o `weekday-picker` e o `segmented-control`, desde o primeiro uso, e o `trip-list` ainda não nasceu (§3); a tela da rota não tem resolver, que fica para as telas que precisam do dado para abrir (§4); na E2 as viagens são calculadas na tela da rota, e a gravação em `trips` nasce com a assinatura, com o nome `FixedRoutesService` corrigido (§5.1); o `AuthService` na linha `driver` do mapa (§6)                                                               |
| 29/11/2026 | 1.3.0  | Atividade 14 (`chore/supabase-auth`): o Supabase Auth entra antes dos dados, uma troca de cada vez (§2); `@supabase/supabase-js` na Stack, só para o Auth (§2); a sessão, o cliente por `InjectionToken`, o erro pelo `error.code`, o domínio da UTFPR no formulário e o Confirm email desligado no desenvolvimento (§2.1); o `authInterceptor` nasce com o Auth, levando o token ao `apiUrl` (§2.1); o projeto no Supabase e a fase da Atividade 14 na tabela de ambientes (§5.3); a conta pendente pelo `email_not_confirmed` do Supabase Auth, sem o `emailVerified` do `db.json` (§5.1) |
| 01/12/2026 | 1.4.0  | US02 (#2): o SDK do Supabase na abertura e o aviso do pacote inicial em 700 kB; o cliente falso do Supabase como padrão de todos os testes (§2); a caixa `resend-verification` em `features/auth/` (§3); a raiz e o `guestGuard` levam a `/minhas-rotas` até a agenda existir, pelo `SIGNED_IN_HOME` (§4); os guards chegaram, e a conta vai para o Supabase Auth, não mais para `/users` (§6)                                                                                                                                                                                              |
| 03/12/2026 | 1.4.1  | US02 (#2), Tarefas 8 e 9: as duas regras do `authInterceptor`, a barra depois do `apiUrl` e a espera pela sessão guardada; o `errorInterceptor` só encerra a sessão no 401, sem navegar (§2.1); a casca escolhe o menu pela sessão e leva a `/entrar` quem perde a sessão numa tela que pede conta, reconhecida pelo `authGuard` no `canActivate` (§4)                                                                                                                                                                                                                                      |
| 03/12/2026 | 1.4.2  | US02 (#2), Tarefa 10, pendências da auditoria final: o `app.config.ts` registra o `authInterceptor` desde a Atividade 14, e o pacote inicial tem 609 kB (§2); o SDK do Supabase é importado só em `core/auth/`, e o `AuthService` é a única classe que o chama (§2.1); os dois guards esperam a sessão guardada ser lida (`whenReady()`) antes de decidir (§4)                                                                                                                                                                                                                              |
| 04/12/2026 | 1.5.0  | Atividade 15, US11 (#8), Tarefa 1, antes do código: o `authInterceptor` põe o `apikey` em toda requisição ao `apiUrl`, com ou sem sessão, e o `errorInterceptor` avisa a causa numa faixa da casca e encerra a sessão no 401, sem substituir o `failed` dos Services (§2.1); o resolver e o `**` abrem a página não encontrada, e não mais a lista nem `/rotas` (§4); o `id` de `campuses` é texto, o mesmo do `db.json` (§5.1 e §5.2)                                                                                                                                                      |
| 05/12/2026 | 1.5.1  | Atividade 15 (`chore/20-dados-no-supabase`, #20): a troca dos dados para o Supabase vira tarefa técnica, num PR de manutenção, antes da história (US11, #8); quem é o dono de cada tabela e as regras por linha, em português, com o nome de cada política (§5.2.1); o json-server sai do repositório, com o `db.json`, o script `api` e a dependência (§2, §2.3, §3.1), e os `TODO #20` que continuam passam a apontar para a #43                                                                                                                                                          |
| 05/12/2026 | 1.6.0  | Atividade 15, US11 (#8), Tarefas 2 a 7: a página não encontrada, em `core/layout/`, abre no `**` e em `/nao-encontrada`, o destino dos resolvers (§3 e §4); o `errorInterceptor` avisa a causa numa faixa da casca, e os dois interceptors conferem o endereço pelo `is-api-request.ts` comum (§2.1); editar, encerrar e excluir a rota com `PUT`, `PATCH` e `DELETE` (§6); o `fixedRouteResolver` na edição, onde mora a conferência de dono, e o `routeDetailResolver` na tela da rota (§4 e §6); nenhum Service escreve a chave do projeto (§2.1); a pasta `supabase/` (§3)              |
| 05/12/2026 | 1.7.0  | Atividade 16, US20 (#48): o estado da conexão vem do navegador, pelo `ConnectivityService`, e a frase única `OFFLINE_ACTION_HINT` explica o botão desligado, num `<p>` fora de região viva, com o `id` terminado em `-offline-hint` (§2.1); o `ApiStatusService` guarda a causa da faixa de erro e apaga o "Sem conexão" quando a conexão volta (§2.1); `core/http/` na árvore com os dois Services (§3)                                                                                                                                                                                    |
| 05/12/2026 | 1.7.1  | US20 (#48), Tarefa 6: os guards e o `authInterceptor` esperam o `whenSessionSettled()`, que também termina quando um pedido do SDK não sai com o navegador sem conexão (§2.1 e §4); com o navegador sem conexão, a resposta 504 do service worker conta como falta de rede (§2.1).                                                                                                                                                                                                                                                                                                          |
| 05/12/2026 | 1.7.2  | Revisão da Entrega 3: o deploy é no Render (Static Site), publicado a partir da `main` a cada merge desde a Atividade 16, e não na Vercel (§2, §2.3 e §5.3).                                                                                                                                                                                                                                                                                                                                                                                                                                |

---

## 🛑 O que ainda **não** está neste documento

Detalhes de funcionalidade — contratos de uma tela específica, máquinas de
estado de uma história — **não entram aqui**: nascem sob demanda no `spec.md`
de cada história. Este documento guarda só o que vale para o sistema inteiro.
