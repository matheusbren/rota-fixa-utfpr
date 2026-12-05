# Parecer de Código: Tarefa 1, rodada 2 (Mostrar o aviso de sem internet na casca)

**Veredito:** APROVADO

Revisei o diff que está no índice, de `git diff --cached 1feb2d0`. São 8 arquivos, com 237 linhas a mais e 6 a menos. Esta rodada mexeu em dois arquivos novos para a tarefa:

- `core/http/api-status.service.ts` (+22 −3)
- `core/http/api-status.service.spec.ts` (+40)

Ela também pôs dois casos novos em `app-shell.spec.ts`. O resto é igual ao que aprovei na rodada 1. Nenhum arquivo de `features/` foi tocado. O `git status` mostra só mudanças no índice, então não há diferença solta na pasta de trabalho.

Os dois arquivos do `ApiStatusService` não estão na lista "Arquivos previstos" do plano. Eles entram por causa do apontamento 1, que foi aceito na triagem (`tarefa-01-decisoes-r1.md`). O lugar da correção foi decidido no despacho.

Verificação:

- **Testes:** `npm test -- -- --watch=false` passou: 31 arquivos e 418 testes. Na rodada 1 eram 411. Os 7 a mais são 5 no `api-status.service.spec.ts` e 2 no `app-shell.spec.ts`.
- **Lint:** `npx ng lint` em `apps/web` deu "All files pass linting."

## Apontamentos (bloqueiam)

Nenhum.

O apontamento da rodada 1 está corrigido. Conferi isto contra o `docs/architecture.md` e o `01-angular-strict-rules.md`:

- **Onde a correção mora (§2.1, estado compartilhado):** a regra diz que o estado mora em signals privados do Service, sai como somente leitura e só o Service o altera. É isso que acontece: quem apaga o `offline` é o próprio `ApiStatusService`, no seu signal privado `current`. A casca continua só lendo. O comentário do Service antes dizia "só o `errorInterceptor` o troca". Ele foi reescrito para dizer o caso novo, então não ficou documentação desatualizada no código.
- **Dependência entre camadas (§3):** o `ApiStatusService` agora usa o `ConnectivityService`. Os dois estão em `core/http/`. Nada importa de `features/` e não há ciclo de injeção: o `ConnectivityService` não injeta ninguém do projeto.
- **Só a falha `offline` sai:**
  - A condição `isOnline && !wasOnline && untracked(this.current) === 'offline'` apaga apenas o `offline`, e só quando a conexão passa de `false` para `true`.
  - `server`, `forbidden` e `session-expired` continuam até o próximo pedido, como a triagem decidiu.
  - O `current` é lido com `untracked`, então um novo aviso do `errorInterceptor` não faz a reação rodar de novo.
  - A falha `offline` avisada com o navegador dizendo que há conexão (US11, CA15) não é apagada pela primeira passada da reação, porque o `wasOnline` começa com `untracked(online)`.
- **Padrões do Angular:**
  - `inject()` dentro do `constructor()`, sem injeção pelo construtor.
  - `effect()` para a reação, com `untracked`, no mesmo jeito do `effect` da `AppShell` (`app-shell.ts:93`).
  - Sem `subscribe`, `any` ou `BehaviorSubject`.
- **Erro tratado sem esconder nada:** nenhuma falha é engolida. Só deixa de valer o `offline` cuja causa sumiu, que era a frase falsa apontada na rodada 1.
- **Duplicação:** o estado da conexão continua vindo de um lugar só, o `ConnectivityService`. O `ApiStatusService` não ouve os eventos da janela por conta própria.
- **Testes:**
  - `api-status.service.spec.ts` prova os três lados:
    - o `offline` some na volta da conexão;
    - as outras três falhas ficam (com `it.each`);
    - o `offline` avisado sem queda não é apagado.
  - Esse último caso testa algo de verdade: sem a guarda do `wasOnline`, a primeira passada da reação, no `TestBed.tick()`, apagaria o `offline`, e o teste falharia.
  - Os dois casos novos de `app-shell.spec.ts` olham o que a pessoa vê. Depois da volta da conexão:
    - não há faixa nenhuma quando a falha era `offline`;
    - a frase do `server` continua quando a falha era `server`.
  - A rede é simulada só com `window.dispatchEvent`, como o plano decidiu.

## Sugestões (não bloqueiam)

- **Trocar o `effect` com a variável `wasOnline` por um `linkedSignal` (`api-status.service.ts:18-32`).** Hoje o `effect` grava em outro signal e precisa de uma variável solta para lembrar o valor anterior. A documentação do Angular desaconselha usar `effect` para passar estado de um signal para outro. O `linkedSignal`, com `source: online` e uma conta que recebe o valor anterior (`previous.source`, `previous.value`), faria o mesmo:
  - de forma síncrona;
  - sem variável solta;
  - sem depender de quando a reação roda.

  O prejuízo hoje é pequeno, e só num caso de borda: se a conexão cair, um pedido falhar e a conexão voltar antes de a reação rodar, o `effect` vê `true` antes e depois e não apaga o `offline`. Num app zoneless real a reação roda logo depois do evento `offline`, bem antes de um pedido HTTP falhar. Por isso isto é sugestão e não apontamento. Além disso, o repositório já tem um `effect` que grava signal (`signingOut.set(false)` na casca).

- **Sugestão da rodada 1 que continua valendo:** o teste do CA1 confere a classe `bg-neutral`. A triagem decidiu manter, e não reabro.

## Observações fora do escopo deste diff

- **`docs/architecture.md` §2.1:** o texto do `errorInterceptor` diz que ele é "o lugar único por onde passa todo erro do servidor de dados" e que avisa a causa numa faixa da casca. Agora o `ApiStatusService` também apaga a falha `offline` quando a conexão volta, e o `ConnectivityService` entrou em `core/http/`. O commit de documentação da história, previsto na triagem (Observação 2), deve registrar as duas coisas:
  - a árvore do §3;
  - uma linha no §2.1 sobre quem pode limpar o problema.

### Arquivos revisados

- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/api-status.service.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/api-status.service.spec.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/connectivity.service.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/http/connectivity.service.spec.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/shared/ui/offline-banner/offline-banner.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.ts
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.html
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/src/app/core/layout/app-shell/app-shell.spec.ts
