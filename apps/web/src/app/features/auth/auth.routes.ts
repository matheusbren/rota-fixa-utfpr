import { Routes } from '@angular/router';
import { guestGuard } from '../../core/auth/auth.guards';
import { SignIn } from './sign-in/sign-in';
import { SignUp } from './sign-up/sign-up';

// Quem já entrou não tem o que fazer aqui: o `guestGuard` o leva à tela de quem entrou, o
// `SIGNED_IN_HOME` (US02, CA11).
export const authRoutes: Routes = [
  { path: 'entrar', component: SignIn, canActivate: [guestGuard] },
  { path: 'criar-conta', component: SignUp, canActivate: [guestGuard] },
];
