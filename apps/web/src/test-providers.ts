import { Provider } from '@angular/core';
import { provideFakeSupabase } from './app/core/auth/testing/fake-supabase';

// Os providers de todos os testes (o `providersFile` do `angular.json`). O cliente do Supabase já
// nasce falso, sem ninguém dentro: nenhum teste fala com o Supabase de verdade, nem o que não
// escolhe o cliente (plano da US02). O teste que precisa de uma sessão escolhe a sua com
// `provideFakeSupabase({ session })`, que vale por cima deste padrão.
const testProviders: Provider[] = provideFakeSupabase();

export default testProviders;
