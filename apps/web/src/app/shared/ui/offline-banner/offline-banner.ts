import { Component } from '@angular/core';

// A frase embaixo de cada botão que precisa do servidor, enquanto o navegador está sem conexão
// (US20, CA4 a CA6). Ela mora aqui, num lugar só, para não ser copiada em cada tela.
export const OFFLINE_ACTION_HINT = 'Sem internet: este botão volta quando a conexão voltar.';

// O aviso de sem internet, na faixa escura logo abaixo da barra do app (US20, CA1). Não recebe
// nada: quem decide se ele aparece é a casca. `role="status"` faz o leitor de tela anunciá-lo sem
// tirar o foco de onde a pessoa está.
@Component({
  selector: 'app-offline-banner',
  template:
    'Você está sem internet. O que depende do servidor fica desligado até a conexão voltar.',
  host: {
    role: 'status',
    class: 'block bg-neutral px-4 py-3 text-body text-neutral-content',
  },
})
export class OfflineBanner {}
