---
issue: 2
status: aprovada
---

# US02 — Entrar e sair da plataforma

## O problema

Hoje o app finge que todo mundo é a mesma pessoa. Quem abre "Minhas rotas" vê e publica
rotas em nome da pessoa de exemplo (`sample-user`), e o cadastro grava a conta, com a senha
em texto, no `db.json`. Ninguém prova quem é, então nada do que se faz no app é de alguém:
qualquer um que abre o navegador mexe nas rotas de todos. Sem entrar e sair, não dá para
guardar as caronas de cada pessoa só para ela.

Esta história troca a pessoa de exemplo pela conta de verdade, no Supabase Auth: criar conta,
entrar, continuar dentro ao recarregar e sair. Junto vêm as duas peças que só fazem sentido
com o login no lugar: o guard, que leva quem não entrou para a tela de entrar, e o
interceptor, que põe o token de quem entrou em cada requisição ao servidor de dados. Os dados
continuam no json-server; eles vão para o Supabase na Atividade 15 (`docs/architecture.md`
§2, "uma troca de cada vez").

## A história

**Como** usuário cadastrado, **eu quero** entrar e sair da plataforma **para que** as minhas
caronas e os meus dados fiquem acessíveis só para mim.

## Critérios de aceite

- [ ] **CA1 — Dado** que tenho conta, **quando** informo o meu e-mail e a minha senha em
      `/entrar` e confirmo, **então** entro e chego em "Minhas rotas"; o menu passa a mostrar
      "Minhas rotas", "Publicar uma rota fixa" e "Sair", no lugar de "Entrar" e "Criar conta".
- [ ] **CA2 — Dado** que informo uma senha errada, ou um e-mail que não tem conta, **quando**
      confirmo, **então** vejo "E-mail ou senha inválidos", sem dizer qual dos dois errei,
      continuo em `/entrar` com o e-mail preenchido e a senha apagada.
- [ ] **CA3 — Dado** que a conta ainda não teve o e-mail verificado, **quando** tento entrar,
      **então** vejo "Sua conta ainda não foi verificada. Abra o link que enviamos para o seu
      e-mail." com o botão "Reenviar e-mail de verificação"; **quando** toco nele, **então**
      vejo "E-mail reenviado"; se o reenvio falhar, vejo "Não foi possível reenviar agora.
      Tente de novo." e posso tocar de novo.
- [ ] **CA4 — Dado** que o e-mail ou a senha estão em branco, **quando** olho o formulário,
      **então** o botão "Entrar" está desabilitado e nada é enviado. Maiúsculas e espaços nas
      pontas do e-mail não contam, como no cadastro.
- [ ] **CA5 — Dado** que confirmo a entrada, **quando** a resposta ainda não chegou,
      **então** o botão mostra "Entrando…" e fica bloqueado, e um segundo toque não faz um
      segundo pedido.
- [ ] **CA6 — Dado** que confirmo a entrada, **quando** a conexão cai ou o servidor falha,
      **então** vejo "Não foi possível entrar agora. Tente de novo.", os campos continuam
      preenchidos e posso confirmar de novo.
- [ ] **CA7 — Dado** que entrei, **quando** recarrego a página ou fecho e reabro a aba,
      **então** continuo dentro, na mesma tela, sem passar pela tela de entrar nem por ela
      piscar no caminho.
- [ ] **CA8 — Dado** que entrei, **quando** toco em "Sair", **então** a sessão é encerrada,
      chego em `/entrar` e o menu volta a mostrar "Entrar" e "Criar conta"; **quando** tento
      abrir "Minhas rotas" depois disso, **então** volto para `/entrar`.
- [ ] **CA9 — Dado** que não entrei, **quando** abro pelo endereço direto `/minhas-rotas`,
      `/minhas-rotas/nova` ou a raiz `/`, **então** sou levado para `/entrar` e, depois de
      entrar, chego na tela que eu tinha pedido (a raiz leva a "Minhas rotas").
- [ ] **CA10 — Dado** que o endereço de volta não é um caminho do próprio app (como
      `/entrar?voltar=https://exemplo.com` ou `/entrar?voltar=//exemplo.com`), **quando**
      entro, **então** chego em "Minhas rotas", e não no endereço de fora.
- [ ] **CA11 — Dado** que entrei, **quando** abro `/entrar` ou `/criar-conta`, **então** sou
      levado para "Minhas rotas".
- [ ] **CA12 — Dado** que entrei, **quando** o app faz qualquer requisição ao servidor de
      dados (`environment.apiUrl`), **então** ela leva o cabeçalho `Authorization: Bearer
    <token da sessão>`; **dado** que não entrei, ela vai sem esse cabeçalho; e a consulta
      de CEP (ViaCEP) nunca o leva.
- [ ] **CA13 — Dado** que entrei, **quando** publico uma rota, **então** ela é gravada com a
      minha conta como motorista; **quando** abro "Minhas rotas", **então** vejo só as rotas
      publicadas pela minha conta. Outra conta, no mesmo navegador, não vê as minhas.
- [ ] **CA14 — Dado** que crio uma conta válida em `/criar-conta`, **quando** confirmo,
      **então** a conta nasce no Supabase Auth, com o meu nome completo, e nada é gravado na
      coleção `users` do `db.json`. Se o Supabase devolver a conta já ativa (verificação
      desligada), vejo "Conta criada. Agora é só entrar." com o link "Entrar", e o cadastro
      não me deixa dentro; se devolver a conta pendente (verificação ligada), vejo a mesma
      mensagem de verificação de hoje (US01, CA3).
