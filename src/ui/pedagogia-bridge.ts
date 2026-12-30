// Projeções para a UI, sem perfil, evidência, catálogo ou SRS próprios.
// A fonte de verdade é Game.state + os contratos de src/core e os dados de src/content.
import { DISCOVERIES } from '../content/descobertas/index.ts'
import { agoraJogo } from '../core/tempo.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { discoveryChallengeId, discoveryRewardFlags, restoreDiscoveries, type DiscoveryDef } from '../core/descobertas.ts'
import { orderRewardFlags, restoreOrders } from '../core/encomendas.ts'
import { world } from '../content/world.ts'
import { activeChallenge, desafioDeAtividadeEmCurso, npcHasKnowledge, npcStatusAtividade, type Game } from '../core/game.ts'
import { preservarEmNovaVisita } from '../core/pacote-cidade.ts'
import { normalizeDiary } from '../core/diario.ts'
import { captureCityInteriors, clearActiveCityInteriors, type SavedCityInteriors } from '../core/interiores.ts'
import { normalizeContasPalavraMap } from '../core/conta-palavra-estado.ts'
import { destinations } from '../core/world.ts'
import {
  migrate, saveV, sanitizeCityProgress, sanitizeTheoFlags, hasCityProgressData, normalizeDiscoveriesMap, normalizeOrdersMap,
  type Assist, type ChoiceReason, type CityProgress, type DiscoveryProgress, type OrderProgress, type SavedState,
  forecast, getLangProfile, priorities as corePriorities, pedagogicalReward, scoreEvidence, SKILLS,
  type ChallengeDef, type Evidence, type Skill,
} from '../core/pedagogia.ts'
import {
  cloneNpcMemoryMap, npcIsInteractive, npcProgress,
  type CityProgress as StoryletCityProgress,
} from '../core/storylets.ts'
import type { CityContent, Level } from '../core/types.ts'
import { normalizarProgressoTarefas, temProgressoTarefas } from '../core/conversa/tarefa-estado.ts'
import { dueWords, vocabKey, vocabToLex, type VocabStore } from '../core/vocab.ts'

export type { ChallengeDef, ChoiceReason, CityProgress, DiscoveryProgress, OrderProgress, SavedState, SavedWorldCity } from '../core/pedagogia.ts'
export type { SavedCityInteriors }
export type LangSkill = Skill
export { isRtlLang } from './direcao-texto.ts'
export const LANG_SKILLS = SKILLS
export const SKILL_SHORT: Record<Skill, string> = {
  leitura: 'Leitura', escuta: 'Escuta', fala: 'Fala', escrita: 'Escrita', gramatica: 'Gramática', vocabulario: 'Vocabulário',
}
export const SKILL_LABEL = { ...SKILL_SHORT, vocabulario: 'Recuperação de vocabulário' }

import { langDisplayName, speechLang } from './direcao-texto.ts'
export { langDisplayName, speechLang }
export const langProfileHeading = (lang: string) => `Seu ${langDisplayName(lang)}`

export function cityChallenges(cityId: string): ChallengeDef[] {
  return world.cities[cityId]?.content.challenges ?? []
}
export function challengeById(id: string) {
  return Object.values(world.cities).flatMap(c => c.content.challenges ?? []).find(c => c.id === id)
}
export function isChallengeDone(ch: ChallengeDef, flags: readonly string[]) {
  return ch.contexto.fimFlags?.some(f => flags.includes(f)) ?? false
}
export const nextPendingChallenge = (cityId: string, flags: readonly string[]) =>
  cityChallenges(cityId).find(c => !isChallengeDone(c, flags))

export function challengeForecast(ch: ChallengeDef, level: Level) {
  return forecast({
    id: ch.contexto.quest, v: ch.v, city: '', lang: ch.lang, titulo: ch.titulo,
    resumo: ch.contexto.cena ?? '', interesses: ch.interesse ? [ch.interesse.id] : [],
    desafios: [ch], oportunidades: ch.oportunidades ?? {}, bloqueadaPorNivel: false,
  }, level)
}

