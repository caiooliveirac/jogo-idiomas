// Mundo da conversa livre: fichas publicadas por cidade e percurso por idioma.
// Os itens do currículo vêm de `content/curriculo` (curriculoDe), montados por quem consome (main.ts, server).
import type { Ficha, Percurso } from '../../core/conversa/tipos.ts'
import { FICHAS_KYOTO, PERCURSO_JA } from './kyoto.ts'

export const FICHAS: Record<string, Record<string, Ficha>> = { kyoto: FICHAS_KYOTO }
export const PERCURSOS: Record<string, Percurso> = { ja: PERCURSO_JA }
