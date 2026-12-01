import { Provider } from '@angular/core';
import {
  AuthApiError,
  AuthChangeEvent,
  AuthError,
  AuthRetryableFetchError,
  Session,
  Subscription,
} from '@supabase/supabase-js';
import { SUPABASE, SupabaseAuth } from '../supabase';

type AuthListener = (event: AuthChangeEvent, session: Session | null) => void;

// Como a entrada com e-mail e senha (`signInWithPassword`) responde, escolhido pelo teste.
export type FakeSignInAnswer =
  // A senha confere: a resposta traz a sessão nova.
  | { session: Session }
  // O Supabase Auth recusou a entrada, ou a conexão caiu antes da resposta: como o SDK, o falso
  // devolve o erro na resposta, sem lançar (`fakeAuthError`, `fakeNetworkError`).
  | { error: AuthError };

// Como o reenvio do e-mail de verificação (`resend`) responde, escolhido pelo teste: o e-mail saiu
// (`error: null`) ou o Supabase Auth o recusou, ou a conexão caiu (`fakeAuthError`,
// `fakeNetworkError`).
export interface FakeResendAnswer {
  error: AuthError | null;
}

export interface FakeSupabaseOptions {
  // A sessão guardada no navegador quando o app abre. Sem ela, ninguém entrou.
  session?: Session | null;
  // Com `true`, a leitura da sessão guardada demora: o `INITIAL_SESSION` só chega quando o teste
  // chama `emitInitialSession()`.
  delayInitialSession?: boolean;
}

// O cliente do Supabase de mentira: nenhum teste fala com o Supabase de verdade (plano da US02).
// Como o de verdade, ele entrega a cada inscrito do `onAuthStateChange` o `INITIAL_SESSION`, com a
// sessão guardada, depois de a ler (aqui, logo em seguida, fora da própria chamada); os outros
// eventos o teste dispara com `emit`. Ele implementa o mesmo pedaço do cliente que o app usa
// (`SupabaseAuth`), com as assinaturas do SDK: o método que faltar aqui é erro de compilação.
export class FakeSupabase implements SupabaseAuth {
  private session: Session | null;
  private initialSessionRead: boolean;
  private readonly listeners = new Set<AuthListener>();
  private readonly waitingInitialSession = new Set<AuthListener>();
  // A resposta das entradas, escolhida pelo teste com `answerSignIn`. Sem ela, a resposta não
  // chega, como numa conexão que não responde.
  private signInAnswer: FakeSignInAnswer | undefined;
  // A resposta dos reenvios, escolhida pelo teste com `answerResend`. Sem ela, o e-mail sai: a tela
  // de cadastro (US01) reenvia pelo AuthService de verdade e espera ver "E-mail reenviado".
  private resendAnswer: FakeResendAnswer = { error: null };

  constructor({ session = null, delayInitialSession = false }: FakeSupabaseOptions = {}) {
    this.session = session;
    this.initialSessionRead = !delayInitialSession;
  }

  readonly auth: SupabaseAuth['auth'] = {
    onAuthStateChange: (callback: AuthListener) => {
      this.listeners.add(callback);
      if (this.initialSessionRead) {
        queueMicrotask(() => {
          if (this.listeners.has(callback)) {
            callback('INITIAL_SESSION', this.session);
          }
        });
      } else {
        this.waitingInitialSession.add(callback);
      }
      const subscription: Subscription = {
        id: Symbol('fake-subscription'),
        callback,
        unsubscribe: () => {
          this.listeners.delete(callback);
          this.waitingInitialSession.delete(callback);
        },
      };
      return { data: { subscription } };
    },

    // A resposta chega depois da chamada, como a da rede. Com a senha certa, o falso guarda a sessão
    // e a anuncia (`SIGNED_IN`) antes de responder, na mesma ordem do SDK.
    signInWithPassword: async () => {
      await Promise.resolve();
      const answer = this.signInAnswer;
      if (answer === undefined) {
        return new Promise<never>(() => undefined);
      }
      if ('error' in answer) {
        return { data: { user: null, session: null }, error: answer.error };
      }
      this.emit('SIGNED_IN', answer.session);
      return { data: { user: answer.session.user, session: answer.session }, error: null };
    },

    // A resposta chega depois da chamada, numa Promise, como a da rede; sem evento de sessão para
    // anunciar, ela não espera mais nada. Como o SDK, o erro vem na resposta, sem lançar.
    resend: async () => {
      const { error } = this.resendAnswer;
      if (error !== null) {
        return { data: { user: null, session: null }, error };
      }
      return { data: { user: null, session: null }, error: null };
    },
  };

  // Escolhe como as próximas entradas respondem.
  answerSignIn(answer: FakeSignInAnswer): void {
    this.signInAnswer = answer;
  }

  // Escolhe como os próximos reenvios do e-mail de verificação respondem.
  answerResend(answer: FakeResendAnswer): void {
    this.resendAnswer = answer;
  }

  // A sessão guardada acabou de ser lida: quem estava esperando recebe o `INITIAL_SESSION`.
  emitInitialSession(): void {
    this.initialSessionRead = true;
    for (const callback of this.waitingInitialSession) {
      callback('INITIAL_SESSION', this.session);
    }
    this.waitingInitialSession.clear();
  }

  // Um evento de sessão, como o SDK o anuncia: `SIGNED_IN` com a sessão nova, `SIGNED_OUT` com
  // `null`, `TOKEN_REFRESHED` com o token renovado.
  emit(event: AuthChangeEvent, session: Session | null): void {
    this.session = session;
    for (const callback of this.listeners) {
      callback(event, session);
    }
  }
}

// Troca o cliente do Supabase pelo falso. Cada injetor (cada teste) ganha um falso novo, que o
// teste pega com `TestBed.inject(FakeSupabase)` para disparar os eventos.
export function provideFakeSupabase(options: FakeSupabaseOptions = {}): Provider[] {
  return [
    { provide: FakeSupabase, useFactory: () => new FakeSupabase(options) },
    { provide: SUPABASE, useExisting: FakeSupabase },
  ];
}

// Uma sessão de quem entrou com a conta `userId`, com os campos que o SDK sempre entrega.
export function fakeSession(userId: string, accessToken = `token-de-${userId}`): Session {
  return {
    access_token: accessToken,
    refresh_token: `renovacao-de-${userId}`,
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: userId,
      app_metadata: {},
      user_metadata: {},
      aud: 'authenticated',
      created_at: '2026-11-30T12:00:00.000Z',
    },
  };
}

// Um erro do Supabase Auth com o `code` que ele manda (`invalid_credentials`,
// `email_not_confirmed`…). A mensagem é de mentira: o app traduz pelo `code`, nunca pela `message`
// (architecture.md §2.1).
export function fakeAuthError(code: string, status = 400): AuthError {
  return new AuthApiError(`Erro de mentira (${code})`, status, code);
}

// A conexão caiu antes da resposta: o SDK devolve um erro sem `code`, com o status 0.
export function fakeNetworkError(): AuthError {
  return new AuthRetryableFetchError('Failed to fetch', 0);
}
