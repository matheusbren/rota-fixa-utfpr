import { DestroyRef, Service, computed, inject, signal } from '@angular/core';
import { AuthError, Session } from '@supabase/supabase-js';
import { Observable, catchError, defer, from, map, of, switchMap } from 'rxjs';
import { normalizeEmail } from '../../shared/validators/institutional-email';
import { ConnectivityService } from '../http/connectivity.service';
import { SUPABASE } from './supabase';

export interface SignUpData {
  fullName: string;
  email: string;
  password: string;
}

// `created`: a conta nasceu pendente, falta verificar o e-mail; `created-active`: a conta nasceu
// ativa e já dá para entrar; `active`: o e-mail já tem conta.
export type SignUpResult = 'created' | 'created-active' | 'active' | 'failed';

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
  private readonly supabase = inject(SUPABASE);
  private readonly online = inject(ConnectivityService).online;

  // A sessão de quem entrou, ou `null`. Quem a guarda no navegador e a renova é o próprio SDK; aqui
  // ela só muda pelo `onAuthStateChange` (architecture.md §2.1).
  private readonly session = signal<Session | null>(null);
  private readonly sessionRead = signal(false);
  private markReady: () => void = () => undefined;
  private readonly readyPromise = new Promise<void>((resolve) => (this.markReady = resolve));
  // A espera dos guards e do `authInterceptor` (`whenSessionSettled`).
  private markSettled: () => void = () => undefined;
  private readonly settledPromise = new Promise<void>((resolve) => (this.markSettled = resolve));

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
      this.markSettled();
    });
    // Quem já entrou e abre o app sem internet com o token vencido (US20, CA9): o SDK insiste em
    // renovar o token por cerca de 25 s antes de anunciar a sessão guardada. Um pedido dele que
    // não sai com o navegador sem conexão já encerra a espera dos guards; a sessão continua
    // `null`, sem ter sido lida. A conferência é feita a cada aviso: o que chega antes de o
    // navegador perceber a queda é seguido de outros, porque o SDK insiste. Com o navegador
    // dizendo que há conexão, o aviso não encerra nada: uma falha passageira não pode mandar para
    // `/entrar` quem já entrou (e o "Wi-Fi sem internet" está fora de escopo na spec).
    this.supabase.onNetworkFailure(() => {
      if (!this.online()) {
        this.markSettled();
      }
    });
    inject(DestroyRef).onDestroy(() => data.subscription.unsubscribe());
  }

  // Resolve quando a sessão guardada já foi lida, para quem precisa decidir com ela (US02, CA7).
  whenReady(): Promise<void> {
    return this.readyPromise;
  }

  // A espera dos guards e do `authInterceptor`: resolve quando dá para decidir. Ou a sessão
  // guardada foi lida (o mesmo momento do `whenReady`), ou um pedido do SDK não saiu com o
  // navegador sem conexão e ela ainda não foi lida (US20, CA9). Neste segundo caso a decisão é sem
  // sessão: `signedIn` é falso e `ready` continua falso. A sessão guardada não é apagada: quando a
  // conexão volta, o SDK renova o token e a anuncia, e ela passa a valer.
  whenSessionSettled(): Promise<void> {
    return this.settledPromise;
  }

  // Entra com o e-mail normalizado, como no cadastro (US02, CA4). Com a senha certa, o SDK guarda a
  // sessão e a anuncia pelo `onAuthStateChange` antes de responder: quando o `signed-in` chega, a
  // conta já está na sessão. O pedido só sai depois de a sessão guardada ser lida: um
  // `INITIAL_SESSION` que chegasse depois do `SIGNED_IN` deixaria a sessão vazia, e o `authGuard`
  // levaria de volta a `/entrar` quem acabou de entrar (CA9). Por isso a espera daqui é a leitura
  // de verdade (`whenReady`), e não a dos guards (`whenSessionSettled`), que sem conexão termina
  // antes dela. A tela recebe só o resultado, nunca o erro técnico; o erro que o SDK lança, em vez
  // de devolver, também vira `failed`.
  signIn(email: string, password: string): Observable<SignInResult> {
    return from(this.whenReady()).pipe(
      switchMap(() =>
        this.supabase.auth.signInWithPassword({ email: normalizeEmail(email), password }),
      ),
      map(({ error }) => signInResultOf(error)),
      catchError(() => of<SignInResult>('failed')),
    );
  }

  // Sai da conta (US02, CA8). Só deste navegador (`scope: 'local'`), e não o padrão do SDK
  // (`global`), que tiraria a pessoa de todos os aparelhos dela e, sem conexão, a deixaria dentro:
  // no computador da faculdade, a próxima pessoa continuaria com a conta dela. Com o `local`, o SDK
  // apaga a sessão antes de avisar o servidor e a anuncia (`SIGNED_OUT`); o erro da resposta, que só
  // diz que o servidor não ficou sabendo, é ignorado. Quem reage à saída lê a sessão, não a Promise.
  async signOut(): Promise<void> {
    await this.supabase.auth.signOut({ scope: 'local' });
  }

  // Cria a conta no Supabase Auth, com o e-mail normalizado como na entrada e o nome completo, que
  // vai para os dados da conta (`user_metadata.full_name`); nada vai para a coleção `users` do
  // db.json (US02, CA14). O resultado sai da resposta, nunca da `message`, que vem em inglês:
  // - `user_already_exists` (com o Confirm email desligado): o e-mail já tem conta, e nenhuma outra
  //   é criada (CA15);
  // - a conta com sessão (Confirm email desligado): o SDK já guardou a sessão, e o cadastro não
  //   deixa ninguém dentro (US01, "Fora de escopo"). A saída é só deste navegador (`scope:
  //   'local'`): o SDK apaga a sessão antes de avisar o servidor, então ela some mesmo que a
  //   conexão caia; o erro da saída, que só diz que o servidor não ficou sabendo, é ignorado;
  // - a conta sem sessão (Confirm email ligado): pendente, falta verificar o e-mail. É também o que
  //   o Supabase Auth devolve, disfarçado, para um e-mail que já tem conta: ele nunca diz que a
  //   conta existe nem que está pendente (decisão do plano, Tarefa 7);
  // - qualquer outro erro, inclusive a conexão que cai, ou o erro que o SDK lança: `failed` (US01,
  //   CA9). A tela não recebe o erro técnico. O erro lançado na saída depois do cadastro (o
  //   armazenamento do navegador falhando, por exemplo) também vira `failed`, com a conta já
  //   criada: tentar de novo cai no "Este e-mail já tem conta" (CA15).
  // TODO #43: a verificação de e-mail (Confirm email) está desligada no projeto do Supabase
  // enquanto desenvolvemos. O cadastro devolve a conta já ativa, e a conta pendente só aparece com
  // a verificação ligada: até lá, quem a prova são os testes, com o cliente falso. Religar pede um
  // servidor de e-mail próprio (architecture.md §2.1).
  signUp({ fullName, email, password }: SignUpData): Observable<SignUpResult> {
    return defer(() =>
      this.supabase.auth.signUp({
        email: normalizeEmail(email),
        password,
        options: { data: { full_name: fullName } },
      }),
    ).pipe(
      switchMap(({ data, error }) => {
        if (error !== null) {
          return of<SignUpResult>(error.code === 'user_already_exists' ? 'active' : 'failed');
        }
        if (data.session === null) {
          return of<SignUpResult>('created');
        }
        return from(this.supabase.auth.signOut({ scope: 'local' })).pipe(
          map((): SignUpResult => 'created-active'),
        );
      }),
      catchError(() => of<SignUpResult>('failed')),
    );
  }

  // Pede ao Supabase Auth um novo e-mail de verificação para a conta pendente (US02, CA3), com o
  // e-mail normalizado como na entrada (a tela entrega o que a pessoa digitou). A tela recebe só o
  // resultado, nunca o erro técnico: `sent` quando o e-mail saiu, `failed` quando o SDK devolve ou
  // lança um erro, para a tela avisar a falha em vez de ficar em silêncio (PRD §7).
  resendVerification(email: string): Observable<ResendResult> {
    return defer(() =>
      this.supabase.auth.resend({ type: 'signup', email: normalizeEmail(email) }),
    ).pipe(
      map(({ error }): ResendResult => (error === null ? 'sent' : 'failed')),
      catchError(() => of<ResendResult>('failed')),
    );
  }
}
