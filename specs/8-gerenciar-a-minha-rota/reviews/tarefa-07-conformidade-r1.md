# Parecer de Conformidade — Tarefa 7

**Veredito:** APROVADO

Rodada 1. Revisei o diff preparado no índice (`git diff --cached`, 13 arquivos, topo `4d44c15`) contra o CA17 da US11 e as partes da US04 que continuam valendo (CA9, CA13, CA15 e a segunda parte do CA14). Também revisei a Tarefa 7 do `plan.md`, o contrato "A tela da rota com resolver", o bloco "Da triagem da Tarefa 5" e o "Não mexe em". Não rodei a suíte. Usei os números do coordenador: `npm test` com 28 arquivos e 367 testes, e `npm run lint`, passando. O build e o que foi visto no navegador (`/rotas/999999` e `/rotas/abc`) são relato do implementador. Pendência conhecida, que não é deste diff: nada foi visto com uma conta de verdade.

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA17: a rota é buscada por um resolver antes de a tela abrir, e a tela já nasce com os dados (US04, CA13) | atendido | `search.routes.ts:16-17`; `route-detail.resolver.ts:22-33`; `route-detail.ts:32`; `route-detail.spec.ts:229-260` |
| CA17: o aviso "Rota publicada" continua aparecendo (US04, CA9), inclusive depois de "Tentar de novo" | atendido | `route-detail.html:2-4`; `route-detail.spec.ts:264-279, 401-415` |
| CA17: id que não existe, inclusive `abc` e `999999`, ou rota que não posso ler: página não encontrada, com o menu e com o endereço mantido | atendido | `route-detail.resolver.ts:30` (`browserUrl: state.url`); `route-detail.spec.ts:146-155, 296-317` (406 `PGRST116` e 400 `22P02`) |
| CA17: a rota continua sem `authGuard`, e quem não entrou cai no `not-found` | atendido | `search.routes.ts:12-18` |
| CA17 / US04 CA14 (segunda parte): a busca falha → "Não foi possível carregar a rota. Tente de novo." e "Tentar de novo", que busca outra vez | atendido | `route-detail.html:71-82`; `route-detail.ts:78-81`; `route-detail.spec.ts:323-384` |
| CA17: a nova busca não acha a rota → página não encontrada | atendido | `route-detail.spec.ts:388-397` |
| CA17 / CA15: a faixa global diz a causa | atendido (pela casca: a busca passa pelo `HttpClient` com os interceptors do `appConfig`; a frase da faixa não é conferida neste spec, e o plano não pede) | `route-detail.spec.ts:88-94` |
| US04 CA15 (próximas viagens) continua valendo | atendido | `route-detail.spec.ts:418` em diante, sem mudança de asserção |
| Contrato: o `RouteDetailLookup` tira o `not-found`; o `?lookup=x` não muda nada; o resolver não reaproveita o `fixedRouteResolver` | atendido | `route-detail.resolver.ts:8`; `route-detail.spec.ts:283-288` |
| Contrato: "Tentar de novo" pelo caminho 1 (`runGuardsAndResolvers: 'always'` + `onSameUrlNavigation: 'reload'`), e o bloco "Não achamos esta rota" sai da tela | atendido | `search.routes.ts:17`; `route-detail.ts:78-81`; `route-detail.html` (o bloco saiu) |
| Contrato: §4 do `architecture.md` com a linha de `/rotas/:routeId` e o parágrafo do resolver | atendido | `docs/architecture.md:482, 521-535` |
| Triagem da Tarefa 5 (1): "Salvar alterações" desligado depois do "não achamos", com teste | atendido | `route-form.ts:324`; `route-form.html:191`; `route-form.spec.ts:1796-1814` |
| Triagem da Tarefa 5 (2): o foco vai para "Minhas rotas" no "não achamos" e para o botão de confirmar na falha, com `document.activeElement` | atendido | `route-form.ts:396-405`; `route-form.html:220, 245`; `route-form.spec.ts:1809, 1842` |
| Triagem da Tarefa 5 (3): os textos do Service e os títulos dos testes dizem "só o estado" | atendido | `fixed-routes.service.ts:79-90`; `fixed-routes.service.spec.ts:649, 667, 707, 722` |
| CA9 a CA11 da US11 continuam atendidos | atendido (nenhuma asserção saiu, e entraram três) | `route-form.spec.ts:1789-1845` |
| "Não mexe em" | respeitado. O `my-routes.spec.ts` mudou num teste só, com autorização do coordenador | `my-routes.spec.ts:267-283` |

Sobre os pontos que o implementador pediu para avaliar:
- **O aviso continua durante a nova busca, e o botão não trava.** O CA17 e o CA14 não pedem que o aviso suma nem que o botão trave. A conferência que saiu testava um detalhe da implementação antiga, o `startWith(undefined)`, e não um critério. O caso de abandono do toque duplo, na spec, é do salvar (CA6/CA11). Aqui um segundo toque só substitui a navegação. Não é apontamento.
- **"Lista vazia, 406 ou 400".** Com o `Accept` de registro único, o PostgREST responde à lista vazia com o 406 `PGRST116`. O 406 testado é esse caso. O `[]` cru vira `failed` no Service (`fixed-routes.service.ts:242-252`). Isso vale para um servidor fora do contrato, então não reprova.
- **Os testes além do plano** (`?lookup=x`, falha seguida de falha e depois sucesso, `?publicada=1` mantido) provam o contrato e o CA9. Não incham o comportamento.
- **O `beforeAll(() => import('../search.routes'))`** só deixa as rotas já baixadas antes do teste. Não muda o que é provado.
- **Testes antigos mais fracos?** Não achei nenhum:
  - `my-routes.spec.ts`: as mesmas asserções de URL e título, e uma a mais (o cartão existe).
  - `route-form.spec.ts:1088-1092`: o `expectNone(isWrite)` passou a vir logo depois do `detectChanges`. Uma segunda gravação começaria pela conferência de conflito, e o `httpTesting.verify()` do `afterEach` acusaria essa requisição a mais.
  - `route-detail.spec.ts`: o caso do campus que não existe e o caso sem conexão no campus continuam.

## Apontamentos

## Sugestões (não bloqueiam)
1. A linha de `/nao-encontrada` em `docs/architecture.md:491` e o comentário de `app.routes.ts:35` ainda dizem que só o `fixedRouteResolver` manda para lá. Candidatos à Tarefa 6, que também fecha a versão e o histórico.
2. A spec ainda fala "Não achamos esta rota" para a rota de outra conta ou de quem não entrou (`spec.md:58` no CA3 e `spec.md:238` na premissa). O CA17, a emenda posterior, manda abrir a página não encontrada. Mudar a spec é com o Matheus. Na prova da Tarefa 6, o passo do CA3 deve conferir a página não encontrada.
3. O plano fala em "lista vazia" (`plan.md:594`). Se o Matheus quiser o texto exato, a lista vazia é o 406 `PGRST116`, porque a busca pede um registro só.
4. O comentário de `route-detail.spec.ts:85` juntou duas frases numa linha longa. É só texto: fica para o revisor de código, se ele quiser.
