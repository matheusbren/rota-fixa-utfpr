# Parecer de Código — Tarefa 10

**Veredito:** APROVADO

**Ressalva: eu não rodei `npm test`, `npm run lint` nem `npm run build`.** Quem fecha a tarefa precisa rodar os três antes do commit.

- **Motivo:** esta sessão do revisor foi aberta em modo somente leitura, que proíbe comando que crie ou altere arquivo. O despacho liberou o build, mas a trava é da sessão, e o despacho não a levanta.
- **O que eles gravam:** o `ng build` grava em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/dist`; o `ng test` grava em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/.angular/cache` (`.tsbuildinfo` e `vitest/…/results.json`, os dois com data de hoje, 13:39).
- **O que vale o veredito:** o diff lido inteiro e as conferências abaixo, que não gravam nada. Em cada uma eu digo o que usei no lugar do comando.

## Apontamentos (bloqueiam)

Nenhum.

O que conferi:

- **Diff:** li o `git diff fe0482466778f770b89651599f17d550d2c7729c` inteiro.
  - São 6 arquivos, 28 linhas a mais e 12 a menos, todos no índice, exatamente os "Arquivos previstos" da Tarefa 10.
  - Não há arquivo sem rastreio, e `apps/web/.vitest/` não existe. O `git status` ficou igual depois das minhas conferências.
- **Comportamento:** nada muda.
  - Nos três `.ts`, as 9 linhas novas começam com `//` e nenhuma linha foi removida. Conferi por filtro no diff, não só por leitura.
  - Nenhuma linha nova traz diretiva (`@ts-`, `eslint-`, `prettier-ignore`). O compilador descarta comentário, então o código que roda é o da base.
  - Nenhum arquivo do `dist` atual contém "TODO #20".
- **No lugar do `npm run lint`:** rodei o ESLint direto, a partir de `apps/web`, com `eslint "src/**/*.ts" "src/**/*.html"`, sem `--cache` e sem `--fix`.
  - São os padrões do alvo `lint` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/angular.json:82`) e a mesma configuração (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/eslint.config.js`).
  - Saída 0, sem erro nem aviso.
- **Prettier** (`prettier --check`, o binário da raiz):
  - Os três `.ts` passam.
  - O `README.md` passa, como na base.
  - O `specs/README.md` passa, e na base falhava: a linha nova, um caractere mais longa, acertou a largura da coluna.
  - O `docs/architecture.md` falha, como já falhava na base.
  - Nenhum arquivo passou a falhar por causa do diff. O `git diff --check` saiu limpo.
- **No lugar do `npm test`:** só tenho prova indireta.
  - As mudanças em `.ts` são só comentário.
  - Entre o commit da Tarefa 9 (`884c466`, que o parecer dela registrou com 24 arquivos e 279 testes passando) e a base, a única mudança em `apps/` foram comentários no `fake-supabase.ts`.
  - O registro do Vitest em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/.angular/cache/22.2.5/web/vitest/da39a3ee5e6b4b0d3255bfef95601890afd80709/results.json` marca a última rodada às 13:39:06 de hoje, com 24 arquivos e nenhum com falha. A última alteração de fonte é das 13:34:46. Essa rodada não é minha.
- **No lugar do `npm run build` (os 609 kB):** medi o `dist` que já existia em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/dist/web/browser/`, gerado às 13:39 de hoje, depois da última alteração de fonte.
  - Os arquivos de abertura são o `main-L25OQBOR.js` (242 863 bytes), os dois que ele importa de forma estática, `chunk-C--eo8Au.js` (129 286) e `chunk-DbCrV71f.js` (161 869), e o `styles-CMPI7WZD.css` (74 965).
  - A soma é 608 983 bytes, ou 608,98 kB na conta do Angular, que divide por 1000 (`/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@angular/build/src/utils/format-bytes.js:16-17`). Bate com os 609 kB.
  - O aviso em 700 kB e o erro em 1 MB estão em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/angular.json:35-36`.
  - Ao rodar o build, a linha "Initial total" deve mostrar 608,98 kB.
- **Os `TODO #20`:** o `grep -rn "TODO #20" apps/web/src` acha os três novos e o que já existia. O formato é o de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/data/fixed-routes.service.ts:179-180`: `// TODO #20:`, no fim do bloco de comentário acima da declaração, com `(architecture.md §2.1)` no fim. Nenhum mente:
  - `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.ts:117-120`:
    - a conta já ativa é o ramo `created-active` (`:136-138`);
    - a conta pendente é provada com o cliente falso em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.spec.ts:303-318` (`created`) e `:138` (`unverified`);
    - o servidor de e-mail próprio está na §2.1 (`/home/matheus/ATVroni/rota-fixa-utfpr/docs/architecture.md:145-146`).
  - `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/auth.interceptor.ts:20-22`: bate com a §2.1 (`architecture.md:152-155`) e com a segunda premissa da spec.
  - `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/shared/validators/institutional-email.ts:14-15`:
    - o validador só é usado no formulário de cadastro (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-up/sign-up.ts:30`), e o `AuthService.signUp` só normaliza o e-mail;
    - bate com `architecture.md:136-139`;
    - é só comentário: `shared/` continua sem importar de `core/data/` e sem injetar Service.
