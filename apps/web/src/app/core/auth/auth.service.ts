import { DestroyRef, Service, computed, inject, signal } from '@angular/core';
import { Session } from '@supabase/supabase-js';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { normalizeEmail } from '../../shared/validators/institutional-email';
import { UsersService } from '../data/users.service';
import { SUPABASE } from './supabase';

export interface SignUpData {
  fullName: string;
  email: string;
  password: string;
}

export type SignUpResult = 'created' | 'active' | 'pending' | 'failed';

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

  // O tipo já recebe o e-mail da conta pendente, para a troca da E3 não mexer na tela
  // (architecture.md §2.1). A função da E2 não declara o parâmetro porque não o usa.
  // TODO #20: na E2 nenhum e-mail é enviado (spec, "Assume que"), então o reenvio só devolve
  // sucesso. Com o Supabase Auth, ele pede o reenvio de verdade para esse e-mail, normalizado
  // como no `signUp` (a tela entrega o que a pessoa digitou).
  readonly resendVerification: (email: string) => Observable<void> = () => of(undefined);
}
