import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EnvironmentProviders, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { appConfig } from '../../app.config';
import {
  FakeSupabase,
  FakeSupabaseOptions,
  fakeSession,
  provideFakeSupabase,
} from '../auth/testing/fake-supabase';
import { authInterceptor } from './auth.interceptor';

// A tabela das rotas no servidor de dados: a API do Supabase, desde a Atividade 15.
const FIXED_ROUTES_URL = `${environment.apiUrl}/fixed_routes`;

// A chave publicável do projeto no Supabase, que diz à API de qual projeto é a requisição. É
// pública por natureza (architecture.md §5.3).
const API_KEY = environment.supabasePublishableKey;

// A consulta de um CEP no ViaCEP, a API pública de terceiros da US04.
const VIA_CEP_URL = 'https://viacep.com.br/ws/85010000/json/';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let supabase: FakeSupabase;

  // O teste faz o papel dos servidores e confere cada requisição como ela saiu do app.
  function configure(providers: (Provider | EnvironmentProviders)[]): void {
    TestBed.configureTestingModule({ providers });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    supabase = TestBed.inject(FakeSupabase);
  }

  // O interceptor no `HttpClient`, como o app o registra (architecture.md §2.1). O cliente do
  // Supabase é o falso, com a sessão guardada que o teste escolher (ou nenhuma).
  function setUp(options?: FakeSupabaseOptions): void {
    configure([
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      provideFakeSupabase(options),
    ]);
  }

  // Nenhuma requisição pode sobrar sem ter sido conferida pelo teste. E o navegador volta a dizer
  // que há conexão.
  afterEach(() => {
    httpTesting.verify();
    window.dispatchEvent(new Event('online'));
  });

  // Deixa correr tudo o que já estava na fila, para conferir o que ainda não aconteceu.
  function settle(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve));
  }

  // Pede o endereço e devolve os dois cabeçalhos com que a requisição saiu do app: o `apikey` e o
  // `Authorization` (`null` no que saiu sem ele).
  async function headersSentTo(
    url: string,
  ): Promise<{ apikey: string | null; authorization: string | null }> {
    http.get(url).subscribe();
    await settle();
    const request = httpTesting.expectOne(url);
    request.flush([]);
    return {
      apikey: request.request.headers.get('apikey'),
      authorization: request.request.headers.get('Authorization'),
    };
  }

  // Só o `Authorization`, para os testes que conferem o token.
  async function authorizationSentTo(url: string): Promise<string | null> {
    return (await headersSentTo(url)).authorization;
  }

  // US11, CA2. Com os dois cabeçalhos, quem pede é a conta que entrou (o papel `authenticated`
  // no banco), e as regras por linha (RLS) valem para ela.
  it('com sessão, a requisição ao servidor de dados sai com a chave do projeto e o token da sessão', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });

    expect(await headersSentTo(FIXED_ROUTES_URL)).toEqual({
      apikey: API_KEY,
      authorization: 'Bearer token-da-ana',
    });
  });

  // US11, CA2. Sem a chave do projeto a API recusa a requisição, então o visitante também a leva.
  // Ele não leva `Authorization`: só com a chave, quem pede é o papel `anon` do banco.
  it('sem sessão, a requisição ao servidor de dados sai só com a chave do projeto, sem o token', async () => {
    setUp();

    expect(await headersSentTo(FIXED_ROUTES_URL)).toEqual({ apikey: API_KEY, authorization: null });
  });

  // US11, CA2: a chave e o token são da conta no app, e o ViaCEP é de terceiros.
  it('com sessão, a consulta do CEP ao ViaCEP sai sem a chave do projeto e sem o token', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });

    expect(await headersSentTo(VIA_CEP_URL)).toEqual({ apikey: null, authorization: null });
  });

  // US11, CA2: só o servidor de dados recebe a chave e o token. Um endereço que só começa com as
  // mesmas letras do `apiUrl` não é o servidor de dados.
  it.each([
    `${environment.apiUrl}1/fixed_routes`,
    `${environment.apiUrl}.exemplo.com/fixed_routes`,
  ])(
    'com sessão, a requisição a %s, parecido com o servidor de dados, sai sem a chave do projeto e sem o token',
    async (url) => {
      setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });

      expect(await headersSentTo(url)).toEqual({ apikey: null, authorization: null });
    },
  );

  // US02, CA7, e US11, CA2: logo que o app abre, a sessão guardada no navegador ainda está sendo
  // lida. A requisição que saísse nesse meio-tempo iria sem o token de quem já tinha entrado.
  it('com a sessão guardada ainda sendo lida, a requisição espera e sai com o token', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-da-ana'), delayInitialSession: true });

    http.get(FIXED_ROUTES_URL).subscribe();
    await settle();
    httpTesting.expectNone(FIXED_ROUTES_URL);

    supabase.emitInitialSession();
    await settle();

    const request = httpTesting.expectOne(FIXED_ROUTES_URL);
    request.flush([]);
    expect(request.request.headers.get('apikey')).toBe(API_KEY);
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-da-ana');
  });

  // US20, CA9: quem já entrou abre o app sem internet com o token vencido. O SDK insiste em renovar
  // o token por cerca de 25 s antes de anunciar a sessão, e a requisição não fica parada esse tempo
  // todo: quando um pedido do SDK não sai com o navegador sem conexão, ela sai como a de quem não
  // entrou. A queda da conexão é o evento da janela; nenhum teste derruba a rede de verdade.
  it('sem internet e com a sessão guardada sem ser lida, a requisição sai só com a chave do projeto, sem o token, em vez de ficar parada', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-da-ana'), delayInitialSession: true });

    http.get(FIXED_ROUTES_URL).subscribe();
    await settle();
    httpTesting.expectNone(FIXED_ROUTES_URL);

    window.dispatchEvent(new Event('offline'));
    supabase.failNetwork();
    await settle();

    const request = httpTesting.expectOne(FIXED_ROUTES_URL);
    request.flush([]);
    expect(request.request.headers.get('apikey')).toBe(API_KEY);
    expect(request.request.headers.get('Authorization')).toBeNull();
  });

  // US11, CA2: o token vai como a sessão está na hora de cada requisição. O SDK renova o token antes
  // de vencer (`TOKEN_REFRESHED`), e a requisição seguinte leva o novo.
  it('depois da renovação do token, a requisição seguinte sai com o token novo', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-antigo') });
    expect(await authorizationSentTo(FIXED_ROUTES_URL)).toBe('Bearer token-antigo');

    supabase.emit('TOKEN_REFRESHED', fakeSession('conta-da-ana', 'token-renovado'));

    expect(await authorizationSentTo(FIXED_ROUTES_URL)).toBe('Bearer token-renovado');
  });

  // US02, CA8, e US11, CA2: no computador da faculdade, quem usa o navegador depois de "Sair" não
  // leva o token da pessoa que saiu. A chave do projeto continua indo: quem pede passa a ser o
  // visitante.
  it('depois da saída, a requisição seguinte sai só com a chave do projeto, sem o token', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });
    expect(await authorizationSentTo(FIXED_ROUTES_URL)).toBe('Bearer token-da-ana');

    supabase.emit('SIGNED_OUT', null);

    expect(await headersSentTo(FIXED_ROUTES_URL)).toEqual({ apikey: API_KEY, authorization: null });
  });

  // US11, CA2: o interceptor só vale se o app o registra. Aqui o `HttpClient` é o do app inteiro,
  // com a configuração dele (app.config.ts), e não o montado pelo teste: sem o registro, os testes
  // acima continuariam verdes e nenhuma requisição do app levaria a chave nem o token.
  it('no app, a requisição ao servidor de dados sai com a chave do projeto e o token da sessão', async () => {
    configure([
      ...appConfig.providers,
      provideHttpClientTesting(),
      provideFakeSupabase({ session: fakeSession('conta-da-ana', 'token-da-ana') }),
    ]);

    expect(await headersSentTo(FIXED_ROUTES_URL)).toEqual({
      apikey: API_KEY,
      authorization: 'Bearer token-da-ana',
    });
  });
});
