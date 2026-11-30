import { Routes } from '@angular/router';
import { SignIn } from './sign-in/sign-in';
import { SignUp } from './sign-up/sign-up';

export const authRoutes: Routes = [
  { path: 'entrar', component: SignIn },
  { path: 'criar-conta', component: SignUp },
];
