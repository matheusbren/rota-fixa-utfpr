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
    ],
  },
  // TODO #5: o endereço desconhecido passa a levar à busca de rotas.
  { path: '**', redirectTo: 'criar-conta' },
];
