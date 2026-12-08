// A conta no aparelho (07/12): espelho da partida, save completo, fila de envio e livro local do aprendizado.
// Tudo que o jogador faz com o idioma (turno, cena, prática do Caderno, revisão) e o save completo do jogo
// (memória + preferências) entram aqui primeiro, aparecem na tela na hora e sincronizam nos dois sentidos com a
// conta quando houver rede: ao abrir, em intervalo fixo, ao voltar para a aba/app, ao voltar a conexão e ao sair.
// Não depende de abrir morador nenhum. O estado dito ao jogador é o estado real:
// "salvo neste aparelho" (ainda sem conta) · "aguardando sincronização" (há pendência) · "sincronizado".
import { juntarEpisodios, langDe, normalizarLivro, registrarNoLivro, resumoPeriodo, tentativaDe, type Amostras, type DetalheItem, type Episodio, type Habilidade, type Livro, type Marco, type NomeMarco, type ResumoPeriodo } from '../core/conversa/livro.ts'
import { registrar as registrarNoMotor } from '../core/conversa/motor.ts'
import type { ErroRegistrado, Evidencia } from '../core/conversa/tipos.ts'
import { normalizarPartida, type Partida } from '../core/conversa/turno.ts'
import { normalizeDiary, type DiaryEntry, type DiaryStore } from '../core/diario.ts'
import { discoveryRewardFlags, restoreDiscoveries, type DiscoveryDef } from '../core/descobertas.ts'
import { normalizeEloHero, type EloCena, type EloHero } from '../core/elos.ts'
import { orderRewardFlags, restoreOrders, type OrderDef } from '../core/encomendas.ts'
import type { Game } from '../core/game.ts'
import { normalizeInteriorsMap, type SavedCityInteriors } from '../core/interiores.ts'
import type { Lex } from '../core/lexicon.ts'
import {
  emptyLangProfile,
  hasCityProgressData,
  migrate,
  normalizeDiscoveriesMap,
  normalizeOrdersMap,
  sanitizeCityProgress,
  sanitizeTheoFlags,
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
} from '../core/pedagogia.ts'
import { normalizeHero, STATS, type Hero, type ItemProvenance } from '../core/rpg.ts'
import { expandClueAliases, normalizeWorldProgress, type CityProgress as StoryletCityProgress, type NpcMemory } from '../core/storylets.ts'
import { agoraJogo, ESCALA_TEMPO } from '../core/tempo.ts'
import { LEVELS } from '../core/types.ts'
import { mergeVocab, normalizeVocabStore, vocabToLex, type VocabStore } from '../core/vocab.ts'
import { lerAmbienteApp } from './app-ambiente.ts'
import { ehChaveDadoLocal, gravarDadoLocal, type PonteDadosLocais, type PreferenciasLocais } from './dados-locais.ts'

const CHAVE_PARTIDA = 'jogo-idiomas:conversa' as const
const CHAVE_FILA = 'jogo-idiomas:fila' as const
const CHAVE_CONTA = 'jogo-idiomas:conta' as const
const chaveLivro = (lang: string) => `jogo-idiomas:livro:${lang}`
/** Tempo máximo de espera do servidor (#657): sem internet, a conta segue no aparelho sem travar. */
export const TIMEOUT_CONTA_MS = 5000
/** Debounce curto para agrupar alterações frequentes de save antes de subir `PUT /conta/save`. */
export const DEBOUNCE_SAVE_MS = 2500
/** Intervalo periódico padrão para baixar novidades de outros aparelhos enquanto visível e online. */
export const INTERVALO_PULL_PADRAO_MS = 60_000
/**
 * Teto de cada pedido em fatias, em bytes. Evidências, relações e vocabulário vão em fatias menores que 64 KB.
 */
const TETO_PEDIDO = 44_000
/** Margem segura abaixo do teto de 64 KB imposto pelo navegador em `fetch(..., { keepalive: true })`. */
const TETO_KEEPALIVE = 56_000
const TETO_FILA = 4000
const CHAVES_PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype'])
const ORDEM_ORDER: Record<OrderStage, number> = { 'nao-iniciada': 0, 'pista-lida': 1, entregue: 2, concluida: 3 }
const ORDEM_DISCOVERY: Record<DiscoveryStage, number> = { 'nao-iniciada': 0, 'fonte-aberta': 1, 'destino-descoberto': 2, concluida: 3 }

const bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length
const ehObjeto = (x: unknown): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x)
const inteiroNaoNegativo = (x: unknown): number | null =>
  typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : null
const uniao = (a: readonly string[] = [], b: readonly string[] = []): string[] => [...new Set([...a, ...b])]

/** Parte uma lista em fatias que cabem no teto (um item maior que o teto vai sozinho). */
function fatiar<T>(itens: readonly T[], teto = TETO_PEDIDO): T[][] {
  const out: T[][] = []
  let atual: T[] = [], peso = 0
  for (const it of itens) {
    const b = bytes(it) + 1
    if (atual.length && peso + b > teto) { out.push(atual); atual = []; peso = 0 }
    atual.push(it); peso += b
  }
  if (atual.length) out.push(atual)
  return out
}

export type PreferenciasConta = PreferenciasLocais

/** Contrato de save completo sincronizado com a conta (`server/save-conta.ts`). */
export interface SaveConta {
  v: 1
  atualizadoEm: number
  aparelho?: string
  memoria: SavedState
  preferencias: PreferenciasConta
}

export interface InfoSaveConta {
  /** `true` quando o save recebido da conta traz diferenças em relação ao estado local. */
  mudou: boolean
  /** Nome do aparelho de origem que gerou o save, quando informado pela conta. */
  origem?: string
}

