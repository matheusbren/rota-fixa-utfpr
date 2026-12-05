import {
  Component,
  ElementRef,
  Injector,
  Signal,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, catchError, exhaustMap, filter, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { CampusesService } from '../../../core/data/campuses.service';
import {
  FixedRouteClosing,
  FixedRoutePublication,
  FixedRouteRemoval,
  FixedRouteUpdate,
  FixedRoutesService,
  NewFixedRoute,
} from '../../../core/data/fixed-routes.service';
import { PostalCodeLookup, PostalCodeService } from '../../../core/data/postal-code.service';
import { ConnectivityService } from '../../../core/http/connectivity.service';
import { FixedRoute, FixedRouteDirection } from '../../../core/models/fixed-route';
import { WeekdaysPipe } from '../../../shared/pipes/weekdays.pipe';
import { FormField } from '../../../shared/ui/form-field/form-field';
import { OFFLINE_ACTION_HINT } from '../../../shared/ui/offline-banner/offline-banner';
import { WeekdayPicker } from '../../../shared/ui/weekday-picker/weekday-picker';
import { isPostalCode, postalCode } from '../../../shared/validators/postal-code';
import { trimmedMinLength, trimmedRequired } from '../../../shared/validators/trimmed';
import { weekdaysCount } from '../../../shared/validators/weekdays-count';

// Os campos que já têm regra própria, pelo nome do controle no formulário.
type ValidatedField =
  | 'campusId'
  | 'postalCode'
  | 'neighborhood'
  | 'meetingPoint'
  | 'weekdays'
  | 'departureTime'
  | 'seats';

// Abaixo de 1, acima de 4 ou número quebrado: a mesma frase para as três regras (CA7).
const SEATS_RANGE_MESSAGE = 'Uma rota tem de 1 a 4 vagas';

// O texto de cada erro, por campo e pela chave que o validador devolve: o mesmo erro tem frases
// diferentes em campos diferentes (o "vazio" do Bairro não é o do Ponto de encontro).
const ERROR_MESSAGES: Record<ValidatedField, Record<string, string>> = {
  campusId: {
    required: 'Uma das pontas precisa ser um campus da UTFPR',
  },
  postalCode: {
    postalCode: 'O CEP tem 8 números',
  },
  neighborhood: {
    trimmedRequired: 'Informe o bairro da outra ponta',
    trimmedMinLength: 'O bairro precisa ter pelo menos 3 letras',
  },
  meetingPoint: {
    trimmedRequired: 'Descreva o ponto de encontro',
    trimmedMinLength: 'Descreva o ponto de encontro com pelo menos 5 caracteres',
  },
  weekdays: {
    tooFewWeekdays: 'Escolha pelo menos um dia da semana',
    tooManyWeekdays: 'Uma rota tem no máximo 5 dias',
  },
  departureTime: {
    required: 'Informe o horário de saída',
  },
  seats: {
    required: 'Informe quantas vagas o carro oferece',
    min: SEATS_RANGE_MESSAGE,
    max: SEATS_RANGE_MESSAGE,
    pattern: SEATS_RANGE_MESSAGE,
  },
};

// A busca do CEP na tela: o que o Service devolve, ou a falha da busca, que a tela traduz (CA8).
type PostalCodeLookupState = PostalCodeLookup | { status: 'failed' };

// Os avisos da busca do CEP. Não são erro de validação: não marcam o campo nem desligam o botão,
// porque o CEP é só uma ajuda para preencher o Bairro (CA8).
const POSTAL_CODE_NOTICES: Record<'not-found' | 'failed', string> = {
  'not-found': 'Não achamos este CEP. Digite o bairro.',
  failed: 'Não deu para buscar o CEP agora. Digite o bairro.',
};

// O que o toque no botão envia: a rota nova, para publicar, ou a rota inteira com os dados novos,
// para salvar a edição (US11, CA6).
type Submission =
  { action: 'publish'; route: NewFixedRoute } | { action: 'update'; route: FixedRoute };

// Os textos que mudam com o modo da tela: o título, o botão (parado e durante o envio) e o aviso
// do envio que falhou.
interface ModeTexts {
  title: string;
  submit: string;
  submitting: string;
  failed: string;
}

// A tela de publicar (US04, CA1, CA10 e CA11)...
const PUBLISH_TEXTS: ModeTexts = {
  title: 'Publicar uma rota fixa',
  submit: 'Publicar rota',
  submitting: 'Publicando…',
  failed: 'Não foi possível publicar a rota. Tente de novo.',
};

// ... e a de editar (US11, CA5, CA6 e CA8).
const EDIT_TEXTS: ModeTexts = {
  title: 'Editar rota',
  submit: 'Salvar alterações',
  submitting: 'Salvando…',
  failed: 'Não foi possível salvar as alterações. Tente de novo.',
};

// As duas ações da tela de editar que tiram a rota da lista: encerrar, que a guarda no histórico,
// e excluir, que a apaga de vez (US11, "Encerrar e excluir a rota").
type RouteAction = 'close' | 'remove';

// Os textos da confirmação de cada ação: a pergunta, o botão que confirma (parado e durante o
// envio) e o aviso do envio que falhou.
interface ActionTexts {
  question: string;
  confirm: string;
  confirming: string;
  failed: string;
}

// US11, CA9 (encerrar), CA10 (excluir) e CA11 (o envio em andamento e a falha).
const ACTION_TEXTS: Record<RouteAction, ActionTexts> = {
  close: {
    question: 'Encerrar esta rota? Ela sai da sua lista e fica guardada no histórico.',
    confirm: 'Sim, encerrar',
    confirming: 'Encerrando…',
    failed: 'Não foi possível encerrar a rota. Tente de novo.',
  },
  remove: {
    question: 'Excluir esta rota? Ela é apagada de vez, e não dá para desfazer.',
    confirm: 'Sim, excluir',
    confirming: 'Excluindo…',
    failed: 'Não foi possível excluir a rota. Tente de novo.',
  },
};

// A ação que a pessoa confirmou, com a rota em que ela vale.
interface ConfirmedAction {
  action: RouteAction;
  routeId: string;
}

// O roteador liga o `input()` `route` a tudo o que tiver esse nome: a chave do `resolve`, que
// traz a rota, e também um `?route=` da URL, que traz um texto (ou uma lista de textos, se vier
// repetido). Só o objeto é a rota do resolver: qualquer outro valor é como rota nenhuma.
function toRouteToEdit(value: unknown): FixedRoute | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as FixedRoute)
    : undefined;
}

