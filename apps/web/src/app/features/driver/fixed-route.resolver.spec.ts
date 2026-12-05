import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  RedirectCommand,
  Router,
  RouterStateSnapshot,
  provideRouter,
} from '@angular/router';
import { Observable, firstValueFrom, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { fakeSession, provideFakeSupabase } from '../../core/auth/testing/fake-supabase';
import { FixedRouteLookup, FixedRoutesService } from '../../core/data/fixed-routes.service';
import { Campus } from '../../core/models/campus';
import { FixedRoute } from '../../core/models/fixed-route';
import { fixedRouteResolver } from './fixed-route.resolver';

// Os ids de duas contas, como o Supabase Auth os cria: UUIDs (architecture.md §5.1). A conta A é a
// que entrou; a conta B é outra pessoa.
const ACCOUNT_A = '3f6c1a52-8e4b-4d27-9c1e-5a7b2d9e0f13';
const ACCOUNT_B = 'b84d0e7a-2c91-4f5e-a6d3-1e9c7b4a2f68';

// O endereço de editar que a pessoa pediu, com o id da rota.
const ROUTE_ID = 'rota-do-centro';
const REQUESTED_URL = `/minhas-rotas/${ROUTE_ID}/editar`;

const CAMPUS: Campus = { id: 'guarapuava', name: 'Guarapuava', city: 'Guarapuava' };

// Uma rota ativa da conta A, já no formato do modelo: o resolver fala com o Service, que entrega o
// modelo, e nunca com o servidor. O teste troca só o que importa para ele (o dono, o estado).
function fixedRoute(overrides: Partial<FixedRoute> = {}): FixedRoute {
  return {
    id: ROUTE_ID,
    driverId: ACCOUNT_A,
    campusId: CAMPUS.id,
    direction: 'to_campus',
    neighborhood: 'Centro',
    meetingPoint: 'Frente da Padaria Central',
    weekdays: [1, 3, 5],
    departureTime: '07:30',
    seats: 3,
    suggestedFareCents: null,
    status: 'active',
    closedAt: null,
    createdAt: '2026-11-20T10:00:00+00:00',
    ...overrides,
  };
}

describe('fixedRouteResolver', () => {
  let router: Router;
  // A busca da rota, que o teste responde no lugar do Service.
  const findById = vi.fn<FixedRoutesService['findById']>();

  // O `FixedRoutesService` é um falso: o teste não depende do formato da URL nem do servidor (plano
  // da US11, "O resolver"). Quem entrou é a conta A. No app, o `authGuard` da rota mãe roda antes do
  // resolver e espera a sessão guardada ser lida; aqui, quem espera é o próprio teste.
  beforeEach(async () => {
    findById.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideFakeSupabase({ session: fakeSession(ACCOUNT_A) }),
        { provide: FixedRoutesService, useValue: { findById } },
      ],
    });
    router = TestBed.inject(Router);
    await TestBed.inject(AuthService).whenReady();
  });

  // Chama o resolver como o roteador o chama: com a rota pedida (o `:routeId` da URL) e o endereço
  // dela. Nenhuma rota do app usa o resolver ainda (quem o liga é a rota de editar), então o teste
  // confere o que ele devolve, e não a tela.
  function resolve(lookup: FixedRouteLookup): Promise<FixedRoute | RedirectCommand> {
    findById.mockReturnValue(of(lookup));
    const route = new ActivatedRouteSnapshot();
    route.params = { routeId: ROUTE_ID };
    const state = { url: REQUESTED_URL } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => fixedRouteResolver(route, state));
    return result instanceof Observable ? firstValueFrom(result) : Promise.resolve(result);
  }

  // Para onde o resolver manda, e o endereço que fica na barra do navegador (quando ele o escolhe).
  function redirectOf(result: FixedRoute | RedirectCommand): {
    to: string;
    browserUrl: unknown;
  } {
    expect(result).toBeInstanceOf(RedirectCommand);
    const redirect = result as RedirectCommand;
    return {
      to: router.serializeUrl(redirect.redirectTo),
      browserUrl: redirect.navigationBehaviorOptions?.browserUrl,
    };
  }

  // US11, CA5: a tela de editar abre com a rota do id da URL.
  it('entrega a rota quando ela é ativa e de quem entrou, buscada pelo id da URL', async () => {
    const route = fixedRoute();

    const result = await resolve({ status: 'found', route, campus: CAMPUS });

    expect(findById).toHaveBeenCalledExactlyOnceWith(ROUTE_ID);
    expect(result).toBe(route);
  });

  // US11, CA12: a rota que não existe, que não é de quem entrou ou que já foi encerrada abre a
  // página não encontrada, e o endereço pedido continua na barra do navegador.
  it.each<[string, FixedRouteLookup]>([
    ['a busca não acha a rota (ela não existe, ou a RLS a escondeu)', { status: 'not-found' }],
    [
      'a rota é de outra conta',
      { status: 'found', route: fixedRoute({ driverId: ACCOUNT_B }), campus: CAMPUS },
    ],
    [
      'a rota é de quem entrou, mas já foi encerrada',
      {
        status: 'found',
        route: fixedRoute({ status: 'closed', closedAt: '2026-12-01T18:00:00+00:00' }),
        campus: CAMPUS,
      },
    ],
  ])(
    'manda para a página não encontrada, com o endereço pedido mantido, quando %s',
    async (_, lookup) => {
      const result = await resolve(lookup);

      expect(redirectOf(result)).toEqual({ to: '/nao-encontrada', browserUrl: REQUESTED_URL });
    },
  );

  // US11, CA13: sem a rota não há o que editar. A pessoa volta para a lista, e a barra mostra o
  // endereço da lista.
  it('manda para "Minhas rotas" quando a busca falha', async () => {
    const result = await resolve({ status: 'failed' });

    expect(redirectOf(result)).toEqual({ to: '/minhas-rotas', browserUrl: undefined });
  });
});
