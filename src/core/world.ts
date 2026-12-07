// Mundo: cidades ligadas por trem, motivos narrativos de viagem e telemetria de densidade (100% puro, sem DOM).
// Viajar paga o bilhete, guarda a cidade no herói e devolve os avisos; nunca bloqueia por nível CEFR.
import type { Hero, RpgEvent } from './rpg.ts'
import { fmtMoney, newHero, recordItemProvenance } from './rpg.ts'
import type { MapData } from './map.ts'
import { CANONICAL_KNOWLEDGE } from './conhecimento.ts'
import type { CityContent } from './types.ts'
import type { DiaryEntry, DiaryStore } from './diario.ts'
import { hasFlag, npcIsInteractive, resolveNpcNode } from './storylets.ts'
import { atividadesDe } from './atividades/index.ts'

export interface TravelRouteMotive {
  id: string
  from: string
  to: string
  /** Flags ou pistas (no estado ou no diário) que ativam este motivo narrativo. */
  clueFlags: string[]
  /** Flags de conclusão que tornam a pista de viagem histórica. */
  notFlags?: string[]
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
  /** Permite retorno de cortesia (`b -> a`) quando faltar saldo para não prender o jogador (regra 12). */
  returnIfBroke?: boolean
  motives?: TravelRouteMotive[]
}

export interface WorldDef {
  cities: Record<string, { content: CityContent; map: MapData; country: string }>
  rails: Rail[]
}

export type DiaryClueRef = string | { id?: string; flag?: string; city?: string; targetCity?: string; resolved?: boolean }
export type DiaryCluesInput = DiaryStore | readonly DiaryClueRef[]

export interface TravelMotiveView {
  to: string
  cityName: string
  country: string
  lang: string
  minutes: number
  price: number
  returnIfBroke?: boolean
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
    .map(r => ({
      to: r.a === from ? r.b : r.a,
      minutes: r.minutes,
      price: r.price,
      returnIfBroke: Boolean(r.returnIfBroke && r.b === from),
    }))
}

export function travel(h: Hero, w: WorldDef, to: string, practiceFare = false): { ok: boolean; events: RpgEvent[]; why?: string } {
  const d = destinations(w, h.city).find(x => x.to === to)
  if (!d || !w.cities[to]) return { ok: false, events: [], why: 'sem linha de trem' }
  const courtesy = h.money < d.price && (d.returnIfBroke || practiceFare)
  if (h.money < d.price && !courtesy) return { ok: false, events: [], why: `faltam ${fmtMoney(d.price - h.money)}` }
  if (!courtesy) h.money -= d.price
  recordItemProvenance(h, 'bilhete-trem', {
    city: h.city,
    story: courtesy ? (d.returnIfBroke ? `Retorno de cortesia de trem para ${to}` : `Passagem de prática para ${to}`) : `Viagem de trem para ${to}`,
  })
  h.city = to
  return { ok: true, events: [{ kind: 'money', text: courtesy ? (d.returnIfBroke ? 'Retorno de cortesia (sem saldo para o bilhete)' : 'Passagem de prática da encomenda') : `−${fmtMoney(d.price)} (bilhete)` }] }
}

function isDiaryStore(v: DiaryCluesInput | undefined): v is DiaryStore {
  return Boolean(v && !Array.isArray(v) && typeof v === 'object' && Array.isArray((v as DiaryStore).entries))
}

function collectClues(flags: readonly string[], diaryOrClues: DiaryCluesInput = []): {
  ids: Set<string>
  diaryEntries: DiaryEntry[]
} {
  const ids = new Set<string>()
  for (const f of flags) if (f.trim()) ids.add(f.trim())
  const diaryEntries: DiaryEntry[] = []

  if (isDiaryStore(diaryOrClues)) {
    for (const entry of diaryOrClues.entries) {
      if (entry.id?.trim()) {
        if (entry.resolved) ids.delete(entry.id.trim())
        else ids.add(entry.id.trim())
      }
      diaryEntries.push(entry)
    }
  } else {
    for (const item of diaryOrClues) {
      if (typeof item === 'string') {
        if (item.trim()) ids.add(item.trim())
      } else if (item) {
        if (item.id?.trim() && !item.resolved) ids.add(item.id.trim())
        if (item.flag?.trim()) ids.add(item.flag.trim())
      }
    }
  }
  return { ids, diaryEntries }
}

