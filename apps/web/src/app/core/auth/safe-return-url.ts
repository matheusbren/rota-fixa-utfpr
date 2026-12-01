import { SIGNED_IN_HOME } from './signed-in-home';

// O caminho de volta chega pela URL (`/entrar?voltar=...`), e quem manda um link pode pôr nele um
// endereço de fora do app, para levar a pessoa para lá logo depois de ela entrar (US02, CA10). Só
// passa um caminho do próprio app: começa com `/`, mas não com `//` nem com `/\`, que o navegador
// lê como o começo de um endereço de outro site. O resto leva à tela de quem entrou.
//
// O valor é de tipo desconhecido porque o roteador entrega o parâmetro como veio: repetido
// (`?voltar=a&voltar=b`), ele chega como lista.
export function safeReturnUrl(url: unknown): string {
  const isAppPath =
    typeof url === 'string' &&
    url.startsWith('/') &&
    !url.startsWith('//') &&
    !url.startsWith('/\\');
  return isAppPath ? url : SIGNED_IN_HOME;
}
