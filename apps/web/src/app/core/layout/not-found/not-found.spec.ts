import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotFound } from './not-found';

describe('NotFound', () => {
  // US11, CA14: a página só tem texto e um link. Quem decide aonde a raiz leva (a "Minhas rotas"
  // quem entrou, a `/entrar` quem não entrou) são as rotas do app, e quem prova isso é o app.spec.ts.
  it('mostra o título, a frase e o botão "Voltar ao início", que aponta para a raiz', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(NotFound);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Não achamos esta página');
    expect(page.querySelector('p')?.textContent?.trim()).toBe(
      'O endereço pode estar errado, ou a página pode não existir mais.',
    );

    const backHome = page.querySelector('a');
    expect(backHome?.textContent?.trim()).toBe('Voltar ao início');
    expect(backHome?.getAttribute('href')).toBe('/');
  });
});
