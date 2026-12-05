// Mundo: cidades ligadas por trem (sem DOM). Viajar paga o bilhete, guarda a cidade no herói
// e devolve os avisos; a página recarrega a cidade nova com o mesmo herói.
import type { Hero, RpgEvent } from './rpg.ts'
import { addItem, fmtMoney } from './rpg.ts'
import type { MapData } from './map.ts'
import type { CityContent } from './types.ts'

export interface Rail { a: string; b: string; minutes: number; price: number }
export interface WorldDef { cities: Record<string, { content: CityContent; map: MapData; country: string }>; rails: Rail[] }

export function destinations(w: WorldDef, from: string) {
  return w.rails.filter(r => r.a === from || r.b === from).map(r => ({ to: r.a === from ? r.b : r.a, minutes: r.minutes, price: r.price }))
}

export function travel(h: Hero, w: WorldDef, to: string): { ok: boolean; events: RpgEvent[]; why?: string } {
  const d = destinations(w, h.city).find(x => x.to === to)
  if (!d || !w.cities[to]) return { ok: false, events: [], why: 'sem linha de trem' }
  if (h.money < d.price) return { ok: false, events: [], why: `faltam ${fmtMoney(d.price - h.money)}` }
  h.money -= d.price
  addItem(h, 'bilhete-trem')
  h.items['bilhete-trem']--
  h.city = to
  return { ok: true, events: [{ kind: 'money', text: `−${fmtMoney(d.price)} (bilhete)` }] }
}
