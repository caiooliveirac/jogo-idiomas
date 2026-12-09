// Núcleo puro de sincronização e mescla determinística de save da conta (zero DOM, zero rede, zero API paga).
// Consolida SavedState (sem duplicar `vocab`, sincronizado separadamente em fatias) + preferências do aparelho.
// Regras de conflito:
// - União / máximo sem perda de progresso offline (cidades, world/NPCs, orders, discoveries, diary, interiors,
//   profile, hero coleção/skills/procedência/elo/xp/level/stats/jobs/friends/itens ganhos, visitas, lenaAmiga,
//   lex, interesses, preferencias.carimbosVistos).
// - Mais recente pelo carimbo (`atualizadoEm`, ou `opts.recebidoMaisNovo`): hero.money, hero.city, hero.job,
//   itens consumíveis modificados em ambos os lados, level (CEFR), relogio, ultimaSessao,
//   interiors[cidade].active, preferencias.camadas, preferencias.estiloAndar, preferencias.conversaContinua.
import { DIARY_SCHEMA, normalizeDiary, type DiaryEntry, type DiaryStore } from './diario.ts'
import { diasEntre, normalizeEloHero, type EloCena, type EloHero } from './elos.ts'
import {
  hasCityInteriorsData, normalizeInteriorsMap, sanitizeCityInteriors,
  type SavedActiveInterior, type SavedCityInteriors,
} from './interiores.ts'
import type { Lex, WordLog } from './lexicon.ts'
import {
  ASSISTS, DISCOVERY_STAGES, ORDER_STAGES, SAVE_VERSION, SKILLS,
  emptyCityProgress, emptyLangProfile, hasCityProgressData, migrate, normalizarPosicaoSalva,
  normalizeDiscoveriesMap, normalizeDiscoveryProgress, normalizeLangProfile,
  normalizeOrderProgress, normalizeOrdersMap, normalizeProfiles, normalizeProgressMap,
  reatribuirEscritaDaConversa, sanitizeCityProgress, sanitizeTheoFlags,
  type Assist, type ChoiceReason, type CityProgress, type DiscoveryProgress,
  type Evidence, type LangProfile, type OrderProgress, type ProfileByLang,
  type SavedState,
} from './pedagogia.ts'
import { STATS, normalizeHero, type Hero, type ItemProvenance } from './rpg.ts'
import {
  normalizeCityProgress as normalizeWorldCityProgress, normalizeNpcMemory,
  normalizeWorldProgress, type CityProgress as StoryletCityProgress, type NpcMemory,
} from './storylets.ts'
import { LEVELS, type Level } from './types.ts'
import { mesclarProgressoTarefas, normalizarProgressoTarefas, temProgressoTarefas } from './conversa/tarefa-estado.ts'
import { cloneVocabStore, normalizeVocabStore } from './vocab.ts'

export const SAVE_CONTA_VERSAO = 1 as const

export interface CamadasPreferencia {
  orig: boolean
  rom: boolean
  pt: boolean
}

export interface PreferenciasConta {
  camadas?: CamadasPreferencia
  carimbosVistos: Record<string, number>
  estiloAndar?: number
  conversaContinua?: boolean
}

/** Subconjunto serializável de `SavedState` sem `vocab` (que sobe em fatias próprias na conta). */
export type SaveJogoSemVocab = Omit<SavedState, 'vocab'>

export interface SaveConta {
  v: typeof SAVE_CONTA_VERSAO
  atualizadoEm: number
  revisao: number
  origem?: string
  jogo: SaveJogoSemVocab
  preferencias: PreferenciasConta
}

export interface SaveContaParcial {
  v?: number
  atualizadoEm?: number
  revisao?: number
  origem?: string
  jogo?: Partial<SaveJogoSemVocab> | Partial<SavedState> | Record<string, unknown>
  preferencias?: Partial<PreferenciasConta> | Record<string, unknown>
}

export interface MesclarSavesOpcoes {
  agora: number
  origem?: string
  recebidoMaisNovo?: boolean
}

const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const CAMPOS_SAVED_STATE = [
  'visitas', 'lenaAmiga', 'lex', 'hero', 'level', 'profile', 'vocab',
  'interesses', 'progresso', 'world', 'diary', 'orders', 'discoveries',
  'interiors', 'relogio', 'posicao', 'ultimaSessao', 'pedagogia', 'tarefas',
] as const

const cmpStr = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const hasOwn = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k)
const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v)
const isSafeKey = (k: string) => k.length > 0 && !PROTOTYPE_KEYS.has(k)
const round2 = (n: number) => Math.round(n * 100) / 100

function cleanTimestamp(raw: unknown, fallback = 0): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) return fallback
  return Math.min(Number.MAX_SAFE_INTEGER, Math.round(raw))
}

function cleanPositiveTimestamp(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return undefined
  return Math.min(Number.MAX_SAFE_INTEGER, Math.round(raw))
}

function cleanSafeCount(raw: unknown, fallback = 0): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) return fallback
  return Math.min(Number.MAX_SAFE_INTEGER, Math.trunc(raw))
}

function cleanStrictSafeInt(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isSafeInteger(raw) && raw >= 0) return raw
  return undefined
}

function sortedUniqueStrings(values: readonly string[]): string[] {
  const out = new Set<string>()
  for (const v of values) {
    const s = v.trim()
    if (s) out.add(s)
  }
  return [...out].sort(cmpStr)
}

function sortedUniqueAssists(values: readonly Assist[]): Assist[] {
  const out = new Set<Assist>()
  for (const a of values) {
    if (ASSISTS.includes(a) && a !== 'nenhuma') out.add(a)
  }
  return [...out].sort(cmpStr)
}

function parseJsonObject(raw: unknown): Record<string, unknown> | null {
  if (isPlainObject(raw)) return raw
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed: unknown = JSON.parse(raw)
      return isPlainObject(parsed) ? parsed : null
    } catch {
      return null
    }
  }
  return null
}

function emptySaveJogoSemVocab(): SaveJogoSemVocab {
  return {
    v: SAVE_VERSION,
    visitas: 0,
    lenaAmiga: false,
    lex: {},
    profile: {},
    interesses: [],
    progresso: {},
  }
}

/** Normaliza preferências do aparelho (tolerante a dados parciais, strings de armazenamento local e campos malformados). */
export function normalizarPreferencias(raw: unknown): PreferenciasConta {
  const carimbosVistos: Record<string, number> = {}
  const obj = parseJsonObject(raw)
  if (!obj) return { carimbosVistos }

  let camadas: CamadasPreferencia | undefined
  const rawCamadas = parseJsonObject(obj.camadas)
  if (
    rawCamadas &&
    typeof rawCamadas.orig === 'boolean' &&
    typeof rawCamadas.rom === 'boolean' &&
    typeof rawCamadas.pt === 'boolean'
  ) {
    camadas = { orig: rawCamadas.orig, rom: rawCamadas.rom, pt: rawCamadas.pt }
  }

  const rawCarimbos = parseJsonObject(obj.carimbosVistos)
  if (rawCarimbos) {
    for (const [k, v] of Object.entries(rawCarimbos)) {
      const city = k.trim().toLowerCase()
      if (!isSafeKey(city)) continue
      const count = cleanStrictSafeInt(v)
      if (count === undefined) continue
      carimbosVistos[city] = Math.max(carimbosVistos[city] ?? 0, count)
    }
  }

  let estiloAndar: number | undefined
  if (typeof obj.estiloAndar === 'number') {
    estiloAndar = cleanStrictSafeInt(obj.estiloAndar)
  } else if (typeof obj.estiloAndar === 'string' && /^\d+$/.test(obj.estiloAndar)) {
    estiloAndar = cleanStrictSafeInt(Number(obj.estiloAndar))
  }

  let conversaContinua: boolean | undefined
  if (typeof obj.conversaContinua === 'boolean') {
    conversaContinua = obj.conversaContinua
  } else if (obj.conversaContinua === '1') {
    conversaContinua = true
  } else if (obj.conversaContinua === '0') {
    conversaContinua = false
  }

  return {
    ...(camadas ? { camadas } : {}),
    carimbosVistos,
    ...(estiloAndar !== undefined ? { estiloAndar } : {}),
    ...(conversaContinua !== undefined ? { conversaContinua } : {}),
  }
}

function sanitizeWordLog(raw: unknown): WordLog | null {
  if (!isPlainObject(raw)) return null
  const log: WordLog = {
    heard: cleanSafeCount(raw.heard),
    understood: cleanSafeCount(raw.understood),
    said: cleanSafeCount(raw.said),
    last: cleanTimestamp(raw.last, 0),
  }
  if (typeof raw.due === 'number' && Number.isFinite(raw.due) && raw.due >= 0) {
    log.due = cleanTimestamp(raw.due, 0)
  }
  if (typeof raw.interval === 'number' && Number.isFinite(raw.interval) && raw.interval >= 0) {
    log.interval = cleanSafeCount(raw.interval)
  }
  if (typeof raw.saved === 'boolean') log.saved = raw.saved
  return log
}

function sanitizeLex(raw: unknown): Lex {
  const out: Lex = {}
  if (!isPlainObject(raw)) return out
  for (const [k, v] of Object.entries(raw)) {
    const key = k.trim()
    if (!isSafeKey(key)) continue
    const clean = sanitizeWordLog(v)
    if (clean) out[key] = clean
  }
  return out
}

