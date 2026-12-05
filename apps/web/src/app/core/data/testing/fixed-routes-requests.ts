import { HttpRequest } from '@angular/common/http';
import { HttpTestingController, TestRequest } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { FixedRouteDirection, FixedRouteStatus } from '../../models/fixed-route';

// Apoio dos testes que fazem o papel do servidor de dados: a API do Supabase (PostgREST), que
// entrega cada tabela em `<apiUrl>/<tabela>` e recebe o filtro na URL, com o operador antes do
// valor (`status=eq.active` é "status igual a active"). Os testes do Service e das telas acham as
// requisições por aqui, para o formato da URL morar num lugar só.

// A tabela das rotas e a dos câmpus.
export const FIXED_ROUTES_URL = `${environment.apiUrl}/fixed_routes`;
export const CAMPUSES_URL = `${environment.apiUrl}/campuses`;

// Uma rota como o servidor a devolve: a linha da tabela `fixed_routes`, com as colunas em
// snake_case (architecture.md §5.1). As 13 colunas estão escritas de novo aqui de propósito, e não
// importadas do `fixed-routes.service.ts`: o teste faz o papel do servidor, e uma coluna com o nome
// errado no Service passaria sem ninguém ver se o teste usasse o formato dele.
export interface FixedRouteRow {
  id: string;
  driver_id: string;
  campus_id: string;
  direction: FixedRouteDirection;
  neighborhood: string;
  meeting_point: string;
  weekdays: number[];
  // A coluna é `time`: o Postgres devolve a hora com os segundos, como "07:30:00".
  departure_time: string;
  seats: number;
  suggested_fare_cents: number | null;
  status: FixedRouteStatus;
  closed_at: string | null;
  created_at: string;
}

// Uma rota ativa de ida, do Centro para Guarapuava, segunda, quarta e sexta às 07:30, com 3
// vagas. O teste troca só o que importa para ele, como o id e o motorista.
export function fixedRouteRow(overrides: Partial<FixedRouteRow> = {}): FixedRouteRow {
  return {
    id: 'rota-do-centro',
    driver_id: '3f6c1a52-8e4b-4d27-9c1e-5a7b2d9e0f13',
    campus_id: 'guarapuava',
    direction: 'to_campus',
    neighborhood: 'Centro',
    meeting_point: 'Frente da Padaria Central',
    weekdays: [1, 3, 5],
    departure_time: '07:30:00',
    seats: 3,
    suggested_fare_cents: null,
    status: 'active',
    closed_at: null,
    created_at: '2026-11-20T10:00:00+00:00',
    ...overrides,
  };
}

// A busca de uma rota pelo id.
export function isRouteById(id: string): (request: HttpRequest<unknown>) => boolean {
  return (request) =>
    request.method === 'GET' &&
    request.url === FIXED_ROUTES_URL &&
    request.params.get('id') === `eq.${id}`;
}

// A busca das rotas ativas de uma conta, conferida pelo nome de cada parâmetro, e não pela URL
// inteira, que muda com a ordem deles.
export function isActiveRoutesSearchOf(
  driverId: string,
): (request: HttpRequest<unknown>) => boolean {
  return (request) =>
    request.method === 'GET' &&
    request.url === FIXED_ROUTES_URL &&
    request.params.get('driver_id') === `eq.${driverId}` &&
    request.params.get('status') === 'eq.active';
}

// Qualquer busca de rotas, de qualquer conta ou de conta nenhuma.
export function isFixedRoutesSearch(request: HttpRequest<unknown>): boolean {
  return request.method === 'GET' && request.url === FIXED_ROUTES_URL;
}

// A gravação de uma rota editada: o `PUT` na linha do id (`id=eq.<id>`).
export function isRouteUpdateOf(id: string): (request: HttpRequest<unknown>) => boolean {
  return (request) =>
    request.method === 'PUT' &&
    request.url === FIXED_ROUTES_URL &&
    request.params.get('id') === `eq.${id}`;
}

// O encerramento de uma rota: o `PATCH` na linha do id (`id=eq.<id>`).
export function isRouteCloseOf(id: string): (request: HttpRequest<unknown>) => boolean {
  return (request) =>
    request.method === 'PATCH' &&
    request.url === FIXED_ROUTES_URL &&
    request.params.get('id') === `eq.${id}`;
}

// A exclusão de uma rota: o `DELETE` na linha do id (`id=eq.<id>`).
export function isRouteRemovalOf(id: string): (request: HttpRequest<unknown>) => boolean {
  return (request) =>
    request.method === 'DELETE' &&
    request.url === FIXED_ROUTES_URL &&
    request.params.get('id') === `eq.${id}`;
}

// A busca dos câmpus.
export function isCampusesList(request: HttpRequest<unknown>): boolean {
  return request.method === 'GET' && request.url === CAMPUSES_URL;
}

// Espera uma requisição sair e a entrega ao teste, para ele responder. É para a requisição que
// segura uma navegação, como a do resolver da tela de editar: ali o teste não pode esperar o app
// parar (`whenStable`), porque o app só para quando a navegação termina, e ela espera esta
// resposta. O `setTimeout` só dá a vez ao app, até a requisição sair; se ela não sair, o
// `expectOne` acusa a falta. Duas requisições iguais de uma vez também são erro: o teste
// responderia a uma, e a outra sumiria sem ninguém ver.
export async function whenRequested(
  httpTesting: HttpTestingController,
  match: (request: HttpRequest<unknown>) => boolean,
): Promise<TestRequest> {
  for (let turn = 0; turn < 20; turn += 1) {
    const requests = httpTesting.match(match);
    if (requests.length > 1) {
      throw new Error(`Esperava uma requisição só, e saíram ${requests.length}.`);
    }
    if (requests.length === 1) {
      return requests[0];
    }
    await new Promise((resolve) => setTimeout(resolve));
  }
  return httpTesting.expectOne(match);
}
