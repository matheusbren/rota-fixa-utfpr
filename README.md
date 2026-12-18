# Rota Fixa UTFPR

[![Testes](https://github.com/matheusbren/rota-fixa-utfpr/actions/workflows/testes.yml/badge.svg?branch=develop)](https://github.com/matheusbren/rota-fixa-utfpr/actions/workflows/testes.yml)

Plataforma de caronas para a comunidade da UTFPR que trata o trajeto casa ↔
campus como um **compromisso recorrente**, e não como um pedido avulso. O
motorista publica uma vez a rota que faz toda semana — origem, destino, dias e
horário — e o passageiro assina essa rota, garantindo a vaga em todas as viagens
dela. Quem não vai em um dia específico libera a vaga, que fica disponível para
outra pessoa naquela viagem apenas.

Recorte da equipe sobre o tema do semestre (gestão de caronas na UTFPR):
**recorrência, reaproveitamento de vaga e consequência para o combinado furado**.

## Autores

- Matheus Bren — [@matheusbren](https://github.com/matheusbren)
- Guilherme Bondezan — [@guibndz](https://github.com/guibndz)
- Vinicius Liepienski de França — [@Vinicius-L-Franca](https://github.com/Vinicius-L-Franca)

## Documentação Técnica

- [PRD](docs/prd.md) · [Architecture/SSD](docs/architecture.md) · [Checklist](docs/checklist.md)
- **Modelo de dados:** o diagrama ER mora só no [docs/architecture.md, seção 5.2](docs/architecture.md#-52-diagrama-er-mermaid)
- **Quadro Kanban:** [GitHub Projects](https://github.com/users/matheusbren/projects/1)
- **Protótipo (Figma):** [arquivo com design system, protótipo e mapa de componentes](https://www.figma.com/design/7LUuKjXUh2FhHPhXC0XAvY/Rota-Fixa-UTFPR) · navegar no [celular](https://www.figma.com/proto/7LUuKjXUh2FhHPhXC0XAvY/Rota-Fixa-UTFPR?page-id=2%3A71&node-id=2-376&starting-point-node-id=2%3A376&scaling=scale-down) ou no [desktop](https://www.figma.com/proto/7LUuKjXUh2FhHPhXC0XAvY/Rota-Fixa-UTFPR?page-id=2%3A71&node-id=2-1555&starting-point-node-id=2%3A1555&scaling=scale-down)

## Stack

- **Frontend:** Angular (standalone e Signals)
- **Framework CSS:** Tailwind CSS + DaisyUI, com tema próprio a partir do [docs/design-tokens.md](docs/design-tokens.md)
- **Fontes e ícones:** Overpass e Material Symbols Rounded (Google Fonts)
- **Dados:** Supabase. O Auth guarda as contas e a sessão, e as rotas e os câmpus ficam em tabelas do Postgres, protegidas por regras por linha (Row Level Security). O SQL das tabelas e das regras está em [supabase/schema.sql](supabase/schema.sql)
- **Testes e qualidade:** Vitest, angular-eslint e Prettier

As linhas de versão que a equipe segue estão no [docs/architecture.md](docs/architecture.md); a versão exata instalada fica no `package.json`, que nasce na Atividade 07.

## Em produção

O app está no ar em **<https://rota-fixa-utfpr.onrender.com>**. No celular, ele pode ser instalado
pelo menu do navegador e abre como aplicativo. O Render faz o build e publica de novo a cada merge
na `main`, e a versão entregue na Entrega 3 é a tag
[`v1.0.0`](https://github.com/matheusbren/rota-fixa-utfpr/tree/v1.0.0).

## Instruções de Execução

Precisa do [Git](https://git-scm.com) e do [Node.js](https://nodejs.org) 22.22.3 ou mais
novo na linha 22, ou 24.15 ou mais novo na linha 24 (o npm vem junto). Com uma versão mais
velha, o Angular se recusa a rodar.

```bash
git clone https://github.com/matheusbren/rota-fixa-utfpr.git
cd rota-fixa-utfpr
git switch develop
npm install
```

O `npm install` roda uma vez, na raiz, e instala também o app em `apps/web`: o repositório
é um workspace do npm.

Depois, num terminal, na raiz do repositório:

| Comando     | O que faz                                                                        |
| ----------- | -------------------------------------------------------------------------------- |
| `npm start` | Compila o app e serve em `http://localhost:4200`; recompila a cada arquivo salvo |

O app precisa de internet: as contas e os dados ficam no Supabase, e não há servidor de dados
para subir na máquina.

Abra `http://localhost:4200` no navegador. Quem ainda não entrou chega na tela de entrar, e o
menu tem "Entrar" e "Criar conta". Depois de entrar, o menu leva a "Minhas rotas", a "Publicar
uma rota fixa" e ao "Sair", e quem publica é a conta que entrou.

Para conferir o código, num segundo terminal, também na raiz:

| Comando         | O que faz                                                                 |
| --------------- | ------------------------------------------------------------------------- |
| `npm test`      | Roda os testes de unidade (Vitest) e fica observando os arquivos; `q` sai |
| `npm run lint`  | Confere o código com as regras do angular-eslint                          |
| `npm run build` | Gera a versão de produção do app (a publicação é da Entrega 3)            |

## Telas da Aplicação

As telas das duas histórias desta fase, a US01 (criar conta) e a US04 (publicar uma rota
fixa), no celular e no desktop. No celular, o menu fica numa gaveta que abre no ☰; no
desktop, ele fica sempre aberto ao lado.

| Tela                                                                       | Celular                                                                                                                               | Desktop                                                                                                                    |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Criar conta (US01)                                                         | <img src="docs/telas/celular-1-criar-conta.png" alt="Criar conta no celular" width="200">                                             | <img src="docs/telas/desktop-1-criar-conta.png" alt="Criar conta no desktop" width="480">                                  |
| Publicar uma rota fixa (US04), no celular com os avisos dos campos errados | <img src="docs/telas/celular-2-publicar-rota-erros.png" alt="Formulário de publicar rota no celular, com avisos de erro" width="200"> | <img src="docs/telas/desktop-2-publicar-rota.png" alt="Formulário de publicar rota no desktop" width="480">                |
| A rota publicada (US04), com as próximas viagens                           | <img src="docs/telas/celular-3-rota-publicada.png" alt="Tela da rota publicada no celular" width="200">                               | <img src="docs/telas/desktop-3-rota.png" alt="Tela da rota no desktop, com as viagens das próximas 4 semanas" width="480"> |
| Minhas rotas (US04)                                                        | <img src="docs/telas/celular-4-minhas-rotas.png" alt="Minhas rotas no celular" width="200">                                           | <img src="docs/telas/desktop-4-minhas-rotas.png" alt="Minhas rotas no desktop" width="480">                                |