// A mesma tela publica a rota nova (`/minhas-rotas/nova`) e edita a que já existe
// (`/minhas-rotas/<id>/editar`): os campos e as regras deles são os mesmos (US11, "Editar a rota").
@Component({
  selector: 'app-route-form',
  imports: [ReactiveFormsModule, RouterLink, FormField, WeekdayPicker, WeekdaysPipe],
  templateUrl: './route-form.html',
  host: { class: 'mx-auto flex w-full max-w-md flex-col gap-6' },
})
export class RouteForm {
  // A rota a editar, que o `fixedRouteResolver` busca antes de a tela abrir e o roteador entrega
  // pelo nome da chave do `resolve` (`withComponentInputBinding()`, architecture.md §4). Sem ela, a
  // tela é a de publicar (US11, CA5): por isso o `transform` só deixa passar a rota do resolver, e
  // `/minhas-rotas/nova?route=x` continua sendo a tela de publicar.
  readonly route = input<FixedRoute | undefined, unknown>(undefined, { transform: toRouteToEdit });

  // Os textos do modo em que a tela abriu: editar, quando a rota chega, ou publicar.
  protected readonly texts = computed(() => (this.route() ? EDIT_TEXTS : PUBLISH_TEXTS));

  protected readonly campuses = toSignal(inject(CampusesService).list(), { initialValue: [] });

