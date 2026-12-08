// Normalização e mescla determinística do SaveConta no servidor.
// Nota de integração (#736): a parte paralela t1 (#739) cria `src/core/save-sinc.ts` em outra branch.
// Para evitar conflito add/add na branch de integração `mission/736`, este módulo implementa o contrato
// compatível `SaveConta`, `normalizarSaveConta` e `mesclarSaves` usando os normalizadores puros de `src/core/`,
// pronto para ser substituído por re-export de `../src/core/save-sinc.ts` na integração (t4/t5).
import { normalizeDiary, type DiaryEntry, type DiaryStore } from '../src/core/diario.ts'
import { normalizeEloHero, type EloCena, type EloHero } from '../src/core/elos.ts'
import { normalizeInteriorsMap, type SavedCityInteriors } from '../src/core/interiores.ts'
import type { Lex } from '../src/core/lexicon.ts'
import {
  hasCityProgressData,
  migrate,
  normalizeDiscoveriesMap,
  normalizeOrdersMap,
  sanitizeCityProgress,
  SAVE_VERSION,
  SKILLS,
  type Assist,
  type CityProgress,
  type DiscoveryProgress,
  type DiscoveryStage,
  type Evidence,
  type OrderProgress,
  type OrderStage,
  type ProfileByLang,
  type SavedState,
} from '../src/core/pedagogia.ts'
import { normalizeHero, STATS, type Hero, type ItemProvenance } from '../src/core/rpg.ts'
import { normalizeWorldProgress, type CityProgress as StoryletCityProgress, type NpcMemory } from '../src/core/storylets.ts'
import { mergeVocab, vocabToLex } from '../src/core/vocab.ts'

export interface PreferenciasConta {
  camadas?: { orig: boolean; rom: boolean; pt: boolean }
  estiloAndar?: number
  conversaContinua?: boolean
  carimbosVistos?: Record<string, number>
}

export interface SaveConta {
  v: 1
  atualizadoEm: number
  aparelho?: string
  memoria: SavedState
  preferencias: PreferenciasConta
}

const CHAVES_PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype'])
const ORDEM_ORDER: Record<OrderStage, number> = { 'nao-iniciada': 0, 'pista-lida': 1, entregue: 2, concluida: 3 }
const ORDEM_DISCOVERY: Record<DiscoveryStage, number> = { 'nao-iniciada': 0, 'fonte-aberta': 1, 'destino-descoberto': 2, concluida: 3 }

const ehObjeto = (x: unknown): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x)
const inteiroNaoNegativo = (x: unknown): number | null =>
  typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : null
const uniao = (a: readonly string[] = [], b: readonly string[] = []): string[] => [...new Set([...a, ...b])]

function normalizarPreferencias(raw: unknown): PreferenciasConta {
  if (!ehObjeto(raw)) return {}
  const out: PreferenciasConta = {}
  if (ehObjeto(raw.camadas)) {
    const c = raw.camadas
    if (typeof c.orig === 'boolean' && typeof c.rom === 'boolean' && typeof c.pt === 'boolean') {
      out.camadas = { orig: c.orig, rom: c.rom, pt: c.pt }
    }
  }
  const estilo = inteiroNaoNegativo(raw.estiloAndar)
  if (estilo !== null) out.estiloAndar = estilo
  if (typeof raw.conversaContinua === 'boolean') out.conversaContinua = raw.conversaContinua
  if (ehObjeto(raw.carimbosVistos)) {
    const carimbos: Record<string, number> = {}
    for (const [k, v] of Object.entries(raw.carimbosVistos)) {
      const chave = k.trim()
      const n = inteiroNaoNegativo(v)
      if (chave && !CHAVES_PROIBIDAS.has(chave) && n !== null) carimbos[chave] = n
    }
    if (Object.keys(carimbos).length > 0) out.carimbosVistos = carimbos
  }
  return out
}

