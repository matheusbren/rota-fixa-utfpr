# Parecer de Código — Tarefa 5

**Veredito:** APROVADO

Base do julgamento (rodada 1): `git diff d0429fb`, com 3 arquivos novos, todos em `specs/48-saber-quando-estou-sem-internet/`: o `conferencia.md` (74 linhas) e os dois prints da pasta `conferencia/`. O diff não tem código de produção nem teste, e o `apps/web/ngsw-config.json` não foi tocado. O trabalho está todo no índice, sem diferença solta na pasta de trabalho e sem arquivo fora do Git. As referências `conferencia.md:linha` são do arquivo novo. Os caminhos de código sem pasta na frente partem de `apps/web/src/app/`, e os outros, da raiz do repositório.

Verificação:
- **O que li e comparei:** o registro inteiro, os dois prints (abertos como imagem), o `ngsw-config.json`, o `app.config.ts`, o `angular.json`, o `index.html`, a casca, o `offline-banner`, o `ConnectivityService`, a tela de entrar, o `authGuard` e as rotas. Li também o build que está em `apps/web/dist/web/browser`, gerado às 13:28:36 de 05/12, 30 segundos depois do commit `d0429fb`, e o script `/home/matheus/ATVroni/atividade-16-pwa-e-publicacao/ferramentas/conferir-offline.mjs`. A Issue #53 eu consultei no GitHub.
- **O que não rodei:** a suíte, o lint, o build e o script. O diff não tem código nem teste, e nesta sessão eu só leio. O último número da suíte é o do parecer de código da Tarefa 4 (31 arquivos, 439 testes), no conteúdo que virou o `d0429fb`.
- **O que não vi acontecer:** os passos 1, 2, 5 e 6 da tabela não têm print nem saída guardada. Batem com o código que li, e só.
- **Formatação:** `prettier --check` no `conferencia.md` passou, e `git diff d0429fb --check` não acusou nada.

## Apontamentos (bloqueiam)

Nenhum.

O que conferi contra o `docs/architecture.md` e contra o repositório:
- **O build (`conferencia.md:14-15`).** `npm run build` na raiz chama o `ng build` de `apps/web` (`package.json:9`). A configuração padrão é a de produção, e só ela liga o service worker (`apps/web/angular.json:45` e `:59`). A pasta tem o `ngsw-worker.js` e o `ngsw.json`. Os 616,41 kB fecham: o `main` (375.383 bytes), o `styles` (76.930) e os dois pedaços que o `main` importa na abertura (162.860 e 1.242) somam 616.415 bytes, abaixo do aviso de 700 kB (`angular.json:35`).
- **A conclusão sobre o `ngsw-config.json` (`conferencia.md:42-43`) se sustenta.**
  - O grupo `app` é `prefetch` e lista `/index.html`, `/*.css` e `/*.js` (`apps/web/ngsw-config.json:6-16`).
  - O build põe todos os `.js` na raiz da pasta, inclusive os das rotas carregadas sob demanda, então o `/*.js` pega todos. O `ngsw.json` gerado lista 15 endereços no grupo `app`, o número do registro (`conferencia.md:31`).
  - Caminho sem extensão recebe o `index.html`, pelo `"index"` (`ngsw-config.json:3`) e pelas regras de navegação padrão. É por isso que `/minhas-rotas/nova` abre sem servidor.
  - Para o que o CA9 pede (a casca e o aviso), não falta nada no arquivo.
- **O registro do service worker (`conferencia.md:3` e `:23-25`).** `enabled: !isDevMode()` e `registerWhenStable:30000` (`app.config.ts:31-34`). Confere com "não roda nos testes nem no `ng serve`" e com esperar o `activated` antes de desligar o servidor.
- **A casca e o `ConnectivityService` (`conferencia.md:33-36` e `:50-54`).**
  - A casca mostra o `app-offline-banner` logo abaixo da barra quando `online()` é falso (`core/layout/app-shell/app-shell.html:13-16`), e o `role="status"` está no host do aviso (`shared/ui/offline-banner/offline-banner.ts:15`).
  - "Entrar" e os botões do formulário da rota leem o mesmo signal (`features/auth/sign-in/sign-in.ts:72` e `features/driver/route-form/route-form.ts:331`). O "Entrar" soma o `!online()` à regra antiga e aponta para a frase (`features/auth/sign-in/sign-in.html:42-43` e `:52-54`).
  - O bloco "sem internet" de `features/driver/route-form/route-form.spec.ts` tem mesmo 10 testes: seis `it` e dois `it.each`, cada um com os dois casos de `ROUTE_ACTIONS` (`:1911-2122`).
  - O passo 5 confere com o `authGuard`, que leva a `/entrar` quem não tem sessão (`core/auth/auth.guards.ts:13-20`).
