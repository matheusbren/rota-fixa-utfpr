import { Component, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { exhaustMap, filter } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ConnectivityService } from '../../../core/http/connectivity.service';
import { OFFLINE_ACTION_HINT } from '../../../shared/ui/offline-banner/offline-banner';

// A caixa da conta pendente: o aviso, que a tela entrega por projeção, o botão "Reenviar e-mail de
// verificação" e o resultado do reenvio (US02, CA3). Ela tem os próprios pedidos: a tela que a usa
// cria uma caixa nova a cada tentativa de entrar, e um reenvio que ainda não respondeu (o SDK não
// tem tempo limite) morre com a caixa da tentativa dele, sem prender o reenvio da seguinte.
@Component({
  selector: 'app-resend-verification',
  templateUrl: './resend-verification.html',
  host: { class: 'flex flex-col gap-3' },
})
export class ResendVerification {
  private readonly auth = inject(AuthService);

  // O e-mail da tentativa que voltou pendente, como a pessoa o digitou; o AuthService o normaliza.
  readonly email = input.required<string>();

  // Cada toque soma um pedido: um contador, e não um booleano, para cada toque virar um novo
  // reenvio. A caixa não limita os reenvios: quem limita é o Supabase Auth, e o reenvio que ele
  // barra chega como falha.
  private readonly requests = signal(0);

  // O resultado do último reenvio: `sent` mostra "E-mail reenviado"; `failed` avisa a falha, e o
  // botão continua lá para outra tentativa. O `exhaustMap` ignora o toque que chega com um reenvio
  // em andamento.
  protected readonly result = toSignal(
    toObservable(this.requests).pipe(
      filter((count) => count > 0),
      exhaustMap(() => this.auth.resendVerification(this.email())),
    ),
  );

  // Sem internet, o reenvio fica desligado, com a frase que diz por quê, e volta sozinho com a
  // conexão (US20, CA4 e CA7). A frase tem um `id` só dela: a caixa aparece dentro da tela de
  // entrar, que tem a sua.
  protected readonly online = inject(ConnectivityService).online;
  protected readonly offlineActionHint = OFFLINE_ACTION_HINT;

  protected resend(): void {
    this.requests.update((count) => count + 1);
  }
}
