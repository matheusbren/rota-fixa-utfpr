import { HttpErrorResponse, HttpEventType, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, tap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ApiProblem, ApiStatusService } from './api-status.service';
import { isApiRequest } from './is-api-request';

// A causa de uma resposta de erro do servidor de dados, ou `null` quando ela é assunto da tela (o
// outro 4xx, como a rota que não existe: 400, 406, 409…).
function problemOf({ status }: HttpErrorResponse): ApiProblem | null {
  if (status === 0) {
    return 'offline';
  }
  if (status >= 500) {
    return 'server';
  }
  if (status === 403) {
    return 'forbidden';
  }
  if (status === 401) {
    return 'session-expired';
  }
  return null;
}

// O lugar único por onde passa toda resposta do servidor de dados (US11, CA15 e CA16;
// architecture.md §2.1). Ele avisa a causa ao `ApiStatusService`, e a casca a mostra numa faixa:
// - sem resposta (status 0), 500 ou mais, 403 e 401 acendem a faixa com a causa de cada um;
// - o sucesso e o outro 4xx apagam a faixa acesa: o servidor respondeu;
// - o 401 (token inválido ou vencido) também encerra a sessão, e só isso. Quem leva a pessoa para
//   `/entrar` é a casca, que reage ao fim da sessão (architecture.md §4): uma segunda navegação
//   daqui disputaria com a dela.
// Ele devolve o mesmo erro, sem engolir nem trocar: os Services continuam com o `catchError` deles,
// e as telas continuam recebendo `failed`, com a frase delas. As outras requisições, como a consulta
// do CEP ao ViaCEP, passam como vieram: a falha do CEP é de um campo só, e o formulário já avisa.
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const apiStatus = inject(ApiStatusService);
  const auth = inject(AuthService);
  if (!isApiRequest(request.url)) {
    return next(request);
  }
  return next(request).pipe(
    tap((event) => {
      if (event.type === HttpEventType.Response) {
        apiStatus.clear();
      }
    }),
    catchError((error: HttpErrorResponse) => {
      const problem = problemOf(error);
      if (problem === null) {
        apiStatus.clear();
      } else {
        apiStatus.report(problem);
      }
      if (problem === 'session-expired') {
        auth.signOut();
      }
      return throwError(() => error);
    }),
  );
};
