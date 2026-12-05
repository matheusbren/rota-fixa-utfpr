import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Campus } from '../models/campus';

// Mapeador (architecture.md §2.1): a resposta do servidor vira o modelo. As colunas da tabela
// `campuses` têm os mesmos nomes do modelo, então aqui não há nome para traduzir.
function toCampus({ id, name, city }: Campus): Campus {
  return { id, name, city };
}

@Service()
export class CampusesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/campuses`;

  // Os câmpus, pela ordem do nome. Quem ordena é o servidor (a API do Supabase), e a ordem é
  // pedida na URL, porque o Postgres não garante nenhuma. O `select` pede só as colunas do modelo.
  list(): Observable<Campus[]> {
    return this.http
      .get<Campus[]>(this.url, { params: { select: 'id,name,city', order: 'name.asc' } })
      .pipe(map((records) => records.map(toCampus)));
  }
}
