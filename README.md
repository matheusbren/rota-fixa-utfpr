# Rota Fixa UTFPR

[![Testes](https://github.com/matheusbren/rota-fixa-utfpr/actions/workflows/testes.yml/badge.svg?branch=develop)](https://github.com/matheusbren/rota-fixa-utfpr/actions/workflows/testes.yml)

Caronas que se repetem toda semana entre a casa e o campus. O motorista publica a rota uma vez só, e as viagens das próximas quatro semanas aparecem sozinhas.

Quem estuda na UTFPR faz quase sempre o mesmo trajeto, nos mesmos dias e no mesmo horário. Mesmo assim, a carona é combinada de novo a cada viagem, no grupo de WhatsApp. O Rota Fixa trata esse trajeto como um compromisso que se repete.

**[Abrir o app](https://rota-fixa-utfpr.onrender.com)**

Para criar conta, é preciso ter e-mail da UTFPR. No celular, dá para instalar pelo menu do navegador, e ele abre como aplicativo.

## Telas

As imagens são de uma versão anterior, e o menu mudou desde então.

| Tela                                                            | Celular                                                                                                                               | Desktop                                                                                                                    |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Criar conta                                                     | <img src="docs/telas/celular-1-criar-conta.png" alt="Criar conta no celular" width="200">                                             | <img src="docs/telas/desktop-1-criar-conta.png" alt="Criar conta no desktop" width="480">                                  |
| Publicar uma rota (no celular, com os avisos de campos errados) | <img src="docs/telas/celular-2-publicar-rota-erros.png" alt="Formulário de publicar rota no celular, com avisos de erro" width="200"> | <img src="docs/telas/desktop-2-publicar-rota.png" alt="Formulário de publicar rota no desktop" width="480">                |
| A rota publicada, com as próximas viagens                       | <img src="docs/telas/celular-3-rota-publicada.png" alt="Tela da rota publicada no celular" width="200">                               | <img src="docs/telas/desktop-3-rota.png" alt="Tela da rota no desktop, com as viagens das próximas 4 semanas" width="480"> |
| Minhas rotas                                                    | <img src="docs/telas/celular-4-minhas-rotas.png" alt="Minhas rotas no celular" width="200">                                           | <img src="docs/telas/desktop-4-minhas-rotas.png" alt="Minhas rotas no desktop" width="480">                                |

## O que já funciona

- **Conta:** criar com o e-mail da UTFPR, entrar e sair.
- **Publicar uma rota fixa:** origem, destino, ponto de encontro, dias da semana, horário e de 1 a 4 vagas. O app recusa a rota sem campus em nenhuma das pontas e a que bate com outra rota ativa da mesma pessoa.
- **Ver as próximas viagens:** a tela da rota mostra as desta semana ou as das próximas quatro.
- **Gerenciar a rota:** editar, encerrar e excluir.
- **Ficar sem internet:** o app instalado abre, avisa que está sem conexão e desliga os botões que dependem do servidor. O que já foi digitado continua no formulário.

## O que ficou planejado

Hoje o app atende só o motorista. A parte do passageiro foi planejada, mas não foi feita: procurar rotas, garantir uma vaga fixa e liberar a vaga no dia em que não vai. Também ficaram de fora o cadastro do veículo, o cancelamento de uma viagem só e o registro de faltas.

## Tecnologias

- **Angular 22**, com componentes standalone e Signals
- **Tailwind CSS e DaisyUI**, com tema próprio
- **Supabase:** o Auth cuida das contas e da sessão, e o Postgres guarda as rotas e os câmpus. Regras por linha (Row Level Security) decidem quem lê e quem muda cada dado. O SQL está em [supabase/schema.sql](supabase/schema.sql)
- **PWA:** app instalável, com service worker
- **Vitest, angular-eslint e Prettier** para testes e qualidade
- **Render**, que publica o app de novo a cada merge na `main`

## Como rodar

Precisa do [Git](https://git-scm.com) e do [Node.js](https://nodejs.org) 22.22.3 ou mais novo na linha 22, ou 24.15 ou mais novo na linha 24. Com uma versão mais velha, o Angular se recusa a rodar.

```bash
git clone https://github.com/matheusbren/rota-fixa-utfpr.git
cd rota-fixa-utfpr
npm install
npm start
```

Abra `http://localhost:4200` no navegador. O app precisa de internet, porque as contas e os dados ficam no Supabase. Não há servidor para subir na máquina.

Todos os comandos rodam na raiz do repositório:

| Comando         | O que faz                                                                 |
| --------------- | ------------------------------------------------------------------------- |
| `npm start`     | Sobe o app e recompila a cada arquivo salvo                               |
| `npm test`      | Roda os testes de unidade e fica observando os arquivos (a tecla `q` sai) |
| `npm run lint`  | Confere o código com as regras do angular-eslint                          |
| `npm run build` | Gera a versão de produção do app                                          |

## Qualidade

São 455 testes de unidade. O GitHub roda o lint, os testes e o build em cada pull request. Cada história teve uma [spec](specs/README.md) escrita antes do código.

## Equipe

- Matheus Bren ([@matheusbren](https://github.com/matheusbren))
- Guilherme Bondezan ([@guibndz](https://github.com/guibndz))
- Vinicius Liepienski de França ([@Vinicius-L-Franca](https://github.com/Vinicius-L-Franca))

O projeto foi feito para uma disciplina da UTFPR de Guarapuava. Os requisitos, a arquitetura e o protótipo estão na pasta [docs](docs).
