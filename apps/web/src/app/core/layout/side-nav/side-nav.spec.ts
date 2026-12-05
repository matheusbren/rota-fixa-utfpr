import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NavLink, SideNav } from './side-nav';

// Os dois links do menu da casca (app-shell.ts) em que um caminho mora dentro do outro:
// `/minhas-rotas/nova` começa com `/minhas-rotas`.
@Component({
  selector: 'app-side-nav-host',
  imports: [SideNav],
  template: '<app-side-nav [links]="links" />',
})
class SideNavHost {
  readonly links: NavLink[] = [
    { label: 'Minhas rotas', path: '/minhas-rotas' },
    { label: 'Publicar uma rota fixa', path: '/minhas-rotas/nova' },
  ];
}

const routes: Routes = [
  { path: 'minhas-rotas', component: SideNavHost },
  { path: 'minhas-rotas/nova', component: SideNavHost },
];

describe('SideNav', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  // O leitor de tela anuncia como "página atual" todo link com aria-current="page", e o
  // `bg-surface-dark-active` é o "item ativo do menu lateral" do design-tokens.md:
  // os dois precisam apontar para uma tela só.
  async function activeLinksAt(url: string): Promise<{ current: string[]; highlighted: string[] }> {
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    const links = Array.from(
      (harness.fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a'),
    );
    const label = (link: HTMLAnchorElement) => link.textContent?.trim() ?? '';

    return {
      current: links.filter((link) => link.getAttribute('aria-current') === 'page').map(label),
      highlighted: links
        .filter((link) => link.classList.contains('bg-surface-dark-active'))
        .map(label),
    };
  }

  it('marca só "Publicar uma rota fixa" quando o formulário está aberto', async () => {
    const active = await activeLinksAt('/minhas-rotas/nova');

    expect(active.current).toEqual(['Publicar uma rota fixa']);
    expect(active.highlighted).toEqual(['Publicar uma rota fixa']);
  });

  it('marca só "Minhas rotas" quando a lista está aberta', async () => {
    const active = await activeLinksAt('/minhas-rotas');

    expect(active.current).toEqual(['Minhas rotas']);
    expect(active.highlighted).toEqual(['Minhas rotas']);
  });

  // US02, CA1 e CA8: o menu de quem entrou termina no botão "Sair". O side-nav não sabe da sessão:
  // quem diz se o "Sair" aparece, e o que o toque faz, é a casca (app-shell.ts).
  describe('o "Sair"', () => {
    async function render(showSignOut?: boolean): Promise<ComponentFixture<SideNav>> {
      const fixture = TestBed.createComponent(SideNav);
      fixture.componentRef.setInput('links', new SideNavHost().links);
      if (showSignOut !== undefined) {
        fixture.componentRef.setInput('showSignOut', showSignOut);
      }
      await fixture.whenStable();
      return fixture;
    }

    // Os itens do menu, links e botões, na ordem em que a pessoa os lê.
    function menuItems(fixture: ComponentFixture<SideNav>): string[] {
      return Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('nav a, nav button'),
      ).map((item) => item.textContent?.trim() ?? '');
    }

    function signOutButton(fixture: ComponentFixture<SideNav>): HTMLButtonElement | undefined {
      return Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('nav button'),
      ).find((button) => button.textContent?.trim() === 'Sair');
    }

    it.each([
      ['a casca não diz nada', undefined],
      ['a casca não o pede', false],
    ])('não aparece quando %s', async (_, showSignOut) => {
      const fixture = await render(showSignOut);

      expect(menuItems(fixture)).toEqual(['Minhas rotas', 'Publicar uma rota fixa']);
    });

    it('aparece depois dos links, como botão, e avisa a casca do toque', async () => {
      const fixture = await render(true);
      const signOut = vi.fn();
      fixture.componentInstance.signOut.subscribe(signOut);

      expect(menuItems(fixture)).toEqual(['Minhas rotas', 'Publicar uma rota fixa', 'Sair']);

      const button = signOutButton(fixture);
      expect(button, 'botão "Sair"').toBeDefined();
      button?.click();

      expect(signOut).toHaveBeenCalledOnce();
    });
  });
});
