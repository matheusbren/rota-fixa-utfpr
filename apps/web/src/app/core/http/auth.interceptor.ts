import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { isApiRequest } from './is-api-request';

// Põe a chave do projeto e o token de quem entrou em cada requisição ao servidor de dados, a API
// do Supabase (US11, CA2, que substitui o CA12 da US02; architecture.md §2.1). O servidor de dados
// é o `apiUrl` seguido de `/` (`isApiRequest`, a mesma regra do `errorInterceptor`). As outras,
// como a consulta do CEP ao ViaCEP, passam como vieram, sem a chave e sem o token.
// O `apikey` é a chave publicável, que diz à API de qual projeto é a requisição: vai sempre, com
// ou sem sessão, e nenhum Service a escreve (além deste interceptor, só o `supabase.ts` a lê, para
// criar o cliente do SDK). O `Authorization` só vai com sessão. Com os dois, quem pede é a conta
// que entrou (o papel `authenticated` do banco), e as regras por linha (RLS) valem para ela; só
// com a chave, quem pede é o visitante (`anon`).
// A requisição espera a sessão guardada no navegador ser lida: logo que o app abre, ela ainda não
// foi, e a requisição sairia sem o token de quem já tinha entrado (US02, CA7). A espera é a mesma
// dos guards (`whenSessionSettled`), e termina também quando um pedido do SDK não sai com o
// navegador sem conexão: o SDK insiste em renovar o token vencido por cerca de 25 s, e a
// requisição não fica parada esse tempo todo. Ela sai só com o `apikey`, como a de quem não
// entrou, e falha pela falta de rede (US20, CA9). O token é lido na hora de cada requisição, então
// vai o renovado (`TOKEN_REFRESHED`) e, depois de "Sair", nenhum.
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  if (!isApiRequest(request.url)) {
    return next(request);
  }
  return from(auth.whenSessionSettled()).pipe(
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