  private readonly postalCodes = inject(PostalCodeService);

  private readonly auth = inject(AuthService);

  private readonly fixedRoutes = inject(FixedRoutesService);

  private readonly router = inject(Router);

  private readonly formBuilder = inject(FormBuilder).nonNullable;

  // O formulário nasce a cada vez que a tela abre e some quando ela fecha: o que foi digitado não
  // é guardado em lugar nenhum (CA17, spec "Abandono no meio").
  // Os campos obrigatórios começam vazios, então o botão nasce desligado (CA1).
  protected readonly form = this.formBuilder.group({
    campusId: ['', Validators.required],
    direction: this.formBuilder.control<FixedRouteDirection>('to_campus'),
    // Opcional, mas, se preenchido, com o formato de CEP (CA8).
    postalCode: ['', postalCode],
    // Os espaços das pontas não contam (CA3 e CA4).
    neighborhood: ['', [trimmedRequired, trimmedMinLength(3)]],
    meetingPoint: ['', [trimmedRequired, trimmedMinLength(5)]],
    // Os dias marcados, pelo número ISO; nenhum ao abrir (CA5).
    weekdays: this.formBuilder.control<number[]>([], weekdaysCount(1, 5)),
    departureTime: ['', Validators.required],
    // De 1 a 4, e só número inteiro: o padrão recusa o 2,5 (CA7).
    seats: [
      null as number | null,
      [Validators.required, Validators.min(1), Validators.max(4), Validators.pattern(/^\d+$/)],
    ],
  });

  // O limite do Bairro (CA3), que vale também para o bairro que vem do ViaCEP (CA8).
  protected readonly neighborhoodMaxLength = 60;

  // O CEP digitado, como signal: o formulário reativo só o entrega como Observable.
  private readonly postalCodeValue = toSignal(this.form.controls.postalCode.valueChanges, {
    initialValue: this.form.controls.postalCode.value,
  });

  // Só o CEP completo, com os 8 números, é buscado; vazio ou incompleto, não (CA8).
  private readonly postalCodeToLookUp = computed(() => {
    const value = this.postalCodeValue();
    return isPostalCode(value) ? value : undefined;
  });

  // A busca sai assim que o CEP fica completo, sem esperar a pessoa sair do campo. Um CEP novo
  // cancela a busca do anterior (`switchMap`), e o CEP incompleto apaga o resultado da busca.
  // A falha da busca vira `failed` (CA8; architecture.md §2.1, assíncrono ↔ reativo).
  private readonly postalCodeLookup = toSignal(
    toObservable(this.postalCodeToLookUp).pipe(
      switchMap((value) =>
        value === undefined
          ? of(undefined)
          : this.postalCodes
              .lookup(value)
              .pipe(catchError(() => of<PostalCodeLookupState>({ status: 'failed' }))),
      ),
    ),
  );

  // O aviso da busca que não achou o bairro, ligado ao campo CEP (CA8).
  protected readonly postalCodeLookupNotice = computed(() => {
    const lookup = this.postalCodeLookup();
    return lookup && lookup.status !== 'found' ? POSTAL_CODE_NOTICES[lookup.status] : undefined;
  });

  // Cada toque em "Publicar rota" ou em "Salvar alterações" vira um envio; o resultado volta como
  // signal (architecture.md §2.1). O `exhaustMap` não cancela um envio em andamento: cancelar não
  // desfaz a rota já gravada.
  private readonly submission = signal<Submission | undefined>(undefined);

  // Todo envio começa sem resultado, inclusive a nova tentativa depois de `failed` (CA11; US11,
  // CA8) ou de `conflict` (CA12; US11, CA7): assim o `submitting` vale desde o toque, e o aviso
  // anterior some.
  protected readonly submissionResult = toSignal(
    toObservable(this.submission).pipe(
      filter((submission) => submission !== undefined),
      exhaustMap((submission) => this.send(submission).pipe(startWith(undefined))),
    ),
  );

