# Parecer de Código — Tarefa 5 (rodada 2)

**Veredito:** APROVADO

Base do julgamento: `git diff --cached 44383ae -- specs/48-saber-quando-estou-sem-internet/conferencia.md specs/48-saber-quando-estou-sem-internet/conferencia/`, com 10 arquivos novos: o `conferencia.md` (106 linhas), o script `conferir-offline.mjs` (482 linhas), as duas saídas `.json` e seis prints. As referências `conferencia.md:linha` e `conferir-offline.mjs:linha` são desses arquivos. Os caminhos de código sem pasta na frente partem de `apps/web/src/app/`.

Verificação:
- **O que li e comparei:** o registro, o script inteiro, as duas saídas, os seis prints (abertos como imagem), a triagem da rodada 1, o código da Tarefa 6 (`core/http/error.interceptor.ts`, `core/auth/auth.guards.ts` e `core/auth/auth.service.ts`), o `docs/architecture.md` no `44383ae` e o build que está em `apps/web/dist/web/browser`. As Issues #54 e #55 eu consultei no GitHub.
- **O que não rodei:** a suíte, o lint, o build e o script, como o despacho pede. Os números do registro eu conferi contra as saídas guardadas e contra o build, sem repetir a conferência.
- **Formatação:** `prettier --check` no `.md`, no `.mjs` e nos dois `.json` passou, e `git diff --cached --check` não acusou nada.

## Apontamentos (bloqueiam)

Nenhum.

**Ponto 1: o script e os `.json` são seguros para ficar no repositório.**
- **Nome do projeto do Supabase.** Procurei o nome que está no `environment.ts` no diff inteiro e dentro dos seis prints: nenhuma ocorrência. O script o lê do arquivo passado no terceiro argumento, só para montar a chave do armazenamento (`conferir-offline.mjs:58-70`), e o troca por `<projeto>.supabase.co` antes de contar os pedidos (`:105-110`). Nas saídas ele só aparece assim.
- **Sessão fictícia.** O token é montado na hora, com a assinatura `assinatura-ficticia` e a renovação `renovacao-ficticia` (`:331-355`). O id é um UUID de zeros, e o e-mail é o inventado `pessoa.de.teste@alunos.utfpr.edu.br`. Nenhum token entra nas saídas.
- **Nada chega ao Supabase.** A sessão só é gravada depois do corte (`:443-445`), e a internet não volta mais até o fim. Os pedidos ao Supabase aparecem só em "recusados" (1 com o token válido, 5 com o vencido). O proxy derruba a conexão antes de ela abrir (`:117-121`), então o token fictício não sai da máquina.
- **Limpeza.** A sessão é apagada (`:461-463`, com `sessaoFicticiaApagada: true` nas duas saídas), e o perfil do Chrome é descartado (`:476`).
- **O resto.** Não há chave, `apikey`, `Bearer` nem caminho da máquina nos arquivos. O servidor e o proxy escutam só em `127.0.0.1`, e o servidor recusa caminho fora da pasta do build (`:76-79`). O script nunca toca num botão.

**Ponto 2: as cinco sugestões da rodada 1 ficaram resolvidas.**
- **Sugestão 1 (as fontes).** O corte agora vale para o navegador inteiro, pelo proxy (`:99-141` e `:151`), e o registro diz isso (`conferencia.md:21-25`). Sem internet, as saídas não têm pedido nenhum a `fonts.gstatic.com`, e a fonte do título continua `Overpass` em todos os passos. A frase nova das fontes (`conferencia.md:88-92`) sai do que foi medido.
- **Sugestão 2 (a prova e os caches).** O registro cita o passo 5 como prova (`conferencia.md:70-72`) e lista os caches: 15 do grupo `app`, 1 do grupo `assets` e 3 de controle (`:43`). É o que a saída traz em `cachesDoServiceWorker`.
- **Sugestão 3 (o script e a saída).** Os dois estão na pasta `conferencia/`, com o comando para repetir (`conferencia.md:32-37`).
- **Sugestão 4 (o CA7).** O script preenche o formulário depois de a internet voltar (`conferir-offline.mjs:436-439`), e a saída traz "Entrar" ligado, sem frase, em `conexaoVoltouFormularioPreenchido`.
- **Sugestão 5 (a parte 2).** A Issue #55 existe, está aberta, com `manutencao`, e o registro a cita (`conferencia.md:5` e `:96-98`).
- **As três observações.** A Issue #54 (Render) está aberta, e o registro já fala em "regra de reescrita da hospedagem" (`conferencia.md:19`). O manifest da branch e o do build têm `start_url` na raiz. O comentário na #53 a triagem registra como feito; não o conferi.