export function savedWords(store: VocabStore, lang: string) {
  return Object.values(store.entries).filter(e => e.lang === lang && e.saved)
}
export const dueReviews = (store: VocabStore, lang: string, now = Date.now()) => dueWords(store, { lang, now })

export interface QuestEvidence {
  challengeId: string
  lang: string
  reason: ChoiceReason
  evidences: Evidence[]
  savedWords: { term: string; pt: string }[]
}

export function questEvidence(g: Game, ch: ChallengeDef, reason: ChoiceReason = 'interesse'): QuestEvidence {
  return {
    challengeId: ch.id, lang: ch.lang, reason,
    evidences: g.state.evidence.filter(e => e.challengeId === ch.id && e.lang === ch.lang),
    savedWords: (g.state.savedByChallenge[ch.id] ?? []).flatMap(k => {
      const e = g.state.vocab.entries[k]
      return e?.saved ? [{ term: e.termo, pt: e.pt }] : []
    }),
  }
}

export function evidenceGroups(ev: QuestEvidence) {
  const unassisted = ev.evidences.filter(e => scoreEvidence(e).demonstrado > 0)
  const assisted = ev.evidences.filter(e => {
    const score = scoreEvidence(e)
    return score.demonstrado === 0 && score.exposicao > 0
  })
  return { unassisted, assisted }
}

export function computePedagogicalReward(ev: QuestEvidence) {
  const reward = pedagogicalReward(ev.evidences, ev.lang)
  const { unassisted, assisted } = evidenceGroups(ev)
  const lang = langDisplayName(ev.lang)
  return {
    headline: unassisted.length ? `Evidência autônoma em ${lang}`
      : assisted.length ? `Prática guiada em ${lang} (só exposição)` : 'Sem evidência observável',
    detail: reward.resumo,
    autonomousCount: unassisted.length,
    assistedCount: assisted.length,
  }
}

export type PriorityKind = 'fraqueza' | 'revisao' | 'interesse'
export interface PriorityItem {
  id: string
  kind: PriorityKind
  label: string
  reason: string
  matchingChallengeIds: string[]
  active: boolean
}

export function togglePriority(active: string[], id: string) {
  const i = active.indexOf(id)
  if (i >= 0) active.splice(i, 1)
  else active.push(id)
}

/** Só transforma as prioridades do núcleo em chips; nenhum filtro bloqueia quests. */
export function priorities(g: Game, active: string[], now = Date.now()): PriorityItem[] {
  const { lang } = g.city
  const chs = g.city.challenges ?? []
  const forecasts = chs.map(c => ({ c, fc: challengeForecast(c, g.state.level) }))
  const matching = (skill: Skill) => forecasts.filter(({ fc }) => fc.porSkill[skill] > 0).map(({ c }) => c.id)
  const prio = corePriorities(getLangProfile(g.state.profile, lang), g.state.vocab, active, { lang, now })
  const relevantWeaknesses = prio.fraquezas.filter(f => matching(f.skill).length > 0)
  const items: Omit<PriorityItem, 'active'>[] = relevantWeaknesses.filter((f, i) => i < 2 || active.includes(`fraqueza:${lang}:${f.skill}`))
    .map(f => ({ id: `fraqueza:${lang}:${f.skill}`, kind: 'fraqueza', label: `Fortalecer ${SKILL_SHORT[f.skill]}`,
      reason: f.motivo, matchingChallengeIds: matching(f.skill) }))
  if (prio.revisoes.length) items.push({
    id: `revisao:${lang}`, kind: 'revisao', label: `Revisar vocabulário (${prio.revisoes.length} pendente${prio.revisoes.length === 1 ? '' : 's'})`,
    reason: `Na fila: ${prio.revisoes.slice(0, 3).map(e => e.termo).join(', ')}`,
    matchingChallengeIds: chs.filter(c => c.vocabAlvo?.some(t => prio.revisoes.some(e => e.key === vocabKey(lang, t)))).map(c => c.id),
  })
  for (const c of chs) if (c.interesse) items.push({
    id: c.interesse.id, kind: 'interesse', label: c.interesse.titulo, reason: c.interesse.detalhe, matchingChallengeIds: [c.id],
  })
  return items.map(i => ({ ...i, active: active.includes(i.id) }))
}
export function suggestedReason(items: readonly PriorityItem[], challengeId: string): ChoiceReason {
  return items.some(i => i.active && i.kind !== 'interesse' && i.matchingChallengeIds.includes(challengeId)) ? 'habilidade' : 'interesse'
}
export function highlightedChallengeIds(items: readonly PriorityItem[]) {
  return new Set(items.filter(i => i.active).flatMap(i => i.matchingChallengeIds))
}