  // Do toque até a tela seguinte abrir, o botão mostra "Publicando…" ou "Salvando…" e fica
  // bloqueado (CA10; US11, CA6). A rota publicada ou salva continua bloqueando: a navegação até a
  // tela seguinte ainda está em andamento, e um toque nesse meio-tempo gravaria de novo. A falha e
  // o conflito liberam o botão para a nova tentativa.
  protected readonly submitting = computed(() => {
    const result = this.submissionResult();
    return (
      this.submission() !== undefined &&
      (result === undefined || result.status === 'published' || result.status === 'saved')
    );
  });

  // A pergunta aberta: a ação que a pessoa tocou e que ainda não confirmou (US11, CA9 e CA10). É
  // uma de cada vez: a pergunta entra no lugar dos dois botões, "Encerrar rota" e "Excluir rota".
  protected readonly askedAction = signal<RouteAction | undefined>(undefined);

  // Os textos da pergunta aberta.
  protected readonly askedTexts = computed(() => {
    const action = this.askedAction();
    return action ? ACTION_TEXTS[action] : undefined;
  });

  // Cada toque em "Sim, encerrar" ou em "Sim, excluir" vira um envio, como o do formulário, e o
  // `exhaustMap` também não cancela o que está em andamento. "Manter a rota" apaga a confirmação, e
  // com ela o resultado: o aviso do envio que falhou some junto com a pergunta (CA11).
  private readonly confirmedAction = signal<ConfirmedAction | undefined>(undefined);

  // Todo envio começa sem resultado, inclusive a nova confirmação depois de `failed`: assim o
  // `acting` vale desde o toque, e o aviso anterior some.
  protected readonly actionResult = toSignal(
    toObservable(this.confirmedAction).pipe(
      exhaustMap((confirmed) =>
        confirmed ? this.perform(confirmed).pipe(startWith(undefined)) : of(undefined),
      ),
    ),
  );

  // Do toque na confirmação até "Minhas rotas" abrir, o botão mostra "Encerrando…" ou "Excluindo…"
  // e fica bloqueado (CA11). A rota encerrada ou excluída continua bloqueando: a navegação ainda
  // está em andamento. A falha libera o botão para a nova confirmação.
  protected readonly acting = computed(() => {
    const result = this.actionResult();
    return (
      this.confirmedAction() !== undefined &&
      (result === undefined || result.status === 'closed' || result.status === 'removed')
    );
  });

  // Uma gravação de cada vez. Enquanto a edição é salva ou a rota é encerrada ou excluída, nenhum
  // outro botão da tela que grava responde: duas gravações disputariam a mesma linha, e o `PUT` da
  // edição, que leva o estado lido quando a tela abriu, reabriria a rota recém-encerrada. "Manter a
  // rota" também espera, porque desistir não desfaz o que já foi enviado.
  protected readonly busy = computed(() => this.submitting() || this.acting());

  // O servidor não achou a rota a encerrar ou a excluir: ela já tinha sido encerrada ou excluída em
  // outra aba (US11, CA11). A tela já sabe que a rota não existe, então "Salvar alterações" fica
  // desligado: salvar ali gravaria de novo a rota excluída, ou reabriria a encerrada.
  protected readonly routeGone = computed(() => this.actionResult()?.status === 'not-found');

  // Sem internet, os botões que gravam ficam desligados, cada um com a frase que diz por quê, e os
  // campos continuam como a pessoa os deixou (US20, CA5). A conexão volta, e cada botão volta ao
  // estado que teria com internet (US20, CA7).
  protected readonly online = inject(ConnectivityService).online;
  protected readonly offlineActionHint = OFFLINE_ACTION_HINT;

  private readonly injector = inject(Injector);

