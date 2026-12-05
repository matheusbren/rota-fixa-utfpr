import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Campus } from '../models/campus';
import { FixedRoute, FixedRouteDirection, FixedRouteStatus } from '../models/fixed-route';
import { CampusesService } from './campuses.service';
import { findConflict } from './find-conflict';

// O que a busca de uma rota devolve: a rota achada, com o campus dela; `not-found` quando ela não
// existe (ou quando a regra por linha do banco, a RLS, a esconde de quem não é o dono); ou
// `failed` quando a busca falha (CA13 e CA14). A tela não recebe o erro técnico
// (architecture.md §2.1).
export type FixedRouteLookup =
  | { status: 'found'; route: FixedRoute; campus: Campus }
  | { status: 'not-found' }
  | { status: 'failed' };

const FAILED: FixedRouteLookup = { status: 'failed' };

// Uma rota com o campus dela: a rota só guarda o id do campus, e a tela mostra o nome.
export interface FixedRouteWithCampus {
  route: FixedRoute;
  campus: Campus;
}

// O que a busca de "Minhas rotas" devolve: as rotas ativas do motorista, cada uma com o campus
// dela, na ordem do servidor; ou `failed` quando a busca falha (CA16). A tela não recebe o erro
// técnico (architecture.md §2.1).
export type ActiveFixedRoutesLookup =
  { status: 'found'; routes: FixedRouteWithCampus[] } | { status: 'failed' };

// A rota que a pessoa quer publicar: o que ela informou no formulário, mais o motorista. O Service
// não sabe de onde vem o id do motorista: quem chama o entrega.
export type NewFixedRoute = Pick<
  FixedRoute,
  | 'driverId'
  | 'campusId'
  | 'direction'
  | 'neighborhood'
  | 'meetingPoint'
  | 'weekdays'
  | 'departureTime'
  | 'seats'
>;

// A rota gravada, com o id que o servidor inventou (CA9).
export interface PublishedFixedRoute {
  status: 'published';
  route: FixedRoute;
}

// A rota ativa do mesmo motorista que coincide com a nova, que por isso não foi gravada. A tela
// mostra os dados dela, para a pessoa decidir qual rota manter (CA12).
export interface ConflictingFixedRoute {
  status: 'conflict';
  route: FixedRoute;
}

// O que a publicação devolve, como o `signUp` da US01: um resultado só, que a tela lê, e nunca o
// erro técnico (architecture.md §2.1). A rota publicada; a rota que conflita com a nova (CA12); ou
// `failed` quando a conferência ou a gravação falha, sem conexão ou com erro do servidor (CA11).
export type FixedRoutePublication =
  PublishedFixedRoute | ConflictingFixedRoute | { status: 'failed' };

// A rota gravada com os dados novos (US11, CA6).
export interface SavedFixedRoute {
  status: 'saved';
  route: FixedRoute;
}

// O que a edição devolve, como a publicação: um resultado só, que a tela lê, e nunca o erro
// técnico (architecture.md §2.1). A rota salva; a outra rota ativa do motorista que conflita com
// ela (US11, CA7); ou `failed` quando a conferência ou a gravação falha, sem conexão ou com erro do
// servidor (CA8).
export type FixedRouteUpdate = SavedFixedRoute | ConflictingFixedRoute | { status: 'failed' };

// O que encerrar a rota devolve, como a edição: um resultado só, que a tela lê, e nunca o erro
// técnico (architecture.md §2.1). Ele traz só o estado, sem a rota, porque a tela só precisa saber
// o que aconteceu: `closed` quando a rota foi encerrada (US11, CA9); `not-found` quando o
// encerramento não atinge nenhuma linha, porque a rota não existe mais, já foi encerrada ou é de
// outra conta; ou `failed` quando a gravação falha, sem conexão ou com erro do servidor (CA11).
export type FixedRouteClosing =
  { status: 'closed' } | { status: 'not-found' } | { status: 'failed' };