function sanitizeProfileMap(raw: unknown): ProfileByLang {
  const out: ProfileByLang = {}
  if (!isPlainObject(raw)) return out
  for (const [lang, prof] of Object.entries(raw)) {
    const normLang = lang.trim().toLowerCase()
    if (!isSafeKey(normLang) || !isPlainObject(prof)) continue
    const base = emptyLangProfile()
    for (const s of SKILLS) {
      const p = prof[s]
      if (!isPlainObject(p)) continue
      const dem = typeof p.demonstrado === 'number' && Number.isFinite(p.demonstrado) && p.demonstrado >= 0
        ? round2(Math.min(Number.MAX_SAFE_INTEGER, p.demonstrado)) : 0
      const exp = typeof p.exposicao === 'number' && Number.isFinite(p.exposicao) && p.exposicao >= 0
        ? round2(Math.min(Number.MAX_SAFE_INTEGER, p.exposicao)) : 0
      const ult = cleanTimestamp(p.ultimo, 0)
      base[s] = { demonstrado: dem, exposicao: exp, ultimo: ult }
    }
    out[normLang] = normalizeLangProfile(base)
  }
  return out
}

function chaveEvidencia(ev: Evidence): string {
  const assists = [...ev.assists].sort(cmpStr).join(',')
  return [
    ev.lang,
    ev.challengeId,
    ev.skill,
    String(ev.t),
    ev.ok ? '1' : '0',
    ev.firstTry ? '1' : '0',
    ev.modalidade ?? '',
    ev.producaoPropria === undefined ? '' : ev.producaoPropria ? '1' : '0',
    ev.apenasConclusao ? '1' : '0',
    assists,
    ev.detalhe ?? '',
  ].join('\u001f')
}

function canonicalizeEvidenceList(list: readonly Evidence[]): Evidence[] {
  const byKey = new Map<string, Evidence>()
  for (const ev of list) {
    const assists = [...ev.assists].sort(cmpStr)
    const clean: Evidence = {
      challengeId: ev.challengeId,
      lang: ev.lang,
      skill: ev.skill,
      ok: ev.ok,
      firstTry: ev.firstTry,
      assists,
      t: cleanTimestamp(ev.t, 0),
      ...(ev.modalidade !== undefined ? { modalidade: ev.modalidade } : {}),
      ...(ev.producaoPropria !== undefined ? { producaoPropria: ev.producaoPropria } : {}),
      ...(ev.detalhe !== undefined ? { detalhe: ev.detalhe } : {}),
      ...(ev.apenasConclusao !== undefined ? { apenasConclusao: ev.apenasConclusao } : {}),
    }
    const key = chaveEvidencia(clean)
    if (!byKey.has(key)) byKey.set(key, clean)
  }
  return [...byKey.entries()]
    .sort(([ka, a], [kb, b]) => (a.t - b.t) || cmpStr(ka, kb))
    .map(([, ev]) => ev)
}

function canonicalizeCityProgress(prog: CityProgress): CityProgress {
  const sanitized = sanitizeCityProgress(prog)
  const savedByChallenge: Record<string, string[]> = {}
  for (const cid of Object.keys(sanitized.savedByChallenge).sort(cmpStr)) {
    if (!isSafeKey(cid)) continue
    const vals = sortedUniqueStrings(sanitized.savedByChallenge[cid])
    if (vals.length) savedByChallenge[cid] = vals
  }
  const choiceReasons: Record<string, ChoiceReason> = {}
  for (const cid of Object.keys(sanitized.choiceReasons).sort(cmpStr)) {
    if (!isSafeKey(cid)) continue
    choiceReasons[cid] = sanitized.choiceReasons[cid]
  }
  const challengeAssists: Record<string, Assist[]> = {}
  for (const cid of Object.keys(sanitized.challengeAssists ?? {}).sort(cmpStr)) {
    if (!isSafeKey(cid)) continue
    const assists = sortedUniqueAssists(sanitized.challengeAssists![cid])
    if (assists.length) challengeAssists[cid] = assists
  }
  return {
    flags: sortedUniqueStrings(sanitized.flags),
    ...(Object.keys(challengeAssists).length ? { challengeAssists } : {}),
    boat: sanitized.boat,
    evidence: canonicalizeEvidenceList(sanitized.evidence),
    savedByChallenge,
    choiceReasons,
  }
}

function canonicalizeNpcMemory(mem: NpcMemory): NpcMemory {
  const clean = normalizeNpcMemory(mem)
  return {
    affinity: clean.affinity,
    tags: sortedUniqueStrings(clean.tags),
    priceDelta: clean.priceDelta,
    clues: sortedUniqueStrings(clean.clues),
    completed: sortedUniqueStrings(clean.completed),
    interactions: clean.interactions,
  }
}

function hasWorldCityData(city: StoryletCityProgress): boolean {
  return city.flags.length > 0
    || city.completedStorylets.length > 0
    || Object.keys(city.npcMemory).length > 0
    || (city.attemptedNodes?.length ?? 0) > 0
    || Object.keys(city.challengeAssists ?? {}).length > 0
}

function canonicalizeWorldCity(city: StoryletCityProgress): StoryletCityProgress {
  const clean = normalizeWorldCityProgress(city)
  const npcMemory: Record<string, NpcMemory> = {}
  for (const id of Object.keys(clean.npcMemory).sort(cmpStr)) {
    if (!isSafeKey(id)) continue
    npcMemory[id] = canonicalizeNpcMemory(clean.npcMemory[id])
  }
  const challengeAssists: Record<string, Assist[]> = {}
  for (const id of Object.keys(clean.challengeAssists ?? {}).sort(cmpStr)) {
    if (!isSafeKey(id)) continue
    const assists = sortedUniqueAssists(clean.challengeAssists![id])
    if (assists.length) challengeAssists[id] = assists
  }
  const attemptedNodes = sortedUniqueStrings(clean.attemptedNodes ?? [])
  return {
    flags: sortedUniqueStrings(sanitizeTheoFlags(clean.flags)),
    completedStorylets: sortedUniqueStrings(clean.completedStorylets),
    npcMemory,
    ...(attemptedNodes.length ? { attemptedNodes } : {}),
    ...(Object.keys(challengeAssists).length ? { challengeAssists } : {}),
  }
}

function canonicalizeOrder(order: OrderProgress): OrderProgress {
  const writtenSeen: NonNullable<OrderProgress['writtenSeen']> = {}
  if (order.writtenSeen?.clue) writtenSeen.clue = true
  if (order.writtenSeen?.counter) writtenSeen.counter = true
  const audioVerified: OrderProgress['audioVerified'] = {}
  if (!writtenSeen.clue && order.audioVerified.clue) audioVerified.clue = order.audioVerified.clue
  if (!writtenSeen.counter && order.audioVerified.counter) audioVerified.counter = order.audioVerified.counter
  const rewarded: OrderProgress['rewarded'] = {}
  if (order.rewarded.clue) rewarded.clue = true
  if (order.rewarded.counter) rewarded.counter = true
  if (order.rewarded.return) rewarded.return = true
  return {
    orderId: order.orderId,
    variantId: order.variantId,
    stage: order.stage,
    inspectedOptions: sortedUniqueStrings(order.inspectedOptions),
    clueConsultCount: cleanSafeCount(order.clueConsultCount),
    wrongAttempts: cleanSafeCount(order.wrongAttempts),
    mistakes: cleanSafeCount(order.wrongAttempts),
    firstTry: order.firstTry,
    deliveredFirstTry: order.deliveredFirstTry,
    clueAssists: sortedUniqueAssists(order.clueAssists),
    counterAssists: sortedUniqueAssists(order.counterAssists),
    audioVerified,
    writtenSeen,
    rewarded,
    completedVariants: sortedUniqueStrings(order.completedVariants),
    updatedAt: cleanTimestamp(order.updatedAt, 0),
    ...(order.chosenOptionId ? { chosenOptionId: order.chosenOptionId } : {}),
    ...(order.lastWrongOptionId ? { lastWrongOptionId: order.lastWrongOptionId } : {}),
  }
}

function canonicalizeDiscovery(disc: DiscoveryProgress): DiscoveryProgress {
  const rewarded: DiscoveryProgress['rewarded'] = {}
  if (disc.rewarded.discover) rewarded.discover = true
  if (disc.rewarded.arrival) rewarded.arrival = true
  return {
    discoveryId: disc.discoveryId,
    variantId: disc.variantId,
    stage: disc.stage,
    inspectedSource: disc.inspectedSource,
    inspectedTargets: sortedUniqueStrings(disc.inspectedTargets),
    hintUsed: disc.hintUsed,
    wrongAttempts: cleanSafeCount(disc.wrongAttempts),
    wrongArrivals: cleanSafeCount(disc.wrongArrivals),
    firstTry: disc.firstTry,
    resolvedFirstTry: disc.resolvedFirstTry,
    assists: sortedUniqueAssists(disc.assists),
    ...(disc.audioVerified ? { audioVerified: disc.audioVerified } : {}),
    ...(disc.writtenSeen !== undefined ? { writtenSeen: disc.writtenSeen } : {}),
    ...(disc.resolvedMode ? { resolvedMode: disc.resolvedMode } : {}),
    rewarded,
    completedVariants: sortedUniqueStrings(disc.completedVariants),
    updatedAt: cleanTimestamp(disc.updatedAt, 0),
    ...(disc.chosenTargetId ? { chosenTargetId: disc.chosenTargetId } : {}),
    ...(disc.lastWrongTargetId ? { lastWrongTargetId: disc.lastWrongTargetId } : {}),
  }
}

function provenanceKey(p: ItemProvenance): string {
  return `${p.city}\u001f${p.npc ?? ''}\u001f${p.story}\u001f${p.note ?? ''}`
}

