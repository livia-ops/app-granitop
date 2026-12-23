import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// "previa" gera um único HTML, para mostrar uma etapa sem precisar de hospedagem.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'previa' ? [react(), viteSingleFile()] : [react()],
  server: { proxy: { '/api': 'http://localhost:8787' } }, // o servidor local do wrangler
  build: { outDir: mode === 'previa' ? 'dist-previa' : 'dist', chunkSizeWarningLimit: 1200 },
}));
