import { InjectionToken } from '@angular/core';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

// O cliente do Supabase, um só no app, usado só para a conta e a sessão (architecture.md §2). Ele
// chega ao AuthService por este token para os testes o trocarem por um falso
// (`provideFakeSupabase`) e nunca chamarem o Supabase de verdade.
export const SUPABASE = new InjectionToken<SupabaseClient>('SUPABASE', {
  providedIn: 'root',
  factory: () => createClient(environment.supabaseUrl, environment.supabasePublishableKey),
});