function canonicalizeElo(elo: EloHero | undefined): EloHero | undefined {
  const norm = normalizeEloHero(elo)
  if (!norm) return undefined
  const pontos: Record<string, number> = {}
  for (const lang of Object.keys(norm.pontos).sort(cmpStr)) {
    if (isSafeKey(lang)) pontos[lang] = norm.pontos[lang]
  }
  const pares = norm.pares ? sortedUniqueStrings(norm.pares) : []
  const palavras = norm.palavras ? sortedUniqueStrings(norm.palavras) : []
  const historico: Record<string, EloCena> = {}
  for (const k of Object.keys(norm.historico ?? {}).sort(cmpStr)) {
    if (!isSafeKey(k)) continue
    const e = norm.historico![k]
    historico[k] = e.ultimo ? { dia: e.dia, vezes: e.vezes, ultimo: e.ultimo } : { dia: e.dia, vezes: e.vezes }
  }
  const frases: Record<string, EloCena> = {}
  for (const k of Object.keys(norm.frases ?? {}).sort(cmpStr)) {
    if (!isSafeKey(k)) continue
    const e = norm.frases![k]
    frases[k] = { dia: e.dia, vezes: e.vezes }
  }
  return {
    pontos,
    ...(norm.dia && pares.length ? { dia: norm.dia, pares } : {}),
    ...(Object.keys(historico).length ? { historico } : {}),
    ...(palavras.length ? { palavras } : {}),
    ...(Object.keys(frases).length ? { frases } : {}),
  }
}

function canonicalizeHero(hero: Hero): Hero {
  const norm = normalizeHero(hero, hero.city)
  const jobs: Record<string, number> = {}
  for (const k of Object.keys(norm.jobs).sort(cmpStr)) {
    if (isSafeKey(k)) jobs[k] = norm.jobs[k]
  }
  const items: Record<string, number> = {}
  for (const k of Object.keys(norm.items).sort(cmpStr)) {
    if (isSafeKey(k)) items[k] = norm.items[k]
  }
  const friends: Record<string, number> = {}
  for (const k of Object.keys(norm.friends).sort(cmpStr)) {
    if (isSafeKey(k)) friends[k] = norm.friends[k]
  }
  let itemProvenance: Record<string, ItemProvenance[]> | undefined
  if (norm.itemProvenance) {
    const out: Record<string, ItemProvenance[]> = {}
    for (const id of Object.keys(norm.itemProvenance).sort(cmpStr)) {
      if (!isSafeKey(id)) continue
      const seen = new Map<string, ItemProvenance>()
      for (const p of norm.itemProvenance[id]) {
        const clean: ItemProvenance = {
          city: p.city,
          ...(p.npc ? { npc: p.npc } : {}),
          story: p.story,
          ...(p.note ? { note: p.note } : {}),
        }
        seen.set(provenanceKey(clean), clean)
      }
      const list = [...seen.entries()].sort(([a], [b]) => cmpStr(a, b)).map(([, p]) => p)
      if (list.length) out[id] = list
    }
    if (Object.keys(out).length) itemProvenance = out
  }
  const elo = canonicalizeElo(norm.elo)
  return {
    level: norm.level,
    xp: norm.xp,
    money: norm.money,
    stats: {
      escuta: norm.stats.escuta,
      fala: norm.stats.fala,
      leitura: norm.stats.leitura,
      cultura: norm.stats.cultura,
      folego: norm.stats.folego,
    },
    job: norm.job,
    jobs,
    skills: sortedUniqueStrings(norm.skills),
    items,
    ...(itemProvenance ? { itemProvenance } : {}),
    collection: sortedUniqueStrings(norm.collection),
    friends,
    city: norm.city,
    ...(elo ? { elo } : {}),
  }
}

function canonicalizeCityInteriors(saved: SavedCityInteriors): SavedCityInteriors {
  const clean = sanitizeCityInteriors(saved)
  return {
    ...(clean.active
      ? {
          active: {
            id: clean.active.id,
            player: { x: clean.active.player.x, z: clean.active.player.z },
            returnAt: { x: clean.active.returnAt.x, z: clean.active.returnAt.z },
            returnHeading: clean.active.returnHeading,
          },
        }
      : {}),
    visited: sortedUniqueStrings(clean.visited),
    inspected: sortedUniqueStrings(clean.inspected),
  }
}

function canonicalizeDiary(raw: unknown): DiaryStore | undefined {
  const norm = normalizeDiary(raw)
  if (!norm.entries.length) return undefined
  const entries = [...norm.entries]
    .sort((a, b) => (a.t - b.t) || cmpStr(a.id, b.id))
    .map(e => ({
      id: e.id,
      city: e.city,
      kind: e.kind,
      title: e.title,
      detail: e.detail,
      ...(e.npcId ? { npcId: e.npcId } : {}),
      ...(e.place ? { place: e.place } : {}),
      ...(e.targetCity ? { targetCity: e.targetCity } : {}),
      t: e.t,
      ...(e.resolved ? { resolved: true } : {}),
    }))
  return { v: DIARY_SCHEMA, entries }
}

function stripUnsafeRecord(raw: unknown): Record<string, unknown> | undefined {
  if (!isPlainObject(raw)) return undefined
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(raw)) {
    if (isSafeKey(k)) out[k] = v
  }
  return out
}

function reconcileProgressAndWorld(
  progresso: Record<string, CityProgress>,
  world: Record<string, StoryletCityProgress>,
) {
  const isTheo = (f: string) => f === 'theo' || f.startsWith('theo:')
  for (const cityKey of Object.keys(world)) {
    const wCity = world[cityKey]
    const existing = progresso[cityKey] ?? emptyCityProgress()
    const mergedAssists: Record<string, Assist[]> = {}
    for (const id of new Set([...Object.keys(existing.challengeAssists ?? {}), ...Object.keys(wCity.challengeAssists ?? {})])) {
      if (!isSafeKey(id)) continue
      const assists = sortedUniqueAssists([...(existing.challengeAssists?.[id] ?? []), ...(wCity.challengeAssists?.[id] ?? [])])
      if (assists.length) mergedAssists[id] = assists
    }
    const merged = canonicalizeCityProgress({
      ...existing,
      flags: [...existing.flags, ...wCity.flags],
      ...(Object.keys(mergedAssists).length ? { challengeAssists: mergedAssists } : {}),
    })
    if (hasCityProgressData(merged)) progresso[cityKey] = merged
  }
  for (const cityKey of new Set([...Object.keys(progresso), ...Object.keys(world)])) {
    const p = progresso[cityKey]
    const w = world[cityKey]
    const theo = sanitizeTheoFlags([
      ...(p?.flags.filter(isTheo) ?? []),
      ...(w?.flags.filter(isTheo) ?? []),
    ])
    if (p) p.flags = sortedUniqueStrings([...p.flags.filter(f => !isTheo(f)), ...theo])
    else if (theo.length) progresso[cityKey] = canonicalizeCityProgress({ ...emptyCityProgress(), flags: theo })
    if (w) w.flags = sortedUniqueStrings([...w.flags.filter(f => !isTheo(f)), ...theo])
  }
}