- [ ] **CA15 — Dado** que tento criar conta com um e-mail que já tem conta, **quando**
      confirmo, **então** vejo "Este e-mail já tem conta" com o link "Entrar", como hoje
      (US01, CA6), e nenhuma conta duplicada é criada. As demais regras do cadastro (US01,
      CA4, CA5, CA8 e CA9) continuam valendo. O "Este e-mail já tem conta" depende da
      verificação desligada: com ela ligada, o Supabase Auth não diz que o e-mail já tem conta,
      e vejo a mensagem de verificação do CA14, ainda sem conta duplicada. O CA7 da US01 (o
      cadastro de um e-mail com conta pendente) deixou de valer pelo mesmo motivo: o aviso de
      conta pendente e o reenvio ficam só na tela de entrar (CA3).

## Fora de escopo

- **"Esqueci a senha".** A tela de entrar não oferece a recuperação de senha nesta história.
  Quem esquece pede ajuda a quem administra o projeto, que apaga a conta no painel do
  Supabase para ela se cadastrar de novo. A recuperação vira uma Issue própria quando a
  equipe decidir fazê-la.
- **A agenda (US08).** O PRD diz que, ao entrar, a pessoa chega na agenda da semana, mas a
  US08 ainda está em `Draft` e não tem tela. Até ela existir, quem entra chega em "Minhas
  rotas", e a raiz `/` também leva para lá. O PRD da US02 é atualizado nesse sentido quando
  esta história for fechada, como a US01 fez com o aviso de conta pendente.
- **Os dados no Supabase.** Rotas, câmpus e viagens continuam no json-server, que ignora o
  `Authorization`. Proteger os dados de verdade (RLS) é a Atividade 15 (#20). O guard é
  conforto de navegação, não segurança (`docs/architecture.md` §4).
- **O `errorInterceptor`.** Um 401 do servidor ainda não encerra a sessão do app inteiro: o
  json-server nunca responde 401. Ele nasce com a primeira história que precise disso
  (`docs/architecture.md` §2.1).
- **Perfil da pessoa.** O nome completo vai junto com a conta no Supabase Auth; a tela de
  perfil e a tabela de perfis são de outras histórias.
- **Contas de exemplo.** As rotas que já estão no `db.json` em nome da `sample-user` ficam lá,
  sem dono que consiga entrar; quem testa publica as próprias.

## Abandono no meio

O PRD não registra pontos de desistência para esta história. Eles saíram de escrever esta
spec.

- **Fecha a aba, ou recarrega, depois de entrar.** Se a sessão morasse só na memória da
  página, a pessoa teria de entrar de novo a cada recarga. O `@supabase/supabase-js` guarda a
  sessão no navegador e a renova antes de vencer. O risco que sobra é o guard decidir antes
  de a sessão ser lida e mandar a pessoa para `/entrar` por engano. Vira o CA7.
- **A conexão cai, ou o servidor não responde, no meio do envio.** A pessoa não sabe se
  entrou. Vira o CA6: mensagem clara, campos preservados, nova tentativa.
- **Toca duas vezes porque a resposta demora.** Vira o CA5: o botão trava enquanto espera.
- **Abre uma tela que pede conta por um link salvo.** Sem o caminho de volta, ela entra e
  cai em outra tela, e precisa achar de novo o que queria. Vira o CA9. Como o caminho de
  volta vem na URL, quem manda um link malicioso poderia usá-lo para levar a pessoa para fora
  do app logo depois de ela entrar. Vira o CA10.
- **Sai num computador da faculdade.** Se sair só escondesse o menu, a próxima pessoa no
  mesmo navegador continuaria dentro. Vira o CA8 (a sessão é encerrada, e o guard barra) e
  o CA13 (outra conta não vê as rotas da primeira).
- **Esquece a senha.** Fica sem caminho dentro do app nesta história (ver "Fora de escopo").

## Assume que

| Premissa                                                                                                                                                                                                                                                                                                               | Issue que fecha |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| A verificação de e-mail (Confirm email) está desligada no projeto do Supabase enquanto desenvolvemos, como manda a Atividade 14: o cadastro devolve a conta já ativa, e a conta pendente do CA3 e do CA14 só aparece com a verificação ligada. Os dois casos são provados por testes com um cliente falso do Supabase. | #20             |
| Os dados (rotas, câmpus) continuam no json-server, que aceita qualquer requisição, com ou sem token: o `Authorization` do CA12 viaja, mas ainda não protege nada.                                                                                                                                                      | #20             |
| O domínio da UTFPR só é conferido no formulário de cadastro (US01, CA4): quem chamar a API do Supabase Auth direto, sem o app, consegue criar conta com outro e-mail.                                                                                                                                                  | #20             |

## Depende de

- O PR `chore/supabase-auth` (o `docs/architecture.md` com o Supabase Auth), mesclado na
  `develop` antes da primeira tarefa.
- O projeto do Supabase criado, com todos os integrantes como membros, Site URL em
  `http://localhost:4200` e Confirm email desligado (Atividade 14, passo 1).

## Dúvidas em aberto

| #   | Dúvida | Quem responde |
| --- | ------ | ------------- |
