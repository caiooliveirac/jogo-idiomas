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
    id: 'wanderbuch-stempel-opa',
    name: 'Stempel · Werkstatt Schreiner',
    pt: 'carimbo de madeira do Opa Schreiner no caderno, ao lado do carimbo do Joris',
    kind: 'lembranca',
    utility: 'Prova de que você devolveu sozinho, sem tradução, as frases emprestadas na primeira semana.',
    routes: ['Arco Palavras emprestadas: fazer a pergunta certa ao Opa Schreiner sem glosa e sem copiar a lacuna'],
  },
]
