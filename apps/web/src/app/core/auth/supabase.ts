import { InjectionToken } from '@angular/core';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

// O pedaço do cliente do Supabase que o app usa: só o `auth` (architecture.md §2), e dele só os
// métodos que o AuthService chama. Quem passa a chamar outro o acrescenta aqui, e o compilador
// obriga o falso dos testes, que implementa este tipo, a tê-lo também.
export interface SupabaseAuth {
  readonly auth: Pick<
    SupabaseClient['auth'],
    'onAuthStateChange' | 'signInWithPassword' | 'signUp' | 'signOut' | 'resend'
  >;
  // Chama o `listener` cada vez que um pedido do SDK ao Supabase não sai (US20, CA9). O SDK não
  // conta isso a ninguém enquanto insiste: quem conta é o `fetch` que ele recebe
  // (`reportingFetch`).
  onNetworkFailure(listener: () => void): void;
}

// O status da resposta que o service worker do Angular dá no lugar do pedido que não saiu
// ("Gateway Timeout": `safeFetch`, no `ngsw-worker.js`).
const SERVICE_WORKER_NO_NETWORK_STATUS = 504;

// O `fetch` que o SDK usa: o do navegador, que avisa (`report`) cada vez que um pedido não sai
// (US20, CA9). A resposta e o erro seguem para o SDK como vieram; a resposta com outro status de
// erro (400, 500…) não é falta de rede, e não avisa. O pedido que não sai chega de dois jeitos:
// - sem service worker (no `ng serve`), o `fetch` rejeita;
// - no build de produção, o service worker atende todo pedido da página, também os do SDK, e
//   responde 504 no lugar do que não saiu: o `fetch` não rejeita.
// Um 504 do próprio servidor também avisa. Quem ouve só age com o navegador sem conexão
// (`AuthService`), e sem conexão nenhum servidor responde.
export function reportingFetch(report: () => void): typeof fetch {
  return async (input, init) => {
    let response: Response;
    try {
      response = await fetch(input, init);
    } catch (error) {
      report();
      throw error;
    }
    if (response.status === SERVICE_WORKER_NO_NETWORK_STATUS) {
      report();
    }
    return response;
  };
}

// O cliente do Supabase, um só no app, usado só para a conta e a sessão (architecture.md §2). Ele
// chega ao AuthService por este token para os testes o trocarem por um falso
// (`provideFakeSupabase`) e nunca chamarem o Supabase de verdade.
// O cliente recebe o `fetch` que avisa o pedido que não sai (`global.fetch`, que o `supabase-js`
// repassa ao módulo da conta), e o aviso vai para quem se inscreveu no `onNetworkFailure`.
export const SUPABASE = new InjectionToken<SupabaseAuth>('SUPABASE', {
  providedIn: 'root',
  factory: () => {
    const listeners = new Set<() => void>();
    const client = createClient(environment.supabaseUrl, environment.supabasePublishableKey, {
      global: { fetch: reportingFetch(() => listeners.forEach((listener) => listener())) },
    });
    return {
      auth: client.auth,
      onNetworkFailure: (listener) => {
        listeners.add(listener);
      },
    };
  },
});