export interface CityDestinationInfo {
  to: string
  name: string
  country: string
  minutes: number
  price: number
}

export interface CityProgressSummary {
  cityId: string
  cityName: string
  lang: string
  completedChallenges: ChallengeDef[]
  pendingChallenges: ChallengeDef[]
  nextChallenge: ChallengeDef | undefined
  allDone: boolean
  hasProgress: boolean
  destinations: CityDestinationInfo[]
}

export function cityDestinations(cityId: string): CityDestinationInfo[] {
  return destinations(world, cityId).map(d => ({
    to: d.to,
    name: world.cities[d.to]?.content.name ?? d.to,
    country: world.cities[d.to]?.country ?? '',
    minutes: d.minutes,
    price: d.price,
  }))
}

export function cityProgressSummary(
  cityId: string,
  progress?: CityProgress,
  worldProgress?: StoryletCityProgress,
): CityProgressSummary {
  const entry = world.cities[cityId]
  const all = cityChallenges(cityId)
  const flags = [...new Set([...(progress?.flags ?? []), ...(worldProgress?.flags ?? [])])]
  const completedChallenges = all.filter(c => isChallengeDone(c, flags))
  const pendingChallenges = all.filter(c => !isChallengeDone(c, flags))
  const nextChallenge = pendingChallenges[0]
  const allDone = all.length > 0 && pendingChallenges.length === 0
  const hasWorldProgress = Boolean(
    worldProgress && (
      worldProgress.flags.length > 0
      || worldProgress.completedStorylets.length > 0
      || Object.keys(worldProgress.npcMemory).length > 0
    ),
  )
  const hasProgress = Boolean((progress && hasCityProgressData(progress)) || hasWorldProgress)
  return {
    cityId,
    cityName: entry?.content.name ?? cityId,
    lang: entry?.content.lang ?? 'de',
    completedChallenges,
    pendingChallenges,
    nextChallenge,
    allDone,
    hasProgress,
    destinations: cityDestinations(cityId),
  }
}

// Mesmo caminho de migração/serialização usado em main, testável sem localStorage.

export function loadSavedMemory(
  raw: string | null,
  now = Date.now(),
  discoveriesCatalog: readonly DiscoveryDef[] = DISCOVERIES,
): SavedState {
  const legacyLexicons = Object.fromEntries(Object.values(world.cities).map(c => [c.content.lang, c.content.lexicon]))
  const mem = migrate(raw, { defaultLang: 'de', legacyLexicons, now })
  const orders = restoreOrders(mem.orders, ORDERS)
  if (Object.keys(orders).length) {
    mem.orders = orders
    // As etapas já pagas são a fonte histórica das flags compartilhadas.
    // Restaurar antes de criar qualquer cidade também propaga pistas para as demais.
    for (const cityId of Object.keys(world.cities)) {
      const flags = orderRewardFlags(ORDERS, orders, cityId)
      if (!flags.length) continue
      const previous = mem.progresso[cityId]
      mem.progresso[cityId] = sanitizeCityProgress({
        ...previous, flags: [...(previous?.flags ?? []), ...flags],
      })
    }
  }
  const discoveries = restoreDiscoveries(mem.discoveries, discoveriesCatalog)
  if (Object.keys(discoveries).length) mem.discoveries = discoveries
  return mem
}