/** Normaliza qualquer save (v1/v2/v3, parcial ou malformado) em `SaveJogoSemVocab` canônico sem `vocab`. */
function normalizarJogoSemVocab(raw: unknown): SaveJogoSemVocab {
  const obj = parseJsonObject(raw)
  if (!obj) return emptySaveJogoSemVocab()

  // Pré-sanitiza entradas perigosas (arrays em campos de mapa, Infinity, __proto__) e descarta `vocab`.
  const pre: Record<string, unknown> = {}
  if (typeof obj.v === 'number' && Number.isFinite(obj.v)) pre.v = Math.trunc(obj.v)
  pre.visitas = cleanSafeCount(obj.visitas)
  if (typeof obj.lenaAmiga === 'boolean') pre.lenaAmiga = obj.lenaAmiga
  if (isPlainObject(obj.lex)) pre.lex = sanitizeLex(obj.lex)
  if (isPlainObject(obj.hero)) {
    const cleanHero = stripUnsafeRecord(obj.hero)
    if (cleanHero) {
      if (isPlainObject(cleanHero.jobs)) cleanHero.jobs = stripUnsafeRecord(cleanHero.jobs)
      if (isPlainObject(cleanHero.items)) cleanHero.items = stripUnsafeRecord(cleanHero.items)
      if (isPlainObject(cleanHero.friends)) cleanHero.friends = stripUnsafeRecord(cleanHero.friends)
      if (isPlainObject(cleanHero.itemProvenance)) cleanHero.itemProvenance = stripUnsafeRecord(cleanHero.itemProvenance)
      pre.hero = cleanHero
    }
  }
  if (typeof obj.level === 'string' && LEVELS.includes(obj.level as Level)) pre.level = obj.level
  if (isPlainObject(obj.profile)) pre.profile = sanitizeProfileMap(obj.profile)
  if (Array.isArray(obj.interesses)) pre.interesses = obj.interesses
  if (isPlainObject(obj.progresso)) pre.progresso = stripUnsafeRecord(obj.progresso)
  if (isPlainObject(obj.world)) pre.world = stripUnsafeRecord(obj.world)
  if (isPlainObject(obj.diary)) pre.diary = obj.diary
  if (isPlainObject(obj.orders)) pre.orders = stripUnsafeRecord(obj.orders)
  if (isPlainObject(obj.discoveries)) pre.discoveries = stripUnsafeRecord(obj.discoveries)
  if (isPlainObject(obj.tarefas)) pre.tarefas = obj.tarefas
  if (isPlainObject(obj.interiors)) pre.interiors = stripUnsafeRecord(obj.interiors)
  const relogio = cleanPositiveTimestamp(obj.relogio)
  if (relogio !== undefined) pre.relogio = relogio
  const posicao = normalizarPosicaoSalva(obj.posicao)
  if (posicao) pre.posicao = posicao
  const ultimaSessao = cleanPositiveTimestamp(obj.ultimaSessao)
  if (ultimaSessao !== undefined) pre.ultimaSessao = ultimaSessao
  if (isPlainObject(obj.pedagogia)) pre.pedagogia = obj.pedagogia

  const migrated = migrate(pre)

  const lex = sanitizeLex(migrated.lex)
  const progressoRaw = normalizeProgressMap(migrated.progresso)
  const profileReatribuido = normalizeProfiles(reatribuirEscritaDaConversa(sanitizeProfileMap(migrated.profile), progressoRaw))
  const progresso: Record<string, CityProgress> = {}
  for (const city of Object.keys(progressoRaw).sort(cmpStr)) {
    if (!isSafeKey(city)) continue
    const clean = canonicalizeCityProgress(progressoRaw[city])
    if (hasCityProgressData(clean)) progresso[city] = clean
  }

  const worldRaw = normalizeWorldProgress(migrated.world)
  const world: Record<string, StoryletCityProgress> = {}
  for (const city of Object.keys(worldRaw).sort(cmpStr)) {
    if (!isSafeKey(city)) continue
    const clean = canonicalizeWorldCity(worldRaw[city])
    if (hasWorldCityData(clean)) world[city] = clean
  }

  reconcileProgressAndWorld(progresso, world)

  const sortedProfile: ProfileByLang = {}
  for (const lang of Object.keys(profileReatribuido).sort(cmpStr)) {
    if (isSafeKey(lang)) sortedProfile[lang] = profileReatribuido[lang]
  }

  const ordersRaw = normalizeOrdersMap(migrated.orders)
  const orders: Record<string, OrderProgress> = {}
  for (const id of Object.keys(ordersRaw).sort(cmpStr)) {
    if (isSafeKey(id)) orders[id] = canonicalizeOrder(ordersRaw[id])
  }

  const discoveriesRaw = normalizeDiscoveriesMap(migrated.discoveries)
  const discoveries: Record<string, DiscoveryProgress> = {}
  for (const id of Object.keys(discoveriesRaw).sort(cmpStr)) {
    if (isSafeKey(id)) discoveries[id] = canonicalizeDiscovery(discoveriesRaw[id])
  }
  const tarefas = migrated.tarefas ? normalizarProgressoTarefas(migrated.tarefas) : undefined

  const interiorsRaw = normalizeInteriorsMap(migrated.interiors)
  const interiors: Record<string, SavedCityInteriors> = {}
  for (const city of Object.keys(interiorsRaw).sort(cmpStr)) {
    if (!isSafeKey(city)) continue
    const clean = canonicalizeCityInteriors(interiorsRaw[city])
    if (hasCityInteriorsData(clean)) interiors[city] = clean
  }

  const diary = canonicalizeDiary(migrated.diary)
  const hero = migrated.hero ? canonicalizeHero(migrated.hero) : undefined
  const interesses = sortedUniqueStrings(migrated.interesses.map(i => i.toLowerCase()))

  return {
    v: SAVE_VERSION,
    visitas: cleanSafeCount(migrated.visitas),
    lenaAmiga: Boolean(migrated.lenaAmiga),
    lex,
    ...(hero ? { hero } : {}),
    ...(migrated.level ? { level: migrated.level } : {}),
    profile: sortedProfile,
    interesses,
    progresso,
    ...(Object.keys(world).length > 0 ? { world } : {}),
    ...(diary ? { diary } : {}),
    ...(Object.keys(orders).length > 0 ? { orders } : {}),
    ...(Object.keys(discoveries).length > 0 ? { discoveries } : {}),
    ...(tarefas && temProgressoTarefas(tarefas) ? { tarefas } : {}),
    ...(Object.keys(interiors).length > 0 ? { interiors } : {}),
    ...(migrated.relogio !== undefined ? { relogio: cleanPositiveTimestamp(migrated.relogio) } : {}),
    ...(migrated.posicao ? { posicao: migrated.posicao } : {}),
    ...(migrated.ultimaSessao !== undefined ? { ultimaSessao: cleanPositiveTimestamp(migrated.ultimaSessao) } : {}),
  }
}

function isEnvelopeObject(obj: Record<string, unknown>): boolean {
  return 'jogo' in obj || 'preferencias' in obj || 'revisao' in obj || 'atualizadoEm' in obj || 'origem' in obj
}

function isLegacySavedStateObject(obj: Record<string, unknown>): boolean {
  return !isEnvelopeObject(obj) && CAMPOS_SAVED_STATE.some(k => k in obj)
}

/** Normaliza qualquer entrada (SaveConta, SaveContaParcial, JSON ou save legado v1/v2/v3) em um `SaveConta` válido sem `vocab`. */
export function normalizarSaveConta(raw: unknown, agora = 0): SaveConta {
  const agoraLimpo = cleanTimestamp(agora, 0)
  const obj = parseJsonObject(raw)
  if (!obj) {
    return {
      v: SAVE_CONTA_VERSAO,
      atualizadoEm: agoraLimpo,
      revisao: 0,
      jogo: emptySaveJogoSemVocab(),
      preferencias: { carimbosVistos: {} },
    }
  }

  if (isLegacySavedStateObject(obj)) {
    const jogo = normalizarJogoSemVocab(obj)
    return {
      v: SAVE_CONTA_VERSAO,
      atualizadoEm: jogo.ultimaSessao ?? agoraLimpo,
      revisao: 0,
      jogo,
      preferencias: { carimbosVistos: {} },
    }
  }

  const jogo = normalizarJogoSemVocab(obj.jogo)
  const preferencias = normalizarPreferencias(obj.preferencias)
  const temAtualizadoEm = typeof obj.atualizadoEm === 'number' && Number.isFinite(obj.atualizadoEm) && obj.atualizadoEm >= 0
  const atualizadoEm = temAtualizadoEm
    ? cleanTimestamp(obj.atualizadoEm, agoraLimpo)
    : (jogo.ultimaSessao ?? agoraLimpo)
  const revisao = cleanSafeCount(obj.revisao, 0)
  const origem = typeof obj.origem === 'string' && obj.origem.trim() ? obj.origem.trim() : undefined

  return {
    v: SAVE_CONTA_VERSAO,
    atualizadoEm,
    revisao,
    ...(origem ? { origem } : {}),
    jogo,
    preferencias,
  }
}

/** Extrai o save serializável do jogo a partir de um `SavedState`, removendo `vocab`. */
export function extrairSaveSemVocab(saved: SavedState): SaveJogoSemVocab {
  return normalizarJogoSemVocab(saved)
}

/** Aplica um `SaveJogoSemVocab` sobre o `SavedState` local, preservando `base.vocab` intacto. */
export function aplicarSaveSemVocab(base: SavedState, save: SaveJogoSemVocab): SavedState {
  const jogo = normalizarJogoSemVocab(save)
  const vocab = cloneVocabStore(normalizeVocabStore(base?.vocab))
  return {
    ...jogo,
    vocab,
  }
}

interface PresencaParcial {
  temJogo: boolean
  ehJogoCompleto: boolean
  temHero: boolean
  temHeroMoney: boolean
  temHeroCity: boolean
  temHeroJob: boolean
  temHeroItems: boolean
  temLevel: boolean
  temRelogio: boolean
  temUltimaSessao: boolean
  temInteriors: boolean
  cidadesInteriors: Set<string>
}

function detectarPresencaParcial(raw: unknown): PresencaParcial {
  const vazia: PresencaParcial = {
    temJogo: false,
    ehJogoCompleto: false,
    temHero: false,
    temHeroMoney: false,
    temHeroCity: false,
    temHeroJob: false,
    temHeroItems: false,
    temLevel: false,
    temRelogio: false,
    temUltimaSessao: false,
    temInteriors: false,
    cidadesInteriors: new Set(),
  }
  const obj = parseJsonObject(raw)
  if (!obj) return vazia
  const rawJogo = isLegacySavedStateObject(obj) ? obj : parseJsonObject(obj.jogo)
  if (!rawJogo) return vazia

  const rawHero = isPlainObject(rawJogo.hero) ? rawJogo.hero : null
  const cidadesInteriors = new Set<string>()
  const temInteriorsProp = isPlainObject(rawJogo.interiors)
  if (temInteriorsProp) {
    for (const k of Object.keys(rawJogo.interiors as Record<string, unknown>)) {
      const city = k.trim().toLowerCase()
      if (isSafeKey(city)) cidadesInteriors.add(city)
    }
  }
  const ehJogoCompleto =
    typeof rawJogo.v === 'number' ||
    typeof rawJogo.visitas === 'number' ||
    isPlainObject(rawJogo.progresso)

  return {
    temJogo: true,
    ehJogoCompleto,
    temHero: Boolean(rawHero),
    temHeroMoney: Boolean(rawHero && typeof rawHero.money === 'number' && Number.isFinite(rawHero.money) && rawHero.money >= 0),
    temHeroCity: Boolean(rawHero && typeof rawHero.city === 'string' && rawHero.city.trim().length > 0),
    temHeroJob: Boolean(rawHero && typeof rawHero.job === 'string' && rawHero.job.trim().length > 0),
    temHeroItems: Boolean(rawHero && isPlainObject(rawHero.items)),
    temLevel: typeof rawJogo.level === 'string' && LEVELS.includes(rawJogo.level as Level),
    temRelogio: cleanPositiveTimestamp(rawJogo.relogio) !== undefined,
    temUltimaSessao: cleanPositiveTimestamp(rawJogo.ultimaSessao) !== undefined,
    temInteriors: temInteriorsProp || ehJogoCompleto,
    cidadesInteriors,
  }
}

