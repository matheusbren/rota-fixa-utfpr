import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { MockInstance } from 'vitest';
import {
  FakeSignInAnswer,
  FakeSupabase,
  fakeAuthError,
  fakeNetworkError,
  fakeSession,
} from '../../../core/auth/testing/fake-supabase';
import { OFFLINE_ACTION_HINT } from '../../../shared/ui/offline-banner/offline-banner';
import { authRoutes } from '../auth.routes';

// Uma feature não importa outra: as telas de "Minhas rotas" são de mentira, só para o teste ver
// aonde chega.
@Component({ selector: 'app-fake-my-routes', template: '<h1>Minhas rotas</h1>' })
class FakeMyRoutes {}

@Component({ selector: 'app-fake-route-form', template: '<h1>Publicar uma rota fixa</h1>' })
class FakeRouteForm {}

describe('SignIn', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let supabase: FakeSupabase;
  let signInWithPassword: MockInstance<FakeSupabase['auth']['signInWithPassword']>;
  let page: HTMLElement;

  // A tela abre pelo endereço `/entrar`, com as rotas de auth de verdade e o parâmetro da URL
  // entregue como `input()`, como no app (architecture.md §4). O cliente do Supabase é o falso, sem
  // ninguém dentro (o padrão de todos os testes, `test-providers.ts`), e responde às entradas e aos
  // reenvios como o teste escolher; sem escolha, a resposta não chega.
  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            ...authRoutes,
            { path: 'minhas-rotas', component: FakeMyRoutes },
            { path: 'minhas-rotas/nova', component: FakeRouteForm },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    supabase = TestBed.inject(FakeSupabase);
    signInWithPassword = vi.spyOn(supabase.auth, 'signInWithPassword');
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create('/entrar');
    page = harness.fixture.nativeElement as HTMLElement;
  });

  // O campo é achado pelo rótulo, como a pessoa o enxerga na tela.
  function field(label: string): HTMLInputElement {
    const control = Array.from(page.querySelectorAll('label')).find(
      (element) => element.textContent?.trim() === label,
    )?.control;
    expect(control, `campo "${label}"`).toBeInstanceOf(HTMLInputElement);
    return control as HTMLInputElement;
  }

  function button(label: string): HTMLButtonElement | undefined {
    return Array.from(page.querySelectorAll('button')).find(
      (element) => element.textContent?.trim() === label,
    );
  }

  async function fillIn(label: string, value: string): Promise<void> {
    const input = field(label);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
  }

  // A resposta do Supabase (aqui, do falso) chega por uma Promise que o Angular não acompanha: o
  // `whenStable` sozinho não espera por ela. O `setTimeout` deixa a resposta chegar, e o
  // `whenStable` seguinte desenha a tela e termina a navegação.
  async function tap(element: HTMLElement | undefined): Promise<void> {
    expect(element).toBeDefined();
    element?.click();
    await harness.fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await harness.fixture.whenStable();
  }

  async function signInAs(email: string, password: string): Promise<void> {
    await fillIn('E-mail institucional', email);
    await fillIn('Senha', password);
    await tap(button('Entrar'));
  }

  function alertText(): string | undefined {
    return page.querySelector('[role="alert"]')?.textContent?.trim();
  }

  function statusText(): string | undefined {
    return page.querySelector('[role="status"]')?.textContent?.trim();
  }

  it('abre a tela de entrar em /entrar', () => {
    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Entrar');
  });

  // CA4
  it.each([
    ['o e-mail', '', 'carona2026'],
    ['a senha', 'ana@utfpr.edu.br', ''],
    ['os dois', '', ''],
  ])('desabilita "Entrar" com %s em branco e não envia nada', async (_, email, password) => {
    await fillIn('E-mail institucional', email);
    await fillIn('Senha', password);

    expect(button('Entrar')?.disabled).toBe(true);

    await tap(button('Entrar'));
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  // CA1, sem o menu (Tarefa 8). CA4: as maiúsculas do e-mail não contam.
  it('com o e-mail e a senha certos, entra e chega em "Minhas rotas"', async () => {
    supabase.answerSignIn({ session: fakeSession('conta-da-ana') });

    await signInAs('Ana@UTFPR.edu.br', 'carona2026');

    expect(signInWithPassword).toHaveBeenCalledExactlyOnceWith({
      email: 'ana@utfpr.edu.br',
      password: 'carona2026',
    });
    expect(router.url).toBe('/minhas-rotas');
    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Minhas rotas');
  });

  // CA9: o `authGuard` manda quem não entrou para `/entrar` com o caminho da tela pedida
  // (`voltar`); depois de entrar, a pessoa chega nela.
  it('com o caminho de volta, entra e chega na tela que tinha pedido', async () => {
    await harness.navigateByUrl('/entrar?voltar=%2Fminhas-rotas%2Fnova');
    supabase.answerSignIn({ session: fakeSession('conta-da-ana') });

    await signInAs('ana@utfpr.edu.br', 'carona2026');

    expect(router.url).toBe('/minhas-rotas/nova');
    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Publicar uma rota fixa');
  });

  // CA10: quem manda um link pode pôr no caminho de volta um endereço de fora do app; quem entra
  // chega em "Minhas rotas", e não nele. O caminho de volta repetido chega como lista e também leva
  // a "Minhas rotas", sem travar a tela em "Entrando…".
  it.each([
    ['um endereço de outro site', '/entrar?voltar=https://exemplo.com'],
    ['um endereço sem o protocolo', '/entrar?voltar=//exemplo.com'],
    [
      'o caminho de volta repetido',
      '/entrar?voltar=%2Fminhas-rotas%2Fnova&voltar=%2Fminhas-rotas%2Fnova',
    ],
  ])('com %s como caminho de volta, entra e chega em "Minhas rotas"', async (_, url) => {
    await harness.navigateByUrl(url);
    supabase.answerSignIn({ session: fakeSession('conta-da-ana') });

    await signInAs('ana@utfpr.edu.br', 'carona2026');

    expect(router.url).toBe('/minhas-rotas');
    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Minhas rotas');
  });

  // CA2: a mesma frase para a senha errada e para o e-mail sem conta. O Supabase Auth devolve o
  // mesmo `invalid_credentials` nos dois casos.
  it('com e-mail ou senha errados, avisa sem dizer qual, fica em /entrar, guarda o e-mail e apaga a senha', async () => {
    supabase.answerSignIn({ error: fakeAuthError('invalid_credentials') });

    await signInAs('ana@utfpr.edu.br', 'senha-errada1');

    expect(alertText()).toBe('E-mail ou senha inválidos');
    expect(router.url).toBe('/entrar');
    expect(field('E-mail institucional').value).toBe('ana@utfpr.edu.br');
    expect(field('Senha').value).toBe('');
  });

  // CA3: a conta pendente (só existe com a verificação de e-mail ligada) não entra e pode pedir o
  // e-mail de verificação de novo. O reenvio vai para o e-mail digitado, normalizado como na
  // entrada. A falha do reenvio é provada no spec da caixa (`resend-verification.spec.ts`).
  it('com a conta pendente, avisa que falta verificar e reenvia o e-mail de verificação', async () => {
    const resend = vi.spyOn(supabase.auth, 'resend');
    supabase.answerSignIn({ error: fakeAuthError('email_not_confirmed') });
    supabase.answerResend({ error: null });

    await signInAs('Ana@UTFPR.edu.br', 'carona2026');

    expect(statusText()).toContain(
      'Sua conta ainda não foi verificada. Abra o link que enviamos para o seu e-mail.',
    );
    expect(alertText()).toBeUndefined();
    expect(router.url).toBe('/entrar');
    expect(page.textContent).not.toContain('E-mail reenviado');
    expect(resend).not.toHaveBeenCalled();

    await tap(button('Reenviar e-mail de verificação'));

    expect(resend).toHaveBeenCalledExactlyOnceWith({ type: 'signup', email: 'ana@utfpr.edu.br' });
    expect(statusText()).toContain('E-mail reenviado');
  });

  // CA3: o "E-mail reenviado" é da tentativa de entrar em que o reenvio foi pedido. A tentativa
  // seguinte, mesmo pendente, começa sem ele: com outro e-mail, nada foi enviado para ele ainda.
  it.each([
    ['com o mesmo e-mail', 'ana@utfpr.edu.br'],
    ['com outro e-mail', 'bruno@utfpr.edu.br'],
  ])(
    'depois de um reenvio, uma nova tentativa pendente %s não diz que reenviou',
    async (_, nextEmail) => {
      const resend = vi.spyOn(supabase.auth, 'resend');
      supabase.answerSignIn({ error: fakeAuthError('email_not_confirmed') });
      supabase.answerResend({ error: null });
      await signInAs('ana@utfpr.edu.br', 'carona2026');
      await tap(button('Reenviar e-mail de verificação'));
      expect(statusText()).toContain('E-mail reenviado');

      await signInAs(nextEmail, 'carona2026');

      expect(signInWithPassword).toHaveBeenCalledTimes(2);
      expect(statusText()).toContain(
        'Sua conta ainda não foi verificada. Abra o link que enviamos para o seu e-mail.',
      );
      expect(page.textContent).not.toContain('E-mail reenviado');

      await tap(button('Reenviar e-mail de verificação'));

      expect(resend).toHaveBeenCalledTimes(2);
      expect(resend).toHaveBeenLastCalledWith({ type: 'signup', email: nextEmail });
      expect(statusText()).toContain('E-mail reenviado');
    },
  );

  // CA3: o aviso de falha do reenvio também é só da tentativa em que ele foi pedido.
  it('depois de um reenvio que falhou, uma nova tentativa pendente não mostra o aviso da falha', async () => {
    supabase.answerSignIn({ error: fakeAuthError('email_not_confirmed') });
    supabase.answerResend({ error: fakeAuthError('over_email_send_rate_limit', 429) });
    await signInAs('ana@utfpr.edu.br', 'carona2026');
    await tap(button('Reenviar e-mail de verificação'));
    expect(alertText()).toBe('Não foi possível reenviar agora. Tente de novo.');

    await tap(button('Entrar'));

    expect(signInWithPassword).toHaveBeenCalledTimes(2);
    expect(statusText()).toContain(
      'Sua conta ainda não foi verificada. Abra o link que enviamos para o seu e-mail.',
    );
    expect(alertText()).toBeUndefined();
  });

  // CA3: o SDK não tem tempo limite, e um reenvio pode nunca responder. Cada tentativa de entrar
  // tem a própria caixa de reenvio, com os próprios pedidos: o reenvio preso de uma tentativa não
  // impede o da seguinte.
  it('um reenvio que não responde não impede o reenvio da tentativa seguinte', async () => {
    const resend = vi.spyOn(supabase.auth, 'resend');
    supabase.answerSignIn({ error: fakeAuthError('email_not_confirmed') });
    await signInAs('ana@utfpr.edu.br', 'carona2026');
    // Sem resposta escolhida, o reenvio não responde.
    await tap(button('Reenviar e-mail de verificação'));
    expect(resend).toHaveBeenCalledTimes(1);

    await tap(button('Entrar'));
    supabase.answerResend({ error: null });
    await tap(button('Reenviar e-mail de verificação'));

    expect(signInWithPassword).toHaveBeenCalledTimes(2);
    expect(resend).toHaveBeenCalledTimes(2);
    expect(statusText()).toContain('E-mail reenviado');
  });

  // CA5: a resposta ainda não chegou (sem resposta escolhida, o falso não responde).
  it('mostra "Entrando…" e bloqueia o botão enquanto espera, sem fazer um segundo pedido', async () => {
    await fillIn('E-mail institucional', 'ana@utfpr.edu.br');
    await fillIn('Senha', 'carona2026');
    // O botão é guardado antes do toque, porque o rótulo dele muda durante a espera.
    const submitButton = button('Entrar');
    await tap(submitButton);

    expect(submitButton?.disabled, 'botão bloqueado').toBe(true);
    expect(submitButton?.textContent?.trim()).toBe('Entrando…');

    await tap(submitButton);
    expect(signInWithPassword).toHaveBeenCalledTimes(1);
  });

  // CA6: a conexão cai antes da resposta, ou o servidor falha.
  it.each<[string, FakeSignInAnswer]>([
    ['sem conexão', { error: fakeNetworkError() }],
    ['com erro do servidor', { error: fakeAuthError('unexpected_failure', 500) }],
  ])('avisa que não entrou %s, mantém os campos e deixa confirmar de novo', async (_, answer) => {
    supabase.answerSignIn(answer);

    await signInAs('ana@utfpr.edu.br', 'carona2026');

    expect(alertText()).toBe('Não foi possível entrar agora. Tente de novo.');
    expect(router.url).toBe('/entrar');
    expect(field('E-mail institucional').value).toBe('ana@utfpr.edu.br');
    expect(field('Senha').value).toBe('carona2026');

    supabase.answerSignIn({ session: fakeSession('conta-da-ana') });
    await tap(button('Entrar'));

    expect(signInWithPassword).toHaveBeenCalledTimes(2);
    expect(signInWithPassword).toHaveBeenLastCalledWith({
      email: 'ana@utfpr.edu.br',
      password: 'carona2026',
    });
    expect(router.url).toBe('/minhas-rotas');
  });

  // US20: sem internet, os botões que precisam do servidor ficam desligados e dizem por quê.
  describe('sem internet', () => {
    // A queda e a volta da conexão, como o navegador as avisa. Nenhum teste derruba a rede de
    // verdade.
    async function networkEvent(type: 'offline' | 'online'): Promise<void> {
      window.dispatchEvent(new Event(type));
      await harness.fixture.whenStable();
    }

    // O texto que o botão anuncia como descrição (aria-describedby): é a frase ligada a ele.
    function descriptionOf(element: HTMLElement | undefined): string {
      const ids = element?.getAttribute('aria-describedby')?.split(' ') ?? [];
      return ids
        .map((id) => page.querySelector(`[id="${id}"]`)?.textContent?.trim() ?? '')
        .join(' ');
    }

    // CA4 e CA7
    it('desliga "Entrar" com a frase ligada por aria-describedby, mantém os campos e religa quando a conexão volta', async () => {
      await fillIn('E-mail institucional', 'ana@utfpr.edu.br');
      await fillIn('Senha', 'carona2026');
      const submitButton = button('Entrar');
      expect(submitButton?.disabled).toBe(false);

      await networkEvent('offline');

      expect(submitButton?.disabled).toBe(true);
      expect(descriptionOf(submitButton)).toBe(OFFLINE_ACTION_HINT);
      expect(field('E-mail institucional').value).toBe('ana@utfpr.edu.br');
      expect(field('Senha').value).toBe('carona2026');
      await tap(submitButton);
      expect(signInWithPassword).not.toHaveBeenCalled();

      await networkEvent('online');

      expect(submitButton?.disabled).toBe(false);
      expect(submitButton?.getAttribute('aria-describedby')).toBeNull();
      expect(page.textContent).not.toContain(OFFLINE_ACTION_HINT);
    });

    // CA7: a volta da conexão não religa o botão desligado por outro motivo.
    it('com a senha em branco, "Entrar" continua desligado quando a conexão volta', async () => {
      await fillIn('E-mail institucional', 'ana@utfpr.edu.br');

      await networkEvent('offline');
      expect(descriptionOf(button('Entrar'))).toBe(OFFLINE_ACTION_HINT);

      await networkEvent('online');

      expect(button('Entrar')?.disabled).toBe(true);
      expect(page.textContent).not.toContain(OFFLINE_ACTION_HINT);
    });

    // CA7: a resposta ainda não chegou (sem resposta escolhida, o falso não responde).
    it('com a entrada em andamento, o botão continua em "Entrando…" e desligado quando a conexão volta', async () => {
      await fillIn('E-mail institucional', 'ana@utfpr.edu.br');
      await fillIn('Senha', 'carona2026');
      // O botão é guardado antes do toque, porque o rótulo dele muda durante a espera.
      const submitButton = button('Entrar');
      await tap(submitButton);

      await networkEvent('offline');
      expect(descriptionOf(submitButton)).toBe(OFFLINE_ACTION_HINT);

      await networkEvent('online');

      expect(submitButton?.disabled).toBe(true);
      expect(submitButton?.textContent?.trim()).toBe('Entrando…');
      expect(page.textContent).not.toContain(OFFLINE_ACTION_HINT);
      expect(signInWithPassword).toHaveBeenCalledTimes(1);
    });

    // CA4: com a conta pendente, a caixa de reenvio aparece dentro desta tela. Cada botão aponta
    // para a própria frase, e nenhum `id` se repete na página.
    it('com a conta pendente, desliga "Entrar" e o reenvio, cada um com a própria frase', async () => {
      supabase.answerSignIn({ error: fakeAuthError('email_not_confirmed') });
      await signInAs('ana@utfpr.edu.br', 'carona2026');

      await networkEvent('offline');

      const submitButton = button('Entrar');
      const resendButton = button('Reenviar e-mail de verificação');
      expect(submitButton?.disabled).toBe(true);
      expect(resendButton?.disabled).toBe(true);
      expect(descriptionOf(submitButton)).toBe(OFFLINE_ACTION_HINT);
      expect(descriptionOf(resendButton)).toBe(OFFLINE_ACTION_HINT);
      const ids = Array.from(page.querySelectorAll('[id]'), (element) => element.id);
      expect(new Set(ids).size, 'ids únicos na página').toBe(ids.length);
    });
  });
});