- **`/home/matheus/ATVroni/rota-fixa-utfpr/docs/architecture.md`, frase por frase:**
  - §2 (`:60`), "registra o `authInterceptor` desde a Atividade 14": está em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/app.config.ts:26`. O registro entrou no commit `884c466`, a Tarefa 9 da US02, que é a história da Atividade 14. A §2.1 já dizia "nasce com o Supabase Auth, na Atividade 14".
  - §2 (`:82`), 609 kB: conferido acima.
  - §2.1 (`:125-127`), "importado só em `core/auth/`":
    - o `grep` por `@supabase/supabase-js` em `apps/web/src` acha três arquivos, todos em `core/auth/`: `auth.service.ts:2`, `supabase.ts:2` e `testing/fake-supabase.ts:10`;
    - só o `AuthService` injeta o `SUPABASE` (`auth.service.ts:41`);
    - o `createClient` está em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/supabase.ts:20`;
    - sobre "usa os tipos dele", ver a sugestão 1.
  - §4 (`:498-501`), os dois guards esperam o `whenReady()`: `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.guards.ts:16` e `:27`. O interceptor faz a mesma espera (`auth.interceptor.ts:28`). A §2.1 já citava "a mesma espera dos guards, §4" (`:162`), e agora a §4 fala dela.
  - Cabeçalho na 1.4.2 (`:4`), com a data de hoje (`:5`). A linha do histórico (`:825`) descreve as quatro mudanças, com as seções certas.
