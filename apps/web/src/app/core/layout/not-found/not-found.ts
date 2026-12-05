import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// A página do endereço que o app não conhece (US11, CA14). É peça da moldura do app, aberta dentro
// da casca pelas rotas `nao-encontrada` e `**` (app.routes.ts), e não injeta Service nenhum: só
// mostra o texto e o caminho de volta.
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  templateUrl: './not-found.html',
  host: { class: 'mx-auto flex w-full max-w-md flex-col gap-6' },
})
export class NotFound {}
