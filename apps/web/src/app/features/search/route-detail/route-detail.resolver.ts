import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { FixedRouteLookup, FixedRoutesService } from '../../../core/data/fixed-routes.service';

// O que a tela da rota recebe: a rota achada, com o campus dela, ou a falha da busca. O "não
// achei" não chega à tela, porque o resolver o troca pela página não encontrada.
export type RouteDetailLookup = Exclude<FixedRouteLookup, { status: 'not-found' }>;

// Busca a rota do `:routeId` da URL antes de a tela da rota abrir, para ela já nascer com os dados
// (architecture.md §4; US11, CA17):
// - a rota achada é entregue à tela, com o campus dela;
// - a rota que não existe (ou que a regra por linha do banco, a RLS, escondeu de quem não é o dono
//   ou não entrou) abre a página não encontrada, e o endereço pedido continua na barra do navegador
//   (`browserUrl`);
// - a busca que falha, sem conexão ou com erro do servidor, também é entregue à tela, que avisa e
//   oferece "Tentar de novo".
// Ele não reaproveita o `fixedRouteResolver`, da tela de editar: aquele confere o dono e o estado
// da rota e manda a falha para "Minhas rotas"; a tela da rota mostra qualquer rota que a pessoa
// pode ler. O `findById` nunca termina em erro (a falha vem como `failed`), então o resolver sempre
// responde: o que não responde deixa a navegação presa.
export const routeDetailResolver: ResolveFn<RouteDetailLookup> = (route, state) => {
  const fixedRoutes = inject(FixedRoutesService);
  const router = inject(Router);
  return fixedRoutes
    .findById(route.paramMap.get('routeId') ?? '')
    .pipe(
      map((lookup) =>
        lookup.status === 'not-found'
          ? new RedirectCommand(router.parseUrl('/nao-encontrada'), { browserUrl: state.url })
          : lookup,
      ),
    );
};
