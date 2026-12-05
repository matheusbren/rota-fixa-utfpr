import {
  HttpClient,
  HttpErrorResponse,
  HttpInterceptorFn,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { EnvironmentProviders, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { appConfig } from '../../app.config';
import { AuthService } from '../auth/auth.service';
import {
  FakeSupabase,
  FakeSupabaseOptions,
  fakeSession,
  provideFakeSupabase,
} from '../auth/testing/fake-supabase';
import { ApiProblem, ApiStatusService } from './api-status.service';
import { errorInterceptor } from './error.interceptor';

// A tabela das rotas no servidor de dados. O endereço sai do `environment.apiUrl`, como os
// Services o montam (plano da US11, "O aviso global de erro").
const FIXED_ROUTES_URL = `${environment.apiUrl}/fixed_routes`;

// A consulta de um CEP no ViaCEP, a API pública de terceiros da US04.
const VIA_CEP_URL = 'https://viacep.com.br/ws/85010000/json/';

// Como o servidor responde, escolhido pelo teste.
type Answer = (request: TestRequest) => void;

const noConnection: Answer = (request) => request.error(new ProgressEvent('error'));

function failWith(status: number, statusText: string, body: object | null = null): Answer {
  return (request) => request.flush(body, { status, statusText });
}

// As falhas que acendem a faixa, cada uma com o problema que ela avisa (CA15 e CA16).
const FAILURES: [string, ApiProblem, Answer][] = [
  ['sem resposta (status 0)', 'offline', noConnection],
  ['500', 'server', failWith(500, 'Internal Server Error')],
  ['503', 'server', failWith(503, 'Service Unavailable')],
  ['403', 'forbidden', failWith(403, 'Forbidden', { code: '42501' })],
  ['401', 'session-expired', failWith(401, 'Unauthorized', { code: 'PGRST301' })],
];

// As respostas de erro que são assunto da tela, como a da rota que não existe (CA16).
const SCREEN_ERRORS: [string, Answer][] = [
  ['400', failWith(400, 'Bad Request', { code: '22P02' })],
  ['406', failWith(406, 'Not Acceptable', { code: 'PGRST116' })],
  ['409', failWith(409, 'Conflict', { code: '23505' })],
];

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let apiStatus: ApiStatusService;
  // O que o servidor respondeu, visto antes de passar pelo `errorInterceptor`.
  let errorFromServer: unknown;

  // Guarda o erro como ele sai do servidor. Fica depois do `errorInterceptor` na lista, o lado do
  // servidor, para o teste comparar com o que chega a quem pediu.
  const recordServerError: HttpInterceptorFn = (request, next) =>
    next(request).pipe(tap({ error: (error: unknown) => (errorFromServer = error) }));

  // O teste faz o papel dos servidores e responde cada requisição.
  function configure(providers: (Provider | EnvironmentProviders)[]): void {
    TestBed.configureTestingModule({ providers });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    apiStatus = TestBed.inject(ApiStatusService);
  }

  // O interceptor no `HttpClient`. O cliente do Supabase é o falso, com a sessão guardada que o
  // teste escolher (ou nenhuma).
  function setUp(options?: FakeSupabaseOptions): void {
    errorFromServer = undefined;
    configure([
      provideHttpClient(withInterceptors([errorInterceptor, recordServerError])),
      provideHttpClientTesting(),
      provideFakeSupabase(options),
    ]);
  }

  // Nenhuma requisição pode sobrar sem ter sido respondida pelo teste.
  afterEach(() => httpTesting.verify());

  // Deixa correr tudo o que já estava na fila: a leitura da sessão guardada e a saída.
  function settle(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve));
  }

  // Pede o endereço, responde como o teste mandou e devolve o que chegou a quem pediu.
  async function request(
    url: string,
    answer: Answer,
  ): Promise<{ value?: unknown; error?: unknown }> {
    const outcome: { value?: unknown; error?: unknown } = {};
    http.get(url).subscribe({
      next: (value) => (outcome.value = value),
      error: (error: unknown) => (outcome.error = error),
    });
    await settle();
    answer(httpTesting.expectOne(url));
    await settle();
    return outcome;
  }

  // CA15 e CA16: cada falha do servidor de dados acende a faixa com a causa dela.
  it.each(FAILURES)(
    'a resposta %s acende a faixa com o problema %s',
    async (_, problem, answer) => {
      setUp();

      await request(FIXED_ROUTES_URL, answer);

      expect(apiStatus.problem()).toBe(problem);
    },
  );

  // US20, CA8: no build de produção, o service worker do Angular responde 504 no lugar do pedido
  // que não saiu por falta de rede, e o app não vê a falha sem resposta (status 0). Sem conexão,
  // esse 504 é a mesma causa do aviso de sem internet, que a casca já esconde atrás dele: fica um
  // aviso só. Com conexão, o 504 é do servidor, como sempre foi. A queda da conexão é o evento da
  // janela; nenhum teste derruba a rede de verdade.
  describe('a resposta 504, que o service worker dá ao pedido que não saiu', () => {
    // O navegador volta a dizer que há conexão no fim de cada teste.
    afterEach(() => window.dispatchEvent(new Event('online')));

    it('sem conexão, acende a faixa com o problema offline', async () => {
      setUp();
      window.dispatchEvent(new Event('offline'));

      await request(FIXED_ROUTES_URL, failWith(504, 'Gateway Timeout'));

      expect(apiStatus.problem()).toBe('offline');
    });

    it('com conexão, acende a faixa com o problema server', async () => {
      setUp();

      await request(FIXED_ROUTES_URL, failWith(504, 'Gateway Timeout'));

      expect(apiStatus.problem()).toBe('server');
    });

    // CA8: "as outras mensagens da faixa de erro continuam como estão". Só o 504 muda de causa.
    it('sem conexão, a resposta 500 continua acendendo a faixa com o problema server', async () => {
      setUp();
      window.dispatchEvent(new Event('offline'));

      await request(FIXED_ROUTES_URL, failWith(500, 'Internal Server Error'));

      expect(apiStatus.problem()).toBe('server');
    });
  });

  // CA16: o token inválido ou vencido encerra a sessão. Quem leva a pessoa para `/entrar` é a
  // casca, que reage ao fim da sessão (architecture.md §4).
  it('o 401 também encerra a sessão de quem entrou', async () => {
    setUp({ session: fakeSession('conta-da-ana', 'token-vencido') });
    const auth = TestBed.inject(AuthService);
    const signOut = vi.spyOn(TestBed.inject(FakeSupabase).auth, 'signOut');
    await settle();
    expect(auth.signedIn()).toBe(true);

    await request(FIXED_ROUTES_URL, failWith(401, 'Unauthorized', { code: 'PGRST301' }));

    expect(signOut).toHaveBeenCalledOnce();
    expect(auth.signedIn()).toBe(false);
  });

  // Só o 401 encerra a sessão: as outras falhas não tiram ninguém da conta.
  it.each(FAILURES.filter(([, problem]) => problem !== 'session-expired'))(
    'a resposta %s não encerra a sessão',
    async (_, __, answer) => {
      setUp({ session: fakeSession('conta-da-ana') });
      const signOut = vi.spyOn(TestBed.inject(FakeSupabase).auth, 'signOut');

      await request(FIXED_ROUTES_URL, answer);

      expect(signOut).not.toHaveBeenCalled();
      expect(TestBed.inject(AuthService).signedIn()).toBe(true);
    },
  );

  // CA15: a requisição seguinte ao servidor de dados recebe uma resposta sem nenhum desses erros,
  // e a faixa acesa some.
  it('o sucesso da requisição seguinte apaga a faixa acesa', async () => {
    setUp();
    await request(FIXED_ROUTES_URL, noConnection);
    expect(apiStatus.problem()).toBe('offline');

    await request(FIXED_ROUTES_URL, (answer) => answer.flush([]));

    expect(apiStatus.problem()).toBeNull();
  });

  // CA16: o outro 4xx é assunto da tela, como a rota que não existe. O servidor respondeu, então a
  // faixa acesa some, e nenhuma faixa nova acende.
  it.each(SCREEN_ERRORS)('a resposta %s apaga a faixa acesa', async (_, answer) => {
    setUp();
    await request(FIXED_ROUTES_URL, failWith(500, 'Internal Server Error'));
    expect(apiStatus.problem()).toBe('server');

    await request(FIXED_ROUTES_URL, answer);

    expect(apiStatus.problem()).toBeNull();
  });

  // Os Services continuam com o `catchError` deles, e as telas continuam recebendo `failed`: o
  // interceptor avisa a causa e devolve o mesmo erro, sem engolir nem trocar.
  it.each([
    ...FAILURES.map(([label, , answer]): [string, Answer] => [label, answer]),
    ...SCREEN_ERRORS,
  ])('a resposta %s chega a quem pediu como o mesmo erro do servidor', async (_, answer) => {
    setUp({ session: fakeSession('conta-da-ana') });

    const outcome = await request(FIXED_ROUTES_URL, answer);

    expect(outcome.value).toBeUndefined();
    expect(outcome.error).toBeInstanceOf(HttpErrorResponse);
    expect(outcome.error).toBe(errorFromServer);
  });

  // CA16: a falha do CEP é de um campo só, e o formulário já avisa (US04, CA8). Um endereço que só
  // começa com as mesmas letras do `apiUrl` também não é o servidor de dados.
  it.each([VIA_CEP_URL, `${environment.apiUrl}1/fixed_routes`])(
    'a falha da requisição a %s não acende a faixa',
    async (url) => {
      setUp();

      await request(url, noConnection);
      await request(url, failWith(503, 'Service Unavailable'));

      expect(apiStatus.problem()).toBeNull();
    },
  );

  // A resposta de outro servidor não diz nada sobre o servidor de dados: a faixa acesa continua.
  it('o sucesso da consulta do CEP não apaga a faixa acesa', async () => {
    setUp();
    await request(FIXED_ROUTES_URL, noConnection);

    await request(VIA_CEP_URL, (answer) => answer.flush({ bairro: 'Centro' }));

    expect(apiStatus.problem()).toBe('offline');
  });

  // O interceptor só vale se o app o registra. Aqui o `HttpClient` é o do app inteiro, com a
  // configuração dele (app.config.ts), e não o montado pelo teste: sem o registro, os testes acima
  // continuariam verdes e nenhuma falha do app acenderia a faixa.
  it('no app, a falha da requisição ao servidor de dados acende a faixa', async () => {
    configure([...appConfig.providers, provideHttpClientTesting()]);

    await request(FIXED_ROUTES_URL, noConnection);

    expect(apiStatus.problem()).toBe('offline');
  });
});
