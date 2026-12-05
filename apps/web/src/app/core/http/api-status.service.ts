import { Service, signal } from '@angular/core';

// A causa da falha do servidor de dados, que a casca mostra numa faixa (US11, CA15 e CA16).
export type ApiProblem = 'offline' | 'server' | 'forbidden' | 'session-expired';

// O problema atual do servidor de dados, para o app inteiro (architecture.md §2.1). Só o
// `errorInterceptor` o troca; a casca apenas o lê.
@Service()
export class ApiStatusService {
  private readonly current = signal<ApiProblem | null>(null);

  // O que a casca lê: o problema atual, ou `null` quando não há nenhum.
  readonly problem = this.current.asReadonly();

  // O que o interceptor chama.
  report(problem: ApiProblem): void {
    this.current.set(problem);
  }

  clear(): void {
    this.current.set(null);
  }
}
