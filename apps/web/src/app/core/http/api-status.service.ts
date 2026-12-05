import { Service, effect, inject, signal, untracked } from '@angular/core';
import { ConnectivityService } from './connectivity.service';

// A causa da falha do servidor de dados, que a casca mostra numa faixa (US11, CA15 e CA16).
export type ApiProblem = 'offline' | 'server' | 'forbidden' | 'session-expired';

// O problema atual do servidor de dados, para o app inteiro (architecture.md §2.1). Quem o troca é
// o `errorInterceptor` e, num caso só, o próprio Service: quando o navegador avisa que a conexão
// voltou, a falha `offline` guardada deixa de valer (US20, CA3); as outras continuam até o próximo
// pedido. A casca apenas o lê.
@Service()
export class ApiStatusService {
  private readonly current = signal<ApiProblem | null>(null);

  // O que a casca lê: o problema atual, ou `null` quando não há nenhum.
  readonly problem = this.current.asReadonly();

  constructor() {
    const online = inject(ConnectivityService).online;
    // Só a volta da conexão (de `false` para `true`) apaga a falha `offline`. A falha avisada com o
    // navegador dizendo que há conexão (US11, CA15) fica: nem a primeira passada da reação nem um
    // novo aviso do interceptor a apagam, porque o problema é lido sem ser acompanhado
    // (`untracked`).
    let wasOnline = untracked(online);
    effect(() => {
      const isOnline = online();
      if (isOnline && !wasOnline && untracked(this.current) === 'offline') {
        this.current.set(null);
      }
      wasOnline = isOnline;
    });
  }

  // O que o interceptor chama.
  report(problem: ApiProblem): void {
    this.current.set(problem);
  }

  clear(): void {
    this.current.set(null);
  }
}
