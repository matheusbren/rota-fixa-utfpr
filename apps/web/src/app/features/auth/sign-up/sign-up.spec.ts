import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { MockInstance } from 'vitest';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';
import {
  FakeSupabase,
  fakeAuthError,
  fakeNetworkError,
  fakeSession,
  fakeUser,
} from '../../../core/auth/testing/fake-supabase';
import { OFFLINE_ACTION_HINT } from '../../../shared/ui/offline-banner/offline-banner';
import { SignUp } from './sign-up';

describe('SignUp', () => {
  let fixture: ComponentFixture<SignUp>;
  let httpTesting: HttpTestingController;
  let supabase: FakeSupabase;
  let signUpRequest: MockInstance<FakeSupabase['auth']['signUp']>;
  let page: HTMLElement;

  // O cliente do Supabase é o falso, sem ninguém dentro (o padrão de todos os testes,
  // `test-providers.ts`), e responde aos cadastros como o teste escolher; sem escolha, a resposta
  // não chega. O `HttpTestingController` prova que nada vai para o json-server.
  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    httpTesting = TestBed.inject(HttpTestingController);
    supabase = TestBed.inject(FakeSupabase);
    signUpRequest = vi.spyOn(supabase.auth, 'signUp');
    fixture = TestBed.createComponent(SignUp);
    page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  // Nenhuma requisição ao servidor de dados: o cadastro não grava mais na coleção `users` (CA14).
  afterEach(() => {
    httpTesting.expectNone((request) => request.url.startsWith(`${environment.apiUrl}/users`));
    httpTesting.verify();
  });

  // O campo é achado pelo rótulo, como a pessoa o enxerga na tela.
  function field(label: string): HTMLInputElement {
    const control = Array.from(page.querySelectorAll('label')).find(
      (element) => element.textContent?.trim() === label,
    )?.control;
    expect(control, `campo "${label}"`).toBeInstanceOf(HTMLInputElement);
    return control as HTMLInputElement;
  }

  function button(label: string): HTMLButtonElement | undefined {
    return Array.from(page.querySelectorAll('button')).find(
      (element) => element.textContent?.trim() === label,
    );
  }

  function link(label: string): HTMLAnchorElement | undefined {
    return Array.from(page.querySelectorAll('a')).find(
      (element) => element.textContent?.trim() === label,
    );
  }

  async function fillIn(label: string, value: string): Promise<void> {
    const input = field(label);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  // A resposta do Supabase (aqui, do falso) chega por uma Promise que o Angular não acompanha: o
  // `whenStable` sozinho não espera por ela. O `setTimeout` deixa a resposta chegar, e o
  // `whenStable` seguinte desenha a tela.
  async function tap(element: HTMLElement | undefined): Promise<void> {
    expect(element).toBeDefined();
    element?.click();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  async function leave(label: string): Promise<void> {
    field(label).dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function signUpAs(fullName: string, email: string, password: string): Promise<void> {
    await fillIn('Nome completo', fullName);
    await fillIn('E-mail institucional', email);
    await fillIn('Senha', password);
    await tap(button('Criar conta'));
  }

  // O texto que o campo ou o botão anuncia como descrição (aria-describedby): é o aviso ligado a
  // ele.
  function descriptionOf(element: HTMLElement | undefined): string {
    const ids = element?.getAttribute('aria-describedby')?.split(' ') ?? [];
    return ids.map((id) => page.querySelector(`[id="${id}"]`)?.textContent?.trim() ?? '').join(' ');
  }

  function description(label: string): string {
    return descriptionOf(field(label));
  }

  // O aviso da tela, com os espaços do HTML juntados num só.
  function statusText(): string | undefined {
    return page.querySelector('[role="status"]')?.textContent?.replace(/\s+/g, ' ').trim();
  }

  // CA14, com o Confirm email ligado: a conta nasce pendente no Supabase Auth, que devolve a conta
  // sem sessão, e a pessoa vê a mensagem de verificação de hoje (US01, CA3).
  it('cria a conta no Supabase Auth com o nome completo, sem gravar no db.json, e avisa que falta verificar o e-mail', async () => {
    supabase.answerSignUp({ user: fakeUser('conta-da-ana') });

    await signUpAs('Ana Souza', '  Ana.Souza@ALUNOS.UTFPR.edu.br ', 'carona2026');

    expect(signUpRequest).toHaveBeenCalledExactlyOnceWith({
      email: 'ana.souza@alunos.utfpr.edu.br',
      password: 'carona2026',
      options: { data: { full_name: 'Ana Souza' } },
    });
    expect(statusText()).toContain('Conta criada.');
    expect(statusText()).toContain('Agora falta verificar o e-mail');
    expect(link('Entrar')).toBeUndefined();
  });

  // CA14, com o Confirm email desligado: o Supabase Auth devolve a conta já ativa, com uma sessão,
  // e o cadastro não deixa a pessoa dentro (US01, "Fora de escopo": cadastrar não abre sessão).
  it('com a conta já ativa, avisa "Conta criada. Agora é só entrar." com o link "Entrar" e não deixa ninguém dentro', async () => {
    const signOut = vi.spyOn(supabase.auth, 'signOut');
    supabase.answerSignUp({ session: fakeSession('conta-da-ana') });

    await signUpAs('Ana Souza', 'ana@utfpr.edu.br', 'carona2026');

    expect(statusText()).toBe('Conta criada. Agora é só entrar.');
    expect(link('Entrar')?.getAttribute('href')).toBe('/entrar');
    expect(page.textContent).not.toContain('falta verificar o e-mail');
    expect(signOut).toHaveBeenCalledOnce();
    expect(TestBed.inject(AuthService).signedIn()).toBe(false);
  });

  // CA15 (US01, CA6): com o Confirm email desligado, o Supabase Auth recusa o e-mail que já tem
  // conta com `user_already_exists`, sem criar outra.
  it('avisa que o e-mail já tem conta, com o link "Entrar", sem pedir outra conta', async () => {
    supabase.answerSignUp({ error: fakeAuthError('user_already_exists', 422) });

    await signUpAs('Ana Souza', 'ana@utfpr.edu.br', 'carona2026');

    expect(signUpRequest).toHaveBeenCalledOnce();
    expect(page.querySelector('[role="status"] p')?.textContent?.trim()).toBe(
      'Este e-mail já tem conta',
    );
    expect(link('Entrar')?.getAttribute('href')).toBe('/entrar');
  });

  // CA15 (US01, CA4)
  it.each(['ana@gmail.com', 'ana@utfpr.edu.br.exemplo.com'])(
    'recusa %s ao sair do campo, desabilita o botão e não cria a conta',
    async (email) => {
      await fillIn('Nome completo', 'Ana Souza');
      await fillIn('E-mail institucional', email);
      await fillIn('Senha', 'carona2026');
      expect(page.textContent).not.toContain('Use o seu e-mail da UTFPR');

      await leave('E-mail institucional');

      expect(description('E-mail institucional')).toBe('Use o seu e-mail da UTFPR');
      expect(button('Criar conta')?.disabled).toBe(true);

      await tap(button('Criar conta'));
      expect(signUpRequest).not.toHaveBeenCalled();
    },
  );

  // CA15 (US01, CA4): maiúsculas não contam. O espaço do fim o próprio <input type="email"> já tira;
  // quem prova que o validador o ignora é o institutional-email.spec.ts.
  it('aceita Ana@UTFPR.edu.br com espaço no fim', async () => {
    await fillIn('Nome completo', 'Ana Souza');
    await fillIn('E-mail institucional', 'Ana@UTFPR.edu.br ');
    await fillIn('Senha', 'carona2026');
    await leave('E-mail institucional');

    expect(page.textContent).not.toContain('Use o seu e-mail da UTFPR');
    expect(button('Criar conta')?.disabled).toBe(false);

    await tap(button('Criar conta'));
    expect(signUpRequest).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ email: 'ana@utfpr.edu.br' }),
    );
  });

  // CA15 (US01, CA5): curta, sem número e sem letra.
  it.each([
    ['car2026', 'A senha precisa ter 8 caracteres ou mais'],
    ['caronautfpr', 'A senha precisa ter letra e número'],
    ['20262026', 'A senha precisa ter letra e número'],
  ])(
    'recusa a senha %j ao sair do campo, avisa "%s", desabilita o botão e não cria a conta',
    async (password, message) => {
      await fillIn('Nome completo', 'Ana Souza');
      await fillIn('E-mail institucional', 'ana@utfpr.edu.br');
      await fillIn('Senha', password);
      expect(page.textContent).not.toContain(message);

      await leave('Senha');

      expect(description('Senha')).toBe(message);
      expect(button('Criar conta')?.disabled).toBe(true);

      await tap(button('Criar conta'));
      expect(signUpRequest).not.toHaveBeenCalled();
    },
  );

  // CA15 (US01, CA8): a resposta ainda não chegou (sem resposta escolhida, o falso não responde).
  it('mostra "Criando conta…" e bloqueia o botão enquanto a conta é criada, sem pedir duas vezes', async () => {
    await fillIn('Nome completo', 'Ana Souza');
    await fillIn('E-mail institucional', 'ana@utfpr.edu.br');
    await fillIn('Senha', 'carona2026');
    // O botão é guardado antes do toque, porque o rótulo dele muda durante a espera.
    const submitButton = button('Criar conta');
    await tap(submitButton);

    expect(submitButton?.disabled, 'botão bloqueado').toBe(true);
    expect(submitButton?.textContent?.trim()).toBe('Criando conta…');

    await tap(submitButton);
    expect(signUpRequest).toHaveBeenCalledOnce();
  });

  // CA15 (US01, CA9): o cadastro falha sem conexão (o SDK devolve o erro sem `code`) ou com erro do
  // servidor do Supabase Auth.
  it.each([
    ['sem conexão', fakeNetworkError()],
    ['com erro do servidor', fakeAuthError('unexpected_failure', 500)],
  ])(
    'avisa que não criou a conta %s, mantém os campos e deixa confirmar de novo',
    async (_, error) => {
      supabase.answerSignUp({ error });

      await signUpAs('Ana Souza', 'ana@utfpr.edu.br', 'carona2026');

      expect(page.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
        'Não foi possível criar a conta. Tente de novo.',
      );
      expect(field('Nome completo').value).toBe('Ana Souza');
      expect(field('E-mail institucional').value).toBe('ana@utfpr.edu.br');
      expect(field('Senha').value).toBe('carona2026');

      // A nova tentativa fica sem resposta, para a tela mostrar a criação em andamento (CA8).
      signUpRequest.mockImplementationOnce(() => new Promise(() => undefined));
      await tap(button('Criar conta'));

      expect(signUpRequest).toHaveBeenCalledTimes(2);
      expect(signUpRequest).toHaveBeenLastCalledWith({
        email: 'ana@utfpr.edu.br',
        password: 'carona2026',
        options: { data: { full_name: 'Ana Souza' } },
      });
      expect(button('Criando conta…')?.disabled, 'botão bloqueado').toBe(true);
    },
  );

  // US20: sem internet, os botões que precisam do servidor ficam desligados e dizem por quê.
  describe('sem internet', () => {
    // A queda e a volta da conexão, como o navegador as avisa. Nenhum teste derruba a rede de
    // verdade.
    async function networkEvent(type: 'offline' | 'online'): Promise<void> {
      window.dispatchEvent(new Event(type));
      await fixture.whenStable();
    }

    // CA4 e CA7
    it('desliga "Criar conta" com a frase ligada por aria-describedby, mantém os campos e religa quando a conexão volta', async () => {
      await fillIn('Nome completo', 'Ana Souza');
      await fillIn('E-mail institucional', 'ana@utfpr.edu.br');
      await fillIn('Senha', 'carona2026');
      const submitButton = button('Criar conta');
      expect(submitButton?.disabled).toBe(false);

      await networkEvent('offline');

      expect(submitButton?.disabled).toBe(true);
      expect(descriptionOf(submitButton)).toBe(OFFLINE_ACTION_HINT);
      expect(field('Nome completo').value).toBe('Ana Souza');
      expect(field('E-mail institucional').value).toBe('ana@utfpr.edu.br');
      expect(field('Senha').value).toBe('carona2026');
      await tap(submitButton);
      expect(signUpRequest).not.toHaveBeenCalled();

      await networkEvent('online');

      expect(submitButton?.disabled).toBe(false);
      expect(submitButton?.getAttribute('aria-describedby')).toBeNull();
      expect(page.textContent).not.toContain(OFFLINE_ACTION_HINT);
    });

    // CA7: a volta da conexão não religa o botão desligado por outro motivo.
    it('com o e-mail de fora da UTFPR, "Criar conta" continua desligado quando a conexão volta', async () => {
      await fillIn('Nome completo', 'Ana Souza');
      await fillIn('E-mail institucional', 'ana@gmail.com');
      await fillIn('Senha', 'carona2026');

      await networkEvent('offline');
      expect(descriptionOf(button('Criar conta'))).toBe(OFFLINE_ACTION_HINT);

      await networkEvent('online');

      expect(button('Criar conta')?.disabled).toBe(true);
      expect(page.textContent).not.toContain(OFFLINE_ACTION_HINT);
    });

    // CA7: a resposta ainda não chegou (sem resposta escolhida, o falso não responde).
    it('com a criação em andamento, o botão continua em "Criando conta…" e desligado quando a conexão volta', async () => {
      await fillIn('Nome completo', 'Ana Souza');
      await fillIn('E-mail institucional', 'ana@utfpr.edu.br');
      await fillIn('Senha', 'carona2026');
      // O botão é guardado antes do toque, porque o rótulo dele muda durante a espera.
      const submitButton = button('Criar conta');
      await tap(submitButton);

      await networkEvent('offline');
      expect(descriptionOf(submitButton)).toBe(OFFLINE_ACTION_HINT);

      await networkEvent('online');

      expect(submitButton?.disabled).toBe(true);
      expect(submitButton?.textContent?.trim()).toBe('Criando conta…');
      expect(page.textContent).not.toContain(OFFLINE_ACTION_HINT);
      expect(signUpRequest).toHaveBeenCalledOnce();
    });
  });
});
