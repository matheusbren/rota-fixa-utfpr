import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Campus } from '../models/campus';
import { FixedRoute } from '../models/fixed-route';
import {
  ActiveFixedRoutesLookup,
  FixedRouteClosing,
  FixedRouteLookup,
  FixedRoutePublication,
  FixedRouteRemoval,
  FixedRouteUpdate,
  FixedRoutesService,
  NewFixedRoute,
} from './fixed-routes.service';
import {
  FIXED_ROUTES_URL,
  FixedRouteRow,
  isActiveRoutesSearchOf,
  isCampusesList,
  isRouteById,
  isRouteCloseOf,
  isRouteRemovalOf,
  isRouteUpdateOf,
} from './testing/fixed-routes-requests';

// O pedido de um registro só ao PostgREST: um objeto, em vez de uma lista com um item.
const SINGLE_OBJECT = 'application/vnd.pgrst.object+json';

// A busca das rotas ativas do motorista que quem chama entrega.
const isActiveRoutesSearch = isActiveRoutesSearchOf('motorista-42');

// Dois câmpus como o servidor os devolve: as colunas têm os mesmos nomes do modelo.
const GUARAPUAVA: Campus = { id: 'guarapuava', name: 'Guarapuava', city: 'Guarapuava' };
const CURITIBA: Campus = { id: 'curitiba', name: 'Curitiba', city: 'Curitiba' };

// A rota como quem chama a entrega: o que a pessoa informou, com os espaços das pontas que ela
// digitou no bairro e no ponto de encontro, mais o motorista.
const NEW_ROUTE: NewFixedRoute = {
  driverId: 'motorista-42',
  campusId: 'guarapuava',
  direction: 'from_campus',
  neighborhood: '  Centro ',
  meetingPoint: ' Frente da Padaria Central  ',
  weekdays: [1, 3, 5],
  departureTime: '07:30',
  seats: 3,
};

// A rota como ela é gravada: as colunas da tabela, em snake_case, com o que a pessoa informou,
// sem os espaços das pontas, mais o motorista. O resto fica de fora: o id, o `status`, o
// `closed_at` e o `created_at` é o banco que preenche, e o rateio fica vazio.
const NEW_ROW = {
  driver_id: 'motorista-42',
  campus_id: 'guarapuava',
  direction: 'from_campus',
  neighborhood: 'Centro',
  meeting_point: 'Frente da Padaria Central',
  weekdays: [1, 3, 5],
  departure_time: '07:30',
  seats: 3,
};

// A linha gravada, como o banco a devolve: com o id que ele inventou, o que ele preencheu sozinho
// e a hora com os segundos, que é como a coluna `time` volta.
const CREATED_ROW: FixedRouteRow = {
  id: 'rota-nova',
  driver_id: 'motorista-42',
  campus_id: 'guarapuava',
  direction: 'from_campus',
  neighborhood: 'Centro',
  meeting_point: 'Frente da Padaria Central',
  weekdays: [1, 3, 5],
  departure_time: '07:30:00',
  seats: 3,
  suggested_fare_cents: null,
  status: 'active',
  closed_at: null,
  created_at: '2026-11-25T10:00:00+00:00',
};

// A mesma rota como o Service a entrega: o modelo, em camelCase, com a hora sem os segundos
// (architecture.md §5.1).
const CREATED_ROUTE: FixedRoute = {
  id: 'rota-nova',
  driverId: 'motorista-42',
  campusId: 'guarapuava',
  direction: 'from_campus',
  neighborhood: 'Centro',
  meetingPoint: 'Frente da Padaria Central',
  weekdays: [1, 3, 5],
  departureTime: '07:30',
  seats: 3,
  suggestedFareCents: null,
  status: 'active',
  closedAt: null,
  createdAt: '2026-11-25T10:00:00+00:00',
};

// A rota editada, como a tela de editar a entrega: o modelo inteiro (US11, CA6). Os campos do
// formulário vêm com os valores novos, com os espaços das pontas que a pessoa digitou; o id, o
// motorista, o rateio, o estado, o encerramento e a criação voltam como vieram do banco.
const EDITED_ROUTE: FixedRoute = {
  id: 'rota-editada',
  driverId: 'motorista-42',
  campusId: 'curitiba',
  direction: 'to_campus',
  neighborhood: '  Batel ',
  meetingPoint: ' Praça do Batel  ',
  weekdays: [2, 4],
  departureTime: '18:10',
  seats: 1,
  suggestedFareCents: 1250,
  status: 'active',
  closedAt: null,
  createdAt: '2026-11-18T09:00:00+00:00',
};