// O que excluir a rota devolve, também só o estado: `removed` quando a rota foi excluída (US11,
// CA10); `not-found` quando a exclusão não atinge nenhuma linha, porque a rota já foi excluída ou é
// de outra conta; ou `failed` quando a gravação falha (CA11).
export type FixedRouteRemoval =
  { status: 'removed' } | { status: 'not-found' } | { status: 'failed' };

// A linha da tabela `fixed_routes`, como a API do Supabase (PostgREST) a devolve: as colunas em
// snake_case (architecture.md §5.1). No app, só este arquivo conhece este formato: as telas recebem
// o modelo. O apoio dos testes (`testing/fixed-routes-requests.ts`) repete as 13 colunas de
// propósito, porque lá o teste faz o papel do servidor.
interface FixedRouteRow {
  id: string;
  driver_id: string;
  campus_id: string;
  direction: FixedRouteDirection;
  neighborhood: string;
  meeting_point: string;
  weekdays: number[];
  // A coluna é `time`: o Postgres devolve a hora com os segundos, como "07:30:00".
  departure_time: string;
  seats: number;
  suggested_fare_cents: number | null;
  status: FixedRouteStatus;
  closed_at: string | null;
  created_at: string;
}

// As colunas que a publicação manda. O resto é o banco que preenche: o `id`, o `status` (ativa), o
// `closed_at` (vazio), o `created_at` (o instante da gravação) e o rateio, vazio (RN16).
type NewFixedRouteRow = Pick<
  FixedRouteRow,
  | 'driver_id'
  | 'campus_id'
  | 'direction'
  | 'neighborhood'
  | 'meeting_point'
  | 'weekdays'
  | 'departure_time'
  | 'seats'
>;

// O pedido de um registro só: com este `Accept`, o PostgREST devolve um objeto, em vez de uma
// lista com um item.
const SINGLE_OBJECT = 'application/vnd.pgrst.object+json';

// Os dois códigos de erro que, na busca pelo id, querem dizer "não achei". `PGRST116` (resposta
// 406): nenhuma linha atendeu ao pedido de um registro só, porque a rota não existe ou porque a
// RLS a escondeu. `22P02` (resposta 400): o id da URL não é um UUID, e o Postgres nem o procura.
const NOT_FOUND_CODES = ['PGRST116', '22P02'];

// O código do erro, que o PostgREST manda no corpo da resposta (`{ code, message, … }`). Sem
// resposta (sem conexão) ou com um corpo que não é o dele, não há código.
function errorCodeOf(error: unknown): string | undefined {
  if (!(error instanceof HttpErrorResponse)) {
    return undefined;
  }
  const body: unknown = error.error;
  return typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    typeof body.code === 'string'
    ? body.code
    : undefined;
}

// Mapeador (architecture.md §2.1): a linha da tabela vira o modelo, em camelCase. A hora de saída
// perde os segundos ("07:30:00" vira "07:30"), porque as telas a mostram como ela chega.
function toFixedRoute(row: FixedRouteRow): FixedRoute {
  return {
    id: row.id,
    driverId: row.driver_id,
    campusId: row.campus_id,
    direction: row.direction,
    neighborhood: row.neighborhood,
    meetingPoint: row.meeting_point,
    weekdays: row.weekdays,
    departureTime: row.departure_time.slice(0, 5),
    seats: row.seats,
    suggestedFareCents: row.suggested_fare_cents,
    status: row.status,
    closedAt: row.closed_at,
    createdAt: row.created_at,
  };
}

// O caminho de volta do mapeador, na publicação: a rota nova vira as colunas que a publicação
// manda. Só os campos da rota vão: o que mais vier junto fica de fora. Os espaços das pontas do
// bairro e do ponto de encontro não contam (CA3 e CA4) e não são gravados: a regra mora aqui, por
// onde a publicação e a edição passam.
function toNewFixedRouteRow(route: NewFixedRoute): NewFixedRouteRow {
  return {
    driver_id: route.driverId,
    campus_id: route.campusId,
    direction: route.direction,
    neighborhood: route.neighborhood.trim(),
    meeting_point: route.meetingPoint.trim(),
    weekdays: route.weekdays,
    departure_time: route.departureTime,
    seats: route.seats,
  };
}