function normalizarPreferenciasConta(raw: unknown): PreferenciasConta {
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

/** Valida e normaliza um `SaveConta` vindo da rede ou do aparelho; devolve `null` se malformado. */
export function normalizarSaveConta(raw: unknown): SaveConta | null {
  if (!ehObjeto(raw)) return null
  if (raw.v !== undefined && raw.v !== 1) return null
  const temMemoria = raw.memoria !== undefined
  const temPrefs = raw.preferencias !== undefined
  if (!temMemoria && !temPrefs) return null
  if (temMemoria && !ehObjeto(raw.memoria) && typeof raw.memoria !== 'string') return null
  if (temPrefs && !ehObjeto(raw.preferencias)) return null
  const memoria = temMemoria ? migrate(raw.memoria) : migrate(null)
  const preferencias = normalizarPreferenciasConta(raw.preferencias)
  const atualizadoEm = inteiroNaoNegativo(raw.atualizadoEm) ?? 0
  const aparelho = typeof raw.aparelho === 'string' && raw.aparelho.trim() ? raw.aparelho.trim().slice(0, 40) : undefined
  return { v: 1, atualizadoEm, ...(aparelho ? { aparelho } : {}), memoria, preferencias }
}

/** Diz se um `SaveConta` está virgem (sem progresso nem preferências gravadas). */
export function ehSaveVazio(s: SaveConta): boolean {
  const m = s.memoria
  if (
    m.visitas > 0
    || m.lenaAmiga
    || m.hero !== undefined
    || m.level !== undefined
    || Object.keys(m.lex).length > 0
    || Object.keys(m.profile).length > 0
    || Object.keys(m.vocab.entries).length > 0
    || m.interesses.length > 0
    || Object.keys(m.progresso).length > 0
    || (m.world && Object.keys(m.world).length > 0)
    || (m.diary && m.diary.entries.length > 0)
    || (m.orders && Object.keys(m.orders).length > 0)
    || (m.discoveries && Object.keys(m.discoveries).length > 0)
    || (m.interiors && Object.keys(m.interiors).length > 0)
    || m.relogio !== undefined
    || (m.ultimaSessao !== undefined && m.ultimaSessao > 0)
  ) return false
  const p = s.preferencias
  return p.camadas === undefined
    && p.estiloAndar === undefined
    && p.conversaContinua === undefined
    && (!p.carimbosVistos || Object.keys(p.carimbosVistos).length === 0)
}

function mesclarRegistroElo(a?: Record<string, EloCena>, b?: Record<string, EloCena>): Record<string, EloCena> | undefined {
  const out: Record<string, EloCena> = {}
  for (const k of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (CHAVES_PROIBIDAS.has(k)) continue
    const ea = a?.[k], eb = b?.[k]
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
    if (!CHAVES_PROIBIDAS.has(k)) pontos[k] = Math.max(a.pontos[k] ?? 0, b.pontos[k] ?? 0)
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

function mesclarProcedencia(a?: Record<string, ItemProvenance[]>, b?: Record<string, ItemProvenance[]>): Record<string, ItemProvenance[]> | undefined {
  const out: Record<string, ItemProvenance[]> = {}
  for (const k of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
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
    if (!CHAVES_PROIBIDAS.has(k)) { const n = Math.max(a.items[k] ?? 0, b.items[k] ?? 0); if (n > 0) items[k] = n }
  }
  const friends: Record<string, number> = {}
  for (const k of new Set([...Object.keys(a.friends), ...Object.keys(b.friends)])) {
    if (!CHAVES_PROIBIDAS.has(k)) { const n = Math.max(a.friends[k] ?? 0, b.friends[k] ?? 0); if (n > 0) friends[k] = n }
  }
  const itemProvenance = mesclarProcedencia(a.itemProvenance, b.itemProvenance)
  const elo = mesclarElo(a.elo, b.elo)
  const city = bMaisRecente ? (b.city || a.city) : (a.city || b.city)
  const job = bMaisRecente ? (b.job || a.job) : (a.job || b.job)
  const money = bMaisRecente ? b.money : a.money
  return normalizeHero({
    level, xp, money, stats, job, jobs, skills: uniao(a.skills, b.skills), items,
    ...(itemProvenance ? { itemProvenance } : {}),
    collection: uniao(a.collection, b.collection), friends, city,
    ...(elo ? { elo } : {}),
  }, city)
}

function mesclarProfile(a: ProfileByLang, b: ProfileByLang): ProfileByLang {
  const out: ProfileByLang = {}
  for (const lang of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (CHAVES_PROIBIDAS.has(lang)) continue
    const pa = a[lang], pb = b[lang]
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
        ? { heard: Math.max(prev.heard, l.heard), understood: Math.max(prev.understood, l.understood), said: Math.max(prev.said, l.said), last: Math.max(prev.last, l.last) }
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

function mesclarAssisteMapa(a?: Record<string, Assist[]>, b?: Record<string, Assist[]>): Record<string, Assist[]> | undefined {
  const out: Record<string, Assist[]> = {}
  for (const k of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (CHAVES_PROIBIDAS.has(k)) continue
    const lista = [...new Set([...(a?.[k] ?? []), ...(b?.[k] ?? [])])]
    if (lista.length) out[k] = lista
  }
  return Object.keys(out).length ? out : undefined
}

function mesclarProgresso(a: Record<string, CityProgress>, b: Record<string, CityProgress>, bMaisRecente: boolean): Record<string, CityProgress> {
  const out: Record<string, CityProgress> = {}
  for (const city of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (CHAVES_PROIBIDAS.has(city)) continue
    const pa = a[city], pb = b[city]
    if (!pa && pb) { out[city] = sanitizeCityProgress(pb); continue }
    if (pa && !pb) { out[city] = sanitizeCityProgress(pa); continue }
    if (!pa || !pb) continue
    const savedByChallenge: Record<string, string[]> = {}
    for (const cid of new Set([...Object.keys(pa.savedByChallenge), ...Object.keys(pb.savedByChallenge)])) {
      if (CHAVES_PROIBIDAS.has(cid)) continue
      const termos = uniao(pa.savedByChallenge[cid], pb.savedByChallenge[cid])
      if (termos.length) savedByChallenge[cid] = termos
    }
    const choiceReasons = bMaisRecente ? { ...pa.choiceReasons, ...pb.choiceReasons } : { ...pb.choiceReasons, ...pa.choiceReasons }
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

function mesclarWorld(a?: Record<string, StoryletCityProgress>, b?: Record<string, StoryletCityProgress>): Record<string, StoryletCityProgress> | undefined {
  if (!a && !b) return undefined
  const out: Record<string, StoryletCityProgress> = {}
  for (const city of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (CHAVES_PROIBIDAS.has(city)) continue
    const wa = a?.[city], wb = b?.[city]
    if (!wa && wb) { out[city] = structuredClone(wb); continue }
    if (wa && !wb) { out[city] = structuredClone(wa); continue }
    if (!wa || !wb) continue
    const npcMemory: Record<string, NpcMemory> = {}
    for (const npc of new Set([...Object.keys(wa.npcMemory), ...Object.keys(wb.npcMemory)])) {
      if (CHAVES_PROIBIDAS.has(npc)) continue
      const ma = wa.npcMemory[npc], mb = wb.npcMemory[npc]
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
    if (!prev) { porId.set(e.id, { ...e }); continue }
    const base = e.t >= prev.t ? e : prev
    porId.set(e.id, { ...base, t: Math.max(prev.t, e.t), ...(prev.resolved || e.resolved ? { resolved: true } : {}) })
  }
  const norm = normalizeDiary({ v: 1, entries: [...porId.values()] })
  return norm.entries.length > 0 ? norm : undefined
}

function mesclarOrders(a?: Record<string, OrderProgress>, b?: Record<string, OrderProgress>): Record<string, OrderProgress> | undefined {
  if (!a && !b) return undefined
  const out: Record<string, OrderProgress> = {}
  for (const id of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (CHAVES_PROIBIDAS.has(id)) continue
    const oa = a?.[id], ob = b?.[id]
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

function mesclarDiscoveries(a?: Record<string, DiscoveryProgress>, b?: Record<string, DiscoveryProgress>): Record<string, DiscoveryProgress> | undefined {
  if (!a && !b) return undefined
  const out: Record<string, DiscoveryProgress> = {}
  for (const id of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (CHAVES_PROIBIDAS.has(id)) continue
    const da = a?.[id], db = b?.[id]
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

function mesclarInteriors(a: Record<string, SavedCityInteriors> | undefined, b: Record<string, SavedCityInteriors> | undefined, bMaisRecente: boolean): Record<string, SavedCityInteriors> | undefined {
  if (!a && !b) return undefined
  const out: Record<string, SavedCityInteriors> = {}
  for (const city of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    if (CHAVES_PROIBIDAS.has(city)) continue
    const ia = a?.[city], ib = b?.[city]
    if (!ia && ib) { out[city] = structuredClone(ib); continue }
    if (ia && !ib) { out[city] = structuredClone(ia); continue }
    if (!ia || !ib) continue
    const active = bMaisRecente ? ib.active : ia.active
    out[city] = { ...(active ? { active: structuredClone(active) } : {}), visited: uniao(ia.visited, ib.visited), inspected: uniao(ia.inspected, ib.inspected) }
  }
  const norm = normalizeInteriorsMap(out)
  return Object.keys(norm).length ? norm : undefined
}

function mesclarPreferencias(a: PreferenciasConta, b: PreferenciasConta, bMaisRecente: boolean): PreferenciasConta {
  const out: PreferenciasConta = {}
  const camadas = bMaisRecente ? (b.camadas ?? a.camadas) : (a.camadas ?? b.camadas)
  if (camadas) out.camadas = { ...camadas }
  const estiloAndar = bMaisRecente ? (b.estiloAndar ?? a.estiloAndar) : (a.estiloAndar ?? b.estiloAndar)
  if (estiloAndar !== undefined) out.estiloAndar = estiloAndar
  const conversaContinua = bMaisRecente ? (b.conversaContinua ?? a.conversaContinua) : (a.conversaContinua ?? b.conversaContinua)
  if (conversaContinua !== undefined) out.conversaContinua = conversaContinua
  if (a.carimbosVistos || b.carimbosVistos) {
    const carimbos: Record<string, number> = {}
    for (const k of new Set([...Object.keys(a.carimbosVistos ?? {}), ...Object.keys(b.carimbosVistos ?? {})])) {
      if (!CHAVES_PROIBIDAS.has(k)) carimbos[k] = Math.max(a.carimbosVistos?.[k] ?? 0, b.carimbosVistos?.[k] ?? 0)
    }
    if (Object.keys(carimbos).length > 0) out.carimbosVistos = carimbos
  }
  return out
}

/**
 * Mescla determinística no cliente entre o save local e o save vindo da conta (mesma regra de `server/save-conta.ts`):
 * união/máximo para progresso, diário, encomendas, descobertas, coleção, vocabulário, perfil, elos e carimbos;
 * mais recente para cidade, dinheiro, nível, profissão, relógio e preferências.
 */
export function mesclarSaveConta(local: SaveConta | null | undefined, remoto: SaveConta): SaveConta {
  const b = normalizarSaveConta(remoto) ?? { v: 1 as const, atualizadoEm: 0, memoria: migrate(null), preferencias: {} }
  const a = local ? normalizarSaveConta(local) : null
  if (!a || ehSaveVazio(a)) return structuredClone(b)
  if (ehSaveVazio(b)) return structuredClone(a)
  const tA = a.atualizadoEm || a.memoria.ultimaSessao || 0
  const tB = b.atualizadoEm || b.memoria.ultimaSessao || 0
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
  const aparelho = bMaisRecente ? (b.aparelho ?? a.aparelho) : (a.aparelho ?? b.aparelho)
  return {
    v: 1,
    atualizadoEm: Math.max(a.atualizadoEm, b.atualizadoEm),
    ...(aparelho ? { aparelho } : {}),
    memoria,
    preferencias: mesclarPreferencias(a.preferencias, b.preferencias, bMaisRecente),
  }
}

/**
 * Aplica um `SavedState` vindo da conta no `Game` em memória sem interromper uma cena, conversa ou atividade em curso.
 * Atualiza herói/dinheiro, flags/progresso, storylets/NPCs, diário, encomendas, descobertas, histórico de interiores,
 * perfil e vocabulário; nível CEFR e relógio só mudam fora de cena/conversa (devolve `adiado: true` para aplicar depois).
 */
export function aplicarSaveNoJogo(
  g: Game,
  mem: SavedState,
  opts: { emConversa?: boolean; orders?: readonly OrderDef[]; discoveries?: readonly DiscoveryDef[] } = {},
): { adiado: boolean } {
  const s = g.state
  const cityKey = g.city.id.trim().toLowerCase()
  const lang = g.city.lang.trim().toLowerCase()
  const emCurso = Boolean(opts.emConversa) || s.phase === 'dialogo' || s.node !== null || s.phase === 'regata'

  // Vocabulário, lex e perfil pedagógico
  s.vocab = mergeVocab(s.vocab, normalizeVocabStore(mem.vocab))
  s.lex = vocabToLex(s.vocab, lang)
  const perfilMesclado = mesclarProfile(s.profile, mem.profile)
  perfilMesclado[lang] ??= emptyLangProfile()
  s.profile = perfilMesclado

  // Herói (dinheiro, nível RPG, XP, atributos, profissão, bolsa, coleção, amigos, elo) mantendo a cidade aberta
  if (mem.hero) {
    const h = mesclarHeroi(s.hero, mem.hero, true)
    if (h) s.hero = { ...h, city: g.city.id }
  }

  // Encomendas e descobertas (antes das flags para propagar reward flags)
  if (mem.orders) {
    const mescladas = mesclarOrders(s.orders, mem.orders)
    if (mescladas) s.orders = opts.orders ? restoreOrders(mescladas, opts.orders) : mescladas
  }
  if (mem.discoveries) {
    const mescladas = mesclarDiscoveries(s.discoveries, mem.discoveries)
    if (mescladas) s.discoveries = opts.discoveries ? restoreDiscoveries(mescladas, opts.discoveries) : mescladas
  }

  // Diário
  if (mem.diary) {
    const d = mesclarDiary(s.diary, mem.diary)
    if (d) s.diary = d
  }

  // Progresso e storylets da cidade atual (união aditiva: nunca remove estado transitório da cena atual)
  const prog = mem.progresso[cityKey]
  const worldCity = mem.world?.[cityKey]
  const novasFlags = new Set<string>()
  for (const f of sanitizeTheoFlags([...(prog?.flags ?? []), ...(worldCity?.flags ?? [])])) novasFlags.add(f)
  for (const [otherId, p] of Object.entries(mem.progresso)) {
    if (otherId.trim().toLowerCase() === cityKey) continue
    for (const f of p.flags) if (f.startsWith('pista:')) novasFlags.add(f)
  }
  for (const [otherId, w] of Object.entries(mem.world ?? {})) {
    if (otherId.trim().toLowerCase() === cityKey) continue
    for (const f of w.flags) if (f.startsWith('pista:')) novasFlags.add(f)
  }
  for (const e of s.diary.entries) {
    if ((e.city === g.city.id || e.targetCity === g.city.id) && e.id.startsWith('pista:')) novasFlags.add(e.id)
  }
  if (opts.orders) {
    for (const f of orderRewardFlags(opts.orders, s.orders, g.city.id)) novasFlags.add(f)
  }
  if (opts.discoveries) {
    for (const f of discoveryRewardFlags(opts.discoveries, s.discoveries, g.city.id)) novasFlags.add(f)
  }
  for (const f of novasFlags) if (!s.flags.includes(f)) s.flags.push(f)
  expandClueAliases(g.city, s.flags)

  if (prog?.boat === 'devolvido' || s.flags.includes('devolvido')) s.boat = 'devolvido'
  if (prog?.evidence.length) s.evidence = mesclarEvidencias(s.evidence, prog.evidence)
  if (prog?.savedByChallenge) {
    for (const [cid, termos] of Object.entries(prog.savedByChallenge)) {
      s.savedByChallenge[cid] = uniao(s.savedByChallenge[cid], termos)
    }
  }
  const assists = mesclarAssisteMapa(mesclarAssisteMapa(s.challengeAssists, prog?.challengeAssists), worldCity?.challengeAssists)
  if (assists) s.challengeAssists = assists

  if (worldCity) {
    for (const id of worldCity.completedStorylets) if (!s.completedStorylets.includes(id)) s.completedStorylets.push(id)
    for (const id of worldCity.attemptedNodes ?? []) if (!s.attemptedNodes.includes(id)) s.attemptedNodes.push(id)
    for (const [npcId, nm] of Object.entries(worldCity.npcMemory)) {
      if (CHAVES_PROIBIDAS.has(npcId)) continue
      s.npcMemory[npcId] = s.npcMemory[npcId] ? mesclarNpcMemory(s.npcMemory[npcId], nm) : structuredClone(nm)
    }
  }

  // Histórico de interiores (nunca teleporta o jogador para fora/dentro de um interior no meio da sessão)
  const intCidade = mem.interiors?.[cityKey]
  if (intCidade) {
    s.interiorHistory = {
      visited: uniao(s.interiorHistory.visited, intCidade.visited),
      inspected: uniao(s.interiorHistory.inspected, intCidade.inspected),
    }
  }

  // Nível CEFR e relógio do mundo: só muda fora de cena/conversa/atividade para não alterar falas em curso
  if (emCurso) return { adiado: true }
  if (mem.level && LEVELS.includes(mem.level)) s.level = mem.level
  if (typeof mem.relogio === 'number' && Number.isFinite(mem.relogio) && mem.relogio > 0 && mem.relogio !== agoraJogo(s)) {
    s.jogoBase = mem.relogio - Math.round(s.t * 1000 * ESCALA_TEMPO)
  }
  return { adiado: false }
}

function canonico(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return `[${v.map(canonico).join(',')}]`
  const o = v as Record<string, unknown>
  const chaves = Object.keys(o).filter(k => o[k] !== undefined).sort()
  return `{${chaves.map(k => `${JSON.stringify(k)}:${canonico(o[k])}`).join(',')}}`
}

function hashCurto(s: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}:${s.length}`
}

function assinaturaSaveConteudo(s: SaveConta): string {
  const { vocab: _v, lex: _l, ultimaSessao: _u, ...resto } = s.memoria
  return hashCurto(canonico({ m: resto, p: s.preferencias }))
}

function assinaturaSaveCompleta(s: SaveConta): string {
  const { ultimaSessao: _u, ...resto } = s.memoria
  return hashCurto(canonico({ m: resto, p: s.preferencias }))
}

export type EstadoSinc = 'aparelho' | 'aguardando' | 'sincronizado'
export const ESTADO_ROTULO: Record<EstadoSinc, string> = { aparelho: 'salvo neste aparelho', aguardando: 'aguardando sincronização', sincronizado: 'sincronizado' }

export interface PainelConta {
  resumo: Record<7 | 30, ResumoPeriodo>
  hab: Record<Habilidade, Amostras>
  tentativas: number
  /** De onde vêm os números: da conta (todos os aparelhos) ou só deste aparelho. */
  origem: 'conta' | 'aparelho'
  em: number
}

export interface DepsConta {
  vocabLocal(): VocabStore
  aoVocabDaConta(v: VocabStore): void
  /** Captura o save completo deste aparelho (memória + preferências). Opcional para chamadores legados. */
  saveLocal?(): SaveConta
  /** Chamado quando um save mesclado chega da conta (pull periódico, foco, abertura ou retorno do push). */
  aoSaveDaConta?(save: SaveConta, info: InfoSaveConta): void
  /** Intervalo de pull periódico (ms) enquanto visível e online; 0 desliga. Padrão `60_000` ms. */
  intervaloPullMs?: number
  /** Debounce (ms) do `saveMudou()` antes de subir `PUT /conta/save`. Padrão `2500` ms. */
  debounceSaveMs?: number
  armazenamento?: Pick<Storage, 'getItem' | 'setItem'>
  fetch?: typeof fetch
  /** Base da API (padrão: a do ambiente, `/jogo/api` na web; o app Apple pode injetar outra). */
  apiBase?: string
  /** Espera máxima de cada chamada ao servidor; estourou, segue local. Padrão `TIMEOUT_CONTA_MS`. */
  timeoutMs?: number
  /** Diz se o aparelho está sem rede (padrão: `navigator.onLine === false`, só com o fetch do navegador). */
  semRede?(): boolean
  /** Ponte de espelho nativo (teste); padrão: a do WKWebView, se houver. */
  ponteDados?: PonteDadosLocais | null
  agora?: () => number
  aparelho?: string
  /** Algo mudou (registro, sincronia): a tela aberta se redesenha. */
  aoMudar?: () => void
}

interface MetaConta {
  id: string
  sincronizadoEm: number
  legadoEnviado: boolean
  partidaSuja: boolean
  vocab: string
  aparelhos: number
  ultimoAparelho: string | null
  identidadeAtiva: boolean
  saveAssinatura: string
  saveSujo: boolean
  saveAtualizadoEm: number
}

interface RespostaConta {
  conta?: string
  aparelhos?: number
  aparelhosLista?: { nome: string; visto: number }[]
  ultimoAparelho?: string | null
  identidadeAtiva?: boolean
  atualizadoEm?: number
  save?: unknown
  partida?: unknown
  vocab?: unknown
}

export type Conta = ReturnType<typeof criarConta>

/** Junta o detalhe da conta com o do aparelho (que pode ter tentativas ainda na fila). */
export function juntarDetalhe(conta: DetalheItem | null, local: DetalheItem | null): DetalheItem | null {
  if (!conta || !local) return conta ?? local
  const marcos: DetalheItem['marcos'] = { ...local.marcos }
  for (const [nome, m] of Object.entries(conta.marcos) as [NomeMarco, Marco][]) {
    const l = marcos[nome]
    if (!l || (nome === 'lembrou7' ? (m.dias ?? 0) >= (l.dias ?? 0) : m.t <= l.t)) marcos[nome] = m
  }
  const ids = new Set(conta.exemplos.map(e => e.ev))
  const exemplos = [...conta.exemplos, ...local.exemplos.filter(e => !ids.has(e.ev))].sort((a, b) => a.t - b.t)
  return { u: Math.max(conta.u, local.u), marcos, exemplos }
}

export function criarConta(d: DepsConta) {
  // Em modo privado/sem armazenamento o jogo segue jogável nesta sessão.
  const st = d.armazenamento ?? (() => {
    try { return localStorage } catch { return { getItem: () => null, setItem: () => {} } }
  })()
  const API = (d.apiBase ?? lerAmbienteApp().apiBase).replace(/\/+$/, '')
  const timeoutMs = d.timeoutMs ?? TIMEOUT_CONTA_MS
  const intervaloPullMs = d.intervaloPullMs ?? INTERVALO_PULL_PADRAO_MS
  const debounceSaveMs = d.debounceSaveMs ?? DEBOUNCE_SAVE_MS
  const nomeAparelho = (d.aparelho ?? 'aparelho').trim().slice(0, 40) || 'aparelho'
  // Short-circuit offline só com o fetch do navegador: testes que injetam `d.fetch` seguem como antes.
  const semRede = d.semRede ?? (() => !d.fetch && typeof navigator !== 'undefined' && navigator.onLine === false)
  const fetchBase = d.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
  const f: typeof fetch = (url, init) => {
    if (semRede()) return Promise.reject(new Error('sem rede'))
    if (!(timeoutMs > 0) || typeof AbortController === 'undefined') return fetchBase(url, init)
    const ctl = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const limite = new Promise<never>((_, rej) => { timer = setTimeout(() => { ctl.abort(); rej(new Error('tempo esgotado')) }, timeoutMs) })
    return Promise.race([fetchBase(url, { ...init, signal: ctl.signal }), limite]).finally(() => clearTimeout(timer))
  }
  const agora = d.agora ?? Date.now
  const ponte = d.ponteDados
  const ler = <T>(k: string, padrao: T): T => { try { const s = st.getItem(k); return s ? JSON.parse(s) as T : padrao } catch { return padrao } }
  const gravar = (k: string, v: unknown) => {
    if (!ehChaveDadoLocal(k)) return false
    const raw = JSON.stringify(v)
    return ponte === undefined ? gravarDadoLocal(st, k, raw) : gravarDadoLocal(st, k, raw, ponte)
  }

  let partida: Partida = normalizarPartida(ler<unknown>(CHAVE_PARTIDA, null))
  let fila: Evidencia[] = ler<Evidencia[]>(CHAVE_FILA, [])
  const metaSalva = ler<Partial<MetaConta>>(CHAVE_CONTA, {})
  const meta: MetaConta = {
    id: typeof metaSalva.id === 'string' ? metaSalva.id : '',
    sincronizadoEm: inteiroNaoNegativo(metaSalva.sincronizadoEm) ?? 0,
    legadoEnviado: Boolean(metaSalva.legadoEnviado),
    partidaSuja: Boolean(metaSalva.partidaSuja),
    vocab: typeof metaSalva.vocab === 'string' ? metaSalva.vocab : '',
    aparelhos: inteiroNaoNegativo(metaSalva.aparelhos) ?? 0,
    ultimoAparelho: typeof metaSalva.ultimoAparelho === 'string' ? metaSalva.ultimoAparelho : null,
    identidadeAtiva: Boolean(metaSalva.identidadeAtiva),
    saveAssinatura: typeof metaSalva.saveAssinatura === 'string' ? metaSalva.saveAssinatura : '',
    saveSujo: Boolean(metaSalva.saveSujo),
    saveAtualizadoEm: inteiroNaoNegativo(metaSalva.saveAtualizadoEm) ?? 0,
  }
  const livros = new Map<string, Livro>()
  const paineis = new Map<string, PainelConta>()
  const detalhes = new Map<string, DetalheItem | null>()
  let vocabSujo = false
  let versaoSaveLocal = 0
  let ligando: Promise<boolean> | null = null
  let enviando: Promise<boolean> | null = null
  let relogio: ReturnType<typeof setTimeout> | null = null
  let relogioSave: ReturnType<typeof setTimeout> | null = null
  let limparListeners: (() => void) | null = null

  const livro = (lang: string): Livro => {
    let l = livros.get(lang)
    if (!l) { l = normalizarLivro(ler<unknown>(chaveLivro(lang), null), lang); livros.set(lang, l) }
    return l
  }
  function salvar() {
    if (gravar(CHAVE_PARTIDA, partida)) return
    // Armazenamento cheio: o índice e as relações ficam; a ponta da janela e os turnos guardados saem.
    gravar(CHAVE_PARTIDA, { ...partida, turnos: {}, registro: { ...partida.registro, evidencias: partida.registro.evidencias.slice(-100) } })
  }
  const salvarFila = () => { gravar(CHAVE_FILA, fila) }
  const mudou = () => d.aoMudar?.()

  function atualizarMetaResposta(b: RespostaConta) {
    if (typeof b.conta === 'string' && b.conta) meta.id = b.conta
    const ap = inteiroNaoNegativo(b.aparelhos)
    if (ap !== null) meta.aparelhos = ap
    if (b.ultimoAparelho === null || typeof b.ultimoAparelho === 'string') meta.ultimoAparelho = b.ultimoAparelho
    if (typeof b.identidadeAtiva === 'boolean') meta.identidadeAtiva = b.identidadeAtiva
    const at = inteiroNaoNegativo(b.atualizadoEm)
    if (at !== null && at > meta.saveAtualizadoEm) meta.saveAtualizadoEm = at
  }

  function aplicar(evs: readonly Evidencia[], o: { motor: boolean; fila: boolean }) {
    if (!evs.length) return
    if (o.motor) registrarNoMotor(partida.registro, evs)
    for (const lang of new Set(evs.map(langDe))) { registrarNoLivro(livro(lang), evs); gravar(chaveLivro(lang), livro(lang)) }
    for (const e of evs) detalhes.delete(`${langDe(e)}|${e.item}`)
    if (o.fila) {
      fila.push(...evs)
      if (fila.length > TETO_FILA) fila = fila.slice(-TETO_FILA)
      salvarFila()
      agendar()
    }
    salvar()
    mudou()
  }

  const tirarDaFila = (tentativas: Iterable<string>) => { const fora = new Set(tentativas); fila = fila.filter(e => !fora.has(tentativaDe(e))); salvarFila() }
  /** Primeiras tentativas da fila, inteiras (uma tentativa nunca viaja pela metade), até o teto do pedido. */
  function lote(): Evidencia[] {
    const out: Evidencia[] = []
    const dentro = new Set<string>()
    let peso = 0
    for (const e of fila) {
      const k = tentativaDe(e)
      if (!dentro.has(k) && out.length && peso > TETO_PEDIDO * 0.7) break
      dentro.add(k)
      out.push(e)
      peso += bytes(e) + 1
    }
    return out
  }
  /** O vocabulário mudou desde a última vez que subiu? (quantas entradas, última revisão e contadores) */
  function assinaturaDoVocab(): string {
    const es = Object.values(d.vocabLocal().entries)
    return `${es.length}:${es.reduce((m, e) => Math.max(m, e.ultimo), 0)}:${es.reduce((n, e) => n + e.reconhecimentos + e.recuperacoes + e.erros + e.encontros.length, 0)}`
  }
  /** Remove do save a parte de `vocab` já enviada em fatias via `PUT /conta/vocab`, evitando duplicar o corpo. */
  function prepararSaveParaEnvio(s: SaveConta, vocabJaSubiu: boolean): SaveConta {
    const norm = normalizarSaveConta(s) ?? s
    if (!vocabJaSubiu) return norm
    const locais = d.vocabLocal().entries
    const extras: VocabStore['entries'] = {}
    for (const [k, v] of Object.entries(norm.memoria.vocab.entries)) {
      if (!(k in locais)) extras[k] = v
    }
    return {
      ...norm,
      memoria: { ...norm.memoria, vocab: { v: norm.memoria.vocab.v, entries: extras } },
    }
  }
  const pedir = (rota: string, corpo?: unknown, metodo = 'POST', extra: RequestInit = {}) =>
    f(API + rota, { method: metodo, credentials: 'same-origin', ...(corpo !== undefined ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) } : {}), ...extra }).catch(() => null)

  const semEvidencias = (extra: Partial<Partida>): Partida => ({ v: 1, registro: { v: 1, evidencias: [], segundos: {}, dispensadas: [] }, relacoes: {}, conversas: [], turnos: {}, ...extra })
  /**
   * O que este aparelho fez sem rede e a conta ainda não tem, em fatias: relações (memória dos moradores),
   * conversas e, só na primeira ligação depois desta versão, o registro antigo (evidências sem identidade).
   * As evidências novas não passam por aqui: vão pela fila, que a conta aplica uma vez só.
   */
  function fatiasDaPartida(): Partida[] {
    const out: Partida[] = []
    for (const grupo of fatiar(Object.entries(partida.relacoes))) out.push(semEvidencias({ relacoes: Object.fromEntries(grupo) }))
    for (const grupo of fatiar(partida.conversas)) out.push(semEvidencias({ conversas: grupo }))
    const reg = partida.registro
    out.push(semEvidencias({ registro: { v: 1, evidencias: [], segundos: reg.segundos, dispensadas: reg.dispensadas, ...(reg.licaoFoco ? { licaoFoco: reg.licaoFoco } : {}), erros: (reg.erros ?? []).slice(-60) } }))
    if (!meta.legadoEnviado) for (const grupo of fatiar(reg.evidencias.filter(e => !e.tentativa).slice(-1500))) out.push(semEvidencias({ registro: { v: 1, evidencias: grupo, segundos: {}, dispensadas: [] } }))
    return out
  }

  function adotarSave(rawSave: unknown, ultimoAparelho?: string | null) {
    if (!rawSave) return
    const save = normalizarSaveConta(rawSave)
    if (!save) return
    const assinaturaNova = assinaturaSaveCompleta(save)
    const localBruto = d.saveLocal?.()
    const localNorm = localBruto ? (normalizarSaveConta(localBruto) ?? localBruto) : null
    const assinaturaLocal = localNorm ? assinaturaSaveCompleta(localNorm) : ''
    const houveMudanca = assinaturaNova !== assinaturaLocal
    if (!meta.saveSujo) meta.saveAssinatura = assinaturaSaveConteudo(save)
    if (save.atualizadoEm > meta.saveAtualizadoEm) meta.saveAtualizadoEm = save.atualizadoEm
    const origem = save.aparelho ?? (typeof ultimoAparelho === 'string' && ultimoAparelho ? ultimoAparelho : undefined)
    d.aoSaveDaConta?.(save, { mudou: houveMudanca, ...(origem ? { origem } : {}) })
  }

  const tudoEmDia = () => !fila.length && !vocabSujo && !meta.partidaSuja && !meta.saveSujo

  function adotar(b: RespostaConta) {
    atualizarMetaResposta(b)
    let algo = false
    if (b.partida) {
      partida = normalizarPartida(b.partida)
      // O que ainda está na fila continua valendo na tela até a conta confirmar.
      registrarNoMotor(partida.registro, fila)
      salvar()
      algo = true
    }
    if (b.vocab) {
      d.aoVocabDaConta(mergeVocab(d.vocabLocal(), normalizeVocabStore(b.vocab)))
      meta.vocab = assinaturaDoVocab()
      algo = true
    }
    if (b.save) {
      adotarSave(b.save, b.ultimoAparelho)
      // Em respostas só de save (`PUT /conta/save`), sincroniza também o vocab embutido quando veio sem `b.vocab`.
      if (!b.vocab) {
        const sn = normalizarSaveConta(b.save)
        if (sn && Object.keys(sn.memoria.vocab.entries).length > 0) {
          d.aoVocabDaConta(mergeVocab(d.vocabLocal(), sn.memoria.vocab))
          meta.vocab = assinaturaDoVocab()
        }
      }
      algo = true
    }
    if (tudoEmDia()) meta.sincronizadoEm = agora()
    gravar(CHAVE_CONTA, meta)
    if (algo) { paineis.clear(); detalhes.clear() }
    mudou()
  }

  /** Manda à conta a fila de tentativas: `rede` se a conexão caiu no meio, `sessao` se a conta pede nova ligação. */
  async function subirFila(): Promise<'ok' | 'rede' | 'sessao'> {
    for (let voltas = 0; fila.length && voltas < 400; voltas++) {
      const enviadas = lote()
      const r = await pedir('/conta/progresso/evidencias', { evidencias: enviadas })
      if (r?.status === 401) return 'sessao'
      if (!r?.ok) return 'rede'
      await r.json().catch(() => null)
      tirarDaFila(enviadas.map(tentativaDe))
    }
    return 'ok'
  }
  /** Manda o vocabulário (revisão espaçada), se mudou desde a última vez. `enviou` = houve pedido. */
  async function subirVocab(): Promise<{ ok: boolean; enviou: boolean; sessao?: boolean }> {
    const assinatura = assinaturaDoVocab()
    if (assinatura === meta.vocab && !vocabSujo) return { ok: true, enviou: false }
    const v = d.vocabLocal()
    const fatias = fatiar(Object.entries(v.entries))
    for (const grupo of fatias) {
      const r = await pedir('/conta/vocab', { vocab: { v: v.v, entries: Object.fromEntries(grupo) } }, 'PUT')
      if (r?.status === 401) return { ok: false, enviou: true, sessao: true }
      if (!r?.ok) return { ok: false, enviou: true }
    }
    meta.vocab = assinatura
    vocabSujo = false
    gravar(CHAVE_CONTA, meta)
    return { ok: true, enviou: fatias.length > 0 }
  }
  /** Sobe o save inteiro do aparelho via `PUT /conta/save` (sem duplicar `vocab`) e adota o save mesclado. */
  async function subirSave(opts: { forcar?: boolean } = {}): Promise<{ ok: boolean; enviou: boolean; sessao?: boolean; resposta?: RespostaConta }> {
    if (!d.saveLocal) return { ok: true, enviou: false }
    const bruto = normalizarSaveConta(d.saveLocal())
    if (!bruto) return { ok: true, enviou: false }
    const vazio = ehSaveVazio(bruto)
    const assinatura = assinaturaSaveConteudo(bruto)
    // Aparelho virgem (sem alterações locais) não sobe estado vazio por cima do save da conta.
    if (vazio && !meta.saveSujo) return { ok: true, enviou: false }
    if (!opts.forcar && !meta.saveSujo && meta.saveAssinatura && assinatura === meta.saveAssinatura) {
      return { ok: true, enviou: false }
    }
    const vEnvio = versaoSaveLocal
    const v = await subirVocab()
    if (!v.ok) return { ok: false, enviou: v.enviou, sessao: v.sessao }
    const payload = prepararSaveParaEnvio(bruto, true)
    const r = await pedir('/conta/save', { aparelho: nomeAparelho, save: payload }, 'PUT')
    if (r?.status === 401) return { ok: false, enviou: true, sessao: true }
    if (!r?.ok) return { ok: false, enviou: true }
    const b = await r.json().catch(() => null) as RespostaConta | null
    if (versaoSaveLocal === vEnvio) {
      meta.saveSujo = false
      meta.saveAssinatura = assinatura
    } else {
      agendarSave()
    }
    if (b) adotar(b)
    else gravar(CHAVE_CONTA, meta)
    return { ok: true, enviou: true, resposta: b ?? undefined }
  }
  /** Sobe o que o aparelho tem e a conta não. `subiu` diz se algo foi enviado (então o espelho precisa ser relido). */
  async function subirTudo(opts: { forcarSave?: boolean } = {}): Promise<{ ok: boolean; subiu: boolean; sessao?: boolean }> {
    let subiu = false
    if (meta.partidaSuja || !meta.legadoEnviado) {
      const temAlgo = Object.keys(partida.relacoes).length > 0 || partida.conversas.length > 0 || partida.registro.evidencias.some(e => !e.tentativa)
      if (temAlgo) for (const fatia of fatiasDaPartida()) {
        const r = await pedir('/conta', { aparelho: nomeAparelho, partida: fatia })
        if (r?.status === 401) return { ok: false, subiu, sessao: true }
        if (!r?.ok) return { ok: false, subiu }
        subiu = true
      }
      meta.partidaSuja = false
      meta.legadoEnviado = true
      gravar(CHAVE_CONTA, meta)
    }
    const v = await subirVocab()
    subiu ||= v.enviou
    if (!v.ok) return { ok: false, subiu, sessao: v.sessao }
    if (fila.length) {
      subiu = true
      const rf = await subirFila()
      if (rf !== 'ok') return { ok: false, subiu, sessao: rf === 'sessao' }
    }
    const sv = await subirSave({ forcar: opts.forcarSave })
    subiu ||= sv.enviou
    if (!sv.ok) return { ok: false, subiu, sessao: sv.sessao }
    return { ok: true, subiu }
  }

  /** Consulta `GET /conta/partida` para baixar novidades feitas em outros aparelhos e aplicá-las. */
  async function puxar(): Promise<'ok' | 'rede' | 'sessao'> {
    const g = await pedir('/conta/partida', undefined, 'GET')
    if (g?.status === 401) return 'sessao'
    if (!g?.ok) return 'rede'
    const b = await g.json().catch(() => null) as RespostaConta | null
    if (b) adotar(b)
    return 'ok'
  }

  /**
   * Liga o aparelho à conta (cria ou recupera via identidade Access / cookie): sobe o que foi feito sem rede e
   * adota o espelho da conta. Nada do aparelho é trocado pelo espelho antes de ter subido.
   */
  function conectar(): Promise<boolean> {
    if (!ligando && semRede()) return Promise.resolve(false)
    ligando ??= (async () => {
      const r = await pedir('/conta', { aparelho: nomeAparelho })
      if (!r?.ok) return false
      const b = await r.json().catch(() => null) as RespostaConta | null
      if (!b || typeof b.conta !== 'string' || !b.conta) return false
      const idAnterior = meta.id
      atualizarMetaResposta(b)
      if (idAnterior && idAnterior !== meta.id) {
        meta.partidaSuja = true
        meta.vocab = ''
        meta.saveAssinatura = ''
        if (d.saveLocal) {
          const local = normalizarSaveConta(d.saveLocal())
          if (local && !ehSaveVazio(local)) meta.saveSujo = true
        }
      }
      gravar(CHAVE_CONTA, meta)
      const s = await subirTudo()
      if (!s.ok) { mudou(); return true }
      if (!s.subiu) { adotar(b); return true }
      const pr = await puxar()
      if (pr !== 'ok') mudou()
      return true
    })().finally(() => { ligando = null })
    return ligando
  }

  /** Sincronização bidirecional: sobe pendências (partida, fila, vocab, save) e baixa novidades de outros aparelhos. */
  function sincronizar(): Promise<boolean> {
    if (relogio) { clearTimeout(relogio); relogio = null }
    if (relogioSave) { clearTimeout(relogioSave); relogioSave = null }
    if (!enviando && semRede()) return Promise.resolve(false)
    enviando ??= (async () => {
      if (!meta.id) {
        if (!(await conectar())) return false
      } else {
        const s = await subirTudo()
        if (!s.ok) {
          // Sessão perdida (cookie expirou): religar renova sessão/cookie, sobe o que falta e relê o espelho.
          if (s.sessao) { if (!(await conectar())) return false }
          else { mudou(); return false }
        } else {
          const pr = await puxar()
          if (pr === 'sessao') { if (!(await conectar())) return false }
          else if (pr === 'rede') { mudou(); return false }
        }
      }
      if (tudoEmDia()) { meta.sincronizadoEm = agora(); gravar(CHAVE_CONTA, meta) }
      mudou()
      return tudoEmDia()
    })().finally(() => { enviando = null })
    return enviando
  }
  function agendar() {
    if (relogio) clearTimeout(relogio)
    relogio = setTimeout(() => { relogio = null; void sincronizar() }, 1200)
  }
  function agendarSave() {
    if (relogioSave) clearTimeout(relogioSave)
    relogioSave = setTimeout(() => { relogioSave = null; void sincronizar() }, debounceSaveMs)
  }

  async function carregarProgressoDaConta(lang: string): Promise<boolean> {
    const r = await pedir(`/conta/progresso?lang=${encodeURIComponent(lang)}`, undefined, 'GET')
    if (!r?.ok) return false
    const b = await r.json() as { indice: Record<string, never>; resumo: Record<7 | 30, ResumoPeriodo>; hab: Record<Habilidade, Amostras>; tentativas: number; erros: ErroRegistrado[] }
    ;(partida.registro.indice ??= {})[lang] = b.indice
    partida.registro.erros = [...(partida.registro.erros ?? []).filter(e => e.lang !== lang), ...b.erros]
    paineis.set(lang, { resumo: b.resumo, hab: b.hab, tentativas: b.tentativas, origem: 'conta', em: agora() })
    salvar()
    mudou()
    return true
  }

  async function carregarHistorico(lang: string, antes?: number): Promise<{ vieram: number; proximo: number | null }> {
    if (!meta.id) return { vieram: 0, proximo: null }
    const r = await pedir(`/conta/progresso/historico?lang=${encodeURIComponent(lang)}&limite=40${antes ? `&antes=${antes}` : ''}`, undefined, 'GET')
    if (!r?.ok) return { vieram: 0, proximo: null }
    const b = await r.json() as { episodios: Episodio[]; proximo: number | null }
    juntarEpisodios(livro(lang), b.episodios, 1200)
    gravar(chaveLivro(lang), livro(lang))
    return { vieram: b.episodios.length, proximo: b.proximo }
  }

  function despachar() {
    if (!meta.id || semRede()) return
    let restante = TETO_KEEPALIVE
    if (fila.length) {
      const corpoFila = { evidencias: lote() }
      const pesoFila = bytes(corpoFila)
      if (pesoFila <= restante) {
        restante -= pesoFila
        void pedir('/conta/progresso/evidencias', corpoFila, 'POST', { keepalive: true })
      }
    }
    if (meta.saveSujo && d.saveLocal) {
      const bruto = normalizarSaveConta(d.saveLocal())
      if (bruto && !ehSaveVazio(bruto)) {
        const corpoSave = { aparelho: nomeAparelho, save: prepararSaveParaEnvio(bruto, !vocabSujo) }
        if (bytes(corpoSave) <= restante) {
          void pedir('/conta/save', corpoSave, 'PUT', { keepalive: true })
        }
      }
    }
  }

  function desligar() {
    limparListeners?.()
    limparListeners = null
    if (relogio) { clearTimeout(relogio); relogio = null }
    if (relogioSave) { clearTimeout(relogioSave); relogioSave = null }
  }

  return {
    partida: () => partida,
    salvar,
    livro,
    conectar,
    sincronizar,
    contaId: () => meta.id,
    sincronizadoEm: () => meta.sincronizadoEm,
    aparelho: () => nomeAparelho,
    aparelhos: () => meta.aparelhos || (meta.id ? 1 : 0),
    ultimoAparelho: () => meta.ultimoAparelho,
    identidadeAtiva: () => meta.identidadeAtiva,
    /** Estado real: sem conta ainda = só neste aparelho; com fila/save/vocab/partida pendente = aguardando; tudo em dia = sincronizado. */
    estado: (): EstadoSinc => (!meta.id ? 'aparelho' : tudoEmDia() ? 'sincronizado' : 'aguardando'),
    /** Tentativas ainda na fila (para a tela dizer quantas esperam). */
    pendentes: () => new Set(fila.map(tentativaDe)).size,
    /** Prática do Caderno, cena de missão, revisão: entra no aparelho e na fila. */
    registrar: (evs: readonly Evidencia[]) => aplicar(evs, { motor: true, fila: true }),
    /** Turno feito sem rede: o motor já guardou na partida; aqui vai para o livro e para a fila. */
    enfileirar: (evs: readonly Evidencia[]) => aplicar(evs, { motor: false, fila: true }),
    /** Turno respondido pela conta: ela já tem; o aparelho só atualiza o espelho. */
    espelhar: (evs: readonly Evidencia[]) => aplicar(evs, { motor: true, fila: false }),
    /** A revisão espaçada mudou no aparelho (prática): vai junto na próxima sincronização. */
    vocabMudou() { vocabSujo = true; agendar() },
    /** O save do jogo (memória ou preferências) mudou no aparelho: marca pendência e agenda `PUT /conta/save`. */
    saveMudou() {
      versaoSaveLocal++
      meta.saveSujo = true
      gravar(CHAVE_CONTA, meta)
      agendarSave()
      mudou()
    },
    /** Houve turno de conversa sem rede: a memória do morador mudou só aqui e sobe na próxima ligação. */
    partidaMudouSemRede() { meta.partidaSuja = true; gravar(CHAVE_CONTA, meta) },
    temPartidaParaSubir: () => meta.partidaSuja,
    /** Ao sair da página: fila e save pendente partem via `keepalive` quando cabem no teto do navegador. */
    despachar,
    /** Busca na conta o índice, o que mudou em 7 e 30 dias e as habilidades deste idioma. */
    async carregarProgresso(lang: string): Promise<boolean> {
      if (!(await sincronizar())) return false
      return carregarProgressoDaConta(lang)
    },
    /** Números do resumo e das habilidades: os da conta, se já vieram; senão, os deste aparelho. */
    painel(lang: string): PainelConta {
      const daConta = paineis.get(lang)
      if (daConta && !fila.length) return daConta
      const l = livro(lang)
      const local: PainelConta = { resumo: { 7: resumoPeriodo(l, agora(), 7), 30: resumoPeriodo(l, agora(), 30) }, hab: l.hab, tentativas: l.tentativas, origem: 'aparelho', em: agora() }
      // Com fila, os números da conta ainda não têm o que acabou de acontecer aqui: mostram-se os do aparelho
      // quando ele sabe mais (conta nova neste aparelho) e os da conta quando ela sabe mais.
      return daConta && daConta.tentativas > l.tentativas ? daConta : local
    },
    /** Ficha de um item: o detalhe da conta (marcos antigos, outros aparelhos) junto com o do aparelho. */
    async detalhe(lang: string, id: string): Promise<DetalheItem | null> {
      const k = `${lang}|${id}`
      const local = livro(lang).itens[id] ?? null
      if (detalhes.has(k)) return juntarDetalhe(detalhes.get(k) ?? null, local)
      if (!meta.id) return local
      const r = await pedir(`/conta/progresso/item?lang=${encodeURIComponent(lang)}&id=${encodeURIComponent(id)}`, undefined, 'GET')
      if (!r?.ok) return local
      const b = await r.json() as { detalhe: DetalheItem | null }
      detalhes.set(k, b.detalhe)
      return juntarDetalhe(b.detalhe, local)
    },
    detalheLocal: (lang: string, id: string) => juntarDetalhe(detalhes.get(`${lang}|${id}`) ?? null, livro(lang).itens[id] ?? null),
    /** Traz da conta mais uma página do histórico (anterior a `antes`) para o livro do aparelho. */
    carregarHistorico,
    /** Ligar outro aparelho: este mostra um código; o outro digita. */
    async codigo(): Promise<string | null> {
      if (!(await conectar())) return null
      const r = await pedir('/conta/codigo')
      return r?.ok ? ((await r.json()) as { codigo: string }).codigo : null
    },
    async vincular(codigo: string): Promise<boolean> {
      const r = await pedir('/conta/vincular', { codigo, aparelho: nomeAparelho })
      if (!r?.ok) return false
      const b = await r.json().catch(() => null) as RespostaConta | null
      if (!b || typeof b.conta !== 'string' || !b.conta) return false
      const idiomas = new Set<string>(livros.keys())
      for (const lang of Object.keys(partida.registro.indice ?? {})) idiomas.add(lang)
      atualizarMetaResposta(b)
      // Tudo que este aparelho tinha (relações, vocabulário, save e evidências) sobe para mesclar na conta ligada.
      meta.partidaSuja = true
      meta.vocab = ''
      if (d.saveLocal) {
        const local = normalizarSaveConta(d.saveLocal())
        if (local && !ehSaveVazio(local)) {
          meta.saveSujo = true
          meta.saveAssinatura = ''
        }
      }
      const naFila = new Set(fila.map(tentativaDe))
      fila = [...partida.registro.evidencias.filter(e => e.tentativa && !naFila.has(e.tentativa)), ...fila]
      salvarFila()
      gravar(CHAVE_CONTA, meta)
      const s = await subirTudo({ forcarSave: meta.saveSujo })
      if (!s.ok) {
        // Sem apagar livros/evidências locais quando parte do envio falhou: o que falta sobe na próxima sincronização.
        mudou()
        return true
      }
      const g = await pedir('/conta/partida', undefined, 'GET')
      adotar(g?.ok ? ((await g.json().catch(() => null) as RespostaConta | null) ?? b) : b)
      for (const lang of Object.keys(partida.registro.indice ?? {})) idiomas.add(lang)
      for (const lang of idiomas) {
        await carregarProgressoDaConta(lang)
        await carregarHistorico(lang)
      }
      return true
    },
    /**
     * Ao abrir o jogo: tenta ligar/recuperar a conta sempre que estiver online (mesmo sem `meta.id` local),
     * para navegadores e apps autenticados pelo Cloudflare Access retomarem a mesma conta sem código.
     * Offline ou 503: falha em silêncio e o jogo segue local.
     */
    aoAbrir() {
      if (!semRede()) void conectar()
    },
    /** Liga os gatilhos do navegador/app: rede, foco, visibilidade, `jogo:app-ativo`, pull periódico e saída. */
    ligar(
      janela: Pick<Window, 'addEventListener'> & Partial<Pick<Window, 'removeEventListener'>>,
      doc: Pick<Document, 'addEventListener' | 'visibilityState'> & Partial<Pick<Document, 'removeEventListener'>>,
    ) {
      limparListeners?.()
      const aoOnline = () => { void sincronizar() }
      const aoFoco = () => { if (doc.visibilityState !== 'hidden') void sincronizar() }
      const aoAppAtivo = () => { void sincronizar() }
      const aoSair = () => { despachar() }
      const aoVisibilidade = () => { if (doc.visibilityState === 'hidden') despachar(); else void sincronizar() }
      janela.addEventListener('online', aoOnline)
      janela.addEventListener('focus', aoFoco)
      janela.addEventListener('jogo:app-ativo', aoAppAtivo)
      janela.addEventListener('pagehide', aoSair)
      doc.addEventListener('visibilitychange', aoVisibilidade)
      const timerPull = intervaloPullMs > 0
        ? setInterval(() => {
            if (doc.visibilityState === 'hidden' || semRede()) return
            void sincronizar()
          }, intervaloPullMs)
        : null
      limparListeners = () => {
        janela.removeEventListener?.('online', aoOnline)
        janela.removeEventListener?.('focus', aoFoco)
        janela.removeEventListener?.('jogo:app-ativo', aoAppAtivo)
        janela.removeEventListener?.('pagehide', aoSair)
        doc.removeEventListener?.('visibilitychange', aoVisibilidade)
        if (timerPull) clearInterval(timerPull)
      }
    },
    /** Remove listeners e limpa timers ativos (debounce de fila/save e pull periódico). */
    desligar,
  }
}
