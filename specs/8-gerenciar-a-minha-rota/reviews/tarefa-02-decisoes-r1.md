# Decisões — Tarefa 2, rodada 1

Os dois pareceres vieram **APROVADO**, sem apontamento bloqueante. Não há o que aceitar ou
recusar: a tarefa não volta para a rodada 2.

A tarefa estava no plano com o Guilherme. Em 04/12/2026 ela passou para o Matheus, porque a
Tarefa 4 depende do resolver e ficaria parada até a entrega dele. O Guilherme ficou com a
Tarefa 3.

Os dois revisores não rodaram os testes, a pedido do orquestrador: a Tarefa 4 já estava sendo
implementada na mesma pasta, e o resultado não seria o da Tarefa 2. Eles leram os sete
arquivos na versão do índice do git. O orquestrador rodou `npm test` (27 arquivos, 294 testes)
e `npm run lint` antes de a Tarefa 4 começar, e o implementador rodou o `npm run build`
(abertura de 610,80 kB; a página não encontrada virou um pedaço de 780 bytes, carregado sob
demanda). No navegador, sem conta, `/abc` e `/minhas-rotas/abc/xyz` abrem a página dentro da
casca, com o endereço mantido.

A spec continuava em `rascunho` (a pendência está em `tarefa-01-decisoes-r1.md`): o commit
desta tarefa também só é enviado depois do commit de aprovação do Matheus.

O revisor de conformidade deixou três sugestões, e o de código, três sugestões e quatro
observações. Nenhuma foi promovida a apontamento. Os destinos abaixo foram decididos pelo
orquestrador em 04/12/2026, com a permissão que o Matheus deu no mesmo dia ("voce tem permissao
pra continuar da onde paramos e fazer tudo"). Ele recebe a lista no relato da tarefa e pode
mudar qualquer destino.

| Sugestão ou observação (resumo)                                                                                                                                                                     | Parecer                                         | Destino decidido                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nenhum teste toca em "Voltar ao início": a prova do destino é a soma de dois testes (o link aponta para a raiz; a raiz sem sessão leva a `/entrar`), e a raiz com sessão ativa não tem teste direto | conformidade (sugestão 1)                       | **Tarefa 6**: um toque no botão no `app.spec.ts`, sem e com sessão                                                                                   |
| Na rota de editar, depois do `RedirectCommand` com `browserUrl`, o `router.url` vale `/nao-encontrada`; o endereço pedido só está no `Location`                                                     | conformidade (sugestão 2) e código (observação) | **Tarefa 4**: o teste do "endereço mantido" lê o `Location.path()`. Avisado ao implementador da Tarefa 4 no mesmo dia                                |
| A §3 do `architecture.md` não lista o `not-found` em `core/layout/`                                                                                                                                 | conformidade (sugestão 3) e código (observação) | **Tarefa 6**, que já mexe na §3                                                                                                                      |
| A rota `nao-encontrada` vem depois do caminho vazio, então quem cai nela pelo resolver baixa o pedaço das telas de entrar e criar conta sem precisar                                                | código (sugestão 1)                             | Fica como o plano pediu. Candidata a Issue de manutenção no fechamento: é um pedaço a mais na rede, e nada quebra                                    |
| A rota `nao-encontrada` não muda nada que um teste veja (o `**` abriria o mesmo componente); o comentário pode dizer que ela existe para dar nome ao destino do resolver                            | código (sugestão 2)                             | **Tarefa 6**: acertar o comentário do `app.routes.ts`                                                                                                |
| O teste do resolver cria o `ActivatedRouteSnapshot` com `new`, um construtor interno do Angular                                                                                                     | código (sugestão 3)                             | Candidata a Issue de manutenção no fechamento, junto das funções de apoio dos testes (#33). A Tarefa 4 passa pelo resolver numa navegação de verdade |
| Ao recarregar ou voltar para a entrada do histórico, a página não encontrada reabre sem o resolver buscar a rota de novo                                                                            | código (observação)                             | Conferir à mão na conferência no navegador do fechamento, com a conta do Matheus                                                                     |
| Vindo da lista, o resultado `failed` manda para `/minhas-rotas`, que já é o endereço atual: a pessoa não vê mudança, e quem diz a causa é a faixa da Tarefa 3                                       | código (observação)                             | Conferir no navegador depois que a Tarefa 3 chegar. Se a faixa não aparecer nesse caminho, vira apontamento para a Tarefa 6                          |
| A §4 do `architecture.md` diz que "dono da rota" é um guard da feature `driver`; no código a conferência de dono está no resolver, e não há guard                                                   | código (observação)                             | **Tarefa 6**: o texto da §4 passa a dizer que a conferência mora no resolver                                                                         |
