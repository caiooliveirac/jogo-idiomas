// Mapa-múndi do jogo: cidades e linhas de trem. Preço e tempo são proposta (P-24).
import type { WorldDef } from '../core/world.ts'
import { freiburg } from './freiburg.ts'
import { freiburgMapa } from './freiburg-mapa.ts'
import { strasbourg } from './strasbourg.ts'
import { strasbourgMapa } from './strasbourg-mapa.ts'

export const world: WorldDef = {
  cities: {
    freiburg: { content: freiburg, map: freiburgMapa, country: 'Alemanha' },
    strasbourg: { content: strasbourg, map: strasbourgMapa, country: 'França' },
  },
  rails: [{ a: 'freiburg', b: 'strasbourg', minutes: 80, price: 1990, returnIfBroke: true }],
}
