// Migração de saves legados v1/v2 (#619): o único lugar do núcleo que ainda conhece os nomes das flags
// gravadas pelo MVP de Freiburg antes das atividades modulares. Saves antigos guardavam o barquinho
// (`lenaAmiga`, `boat`) e os itens da padaria; aqui eles viram progresso v3 da cidade, nada mais.
import type { Hero } from './rpg.ts'

/** Flags transitórias do resgate (não persistem sem a devolução concluída). */
export const TRANSIENT_BOAT_FLAGS = new Set(['barco_iniciado', 'falou_lena', 'reabriu', 'ajudando', 'ignorou', 'saudou'])

/** Flags que encerram a corrida no save (inclui o marcador inferido de saves v1). */
export const RACE_DONE_FLAGS = ['venceu', 'perdeu', 'rennen:nein', 'rennen:concluido']

/** Progresso bruto (antes da sanitização) inferido de um save v1/v2 sem `progresso`. */
export interface ProgressoLegadoBruto { flags: string[]; boat: 'antes' | 'devolvido' }

/** Deduz, de `lenaAmiga` e do inventário, o progresso por cidade de um save legado. */
export function inferLegacyProgressRaw(lenaAmiga: boolean, hero?: Hero): Record<string, ProgressoLegadoBruto> {
  const out: Record<string, ProgressoLegadoBruto> = {}
  const items = hero?.items ?? {}
  const freiburgFlags: string[] = []
  if (lenaAmiga) freiburgFlags.push('devolvido', 'amiga')
  const bakeryItems: [string, string][] = [
    ['brezel', 'item:Brezel'],
    ['laugenstange', 'item:Laugenstange'],
    ['nusszopf', 'item:Nusszopf'],
  ]
  const foundBakery = bakeryItems.find(([id]) => (items[id] ?? 0) > 0)
  if (foundBakery) freiburgFlags.push('padaria', foundBakery[1])
  if (lenaAmiga && foundBakery && (items.schiffle ?? 0) > 0) freiburgFlags.push('rennen:concluido')
  if (freiburgFlags.length) out.freiburg = { flags: freiburgFlags, boat: lenaAmiga ? 'devolvido' : 'antes' }
  if ((items.croissant ?? 0) > 0) out.strasbourg = { flags: ['roux'], boat: 'antes' }
  return out
}
