import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guards';
import { SIGNED_IN_HOME } from './core/auth/signed-in-home';
import { AppShell } from './core/layout/app-shell/app-shell';

export const routes: Routes = [
  // A raiz leva à tela de quem entrou (`SIGNED_IN_HOME`). Quem não entrou passa antes pela tela de
  // entrar (`authGuard`).
  { path: '', pathMatch: 'full', redirectTo: SIGNED_IN_HOME },
  {
    path: '',
    component: AppShell,
    // `minhas-rotas` e `rotas` vêm antes do caminho vazio: para saber se uma URL cabe no caminho
    // vazio, o roteador baixa as rotas de auth, e quem abre essas telas não precisa delas.
    children: [
      // As telas de "Minhas rotas" pedem conta (architecture.md §4). O `authGuard` roda ao entrar em
      // `/minhas-rotas` vindo de outra tela, seja na lista ou numa filha; a troca entre as filhas não
      // o roda de novo. Quem perde a sessão com uma delas aberta é levado a `/entrar` pela casca
      // (`AppShell`), que reconhece a tela que pede conta por este `canActivate`.
      {
        path: 'minhas-rotas',
        canActivate: [authGuard],
        loadChildren: () => import('./features/driver/driver.routes').then((m) => m.driverRoutes),
      },
      {
        path: 'rotas',
        loadChildren: () => import('./features/search/search.routes').then((m) => m.searchRoutes),
      },
      {
        path: '',
        loadChildren: () => import('./features/auth/auth.routes').then((m) => m.authRoutes),
      },
      // A página não encontrada, dentro da casca, com o menu (architecture.md §4). As duas rotas vêm
      // por último: o `**` serve para qualquer endereço, e só pode pegar o que nenhuma outra rota
      // reconheceu; nele, o endereço digitado continua na barra do navegador.
      // `nao-encontrada` abre a mesma página que o `**`: ela existe para dar nome ao destino dos
      // resolvers. O `fixedRouteResolver` manda para ela a rota que não existe, não é de quem entrou
      // ou foi encerrada; o `routeDetailResolver`, a rota que não existe ou que a pessoa não pode
      // ler. Os dois mantêm na barra o endereço pedido.
      {
        path: 'nao-encontrada',
        loadComponent: () => import('./core/layout/not-found/not-found').then((m) => m.NotFound),
      },
      {
        path: '**',
        loadComponent: () => import('./core/layout/not-found/not-found').then((m) => m.NotFound),
      },
    ],
  },
];
