import { Location } from '@angular/common';
import { HttpRequest } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../../../app.config';
import {
  FakeSupabase,
  fakeSession,
  provideFakeSupabase,
} from '../../../core/auth/testing/fake-supabase';
import {
  FIXED_ROUTES_URL,
  FixedRouteRow,
  fixedRouteRow,
  isActiveRoutesSearchOf,
  isCampusesList,
  isRouteById,
  isRouteCloseOf,
  isRouteRemovalOf,
  isRouteUpdateOf,
  whenRequested,
} from '../../../core/data/testing/fixed-routes-requests';

// O id da conta que entrou, como o Supabase Auth o cria: um UUID (architecture.md §5.1).
const ACCOUNT_A = '3f6c1a52-8e4b-4d27-9c1e-5a7b2d9e0f13';

// Os 13 câmpus da UTFPR, como o servidor os devolve.
const CAMPUS_NAMES = [
  'Apucarana',
  'Campo Mourão',
  'Cornélio Procópio',
  'Curitiba',
  'Dois Vizinhos',
  'Francisco Beltrão',
  'Guarapuava',
  'Londrina',
  'Medianeira',
  'Pato Branco',
  'Ponta Grossa',
  'Santa Helena',
  'Toledo',
];
const CAMPUSES = CAMPUS_NAMES.map((name, index) => ({ id: `${index + 1}`, name, city: name }));

// O id do câmpus de Guarapuava, como o servidor o devolve.
const GUARAPUAVA_ID = CAMPUSES.find(({ name }) => name === 'Guarapuava')?.id;

// A busca das rotas ativas da conta que entrou, que o envio confere antes de gravar (CA12).
const isActiveRoutesSearch = isActiveRoutesSearchOf(ACCOUNT_A);

// Uma rota ativa da conta que entrou, já gravada, como o servidor a devolve (a linha da tabela,
// com as colunas em snake_case e a hora com os segundos): do Centro, segunda, quarta e sexta às
// 07:30.
const ACTIVE_ROUTE = fixedRouteRow({
  id: 'rota-do-centro',
  driver_id: ACCOUNT_A,
  campus_id: GUARAPUAVA_ID,
});

// O aviso da rota nova que coincide com a rota do Centro, com os dados dela (CA12).
const CONFLICT_MESSAGE = 'Esta rota coincide com a sua rota de Centro (seg, qua e sex às 07:30)';

// A rota que os testes de editar abrem (US11), como o servidor a devolve: da conta que entrou, de
// volta, do campus de Guarapuava para o Centro, segunda, quarta e sexta às 07:30, com 3 vagas. O
// rateio gravado não tem campo no formulário: ele existe aqui para provar que salvar não o apaga.
const ROUTE_TO_EDIT = fixedRouteRow({
  id: 'rota-a-editar',
  driver_id: ACCOUNT_A,
  campus_id: GUARAPUAVA_ID,
  direction: 'from_campus',
  suggested_fare_cents: 1250,
});

// O endereço da tela de editar dessa rota.
const EDIT_URL = '/minhas-rotas/rota-a-editar/editar';

// A gravação da edição dessa rota: o `PUT` na linha do id dela.
const isEditedRouteUpdate = isRouteUpdateOf('rota-a-editar');

// Outra rota ativa da mesma conta, da Vila Carli, terça e quinta às 18:00, e o aviso da edição que
// coincide com ela, com os dados dela (US11, CA7).
const OTHER_ACTIVE_ROUTE = fixedRouteRow({
  id: 'rota-da-vila-carli',
  driver_id: ACCOUNT_A,
  campus_id: GUARAPUAVA_ID,
  neighborhood: 'Vila Carli',
  meeting_point: 'Praça da Catedral',
  weekdays: [2, 4],
  departure_time: '18:00:00',
});
const EDIT_CONFLICT_MESSAGE =
  'Esta rota coincide com a sua rota de Vila Carli (ter e qui às 18:00)';

// O aviso da gravação da edição que falhou (US11, CA8).
const SAVE_FAILED = 'Não foi possível salvar as alterações. Tente de novo.';

// Uma das duas ações que ficam abaixo do formulário de editar e tiram a rota da lista: os textos
// dela, como estão na spec (US11, CA9 a CA11), e o papel do servidor na confirmação.
interface RouteActionCase {
  trigger: string;
  question: string;
  confirm: string;
  confirming: string;
  failed: string;
  // A requisição que a confirmação envia, o corpo dela e as linhas que o banco devolve.
  isRequest: (request: HttpRequest<unknown>) => boolean;
  body: unknown;
  answer: FixedRouteRow[];
  // Para onde a pessoa vai depois, e o aviso que ela vê lá.
  doneUrl: string;
  doneNotice: string;
}

// Encerrar guarda a rota no histórico: o `PATCH` muda o estado e põe a data do encerramento, o
// instante do toque, em ISO 8601 (CA9). Excluir apaga a linha: o `DELETE` não tem corpo (CA10).
const ROUTE_ACTIONS: RouteActionCase[] = [
  {
    trigger: 'Encerrar rota',
    question: 'Encerrar esta rota? Ela sai da sua lista e fica guardada no histórico.',
    confirm: 'Sim, encerrar',
    confirming: 'Encerrando…',
    failed: 'Não foi possível encerrar a rota. Tente de novo.',
    isRequest: isRouteCloseOf('rota-a-editar'),
    body: {
      status: 'closed',
      closed_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
    },
    answer: [{ ...ROUTE_TO_EDIT, status: 'closed', closed_at: '2026-12-05T18:30:15+00:00' }],
    doneUrl: '/minhas-rotas?aviso=rota-encerrada',
    doneNotice: 'Rota encerrada',
  },
  {
    trigger: 'Excluir rota',
    question: 'Excluir esta rota? Ela é apagada de vez, e não dá para desfazer.',
    confirm: 'Sim, excluir',
    confirming: 'Excluindo…',
    failed: 'Não foi possível excluir a rota. Tente de novo.',
    isRequest: isRouteRemovalOf('rota-a-editar'),
    body: null,
    answer: [ROUTE_TO_EDIT],
    doneUrl: '/minhas-rotas?aviso=rota-excluida',
    doneNotice: 'Rota excluída',
  },
];

// Os dois botões que abrem as perguntas, na ordem da tela, e o que fecha qualquer uma delas.
const ACTION_TRIGGERS = ROUTE_ACTIONS.map(({ trigger }) => trigger);
const KEEP_ROUTE = 'Manter a rota';

// O que a tela mostra quando o servidor não acha a rota a encerrar ou a excluir (US11, CA11).
const ROUTE_GONE = 'Não achamos esta rota. Ela pode já ter sido encerrada ou excluída.';

// O id de outra conta: a rota dela não abre na tela de editar de quem entrou (US11, CA12).
const ACCOUNT_B = 'b84d0e7a-2c91-4f5e-a6d3-1e9c7b4a2f68';

// As duas formas de uma requisição falhar: sem conexão (o navegador nem recebe resposta) ou com
// erro do servidor.
const FAILURES: [string, (request: TestRequest) => void][] = [
  ['sem conexão', (request) => request.error(new ProgressEvent('error'))],
  [
    'com erro do servidor',
    (request) => request.flush(null, { status: 500, statusText: 'Internal Server Error' }),
  ],
];

// O que a tela mostra nos oito campos; nos grupos (Sentido e Dias da semana), as opções marcadas.
interface FormState {
  campus: string;
  direction: string[];
  postalCode: string;
  neighborhood: string;
  meetingPoint: string;
  weekdays: string[];
  departureTime: string;
  seats: string;
}

// O formulário como ele abre: nada escolhido, a não ser o sentido "Vou para o campus" (CA1).
const BLANK_FORM: FormState = {
  campus: '',
  direction: ['Vou para o campus'],
  postalCode: '',
  neighborhood: '',
  meetingPoint: '',
  weekdays: [],
  departureTime: '',
  seats: '',
};

// O formulário de editar como ele abre: os dados da rota, e o CEP em branco, porque ele não é
// gravado (US11, CA5).
const EDIT_FORM: FormState = {
  campus: `${GUARAPUAVA_ID}`,
  direction: ['Volto do campus'],
  postalCode: '',
  neighborhood: 'Centro',
  meetingPoint: 'Frente da Padaria Central',
  weekdays: ['Segunda', 'Quarta', 'Sexta'],
  departureTime: '07:30',
  seats: '3',
};

// A dica do Ponto de encontro, que a tela mostra desde que abre (CA4).
const MEETING_POINT_HINT =
  'Um lugar público, como a frente de uma padaria. Nunca o endereço da sua casa.';

// Os dias que a tela oferece, de segunda a sábado (CA1).
const WEEKDAY_LABELS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

// A mesma frase para Vagas abaixo de 1, acima de 4 ou com número quebrado (CA7).
const SEATS_RANGE_MESSAGE = 'Uma rota tem de 1 a 4 vagas';

// Os campos de texto de uma rota válida, cada um com um valor que todas as regras aceitam.
const VALID_TEXT_FIELDS: [label: string, value: string][] = [
  ['Bairro', 'Centro'],
  ['Ponto de encontro', 'Frente da Padaria Central'],
  ['Horário de saída', '07:30'],
  ['Vagas', '3'],
];

// O rótulo do campo CEP, que a pessoa enxerga na tela (CA1).
const POSTAL_CODE = 'CEP do bairro (opcional)';

// Os dois avisos da busca do CEP. Não são erro de validação: não marcam o campo (CA8).
const POSTAL_CODE_NOT_FOUND = 'Não achamos este CEP. Digite o bairro.';
const POSTAL_CODE_LOOKUP_FAILED = 'Não deu para buscar o CEP agora. Digite o bairro.';

// O endereço do ViaCEP para um CEP, só com os 8 números, como a API pede.
function viaCepUrl(digits: string): string {
  return `https://viacep.com.br/ws/${digits}/json/`;
}

// A resposta do ViaCEP para um CEP que existe. Da resposta, a tela só usa o bairro.
function viaCepAddress(bairro: string): Record<string, string> {
  return { logradouro: 'Rua XV de Novembro', bairro, localidade: 'Guarapuava', uf: 'PR' };
}

// Gravar é qualquer requisição que não seja leitura.
function isWrite(request: HttpRequest<unknown>): boolean {
  return request.method !== 'GET';
}

