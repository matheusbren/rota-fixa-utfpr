# Parecer de Código — Tarefa 6

**Veredito:** APROVADO

## Apontamentos (bloqueiam)

Nenhum.

O que conferi:
- **Diff:** li o `git diff a9ee53c -- apps/` inteiro.
  - São 7 arquivos, todos no índice. O `git diff` sem argumento sai vazio.
  - Os 7 são os "Arquivos previstos" da Tarefa 6: `safe-return-url.ts` e `.spec.ts`, `sign-in.ts` e `.spec.ts`, a constante nova (`core/auth/signed-in-home.ts`), `app.routes.ts` e `auth.guards.ts`. Nenhum arquivo está fora do que o plano permite.
- **`npm test`:** 22 arquivos e 247 testes, todos passando. A Tarefa 5 fechou com 21 e 237. Os 10 testes novos são:
  - 7 no `safe-return-url.spec.ts`, o arquivo novo (1 caminho aceito e 6 trocados);
  - 3 no `sign-in.spec.ts`.
- **`npx ng lint`:** "All files pass linting.".
- **`npx ng build`:** passa. O pacote inicial tem 606,27 kB, abaixo do aviso de 700 kB.
- Não rodei o `prettier --check`, porque este despacho não o lista entre os comandos permitidos.
- **Os destinos da Tarefa 5 que vieram para esta tarefa (`tarefa-05-decisoes-r1.md`) foram cumpridos:**
  - **A constante.** A tela de quem entrou é uma constante só, `SIGNED_IN_HOME` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/signed-in-home.ts:5`), com a nota de que muda com a US08 (`:1-2`). Quem a usa:
    - a raiz (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/app.routes.ts:9`);
    - o `guestGuard` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.guards.ts:28`);
    - o `safeReturnUrl` (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/safe-return-url.ts:16`), por onde a tela de entrar chega a ela (`/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/sign-in/sign-in.ts:64`).

    Procurei `minhas-rotas` no resto do código do app. Nenhum outro lugar usa esse caminho como destino de quem entrou. Os outros usos são links para a própria tela: o menu do `AppShell`, o `route-detail.html` e o `my-routes.html`.
  - **O `voltar` como lista.** O `safeReturnUrl` recebe `unknown` e só aceita `string` (`safe-return-url.ts:10-12`). O `voltar` da tela passou a `input<unknown>()` (`sign-in.ts:29`). A lista tem caso em dois lugares:
    - no `safe-return-url.spec.ts:17-19`;
    - no `sign-in.spec.ts:152-155`, que prova que a tela não trava em "Entrando…".
  - **Comentários velhos.** Saiu o "Do toque até 'Minhas rotas' abrir" (agora `sign-in.ts:53` fala da tela de destino). Saiu também o `TODO #2` da Tarefa 6 do `sign-in.ts`.
- **Camadas e sintaxe** (`architecture.md` §2, §2.3, §3 e §4):
  - O `core/` não importa de `features/`. A tela (`features/auth/`) e o `app.routes.ts` importam de `core/auth/`, o que a §3 permite.
  - A função pura e a constante moram em arquivos sem sufixo, como o `find-conflict.ts` da §2.3. Os nomes do código estão em inglês, e o `voltar` continua em português, com o mesmo nome do parâmetro da URL (§4).
  - `input()` como função, `inject()`, nenhum `any`.
  - O `guestGuard` trocou o `createUrlTree(['/minhas-rotas'])` por `parseUrl(SIGNED_IN_HOME)`, que lê a constante como uma URL inteira.
  - A raiz passou de `redirectTo: 'minhas-rotas'` (relativo) para `'/minhas-rotas'` (absoluto). Na raiz os dois levam ao mesmo lugar, e o `app.spec.ts` continua passando com `/` levando a `/entrar?voltar=%2Fminhas-rotas`.
- **Duplicação:** procurei `startsWith`, `navigateByUrl`, `parseUrl` e `createUrlTree` no código do app. Não existe outra conferência de caminho de volta.
- **Testes:**
  - O `safe-return-url.spec.ts` testa a função pura só pelo que entra e pelo que sai.
  - Os casos novos do `sign-in.spec.ts` abrem `/entrar?voltar=…` pelo roteador e conferem a URL e o título da tela de chegada, como o caso do CA9 já fazia.
  - Nenhum teste depende de como a função foi escrita.

## Sugestões (não bloqueiam)

- **Dois comentários do diff ainda repetem o valor que a constante guarda:**
  - `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/app.routes.ts:7-8`: "A raiz leva à tela de quem entrou, hoje 'Minhas rotas'";
  - `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/auth.guards.ts:22-23`: "levam à tela de quem entrou, hoje 'Minhas rotas'".

  A constante existe para a troca da US08 acontecer num lugar só, e quem marca essa troca é a nota de `signed-in-home.ts:1-2`. Uma busca por "US08" acha a constante, mas não acha esses dois comentários.
  - Prejuízo: quando a US08 trocar a constante pela agenda, os dois comentários vão continuar dizendo "hoje 'Minhas rotas'", e nada no código aponta para eles.
  - Correção: tirar o ", hoje 'Minhas rotas'" dos dois comentários, ou trocá-lo por uma menção a `SIGNED_IN_HOME`.
- **A garantia do `safeReturnUrl` depende de quem usa o resultado, e o comentário não diz isso** — `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/auth/safe-return-url.ts:3-6`.
  - O comentário diz que "só passa um caminho do próprio app" e explica a recusa do `//` e do `/\` pelo que "o navegador lê".
  - Só que o navegador também apaga a tabulação e a quebra de linha antes de ler um endereço. O caminho `/\t/exemplo.com` passa na conferência: começa com `/`, e o segundo caractere é a tabulação. Mesmo assim, o navegador o lê como `http://exemplo.com/`. Conferi com `new URL('/\t/exemplo.com', 'http://localhost:4200')` no Node, que segue o mesmo padrão de URL do navegador (WHATWG).
  - Hoje isso não faz mal. O único uso é o `router.navigateByUrl` de `sign-in.ts:64`. Ele sempre transforma o texto num caminho do próprio app (`parseUrl`, em `/home/matheus/ATVroni/rota-fixa-utfpr/node_modules/@angular/router/fesm2022/_router-chunk.mjs:4742`) e nunca sai do app: no pior caso, cai no coringa `**`.
  - Prejuízo possível: se um dia o resultado for para um `href`, para o `location` ou para o endereço de volta de um e-mail do Supabase (o `emailRedirectTo`), a conferência deixa passar um endereço de fora.
  - Há duas saídas. O comentário pode dizer que a garantia vale para o `navigateByUrl`. Ou a função pode recusar também os caracteres de controle, com um caso a mais no `safe-return-url.spec.ts`. Como a regra exata foi decidida no plano ("começa com `/` e não com `//` nem `/\`"), mudar a regra é decisão do Matheus.

## Observações fora do escopo deste diff

- `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/auth/auth.routes.ts:6` diz que o `guestGuard` leva quem já entrou "para 'Minhas rotas'". O arquivo não está no diff. Com a US08, esse comentário fica errado, como os dois da primeira sugestão. Pode ser corrigido junto com eles ou no commit de documentação do fechamento.
