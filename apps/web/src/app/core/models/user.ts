export type UserRole = 'member' | 'admin';

// A pessoa, como o glossário a define (architecture.md §5.1). Desde a Atividade 14 a conta, a senha e
// a verificação do e-mail moram no Supabase Auth, fora das tabelas do app: nenhum Service lê nem
// grava a coleção `users` do db.json, que fica como está até a migração dos dados (#20).
export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt: string;
}
