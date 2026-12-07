// Mapa-múndi do jogo: cidades e linhas de trem. Preço e tempo são proposta (P-24).
import type { WorldDef } from '../core/world.ts'
import { freiburg } from './freiburg.ts'
import { freiburgMapa } from './freiburg-mapa.ts'
import { strasbourg } from './strasbourg.ts'
import { strasbourgMapa } from './strasbourg-mapa.ts'
import { kyoto } from './kyoto.ts'
import { kyotoMapa } from './kyoto-mapa.ts'
import { cairo } from './cairo.ts'
import { cairoMapa } from './cairo-mapa.ts'

export const world: WorldDef = {
  cities: {
    freiburg: { content: freiburg, map: freiburgMapa, country: 'Alemanha' },
    strasbourg: { content: strasbourg, map: strasbourgMapa, country: 'França' },
    kyoto: { content: kyoto, map: kyotoMapa, country: 'Japão' },
    cairo: { content: cairo, map: cairoMapa, country: 'Egito' },
  },
  rails: [
    { a: 'freiburg', b: 'strasbourg', minutes: 80, price: 1990, returnIfBroke: true },
    // Kyoto (07/12, teste do pipeline): ligação direta de jogo; tempo e preço são proposta (P-45).
    { a: 'freiburg', b: 'kyoto', minutes: 840, price: 1990, returnIfBroke: true },
    // Cairo (07/12, missão #262): ligação direta de jogo; tempo e preço são proposta como a de Kyoto.
    { a: 'freiburg', b: 'cairo', minutes: 360, price: 1990, returnIfBroke: true },
  ],
}
