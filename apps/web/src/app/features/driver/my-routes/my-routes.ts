import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { FixedRoutesService } from '../../../core/data/fixed-routes.service';
import { ConnectivityService } from '../../../core/http/connectivity.service';
import { WeekdaysPipe } from '../../../shared/pipes/weekdays.pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { OFFLINE_ACTION_HINT } from '../../../shared/ui/offline-banner/offline-banner';
import { RouteCard } from './route-card/route-card';

// O texto de cada aviso que a tela de editar pede ao voltar para cá, pelo valor do `?aviso` da URL:
// depois de salvar a edição (US11, CA6), de encerrar a rota (CA9) e de excluí-la (CA10). É um
// `Map`, e não um objeto: o valor vem da URL, e num objeto um nome como `constructor` acharia o que
// todo objeto do JavaScript já tem.
const NOTICES = new Map([
  ['rota-salva', 'Alterações salvas'],
  ['rota-encerrada', 'Rota encerrada'],
  ['rota-excluida', 'Rota excluída'],
]);

@Component({
  selector: 'app-my-routes',
  imports: [RouterLink, Banner, RouteCard, WeekdaysPipe],
  templateUrl: './my-routes.html',
  host: { class: 'mx-auto flex w-full max-w-md flex-col gap-6' },
})
export class MyRoutes {
  // O `?aviso` da URL, que só a tela de editar põe, ao voltar para cá depois de salvar, de encerrar
  // ou de excluir a rota (US11, CA6, CA9 e CA10). Chega pelo roteador, que liga o input pelo nome
  // do parâmetro (`withComponentInputBinding()`), como o `?publicada` da tela da rota: por isso o
  // nome é o da URL, em português (architecture.md §4).
  readonly aviso = input<string>();

  // O aviso a mostrar. O texto nunca vem da URL: um valor que a tela não conhece não mostra nada.
  protected readonly notice = computed(() => NOTICES.get(this.aviso() ?? ''));

  private readonly auth = inject(AuthService);
  private readonly fixedRoutes = inject(FixedRoutesService);
  private readonly router = inject(Router);

  // Cada toque em "Tentar de novo" soma uma tentativa: um contador, e não um booleano, para cada
  // toque virar uma nova busca (CA16).
  private readonly attempts = signal(0);

  // A busca sai quando a tela abre, quando a pessoa da sessão muda e a cada nova tentativa; a busca
  // nova cancela a anterior (`switchMap`). Toda busca começa sem resultado, o que a tela mostra
  // como "Carregando as suas rotas…", e o Service já devolve a falha como resultado: o signal
  // nunca guarda um erro (architecture.md §2.1). Sem ninguém na sessão, nenhuma busca sai sem dono.
  protected readonly routesLookup = toSignal(
    toObservable(
      computed(() => ({ driverId: this.auth.currentUserId(), attempt: this.attempts() })),
    ).pipe(
      switchMap(({ driverId }) =>
        driverId === null
          ? of(undefined)
          : this.fixedRoutes.lookupActiveByDriver(driverId).pipe(startWith(undefined)),
      ),
    ),
  );

  // Sem internet, "Tentar de novo" fica desligado, com a frase que diz por quê, e volta sozinho com
  // a conexão (US20, CA6 e CA7).
  protected readonly online = inject(ConnectivityService).online;
  protected readonly offlineActionHint = OFFLINE_ACTION_HINT;

  protected retry(): void {
    this.attempts.update((count) => count + 1);
  }

  // O toque no cartão abre a tela da rota (CA16).
  protected openRoute(routeId: string): void {
    this.router.navigate(['/rotas', routeId]);
  }
}
