# Decisões — Tarefa 5, rodada 1

O parecer de conformidade veio com **APONTAMENTOS** (dois). O de código veio **APROVADO**, com
cinco sugestões e três observações. A tarefa vai para a rodada 2.

A triagem foi feita pelo orquestrador em 05/12/2026, com a permissão que o Matheus deu no mesmo
dia ("Voce tem permissao pra fazer tudo nessa sessao"). Ele recebe a lista no relato da tarefa e
pode mudar qualquer destino.

## Apontamentos de conformidade

| #   | Apontamento                                                                                                                                | Decisão                                                                                                                              | O que muda                                                                                                                                                                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A conferência só abriu o app sem conta: o botão da Tarefa 3 não foi visto, e a abertura sem internet de quem já entrou ficou sem prova     | **Aceito**                                                                                                                           | A conferência passa a abrir o app como quem já entrou, com uma sessão fictícia gravada no armazenamento do navegador (sem conta e sem token de verdade). Com o token válido e sem internet, `/minhas-rotas/nova` abriu em 0,3 s, com a casca, o aviso e "Publicar rota" desligado, com a frase. Entra no registro na rodada 2 |
| 2   | Pela leitura do código, quem já entrou e está com o token vencido pode ficar cerca de 25 s numa tela em branco ao abrir o app sem internet | **Aceito**, e confirmado na máquina antes da decisão: 25,5 s de tela em branco, 8 pedidos de renovação recusados, e depois `/entrar` | Vira a **Tarefa 6** do plano (a parte do token vencido), que vem antes da rodada 2. O plano dizia "CA9 não pede código", e isso deixou de valer para quem já entrou                                                                                                                                                           |

## O que a reprodução achou a mais

Com a sessão fictícia válida e sem internet, a faixa "O servidor não respondeu. Tente de novo em
instantes." apareceu junto do aviso do CA1. O CA8 pede um aviso só.

A causa só existe no build de produção: o service worker do Angular transforma o pedido que não
sai por falta de rede numa resposta 504, e o `errorInterceptor` só conta como `offline` a falha
sem resposta (status 0). Nenhum revisor apontou este caso, porque ele só aparece com uma sessão
e com o service worker. Vai para a **Tarefa 6** (a parte da resposta 504).

## Sugestões e observações do parecer de código

| Item                                                                                                   | Destino                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sugestão 1: a causa das fontes não foi isolada, porque o Offline do script só valia para a página      | **Aceita.** O script passou a cortar a internet do navegador inteiro (um proxy que ele liga e desliga), e não só a da página. Com isso a origem ficou isolada: as fontes vêm do cache do próprio navegador. O registro muda na rodada 2. Comentário na Issue #53 (feito) |
| Sugestão 2: a prova da conclusão do `ngsw-config.json` é o passo 5, e "19 entradas" não fecha com "15" | **Aceita.** O registro passa a citar o passo e a listar os caches um a um (15 do grupo `app`, 1 do grupo `assets` e 3 de controle)                                                                                                                                       |
| Sugestão 3: o script e a saída dele não estão no repositório                                           | **Aceita.** O script e o `resultado.json` entram na pasta `conferencia/`, ao lado dos prints                                                                                                                                                                             |
| Sugestão 4: o passo 6 não mostra o CA7 inteiro                                                         | **Aceita.** Depois de a conexão voltar, o script preenche o formulário de novo e anota que "Entrar" religa                                                                                                                                                               |
| Sugestão 5: a Parte 2 não diz por onde o resultado entra no repositório                                | **Aceita.** Issue #55 (manutenção): quem fizer a conferência no celular preenche a tabela e abre um PR                                                                                                                                                                   |
| Observação: o `architecture.md` manda publicar na Vercel, e a publicação é no Render                   | Issue #54 (manutenção, documentação), para entrar antes da defesa                                                                                                                                                                                                        |
| Observação: a branch estava um commit atrás da `develop`, com o `start_url` antigo                     | Feito: a `develop` entrou na branch (`a28b945`), e o build da rodada 2 já sai com o `start_url` na raiz                                                                                                                                                                  |
| Observação: o primeiro critério de pronto da Issue #53 já passa hoje                                   | Comentário na Issue #53 (feito)                                                                                                                                                                                                                                          |

## Confirmação do Matheus

Li esta triagem em 05/12/2026, depois da revisão do Guilherme no PR #58, e assumo cada decisão como minha.
