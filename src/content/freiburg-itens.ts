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
    id: 'wanderbuch-eintrag-markt',
    name: 'Erster Markteintrag',
    pt: 'primeiro registro carimbado da Münsterplatz no Wanderbuch',
    kind: 'lembranca',
    utility: 'Comprova a primeira ronda concluída sem ajuda entre Hanna, Opa Schreiner e Klara.',
    routes: ['Concluir a Ronda da Manhã e responder sem glosa diante do Historisches Kaufhaus'],
  },
]
