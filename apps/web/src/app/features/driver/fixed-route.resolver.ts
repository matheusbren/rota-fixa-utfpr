import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { FixedRoutesService } from '../../core/data/fixed-routes.service';
import { FixedRoute } from '../../core/models/fixed-route';

// Busca a rota do `:routeId` da URL antes de a tela de editar abrir, para ela já nascer com a rota
// (architecture.md §4):
// - a rota ativa de quem entrou é entregue à tela;
// - a rota que não existe (ou que a regra por linha do banco, a RLS, escondeu), a de outra conta e
//   a encerrada abrem a página não encontrada, e o endereço pedido continua na barra do navegador
//   (`browserUrl`), em vez de um formulário em branco (US11, CA12);
// - a busca que falha, sem conexão ou com erro do servidor, leva de volta a "Minhas rotas" (CA13).
// O `RedirectCommand` é o jeito de o resolver mandar o roteador para outro endereço. O `findById`
// nunca termina em erro (a falha vem como `failed`), então o resolver sempre responde: o que não
// responde deixa a navegação presa. O `authGuard` da rota mãe roda antes, então a sessão já foi
// lida quando ele pergunta quem entrou. A conferência de dono é conforto de navegação, não
// segurança: a regra de verdade é a RLS.
export const fixedRouteResolver: ResolveFn<FixedRoute> = (route, state) => {
  const fixedRoutes = inject(FixedRoutesService);
  const auth = inject(AuthService);
  const router = inject(Router);
  const notFound = new RedirectCommand(router.parseUrl('/nao-encontrada'), {
    browserUrl: state.url,
  });
  return fixedRoutes.findById(route.paramMap.get('routeId') ?? '').pipe(
    map((lookup) => {
      if (lookup.status === 'failed') {
        return new RedirectCommand(router.parseUrl('/minhas-rotas'));
      }
      if (lookup.status === 'not-found') {
        return notFound;
      }
      const mine = lookup.route.driverId === auth.currentUserId();
      return mine && lookup.route.status === 'active' ? lookup.route : notFound;
    }),
  );
};
