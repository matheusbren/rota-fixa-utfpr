import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, lastValueFrom, toArray } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService, SignInResult } from './auth.service';
import {
  FakeResendAnswer,
  FakeSignInAnswer,
  FakeSupabase,
  FakeSupabaseOptions,
  fakeAuthError,
  fakeNetworkError,
  fakeSession,
  provideFakeSupabase,
} from './testing/fake-supabase';

describe('AuthService', () => {
  // O AuthService com o cliente falso do Supabase, que começa com a sessão guardada escolhida pelo
  // teste (ou sem nenhuma). O teste faz o papel do json-server no cadastro.
  function setUp(options?: FakeSupabaseOptions): AuthService {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideFakeSupabase(options)],
    });
    return TestBed.inject(AuthService);
  }

  // Deixa correr tudo o que já estava na fila, para conferir o que ainda não aconteceu.
  function settle(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve));
  }

  // A sessão vem do Supabase Auth, que a guarda no navegador (architecture.md §2.1). É ela que os
  // guards, o interceptor e as telas leem (US02: CA1, CA7, CA12 e CA13).
  describe('a sessão', () => {
    it('sem sessão guardada, fica pronta sem ninguém dentro', async () => {
      const auth = setUp();

      await auth.whenReady();

      expect(auth.ready()).toBe(true);
      expect(auth.currentUserId()).toBeNull();
      expect(auth.accessToken()).toBeNull();
      expect(auth.signedIn()).toBe(false);
    });

    it('com a sessão guardada, a pessoa da sessão é a conta dela, com o token dela', async () => {
      const auth = setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });

      await auth.whenReady();

      expect(auth.currentUserId()).toBe('conta-da-ana');
      expect(auth.accessToken()).toBe('token-da-ana');
      expect(auth.signedIn()).toBe(true);
    });

    it('quando a sessão é encerrada (SIGNED_OUT), zera a pessoa e o token', async () => {
      const auth = setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });
      await auth.whenReady();

      TestBed.inject(FakeSupabase).emit('SIGNED_OUT', null);

      expect(auth.currentUserId()).toBeNull();
      expect(auth.accessToken()).toBeNull();
      expect(auth.signedIn()).toBe(false);
    });

    // US02, CA7: quem decidisse antes de a sessão guardada ser lida mandaria para `/entrar` quem
    // já entrou.
    it('só fica pronta quando a sessão guardada termina de ser lida (INITIAL_SESSION)', async () => {
      const auth = setUp({ session: fakeSession('conta-da-ana'), delayInitialSession: true });
      const ready = vi.fn();
      auth.whenReady().then(ready);
      await settle();

      expect(auth.ready()).toBe(false);
      expect(ready).not.toHaveBeenCalled();
      expect(auth.currentUserId()).toBeNull();

      TestBed.inject(FakeSupabase).emitInitialSession();
      await settle();

      expect(auth.ready()).toBe(true);
      expect(ready).toHaveBeenCalled();
      expect(auth.currentUserId()).toBe('conta-da-ana');
    });

    // Só o AuthService troca a sessão; as telas apenas a leem (architecture.md §2.1).
    it('entrega a sessão só para leitura', () => {
      const auth = setUp();

      expect(auth.currentUserId).not.toHaveProperty('set');
      expect(auth.accessToken).not.toHaveProperty('set');
      expect(auth.signedIn).not.toHaveProperty('set');
      expect(auth.ready).not.toHaveProperty('set');
    });
  });

  // US02: a entrada passa pelo Supabase Auth, e a tela recebe só o resultado, nunca o erro técnico
  // (architecture.md §2.1).
  describe('a entrada', () => {
    let auth: AuthService;
    let supabase: FakeSupabase;

    beforeEach(async () => {
      auth = setUp();
      supabase = TestBed.inject(FakeSupabase);
      await auth.whenReady();
    });

    // CA4: maiúsculas e espaços nas pontas do e-mail não contam, como no cadastro. Chama o service
    // direto porque o <input type="email"> da tela já tira os espaços sozinho.
    it('entra com o e-mail sem os espaços das pontas e em minúsculas, e a conta fica na sessão', async () => {
      const signInWithPassword = vi.spyOn(supabase.auth, 'signInWithPassword');
      supabase.answerSignIn({ session: fakeSession('conta-da-ana', 'token-da-ana') });

      const result = await firstValueFrom(auth.signIn('  Ana@UTFPR.edu.br ', 'carona2026'));

      expect(signInWithPassword).toHaveBeenCalledExactlyOnceWith({
        email: 'ana@utfpr.edu.br',
        password: 'carona2026',
      });
      expect(result).toBe('signed-in');
      expect(auth.currentUserId()).toBe('conta-da-ana');
      expect(auth.accessToken()).toBe('token-da-ana');
    });

    // A tradução é pelo `error.code`, nunca pela `message`, que vem em inglês.
    it.each<[string, SignInResult, FakeSignInAnswer]>([
      [
        'a senha errada ou o e-mail sem conta',
        'invalid',
        { error: fakeAuthError('invalid_credentials') },
      ],
      ['a conta pendente', 'unverified', { error: fakeAuthError('email_not_confirmed') }],
      ['o servidor que falha', 'failed', { error: fakeAuthError('unexpected_failure', 500) }],
      [
        'o excesso de tentativas',
        'failed',
        { error: fakeAuthError('over_request_rate_limit', 429) },
      ],
      ['a conexão que cai', 'failed', { error: fakeNetworkError() }],
    ])('traduz %s em `%s`', async (_, expected, answer) => {
      supabase.answerSignIn(answer);

      const result = await firstValueFrom(auth.signIn('ana@utfpr.edu.br', 'carona2026'));

      expect(result).toBe(expected);
      expect(auth.signedIn()).toBe(false);
    });

    // Um erro que o SDK não conhece ele lança, em vez de devolver na resposta.
    it('traduz o erro lançado pelo cliente em `failed`', async () => {
      vi.spyOn(supabase.auth, 'signInWithPassword').mockRejectedValue(new TypeError('falhou'));

      const result = await firstValueFrom(auth.signIn('ana@utfpr.edu.br', 'carona2026'));

      expect(result).toBe('failed');
    });
  });

  // US02, CA9: a tela navega para a tela pedida assim que recebe o `signed-in`, e o `authGuard`
  // confere a sessão. Se o pedido saísse antes de a sessão guardada ser lida, o `INITIAL_SESSION`
  // que chegasse depois do `SIGNED_IN` deixaria a sessão vazia, e o guard levaria de volta a
  // `/entrar` quem acabou de entrar.
  describe('a entrada com a sessão guardada ainda sendo lida', () => {
    it('só pede a entrada depois de a sessão guardada ser lida (INITIAL_SESSION)', async () => {
      const auth = setUp({ delayInitialSession: true });
      const supabase = TestBed.inject(FakeSupabase);
      const signInWithPassword = vi.spyOn(supabase.auth, 'signInWithPassword');
      supabase.answerSignIn({ session: fakeSession('conta-da-ana') });

      const result = firstValueFrom(auth.signIn('ana@utfpr.edu.br', 'carona2026'));
      await settle();

      expect(signInWithPassword).not.toHaveBeenCalled();

      supabase.emitInitialSession();

      expect(await result).toBe('signed-in');
      expect(signInWithPassword).toHaveBeenCalledExactlyOnceWith({
        email: 'ana@utfpr.edu.br',
        password: 'carona2026',
      });
      expect(auth.currentUserId()).toBe('conta-da-ana');
    });
  });

  // US02, CA3 (e US01, CA7): a conta pendente pede de novo o e-mail de verificação, pelo Supabase
  // Auth. A tela recebe só o resultado, nunca o erro técnico: `sent` quando o e-mail saiu e
  // `failed` quando não saiu, para avisar a falha em vez de ficar em silêncio (PRD §7).
  describe('o reenvio do e-mail de verificação', () => {
    let auth: AuthService;
    let supabase: FakeSupabase;

    beforeEach(() => {
      auth = setUp();
      supabase = TestBed.inject(FakeSupabase);
    });

    // O e-mail é o que a pessoa digitou, normalizado como na entrada e no cadastro. Chama o service
    // direto porque o <input type="email"> da tela já tira os espaços sozinho.
    it('pede o e-mail de verificação do cadastro, com o e-mail sem os espaços das pontas e em minúsculas, e devolve `sent`', async () => {
      const resend = vi.spyOn(supabase.auth, 'resend');

      const results = await lastValueFrom(
        auth.resendVerification('  Ana@UTFPR.edu.br ').pipe(toArray()),
      );

      expect(resend).toHaveBeenCalledExactlyOnceWith({ type: 'signup', email: 'ana@utfpr.edu.br' });
      expect(results).toEqual(['sent']);
    });

    // A tradução não olha o `error.code`: qualquer recusa ou queda é a mesma falha para a tela.
    it.each<[string, FakeResendAnswer]>([
      ['o excesso de reenvios', { error: fakeAuthError('over_email_send_rate_limit', 429) }],
      ['o servidor que falha', { error: fakeAuthError('unexpected_failure', 500) }],
      ['a conexão que cai', { error: fakeNetworkError() }],
    ])('traduz %s em `failed`', async (_, answer) => {
      supabase.answerResend(answer);

      const results = await lastValueFrom(
        auth.resendVerification('ana@utfpr.edu.br').pipe(toArray()),
      );

      expect(results).toEqual(['failed']);
    });

    // Um erro que o SDK não conhece ele lança, em vez de devolver na resposta.
    it('traduz o erro lançado pelo cliente em `failed`', async () => {
      vi.spyOn(supabase.auth, 'resend').mockRejectedValue(new TypeError('falhou'));

      const results = await lastValueFrom(
        auth.resendVerification('ana@utfpr.edu.br').pipe(toArray()),
      );

      expect(results).toEqual(['failed']);
    });
  });

  describe('o cadastro', () => {
    let auth: AuthService;
    let httpTesting: HttpTestingController;

    beforeEach(() => {
      auth = setUp();
      httpTesting = TestBed.inject(HttpTestingController);
    });

    // Nenhuma requisição pode sobrar sem ter sido conferida pelo teste.
    afterEach(() => httpTesting.verify());

    // Antes de gravar, o cadastro procura o e-mail (CA6). Aqui o servidor responde que não
    // achou conta nenhuma, para o cadastro seguir até a gravação.
    function answerEmailSearchWithNoAccount(): void {
      httpTesting
        .expectOne(
          (request) => request.method === 'GET' && request.url === `${environment.apiUrl}/users`,
        )
        .flush([]);
    }

    // CA3: o e-mail é gravado normalizado. Chama o service direto porque o
    // <input type="email"> da tela já tira os espaços sozinho e esconderia a falta do trim().
    it('grava o e-mail sem os espaços das pontas e em minúsculas', () => {
      auth
        .signUp({
          fullName: 'Ana Souza',
          email: '  Ana.Souza@ALUNOS.UTFPR.edu.br ',
          password: 'carona2026',
        })
        .subscribe();
      answerEmailSearchWithNoAccount();

      const request = httpTesting.expectOne(`${environment.apiUrl}/users`);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toMatchObject({ email: 'ana.souza@alunos.utfpr.edu.br' });
    });

    // CA6: a busca do e-mail repetido também sai normalizada. O json-server compara com
    // igualdade exata, e a conta foi gravada normalizada: sem isso, a busca não a acharia.
    it('procura a conta pelo e-mail sem os espaços das pontas e em minúsculas', () => {
      auth
        .signUp({
          fullName: 'Ana Souza',
          email: '  Ana.Souza@ALUNOS.UTFPR.edu.br ',
          password: 'carona2026',
        })
        .subscribe();

      const search = httpTesting.expectOne(
        `${environment.apiUrl}/users?email=ana.souza@alunos.utfpr.edu.br`,
      );
      expect(search.request.method).toBe('GET');
    });
  });
});
