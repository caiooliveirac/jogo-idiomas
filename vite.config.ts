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
  // 07/12: com 70 moradores, os testes que percorrem todo par de moradores levam ~28 s no magalu e passaram de
  // 30 s com carga 10 em 8 núcleos (3541 de 3542 verdes, publicação parada em dois commits seguidos). Teto: 120 s.
  // 07/12 (noite): com carga 33 em 8 núcleos, um teste de render com teto próprio de 60 s levou 61 s (3565 de 3566
  // verdes) e a publicação parou de novo. Teto por teste nunca abaixo do global: os de 60 s passaram a 240 s.
  // globalSetup: junta o manifesto de vozes por cidade em public/voz/manifest.json (gerado, fora do git).
  test: { testTimeout: 120_000, globalSetup: ['./scripts/vitest-voz.mjs'] },
})
