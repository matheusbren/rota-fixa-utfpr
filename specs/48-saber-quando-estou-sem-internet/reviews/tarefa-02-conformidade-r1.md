# Parecer de Conformidade — Tarefa 2

**Veredito:** APROVADO

## Critérios verificados
| Critério (da spec) | Situação | Onde |
| --- | --- | --- |
| CA4: "Entrar" fica desligado sem internet | atendido | `apps/web/src/app/features/auth/sign-in/sign-in.html:42` (`[disabled]="form.invalid \|\| submitting() \|\| !online()"`); teste `sign-in.spec.ts:330` |
| CA4: "Criar conta" fica desligado sem internet | atendido | `apps/web/src/app/features/auth/sign-up/sign-up.html:84`; teste `sign-up.spec.ts:277` |
| CA4: "Reenviar e-mail de verificação" fica desligado sem internet | atendido | `apps/web/src/app/features/auth/resend-verification/resend-verification.html:9`; testes `resend-verification.spec.ts:122` e, dentro da tela de entrar com conta pendente, `sign-in.spec.ts:386` |
| CA4: a frase "Sem internet: este botão volta quando a conexão voltar." aparece embaixo de cada botão, ligada por `aria-describedby` | atendido | `sign-in.html:43` e `:52-54`, `sign-up.html:85` e `:94-96`, `resend-verification.html:10` e `:15-19`. Cada `<p>` fica logo depois do seu botão e tem `id` próprio. A conta pendente mostra os dois botões na mesma página, e o teste `sign-in.spec.ts:386` confirma que nenhum `id` se repete. Os testes conferem o texto pelo `OFFLINE_ACTION_HINT`. Conferi lendo o código que a constante (`shared/ui/offline-banner/offline-banner.ts:5`, da Tarefa 1) é igual, letra por letra, ao texto da spec (spec.md:38-39). |
| CA4: o que já estava digitado continua nos campos | atendido | `sign-in.spec.ts:340-341` (e-mail e senha) e `sign-up.spec.ts:288-290` (nome, e-mail e senha). A caixa de reenvio não tem campos. |
| CA7 (telas de conta): quando a conexão volta, o botão volta ao estado que teria com internet e a frase some, sem recarregar | atendido | `sign-in.spec.ts:345-349`, `sign-up.spec.ts:294-298` e `resend-verification.spec.ts:133-137`: o evento `online` religa o botão, tira o `aria-describedby` e tira a frase, tudo na mesma fixture. |
| CA7: um botão desligado por outro motivo continua desligado (formulário inválido) | atendido | `sign-in.spec.ts:353` (senha em branco) e `sign-up.spec.ts:302` (e-mail de fora da UTFPR) |
| CA7: um botão desligado por outro motivo continua desligado (envio em andamento) | atendido | `sign-in.spec.ts:366` ("Entrando…") e `sign-up.spec.ts:317` ("Criando conta…"), com o pedido chamado uma vez só. A caixa de reenvio nunca desliga o botão por outro motivo, então não há segundo motivo a provar ali. |
| Abandono no meio: a rede cai no meio do formulário e nada do que foi digitado se perde | atendido | Mesmos testes da linha "o que já estava digitado". Nos mesmos casos, tocar no botão desligado não chama o servidor: `sign-in.spec.ts:342-343`, `sign-up.spec.ts:291-292` e `resend-verification.spec.ts:130-131`. |
| "Não mexe em: `core/`, `shared/` e `features/driver/`" (plan.md) | atendido | `git diff --stat ce8e4e8…` mostra 9 arquivos, todos em `features/auth/{sign-in,sign-up,resend-verification}/` (`.ts`, `.html`, `.spec.ts`), exatamente os previstos. |
| Escopo inflado | nenhum encontrado | A única mudança além do pedido são as classes `disabled:bg-disabled disabled:text-text-disabled` no botão de reenvio (`resend-verification.html:8`). É só a aparência do estado desligado, a mesma dos outros dois botões, e não é comportamento novo. O "Sair" ficou intocado, como manda a spec (fora de escopo). |
| Glossário (`docs/architecture.md` §5.1) | sem divergência | Os nomes novos (`online`, `offlineActionHint`, `ConnectivityService`, `OFFLINE_ACTION_HINT`) não são termos de domínio do glossário e seguem o plano. |
| CA1, CA2, CA3, CA8 | fora desta tarefa (Tarefa 1) | — |
| CA5 e CA7 (formulário da rota) | fora desta tarefa (Tarefa 3) | — |
| CA6 e CA7 (listas) | fora desta tarefa (Tarefa 4) | — |
| CA9 | fora desta tarefa (Tarefa 5) | — |
| Testes rodam | atendido | `CI=1 npm test -- --watch=false` deu 31 arquivos e 426 testes, todos passando. Rodei também só `features/auth/**` com `--reporters=verbose`, de `apps/web`: os 8 testes novos do bloco "sem internet" (4 em sign-in, 3 em sign-up, 1 em resend-verification) executaram e passaram. Nenhum foi pulado. |

## Apontamentos

