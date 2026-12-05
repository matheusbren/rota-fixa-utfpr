# Parecer de Conformidade — Tarefa 5

**Veredito:** APROVADO

O veredito vale para o diff: não há apontamento bloqueante. O que falta para a tarefa fechar está em "Pendências que não são do diff". Quatro sugestões ficam para a triagem; a 1ª pode virar apontamento se o CA11 for lido ao pé da letra.

**Base da revisão:** rodada 1; `git diff --cached` sobre `6d127e2` (9 arquivos, 918 linhas a mais e 53 a menos; a árvore de trabalho é igual ao índice), lido inteiro. `spec.md` com `status: aprovada`; seção "Tarefa 5" e os contratos "As chamadas à API do Supabase" e "A tela de editar" do `plan.md`. Os caminhos partem de `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/`.

**Testes:** não rodei a suíte: a minha sessão é somente leitura. Usei os números do coordenador: `npm test` com 27 arquivos e 359 testes, e `npm run lint`, os dois passando. O que conferi lendo: a conta fecha com a Tarefa 4 (326 + 8 do Service + 3 de "Minhas rotas" + 22 do formulário = 359); nenhum `skip` nem `only` nos três specs. O build (abertura de 612,49 kB) é relato do implementador, que não repeti.

## Critérios verificados

| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA9: "Encerrar rota" abre a pergunta, com "Sim, encerrar" e "Manter a rota", sem enviar nada | atendido | `features/driver/route-form/route-form.ts:137-142` e `:406-409`; `route-form.html:226-262`; `route-form.spec.ts:1693` |
| CA9: confirmar volta para "Minhas rotas" com "Rota encerrada", e a lista vem sem a rota | atendido | `route-form.ts:376-383`; `features/driver/my-routes/my-routes.ts:15-19`; `route-form.spec.ts:1731`; `my-routes.spec.ts:337` |
| CA9: a linha continua, com `closed` e a data do encerramento (o lado do app) | atendido | `core/data/fixed-routes.service.ts:373-389`; `fixed-routes.service.spec.ts:649` (corpo só com `status` e `closed_at`, com o relógio parado) |
| CA10: "Excluir rota" abre a pergunta, com "Sim, excluir" e "Manter a rota" | atendido | `route-form.ts:143-148`; `route-form.spec.ts:1693` |
| CA10: confirmar volta com "Rota excluída", e a lista vem sem a rota; a linha é apagada (o lado do app) | atendido | `fixed-routes.service.ts:395-407`; `fixed-routes.service.spec.ts:707`; `route-form.spec.ts:1731` (o `DELETE` sem corpo) |
| CA9 e CA10: o estado da linha no banco | fora deste diff | prova manual, no Table Editor (pendência 1) |
| CA11: "Manter a rota" fecha a pergunta, não envia nada, e os campos continuam como estavam | atendido | `route-form.ts:422-427`; `route-form.spec.ts:1709` (campos alterados antes do toque; `expectNone` de tudo o que não é `GET`, `:245`) |
| CA11: "Encerrando…" ou "Excluindo…", botão bloqueado, e o segundo toque não envia | atendido | `route-form.ts:307-313`; `route-form.html:242-254`; `route-form.spec.ts:1759` (antes e depois de a resposta chegar) |
| CA11: a resposta vazia mostra "Não achamos esta rota. …" e o link "Minhas rotas" | atendido | `route-form.html:209-222`; `route-form.spec.ts:1791`; `fixed-routes.service.spec.ts:667` e `:722` |
| CA11: a falha mostra a frase da ação, e dá para confirmar de novo | atendido | `route-form.html:234-241`; `route-form.spec.ts:1814` (sem conexão e 500; a nova confirmação grava); `fixed-routes.service.spec.ts:680` e `:735` |
| CA9 a CA11: os textos ao pé da letra | atendido | os 12 textos comparados com a spec, um a um, inclusive o caractere "…"; os testes escrevem os textos de novo, sem importar as constantes da tela (`route-form.spec.ts:122-157`) |
| "Encerrar e excluir": as duas ações abaixo do formulário, e só na tela de editar | atendido | `route-form.html:205`; `route-form.spec.ts:1640` |
| Plano: `PATCH ?id=eq.{id}&status=eq.active` com `{ status, closed_at }` e `DELETE ?id=eq.{id}`, os dois com o `Prefer`; `[]` vira `not-found`, e a falha, `failed` | atendido | `fixed-routes.service.ts:379-382` e `:397-400`; os testes conferem os nomes dos parâmetros (`fixed-routes.service.spec.ts:649` e `:707`) |
| Plano: a volta por `?aviso=rota-encerrada` e `rota-excluida`; outro valor não mostra aviso | atendido | `route-form.ts:379` e `:381`; `my-routes.spec.ts:337` e `:350` |
| Triagem da Tarefa 4, 1º acerto: o `transform` do `route`, com teste | atendido | `route-form.ts:160-164` e `:179`; `route-form.spec.ts:1334` (`?route=x` e `?route=a&route=b`: título, campos em branco, sem as ações) |
| Triagem, 2º acerto: o texto escondido do "Editar", com teste, e "Editar" no começo do nome | atendido | `features/driver/my-routes/my-routes.html:42-45`; `my-routes.spec.ts:299` |
| Triagem, 3º e 4º acertos: os espaços das pontas dentro do `toNewFixedRouteRow`; o comentário do `reset` | atendido | `fixed-routes.service.ts:179-180` e `:193`, com os dois testes antigos valendo (`fixed-routes.service.spec.ts:440` e `:534`); `route-form.ts:343-345` |
| CA5 a CA8 e o aviso "Alterações salvas" | continuam atendidos | no formulário só mudou a condição do botão (`route-form.html:191`), que na tela de publicar é a de antes; os testes da Tarefa 4 seguem no arquivo |
| Plano: "Não mexe em" e os termos do `docs/architecture.md` | atendido | os 9 do índice; sem `route-card.*`, `route-detail.*`, `driver.routes.ts`, `core/http/` nem `core/layout/`. O apoio dos testes (`core/data/testing/fixed-routes-requests.ts`) não está nos "Arquivos previstos" nem no "Não mexe em": ganhou dois predicados, ao lado do do `PUT`. `status`, `closed` e `closedAt` como na §5.1 |

