# Parecer de Código — Tarefa 5

**Veredito:** APROVADO

Rodada 1. Revisei o `git diff --cached` (9 arquivos) contra o `docs/architecture.md` 1.5.0 (§2.1, §3 e §4), o `docs/design-tokens.md` 1.1.1 e o `.agents/rules/01-angular-strict-rules.md`. Não rodei os testes nem o lint: uso os números do coordenador (`npm test` com 27 arquivos e 359 testes, e `npm run lint`, os dois passando) e o build relatado pelo implementador (abertura de 612,49 kB, abaixo do aviso de 700 kB). O `git diff --cached --check` não acusou nada. O que digo do DaisyUI vem da leitura do CSS do pacote 5.7.50 instalado, e a assinatura do `afterNextRender`, da documentação atual do Angular; nada foi executado no navegador. A raiz é `/home/matheus/ATVroni/rota-fixa-utfpr/`; os caminhos de código partem de `apps/web/src/app/`, e os outros, da raiz.

## Apontamentos (bloqueiam)

Nenhum.

## O que foi conferido

- **`close` (`core/data/fixed-routes.service.ts:373-389`):** `PATCH` com dois parâmetros, `id=eq.<id>` e `status=eq.active` (`:380`), corpo só com `status` e `closed_at` (`:374-377`, tipado por `Pick` da linha) e `Prefer: return=representation` (`:381`). Os dois campos vão juntos, como a restrição do banco exige (`supabase/schema.sql:41`), e o dono continua lendo a linha encerrada (`supabase/schema.sql:73-75`), então ela volta na resposta. Lista com linha vira `closed`; lista vazia, `not-found` (`:384-386`).
- **`remove` (`:395-407`):** `DELETE` com um parâmetro só, `id=eq.<id>` (`:398`), e o `Prefer` (`:399`); o mesmo mapeamento.
- **O Observable nunca termina em erro:** o `catchError` é o último operador dos dois (`:387` e `:405`) e cobre a requisição e o `map` (uma resposta sem lista também vira `failed`). É o que a §2.1 pede (`docs/architecture.md:176-179` e `:192-194`). Os testes conferem que nenhum erro chega a quem assina, sem conexão e com 500 (`core/data/fixed-routes.service.spec.ts:679-689` e `:734-744`).
- **Tipos (`:82-89`):** `FixedRouteClosing` e `FixedRouteRemoval` seguem o padrão de `FixedRouteUpdate`: um resultado só, sem erro técnico e sem `any`.
- **`trim`:** mora no `toNewFixedRouteRow` (`:179-180`), que o `toFixedRouteRow` reaproveita (`:193`); o `publish` (`:302`) e o `update` (`:341`) não o repetem mais. Os dois testes antigos continuam provando a regra (`fixed-routes.service.spec.ts:440` e `:534`).
- **`transform` (`features/driver/route-form/route-form.ts:160-164` e `:179`):** só objeto passa; a conversão parte de `unknown`, sem `any`. Teste com `?route=x` e com `?route=a&route=b` (`route-form.spec.ts:1333-1346`).
- **As duas ações (`route-form.ts`):** estado em `signal` (`:281`, `:292`) e `computed` (`:284-287`, `:307-313`, `:319`); o resultado vem por `toObservable` + `exhaustMap` + `toSignal` (`:296-302`), sem `subscribe()`, sem `HttpClient` e sem nome de coluna na tela; o `perform` só chama o Service (`:396-401`). O `confirm` cria um objeto novo a cada toque (`:416`), então a nova confirmação depois de `failed` envia de novo; o `keep` limpa a confirmação e o resultado (`:424-425`). A navegação fica num `effect` (`:376-383`), como a do `saved`.
- **Foco:** `viewChild` por signal e `afterNextRender` com o `injector` (`:321-328`, `:431-433`), uso válido fora do construtor. A pergunta tem `tabindex="-1"` e o anel de foco (`route-form.html:226-232`); "Manter a rota" devolve o foco ao botão que abriu a pergunta. Os dois casos têm teste por `document.activeElement` (`route-form.spec.ts:1701` e `:1720-1722`).
- **Botões (`route-form.html:242-282`):** só classes de token. Perigo: `btn-error` com `hover:bg-danger-hover`. Secundário: borda de 2 px em `base-content`, `bg-base-100` e `hover:bg-base-200`. Anel de 3 px afastado 2 px, desabilitado com `bg-disabled` e `text-text-disabled`, carregando com o ícone (`aria-hidden`) e o gerúndio (`docs/design-tokens.md:132-142`). O DaisyUI tira o hover do botão desabilitado (`pointer-events: none`). O `disabled:border-disabled` é classe de token, não valor solto, e é necessário: o DaisyUI zera `--btn-border` no desabilitado, mas o `border-base-content` escreve a cor direto, e sem ele o secundário desabilitado ficaria com a borda escura. Ver a sugestão 3.
- **"Minhas rotas":** os três avisos no `Map` (`features/driver/my-routes/my-routes.ts:15-19`), e o texto nunca vem da URL (`:35`). O `sr-only` fica dentro do link, com "Editar" no começo do nome (`my-routes.html:42-45`); o `WeekdaysPipe` vem de `shared/`, o que a §3 permite.
- **Testes:** passam pelo app inteiro, acham os botões pelo texto e fazem o papel do servidor. Os textos da spec estão escritos de novo no teste (`route-form.spec.ts:122-157`), e não importados da tela. Tirar o `status=eq.active`, o `closed_at`, o `Prefer`, o `busy`, a volta do foco ou a troca de `[]` por `not-found` derruba um teste cada. Não dependem de signal nem de nome de método.