/**
 * Devolve os destinos de trem a partir de `fromCity` com motivo narrativo ativo (quando há pista
 * em `flags`, em `diaryClues` ou no `DiaryStore`) ou convite de exploração livre — nunca bloqueando por CEFR.
 */
export function travelMotives(
  w: WorldDef,
  fromCity: string,
  flags: readonly string[] = [],
  diaryOrClues: DiaryCluesInput = [],
): TravelMotiveView[] {
  const { ids: active, diaryEntries } = collectClues(flags, diaryOrClues)
  const out: TravelMotiveView[] = []

  for (const r of w.rails) {
    if (r.a !== fromCity && r.b !== fromCity) continue
    const to = r.a === fromCity ? r.b : r.a
    const target = w.cities[to]
    if (!target) continue
    const returnIfBroke = Boolean(r.returnIfBroke && r.b === fromCity)

    const routeMotives = (r.motives ?? []).filter(m => m.from === fromCity && m.to === to)
    const matched = routeMotives.filter(m => !m.notFlags?.some(f => flags.includes(f)) && m.clueFlags.some(c => active.has(c)))
    const localLeads = (w.cities[fromCity]?.content.travelLeads ?? []).filter(l =>
      l.toCity === to && !l.notFlags?.some(f => flags.includes(f)) && (l.ifFlags ?? []).every(f => hasFlag([...active], f)))
    const diaryLeads = diaryEntries.filter(e => !e.resolved && e.city === fromCity && e.targetCity === to)

    if (matched.length > 0) {
      const primary = matched[0]
      const pistasAtivas = [...new Set([
        ...matched.flatMap(m => m.clueFlags.filter(c => active.has(c))),
        ...diaryLeads.map(e => e.id),
      ])]
      out.push({
        to,
        cityName: target.content.name,
        country: target.country,
        lang: target.content.lang,
        minutes: r.minutes,
        price: r.price,
        ...(returnIfBroke ? { returnIfBroke: true } : {}),
        temPista: true,
        pistasAtivas,
        titulo: primary.titulo,
        motivo: primary.motivo,
        ...(primary.destinoLocal ? { destinoLocal: primary.destinoLocal } : {}),
        bloqueadaPorNivel: false,
        avisoNivel: FREE_TRAVEL_NOTICE,
      })
    } else if (localLeads.length > 0) {
      const lead = localLeads[0]
      out.push({
        to, cityName: target.content.name, country: target.country, lang: target.content.lang,
        minutes: r.minutes, price: r.price, ...(returnIfBroke ? { returnIfBroke: true } : {}), temPista: true,
        pistasAtivas: lead.ifFlags ?? [], titulo: lead.title, motivo: lead.summary,
        destinoLocal: lead.targetPlace, bloqueadaPorNivel: false, avisoNivel: FREE_TRAVEL_NOTICE,
      })
    } else if (diaryLeads.length > 0) {
      const lead = diaryLeads[0]
      const fallback = routeMotives[0]
      out.push({
        to,
        cityName: target.content.name,
        country: target.country,
        lang: target.content.lang,
        minutes: r.minutes,
        price: r.price,
        ...(returnIfBroke ? { returnIfBroke: true } : {}),
        temPista: true,
        pistasAtivas: diaryLeads.map(e => e.id),
        titulo: lead.title,
        motivo: lead.detail,
        ...(lead.place ? { destinoLocal: lead.place } : fallback?.destinoLocal ? { destinoLocal: fallback.destinoLocal } : {}),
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
        ...(returnIfBroke ? { returnIfBroke: true } : {}),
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
    // Morador conduzido por atividade conta como útil e como opção aberta desde o começo (se a atividade oferece).
    const deAtividade = (n: CityContent['npcs'][number]) => atividadesDe(content).find(a => a.def.npcId === n.id)
    const useful = (n: CityContent['npcs'][number]) => npcIsInteractive(content, n) || Boolean(deAtividade(n)) || CANONICAL_KNOWLEDGE.npcs[n.id]?.city === cityId
    const npcsUteis = content.npcs.filter(useful).length
    const figurantes = content.npcs.filter(n => !useful(n)).length
    const locaisNomeados = countNamedPlaces(map)
    const desafios = (content.challenges ?? []).length
    const fresh = { level: 'A1' as const, flags: [], completedStorylets: [], npcMemory: {}, hero: newHero(cityId), freeExplore: true }
    const opcoesSimultaneas = content.npcs.filter(n => {
      const a = deAtividade(n)
      return a ? a.rt.ofereceInicio(a.def) : resolveNpcNode(fresh, content, n.id) !== null
    }).length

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
