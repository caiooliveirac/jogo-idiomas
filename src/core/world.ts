// Mundo: cidades ligadas por trem, motivos narrativos de viagem e telemetria de densidade (100% puro, sem DOM).
// Viajar paga o bilhete, guarda a cidade no herói e devolve os avisos; nunca bloqueia por nível CEFR.
import type { Hero, RpgEvent } from './rpg.ts'
import { addItem, fmtMoney } from './rpg.ts'
import type { MapData } from './map.ts'
import type { CityContent } from './types.ts'

export interface TravelRouteMotive {
  id: string
  from: string
  to: string
  /** Flags ou pistas (no estado ou no diário) que ativam este motivo narrativo. */
  clueFlags: string[]
  /** Título curto quando a pista está ativa. */
  titulo: string
  /** Motivo narrativo exibido ao jogador na estação. */
  motivo: string
  /** Local/NPC de destino associado à pista. */
  destinoLocal?: string
  /** Convite de exploração livre quando não há pista ativa. */
  conviteLivre?: string
  /** Invariante pedagógico (regras 3 e 4): viagem nunca é bloqueada por CEFR. */
  bloqueadaPorNivel: false
}

export interface Rail {
  a: string
  b: string
  minutes: number
  price: number
  motives?: TravelRouteMotive[]
}

export interface WorldDef {
  cities: Record<string, { content: CityContent; map: MapData; country: string }>
  rails: Rail[]
}

export type DiaryClueRef = string | { id?: string; flag?: string }

export interface TravelMotiveView {
  to: string
  cityName: string
  country: string
  lang: string
  minutes: number
  price: number
  temPista: boolean
  pistasAtivas: string[]
  titulo: string
  motivo: string
  destinoLocal?: string
  bloqueadaPorNivel: false
  avisoNivel: string
}

export const DENSITY_REF_RULE_9 = {
  npcsUteis: { min: 12, max: 16 },
  figurantes: { min: 2, max: 3 },
  locaisNomeados: { min: 6, max: 8 },
} as const

export type DensityRangeStatus = 'abaixo' | 'na-faixa' | 'acima'

export interface DensityComparison {
  atual: number
  min: number
  max: number
  status: DensityRangeStatus
  faltamParaMinimo: number
}

export interface CityDensityMetric {
  cityId: string
  cityName: string
  country: string
  idioma: string
  npcsUteis: number
  figurantes: number
  locaisNomeados: number
  desafios: number
  opcoesSimultaneas: number
  referenciaRegra9: {
    npcsUteis: DensityComparison
    figurantes: DensityComparison
    locaisNomeados: DensityComparison
  }
}

const FREE_TRAVEL_NOTICE = 'Viagem livre em qualquer nível (A1, A2 ou B1).'

