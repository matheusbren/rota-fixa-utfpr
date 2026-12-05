# Parecer de Código — Tarefa 6

**Veredito:** APROVADO

O diff `git diff --cached` foi conferido contra a "Tarefa 6" do `plan.md`, as triagens `tarefa-01`, `-02`, `-05` e `-07-decisoes-r*.md` e o `docs/architecture.md`. Todos os itens que as triagens mandaram para a faxina estão no diff, e nenhum muda o comportamento de tela ou de Service.

## Apontamentos (bloqueiam)
Nenhum.

## O que foi conferido
- **`auth.interceptor.ts` → `is-api-request.ts`:** a troca é equivalente. A função local `url.startsWith(\`${environment.apiUrl}/\`)` saiu, e entrou o import da função de `core/http/is-api-request.ts`, criada no commit `d18fa3f`, que tem o mesmo corpo. O `errorInterceptor` já a usava. O import de `environment` continua necessário, porque o interceptor ainda lê o `supabasePublishableKey`. Continua no `auth.interceptor.spec.ts` o teste do endereço que "só começa com as mesmas letras", que segura a regra da barra.
- **Os 2 testes novos do `app.spec.ts` (linha 121):** eles provam o comportamento. Partem de `/endereco-que-nao-existe`, acham "Voltar ao início" dentro de `main` pelo texto, tocam nele e conferem o endereço final e o `h1`. Sem sessão, o destino é `/entrar?voltar=%2Fminhas-rotas`, com o título "Entrar". Com sessão, é `/minhas-rotas`, com o título "Minhas rotas". Usam o app inteiro (`appConfig`), então passam pelo redirect da raiz e pelo `authGuard` de verdade.
- **Os comentários do `app.routes.ts`** batem com o código dos dois resolvers. Os dois mandam para `/nao-encontrada` com `RedirectCommand` e `browserUrl: state.url`. O `fixedRouteResolver` manda também a rota de outra conta e a encerrada.
- **§2.1:** o `supabase.ts:20` é de fato o único outro arquivo que lê a chave, e nenhum Service a escreve.
- **§3:** a pasta `supabase/` e o `not-found` em `core/layout/` aparecem na árvore e na tabela.
- **§4:** não existe guard de dono, e a conferência está no `fixedRouteResolver`.
- **§6:** as linhas novas batem com as rotas. `/rotas/:routeId` não tem guard e tem o `routeDetailResolver`. A edição tem `authGuard` e `fixedRouteResolver`. O `FixedRoutesService` tem `.put`, `.patch` e `.delete`, nas linhas 351, 380 e 398.
- **Histórico 1.6.0:** é coerente com as seções acima.
- **`design-tokens.md`:**
  - "Encerrar rota" e "Manter a rota" são secundários, com `disabled:border-disabled`.
  - "Sim, encerrar", "Sim, excluir" e "Excluir rota" usam `btn-error`.
  - Os únicos outros secundários são links, em `my-routes.html:40` e `route-form.html:224`, e links nunca ficam desligados. A regra nova da borda, portanto, não contradiz nada.
- **`prd.md`:** encerrar faz um `PATCH` em `status` e `closed_at`, e "Minhas rotas" lista só `status=eq.active`, então a frase "tira de Minhas rotas e mantém a linha" é verdadeira. O status `Live` com os critérios em `[ ]` segue a convenção já usada na US04.
- **Cabeçalho do `schema.sql`:** a afirmação está certa. O arquivo usa `create table` e `create policy` sem `if not exists`, dentro de `begin`/`commit`, então uma segunda rodada dá erro e não muda nada.
- **`TODO #43`:** `grep "TODO #"` em `apps/web/src` acha só os três que continuam: o conflito, a verificação de e-mail e o domínio. O "(Issue #20)" do `update` passou a ser "(Issue #43)", como pede o plano.
- **`route-detail.spec.ts` e `route-form.html`:** o título "ao endereço de antes" e a quebra do comentário de 117 colunas são os itens da triagem da Tarefa 7 r2, e só mexem em texto.

## Sugestões (não bloqueiam)
- `docs/architecture.md:500`: a linha de `/nao-encontrada` na tabela da §4 agora diz que os resolvers mandam "a rota que não existe". O texto antigo incluía "ou não é de quem entrou", e o `fixedRouteResolver` também manda a rota de outra conta e a encerrada, que existe no banco. O comentário do `app.routes.ts` diz isso certo; a tabela ficou menos completa do que ele.

## Observações fora do escopo deste diff
- `spec.md:58` e `spec.md:238` (CA3) e o passo 4 da prova em `plan.md:650` ainda dizem que `/rotas/<id>` mostra "Não achamos esta rota". Desde a Tarefa 7, quem abre é a página não encontrada, com o título "Não achamos esta página". A triagem da Tarefa 7 r1 deixou esse texto com o Matheus. Ele continua desatualizado e pode confundir quem repetir a prova.
