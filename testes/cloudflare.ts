import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

/** Imita o mínimo do Durable Object: `ctx.storage.sql.exec`. */
export class DurableObject {
  ctx: unknown;
  constructor() {
    const db = new DatabaseSync(':memory:');
    this.ctx = { storage: { sql: { exec: (sql: string, ...v: SQLInputValue[]) => { const linhas = db.prepare(sql).all(...v); return { toArray: () => linhas }; } } } };
  }
}
