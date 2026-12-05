import { Provider } from '@angular/core';
import {
  AuthApiError,
  AuthChangeEvent,
  AuthError,
  AuthRetryableFetchError,
  Session,
  Subscription,
  User,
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

// Como o cadastro (`signUp`) responde, escolhido pelo teste.
export type FakeSignUpAnswer =
  // Com o Confirm email desligado, a conta nasce ativa: a resposta traz a sessão nova.
  | { session: Session }
  // Com o Confirm email ligado, a resposta traz só a conta, sem sessão: a conta nova, pendente, ou a
  // conta disfarçada que o Supabase Auth devolve para um e-mail que já tem conta (`fakeUser`).
  | { user: User }
  // O Supabase Auth recusou o cadastro (`user_already_exists`, com o Confirm email desligado), ou a
  // conexão caiu antes da resposta: como o SDK, o falso devolve o erro na resposta, sem lançar.
  | { error: AuthError };

// Como a saída (`signOut`) responde, escolhido pelo teste: o servidor a confirmou (`error: null`) ou
// a conexão caiu antes da resposta (`fakeNetworkError`).
export interface FakeSignOutAnswer {
  error: AuthError | null;
}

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
  // Quem pediu para saber do pedido do SDK que não sai (`onNetworkFailure`).
  private readonly networkFailureListeners = new Set<() => void>();
  // A resposta das entradas, escolhida pelo teste com `answerSignIn`. Sem ela, a resposta não
  // chega, como numa conexão que não responde.
  private signInAnswer: FakeSignInAnswer | undefined;
  // A resposta dos cadastros, escolhida pelo teste com `answerSignUp`. Sem ela, a resposta não
  // chega.
  private signUpAnswer: FakeSignUpAnswer | undefined;
  // A resposta das saídas, escolhida pelo teste com `answerSignOut`. Sem ela, o servidor confirma.
  private signOutAnswer: FakeSignOutAnswer = { error: null };
  // A resposta dos reenvios, escolhida pelo teste com `answerResend`. Sem ela, a resposta não chega.
  private resendAnswer: FakeResendAnswer | undefined;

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

    // A resposta chega depois da chamada, como a da rede. Com a conta já ativa, o falso guarda a
    // sessão nova e a anuncia (`SIGNED_IN`) antes de responder, na mesma ordem do SDK.
    signUp: async () => {
      await Promise.resolve();
      const answer = this.signUpAnswer;
      if (answer === undefined) {
        return new Promise<never>(() => undefined);
      }
      if ('error' in answer) {
        return { data: { user: null, session: null }, error: answer.error };
      }
      if ('user' in answer) {
        return { data: { user: answer.user, session: null }, error: null };
      }
      this.emit('SIGNED_IN', answer.session);
      return { data: { user: answer.session.user, session: answer.session }, error: null };
    },

    // Pelo `scope` (o padrão é `global`). Com `local`, o único que o app usa, é como o SDK: a sessão
    // deste navegador é apagada (`SIGNED_OUT`) antes do pedido ao servidor e continua apagada mesmo
    // que ele falhe. Com `global`, o falso só a apaga quando o servidor confirma; o SDK também a
    // apaga quando o servidor responde 401, 403 ou 404 ("já tinha saído"), e isso o falso não imita.
    // Com `others`, nunca.
    signOut: async ({ scope = 'global' } = {}) => {
      await Promise.resolve();
      const { error } = this.signOutAnswer;
      if (scope === 'local' || (scope === 'global' && error === null)) {
        this.emit('SIGNED_OUT', null);
      }
      return { error };
    },

    // A resposta chega depois da chamada, numa Promise, como a da rede; sem evento de sessão para
    // anunciar, ela não espera mais nada. Como o SDK, o erro vem na resposta, sem lançar. O reenvio
    // pedido sem resposta escolhida nunca responde, mesmo que o teste a escolha depois.
    resend: async () => {
      const answer = this.resendAnswer;
      if (answer === undefined) {
        return new Promise<never>(() => undefined);
      }
      if (answer.error !== null) {
        return { data: { user: null, session: null }, error: answer.error };
      }
      return { data: { user: null, session: null }, error: null };
    },
  };

  onNetworkFailure(listener: () => void): void {
    this.networkFailureListeners.add(listener);
  }

  // Um pedido do SDK ao Supabase não saiu: quem se inscreveu no `onNetworkFailure` fica sabendo. O
  // SDK de verdade avisa assim a cada tentativa de renovar o token vencido que não sai, e só
  // anuncia a sessão (`emitInitialSession`) depois de desistir.
  failNetwork(): void {
    for (const listener of this.networkFailureListeners) {
      listener();
    }
  }

  // Escolhe como as próximas entradas respondem.
  answerSignIn(answer: FakeSignInAnswer): void {
    this.signInAnswer = answer;
  }

  // Escolhe como os próximos cadastros respondem.
  answerSignUp(answer: FakeSignUpAnswer): void {
    this.signUpAnswer = answer;
  }

  // Escolhe como as próximas saídas respondem.
  answerSignOut(answer: FakeSignOutAnswer): void {
    this.signOutAnswer = answer;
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

// Uma conta do Supabase Auth com o id `userId`, com os campos que o SDK sempre entrega.
export function fakeUser(userId: string): User {
  return {
    id: userId,
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2026-11-30T12:00:00.000Z',
  };
}

// Uma sessão de quem entrou com a conta `userId`, com os campos que o SDK sempre entrega.
export function fakeSession(userId: string, accessToken = `token-de-${userId}`): Session {
  return {
    access_token: accessToken,
    refresh_token: `renovacao-de-${userId}`,
    expires_in: 3600,
    token_type: 'bearer',
    user: fakeUser(userId),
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
