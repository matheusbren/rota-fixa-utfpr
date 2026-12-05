import { HttpErrorResponse, HttpEventType, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, tap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ApiProblem, ApiStatusService } from './api-status.service';
import { ConnectivityService } from './connectivity.service';
import { isApiRequest } from './is-api-request';

// A causa de uma resposta de erro do servidor de dados, ou `null` quando ela é assunto da tela (o
// outro 4xx, como a rota que não existe: 400, 406, 409…).
// A falta de rede chega de dois jeitos. Sem service worker (no `ng serve` e nos testes), o pedido
// que não sai falha sem resposta: status 0. No build de produção, o service worker do Angular
// atende todo pedido da página e, quando o dele não sai, responde 504 "Gateway Timeout" no lugar
// (`safeFetch`, no `ngsw-worker.js`). Por isso o 504 com o navegador sem conexão (`online` falso)
// também é `offline`, a causa que a casca esconde atrás do aviso de sem internet: fica um aviso só
// (US20, CA8). Com conexão, o 504 é do servidor, como os outros 5xx.
function problemOf({ status }: HttpErrorResponse, online: boolean): ApiProblem | null {
  if (status === 0 || (status === 504 && !online)) {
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
// - sem resposta (status 0), 500 ou mais, 403 e 401 acendem a faixa com a causa de cada um (o 504
//   sem conexão conta como falta de rede: veja o `problemOf`);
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
  const connectivity = inject(ConnectivityService);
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
      const problem = problemOf(error, connectivity.online());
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
