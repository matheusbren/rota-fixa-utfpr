import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRouteSnapshot, Router, RouterOutlet } from '@angular/router';
import { authGuard } from '../../auth/auth.guards';
import { AuthService } from '../../auth/auth.service';
import { OfflineBanner } from '../../../shared/ui/offline-banner/offline-banner';
import { ApiProblem, ApiStatusService } from '../../http/api-status.service';
import { ConnectivityService } from '../../http/connectivity.service';
import { Footer } from '../footer/footer';
import { NavLink, SideNav } from '../side-nav/side-nav';
import { TopBar } from '../top-bar/top-bar';

// O menu de quem não entrou e o de quem entrou, que ainda ganha o "Sair" (US02, CA1). Cada história
// acrescenta o link da própria tela quando ela existir.
const GUEST_LINKS: NavLink[] = [
  { label: 'Entrar', path: '/entrar' },
  { label: 'Criar conta', path: '/criar-conta' },
];
const SIGNED_IN_LINKS: NavLink[] = [
  { label: 'Minhas rotas', path: '/minhas-rotas' },
  { label: 'Publicar uma rota fixa', path: '/minhas-rotas/nova' },
];

// A frase da faixa de erro para cada problema do servidor de dados (US11, CA15 e CA16). Ela diz a
// causa, para o app inteiro; a frase da tela, que diz o que não deu certo e o que fazer, continua lá.
const API_PROBLEM_MESSAGES: Record<ApiProblem, string> = {
  offline: 'Sem conexão. Confira a internet e tente de novo.',
  server: 'O servidor não respondeu. Tente de novo em instantes.',
  forbidden: 'Você não tem permissão para fazer isso.',
  'session-expired': 'A sua sessão acabou. Entre de novo.',
};

// A tela aberta pede conta: o `authGuard` está no `canActivate` dela ou de uma das rotas que a
// contêm (em "Minhas rotas", na rota mãe; app.routes.ts). É o próprio guard que marca a tela, então
// a tela nova que pedir conta entra aqui sem ninguém lembrar de uma lista.
function isBehindAuthGuard(root: ActivatedRouteSnapshot): boolean {
  let route: ActivatedRouteSnapshot | null = root;
  while (route !== null) {
    if (route.routeConfig?.canActivate?.includes(authGuard)) {
      return true;
    }
    route = route.firstChild;
  }
  return false;
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, TopBar, Footer, SideNav, OfflineBanner],
  templateUrl: './app-shell.html',
  host: { '(document:keydown.escape)': 'closeDrawer()' },
})
export class AppShell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly apiStatus = inject(ApiStatusService);
  private readonly connectivity = inject(ConnectivityService);

  protected readonly signedIn = this.auth.signedIn;
  protected readonly navLinks = computed(() => (this.signedIn() ? SIGNED_IN_LINKS : GUEST_LINKS));

  // `false` enquanto o navegador está sem conexão: o aviso de sem internet aparece (US20, CA1).
  protected readonly online = this.connectivity.online;

  // A frase da faixa de erro, ou `null` quando o servidor de dados não tem problema e a faixa não
  // aparece. Sem internet, a falha `offline` não aparece: o aviso de sem internet já diz a causa,
  // e fica um aviso só (US20, CA8).
  protected readonly apiProblemMessage = computed(() => {
    const problem = this.apiStatus.problem();
    if (problem === null || (problem === 'offline' && !this.online())) {
      return null;
    }
    return API_PROBLEM_MESSAGES[problem];
  });

  protected readonly drawerOpen = signal(false);

  // A pessoa tocou em "Sair", e a sessão ainda não acabou.
  private readonly signingOut = signal(false);

  constructor() {
    // Quando a sessão acaba com o app aberto (US02, CA8, e a sugestão 1 da revisão da Tarefa 1):
    // - pelo "Sair": a pessoa chega em `/entrar`, sem caminho de volta: quem entrar depois dela no
    //   mesmo navegador não cai na última tela dela;
    // - por outro motivo (saiu em outra aba, ou o Supabase recusou a renovação da sessão): quem
    //   está numa tela que pede conta vai para `/entrar` com o caminho de volta, como o `authGuard`
    //   faria (CA9), e quem está numa tela pública fica nela.
    // A navegação sai daqui, depois de a sessão ter sido apagada, e de um lugar só: o `guestGuard`
    // de `/entrar` levaria de volta a "Minhas rotas" quem ainda tivesse sessão, e duas navegações
    // (a do "Sair" e a desta reação) disputariam qual chega por último. Só a sessão dispara a
    // reação; o resto é lido sem ser acompanhado (`untracked`): apagar o `signingOut` rodaria a
    // reação de novo com a tela que pede conta ainda aberta, e ela mandaria a pessoa para
    // `/entrar` com o caminho de volta.
    effect(() => {
      if (this.signedIn()) {
        return;
      }
      untracked(() => {
        if (this.signingOut()) {
          this.signingOut.set(false);
          this.router.navigateByUrl('/entrar');
        } else if (isBehindAuthGuard(this.router.routerState.snapshot.root)) {
          this.router.navigate(['/entrar'], { queryParams: { voltar: this.router.url } });
        }
      });
    });
  }

  protected openDrawer(): void {
    this.drawerOpen.set(true);
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  // "Sair" (CA8): fecha a gaveta, como um link do menu, e encerra a sessão. Quem leva a `/entrar` é
  // a reação ao fim da sessão, no construtor.
  protected signOut(): void {
    this.closeDrawer();
    this.signingOut.set(true);
    this.auth.signOut();
  }
}
