import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import {
  FakeSupabase,
  FakeSupabaseOptions,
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
