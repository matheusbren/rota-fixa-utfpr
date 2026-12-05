import { safeReturnUrl } from './safe-return-url';

// US02, CA10: o caminho de volta vem na URL (`/entrar?voltar=...`), e quem manda um link pode pôr
// nele um endereço de fora do app. Só um caminho do próprio app é aceito; o resto leva a "Minhas
// rotas".
describe('safeReturnUrl', () => {
  it('aceita um caminho do próprio app', () => {
    expect(safeReturnUrl('/minhas-rotas/nova')).toBe('/minhas-rotas/nova');
  });

  it.each<[string, unknown]>([
    ['um endereço de outro site', 'https://exemplo.com'],
    ['um endereço sem o protocolo (`//`)', '//exemplo.com'],
    ['um endereço com a barra invertida (`/\\`), que o navegador lê como `//`', '/\\exemplo.com'],
    ['um caminho vazio', ''],
    ['a falta do caminho', undefined],
    // `?voltar=a&voltar=b`: o roteador entrega o parâmetro repetido como lista, mesmo que cada item
    // seja um caminho do próprio app.
    ['o parâmetro repetido, que chega como lista', ['/minhas-rotas/nova', '/minhas-rotas/nova']],
  ])('troca %s por "Minhas rotas"', (_, url) => {
    expect(safeReturnUrl(url)).toBe('/minhas-rotas');
  });
});