## Os pontos do implementador

- **(a) Foco na pergunta em vez de `role="status"`:** nada a apontar. O botão tocado sai da tela, e um `role="status"` anunciaria a pergunta mas deixaria o foco perdido. O foco que não é movido na falha e no "não achamos" é a sugestão 2.
- **(b) O `busy`:** nada a apontar. Sem ele, o `exhaustMap` ignoraria um "Manter a rota" tocado durante o envio, e a tela diria uma coisa enquanto a requisição faz outra. Três testes o provam (`route-form.spec.ts:1664-1681`, `:1759-1786` e `:1876-1892`).
- **(c) No "não achamos", o formulário continua na tela:** sugestão 1.
- **(d) Resultado sem a rota, `closed_at` no Service, 400 vira `failed`:** nada a apontar. A tela só precisa do estado para navegar. O nome da coluna e o formato da data ficam no Service, único lugar que os conhece (`docs/architecture.md:100-103`). O id vem da rota do resolver, então o 400 de id malformado não acontece aqui; e os outros 4xx são assunto da tela (`docs/architecture.md:172-174`).
- **(e) Encerrar e excluir não conferem a sessão:** nada a apontar. O `submit` confere porque precisa do id do motorista; aqui o Service só recebe o id da rota. Sem sessão, o banco recusa a gravação (`supabase/schema.sql:57-58`: só `authenticated` altera e apaga), o resultado é `failed`, e quem leva a pessoa para `/entrar` é a casca (§4).
- **(f) Testes antigos mexidos:** nada a apontar. O nome do link mudou, e as conferências não afrouxaram: o texto visível continua tendo de ser só "Editar" (`my-routes.spec.ts:217`), e o nome inteiro ganhou teste próprio (`:299-309`). O `it.each` mantém as mesmas conferências nos três avisos.

## Sugestões (não bloqueiam)

1. **No "não achamos", "Salvar alterações" continua ligado** — `features/driver/route-form/route-form.html:191` e `:209-222`
   Com `not-found`, o `acting` é falso (`route-form.ts:307-313`) e o botão do formulário responde, logo acima do aviso de que a rota não existe mais. Salvar ali recria a rota excluída ou reabre a encerrada. É o risco já aceito em `specs/8-gerenciar-a-minha-rota/reviews/tarefa-04-decisoes-r1.md`, por isso não bloqueia; a diferença é que aqui a tela já sabe. Uma condição a mais no `[disabled]` e uma linha no teste do "não achamos" (`route-form.spec.ts:1791-1808`) fecham esse caminho. O CA11 não diz o que acontece com o formulário: decisão do Matheus.
