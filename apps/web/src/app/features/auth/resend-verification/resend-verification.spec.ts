import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { MockInstance } from 'vitest';
import {
  FakeSupabase,
  fakeAuthError,
  fakeNetworkError,
} from '../../../core/auth/testing/fake-supabase';
import { OFFLINE_ACTION_HINT } from '../../../shared/ui/offline-banner/offline-banner';
import { ResendVerification } from './resend-verification';

describe('ResendVerification', () => {
  let fixture: ComponentFixture<ResendVerification>;
  let supabase: FakeSupabase;
  let resend: MockInstance<FakeSupabase['auth']['resend']>;
  let page: HTMLElement;

  // A caixa recebe o e-mail da tentativa de entrar que voltou pendente, como a pessoa o digitou, e
  // reenvia pelo AuthService de verdade. O cliente do Supabase é o falso (o padrão de todos os
  // testes, `test-providers.ts`), que responde aos reenvios como o teste escolher; sem escolha, a
  // resposta não chega.
  beforeEach(async () => {
    supabase = TestBed.inject(FakeSupabase);
    resend = vi.spyOn(supabase.auth, 'resend');
    fixture = TestBed.createComponent(ResendVerification);
    fixture.componentRef.setInput('email', 'Ana@UTFPR.edu.br');
    page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function button(label: string): HTMLButtonElement | undefined {
    return Array.from(page.querySelectorAll('button')).find(
      (element) => element.textContent?.trim() === label,
    );
  }

  // A resposta do Supabase (aqui, do falso) chega por uma Promise que o Angular não acompanha: o
  // `setTimeout` deixa a resposta chegar, e o `whenStable` seguinte desenha a caixa.
  async function tap(element: HTMLElement | undefined): Promise<void> {
    expect(element).toBeDefined();
    element?.click();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  function alertText(): string | undefined {
    return page.querySelector('[role="alert"]')?.textContent?.trim();
  }

  function statusText(): string | undefined {
    return page.querySelector('[role="status"]')?.textContent?.trim();
  }

  // US02, CA3: o reenvio vai para o e-mail recebido, normalizado pelo AuthService.
  it('reenvia o e-mail de verificação para o e-mail recebido e avisa "E-mail reenviado"', async () => {
    supabase.answerResend({ error: null });
    expect(page.textContent).not.toContain('E-mail reenviado');

    await tap(button('Reenviar e-mail de verificação'));

    expect(resend).toHaveBeenCalledExactlyOnceWith({ type: 'signup', email: 'ana@utfpr.edu.br' });
    expect(statusText()).toContain('E-mail reenviado');
    expect(alertText()).toBeUndefined();
  });

  // US02, CA3, quando o reenvio falha: a caixa avisa, sem dizer que reenviou, e o botão continua lá
  // para outra tentativa (PRD §7: nenhuma ação de rede falha em silêncio). O reenvio seguinte que
  // dá certo tira o aviso; o que falha depois de dar certo tira o "E-mail reenviado".
  it('quando o reenvio falha, avisa, não diz que reenviou e deixa tocar de novo', async () => {
    supabase.answerResend({ error: fakeAuthError('over_email_send_rate_limit', 429) });

    await tap(button('Reenviar e-mail de verificação'));

    expect(resend).toHaveBeenCalledTimes(1);
    expect(alertText()).toBe('Não foi possível reenviar agora. Tente de novo.');
    expect(page.textContent).not.toContain('E-mail reenviado');
    expect(button('Reenviar e-mail de verificação')?.disabled).toBe(false);

    supabase.answerResend({ error: null });
    await tap(button('Reenviar e-mail de verificação'));

    expect(resend).toHaveBeenCalledTimes(2);
    expect(statusText()).toContain('E-mail reenviado');
    expect(alertText()).toBeUndefined();

    supabase.answerResend({ error: fakeNetworkError() });
    await tap(button('Reenviar e-mail de verificação'));

    expect(resend).toHaveBeenCalledTimes(3);
    expect(alertText()).toBe('Não foi possível reenviar agora. Tente de novo.');
    expect(page.textContent).not.toContain('E-mail reenviado');
  });

  // Enquanto o reenvio não responde, o toque seguinte não faz um segundo pedido (`exhaustMap`).
  it('enquanto o reenvio não responde, um novo toque não faz um segundo pedido', async () => {
    await tap(button('Reenviar e-mail de verificação'));
    await tap(button('Reenviar e-mail de verificação'));

    expect(resend).toHaveBeenCalledTimes(1);
    expect(page.textContent).not.toContain('E-mail reenviado');
    expect(alertText()).toBeUndefined();
  });

  // US20: sem internet, os botões que precisam do servidor ficam desligados e dizem por quê.
  describe('sem internet', () => {
    // A queda e a volta da conexão, como o navegador as avisa. Nenhum teste derruba a rede de
    // verdade.
    async function networkEvent(type: 'offline' | 'online'): Promise<void> {
      window.dispatchEvent(new Event(type));
      await fixture.whenStable();
    }

    // O texto que o botão anuncia como descrição (aria-describedby): é a frase ligada a ele.
    function descriptionOf(element: HTMLElement | undefined): string {
      const ids = element?.getAttribute('aria-describedby')?.split(' ') ?? [];
      return ids
        .map((id) => page.querySelector(`[id="${id}"]`)?.textContent?.trim() ?? '')
        .join(' ');
    }

    // CA4 e CA7. A caixa não tem campos: o que ela prova é o botão e a frase.
    it('desliga o reenvio com a frase ligada por aria-describedby e religa quando a conexão volta', async () => {
      const resendButton = button('Reenviar e-mail de verificação');
      expect(resendButton?.disabled).toBe(false);

      await networkEvent('offline');

      expect(resendButton?.disabled).toBe(true);
      expect(descriptionOf(resendButton)).toBe(OFFLINE_ACTION_HINT);
      await tap(resendButton);
      expect(resend).not.toHaveBeenCalled();

      await networkEvent('online');

      expect(resendButton?.disabled).toBe(false);
      expect(resendButton?.getAttribute('aria-describedby')).toBeNull();
      expect(page.textContent).not.toContain(OFFLINE_ACTION_HINT);
    });
  });
});
