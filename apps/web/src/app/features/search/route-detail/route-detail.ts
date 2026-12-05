import { DatePipe, I18nPluralPipe } from '@angular/common';
import {
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationCancellationCode,
  NavigationEnd,
  NavigationError,
  Router,
} from '@angular/router';
import { filter } from 'rxjs';
import { ConnectivityService } from '../../../core/http/connectivity.service';
import { WeekdaysPipe } from '../../../shared/pipes/weekdays.pipe';
import { Banner } from '../../../shared/ui/banner/banner';
import { OFFLINE_ACTION_HINT } from '../../../shared/ui/offline-banner/offline-banner';
import { SegmentedControl } from '../../../shared/ui/segmented-control/segmented-control';
import type { SegmentedOption } from '../../../shared/ui/segmented-control/segmented-control';
import type { RouteDetailLookup } from './route-detail.resolver';
import { tripsThisWeek, upcomingTrips } from './upcoming-trips';

// As viagens de uma rota vão até 4 semanas à frente, a contar de hoje (RN18).
const UPCOMING_WEEKS = 4;

// O recorte das próximas viagens que a pessoa escolhe ver (CA15).
type TripsPeriod = 'this-week' | 'four-weeks';

@Component({
  selector: 'app-route-detail',
  imports: [DatePipe, I18nPluralPipe, WeekdaysPipe, Banner, SegmentedControl],
  templateUrl: './route-detail.html',
  host: { class: 'mx-auto flex w-full max-w-md flex-col gap-6' },
})
export class RouteDetail {
  // O `:routeId` da URL, entregue pelo roteador (`withComponentInputBinding()`, architecture.md §4).
  readonly routeId = input.required<string>();

  // O resultado da busca da rota, que o `routeDetailResolver` faz antes de a tela abrir e o
  // roteador entrega pelo nome da chave do `resolve` (architecture.md §4; US11, CA17): a rota
  // achada, com o campus dela, ou a falha. A rota que não existe não chega aqui: o resolver abre a
  // página não encontrada. O dado do `resolve` ganha do parâmetro da URL, então um `?lookup=` não
  // muda nada.
  readonly lookup = input.required<RouteDetailLookup>();

  // O `?publicada` da URL, que só o envio da rota põe (CA9); sem ele, nenhum aviso. Também chega
  // pelo roteador, que liga o input pelo nome do parâmetro, e o lint não deixa dar outro nome ao
  // input (`alias`): por isso o nome é o da URL que a pessoa vê, em português (architecture.md §2).
  readonly publicada = input(false, { transform: booleanAttribute });

  private readonly router = inject(Router);

  // A última navegação que terminou: a que chegou ao fim, a que foi cancelada ou a que deu erro. A
  // cancelada porque o resolver mandou para a página não encontrada não conta: outra navegação
  // começa no lugar dela, e esta tela sai.
  private readonly settledNavigation = toSignal(
    this.router.events.pipe(
      filter(
        (event) =>
          event instanceof NavigationEnd ||
          event instanceof NavigationError ||
          (event instanceof NavigationCancel && event.code !== NavigationCancellationCode.Redirect),
      ),
    ),
  );

  // A nova busca em andamento: vale do toque em "Tentar de novo" até a navegação que ele começou
  // terminar. Enquanto vale, o aviso da falha sai da tela, e o botão mostra "Buscando…" e fica
  // bloqueado (CA14 da US04; architecture.md §2.1, "carregando, depois sucesso ou erro"). Se a nova
  // busca também falha, o aviso volta como um elemento novo, e o leitor de tela o anuncia de novo.
  // O que desliga é o fim da navegação, e não a troca do `lookup`: duas falhas seguidas chegam como
  // o mesmo objeto, e o `lookup` não mudaria.
  protected readonly retrying = linkedSignal({
    source: this.settledNavigation,
    computation: () => false,
  });

  // Sem internet, "Tentar de novo" fica desligado, com a frase que diz por quê, e volta sozinho com
  // a conexão. A nova busca em andamento continua bloqueando o botão por conta própria (US20, CA6 e
  // CA7).
  protected readonly online = inject(ConnectivityService).online;
  protected readonly offlineActionHint = OFFLINE_ACTION_HINT;

  // "1 vaga" no singular e "3 vagas" no plural (CA13).
  protected readonly seatsLabels = { '=1': '1 vaga', other: '# vagas' };

  // As opções do seletor das próximas viagens, na ordem da tela (CA15).
  protected readonly periods: readonly SegmentedOption<TripsPeriod>[] = [
    { value: 'this-week', label: 'Esta semana' },
    { value: 'four-weeks', label: '4 semanas' },
  ];

  // A tela abre mostrando só esta semana; o `segmented-control` troca o recorte (CA15).
  protected readonly period = signal<TripsPeriod>('this-week');

  // As viagens são calculadas, e não buscadas: saem dos dias e do horário da rota (spec, "Assume
  // que"). O "agora" é lido de novo a cada troca de recorte, para a viagem que passou com a tela
  // aberta sair da lista.
  // TODO #6: as viagens passam a ser gravadas em `trips` quando a assinatura existir. Nessa hora,
  // a geração (`upcomingTrips`) sobe para `core/`, porque o `core/` não importa de `features/`
  // (architecture.md §3).
  protected readonly trips = computed(() => {
    const lookup = this.lookup();
    if (lookup.status !== 'found') {
      return [];
    }
    const now = new Date();
    const trips = upcomingTrips(lookup.route, now, UPCOMING_WEEKS);
    return this.period() === 'this-week' ? tripsThisWeek(trips, now) : trips;
  });

  // "sex., 27/11 às 07:30", pelo `DatePipe` em pt-BR (app.config.ts).
  protected readonly tripFormat = "EEE, dd/MM 'às' HH:mm";

  // "Tentar de novo" refaz a navegação para o endereço desta rota, com o que já estava na URL (o
  // `publicada`), e quem busca outra vez é o resolver (US11, CA17). O roteador ignora a navegação
  // para o endereço em que já está: o `onSameUrlNavigation: 'reload'` pede que esta seja feita, e
  // o `runGuardsAndResolvers: 'always'` da rota (search.routes.ts) faz o resolver rodar de novo. A
  // tela é a mesma: o roteador só troca o `lookup`. Se a rota não existir mais, o resolver abre a
  // página não encontrada.
  protected retry(): void {
    this.retrying.set(true);
    this.router.navigate(['/rotas', this.routeId()], {
      queryParamsHandling: 'preserve',
      onSameUrlNavigation: 'reload',
    });
  }
}
