# Conferência do CA9 — o app sem internet no build de produção

O CA9 não tem teste automatizado: o service worker não roda nos testes nem no `ng serve`. A prova
é esta conferência, que tem duas partes. A parte 1 foi feita na máquina, no build de produção. A
parte 2 foi feita no celular, com o app publicado (Issue #55).

## Parte 1 — na máquina, no build de produção (05/12/2026)

Feita pelo agente (Claude), a pedido do Matheus, duas vezes: antes e depois da Tarefa 6. A
rodada 1 da Tarefa 5 achou dois defeitos que os testes não viam, e a Tarefa 6 os consertou. O
resultado que vale é o de depois. O build foi feito com o código da Tarefa 6 na pasta, cinco
minutos antes do commit dela (`cd34263`), sem mudança de código entre os dois.

### Como foi feita

1. `npm run build`, na raiz. A saída fica em `apps/web/dist/web/browser`, com o `ngsw-worker.js`
   e o `ngsw.json`. O pacote de abertura tem 616,88 kB.
2. O script [`conferencia/conferir-offline.mjs`](conferencia/conferir-offline.mjs) serve essa
   pasta em `http://localhost:4300`, com a regra de SPA (caminho sem extensão devolve o
   `index.html`, como a regra de reescrita da hospedagem), e abre o Chrome sem janela, com um
   perfil novo, em tamanho de celular (390 × 844).
3. **Como a internet é cortada.** Toda a internet do Chrome passa por um proxy do próprio script,
   que ele liga e desliga. Assim o corte vale para a página **e** para o service worker. Além
   disso, a página é posta em Offline (como na aba Network), que é o que faz o
   `navigator.onLine` ficar falso. Antes de recarregar, o servidor do build também é desligado: o
   que aparece depois só pode ter vindo do que o navegador guardou.
4. **Quem já entrou.** O agente não tem a senha de nenhuma conta. Para abrir o app como quem já
   entrou, o script grava no armazenamento do navegador uma **sessão fictícia**, no formato que o
   SDK do Supabase guarda: o token foi inventado e não vale em servidor nenhum, e nada sai para o
   Supabase, porque a internet está cortada. Primeiro com o token ainda válido, depois com o token
   vencido há uma hora (o token de acesso vale uma hora). A sessão fictícia é apagada antes de o
   script terminar.
5. Para repetir:
   `node specs/48-saber-quando-estou-sem-internet/conferencia/conferir-offline.mjs apps/web/dist/web/browser <pasta de saída> apps/web/src/environments/environment.ts`.
   Sem o terceiro argumento, o script pula os passos de quem já entrou. A saída do script está em
   [`conferencia/resultado.json`](conferencia/resultado.json) e, a de antes do conserto, em
   [`conferencia/resultado-antes-do-conserto.json`](conferencia/resultado-antes-do-conserto.json).
   O nome do projeto do Supabase não aparece nelas. Os prints foram renomeados na pasta: o script
   grava `5-sem-internet-sessao-vencida-no-fim.png`, aqui `4-sem-internet-sessao-vencida.png`, e
   os dois `antes-…` vêm da execução de antes do conserto. O print 4 é igual, byte a byte, ao
   print 2: é a mesma tela "Entrar" sem internet, com os campos vazios.

### O que apareceu (depois da Tarefa 6)

| Passo                                                                                       | Resultado                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Abrir `/entrar`, com internet                                                            | Tela "Entrar", sem aviso. O service worker ficou `activated`. Os caches dele: 15 arquivos do grupo `app` (o `index.html`, o `.css` e todos os `.js`), 1 do grupo `assets` e 3 registros de controle do próprio service worker. "Entrar" desligado, pelo formulário vazio                                         |
| 2. Preencher e-mail e senha, com internet                                                   | "Entrar" ligado, sem frase                                                                                                                                                                                                                                                                                       |
| 3. Internet cortada e servidor desligado, sem recarregar                                    | O aviso do CA1 aparece abaixo da barra, com `role="status"`. "Entrar" fica desligado, com a frase ligada a ele. Os dois campos continuam preenchidos ([print 1](conferencia/1-sem-internet-formulario-preenchido.png))                                                                                           |
| 4. Recarregar, ainda sem internet e sem servidor                                            | O app abre: a casca, o aviso do CA1 e a tela "Entrar", com o botão desligado e a frase ([print 2](conferencia/2-sem-internet-depois-de-recarregar.png)). Não aparece a tela de erro do navegador nem tela em branco                                                                                              |
| 5. Abrir `/minhas-rotas/nova`, sem internet e sem conta                                     | Uma rota que nunca tinha sido aberta abre em 0,27 s, e o guard leva a `/entrar`, com o aviso. O arquivo das rotas de "Minhas rotas" não tinha sido pedido com internet: veio do `prefetch` do service worker                                                                                                     |
| 6. A internet volta, sem recarregar                                                         | O aviso e a frase somem. Com o formulário preenchido de novo, "Entrar" religa                                                                                                                                                                                                                                    |
| 7. Quem já entrou, token válido, abre `/minhas-rotas/nova` sem internet                     | Em 0,28 s: a casca, o aviso do CA1 e o formulário de publicar rota, com "Publicar rota" desligado e a frase. Só o aviso: nenhuma faixa de erro junto ([print 3](conferencia/3-sem-internet-sessao-valida-publicar-rota.png))                                                                                     |
| 8. Quem já entrou, token vencido, abre a raiz (o `start_url` do app instalado) sem internet | Em 0,27 s: a casca, o aviso do CA1 e a tela "Entrar", com o botão desligado e a frase ([print 4](conferencia/4-sem-internet-sessao-vencida.png)). Que a sessão guardada não é apagada e é renovada quando a conexão volta não foi visto aqui: vem do código da Tarefa 6 e do teste dela (`auth.service.spec.ts`) |

### Antes da Tarefa 6

Os passos 1 a 6 deram o mesmo resultado. Os de quem já entrou, não:

- **Passo 7:** a faixa "O servidor não respondeu. Tente de novo em instantes." aparecia junto do
  aviso do CA1 ([print](conferencia/antes-3-sessao-valida-com-a-faixa-do-504.png)), contra o CA8.
  O service worker do Angular devolve uma resposta 504 quando o pedido não sai, e o
  `errorInterceptor` a contava como servidor fora do ar.
- **Passo 8:** **25,5 s de tela em branco**
  ([print aos 5 s](conferencia/antes-4-sessao-vencida-em-branco-aos-5s.png)), depois a tela
  "Entrar", contra o CA9. O SDK tentou renovar o token 8 vezes, com espera que dobra, e os guards
  esperavam por ele.

### O que isto prova

- **CA9**, para quem não entrou e para quem já entrou (com o token válido ou vencido): com os
  arquivos guardados pelo service worker, o app abre sem internet com a casca e o aviso do CA1
  (passos 4, 5, 7 e 8).
- **O `ngsw-config.json` não precisou de mudança.** A prova é o passo 5: uma rota que nunca tinha
  sido aberta abriu sem servidor e sem internet, porque o grupo `app` (`prefetch`) guarda todos os
  `.js` na primeira visita.
- **O botão da Tarefa 3** ("Publicar rota") aparece desligado, com a frase, no passo 7.
- No build de produção, de quebra: o aviso aparece quando o app abre sem conexão (CA2, passo 4),
  some quando a conexão volta (CA3, passo 6), o botão de uma tela de conta desliga com a frase e
  mantém o que foi digitado e religa quando a conexão volta (CA4 e CA7, passos 3 e 6), e fica um
  aviso só (CA8, passo 7).

### O que não deu para conferir aqui

- **O app instalado no celular.** Depende da publicação: é a parte 2.
- **Uma conta de verdade.** A sessão do passo 7 e do passo 8 é fictícia. O app só a lê do
  armazenamento do navegador, como leria a de uma conta de verdade, e nenhum pedido chega ao
  Supabase. A parte 2 é feita com uma conta de verdade.

### Observação

As fontes (Overpass e Material Symbols) vêm do Google Fonts e não estão em cache nenhum do
service worker. Nesta conferência, com a internet cortada, nenhum pedido a `fonts.gstatic.com`
saiu, e as fontes continuaram na tela: vieram do cache do próprio navegador, guardadas na visita
com internet. Num aparelho que não as tenha guardado, o app abre com a fonte do aparelho, e os
ícones podem aparecer como texto. Não é o que o CA9 pede, e virou a Issue #53.

## Parte 2 — no celular, com o app publicado (05/12/2026)

Feita pelo Guilherme Bondezan, com a conta dele no app (o e-mail institucional), depois da release
(#60) e da publicação em https://rota-fixa-utfpr.onrender.com. O aparelho é um Xiaomi Redmi Note
12, com Android, e o navegador é o Chrome. O app foi instalado pelo menu do Chrome. Os prints estão
na pasta `conferencia/`, com o prefixo `celular-`. Eles vieram do celular pelo WhatsApp, que os
reduziu para 720 × 1600.

**O passo 5 não esperou uma hora.** Com o modo avião já ligado, o relógio do celular foi adiantado
duas horas; por isso o print 5 mostra 20:59. Para o app dá no mesmo: o SDK do Supabase decide se o
token venceu comparando a validade dele com o relógio do aparelho (`Date.now()`). Com o token
vencido, o app passa pelo mesmo caminho do passo 8 da parte 1, em que o SDK tenta renovar o token
sem internet. A diferença é que aqui a sessão é de uma conta de verdade.

| Passo                                                                                      | Esperado                                                                      | Resultado                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. Abrir o endereço público no celular, entrar e instalar o app pelo menu do navegador     | O app aparece na tela inicial (print da Atividade 16)                         | O ícone "Rota Fixa", com a placa amarela, apareceu na tela inicial ([print 1](conferencia/celular-1-app-instalado.jpg))                                                                                                                                                                                                  |
| 2. Com internet, abrir "Minhas rotas" e a tela de publicar rota; depois ligar o modo avião | O aviso do CA1 aparece, e "Publicar rota" fica desligado, com a frase (CA5)   | Feito numa aba do Chrome, e não no app instalado. O aviso do CA1 apareceu no alto da tela, e "Publicar rota" ficou desligado, com a frase e o formulário preenchido. O print está rolado até o fim do formulário e não mostra o aviso ([print 2](conferencia/celular-2-publicar-rota-sem-internet.jpg))                  |
| 3. Fechar o app e abrir de novo pelo ícone, ainda em modo avião                            | O app abre com a casca e o aviso, e não com a tela de erro do navegador (CA9) | O app instalado abriu em "Minhas rotas", com a casca e o aviso do CA1. A lista não carregou: apareceu "Não foi possível carregar as suas rotas. Tente de novo.", com "Tentar de novo" desligado e a frase (CA6), e sem a faixa de erro junto (CA8) ([print 3](conferencia/celular-3-aberto-pelo-icone-sem-internet.jpg)) |
| 4. Desligar o modo avião, sem fechar o app                                                 | O aviso some, e os botões voltam (CA3 e CA7)                                  | O aviso sumiu, e os botões voltaram. Sem print                                                                                                                                                                                                                                                                           |
| 5. Mais de uma hora depois de entrar, abrir o app pelo ícone em modo avião                 | A tela "Entrar", com o aviso, em menos de um segundo (CA9, token vencido)     | Com o relógio adiantado (ver acima), o app instalado abriu na tela "Entrar", com o aviso do CA1 e "Entrar" desligado, com a frase. Não houve tela em branco: a tela abriu na hora, mas o tempo não foi cronometrado ([print 5](conferencia/celular-5-token-vencido-sem-internet.jpg))                                    |

### O que isto prova

- **CA9 no app instalado no celular**, com uma conta de verdade: sem internet, o app abre com a
  casca e o aviso do CA1, e não com a tela de erro do navegador nem com uma tela em branco, tanto
  com o token válido (passo 3) quanto com o token vencido (passo 5).
- De quebra, no celular: CA5 (passo 2), CA6 e CA8 (passo 3), e CA3 e CA7 (passo 4).
