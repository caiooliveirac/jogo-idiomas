import { defineConfig } from 'vite'

// Build própria da fatia (T-02): sai em dist e é servida na raiz (jogo.mnrs.com.br).
export default defineConfig({
  root: __dirname,
  base: '/',
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { port: 4170 },
})