export interface NpcChoiceStatus {
  npcId: string
  name: string
  role?: string
  summary?: string
  challengeId?: string
  affinity: number
  priceDelta: number
  done: boolean
  available: boolean
  focused: boolean
}

/** A cidade lembra das escolhas do jogador? (memória genérica para a tela inicial) */
export function memoriaCidade(city: Pick<CityContent, 'id' | 'atividades'>, saved: SavedState): boolean {
  const key = city.id.trim().toLowerCase()
  const w = saved.world?.[key]
  if (w && (w.flags.length > 0 || w.completedStorylets.length > 0 || Object.keys(w.npcMemory).length > 0)) return true
  const p = saved.progresso[key]
  if (p && hasCityProgressData(p)) return true
  if (saved.lenaAmiga && Boolean(city.atividades?.length)) return true
  return false
}

/** Lista todos os NPCs interativos simultâneos da cidade com progresso e memória real. */
export function cityNpcStatuses(g: Game): NpcChoiceStatus[] {
  const s = g.state
  const chs = g.city.challenges ?? []
  const out: NpcChoiceStatus[] = []
  for (const n of g.city.npcs) {
    const at = npcStatusAtividade(g, n.id)
    if (!at && !npcIsInteractive(g.city, n)) continue
    const p = npcProgress(s, g.city, n.id)
    if (!at && (n.if || !n.node) && !p.available && !p.done) continue
    const ch = chs.find(c => c.contexto.npc === n.id)
    out.push({
      npcId: n.id,
      name: p.name,
      role: p.role,
      summary: at?.resumo ?? p.summary,
      challengeId: at?.desafioId ?? p.activeStorylet?.challengeId ?? ch?.id,
      affinity: at ? at.afinidade : p.affinity,
      priceDelta: p.priceDelta,
      done: at ? at.feito : p.done,
      available: at ? at.disponivel : (p.available || npcHasKnowledge(g, n.id)),
      focused: s.activeNpcFocus === n.id,
    })
  }
  return out
}

