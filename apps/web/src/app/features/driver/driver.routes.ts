import { Routes } from '@angular/router';
import { fixedRouteResolver } from './fixed-route.resolver';
import { MyRoutes } from './my-routes/my-routes';
import { RouteForm } from './route-form/route-form';

// Filhas de `/minhas-rotas` (app.routes.ts): a lista das rotas ativas, o formulário da rota nova e
// o mesmo formulário para editar uma rota. As três pedem conta pelo `authGuard` da rota mãe, que
// roda antes do resolver. Na de editar, o `fixedRouteResolver` busca a rota do `:routeId` antes de
// a tela abrir e a entrega ao formulário como o `input()` `route`, o mesmo nome da chave do
// `resolve` (architecture.md §4; US11, CA5 e CA12).
export const driverRoutes: Routes = [
  { path: '', component: MyRoutes },
  { path: 'nova', component: RouteForm },
  { path: ':routeId/editar', component: RouteForm, resolve: { route: fixedRouteResolver } },
];