function mesclarLex(a: Lex, b: Lex): Lex {
  const out: Lex = {}
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(isSafeKey).sort(cmpStr)
  for (const k of keys) {
    const la = hasOwn(a, k) ? a[k] : undefined
    const lb = hasOwn(b, k) ? b[k] : undefined
    if (!la && lb) { out[k] = { ...lb }; continue }
    if (la && !lb) { out[k] = { ...la }; continue }
    if (!la || !lb) continue
    const interval = la.interval !== undefined || lb.interval !== undefined
      ? Math.max(la.interval ?? 0, lb.interval ?? 0)
      : undefined
    let due: number | undefined
    if (la.due !== undefined && lb.due !== undefined) {
      due = la.last > lb.last ? la.due : lb.last > la.last ? lb.due : Math.min(la.due, lb.due)
    } else {
      due = la.due ?? lb.due
    }
    const saved = la.saved === true || lb.saved === true
      ? true
      : (la.saved === false || lb.saved === false ? false : undefined)
    out[k] = {
      heard: Math.max(la.heard, lb.heard),
      understood: Math.max(la.understood, lb.understood),
      said: Math.max(la.said, lb.said),
      last: Math.max(la.last, lb.last),
      ...(due !== undefined ? { due } : {}),
      ...(interval !== undefined ? { interval } : {}),
      ...(saved !== undefined ? { saved } : {}),
    }
  }
  return out
}

function mesclarProfiles(a: ProfileByLang, b: ProfileByLang): ProfileByLang {
  const out: ProfileByLang = {}
  const langs = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(isSafeKey).sort(cmpStr)
  for (const lang of langs) {
    const pa = hasOwn(a, lang) ? a[lang] : undefined
    const pb = hasOwn(b, lang) ? b[lang] : undefined
    if (!pa && pb) { out[lang] = normalizeLangProfile(pb); continue }
    if (pa && !pb) { out[lang] = normalizeLangProfile(pa); continue }
    if (!pa || !pb) continue
    const merged: LangProfile = emptyLangProfile()
    for (const s of SKILLS) {
      merged[s] = {
        demonstrado: Math.max(pa[s].demonstrado, pb[s].demonstrado),
        exposicao: Math.max(pa[s].exposicao, pb[s].exposicao),
        ultimo: Math.max(pa[s].ultimo, pb[s].ultimo),
      }
    }
    out[lang] = merged
  }
  return out
}

function mesclarCityProgress(
  a: CityProgress,
  b: CityProgress,
  recebidoVence: boolean,
  empateCarimbo: boolean,
): CityProgress {
  const savedByChallenge: Record<string, string[]> = {}
  const savedKeys = [...new Set([...Object.keys(a.savedByChallenge), ...Object.keys(b.savedByChallenge)])]
    .filter(isSafeKey)
    .sort(cmpStr)
  for (const cid of savedKeys) {
    const vals = sortedUniqueStrings([
      ...(hasOwn(a.savedByChallenge, cid) ? a.savedByChallenge[cid] : []),
      ...(hasOwn(b.savedByChallenge, cid) ? b.savedByChallenge[cid] : []),
    ])
    if (vals.length) savedByChallenge[cid] = vals
  }

  const choiceReasons: Record<string, ChoiceReason> = {}
  const reasonKeys = [...new Set([...Object.keys(a.choiceReasons), ...Object.keys(b.choiceReasons)])]
    .filter(isSafeKey)
    .sort(cmpStr)
  for (const cid of reasonKeys) {
    const ra = hasOwn(a.choiceReasons, cid) ? a.choiceReasons[cid] : undefined
    const rb = hasOwn(b.choiceReasons, cid) ? b.choiceReasons[cid] : undefined
    if (ra && rb) {
      if (ra === rb) choiceReasons[cid] = ra
      else if (empateCarimbo) choiceReasons[cid] = ra === 'habilidade' || rb === 'habilidade' ? 'habilidade' : 'interesse'
      else choiceReasons[cid] = recebidoVence ? rb : ra
    } else if (ra || rb) {
      choiceReasons[cid] = (ra ?? rb)!
    }
  }

  const challengeAssists: Record<string, Assist[]> = {}
  const assistKeys = [
    ...new Set([...Object.keys(a.challengeAssists ?? {}), ...Object.keys(b.challengeAssists ?? {})]),
  ].filter(isSafeKey).sort(cmpStr)
  for (const cid of assistKeys) {
    const list = sortedUniqueAssists([
      ...(a.challengeAssists && hasOwn(a.challengeAssists, cid) ? a.challengeAssists[cid] : []),
      ...(b.challengeAssists && hasOwn(b.challengeAssists, cid) ? b.challengeAssists[cid] : []),
    ])
    if (list.length) challengeAssists[cid] = list
  }

  return canonicalizeCityProgress({
    flags: [...a.flags, ...b.flags],
    boat: a.boat === 'devolvido' || b.boat === 'devolvido' ? 'devolvido' : 'antes',
    evidence: [...a.evidence, ...b.evidence],
    savedByChallenge,
    choiceReasons,
    ...(Object.keys(challengeAssists).length ? { challengeAssists } : {}),
  })
}

function mesclarProgressoMap(
  a: Record<string, CityProgress>,
  b: Record<string, CityProgress>,
  recebidoVence: boolean,
  empateCarimbo: boolean,
): Record<string, CityProgress> {
  const out: Record<string, CityProgress> = {}
  const cities = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(isSafeKey).sort(cmpStr)
  for (const city of cities) {
    const pa = hasOwn(a, city) ? a[city] : undefined
    const pb = hasOwn(b, city) ? b[city] : undefined
    const merged = pa && pb
      ? mesclarCityProgress(pa, pb, recebidoVence, empateCarimbo)
      : canonicalizeCityProgress((pa ?? pb)!)
    if (hasCityProgressData(merged)) out[city] = merged
  }
  return out
}

function mesclarNpcMemory(a: NpcMemory, b: NpcMemory): NpcMemory {
  const affinity = a.interactions === 0 && b.interactions > 0
    ? b.affinity
    : b.interactions === 0 && a.interactions > 0
      ? a.affinity
      : Math.max(a.affinity, b.affinity)
  return {
    affinity,
    tags: sortedUniqueStrings([...a.tags, ...b.tags]),
    priceDelta: Math.min(a.priceDelta, b.priceDelta),
    clues: sortedUniqueStrings([...a.clues, ...b.clues]),
    completed: sortedUniqueStrings([...a.completed, ...b.completed]),
    interactions: Math.max(a.interactions, b.interactions),
  }
}

function mesclarWorldCity(a: StoryletCityProgress, b: StoryletCityProgress): StoryletCityProgress {
  const npcMemory: Record<string, NpcMemory> = {}
  const npcs = [...new Set([...Object.keys(a.npcMemory), ...Object.keys(b.npcMemory)])]
    .filter(isSafeKey)
    .sort(cmpStr)
  for (const npc of npcs) {
    const ma = hasOwn(a.npcMemory, npc) ? a.npcMemory[npc] : undefined
    const mb = hasOwn(b.npcMemory, npc) ? b.npcMemory[npc] : undefined
    npcMemory[npc] = ma && mb ? mesclarNpcMemory(ma, mb) : canonicalizeNpcMemory((ma ?? mb)!)
  }

  const challengeAssists: Record<string, Assist[]> = {}
  const assistKeys = [
    ...new Set([...Object.keys(a.challengeAssists ?? {}), ...Object.keys(b.challengeAssists ?? {})]),
  ].filter(isSafeKey).sort(cmpStr)
  for (const cid of assistKeys) {
    const list = sortedUniqueAssists([
      ...(a.challengeAssists && hasOwn(a.challengeAssists, cid) ? a.challengeAssists[cid] : []),
      ...(b.challengeAssists && hasOwn(b.challengeAssists, cid) ? b.challengeAssists[cid] : []),
    ])
    if (list.length) challengeAssists[cid] = list
  }

  const attemptedNodes = sortedUniqueStrings([...(a.attemptedNodes ?? []), ...(b.attemptedNodes ?? [])])

  return {
    flags: sortedUniqueStrings(sanitizeTheoFlags([...a.flags, ...b.flags])),
    completedStorylets: sortedUniqueStrings([...a.completedStorylets, ...b.completedStorylets]),
    npcMemory,
    ...(attemptedNodes.length ? { attemptedNodes } : {}),
    ...(Object.keys(challengeAssists).length ? { challengeAssists } : {}),
  }
}

function mesclarWorldMap(
  a: Record<string, StoryletCityProgress> | undefined,
  b: Record<string, StoryletCityProgress> | undefined,
): Record<string, StoryletCityProgress> {
  const out: Record<string, StoryletCityProgress> = {}
  const ma = a ?? {}
  const mb = b ?? {}
  const cities = [...new Set([...Object.keys(ma), ...Object.keys(mb)])].filter(isSafeKey).sort(cmpStr)
  for (const city of cities) {
    const wa = hasOwn(ma, city) ? ma[city] : undefined
    const wb = hasOwn(mb, city) ? mb[city] : undefined
    const merged = wa && wb ? mesclarWorldCity(wa, wb) : canonicalizeWorldCity((wa ?? wb)!)
    if (hasWorldCityData(merged)) out[city] = merged
  }
  return out
}

