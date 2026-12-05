---
issue: 8
status: aprovada
---

# US11 — Gerenciar a minha rota

## O problema

Hoje a rota publicada não muda mais. Quem errou o ponto de encontro, trocou de horário no
semestre novo ou parou de dirigir fica com a rota errada em "Minhas rotas": o app sabe criar e
ler rota, mas não sabe alterar nem apagar. E quem digita um endereço que o app não conhece cai
na tela de criar conta, sem saber por quê.

Os dados também ainda moram no json-server, um arquivo (`db.json`) na máquina de quem
desenvolve, que aceita qualquer requisição. O token de quem entrou já viaja em cada requisição
(US02, CA12), mas não protege nada: nada impede uma conta de ler ou apagar a rota de outra. E,
quando a conexão cai, cada tela avisa só do pedaço dela. Ninguém diz a causa.

Esta história é a Atividade 15. Ela leva os câmpus e as rotas para as tabelas do Supabase, com
regras por linha (RLS): o banco decide, linha por linha, quem lê e quem muda. A troca acontece
nos Services, sem mexer em nenhuma tela que já existe (`docs/architecture.md` §2.1). Com os
dados protegidos, o motorista passa a editar, encerrar e excluir a rota dele, o que completa o
CRUD. Junto vêm três peças: o resolver, que busca a rota antes de a tela de editar abrir; a
página não encontrada, para o endereço que o app não conhece; e a faixa global de erro, que diz
a causa de uma falha no app inteiro.

## A história

**Como** motorista, **eu quero** ajustar ou encerrar a rota que publiquei **para que** ela
reflita a minha realidade quando o semestre ou a rotina mudam.

## Critérios de aceite

### Os dados no Supabase

- [ ] **CA1 — Dado** que entrei e o json-server está desligado (sem `npm run api`), **quando**
      publico uma rota, abro "Minhas rotas" e abro a tela dela, **então** as três telas
      funcionam como antes, com os mesmos textos (US04, CA9, CA13 e CA16): os 13 câmpus do
      formulário vêm da tabela `campuses`, a rota é gravada na tabela `fixed_routes` com a
      minha conta como motorista, e o horário aparece como "07:30", sem os segundos. Os demais
      critérios da US04 e da US02 continuam valendo.
- [ ] **CA2 — Dado** que entrei, **quando** o app faz qualquer requisição ao servidor de dados
      (`environment.apiUrl`, agora a API do Supabase), **então** ela leva o cabeçalho `apikey`,
      com a chave publicável, e o `Authorization: Bearer <token da sessão>`; **dado** que não
      entrei, ela leva só o `apikey`; e a consulta de CEP (ViaCEP) nunca leva nenhum dos dois.
      Este critério substitui o CA12 da US02.

### Quem lê e quem muda

O CA3 e o CA4 são regras do banco. Nenhum teste automatizado fala com o Supabase de verdade
(`docs/architecture.md` §2), então a prova deles é manual: a prova das duas contas, com um
print de cada passo no Pull Request. Os testes do app provam o lado do app: o que cada resposta
do servidor vira na tela.

- [ ] **CA3 — Dado** que a conta A publicou uma rota, **quando** a conta B abre "Minhas rotas",
      **então** a rota da conta A não aparece; **quando** a conta B, ou um visitante que não
      entrou, abre `/rotas/<id da rota da conta A>`, **então** vê a página não encontrada, com o
      endereço mantido na barra, sem mensagem de erro e sem a faixa global de erro (CA17).
- [ ] **CA4 — Dado** que a conta B chama a API do Supabase direto, sem o app, com o token dela,
      **quando** tenta ler, alterar ou apagar a rota da conta A, **então** a resposta vem vazia
      (`200 []`) e a linha continua igual no banco; **quando** tenta publicar uma rota em nome
      de outra conta, **então** o banco recusa com 403 e nada é gravado. Na tabela `campuses`,
      qualquer pessoa lê, com ou sem conta, e ninguém grava pela API.

### Editar a rota

As regras de cada campo e as mensagens delas são as da US04 (CA2 a CA8), e valem igual na
edição: enquanto houver erro, o botão "Salvar alterações" fica desligado.

- [ ] **CA5 — Dado** que tenho uma rota ativa, **quando** toco em "Editar" no item dela em
      "Minhas rotas", **então** abro `/minhas-rotas/<id>/editar` e vejo o título "Editar rota",
      os campos Campus, Sentido, Bairro, Ponto de encontro, Dias da semana, Horário de saída e
      Vagas preenchidos com os dados da rota, o CEP em branco e o botão "Salvar alterações";
      **quando** saio da tela sem salvar e volto, **então** os campos mostram de novo os dados
      gravados, e nada foi alterado. `/minhas-rotas/nova` continua abrindo em branco, com o
      título "Publicar uma rota fixa" e o botão "Publicar rota".