- **O método prova o CA9.**
  - O script fecha o servidor antes de pôr a página em Offline e de recarregar (`conferir-offline.mjs:229-238` e `:250-252`). Com a porta fechada, o `index.html`, os `.js` e o `.css` do passo 4 só podem ter saído do que o service worker guardou.
  - O passo 5 prova mais do que o registro diz. Para chegar ao `authGuard`, o roteador baixa antes o arquivo das rotas de `minhas-rotas` (`app.routes.ts:20-24`), que não tinha sido pedido na visita com internet. Ele veio do `prefetch`.
  - A página fica com `navigator.onLine` falso depois da recarga, e esse é o caminho do CA2.
- **Os prints.** O print 1 mostra o aviso, o e-mail e a senha preenchidos, "Entrar" desligado e a frase. O print 2 mostra a mesma tela depois da recarga, com os campos vazios. Batem com os passos 3 e 4. O e-mail é inventado (`pessoa.de.teste@alunos.utfpr.edu.br`), a senha aparece mascarada, e os arquivos não têm metadado de texto.
- **Arquivos e segredos.** O `conferencia.md` está no caminho previsto no plano. Os dois prints não estavam na lista de arquivos previstos, mas são a prova que o registro cita, somam cerca de 138 kB e seguem o que a US11 já fez em `specs/8-gerenciar-a-minha-rota/prova/`. Não há chave, token nem endereço de ambiente: o `http://localhost:4300` é o servidor da própria conferência.
- **A Issue #53** existe, está aberta, com a etiqueta `manutencao`, e diz o mesmo que a "Observação" (`conferencia.md:59-62`). O `index.html` pede as duas fontes ao Google Fonts (`apps/web/src/index.html:9-18`), e o `ngsw-config.json` não tem grupo para esses endereços.

## Sugestões (não bloqueiam)

- **A causa das fontes não foi isolada (`conferencia.md:19-21` e `:59-61`).** O registro diz que o Offline do script "é o mesmo Offline da aba Network" e que as fontes apareceram "porque o navegador já as tinha guardado".
  - O script manda o comando só para a página (`conferir-offline.mjs:233-238`) e nunca se liga ao service worker.
  - É o service worker que refaz, com o `fetch` dele, todo pedido que não está na lista, inclusive o de outro endereço (`ngsw-worker.js` do build: `onFetch` em `:1605-1632` e o `safeFetch` em `:1856-1858`).
  - Pelo que conheço do Chrome, a emulação vale para o alvo que recebe o comando, e o Offline da aba Network alcança o service worker porque as ferramentas mandam o comando a cada alvo. Não executei nada para confirmar.
  - Se for assim, o service worker continuou com a internet da máquina, e as fontes podem ter vindo do cache do navegador ou da rede. O método não separa os dois.
  - O CA9 não é atingido, porque o servidor estava desligado. A Issue #53 continua certa, porque sai da leitura do `index.html` e do `ngsw-config.json`.
  - Bastaria trocar as duas frases: o Offline foi aplicado à página, por isso o servidor foi desligado, e a origem das fontes não foi isolada. A repetição à mão do próprio registro isola, e desligar a rede da máquina também.