// O caminho de volta do mapeador, na edição: a rota inteira vira a linha inteira, com as 13
// colunas, porque o `PUT` troca a linha toda, e o PostgREST o recusa se faltar alguma. Os campos
// que a publicação também manda saem do `toNewFixedRouteRow`, com a mesma regra dos espaços.
function toFixedRouteRow(route: FixedRoute): FixedRouteRow {
  return {
    id: route.id,
    ...toNewFixedRouteRow(route),
    suggested_fare_cents: route.suggestedFareCents,
    status: route.status,
    closed_at: route.closedAt,
    created_at: route.createdAt,
  };
}

// A rota com o campus dela. O campus que não está na lista é dado quebrado, que a chave
// estrangeira da tabela impede (architecture.md §5.2): para a tela, a busca falhou.
function toFoundLookup(route: FixedRoute, campuses: Campus[]): FixedRouteLookup {
  const campus = campuses.find(({ id }) => id === route.campusId);
  return campus ? { status: 'found', route, campus } : FAILED;
}

// Cada rota com o campus dela. Como no `findById`, um campus que não está na lista é dado
// quebrado: para a tela, a busca inteira falhou.
function toActiveRoutesLookup(routes: FixedRoute[], campuses: Campus[]): ActiveFixedRoutesLookup {
  const found: FixedRouteWithCampus[] = [];
  for (const route of routes) {
    const campus = campuses.find(({ id }) => id === route.campusId);
    if (!campus) {
      return { status: 'failed' };
    }
    found.push({ route, campus });
  }
  return { status: 'found', routes: found };
}

@Service()
export class FixedRoutesService {
  private readonly http = inject(HttpClient);
  private readonly campuses = inject(CampusesService);
  private readonly url = `${environment.apiUrl}/fixed_routes`;

  // A rota pelo id da URL, com o campus dela, porque a tela mostra o nome do campus, e a rota só
  // guarda o id. São duas buscas; juntar as duas numa consulta só fica para depois, e a tela não
  // muda. O filtro vai na URL, com o operador antes do valor (`id=eq.<id>`), e o `Accept` pede um
  // registro só. O PostgREST não responde 404 para a rota que não existe: o "não achei" vem pelo
  // código do erro (`NOT_FOUND_CODES`) e é `not-found`; qualquer outra falha, da rota ou do
  // campus, é `failed` (CA14).
  findById(id: string): Observable<FixedRouteLookup> {
    return this.http
      .get<FixedRouteRow>(this.url, {
        params: { id: `eq.${id}`, select: '*' },
        headers: { Accept: SINGLE_OBJECT },
      })
      .pipe(
        switchMap((row) =>
          this.campuses.list().pipe(
            map((campuses) => toFoundLookup(toFixedRoute(row), campuses)),
            catchError(() => of(FAILED)),
          ),
        ),
        catchError((error: unknown) =>
          of<FixedRouteLookup>(
            NOT_FOUND_CODES.includes(errorCodeOf(error) ?? '') ? { status: 'not-found' } : FAILED,
          ),
        ),
      );
  }

  // As rotas ativas do motorista que quem chama entrega. Quem filtra é o servidor, pelo nome da
  // coluna na consulta (`driver_id=eq.<conta>`, `status=eq.active`). A ordem é pedida, porque o
  // Postgres não garante nenhuma: a rota mais antiga vem primeiro.
  findActiveByDriver(driverId: string): Observable<FixedRoute[]> {
    return this.http
      .get<FixedRouteRow[]>(this.url, {
        params: {
          driver_id: `eq.${driverId}`,
          status: 'eq.active',
          select: '*',
          order: 'created_at.asc',
        },
      })
      .pipe(map((rows) => rows.map(toFixedRoute)));
  }