/** Normaliza e valida um `SaveConta` vindo de disco ou da rede. Retorna `null` se malformado. */
export function normalizarSaveConta(raw: unknown): SaveConta | null {
  if (!ehObjeto(raw)) return null
  if (raw.v !== undefined && raw.v !== 1) return null
  const temMemoria = raw.memoria !== undefined
  const temPrefs = raw.preferencias !== undefined
  if (!temMemoria && !temPrefs) return null
  if (temMemoria && !ehObjeto(raw.memoria) && typeof raw.memoria !== 'string') return null
  if (temPrefs && !ehObjeto(raw.preferencias)) return null

  const memoria = temMemoria ? migrate(raw.memoria) : migrate(null)
  const preferencias = normalizarPreferencias(raw.preferencias)
  const atualizadoEm = inteiroNaoNegativo(raw.atualizadoEm) ?? 0
  const aparelho = typeof raw.aparelho === 'string' && raw.aparelho.trim() ? raw.aparelho.trim().slice(0, 40) : undefined
  return {
    v: 1,
    atualizadoEm,
    ...(aparelho ? { aparelho } : {}),
    memoria,
    preferencias,
  }
}

function mesclarRegistroElo(
  a?: Record<string, EloCena>,
  b?: Record<string, EloCena>,
): Record<string, EloCena> | undefined {
  const chaves = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])
  const out: Record<string, EloCena> = {}
  for (const k of chaves) {
    if (CHAVES_PROIBIDAS.has(k)) continue
    const ea = a?.[k]
    const eb = b?.[k]
    if (!ea && eb) { out[k] = { ...eb }; continue }
    if (ea && !eb) { out[k] = { ...ea }; continue }
    if (!ea || !eb) continue
    const dia = ea.dia >= eb.dia ? ea.dia : eb.dia
    const vezes = Math.max(ea.vezes, eb.vezes)
    const ultimo = ea.ultimo && eb.ultimo ? (ea.ultimo >= eb.ultimo ? ea.ultimo : eb.ultimo) : (ea.ultimo ?? eb.ultimo)
    out[k] = ultimo && ultimo > dia ? { dia, vezes, ultimo } : { dia, vezes }
  }
  return Object.keys(out).length ? out : undefined
}

function mesclarElo(a?: EloHero, b?: EloHero): EloHero | undefined {
  if (!a && !b) return undefined
  if (!a) return normalizeEloHero(b)
  if (!b) return normalizeEloHero(a)
  const pontos: Record<string, number> = {}
  for (const k of new Set([...Object.keys(a.pontos), ...Object.keys(b.pontos)])) {
    if (CHAVES_PROIBIDAS.has(k)) continue
    pontos[k] = Math.max(a.pontos[k] ?? 0, b.pontos[k] ?? 0)
  }
  const dia = a.dia && b.dia ? (a.dia >= b.dia ? a.dia : b.dia) : (a.dia ?? b.dia)
  let pares: string[] | undefined
  if (dia) {
    if (a.dia === dia && b.dia === dia) pares = uniao(a.pares, b.pares)
    else if (a.dia === dia) pares = a.pares ? [...a.pares] : undefined
    else if (b.dia === dia) pares = b.pares ? [...b.pares] : undefined
  }
  const historico = mesclarRegistroElo(a.historico, b.historico)
  const frases = mesclarRegistroElo(a.frases, b.frases)
  const palavras = uniao(a.palavras, b.palavras)
  return normalizeEloHero({
    pontos,
    ...(dia ? { dia } : {}),
    ...(pares?.length ? { pares } : {}),
    ...(historico ? { historico } : {}),
    ...(palavras.length ? { palavras } : {}),
    ...(frases ? { frases } : {}),
  })
}

function mesclarProcedencia(
  a?: Record<string, ItemProvenance[]>,
  b?: Record<string, ItemProvenance[]>,
): Record<string, ItemProvenance[]> | undefined {
  const chaves = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])
  const out: Record<string, ItemProvenance[]> = {}
  for (const k of chaves) {
    if (CHAVES_PROIBIDAS.has(k)) continue
    const lista: ItemProvenance[] = []
    for (const entry of [...(a?.[k] ?? []), ...(b?.[k] ?? [])]) {
      if (!lista.some(e => e.city === entry.city && e.story === entry.story && (e.npc ?? '') === (entry.npc ?? '') && (e.note ?? '') === (entry.note ?? ''))) {
        lista.push({ ...entry })
      }
    }
    if (lista.length) out[k] = lista
  }
  return Object.keys(out).length ? out : undefined
}

