import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { SIGNED_IN_HOME } from './signed-in-home';

// Os guards são conforto de navegação, não segurança: quem protege os dados é o servidor
// (architecture.md §4). Os dois esperam dar para decidir pela sessão (`whenSessionSettled`):
// - a sessão guardada no navegador foi lida, para quem já entrou não ser mandado para `/entrar` ao
//   recarregar a página (US02, CA7);
// - ou um pedido do SDK não saiu com o navegador sem conexão, antes de a sessão ser lida. É quem já
//   entrou e abre o app sem internet com o token vencido: o SDK insiste em renovar o token por
//   cerca de 25 s, e enquanto um guard espera o roteador não monta nem a casca. Em vez da tela em
//   branco, o guard decide sem sessão, e a pessoa vê "Entrar" com o aviso de sem internet (US20,
//   CA9). A sessão guardada não é apagada: ela volta a valer quando o SDK a anuncia.
// O `inject()` vem antes do `await`: depois dele, a função já saiu do contexto de injeção.

// Sem sessão, leva para `/entrar` com o caminho da tela pedida (`voltar`), para a pessoa chegar
// nela depois de entrar (US02, CA9).
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenSessionSettled();
  return (
    auth.signedIn() || router.createUrlTree(['/entrar'], { queryParams: { voltar: state.url } })
  );
};

// Com sessão, `/entrar` e `/criar-conta` levam à tela de quem entrou, o `SIGNED_IN_HOME` (US02,
// CA11).
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenSessionSettled();
  return auth.signedIn() ? router.parseUrl(SIGNED_IN_HOME) : true;
};