- **A prova da conclusão do `ngsw-config.json` é o passo 5, e o registro não diz (`conferencia.md:42-43` e `:31`).** O item repete o que o arquivo contém, e isso o plano já dizia antes da conferência. O que a conferência acrescentou foi ver uma rota nunca visitada abrir sem servidor: vale citar o passo 5 ali. No mesmo sentido, "19 entradas" ao lado de "15 arquivos" deixa quatro sem explicação. O script soma as entradas de todos os caches do endereço (`conferir-offline.mjs:212-215`), e o service worker guarda neles também os registros de controle dele. Sem a saída do script, não sei dizer quais são as quatro. Contar só o cache do grupo `app`, ou dizer o que a soma inclui, fecha a conta.
- **O script e a saída dele não estão no repositório, e o registro não diz onde estão (`conferencia.md:18-19`).** Ficar fora é coerente com o plano, que só previa o `conferencia.md`. Mas quem ler "um script seguiu os passos" vai procurá-lo no repositório. Uma frase resolve: o script não é versionado, e o jeito de repetir é o "Para repetir à mão" (`:23-25`). Se a saída do script (`resultado.json`) ainda existir, ela caberia na pasta `conferencia/`, ao lado dos prints, e daria lastro aos passos 1, 2, 5 e 6.
- **O passo 6 não mostra o CA7 inteiro (`conferencia.md:44-46`).** No passo 6 a frase some, e "Entrar" continua desligado pelo formulário vazio: é a segunda metade do CA7. O botão voltar a ligar não foi visto no build de produção, porque a recarga do passo 4 esvaziou os campos. É a parte "de quebra", e o CA7 tem teste: basta o texto dizer o que foi visto.
- **A Parte 2 não diz por onde o resultado entra no repositório (`conferencia.md:64-74`).** A tabela tem a coluna "Resultado" vazia, e o texto manda os prints para a entrega da atividade. A conferência no celular só acontece depois do PR da história, da release e da publicação, e a `develop` não recebe commit direto. Preencher a coluna vai pedir outra branch e outro PR. Sem isso combinado, daqui a três semanas a prova do CA9 no celular é uma tabela em branco. Vale escolher agora: uma Issue de manutenção para preencher, ou tirar a coluna e dizer que o resultado fica na entrega da Atividade 16.

## Observações fora do escopo deste diff

- **O `architecture.md` manda publicar na Vercel, e o registro compara o servidor da conferência com "o rewrite do Render" (`conferencia.md:17`).**
  - O `docs/architecture.md` diz Vercel em quatro lugares (`:91`, `:309`, `:852` e `:887`), e o repositório não tem `render.yaml` nem `vercel.json`.
  - As notas da Atividade 16, fora do repositório (`/home/matheus/ATVroni/atividade-16-pwa-e-publicacao/LEIA-ME.md`), dizem que a publicação será no Render.
  - Se a decisão é essa, quem está desatualizado é o `architecture.md`, que este diff não toca. Por isso não é apontamento: a frase descreve o servidor local, e nenhum resultado da Parte 1 depende da hospedagem.
  - A §2 é "definição estrita", e a Parte 2 depende de a regra de reescrita existir na hospedagem escolhida. Sem ela, abrir `/entrar` direto no endereço público, antes de o service worker instalar, não acha a página.
  - A troca de Vercel para Render precisa entrar no `architecture.md` (§2, §2.3 e §5.3) antes da publicação, no commit de documentação da história ou no PR da publicação.
- **A branch está um commit atrás da `origin/develop`, e o build conferido leva o `start_url` antigo.** O commit `0a2c587` (PR #47, Issue #46) trocou o `start_url` do manifest de `/agenda` para `/`. A branch partiu do commit anterior a esse merge, e nela o `apps/web/public/manifest.webmanifest:9` ainda diz `/agenda`, uma tela que não existe. Nenhum dos seis passos da Parte 1 lê o manifest, então o resultado vale. O passo 3 da Parte 2 (abrir pelo ícone) depende dele: com um build desta branch, o app instalado abriria na página não encontrada. O merge do PR resolve, e fica o aviso para ninguém instalar a partir de um build da branch.
- **O primeiro critério de pronto da Issue #53 já passa hoje.** Ele repete os passos desta conferência (perfil novo, uma visita com internet, Offline e recarregar) e espera ver a Overpass e o ícone do menu. Foi o que os dois prints mostraram, sem conserto nenhum. Quem separa o antes do depois é o segundo critério, as fontes num cache do service worker. Vale um comentário na Issue.

### Critical Files for Implementation

Os arquivos em que as sugestões e as observações cairiam, se forem aceitas na triagem, e a régua usada:
- /home/matheus/ATVroni/rota-fixa-utfpr/specs/48-saber-quando-estou-sem-internet/conferencia.md
- /home/matheus/ATVroni/rota-fixa-utfpr/docs/architecture.md
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/ngsw-config.json
- /home/matheus/ATVroni/rota-fixa-utfpr/apps/web/public/manifest.webmanifest
- /home/matheus/ATVroni/atividade-16-pwa-e-publicacao/ferramentas/conferir-offline.mjs