export function captureMemory(
  mem: SavedState,
  g: Game,
  end = false,
  choiceReasons?: ReadonlyMap<string, ChoiceReason>,
) {
  mem.hero = g.state.hero
  const exterior = g.state.interior?.returnAt ?? g.state.player
  mem.posicao = { cidade: g.city.id, x: exterior.x, z: exterior.z }
  mem.level = g.state.level
  mem.profile = g.state.profile
  mem.vocab = g.state.vocab
  mem.lex = vocabToLex(mem.vocab)
  const diary = normalizeDiary(g.state.diary)
  if (diary.entries.length > 0) {
    if (mem.diary) {
      const merged = normalizeDiary(mem.diary)
      const byId = new Map(merged.entries.map(e => [e.id, e]))
      for (const e of diary.entries) byId.set(e.id, e)
      mem.diary = { v: 1, entries: [...byId.values()] }
    } else {
      mem.diary = diary
    }
  }
  mem.lenaAmiga ||= g.state.flags.includes('devolvido')
  const cityKey = g.city.id.trim().toLowerCase()
  const reasonsObj: Record<string, ChoiceReason> = { ...(mem.progresso[cityKey]?.choiceReasons ?? {}) }
  if (choiceReasons) {
    for (const [cid, reason] of choiceReasons) reasonsObj[cid] = reason
  }
  // A retomada reinicia a cena, não a primeira tentativa pedagógica.
  const challengeAssists: Record<string, Assist[]> = {}
  const active = activeChallenge(g)
  for (const ch of g.city.challenges ?? []) {
    if (isChallengeDone(ch, g.state.flags)) continue
    const assists = [...(g.state.challengeAssists[ch.id] ?? [])]
    if (active?.id === ch.id || desafioDeAtividadeEmCurso(g, ch.id) ||
        g.state.evidence.some(e => e.challengeId === ch.id && !e.ok)) assists.push('escolha-guiada')
    if (assists.length) challengeAssists[ch.id] = [...new Set(assists)]
  }
  const durableWorldFlags = g.state.flags.filter(f => f !== 'amiga' || g.state.flags.includes('devolvido'))
  const prevWorld = mem.world?.[cityKey]
  const hasWorldProgress =
    durableWorldFlags.length > 0 ||
    g.state.completedStorylets.length > 0 ||
    Object.keys(g.state.npcMemory).length > 0 ||
    g.state.attemptedNodes.length > 0 ||
    Object.keys(challengeAssists).length > 0 ||
    Object.keys(g.state.challengeAssists).length > 0
  if (hasWorldProgress || prevWorld) {
    mem.world ??= {}
    const mergedWorldAssists: Record<string, Assist[]> = {}
    for (const src of [prevWorld?.challengeAssists, g.state.challengeAssists, challengeAssists]) {
      if (!src) continue
      for (const [id, list] of Object.entries(src)) {
        if (list.length) mergedWorldAssists[id] = [...new Set([...(mergedWorldAssists[id] ?? []), ...list])]
      }
    }
    const mergedCompleted = [...new Set([...(prevWorld?.completedStorylets ?? []), ...g.state.completedStorylets])]
    const mergedNpcMemory = { ...cloneNpcMemoryMap(prevWorld?.npcMemory), ...cloneNpcMemoryMap(g.state.npcMemory) }
    const mergedAttempted = [...new Set([...(prevWorld?.attemptedNodes ?? []), ...g.state.attemptedNodes])]
    mem.world[cityKey] = {
      flags: sanitizeTheoFlags(durableWorldFlags),
      completedStorylets: mergedCompleted,
      npcMemory: mergedNpcMemory,
      ...(mergedAttempted.length ? { attemptedNodes: mergedAttempted } : {}),
      ...(Object.keys(mergedWorldAssists).length ? { challengeAssists: mergedWorldAssists } : {}),
    }
  }
  if (end) mem.visitas++
  const clean = sanitizeCityProgress({
    challengeAssists,
    flags: g.state.flags,
    boat: g.state.boat === 'devolvido' || g.state.flags.includes('devolvido') ? 'devolvido' : 'antes',
    evidence: g.state.evidence,
    savedByChallenge: g.state.savedByChallenge,
    choiceReasons: reasonsObj,
  })
  if (hasCityProgressData(clean)) mem.progresso[cityKey] = clean
  else delete mem.progresso[cityKey]
  const orders = normalizeOrdersMap(g.state.orders)
  if (Object.keys(orders).length > 0) mem.orders = orders
  else delete mem.orders
  const discoveries = normalizeDiscoveriesMap(g.state.discoveries)
  if (Object.keys(discoveries).length > 0) mem.discoveries = discoveries
  else delete mem.discoveries
  const contas = normalizeContasPalavraMap(g.state.contas)
  if (Object.keys(contas).length > 0) mem.contas = contas
  else delete mem.contas
  const tarefas = g.state.tarefas ? normalizarProgressoTarefas(g.state.tarefas) : undefined
  if (tarefas && temProgressoTarefas(tarefas)) mem.tarefas = tarefas
  else delete mem.tarefas
  mem.relogio = agoraJogo(g.state)
  mem.ultimaSessao = g.state.clockBase + Math.round(g.state.t * 1000)
  const cityInteriors = captureCityInteriors(g)
  if (cityInteriors) {
    mem.interiors ??= {}
    mem.interiors[cityKey] = cityInteriors
  } else if (mem.interiors) {
    delete mem.interiors[cityKey]
    if (Object.keys(mem.interiors).length === 0) delete mem.interiors
  }
}

/**
 * Função pura: inicia uma nova visita da cidade indicada limpando apenas o progresso daquela cidade,
 * mantendo herói, perfil, vocabulário/SRS, interesses, diário, encomendas, descobertas e memória do bis irrepetível.
 */
