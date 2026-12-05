import { HttpRequest } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../../environments/environment';
import { appConfig } from '../../../app.config';
import {
  FakeSupabase,
  fakeSession,
  provideFakeSupabase,
} from '../../../core/auth/testing/fake-supabase';

// Os ids de duas contas, como o Supabase Auth os cria: UUIDs (architecture.md §5.1). A conta A é a
// que entrou quando a tela abre; a conta B entra depois, no mesmo navegador.
const ACCOUNT_A = '3f6c1a52-8e4b-4d27-9c1e-5a7b2d9e0f13';
const ACCOUNT_B = 'b84d0e7a-2c91-4f5e-a6d3-1e9c7b4a2f68';

// A coleção das rotas e a dos câmpus no json-server.
const FIXED_ROUTES_URL = `${environment.apiUrl}/fixed_routes`;
const CAMPUSES_URL = `${environment.apiUrl}/campuses`;

// Os câmpus como o servidor os devolve; a rota guarda só o id do campus.
const CAMPUSES = [
  { id: 'curitiba', name: 'Curitiba', city: 'Curitiba' },
  { id: 'guarapuava', name: 'Guarapuava', city: 'Guarapuava' },
];

// Duas rotas ativas da conta A, como o servidor as devolve: uma de ida, do Centro para
// Guarapuava, e uma de volta, de Curitiba para o Batel, com uma vaga só.
const TO_CAMPUS_ROUTE = {
  id: 'rota-do-centro',
  driverId: ACCOUNT_A,
  campusId: 'guarapuava',
  direction: 'to_campus',
  neighborhood: 'Centro',
  meetingPoint: 'Frente da Padaria Central',
  weekdays: [1, 3, 5],
  departureTime: '07:30',
  seats: 3,
  suggestedFareCents: null,
  status: 'active',
  closedAt: null,
  createdAt: '2026-11-20T10:00:00.000Z',
};
const FROM_CAMPUS_ROUTE = {
  ...TO_CAMPUS_ROUTE,
  id: 'rota-do-batel',
  campusId: 'curitiba',
  direction: 'from_campus',
  neighborhood: 'Batel',
  meetingPoint: 'Praça do Batel',
  weekdays: [2, 4],
  departureTime: '18:10',
  seats: 1,
};

// O que cada cartão mostra das duas rotas, na ordem em que o servidor as devolve: o sentido, os
// dias, o horário e as vagas (CA16), com as regras de texto do CA13.
const TWO_CARDS = [
  ['Centro → Guarapuava', 'seg, qua e sex', '07:30', '3 vagas'],
  ['Curitiba → Batel', 'ter e qui', '18:10', '1 vaga'],
];

// Uma rota ativa da conta B, do Portão para Curitiba, e o cartão dela.
const ACCOUNT_B_ROUTE = {
  ...TO_CAMPUS_ROUTE,
  id: 'rota-do-portao',
  driverId: ACCOUNT_B,
  campusId: 'curitiba',
  neighborhood: 'Portão',
  meetingPoint: 'Terminal do Portão',
  weekdays: [2, 4],
  departureTime: '06:50',
  seats: 2,
};
const ACCOUNT_B_CARD = ['Portão → Curitiba', 'ter e qui', '06:50', '2 vagas'];

const LOADING = 'Carregando as suas rotas…';
const NO_ROUTES = 'Você ainda não publicou nenhuma rota';
const LOAD_FAILED = 'Não foi possível carregar as suas rotas. Tente de novo.';

// A busca das rotas ativas de uma conta, conferida pelo nome de cada parâmetro, e não pela URL
// inteira, que muda com a ordem deles.
function isActiveRoutesSearchOf(driverId: string): (request: HttpRequest<unknown>) => boolean {
  return (request) =>
    request.method === 'GET' &&
    request.url === FIXED_ROUTES_URL &&
    request.params.get('driverId') === driverId &&
    request.params.get('status') === 'active';
}

// Qualquer busca de rotas, de qualquer conta ou de conta nenhuma.
function isFixedRoutesSearch(request: HttpRequest<unknown>): boolean {
  return request.method === 'GET' && request.url === FIXED_ROUTES_URL;
}