  // As rotas ativas do motorista para "Minhas rotas", cada uma com o campus dela, porque o cartão
  // mostra o nome do campus, e a rota só guarda o id. São duas buscas; juntar as duas numa
  // consulta só fica para depois, e a tela não muda. A falha de qualquer uma das duas é `failed`
  // (CA16): o `errorInterceptor` avisa a causa, na faixa da casca, e devolve o mesmo erro; é aqui
  // que a falha continua virando o resultado que a tela espera (architecture.md §2.1), e o
  // Observable nunca termina em erro.
  lookupActiveByDriver(driverId: string): Observable<ActiveFixedRoutesLookup> {
    return this.findActiveByDriver(driverId).pipe(
      switchMap((routes) =>
        this.campuses.list().pipe(map((campuses) => toActiveRoutesLookup(routes, campuses))),
      ),
      catchError(() => of<ActiveFixedRoutesLookup>({ status: 'failed' })),
    );
  }

  // Grava a rota. O app manda só o que a pessoa informou e o motorista; o banco inventa o id e
  // preenche o resto: a rota nasce ativa, sem rateio (RN16) e sem encerramento, com o instante da
  // gravação (architecture.md §5.1). O `Prefer` pede a linha gravada de volta (sem ele, a resposta
  // vem vazia, e o app ficaria sem o id da rota nova), e o `Accept`, um registro só.
  // Os espaços das pontas do bairro e do ponto de encontro não são gravados: quem os tira é o
  // mapeador (`toNewFixedRouteRow`). Só os campos da rota são gravados: o CEP, que só ajuda a achar
  // o bairro, não (CA8).
  // Antes de gravar, confere as rotas ativas do motorista: a que coincide com uma delas não é
  // gravada, e o resultado é a rota que conflita (CA12).
  // Sem conexão ou com erro do servidor, na conferência ou na gravação, o resultado é `failed`
  // (CA11): sem as rotas ativas não há como conferir, então nada é gravado. O `errorInterceptor`
  // avisa a causa, na faixa da casca, e devolve o mesmo erro; é aqui que a falha continua virando o
  // resultado que a tela espera (architecture.md §2.1).
  // TODO #20: o conflito ainda é conferido aqui, sobre as rotas ativas lidas da tabela
  // `fixed_routes`; a conferência vai para o banco, e a tela não muda (architecture.md §2.1).
  publish(route: NewFixedRoute): Observable<FixedRoutePublication> {
    const row = toNewFixedRouteRow(route);
    return this.findActiveByDriver(route.driverId).pipe(
      switchMap((activeRoutes) => {
        const conflict = findConflict(route, activeRoutes);
        if (conflict) {
          return of<FixedRoutePublication>({ status: 'conflict', route: conflict });
        }
        return this.http
          .post<FixedRouteRow>(this.url, row, {
            headers: { Prefer: 'return=representation', Accept: SINGLE_OBJECT },
          })
          .pipe(
            map((created): FixedRoutePublication => ({
              status: 'published',
              route: toFixedRoute(created),
            })),
          );
      }),
      catchError(() => of<FixedRoutePublication>({ status: 'failed' })),
    );
  }

