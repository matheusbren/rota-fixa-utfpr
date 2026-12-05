# Parecer de Código: Tarefa 1 (Mostrar o aviso de sem internet na casca)

**Veredito:** APROVADO

Diff revisado: `git diff --cached 1feb2d0`, com 6 arquivos, 152 linhas a mais e 3 a menos:

- `core/http/connectivity.service.ts` e `.spec.ts`
- `shared/ui/offline-banner/offline-banner.ts`
- `core/layout/app-shell/app-shell.ts`, `.html` e `.spec.ts`

Os arquivos batem com a lista do plano. Nenhum arquivo de `features/` foi tocado.

Verificação:

- **Testes:** `npm test -- -- --watch=false` passou: 31 arquivos e 411 testes.
- **Lint:** `npm run lint` não deu resultado no meu ambiente. Saiu "ESLint output (JSON parse failed…)" com exit 2, o que parece vir do invólucro do meu terminal e não do projeto. Rodei `npx ng lint` direto em `apps/web` e o resultado foi "All files pass linting."

## Apontamentos (bloqueiam)

Nenhum.

Itens que conferi contra o `docs/architecture.md` e o `01-angular-strict-rules.md`:

- **Camadas (§3, regra de dependência):**
  - O `ConnectivityService` está em `core/http/` e não importa nada de `features/`.
  - O `OfflineBanner` está em `shared/ui/`, nome já reservado na tabela do §3. Não injeta Service, não tem `input()` e não importa nada do projeto.
  - Quem decide se o aviso aparece é a casca (`AppShell`, em `core/`), como diz o plano.
- **Estado compartilhado (§2.1):** o signal `current` é privado e sai como somente leitura por `asReadonly()`. Só o Service altera o valor. É o mesmo desenho do `ApiStatusService`.
- **Padrões do Angular:**
  - `inject()` em todo lugar, sem injeção pelo construtor. O `constructor()` só registra os ouvintes.
  - `@if` no template e `computed()` para a frase da faixa.
  - Nada de `subscribe`, `BehaviorSubject`, `any` ou `standalone: true`.
  - O decorador `@Service()` é o que o repositório já usa (`api-status.service.ts`, `auth.service.ts`, `core/data/*`). A decisão técnica do plano dizia `providedIn: 'root'`, mas o efeito é o mesmo e a convenção do repositório foi mantida.
- **Ouvintes de evento:** a janela vem de `inject(DOCUMENT).defaultView`. Os ouvintes de `online` e `offline` saem no `DestroyRef`, então nada vaza entre os TestBeds. O `?.` e o `?? true` cobrem o caso sem janela.
- **Estilo:** só tokens do `design-tokens.md`: `bg-neutral`, `text-neutral-content` e `text-body`, as mesmas classes do `top-bar` e do `side-nav`. Não há `.css`, `style=` nem hexadecimal.
- **Duplicação:** procurei e não existe outra fonte do estado da conexão no repositório. A regra do CA8 está num lugar só, o `computed` `apiProblemMessage`. O `OFFLINE_ACTION_HINT` é uma constante única, exportada para as Tarefas 2 a 4.
- **Testes:**
  - Usam Vitest (`vi.spyOn` no getter de `navigator.onLine`, com `restoreAllMocks`).
  - Simulam a rede só com `window.dispatchEvent`, como decidido no plano.
  - Na casca, aproveitam os ajudantes que já existiam (`shellStrips`, `apiStatusChange`, `setUp`).
  - Leem o que a pessoa vê: o texto, o `role="status"` e a posição depois do `APP-TOP-BAR`.

## Sugestões (não bloqueiam)

- **A frase "Sem conexão" pode voltar quando a internet volta (`app-shell.ts`, `apiProblemMessage`).** A faixa da falha `offline` fica só escondida enquanto `online()` é falso. Ela não é limpa. Se algum pedido falhar por falta de rede durante a queda, o `ApiStatusService` fica com `offline`. Quando a internet volta, o aviso de sem internet some e, no mesmo instante, aparece "Sem conexão. Confira a internet e tente de novo.". A frase só sai no próximo pedido que der certo (o `errorInterceptor` chama `clear()`).
  - Isso não fere a arquitetura e o CA8 está cumprido como escrito. Mas a pessoa vê uma frase falsa logo depois de a conexão voltar.
  - Vale o revisor de conformidade olhar isso junto com o CA3. Se o usuário quiser corrigir, um caminho que respeita "só o `errorInterceptor` troca o problema" é a casca também esconder `offline` quando a conexão volta. Outro é o `ApiStatusService` ganhar um `clear` ligado à volta da rede. Essa segunda opção é uma decisão de desenho e cabe ao usuário.
- **`app-shell.spec.ts`, caso do CA1:** `expect(strips[0].classList).toContain('bg-neutral')` prende o teste a uma classe de estilo. A spec pede "faixa escura", então a escolha se defende. Só registro que uma troca de token quebra esse teste sem mudar o comportamento.
- **`offline-banner.ts`:** o `OFFLINE_ACTION_HINT` mora no arquivo do componente, mas não é usado por ele. Foi o que o plano decidiu e é aceitável. Se as Tarefas 2 a 4 importarem só a constante, vale conferir que o lint e o bundle não reclamam de importar o arquivo do componente apenas pela frase.

## Observações fora do escopo deste diff

- O script `npm run lint` da raiz terminou com "ESLint output (JSON parse failed…)" no meu ambiente, enquanto `ng lint` direto passa. Provavelmente é do meu ambiente de execução, mas se acontecer também na máquina da equipe, vira Issue de manutenção.
- O `docs/architecture.md` §3 lista `core/http/` como "authInterceptor, errorInterceptor". A pasta já tinha o `api-status.service.ts` e o `is-api-request.ts`, e agora ganha o `connectivity.service.ts`. Vale atualizar o comentário da árvore numa revisão do documento.

### Arquivos revisados

- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/connectivity.service.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/connectivity.service.spec.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/shared/ui/offline-banner/offline-banner.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.html
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.spec.ts
