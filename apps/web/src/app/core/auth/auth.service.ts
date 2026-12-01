import { DestroyRef, Service, computed, inject, signal } from '@angular/core';
import { AuthError, Session } from '@supabase/supabase-js';
import { Observable, catchError, defer, from, map, of, switchMap } from 'rxjs';
import { normalizeEmail } from '../../shared/validators/institutional-email';
import { UsersService } from '../data/users.service';
import { SUPABASE } from './supabase';

export interface SignUpData {
  fullName: string;
  email: string;
  password: string;
}

export type SignUpResult = 'created' | 'active' | 'pending' | 'failed';

export type SignInResult = 'signed-in' | 'invalid' | 'unverified' | 'failed';

export type ResendResult = 'sent' | 'failed';

// O que a resposta da entrada quer dizer para a tela, pelo `error.code` do Supabase Auth e nunca
// pela `message`, que vem em inglês (architecture.md §2.1). A senha errada e o e-mail sem conta
// chegam com o mesmo `invalid_credentials` (US02, CA2). Qualquer outro erro, inclusive a conexão
// que cai (que chega sem `code`), é uma falha só (CA6).
function signInResultOf(error: AuthError | null): SignInResult {
  if (error === null) {
    return 'signed-in';
  }
  switch (error.code) {
    case 'invalid_credentials':
      return 'invalid';
    case 'email_not_confirmed':
      return 'unverified';
    default:
      return 'failed';
  }
}

@Service()
export class AuthService {
  private readonly users = inject(UsersService);
  private readonly supabase = inject(SUPABASE);

  // A sessão de quem entrou, ou `null`. Quem a guarda no navegador e a renova é o próprio SDK; aqui
  // ela só muda pelo `onAuthStateChange` (architecture.md §2.1).
  private readonly session = signal<Session | null>(null);
  private readonly sessionRead = signal(false);
  private markReady: () => void = () => undefined;
  private readonly readyPromise = new Promise<void>((resolve) => (this.markReady = resolve));

  // Só o AuthService troca a sessão; os guards, o interceptor e as telas apenas a leem
  // (architecture.md §2.1).
  readonly currentUserId = computed(() => this.session()?.user.id ?? null);
  readonly accessToken = computed(() => this.session()?.access_token ?? null);
  readonly signedIn = computed(() => this.session() !== null);
  // A sessão guardada no navegador já foi lida: antes disso, `signedIn` ainda não diz nada
  // (US02, CA7).
  readonly ready = this.sessionRead.asReadonly();

  constructor() {
    // O primeiro evento é o `INITIAL_SESSION`, com a sessão guardada (ou `null`); depois vêm a
    // entrada, a saída e a renovação do token. O callback só guarda a sessão: chamar o Supabase de
    // dentro dele pode travar o SDK.
    const { data } = this.supabase.auth.onAuthStateChange((_event, session) => {
      this.session.set(session);
      this.sessionRead.set(true);
      this.markReady();
    });
    inject(DestroyRef).onDestroy(() => data.subscription.unsubscribe());
  }

  // Resolve quando a sessão guardada já foi lida, para quem precisa decidir com ela (US02, CA7).
  whenReady(): Promise<void> {
    return this.readyPromise;
  }

  // Entra com o e-mail normalizado, como no cadastro (US02, CA4). Com a senha certa, o SDK guarda a
  // sessão e a anuncia pelo `onAuthStateChange` antes de responder: quando o `signed-in` chega, a
  // conta já está na sessão. O pedido só sai depois de a sessão guardada ser lida: um
  // `INITIAL_SESSION` que chegasse depois do `SIGNED_IN` deixaria a sessão vazia, e o `authGuard`
  // levaria de volta a `/entrar` quem acabou de entrar (CA9). A tela recebe só o resultado, nunca o
  // erro técnico; o erro que o SDK lança, em vez de devolver, também vira `failed`.
  signIn(email: string, password: string): Observable<SignInResult> {
    return from(this.whenReady()).pipe(
      switchMap(() =>
        this.supabase.auth.signInWithPassword({ email: normalizeEmail(email), password }),
      ),
      map(({ error }) => signInResultOf(error)),
      catchError(() => of<SignInResult>('failed')),
    );
  }

  // Antes de gravar, procura o e-mail: se ele já tem conta, ativa (CA6) ou pendente de
  // verificação (CA7), nenhuma outra é criada.
  // Toda conta nasce passageiro (`member`) e pendente até o e-mail ser verificado.
  // Sem conexão ou com erro do servidor, na busca ou na gravação, o resultado é um só:
  // `failed` (CA9). A tela não recebe o erro técnico.
  // TODO #20: na E2 o cadastro é simulado na coleção `users` do db.json e nenhum e-mail é
  // enviado: a conta só deixa de ser pendente quando alguém edita o `emailVerified` no db.json
  // (spec, "Assume que"). Na E3 o cadastro vira Supabase Auth, com a verificação de e-mail de
  // verdade (architecture.md §2.1).
  signUp({ fullName, email, password }: SignUpData): Observable<SignUpResult> {
    const normalizedEmail = normalizeEmail(email);
    return this.users.findByEmail(normalizedEmail).pipe(
      switchMap((existing) => {
        if (existing) {
          return of<SignUpResult>(existing.emailVerified ? 'active' : 'pending');
        }
        return this.users
          .create(
            { fullName, email: normalizedEmail, role: 'member', emailVerified: false },
            password,
          )
          .pipe(map((): SignUpResult => 'created'));
      }),
      catchError(() => of<SignUpResult>('failed')),
    );
  }

  // Pede ao Supabase Auth um novo e-mail de verificação para a conta pendente (US01, CA7; US02,
  // CA3), com o e-mail normalizado como na entrada (a tela entrega o que a pessoa digitou). A tela
  // recebe só o resultado, nunca o erro técnico: `sent` quando o e-mail saiu, `failed` quando o SDK
  // devolve ou lança um erro, para a tela avisar a falha em vez de ficar em silêncio (PRD §7).
  resendVerification(email: string): Observable<ResendResult> {
    return defer(() =>
      this.supabase.auth.resend({ type: 'signup', email: normalizeEmail(email) }),
    ).pipe(
      map(({ error }): ResendResult => (error === null ? 'sent' : 'failed')),
      catchError(() => of<ResendResult>('failed')),
    );
  }
}