export function resetCityVisit(
  mem: SavedState,
  cityId: string,
  discoveriesCatalog: readonly DiscoveryDef[] = DISCOVERIES,
): SavedState {
  const next = migrate(saveV(mem))
  const key = cityId.trim().toLowerCase()
  if (next.posicao?.cidade === key) delete next.posicao
  const previous = next.progresso[key]
  const prevWorld = next.world?.[key]
  const content = Object.values(world.cities).find(c => c.content.id === key)?.content
  const memoria = content?.memoria ?? []
  // O que a cidade declara preservar entre visitas (desafios, prefixos de flags e de nós).
  const preservar = preservarEmNovaVisita(content)
  const keepFlag = (f: string) => f.startsWith('pista:') || memoria.some(p => f.startsWith(p))
  const kept = [...new Set([
    ...sanitizeTheoFlags([
      ...(previous?.flags ?? []),
      ...(prevWorld?.flags ?? []),
    ]).filter(f => preservar.flags.some(p => f === p || f.startsWith(p + ':'))),
    ...(previous?.flags.filter(keepFlag) ?? []),
    ...(prevWorld?.flags.filter(keepFlag) ?? []),
    ...orderRewardFlags(ORDERS, next.orders, key),
    ...discoveryRewardFlags(discoveriesCatalog, next.discoveries, key, previous?.flags),
  ])]
  // O progresso das descobertas sobrevive à visita, logo suas evidências e
  // referências ao vocabulário também devem sobreviver (inclusive fonte aberta).
  const preservedChallenges = new Set([...preservar.desafios, ...discoveriesCatalog.map(discoveryChallengeId)])
  if (kept.length || previous) {
    next.progresso[key] = sanitizeCityProgress({
      flags: kept,
      evidence: (previous?.evidence ?? []).filter(e => preservedChallenges.has(e.challengeId)),
      challengeAssists: Object.fromEntries(Object.entries(previous?.challengeAssists ?? {}).filter(([id]) => preservedChallenges.has(id))),
      savedByChallenge: Object.fromEntries(Object.entries(previous?.savedByChallenge ?? {}).filter(([id]) => preservedChallenges.has(id))),
      choiceReasons: Object.fromEntries(Object.entries(previous?.choiceReasons ?? {}).filter(([id]) => preservedChallenges.has(id))),
    })
    if (!hasCityProgressData(next.progresso[key])) delete next.progresso[key]
  }
  const desafiosPreservados = new Set(preservar.desafios)
  const onlyPreservados = <T>(record: Record<string, T> | undefined) =>
    Object.fromEntries(Object.entries(record ?? {}).filter(([id]) => desafiosPreservados.has(id)))
  if (next.world) {
    if (kept.length && prevWorld) {
      const attemptedNodes = prevWorld.attemptedNodes?.filter(id => preservar.nos.some(p => id.split(':')[1]?.startsWith(p))) ?? []
      const assists = onlyPreservados(prevWorld.challengeAssists)
      next.world[key] = {
        flags: kept,
        // main: memória por morador e storylets concluídos atravessam a visita nova (só as flags do dia recomeçam)
        completedStorylets: [...prevWorld.completedStorylets],
        npcMemory: structuredClone(prevWorld.npcMemory),
        ...(attemptedNodes.length ? { attemptedNodes } : {}),
        ...(Object.keys(assists).length ? { challengeAssists: assists } : {}),
      }
    } else {
      delete next.world[key]
    }
    if (Object.keys(next.world).length === 0) delete next.world
  }
  if (next.interiors?.[key]) {
    const keptInterior = clearActiveCityInteriors(next.interiors[key])
    if (keptInterior) next.interiors[key] = keptInterior
    else delete next.interiors[key]
    if (Object.keys(next.interiors).length === 0) delete next.interiors
  }
  return next
}

export const serializeSavedMemory = (mem: SavedState) => saveV(mem)
