import { TestBed } from '@angular/core/testing';
import { ApiStatusService } from './api-status.service';

// O problema atual do servidor de dados, que a casca lê para acender a faixa (US11, CA15 e CA16).
describe('ApiStatusService', () => {
  let apiStatus: ApiStatusService;

  beforeEach(() => {
    apiStatus = TestBed.inject(ApiStatusService);
  });

  it('começa sem problema nenhum', () => {
    expect(apiStatus.problem()).toBeNull();
  });

  it('passa a ter o problema avisado, e o aviso seguinte troca o anterior', () => {
    apiStatus.report('offline');
    expect(apiStatus.problem()).toBe('offline');

    apiStatus.report('session-expired');
    expect(apiStatus.problem()).toBe('session-expired');
  });

  it('volta a não ter problema nenhum depois do clear', () => {
    apiStatus.report('server');

    apiStatus.clear();

    expect(apiStatus.problem()).toBeNull();
  });

  // US20, CA3: quando a conexão volta, a falha por falta de rede guardada durante a queda deixa de
  // valer; as outras continuam até o próximo pedido. A queda e a volta são os eventos da janela.
  describe('quando a conexão volta', () => {
    function networkEvent(type: 'offline' | 'online'): void {
      window.dispatchEvent(new Event(type));
      TestBed.tick();
    }

    it('deixa de ter a falha offline', () => {
      networkEvent('offline');
      apiStatus.report('offline');
      TestBed.tick();

      networkEvent('online');

      expect(apiStatus.problem()).toBeNull();
    });

    it.each(['server', 'forbidden', 'session-expired'] as const)(
      'continua com a falha %s',
      (problem) => {
        networkEvent('offline');
        apiStatus.report(problem);
        TestBed.tick();

        networkEvent('online');

        expect(apiStatus.problem()).toBe(problem);
      },
    );

    // Com o navegador dizendo que há conexão, o pedido ainda pode falhar sem rede (US11, CA15).
    it('não apaga a falha offline avisada sem a conexão ter caído', () => {
      apiStatus.report('offline');
      TestBed.tick();

      expect(apiStatus.problem()).toBe('offline');
    });
  });
});
