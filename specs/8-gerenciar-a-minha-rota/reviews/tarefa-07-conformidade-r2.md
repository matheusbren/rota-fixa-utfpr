# Parecer de Conformidade — Tarefa 7

**Veredito:** APROVADO

Esta é a rodada 2. Revisei o `git diff --cached` (13 arquivos, topo `4d44c15`), com foco no que mudou depois da triagem `tarefa-07-decisoes-r1.md`. Comparei com o CA17 da US11, a segunda parte do CA14 da US04 e os CA9 a CA11 da US11. Não rodei a suíte. Os números são do coordenador: 28 arquivos, 368 testes e lint passando.

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA17 / US04 CA14: a busca falha e a tela mostra "Não foi possível carregar a rota. Tente de novo." e o botão "Tentar de novo" | atendido. Os dois textos estão iguais à spec e aparecem sempre que a tela não está buscando | `route-detail.html:73-90`; `route-detail.spec.ts:363-369` |
| CA17 / US04 CA14: "Tentar de novo" busca outra vez | atendido. O `retry()` liga o `retrying` e refaz a navegação, e o resolver busca de novo | `route-detail.ts:77-80, 119-125`; `route-detail.spec.ts:140-153, 371-376` |
| "Buscando…" durante a nova busca | atendido, e não é escopo inflado. A spec não proíbe esse estado intermediário. Ele é o estado "carregando" que a §2.1 do `architecture.md` e o `design-tokens.md:142` pedem ("verbo no gerúndio" e o segundo toque bloqueado). O botão volta a se chamar "Tentar de novo" quando a busca termina | `route-detail.html:80-90`; `route-detail.spec.ts:147-149, 393-396` |
| CA17: uma nova falha mostra o aviso de novo | atendido. O aviso sai da tela e volta como um elemento novo, e o teste confere que é outro nó | `route-detail.spec.ts:381-403` |
| CA17: a nova busca não acha a rota e abre a página não encontrada, com o endereço mantido | atendido | `route-detail.spec.ts:407-416` |
| CA17 / US04 CA9: "Rota publicada" continua depois de "Tentar de novo" | atendido | `route-detail.spec.ts:446-460` |
| CA17: "Tentar de novo" não põe um endereço novo no histórico | atendido. Depois de dois toques, o "Voltar" leva a `/entrar` | `route-detail.spec.ts:421-442` |
| CA9 e CA10 da US11 (encerrar e excluir) | continuam atendidos. Nenhuma asserção desses fluxos saiu | `route-form.spec.ts` (só os trechos listados no diff) |
| CA11 da US11: "Não achamos esta rota. Ela pode já ter sido encerrada ou excluída." e o link "Minhas rotas" | atendido. O texto não mudou. O aviso ganhou o `id` que o `aria-describedby` usa, e o teste agora também confere o foco no link | `route-form.html:191-192, 216-223`; `route-form.spec.ts:1796-1820` |
| CA11 da US11: a gravação falha e a pessoa pode confirmar de novo | atendido. O foco volta ao botão de confirmar, e a nova confirmação envia | `route-form.spec.ts:1846` em diante |
| Sugestões da triagem marcadas "Rodada 2" | atendidas: o `import type` (`route-detail.ts:24`), o teste do histórico e o `aria-describedby`. Confiro no diff só o comportamento, não a largura das linhas | — |

## Apontamentos

## Observações (não bloqueiam)
1. O "Salvar alterações" desligado aponta para o aviso só quando o `routeGone()` vale. Quando ele está desligado só pelo `form.invalid` ou pelo `busy()`, o `aria-describedby` fica nulo. Isso está de acordo com o escopo da triagem, que tratou só o caso da rota que não existe mais.
2. O comentário novo em `route-form.html` (por volta da linha 213) tem uma linha com mais de 100 colunas. É assunto de formatação e fica com o revisor de código.
