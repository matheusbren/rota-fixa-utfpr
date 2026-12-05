import { Routes } from '@angular/router';
import { RouteDetail } from './route-detail/route-detail';
import { routeDetailResolver } from './route-detail/route-detail.resolver';

// Filhas de `/rotas` (app.routes.ts). O `routeDetailResolver` busca a rota do `:routeId` antes de a
// tela abrir e entrega o resultado como o `input()` `lookup`, o mesmo nome da chave do `resolve`
// (architecture.md §4; US11, CA17). A rota não pede conta: quem não entrou não lê rota nenhuma (a
// regra por linha do banco esconde todas), e o resolver abre a página não encontrada.
// O `runGuardsAndResolvers: 'always'` faz o resolver rodar de novo quando a tela refaz a navegação
// para o mesmo endereço: é assim que o "Tentar de novo" busca outra vez. Sem ele, o resolver só
// rodaria de novo se o id da URL mudasse.
export const searchRoutes: Routes = [
  {
    path: ':routeId',
    component: RouteDetail,
    resolve: { lookup: routeDetailResolver },
    runGuardsAndResolvers: 'always',
  },
];