describe('RouteForm', () => {
  let harness: RouterTestingHarness;
  let httpTesting: HttpTestingController;
  let page: HTMLElement;

  // O app inteiro, com a casca e o menu: a tela é aberta pelo menu, como a pessoa faz (CA1). A
  // configuração é a do app (app.config.ts), que entrega o id da URL à tela da rota aberta depois
  // do envio (CA9). O teste faz o papel do servidor. Na tela da rota, as "Próximas viagens" só são
  // desenhadas quando a pessoa desce até elas (`@defer (on viewport)`), e o jsdom não sabe o que
  // está na tela (não tem `IntersectionObserver`): aqui ninguém desce, e o bloco fica fechado.
  // O cliente do Supabase é o falso, com a sessão guardada da conta A, quem publica. O app abre em
  // "Minhas rotas", a tela de quem já entrou (US02, CA11), que busca as rotas da conta: o teste
  // responde a busca antes de a pessoa usar o menu.
  async function openApp(): Promise<void> {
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
    await answerMyRoutesList();
  }

  // A lista de "Minhas rotas" busca as rotas ativas da conta que entrou e, depois, os nomes dos
  // câmpus; o teste faz o papel do servidor, com as rotas que ele escolhe (nenhuma, se não disser).
  async function answerMyRoutesList(routes: FixedRouteRow[] = []): Promise<void> {
    httpTesting.expectOne(isActiveRoutesSearch).flush(routes);
    await harness.fixture.whenStable();
    httpTesting.expectOne(isCampusesList).flush(CAMPUSES);
    await harness.fixture.whenStable();
  }

  beforeEach(openApp);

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

  function heading(): string | undefined {
    return page.querySelector('main h1')?.textContent?.trim();
  }

  // Abre "Publicar uma rota fixa" pelo menu. A tela pede os câmpus ao abrir, e o teste faz o
  // papel do servidor.
  async function openFromMenu(): Promise<void> {
    await tap(menuLink('Publicar uma rota fixa'));
    httpTesting.expectOne(isCampusesList).flush(CAMPUSES);
    await harness.fixture.whenStable();
  }

  // O campo é achado pelo rótulo, como a pessoa o enxerga na tela.
  function field<T extends HTMLElement>(label: string, type: new () => T): T {
    const control = Array.from(page.querySelectorAll<HTMLLabelElement>('main label')).find(
      (element) => element.textContent?.trim() === label,
    )?.control;
    expect(control, `campo "${label}"`).toBeInstanceOf(type);
    return control as T;
  }

  // Sentido e Dias da semana são grupos de opções: o grupo é achado pela legenda, e cada opção
  // pelo próprio rótulo.
  function group(legend: string): HTMLFieldSetElement {
    const element = Array.from(page.querySelectorAll<HTMLFieldSetElement>('main fieldset')).find(
      (fieldset) => fieldset.querySelector('legend')?.textContent?.trim() === legend,
    );
    expect(element, `grupo "${legend}"`).toBeDefined();
    return element as HTMLFieldSetElement;
  }

  function choices(legend: string): HTMLLabelElement[] {
    return Array.from(group(legend).querySelectorAll('label'));
  }

  function choiceLabels(legend: string): string[] {
    return choices(legend).map((label) => label.textContent?.trim() ?? '');
  }

  function checkedChoices(legend: string): string[] {
    return choices(legend)
      .filter((label) => (label.control as HTMLInputElement | null)?.checked)
      .map((label) => label.textContent?.trim() ?? '');
  }

  function choice(legend: string, label: string): HTMLInputElement | null | undefined {
    return choices(legend).find((element) => element.textContent?.trim() === label)?.control as
      HTMLInputElement | null | undefined;
  }

  function formState(): FormState {
    return {
      campus: field('Campus', HTMLSelectElement).value,
      direction: checkedChoices('Sentido'),
      postalCode: field('CEP do bairro (opcional)', HTMLInputElement).value,
      neighborhood: field('Bairro', HTMLInputElement).value,
      meetingPoint: field('Ponto de encontro', HTMLInputElement).value,
      weekdays: checkedChoices('Dias da semana'),
      departureTime: field('Horário de saída', HTMLInputElement).value,
      seats: field('Vagas', HTMLInputElement).value,
    };
  }

  // As opções de câmpus, sem a que só pede para escolher.
  function campusOptions(): string[] {
    return Array.from(field('Campus', HTMLSelectElement).options)
      .filter((option) => option.value !== '')
      .map((option) => option.text.trim());
  }

  // O botão do palco é achado pelo texto, como a pessoa o enxerga na tela.
  function buttonNamed(label: string): HTMLButtonElement | undefined {
    return Array.from(page.querySelectorAll<HTMLButtonElement>('main button')).find(
      (element) => element.textContent?.trim() === label,
    );
  }

  // O botão do formulário de publicar...
  function submitButton(): HTMLButtonElement | undefined {
    return buttonNamed('Publicar rota');
  }

  // ... e o do formulário de editar (US11, CA5).
  function saveButton(): HTMLButtonElement | undefined {
    return buttonNamed('Salvar alterações');
  }

  // Os botões do palco que ficam fora do formulário, pelo texto e na ordem da tela: os das duas
  // ações da tela de editar e os da confirmação delas (US11, CA9 e CA10). Dentro do formulário, o
  // único botão é o de enviar.
  function actionButtons(): string[] {
    return Array.from(page.querySelectorAll<HTMLButtonElement>('main button'))
      .filter((button) => !button.closest('form'))
      .map((button) => button.textContent?.trim() ?? '');
  }

  // O parágrafo do palco achado pelo texto, como a pergunta de uma confirmação.
  function paragraph(text: string): HTMLParagraphElement | undefined {
    return Array.from(page.querySelectorAll<HTMLParagraphElement>('main p')).find(
      (element) => element.textContent?.trim() === text,
    );
  }

  // O aviso de erro do palco, que o leitor de tela anuncia sozinho (`role="alert"`).
  function alertText(): string | undefined {
    return page.querySelector('main [role="alert"]')?.textContent?.trim();
  }

  // Nenhum campo marcado como inválido e nenhum aviso do formulário.
  function expectNoMessages(): void {
    expect(page.querySelectorAll('main [aria-invalid="true"]')).toHaveLength(0);
    expect(page.querySelector('main [role="alert"]')).toBeNull();
  }

  async function chooseCampus(name: string): Promise<void> {
    const select = field('Campus', HTMLSelectElement);
    const option = Array.from(select.options).find((element) => element.text.trim() === name);
    expect(option, `câmpus "${name}"`).toBeDefined();
    select.value = option?.value ?? '';
    select.dispatchEvent(new Event('change'));
    await harness.fixture.whenStable();
  }

  async function fillIn(label: string, value: string): Promise<void> {
    const input = field(label, HTMLInputElement);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
  }

  // Sair do campo vale para qualquer um, inclusive a lista do Campus.
  async function leave(label: string): Promise<void> {
    field(label, HTMLElement).dispatchEvent(new Event('blur'));
    await harness.fixture.whenStable();
  }

  // Os textos que o campo (ou o grupo) anuncia como descrição (aria-describedby), na ordem: a dica,
  // se houver, e o aviso de erro.
  function descriptionsOf(element: HTMLElement): string[] {
    const ids = element.getAttribute('aria-describedby')?.split(' ') ?? [];
    return ids.map((id) => page.querySelector(`[id="${id}"]`)?.textContent?.trim() ?? '');
  }

  function descriptions(label: string): string[] {
    return descriptionsOf(field(label, HTMLElement));
  }

  function groupDescriptions(legend: string): string[] {
    return descriptionsOf(group(legend));
  }

  function isMarkedInvalid(label: string): boolean {
    return field(label, HTMLElement).getAttribute('aria-invalid') === 'true';
  }

  function isGroupMarkedInvalid(legend: string): boolean {
    return group(legend).getAttribute('aria-invalid') === 'true';
  }

  // Deixa a rota válida, menos o campo que o teste confere: assim o botão desligado prova a regra
  // dele. Ninguém sai de campo nenhum, então nenhum fica tocado e nenhum aviso aparece.
  async function fillInValidRouteExcept(skipped?: string): Promise<void> {
    if (skipped !== 'Campus') {
      await chooseCampus('Guarapuava');
    }
    for (const [label, value] of VALID_TEXT_FIELDS) {
      if (label !== skipped) {
        await fillIn(label, value);
      }
    }
    // Uma rota válida tem pelo menos um dia (CA5).
    if (skipped !== 'Dias da semana') {
      await tap(choice('Dias da semana', 'Segunda'));
    }
  }

  // A rota válida inteira, pronta para publicar.
  function fillInValidRoute(): Promise<void> {
    return fillInValidRouteExcept();
  }

  // Antes de gravar, o envio confere as rotas ativas da conta que entrou (CA12), e o teste faz o
  // papel do servidor nessa busca.
  async function answerActiveRoutes(routes: FixedRouteRow[]): Promise<void> {
    httpTesting.expectOne(isActiveRoutesSearch).flush(routes);
    await harness.fixture.whenStable();
  }

  // O teste faz o papel do banco na gravação: devolve a linha gravada, com as colunas que o app
  // mandou, o id que o banco inventa, o que ele preenche sozinho (`status`, `closed_at`,
  // `created_at`) e a hora com os segundos, que é como a coluna `time` volta.
  function publishedRow(sent: Partial<FixedRouteRow>): FixedRouteRow {
    return fixedRouteRow({
      ...sent,
      id: 'rota-nova',
      departure_time: `${sent.departure_time}:00`,
      created_at: '2026-11-25T10:00:00+00:00',
    });
  }

  // Depois do envio, a navegação para a tela da rota espera o resolver dela, que busca a rota pelo
  // id e o nome do campus dela antes de a tela abrir (US11, CA17). O teste faz o papel do servidor
  // nas duas buscas: ele espera cada requisição sair (`whenRequested`), e não o app parar, porque o
  // app só para quando a navegação termina.
  async function answerRouteScreen(route: FixedRouteRow): Promise<void> {
    (await whenRequested(httpTesting, isRouteById(route.id))).flush(route);
    (await whenRequested(httpTesting, isCampusesList)).flush(CAMPUSES);
    await harness.fixture.whenStable();
  }

  // Os dados da rota na tela dela, pelo rótulo de cada um, como a pessoa os lê.
  function routeDetails(): Record<string, string> {
    return Object.fromEntries(
      Array.from(page.querySelectorAll('main dl dt')).map((term) => [
        term.textContent?.trim() ?? '',
        term.nextElementSibling?.textContent?.trim() ?? '',
      ]),
    );
  }

  // Sair pelo menu é ir para "Minhas rotas", que busca a lista da conta. O "Criar conta" do menu
  // não serve: quem já entrou e o abre é levado para "Minhas rotas" (US02, CA11).
  async function leaveByMenu(): Promise<void> {
    await tap(menuLink('Minhas rotas'));
    await answerMyRoutesList();
  }

  // Fechar a aba apaga o app da memória; só o que estivesse guardado no navegador
  // (localStorage, sessionStorage) passaria para a próxima vez. Por isso a aba fechada é o
  // TestBed desmontado, e a aba nova, outro TestBed, no mesmo navegador de teste.
  async function closeTabAndReopen(): Promise<void> {
    harness.fixture.destroy();
    httpTesting.verify();
    TestBed.resetTestingModule();
    await openApp();
  }

  // CA1
  it('abre pelo menu com os oito campos, os 13 câmpus, nenhuma mensagem e o botão desligado', async () => {
    await openFromMenu();

    expect(TestBed.inject(Router).url).toBe('/minhas-rotas/nova');
    expect(page.querySelector('main h1')?.textContent?.trim()).toBe('Publicar uma rota fixa');
    expect(formState()).toEqual(BLANK_FORM);
    expect(campusOptions()).toEqual(CAMPUS_NAMES);
    expect(choiceLabels('Sentido')).toEqual(['Vou para o campus', 'Volto do campus']);
    expect(choiceLabels('Dias da semana')).toEqual(WEEKDAY_LABELS);
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);
  });

  // CA17
  it.each([
    ['pelo menu', leaveByMenu],
    ['fechando a aba', closeTabAndReopen],
  ])(
    'volta em branco, sem mensagens e sem gravar nada, depois de sair %s no meio do preenchimento',
    async (_, leaveScreen) => {
      await openFromMenu();
      await chooseCampus('Guarapuava');
      await tap(choice('Sentido', 'Volto do campus'));
      await fillIn('Bairro', 'Centro');
      await tap(choice('Dias da semana', 'Quarta'));
      await leave('Ponto de encontro');
      expect(formState()).not.toEqual(BLANK_FORM);

      await leaveScreen();
      expect(page.querySelector('main h1')?.textContent?.trim()).not.toBe('Publicar uma rota fixa');
      await openFromMenu();

      expect(formState()).toEqual(BLANK_FORM);
      expectNoMessages();
      httpTesting.expectNone(isWrite);
    },
  );

  // CA2
  it('avisa ao sair do Campus sem escolher nenhum, mantém o botão desligado e tira o aviso quando um campus é escolhido', async () => {
    await openFromMenu();
    await fillInValidRouteExcept('Campus');
    expectNoMessages();

    await leave('Campus');

    expect(descriptions('Campus')).toEqual(['Uma das pontas precisa ser um campus da UTFPR']);
    expect(isMarkedInvalid('Campus')).toBe(true);
    expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);

    await chooseCampus('Guarapuava');

    expect(descriptions('Campus')).toEqual([]);
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA3: vazio, só com espaços, com 2 caracteres e com 2 cercados de espaços.
  it.each([
    ['', 'Informe o bairro da outra ponta'],
    ['   ', 'Informe o bairro da outra ponta'],
    ['Ce', 'O bairro precisa ter pelo menos 3 letras'],
    ['  Ce  ', 'O bairro precisa ter pelo menos 3 letras'],
  ])(
    'recusa o Bairro %j ao sair do campo, avisa "%s" e mantém o botão desligado',
    async (value, message) => {
      await openFromMenu();
      await fillInValidRouteExcept('Bairro');
      await fillIn('Bairro', value);
      expectNoMessages();

      await leave('Bairro');

      expect(descriptions('Bairro')).toEqual([message]);
      expect(isMarkedInvalid('Bairro')).toBe(true);
      expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);
    },
  );

  // CA3
  it('tira o aviso do Bairro quando ele chega a 3 caracteres e liga o botão', async () => {
    await openFromMenu();
    await fillInValidRouteExcept('Bairro');
    await fillIn('Bairro', 'Ce');
    await leave('Bairro');
    expect(descriptions('Bairro')).toEqual(['O bairro precisa ter pelo menos 3 letras']);

    await fillIn('Bairro', 'Cen');
    await leave('Bairro');

    expect(descriptions('Bairro')).toEqual([]);
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA4: a dica não é erro, então não marca o campo nem vira alerta.
  it('mostra a dica do Ponto de encontro desde que a tela abre, sem marcar o campo como errado', async () => {
    await openFromMenu();

    expect(descriptions('Ponto de encontro')).toEqual([MEETING_POINT_HINT]);
    expectNoMessages();
  });

  // CA4: vazio, só com espaços e com 4 caracteres.
  it.each([
    ['', 'Descreva o ponto de encontro'],
    ['   ', 'Descreva o ponto de encontro'],
    ['Praç', 'Descreva o ponto de encontro com pelo menos 5 caracteres'],
  ])(
    'recusa o Ponto de encontro %j ao sair do campo, avisa "%s", mantém a dica e o botão desligado',
    async (value, message) => {
      await openFromMenu();
      await fillInValidRouteExcept('Ponto de encontro');
      await fillIn('Ponto de encontro', value);
      expectNoMessages();

      await leave('Ponto de encontro');

      expect(descriptions('Ponto de encontro')).toEqual([MEETING_POINT_HINT, message]);
      expect(isMarkedInvalid('Ponto de encontro')).toBe(true);
      expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);
    },
  );

  // CA4
  it('tira o aviso do Ponto de encontro quando ele chega a 5 caracteres e liga o botão', async () => {
    await openFromMenu();
    await fillInValidRouteExcept('Ponto de encontro');
    await fillIn('Ponto de encontro', 'Praç');
    await leave('Ponto de encontro');
    expect(descriptions('Ponto de encontro')).toEqual([
      MEETING_POINT_HINT,
      'Descreva o ponto de encontro com pelo menos 5 caracteres',
    ]);

    await fillIn('Ponto de encontro', 'Praça');
    await leave('Ponto de encontro');

    expect(descriptions('Ponto de encontro')).toEqual([MEETING_POINT_HINT]);
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA5: o aviso dos dias aparece no primeiro toque numa caixa, não ao sair do grupo.
  it('aceita um dia, avisa quando o único dia é desmarcado, mantém o botão desligado e tira o aviso quando um dia é marcado', async () => {
    await openFromMenu();
    await fillInValidRouteExcept('Dias da semana');
    expectNoMessages();

    await tap(choice('Dias da semana', 'Segunda'));

    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);

    await tap(choice('Dias da semana', 'Segunda'));

    expect(groupDescriptions('Dias da semana')).toEqual(['Escolha pelo menos um dia da semana']);
    expect(isGroupMarkedInvalid('Dias da semana')).toBe(true);
    expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);

    await tap(choice('Dias da semana', 'Quarta'));

    expect(groupDescriptions('Dias da semana')).toEqual([]);
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA5
  it('aceita cinco dias, avisa ao marcar o sexto, mantém o botão desligado e tira o aviso quando volta a cinco', async () => {
    await openFromMenu();
    await fillInValidRouteExcept('Dias da semana');
    for (const label of WEEKDAY_LABELS.slice(0, 5)) {
      await tap(choice('Dias da semana', label));
    }

    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);

    await tap(choice('Dias da semana', 'Sábado'));

    expect(groupDescriptions('Dias da semana')).toEqual(['Uma rota tem no máximo 5 dias']);
    expect(isGroupMarkedInvalid('Dias da semana')).toBe(true);
    expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);

    await tap(choice('Dias da semana', 'Segunda'));

    expect(groupDescriptions('Dias da semana')).toEqual([]);
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA6
  it('avisa ao sair do Horário de saída vazio, mantém o botão desligado e tira o aviso quando o horário é informado', async () => {
    await openFromMenu();
    await fillInValidRouteExcept('Horário de saída');
    expectNoMessages();

    await leave('Horário de saída');

    expect(descriptions('Horário de saída')).toEqual(['Informe o horário de saída']);
    expect(isMarkedInvalid('Horário de saída')).toBe(true);
    expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);

    await fillIn('Horário de saída', '07:30');
    await leave('Horário de saída');

    expect(descriptions('Horário de saída')).toEqual([]);
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA7: vazio, abaixo de 1, acima de 4 e número quebrado. O campo numérico do navegador entrega o
  // 2,5 digitado como "2.5", com ponto, seja qual for a língua do aparelho.
  it.each([
    ['', 'Informe quantas vagas o carro oferece'],
    ['0', SEATS_RANGE_MESSAGE],
    ['5', SEATS_RANGE_MESSAGE],
    ['2.5', SEATS_RANGE_MESSAGE],
  ])(
    'recusa Vagas %j ao sair do campo, avisa "%s" e mantém o botão desligado',
    async (value, message) => {
      await openFromMenu();
      await fillInValidRouteExcept('Vagas');
      await fillIn('Vagas', value);
      expectNoMessages();

      await leave('Vagas');

      expect(descriptions('Vagas')).toEqual([message]);
      expect(isMarkedInvalid('Vagas')).toBe(true);
      expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);
    },
  );

  // CA7: 1 e 4 são as pontas da faixa.
  it.each(['1', '4'])('tira o aviso de Vagas com %j e liga o botão', async (value) => {
    await openFromMenu();
    await fillInValidRouteExcept('Vagas');
    await fillIn('Vagas', '5');
    await leave('Vagas');
    expect(descriptions('Vagas')).toEqual([SEATS_RANGE_MESSAGE]);

    await fillIn('Vagas', value);
    await leave('Vagas');

    expect(descriptions('Vagas')).toEqual([]);
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA3 e CA4: o navegador não deixa digitar além do limite do campo.
  it.each([
    ['Bairro', 60],
    ['Ponto de encontro', 120],
  ])('não deixa digitar no %s mais de %i caracteres', async (label, maxLength) => {
    await openFromMenu();

    expect(field(label, HTMLInputElement).maxLength).toBe(maxLength);
  });

  // O teste faz o papel do ViaCEP: responde à busca do CEP com os 8 números.
  async function answerPostalCode(
    digits: string,
    respond: (request: TestRequest) => void,
  ): Promise<void> {
    respond(httpTesting.expectOne({ method: 'GET', url: viaCepUrl(digits) }));
    await harness.fixture.whenStable();
  }

  function neighborhoodValue(): string {
    return field('Bairro', HTMLInputElement).value;
  }

  // Todos os campos preenchidos, cada um com um valor diferente do que a tela abre: o sentido da
  // volta, o CEP (que preenche o Bairro pelo ViaCEP), o ponto de encontro com espaços nas pontas e
  // mais de um dia.
  async function fillInEveryField(): Promise<void> {
    await chooseCampus('Guarapuava');
    await tap(choice('Sentido', 'Volto do campus'));
    await fillIn(POSTAL_CODE, '85010-000');
    await answerPostalCode('85010000', (request) => request.flush(viaCepAddress('Centro')));
    await fillIn('Ponto de encontro', '  Frente da Padaria Central ');
    for (const label of ['Segunda', 'Quarta', 'Sexta']) {
      await tap(choice('Dias da semana', label));
    }
    await fillIn('Horário de saída', '07:30');
    await fillIn('Vagas', '3');
  }

  // CA8: a busca sai quando o CEP fica completo, sem esperar a pessoa sair do campo.
  it.each(['85010-000', '85010000'])(
    'preenche o Bairro com o bairro do CEP %j assim que os 8 números são digitados',
    async (value) => {
      await openFromMenu();
      await fillInValidRouteExcept('Bairro');

      await fillIn(POSTAL_CODE, value);
      await answerPostalCode('85010000', (request) => request.flush(viaCepAddress('Santa Cruz')));

      expect(neighborhoodValue()).toBe('Santa Cruz');
      expect(descriptions(POSTAL_CODE)).toEqual([]);
      expectNoMessages();
      expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
    },
  );

  // CA8: o CEP só ajuda; quem decide o bairro é a pessoa.
  it('deixa editar o Bairro preenchido pelo CEP', async () => {
    await openFromMenu();
    await fillIn(POSTAL_CODE, '85010-000');
    await answerPostalCode('85010000', (request) => request.flush(viaCepAddress('Santa Cruz')));

    const neighborhood = field('Bairro', HTMLInputElement);
    expect(neighborhood.readOnly).toBe(false);
    expect(neighborhood.disabled).toBe(false);

    await fillIn('Bairro', 'Vila Carli');
    await leave('Bairro');

    expect(neighborhoodValue()).toBe('Vila Carli');
    expectNoMessages();
  });

  // CA3 e CA8: o Bairro não guarda mais de 60 caracteres, nem quando eles vêm do ViaCEP.
  it('corta em 60 caracteres o bairro do CEP que passa do limite do campo', async () => {
    const longNeighborhood = 'Conjunto Habitacional Jardim das Américas '.repeat(2);
    await openFromMenu();
    await fillInValidRouteExcept('Bairro');

    await fillIn(POSTAL_CODE, '85010-000');
    await answerPostalCode('85010000', (request) => request.flush(viaCepAddress(longNeighborhood)));

    expect(neighborhoodValue()).toBe(longNeighborhood.slice(0, 60));
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA3 e CA8: o aviso do Bairro segue a regra de todos os campos, e só aparece depois que a
  // pessoa sai do Bairro, mesmo quando foi o CEP que o preencheu.
  it('só avisa do bairro curto vindo do CEP depois que a pessoa sai do Bairro', async () => {
    await openFromMenu();
    await fillInValidRouteExcept('Bairro');

    await fillIn(POSTAL_CODE, '01001-000');
    await answerPostalCode('01001000', (request) => request.flush(viaCepAddress('Sé')));

    expect(neighborhoodValue()).toBe('Sé');
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);

    await leave('Bairro');

    expect(descriptions('Bairro')).toEqual(['O bairro precisa ter pelo menos 3 letras']);
  });

  // CA8: números de menos, de mais e letra não são CEP, e nada é buscado.
  it.each(['8501000', '850100001', '85010-0a0'])(
    'recusa o CEP %j ao sair do campo, avisa "O CEP tem 8 números", não busca e mantém o botão desligado',
    async (value) => {
      await openFromMenu();
      await fillInValidRouteExcept(POSTAL_CODE);
      await fillIn(POSTAL_CODE, value);
      expectNoMessages();

      await leave(POSTAL_CODE);

      expect(descriptions(POSTAL_CODE)).toEqual(['O CEP tem 8 números']);
      expect(isMarkedInvalid(POSTAL_CODE)).toBe(true);
      expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);
      httpTesting.expectNone((request) => request.url.startsWith('https://viacep.com.br/'));
    },
  );

  // CA8: o CEP é opcional, então apagá-lo também tira o aviso.
  it('tira o aviso de formato e liga o botão quando o CEP é apagado', async () => {
    await openFromMenu();
    await fillInValidRouteExcept(POSTAL_CODE);
    await fillIn(POSTAL_CODE, '8501');
    await leave(POSTAL_CODE);
    expect(descriptions(POSTAL_CODE)).toEqual(['O CEP tem 8 números']);

    await fillIn(POSTAL_CODE, '');
    await leave(POSTAL_CODE);

    expect(descriptions(POSTAL_CODE)).toEqual([]);
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA8
  it('tira o aviso de formato, busca o CEP e liga o botão quando o CEP é corrigido', async () => {
    await openFromMenu();
    await fillInValidRouteExcept(POSTAL_CODE);
    await fillIn(POSTAL_CODE, '8501');
    await leave(POSTAL_CODE);
    expect(descriptions(POSTAL_CODE)).toEqual(['O CEP tem 8 números']);

    await fillIn(POSTAL_CODE, '85010-000');
    await answerPostalCode('85010000', (request) => request.flush(viaCepAddress('Centro')));
    await leave(POSTAL_CODE);

    expect(descriptions(POSTAL_CODE)).toEqual([]);
    expectNoMessages();
    expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA8: os avisos da busca não são erro do campo. O Bairro fica como estava e o botão continua
  // ligado, porque o CEP é só uma ajuda.
  it.each([
    [
      'o CEP não existe',
      POSTAL_CODE_NOT_FOUND,
      (request: TestRequest) => request.flush({ erro: 'true' }),
    ],
    [
      'a busca fica sem conexão',
      POSTAL_CODE_LOOKUP_FAILED,
      (request: TestRequest) => request.error(new ProgressEvent('error')),
    ],
    [
      'o ViaCEP está fora do ar',
      POSTAL_CODE_LOOKUP_FAILED,
      (request: TestRequest) =>
        request.flush('', { status: 503, statusText: 'Service Unavailable' }),
    ],
  ])(
    'quando %s, avisa "%s" sem marcar o CEP, deixa o Bairro como estava e não bloqueia o botão',
    async (_, message, respond) => {
      await openFromMenu();
      await fillInValidRouteExcept(POSTAL_CODE);

      await fillIn(POSTAL_CODE, '85010-000');
      await answerPostalCode('85010000', respond);
      await leave(POSTAL_CODE);

      expect(descriptions(POSTAL_CODE)).toEqual([message]);
      expect(isMarkedInvalid(POSTAL_CODE)).toBe(false);
      expectNoMessages();
      expect(neighborhoodValue()).toBe('Centro');
      expect(submitButton()?.disabled, 'botão "Publicar rota" ligado').toBe(false);
    },
  );

  // CA8: só a resposta do último CEP digitado preenche o Bairro.
  it('cancela a busca do CEP anterior quando outro CEP é digitado', async () => {
    await openFromMenu();
    await fillIn(POSTAL_CODE, '85010-000');
    const previous = httpTesting.expectOne(viaCepUrl('85010000'));

    await fillIn(POSTAL_CODE, '85015-430');
    await answerPostalCode('85015430', (request) => request.flush(viaCepAddress('Santa Cruz')));

    expect(previous.cancelled).toBe(true);
    expect(neighborhoodValue()).toBe('Santa Cruz');
  });

  // CA9, e o CA13 da US02: o POST leva o que a pessoa informou e a conta que entrou como motorista,
  // nas colunas da tabela, e não leva o CEP, que só ajuda a achar o bairro (CA8): o `toEqual`
  // recusa qualquer campo a mais. O teste faz o papel do servidor: a pessoa não tem rota ativa que
  // conflite (CA12), e o banco inventa o id da rota gravada e a grava ativa.
  it('publica a rota ativa, com a conta que entrou como motorista, e abre a tela dela com "Rota publicada"', async () => {
    await openFromMenu();
    await fillInEveryField();

    await tap(submitButton());
    await answerActiveRoutes([]);

    const request = httpTesting.expectOne({ method: 'POST', url: FIXED_ROUTES_URL });
    expect(request.request.body).toEqual({
      driver_id: ACCOUNT_A,
      campus_id: GUARAPUAVA_ID,
      direction: 'from_campus',
      neighborhood: 'Centro',
      meeting_point: 'Frente da Padaria Central',
      weekdays: [1, 3, 5],
      departure_time: '07:30',
      seats: 3,
    });

    const published = publishedRow(request.request.body);
    request.flush(published);
    await answerRouteScreen(published);

    expect(TestBed.inject(Router).url).toBe('/rotas/rota-nova?publicada=1');
    expect(page.querySelector('main [role="status"]')?.textContent?.trim()).toBe('Rota publicada');
    expect(page.querySelector('main h1')?.textContent?.trim()).toBe('Guarapuava → Centro');
    expect(routeDetails()).toEqual({
      Campus: 'Guarapuava',
      'Ponto de encontro': 'Frente da Padaria Central',
      'Dias da semana': 'seg, qua e sex',
      'Horário de saída': '07:30',
      Vagas: '3 vagas',
    });
  });

  // CA13 da US02: a rota nunca é gravada sem dono. Se a sessão acaba com a tela aberta (a pessoa
  // saiu em outra aba), o app a leva para `/entrar`, com o caminho de volta (US02, CA8), e o toque
  // em "Publicar rota" que chega no mesmo instante, antes de a tela sair, não confere as rotas de
  // ninguém nem grava nada. O botão ligado antes de a sessão acabar prova que o formulário
  // publicaria: no jsdom, o toque num botão desligado não chega ao envio, e o `expectNone` passaria
  // sem conferir nada.
  it('não confere nem grava a rota quando a sessão acaba com a tela aberta, e leva a pessoa para /entrar', async () => {
    await openFromMenu();
    await fillInValidRoute();
    const button = submitButton();
    expect(button?.disabled, 'botão "Publicar rota" ligado').toBe(false);

    TestBed.inject(FakeSupabase).emit('SIGNED_OUT', null);
    await tap(button);

    httpTesting.expectNone((request) => request.url.startsWith(FIXED_ROUTES_URL));
    expect(TestBed.inject(Router).url).toBe('/entrar?voltar=%2Fminhas-rotas%2Fnova');
    expect(page.querySelector('main h1')?.textContent?.trim()).toBe('Entrar');
  });

  // CA10: do toque até a tela da rota abrir, um segundo toque não grava outra rota. Primeiro o
  // servidor ainda não respondeu; depois já respondeu, mas a tela da rota ainda não abriu.
  it('mostra "Publicando…" e bloqueia o botão enquanto grava, sem gravar duas vezes', async () => {
    await openFromMenu();
    await fillInValidRoute();
    // O botão é guardado antes do toque, porque o rótulo dele muda durante a gravação.
    const button = submitButton();
    await tap(button);
    await answerActiveRoutes([]);
    const request = httpTesting.expectOne({ method: 'POST', url: FIXED_ROUTES_URL });

    expect(button?.disabled, 'botão bloqueado').toBe(true);
    expect(button?.textContent?.trim()).toBe('Publicando…');

    await tap(button);
    httpTesting.expectNone(isWrite);

    // A resposta chega, e a tela é desenhada antes de a navegação para a rota terminar.
    const published = publishedRow(request.request.body);
    request.flush(published);
    harness.fixture.detectChanges();

    expect(page.querySelector('main h1')?.textContent?.trim()).toBe('Publicar uma rota fixa');
    expect(button?.disabled, 'botão bloqueado').toBe(true);
    expect(button?.textContent?.trim()).toBe('Publicando…');

    // A navegação para a tela da rota já começou e espera o resolver dela: o toque não pode
    // esperar o app parar.
    expect(button).toBeTruthy();
    button?.click();
    harness.fixture.detectChanges();
    httpTesting.expectNone(isWrite);
    await answerRouteScreen(published);
    expect(TestBed.inject(Router).url).toBe('/rotas/rota-nova?publicada=1');
  });

  // CA11: a gravação falha sem conexão (o navegador nem recebe resposta) ou com erro do servidor. A
  // tela fica onde está, com tudo o que a pessoa digitou, e o novo toque é uma nova gravação, que
  // pode dar certo.
  it.each([
    ['sem conexão', (request: TestRequest) => request.error(new ProgressEvent('error'))],
    [
      'com erro do servidor',
      (request: TestRequest) =>
        request.flush(null, { status: 500, statusText: 'Internal Server Error' }),
    ],
  ])(
    'avisa que não publicou a rota %s, mantém os campos e grava de novo no novo toque',
    async (_, fail) => {
      await openFromMenu();
      await fillInEveryField();
      const filledIn = formState();
      // O botão é guardado antes do toque, porque o rótulo dele muda durante a gravação.
      const button = submitButton();
      await tap(button);
      await answerActiveRoutes([]);
      const request = httpTesting.expectOne({ method: 'POST', url: FIXED_ROUTES_URL });
      const sent = request.request.body;

      fail(request);
      await harness.fixture.whenStable();

      expect(page.querySelector('main [role="alert"]')?.textContent?.trim()).toBe(
        'Não foi possível publicar a rota. Tente de novo.',
      );
      expect(TestBed.inject(Router).url).toBe('/minhas-rotas/nova');
      expect(formState()).toEqual(filledIn);
      expect(button?.textContent?.trim()).toBe('Publicar rota');
      expect(button?.disabled, 'botão "Publicar rota" ligado').toBe(false);

      await tap(button);
      await answerActiveRoutes([]);
      const retry = httpTesting.expectOne({ method: 'POST', url: FIXED_ROUTES_URL });

      // A nova tentativa leva os mesmos dados, e é uma gravação em andamento como a primeira
      // (CA10): o aviso da falha anterior some.
      expect(retry.request.body).toEqual(sent);
      expect(page.querySelector('main [role="alert"]')).toBeNull();
      expect(button?.textContent?.trim()).toBe('Publicando…');
      expect(button?.disabled, 'botão bloqueado').toBe(true);

      const published = publishedRow(retry.request.body);
      retry.flush(published);
      await answerRouteScreen(published);

      expect(TestBed.inject(Router).url).toBe('/rotas/rota-nova?publicada=1');
    },
  );

  // Uma rota nova que a rota do Centro impede: da Vila Carli, quarta às 08:00, 30 minutos depois da
  // saída dela. O bairro, os dias e o horário são diferentes dos dela, então os dados do aviso só
  // podem vir da rota que conflita.
  async function fillInRouteThatConflicts(): Promise<void> {
    await chooseCampus('Guarapuava');
    await fillIn('Bairro', 'Vila Carli');
    await fillIn('Ponto de encontro', 'Praça da Catedral');
    await tap(choice('Dias da semana', 'Quarta'));
    await fillIn('Horário de saída', '08:00');
    await fillIn('Vagas', '2');
  }

  // CA12: a conferência vem antes da gravação. A tela fica onde está, com tudo o que a pessoa
  // digitou, para ela decidir qual rota manter.
  it('recusa a rota que coincide com outra rota ativa minha, mostra os dados dela, mantém os campos e não grava nada', async () => {
    await openFromMenu();
    await fillInRouteThatConflicts();
    const filledIn = formState();
    // O botão é guardado antes do toque, porque o rótulo dele muda durante a conferência.
    const button = submitButton();

    await tap(button);
    await answerActiveRoutes([ACTIVE_ROUTE]);

    expect(page.querySelector('main [role="alert"]')?.textContent?.trim()).toBe(CONFLICT_MESSAGE);
    httpTesting.expectNone(isWrite);
    expect(TestBed.inject(Router).url).toBe('/minhas-rotas/nova');
    expect(formState()).toEqual(filledIn);
    expect(button?.textContent?.trim()).toBe('Publicar rota');
    expect(button?.disabled, 'botão "Publicar rota" ligado').toBe(false);
  });

  // CA12: o aviso é do toque que conflitou. A pessoa passa o horário para 90 minutos depois da
  // saída da rota do Centro e toca de novo: o aviso some, e a rota, que já não coincide, é gravada.
  it('tira o aviso do conflito no novo toque e publica a rota que deixou de coincidir', async () => {
    await openFromMenu();
    await fillInRouteThatConflicts();
    const button = submitButton();
    await tap(button);
    await answerActiveRoutes([ACTIVE_ROUTE]);
    expect(page.querySelector('main [role="alert"]')?.textContent?.trim()).toBe(CONFLICT_MESSAGE);

    await fillIn('Horário de saída', '09:00');
    await tap(button);

    expect(page.querySelector('main [role="alert"]')).toBeNull();
    expect(button?.textContent?.trim()).toBe('Publicando…');
    expect(button?.disabled, 'botão bloqueado').toBe(true);

    await answerActiveRoutes([ACTIVE_ROUTE]);
    const request = httpTesting.expectOne({ method: 'POST', url: FIXED_ROUTES_URL });
    expect(request.request.body).toMatchObject({
      neighborhood: 'Vila Carli',
      weekdays: [3],
      departure_time: '09:00',
    });

    const published = publishedRow(request.request.body);
    request.flush(published);
    await answerRouteScreen(published);

    expect(TestBed.inject(Router).url).toBe('/rotas/rota-nova?publicada=1');
  });

  // Daqui para baixo, a tela de editar (US11): o mesmo formulário, aberto em
  // `/minhas-rotas/<id>/editar` com a rota que o resolver buscou.

  // O teste faz o papel do servidor na busca da rota pelo id, que o resolver faz antes de a tela
  // de editar abrir. A navegação espera esta resposta, então o teste espera a requisição sair
  // (`whenRequested`), e não o app parar.
  async function answerRouteLookup(
    id: string,
    respond: (request: TestRequest) => void,
  ): Promise<void> {
    respond(await whenRequested(httpTesting, isRouteById(id)));
  }

  // A rota achada: a busca pelo id traz também o campus dela, e o teste responde às duas.
  async function answerRouteFound(route: FixedRouteRow): Promise<void> {
    await answerRouteLookup(route.id, (request) => request.flush(route));
    (await whenRequested(httpTesting, isCampusesList)).flush(CAMPUSES);
  }

  // Com a rota entregue pelo resolver, a navegação termina, e a tela de editar abre e pede os
  // câmpus do formulário.
  async function answerEditScreen(route: FixedRouteRow = ROUTE_TO_EDIT): Promise<void> {
    await answerRouteFound(route);
    await harness.fixture.whenStable();
    httpTesting.expectOne(isCampusesList).flush(CAMPUSES);
    await harness.fixture.whenStable();
  }

  // Abre um endereço de editar direto, como quem o digita ou abre um link salvo. Quem responde ao
  // resolver é o teste, enquanto a navegação espera.
  async function openEditUrl(url: string, answer: () => Promise<void>): Promise<void> {
    const opened = harness.navigateByUrl(url);
    await answer();
    await opened;
    await harness.fixture.whenStable();
  }

  // Abre a tela de editar da rota do teste, já com os campos preenchidos.
  function openEdit(): Promise<void> {
    return openEditUrl(EDIT_URL, answerEditScreen);
  }

  // O teste faz o papel do banco na gravação da edição: devolve a linha gravada, com as colunas
  // que o app mandou e a hora com os segundos, que é como a coluna `time` volta.
  function savedRow(sent: FixedRouteRow): FixedRouteRow {
    return { ...sent, departure_time: `${sent.departure_time}:00` };
  }

  // Entra pela tela de entrar, como a pessoa faz (US02, CA1). A resposta do Supabase (aqui, do
  // falso) chega por uma Promise que o Angular não acompanha, e a navegação de volta vem depois
  // dela: quem a espera é o teste, pela requisição seguinte.
  async function signIn(): Promise<void> {
    await fillIn('E-mail institucional', 'ana@utfpr.edu.br');
    await fillIn('Senha', 'carona2026');
    await tap(buttonNamed('Entrar'));
  }

  // US11, CA5: a pessoa chega à tela de editar pelo "Editar" do item da rota, em "Minhas rotas"
  // (aqui, vindo da tela de publicar, para a lista ser buscada de novo, agora com a rota). O
  // formulário abre com os dados gravados e válido, então o botão já nasce ligado.
  it('abre pelo "Editar" de "Minhas rotas" com o título "Editar rota", os campos preenchidos com a rota, o CEP em branco e o botão "Salvar alterações"', async () => {
    await openFromMenu();
    await tap(menuLink('Minhas rotas'));
    await answerMyRoutesList([ROUTE_TO_EDIT]);

    // O toque começa a navegação, que espera o resolver: o teste responde a ele antes de esperar
    // o app parar. O nome do link começa por "Editar" e diz, para o leitor de tela, de qual rota
    // ele é.
    const editLink = Array.from(page.querySelectorAll<HTMLAnchorElement>('main li a')).find(
      (link) => link.textContent?.trim().startsWith('Editar'),
    );
    expect(editLink, 'link "Editar"').toBeDefined();
    editLink?.click();
    await answerEditScreen();

    expect(TestBed.inject(Router).url).toBe(EDIT_URL);
    expect(heading()).toBe('Editar rota');
    expect(formState()).toEqual(EDIT_FORM);
    expect(campusOptions()).toEqual(CAMPUS_NAMES);
    expectNoMessages();
    expect(submitButton(), 'sem o botão "Publicar rota"').toBeUndefined();
    expect(saveButton()?.disabled, 'botão "Salvar alterações" ligado').toBe(false);
  });

  // US11, CA5: sair no meio não grava nada, e o que foi digitado se perde. Ao voltar, o resolver
  // busca a rota de novo, e os campos mostram o que está gravado.
  it('mostra de novo os dados gravados, sem gravar nada, depois de sair no meio da edição e voltar', async () => {
    await openEdit();
    await tap(choice('Sentido', 'Vou para o campus'));
    await fillIn('Bairro', 'Vila Carli');
    await tap(choice('Dias da semana', 'Segunda'));
    await fillIn('Vagas', '1');
    expect(formState()).not.toEqual(EDIT_FORM);

    await leaveByMenu();
    expect(heading()).toBe('Minhas rotas');
    await openEdit();

    expect(formState()).toEqual(EDIT_FORM);
    expectNoMessages();
    httpTesting.expectNone(isWrite);
  });

  // US11, CA5: a tela de publicar não herda nada da de editar.
  it('abre "Publicar uma rota fixa" em branco, com o botão "Publicar rota", para quem vem da tela de editar', async () => {
    await openEdit();

    await openFromMenu();

    expect(TestBed.inject(Router).url).toBe('/minhas-rotas/nova');
    expect(heading()).toBe('Publicar uma rota fixa');
    expect(formState()).toEqual(BLANK_FORM);
    expect(saveButton(), 'sem o botão "Salvar alterações"').toBeUndefined();
    expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);
  });

  // US11, CA5: `/minhas-rotas/nova` é sempre a tela de publicar. O roteador liga o `input()`
  // `route` também a um `?route=` da URL (`withComponentInputBinding()`), que traz um texto, ou uma
  // lista de textos se vier repetido. Nenhum dos dois é a rota do resolver: a tela não vira a de
  // editar, nem mostra as ações dela.
  it.each(['?route=x', '?route=a&route=b'])(
    'abre "Publicar uma rota fixa" em branco, sem virar a tela de editar, em /minhas-rotas/nova%s',
    async (query) => {
      await harness.navigateByUrl(`/minhas-rotas/nova${query}`);
      httpTesting.expectOne(isCampusesList).flush(CAMPUSES);
      await harness.fixture.whenStable();

      expect(heading()).toBe('Publicar uma rota fixa');
      expect(formState()).toEqual(BLANK_FORM);
      expect(saveButton(), 'sem o botão "Salvar alterações"').toBeUndefined();
      expect(submitButton()?.disabled, 'botão "Publicar rota" desligado').toBe(true);
      expect(actionButtons()).toEqual([]);
    },
  );

  // US11, "Editar a rota": as regras de cada campo são as da publicação (US04, CA2 a CA8), e valem
  // igual aqui: enquanto houver erro, o botão "Salvar alterações" fica desligado.
  it('avisa do Bairro apagado na tela de editar, desliga o botão "Salvar alterações" e o liga de novo quando o bairro volta', async () => {
    await openEdit();

    await fillIn('Bairro', '');
    await leave('Bairro');

    expect(descriptions('Bairro')).toEqual(['Informe o bairro da outra ponta']);
    expect(saveButton()?.disabled, 'botão "Salvar alterações" desligado').toBe(true);

    await fillIn('Bairro', 'Batel');
    await leave('Bairro');

    expectNoMessages();
    expect(saveButton()?.disabled, 'botão "Salvar alterações" ligado').toBe(false);
  });

  // US11, CA6: a edição é gravada com `PUT`, que troca a linha inteira: as 13 colunas, com o que a
  // pessoa mudou no formulário e o resto como veio do banco (o id, a conta, o rateio, o estado, o
  // encerramento e a criação). O `toEqual` recusa qualquer campo a mais, como o CEP. O teste faz o
  // papel do servidor: entre as rotas ativas da conta está a própria rota, nos mesmos dias e no
  // mesmo horário, e ela não conta como conflito (CA7). De volta a "Minhas rotas", a lista é
  // buscada de novo e já mostra os dados novos.
  it('salva a edição com PUT, sem mudar dia nem horário, e volta para "Minhas rotas" com "Alterações salvas" e os dados novos', async () => {
    await openEdit();
    await chooseCampus('Curitiba');
    await tap(choice('Sentido', 'Vou para o campus'));
    await fillIn('Bairro', '  Batel ');
    await fillIn('Ponto de encontro', 'Praça do Batel');
    await fillIn('Vagas', '1');

    await tap(saveButton());
    await answerActiveRoutes([ROUTE_TO_EDIT, OTHER_ACTIVE_ROUTE]);

    const request = httpTesting.expectOne(isEditedRouteUpdate);
    expect(request.request.body).toEqual({
      id: 'rota-a-editar',
      driver_id: ACCOUNT_A,
      campus_id: CAMPUSES.find(({ name }) => name === 'Curitiba')?.id,
      direction: 'to_campus',
      neighborhood: 'Batel',
      meeting_point: 'Praça do Batel',
      weekdays: [1, 3, 5],
      departure_time: '07:30',
      seats: 1,
      suggested_fare_cents: 1250,
      status: 'active',
      closed_at: null,
      created_at: ROUTE_TO_EDIT.created_at,
    });

    const saved = savedRow(request.request.body);
    request.flush([saved]);
    await harness.fixture.whenStable();
    await answerMyRoutesList([saved, OTHER_ACTIVE_ROUTE]);

    expect(TestBed.inject(Router).url).toBe('/minhas-rotas?aviso=rota-salva');
    expect(heading()).toBe('Minhas rotas');
    expect(page.querySelector('main [role="status"]')?.textContent?.trim()).toBe(
      'Alterações salvas',
    );
    expect(
      Array.from(page.querySelectorAll('main li:first-child button > *')).map((part) =>
        part.textContent?.trim(),
      ),
    ).toEqual(['Batel → Curitiba', 'seg, qua e sex', '07:30', '1 vaga']);
  });

  // US11, CA6: do toque até "Minhas rotas" abrir, um segundo toque não grava de novo. Primeiro o
  // servidor ainda não respondeu; depois já respondeu, mas a lista ainda não abriu.
  it('mostra "Salvando…" e bloqueia o botão enquanto grava a edição, sem gravar duas vezes', async () => {
    await openEdit();
    await fillIn('Vagas', '2');
    // O botão é guardado antes do toque, porque o rótulo dele muda durante a gravação.
    const button = saveButton();
    await tap(button);
    await answerActiveRoutes([ROUTE_TO_EDIT]);
    const request = httpTesting.expectOne(isEditedRouteUpdate);

    expect(button?.disabled, 'botão bloqueado').toBe(true);
    expect(button?.textContent?.trim()).toBe('Salvando…');

    await tap(button);
    httpTesting.expectNone(isWrite);

    // A resposta chega, e a tela é desenhada antes de a navegação para "Minhas rotas" terminar.
    request.flush([savedRow(request.request.body)]);
    harness.fixture.detectChanges();

    expect(heading()).toBe('Editar rota');
    expect(button?.disabled, 'botão bloqueado').toBe(true);
    expect(button?.textContent?.trim()).toBe('Salvando…');

    await tap(button);
    httpTesting.expectNone(isWrite);
    await answerMyRoutesList([savedRow(request.request.body)]);
    expect(TestBed.inject(Router).url).toBe('/minhas-rotas?aviso=rota-salva');
  });

  // US11, CA7: a conferência vem antes da gravação. A pessoa passa a rota para terça, às 18:30, 30
  // minutos depois da saída da rota da Vila Carli: a tela fica onde está, com tudo o que ela
  // mudou, e mostra os dados da outra rota, para ela decidir o que fazer.
  it('recusa a edição que coincide com outra rota ativa minha, mostra os dados dela, mantém os campos e não grava nada', async () => {
    await openEdit();
    await tap(choice('Dias da semana', 'Terça'));
    await fillIn('Horário de saída', '18:30');
    const changed = formState();
    // O botão é guardado antes do toque, porque o rótulo dele muda durante a conferência.
    const button = saveButton();

    await tap(button);
    await answerActiveRoutes([ROUTE_TO_EDIT, OTHER_ACTIVE_ROUTE]);

    expect(page.querySelector('main [role="alert"]')?.textContent?.trim()).toBe(
      EDIT_CONFLICT_MESSAGE,
    );
    httpTesting.expectNone(isWrite);
    expect(TestBed.inject(Router).url).toBe(EDIT_URL);
    expect(formState()).toEqual(changed);
    expect(button?.textContent?.trim()).toBe('Salvar alterações');
    expect(button?.disabled, 'botão "Salvar alterações" ligado').toBe(false);
  });

  // US11, CA8: a gravação falha sem conexão (o navegador nem recebe resposta) ou com erro do
  // servidor. A tela fica onde está, com tudo o que a pessoa mudou, e o novo toque é uma nova
  // gravação, que pode dar certo.
  it.each(FAILURES)(
    'avisa que não salvou as alterações %s, mantém os campos e grava de novo no novo toque',
    async (_, fail) => {
      await openEdit();
      await fillIn('Ponto de encontro', 'Praça da Catedral');
      await fillIn('Vagas', '4');
      const changed = formState();
      // O botão é guardado antes do toque, porque o rótulo dele muda durante a gravação.
      const button = saveButton();
      await tap(button);
      await answerActiveRoutes([ROUTE_TO_EDIT]);
      const request = httpTesting.expectOne(isEditedRouteUpdate);
      const sent = request.request.body;

      fail(request);
      await harness.fixture.whenStable();

      expect(page.querySelector('main [role="alert"]')?.textContent?.trim()).toBe(SAVE_FAILED);
      expect(TestBed.inject(Router).url).toBe(EDIT_URL);
      expect(formState()).toEqual(changed);
      expect(button?.textContent?.trim()).toBe('Salvar alterações');
      expect(button?.disabled, 'botão "Salvar alterações" ligado').toBe(false);

      await tap(button);
      await answerActiveRoutes([ROUTE_TO_EDIT]);
      const retry = httpTesting.expectOne(isEditedRouteUpdate);

      // A nova tentativa leva os mesmos dados, e é uma gravação em andamento como a primeira
      // (CA6): o aviso da falha anterior some.
      expect(retry.request.body).toEqual(sent);
      expect(page.querySelector('main [role="alert"]')).toBeNull();
      expect(button?.textContent?.trim()).toBe('Salvando…');
      expect(button?.disabled, 'botão bloqueado').toBe(true);

      const saved = savedRow(retry.request.body);
      retry.flush([saved]);
      await harness.fixture.whenStable();
      await answerMyRoutesList([saved]);

      expect(TestBed.inject(Router).url).toBe('/minhas-rotas?aviso=rota-salva');
    },
  );

  // CA13 da US02, na edição: se a sessão acaba com a tela de editar aberta (a pessoa saiu em outra
  // aba), o app a leva para `/entrar`, com o caminho de volta, e o toque em "Salvar alterações" que
  // chega no mesmo instante não confere as rotas de ninguém nem grava nada. O botão ligado antes de
  // a sessão acabar prova que o formulário salvaria.
  it('não confere nem grava a edição quando a sessão acaba com a tela aberta, e leva a pessoa para /entrar', async () => {
    await openEdit();
    await fillIn('Vagas', '2');
    const button = saveButton();
    expect(button?.disabled, 'botão "Salvar alterações" ligado').toBe(false);

    TestBed.inject(FakeSupabase).emit('SIGNED_OUT', null);
    await tap(button);

    httpTesting.expectNone((request) => request.url.startsWith(FIXED_ROUTES_URL));
    expect(TestBed.inject(Router).url).toBe(`/entrar?voltar=${encodeURIComponent(EDIT_URL)}`);
    expect(heading()).toBe('Entrar');
  });

  // US11, CA12: o endereço de editar de uma rota que não existe (inclusive com um id que nem tem
  // formato de id), que é de outra conta ou que já foi encerrada abre a página não encontrada,
  // dentro da casca, com o menu. O formulário não chega a abrir, nem em branco, e o endereço pedido
  // continua na barra do navegador: é o `Location` que a lê, porque o roteador, por dentro, está em
  // `/nao-encontrada`. O servidor não devolve a rota de outra conta (a RLS a esconde, e a resposta
  // é a de "não existe"); se devolvesse, o resolver a recusaria do mesmo jeito.
  it.each<[string, string, () => Promise<void>]>([
    [
      'o servidor não acha a rota (406, PGRST116)',
      'rota-apagada',
      () =>
        answerRouteLookup('rota-apagada', (request) =>
          request.flush(
            { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: '' },
            { status: 406, statusText: 'Not Acceptable' },
          ),
        ),
    ],
    [
      'o id não tem formato de id (400, 22P02)',
      'abc',
      () =>
        answerRouteLookup('abc', (request) =>
          request.flush(
            { code: '22P02', details: null, hint: null, message: 'invalid input syntax' },
            { status: 400, statusText: 'Bad Request' },
          ),
        ),
    ],
    [
      'a rota é de outra conta',
      'rota-de-outra-conta',
      () => answerRouteFound({ ...ROUTE_TO_EDIT, id: 'rota-de-outra-conta', driver_id: ACCOUNT_B }),
    ],
    [
      'a rota é minha, mas já foi encerrada',
      'rota-encerrada',
      () =>
        answerRouteFound({
          ...ROUTE_TO_EDIT,
          id: 'rota-encerrada',
          status: 'closed',
          closed_at: '2026-12-01T18:00:00+00:00',
        }),
    ],
  ])(
    'abre a página não encontrada, com o menu e o endereço pedido na barra, sem abrir o formulário, quando %s',
    async (_, id, answer) => {
      const url = `/minhas-rotas/${id}/editar`;

      await openEditUrl(url, answer);

      expect(heading()).toBe('Não achamos esta página');
      expect(page.querySelector('app-side-nav')).not.toBeNull();
      expect(TestBed.inject(Location).path()).toBe(url);
      expect(page.querySelector('main form')).toBeNull();
    },
  );

  // US11, CA13: sem a rota não há o que editar. Quando a busca dela falha, a pessoa é levada para
  // "Minhas rotas" (aqui, vindo da tela de publicar), que busca a lista dela. Quem diz a causa é a
  // faixa global de erro da casca (CA15), que não é desta tela.
  it.each(FAILURES)(
    'leva para "Minhas rotas", sem abrir o formulário, quando a busca da rota a editar fica %s',
    async (_, fail) => {
      await openFromMenu();

      await openEditUrl(EDIT_URL, () => answerRouteLookup('rota-a-editar', fail));

      expect(TestBed.inject(Router).url).toBe('/minhas-rotas');
      expect(TestBed.inject(Location).path()).toBe('/minhas-rotas');
      expect(page.querySelector('main form')).toBeNull();
      await answerMyRoutesList([ROUTE_TO_EDIT]);
      expect(heading()).toBe('Minhas rotas');
    },
  );

  // US11, CA13, e o CA9 da US02: a tela de editar pede conta. Quem não entrou e abre o endereço
  // dela entra primeiro, sem que rota nenhuma seja buscada, e depois chega na tela que tinha
  // pedido, com a rota nos campos.
  it('sem sessão, leva o endereço de editar para /entrar e, depois de entrar, de volta a ele, com a rota nos campos', async () => {
    await tap(menuButton('Sair'));
    expect(TestBed.inject(Router).url).toBe('/entrar');

    await harness.navigateByUrl(EDIT_URL);

    expect(TestBed.inject(Router).url).toBe(`/entrar?voltar=${encodeURIComponent(EDIT_URL)}`);
    expect(heading()).toBe('Entrar');
    httpTesting.expectNone((request) => request.url.startsWith(FIXED_ROUTES_URL));

    TestBed.inject(FakeSupabase).answerSignIn({ session: fakeSession(ACCOUNT_A) });
    await signIn();
    await answerEditScreen();

    expect(TestBed.inject(Router).url).toBe(EDIT_URL);
    expect(heading()).toBe('Editar rota');
    expect(formState()).toEqual(EDIT_FORM);
  });

  // Daqui para baixo, encerrar e excluir a rota (US11, CA9 a CA11): as duas ações da tela de
  // editar, cada uma com a pergunta de confirmação na própria tela.

  // US11, "Encerrar e excluir a rota": as duas ações ficam abaixo do formulário, e só na tela de
  // editar. Nenhuma pergunta aparece antes do toque.
  it('mostra "Encerrar rota" e "Excluir rota" abaixo do formulário de editar, sem pergunta nenhuma, e não os mostra na tela de publicar', async () => {
    await openEdit();

    expect(actionButtons()).toEqual(ACTION_TRIGGERS);
    const form = page.querySelector('main form');
    for (const trigger of ACTION_TRIGGERS) {
      const button = buttonNamed(trigger);
      const below =
        form && button && form.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING;
      expect(Boolean(below), `"${trigger}" abaixo do formulário`).toBe(true);
    }
    for (const { question } of ROUTE_ACTIONS) {
      expect(paragraph(question), `pergunta "${question}"`).toBeUndefined();
    }

    await openFromMenu();

    expect(heading()).toBe('Publicar uma rota fixa');
    expect(actionButtons()).toEqual([]);
  });

  // Uma gravação de cada vez: enquanto a edição é gravada, a rota não pode ser encerrada nem
  // excluída ao mesmo tempo, senão as duas gravações disputariam a mesma linha. Aqui a conferência
  // das rotas ativas fica sem conexão: a gravação falha, e os botões voltam.
  it('bloqueia "Encerrar rota" e "Excluir rota" enquanto a edição é gravada, e os libera quando a gravação termina', async () => {
    await openEdit();
    await fillIn('Vagas', '2');

    await tap(saveButton());

    for (const trigger of ACTION_TRIGGERS) {
      expect(buttonNamed(trigger)?.disabled, `botão "${trigger}" bloqueado`).toBe(true);
    }

    httpTesting.expectOne(isActiveRoutesSearch).error(new ProgressEvent('error'));
    await harness.fixture.whenStable();

    expect(alertText()).toBe(SAVE_FAILED);
    for (const trigger of ACTION_TRIGGERS) {
      expect(buttonNamed(trigger)?.disabled, `botão "${trigger}" ligado`).toBe(false);
    }
  });

  describe.each(ROUTE_ACTIONS)('em "$trigger"', (action) => {
    // Abre a pergunta da ação, na tela de editar da rota do teste.
    async function openQuestion(): Promise<void> {
      await openEdit();
      await tap(buttonNamed(action.trigger));
    }

    // US11, CA9 e CA10: o primeiro toque só pergunta. A pergunta entra no lugar dos dois botões,
    // uma de cada vez, com os botões dela, e nada é enviado. O botão tocado saiu da tela, então o
    // foco vai para a pergunta: quem usa o teclado continua dali, e o leitor de tela a lê.
    it('abre a pergunta, com os botões de confirmar e de manter a rota, sem enviar nada', async () => {
      await openQuestion();

      const question = paragraph(action.question);
      expect(question, 'pergunta').toBeDefined();
      expect(actionButtons()).toEqual([action.confirm, KEEP_ROUTE]);
      expect(buttonNamed(action.confirm)?.disabled, `botão "${action.confirm}" ligado`).toBe(false);
      expect(buttonNamed(KEEP_ROUTE)?.disabled, `botão "${KEEP_ROUTE}" ligado`).toBe(false);
      expect(document.activeElement, 'foco na pergunta').toBe(question);
      expectNoMessages();
      httpTesting.expectNone(isWrite);
      expect(TestBed.inject(Router).url).toBe(EDIT_URL);
    });

    // US11, CA11: desistir fecha a pergunta e não envia nada. Os campos continuam como a pessoa os
    // deixou, e os dois botões voltam. O foco volta para o botão que tinha aberto a pergunta.
    it('fecha a pergunta em "Manter a rota", sem enviar nada e com os campos como estavam', async () => {
      await openEdit();
      await fillIn('Bairro', 'Vila Carli');
      await fillIn('Vagas', '2');
      const changed = formState();
      await tap(buttonNamed(action.trigger));

      await tap(buttonNamed(KEEP_ROUTE));

      expect(paragraph(action.question), 'pergunta').toBeUndefined();
      expect(actionButtons()).toEqual(ACTION_TRIGGERS);
      expect(document.activeElement, `foco em "${action.trigger}"`).toBe(
        buttonNamed(action.trigger),
      );
      httpTesting.expectNone(isWrite);
      expect(formState()).toEqual(changed);
      expect(TestBed.inject(Router).url).toBe(EDIT_URL);
    });

    // US11, CA9 e CA10: confirmar envia a requisição da ação. O teste faz o papel do banco, que
    // devolve a linha atingida. De volta a "Minhas rotas", a pessoa vê o aviso, e a lista, buscada
    // de novo, já vem sem a rota: aqui, só com a outra rota ativa da conta.
    it('envia ao confirmar e volta para "Minhas rotas" com o aviso, e a lista vem sem a rota', async () => {
      await openQuestion();

      await tap(buttonNamed(action.confirm));

      const request = httpTesting.expectOne(action.isRequest);
      expect(request.request.body).toEqual(action.body);

      request.flush(action.answer);
      await harness.fixture.whenStable();
      await answerMyRoutesList([OTHER_ACTIVE_ROUTE]);

      expect(TestBed.inject(Router).url).toBe(action.doneUrl);
      expect(heading()).toBe('Minhas rotas');
      expect(page.querySelector('main [role="status"]')?.textContent?.trim()).toBe(
        action.doneNotice,
      );
      expect(
        Array.from(page.querySelectorAll('main li button > :first-child')).map((title) =>
          title.textContent?.trim(),
        ),
      ).toEqual(['Vila Carli → Guarapuava']);
    });

    // US11, CA11: do toque na confirmação até "Minhas rotas" abrir, um segundo toque não envia de
    // novo. Primeiro o servidor ainda não respondeu; depois já respondeu, mas a lista ainda não
    // abriu. Nesse meio-tempo não dá para desistir (a requisição já saiu) nem para salvar a edição
    // (as duas gravações disputariam a mesma linha).
    it('mostra o verbo no gerúndio e bloqueia os botões enquanto a resposta não chega, sem enviar duas vezes', async () => {
      await openQuestion();
      // O botão é guardado antes do toque, porque o rótulo dele muda durante o envio.
      const button = buttonNamed(action.confirm);
      await tap(button);
      const request = httpTesting.expectOne(action.isRequest);

      expect(button?.textContent?.trim()).toBe(action.confirming);
      expect(button?.disabled, 'botão bloqueado').toBe(true);
      expect(buttonNamed(KEEP_ROUTE)?.disabled, `botão "${KEEP_ROUTE}" bloqueado`).toBe(true);
      expect(saveButton()?.disabled, 'botão "Salvar alterações" bloqueado').toBe(true);

      await tap(button);
      httpTesting.expectNone(isWrite);

      // A resposta chega, e a tela é desenhada antes de a navegação para "Minhas rotas" terminar.
      request.flush(action.answer);
      harness.fixture.detectChanges();

      expect(heading()).toBe('Editar rota');
      expect(button?.textContent?.trim()).toBe(action.confirming);
      expect(button?.disabled, 'botão bloqueado').toBe(true);

      await tap(button);
      httpTesting.expectNone(isWrite);
      await answerMyRoutesList();
      expect(TestBed.inject(Router).url).toBe(action.doneUrl);
    });

    // US11, CA11: a rota já tinha sido encerrada ou excluída em outra aba. O servidor não acha a
    // linha e responde com a lista vazia: a tela avisa e oferece o caminho para "Minhas rotas". Não
    // há mais o que confirmar nem o que encerrar ou excluir. Nem o que salvar: a tela já sabe que
    // a rota não existe, e salvar ali a gravaria de novo, então "Salvar alterações" fica desligado.
    // O botão de confirmar saiu da tela com o foco nele: o foco vai para o link "Minhas rotas", o
    // único caminho que sobrou.
    it('avisa que não achou a rota, desliga "Salvar alterações" e mostra o link "Minhas rotas", com o foco nele, quando o servidor responde com a lista vazia', async () => {
      await openQuestion();
      expect(saveButton()?.disabled, 'botão "Salvar alterações" ligado').toBe(false);
      expect(saveButton()?.getAttribute('aria-describedby')).toBeNull();
      await tap(buttonNamed(action.confirm));

      httpTesting.expectOne(action.isRequest).flush([]);
      await harness.fixture.whenStable();

      expect(alertText()).toBe(ROUTE_GONE);
      const links = Array.from(page.querySelectorAll<HTMLAnchorElement>('main a'));
      expect(links.map((link) => [link.textContent?.trim(), link.getAttribute('href')])).toEqual([
        ['Minhas rotas', '/minhas-rotas'],
      ]);
      expect(document.activeElement, 'foco no link "Minhas rotas"').toBe(links[0]);
      // O botão desligado diz o motivo: a descrição dele é o aviso, que fica abaixo do formulário.
      const save = saveButton();
      expect(save?.disabled, 'botão "Salvar alterações" desligado').toBe(true);
      expect(save && descriptionsOf(save), 'motivo do botão desligado').toEqual([ROUTE_GONE]);
      expect(paragraph(action.question), 'pergunta').toBeUndefined();
      expect(actionButtons()).toEqual([]);
      expect(TestBed.inject(Router).url).toBe(EDIT_URL);
    });

    // US11, CA11: a gravação falha sem conexão (o navegador nem recebe resposta) ou com erro do
    // servidor. A tela fica onde está, com a pergunta aberta e os campos como a pessoa os deixou,
    // e a nova confirmação é uma nova gravação, que pode dar certo. O botão de confirmar ficou
    // desligado durante o envio, e o foco pode não voltar sozinho: ele volta para o botão, para
    // quem usa o teclado confirmar de novo dali.
    it.each(FAILURES)(
      'avisa que não deu certo quando a gravação fica %s, mantém os campos e envia de novo na nova confirmação',
      async (_, fail) => {
        await openEdit();
        await fillIn('Vagas', '2');
        const changed = formState();
        await tap(buttonNamed(action.trigger));
        // O botão é guardado antes do toque, porque o rótulo dele muda durante o envio.
        const button = buttonNamed(action.confirm);
        await tap(button);

        fail(httpTesting.expectOne(action.isRequest));
        await harness.fixture.whenStable();

        expect(alertText()).toBe(action.failed);
        expect(paragraph(action.question), 'pergunta').toBeDefined();
        expect(TestBed.inject(Router).url).toBe(EDIT_URL);
        expect(formState()).toEqual(changed);
        expect(button?.textContent?.trim()).toBe(action.confirm);
        expect(button?.disabled, `botão "${action.confirm}" ligado`).toBe(false);
        expect(buttonNamed(KEEP_ROUTE)?.disabled, `botão "${KEEP_ROUTE}" ligado`).toBe(false);
        expect(document.activeElement, `foco em "${action.confirm}"`).toBe(button);

        await tap(button);
        const retry = httpTesting.expectOne(action.isRequest);

        // A nova confirmação é uma gravação em andamento como a primeira: o aviso da falha
        // anterior some.
        expect(alertText()).toBeUndefined();
        expect(button?.textContent?.trim()).toBe(action.confirming);
        expect(button?.disabled, 'botão bloqueado').toBe(true);

        retry.flush(action.answer);
        await harness.fixture.whenStable();
        await answerMyRoutesList();

        expect(TestBed.inject(Router).url).toBe(action.doneUrl);
      },
    );

    // US11, CA11: o aviso é da confirmação que falhou. Quem desiste depois da falha fecha a
    // pergunta com o aviso dela, e a pergunta aberta de novo vem sem ele.
    it('tira o aviso da falha em "Manter a rota", e a pergunta aberta de novo vem sem ele', async () => {
      await openQuestion();
      await tap(buttonNamed(action.confirm));
      httpTesting.expectOne(action.isRequest).error(new ProgressEvent('error'));
      await harness.fixture.whenStable();
      expect(alertText()).toBe(action.failed);

      await tap(buttonNamed(KEEP_ROUTE));

      expect(alertText()).toBeUndefined();
      expect(actionButtons()).toEqual(ACTION_TRIGGERS);

      await tap(buttonNamed(action.trigger));

      expect(paragraph(action.question), 'pergunta').toBeDefined();
      expect(alertText()).toBeUndefined();
      httpTesting.expectNone(isWrite);
    });

    // Uma gravação de cada vez: com a pergunta aberta, quem toca em "Salvar alterações" grava a
    // edição, e a confirmação espera. Aqui a conferência das rotas ativas fica sem conexão: a
    // gravação falha, e os botões da pergunta voltam.
    it('bloqueia os botões da pergunta enquanto a edição é gravada', async () => {
      await openQuestion();

      await tap(saveButton());

      expect(buttonNamed(action.confirm)?.disabled, `botão "${action.confirm}" bloqueado`).toBe(
        true,
      );
      expect(buttonNamed(KEEP_ROUTE)?.disabled, `botão "${KEEP_ROUTE}" bloqueado`).toBe(true);

      httpTesting.expectOne(isActiveRoutesSearch).error(new ProgressEvent('error'));
      await harness.fixture.whenStable();

      expect(buttonNamed(action.confirm)?.disabled, `botão "${action.confirm}" ligado`).toBe(false);
      expect(buttonNamed(KEEP_ROUTE)?.disabled, `botão "${KEEP_ROUTE}" ligado`).toBe(false);
      httpTesting.expectNone(isWrite);
    });
  });

  // US20, CA5 e CA7: sem internet, os botões que precisam do servidor ficam desligados, cada um com
  // a frase que diz por quê, e o que foi digitado continua nos campos. Quando a conexão volta, eles
  // voltam ao estado que teriam com internet.
  describe('sem internet', () => {
    // A frase embaixo de cada botão desligado pela falta de conexão (US20, CA4).
    const OFFLINE_HINT = 'Sem internet: este botão volta quando a conexão voltar.';

    // A queda e a volta da conexão, como o navegador as avisa.
    async function networkEvent(type: 'offline' | 'online'): Promise<void> {
      window.dispatchEvent(new Event(type));
      await harness.fixture.whenStable();
    }

    // O botão desligado pela falta de conexão, com a frase ligada a ele (`aria-describedby`).
    function expectOffline(label: string): void {
      const button = buttonNamed(label);
      expect(button?.disabled, `botão "${label}" desligado`).toBe(true);
      expect(button && descriptionsOf(button), `frase do botão "${label}"`).toEqual([OFFLINE_HINT]);
    }

    // O botão de volta como teria com internet, sem a frase entre as descrições dele. Outra
    // descrição que o botão tenha por outro motivo pode continuar lá.
    function expectOnline(label: string): void {
      const button = buttonNamed(label);
      expect(button?.disabled, `botão "${label}" ligado`).toBe(false);
      expect(button && descriptionsOf(button), `sem frase em "${label}"`).not.toContain(
        OFFLINE_HINT,
      );
    }

    function expectNoOfflineHint(): void {
      expect(paragraph(OFFLINE_HINT), 'frase de sem internet').toBeUndefined();
    }

    // CA5 (publicar) e CA7
    it('desliga "Publicar rota" com a frase, sem mexer nos campos, e o religa quando a conexão volta', async () => {
      await openFromMenu();
      await fillInValidRoute();
      const filledIn = formState();
      expectOnline('Publicar rota');

      await networkEvent('offline');

      expectOffline('Publicar rota');
      expect(formState()).toEqual(filledIn);

      await networkEvent('online');

      expectOnline('Publicar rota');
      expectNoOfflineHint();
      expect(formState()).toEqual(filledIn);
    });

    // CA7: o botão que estava desligado por outro motivo continua desligado por ele.
    it('mantém "Publicar rota" desligado pelo formulário inválido quando a conexão volta', async () => {
      await openFromMenu();
      await fillInValidRouteExcept('Vagas');

      await networkEvent('offline');
      expectOffline('Publicar rota');

      await networkEvent('online');

      const submit = submitButton();
      expect(submit?.disabled, 'botão "Publicar rota" desligado').toBe(true);
      expect(submit && descriptionsOf(submit)).not.toContain(OFFLINE_HINT);
      expectNoOfflineHint();
    });

    // CA5 (editar) e CA7: cada botão tem a própria frase, com um id só dela.
    it('desliga "Salvar alterações", "Encerrar rota" e "Excluir rota", cada um com a frase, sem mexer nos campos, e os religa quando a conexão volta', async () => {
      await openEdit();
      await fillIn('Vagas', '2');
      const changed = formState();
      const labels = ['Salvar alterações', ...ACTION_TRIGGERS];

      await networkEvent('offline');

      labels.forEach(expectOffline);
      const hintIds = labels.map((label) => buttonNamed(label)?.getAttribute('aria-describedby'));
      expect(new Set(hintIds).size, 'um id de frase por botão').toBe(labels.length);
      expect(formState()).toEqual(changed);

      await networkEvent('online');

      labels.forEach(expectOnline);
      expectNoOfflineHint();
      expect(formState()).toEqual(changed);
    });

    // CA5: com a pergunta aberta, só o botão de confirmar precisa do servidor. "Manter a rota" fica
    // ligado: a pessoa pode fechar a pergunta, e nada é enviado.
    it.each(ROUTE_ACTIONS)(
      'desliga "$confirm" com a frase, deixa "Manter a rota" ligado e o religa quando a conexão volta',
      async (action) => {
        await openEdit();
        await tap(buttonNamed(action.trigger));

        await networkEvent('offline');

        expectOffline(action.confirm);
        expect(buttonNamed(KEEP_ROUTE)?.disabled, `botão "${KEEP_ROUTE}" ligado`).toBe(false);
        buttonNamed(action.confirm)?.click();
        await harness.fixture.whenStable();
        httpTesting.expectNone(isWrite);

        await networkEvent('online');

        expectOnline(action.confirm);
        expectNoOfflineHint();
      },
    );

    // CA5 e CA7: "Salvar alterações" já desligado porque a rota não foi achada (US11, CA11) aponta
    // para o aviso e, sem internet, também para a frase. A conexão volta, e ele continua desligado
    // pelo aviso.
    it('junta a frase ao aviso da rota que não foi achada em "Salvar alterações"', async () => {
      const [action] = ROUTE_ACTIONS;
      await openEdit();
      await tap(buttonNamed(action.trigger));
      await tap(buttonNamed(action.confirm));
      httpTesting.expectOne(action.isRequest).flush([]);
      await harness.fixture.whenStable();

      await networkEvent('offline');

      const save = saveButton();
      expect(save?.disabled, 'botão "Salvar alterações" desligado').toBe(true);
      expect(save && descriptionsOf(save)).toEqual([ROUTE_GONE, OFFLINE_HINT]);

      await networkEvent('online');

      expect(save?.disabled, 'botão "Salvar alterações" desligado').toBe(true);
      expect(save && descriptionsOf(save)).toEqual([ROUTE_GONE]);
    });

    // CA7: o outro motivo é o envio em andamento. O pedido já saiu e ainda não teve resposta quando
    // a conexão cai e volta. O botão continua desligado, com o texto de espera e já sem a frase, e
    // o novo toque não envia outra vez.
    it('mantém "Publicando…" desligado pela gravação em andamento quando a conexão volta, sem gravar duas vezes', async () => {
      await openFromMenu();
      await fillInValidRoute();
      // O botão é guardado antes do toque, porque o rótulo dele muda durante a gravação.
      const button = submitButton();
      await tap(button);
      await answerActiveRoutes([]);
      httpTesting.expectOne({ method: 'POST', url: FIXED_ROUTES_URL });

      await networkEvent('offline');
      expectOffline('Publicando…');

      await networkEvent('online');

      expect(button?.disabled, 'botão bloqueado').toBe(true);
      expect(button?.textContent?.trim()).toBe('Publicando…');
      expect(button && descriptionsOf(button), 'sem a frase').toEqual([]);
      expectNoOfflineHint();
      await tap(button);
      httpTesting.expectNone(isWrite);
    });

    // CA7: enquanto a edição é gravada, "Encerrar rota" e "Excluir rota" também esperam (uma
    // gravação de cada vez), e a volta da conexão não religa nenhum dos três antes da resposta.
    it('mantém "Salvando…", "Encerrar rota" e "Excluir rota" desligados pela gravação em andamento quando a conexão volta, sem gravar duas vezes', async () => {
      await openEdit();
      await fillIn('Vagas', '2');
      // O botão é guardado antes do toque, porque o rótulo dele muda durante a gravação.
      const button = saveButton();
      await tap(button);
      await answerActiveRoutes([ROUTE_TO_EDIT]);
      httpTesting.expectOne(isEditedRouteUpdate);

      await networkEvent('offline');
      ['Salvando…', ...ACTION_TRIGGERS].forEach(expectOffline);

      await networkEvent('online');

      expect(button?.disabled, 'botão bloqueado').toBe(true);
      expect(button?.textContent?.trim()).toBe('Salvando…');
      expect(button && descriptionsOf(button), 'sem a frase').toEqual([]);
      for (const trigger of ACTION_TRIGGERS) {
        const blocked = buttonNamed(trigger);
        expect(blocked?.disabled, `botão "${trigger}" bloqueado`).toBe(true);
        expect(blocked && descriptionsOf(blocked), `sem a frase em "${trigger}"`).toEqual([]);
      }
      expectNoOfflineHint();
      await tap(button);
      httpTesting.expectNone(isWrite);
    });

    // CA7: o mesmo com a pergunta aberta e a confirmação já enviada.
    it.each(ROUTE_ACTIONS)(
      'mantém "$confirming" desligado pelo envio em andamento quando a conexão volta, sem enviar duas vezes',
      async (action) => {
        await openEdit();
        await tap(buttonNamed(action.trigger));
        // O botão é guardado antes do toque, porque o rótulo dele muda durante o envio.
        const button = buttonNamed(action.confirm);
        await tap(button);
        httpTesting.expectOne(action.isRequest);

        await networkEvent('offline');
        expectOffline(action.confirming);

        await networkEvent('online');

        expect(button?.disabled, 'botão bloqueado').toBe(true);
        expect(button?.textContent?.trim()).toBe(action.confirming);
        expect(button && descriptionsOf(button), 'sem a frase').toEqual([]);
        expectNoOfflineHint();
        await tap(button);
        httpTesting.expectNone(isWrite);
      },
    );
  });
});