2. **O foco se perde no "não achamos" e na falha** — `route-form.html:209-222` e `:234-241`
   No "não achamos", o botão "Sim, …" sai da tela com o foco nele, pelo mesmo motivo que o comentário de `:224-225` dá para a pergunta. O `role="alert"` anuncia o aviso, mas quem usa o teclado precisa achar o link "Minhas rotas" a partir do começo da página em alguns navegadores. Na falha, o botão ficou `disabled` com o foco nele durante o envio, e o foco pode não voltar sozinho; isso já acontece hoje com "Salvar alterações". O `focusOnceRendered` (`route-form.ts:431-433`) já existe: levar o foco ao link no `not-found` e ao botão de confirmar no `failed`, com um teste de `document.activeElement` em cada caso. Li, não executei no navegador.
3. **Duas decisões de botão que o `design-tokens.md` não registra** — `route-form.html:257`, `:267` e `:264-272`
   O documento dá ao token `disabled` o papel de fundo (`docs/design-tokens.md:55`), e a tabela de estados não diz o que a borda do secundário vira quando ele é desabilitado (`:141`). E a paleta diz que `danger` serve para "cancelar e encerrar" (`:50`), mas "Encerrar rota" é secundário; só o "Sim, encerrar" é de perigo. As duas escolhas se defendem. Vale uma linha no documento, na faxina, para a próxima tela (cancelar viagem) não inventar uma terceira leitura.
4. **A lista de classes do botão secundário foi de 1 para 4 lugares** — `features/driver/my-routes/my-routes.html:40` e `route-form.html:219`, `:257` e `:267`
   O trio do desabilitado já mora só em dois deles. Botão não vira componente (`docs/architecture.md:438-440`), mas o tipo secundário não tem classe do DaisyUI como os outros dois. Um `@utility` no `apps/web/src/styles.css`, o único arquivo de estilo, daria um nome a ele. Candidata a Issue de manutenção.
5. **Comentários e títulos dizem "devolve a rota encerrada" e "a rota excluída"** — `core/data/fixed-routes.service.ts:78-89` e `core/data/fixed-routes.service.spec.ts:649` e `:707`
   O resultado só traz o `status`. Ajustar o texto evita que a auditoria final acuse comentário e código dizendo coisas diferentes.

## Observações fora do escopo deste diff

- **`200 []` do PostgREST:** é a premissa da spec (CA4) e do plano. Não consegui confirmar, na documentação que consultei, a resposta para o `PATCH` e o `DELETE` que não atingem linha nenhuma. O passo 6 da prova da Tarefa 6 (chamar a API direto) confirma. Se o servidor responder com erro, o resultado é `failed` em vez de `not-found`, sem quebrar a tela.
- **O `errorInterceptor` continua só nos comentários** (`core/data/fixed-routes.service.ts:371-372`): `core/http/` só tem o `auth.interceptor.ts`. Fecha com a Tarefa 3, como já registrado na triagem da Tarefa 4.
- **O `closed_at` é a hora do aparelho** (`core/data/fixed-routes.service.ts:376`), como o plano pede. Um relógio errado grava a data errada. Candidata a ir para o banco junto com a #20.
- **Nenhum botão primário usa `hover:bg-primary-hover`:** o token só aparece em `apps/web/src/styles.css:45`, e o `docs/design-tokens.md:139` pede esse hover. Os botões de perigo deste diff fazem certo. Candidata a Issue de manutenção.
- Os dois riscos aceitos na triagem da Tarefa 4 (salvar a edição da rota encerrada ou excluída em outra aba; a marca do menu com `?aviso=`) não foram reapontados.

### Critical Files for Implementation

- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.html
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/data/fixed-routes.service.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/my-routes/my-routes.html
- /home/matheus/ATVroni/rota-fixa-utfpr/docs/design-tokens.md
