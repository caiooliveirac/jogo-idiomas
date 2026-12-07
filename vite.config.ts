import { defineConfig } from 'vitest/config'

// Build própria da fatia (T-02): sai em dist e é servida em idiomas.mnrs.com.br/jogo/.
export default defineConfig({
  root: import.meta.dirname,
  base: '/jogo/',
  build: {
    outDir: 'dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900,
    // Conteúdo cresce por JSON; separar o motor 3D evita um chunk único
    // acima do orçamento e permite cache independente da biblioteca.
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] } } },
  },
  server: { port: 4170 },
  // O magalu roda vários checks ao mesmo tempo: sob carga os testes que jogam a aventura inteira passam de 5 s
  // (limite padrão) e derrubavam a publicação sem erro de verdade. Lentidão não é falha; travar de vez ainda é.
  // globalSetup: junta o manifesto de vozes por cidade em public/voz/manifest.json (gerado, fora do git).
  test: { testTimeout: 30_000, globalSetup: ['./scripts/vitest-voz.mjs'] },
})
