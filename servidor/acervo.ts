import { DurableObject } from 'cloudflare:workers';
import type { Projeto, ProjetoSalvo } from '../src/compartilhado/projeto';

/** Todos os projetos salvos, em um banco SQLite que nasce junto com o Worker. */
export class Acervo extends DurableObject {
  constructor(ctx: unknown, env: unknown) {
    super(ctx, env);
    this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS projetos (id TEXT PRIMARY KEY, dados TEXT NOT NULL, criado INTEGER NOT NULL, alterado INTEGER NOT NULL)');
  }
  /** Cria ou atualiza. Salvar de novo o mesmo conteúdo não muda a data. */
  async salvar(id: string, projeto: Projeto) {
    const agora = Date.now();
    this.ctx.storage.sql.exec(`INSERT INTO projetos (id, dados, criado, alterado) VALUES (?, ?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET dados = excluded.dados, alterado = excluded.alterado WHERE dados <> excluded.dados`, id, JSON.stringify(projeto), agora, agora);
  }
  async abrir(id: string): Promise<Projeto | null> {
    const [r] = this.ctx.storage.sql.exec<{ dados: string }>('SELECT dados FROM projetos WHERE id = ?', id).toArray();
    return r ? JSON.parse(r.dados) : null;
  }
  async listar(): Promise<ProjetoSalvo[]> {
    return this.ctx.storage.sql.exec<{ id: string; dados: string; alterado: number }>('SELECT id, dados, alterado FROM projetos ORDER BY alterado DESC LIMIT 500').toArray().map(({ id, dados, alterado }) => {
      const { cliente, valor, desenhos } = JSON.parse(dados) as Projeto;
      return { id, cliente, valor, desenhos: desenhos.map(d => d.nome), alterado };
    });
  }
  async apagar(id: string) { this.ctx.storage.sql.exec('DELETE FROM projetos WHERE id = ?', id); }
}
