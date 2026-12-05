# Decisões — Tarefa 5, rodada 2

Os dois pareceres da rodada 2 vieram **APROVADO**, sem apontamento bloqueante. O apontamento
aceito na rodada 1 (`tarefa-05-decisoes-r1.md`) foi corrigido como o Matheus escolheu. O
Matheus autorizou, antes da rodada 2, o commit sem leitura do diff se os dois aprovassem ("Pode
commitar e seguir", 01/12/2026).

O revisor de código deixou uma sugestão nova e uma observação. Elas **não** foram triadas pelo
Matheus antes do commit: o destino abaixo é a **proposta do orquestrador**, que espera a decisão
dele.

| Sugestão ou observação (resumo)                                                                                                                                                                                                                                                                                     | Parecer               | Destino                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O `openApp` de `route-form.spec.ts` abre em `/minhas-rotas` e responde à busca da lista antes de cada um dos 29 casos; só dois casos ("abre pelo menu…" e o CA17 "pelo menu") precisam partir de outra tela. Se "Minhas rotas" mudar o que busca ao abrir, os casos do formulário quebram sem mudança no formulário | código (sugestão)     | **Pendente do Matheus.** Proposta: candidata a Issue de manutenção, junto das funções de teste compartilhadas (item 5 de `tarefa-03-decisoes-r1.md`); nenhuma mudança marcada no que a lista busca ao abrir |
| O `docs/architecture.md` §6 ainda diz que o `guestGuard` e o `authGuard` "chegam com a US02" (`TODO #2`)                                                                                                                                                                                                            | código (fora do diff) | Commit de documentação do fechamento, junto da §4 (`/agenda`) e do motivo do aviso de 700 kB                                                                                                                |

Fora da revisão: o revisor de código criou sem querer a pasta `apps/web/.vitest/` (saída de um
`npx vitest --version` fora do `ng test`). Ela não entra no commit e espera o OK do Matheus para
ser apagada.

## Triagem feita depois

- **01/12/2026, na triagem da Tarefa 7:** o Matheus aceitou a proposta da sugestão do
  `openApp` de `route-form.spec.ts` ("Candidata a Issue"). Ela entra na lista das candidatas a
  Issue de manutenção, junto das funções de teste compartilhadas.
- **01/12/2026, depois do commit da Tarefa 6:** a pasta `apps/web/.vitest/` foi apagada com o
  OK do Matheus ("Pode apagar").
