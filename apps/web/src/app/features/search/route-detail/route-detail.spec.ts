import { Location } from '@angular/common';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../../../app.config';
import {
  fixedRouteRow,
  isCampusesList,
  isRouteById,
  whenRequested,
} from '../../../core/data/testing/fixed-routes-requests';

// O id da conta de quem dirige, como o Supabase Auth o cria: um UUID (architecture.md §5.1).
const DRIVER_ID = '3f6c1a52-8e4b-4d27-9c1e-5a7b2d9e0f13';

// Os câmpus como o servidor os devolve; a rota guarda só o id do campus.
const CAMPUSES = [
  { id: 'curitiba', name: 'Curitiba', city: 'Curitiba' },
  { id: 'guarapuava', name: 'Guarapuava', city: 'Guarapuava' },
];

// Uma rota de ida como o servidor a devolve: a linha da tabela, com as colunas em snake_case
// (architecture.md §5.1) e a hora com os segundos ("07:30:00"). Do Centro para Guarapuava,
// segunda, quarta e sexta às 07:30, com 3 vagas.
const ROUTE_ID = 'rota-centro';
const ROUTE = fixedRouteRow({ id: ROUTE_ID, driver_id: DRIVER_ID });

// O que a tela mostra da rota de ida, pelo rótulo de cada dado (CA13).
const ROUTE_DETAILS = {
  Campus: 'Guarapuava',
  'Ponto de encontro': 'Frente da Padaria Central',
  'Dias da semana': 'seg, qua e sex',
  'Horário de saída': '07:30',
  Vagas: '3 vagas',
};

// As rotas de `/rotas` são baixadas só quando a pessoa entra nelas (`loadChildren`). O teste as
// deixa baixadas antes de começar: a primeira busca do resolver só sai depois delas, e o teste
// espera essa busca por poucas voltas (`whenRequested`).
beforeAll(() => import('../search.routes'));

const LOAD_FAILED = 'Não foi possível carregar a rota. Tente de novo.';

// A resposta do servidor quando nenhuma linha atende ao pedido de um registro só: 406, com o
// código `PGRST116` no corpo.
const NO_ROWS = {
  code: 'PGRST116',
  details: 'The result contains 0 rows',
  hint: null,
  message: 'Cannot coerce the result to a single JSON object',
};
const NOT_ACCEPTABLE = { status: 406, statusText: 'Not Acceptable' };

// O relógio parado numa quarta, 25/11/2026, às 08:00. Em hora local, e não em UTC: o CI roda em
// UTC, e a viagem sai na hora do relógio de quem dirige (ID33).
const WEDNESDAY_8AM = new Date(2026, 10, 25, 8, 0);

// As viagens da rota de seg, qua e sex às 07:30 nas 4 semanas a contar da quarta, 25/11, sem a
// das 07:30 de hoje, que já passou: de sexta, 27/11, até segunda, 21/12 (CA15, RN18).
const FOUR_WEEKS_OF_TRIPS = [
  'sex., 27/11 às 07:30',
  'seg., 30/11 às 07:30',
  'qua., 02/12 às 07:30',
  'sex., 04/12 às 07:30',
  'seg., 07/12 às 07:30',
  'qua., 09/12 às 07:30',
  'sex., 11/12 às 07:30',
  'seg., 14/12 às 07:30',
  'qua., 16/12 às 07:30',
  'sex., 18/12 às 07:30',
  'seg., 21/12 às 07:30',
];

