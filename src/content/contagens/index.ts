// Uma contagem por cidade (zona): cada missão mexe só no arquivo da sua cidade. Cidade nova = uma linha aqui.
import type { Contagem } from './tipo.ts'
import { contagem as freiburg } from './freiburg.ts'
import { contagem as strasbourg } from './strasbourg.ts'
import { contagem as kyoto } from './kyoto.ts'
import { contagem as xian } from './xian.ts'
import { contagem as cairo } from './cairo.ts'

export type { Contagem }
export const CONTAGENS: Record<string, Contagem> = { freiburg, strasbourg, kyoto, xian, cairo }