  // Os elementos que recebem o foco quando o botão tocado sai da tela: a pergunta, quando ela
  // entra no lugar dos dois botões; cada um deles, quando a pergunta fecha; e o link "Minhas
  // rotas", quando o aviso de que a rota não foi achada entra no lugar da pergunta. O botão de
  // confirmar recebe o foco de volta quando o envio falha.
  private readonly confirmationQuestion =
    viewChild<ElementRef<HTMLElement>>('confirmationQuestion');
  private readonly closeTrigger = viewChild<ElementRef<HTMLElement>>('closeTrigger');
  private readonly removeTrigger = viewChild<ElementRef<HTMLElement>>('removeTrigger');
  private readonly confirmButton = viewChild<ElementRef<HTMLElement>>('confirmButton');
  private readonly myRoutesLink = viewChild<ElementRef<HTMLElement>>('myRoutesLink');

  constructor() {
    // O bairro achado pelo CEP vai para o campo Bairro, que continua editável (CA8, ID13). Cortado
    // no limite do campo, para não ligar o erro sem mensagem do `maxlength`. O campo fica alterado,
    // mas não tocado: o aviso do Bairro, se houver, só aparece quando a pessoa sai dele.
    effect(() => {
      const lookup = this.postalCodeLookup();
      if (lookup?.status === 'found') {
        const neighborhood = this.form.controls.neighborhood;
        neighborhood.setValue(lookup.neighborhood.slice(0, this.neighborhoodMaxLength));
        neighborhood.markAsDirty();
      }
    });

    // A tela de editar abre com os dados da rota que o resolver buscou, e com o CEP em branco: ele
    // só ajuda a achar o bairro e não é gravado (US11, CA5). O `reset` põe os valores e deixa os
    // campos sem marca de tocado: a tela abre sem aviso nenhum.
    effect(() => {
      const route = this.route();
      if (route) {
        this.form.reset({
          campusId: route.campusId,
          direction: route.direction,
          postalCode: '',
          neighborhood: route.neighborhood,
          meetingPoint: route.meetingPoint,
          weekdays: route.weekdays,
          departureTime: route.departureTime,
          seats: route.seats,
        });
      }
    });

    // Gravada a rota nova, a tela dela abre com o aviso "Rota publicada" (CA9). Salva a edição, a
    // pessoa volta para "Minhas rotas", com o aviso "Alterações salvas" (US11, CA6). O `publicada` e
    // o `aviso` da URL são o que diferencia quem chega pelo envio de quem abre o endereço direto.
    effect(() => {
      const result = this.submissionResult();
      if (result?.status === 'published') {
        this.router.navigate(['/rotas', result.route.id], { queryParams: { publicada: 1 } });
      } else if (result?.status === 'saved') {
        this.router.navigate(['/minhas-rotas'], { queryParams: { aviso: 'rota-salva' } });
      }
    });

    // Encerrada ou excluída a rota, a pessoa também volta para "Minhas rotas", com o aviso "Rota
    // encerrada" ou "Rota excluída" (US11, CA9 e CA10).
    effect(() => {
      const result = this.actionResult();
      if (result?.status === 'closed') {
        this.router.navigate(['/minhas-rotas'], { queryParams: { aviso: 'rota-encerrada' } });
      } else if (result?.status === 'removed') {
        this.router.navigate(['/minhas-rotas'], { queryParams: { aviso: 'rota-excluida' } });
      }
    });

    // O foco não pode ficar perdido depois da confirmação (US11, CA11). Quando o servidor não acha
    // a rota, o botão de confirmar sai da tela, e o foco vai para o link "Minhas rotas", o caminho
    // que sobrou. Quando o envio falha, o botão ficou desligado enquanto esperava, e o foco pode
    // não voltar sozinho: ele volta para o botão, para a pessoa confirmar de novo.
    effect(() => {
      const result = this.actionResult();
      if (result?.status === 'not-found') {
        this.focusOnceRendered(this.myRoutesLink);
      } else if (result?.status === 'failed') {
        this.focusOnceRendered(this.confirmButton);
      }
    });
  }