**Ponto 3: o registro descreve certo o código atual.**
- **O build (`conferencia.md:15-16`).** Os 616,88 kB fecham: o `main`, o `styles` e os pedaços que o `main` importa na abertura somam 616.883 bytes.
- **O 504 (`conferencia.md:56-59`).** O `errorInterceptor` conta como falta de rede o status 0 e o 504 com `online` falso (`core/http/error.interceptor.ts:17-20`). O print "antes" mostra as duas faixas, e o print 3, só o aviso. O texto da página caiu de 596 para 540 caracteres entre as duas saídas, que é a faixa de erro a menos.
- **O token vencido (`conferencia.md:60-63`).** Os dois guards esperam o `whenSessionSettled()` (`core/auth/auth.guards.ts:19-35`), que também resolve quando um pedido do SDK não sai sem conexão (`core/auth/auth.service.ts:94-101`). A saída de antes traz a tela aos 25.567 ms e 8 pedidos recusados. A de depois, aos 267 ms.
- **Os tempos dos passos 5, 7 e 8** (0,27 s, 0,28 s e 0,27 s) são os 269, 278 e 267 ms das linhas do tempo.
- **O `architecture.md`** já traz o 504 sem conexão (`:177`) e a espera nova dos guards, e não contradiz o registro.
- **Os prints 1 a 3 e os dois "antes"** mostram o que a tabela diz. O print "antes" do passo 8 é uma tela toda branca.

## Sugestões (não bloqueiam)

- **O print 4 é, byte a byte, o mesmo arquivo do print 2.** Os dois têm o mesmo SHA-1 (`7191305…`). Pode ser legítimo: a tela é a mesma (`/entrar`, com o aviso e os campos vazios), e a saída confirma o passo 8 por conta própria (`sessaoVencida` em `resultado.json`). Mas pelo arquivo não dá para separar uma captura igual de uma cópia. Ajuda dizer no registro que as duas telas são iguais. Ajuda também acertar os nomes: o script grava `4-sem-internet-sessao-vencida-aos-5s.png` e `5-sem-internet-sessao-vencida-no-fim.png` (`conferir-offline.mjs:454` e `:458`), e a pasta tem `4-sem-internet-sessao-vencida.png` e os dois `antes-…`. Quem repetir o comando recebe arquivos com outros nomes.
- **"A sessão guardada não é apagada" está na coluna Resultado, mas não foi observada (`conferencia.md:50`).** O script apaga a sessão no fim e só anota que ela sumiu (`conferir-offline.mjs:461-463`). Ele não anota se ela ainda estava lá antes. A frase vem da leitura do código e do teste da Tarefa 6, e está certa por eles. Basta o registro dizer de onde ela vem, ou o script anotar a presença da chave antes de apagar.
- **"No código do commit `cd34263`" é quase isso (`conferencia.md:11`).** O build da pasta é das 14:24:03, e o commit é das 14:28:57. A conferência rodou no código que estava na pasta antes do commit. Se nada mudou nesses cinco minutos, é o mesmo código, mas isso eu não tenho como conferir. Uma frase resolve: o build foi feito logo antes do commit.

## Observações fora do escopo deste diff

- **Três arquivos alterados fora do índice.** `docs/checklist.md`, `docs/prd.md` e `specs/README.md` têm mudança na pasta de trabalho que não está no diff do despacho. Não os julguei.
- **O `architecture.md` ainda diz Vercel.** Continua aberto na Issue #54, que a triagem mandou entrar antes da defesa.
- **O script depende da máquina.** Ele chama `google-chrome` pelo nome e usa as portas 4300, 4301 e 9333 fixas (`conferir-offline.mjs:39-41` e `:146`). Serve para a máquina onde a conferência foi feita. Se alguém for repeti-lo em outro sistema para a Issue #53, vale um comentário nela.

### Critical Files for Implementation

Os arquivos em que as sugestões cairiam, se forem aceitas na triagem, e a régua usada:
- /home/matheus/ATVroni/rota-fixa-utfpr/specs/48-saber-quando-estou-sem-internet/conferencia.md
- /home/matheus/ATVroni/rota-fixa-utfpr/specs/48-saber-quando-estou-sem-internet/conferencia/conferir-offline.mjs
- /home/matheus/ATVroni/rota-fixa-utfpr/specs/48-saber-quando-estou-sem-internet/conferencia/resultado.json
- /home/matheus/ATVroni/rota-fixa-utfpr/specs/48-saber-quando-estou-sem-internet/conferencia/4-sem-internet-sessao-vencida.png
- /home/matheus/ATVroni/rota-fixa-utfpr/docs/architecture.md
