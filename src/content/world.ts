// Mapa-múndi do jogo: cidades, linhas de trem e motivos narrativos de travessia (regras 4 e 9).
// Preço e tempo são proposta (P-24); viagem nunca bloqueia por nível CEFR.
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
  rails: [
    {
      a: 'freiburg',
      b: 'strasbourg',
      minutes: 80,
      price: 1990,
      returnIfBroke: true,
      motives: [
        {
          id: 'freiburg-strasbourg-livro-weber',
          from: 'freiburg',
          to: 'strasbourg',
          clueFlags: ['pista:strasbourg-livro', 'pista:weber-strasbourg', 'pista:weber'],
          notFlags: ['pista:weber-entregue'],
          titulo: 'Pista do Herr Weber',
          motivo: 'Pista do Herr Weber: livro raro com Henri na Maison Kammerzell',
          destinoLocal: 'Bouquiniste Henri · Maison Kammerzell',
          conviteLivre: 'Explore Strasbourg livremente: pratique francês com Madame Roux, Henri, Camille e Théo.',
          bloqueadaPorNivel: false,
        },
        {
          id: 'strasbourg-freiburg-recado-henri',
          from: 'strasbourg',
          to: 'freiburg',
          clueFlags: [
            'pista:freiburg-recado-henri',
            'pista:strasbourg-encomenda-weber',
            'pista:strasbourg-entrega-pronta',
          ],
          notFlags: ['pista:weber-entregue'],
          titulo: 'Recado de Strasbourg',
          motivo: 'Leve o recado de Henri e as novidades da Alsácia de volta para a Münsterplatz em Freiburg',
          destinoLocal: 'Münsterplatz · Freiburg',
          conviteLivre: 'Volte para Freiburg livremente para explorar a Münsterplatz e praticar alemão.',
          bloqueadaPorNivel: false,
        },
      ],
    },
  ],
}