  // A publicação da rota nova ou a gravação da rota editada: nos dois casos, quem fala com o
  // servidor é o Service, que devolve a falha e o conflito como resultado.
  private send(submission: Submission): Observable<FixedRoutePublication | FixedRouteUpdate> {
    return submission.action === 'update'
      ? this.fixedRoutes.update(submission.route)
      : this.fixedRoutes.publish(submission.route);
  }

  // O encerramento ou a exclusão da rota: também é o Service que fala com o servidor, e devolve a
  // falha e a rota que não foi achada como resultado.
  private perform({
    action,
    routeId,
  }: ConfirmedAction): Observable<FixedRouteClosing | FixedRouteRemoval> {
    return action === 'close' ? this.fixedRoutes.close(routeId) : this.fixedRoutes.remove(routeId);
  }

  // O primeiro toque, em "Encerrar rota" ou em "Excluir rota", só abre a pergunta: nada é enviado
  // (US11, CA9 e CA10). O botão tocado sai da tela, e o foco vai para a pergunta: quem usa o
  // teclado continua dali, e o leitor de tela a lê.
  protected ask(action: RouteAction): void {
    this.askedAction.set(action);
    this.focusOnceRendered(this.confirmationQuestion);
  }

  // O segundo toque, em "Sim, encerrar" ou em "Sim, excluir", envia (US11, CA9 e CA10).
  protected confirm(): void {
    const action = this.askedAction();
    const route = this.route();
    if (action && route) {
      this.confirmedAction.set({ action, routeId: route.id });
    }
  }

  // "Manter a rota" fecha a pergunta sem enviar nada (US11, CA11). O foco volta para o botão que a
  // tinha aberto.
  protected keep(): void {
    const action = this.askedAction();
    this.askedAction.set(undefined);
    this.confirmedAction.set(undefined);
    this.focusOnceRendered(action === 'remove' ? this.removeTrigger : this.closeTrigger);
  }

  // O foco só pode ir para o elemento depois de a tela ser desenhada de novo: no instante do
  // toque, ele ainda não existe.
  private focusOnceRendered(target: Signal<ElementRef<HTMLElement> | undefined>): void {
    afterNextRender({ write: () => target()?.nativeElement.focus() }, { injector: this.injector });
  }

  // O que vai para o envio são os campos da rota. O CEP fica de fora: ele só ajuda a achar o bairro
  // e não é gravado (CA8). Na publicação, o motorista é a pessoa da sessão. Na edição, os campos
  // entram por cima da rota que o resolver buscou, e o resto dela volta como veio: o id, o
  // motorista, o rateio, o estado, o encerramento e a criação (US11, CA6).
  // TODO #3: sem veículo cadastrado, a tela passa a convidar a cadastrá-lo em vez de mostrar o
  // formulário (RN02, US03, architecture.md §4); até lá, nada confere o veículo antes de publicar.
  protected submit(): void {
    const { campusId, direction, neighborhood, meetingPoint, weekdays, departureTime, seats } =
      this.form.getRawValue();
    const driverId = this.auth.currentUserId();
    // O botão só liga com o formulário válido, e a regra das vagas já recusou o campo vazio (CA7).
    // Sem ninguém na sessão, a rota não é gravada sem dono, nem a edição é enviada.
    if (seats === null || driverId === null) {
      return;
    }
    const fields = {
      campusId,
      direction,
      neighborhood,
      meetingPoint,
      weekdays,
      departureTime,
      seats,
    };
    const route = this.route();
    this.submission.set(
      route
        ? { action: 'update', route: { ...route, ...fields } }
        : { action: 'publish', route: { driverId, ...fields } },
    );
  }

  // O aviso do campo só aparece depois que a pessoa sai dele, e um erro por vez.
  protected errorOf(field: ValidatedField): string | undefined {
    const control = this.form.controls[field];
    if (!control.touched || !control.errors) {
      return undefined;
    }
    const [error] = Object.keys(control.errors);
    return ERROR_MESSAGES[field][error];
  }
}