// A rota editada como ela é gravada: a linha inteira, com as 13 colunas da tabela, porque o `PUT`
// troca a linha toda. O bairro e o ponto de encontro vão sem os espaços das pontas.
const EDITED_ROW: FixedRouteRow = {
  id: 'rota-editada',
  driver_id: 'motorista-42',
  campus_id: 'curitiba',
  direction: 'to_campus',
  neighborhood: 'Batel',
  meeting_point: 'Praça do Batel',
  weekdays: [2, 4],
  departure_time: '18:10',
  seats: 1,
  suggested_fare_cents: 1250,
  status: 'active',
  closed_at: null,
  created_at: '2026-11-18T09:00:00+00:00',
};

// As 13 colunas de `fixed_routes` (plano da US11, "Colunas do banco x campos do modelo"). O `PUT`
// que não manda todas é recusado pelo PostgREST.
const FIXED_ROUTE_COLUMNS = [
  'campus_id',
  'closed_at',
  'created_at',
  'departure_time',
  'direction',
  'driver_id',
  'id',
  'meeting_point',
  'neighborhood',
  'seats',
  'status',
  'suggested_fare_cents',
  'weekdays',
];

// A linha gravada, como o banco a devolve, com a hora com os segundos, e a mesma rota como o
// Service a entrega.
const SAVED_ROW: FixedRouteRow = { ...EDITED_ROW, departure_time: '18:10:00' };
const SAVED_ROUTE: FixedRoute = {
  ...EDITED_ROUTE,
  neighborhood: 'Batel',
  meetingPoint: 'Praça do Batel',
};

// A gravação da rota editada: o `PUT` na linha do id dela.
const isEditedRouteUpdate = isRouteUpdateOf('rota-editada');

// O encerramento e a exclusão da mesma rota (US11, CA9 e CA10): o `PATCH` e o `DELETE` na linha do
// id dela. O Service só recebe o id.
const isEditedRouteClose = isRouteCloseOf('rota-editada');
const isEditedRouteRemoval = isRouteRemovalOf('rota-editada');

// O instante do toque em "Sim, encerrar", com o relógio do teste parado, e como ele vai para a
// coluna `closed_at`: em ISO 8601.
const CLOSING_INSTANT = new Date('2026-12-05T18:30:15.000Z');
const CLOSED_AT = '2026-12-05T18:30:15.000Z';

// A linha encerrada, como o banco a devolve: com o estado e a data novos.
const CLOSED_ROW: FixedRouteRow = {
  ...SAVED_ROW,
  status: 'closed',
  closed_at: '2026-12-05T18:30:15+00:00',
};

// Uma rota ativa do mesmo motorista, já gravada, nos dias e no horário que o teste escolhe: a
// linha como o banco a devolve...
function activeRow(id: string, weekdays: number[], departureTime: string): FixedRouteRow {
  return {
    id,
    driver_id: 'motorista-42',
    campus_id: 'guarapuava',
    direction: 'to_campus',
    neighborhood: 'Santa Cruz',
    meeting_point: 'Praça da Catedral',
    weekdays,
    departure_time: `${departureTime}:00`,
    seats: 2,
    suggested_fare_cents: null,
    status: 'active',
    closed_at: null,
    created_at: '2026-11-20T10:00:00+00:00',
  };
}

// ... e a mesma rota como o Service a entrega.
function activeRoute(id: string, weekdays: number[], departureTime: string): FixedRoute {
  return {
    id,
    driverId: 'motorista-42',
    campusId: 'guarapuava',
    direction: 'to_campus',
    neighborhood: 'Santa Cruz',
    meetingPoint: 'Praça da Catedral',
    weekdays,
    departureTime,
    seats: 2,
    suggestedFareCents: null,
    status: 'active',
    closedAt: null,
    createdAt: '2026-11-20T10:00:00+00:00',
  };
}

// As duas formas de a requisição falhar: sem conexão (o navegador nem recebe resposta) ou com erro
// do servidor.
const FAILURES: [string, (request: TestRequest) => void][] = [
  ['sem conexão', (request) => request.error(new ProgressEvent('error'))],
  [
    'com erro do servidor',
    (request) => request.flush(null, { status: 500, statusText: 'Internal Server Error' }),
  ],
];