- [ ] **CA6 — Dado** o formulário de editar válido e sem conflito com outra rota minha,
      **quando** toco em "Salvar alterações", **então** a rota é gravada com os dados novos,
      volto para "Minhas rotas", vejo o aviso "Alterações salvas" e a lista já mostra a rota
      com os dados novos. Enquanto a gravação está em andamento, o botão mostra "Salvando…" e
      fica bloqueado, e um segundo toque não grava de novo.
- [ ] **CA7 — Dado** que tenho outra rota ativa que coincide com a editada em pelo menos um dia
      da semana, com menos de 60 minutos entre os horários de saída, **quando** toco em "Salvar
      alterações", **então** vejo "Esta rota coincide com a sua rota de <bairro> (<dias> às
      <horário>)", com os dados da outra rota, os campos continuam preenchidos e nada é
      gravado. A própria rota que estou editando não conta: salvar sem mudar dia nem horário
      não acusa conflito.
- [ ] **CA8 — Dado** o formulário de editar válido, **quando** a gravação falha (sem conexão ou
      erro do servidor), **então** vejo "Não foi possível salvar as alterações. Tente de novo.",
      os campos continuam como deixei e posso tocar em "Salvar alterações" de novo.

### Encerrar e excluir a rota

As duas ações ficam na tela de editar, abaixo do formulário. Encerrar guarda a rota no
histórico; excluir apaga de vez, para a rota publicada por engano. Cada uma pede confirmação na
própria tela, antes de enviar qualquer coisa.

- [ ] **CA9 — Dado** a tela de editar, **quando** toco em "Encerrar rota", **então** vejo a
      pergunta "Encerrar esta rota? Ela sai da sua lista e fica guardada no histórico." com os
      botões "Sim, encerrar" e "Manter a rota"; **quando** toco em "Sim, encerrar", **então**
      volto para "Minhas rotas", vejo o aviso "Rota encerrada" e a rota não aparece mais na
      lista; no banco, a linha continua na tabela `fixed_routes`, agora com o estado `closed` e
      a data do encerramento (RN12).
- [ ] **CA10 — Dado** a tela de editar, **quando** toco em "Excluir rota", **então** vejo a
      pergunta "Excluir esta rota? Ela é apagada de vez, e não dá para desfazer." com os botões
      "Sim, excluir" e "Manter a rota"; **quando** toco em "Sim, excluir", **então** volto para
      "Minhas rotas", vejo o aviso "Rota excluída" e a rota não aparece mais na lista; no
      banco, a linha some da tabela `fixed_routes`.
- [ ] **CA11 — Dado** a confirmação de encerrar ou de excluir aberta, **quando** toco em
      "Manter a rota", **então** a confirmação fecha, nenhuma requisição é enviada e os campos
      continuam como estavam. **Dado** que confirmei, **quando** a resposta ainda não chegou,
      **então** o botão mostra "Encerrando…" ou "Excluindo…" e fica bloqueado; **quando** o
      servidor responde que não achou a rota (ela já tinha sido encerrada ou excluída em outra
      aba), **então** vejo "Não achamos esta rota. Ela pode já ter sido encerrada ou excluída."
      e o link "Minhas rotas"; **quando** a gravação falha (sem conexão ou erro do servidor),
      **então** vejo "Não foi possível encerrar a rota. Tente de novo." ou "Não foi possível
      excluir a rota. Tente de novo." e posso confirmar de novo.

### O endereço de editar e a página não encontrada

- [ ] **CA12 — Dado** que entrei, **quando** abro pelo endereço direto
      `/minhas-rotas/<id>/editar` com um id que não existe (inclusive um que não tem formato de
      id, como `abc`), com o id de uma rota de outra conta ou com o de uma rota minha já
      encerrada, **então** vejo a página não encontrada, com o menu do app, o endereço que pedi
      continua na barra do navegador, e o formulário não chega a abrir, nem em branco.
- [ ] **CA13 — Dado** que entrei, **quando** abro o endereço de editar e a busca da rota falha
      (sem conexão ou erro do servidor), **então** sou levado para "Minhas rotas", e a faixa
      global de erro diz a causa (CA15). **Dado** que não entrei, **quando** abro o endereço de
      editar, **então** sou levado para `/entrar` e, depois de entrar, volto para ele (US02,
      CA9).
- [ ] **CA14 — Dado** um endereço que o app não conhece (como `/abc`), **quando** eu o abro,
      tendo entrado ou não, **então** vejo a página não encontrada dentro da casca do app
      (cabeçalho, menu e rodapé): o título "Não achamos esta página", a frase "O endereço pode
      estar errado, ou a página pode não existir mais." e o botão "Voltar ao início", que leva
      à raiz do app ("Minhas rotas" para quem entrou, `/entrar` para quem não entrou). O
      endereço digitado continua na barra do navegador, e o endereço desconhecido não leva mais
      à tela de criar conta.

