import { defineConfig } from 'vite'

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
})
