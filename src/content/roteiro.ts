// Roteiro A1→B1 do alemão (Freiburg → Strasbourg): só dados. Esquema e regras em src/core/roteiro.ts;
// desenho e decisões em docs/roteiro-aprendizado.md.
import type { Roteiro } from '../core/roteiro.ts'
import roteiroDe from './data/roteiro-a1-b1.json' with { type: 'json' }

export const ROTEIRO_DE = roteiroDe as unknown as Roteiro

/** Roteiros por idioma (por ora só alemão). */
export const ROTEIROS: Record<string, Roteiro> = { de: ROTEIRO_DE }