### A tela da rota busca antes de abrir

Emenda de 05/12/2026, feita depois da aprovação. O enunciado completo da Atividade 15 só abriu
nesse dia, e pede que a tela de detalhe use um resolver e que o id que não existe leve à página
não encontrada. O critério abaixo troca a primeira parte do CA14 da US04
(`specs/4-publicar-rota-fixa/spec.md`): a frase "Não achamos esta rota" sai da tela da rota.

- [ ] **CA17 — Dado** o endereço `/rotas/<id>`, **quando** eu o abro, **então** a rota é
      buscada antes de a tela abrir, por um resolver, e a tela já nasce com os dados (US04,
      CA13); o aviso "Rota publicada", de quem chega pelo envio do formulário, continua
      aparecendo (US04, CA9). **Quando** o id não existe (inclusive um que não tem formato de
      id, como `abc` ou `999999`) ou é de uma rota que não posso ler (de outra conta, ou sem
      ter entrado), **então** vejo a página não encontrada, com o menu do app, e o endereço que
      pedi continua na barra do navegador. **Quando** a busca falha (sem conexão ou erro do
      servidor), **então** a tela da rota abre com "Não foi possível carregar a rota. Tente de
      novo." e o botão "Tentar de novo", que busca outra vez (US04, CA14), e a faixa global de
      erro diz a causa (CA15); se a nova busca não acha a rota, vejo a página não encontrada.

### O aviso global de erro

A faixa fica na casca do app, entre o cabeçalho e o conteúdo da tela, e vale para qualquer
tela. Ela diz a causa. A frase da própria tela, que diz o que não deu certo e o que fazer,
continua aparecendo como antes.

- [ ] **CA15 — Dado** qualquer tela do app, **quando** uma requisição ao servidor de dados fica
      sem resposta (sem conexão), **então** vejo a faixa "Sem conexão. Confira a internet e
      tente de novo."; **quando** o servidor responde com erro (500 ou mais), **então** vejo "O
      servidor não respondeu. Tente de novo em instantes."; **quando** o banco recusa a ação
      (403), **então** vejo "Você não tem permissão para fazer isso.". A frase da tela continua
      lá (por exemplo, "Não foi possível carregar as suas rotas. Tente de novo."). **Quando** a
      requisição seguinte ao servidor de dados recebe uma resposta sem nenhum desses erros,
      **então** a faixa some.
- [ ] **CA16 — Dado** que entrei, **quando** o servidor de dados responde 401 (token inválido
      ou vencido), **então** a sessão é encerrada, vejo a faixa "A sua sessão acabou. Entre de
      novo." e sou levado para `/entrar`, com o caminho de volta se eu estava numa tela que
      pede conta (`docs/architecture.md` §4). **Dado** que a consulta de CEP (ViaCEP) falha,
      **então** a faixa não aparece: só o aviso do campo CEP (US04, CA8). Uma resposta que é
      assunto da tela, como a da rota que não existe, também não acende a faixa.

## Fora de escopo

