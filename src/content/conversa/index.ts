// Mundo da conversa livre: fichas publicadas por cidade, percurso e itens do currículo por idioma.
import type { Ficha, Percurso } from '../../core/conversa/tipos.ts'
import type { ItemCurriculo } from '../../core/curriculo.ts'
import { FICHAS_KYOTO, PERCURSO_JA } from './kyoto.ts'

export const FICHAS: Record<string, Record<string, Ficha>> = { kyoto: FICHAS_KYOTO }
export const PERCURSOS: Record<string, Percurso> = { ja: PERCURSO_JA }
export const ITENS: Record<string, readonly ItemCurriculo[]> = { ja: PERCURSO_JA.itens }
export const MUNDO = { fichas: FICHAS, percursos: PERCURSOS, itens: ITENS }
