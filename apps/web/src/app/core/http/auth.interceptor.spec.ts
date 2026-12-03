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

// A coleção das rotas no servidor de dados (o json-server, até a Atividade 15).
const FIXED_ROUTES_URL = `${environment.apiUrl}/fixed_routes`;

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

  // Nenhuma requisição pode sobrar sem ter sido conferida pelo teste.
  afterEach(() => httpTesting.verify());

  // Deixa correr tudo o que já estava na fila, para conferir o que ainda não aconteceu.
  function settle(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve));
  }

  // Pede o endereço e devolve o `Authorization` com que a requisição saiu do app (`null` se saiu
  // sem ele).
  async function authorizationSentTo(url: string): Promise<string | null> {
    http.get(url).subscribe();
    await settle();
    const request = httpTesting.expectOne(url);
    request.flush([]);
    return request.request.headers.get('Authorization');
  }

  // US02, CA12
  it('com sessão, a requisição ao servidor de dados sai com o token da sessão', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });

    expect(await authorizationSentTo(FIXED_ROUTES_URL)).toBe('Bearer token-da-ana');
  });

  // US02, CA12
  it('sem sessão, a requisição ao servidor de dados sai sem o cabeçalho', async () => {
    setUp();

    expect(await authorizationSentTo(FIXED_ROUTES_URL)).toBeNull();
  });

  // US02, CA12: o token é da conta no app, e o ViaCEP é de terceiros.
  it('com sessão, a consulta do CEP ao ViaCEP sai sem o cabeçalho', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });

    expect(await authorizationSentTo(VIA_CEP_URL)).toBeNull();
  });

  // US02, CA12: só o servidor de dados recebe o token. Um endereço que começa com as mesmas letras
  // do `apiUrl` é de outro servidor: outra porta, ou outro domínio.
  it.each([
    `${environment.apiUrl}1/fixed_routes`,
    `${environment.apiUrl}.exemplo.com/fixed_routes`,
  ])(
    'com sessão, a requisição a %s, parecido com o servidor de dados, sai sem o cabeçalho',
    async (url) => {
      setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });

      expect(await authorizationSentTo(url)).toBeNull();
    },
  );

  // US02, CA7 e CA12: logo que o app abre, a sessão guardada no navegador ainda está sendo lida. A
  // requisição que saísse nesse meio-tempo iria sem o token de quem já tinha entrado.
  it('com a sessão guardada ainda sendo lida, a requisição espera e sai com o token', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-da-ana'), delayInitialSession: true });

    http.get(FIXED_ROUTES_URL).subscribe();
    await settle();
    httpTesting.expectNone(FIXED_ROUTES_URL);

    supabase.emitInitialSession();
    await settle();

    const request = httpTesting.expectOne(FIXED_ROUTES_URL);
    request.flush([]);
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-da-ana');
  });

  // US02, CA12: o token vai como a sessão está na hora de cada requisição. O SDK renova o token antes
  // de vencer (`TOKEN_REFRESHED`), e a requisição seguinte leva o novo.
  it('depois da renovação do token, a requisição seguinte sai com o token novo', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-antigo') });
    expect(await authorizationSentTo(FIXED_ROUTES_URL)).toBe('Bearer token-antigo');

    supabase.emit('TOKEN_REFRESHED', fakeSession('conta-da-ana', 'token-renovado'));

    expect(await authorizationSentTo(FIXED_ROUTES_URL)).toBe('Bearer token-renovado');
  });

  // US02, CA8 e CA12: no computador da faculdade, quem usa o navegador depois de "Sair" não leva o
  // token da pessoa que saiu.
  it('depois da saída, a requisição seguinte sai sem o cabeçalho', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });
    expect(await authorizationSentTo(FIXED_ROUTES_URL)).toBe('Bearer token-da-ana');

    supabase.emit('SIGNED_OUT', null);

    expect(await authorizationSentTo(FIXED_ROUTES_URL)).toBeNull();
  });

  // US02, CA12: o interceptor só vale se o app o registra. Aqui o `HttpClient` é o do app inteiro,
  // com a configuração dele (app.config.ts), e não o montado pelo teste: sem o registro, os testes
  // acima continuariam verdes e nenhuma requisição do app levaria o token.
  it('no app, a requisição ao servidor de dados sai com o token da sessão', async () => {
    configure([
      ...appConfig.providers,
      provideHttpClientTesting(),
      provideFakeSupabase({ session: fakeSession('conta-da-ana', 'token-da-ana') }),
    ]);

    expect(await authorizationSentTo(FIXED_ROUTES_URL)).toBe('Bearer token-da-ana');
  });
});