  // Grava a rota editada, com `PUT`, que troca a linha inteira (US11, CA6). O PostgREST só aceita o
  // `PUT` com três regras: o filtro é só a chave (`id=eq.<id>`), o corpo traz as 13 colunas, e o
  // `id` do corpo é o mesmo da URL. Quem chama entrega a rota inteira: os campos do formulário com
  // os valores novos, e o resto (id, motorista, rateio, estado, encerramento e criação) como veio
  // do banco. Os espaços das pontas do bairro e do ponto de encontro não são gravados, como na
  // publicação: o mapeador é o mesmo. O `Prefer` pede a linha gravada de volta, que vem numa lista
  // com um item; sem a linha não há rota salva para entregar, e o resultado é `failed`.
  // Antes de gravar, confere as outras rotas ativas do motorista: a própria rota editada não
  // conta, senão ninguém a salvaria sem mudar o dia ou o horário (CA7). A que coincide com outra
  // não é gravada, e o resultado é a rota que conflita.
  // Sem conexão ou com erro do servidor, na conferência ou na gravação, o resultado é `failed`
  // (CA8), como na publicação: o `errorInterceptor` avisa a causa, e é aqui que a falha vira o
  // resultado que a tela espera (architecture.md §2.1).
  // O `PUT` grava de novo a rota que foi excluída em outra aba: risco aceito (spec da US11, "Fora
  // de escopo"). A conferência do conflito é a mesma da publicação, com a mesma dívida anotada lá
  // (Issue #20).
  update(route: FixedRoute): Observable<FixedRouteUpdate> {
    const row = toFixedRouteRow(route);
    return this.findActiveByDriver(route.driverId).pipe(
      switchMap((activeRoutes) => {
        const otherRoutes = activeRoutes.filter(({ id }) => id !== route.id);
        const conflict = findConflict(route, otherRoutes);
        if (conflict) {
          return of<FixedRouteUpdate>({ status: 'conflict', route: conflict });
        }
        return this.http
          .put<FixedRouteRow[]>(this.url, row, {
            params: { id: `eq.${route.id}` },
            headers: { Prefer: 'return=representation' },
          })
          .pipe(
            map(([saved]): FixedRouteUpdate =>
              saved ? { status: 'saved', route: toFixedRoute(saved) } : { status: 'failed' },
            ),
          );
      }),
      catchError(() => of<FixedRouteUpdate>({ status: 'failed' })),
    );
  }

  // Encerra a rota, com `PATCH`, que muda só as colunas do corpo: o estado e a data do
  // encerramento, que é o instante do toque, em ISO 8601. A linha continua na tabela (US11, CA9;
  // RN12). O filtro vai sempre na URL: sem ele, o `PATCH` pegaria todas as rotas da conta. São dois:
  // o id da rota e `status=eq.active`, para a rota já encerrada não ganhar outra data.
  // O `Prefer` pede as linhas mudadas de volta. Quando nenhuma é atingida (a rota não existe mais,
  // já foi encerrada ou é de outra conta, e a RLS a esconde), o PostgREST responde 200 com a lista
  // vazia, e o resultado é `not-found` (CA11).
  // Sem conexão ou com erro do servidor, o resultado é `failed`: o `errorInterceptor` avisa a
  // causa, e é aqui que a falha vira o resultado que a tela espera (architecture.md §2.1).
  close(id: string): Observable<FixedRouteClosing> {
    const changes: Pick<FixedRouteRow, 'status' | 'closed_at'> = {
      status: 'closed',
      closed_at: new Date().toISOString(),
    };
    return this.http
      .patch<FixedRouteRow[]>(this.url, changes, {
        params: { id: `eq.${id}`, status: 'eq.active' },
        headers: { Prefer: 'return=representation' },
      })
      .pipe(
        map((rows): FixedRouteClosing =>
          rows.length > 0 ? { status: 'closed' } : { status: 'not-found' },
        ),
        catchError(() => of<FixedRouteClosing>({ status: 'failed' })),
      );
  }

  // Exclui a rota, com `DELETE`: a linha some da tabela (US11, CA10). O filtro vai sempre na URL, e
  // é só o id da rota: sem ele, o `DELETE` apagaria todas as rotas da conta. Como no encerramento,
  // o `Prefer` pede as linhas apagadas de volta; a lista vazia (a rota já foi excluída ou é de
  // outra conta) é `not-found`, e a falha é `failed` (CA11).
  remove(id: string): Observable<FixedRouteRemoval> {
    return this.http
      .delete<FixedRouteRow[]>(this.url, {
        params: { id: `eq.${id}` },
        headers: { Prefer: 'return=representation' },
      })
      .pipe(
        map((rows): FixedRouteRemoval =>
          rows.length > 0 ? { status: 'removed' } : { status: 'not-found' },
        ),
        catchError(() => of<FixedRouteRemoval>({ status: 'failed' })),
      );
  }
}
