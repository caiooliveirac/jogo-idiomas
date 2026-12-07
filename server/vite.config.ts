// Empacota o servidor da conversa num único .mjs (SDK incluído) para o magalu rodar com `node`.
import { defineConfig } from 'vite'
export default defineConfig({
  root: __dirname + '/..',
  publicDir: false,
  build: { ssr: 'server/conversa.ts', outDir: 'dist-server', emptyOutDir: true, target: 'node22', rollupOptions: { output: { entryFileNames: 'conversa.mjs', format: 'es' } } },
  ssr: { noExternal: true, target: 'node' },
})
