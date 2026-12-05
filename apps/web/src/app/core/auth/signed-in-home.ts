// A tela aonde chega quem entrou: "Minhas rotas", enquanto a agenda da US08 não existe (spec da
// US02, "Fora de escopo"). Muda para a agenda com a US08, que ainda não tem Issue. Fica num lugar
// só para a raiz do app, o `guestGuard` e a tela de entrar (pelo `safeReturnUrl`) não levarem
// a telas diferentes.
export const SIGNED_IN_HOME = '/minhas-rotas';
