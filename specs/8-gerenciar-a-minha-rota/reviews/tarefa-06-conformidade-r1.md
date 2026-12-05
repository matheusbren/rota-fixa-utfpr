# Parecer de Conformidade — Tarefa 6 (rodada 1)

**Veredito:** APONTAMENTOS

## Critérios verificados
| Critério (da spec/plano) | Situação | Onde |
| --- | --- | --- |
| CA3: B não vê a rota de A em "Minhas rotas"; B e visitante não abrem `/rotas/<id>` | atendido (prova manual) | prova-duas-contas.md:20-23 |
| CA3: "sem a faixa global de erro" | não registrado | prova-duas-contas.md:21-23 |
| CA4: ler, alterar e apagar como B dão `200 []`; `POST` em nome de A dá 403 | atendido | prova-duas-contas.md:29-32 |
| CA4: "a linha continua igual no banco" | parcial (faltam as vagas) | prova-duas-contas.md:43-44 |
| CA4: `campuses` (qualquer pessoa lê, ninguém grava pela API) | não provado | — |
| CA17: o id de outra conta mostra a página não encontrada, endereço mantido | atendido | prova-duas-contas.md:21 |
| Emenda de 05/12: `DELETE` de B e lista sem token dão `[]` | atendido | prova-duas-contas.md:31,38 |
| Faxina T1 (a chave, o cabeçalho do SQL, `supabase/` na §3, CA1/CA2 nos testes) | atendido | auth.interceptor.ts; architecture.md §2.1/§3; schema.sql:7-10; specs |
| Faxina T2 ("Voltar ao início" sem e com sessão, comentário `nao-encontrada`, `not-found` na §3, dono no resolver na §4) | atendido | app.spec.ts:121-147; app.routes.ts:35-39; architecture.md §3/§4 |
| Faxina T5 (`design-tokens.md`) e T7 r1/r2 (os dois resolvers, título do teste, linha de 117 colunas) | atendido | design-tokens.md:50,136-138; route-detail.spec.ts:420; route-form.html:213 |
| `grep "TODO #20"` vira três `TODO #43` | atendido | auth.service.ts:117; fixed-routes.service.ts:300; institutional-email.ts:14 |
| README com um terminal só | atendido (veio no PR #44) | README.md |
| `npm test` e `npm run lint` | atendido (dado do coordenador) | — |

## Apontamentos
1. **O "Pronto quando" não fecha: não há prints e não há `npm run build`.** O plano (Tarefa 6) pede "a prova foi feita, com os prints guardados" e "`npm test`, `npm run lint` e `npm run build` passam". A spec (§ "Quem lê e quem muda") pede "um print de cada passo no Pull Request". O registro não cita print nenhum, e o build não foi informado.
2. **Quem fez a prova não é quem o plano manda.** O plano diz que "a prova quem faz é ele" e, em "O que só o Matheus faz", lista "criar a conta B e fazer a prova das duas contas". O registro diz "Feita pelo Claude [...] e a conta B, criada por ele". O Matheus aceita ou recusa na triagem.
3. **O passo 7 ficou incompleto.** O plano pede que a conta A entre, abra a rota e veja que ela "continua igual", e que o Table Editor mostre a linha "com as vagas de antes". O registro confere só o id, o dono, o bairro e o ponto de encontro. A coluna que o `PATCH` tentou mudar (`seats`) é justamente a que ficou sem conferência, e a conta A não reabriu a rota.
4. **A parte de `campuses` do CA4 não foi provada.** A spec pede: "Na tabela `campuses`, qualquer pessoa lê, com ou sem conta, e ninguém grava pela API". A tabela do plano também não tem essa linha, então a falha começa no plano. Bastam um `GET` sem token e um `POST` com o token de B.
5. **O `schema.sql` ainda fala na frase que o CA17 tirou.** Em `supabase/schema.sql:60`, o comentário diz "a tela mostra 'Não achamos esta rota' em vez de erro", e a tela agora mostra a página não encontrada. A linha 97 ainda diz "Os 13 câmpus (do db.json)", e o `db.json` não existe mais. A faxina mexeu no cabeçalho desse arquivo e deixou estas duas linhas como estavam.
6. **(sugestão) A §4 do `architecture.md` perdeu um caso.** A linha `/nao-encontrada` diz que os resolvers mandam para lá só "a rota que não existe". O texto antigo e o CA17 também incluem a rota "que não posso ler". O `app.routes.ts:36-38` diz isso certo.

## CA3 (o texto antigo) e status
- **"Não achamos esta rota" no CA3 é pendência do Matheus, não do diff.** O CA17 (a emenda) vale sobre o CA3, a prova conferiu a página não encontrada, e a triagem `tarefa-07-decisoes-r1.md` já registrou que "o texto da spec é com o Matheus" (regra 8: só ele muda a spec). Continua pendente para ele: o CA3 (linha 58) e a premissa.
- **Pode marcar `Live` e "implementada" antes do merge, porque o projeto já faz assim.** O `d62c27f` (US02 entregue) foi feito na `feature/2` e só chegou à `develop` pelo PR #42. A observação "vai para a `develop` pelo PR da história" diz exatamente o estado. Mas só vale marcar quando os apontamentos 1 a 4 estiverem resolvidos: sem prints e sem build, a história ainda não está provada.
- Fica também a conferência do caminho de falha a partir da lista (`tarefa-02-decisoes-r1.md`, linha 36): ainda não foi vista no navegador, e o registro não cita.
