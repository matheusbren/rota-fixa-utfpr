# Parecer de Conformidade — Tarefa 4

**Veredito:** APROVADO

O veredito vale para o diff: não há apontamento bloqueante. O que falta para a tarefa fechar está em "Pendências que não são do diff", e a primeira (o `PUT` de verdade) pode reabrir a tarefa.

**Base da revisão:** rodada 1; `git diff --cached` sobre `88e6572` (10 arquivos, 1053 linhas a mais e 56 a menos; a árvore de trabalho é igual ao índice). `spec.md` com `status: rascunho`; seção "Tarefa 4" e os contratos "As chamadas à API do Supabase", "O resolver" e "A tela de editar" do `plan.md`. Os caminhos partem de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/`.

**Testes:** não rodei a suíte: a minha sessão é somente leitura, e a suíte grava cache e saída de build. Usei os números do coordenador: `npm test` com 27 arquivos e 326 testes, e `npm run lint`, os dois passando. O que conferi lendo: há 27 `.spec.ts`; a conta fecha com a Tarefa 2 (294 + 9 do Service + 6 de "Minhas rotas" + 17 do formulário = 326); nenhum `skip` nem `only` nos três specs; as únicas linhas tiradas dos specs são de dois auxiliares (`answerMyRoutesList` e `submitButton`), e nenhum teste antigo ficou mais fraco. O build (abertura de 611,07 kB) é relato do implementador, que não repeti.

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA5: "Editar" em cada item leva a `/minhas-rotas/<id>/editar` | atendido | `features/driver/my-routes/my-routes.html:36-40`; `my-routes.spec.ts:270` e `:284` |
| CA5: título "Editar rota", os sete campos preenchidos, CEP em branco, botão "Salvar alterações" | atendido | `features/driver/route-form/route-form.ts:101-106` e `:237-251`; `route-form.html:4` e `:197`; `route-form.spec.ts:1194` |
| CA5: sair sem salvar e voltar mostra os dados gravados, e nada foi alterado | atendido | `route-form.spec.ts:1219` (com `expectNone` de gravação) |
| CA5: `/minhas-rotas/nova` abre em branco, com "Publicar uma rota fixa" e "Publicar rota" | atendido (ver sugestão 1) | `route-form.ts:93-98` e `:123`; `route-form.spec.ts:467` e `:1237` (vindo da tela de editar) |
| "Editar a rota": as regras dos campos valem na edição, e o botão fica desligado com erro | atendido | o mesmo formulário e os mesmos validadores (`route-form.ts:140-156`); `route-form.spec.ts:1251` |
| CA6: grava os dados novos, volta para "Minhas rotas" com "Alterações salvas" e a lista nova | atendido | `core/data/fixed-routes.service.ts:327-353`; `route-form.ts:260-261`; `my-routes.ts:13` e `:26-29`; `my-routes.html:3-6`; `route-form.spec.ts:1273`; `my-routes.spec.ts:301` |
| CA6: "Salvando…", botão bloqueado, e o segundo toque não grava de novo | atendido | `route-form.ts:212-218`; `route-form.spec.ts:1320` (antes e depois de a resposta chegar) |
| CA7: conflito com outra rota ativa: a frase com os dados da outra, campos mantidos, nada gravado | atendido | `fixed-routes.service.ts:335-339`; `route-form.html:180-186`; `fixed-routes.service.spec.ts:546`; `route-form.spec.ts:1352` |
| CA7: a própria rota editada não conta | atendido | `fixed-routes.service.ts:335`; `fixed-routes.service.spec.ts:531`; `route-form.spec.ts:1273` (a própria rota na lista, nos mesmos dias e horário) |
| CA8: a falha mostra a frase, mantém os campos e deixa tentar de novo | atendido | `route-form.ts:105`; `fixed-routes.service.ts:351`; `fixed-routes.service.spec.ts:563` e `:579`; `route-form.spec.ts:1376` (sem conexão e 500) |
| CA12: id que não existe, `abc`, de outra conta ou de rota minha encerrada abre a página não encontrada, com o menu, o endereço mantido e sem formulário | atendido | `features/driver/driver.routes.ts:14`; `route-form.spec.ts:1443-1494` (quatro casos; `Location.path()`, `app-side-nav`, sem `form`) |
| CA13: a busca falha, e a pessoa vai para "Minhas rotas" | atendido | `route-form.spec.ts:1499` (sem conexão e 500) |
| CA13: "a faixa global de erro diz a causa (CA15)" | fora desta tarefa | é da Tarefa 3, que ainda não está na branch (`core/http/` só tem o `auth.interceptor`); o teste daqui não confere a faixa |
| CA13: sem sessão, vai para `/entrar` e, depois de entrar, volta ao endereço de editar | atendido | `route-form.spec.ts:1517` |
| Plano: `PUT /fixed_routes?id=eq.{id}`, as 13 colunas, o `Prefer`, o filtro só com a chave e o `id` do corpo igual ao da URL; `saved`, `conflict` ou `failed` | atendido | `fixed-routes.service.ts:172-183` e `:340-348`; `fixed-routes.service.spec.ts:513` (`params.keys()`, lista de colunas, corpo e `Prefer`) |
| Plano: `id`, `driver_id`, rateio, `status`, `closed_at` e `created_at` voltam como vieram | atendido | `route-form.ts:301`; `route-form.spec.ts:1285-1299` (o rateio de 1250 continua no corpo) |
| Plano: os três acertos da triagem da Tarefa 1 | atendido | 1º teste novo, a linha encerrada: `fixed-routes.service.spec.ts:323`; os dois comentários: `fixed-routes.service.ts:258-260` e `:279-281` (o `errorInterceptor` ainda não existe na branch: o texto segue o plano e a §2.1); "só este arquivo": `:78-81` e `core/data/testing/fixed-routes-requests.ts:16-18` |
| Plano: os textos de tela e a volta por `?aviso=rota-salva`; outro valor não mostra aviso | atendido | `route-form.ts:101-106`; `my-routes.ts:13`; `my-routes.spec.ts:313` |
| Plano: arquivos previstos, "Não mexe em" e nada além do pedido | atendido | os 10 do índice; sem `route-card.*`, `route-detail.*`, `fixed-route.resolver.ts`, `core/http/` nem `core/layout/`; sem "Encerrar" nem "Excluir" (Tarefa 5). O apoio dos testes entra pelo 3º acerto da triagem e ganhou dois auxiliares de teste |
| Termos do `docs/architecture.md` | atendido | `:routeId`, `route-form` e `fixedRouteResolver` (§4, `docs/architecture.md:485`); `status` e `closedAt` (§5.1, `:547`); `aviso` em português, como o `publicada` (`:450-456`) |

Os casos de abandono desta tarefa têm tratamento e teste: sair no meio (CA5), a falha ao salvar (CA8), o toque duplo (CA6), o link salvo de uma rota que não existe ou não é da pessoa (CA12) e o link aberto sem internet (CA13). A sessão que vence com 401 é o CA16, da Tarefa 3; a sessão encerrada com a tela aberta já leva a `/entrar` com o caminho de volta (`route-form.spec.ts:1423`).

## Apontamentos

Nenhum.

## Pendências que não são do diff

Não são apontamentos para o implementador.

1. **O `PUT` nunca foi enviado ao Supabase de verdade.** O plano põe isso como primeiro passo, antes de construir a tela (`plan.md:478-481`), e o 2º item do "Pronto quando" pede a resposta 200 na aba Network (`plan.md:499-500`). Só a pré-consulta de CORS foi conferida, pelo coordenador. O que li a favor: o `supabase/schema.sql` dá `insert` e `update` na tabela inteira a quem entrou, com regra de criar e de alterar para o dono, e não achei nele motivo para recusa. Leitura não é prova: a tarefa só fecha quando o Matheus salvar uma edição com a conta dele e vir o 200. Se o projeto recusar, vale a saída do plano (`PATCH`, e como marcar o ID22 é decisão dele), e o Service e os testes dele mudam.
2. **Os outros itens do "Pronto quando" também não foram vistos no navegador com conta:** o formulário preenchido, o aviso de conflito e o id de outra conta na URL. Os testes cobrem os três com o servidor de mentira. A rota de outra conta com o banco de verdade é o passo 5 da prova da Tarefa 6.
3. **A spec continua em `rascunho`.** Já está registrado em `reviews/tarefa-01-decisoes-r1.md`: o commit desta tarefa só entra depois do commit de aprovação do dono. Se o CA5 ao CA8, o CA12 ou o CA13 mudarem na aprovação, este parecer deixa de valer para o que mudou.

## Sugestões não bloqueantes

Os itens 1 a 3 são os três pontos que o implementador levantou.

1. **(a) `/minhas-rotas/nova?route=x` abre "Editar rota" em branco.** Confirmei o mecanismo lendo o `@angular/router` instalado: o `withComponentInputBinding()` liga também os parâmetros de consulta (`node_modules/@angular/router/fesm2022/_router-chunk.mjs:1668`), e eles só perdem para o dado do `resolve` (`:1698-1704`). Em `nova` não há `resolve`, então o `route` vira o texto `x`, e o título e o botão passam a ser os de editar (`route-form.ts:120` e `:123`). Na rota de editar o resolver ganha, e o parâmetro não muda nada. Não reproduzi o que acontece ao salvar: pela leitura, o `id` e o `driver_id` saem como `undefined` (`route-form.ts:298-303`), e nada é gravado. Não é apontamento porque nenhum link do app gera esse endereço, o CA5 fala de `/minhas-rotas/nova` sem parâmetro (atendido e testado) e nenhum dado muda. Se a triagem ler o CA5 ao pé da letra, para qualquer `/minhas-rotas/nova`, o item vira apontamento: a decisão é do dono, assim como fechar agora ou abrir Issue.
2. **(b) Os links "Editar" têm todos o mesmo texto, sem `aria-label`.** O CA5 pede o texto "Editar" no item da rota, e é o que há (`my-routes.html:36-40`). A linha de acessibilidade do PRD pede teclado, foco visível e contraste AA (`docs/prd.md:602-603`): o link é alcançável por teclado e tem contorno de foco; o contraste eu não medi. Nem a spec nem o PRD pedem um nome diferente por link. Dizer de qual rota é cada "Editar" ajudaria quem lista os links com leitor de tela, e é assunto do revisor de código.
3. **(c) O `update` lê a resposta como lista: nada a apontar.** O plano não pede o `Accept` de objeto no `update` (`plan.md:114`), ao contrário do `findById` e do `publish` (`:111` e `:113`), e diz que sem ele a resposta é uma lista com um item (`:123-124`). É assim que o Service lê (`fixed-routes.service.ts:340-348`). A lista vazia vira `failed`, um dos três resultados do contrato, com teste (`fixed-routes.service.spec.ts:594`).
4. **Para a Tarefa 5 e para a spec: salvar a edição de uma rota encerrada em outra aba reabre a rota.** Pela leitura, o `PUT` manda `status: active` e `closed_at: null`, como vieram do resolver (`plan.md:138-143`; `route-form.ts:301`; `fixed-routes.service.ts:174-183`). Quando a Tarefa 5 existir, quem encerrar a rota numa aba e salvar a edição dela em outra reabre a rota e vê "Alterações salvas". A spec só trata a rota excluída ("Fora de escopo" e "Abandono no meio") e deixa "reabrir uma rota" para outra história. O diff segue o contrato do plano, e hoje o app não tem como encerrar: não é defeito desta tarefa. Fica para o dono decidir antes da Tarefa 5: aceitar como risco, por escrito, ou tratar.

### Critical Files for Implementation

Onde caem as pendências e as sugestões, se a triagem aceitar alguma:

- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/data/fixed-routes.service.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.spec.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/my-routes/my-routes.html
- /home/matheus/ATVroni/rota-fixa-utfpr/specs/8-gerenciar-a-minha-rota/spec.md
