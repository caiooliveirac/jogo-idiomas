// Itens da cidade Freiburg (zona `cidade:freiburg`): comida, lembrança, bilhete ou ferramenta que só esta cidade dá.
// Só a missão desta cidade edita este arquivo. Os itens anteriores a 07/12/2026 seguem em rpg.ts › ITENS_BASE.
import type { ItemDef } from '../core/rpg.ts'

export const itensFreiburg: ItemDef[] = [
  {
    id: 'keks-hug',
    name: 'Keks',
    pt: 'biscoito artesanal de cortesia da Bäckerei Hug',
    kind: 'comida',
    utility: 'Cortesia da Frau Hug quando o freguês confere o troco sozinho.',
    routes: ['Notar o troco errado na Bäckerei Hug e reclamar sem ajuda'],
  },
  {
    id: 'wanderbuch-freiburg',
    name: 'Wanderbuch',
    pt: 'caderno de viagem do aprendiz, aberto pela Hanna na feira',
    kind: 'bilhete',
    utility: 'Guarda os carimbos do Roteiro de Aprendizado: cada semana demonstrada sem ajuda rende um carimbo de um morador.',
    routes: ['Aceitar a volta da manhã com a Hanna depois da primeira compra na feira'],
  },
]
