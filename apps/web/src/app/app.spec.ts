import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Provider } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { App } from './app';
import { appConfig } from './app.config';
import { FakeSupabase, fakeSession, provideFakeSupabase } from './core/auth/testing/fake-supabase';

// `b` vem depois de `a` no documento, e nenhum dos dois está dentro do outro.
function comesAfter(a: Element, b: Element): boolean {
  return a.compareDocumentPosition(b) === Node.DOCUMENT_POSITION_FOLLOWING;
}

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let router: Router;
  let page: HTMLElement;

  // O app inteiro, com a configuração dele (app.config.ts): as rotas, os guards e o parâmetro da URL
  // entregue à tela como `input()`. O cliente do Supabase é o falso; sem outro escolhido pelo teste,
  // ninguém entrou (o padrão de todos os testes, `test-providers.ts`). As telas de "Minhas rotas"
  // pedem dados ao servidor, que aqui não responde: o teste só confere aonde a pessoa chega.
  function setUp(...providers: Provider[]): void {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting(), ...providers],
    });
    fixture = TestBed.createComponent(App);
    router = TestBed.inject(Router);
    page = fixture.nativeElement as HTMLElement;
  }

  async function open(url: string): Promise<void> {
    await router.navigateByUrl(url);
    await fixture.whenStable();
  }

  function heading(): string | undefined {
    return page.querySelector('main h1')?.textContent?.trim();
  }

  // O campo é achado pelo rótulo, como a pessoa o enxerga na tela.
  function field(label: string): HTMLInputElement {
    const control = Array.from(page.querySelectorAll<HTMLLabelElement>('main label')).find(
      (element) => element.textContent?.trim() === label,
    )?.control;
    expect(control, `campo "${label}"`).toBeInstanceOf(HTMLInputElement);
    return control as HTMLInputElement;
  }

  async function fillIn(label: string, value: string): Promise<void> {
    const input = field(label);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  // Entra pela tela de entrar, como a pessoa faz. A resposta do Supabase (aqui, do falso) chega por
  // uma Promise que o Angular não acompanha: o `setTimeout` deixa a resposta chegar, e o
  // `whenStable` seguinte termina a navegação.
  async function signIn(): Promise<void> {
    await fillIn('E-mail institucional', 'ana@utfpr.edu.br');
    await fillIn('Senha', 'carona2026');
    const submit = Array.from(page.querySelectorAll<HTMLButtonElement>('main button')).find(
      (element) => element.textContent?.trim() === 'Entrar',
    );
    expect(submit).toBeDefined();
    submit?.click();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  // US01, CA1
  it('mostra a tela de cadastro no palco central, entre o cabeçalho e o rodapé, ao abrir /criar-conta', async () => {
    setUp();

    await open('/criar-conta');

    const topBar = page.querySelector('app-top-bar');
    const main = page.querySelector('main');
    const footer = page.querySelector('app-footer');

    expect(router.url).toBe('/criar-conta');
    expect(topBar).not.toBeNull();
    expect(main).not.toBeNull();
    expect(footer).not.toBeNull();
    expect(main?.querySelector('app-sign-up h1')?.textContent).toContain('Criar conta');
    expect(comesAfter(topBar as Element, main as Element)).toBe(true);
    expect(comesAfter(main as Element, footer as Element)).toBe(true);
  });

  // US11, CA14: o endereço que o app não conhece abre a página não encontrada dentro da casca, com
  // o menu, e continua na barra do navegador. Ele não leva mais à tela de criar conta.
  it.each<[string, Provider[]]>([
    ['sem sessão', []],
    ['com sessão', provideFakeSupabase({ session: fakeSession('conta-da-ana') })],
  ])(
    '%s, mostra a página não encontrada entre o cabeçalho e o rodapé, com o endereço mantido, ao abrir /endereco-que-nao-existe',
    async (_, providers) => {
      setUp(...providers);

      await open('/endereco-que-nao-existe');

      const topBar = page.querySelector('app-top-bar');
      const main = page.querySelector('main');
      const footer = page.querySelector('app-footer');

      expect(router.url).toBe('/endereco-que-nao-existe');
      expect(topBar).not.toBeNull();
      expect(main).not.toBeNull();
      expect(footer).not.toBeNull();
      expect(page.querySelector('app-side-nav')).not.toBeNull();
      expect(main?.querySelector('app-not-found h1')?.textContent?.trim()).toBe(
        'Não achamos esta página',
      );
      expect(comesAfter(topBar as Element, main as Element)).toBe(true);
      expect(comesAfter(main as Element, footer as Element)).toBe(true);
    },
  );

  // US11, CA14: "Voltar ao início" leva à raiz, que leva quem entrou a "Minhas rotas" e quem não
  // entrou à tela de entrar. O teste toca no botão, como a pessoa faz.
  it.each<[string, string, string, Provider[]]>([
    ['sem sessão', '/entrar?voltar=%2Fminhas-rotas', 'Entrar', []],
    [
      'com sessão',
      '/minhas-rotas',
      'Minhas rotas',
      provideFakeSupabase({ session: fakeSession('conta-da-ana') }),
    ],
  ])(
    '%s, "Voltar ao início" na página não encontrada leva a %s',
    async (_, destination, title, providers) => {
      setUp(...providers);
      await open('/endereco-que-nao-existe');

      const back = Array.from(page.querySelectorAll<HTMLAnchorElement>('main a')).find(
        (element) => element.textContent?.trim() === 'Voltar ao início',
      );
      expect(back).toBeDefined();
      back?.click();
      await fixture.whenStable();

      expect(router.url).toBe(destination);
      expect(heading()).toBe(title);
    },
  );

  // US02, CA9: quem não entrou e abre uma tela que pede conta entra primeiro e chega na tela que
  // tinha pedido.
  it('sem sessão, leva /minhas-rotas/nova para /entrar e, depois de entrar, de volta a ela', async () => {
    setUp();

    await open('/minhas-rotas/nova');

    expect(router.url).toBe('/entrar?voltar=%2Fminhas-rotas%2Fnova');
    expect(heading()).toBe('Entrar');

    TestBed.inject(FakeSupabase).answerSignIn({ session: fakeSession('conta-da-ana') });
    await signIn();

    expect(router.url).toBe('/minhas-rotas/nova');
    expect(heading()).toBe('Publicar uma rota fixa');
  });

  // US02, CA9: a raiz leva a "Minhas rotas" enquanto a agenda (US08) não existe (spec da US02,
  // "Fora de escopo").
  it('sem sessão, leva a raiz para /entrar e, depois de entrar, a "Minhas rotas"', async () => {
    setUp();

    await open('/');

    expect(router.url).toBe('/entrar?voltar=%2Fminhas-rotas');
    expect(heading()).toBe('Entrar');

    TestBed.inject(FakeSupabase).answerSignIn({ session: fakeSession('conta-da-ana') });
    await signIn();

    expect(router.url).toBe('/minhas-rotas');
    expect(heading()).toBe('Minhas rotas');
  });

  // US02, CA11
  it.each(['/entrar', '/criar-conta'])('com sessão, leva %s para "Minhas rotas"', async (url) => {
    setUp(provideFakeSupabase({ session: fakeSession('conta-da-ana') }));

    await open(url);

    expect(router.url).toBe('/minhas-rotas');
    expect(heading()).toBe('Minhas rotas');
  });

  // US02, CA7: ao recarregar, a sessão guardada no navegador ainda está sendo lida quando o
  // roteador decide. A pessoa continua na mesma tela, sem que a de entrar abra no caminho.
  it.each([
    ['/minhas-rotas', 'Minhas rotas'],
    ['/minhas-rotas/nova', 'Publicar uma rota fixa'],
  ])(
    'com a sessão guardada que só chega depois, abrir %s espera e fica nela, sem passar por /entrar',
    async (url, title) => {
      setUp(
        provideFakeSupabase({ session: fakeSession('conta-da-ana'), delayInitialSession: true }),
      );
      const finished: string[] = [];
      router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {
          finished.push(event.urlAfterRedirects);
        }
      });

      const navigation = router.navigateByUrl(url);
      await new Promise((resolve) => setTimeout(resolve));

      expect(finished).toEqual([]);
      expect(heading()).toBeUndefined();

      TestBed.inject(FakeSupabase).emitInitialSession();
      await navigation;
      await fixture.whenStable();

      expect(router.url).toBe(url);
      expect(heading()).toBe(title);
      expect(finished).toEqual([url]);
    },
  );
});