Os casos de abandono desta tarefa têm tratamento e teste: o toque sem querer (a confirmação e o "Manter a rota"), o toque duplo, a falha ao gravar e a rota encerrada ou excluída em outra aba (CA11). A sessão que vence com 401 é o CA16, da Tarefa 3.

## Apontamentos

Nenhum.

## Os sete pontos relatados pelo implementador

- **(a) O foco na pergunta e de volta ao botão: nada a apontar.** A spec não fala de foco, mas o PRD pede "navegação completa por teclado, foco sempre visível" (`docs/prd.md:602`), e o botão tocado sai da tela. Nenhum texto nem resultado dos critérios muda, e os dois movimentos têm teste (`route-form.spec.ts:1701` e `:1720`). A falha e o "não achamos" usam `role="alert"`, como os outros avisos da tela. Sobra a sugestão 2.
- **(b) "Uma gravação de cada vez": nada a apontar no essencial; uma parte é a sugestão 1.** Vai além da letra do CA11, que só bloqueia o botão da confirmação. O que os critérios sustentam: "Manter a rota" bloqueado enquanto o encerrar ou o excluir está em andamento (a requisição já saiu, e o CA11 promete que desistir não envia nada); "Salvar alterações" e as confirmações bloqueados um durante o outro (o `PUT` leva o `status: active` lido quando a tela abriu e desfaria o CA9 ou o CA10 numa aba só, e o risco aceito na spec e na triagem da Tarefa 4 pede duas abas). Tem três testes (`route-form.spec.ts:1664`, `:1759` e `:1876`).
- **(c) O formulário continua na tela no "não achamos": nada a apontar.** O CA11 pede a frase e o link, e os dois estão lá, sem nenhum botão de ação (`route-form.spec.ts:1791`). A spec não manda o formulário sumir. Ver a sugestão 3.
- **(d) O sucesso sem a rota, e o 400 como `failed`: nada a apontar.** O plano só fixa `not-found` e `failed` (`plan.md:144-147`), e a tela não usa a rota devolvida. O 400 não tem como vir do id, que é o da rota que o resolver achou. Os títulos "devolve a rota encerrada" e "devolve a rota excluída" dizem mais do que o resultado traz: é assunto do revisor de código.
- **(e) Encerrar e excluir não conferem a sessão: nada a apontar.** As duas chamadas só mandam o id, e quem decide é a regra por linha; o `submit` confere a sessão porque a publicação grava o id da conta. A sessão encerrada com a tela aberta já tira a pessoa da tela (`route-form.spec.ts:1522`), e o 401 é o CA16, da Tarefa 3.
- **(f) O texto escondido com bairro, dias e horário: nada a apontar, e não é desvio.** O plano pede um texto "que diz de qual rota ele é" (`plan.md:514-515`), sem falar em bairro. A ida e a volta costumam ter o mesmo bairro, e os dias e o horário é que separam, no formato da frase do CA7. O texto visível continua "Editar" (CA5).
- **(g) Nenhum teste antigo ficou mais fraco.** Em `my-routes.spec.ts`, o `itemLinks` continua exigindo "Editar" e o endereço de cada item, agora pelo texto visível (`:220`), e o nome inteiro tem teste próprio (`:299`); o teste do toque continua pegando o único link do 2º item e exigindo "Editar" (`:318-319`); o `it.each` repete as mesmas asserções nos três avisos. Em `route-form.spec.ts:1282`, o `startsWith('Editar')` é mais frouxo que a igualdade, mas o teste segue provando o destino do toque, e o nome exato está em `my-routes.spec.ts:299`.

