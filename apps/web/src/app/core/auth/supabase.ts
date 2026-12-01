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
}

// O cliente do Supabase, um só no app, usado só para a conta e a sessão (architecture.md §2). Ele
// chega ao AuthService por este token para os testes o trocarem por um falso
// (`provideFakeSupabase`) e nunca chamarem o Supabase de verdade.
export const SUPABASE = new InjectionToken<SupabaseAuth>('SUPABASE', {
  providedIn: 'root',
  factory: () => createClient(environment.supabaseUrl, environment.supabasePublishableKey),
});
