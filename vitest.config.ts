import { defineConfig, mergeConfig } from 'vitest/config'
import vite from './vite.config.ts'

// O magalu roda checks de várias frentes ao mesmo tempo (carga alta): 5 s padrão derruba testes longos
// (turista, percursos completos) por tempo, não por erro. 20 s mantém o check estável sem esconder lentidão real.
export default mergeConfig(vite, defineConfig({ test: { testTimeout: 20_000 } }))
