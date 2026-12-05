import { TestBed } from '@angular/core/testing';
import { SUPABASE } from './app/core/auth/supabase';
import { FakeSupabase } from './app/core/auth/testing/fake-supabase';

// Nenhum teste fala com o Supabase de verdade (plano da US02): o `src/test-providers.ts`, o
// `providersFile` do `angular.json`, faz do cliente falso o padrão de todos os testes. Este arquivo
// não chama o `configureTestingModule`, então o falso só pode vir desse padrão.
describe('testProviders', () => {
  it('usa o cliente falso do Supabase sem que o teste o escolha', () => {
    expect(TestBed.inject(SUPABASE)).toBeInstanceOf(FakeSupabase);
  });
});