- **O rateio sugerido** (1º critério da US11 no PRD, RN16). O formulário ainda não tem esse
  campo. Salvar a edição mantém o rateio que está no banco (vazio, "a combinar"). Fica junto
  com as pendências da US11 que esperam a assinatura (US07, #6); a história do campo no PRD é a
  US16, ainda em `Draft`.
- **As recusas por vaga ocupada** (2º e 3º critérios da US11, RN13): recusar a redução das
  vagas abaixo das ocupadas, e recusar a troca de dia ou de horário com viagem ocupada. Sem
  assinatura, nenhuma vaga está ocupada, então não há o que recusar. Entram com a US07 (#6).
- **Os avisos a quem assina** (4º critério da US11, RN12). Encerrar a rota ainda não encerra
  assinatura, não tira viagem da agenda de ninguém e não avisa ninguém, porque a assinatura
  (#6) e a agenda (US08) não existem.
- **Ver as rotas encerradas.** Depois de encerrar, a rota só aparece no painel do Supabase. A
  lista das encerradas (o histórico) e reabrir uma rota são outra história.
- **A leitura da rota por outras pessoas.** A busca é a US05 (#5), e a visão do passageiro na
  tela da rota é a US06. Até lá, só o dono lê a rota (ver "Assume que").
- **As outras tabelas.** Só `campuses` e `fixed_routes` vão para o Supabase: são as únicas que
  o app lê e grava hoje. As demais nascem com as histórias delas.
- **Migrar as rotas do `db.json`.** Elas pertenciam a contas que não existem no Supabase Auth.
  Quem testa publica as próprias.
- **Trocar as frases de erro das telas pelo aviso global.** Os Services continuam devolvendo a
  falha como resultado, e cada tela continua com a própria frase. A faixa só acrescenta a
  causa.
- **Impedir que salvar recrie a rota excluída em outra aba.** A gravação da edição troca a
  linha inteira e, se ela não existe mais, cria de novo. É raro: exige excluir a rota numa aba
  e salvar a edição dela em outra.
- **O bug #23** (o formulário de publicar trava quando os câmpus não carregam). Com o app
  dependendo da internet, ele fica mais fácil de acontecer, mas continua na Issue dele. A faixa
  global pelo menos diz a causa.
- **Publicar o app** (Atividade 16) e religar a verificação de e-mail (#20).

## Abandono no meio

O PRD não registra pontos de desistência para esta história. Eles saíram de escrever esta spec.

- **Sai da tela de editar no meio.** O que foi digitado se perde, sem aviso, como no formulário
  de publicar (US04, CA17): a rota continua como estava no banco. Vira a segunda parte do CA5.
- **A conexão cai, ou o servidor falha, ao salvar.** A pessoa não sabe se a mudança valeu. Vira
  o CA8: mensagem clara, campos preservados e nova tentativa. A faixa global diz a causa
  (CA15).
- **Toca duas vezes porque a resposta demora.** Vira a segunda parte do CA6 e do CA11: o botão
  trava enquanto espera.
- **Toca em "Encerrar rota" ou em "Excluir rota" sem querer.** Excluir não tem volta. Por isso
  as duas ações pedem confirmação, e desistir não envia nada. Vira o CA9, o CA10 e o CA11.
- **Encerra ou exclui a rota numa aba com a edição aberta em outra.** Ao encerrar ou excluir de
  novo, o servidor não acha a rota, e a tela avisa (CA11). Ao salvar a edição da rota excluída,
  ela é gravada de novo (ver "Fora de escopo").
- **Abre um link de editar salvo, de uma rota que não existe mais ou que não é dela.** Um
  formulário em branco pareceria o de publicar. Vira o CA12: a página não encontrada.
- **Abre o link de editar sem internet.** Sem a rota não há o que editar. Vira o CA13: volta
  para "Minhas rotas", e a faixa diz a causa.
- **A sessão vence com a tela aberta.** O servidor responde 401, a sessão é encerrada, e a
  pessoa entra de novo e volta para a tela em que estava. O que ela tinha digitado se perde.
  Vira o CA16.

## Assume que

| Premissa                                                                                                                                                                                                                                                                                                                                                            | Issue que fecha |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Só o dono lê a linha da rota, inclusive na tela `/rotas/<id>`, que mostra o ponto de encontro (RN17). Quem abre o link da rota de outra pessoa, ou abre sem ter entrado, vê a página não encontrada (CA3, CA17). A leitura por outras pessoas abre com a busca, por uma visão sem o ponto de encontro.                                                              | #5              |
| Não existe assinatura: nenhuma rota tem passageiro. Por isso a edição aceita qualquer mudança de vagas, de dia e de horário (sem as recusas do 2º e do 3º critérios da US11, RN13), encerrar não encerra assinatura nem avisa ninguém (4º critério, RN12) e excluir apaga qualquer rota minha. Com a assinatura, a rota com passageiro deixa de poder ser excluída. | #6              |
| O formulário não tem o campo do rateio sugerido (1º critério da US11, RN16): a edição grava o rateio como veio do banco, vazio.                                                                                                                                                                                                                                     | #6              |
| A conferência de conflito de horário (CA7, e o CA12 da US04) continua no app, antes de gravar, e não no banco: duas requisições da mesma conta ao mesmo tempo passariam.                                                                                                                                                                                            | #20             |
| O token vencido não é renovado antes da requisição: se o computador dormiu mais de uma hora, a primeira requisição pode levar o token vencido, o servidor responde 401 e a sessão é encerrada (CA16). A pessoa entra de novo e volta para a tela em que estava.                                                                                                     | #20             |

## Depende de

- O PR #42 (US02), mesclado na `develop` antes do PR desta história: a branch parte do topo
  dele (`a2ca9e7`).
- As tabelas e as regras por linha criadas no projeto do Supabase: o Matheus cola o
  `supabase/schema.sql` no SQL Editor do painel (Tarefa 1 do plano) e confere, em Project
  Settings → Data API, que o esquema `public` está exposto.
- Uma segunda conta de teste (a conta B), criada pela tela de criar conta, para a prova do CA3
  e do CA4.

## Dúvidas em aberto

| #   | Dúvida | Quem responde |
| --- | ------ | ------------- |
