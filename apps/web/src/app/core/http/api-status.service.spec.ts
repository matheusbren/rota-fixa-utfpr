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
});