function mesclarOrder(
  a: OrderProgress,
  b: OrderProgress,
  recebidoVence: boolean,
  empateCarimbo: boolean,
): OrderProgress {
  const sa = ORDER_STAGES.indexOf(a.stage)
  const sb = ORDER_STAGES.indexOf(b.stage)
  let bVence: boolean
  if (sb !== sa) bVence = sb > sa
  else if (b.updatedAt !== a.updatedAt) bVence = b.updatedAt > a.updatedAt
  else if (!empateCarimbo) bVence = recebidoVence
  else bVence = cmpStr(b.variantId, a.variantId) > 0

  const prim = bVence ? b : a
  const sec = bVence ? a : b
  const sameVariant = Boolean(prim.variantId && sec.variantId && prim.variantId === sec.variantId)

  const completedVariants = sortedUniqueStrings([...a.completedVariants, ...b.completedVariants])
  const inspectedOptions = sortedUniqueStrings([...a.inspectedOptions, ...b.inspectedOptions])
  const clueAssists = sortedUniqueAssists([...a.clueAssists, ...b.clueAssists])
  const counterAssists = sortedUniqueAssists([...a.counterAssists, ...b.counterAssists])
  const rewarded: OrderProgress['rewarded'] = {}
  if (a.rewarded.clue || b.rewarded.clue) rewarded.clue = true
  if (a.rewarded.counter || b.rewarded.counter) rewarded.counter = true
  if (a.rewarded.return || b.rewarded.return) rewarded.return = true

  const wrongAttempts = sameVariant
    ? Math.max(a.wrongAttempts, b.wrongAttempts)
    : prim.wrongAttempts
  const clueConsultCount = Math.max(a.clueConsultCount, b.clueConsultCount)

  const writtenSeen: NonNullable<OrderProgress['writtenSeen']> = {}
  for (const side of ['clue', 'counter'] as const) {
    const seen = sameVariant
      ? Boolean(a.writtenSeen?.[side] || b.writtenSeen?.[side])
      : Boolean(prim.writtenSeen?.[side])
    if (seen) writtenSeen[side] = true
  }
  const audioVerified: OrderProgress['audioVerified'] = {}
  for (const side of ['clue', 'counter'] as const) {
    if (!writtenSeen[side]) {
      const id = prim.audioVerified[side] ?? (sameVariant ? sec.audioVerified[side] : undefined)
      if (id) audioVerified[side] = id
    }
  }

  const bothStarted = sameVariant && a.stage !== 'nao-iniciada' && b.stage !== 'nao-iniciada'
  const firstTry = bothStarted
    ? (a.firstTry && b.firstTry && wrongAttempts === 0)
    : (prim.firstTry && wrongAttempts === 0)
  const bothDelivered = sameVariant &&
    (a.stage === 'entregue' || a.stage === 'concluida') &&
    (b.stage === 'entregue' || b.stage === 'concluida')
  const deliveredFirstTry = bothDelivered
    ? (a.deliveredFirstTry && b.deliveredFirstTry && wrongAttempts === 0)
    : (prim.deliveredFirstTry && wrongAttempts === 0)

  const lastWrongOptionId = prim.lastWrongOptionId ?? (sameVariant ? sec.lastWrongOptionId : undefined)

  const normalized = normalizeOrderProgress({
    orderId: prim.orderId,
    variantId: prim.variantId || sec.variantId,
    stage: prim.stage,
    inspectedOptions,
    clueConsultCount,
    wrongAttempts,
    mistakes: wrongAttempts,
    firstTry,
    deliveredFirstTry,
    ...(prim.chosenOptionId ? { chosenOptionId: prim.chosenOptionId } : {}),
    clueAssists,
    counterAssists,
    audioVerified,
    writtenSeen,
    rewarded,
    completedVariants,
    ...(lastWrongOptionId ? { lastWrongOptionId } : {}),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  }, prim.orderId)

  return canonicalizeOrder(normalized ?? prim)
}

function mesclarOrdersMap(
  a: Record<string, OrderProgress> | undefined,
  b: Record<string, OrderProgress> | undefined,
  recebidoVence: boolean,
  empateCarimbo: boolean,
): Record<string, OrderProgress> {
  const out: Record<string, OrderProgress> = {}
  const ma = a ?? {}
  const mb = b ?? {}
  const ids = [...new Set([...Object.keys(ma), ...Object.keys(mb)])].filter(isSafeKey).sort(cmpStr)
  for (const id of ids) {
    const oa = hasOwn(ma, id) ? ma[id] : undefined
    const ob = hasOwn(mb, id) ? mb[id] : undefined
    out[id] = oa && ob ? mesclarOrder(oa, ob, recebidoVence, empateCarimbo) : canonicalizeOrder((oa ?? ob)!)
  }
  return out
}

function mesclarDiscovery(
  a: DiscoveryProgress,
  b: DiscoveryProgress,
  recebidoVence: boolean,
  empateCarimbo: boolean,
): DiscoveryProgress {
  const sa = DISCOVERY_STAGES.indexOf(a.stage)
  const sb = DISCOVERY_STAGES.indexOf(b.stage)
  let bVence: boolean
  if (sb !== sa) bVence = sb > sa
  else if (b.updatedAt !== a.updatedAt) bVence = b.updatedAt > a.updatedAt
  else if (!empateCarimbo) bVence = recebidoVence
  else bVence = cmpStr(b.variantId, a.variantId) > 0

  const prim = bVence ? b : a
  const sec = bVence ? a : b
  const sameVariant = Boolean(prim.variantId && sec.variantId && prim.variantId === sec.variantId)

  const completedVariants = sortedUniqueStrings([...a.completedVariants, ...b.completedVariants])
  const inspectedTargets = sortedUniqueStrings([...a.inspectedTargets, ...b.inspectedTargets])
  const assists = sortedUniqueAssists([...a.assists, ...b.assists])
  const rewarded: DiscoveryProgress['rewarded'] = {}
  if (a.rewarded.discover || b.rewarded.discover) rewarded.discover = true
  if (a.rewarded.arrival || b.rewarded.arrival) rewarded.arrival = true

  const inspectedSource = sameVariant ? (a.inspectedSource || b.inspectedSource) : prim.inspectedSource
  const hintUsed = sameVariant ? (a.hintUsed || b.hintUsed) : prim.hintUsed
  const wrongAttempts = sameVariant ? Math.max(a.wrongAttempts, b.wrongAttempts) : prim.wrongAttempts
  const wrongArrivals = sameVariant ? Math.max(a.wrongArrivals, b.wrongArrivals) : prim.wrongArrivals

  const bothStarted = sameVariant && a.stage !== 'nao-iniciada' && b.stage !== 'nao-iniciada'
  const firstTry = bothStarted
    ? (a.firstTry && b.firstTry && wrongAttempts === 0)
    : (prim.firstTry && wrongAttempts === 0)

  const aResolved = a.stage === 'destino-descoberto' || a.stage === 'concluida'
  const bResolved = b.stage === 'destino-descoberto' || b.stage === 'concluida'
  const resolvedFirstTry = sameVariant && aResolved && bResolved
    ? (a.resolvedFirstTry && b.resolvedFirstTry && wrongAttempts === 0)
    : (prim.resolvedFirstTry && wrongAttempts === 0)

  const writtenSeen = prim.stage === 'nao-iniciada'
    ? false
    : sameVariant
      ? Boolean(a.writtenSeen || b.writtenSeen)
      : Boolean(prim.writtenSeen)
  const audioVerified = !writtenSeen
    ? (prim.audioVerified ?? (sameVariant ? sec.audioVerified : undefined))
    : undefined
  const lastWrongTargetId = prim.lastWrongTargetId ?? (sameVariant ? sec.lastWrongTargetId : undefined)

  const normalized = normalizeDiscoveryProgress({
    discoveryId: prim.discoveryId,
    variantId: prim.variantId || sec.variantId,
    stage: prim.stage,
    inspectedSource,
    inspectedTargets,
    hintUsed,
    wrongAttempts,
    wrongArrivals,
    firstTry,
    resolvedFirstTry,
    ...(prim.chosenTargetId ? { chosenTargetId: prim.chosenTargetId } : {}),
    ...(lastWrongTargetId ? { lastWrongTargetId } : {}),
    assists,
    ...(audioVerified ? { audioVerified } : {}),
    writtenSeen,
    ...(prim.resolvedMode ? { resolvedMode: prim.resolvedMode } : {}),
    rewarded,
    completedVariants,
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  }, prim.discoveryId)

  return canonicalizeDiscovery(normalized ?? prim)
}

function mesclarDiscoveriesMap(
  a: Record<string, DiscoveryProgress> | undefined,
  b: Record<string, DiscoveryProgress> | undefined,
  recebidoVence: boolean,
  empateCarimbo: boolean,
): Record<string, DiscoveryProgress> {
  const out: Record<string, DiscoveryProgress> = {}
  const ma = a ?? {}
  const mb = b ?? {}
  const ids = [...new Set([...Object.keys(ma), ...Object.keys(mb)])].filter(isSafeKey).sort(cmpStr)
  for (const id of ids) {
    const da = hasOwn(ma, id) ? ma[id] : undefined
    const db = hasOwn(mb, id) ? mb[id] : undefined
    out[id] = da && db ? mesclarDiscovery(da, db, recebidoVence, empateCarimbo) : canonicalizeDiscovery((da ?? db)!)
  }
  return out
}

function mesclarDiaryEntry(
  a: DiaryEntry,
  b: DiaryEntry,
  recebidoVence: boolean,
  empateCarimbo: boolean,
): DiaryEntry {
  const pref = empateCarimbo
    ? (cmpStr(a.detail, b.detail) <= 0 ? a : b)
    : (recebidoVence ? b : a)
  const outro = pref === a ? b : a
  const t = a.t > 0 && b.t > 0 ? Math.min(a.t, b.t) : Math.max(a.t, b.t)
  const npcId = pref.npcId ?? outro.npcId
  const place = pref.place ?? outro.place
  const targetCity = pref.targetCity ?? outro.targetCity
  const resolved = Boolean(a.resolved || b.resolved)
  return {
    id: a.id,
    city: pref.city,
    kind: pref.kind,
    title: pref.title,
    detail: pref.detail,
    ...(npcId ? { npcId } : {}),
    ...(place ? { place } : {}),
    ...(targetCity ? { targetCity } : {}),
    t,
    ...(resolved ? { resolved: true } : {}),
  }
}

function mesclarDiary(
  a: DiaryStore | undefined,
  b: DiaryStore | undefined,
  recebidoVence: boolean,
  empateCarimbo: boolean,
): DiaryStore | undefined {
  const byId = new Map<string, DiaryEntry>()
  for (const e of a?.entries ?? []) byId.set(e.id, e)
  for (const e of b?.entries ?? []) {
    const prev = byId.get(e.id)
    byId.set(e.id, prev ? mesclarDiaryEntry(prev, e, recebidoVence, empateCarimbo) : e)
  }
  if (byId.size === 0) return undefined
  return canonicalizeDiary({ v: DIARY_SCHEMA, entries: [...byId.values()] })
}

