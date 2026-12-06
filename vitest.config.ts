import { defineConfig } from 'vitest/config'

// Testes que jogam a cidade inteira (turista, robô) levam 4 a 9 s quando o servidor está carregado por outras
// frentes. O padrão de 5 s barrava a publicação automática por tempo, não por defeito.
export default defineConfig({ test: { testTimeout: 30_000 } })