describe('FixedRoutesService', () => {
  let fixedRoutes: FixedRoutesService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixedRoutes = TestBed.inject(FixedRoutesService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  // Nenhuma requisição pode sobrar sem ter sido conferida pelo teste.
  afterEach(() => httpTesting.verify());

  // Publica a rota nova e guarda o que a publicação devolve.
  function publish(): { result: () => FixedRoutePublication | undefined; failure: () => unknown } {
    let publication: FixedRoutePublication | undefined;
    let failure: unknown;
    fixedRoutes.publish(NEW_ROUTE).subscribe({
      next: (result) => (publication = result),
      error: (reason: unknown) => (failure = reason),
    });
    return { result: () => publication, failure: () => failure };
  }

  // O teste faz o papel do servidor: responde à busca das rotas ativas do motorista.
  function answerActiveRoutes(rows: FixedRouteRow[]): void {
    httpTesting.expectOne(isActiveRoutesSearch).flush(rows);
  }

  // US11, CA1. As rotas ativas do motorista são as que "Minhas rotas" mostra (US04, CA16) e as que
  // a publicação confere antes de gravar (US04, CA12). Quem filtra é o servidor: cada filtro vai na
  // URL, com o operador `eq.` antes do valor. A ordem é pedida, porque o Postgres não garante
  // nenhuma: a rota mais antiga vem primeiro.
  it('busca as rotas ativas do motorista entregue, todas as colunas, da mais antiga para a mais nova', () => {
    let found: FixedRoute[] | undefined;
    fixedRoutes.findActiveByDriver('motorista-42').subscribe((result) => (found = result));

    const request = httpTesting.expectOne(
      (candidate) => candidate.method === 'GET' && candidate.url === FIXED_ROUTES_URL,
    );
    const { params } = request.request;
    expect(params.keys().sort()).toEqual(['driver_id', 'order', 'select', 'status']);
    expect(params.get('driver_id')).toBe('eq.motorista-42');
    expect(params.get('status')).toBe('eq.active');
    expect(params.get('select')).toBe('*');
    expect(params.get('order')).toBe('created_at.asc');

    request.flush([activeRow('rota-1', [1, 3, 5], '07:30'), activeRow('rota-2', [2], '18:00')]);

    expect(found).toEqual([
      activeRoute('rota-1', [1, 3, 5], '07:30'),
      activeRoute('rota-2', [2], '18:00'),
    ]);
  });

  // US11, CA1. O mapeador (architecture.md §2.1): a linha da tabela, em snake_case, vira o
  // modelo, em camelCase. A coluna `time` volta com os segundos ("07:30:00"), e as telas mostram a
  // hora como ela chega: por isso o modelo leva só "07:30".
  it('entrega cada rota como o modelo, em camelCase, com a hora de saída sem os segundos', () => {
    let found: FixedRoute[] | undefined;
    fixedRoutes.findActiveByDriver('motorista-42').subscribe((result) => (found = result));

    answerActiveRoutes([CREATED_ROW]);

    expect(found).toEqual([CREATED_ROUTE]);
  });

  // Busca a rota pelo id e guarda o que a busca devolve.
  function findById(id: string): {
    result: () => FixedRouteLookup | undefined;
    failure: () => unknown;
  } {
    let lookup: FixedRouteLookup | undefined;
    let failure: unknown;
    fixedRoutes.findById(id).subscribe({
      next: (result) => (lookup = result),
      error: (reason: unknown) => (failure = reason),
    });
    return { result: () => lookup, failure: () => failure };
  }

  // US04, CA13, e US11, CA1: a rota é achada pelo filtro do id, e o `Accept` pede um registro só:
  // um objeto, em vez de uma lista com um item. A tela mostra o nome do campus, e a rota só guarda
  // o id dele.
  it('busca a rota pelo id, como um registro só, e a devolve com o campus dela', () => {
    const lookup = findById('rota-nova');

    const request = httpTesting.expectOne(isRouteById('rota-nova'));
    const { params, headers } = request.request;
    expect(params.keys().sort()).toEqual(['id', 'select']);
    expect(params.get('select')).toBe('*');
    expect(headers.get('Accept')).toBe(SINGLE_OBJECT);

    request.flush(CREATED_ROW);
    httpTesting.expectOne(isCampusesList).flush([CURITIBA, GUARAPUAVA]);

    expect(lookup.result()).toEqual({
      status: 'found',
      route: CREATED_ROUTE,
      campus: GUARAPUAVA,
    });
  });

  // O mapeador também traduz as três colunas que só a rota encerrada ou com rateio preenche: o
  // `status`, o `closed_at` e o `suggested_fare_cents`. A busca pelo id devolve a rota encerrada
  // como ela está no banco: quem a recusa é o resolver da tela de editar (US11, CA12).
  it('entrega a rota encerrada com o estado, a data do encerramento e o rateio que vieram do banco', () => {
    const closedRow: FixedRouteRow = {
      ...CREATED_ROW,
      id: 'rota-encerrada',
      suggested_fare_cents: 1250,
      status: 'closed',
      closed_at: '2026-12-01T18:00:00+00:00',
    };
    const lookup = findById('rota-encerrada');

    httpTesting.expectOne(isRouteById('rota-encerrada')).flush(closedRow);
    httpTesting.expectOne(isCampusesList).flush([GUARAPUAVA]);

    expect(lookup.result()).toEqual({
      status: 'found',
      route: {
        ...CREATED_ROUTE,
        id: 'rota-encerrada',
        suggestedFareCents: 1250,
        status: 'closed',
        closedAt: '2026-12-01T18:00:00+00:00',
      },
      campus: GUARAPUAVA,
    });
  });

  // US04, CA14, e US11, CA1: o PostgREST não responde 404 para a rota que não existe. Quando
  // nenhuma linha atende ao pedido de um registro só, a resposta é 406, com o código `PGRST116`: é
  // a rota que não existe e também a que a regra por linha (RLS) esconde, por ser de outra conta. E
  // o id que não é um UUID nem chega a ser procurado: o Postgres o recusa com 400, código `22P02`.
  // Para a tela, os dois casos são "não achei". O código vem no corpo da resposta.
  it.each([
    [
      'nenhuma linha atende ao pedido (406, PGRST116)',
      'rota-apagada',
      { status: 406, statusText: 'Not Acceptable' },
      {
        code: 'PGRST116',
        details: 'The result contains 0 rows',
        hint: null,
        message: 'Cannot coerce the result to a single JSON object',
      },
    ],
    [
      'o id não é um UUID (400, 22P02)',
      'abc',
      { status: 400, statusText: 'Bad Request' },
      {
        code: '22P02',
        details: null,
        hint: null,
        message: 'invalid input syntax for type uuid: "abc"',
      },
    ],
  ])('devolve a rota que não foi achada quando %s', (_, id, response, body) => {
    const lookup = findById(id);

    httpTesting.expectOne(isRouteById(id)).flush(body, response);

    httpTesting.expectNone(isCampusesList);
    expect(lookup.failure()).toBeUndefined();
    expect(lookup.result()).toEqual({ status: 'not-found' });
  });

  // US04, CA14, e US11, CA1: qualquer outra falha é a busca que falhou, e nunca o erro técnico
  // (architecture.md §2.1). O que decide é o código do corpo, e não o número da resposta: um 400
  // por outro motivo (aqui, um filtro que o PostgREST não entendeu) não é "não achei".
  it.each([
    ...FAILURES,
    [
      'com um 400 que não é do id',
      (request: TestRequest) =>
        request.flush(
          { code: 'PGRST100', details: null, hint: null, message: 'failed to parse filter' },
          { status: 400, statusText: 'Bad Request' },
        ),
    ],
  ] as [string, (request: TestRequest) => void][])(
    'devolve a busca da rota que falhou, sem o erro técnico, quando ela fica %s',
    (_, fail) => {
      const lookup = findById('rota-nova');

      fail(httpTesting.expectOne(isRouteById('rota-nova')));

      httpTesting.expectNone(isCampusesList);
      expect(lookup.failure()).toBeUndefined();
      expect(lookup.result()).toEqual({ status: 'failed' });
    },
  );

  // US04, CA9, e US11, CA1: a rota é gravada com o motorista que quem chama entrega: o Service não
  // sabe de onde vem esse id. Só vão as colunas que a pessoa informou e o motorista: o `toEqual`
  // recusa qualquer campo a mais, e o banco preenche o id, o `status` (ativa), o `closed_at` e o
  // `created_at`. Antes, confere as rotas ativas desse motorista (CA12). O `Prefer` pede a linha
  // gravada de volta (sem ele, a resposta vem vazia, e o app ficaria sem o id da rota nova), e o
  // `Accept`, um objeto só. O teste faz o papel do banco.
  it('grava a rota do motorista entregue, em snake_case e sem os espaços das pontas, e devolve a rota publicada', () => {
    const publication = publish();

    answerActiveRoutes([]);
    const request = httpTesting.expectOne({ method: 'POST', url: FIXED_ROUTES_URL });
    expect(request.request.body).toEqual(NEW_ROW);
    expect(request.request.headers.get('Prefer')).toBe('return=representation');
    expect(request.request.headers.get('Accept')).toBe(SINGLE_OBJECT);

    request.flush(CREATED_ROW, { status: 201, statusText: 'Created' });

    expect(publication.result()).toEqual({ status: 'published', route: CREATED_ROUTE });
  });

  // CA12: a conferência vem antes da gravação. A rota que coincide com outra ativa do mesmo
  // motorista não é gravada, e a publicação devolve a rota que conflita, para a tela mostrar os
  // dados dela.
  it('não grava a rota que coincide com outra rota ativa do motorista e devolve a rota que conflita', () => {
    const publication = publish();

    answerActiveRoutes([
      activeRow('outros-dias', [2, 4], '07:30'),
      activeRow('rota-ativa', [3], '08:15'),
    ]);

    httpTesting.expectNone({ method: 'POST', url: FIXED_ROUTES_URL });
    expect(publication.result()).toEqual({
      status: 'conflict',
      route: activeRoute('rota-ativa', [3], '08:15'),
    });
  });

  // CA9 e CA12: a rota ativa que não coincide não impede a gravação.
  it('grava a rota quando as rotas ativas do motorista não coincidem com ela', () => {
    const publication = publish();

    answerActiveRoutes([
      activeRow('outros-dias', [2, 4], '07:30'),
      activeRow('cedo', [1], '06:30'),
    ]);
    httpTesting.expectOne({ method: 'POST', url: FIXED_ROUTES_URL }).flush(CREATED_ROW);

    expect(publication.result()?.status).toBe('published');
  });

  // CA11 e CA12: sem as rotas ativas não há como conferir o conflito, então nada é gravado. A
  // publicação devolve `failed`, a mesma falha da gravação, e nunca o erro técnico.
  it.each(FAILURES)(
    'devolve a publicação que falhou, sem gravar, quando a busca das rotas ativas fica %s',
    (_, fail) => {
      const publication = publish();

      fail(httpTesting.expectOne(isActiveRoutesSearch));

      httpTesting.expectNone({ method: 'POST', url: FIXED_ROUTES_URL });
      expect(publication.failure()).toBeUndefined();
      expect(publication.result()).toEqual({ status: 'failed' });
    },
  );

  // CA11: a gravação falha sem conexão (o navegador nem recebe resposta) ou com erro do servidor. A
  // publicação devolve `failed`, e nunca o erro técnico (architecture.md §2.1): o Observable não
  // termina em erro, então a tela que o lê não guarda erro nenhum.
  it.each(FAILURES)(
    'devolve a publicação que falhou, sem o erro técnico, quando a gravação fica %s',
    (_, fail) => {
      const publication = publish();

      answerActiveRoutes([]);
      fail(httpTesting.expectOne({ method: 'POST', url: FIXED_ROUTES_URL }));

      expect(publication.failure()).toBeUndefined();
      expect(publication.result()).toEqual({ status: 'failed' });
    },
  );

  // Salva a rota editada e guarda o que a edição devolve.
  function update(): { result: () => FixedRouteUpdate | undefined; failure: () => unknown } {
    let edition: FixedRouteUpdate | undefined;
    let failure: unknown;
    fixedRoutes.update(EDITED_ROUTE).subscribe({
      next: (result) => (edition = result),
      error: (reason: unknown) => (failure = reason),
    });
    return { result: () => edition, failure: () => failure };
  }

  // US11, CA6: a edição é gravada com `PUT`, que troca a linha inteira. O PostgREST só o aceita com
  // três regras: o filtro é só a chave (`id=eq.<id>`), o corpo traz as 13 colunas da tabela, e o
  // `id` do corpo é o mesmo da URL. Por isso o teste confere a lista de colunas do corpo: se a
  // tabela ganhar uma coluna, é aqui que alguém lembra de mandá-la. Os campos do formulário vão com
  // os valores novos; o id, o motorista, o rateio, o estado, o encerramento e a criação voltam como
  // vieram. Antes, confere as rotas ativas do motorista (CA7). O `Prefer` pede a linha gravada de
  // volta, que vem numa lista com um item. O teste faz o papel do banco.
  it('grava a rota editada com PUT na linha do id, com as 13 colunas e sem os espaços das pontas, e devolve a rota salva', () => {
    const edition = update();

    answerActiveRoutes([activeRow('outros-dias', [1, 3], '18:10')]);
    const request = httpTesting.expectOne(isEditedRouteUpdate);
    expect(request.request.params.keys()).toEqual(['id']);
    expect(Object.keys(request.request.body).sort()).toEqual(FIXED_ROUTE_COLUMNS);
    expect(request.request.body).toEqual(EDITED_ROW);
    expect(request.request.headers.get('Prefer')).toBe('return=representation');

    request.flush([SAVED_ROW]);

    expect(edition.result()).toEqual({ status: 'saved', route: SAVED_ROUTE });
  });

  // US11, CA7: a própria rota que está sendo editada não conta na conferência. Ela está entre as
  // rotas ativas do motorista, com os dias e o horário de antes, que coincidem com os novos: se
  // contasse, ninguém salvaria uma rota sem mudar o dia ou o horário dela.
  it('não conta a própria rota editada na conferência do conflito', () => {
    const edition = update();

    answerActiveRoutes([
      activeRow('rota-editada', [2, 4], '18:00'),
      activeRow('cedo', [2], '07:30'),
    ]);
    httpTesting.expectOne(isEditedRouteUpdate).flush([SAVED_ROW]);

    expect(edition.result()).toEqual({ status: 'saved', route: SAVED_ROUTE });
  });

  // US11, CA7: a conferência vem antes da gravação. A rota editada que coincide com outra rota
  // ativa do mesmo motorista não é gravada, e a edição devolve a rota que conflita, para a tela
  // mostrar os dados dela.
  it('não grava a rota editada que coincide com outra rota ativa do motorista e devolve a rota que conflita', () => {
    const edition = update();

    answerActiveRoutes([
      activeRow('rota-editada', [2, 4], '18:10'),
      activeRow('rota-ativa', [4], '18:40'),
    ]);

    httpTesting.expectNone(isEditedRouteUpdate);
    expect(edition.result()).toEqual({
      status: 'conflict',
      route: activeRoute('rota-ativa', [4], '18:40'),
    });
  });

  // US11, CA7 e CA8: sem as rotas ativas não há como conferir o conflito, então nada é gravado. A
  // edição devolve `failed`, a mesma falha da gravação, e nunca o erro técnico.
  it.each(FAILURES)(
    'devolve a edição que falhou, sem gravar, quando a busca das rotas ativas fica %s',
    (_, fail) => {
      const edition = update();

      fail(httpTesting.expectOne(isActiveRoutesSearch));

      httpTesting.expectNone(isEditedRouteUpdate);
      expect(edition.failure()).toBeUndefined();
      expect(edition.result()).toEqual({ status: 'failed' });
    },
  );

  // US11, CA8: a gravação falha sem conexão (o navegador nem recebe resposta) ou com erro do
  // servidor. A edição devolve `failed`, e nunca o erro técnico (architecture.md §2.1): o
  // Observable não termina em erro, então a tela que o lê não guarda erro nenhum.
  it.each(FAILURES)(
    'devolve a edição que falhou, sem o erro técnico, quando a gravação fica %s',
    (_, fail) => {
      const edition = update();

      answerActiveRoutes([]);
      fail(httpTesting.expectOne(isEditedRouteUpdate));

      expect(edition.failure()).toBeUndefined();
      expect(edition.result()).toEqual({ status: 'failed' });
    },
  );

  // O `PUT` responde com a lista das linhas gravadas, que é a rota e só ela. Sem a linha não há
  // rota salva para entregar à tela: para ela, a gravação falhou.
  it('devolve a edição que falhou quando a resposta vem sem a linha gravada', () => {
    const edition = update();

    answerActiveRoutes([]);
    httpTesting.expectOne(isEditedRouteUpdate).flush([]);

    expect(edition.failure()).toBeUndefined();
    expect(edition.result()).toEqual({ status: 'failed' });
  });

  // US11, CA9 e CA11: encerrar a rota.
  describe('ao encerrar a rota', () => {
    // O relógio fica parado no instante do toque, para o teste conferir a data que vai no corpo.
    beforeEach(() => vi.setSystemTime(CLOSING_INSTANT));

    afterEach(() => vi.useRealTimers());

    // Encerra a rota e guarda o que o encerramento devolve.
    function close(): { result: () => FixedRouteClosing | undefined; failure: () => unknown } {
      let closing: FixedRouteClosing | undefined;
      let failure: unknown;
      fixedRoutes.close('rota-editada').subscribe({
        next: (result) => (closing = result),
        error: (reason: unknown) => (failure = reason),
      });
      return { result: () => closing, failure: () => failure };
    }

    // CA9: a rota encerrada continua na tabela (RN12): o `PATCH` muda só o estado e a data do
    // encerramento, que é o instante do toque. O filtro vai sempre na URL, e são dois: o id da
    // rota e `status=eq.active`, para a rota já encerrada não ganhar outra data. Sem filtro, o
    // `PATCH` encerraria todas as rotas da conta: por isso o teste confere os nomes dos
    // parâmetros. O `Prefer` pede as linhas mudadas de volta: é por elas que o Service sabe se o
    // encerramento atingiu a rota. O teste faz o papel do banco.
    it('encerra a rota com PATCH na linha ativa do id, só com o estado e o instante do encerramento, e devolve só o estado `closed`', () => {
      const closing = close();

      const request = httpTesting.expectOne(isEditedRouteClose);
      const { params } = request.request;
      expect(params.keys().sort()).toEqual(['id', 'status']);
      expect(params.get('status')).toBe('eq.active');
      expect(request.request.body).toEqual({ status: 'closed', closed_at: CLOSED_AT });
      expect(request.request.headers.get('Prefer')).toBe('return=representation');

      request.flush([CLOSED_ROW]);

      expect(closing.result()).toEqual({ status: 'closed' });
    });

    // CA11: quando nenhuma linha é atingida, o PostgREST responde 200 com a lista vazia. É a rota
    // que não existe mais, a que já foi encerrada (em outra aba) e a que a regra por linha (RLS)
    // esconde, por ser de outra conta. Para a tela, os três casos são "não achei".
    it('devolve só o estado `not-found` quando o encerramento não atinge nenhuma linha', () => {
      const closing = close();

      httpTesting.expectOne(isEditedRouteClose).flush([]);

      expect(closing.failure()).toBeUndefined();
      expect(closing.result()).toEqual({ status: 'not-found' });
    });

    // CA11: o encerramento falha sem conexão (o navegador nem recebe resposta) ou com erro do
    // servidor. Ele devolve `failed`, e nunca o erro técnico (architecture.md §2.1): o Observable
    // não termina em erro, então a tela que o lê não guarda erro nenhum.
    it.each(FAILURES)(
      'devolve o encerramento que falhou, sem o erro técnico, quando ele fica %s',
      (_, fail) => {
        const closing = close();

        fail(httpTesting.expectOne(isEditedRouteClose));

        expect(closing.failure()).toBeUndefined();
        expect(closing.result()).toEqual({ status: 'failed' });
      },
    );
  });

  // Exclui a rota e guarda o que a exclusão devolve.
  function remove(): { result: () => FixedRouteRemoval | undefined; failure: () => unknown } {
    let removal: FixedRouteRemoval | undefined;
    let failure: unknown;
    fixedRoutes.remove('rota-editada').subscribe({
      next: (result) => (removal = result),
      error: (reason: unknown) => (failure = reason),
    });
    return { result: () => removal, failure: () => failure };
  }

  // US11, CA10: a rota excluída some da tabela. O filtro vai sempre na URL, e é só o id da rota:
  // sem filtro, o `DELETE` apagaria todas as rotas da conta, e por isso o teste confere os nomes
  // dos parâmetros. O `Prefer` pede as linhas apagadas de volta: é por elas que o Service sabe se
  // a exclusão atingiu a rota. O teste faz o papel do banco.
  it('exclui a rota com DELETE na linha do id e devolve só o estado `removed`', () => {
    const removal = remove();

    const request = httpTesting.expectOne(isEditedRouteRemoval);
    expect(request.request.params.keys()).toEqual(['id']);
    expect(request.request.headers.get('Prefer')).toBe('return=representation');

    request.flush([SAVED_ROW]);

    expect(removal.result()).toEqual({ status: 'removed' });
  });

  // US11, CA11: quando nenhuma linha é atingida, o PostgREST responde 200 com a lista vazia. É a
  // rota que já foi excluída (em outra aba) e a que a regra por linha (RLS) esconde, por ser de
  // outra conta. Para a tela, os dois casos são "não achei".
  it('devolve só o estado `not-found` quando a exclusão não atinge nenhuma linha', () => {
    const removal = remove();

    httpTesting.expectOne(isEditedRouteRemoval).flush([]);

    expect(removal.failure()).toBeUndefined();
    expect(removal.result()).toEqual({ status: 'not-found' });
  });

  // US11, CA11: a exclusão falha sem conexão (o navegador nem recebe resposta) ou com erro do
  // servidor. Ela devolve `failed`, e nunca o erro técnico (architecture.md §2.1): o Observable não
  // termina em erro, então a tela que o lê não guarda erro nenhum.
  it.each(FAILURES)(
    'devolve a exclusão que falhou, sem o erro técnico, quando ela fica %s',
    (_, fail) => {
      const removal = remove();

      fail(httpTesting.expectOne(isEditedRouteRemoval));

      expect(removal.failure()).toBeUndefined();
      expect(removal.result()).toEqual({ status: 'failed' });
    },
  );

  // Busca as rotas ativas do motorista para "Minhas rotas" e guarda o que a busca devolve.
  function lookupActiveRoutes(): {
    result: () => ActiveFixedRoutesLookup | undefined;
    failure: () => unknown;
  } {
    let lookup: ActiveFixedRoutesLookup | undefined;
    let failure: unknown;
    fixedRoutes.lookupActiveByDriver('motorista-42').subscribe({
      next: (result) => (lookup = result),
      error: (reason: unknown) => (failure = reason),
    });
    return { result: () => lookup, failure: () => failure };
  }

  // CA16: o cartão mostra o sentido com o nome do campus, e a rota só guarda o id dele. Os cartões
  // ficam na ordem em que o servidor devolve as rotas.
  it('devolve as rotas ativas do motorista entregue, cada uma com o campus dela, na ordem do servidor', () => {
    const lookup = lookupActiveRoutes();

    answerActiveRoutes([
      { ...activeRow('rota-curitiba', [2, 4], '18:00'), campus_id: 'curitiba' },
      activeRow('rota-guarapuava', [1, 3, 5], '07:30'),
    ]);
    httpTesting.expectOne(isCampusesList).flush([GUARAPUAVA, CURITIBA]);

    expect(lookup.result()).toEqual({
      status: 'found',
      routes: [
        {
          route: { ...activeRoute('rota-curitiba', [2, 4], '18:00'), campusId: 'curitiba' },
          campus: CURITIBA,
        },
        { route: activeRoute('rota-guarapuava', [1, 3, 5], '07:30'), campus: GUARAPUAVA },
      ],
    });
  });

  // CA16: a busca falha sem conexão ou com erro do servidor. Ela devolve `failed`, e nunca o erro
  // técnico (architecture.md §2.1): o Observable não termina em erro, então a tela que o lê não
  // guarda erro nenhum e pode buscar de novo.
  it.each(FAILURES)(
    'devolve a busca das minhas rotas que falhou, sem o erro técnico, quando a busca das rotas ativas fica %s',
    (_, fail) => {
      const lookup = lookupActiveRoutes();

      fail(httpTesting.expectOne(isActiveRoutesSearch));

      httpTesting.expectNone(isCampusesList);
      expect(lookup.failure()).toBeUndefined();
      expect(lookup.result()).toEqual({ status: 'failed' });
    },
  );

  // CA16: sem os câmpus, o cartão não tem como mostrar o sentido: a busca também falha.
  it.each(FAILURES)(
    'devolve a busca das minhas rotas que falhou, sem o erro técnico, quando a busca dos câmpus fica %s',
    (_, fail) => {
      const lookup = lookupActiveRoutes();

      answerActiveRoutes([activeRow('rota-1', [1], '07:30')]);
      fail(httpTesting.expectOne(isCampusesList));

      expect(lookup.failure()).toBeUndefined();
      expect(lookup.result()).toEqual({ status: 'failed' });
    },
  );

  // O campus que não está na lista é dado quebrado, que a chave estrangeira da tabela impede
  // (architecture.md §5.2): como no `findById`, para a tela a busca falhou.
  it('devolve a busca das minhas rotas que falhou quando o campus de uma rota não existe', () => {
    const lookup = lookupActiveRoutes();

    answerActiveRoutes([
      activeRow('rota-1', [1], '07:30'),
      { ...activeRow('rota-2', [2], '07:30'), campus_id: 'campus-apagado' },
    ]);
    httpTesting.expectOne(isCampusesList).flush([GUARAPUAVA, CURITIBA]);

    expect(lookup.result()).toEqual({ status: 'failed' });
  });
});
