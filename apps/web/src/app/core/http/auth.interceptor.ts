import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

// A requisição vai ao servidor de dados: o endereço é o `apiUrl` seguido de `/`, como os Services o
// montam (`${environment.apiUrl}/fixed_routes`). Sem a barra, um endereço que só começa com as
// mesmas letras (`…/rest/v11/fixed_routes`, `…/rest/v1.exemplo.com/fixed_routes`) não é o servidor
// de dados, e a chave do projeto e o token da pessoa iriam para ele.
function isApiRequest(url: string): boolean {
  return url.startsWith(`${environment.apiUrl}/`);
}

// Põe a chave do projeto e o token de quem entrou em cada requisição ao servidor de dados, a API
// do Supabase (US02, CA12; architecture.md §2.1). As outras, como a consulta do CEP ao ViaCEP,
// passam como vieram.
// O `apikey` é a chave publicável, que diz à API de qual projeto é a requisição: vai sempre, com
// ou sem sessão, e só este interceptor a conhece (nenhum Service a escreve). O `Authorization` só
// vai com sessão. Com os dois, quem pede é a conta que entrou (o papel `authenticated` do banco),
// e as regras por linha (RLS) valem para ela; só com a chave, quem pede é o visitante (`anon`).
// A requisição espera a sessão guardada no navegador ser lida: logo que o app abre, ela ainda não
// foi, e a requisição sairia sem o token de quem já tinha entrado (CA7). O token é lido na hora de
// cada requisição, então vai o renovado (`TOKEN_REFRESHED`) e, depois de "Sair", nenhum.
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  if (!isApiRequest(request.url)) {
    return next(request);
  }
  return from(auth.whenReady()).pipe(
    switchMap(() => {
      const token = auth.accessToken();
      const headers: Record<string, string> = { apikey: environment.supabasePublishableKey };
      if (token !== null) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      return next(request.clone({ setHeaders: headers }));
    }),
  );
};
