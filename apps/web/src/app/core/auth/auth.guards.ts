import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { SIGNED_IN_HOME } from './signed-in-home';

// Os guards são conforto de navegação, não segurança: quem protege os dados é o servidor
// (architecture.md §4). Os dois esperam a sessão guardada no navegador ser lida antes de decidir,
// para quem já entrou não ser mandado para `/entrar` ao recarregar a página (US02, CA7). O
// `inject()` vem antes do `await`: depois dele, a função já saiu do contexto de injeção.

// Sem sessão, leva para `/entrar` com o caminho da tela pedida (`voltar`), para a pessoa chegar
// nela depois de entrar (US02, CA9).
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenReady();
  return (
    auth.signedIn() || router.createUrlTree(['/entrar'], { queryParams: { voltar: state.url } })
  );
};

// Com sessão, `/entrar` e `/criar-conta` levam à tela de quem entrou, hoje "Minhas rotas" (US02,
// CA11).
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenReady();
  return auth.signedIn() ? router.parseUrl(SIGNED_IN_HOME) : true;
};
