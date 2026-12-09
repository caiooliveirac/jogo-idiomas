// Itens da cidade Strasbourg (zona `cidade:strasbourg`): comida, lembrança, bilhete ou ferramenta que só esta cidade dá.
// Só a missão desta cidade edita este arquivo. Os itens anteriores a 07/12/2026 seguem em rpg.ts › ITENS_BASE.
import type { ItemDef } from '../core/rpg.ts'

export const itensStrasbourg: ItemDef[] = [
  {
    id: 'bredele-roux',
    name: 'Bredele',
    pt: 'biscoito alsaciano de cortesia da Boulangerie Roux',
    kind: 'comida',
    utility: 'Cortesia da Madame Roux quando o freguês confere o troco sozinho.',
    routes: ['Notar o troco errado na Boulangerie Roux e reclamar sem ajuda'],
  },
]
