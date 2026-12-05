import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, lastValueFrom, toArray } from 'rxjs';
import type { Mock } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService, SignInResult, SignUpData, SignUpResult } from './auth.service';
import {
  FakeResendAnswer,
  FakeSignInAnswer,
  FakeSignOutAnswer,
  FakeSignUpAnswer,
  FakeSupabase,
  FakeSupabaseOptions,
  fakeAuthError,
  fakeNetworkError,
  fakeSession,
  fakeUser,
  provideFakeSupabase,
} from './testing/fake-supabase';

describe('AuthService', () => {
  // O AuthService com o cliente falso do Supabase, que começa com a sessão guardada escolhida pelo
  // teste (ou sem nenhuma). O `HttpTestingController` prova que o cadastro não fala com o json-server.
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

  // US20, CA9: quem já entrou e abre o app sem internet com o token vencido. O SDK insiste em
  // renovar o token por cerca de 25 s antes de anunciar a sessão guardada, e quem esperasse esse
  // anúncio deixaria a tela em branco. Por isso os guards e o `authInterceptor` têm uma espera
  // própria (`whenSessionSettled`), que termina também quando um pedido do SDK não sai com o
  // navegador sem conexão; a da entrada (`whenReady`) continua sendo a leitura de verdade. A queda
  // da conexão é o evento da janela, e o pedido que não sai é o `failNetwork` do cliente falso.
  describe('a espera de quem decide pela sessão', () => {
    it('termina quando a sessão guardada é lida', async () => {
      const auth = setUp({ session: fakeSession('conta-da-ana') });

      await auth.whenSessionSettled();

      expect(auth.signedIn()).toBe(true);
    });

    describe('com a sessão guardada ainda sendo lida', () => {
      let auth: AuthService;
      let supabase: FakeSupabase;
      // Avisam quando cada espera termina: a dos guards e a da entrada.
      let settled: Mock<() => void>;
      let ready: Mock<() => void>;

      beforeEach(() => {
        auth = setUp({ session: fakeSession('conta-da-ana'), delayInitialSession: true });
        supabase = TestBed.inject(FakeSupabase);
        settled = vi.fn();
        ready = vi.fn();
        auth.whenSessionSettled().then(settled);
        auth.whenReady().then(ready);
      });

      // O navegador volta a dizer que há conexão no fim de cada teste.
      afterEach(() => window.dispatchEvent(new Event('online')));

      it('sem conexão, termina sem sessão quando um pedido do SDK não sai, e a espera da entrada continua', async () => {
        window.dispatchEvent(new Event('offline'));
        await settle();
        // Só a queda não termina a espera: sem pedido que falhe, o SDK ainda pode responder.
        expect(settled).not.toHaveBeenCalled();

        supabase.failNetwork();
        await settle();

        expect(settled).toHaveBeenCalled();
        expect(auth.signedIn()).toBe(false);
        expect(auth.ready()).toBe(false);
        expect(ready).not.toHaveBeenCalled();
      });

      // Uma falha passageira não pode mandar para `/entrar` quem já entrou. E o "Wi-Fi sem
      // internet", que o navegador não percebe, está fora de escopo na spec.
      it('com o navegador dizendo que há conexão, o pedido do SDK que não sai não termina a espera', async () => {
        supabase.failNetwork();
        await settle();

        expect(settled).not.toHaveBeenCalled();

        supabase.emitInitialSession();
        await settle();

        expect(settled).toHaveBeenCalled();
        expect(auth.signedIn()).toBe(true);
      });

      // O SDK insiste, e cada pedido que não sai avisa de novo: o aviso que chega antes de o
      // navegador perceber a queda é seguido de outros.
      it('o pedido que não sai antes de o navegador perceber a queda não conta, e o seguinte termina a espera', async () => {
        supabase.failNetwork();
        await settle();
        expect(settled).not.toHaveBeenCalled();

        window.dispatchEvent(new Event('offline'));
        supabase.failNetwork();
        await settle();

        expect(settled).toHaveBeenCalled();
        expect(auth.signedIn()).toBe(false);
      });

      // A sessão guardada não foi apagada: quando a conexão volta, o SDK renova o token e anuncia
      // a sessão (`TOKEN_REFRESHED`).
      it('depois de a espera terminar sem sessão, a sessão que o SDK anuncia vale', async () => {
        window.dispatchEvent(new Event('offline'));
        supabase.failNetwork();
        await settle();
        expect(settled).toHaveBeenCalled();
        expect(auth.signedIn()).toBe(false);

        window.dispatchEvent(new Event('online'));
        supabase.emit('TOKEN_REFRESHED', fakeSession('conta-da-ana', 'token-renovado'));
        await settle();

        expect(auth.signedIn()).toBe(true);
        expect(auth.accessToken()).toBe('token-renovado');
        expect(auth.ready()).toBe(true);
        expect(ready).toHaveBeenCalled();
      });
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

  // US02, CA3: a conta pendente pede de novo o e-mail de verificação, pelo Supabase Auth. A tela recebe só o resultado, nunca o erro técnico: `sent` quando o e-mail saiu e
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
      supabase.answerResend({ error: null });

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

  // US02, CA8: o "Sair" encerra a sessão deste navegador, para a próxima pessoa no mesmo computador
  // (o da faculdade) não continuar dentro. Só deste navegador (`scope: 'local'`), sem tirar a pessoa
  // dos outros aparelhos dela; e o SDK apaga a sessão antes de avisar o servidor, então ela some
  // mesmo que a conexão caia.
  describe('a saída', () => {
    it.each<[string, FakeSignOutAnswer]>([
      ['o servidor confirma', { error: null }],
      ['a conexão cai', { error: fakeNetworkError() }],
    ])('encerra só a sessão deste navegador quando %s', async (_, answer) => {
      const auth = setUp({ session: fakeSession('conta-da-ana', 'token-da-ana') });
      const supabase = TestBed.inject(FakeSupabase);
      const signOut = vi.spyOn(supabase.auth, 'signOut');
      supabase.answerSignOut(answer);
      await auth.whenReady();

      await auth.signOut();

      expect(signOut).toHaveBeenCalledExactlyOnceWith({ scope: 'local' });
      expect(auth.signedIn()).toBe(false);
      expect(auth.currentUserId()).toBeNull();
      expect(auth.accessToken()).toBeNull();
    });
  });

  // US02, CA14 e CA15: a conta nasce no Supabase Auth, com o nome completo, e nada vai para a coleção
  // `users` do db.json. A tela recebe só o resultado, nunca o erro técnico (architecture.md §2.1).
  describe('o cadastro', () => {
    let auth: AuthService;
    let supabase: FakeSupabase;
    let httpTesting: HttpTestingController;

    const ana: SignUpData = {
      fullName: 'Ana Souza',
      email: 'ana.souza@alunos.utfpr.edu.br',
      password: 'carona2026',
    };

    beforeEach(async () => {
      auth = setUp();
      supabase = TestBed.inject(FakeSupabase);
      httpTesting = TestBed.inject(HttpTestingController);
      await auth.whenReady();
    });

    // Nenhuma requisição ao servidor de dados pode sobrar sem ter sido conferida pelo teste.
    afterEach(() => httpTesting.verify());

    // Pede o cadastro e deixa a resposta chegar. Devolve o resultado, ou `undefined` se ele não
    // chegou.
    async function signUp(data: SignUpData): Promise<SignUpResult | undefined> {
      let result: SignUpResult | undefined;
      auth.signUp(data).subscribe((value) => (result = value));
      await settle();
      return result;
    }

    // CA14, sem passar pela coleção `users`; e US01, CA4: maiúsculas e espaços nas pontas do e-mail
    // não contam. Chama o service direto porque o <input type="email"> da tela já tira os espaços
    // sozinho. Com o Confirm email ligado, a resposta traz a conta sem sessão: ela está pendente.
    it('cria a conta no Supabase Auth com o e-mail sem os espaços das pontas e em minúsculas e o nome completo, sem requisição a /users', async () => {
      const signUpRequest = vi.spyOn(supabase.auth, 'signUp');
      const signOut = vi.spyOn(supabase.auth, 'signOut');
      supabase.answerSignUp({ user: fakeUser('conta-da-ana') });

      const result = await signUp({ ...ana, email: '  Ana.Souza@ALUNOS.UTFPR.edu.br ' });

      expect(signUpRequest).toHaveBeenCalledExactlyOnceWith({
        email: 'ana.souza@alunos.utfpr.edu.br',
        password: 'carona2026',
        options: { data: { full_name: 'Ana Souza' } },
      });
      httpTesting.expectNone((request) => request.url.startsWith(`${environment.apiUrl}/users`));
      expect(result).toBe('created');
      expect(signOut).not.toHaveBeenCalled();
    });

    // CA14: com o Confirm email desligado, o Supabase Auth devolve a conta já ativa, com a sessão
    // dela, e o SDK a guarda. O cadastro não deixa ninguém dentro: a sessão é encerrada.
    it('com a conta já ativa (a sessão na resposta), encerra a sessão e devolve `created-active`', async () => {
      const signOut = vi.spyOn(supabase.auth, 'signOut');
      supabase.answerSignUp({ session: fakeSession('conta-da-ana') });

      const result = await signUp(ana);

      expect(result).toBe('created-active');
      expect(signOut).toHaveBeenCalledOnce();
      expect(auth.signedIn()).toBe(false);
      expect(auth.currentUserId()).toBeNull();
    });

    // CA14: a saída também passa pelo servidor do Supabase Auth. Se a conexão cair nela, a sessão
    // que o cadastro abriu não pode continuar neste navegador.
    it('com a conta já ativa e a conexão caindo na saída, a sessão também é encerrada', async () => {
      supabase.answerSignUp({ session: fakeSession('conta-da-ana') });
      supabase.answerSignOut({ error: fakeNetworkError() });

      const result = await signUp(ana);

      expect(result).toBe('created-active');
      expect(auth.signedIn()).toBe(false);
    });

    // CA15 e US01, CA9. A tradução é pelo `error.code`, nunca pela `message`, que vem em inglês.
    it.each<[string, SignUpResult, FakeSignUpAnswer]>([
      ['o e-mail que já tem conta', 'active', { error: fakeAuthError('user_already_exists', 422) }],
      ['o servidor que falha', 'failed', { error: fakeAuthError('unexpected_failure', 500) }],
      [
        'o excesso de cadastros',
        'failed',
        { error: fakeAuthError('over_email_send_rate_limit', 429) },
      ],
      ['a conexão que cai', 'failed', { error: fakeNetworkError() }],
    ])('traduz %s em `%s`', async (_, expected, answer) => {
      supabase.answerSignUp(answer);

      const result = await signUp(ana);

      expect(result).toBe(expected);
      expect(auth.signedIn()).toBe(false);
    });

    // Um erro que o SDK não conhece ele lança, em vez de devolver na resposta.
    it('traduz o erro lançado pelo cliente em `failed`', async () => {
      vi.spyOn(supabase.auth, 'signUp').mockRejectedValue(new TypeError('falhou'));

      const result = await signUp(ana);

      expect(result).toBe('failed');
    });
  });
});
