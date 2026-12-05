import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { exhaustMap, filter, startWith } from 'rxjs';
import { AuthService, SignUpData } from '../../../core/auth/auth.service';
import { ConnectivityService } from '../../../core/http/connectivity.service';
import { Banner } from '../../../shared/ui/banner/banner';
import { FormField } from '../../../shared/ui/form-field/form-field';
import { OFFLINE_ACTION_HINT } from '../../../shared/ui/offline-banner/offline-banner';
import { institutionalEmail } from '../../../shared/validators/institutional-email';
import { password } from '../../../shared/validators/password';

// O texto de cada erro de validação, pela chave que o validador devolve.
const ERROR_MESSAGES: Record<string, string> = {
  institutionalEmail: 'Use o seu e-mail da UTFPR',
  passwordLength: 'A senha precisa ter 8 caracteres ou mais',
  passwordLetterAndNumber: 'A senha precisa ter letra e número',
};

@Component({
  selector: 'app-sign-up',
  imports: [ReactiveFormsModule, RouterLink, FormField, Banner],
  templateUrl: './sign-up.html',
  host: { class: 'mx-auto flex w-full max-w-md flex-col gap-6' },
})
export class SignUp {
  private readonly auth = inject(AuthService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    fullName: '',
    email: ['', institutionalEmail],
    password: ['', password],
  });

  // Cada confirmação vira um envio; o resultado volta como signal (architecture.md §2.1).
  // O `exhaustMap` não cancela um envio em andamento: cancelar não desfaz a conta já criada.
  private readonly submission = signal<SignUpData | undefined>(undefined);

  // Todo envio começa sem resultado, inclusive a nova tentativa depois de `failed` (CA9):
  // assim o `submitting` também vale para ela.
  protected readonly result = toSignal(
    toObservable(this.submission).pipe(
      filter((data) => data !== undefined),
      exhaustMap((data) => this.auth.signUp(data).pipe(startWith(undefined))),
    ),
  );

  // A conta está sendo criada do envio até o resultado chegar: o botão fica bloqueado (CA8).
  protected readonly submitting = computed(
    () => this.submission() !== undefined && this.result() === undefined,
  );

  // Sem internet, "Criar conta" fica desligado, com a frase que diz por quê, e volta sozinho com a
  // conexão (US20, CA4 e CA7). Os campos não mudam.
  protected readonly online = inject(ConnectivityService).online;
  protected readonly offlineActionHint = OFFLINE_ACTION_HINT;

  protected submit(): void {
    this.submission.set(this.form.getRawValue());
  }

  // O aviso do campo só aparece depois que a pessoa sai dele.
  protected errorOf(control: AbstractControl): string | undefined {
    if (!control.touched || !control.errors) {
      return undefined;
    }
    const [error] = Object.keys(control.errors);
    return ERROR_MESSAGES[error];
  }
}
