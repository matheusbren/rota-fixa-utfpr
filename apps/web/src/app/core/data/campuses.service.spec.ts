import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Campus } from '../models/campus';
import { CampusesService } from './campuses.service';
import { isCampusesList } from './testing/fixed-routes-requests';

describe('CampusesService', () => {
  let campuses: CampusesService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    campuses = TestBed.inject(CampusesService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  // Nenhuma requisição pode sobrar sem ter sido conferida pelo teste.
  afterEach(() => httpTesting.verify());

  // US11, CA1: os 13 câmpus do formulário vêm da tabela `campuses`, na API do Supabase.
  // As telas mostram os câmpus na ordem em que o servidor os devolve. A ordem é pedida na URL,
  // pelo nome, porque o Postgres não garante nenhuma. O `select` pede só as colunas do modelo, que
  // têm os mesmos nomes dele. O teste faz o papel do servidor.
  it('busca os câmpus, só as colunas do modelo, pela ordem do nome', () => {
    const rows: Campus[] = [
      { id: 'curitiba', name: 'Curitiba', city: 'Curitiba' },
      { id: 'guarapuava', name: 'Guarapuava', city: 'Guarapuava' },
    ];
    let found: Campus[] | undefined;
    campuses.list().subscribe((result) => (found = result));

    const request = httpTesting.expectOne(isCampusesList);
    const { params } = request.request;
    expect(params.keys().sort()).toEqual(['order', 'select']);
    expect(params.get('select')).toBe('id,name,city');
    expect(params.get('order')).toBe('name.asc');

    request.flush(rows);

    expect(found).toEqual(rows);
  });
});
