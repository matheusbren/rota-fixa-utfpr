import { TestBed } from '@angular/core/testing';
import { ConnectivityService } from './connectivity.service';

// Se o navegador diz que há conexão, para o app inteiro (US20, CA1 a CA3). Nenhum teste derruba a
// rede de verdade: o valor inicial vem do getter de `navigator.onLine`, trocado antes de o serviço
// nascer, e a queda e a volta são os eventos da janela.
describe('ConnectivityService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function startWith(onLine: boolean): ConnectivityService {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(onLine);
    return TestBed.inject(ConnectivityService);
  }

  // CA2
  it.each([true, false])('começa com o valor do navigator.onLine (%s)', (onLine) => {
    expect(startWith(onLine).online()).toBe(onLine);
  });

  // CA1 e CA3
  it('fica sem conexão com o evento offline e volta com o evento online', () => {
    const connectivity = startWith(true);

    window.dispatchEvent(new Event('offline'));
    expect(connectivity.online()).toBe(false);

    window.dispatchEvent(new Event('online'));
    expect(connectivity.online()).toBe(true);
  });
});
