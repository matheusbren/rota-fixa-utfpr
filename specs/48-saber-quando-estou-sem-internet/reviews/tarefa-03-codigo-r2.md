# Parecer de Código — Tarefa 3

**Veredito:** APROVADO

Base do julgamento (rodada 2): `git diff 9727cf03f84650f980fba499c27ea6208da6b1ea`, com os mesmos 3 arquivos, todos em `/home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/` (`route-form.ts`, `route-form.html` e `route-form.spec.ts`). As referências `arquivo:linha` abaixo são dessa pasta. Nada em `features/auth/`. Rodei `CI=1 npm test -- --watch=false`: 31 arquivos e 436 testes passaram, 4 a mais que na rodada 1. `npm run lint` respondeu "All files pass linting." O `prettier --check` dos três arquivos também passou.

O que mudou desde a rodada 1, conferido no diff:
- **`route-form.html`:** os quatro `id`s das frases passaram a terminar em `-offline-hint`.
- **`route-form.spec.ts`:** três casos novos do "envio em andamento" (`route-form.spec.ts:2044-2121`), que somam 4 testes.
- **`route-form.ts`:** o trecho no diff é o mesmo da rodada 1.

## Apontamentos (bloqueiam)

Nenhum.

O que conferi de novo, no diff inteiro, contra o `docs/architecture.md` e o `.agents/rules/01-angular-strict-rules.md`:
- **Regra de dependência (§3):** a tela importa de `core/http/` (`route-form.ts:29`) e de `shared/ui/offline-banner/` (`route-form.ts:33`). É feature para core e feature para shared. Nenhuma feature importa outra.
- **Camada e estado (§2.1):** a tela só lê o signal somente leitura `online` do Service, com `inject()` (`route-form.ts:331`). Não há `subscribe()` manual nem acesso direto a `HttpClient`.
- **Sintaxe (§2):** `@if`, `inject()` e signals. Não há `*ngIf`, injeção por construtor, `BehaviorSubject` nem `any`.
- **Formulário (§2.1, ID24):** a regra antiga de cada botão ficou inteira. O diff só soma `|| !online()` em `route-form.html:193`, `:267`, `:297` e `:313`. "Manter a rota" (`route-form.html:287`) continua só com `busy()`.
- **Botão e estilo (§3 e `design-tokens.md`, estado "desabilitado"):** o motivo aparece em texto perto de cada botão, com tokens do tema. Não há valor solto nem CSS novo.
- **`id`s renomeados:** os quatro parágrafos estão em `route-form.html:212`, `:279`, `:304` e `:320`. Cada `aria-describedby` aponta para um `id` que existe (`route-form.html:198`, `:201`, `:268`, `:298` e `:314`). Não sobrou nome antigo no repositório, e as sete frases da história agora aparecem numa busca só por `offline-hint`.
- **Duplicação, abstração, segredos e erros:** a frase vem da constante única. Não há abstração nova, segredo, URL nem falha engolida.
- **Testes novos:** observam o DOM público (o `disabled`, o texto do botão, a descrição resolvida pelo `aria-describedby`) e a fronteira HTTP (`expectNone(isWrite)` depois do segundo toque). Seguem os padrões que o arquivo já tinha: o botão guardado antes do toque (como em `route-form.spec.ts:1763-1764`), o `POST` casado como em `:1014` e o `isEditedRouteUpdate` de `:84`. Nenhum cita `id`. O pedido fica casado pelo `expectOne` e sem resposta, que é o que mantém o envio em andamento, e o `verify()` do `afterEach` passa.

## Sugestões (não bloqueiam)

- **`toEqual([])` pede mais do que o rótulo "sem a frase" diz.** As quatro asserções de `route-form.spec.ts:2063`, `:2087`, `:2091` e `:2116` exigem que o botão em espera não tenha descrição nenhuma. O helper do mesmo bloco, `expectOnline` (`route-form.spec.ts:1928-1936`), usa `.not.toContain(OFFLINE_HINT)` e avisa no comentário que outra descrição pode continuar lá. Se o botão em espera ganhar uma descrição legítima, as quatro quebram mesmo com o CA7 valendo. O `expectNoOfflineHint()` das linhas seguintes já prova que a frase saiu da tela. É a mesma observação que o parecer de código da Tarefa 2 fez sobre o `toBeNull()`. Um helper no bloco para o "continua em espera" também tiraria as seis linhas repetidas no fim dos três casos (`route-form.spec.ts:2061-2066`, `:2085-2095` e `:2114-2119`).

Sugestões da rodada 1, sem pedido novo:
- **Nome dos `id`s:** feito, como descrito acima.
- **Foco perdido sem internet:** virou a Issue #49. Conferi com `gh issue view 49`: está aberta, com as etiquetas `bug` e `manutencao`. O código do diff continua igual nesse ponto, e os comentários de `route-form.ts:402-405` e `:450-451` ficam para a correção dela.
- **Ternário aninhado do `aria-describedby` (`route-form.html:194-202`):** continua igual. Segundo a triagem, vai para a Issue de manutenção do bloco da frase.

## Observações fora do escopo deste diff

As quatro da rodada 1 continuam valendo, sem mudança de mérito:
- **`networkEvent` em 6 specs.** A cópia desta tarefa está em `route-form.spec.ts:1916-1919`. Um `core/http/testing/` resolveria, em manutenção.
- **O bloco da frase em 7 lugares.** São 3 nas telas de conta e 4 nesta. Segundo a triagem, é o assunto da Issue de manutenção já prevista.
- **`docs/architecture.md` ainda não cita o `ConnectivityService`.** Já tem destino: o commit de documentação da história (`specs/48-saber-quando-estou-sem-internet/reviews/tarefa-01-decisoes-r2.md`).
- **`route-form.spec.ts` agora tem 2.123 linhas num `describe` só.** É candidata a Issue de manutenção: dividir por modo (publicar, editar, sem internet).

Arquivos revisados:
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.html
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/features/driver/route-form/route-form.spec.ts