describe('MyRoutes', () => {
  let harness: RouterTestingHarness;
  let httpTesting: HttpTestingController;
  let page: HTMLElement;

  // O app inteiro, com a casca e o menu. A configuração é a do app (app.config.ts), que entrega o
  // id da URL à tela da rota aberta pelo cartão. O teste faz o papel do servidor. Na tela da rota,
  // as "Próximas viagens" só são desenhadas quando a pessoa desce até elas (`@defer (on viewport)`),
  // e o jsdom não sabe o que está na tela (não tem `IntersectionObserver`): aqui ninguém desce, e o
  // bloco fica fechado. O cliente do Supabase é o falso, com a sessão guardada da conta A, dona das
  // rotas. O app abre direto em "Minhas rotas", a tela de quem já entrou (US02, CA11), e a busca
  // dela fica esperando: cada teste a responde do jeito que quer (lista vazia, duas rotas, falha).
  // Só o primeiro teste chega à lista pelo menu, vindo de outra tela (CA16).
  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        provideFakeSupabase({ session: fakeSession(ACCOUNT_A) }),
      ],
      deferBlockBehavior: DeferBlockBehavior.Manual,
    });
    httpTesting = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/minhas-rotas');
    page = harness.fixture.nativeElement as HTMLElement;
  });

  // Nenhuma requisição pode sobrar sem ter sido conferida pelo teste.
  afterEach(() => httpTesting.verify());

  async function tap(element: HTMLElement | null | undefined): Promise<void> {
    expect(element).toBeTruthy();
    element?.click();
    await harness.fixture.whenStable();
  }

  function menuLink(label: string): HTMLAnchorElement | undefined {
    return Array.from(page.querySelectorAll<HTMLAnchorElement>('app-side-nav a')).find(
      (link) => link.textContent?.trim() === label,
    );
  }

  function menuButton(label: string): HTMLButtonElement | undefined {
    return Array.from(page.querySelectorAll<HTMLButtonElement>('app-side-nav button')).find(
      (button) => button.textContent?.trim() === label,
    );
  }

  // Abre "Minhas rotas" pelo menu, como a pessoa faz (CA16).
  function openFromMenu(): Promise<void> {
    return tap(menuLink('Minhas rotas'));
  }

  // O campo do palco é achado pelo rótulo, como a pessoa o enxerga na tela.
  async function fillIn(label: string, value: string): Promise<void> {
    const input = Array.from(page.querySelectorAll<HTMLLabelElement>('main label')).find(
      (element) => element.textContent?.trim() === label,
    )?.control;
    expect(input, `campo "${label}"`).toBeInstanceOf(HTMLInputElement);
    (input as HTMLInputElement).value = value;
    input?.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
  }

  // Entra pela tela de entrar, como a pessoa faz (US02, CA1). A resposta do Supabase (aqui, do
  // falso) chega por uma Promise que o Angular não acompanha: o `setTimeout` deixa a resposta
  // chegar, e o `whenStable` seguinte termina a navegação.
  async function signIn(email: string, password: string): Promise<void> {
    await fillIn('E-mail institucional', email);
    await fillIn('Senha', password);
    await tap(byText<HTMLButtonElement>('button', 'Entrar'));
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
  }

  // A busca sai com a conta que entrou: a conta A, se o teste não disser outra.
  async function answerActiveRoutes(
    respond: (request: TestRequest) => void,
    driverId = ACCOUNT_A,
  ): Promise<void> {
    respond(httpTesting.expectOne(isActiveRoutesSearchOf(driverId)));
    await harness.fixture.whenStable();
  }

  // O cartão mostra o nome do campus, e a rota só tem o id dele.
  async function answerCampuses(
    respond: (request: TestRequest) => void = (request) => request.flush(CAMPUSES),
  ): Promise<void> {
    respond(httpTesting.expectOne({ method: 'GET', url: CAMPUSES_URL }));
    await harness.fixture.whenStable();
  }

  // As rotas ativas que o teste escolhe, com os nomes dos câmpus.
  async function answerWithRoutes(
    routes: (typeof TO_CAMPUS_ROUTE)[],
    driverId = ACCOUNT_A,
  ): Promise<void> {
    await answerActiveRoutes((request) => request.flush(routes), driverId);
    await answerCampuses();
  }

  function heading(): string | undefined {
    return page.querySelector('main h1')?.textContent?.trim();
  }

  function alertText(): string | undefined {
    return page.querySelector('main [role="alert"]')?.textContent?.trim();
  }

  // O elemento do palco achado pelo texto, como a pessoa o enxerga na tela. Só o palco: o menu tem
  // um link "Publicar uma rota fixa" com o mesmo texto.
  function byText<T extends HTMLElement>(selector: string, text: string): T | undefined {
    return Array.from(page.querySelectorAll<T>(`main ${selector}`)).find(
      (candidate) => candidate.textContent?.trim() === text,
    );
  }

  // Os cartões das rotas, um por item da lista.
  function cards(): HTMLButtonElement[] {
    return Array.from(page.querySelectorAll<HTMLButtonElement>('main li button'));
  }

  // O que cada cartão mostra, parte por parte, como a pessoa lê.
  function cardContents(): string[][] {
    return cards().map((card) =>
      Array.from(card.children).map((part) => part.textContent?.trim() ?? ''),
    );
  }

  // CA16: carregar é buscar as rotas e os nomes dos câmpus delas. Enquanto qualquer uma das duas
  // buscas não volta, a tela avisa que está carregando. A pessoa chega pelo menu, vindo de outra
  // tela: o teste responde à abertura do app e vai para a de publicar ("Publicar uma rota fixa", que
  // pede os câmpus), porque tocar no link da tela que já está aberta não navega, e nenhuma busca
  // nova sairia.
  it('abre pelo menu e mostra "Carregando as suas rotas…" até as rotas e os câmpus chegarem', async () => {
    await answerWithRoutes([]);
    await tap(menuLink('Publicar uma rota fixa'));
    await answerCampuses();
    // Antes do toque, a pessoa está em outra tela: é o toque que abre "Minhas rotas".
    expect(TestBed.inject(Router).url).toBe('/minhas-rotas/nova');

    await openFromMenu();

    expect(TestBed.inject(Router).url).toBe('/minhas-rotas');
    expect(heading()).toBe('Minhas rotas');
    expect(byText('p', LOADING)).toBeDefined();

    await answerActiveRoutes((request) => request.flush([TO_CAMPUS_ROUTE]));
    expect(byText('p', LOADING)).toBeDefined();
    expect(cards()).toHaveLength(0);

    await answerCampuses();
    expect(byText('p', LOADING)).toBeUndefined();
    expect(cards()).toHaveLength(1);
  });

  // CA16
  it('mostra um cartão por rota ativa, com o sentido, os dias, o horário e as vagas, na ordem do servidor', async () => {
    await answerWithRoutes([TO_CAMPUS_ROUTE, FROM_CAMPUS_ROUTE]);

    expect(cardContents()).toEqual(TWO_CARDS);
    expect(byText('p', NO_ROUTES)).toBeUndefined();
    expect(alertText()).toBeUndefined();
  });

  // CA16: tocar no cartão abre a tela da rota, que busca a rota pelo id e o nome do campus dela; o
  // teste faz o papel do servidor nas duas buscas.
  it('abre a tela da rota ao tocar no cartão dela', async () => {
    await answerWithRoutes([TO_CAMPUS_ROUTE, FROM_CAMPUS_ROUTE]);

    await tap(cards()[1]);

    expect(TestBed.inject(Router).url).toBe('/rotas/rota-do-batel');
    httpTesting
      .expectOne({ method: 'GET', url: `${FIXED_ROUTES_URL}/rota-do-batel` })
      .flush(FROM_CAMPUS_ROUTE);
    await harness.fixture.whenStable();
    await answerCampuses();
    expect(heading()).toBe('Curitiba → Batel');
  });

  // CA16
  it('avisa "Você ainda não publicou nenhuma rota" e oferece o link "Publicar uma rota fixa" quando não há rota ativa', async () => {
    await answerWithRoutes([]);

    expect(byText('p', NO_ROUTES)).toBeDefined();
    expect(byText<HTMLAnchorElement>('a', 'Publicar uma rota fixa')?.getAttribute('href')).toBe(
      '/minhas-rotas/nova',
    );
    expect(cards()).toHaveLength(0);
    expect(alertText()).toBeUndefined();
  });

  // CA13 da US02: a lista é da conta que entrou. No mesmo navegador (o computador da faculdade), a
  // conta A sai pelo "Sair" do menu, que leva a `/entrar` (US02, CA8), e a conta B entra por lá:
  // "Minhas rotas" abre de novo, com a busca da conta B, e as rotas da A não aparecem.
  it('busca as rotas da conta que entrou e, quando ela sai e outra conta entra no mesmo navegador, só as da outra', async () => {
    await answerWithRoutes([TO_CAMPUS_ROUTE, FROM_CAMPUS_ROUTE]);
    expect(cardContents()).toEqual(TWO_CARDS);

    await tap(menuButton('Sair'));

    expect(TestBed.inject(Router).url).toBe('/entrar');
    expect(cards()).toHaveLength(0);
    httpTesting.expectNone(isFixedRoutesSearch);

    TestBed.inject(FakeSupabase).answerSignIn({ session: fakeSession(ACCOUNT_B) });
    await signIn('bia@utfpr.edu.br', 'carona2026');

    expect(TestBed.inject(Router).url).toBe('/minhas-rotas');
    expect(byText('p', LOADING)).toBeDefined();
    await answerWithRoutes([ACCOUNT_B_ROUTE], ACCOUNT_B);

    expect(cardContents()).toEqual([ACCOUNT_B_CARD]);
  });

  // CA13 da US02: a busca nunca sai sem dono. Se a sessão acaba com a tela aberta (a pessoa saiu
  // em outra aba), o app a leva para `/entrar`, com o caminho de volta (US02, CA8), e nenhuma busca
  // sai.
  it('não busca rota nenhuma quando a sessão acaba com a tela aberta, e leva a pessoa para /entrar', async () => {
    await answerWithRoutes([TO_CAMPUS_ROUTE]);

    TestBed.inject(FakeSupabase).emit('SIGNED_OUT', null);
    await harness.fixture.whenStable();

    httpTesting.expectNone(isFixedRoutesSearch);
    expect(TestBed.inject(Router).url).toBe('/entrar?voltar=%2Fminhas-rotas');
    expect(heading()).toBe('Entrar');
    expect(cards()).toHaveLength(0);
  });

  // CA16: carregar é buscar as rotas e os nomes dos câmpus delas; a falha de qualquer uma das duas,
  // sem conexão ou com erro do servidor, é a falha da busca. A nova tentativa é uma nova busca, que
  // pode dar certo.
  it.each([
    [
      'a busca das rotas fica sem conexão',
      () => answerActiveRoutes((request) => request.error(new ProgressEvent('error'))),
    ],
    [
      'o servidor responde erro na busca das rotas',
      () =>
        answerActiveRoutes((request) =>
          request.flush(null, { status: 500, statusText: 'Internal Server Error' }),
        ),
    ],
    [
      'a busca dos câmpus fica sem conexão',
      async () => {
        await answerActiveRoutes((request) => request.flush([TO_CAMPUS_ROUTE]));
        await answerCampuses((request) => request.error(new ProgressEvent('error')));
      },
    ],
    [
      'o servidor responde erro na busca dos câmpus',
      async () => {
        await answerActiveRoutes((request) => request.flush([TO_CAMPUS_ROUTE]));
        await answerCampuses((request) =>
          request.flush(null, { status: 500, statusText: 'Internal Server Error' }),
        );
      },
    ],
  ])(
    'quando %s, avisa que não carregou e "Tentar de novo" busca as rotas outra vez',
    async (_, fail) => {
      await fail();

      expect(alertText()).toBe(LOAD_FAILED);
      expect(byText('p', LOADING)).toBeUndefined();
      expect(cards()).toHaveLength(0);

      await tap(byText<HTMLButtonElement>('button', 'Tentar de novo'));
      expect(alertText()).toBeUndefined();
      expect(byText('p', LOADING)).toBeDefined();
      await answerWithRoutes([TO_CAMPUS_ROUTE, FROM_CAMPUS_ROUTE]);

      expect(alertText()).toBeUndefined();
      expect(byText<HTMLButtonElement>('button', 'Tentar de novo')).toBeUndefined();
      expect(cardContents()).toEqual(TWO_CARDS);
    },
  );
});
