import { environment } from '../../../environments/environment';

// A requisição vai ao servidor de dados: o endereço é o `apiUrl` seguido de `/`, como os Services o
// montam (`${environment.apiUrl}/fixed_routes`). Sem a barra, um endereço que só começa com as
// mesmas letras (`…/rest/v11/fixed_routes`, `…/rest/v1.exemplo.com/fixed_routes`) não é o servidor
// de dados (architecture.md §2.1).
export function isApiRequest(url: string): boolean {
  return url.startsWith(`${environment.apiUrl}/`);
}
