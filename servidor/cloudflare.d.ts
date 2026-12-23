/** Só o que usamos: os tipos completos da Cloudflare entram em conflito com os do navegador. */
declare module 'cloudflare:workers' {
  type Linha = Record<string, string | number | null>;
  export class DurableObject {
    constructor(ctx: unknown, env: unknown);
    protected ctx: { storage: { sql: { exec<T extends Linha>(sql: string, ...valores: (string | number)[]): { toArray(): T[] } } } };
  }
}