function mesclarHeroi(a: Hero | undefined, b: Hero | undefined, bMaisRecente: boolean): Hero | undefined {
  if (!a && !b) return undefined
  if (!a) return normalizeHero(b, b!.city)
  if (!b) return normalizeHero(a, a.city)

  const level = Math.max(a.level, b.level)
  const xp = a.level > b.level ? a.xp : b.level > a.level ? b.xp : Math.max(a.xp, b.xp)
  const stats = { ...a.stats }
  for (const s of STATS) stats[s] = Math.max(a.stats[s] ?? 0, b.stats[s] ?? 0)

  const jobs: Record<string, number> = {}
  for (const k of new Set([...Object.keys(a.jobs), ...Object.keys(b.jobs)])) {
    if (!CHAVES_PROIBIDAS.has(k)) jobs[k] = Math.max(a.jobs[k] ?? 0, b.jobs[k] ?? 0)
  }
  const items: Record<string, number> = {}
  for (const k of new Set([...Object.keys(a.items), ...Object.keys(b.items)])) {
    if (!CHAVES_PROIBIDAS.has(k)) {
      const n = Math.max(a.items[k] ?? 0, b.items[k] ?? 0)
      if (n > 0) items[k] = n
    }
  }
  const friends: Record<string, number> = {}
  for (const k of new Set([...Object.keys(a.friends), ...Object.keys(b.friends)])) {
    if (!CHAVES_PROIBIDAS.has(k)) {
      const n = Math.max(a.friends[k] ?? 0, b.friends[k] ?? 0)
      if (n > 0) friends[k] = n
    }
  }
  const itemProvenance = mesclarProcedencia(a.itemProvenance, b.itemProvenance)
  const elo = mesclarElo(a.elo, b.elo)
  const city = bMaisRecente ? (b.city || a.city) : (a.city || b.city)
  const job = bMaisRecente ? (b.job || a.job) : (a.job || b.job)
  const money = bMaisRecente ? b.money : a.money

  return normalizeHero({
    level,
    xp,
    money,
    stats,
    job,
    jobs,
    skills: uniao(a.skills, b.skills),
    items,
    ...(itemProvenance ? { itemProvenance } : {}),
    collection: uniao(a.collection, b.collection),
    friends,
    city,
    ...(elo ? { elo } : {}),
  }, city)
}

function mesclarProfile(a: ProfileByLang, b: ProfileByLang): ProfileByLang {
  const out: ProfileByLang = {}
  for (const lang of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (CHAVES_PROIBIDAS.has(lang)) continue
    const pa = a[lang]
    const pb = b[lang]
    if (!pa && pb) { out[lang] = structuredClone(pb); continue }
    if (pa && !pb) { out[lang] = structuredClone(pa); continue }
    if (!pa || !pb) continue
    const merged = {} as ProfileByLang[string]
    for (const sk of SKILLS) {
      merged[sk] = {
        demonstrado: Math.max(pa[sk].demonstrado, pb[sk].demonstrado),
        exposicao: Math.max(pa[sk].exposicao, pb[sk].exposicao),
        ultimo: Math.max(pa[sk].ultimo, pb[sk].ultimo),
      }
    }
    out[lang] = merged
  }
  return out
}

function mesclarLex(a: Lex, b: Lex, doVocab: Lex): Lex {
  const out: Lex = {}
  for (const src of [a, b, doVocab]) {
    for (const [termo, l] of Object.entries(src)) {
      if (CHAVES_PROIBIDAS.has(termo) || !l) continue
      const prev = out[termo]
      out[termo] = prev
        ? {
            heard: Math.max(prev.heard, l.heard),
            understood: Math.max(prev.understood, l.understood),
            said: Math.max(prev.said, l.said),
            last: Math.max(prev.last, l.last),
          }
        : { ...l }
    }
  }
  return out
}

