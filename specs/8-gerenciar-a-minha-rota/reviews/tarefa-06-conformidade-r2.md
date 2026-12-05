# Parecer de Conformidade — Tarefa 6 (rodada 2)

**Veredito:** APONTAMENTOS (um bloqueante: o print 5 não mostra o painel)

## Critérios verificados
| Critério (da spec/plano) | Situação | Onde |
| --- | --- | --- |
| CA3 e premissa dizem "página não encontrada" (commit do Matheus) | atendido | spec.md:55-58, 238 (`82127f5`) |
| Passo 4 da prova no plano | atendido | plan.md:650 |
| CA3: B vê "Minhas rotas" vazia; `/rotas/<id>` e `/editar` dão a página não encontrada, endereço mantido, sem faixa de erro | atendido, com print | prints 1, 2 e 3 |
| CA4: GET, PATCH e DELETE dão `200 []`; POST em nome de A dá 403 | atendido, com print | print 4; prova-duas-contas.md:29-32 |
| CA4: "a linha continua igual no banco" (passo 7: Table Editor com as vagas de antes) | não atendido: falta o print | print 5 |
| CA4 `campuses` | recusa registrada na triagem, não se reaponta | decisoes-r1, item 4 |
| `schema.sql`: comentário do visitante e cabeçalho | atendido | schema.sql:7-9, 59-60 |
| §4 `/nao-encontrada` com "não existe ou não pode ler" | atendido | architecture.md (linha `/nao-encontrada`) |
| `npm test` (405), lint, `npm run build` (615,06 kB) | atendido (dado do coordenador) | — |

## Apontamentos
1. **O print 5 não é o painel do Supabase.** `prints/5-painel-rota-de-a-intacta.png` mostra a mesma tela do print 4: o quadro "Prova da conta B pela API", em `/minhas-rotas/<id>/editar`, só sem a faixa "Claude está trabalhando aqui". Não aparecem o Table Editor nem `seats` = 2.
   Critério violado: spec §"Quem lê e quem muda" pede "um print de cada passo no Pull Request", e o CA4 pede que "a linha continua igual no banco". O passo 7 do plano (plan.md:657-658) pede o Table Editor "com as vagas de antes".
   Evidência: a triagem (item 3) e o registro (linhas 41-44 e 54) citam o print 5 como a prova de `seats` = 2. O arquivo não mostra isso. Para corrigir, basta um print do Table Editor com a linha `d875934d-…` e a coluna `seats` à vista. O código não muda.

## Observações (não bloqueiam)
- O print 4 é um quadro de texto montado dentro da página do app, e não a resposta crua no Console (F12) que o passo 6 descreve. Ele mostra os resultados, mas um print do Console seria uma prova mais forte na defesa.
- `schema.sql:97` ainda diz "os mesmos do db.json do MVP". Isso é uma referência histórica e não descumpre a spec.
- Rodada 2 com apontamento aceito leva a escalar (regra 2). Como a correção é só trocar um print, decidir isso fica com o Matheus.