function mesclarInteriorsMap(
  a: Record<string, SavedCityInteriors> | undefined,
  b: Record<string, SavedCityInteriors> | undefined,
  recebidoVence: boolean,
  presenca: PresencaParcial,
  cidadeServidor: string | undefined,
  cidadeRecebido: string | undefined,
): Record<string, SavedCityInteriors> {
  const out: Record<string, SavedCityInteriors> = {}
  const ma = a ?? {}
  const mb = b ?? {}
  const cities = [...new Set([...Object.keys(ma), ...Object.keys(mb)])].filter(isSafeKey).sort(cmpStr)
  const normCityA = cidadeServidor?.trim().toLowerCase()
  const normCityB = cidadeRecebido?.trim().toLowerCase()

  for (const city of cities) {
    const ia = hasOwn(ma, city) ? ma[city] : undefined
    const ib = hasOwn(mb, city) ? mb[city] : undefined
    const visited = sortedUniqueStrings([...(ia?.visited ?? []), ...(ib?.visited ?? [])])
    const inspected = sortedUniqueStrings([...(ia?.inspected ?? []), ...(ib?.inspected ?? [])])

    let active: SavedActiveInterior | undefined
    if (!presenca.temInteriors) {
      // Atualização parcial sem interiors não sobrescreve a sessão ativa do servidor.
      active = ia?.active
    } else if (recebidoVence) {
      if (ib || presenca.cidadesInteriors.has(city)) active = ib?.active
      else if (presenca.ehJogoCompleto && normCityB === city) active = undefined
      else active = ia?.active
    } else {
      if (ia) active = ia.active
      else if (normCityA === city) active = undefined
      else active = ib?.active
    }

    const merged = canonicalizeCityInteriors({
      ...(active ? { active } : {}),
      visited,
      inspected,
    })
    if (hasCityInteriorsData(merged)) out[city] = merged
  }
  return out
}

function mesclarEloCena(a: EloCena, b: EloCena, permitirUltimo: boolean): EloCena {
  const diff = diasEntre(a.dia, b.dia)
  const dia = Number.isFinite(diff) && diff > 0 ? b.dia : a.dia
  const vezes = Math.max(a.vezes, b.vezes)
  if (!permitirUltimo) return { dia, vezes }

  let ultimo: string | undefined
  for (const cand of [a.ultimo, b.ultimo]) {
    if (!cand) continue
    const dFromDia = diasEntre(dia, cand)
    if (!Number.isFinite(dFromDia) || !(dFromDia > 0)) continue
    if (!ultimo || diasEntre(ultimo, cand) > 0) ultimo = cand
  }
  return ultimo ? { dia, vezes, ultimo } : { dia, vezes }
}

function mesclarElo(a: EloHero | undefined, b: EloHero | undefined): EloHero | undefined {
  const ea = canonicalizeElo(a)
  const eb = canonicalizeElo(b)
  if (!ea && !eb) return undefined
  if (!ea) return eb
  if (!eb) return ea

  const pontos: Record<string, number> = {}
  for (const lang of [...new Set([...Object.keys(ea.pontos), ...Object.keys(eb.pontos)])].filter(isSafeKey).sort(cmpStr)) {
    pontos[lang] = Math.max(
      hasOwn(ea.pontos, lang) ? ea.pontos[lang] : 0,
      hasOwn(eb.pontos, lang) ? eb.pontos[lang] : 0,
    )
  }

  let dia: string | undefined
  let pares: string[] = []
  if (ea.dia && eb.dia) {
    const diff = diasEntre(ea.dia, eb.dia)
    if (diff === 0) {
      dia = ea.dia
      pares = sortedUniqueStrings([...(ea.pares ?? []), ...(eb.pares ?? [])])
    } else if (diff > 0) {
      dia = eb.dia
      pares = sortedUniqueStrings(eb.pares ?? [])
    } else {
      dia = ea.dia
      pares = sortedUniqueStrings(ea.pares ?? [])
    }
  } else if (ea.dia) {
    dia = ea.dia
    pares = sortedUniqueStrings(ea.pares ?? [])
  } else if (eb.dia) {
    dia = eb.dia
    pares = sortedUniqueStrings(eb.pares ?? [])
  }

  const historico: Record<string, EloCena> = {}
  const histKeys = [
    ...new Set([...Object.keys(ea.historico ?? {}), ...Object.keys(eb.historico ?? {})]),
  ].filter(isSafeKey).sort(cmpStr)
  for (const k of histKeys) {
    const ha = ea.historico && hasOwn(ea.historico, k) ? ea.historico[k] : undefined
    const hb = eb.historico && hasOwn(eb.historico, k) ? eb.historico[k] : undefined
    historico[k] = ha && hb ? mesclarEloCena(ha, hb, true) : { ...(ha ?? hb)! }
  }

  const frases: Record<string, EloCena> = {}
  const fraseKeys = [
    ...new Set([...Object.keys(ea.frases ?? {}), ...Object.keys(eb.frases ?? {})]),
  ].filter(isSafeKey).sort(cmpStr)
  for (const k of fraseKeys) {
    const fa = ea.frases && hasOwn(ea.frases, k) ? ea.frases[k] : undefined
    const fb = eb.frases && hasOwn(eb.frases, k) ? eb.frases[k] : undefined
    frases[k] = fa && fb ? mesclarEloCena(fa, fb, false) : { ...(fa ?? fb)! }
  }

  const palavras = sortedUniqueStrings([...(ea.palavras ?? []), ...(eb.palavras ?? [])])

  return canonicalizeElo({
    pontos,
    ...(dia && pares.length ? { dia, pares } : {}),
    ...(Object.keys(historico).length ? { historico } : {}),
    ...(palavras.length ? { palavras } : {}),
    ...(Object.keys(frases).length ? { frases } : {}),
  })
}

function mesclarItemProvenance(
  a: Record<string, ItemProvenance[]> | undefined,
  b: Record<string, ItemProvenance[]> | undefined,
): Record<string, ItemProvenance[]> | undefined {
  const ma = a ?? {}
  const mb = b ?? {}
  const ids = [...new Set([...Object.keys(ma), ...Object.keys(mb)])].filter(isSafeKey).sort(cmpStr)
  const out: Record<string, ItemProvenance[]> = {}
  for (const id of ids) {
    const seen = new Map<string, ItemProvenance>()
    for (const p of [...(hasOwn(ma, id) ? ma[id] : []), ...(hasOwn(mb, id) ? mb[id] : [])]) {
      const clean: ItemProvenance = {
        city: p.city,
        ...(p.npc ? { npc: p.npc } : {}),
        story: p.story,
        ...(p.note ? { note: p.note } : {}),
      }
      seen.set(provenanceKey(clean), clean)
    }
    const list = [...seen.entries()].sort(([ka], [kb]) => cmpStr(ka, kb)).map(([, p]) => p)
    if (list.length) out[id] = list
  }
  return Object.keys(out).length ? out : undefined
}

function mesclarItems(
  a: Hero,
  b: Hero,
  recebidoVence: boolean,
  presenca: PresencaParcial,
): Record<string, number> {
  if (!presenca.temHeroItems) return { ...a.items }
  const out: Record<string, number> = {}
  const ids = [...new Set([...Object.keys(a.items), ...Object.keys(b.items)])].filter(isSafeKey).sort(cmpStr)
  for (const id of ids) {
    const hasA = hasOwn(a.items, id)
    const hasB = hasOwn(b.items, id)
    if (hasA && hasB) {
      // Item presente nos dois lados (consumível modificado/entregue ou reabastecido): vence o mais recente.
      out[id] = recebidoVence ? b.items[id] : a.items[id]
      continue
    }
    if (hasA && !hasB) {
      // Se o lado mais recente já possuía procedência desse item e removeu a chave ao consumir o último, respeita o consumo.
      const bConhecia = Boolean(b.itemProvenance && hasOwn(b.itemProvenance, id))
      if (recebidoVence && bConhecia) continue
      out[id] = a.items[id]
      continue
    }
    if (!hasA && hasB) {
      const aConhecia = Boolean(a.itemProvenance && hasOwn(a.itemProvenance, id))
      if (!recebidoVence && aConhecia) continue
      out[id] = b.items[id]
    }
  }
  return out
}

function mesclarHero(
  a: Hero | undefined,
  b: Hero | undefined,
  recebidoVence: boolean,
  presenca: PresencaParcial,
): Hero | undefined {
  if (!a && !b) return undefined
  if (!a) return canonicalizeHero(b!)
  if (!b) return canonicalizeHero(a)

  const stats = Object.fromEntries(
    STATS.map(s => [s, Math.max(a.stats[s], b.stats[s])]),
  ) as Hero['stats']

  const jobs: Record<string, number> = {}
  for (const k of [...new Set([...Object.keys(a.jobs), ...Object.keys(b.jobs)])].filter(isSafeKey).sort(cmpStr)) {
    jobs[k] = Math.max(hasOwn(a.jobs, k) ? a.jobs[k] : 0, hasOwn(b.jobs, k) ? b.jobs[k] : 0)
  }

  const friends: Record<string, number> = {}
  for (const k of [...new Set([...Object.keys(a.friends), ...Object.keys(b.friends)])].filter(isSafeKey).sort(cmpStr)) {
    friends[k] = Math.max(hasOwn(a.friends, k) ? a.friends[k] : 0, hasOwn(b.friends, k) ? b.friends[k] : 0)
  }

  const money = recebidoVence && presenca.temHeroMoney ? b.money : a.money
  const city = recebidoVence && presenca.temHeroCity ? b.city : a.city
  const job = recebidoVence && presenca.temHeroJob ? b.job : a.job
  const itemProvenance = mesclarItemProvenance(a.itemProvenance, b.itemProvenance)
  const elo = mesclarElo(a.elo, b.elo)
  const items = mesclarItems(a, b, recebidoVence, presenca)

  return canonicalizeHero({
    level: Math.max(a.level, b.level),
    xp: Math.max(a.xp, b.xp),
    money,
    stats,
    job,
    jobs,
    skills: sortedUniqueStrings([...a.skills, ...b.skills]),
    items,
    ...(itemProvenance ? { itemProvenance } : {}),
    collection: sortedUniqueStrings([...a.collection, ...b.collection]),
    friends,
    city,
    ...(elo ? { elo } : {}),
  })
}

