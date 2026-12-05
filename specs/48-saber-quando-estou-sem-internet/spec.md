---
issue: 48
status: rascunho
---

# US20 — Saber quando estou sem internet

## O problema

O app vai para o celular (Atividade 16), e no celular a internet cai: no ônibus, no
estacionamento do câmpus, no elevador. Hoje o app só descobre que a rede caiu depois que um
pedido ao servidor falha. A pessoa preenche o formulário inteiro da rota, aperta "Publicar
rota", espera, e só então aparece "Sem conexão. Confira a internet e tente de novo." na faixa
de erro (US11, CA15). Nada avisa antes, e todos os botões continuam com cara de que funcionam.

Esta história faz o app perceber a queda na hora em que ela acontece. Aparece um aviso em
qualquer tela, e os botões que precisam do servidor ficam desligados, cada um com uma frase
dizendo por quê. O que a pessoa já digitou continua no formulário. Quando a internet volta, o
aviso some e os botões voltam sozinhos.

## A história

**Como** pessoa que usa o app no celular, **eu quero** saber na hora que fiquei sem internet
**para que** eu não perca o que digitei tentando uma ação que não vai chegar ao servidor.

## Critérios de aceite

- [ ] **CA1 — Dado** que estou com o app aberto, em qualquer tela (com ou sem conta), **quando**
      o navegador avisa que a conexão caiu, **então** aparece, logo abaixo da barra do app, o
      aviso "Você está sem internet. O que depende do servidor fica desligado até a conexão
      voltar.", numa faixa escura (`surface-dark`) com `role="status"`.
- [ ] **CA2 — Dado** que o navegador já está sem conexão, **quando** o app abre, **então** o
      aviso do CA1 já aparece na primeira tela, sem esperar nenhuma mudança de rede.
- [ ] **CA3 — Dado** que o aviso está na tela, **quando** o navegador avisa que a conexão
      voltou, **então** o aviso some sem recarregar a página.
- [ ] **CA4 — Dado** que estou sem internet, **quando** estou nas telas de conta, **então** os
      botões "Entrar", "Criar conta" e "Reenviar e-mail de verificação" ficam desligados,
      e embaixo de cada um aparece a frase "Sem internet: este botão volta quando a conexão
      voltar.", ligada ao botão por `aria-describedby`. O que já estava digitado nos campos
      continua lá.
- [ ] **CA5 — Dado** que estou sem internet, **quando** estou no formulário da rota (publicar
      ou editar), **então** ficam desligados, com a mesma frase do CA4, o botão de enviar
      ("Publicar rota" ou "Salvar alterações"), "Encerrar rota", "Excluir rota" e o botão de
      confirmar da janela de confirmação, se ela estiver aberta. Os campos preenchidos não
      mudam.
- [ ] **CA6 — Dado** que uma lista ou uma rota não carregou e estou sem internet, **quando**
      vejo o botão "Tentar de novo" (em "Minhas rotas" e na tela da rota), **então** ele fica
      desligado, com a mesma frase do CA4.
- [ ] **CA7 — Dado** que a conexão volta, **quando** olho uma tela dos CA4 a CA6, **então** os
      botões voltam ao estado que teriam com internet, e a frase some, sem recarregar. Um
      botão que estava desligado por outro motivo (formulário inválido, envio em andamento)
      continua desligado por esse motivo.
- [ ] **CA8 — Dado** que o aviso do CA1 está na tela, **quando** um pedido ao servidor falha
      por falta de rede, **então** a faixa de erro "Sem conexão. Confira a internet e tente de
      novo." (US11, CA15) não aparece junto: fica um aviso só. As outras mensagens da faixa de
      erro (servidor fora do ar, sem permissão, sessão acabou) continuam como estão.
- [ ] **CA9 — Dado** que abri o app publicado com internet pelo menos uma vez (o service worker
      guardou os arquivos), **quando** abro de novo sem internet, no navegador ou no app
      instalado no celular, **então** o app abre com a casca e o aviso do CA1, e não com a tela
      de "sem conexão" do navegador nem com uma tela em branco. Este critério é conferido no
      build de produção (o service worker não roda no `ng serve`) e no celular, com o print da
      Atividade 16.

## Fora de escopo

- A agenda guardada no aparelho e a informação "possivelmente desatualizada": US17.
- A página `/sem-conexao` (`offline-page`, `architecture.md` §4): com o service worker, o app
  abre a casca mesmo sem rede (CA9). A página fica para a US17.
- Descobrir sozinho que a internet "caiu" quando o navegador ainda diz que está conectado (Wi-Fi
  sem internet). Nesse caso continua valendo a faixa de erro da US11 (CA15), que aparece quando
  o pedido falha. Nada de "ping" periódico ao servidor.
- O botão "Sair": ele continua como está (Issue #37 trata o "Sair" que falha).
- A busca de endereço pelo CEP no formulário: ela já avisa a falha no próprio campo (US04).
- Guardar o formulário no aparelho para enviar depois, quando a rede voltar.
- Pedidos que já estavam a caminho quando a rede caiu: seguem o caminho de erro que já existe.

## Abandono no meio

A rede cai no meio do formulário: é o caso central desta história, e o CA5 garante que nada do
que foi digitado se perde. A pessoa espera a conexão voltar (CA7) e envia.

A pessoa fecha o app sem internet: nada foi enviado pela metade, porque os botões estavam
desligados (CA4 a CA6). Quando ela abre de novo sem internet, o app instalado abre com o aviso
(CA9). O que estava digitado não volta (fora de escopo).

A rede cai com a janela de confirmação de encerrar ou excluir aberta: o botão de confirmar fica
desligado (CA5), e a pessoa pode fechar a janela. Nada é apagado pela metade.

A rede cai depois do clique, com o pedido já saindo: o pedido segue o caminho de erro da US11
(faixa e mensagem da tela). O CA8 só evita repetir a mesma causa duas vezes.

## Assume que

| Premissa | Issue que fecha |
| -------- | --------------- |
| Nenhuma  | —               |

## Dúvidas em aberto

| #   | Dúvida | Quem responde |
| --- | ------ | ------------- |
