// Mundo: cidades ligadas por trem (sem DOM). Viajar paga o bilhete, guarda a cidade no herói
// e devolve os avisos; a página recarrega a cidade nova com o mesmo herói.
import type { Hero, RpgEvent } from './rpg.ts'
import { addItem, fmtMoney } from './rpg.ts'
import type { MapData } from './map.ts'
import type { CityContent } from './types.ts'

export interface Rail { a: string; b: string; minutes: number; price: number; returnIfBroke?: boolean }
export interface WorldDef { cities: Record<string, { content: CityContent; map: MapData; country: string }>; rails: Rail[] }

export function destinations(w: WorldDef, from: string) {
  return w.rails.filter(r => r.a === from || r.b === from).map(r => ({ to: r.a === from ? r.b : r.a, minutes: r.minutes, price: r.price, returnIfBroke: Boolean(r.returnIfBroke && r.b === from) }))
}

export function travel(h: Hero, w: WorldDef, to: string, practiceFare = false): { ok: boolean; events: RpgEvent[]; why?: string } {
  const d = destinations(w, h.city).find(x => x.to === to)
  if (!d || !w.cities[to]) return { ok: false, events: [], why: 'sem linha de trem' }
  const courtesy = h.money < d.price && (d.returnIfBroke || practiceFare)
  if (h.money < d.price && !courtesy) return { ok: false, events: [], why: `faltam ${fmtMoney(d.price - h.money)}` }
  if (!courtesy) h.money -= d.price
  addItem(h, 'bilhete-trem')
  h.items['bilhete-trem']--
  h.city = to
  return { ok: true, events: [{ kind: 'money', text: courtesy ? (d.returnIfBroke ? 'Retorno de cortesia (sem saldo para o bilhete)' : 'Passagem de prática da encomenda') : `−${fmtMoney(d.price)} (bilhete)` }] }
}
