import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  RedirectCommand,
  Router,
  RouterStateSnapshot,
  provideRouter,
} from '@angular/router';
import { Observable, firstValueFrom, of } from 'rxjs';
import { FixedRouteLookup, FixedRoutesService } from '../../../core/data/fixed-routes.service';
import { Campus } from '../../../core/models/campus';
import { FixedRoute } from '../../../core/models/fixed-route';
import { RouteDetailLookup, routeDetailResolver } from './route-detail.resolver';

// O endereço da tela da rota que a pessoa pediu, com o id dela e o aviso de quem chega pelo envio.
const ROUTE_ID = 'rota-do-centro';
const REQUESTED_URL = `/rotas/${ROUTE_ID}?publicada=1`;

const CAMPUS: Campus = { id: 'guarapuava', name: 'Guarapuava', city: 'Guarapuava' };

// Uma rota já no formato do modelo: o resolver fala com o Service, que entrega o modelo, e nunca
// com o servidor. Ela é de outra conta e está encerrada, de propósito: este resolver não confere o
// dono nem o estado, porque a tela da rota mostra qualquer rota que a pessoa pode ler.
const ROUTE: FixedRoute = {
  id: ROUTE_ID,
  driverId: 'b84d0e7a-2c91-4f5e-a6d3-1e9c7b4a2f68',
  campusId: CAMPUS.id,
  direction: 'to_campus',
  neighborhood: 'Centro',
  meetingPoint: 'Frente da Padaria Central',
  weekdays: [1, 3, 5],
  departureTime: '07:30',
  seats: 3,
  suggestedFareCents: null,
  status: 'closed',
  closedAt: '2026-12-01T18:00:00+00:00',
  createdAt: '2026-11-20T10:00:00+00:00',
};

describe('routeDetailResolver', () => {
  let router: Router;
  // A busca da rota, que o teste responde no lugar do Service.
  const findById = vi.fn<FixedRoutesService['findById']>();

  // O `FixedRoutesService` é um falso: o teste não depende do formato da URL nem do servidor (plano
  // da US11, "A tela da rota com resolver"). Ninguém entrou: a tela da rota não pede conta.
  beforeEach(() => {
    findById.mockReset();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: FixedRoutesService, useValue: { findById } }],
    });
    router = TestBed.inject(Router);
  });

  // Chama o resolver como o roteador o chama: com a rota pedida (o `:routeId` da URL) e o endereço
  // dela. Aqui o teste confere o que ele devolve; a tela é conferida no `route-detail.spec.ts`.
  function resolve(lookup: FixedRouteLookup): Promise<RouteDetailLookup | RedirectCommand> {
    findById.mockReturnValue(of(lookup));
    const route = new ActivatedRouteSnapshot();
    route.params = { routeId: ROUTE_ID };
    const state = { url: REQUESTED_URL } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => routeDetailResolver(route, state));
    return result instanceof Observable ? firstValueFrom(result) : Promise.resolve(result);
  }

  // US11, CA17: a tela da rota nasce com a rota do id da URL, seja ela de quem for e esteja ativa
  // ou encerrada.
  it('entrega a rota achada, com o campus dela, buscada pelo id da URL', async () => {
    const found: FixedRouteLookup = { status: 'found', route: ROUTE, campus: CAMPUS };

    const result = await resolve(found);

    expect(findById).toHaveBeenCalledExactlyOnceWith(ROUTE_ID);
    expect(result).toBe(found);
  });

  // US11, CA17: a falha da busca não manda a pessoa para outro lugar. Ela é entregue à tela, que
  // avisa e oferece "Tentar de novo".
  it('entrega a falha da busca à tela, sem mandar para outro endereço', async () => {
    const failed: FixedRouteLookup = { status: 'failed' };

    const result = await resolve(failed);

    expect(result).toBe(failed);
  });

  // US11, CA17: a rota que não existe (ou que a regra por linha do banco, a RLS, escondeu) abre a
  // página não encontrada, e o endereço pedido continua na barra do navegador.
  it('manda para a página não encontrada, com o endereço pedido mantido, quando a busca não acha a rota', async () => {
    const result = await resolve({ status: 'not-found' });

    expect(result).toBeInstanceOf(RedirectCommand);
    const redirect = result as RedirectCommand;
    expect(router.serializeUrl(redirect.redirectTo)).toBe('/nao-encontrada');
    expect(redirect.navigationBehaviorOptions?.browserUrl).toBe(REQUESTED_URL);
  });
});