describe('RouteDetail', () => {
  let harness: RouterTestingHarness;
  let httpTesting: HttpTestingController;
  let page: HTMLElement;

  // A configuração do app inteiro (app.config.ts), com a casca e o menu: é ela que liga o resolver
  // à rota e entrega o que ele buscou à tela, como input. O teste faz o papel do servidor. As
  // "Próximas viagens" só aparecem quando a pessoa desce até elas (`@defer (on viewport)`), e o
  // jsdom não sabe o que está na tela (não tem `IntersectionObserver`): o próprio teste desenha o
  // bloco quando a pessoa desce.
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
      deferBlockBehavior: DeferBlockBehavior.Manual,
    });
    httpTesting = TestBed.inject(HttpTestingController);
  });

  // Nenhuma requisição pode sobrar sem ter sido conferida pelo teste.
  afterEach(() => httpTesting.verify());

  // Abre o endereço da rota, como quem chega pelo link. Antes de a tela abrir, o resolver busca a
  // rota (US11, CA17), e a navegação espera a resposta: por isso quem responde é o teste, enquanto
  // ela espera, e só depois o app para.
  async function open(url: string, answer: () => Promise<void> = answerWithRoute): Promise<void> {
    const opened = RouterTestingHarness.create(url);
    await answer();
    harness = await opened;
    page = harness.fixture.nativeElement as HTMLElement;
    await harness.fixture.whenStable();
  }

  // O teste faz o papel do servidor na busca da rota pelo id. Ele espera a requisição sair
  // (`whenRequested`), e não o app parar, porque a navegação está esperando esta resposta.
  async function answerRoute(id: string, respond: (request: TestRequest) => void): Promise<void> {
    respond(await whenRequested(httpTesting, isRouteById(id)));
  }

  // A tela mostra o nome do campus, e a rota só tem o id dele.
  async function answerCampuses(
    respond: (request: TestRequest) => void = (request) => request.flush(CAMPUSES),
  ): Promise<void> {
    respond(await whenRequested(httpTesting, isCampusesList));
  }

  // A rota de ida, achada, com o nome do campus.
  async function answerWithRoute(): Promise<void> {
    await answerRoute(ROUTE_ID, (request) => request.flush(ROUTE));
    await answerCampuses();
  }

  // O servidor não acha a rota: nenhuma linha atende ao pedido de um registro só.
  function answerNotFound(id: string): Promise<void> {
    return answerRoute(id, (request) => request.flush(NO_ROWS, NOT_ACCEPTABLE));
  }

  // "Tentar de novo" refaz a navegação para o mesmo endereço, e ela espera o resolver: o teste
  // responde enquanto ela espera, e só depois o app para. Antes de responder, a tela é desenhada, e
  // o teste confere que ela mostra a busca em andamento (CA14 da US04; architecture.md §2.1): o
  // aviso da falha anterior some, e o botão diz "Buscando…" e fica bloqueado, para um segundo toque
  // não começar outra busca.
  async function retry(answer: () => Promise<void>): Promise<void> {
    // O botão é guardado antes do toque, porque o rótulo dele muda durante a busca.
    const button = byText<HTMLButtonElement>('button', 'Tentar de novo');
    expect(button, 'botão "Tentar de novo"').toBeDefined();
    button?.click();
    harness.fixture.detectChanges();

    expect(alertText(), 'aviso da falha durante a nova busca').toBeUndefined();
    expect(button?.textContent?.trim()).toBe('Buscando…');
    expect(button?.disabled, 'botão bloqueado durante a nova busca').toBe(true);

    await answer();
    await harness.fixture.whenStable();
  }

  // A página não encontrada, dentro da casca, com o menu, e com o endereço pedido mantido na barra
  // do navegador (US11, CA17). A frase "Não achamos esta rota" saiu da tela da rota.
  function expectNotFoundPage(url: string): void {
    expect(page.querySelector('main app-not-found h1')?.textContent?.trim()).toBe(
      'Não achamos esta página',
    );
    expect(page.querySelector('app-side-nav'), 'menu do app').not.toBeNull();
    expect(TestBed.inject(Location).path()).toBe(url);
    expect(page.querySelector('app-route-detail'), 'tela da rota').toBeNull();
    expect(page.textContent).not.toContain('Não achamos esta rota');
    expect(alertText()).toBeUndefined();
  }

  async function tap(element: HTMLElement | null | undefined): Promise<void> {
    expect(element).toBeTruthy();
    element?.click();
    await harness.fixture.whenStable();
  }

  function heading(): string | undefined {
    return page.querySelector('main h1')?.textContent?.trim();
  }

  // Os dados da rota, pelo rótulo de cada um, como a pessoa os lê na tela.
  function details(): Record<string, string> {
    return Object.fromEntries(
      Array.from(page.querySelectorAll('main dl dt')).map((term) => [
        term.textContent?.trim() ?? '',
        term.nextElementSibling?.textContent?.trim() ?? '',
      ]),
    );
  }

  function alertText(): string | undefined {
    return page.querySelector('main [role="alert"]')?.textContent?.trim();
  }

  // O aviso de sucesso (o `Banner` de shared/ui/), que o leitor de tela anuncia sem tirar o foco.
  function statusText(): string | undefined {
    return page.querySelector('main [role="status"]')?.textContent?.trim();
  }

  // O elemento achado pelo texto, como a pessoa o enxerga na tela.
  function byText<T extends HTMLElement>(selector: string, text: string): T | undefined {
    return Array.from(page.querySelectorAll<T>(`main ${selector}`)).find(
      (candidate) => candidate.textContent?.trim() === text,
    );
  }

  // A parte "Próximas viagens" da tela, achada pelo título.
  function upcomingTripsSection(): HTMLElement {
    const section = Array.from(page.querySelectorAll<HTMLElement>('main section')).find(
      (candidate) => candidate.querySelector('h2')?.textContent?.trim() === 'Próximas viagens',
    );
    expect(section, 'parte "Próximas viagens"').toBeDefined();
    return section as HTMLElement;
  }

  // Descer até "Próximas viagens": no navegador, o bloco é desenhado quando entra na tela.
  async function scrollToUpcomingTrips(): Promise<void> {
    const [block] = await harness.fixture.getDeferBlocks();
    expect(block, 'bloco das próximas viagens').toBeDefined();
    await block.render(DeferBlockState.Complete);
    await harness.fixture.whenStable();
  }

  // As viagens, uma por linha, como a pessoa as lê.
  function tripLines(): string[] {
    return Array.from(upcomingTripsSection().querySelectorAll('li')).map(
      (line) => line.textContent?.trim() ?? '',
    );
  }

  // As opções do seletor ("Esta semana" | "4 semanas"), achadas pelo texto.
  function periodOption(label: string): HTMLButtonElement | undefined {
    return Array.from(upcomingTripsSection().querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === label,
    );
  }

  function isChosen(label: string): boolean {
    return periodOption(label)?.getAttribute('aria-pressed') === 'true';
  }

  // CA13, e o CA17 da US11: a tela já nasce com os dados que o resolver buscou.
  it('mostra o sentido da ida, do bairro ao campus, o campus, o ponto de encontro, os dias, o horário e as vagas', async () => {
    await open(`/rotas/${ROUTE_ID}`);

    expect(TestBed.inject(Router).url).toBe(`/rotas/${ROUTE_ID}`);
    expect(heading()).toBe('Centro → Guarapuava');
    expect(details()).toEqual(ROUTE_DETAILS);
  });

  // CA13: na volta o sentido se inverte, e uma vaga só fica no singular.
  it('mostra o sentido da volta, do campus ao bairro, e "1 vaga" no singular', async () => {
    await open('/rotas/rota-volta', async () => {
      await answerRoute('rota-volta', (request) =>
        request.flush({
          ...ROUTE,
          id: 'rota-volta',
          direction: 'from_campus',
          weekdays: [2, 4],
          departure_time: '18:10:00',
          seats: 1,
        }),
      );
      await answerCampuses();
    });

    expect(heading()).toBe('Guarapuava → Centro');
    expect(details()).toEqual({
      ...ROUTE_DETAILS,
      'Dias da semana': 'ter e qui',
      'Horário de saída': '18:10',
      Vagas: '1 vaga',
    });
  });

  // CA9: quem chega pelo envio vê o aviso junto com os dados que informou. O envio marca a URL
  // com `publicada`, que chega à tela como input (`withComponentInputBinding()`).
  it('mostra "Rota publicada" e os dados da rota a quem chega pelo envio', async () => {
    await open(`/rotas/${ROUTE_ID}?publicada=1`);

    expect(statusText()).toBe('Rota publicada');
    expect(heading()).toBe('Centro → Guarapuava');
    expect(details()).toEqual(ROUTE_DETAILS);
  });

  // CA9: o aviso fala do envio que acabou de dar certo; quem abre o endereço da rota direto não
  // publicou nada agora.
  it('não mostra "Rota publicada" a quem abre o endereço da rota direto', async () => {
    await open(`/rotas/${ROUTE_ID}`);

    expect(statusText()).toBeUndefined();
    expect(details()).toEqual(ROUTE_DETAILS);
  });

  // US11, CA17: o resultado da busca chega à tela pelo input `lookup`, o nome da chave do
  // `resolve`. O dado do resolver ganha do parâmetro da URL: um `?lookup=` não muda nada.
  it('mostra a rota que o resolver buscou, mesmo com um "?lookup=" na URL', async () => {
    await open(`/rotas/${ROUTE_ID}?lookup=x`);

    expect(heading()).toBe('Centro → Guarapuava');
    expect(details()).toEqual(ROUTE_DETAILS);
  });

  // US11, CA17 (troca a primeira parte do CA14 da US04): a rota que o servidor não acha abre a
  // página não encontrada, e não mais a frase "Não achamos esta rota". Quando nenhuma linha atende
  // ao pedido de um registro só, o servidor responde 406, com o código `PGRST116` no corpo: é a
  // rota que não existe e também a que a regra por linha (RLS) esconde de quem não é o dono dela ou
  // não entrou. Quando o id não tem formato de id, o Postgres nem o procura, e a resposta é 400,
  // com o código `22P02`.
  it.each<[string, string, object, { status: number; statusText: string }]>([
    ['o servidor não acha a rota (406)', '999999', NO_ROWS, NOT_ACCEPTABLE],
    [
      'o id não tem formato de id (400)',
      'abc',
      {
        code: '22P02',
        details: null,
        hint: null,
        message: 'invalid input syntax for type uuid: "abc"',
      },
      { status: 400, statusText: 'Bad Request' },
    ],
  ])(
    'mostra a página não encontrada, com o menu e o endereço mantido, quando %s',
    async (_, id, body, response) => {
      await open(`/rotas/${id}`, () => answerRoute(id, (request) => request.flush(body, response)));

      expectNotFoundPage(`/rotas/${id}`);
      expect(details()).toEqual({});
    },
  );

  // CA14 da US04, e o CA17 da US11: carregar a rota é buscar a rota e o nome do campus dela; a
  // falha de qualquer uma das duas é a falha da busca. O campus que não existe (dado quebrado)
  // também. A tela da rota abre com o aviso, e "Tentar de novo" busca outra vez: quem busca é o
  // resolver, na navegação refeita para o mesmo endereço.
  it.each([
    [
      'a busca da rota fica sem conexão',
      () => answerRoute(ROUTE_ID, (request) => request.error(new ProgressEvent('error'))),
    ],
    [
      'o servidor responde erro na busca da rota',
      () =>
        answerRoute(ROUTE_ID, (request) =>
          request.flush('', { status: 500, statusText: 'Internal Server Error' }),
        ),
    ],
    [
      'a busca do campus fica sem conexão',
      async () => {
        await answerRoute(ROUTE_ID, (request) => request.flush(ROUTE));
        await answerCampuses((request) => request.error(new ProgressEvent('error')));
      },
    ],
    [
      'o campus da rota não existe',
      async () => {
        await answerRoute(ROUTE_ID, (request) =>
          request.flush({ ...ROUTE, campus_id: 'campus-apagado' }),
        );
        await answerCampuses();
      },
    ],
  ])(
    'quando %s, avisa que não carregou e "Tentar de novo" busca a rota outra vez',
    async (_, fail) => {
      await open(`/rotas/${ROUTE_ID}`, fail);

      expect(TestBed.inject(Router).url).toBe(`/rotas/${ROUTE_ID}`);
      expect(alertText()).toBe(LOAD_FAILED);
      expect(details()).toEqual({});

      await retry(answerWithRoute);

      expect(alertText()).toBeUndefined();
      expect(byText<HTMLButtonElement>('button', 'Tentar de novo')).toBeUndefined();
      expect(heading()).toBe('Centro → Guarapuava');
      expect(details()).toEqual(ROUTE_DETAILS);
    },
  );

  // US11, CA17: a nova busca também pode falhar. O aviso continua, e a pessoa tenta mais uma vez.
  it('continua avisando quando a nova busca também falha, e a tentativa seguinte traz a rota', async () => {
    const offline = () =>
      answerRoute(ROUTE_ID, (request) => request.error(new ProgressEvent('error')));
    await open(`/rotas/${ROUTE_ID}`, offline);

    const firstAlert = page.querySelector('main [role="alert"]');
    await retry(offline);

    // O aviso saiu da tela durante a busca e voltou com a nova falha: é outro elemento, e é por
    // isso que o leitor de tela o anuncia de novo. O botão volta, ligado, para a tentativa seguinte.
    expect(alertText()).toBe(LOAD_FAILED);
    expect(page.querySelector('main [role="alert"]'), 'aviso novo').not.toBe(firstAlert);
    expect(
      byText<HTMLButtonElement>('button', 'Tentar de novo')?.disabled,
      'botão "Tentar de novo" ligado',
    ).toBe(false);
    expect(details()).toEqual({});

    await retry(answerWithRoute);

    expect(alertText()).toBeUndefined();
    expect(details()).toEqual(ROUTE_DETAILS);
  });

  // US11, CA17: se a nova busca não acha a rota, a pessoa vê a página não encontrada, com o
  // endereço que pediu mantido na barra.
  it('mostra a página não encontrada quando "Tentar de novo" não acha a rota', async () => {
    await open(`/rotas/${ROUTE_ID}`, () =>
      answerRoute(ROUTE_ID, (request) => request.error(new ProgressEvent('error'))),
    );
    expect(alertText()).toBe(LOAD_FAILED);

    await retry(() => answerNotFound(ROUTE_ID));

    expectNotFoundPage(`/rotas/${ROUTE_ID}`);
  });

  // US11, CA17: "Tentar de novo" refaz a navegação para o endereço em que a pessoa já está, e o
  // roteador troca a entrada atual do histórico em vez de criar outra. Depois de dois toques, um
  // "Voltar" do navegador leva ao endereço de antes (aqui, o da tela de entrar), e não ao mesmo
  // endereço da rota.
  it('não põe endereço novo no histórico a cada "Tentar de novo": o "Voltar" leva ao endereço de antes', async () => {
    const offline = () =>
      answerRoute(ROUTE_ID, (request) => request.error(new ProgressEvent('error')));
    harness = await RouterTestingHarness.create('/entrar');
    page = harness.fixture.nativeElement as HTMLElement;
    const opened = harness.navigateByUrl(`/rotas/${ROUTE_ID}`);
    await offline();
    await opened;
    await harness.fixture.whenStable();
    expect(alertText()).toBe(LOAD_FAILED);

    await retry(offline);
    await retry(offline);

    const location = TestBed.inject(Location);
    expect(location.path()).toBe(`/rotas/${ROUTE_ID}`);
    location.back();
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();

    expect(location.path()).toBe('/entrar');
  });

  // CA9, e o CA17 da US11: o aviso fala do envio, que já deu certo, e não depende da busca da
  // rota. "Tentar de novo" refaz a navegação para o mesmo endereço, com o `publicada` dele.
  it('mantém "Rota publicada" e o endereço quando a busca de quem chega pelo envio falha e "Tentar de novo" traz a rota', async () => {
    const url = `/rotas/${ROUTE_ID}?publicada=1`;
    await open(url, () =>
      answerRoute(ROUTE_ID, (request) => request.error(new ProgressEvent('error'))),
    );

    expect(statusText()).toBe('Rota publicada');
    expect(alertText()).toBe(LOAD_FAILED);

    await retry(answerWithRoute);

    expect(TestBed.inject(Router).url).toBe(url);
    expect(statusText()).toBe('Rota publicada');
    expect(details()).toEqual(ROUTE_DETAILS);
  });

  // US20, CA6 e CA7: sem internet, o "Tentar de novo" da rota que não carregou fica desligado, com
  // a frase que diz por quê. Quando a conexão volta, ele volta ao estado que teria com internet.
  describe('sem internet', () => {
    // A frase embaixo do botão desligado pela falta de conexão (US20, CA4).
    const OFFLINE_HINT = 'Sem internet: este botão volta quando a conexão voltar.';

    const failToLoad = () =>
      answerRoute(ROUTE_ID, (request) => request.error(new ProgressEvent('error')));

    // A queda e a volta da conexão, como o navegador as avisa. Nenhum teste derruba a rede de
    // verdade. Quem desenha a tela é o próprio teste, sem esperar o app parar: com a nova busca em
    // andamento, a navegação espera o resolver, e o app não para (como no `retry`).
    function networkEvent(type: 'offline' | 'online'): void {
      window.dispatchEvent(new Event(type));
      harness.fixture.detectChanges();
    }

    // Os textos que o botão anuncia como descrição (`aria-describedby`).
    function descriptionsOf(element: HTMLElement): string[] {
      const ids = element.getAttribute('aria-describedby')?.split(' ') ?? [];
      return ids.map((id) => page.querySelector(`[id="${id}"]`)?.textContent?.trim() ?? '');
    }

    // CA6 e CA7
    it('desliga "Tentar de novo" com a frase e não busca ao toque; quando a conexão volta, religa o botão, tira a frase e o toque busca outra vez', async () => {
      await open(`/rotas/${ROUTE_ID}`, failToLoad);
      const button = byText<HTMLButtonElement>('button', 'Tentar de novo');
      expect(alertText()).toBe(LOAD_FAILED);
      expect(button?.disabled, 'botão ligado com internet').toBe(false);

      networkEvent('offline');

      expect(button?.disabled, 'botão desligado sem internet').toBe(true);
      expect(button && descriptionsOf(button), 'frase do botão').toEqual([OFFLINE_HINT]);
      // A frase não fica dentro de um aviso que o leitor de tela anuncia sozinho: quem a diz é o
      // botão, pela descrição dele.
      const hint = byText('p', OFFLINE_HINT);
      expect(hint, 'frase de sem internet').toBeDefined();
      expect(
        hint?.closest('[role="alert"], [role="status"], [aria-live]'),
        'frase fora de região viva',
      ).toBeNull();
      // O aviso da falha continua na tela, e o toque no botão desligado não busca nada: o botão
      // nem chega a dizer "Buscando…".
      expect(alertText()).toBe(LOAD_FAILED);
      await tap(button);
      httpTesting.expectNone(isRouteById(ROUTE_ID));
      expect(button?.textContent?.trim()).toBe('Tentar de novo');
      expect(alertText()).toBe(LOAD_FAILED);

      networkEvent('online');

      expect(button?.disabled, 'botão ligado de novo').toBe(false);
      expect(button && descriptionsOf(button), 'sem a frase').not.toContain(OFFLINE_HINT);
      expect(byText('p', OFFLINE_HINT), 'frase de sem internet').toBeUndefined();

      await retry(answerWithRoute);

      expect(alertText()).toBeUndefined();
      expect(details()).toEqual(ROUTE_DETAILS);
    });

    // CA7: o outro motivo é a nova busca em andamento. O pedido já saiu e ainda não teve resposta
    // quando a conexão cai e volta. O botão continua desligado, com o texto de espera e já sem a
    // frase, e o novo toque não busca outra vez: a resposta que chega é a do único pedido.
    it('mantém "Buscando…" desligado pela nova busca em andamento quando a conexão volta, sem buscar duas vezes', async () => {
      await open(`/rotas/${ROUTE_ID}`, failToLoad);
      // O botão é guardado antes do toque, porque o rótulo dele muda durante a busca.
      const button = byText<HTMLButtonElement>('button', 'Tentar de novo');
      expect(button, 'botão "Tentar de novo"').toBeDefined();
      button?.click();
      harness.fixture.detectChanges();
      const pending = await whenRequested(httpTesting, isRouteById(ROUTE_ID));

      networkEvent('offline');

      expect(button?.disabled, 'botão desligado sem internet').toBe(true);
      expect(button?.textContent?.trim()).toBe('Buscando…');
      expect(button && descriptionsOf(button), 'frase do botão').toEqual([OFFLINE_HINT]);

      networkEvent('online');

      expect(button?.disabled, 'botão bloqueado pela nova busca').toBe(true);
      expect(button?.textContent?.trim()).toBe('Buscando…');
      expect(button && descriptionsOf(button), 'sem a frase').not.toContain(OFFLINE_HINT);
      expect(byText('p', OFFLINE_HINT), 'frase de sem internet').toBeUndefined();

      button?.click();
      harness.fixture.detectChanges();
      // Um segundo pedido cancelaria o primeiro, e nenhum outro pode ter saído.
      expect(pending.cancelled, 'pedido da nova busca cancelado').toBe(false);
      httpTesting.expectNone(isRouteById(ROUTE_ID));

      pending.flush(ROUTE);
      await answerCampuses();
      await harness.fixture.whenStable();

      httpTesting.expectNone(isRouteById(ROUTE_ID));
      expect(details()).toEqual(ROUTE_DETAILS);
    });
  });

  // CA15: as viagens são contadas a partir de agora, e o relógio fica parado numa quarta às 08:00.
  describe('nas próximas viagens', () => {
    beforeEach(() => vi.setSystemTime(WEDNESDAY_8AM));

    afterEach(() => vi.useRealTimers());

    // CA15: a semana vai de agora até domingo; a das 07:30 de hoje já passou, e a segunda, 30/11, já
    // é a semana que vem.
    it('mostra as viagens desta semana, de agora até domingo, uma por linha com o dia e o horário', async () => {
      await open(`/rotas/${ROUTE_ID}`);
      await scrollToUpcomingTrips();

      expect(isChosen('Esta semana'), '"Esta semana" escolhida').toBe(true);
      expect(isChosen('4 semanas'), '"4 semanas" escolhida').toBe(false);
      expect(tripLines()).toEqual(['sex., 27/11 às 07:30']);
    });

    // CA15, RN18
    it('mostra todas as viagens das próximas 4 semanas, a contar de hoje, quando escolho "4 semanas"', async () => {
      await open(`/rotas/${ROUTE_ID}`);
      await scrollToUpcomingTrips();

      await tap(periodOption('4 semanas'));

      expect(isChosen('4 semanas'), '"4 semanas" escolhida').toBe(true);
      expect(isChosen('Esta semana'), '"Esta semana" escolhida').toBe(false);
      expect(tripLines()).toEqual(FOUR_WEEKS_OF_TRIPS);

      await tap(periodOption('Esta semana'));

      expect(tripLines()).toEqual(['sex., 27/11 às 07:30']);
    });

    // CA15: uma rota de seg e qua às 07:30, olhada na quarta às 08:00, não tem mais viagem nesta
    // semana. O caminho para as 4 semanas continua ali.
    it('avisa "Nenhuma viagem nesta semana" e "4 semanas" mostra as viagens das semanas seguintes', async () => {
      await open(`/rotas/${ROUTE_ID}`, async () => {
        await answerRoute(ROUTE_ID, (request) => request.flush({ ...ROUTE, weekdays: [1, 3] }));
        await answerCampuses();
      });
      await scrollToUpcomingTrips();

      expect(tripLines()).toEqual([]);
      expect(byText('p', 'Nenhuma viagem nesta semana')).toBeDefined();

      await tap(periodOption('4 semanas'));

      expect(byText('p', 'Nenhuma viagem nesta semana')).toBeUndefined();
      expect(tripLines()).toEqual([
        'seg., 30/11 às 07:30',
        'qua., 02/12 às 07:30',
        'seg., 07/12 às 07:30',
        'qua., 09/12 às 07:30',
        'seg., 14/12 às 07:30',
        'qua., 16/12 às 07:30',
        'seg., 21/12 às 07:30',
      ]);
    });
  });
});
