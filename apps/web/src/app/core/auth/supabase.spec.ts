import { reportingFetch } from './supabase';

// O `fetch` que o SDK do Supabase recebe (US20, CA9): ele faz o pedido pelo `fetch` do navegador e
// avisa quando o pedido não sai, para o AuthService saber que o SDK está tentando sem rede. Nenhum
// teste fala com a rede de verdade: o `fetch` do navegador é trocado em cada um.
describe('reportingFetch', () => {
  // O pedido de renovar o token, o que o SDK repete quando abre com o token vencido. O endereço é
  // de mentira.
  const TOKEN_URL = 'https://projeto-de-mentira.supabase.co/auth/v1/token?grant_type=refresh_token';

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // A resposta com status de erro não é falta de rede: o servidor respondeu.
  it.each([200, 400, 500])('repassa a resposta %s como veio, sem avisar', async (status) => {
    const response = new Response(null, { status });
    const browserFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
    const report = vi.fn();
    const init: RequestInit = { method: 'POST' };

    const result = await reportingFetch(report)(TOKEN_URL, init);

    expect(result).toBe(response);
    expect(browserFetch).toHaveBeenCalledExactlyOnceWith(TOKEN_URL, init);
    expect(report).not.toHaveBeenCalled();
  });

  // Sem service worker (no `ng serve`), o pedido que não sai faz o `fetch` rejeitar.
  it('quando o pedido não sai e o fetch rejeita, avisa uma vez e repassa o mesmo erro', async () => {
    const failure = new TypeError('Failed to fetch');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(failure);
    const report = vi.fn();

    await expect(reportingFetch(report)(TOKEN_URL)).rejects.toBe(failure);

    expect(report).toHaveBeenCalledOnce();
  });

  // No build de produção, o service worker do Angular atende também os pedidos do SDK e, quando o
  // dele não sai, responde 504 no lugar (`safeFetch`, no `ngsw-worker.js`): o `fetch` da página não
  // rejeita. É o mesmo pedido que não saiu, e o SDK também o repete.
  it('quando o pedido não sai e o service worker responde 504 no lugar, avisa uma vez e repassa a resposta como veio', async () => {
    const response = new Response(null, { status: 504, statusText: 'Gateway Timeout' });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(response);
    const report = vi.fn();

    const result = await reportingFetch(report)(TOKEN_URL);

    expect(result).toBe(response);
    expect(report).toHaveBeenCalledOnce();
  });
});
