// Mundo: cidades ligadas por trem (sem DOM). Viajar paga o bilhete, guarda a cidade no herói
// e devolve os avisos; também calcula motivos narrativos de viagem (#8) e métricas de densidade.
import type { Hero, RpgEvent } from './rpg.ts'
import { addItem, fmtMoney, recordItemProvenance } from './rpg.ts'
import type { MapData } from './map.ts'
import type { CityContent } from './types.ts'
import { diaryTravelClues, type DiaryStore } from './diario.ts'

export interface Rail { a: string; b: string; minutes: number; price: number }
export interface WorldDef { cities: Record<string, { content: CityContent; map: MapData; country: string }>; rails: Rail[] }

export interface TravelMotive {
  from: string
  to: string
  cityName: string
  country: string
  minutes: number
  price: number
  motivated: boolean
  headline: string
  detail: string
  clueIds: string[]
  sourceNpcId?: string
}

export interface CityDensityMetric {
  cityId: string
  name: string
  lang: string
  npcCount: number
  interactiveNpcCount: number
  simultaneousOptions: number
  challengeCount: number
  storyletCount: number
  lexiconCount: number
  stationCount: number
  landmarkCount: number
}

export function destinations(w: WorldDef, from: string) {
  return w.rails.filter(r => r.a === from || r.b === from).map(r => ({ to: r.a === from ? r.b : r.a, minutes: r.minutes, price: r.price }))
}

/** Motivos narrativos de viagem a partir de flags e pistas no Diário (regra 4 / issue #8). */
export function travelMotives(
  w: WorldDef,
  fromCityId: string,
  flags: readonly string[] = [],
  diary?: DiaryStore,
): TravelMotive[] {
  return destinations(w, fromCityId).map(d => {
    const dest = w.cities[d.to]
    const diaryClues = diary ? diaryTravelClues(diary, d.to) : []
    const clueIds = diaryClues.map(c => c.id)

    if (d.to === 'strasbourg' && (flags.includes('pista:strasbourg-weber') || flags.includes('weber_feito') || diaryClues.length > 0)) {
      const top = diaryClues[0]
      return {
        from: fromCityId,
        to: d.to,
        cityName: dest.content.name,
        country: dest.country,
        minutes: d.minutes,
        price: d.price,
        motivated: true,
        headline: top?.title ?? 'Pista do Herr Weber: livro raro em Strasbourg',
        detail: top?.summary ?? 'Herr Weber pediu para procurar Monsieur Henri junto à Maison Kammerzell para recuperar a crônica alsaciana.',
        clueIds: clueIds.length ? clueIds : ['pista:strasbourg-weber'],
        sourceNpcId: top?.npcId ?? 'weber',
      }
    }

    if (d.to === 'freiburg' && (flags.includes('pista:freiburg-henri') || flags.includes('henri_feito') || diaryClues.length > 0)) {
      const top = diaryClues[0]
      return {
        from: fromCityId,
        to: d.to,
        cityName: dest.content.name,
        country: dest.country,
        minutes: d.minutes,
        price: d.price,
        motivated: true,
        headline: top?.title ?? 'Retorno com o Cahier d’Alsace para Freiburg',
        detail: top?.summary ?? 'Monsieur Henri confiou o caderno alsaciano para levar de volta ao Herr Weber no Kornhaus.',
        clueIds: clueIds.length ? clueIds : ['pista:freiburg-henri'],
        sourceNpcId: top?.npcId ?? 'henri',
      }
    }

    const hintNpc = fromCityId === 'freiburg' ? 'Herr Weber (Kornhaus)' : 'Monsieur Henri (Maison Kammerzell)'
    return {
      from: fromCityId,
      to: d.to,
      cityName: dest.content.name,
      country: dest.country,
      minutes: d.minutes,
      price: d.price,
      motivated: false,
      headline: `Explorar ${dest.content.name.split('·')[0].trim()} por curiosidade`,
      detail: `Você já pode embarcar livremente, ou falar antes com ${hintNpc} para descobrir uma pista narrativa de viagem.`,
      clueIds: [],
    }
  })
}

/** Métricas objetivas de densidade por cidade (sem abrir navegador). */
export function cityDensityMetrics(w: WorldDef): CityDensityMetric[] {
  return Object.entries(w.cities).map(([cityId, { content, map }]) => {
    const extraLena = content.lostItem && !content.npcs.some(n => n.id === 'lena') ? 1 : 0
    const npcCount = content.npcs.length + extraLena
    const interactiveNpcCount = content.npcs.filter(n => Boolean(n.node)).length + extraLena
    const storyletCount = content.storylets?.length ?? 0
    const challengeCount = content.challenges?.length ?? 0
    const simultaneousOptions = storyletCount
      ? content.storylets!.filter(s => !s.requiresFlags?.length).length
      : challengeCount
    return {
      cityId,
      name: content.name,
      lang: content.lang,
      npcCount,
      interactiveNpcCount,
      simultaneousOptions,
      challengeCount,
      storyletCount,
      lexiconCount: content.lexicon.length,
      stationCount: map.stations?.length ?? 0,
      landmarkCount: map.labels.length,
    }
  })
}

export function travel(h: Hero, w: WorldDef, to: string): { ok: boolean; events: RpgEvent[]; why?: string } {
  const d = destinations(w, h.city).find(x => x.to === to)
  if (!d || !w.cities[to]) return { ok: false, events: [], why: 'sem linha de trem' }
  if (h.money < d.price) return { ok: false, events: [], why: `faltam ${fmtMoney(d.price - h.money)}` }
  const from = h.city
  h.money -= d.price
  addItem(h, 'bilhete-trem')
  h.items['bilhete-trem']--
  recordItemProvenance(h, {
    itemId: 'bilhete-trem',
    source: `Estação ${w.cities[from]?.content.name.split('·')[0].trim() ?? from} → ${w.cities[to].content.name.split('·')[0].trim()}`,
    cityId: from,
    method: 'compra',
    utility: 'Comprovante da travessia regional de trem.',
    obtainedAt: 0,
  })
  h.city = to
  return { ok: true, events: [{ kind: 'money', text: `−${fmtMoney(d.price)} (bilhete)` }] }
}
