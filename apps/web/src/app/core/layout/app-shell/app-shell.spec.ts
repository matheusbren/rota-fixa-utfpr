import { Component, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { authGuard, guestGuard } from '../../auth/auth.guards';
import { FakeSupabase, fakeSession, provideFakeSupabase } from '../../auth/testing/fake-supabase';
import { ApiProblem, ApiStatusService } from '../../http/api-status.service';
import { AppShell } from './app-shell';

// O core não importa de features/: as telas do palco são de mentira, só para o teste. O acesso é o
// das telas de verdade (architecture.md §4, app.routes.ts): `/entrar` e `/criar-conta` com o
// `guestGuard`; as telas de "Minhas rotas" atrás do `authGuard`, que está na rota mãe delas; e uma
// tela pública, que qualquer um abre.
@Component({ selector: 'app-fake-sign-in', template: '<h1>Tela de entrar</h1>' })
class FakeSignIn {}

@Component({ selector: 'app-fake-sign-up', template: '<h1>Tela de cadastro</h1>' })
class FakeSignUp {}

@Component({ selector: 'app-fake-my-routes', template: '<h1>Minhas rotas</h1>' })
class FakeMyRoutes {}

@Component({ selector: 'app-fake-route-form', template: '<h1>Publicar uma rota fixa</h1>' })
class FakeRouteForm {}

@Component({ selector: 'app-fake-other-page', template: '<h1>Outra tela</h1>' })
class FakeOtherPage {}

const routes: Routes = [
  {
    path: '',
    component: AppShell,
    children: [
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
      { path: 'outra-tela', component: FakeOtherPage },
    ],
  },
];

// O menu de quem não entrou e o de quem entrou (US02, CA1).
const GUEST_MENU = ['Entrar', 'Criar conta'];
const SIGNED_IN_MENU = ['Minhas rotas', 'Publicar uma rota fixa', 'Sair'];

describe('AppShell', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let page: HTMLElement;

  // Abre o app em `url`. O cliente do Supabase é o falso; sem outro escolhido pelo teste, ninguém
  // entrou (o padrão de todos os testes, `test-providers.ts`).
  async function setUp(url: string, ...providers: Provider[]): Promise<void> {
    TestBed.configureTestingModule({ providers: [provideRouter(routes), ...providers] });
    harness = await RouterTestingHarness.create(url);
    router = TestBed.inject(Router);
    page = harness.fixture.nativeElement as HTMLElement;
  }

  // A sessão guardada da Ana: ela já entrou quando o app abre.
  function signedIn(): Provider[] {
    return provideFakeSupabase({ session: fakeSession('conta-da-ana') });
  }

  // O jsdom não aplica CSS. No drawer do DaisyUI, quem mostra a gaveta é o checkbox
  // `.drawer-toggle` marcado, então é ele que diz se a gaveta está aberta.
  function drawerIsOpen(): boolean {
    return page.querySelector<HTMLInputElement>('.drawer-toggle')?.checked ?? false;
  }

  function menuButton(): HTMLElement | null {
    return page.querySelector<HTMLElement>('app-top-bar button[aria-label="Abrir menu"]');
  }

  function drawerLink(label: string): HTMLAnchorElement | undefined {
    return Array.from(page.querySelectorAll<HTMLAnchorElement>('.drawer-side app-side-nav a')).find(
      (link) => link.textContent?.trim() === label,
    );
  }

  function signOutButton(): HTMLButtonElement | undefined {
    return Array.from(
      page.querySelectorAll<HTMLButtonElement>('.drawer-side app-side-nav button'),
    ).find((button) => button.textContent?.trim() === 'Sair');
  }

  // Os itens do menu, links e botões, na ordem em que a pessoa os lê.
  function menuItems(): string[] {
    return Array.from(
      page.querySelectorAll<HTMLElement>(
        '.drawer-side app-side-nav a, .drawer-side app-side-nav button',
      ),
    ).map((item) => item.textContent?.trim() ?? '');
  }

  function overlay(): HTMLElement | null {
    return page.querySelector<HTMLElement>('.drawer-side .drawer-overlay');
  }

  function stageTitle(): string | undefined {
    return page.querySelector('main h1')?.textContent?.trim();
  }

  // O jsdom não anda pelo Tab: a primeira parada é o primeiro elemento focável
  // (tabIndex 0 ou mais) na ordem do documento.
  function firstTabStop(): HTMLElement | undefined {
    return Array.from(
      page.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]'),
    ).find((element) => element.tabIndex >= 0 && !element.hasAttribute('disabled'));
  }

  async function tap(element: HTMLElement | null | undefined): Promise<void> {
    expect(element).toBeTruthy();
    element?.click();
    await harness.fixture.whenStable();
  }

  async function open(url: string): Promise<void> {
    await router.navigateByUrl(url);
    await harness.fixture.whenStable();
  }

  // Um evento de sessão vindo de fora da tela: outra aba, a renovação recusada, a entrada.
  async function sessionEvent(...event: Parameters<FakeSupabase['emit']>): Promise<void> {
    TestBed.inject(FakeSupabase).emit(...event);
    await harness.fixture.whenStable();
  }

  // As faixas da casca: os avisos com `role="status"` que estão fora do `<main>`. Os das telas
  // ficam dentro dele.
  function shellStrips(): HTMLElement[] {
    return Array.from(page.querySelectorAll<HTMLElement>('[role="status"]')).filter(
      (element) => element.closest('main') === null,
    );
  }

  // O problema do servidor de dados, como o `errorInterceptor` o avisa.
  async function apiStatusChange(change: (apiStatus: ApiStatusService) => void): Promise<void> {
    change(TestBed.inject(ApiStatusService));
    await harness.fixture.whenStable();
  }

  describe('a gaveta', () => {
    // Começa fora do cadastro, para que ir até ele (ou não ir) apareça no palco.
    beforeEach(() => setUp('/outra-tela'));

    // CA2, primeira parte
    it('abre a gaveta com o link "Criar conta" ao tocar no ☰ do cabeçalho', async () => {
      expect(drawerIsOpen()).toBe(false);

      await tap(menuButton());

      expect(drawerIsOpen()).toBe(true);
      expect(drawerLink('Criar conta')).toBeDefined();
    });

    // CA2, segunda parte
    it('fecha a gaveta e mostra a tela de cadastro ao tocar no link "Criar conta"', async () => {
      await tap(menuButton());
      await tap(drawerLink('Criar conta'));

      expect(drawerIsOpen()).toBe(false);
      expect(router.url).toBe('/criar-conta');
      expect(stageTitle()).toBe('Tela de cadastro');
    });

    // CA2, terceira parte
    it('fecha a gaveta sem mudar de tela ao tocar fora dela', async () => {
      await tap(menuButton());
      await tap(overlay());

      expect(drawerIsOpen()).toBe(false);
      expect(router.url).toBe('/outra-tela');
      expect(stageTitle()).toBe('Outra tela');

      // O overlay desmarca o checkbox por conta própria; o ☰ precisa continuar abrindo depois.
      await tap(menuButton());
      expect(drawerIsOpen()).toBe(true);
    });

    // Decisão do plan.md ("Estado da gaveta"): a tecla Esc também fecha a gaveta.
    it('fecha a gaveta sem mudar de tela ao apertar Esc', async () => {
      await tap(menuButton());

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await harness.fixture.whenStable();

      expect(drawerIsOpen()).toBe(false);
      expect(router.url).toBe('/outra-tela');
      expect(stageTitle()).toBe('Outra tela');
    });

    // PRD §7 (navegação por teclado): o ☰ é o controle da gaveta. O checkbox do DaisyUI
    // fica invisível, então não pode receber o Tab nem ser lido como "Fechar menu".
    it('leva o primeiro Tab ao ☰, sem parar no checkbox escondido da gaveta', () => {
      const drawerToggle = page.querySelector<HTMLInputElement>('.drawer-toggle');

      expect(firstTabStop()).toBe(menuButton());
      expect(drawerToggle?.getAttribute('aria-hidden')).toBe('true');
    });
  });

  // US02, CA1: o menu é o de quem entrou ou o de quem não entrou, conforme a sessão.
  describe('o menu', () => {
    it('sem sessão, mostra "Entrar" e "Criar conta", sem "Sair"', async () => {
      await setUp('/outra-tela');

      expect(menuItems()).toEqual(GUEST_MENU);
      expect(drawerLink('Entrar')?.getAttribute('href')).toBe('/entrar');
      expect(drawerLink('Criar conta')?.getAttribute('href')).toBe('/criar-conta');
    });

    it('com sessão, mostra "Minhas rotas", "Publicar uma rota fixa" e "Sair", no lugar de "Entrar" e "Criar conta"', async () => {
      await setUp('/outra-tela', signedIn());

      expect(menuItems()).toEqual(SIGNED_IN_MENU);
      expect(drawerLink('Minhas rotas')?.getAttribute('href')).toBe('/minhas-rotas');
      expect(drawerLink('Publicar uma rota fixa')?.getAttribute('href')).toBe('/minhas-rotas/nova');
    });

    // A tela de entrar é que leva a "Minhas rotas"; aqui, a de mentira fica onde está.
    it('passa a ser o de quem entrou quando a pessoa entra com o app aberto', async () => {
      await setUp('/entrar');
      expect(menuItems()).toEqual(GUEST_MENU);

      await sessionEvent('SIGNED_IN', fakeSession('conta-da-ana'));

      expect(menuItems()).toEqual(SIGNED_IN_MENU);
    });
  });

  // US02, CA8: sair encerra a sessão, leva a `/entrar`, e as telas que pedem conta voltam a levar
  // para lá. Dentro de "Minhas rotas" e numa tela pública, a saída é a mesma.
  describe('o "Sair"', () => {
    it.each([
      ['/minhas-rotas/nova', 'Publicar uma rota fixa'],
      ['/outra-tela', 'Outra tela'],
    ])(
      'em %s, encerra a sessão, leva a /entrar com o menu de quem não entrou, e "Minhas rotas" passa a levar a /entrar',
      async (url, title) => {
        await setUp(url, signedIn());
        expect(stageTitle()).toBe(title);
        const signOut = vi.spyOn(TestBed.inject(FakeSupabase).auth, 'signOut');

        await tap(menuButton());
        await tap(signOutButton());

        expect(signOut).toHaveBeenCalledOnce();
        expect(router.url).toBe('/entrar');
        expect(stageTitle()).toBe('Tela de entrar');
        expect(menuItems()).toEqual(GUEST_MENU);
        expect(drawerIsOpen()).toBe(false);

        await open('/minhas-rotas');

        expect(router.url).toBe('/entrar?voltar=%2Fminhas-rotas');
        expect(stageTitle()).toBe('Tela de entrar');
      },
    );

    // Depois de sair, a pessoa (ou outra) entra de novo, e a sessão acaba sem ninguém tocar em
    // "Sair": o fim da sessão não é confundido com o "Sair" de antes.
    it('não vale para o fim de sessão seguinte, que leva a /entrar com o caminho de volta', async () => {
      await setUp('/minhas-rotas', signedIn());
      await tap(signOutButton());
      expect(router.url).toBe('/entrar');

      await sessionEvent('SIGNED_IN', fakeSession('conta-da-bia'));
      await open('/minhas-rotas/nova');
      await sessionEvent('SIGNED_OUT', null);

      expect(router.url).toBe('/entrar?voltar=%2Fminhas-rotas%2Fnova');
    });
  });

  // Sugestão 1 da revisão da Tarefa 1: a sessão pode acabar sem o "Sair" deste app (a pessoa saiu
  // em outra aba, ou o Supabase recusou a renovação da sessão). Quem está numa tela que pede conta
  // vai para `/entrar`, com o caminho de volta, como o `authGuard` faria (US02, CA9); numa tela
  // pública, fica onde está.
  describe('o fim da sessão com a tela aberta', () => {
    it.each([
      ['/minhas-rotas', 'voltar=%2Fminhas-rotas'],
      ['/minhas-rotas/nova', 'voltar=%2Fminhas-rotas%2Fnova'],
    ])('leva quem está em %s para /entrar, com o caminho de volta', async (url, returnTo) => {
      await setUp(url, signedIn());

      await sessionEvent('SIGNED_OUT', null);

      expect(router.url).toBe(`/entrar?${returnTo}`);
      expect(stageTitle()).toBe('Tela de entrar');
      expect(menuItems()).toEqual(GUEST_MENU);
    });

    it('deixa numa tela pública quem está nela, com o menu de quem não entrou', async () => {
      await setUp('/outra-tela', signedIn());

      await sessionEvent('SIGNED_OUT', null);

      expect(router.url).toBe('/outra-tela');
      expect(stageTitle()).toBe('Outra tela');
      expect(menuItems()).toEqual(GUEST_MENU);
    });
  });

  // US11, CA15 e CA16: a faixa diz a causa da falha do servidor de dados, para o app inteiro. Ela
  // fica entre o cabeçalho e o conteúdo da tela, fora do `<main>`, onde as telas põem os avisos
  // delas.
  describe('a faixa de erro', () => {
    it('não aparece enquanto o servidor de dados não tem problema', async () => {
      await setUp('/outra-tela');

      expect(shellStrips()).toEqual([]);
    });

    it.each<[ApiProblem, string]>([
      ['offline', 'Sem conexão. Confira a internet e tente de novo.'],
      ['server', 'O servidor não respondeu. Tente de novo em instantes.'],
      ['forbidden', 'Você não tem permissão para fazer isso.'],
      ['session-expired', 'A sua sessão acabou. Entre de novo.'],
    ])('com o problema %s, mostra "%s" entre o cabeçalho e o <main>', async (problem, message) => {
      await setUp('/outra-tela');

      await apiStatusChange((apiStatus) => apiStatus.report(problem));

      const strips = shellStrips();
      expect(strips).toHaveLength(1);
      expect(strips[0].textContent?.trim()).toBe(message);
      expect(strips[0].previousElementSibling?.tagName).toBe('APP-TOP-BAR');
      expect(strips[0].nextElementSibling?.tagName).toBe('MAIN');
      expect(stageTitle()).toBe('Outra tela');
    });

    it('some quando o problema acaba', async () => {
      await setUp('/outra-tela');
      await apiStatusChange((apiStatus) => apiStatus.report('offline'));
      expect(shellStrips()).toHaveLength(1);

      await apiStatusChange((apiStatus) => apiStatus.clear());

      expect(shellStrips()).toEqual([]);
    });
  });

  // US20, CA1, CA3 e CA8: o aviso de sem internet fica logo abaixo do cabeçalho, em qualquer tela,
  // e some quando a conexão volta. Enquanto ele está na tela, a falha por falta de rede não acende
  // a faixa de erro junto.
  describe('o aviso de sem internet', () => {
    const OFFLINE_NOTICE =
      'Você está sem internet. O que depende do servidor fica desligado até a conexão voltar.';

    // A queda e a volta da conexão, como o navegador as avisa.
    async function networkEvent(type: 'offline' | 'online'): Promise<void> {
      window.dispatchEvent(new Event(type));
      await harness.fixture.whenStable();
    }

    function stripTexts(): string[] {
      return shellStrips().map((strip) => strip.textContent?.trim() ?? '');
    }

    // CA1
    it('aparece logo abaixo do cabeçalho, numa faixa escura com role="status", quando a conexão cai', async () => {
      await setUp('/outra-tela');
      expect(shellStrips()).toEqual([]);

      await networkEvent('offline');

      const strips = shellStrips();
      expect(strips).toHaveLength(1);
      expect(strips[0].textContent?.trim()).toBe(OFFLINE_NOTICE);
      expect(strips[0].getAttribute('role')).toBe('status');
      expect(strips[0].classList).toContain('bg-neutral');
      expect(strips[0].previousElementSibling?.tagName).toBe('APP-TOP-BAR');
      expect(stageTitle()).toBe('Outra tela');
    });

    // CA3
    it('some quando a conexão volta, sem recarregar a tela', async () => {
      await setUp('/outra-tela');
      await networkEvent('offline');
      expect(stripTexts()).toEqual([OFFLINE_NOTICE]);

      await networkEvent('online');

      expect(shellStrips()).toEqual([]);
      expect(stageTitle()).toBe('Outra tela');
    });

    // CA8: a falha `offline` não repete a causa; as outras continuam aparecendo.
    it('sem internet, esconde a falha offline da faixa de erro e continua mostrando a falha server', async () => {
      await setUp('/outra-tela');
      await networkEvent('offline');

      await apiStatusChange((apiStatus) => apiStatus.report('offline'));
      expect(stripTexts()).toEqual([OFFLINE_NOTICE]);

      await apiStatusChange((apiStatus) => apiStatus.report('server'));
      expect(stripTexts()).toEqual([
        OFFLINE_NOTICE,
        'O servidor não respondeu. Tente de novo em instantes.',
      ]);
    });

    // CA3 e CA8 (apontamento 1 da revisão da Tarefa 1): a falha por falta de rede guardada durante
    // a queda deixa de valer quando a conexão volta; a faixa não diz "Sem conexão" com a internet de
    // volta. As outras falhas continuam até o próximo pedido.
    it('quando a conexão volta, não mostra a falha offline guardada durante a queda', async () => {
      await setUp('/outra-tela');
      await networkEvent('offline');
      await apiStatusChange((apiStatus) => apiStatus.report('offline'));

      await networkEvent('online');

      expect(shellStrips()).toEqual([]);
    });

    it('quando a conexão volta, continua mostrando a falha server', async () => {
      await setUp('/outra-tela');
      await networkEvent('offline');
      await apiStatusChange((apiStatus) => apiStatus.report('server'));

      await networkEvent('online');

      expect(stripTexts()).toEqual(['O servidor não respondeu. Tente de novo em instantes.']);
    });
  });
});