- **`/home/matheus/ATVroni/rota-fixa-utfpr/README.md` contra o `architecture.md` e o código:** nenhuma contradição.
  - A Stack (`:31`) conta a mesma história da §2, "uma troca de cada vez".
  - "Como rodar" (`:63-65`):
    - a raiz leva a `/minhas-rotas` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/app.routes.ts:9`), e o `authGuard` (`:22`) leva a `/entrar`;
    - os dois menus estão em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.ts:11-18`, e o "Sair" em `app-shell.html:23`;
    - quem publica é o `auth.currentUserId()` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.ts:203`), e `sample-user` não aparece mais em `apps/web/src`.
  - O `db.json` (`:75-76`): a única gravação HTTP do app é o `POST` de `fixed-routes.service.ts:211`.
- **`/home/matheus/ATVroni/rota-fixa-utfpr/specs/README.md:7`:** 10 tarefas, e o plano tem 10.
- **A lista do que reprova:** não há código novo, então não há camada, sintaxe, tratamento de erro, abstração nem teste a julgar. As linhas novas não trazem chave nem URL de ambiente.

## Sugestões (não bloqueiam)

1. **"usa os tipos dele" diz menos do que o arquivo faz** — `/home/matheus/ATVroni/rota-fixa-utfpr/docs/architecture.md:127`.
   - O `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/testing/fake-supabase.ts` também instancia duas classes de erro do SDK: `new AuthApiError(...)` (`:240`) e `new AuthRetryableFetchError(...)` (`:244`).
   - Prejuízo em produção: nenhum. É arquivo de teste e continua sem chamar o Supabase.
   - O risco é a próxima auditoria apontar de novo a frase que esta tarefa existe para acertar.
   - Proposta: "usa os tipos e as classes de erro dele".
   - O texto veio do plano (`/home/matheus/ATVroni/rota-fixa-utfpr/specs/2-entrar-e-sair/plan.md:272-274`); o implementador seguiu o que estava escrito.

2. **O "609 kB" vai envelhecer de novo** — `/home/matheus/ATVroni/rota-fixa-utfpr/docs/architecture.md:81-82`.
   - Era 606 kB na Tarefa 5 (`plan.md:159`) e é 609 kB agora. A próxima história que puser código na abertura muda o número, e a auditoria dela aponta a mesma linha.
   - A frase só precisa sustentar o motivo do aviso em 700 kB.
   - Proposta: datar o número ("609 kB no fechamento da US02") ou arredondar ("cerca de 610 kB").

3. **O README não diz que rodar agora depende do Supabase** — `/home/matheus/ATVroni/rota-fixa-utfpr/README.md:56-65`.
   - Antes do login, os dois terminais bastavam. Agora criar conta e entrar falam com o projeto do Supabase pela internet.
   - A conta pede e-mail da UTFPR, e nenhum e-mail de verificação chega (Confirm email desligado).
   - Quem roda pela primeira vez sem rede vê "Não foi possível entrar agora." e não acha pista no README.
   - Proposta: uma frase em "Como rodar". Não estava no item (b) da tarefa.

## Observações fora do escopo deste diff

- **A spec e a arquitetura não concordam sobre qual Issue fecha o "Confirm email desligado".**
  - A spec diz #20 (`/home/matheus/ATVroni/rota-fixa-utfpr/specs/2-entrar-e-sair/spec.md:132`).
  - A §2.1 diz que religar é "decisão adiada para a publicação (Atividade 16)" (`/home/matheus/ATVroni/rota-fixa-utfpr/docs/architecture.md:145-146`), e a #20 é a migração dos dados, da Atividade 15 (`architecture.md:581`, `spec.md:97`).
  - O `TODO #20` novo de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.ts:117` herdou o número da spec, como o plano mandou.
  - Quando a #20 fechar, o `grep "TODO #20"` vai devolver esse ponto sem que ela o resolva.
  - Candidata a Issue: decidir qual Issue fecha a premissa, acertar a spec (que só o usuário altera) e, se o número mudar, o `TODO`.
- **A seção "Telas da Aplicação" do README ainda mostra o app de antes do login** — `/home/matheus/ATVroni/rota-fixa-utfpr/README.md:78-89`.
  - Abri `/home/matheus/ATVroni/rota-fixa-utfpr/docs/telas/desktop-1-criar-conta.png` e `/home/matheus/ATVroni/rota-fixa-utfpr/docs/telas/desktop-4-minhas-rotas.png`: o menu traz "Criar conta", "Minhas rotas" e "Publicar uma rota fixa" juntos, sem "Entrar" e sem "Sair". Os prints são de 27 e 28/11.
  - Não há print da tela de entrar, e o texto fala nas "duas histórias desta fase".
  - O texto novo de `README.md:63-65` descreve um menu que as imagens logo abaixo não mostram.
  - Candidata a Issue de manutenção, ou ao fechamento da história.

### Critical Files for Implementation

Esta seção não é do formato do `revisor-codigo.md`: o formato de saída desta sessão a exige no fim. Ela lista os arquivos que importam para aplicar as sugestões e as observações acima.

- /home/matheus/ATVroni/rota-fixa-utfpr/docs/architecture.md
- /home/matheus/ATVroni/rota-fixa-utfpr/README.md
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.service.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/testing/fake-supabase.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/specs/2-entrar-e-sair/spec.md