## Pendências que não são do diff

Não são apontamentos para o implementador.

1. **Nada foi visto no navegador com uma conta de verdade, e nenhum `PATCH` nem `DELETE` foi enviado ao Supabase.** Os dois primeiros itens do "Pronto quando" pedem o Table Editor (`plan.md:534-536`): a linha com `status = closed` e a data, e a linha sumindo. O que li a favor, em `supabase/schema.sql`: quem entrou tem `update` e `delete` (`:58`); as regras de alterar e de apagar são do dono (`:83-91`); a de ler não olha o estado (`:73-75`), então a linha encerrada volta no `Prefer`; e a restrição que pede a data junto com `closed` (`:40-41`) é atendida pelo corpo, que manda os dois. Leitura não é prova: a tarefa só fecha quando o Matheus encerrar uma rota e excluir outra com a conta dele.
2. **Conferir na mesma passada o texto escondido do "Editar".** O `sr-only` aparece pela primeira vez no app, e o jsdom não aplica CSS: o teste prova o nome do link, mas não que o texto fica fora da tela. O Tailwind 4 do projeto traz a classe; falta ver. Se ela não for gerada, cada link mostra a frase inteira, e o "Editar" do CA5 muda na tela.
3. **A Tarefa 3 não está na branch.** Os comentários novos do Service falam do `errorInterceptor` (`fixed-routes.service.ts:371-372`), como os da Tarefa 4. Fecha com a Tarefa 3.

## Sugestões não bloqueantes

1. **(b) Durante o salvar, ficam bloqueados três botões que não enviam nada:** "Manter a rota" (`route-form.html:258`), "Encerrar rota" (`:268`) e "Excluir rota" (`:278`), com testes que exigem isso (`route-form.spec.ts:1664` e `:1884`). Nenhum critério sustenta essa parte: abrir ou fechar a pergunta não grava. No "Manter a rota" ela encosta no CA11 ("quando toco em 'Manter a rota', então a confirmação fecha"): com o salvar em andamento, o toque não fecha a pergunta. Não é apontamento porque a janela dura o tempo de uma resposta, nada é gravado nem perdido, e o botão volta sozinho. Se a triagem ler o CA11 ao pé da letra, vira apontamento.
2. **(a) No "não achamos", o foco se perde** (`route-form.html:209-222`). O botão "Sim, …" que tinha o foco sai da tela, o mesmo motivo que levou o foco para a pergunta (`route-form.ts:403-405`). O `role="alert"` anuncia a frase, mas, pela leitura, quem usa o teclado recomeça do alto da página para chegar ao link "Minhas rotas". Não vi no navegador. A spec não pede: é coerência com o ponto (a) e com `docs/prd.md:602`.
3. **(c) Depois do "Não achamos esta rota", "Salvar alterações" continua ligado** (`route-form.html:191`). Pela leitura (`route-form.ts:307-319`), o `not-found` libera o botão, e o `PUT` recria a rota excluída, ou reabre a encerrada, com "Alterações salvas". É o risco que a spec aceitou ("Fora de escopo", `spec.md:184`) e que a triagem da Tarefa 4 estendeu à rota encerrada. A diferença é que agora a tela já sabe que a rota não existe e oferece o botão logo acima do aviso. Fica para o dono: manter assim ou desligar o botão nesse estado.
4. **Excluir uma rota que foi encerrada em outra aba apaga a linha do histórico e mostra "Rota excluída"**, e não "Não achamos esta rota" (`fixed-routes.service.ts:398`). O `DELETE` só filtra pelo id, como manda a tabela do plano (`plan.md:116`), e combina com "excluir apaga qualquer rota minha" (`spec.md:221`). Mas o parêntese do CA11 ("ela já tinha sido encerrada ou excluída em outra aba") e a frase do plano (`plan.md:145-147`) podem ser lidos como se esse caso também desse "não achei". O comentário do Service diz o que acontece de fato (`:393-394`). Não é defeito do diff: vale o dono saber qual das duas leituras ele quer.

### Critical Files for Implementation

Onde caem as pendências e as sugestões, se a triagem aceitar alguma:

- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.html
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.spec.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/data/fixed-routes.service.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/specs/8-gerenciar-a-minha-rota/spec.md
