import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Fora da Cloudflare, o banco usa o SQLite do Node.
export default defineConfig({ resolve: { alias: { 'cloudflare:workers': fileURLToPath(new URL('testes/cloudflare.ts', import.meta.url)) } } });
