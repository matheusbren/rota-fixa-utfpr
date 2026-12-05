import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

// A requisição vai ao servidor de dados: o endereço é o `apiUrl` seguido de `/`, como os Services o
// montam (`${environment.apiUrl}/fixed_routes`). Sem a barra, um endereço que só começa com as
// mesmas letras (`http://localhost:30001`, `http://localhost:3000.exemplo.com`) é de outro servidor,
// e o token da pessoa iria para ele.
function isApiRequest(url: string): boolean {
  return url.startsWith(`${environment.apiUrl}/`);
}

// Põe o token de quem entrou em cada requisição ao servidor de dados (US02, CA12; architecture.md
// §2.1). As outras, como a consulta do CEP ao ViaCEP, passam como vieram. A requisição ao servidor
// de dados espera a sessão guardada no navegador ser lida: logo que o app abre, ela ainda não foi, e
// a requisição sairia sem o token de quem já tinha entrado (CA7). O token é lido na hora de cada
// requisição, então vai o renovado (`TOKEN_REFRESHED`) e, depois de "Sair", nenhum.
// TODO #20: o json-server ignora o `Authorization` e aceita qualquer requisição, com ou sem token.
// O token viaja, mas só protege alguma coisa quando os dados forem para as tabelas do Supabase, com
// RLS (architecture.md §2.1).
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  if (!isApiRequest(request.url)) {
    return next(request);
  }
  return from(auth.whenReady()).pipe(
    switchMap(() => {
      const token = auth.accessToken();
      return next(
        token === null
          ? request
          : request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }),
      );
    }),
  );
};
