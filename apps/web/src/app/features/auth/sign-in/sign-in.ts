import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { exhaustMap, filter, startWith } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { safeReturnUrl } from '../../../core/auth/safe-return-url';
import { ConnectivityService } from '../../../core/http/connectivity.service';
import { FormField } from '../../../shared/ui/form-field/form-field';
import { OFFLINE_ACTION_HINT } from '../../../shared/ui/offline-banner/offline-banner';
import { ResendVerification } from '../resend-verification/resend-verification';

interface Credentials {
  email: string;
  password: string;
}

@Component({
  selector: 'app-sign-in',
  imports: [ReactiveFormsModule, FormField, ResendVerification],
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
  // `submitting` também vale para ela, e o aviso anterior some. A caixa de reenvio da tentativa
  // anterior some junto, com o resultado e o pedido dela (CA3).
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

  // O e-mail da tentativa que voltou pendente, como a pessoa o digitou: é para ele que a caixa de
  // reenvio pede o e-mail de verificação, mesmo que o campo mude depois (CA3).
  protected readonly unverifiedEmail = computed(() =>
    this.result() === 'unverified' ? this.submission()?.email : undefined,
  );

  // Sem internet, "Entrar" fica desligado, com a frase que diz por quê, e volta sozinho com a
  // conexão (US20, CA4 e CA7). Os campos não mudam.
  protected readonly online = inject(ConnectivityService).online;
  protected readonly offlineActionHint = OFFLINE_ACTION_HINT;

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
}
