# Parecer de Código: Tarefa 7

**Veredito:** APONTAMENTOS

Diff revisado: `git diff --cached`, 13 arquivos, branch `feature/8-gerenciar-a-minha-rota` (topo `4d44c15`). Não rodei `npm test` nem `npm run lint`. Os números são os do coordenador: 28 arquivos, 367 testes e lint passando.

## Apontamentos (bloqueiam)

1. **A nova falha do "Tentar de novo" não aparece: a tela fica igual, sem carregando e sem novo aviso.** Está em `apps/web/src/app/features/search/route-detail/route-detail.ts:78-83` e em `route-detail.html:71-82`.
   Antes, a busca começava sem resultado (`startWith(undefined)`): o aviso sumia no toque e voltava com a resposta. O teste conferia isso com `expect(alertText()).toBeUndefined()` logo depois do toque, e essa linha saiu do `route-detail.spec.ts`. Agora o toque só chama `router.navigate`, e a tela continua com o aviso e o botão até o resolver responder.
   Quando a nova busca também falha, o `lookup` recebe um `{ status: 'failed' }` novo, mas a condição do `@if` não muda. O Angular não redesenha o bloco, então o `<p role="alert">` continua o mesmo nó, com o mesmo texto, e o leitor de tela não o anuncia de novo.
   Regra violada: "tratamento de erro que engole a falha silenciosamente" (papel do revisor), e "a página mostra carregando, depois sucesso ou erro" (architecture.md §2.1). Hoje o `errorInterceptor` ainda não existe (`core/http/` só tem o `authInterceptor`), então nenhuma faixa da casca cobre esse caso.
   Prejuízo concreto: com a rede lenta ou caída, quem toca em "Tentar de novo" não vê nada mudar, nem enquanto espera nem quando falha de novo. Quem usa leitor de tela não ouve o segundo aviso. A pessoa não sabe se a nova busca saiu e tende a tocar várias vezes. Cada toque abre uma navegação nova, que cancela a anterior e a busca dela.
   Um caminho com o que a tela já usa: um `linkedSignal` "tentando" que volta a `false` toda vez que o `lookup` muda, ligado em `true` no `retry()`. Com ele, a tela mostra carregando e desliga o botão. Também volta a tirar e repor o aviso, e o leitor de tela anuncia o aviso reposto. Falta ainda um teste que confira o estado durante a espera, como o que saiu.

## Sugestões (não bloqueiam)

- `docs/architecture.md:491`: a linha de `/nao-encontrada` na tabela da §4 ainda diz que só o `fixedRouteResolver` manda para lá. O comentário de `apps/web/src/app/app.routes.ts:35` diz o mesmo. Agora o `routeDetailResolver` também manda. A §4 foi reescrita neste diff, e essa linha ficou para trás.
- `route-detail.ts:79`: o "Tentar de novo" não cria uma entrada nova no histórico do navegador. Conferi no `@angular/router` 22.2.4 (`isCurrentPathEqualTo` leva ao `replaceState`), mas nenhum teste confere isso. Um teste que leia o `Location` depois de dois toques documentaria a decisão e protegeria o botão Voltar se o comportamento mudar.
- `route-detail.spec.ts`: o `beforeAll(() => import('../search.routes'))` e o limite de 20 voltas do `whenRequested` amarram o teste à quantidade de passos assíncronos antes da requisição. O comentário explica o motivo, e isso ajuda. Se um guard ou outro `await` entrar antes do resolver, a falha vai aparecer como um `expectOne` sem requisição, longe da causa. Vale dar um nome ao 20 e dizer na mensagem de erro que o limite de voltas acabou.
- `route-form.html:191`: o "Salvar alterações" desligado pelo `routeGone` (que está certo) não tem o motivo ao lado. O aviso "Não achamos esta rota" fica abaixo do formulário, e o design-tokens pede "desabilitado com motivo". Ao menos um `aria-describedby` apontando para o aviso.
- `route-detail.ts:8`: `RouteDetailLookup` só é usado como tipo, então pode vir com `import type`, como o `SegmentedOption` na linha 7.
- A linha nova de `route-detail.spec.ts:84` passou de 100 colunas. O Prettier vai acusar na próxima formatação.

## Pontos que conferi e estão bons

- **`routeDetailResolver`:**
  - É um `ResolveFn` funcional e usa `inject()`.
  - Só troca o `not-found` por `RedirectCommand` com `browserUrl: state.url`, igual ao `fixedRouteResolver`.
  - Como o `findById` nunca termina em erro, o resolver sempre responde e não prende a navegação.
  - `RouteDetailLookup = Exclude<…>` tira o "não achei" do tipo que a tela recebe.
  - Não tem `any`.
- **Tela da rota:**
  - Não injeta mais o `FixedRoutesService`, o que respeita a §2.1.
  - Recebe o resultado por `lookup = input.required`, e o template não precisa mais tratar o estado vazio.
  - O teste do `?lookup=x` prova que o dado do `resolve` ganha do parâmetro da URL.
- **`runGuardsAndResolvers: 'always'`, `onSameUrlNavigation: 'reload'` e `queryParamsHandling: 'preserve'`:** o `?publicada=1` continua depois do "Tentar de novo", e há teste para isso. Com dois toques, a segunda navegação cancela a primeira e não fica nada preso. A nova busca que não acha a rota cai na página não encontrada, também com teste.
- **`route-form`:**
  - `routeGone` é `computed` sobre o `actionResult`.
  - O foco por `effect` + `focusOnceRendered` vai para o link "Minhas rotas" quando a rota não é achada e para o botão de confirmar quando o envio falha.
  - Os testes conferem `document.activeElement` e o `disabled`, ou seja, o comportamento, e não a implementação.
- **`my-routes.spec.ts`:** a troca do `tap` pelo clique é necessária, porque a navegação espera o resolver e o `whenStable` travaria. O teste continua conferindo a URL e o título da tela aberta.
- **`fixed-routes.service`:** só os comentários e os nomes dos testes mudaram, e agora batem com os tipos `closed` e `removed`.

## Observações fora do escopo deste diff

- Pergunta para a triagem, não é um defeito apontado: o diff não muda o lugar do foco quando "Tentar de novo" dá certo e o botão sai da tela. Não conferi para onde o foco vai nesse caso. Pode valer uma Issue de manutenção para levá-lo ao título da rota.
