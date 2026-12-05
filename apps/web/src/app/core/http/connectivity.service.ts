import { DOCUMENT, DestroyRef, Service, inject, signal } from '@angular/core';

// Se o navegador diz que há conexão, para o app inteiro (US20, CA1 a CA3). Quem conta é o
// navegador: o `navigator.onLine` na abertura e, depois, os eventos `online` e `offline` da janela.
// Não há pedido de teste ao servidor (fora de escopo na spec).
@Service()
export class ConnectivityService {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly current = signal(this.window?.navigator.onLine ?? true);

  // O que a casca e as telas leem: `false` enquanto o navegador está sem conexão.
  readonly online = this.current.asReadonly();

  constructor() {
    const goOnline = (): void => this.current.set(true);
    const goOffline = (): void => this.current.set(false);
    this.window?.addEventListener('online', goOnline);
    this.window?.addEventListener('offline', goOffline);
    inject(DestroyRef).onDestroy(() => {
      this.window?.removeEventListener('online', goOnline);
      this.window?.removeEventListener('offline', goOffline);
    });
  }
}
