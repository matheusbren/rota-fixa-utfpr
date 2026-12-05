import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router, Routes, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { authGuard, guestGuard } from './auth.guards';
import {
  FakeSupabase,
  FakeSupabaseOptions,
  fakeSession,
  provideFakeSupabase,
} from './testing/fake-supabase';

// O core não importa de features/: as telas são de mentira, só para o teste ver aonde chega.
@Component({ selector: 'app-fake-sign-in', template: '<h1>Entrar</h1>' })
class FakeSignIn {}

@Component({ selector: 'app-fake-sign-up', template: '<h1>Criar conta</h1>' })
class FakeSignUp {}

@Component({ selector: 'app-fake-my-routes', template: '<h1>Minhas rotas</h1>' })
class FakeMyRoutes {}

@Component({ selector: 'app-fake-route-form', template: '<h1>Publicar uma rota fixa</h1>' })
class FakeRouteForm {}

// Os guards nas rotas como no app: o `authGuard` na frente de `minhas-rotas` (e das filhas), o
// `guestGuard` na frente de `entrar` e `criar-conta` (architecture.md §4).
const routes: Routes = [
  { path: 'entrar', component: FakeSignIn, canActivate: [guestGuard] },
  { path: 'criar-conta', component: FakeSignUp, canActivate: [guestGuard] },
  {
    path: 'minhas-rotas',
    canActivate: [authGuard],
    children: [
      { path: '', component: FakeMyRoutes },
      { path: 'nova', component: FakeRouteForm },
    ],
  },
];

