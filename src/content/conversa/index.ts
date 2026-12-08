// Mundo da conversa livre: fichas publicadas por cidade e percurso por idioma.
// Os itens do currículo vêm de `content/curriculo` (curriculoDe), montados por quem consome (main.ts, server).
import type { Ficha, Percurso } from '../../core/conversa/tipos.ts'
import { FICHAS_CAIRO, PERCURSO_ARZ } from './cairo.ts'
import { FICHAS_FREIBURG, PERCURSO_DE } from './freiburg.ts'
import { FICHAS_KYOTO, PERCURSO_JA } from './kyoto.ts'
import { FICHAS_STRASBOURG, PERCURSO_FR } from './strasbourg.ts'
import { FICHAS_XIAN, PERCURSO_ZH } from './xian.ts'
import { FICHAS_DUBLIN, PERCURSO_EN } from './dublin.ts'

export const FICHAS: Record<string, Record<string, Ficha>> = { kyoto: FICHAS_KYOTO, xian: FICHAS_XIAN, cairo: FICHAS_CAIRO, freiburg: FICHAS_FREIBURG, strasbourg: FICHAS_STRASBOURG, dublin: FICHAS_DUBLIN }
export const PERCURSOS: Record<string, Percurso> = { ja: PERCURSO_JA, zh: PERCURSO_ZH, arz: PERCURSO_ARZ, de: PERCURSO_DE, fr: PERCURSO_FR, en: PERCURSO_EN }
