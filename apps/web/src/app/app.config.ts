import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localePt from '@angular/common/locales/pt';
import {
  ApplicationConfig,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
  isDevMode,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { provideServiceWorker } from '@angular/service-worker';
import { authInterceptor } from './core/http/auth.interceptor';
import { errorInterceptor } from './core/http/error.interceptor';

// Datas, horas e plurais em português do Brasil, com os dados de idioma do próprio Angular
// (architecture.md §2).
registerLocaleData(localePt);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // O parâmetro da URL chega à tela como `input()` com o mesmo nome, sem `ActivatedRoute`
    // (architecture.md §4).
    provideRouter(routes, withComponentInputBinding()),
    // O token de quem entrou vai em cada requisição ao servidor de dados, e a causa de cada falha
    // dele acende a faixa da casca (architecture.md §2.1). A ordem da lista é a da ida; na volta, a
    // resposta passa primeiro pelo `errorInterceptor`.
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