function mesclarEvidencias(a: readonly Evidence[], b: readonly Evidence[]): Evidence[] {
  const seen = new Set<string>()
  const out: Evidence[] = []
  for (const e of [...a, ...b]) {
    const key = `${e.challengeId}|${e.lang}|${e.skill}|${e.t}|${e.ok ? 1 : 0}|${e.firstTry ? 1 : 0}|${e.modalidade ?? ''}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ ...e, assists: [...e.assists] })
  }
  return out.sort((x, y) => x.t - y.t)
}

function mesclarAssisteMapa(
  a?: Record<string, Assist[]>,
  b?: Record<string, Assist[]>,
): Record<string, Assist[]> | undefined {
  const chaves = new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])
  const out: Record<string, Assist[]> = {}
  for (const k of chaves) {
    if (CHAVES_PROIBIDAS.has(k)) continue
    const lista = [...new Set([...(a?.[k] ?? []), ...(b?.[k] ?? [])])]
    if (lista.length) out[k] = lista
  }
  return Object.keys(out).length ? out : undefined
}

function mesclarProgresso(
  a: Record<string, CityProgress>,
  b: Record<string, CityProgress>,
  bMaisRecente: boolean,
): Record<string, CityProgress> {
  const out: Record<string, CityProgress> = {}
  for (const city of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (CHAVES_PROIBIDAS.has(city)) continue
    const pa = a[city]
    const pb = b[city]
    if (!pa && pb) { out[city] = sanitizeCityProgress(pb); continue }
    if (pa && !pb) { out[city] = sanitizeCityProgress(pa); continue }
    if (!pa || !pb) continue

    const savedByChallenge: Record<string, string[]> = {}
    for (const cid of new Set([...Object.keys(pa.savedByChallenge), ...Object.keys(pb.savedByChallenge)])) {
      if (CHAVES_PROIBIDAS.has(cid)) continue
      const termos = uniao(pa.savedByChallenge[cid], pb.savedByChallenge[cid])
      if (termos.length) savedByChallenge[cid] = termos
    }
    const choiceReasons = bMaisRecente
      ? { ...pa.choiceReasons, ...pb.choiceReasons }
      : { ...pb.choiceReasons, ...pa.choiceReasons }
    const challengeAssists = mesclarAssisteMapa(pa.challengeAssists, pb.challengeAssists)

    const clean = sanitizeCityProgress({
      flags: uniao(pa.flags, pb.flags),
      boat: pa.boat === 'devolvido' || pb.boat === 'devolvido' ? 'devolvido' : 'antes',
      evidence: mesclarEvidencias(pa.evidence, pb.evidence),
      savedByChallenge,
      choiceReasons,
      ...(challengeAssists ? { challengeAssists } : {}),
    })
    if (hasCityProgressData(clean)) out[city] = clean
  }
  return out
}

function mesclarNpcMemory(a: NpcMemory, b: NpcMemory): NpcMemory {
  return {
    affinity: Math.max(a.affinity, b.affinity),
    tags: uniao(a.tags, b.tags),
    priceDelta: Math.min(a.priceDelta, b.priceDelta),
    clues: uniao(a.clues, b.clues),
    completed: uniao(a.completed, b.completed),
    interactions: Math.max(a.interactions, b.interactions),
  }
}

function mesclarWorld(
  a?: Record<string, StoryletCityProgress>,
  b?: Record<string, StoryletCityProgress>,
): Record<string, StoryletCityProgress> | undefined {
  if (!a && !b) return undefined
  const out: Record<string, StoryletCityProgress> = {}
  for (const city of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (CHAVES_PROIBIDAS.has(city)) continue
    const wa = a?.[city]
    const wb = b?.[city]
    if (!wa && wb) { out[city] = structuredClone(wb); continue }
    if (wa && !wb) { out[city] = structuredClone(wa); continue }
    if (!wa || !wb) continue

    const npcMemory: Record<string, NpcMemory> = {}
    for (const npc of new Set([...Object.keys(wa.npcMemory), ...Object.keys(wb.npcMemory)])) {
      if (CHAVES_PROIBIDAS.has(npc)) continue
      const ma = wa.npcMemory[npc]
      const mb = wb.npcMemory[npc]
      npcMemory[npc] = ma && mb ? mesclarNpcMemory(ma, mb) : structuredClone((ma ?? mb)!)
    }
    const attemptedNodes = uniao(wa.attemptedNodes, wb.attemptedNodes)
    const challengeAssists = mesclarAssisteMapa(wa.challengeAssists, wb.challengeAssists)
    out[city] = {
      flags: uniao(wa.flags, wb.flags),
      completedStorylets: uniao(wa.completedStorylets, wb.completedStorylets),
      npcMemory,
      ...(attemptedNodes.length ? { attemptedNodes } : {}),
      ...(challengeAssists ? { challengeAssists } : {}),
    }
  }
  const norm = normalizeWorldProgress(out)
  return Object.keys(norm).length ? norm : undefined
}

function mesclarDiary(a?: DiaryStore, b?: DiaryStore): DiaryStore | undefined {
  if (!a && !b) return undefined
  const porId = new Map<string, DiaryEntry>()
  for (const e of [...(a?.entries ?? []), ...(b?.entries ?? [])]) {
    const prev = porId.get(e.id)
    if (!prev) {
      porId.set(e.id, { ...e })
      continue
    }
    const base = e.t >= prev.t ? e : prev
    porId.set(e.id, {
      ...base,
      t: Math.max(prev.t, e.t),
      ...(prev.resolved || e.resolved ? { resolved: true } : {}),
    })
  }
  const norm = normalizeDiary({ v: 1, entries: [...porId.values()] })
  return norm.entries.length > 0 ? norm : undefined
}

function mesclarOrders(
  a?: Record<string, OrderProgress>,
  b?: Record<string, OrderProgress>,
): Record<string, OrderProgress> | undefined {
  if (!a && !b) return undefined
  const out: Record<string, OrderProgress> = {}
  for (const id of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (CHAVES_PROIBIDAS.has(id)) continue
    const oa = a?.[id]
    const ob = b?.[id]
    if (!oa && ob) { out[id] = structuredClone(ob); continue }
    if (oa && !ob) { out[id] = structuredClone(oa); continue }
    if (!oa || !ob) continue
    const bVence = ORDEM_ORDER[ob.stage] !== ORDEM_ORDER[oa.stage]
      ? ORDEM_ORDER[ob.stage] > ORDEM_ORDER[oa.stage]
      : ob.updatedAt >= oa.updatedAt
    const prim = bVence ? ob : oa
    const sec = bVence ? oa : ob
    out[id] = {
      ...structuredClone(prim),
      inspectedOptions: uniao(oa.inspectedOptions, ob.inspectedOptions),
      clueConsultCount: Math.max(oa.clueConsultCount, ob.clueConsultCount),
      wrongAttempts: Math.max(oa.wrongAttempts, ob.wrongAttempts),
      mistakes: Math.max(oa.mistakes, ob.mistakes),
      firstTry: oa.firstTry && ob.firstTry,
      deliveredFirstTry: oa.deliveredFirstTry && ob.deliveredFirstTry,
      clueAssists: [...new Set([...oa.clueAssists, ...ob.clueAssists])],
      counterAssists: [...new Set([...oa.counterAssists, ...ob.counterAssists])],
      audioVerified: {
        ...(prim.audioVerified.clue ?? sec.audioVerified.clue ? { clue: prim.audioVerified.clue ?? sec.audioVerified.clue } : {}),
        ...(prim.audioVerified.counter ?? sec.audioVerified.counter ? { counter: prim.audioVerified.counter ?? sec.audioVerified.counter } : {}),
      },
      rewarded: {
        ...(oa.rewarded.clue || ob.rewarded.clue ? { clue: true } : {}),
        ...(oa.rewarded.counter || ob.rewarded.counter ? { counter: true } : {}),
        ...(oa.rewarded.return || ob.rewarded.return ? { return: true } : {}),
      },
      completedVariants: uniao(oa.completedVariants, ob.completedVariants),
      updatedAt: Math.max(oa.updatedAt, ob.updatedAt),
    }
  }
  const norm = normalizeOrdersMap(out)
  return Object.keys(norm).length ? norm : undefined
}

function mesclarDiscoveries(
  a?: Record<string, DiscoveryProgress>,
  b?: Record<string, DiscoveryProgress>,
): Record<string, DiscoveryProgress> | undefined {
  if (!a && !b) return undefined
  const out: Record<string, DiscoveryProgress> = {}
  for (const id of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (CHAVES_PROIBIDAS.has(id)) continue
    const da = a?.[id]
    const db = b?.[id]
    if (!da && db) { out[id] = structuredClone(db); continue }
    if (da && !db) { out[id] = structuredClone(da); continue }
    if (!da || !db) continue
    const bVence = ORDEM_DISCOVERY[db.stage] !== ORDEM_DISCOVERY[da.stage]
      ? ORDEM_DISCOVERY[db.stage] > ORDEM_DISCOVERY[da.stage]
      : db.updatedAt >= da.updatedAt
    const prim = bVence ? db : da
    out[id] = {
      ...structuredClone(prim),
      inspectedSource: da.inspectedSource || db.inspectedSource,
      inspectedTargets: uniao(da.inspectedTargets, db.inspectedTargets),
      hintUsed: da.hintUsed || db.hintUsed,
      wrongAttempts: Math.max(da.wrongAttempts, db.wrongAttempts),
      wrongArrivals: Math.max(da.wrongArrivals, db.wrongArrivals),
      firstTry: da.firstTry && db.firstTry,
      resolvedFirstTry: da.resolvedFirstTry && db.resolvedFirstTry,
      assists: [...new Set([...da.assists, ...db.assists])],
      rewarded: {
        ...(da.rewarded.discover || db.rewarded.discover ? { discover: true } : {}),
        ...(da.rewarded.arrival || db.rewarded.arrival ? { arrival: true } : {}),
      },
      completedVariants: uniao(da.completedVariants, db.completedVariants),
      updatedAt: Math.max(da.updatedAt, db.updatedAt),
    }
  }
  const norm = normalizeDiscoveriesMap(out)
  return Object.keys(norm).length ? norm : undefined
}

function mesclarInteriors(
  a: Record<string, SavedCityInteriors> | undefined,
  b: Record<string, SavedCityInteriors> | undefined,
  bMaisRecente: boolean,
): Record<string, SavedCityInteriors> | undefined {
  if (!a && !b) return undefined
  const out: Record<string, SavedCityInteriors> = {}
  for (const city of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (CHAVES_PROIBIDAS.has(city)) continue
    const ia = a?.[city]
    const ib = b?.[city]
    if (!ia && ib) { out[city] = structuredClone(ib); continue }
    if (ia && !ib) { out[city] = structuredClone(ia); continue }
    if (!ia || !ib) continue
    const active = bMaisRecente ? ib.active : ia.active
    out[city] = {
      ...(active ? { active: structuredClone(active) } : {}),
      visited: uniao(ia.visited, ib.visited),
      inspected: uniao(ia.inspected, ib.inspected),
    }
  }
  const norm = normalizeInteriorsMap(out)
  return Object.keys(norm).length ? norm : undefined
}

function mesclarPreferencias(
  a: PreferenciasConta,
  b: PreferenciasConta,
  bMaisRecente: boolean,
): PreferenciasConta {
  const out: PreferenciasConta = {}
  const camadas = bMaisRecente ? (b.camadas ?? a.camadas) : (a.camadas ?? b.camadas)
  if (camadas) out.camadas = { ...camadas }
  const estiloAndar = bMaisRecente ? (b.estiloAndar ?? a.estiloAndar) : (a.estiloAndar ?? b.estiloAndar)
  if (estiloAndar !== undefined) out.estiloAndar = estiloAndar
  const conversaContinua = bMaisRecente
    ? (b.conversaContinua ?? a.conversaContinua)
    : (a.conversaContinua ?? b.conversaContinua)
  if (conversaContinua !== undefined) out.conversaContinua = conversaContinua

  if (a.carimbosVistos || b.carimbosVistos) {
    const carimbos: Record<string, number> = {}
    for (const k of new Set([...Object.keys(a.carimbosVistos ?? {}), ...Object.keys(b.carimbosVistos ?? {})])) {
      if (CHAVES_PROIBIDAS.has(k)) continue
      carimbos[k] = Math.max(a.carimbosVistos?.[k] ?? 0, b.carimbosVistos?.[k] ?? 0)
    }
    if (Object.keys(carimbos).length > 0) out.carimbosVistos = carimbos
  }
  return out
}

/**
 * Mescla determinística por campo entre o save da conta e o save enviado pelo aparelho.
 * - União/máximo para progresso por cidade, storylets, diário, encomendas, descobertas, coleção,
 *   vocabulário, perfil, elos, interiores visitados e carimbos vistos.
 * - Mais recente para cidade atual, dinheiro, profissão ativa, nível CEFR, relógio, interior ativo e preferências.
 * - Carimbo final sempre assinado pelo relógio do servidor (`agora`).
 */
export function mesclarSaves(
  atual: SaveConta | null | undefined,
  recebido: SaveConta,
  agora: number,
  aparelho?: string,
): SaveConta {
  const b = normalizarSaveConta(recebido) ?? { v: 1 as const, atualizadoEm: 0, memoria: migrate(null), preferencias: {} }
  const origem = (aparelho?.trim() || b.aparelho || atual?.aparelho || '').slice(0, 40) || undefined
  if (!atual) {
    return {
      v: 1,
      atualizadoEm: agora,
      ...(origem ? { aparelho: origem } : {}),
      memoria: structuredClone(b.memoria),
      preferencias: structuredClone(b.preferencias),
    }
  }
  const a = normalizarSaveConta(atual)
  if (!a) {
    return {
      v: 1,
      atualizadoEm: agora,
      ...(origem ? { aparelho: origem } : {}),
      memoria: structuredClone(b.memoria),
      preferencias: structuredClone(b.preferencias),
    }
  }

  const tA = a.atualizadoEm || a.memoria.ultimaSessao || 0
  const tB = b.atualizadoEm || b.memoria.ultimaSessao || agora
  const bMaisRecente = tB >= tA

  const vocab = mergeVocab(a.memoria.vocab, b.memoria.vocab)
  const lex = mesclarLex(a.memoria.lex, b.memoria.lex, vocabToLex(vocab))
  const hero = mesclarHeroi(a.memoria.hero, b.memoria.hero, bMaisRecente)
  const level = bMaisRecente ? (b.memoria.level ?? a.memoria.level) : (a.memoria.level ?? b.memoria.level)
  const profile = mesclarProfile(a.memoria.profile, b.memoria.profile)
  const progresso = mesclarProgresso(a.memoria.progresso, b.memoria.progresso, bMaisRecente)
  const world = mesclarWorld(a.memoria.world, b.memoria.world)
  const diary = mesclarDiary(a.memoria.diary, b.memoria.diary)
  const orders = mesclarOrders(a.memoria.orders, b.memoria.orders)
  const discoveries = mesclarDiscoveries(a.memoria.discoveries, b.memoria.discoveries)
  const interiors = mesclarInteriors(a.memoria.interiors, b.memoria.interiors, bMaisRecente)
  const relogio = bMaisRecente ? (b.memoria.relogio ?? a.memoria.relogio) : (a.memoria.relogio ?? b.memoria.relogio)
  const ultimaSessao = Math.max(a.memoria.ultimaSessao ?? 0, b.memoria.ultimaSessao ?? 0)

  const memoria: SavedState = {
    v: SAVE_VERSION,
    visitas: Math.max(a.memoria.visitas, b.memoria.visitas),
    lenaAmiga: a.memoria.lenaAmiga || b.memoria.lenaAmiga,
    lex,
    ...(hero ? { hero } : {}),
    ...(level ? { level } : {}),
    profile,
    vocab,
    interesses: uniao(a.memoria.interesses, b.memoria.interesses),
    progresso,
    ...(world ? { world } : {}),
    ...(diary ? { diary } : {}),
    ...(orders ? { orders } : {}),
    ...(discoveries ? { discoveries } : {}),
    ...(interiors ? { interiors } : {}),
    ...(relogio !== undefined ? { relogio } : {}),
    ...(ultimaSessao > 0 ? { ultimaSessao } : {}),
  }

  return {
    v: 1,
    atualizadoEm: Math.max(agora, a.atualizadoEm),
    ...(origem ? { aparelho: origem } : {}),
    memoria,
    preferencias: mesclarPreferencias(a.preferencias, b.preferencias, bMaisRecente),
  }
}
