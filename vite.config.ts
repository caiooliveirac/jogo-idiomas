import { defineConfig } from 'vitest/config'

// Build própria da fatia (T-02): sai em dist e é servida em idiomas.mnrs.com.br/jogo/.
export default defineConfig({
  root: __dirname,
  base: '/jogo/',
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { port: 4170 },
  // O magalu roda vários checks ao mesmo tempo: sob carga os testes que jogam a aventura inteira passam de 5 s
  // (limite padrão) e derrubavam a publicação sem erro de verdade. Lentidão não é falha; travar de vez ainda é.
  test: { testTimeout: 30_000 },
})
