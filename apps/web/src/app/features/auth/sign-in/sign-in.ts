import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { exhaustMap, filter, map, startWith } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { safeReturnUrl } from '../../../core/auth/safe-return-url';
import { FormField } from '../../../shared/ui/form-field/form-field';

interface Credentials {
  email: string;
  password: string;
}

@Component({
  selector: 'app-sign-in',
  imports: [ReactiveFormsModule, FormField],
  templateUrl: './sign-in.html',
  host: { class: 'mx-auto flex w-full max-w-md flex-col gap-6' },
})
export class SignIn {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  // O caminho da tela que a pessoa pediu antes de entrar, que o `authGuard` põe na URL
  // (`/entrar?voltar=...`) e chega aqui como `input()` (architecture.md §4). O roteador o entrega
  // como veio na URL, até como lista (`?voltar=a&voltar=b`), por isso o tipo desconhecido: quem o
  // lê é o `safeReturnUrl`. Sem ele, quem entra chega na tela de quem entrou (US02, CA9).
  readonly voltar = input<unknown>();

  // Com o e-mail ou a senha em branco, o botão fica desabilitado (CA4). O espaço das pontas do
  // e-mail o próprio <input type="email"> tira, e o AuthService normaliza o resto.
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', Validators.required],
    password: ['', Validators.required],
  });

  // Cada confirmação vira um envio; o resultado volta como signal (architecture.md §2.1). O
  // `exhaustMap` ignora o toque que chega com um envio em andamento: um pedido só (CA5).
  private readonly submission = signal<Credentials | undefined>(undefined);

  // Todo envio começa sem resultado, inclusive a nova tentativa depois de uma falha (CA6): assim o
  // `submitting` também vale para ela, e o aviso anterior some.
  protected readonly result = toSignal(
    toObservable(this.submission).pipe(
      filter((credentials) => credentials !== undefined),
      exhaustMap(({ email, password }) =>
        this.auth.signIn(email, password).pipe(startWith(undefined)),
      ),
    ),
  );

  // Do toque até a tela de destino abrir, o botão mostra "Entrando…" e fica bloqueado (CA5). A
  // entrada que deu certo continua bloqueando: a navegação ainda está em andamento.
  protected readonly submitting = computed(() => {
    const result = this.result();
    return this.submission() !== undefined && (result === undefined || result === 'signed-in');
  });

  constructor() {
    // Quem entra chega na tela que tinha pedido (CA9), se ela for do próprio app (CA10).
    effect(() => {
      if (this.result() === 'signed-in') {
        this.router.navigateByUrl(safeReturnUrl(this.voltar()));
      }
    });

    // E-mail ou senha errados: o e-mail fica, a senha é apagada (CA2).
    effect(() => {
      if (this.result() === 'invalid') {
        this.form.controls.password.reset();
      }
    });
  }

  protected submit(): void {
    this.submission.set(this.form.getRawValue());
  }

  // Cada toque em "Reenviar e-mail de verificação" soma um pedido, como no cadastro (US01): um
  // contador, e não um booleano, para cada toque virar um novo reenvio (CA3).
  private readonly resendRequests = signal(0);

  // O resultado de cada reenvio (`sent` ou `failed`), junto com a tentativa de entrar em que ele foi
  // pedido. Na falha, o botão continua lá para outra tentativa.
  private readonly resendOutcome = toSignal(
    toObservable(this.resendRequests).pipe(
      filter((count) => count > 0),
      // O reenvio vai para o e-mail da entrada que deu `unverified`, como a pessoa o digitou; o
      // AuthService o normaliza.
      map(() => this.submission()),
      filter((attempt) => attempt !== undefined),
      exhaustMap((attempt) =>
        this.auth.resendVerification(attempt.email).pipe(map((result) => ({ attempt, result }))),
      ),
    ),
  );

  // Diferente do cadastro, o formulário fica na tela e a pessoa pode entrar de novo. O resultado do
  // reenvio ("E-mail reenviado" ou o aviso de falha) é só da tentativa em que ele foi pedido: cada
  // toque em "Entrar" é uma tentativa nova (`submission`), que começa sem ele, mesmo que volte
  // pendente de novo (CA3).
  protected readonly resendResult = computed(() => {
    const outcome = this.resendOutcome();
    if (outcome === undefined || outcome.attempt !== this.submission()) {
      return undefined;
    }
    return outcome.result;
  });

  protected resend(): void {
    this.resendRequests.update((count) => count + 1);
  }
}