function mesclarPreferencias(
  a: PreferenciasConta,
  b: PreferenciasConta,
  recebidoVence: boolean,
): PreferenciasConta {
  const carimbosVistos: Record<string, number> = {}
  const cities = [
    ...new Set([...Object.keys(a.carimbosVistos), ...Object.keys(b.carimbosVistos)]),
  ].filter(isSafeKey).sort(cmpStr)
  for (const city of cities) {
    carimbosVistos[city] = Math.max(
      hasOwn(a.carimbosVistos, city) ? a.carimbosVistos[city] : 0,
      hasOwn(b.carimbosVistos, city) ? b.carimbosVistos[city] : 0,
    )
  }

  const camadasRaw = recebidoVence ? (b.camadas ?? a.camadas) : (a.camadas ?? b.camadas)
  const camadas = camadasRaw ? { orig: camadasRaw.orig, rom: camadasRaw.rom, pt: camadasRaw.pt } : undefined
  const estiloAndar = recebidoVence
    ? (b.estiloAndar !== undefined ? b.estiloAndar : a.estiloAndar)
    : (a.estiloAndar !== undefined ? a.estiloAndar : b.estiloAndar)
  const conversaContinua = recebidoVence
    ? (b.conversaContinua !== undefined ? b.conversaContinua : a.conversaContinua)
    : (a.conversaContinua !== undefined ? a.conversaContinua : b.conversaContinua)

  return {
    ...(camadas ? { camadas } : {}),
    carimbosVistos,
    ...(estiloAndar !== undefined ? { estiloAndar } : {}),
    ...(conversaContinua !== undefined ? { conversaContinua } : {}),
  }
}

/**
 * Mescla determinística entre o save da conta no servidor (`servidor`) e um save recebido (`recebido`).
 * - Preserva 100% do progresso de união de ambos os lados (zero perda offline).
 * - Resolve escalares mutáveis pelo carimbo mais recente (`atualizadoEm`, ou `opts.recebidoMaisNovo`).
 * - Avança `atualizadoEm` monotonicamente e incrementa `revisao`.
 */
export function mesclarSaves(
  servidor: SaveConta | null,
  recebido: SaveConta | SaveContaParcial,
  opts: MesclarSavesOpcoes,
): SaveConta {
  const agoraLimpo = cleanTimestamp(opts?.agora, 0)
  const rec = normalizarSaveConta(recebido, agoraLimpo)
  const origemOpt = typeof opts?.origem === 'string' && opts.origem.trim() ? opts.origem.trim() : undefined

  if (!servidor) {
    const origem = origemOpt ?? rec.origem
    return {
      v: SAVE_CONTA_VERSAO,
      atualizadoEm: Math.max(rec.atualizadoEm, agoraLimpo),
      revisao: Math.min(Number.MAX_SAFE_INTEGER, rec.revisao + 1),
      ...(origem ? { origem } : {}),
      jogo: rec.jogo,
      preferencias: rec.preferencias,
    }
  }

  const srv = normalizarSaveConta(servidor, 0)
  const presenca = detectarPresencaParcial(recebido)
  const empateCarimbo = opts?.recebidoMaisNovo === undefined && rec.atualizadoEm === srv.atualizadoEm
  const recebidoVence = opts?.recebidoMaisNovo !== undefined
    ? opts.recebidoMaisNovo
    : rec.atualizadoEm >= srv.atualizadoEm

  const a = srv.jogo
  const b = rec.jogo

  const progresso = mesclarProgressoMap(a.progresso, b.progresso, recebidoVence, empateCarimbo)
  const world = mesclarWorldMap(a.world, b.world)
  reconcileProgressAndWorld(progresso, world)

  const sortedProfile = mesclarProfiles(a.profile, b.profile)

  const hero = mesclarHero(a.hero, b.hero, recebidoVence, presenca)
  const orders = mesclarOrdersMap(a.orders, b.orders, recebidoVence, empateCarimbo)
  const discoveries = mesclarDiscoveriesMap(a.discoveries, b.discoveries, recebidoVence, empateCarimbo)
  const tarefas = mesclarProgressoTarefas(a.tarefas, b.tarefas)
  const diary = mesclarDiary(a.diary, b.diary, recebidoVence, empateCarimbo)
  const interiors = mesclarInteriorsMap(
    a.interiors,
    b.interiors,
    recebidoVence,
    presenca,
    a.hero?.city,
    b.hero?.city,
  )

  const level = recebidoVence && presenca.temLevel
    ? b.level
    : (a.level ?? b.level)
  const relogio = recebidoVence && presenca.temRelogio
    ? b.relogio
    : (a.relogio ?? b.relogio)
  // A coordenada não pode pertencer a uma cidade diferente da cidade vencedora.
  const posicao = (recebidoVence ? [b.posicao, a.posicao] : [a.posicao, b.posicao])
    .find(p => p && (!hero || p.cidade === hero.city))
  const ultimaSessao = recebidoVence && presenca.temUltimaSessao
    ? b.ultimaSessao
    : (a.ultimaSessao ?? b.ultimaSessao)

  const jogo: SaveJogoSemVocab = {
    v: SAVE_VERSION,
    visitas: Math.max(a.visitas, b.visitas),
    lenaAmiga: a.lenaAmiga || b.lenaAmiga,
    lex: mesclarLex(a.lex, b.lex),
    ...(hero ? { hero } : {}),
    ...(level ? { level } : {}),
    profile: sortedProfile,
    interesses: sortedUniqueStrings([...a.interesses, ...b.interesses]),
    progresso,
    ...(Object.keys(world).length > 0 ? { world } : {}),
    ...(diary ? { diary } : {}),
    ...(Object.keys(orders).length > 0 ? { orders } : {}),
    ...(Object.keys(discoveries).length > 0 ? { discoveries } : {}),
    ...(temProgressoTarefas(tarefas) ? { tarefas } : {}),
    ...(Object.keys(interiors).length > 0 ? { interiors } : {}),
    ...(relogio !== undefined ? { relogio } : {}),
    ...(posicao ? { posicao } : {}),
    ...(ultimaSessao !== undefined ? { ultimaSessao } : {}),
  }

  const preferencias = mesclarPreferencias(srv.preferencias, rec.preferencias, recebidoVence)
  const atualizadoEm = Math.max(srv.atualizadoEm, rec.atualizadoEm, agoraLimpo)
  const revisao = Math.min(Number.MAX_SAFE_INTEGER, Math.max(srv.revisao, rec.revisao) + 1)
  const origem = origemOpt ?? (recebidoVence ? (rec.origem ?? srv.origem) : (srv.origem ?? rec.origem))

  return {
    v: SAVE_CONTA_VERSAO,
    atualizadoEm,
    revisao,
    ...(origem ? { origem } : {}),
    jogo,
    preferencias,
  }
}

function canonicalJsonValue(val: unknown): unknown {
  if (val === null || typeof val !== 'object') return val
  if (Array.isArray(val)) return val.map(canonicalJsonValue)
  const out: Record<string, unknown> = {}
  for (const k of Object.keys(val as Record<string, unknown>).sort(cmpStr)) {
    const v = (val as Record<string, unknown>)[k]
    if (v !== undefined) out[k] = canonicalJsonValue(v)
  }
  return out
}

function fmix32(h: number): number {
  let x = h >>> 0
  x ^= x >>> 16
  x = Math.imul(x, 0x85ebca6b) >>> 0
  x ^= x >>> 13
  x = Math.imul(x, 0xc2b2ae35) >>> 0
  x ^= x >>> 16
  return x >>> 0
}

function hash128(text: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  let h3 = 0x85ebca6b
  let h4 = 0xc2b2ae35
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ ((c + i) & 0xffff), 0x85ebca6b) >>> 0
    h3 = Math.imul(h3 ^ (c ^ (i >>> 1)), 0xc2b2ae35) >>> 0
    h4 = Math.imul(h4 ^ ((c << 5) ^ (c >>> 3) ^ i), 0x27d4eb2d) >>> 0
  }
  const hex = (n: number) => fmix32(n).toString(16).padStart(8, '0')
  return `v1:${text.length}:${hex(h1 ^ h2)}${hex(h2 ^ h3)}${hex(h3 ^ h4)}${hex(h4 ^ h1)}`
}

/**
 * Assinatura estável e determinística do conteúdo sincronizável (`jogo` sem `vocab` + `preferencias`).
 * Independe de `atualizadoEm`, `revisao`, `origem`, ordem de chaves/coleções de união e `vocab`.
 */
export function assinaturaSaveConta(
  save: SaveConta | SaveJogoSemVocab,
  prefs?: PreferenciasConta,
): string {
  const obj = parseJsonObject(save)
  const temJogo = Boolean(obj && 'jogo' in obj)
  const jogo = normalizarJogoSemVocab(temJogo ? obj!.jogo : save)
  const preferencias = normalizarPreferencias(
    prefs !== undefined
      ? prefs
      : temJogo
        ? obj!.preferencias
        : undefined,
  )
  const canon = JSON.stringify(canonicalJsonValue({ jogo, preferencias }))
  return hash128(canon)
}