export function destinations(w: WorldDef, from: string) {
  return w.rails
    .filter(r => r.a === from || r.b === from)
    .map(r => ({ to: r.a === from ? r.b : r.a, minutes: r.minutes, price: r.price }))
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

function collectClues(flags: readonly string[], diaryClues: readonly DiaryClueRef[] = []): Set<string> {
  const out = new Set<string>()
  for (const f of flags) if (f.trim()) out.add(f.trim())
  for (const item of diaryClues) {
    if (typeof item === 'string') {
      if (item.trim()) out.add(item.trim())
    } else if (item) {
      if (item.id?.trim()) out.add(item.id.trim())
      if (item.flag?.trim()) out.add(item.flag.trim())
    }
  }
  return out
}

/**
 * Devolve os destinos de trem a partir de `fromCity` com motivo narrativo ativo (quando há pista
 * em `flags` ou `diaryClues`) ou convite de exploração livre — nunca bloqueando por CEFR.
 */
export function travelMotives(
  w: WorldDef,
  fromCity: string,
  flags: readonly string[] = [],
  diaryClues: readonly DiaryClueRef[] = [],
): TravelMotiveView[] {
  const active = collectClues(flags, diaryClues)
  const out: TravelMotiveView[] = []

  for (const r of w.rails) {
    if (r.a !== fromCity && r.b !== fromCity) continue
    const to = r.a === fromCity ? r.b : r.a
    const target = w.cities[to]
    if (!target) continue

    const routeMotives = (r.motives ?? []).filter(m => m.from === fromCity && m.to === to)
    const matched = routeMotives.filter(m => m.clueFlags.some(c => active.has(c)))

    if (matched.length > 0) {
      const primary = matched[0]
      const pistasAtivas = [...new Set(matched.flatMap(m => m.clueFlags.filter(c => active.has(c))))]
      out.push({
        to,
        cityName: target.content.name,
        country: target.country,
        lang: target.content.lang,
        minutes: r.minutes,
        price: r.price,
        temPista: true,
        pistasAtivas,
        titulo: primary.titulo,
        motivo: primary.motivo,
        ...(primary.destinoLocal ? { destinoLocal: primary.destinoLocal } : {}),
        bloqueadaPorNivel: false,
        avisoNivel: FREE_TRAVEL_NOTICE,
      })
    } else {
      const fallback = routeMotives[0]
      out.push({
        to,
        cityName: target.content.name,
        country: target.country,
        lang: target.content.lang,
        minutes: r.minutes,
        price: r.price,
        temPista: false,
        pistasAtivas: [],
        titulo: 'Exploração livre',
        motivo: fallback?.conviteLivre ?? `Visite ${target.content.name} livremente para praticar ${target.content.lang}.`,
        ...(fallback?.destinoLocal ? { destinoLocal: fallback.destinoLocal } : {}),
        bloqueadaPorNivel: false,
        avisoNivel: FREE_TRAVEL_NOTICE,
      })
    }
  }

  return out.sort((a, b) => Number(b.temPista) - Number(a.temPista))
}

function compareRange(atual: number, min: number, max: number): DensityComparison {
  const status: DensityRangeStatus = atual < min ? 'abaixo' : atual > max ? 'acima' : 'na-faixa'
  return { atual, min, max, status, faltamParaMinimo: Math.max(0, min - atual) }
}

function normalizePlaceName(raw: string): string {
  return raw
    .replace(/^[↓↑←→~\s]+|[↓↑←→~\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function countNamedPlaces(map: MapData): number {
  const names = new Set<string>()
  for (const b of map.boxes) if (b.name) names.add(normalizePlaceName(b.name))
  for (const l of map.labels) if (l.text) names.add(normalizePlaceName(l.text))
  for (const st of map.stations ?? []) if (st.label) names.add(normalizePlaceName(st.label))
  names.delete('')
  return names.size
}

/** Telemetria pura de densidade por cidade comparada à referência da regra 9 (12–16 NPCs úteis, 2–3 figurantes, 6–8 locais). */
export function cityDensityMetrics(w: WorldDef): Record<string, CityDensityMetric> {
  const out: Record<string, CityDensityMetric> = {}
  for (const [cityId, entry] of Object.entries(w.cities)) {
    const { content, map, country } = entry
    const hasLenaInNpcs = content.npcs.some(n => n.id === 'lena')
    const extraLostItemNpc = content.lostItem && !hasLenaInNpcs ? 1 : 0
    const npcsUteis = content.npcs.filter(n => Boolean(n.node)).length + extraLostItemNpc
    const figurantes = content.npcs.filter(n => !n.node).length
    const locaisNomeados = countNamedPlaces(map)
    const desafios = (content.challenges ?? []).length
    const opcoesSimultaneas =
      content.npcs.filter(n => Boolean(n.node) && (!n.if || n.if.startsWith('!'))).length + extraLostItemNpc

    out[cityId] = {
      cityId,
      cityName: content.name,
      country,
      idioma: content.lang,
      npcsUteis,
      figurantes,
      locaisNomeados,
      desafios,
      opcoesSimultaneas,
      referenciaRegra9: {
        npcsUteis: compareRange(npcsUteis, DENSITY_REF_RULE_9.npcsUteis.min, DENSITY_REF_RULE_9.npcsUteis.max),
        figurantes: compareRange(figurantes, DENSITY_REF_RULE_9.figurantes.min, DENSITY_REF_RULE_9.figurantes.max),
        locaisNomeados: compareRange(locaisNomeados, DENSITY_REF_RULE_9.locaisNomeados.min, DENSITY_REF_RULE_9.locaisNomeados.max),
      },
    }
  }
  return out
}