describe('os guards da conta', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let supabase: FakeSupabase;
  let page: HTMLElement;
  // Cada navegação que terminou, com o endereço aonde ela chegou: a tela que a pessoa chegou a ver.
  let finished: string[];

  // O cliente do Supabase é o falso, com a sessão guardada que o teste escolher (ou nenhuma).
  async function setUp(options?: FakeSupabaseOptions): Promise<void> {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideFakeSupabase(options)],
    });
    router = TestBed.inject(Router);
    supabase = TestBed.inject(FakeSupabase);
    harness = await RouterTestingHarness.create();
    page = harness.fixture.nativeElement as HTMLElement;
    finished = [];
    router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        finished.push(event.urlAfterRedirects);
      }
    });
  }

  async function open(url: string): Promise<void> {
    await harness.navigateByUrl(url);
  }

  function heading(): string | undefined {
    return page.querySelector('h1')?.textContent?.trim();
  }

  // Deixa correr tudo o que já estava na fila, para conferir o que ainda não aconteceu.
  function settle(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve));
  }

  // US20, CA9: quem já entrou abre o app sem internet com o token vencido. O navegador avisa a
  // queda, e o pedido do SDK para renovar o token não sai; a sessão guardada continua sem ser
  // lida. Nenhum teste derruba a rede de verdade.
  function sdkRequestFailsOffline(): void {
    window.dispatchEvent(new Event('offline'));
    supabase.failNetwork();
  }

  // O navegador volta a dizer que há conexão no fim de cada teste.
  afterEach(() => window.dispatchEvent(new Event('online')));

  // US02, CA9: quem não entrou vai para a tela de entrar, que recebe o caminho de volta.
  describe('authGuard', () => {
    it.each([
      ['/minhas-rotas', '/entrar?voltar=%2Fminhas-rotas'],
      ['/minhas-rotas/nova', '/entrar?voltar=%2Fminhas-rotas%2Fnova'],
    ])('sem sessão, leva %s para %s', async (requested, expected) => {
      await setUp();

      await open(requested);

      expect(router.url).toBe(expected);
      expect(heading()).toBe('Entrar');
    });

    it.each([
      ['/minhas-rotas', 'Minhas rotas'],
      ['/minhas-rotas/nova', 'Publicar uma rota fixa'],
    ])('com sessão, abre %s', async (requested, title) => {
      await setUp({ session: fakeSession('conta-da-ana') });

      await open(requested);

      expect(router.url).toBe(requested);
      expect(heading()).toBe(title);
    });

    // CA7: ao recarregar, a sessão guardada no navegador ainda está sendo lida quando o roteador
    // decide. Quem decidisse antes mandaria para `/entrar` quem já entrou.
    it('com a sessão guardada que só chega depois, espera e fica em /minhas-rotas, sem passar por /entrar', async () => {
      await setUp({ session: fakeSession('conta-da-ana'), delayInitialSession: true });

      const navigation = router.navigateByUrl('/minhas-rotas');
      await settle();

      expect(finished).toEqual([]);
      expect(heading()).toBeUndefined();

      supabase.emitInitialSession();
      await navigation;
      await harness.fixture.whenStable();

      expect(router.url).toBe('/minhas-rotas');
      expect(heading()).toBe('Minhas rotas');
      expect(finished).toEqual(['/minhas-rotas']);
    });

    // US20, CA9: o SDK insiste em renovar o token por cerca de 25 s antes de anunciar a sessão. Quem
    // esperasse por ele deixaria a tela em branco: sem conexão, o guard decide sem sessão.
    it('sem internet e com a sessão guardada sem ser lida, leva /minhas-rotas para /entrar com o caminho de volta, sem esperar o SDK', async () => {
      await setUp({ session: fakeSession('conta-da-ana'), delayInitialSession: true });

      const navigation = router.navigateByUrl('/minhas-rotas');
      await settle();
      expect(finished).toEqual([]);

      sdkRequestFailsOffline();
      await navigation;
      await harness.fixture.whenStable();

      expect(router.url).toBe('/entrar?voltar=%2Fminhas-rotas');
      expect(heading()).toBe('Entrar');
      expect(finished).toEqual(['/entrar?voltar=%2Fminhas-rotas']);
    });
  });

  // US02, CA11: quem já entrou não tem o que fazer em `/entrar` nem em `/criar-conta`.
  describe('guestGuard', () => {
    it.each(['/entrar', '/criar-conta'])(
      'com sessão, leva %s para "Minhas rotas"',
      async (requested) => {
        await setUp({ session: fakeSession('conta-da-ana') });

        await open(requested);

        expect(router.url).toBe('/minhas-rotas');
        expect(heading()).toBe('Minhas rotas');
      },
    );

    it.each([
      ['/entrar', 'Entrar'],
      ['/criar-conta', 'Criar conta'],
    ])('sem sessão, abre %s', async (requested, title) => {
      await setUp();

      await open(requested);

      expect(router.url).toBe(requested);
      expect(heading()).toBe(title);
    });

    // CA7: quem já entrou e recarrega em `/entrar` não vê a tela de entrar piscar enquanto a sessão
    // guardada é lida.
    it('com a sessão guardada que só chega depois, espera e leva /entrar para "Minhas rotas", sem mostrar a tela de entrar', async () => {
      await setUp({ session: fakeSession('conta-da-ana'), delayInitialSession: true });

      const navigation = router.navigateByUrl('/entrar');
      await settle();

      expect(finished).toEqual([]);
      expect(heading()).toBeUndefined();

      supabase.emitInitialSession();
      await navigation;
      await harness.fixture.whenStable();

      expect(router.url).toBe('/minhas-rotas');
      expect(heading()).toBe('Minhas rotas');
      expect(finished).toEqual(['/minhas-rotas']);
    });

    // US20, CA9: sem conexão, o guard não segura a tela de entrar à espera do SDK.
    it('sem internet e com a sessão guardada sem ser lida, abre /entrar, sem esperar o SDK', async () => {
      await setUp({ session: fakeSession('conta-da-ana'), delayInitialSession: true });

      const navigation = router.navigateByUrl('/entrar');
      await settle();
      expect(finished).toEqual([]);

      sdkRequestFailsOffline();
      await navigation;
      await harness.fixture.whenStable();

      expect(router.url).toBe('/entrar');
      expect(heading()).toBe('Entrar');
      expect(finished).toEqual(['/entrar']);
    });
  });
});
