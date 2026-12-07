// Motor declarativo de situações/storylets e memória por NPC (100% puro: zero DOM/three/áudio/rede).
// Conteúdo novo entra como pacote JSON mesclado em CityContent, sem `if` por personagem.
import { diaDe, ehRelogio, relogio } from './relogio.ts'
import { agoraJogo } from './tempo.ts'
import { ehRev } from './rev.ts'
import { ehFlagDeElo, flagDeElo } from './elos.ts'
import { ehContagem, flagDeContagem } from './contagem.ts'
import { LEVELS, type Choice, type CityContent, type Dialog, type ExploreSpotDef, type FlagCond, type Level, type LevelTuning, type NpcDef, type Word } from './types.ts'
import { applyReward, type Hero, type Reward, type RpgCatalog, type RpgEvent } from './rpg.ts'
import { ASSISTS, type Assist, type ChallengeDef, type ProfileByLang, type Skill } from './pedagogia.ts'

export interface StoryletCondition {
  /** Flags obrigatórias no estado da cidade (aceita negação com `!flag`). */
  ifFlags?: string[]
  /** Flags proibidas no estado da cidade. */
  notFlags?: string[]
  /** Afinidade mínima exigida na memória do NPC. */
  minAffinity?: number
  /** Afinidade máxima permitida na memória do NPC. */
  maxAffinity?: number
  /** NPC cuja memória é avaliada (padrão: `storylet.npcId`). */
  affinityNpcId?: string
  /** Profissão ativa exigida no herói. */
  requiredJob?: string
  /** Skill exigida no herói. */
  requiredSkill?: string
  /** Item exigido no inventário do herói (quantidade > 0). */
  requiredItem?: string
  /** Tags obrigatórias na memória do NPC. */
  requiredTags?: string[]
  /** Tags proibidas na memória do NPC. */
  notTags?: string[]
  /** Se verdadeiro, continua elegível mesmo após constar em `completedStorylets`. */
  repeatable?: boolean
}

export interface StoryletConsequence {
  /** Flags a registrar no estado da cidade. */
  setFlags?: string[]
  /** Flags a remover do estado da cidade. */
  unsetFlags?: string[]
  /** NPC afetado na memória (padrão: NPC do diálogo atual). */
  npcId?: string
  /** Delta de afinidade na memória do NPC (positivo ou negativo). */
  affinityDelta?: number
  /** Tag(s) lembrada(s) pelo NPC (ex.: 'cortes', 'negociou', 'gentil'). */
  rememberTag?: string | string[]
  /** Desconto-alvo em centavos (negativo); mantém o melhor desconto sem acumular. */
  priceDelta?: number
  /** Pistas gravadas na memória do NPC e expostas como flags `pista:<id>`. */
  clues?: string[]
  /** Entradas do diário resolvidas pelo encerramento desta atividade. */
  resolveClues?: string[]
  /** ID(s) de storylets concluídos por esta escolha. */
  completeStorylet?: string | string[]
  /** Recompensa RPG opcional associada à consequência. */
  reward?: Reward
  /** Registro opcional para o resumo da partida. */
  log?: string
}

export interface StoryletDef {
  id: string
  npcId: string
  title: string
  summary: string
  /** Nó inicial do diálogo deste storylet (deve existir em A1/A2/B1). */
  entryNode: string
  /** Nós adicionais pertencentes a este storylet. */
  nodes?: string[]
  /** Prioridade de seleção entre storylets elegíveis do mesmo NPC (maior vence). */
  priority?: number
  /** Tags de interesse para escolha livre. */
  interests?: string[]
  /** Habilidades linguísticas trabalhadas. */
  skills?: Skill[]
  /** Ação de profissão destacada (ex.: investigar, negociar). */
  professionAction?: string
  /** Desafio pedagógico associado em `city.challenges`, se houver. */
  challengeId?: string
  /** Condições avaliadas dinamicamente sobre o estado e a memória do NPC. */
  conditions?: StoryletCondition
}

export interface NpcMemory {
  affinity: number
  tags: string[]
  /** Ajuste de preço persistente em centavos (negativo = desconto). */
  priceDelta: number
  clues: string[]
  completed: string[]
  interactions: number
}

export interface CityProgress {
  flags: string[]
  completedStorylets: string[]
  npcMemory: Record<string, NpcMemory>
  /** Tentativas e apoios sobrevivem a reabrir uma cena, sem transformar repetição em evidência autônoma. */
  attemptedNodes?: string[]
  challengeAssists?: Record<string, Assist[]>
}

export interface TravelLead {
  id: string
  toCity: string
  title: string
  summary: string
  /** Morador que oferece a pista na cidade de origem. */
  npcId?: string
  ifFlags?: string[]
  notFlags?: string[]
  targetNpcId?: string
  targetPlace?: string
}

export interface StoryletPackJson {
  cityId?: string
  speakers?: Record<string, string>
  npcs?: NpcDef[]
  spots?: ExploreSpotDef[]
  dialog?: Partial<Record<Level, Dialog>>
  lexicon?: Word[]
  challenges?: ChallengeDef[]
  storylets?: StoryletDef[]
  travelLeads?: TravelLead[]
  clueNotes?: CityContent['clueNotes']
  clueAliases?: CityContent['clueAliases']
}

/** Recorte mínimo de estado necessário para avaliar storylets e aplicar consequências. */
export interface StoryletStateView {
  level: Level
  flags: string[]
  completedStorylets: string[]
  npcMemory: Record<string, NpcMemory>
  hero: Hero
  log?: string[]
  clockBase?: number
  jogoBase?: number
  t?: number
  ausenciaDias?: number
  rev?: { dia: string; flags: string[] }
  profile?: ProfileByLang
  freeExplore?: boolean
}

export function emptyNpcMemory(): NpcMemory {
  return { affinity: 0, tags: [], priceDelta: 0, clues: [], completed: [], interactions: 0 }
}

const dedupStrings = (raw: unknown): string[] =>
  Array.isArray(raw) ? [...new Set(raw.filter((x): x is string => typeof x === 'string' && x.trim().length > 0))] : []

const finiteInt = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? Math.trunc(v) : 0

export function normalizeNpcMemory(raw: unknown): NpcMemory {
  if (!raw || typeof raw !== 'object') return emptyNpcMemory()
  const obj = raw as Partial<NpcMemory>
  return {
    affinity: finiteInt(obj.affinity),
    tags: dedupStrings(obj.tags),
    priceDelta: finiteInt(obj.priceDelta),
    clues: dedupStrings(obj.clues),
    completed: dedupStrings(obj.completed),
    interactions: Math.max(0, finiteInt(obj.interactions)),
  }
}

export function cloneNpcMemoryMap(raw?: Record<string, NpcMemory>): Record<string, NpcMemory> {
  const out: Record<string, NpcMemory> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [id, mem] of Object.entries(raw)) {
    const key = id.trim()
    if (!key) continue
    out[key] = normalizeNpcMemory(mem)
  }
  return out
}

export function emptyCityProgress(): CityProgress {
  return { flags: [], completedStorylets: [], npcMemory: {} }
}

export function normalizeCityProgress(raw: unknown): CityProgress {
  if (!raw || typeof raw !== 'object') return emptyCityProgress()
  const obj = raw as Partial<CityProgress>
  const attemptedNodes = dedupStrings(obj.attemptedNodes)
  const challengeAssists = Object.fromEntries(Object.entries(obj.challengeAssists ?? {}).flatMap(([id, list]) => {
    const assists = dedupStrings(list).filter((a): a is Assist => ASSISTS.includes(a as Assist))
    return id && assists.length ? [[id, assists]] : []
  }))
  return {
    flags: dedupStrings(obj.flags),
    completedStorylets: dedupStrings(obj.completedStorylets),
    npcMemory: cloneNpcMemoryMap(obj.npcMemory),
    ...(attemptedNodes.length ? { attemptedNodes } : {}),
    ...(Object.keys(challengeAssists).length ? { challengeAssists } : {}),
  }
}

export function normalizeWorldProgress(raw: unknown): Record<string, CityProgress> {
  const out: Record<string, CityProgress> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [cityId, prog] of Object.entries(raw as Record<string, unknown>)) {
    const key = cityId.trim().toLowerCase()
    if (!key) continue
    out[key] = normalizeCityProgress(prog)
  }
  return out
}

const hasOneFlag = (flags: readonly string[], expr: string) =>
  expr.startsWith('!') ? !flags.includes(expr.slice(1)) : flags.includes(expr)

export const hasFlag = (flags: readonly string[], expr?: FlagCond) =>
  !expr ? true : typeof expr === 'string' ? hasOneFlag(flags, expr) : expr.every(f => hasOneFlag(flags, f))

function mergeById<T extends { id: string }>(base: readonly T[] | undefined, extra: readonly T[] | undefined): T[] {
  const out = [...(base ?? [])]
  for (const item of extra ?? []) {
    const idx = out.findIndex(x => x.id === item.id)
    if (idx >= 0) out[idx] = item
    else out.push(item)
  }
  return out
}

function mergeNpcs(base: readonly NpcDef[], extra: readonly NpcDef[] | undefined): NpcDef[] {
  const out = base.map(n => ({ ...n, at: { ...n.at }, ...(n.storyletIds ? { storyletIds: [...n.storyletIds] } : {}) }))
  for (const incoming of extra ?? []) {
    const idx = out.findIndex(n => n.id === incoming.id)
    if (idx >= 0) {
      const prev = out[idx]
      const storyletIds = [...new Set([...(prev.storyletIds ?? []), ...(incoming.storyletIds ?? [])])]
      out[idx] = {
        ...prev,
        ...incoming,
        at: incoming.at ? { ...incoming.at } : prev.at,
        ...(storyletIds.length ? { storyletIds } : {}),
      }
    } else {
      out.push({
        ...incoming,
        at: { ...incoming.at },
        ...(incoming.storyletIds ? { storyletIds: [...incoming.storyletIds] } : {}),
      })
    }
  }
  return out
}

function mergeLexicon(base: readonly Word[], extra: readonly Word[] | undefined): Word[] {
  const out = [...base]
  const seen = new Set(out.map(w => w.de.trim().toLowerCase()))
  const compile = (re: string) => { try { return new RegExp(re, 'iu') } catch { return null } }
  const cabecas = (w: Word) => w.de.split('/').map(s => s.trim())
  const compiled = out.map(w => ({ w, re: compile(w.re) }))
  for (const w of extra ?? []) {
    const key = w.de.trim().toLowerCase()
    if (seen.has(key)) continue
    const wRe = compile(w.re)
    const competes = wRe !== null && compiled.some(a =>
      a.re !== null && cabecas(w).some(h => a.re!.test(h)) && cabecas(a.w).some(h => wRe.test(h)),
    )
    if (competes) continue
    seen.add(key)
    const copy = { ...w }
    out.push(copy)
    compiled.push({ w: copy, re: wRe })
  }
  return out
}

/** Mescla um pacote JSON reutilizável em `CityContent` sem mutar a cidade base. */
export function loadStoryletPack(baseCity: CityContent, pack: StoryletPackJson): CityContent {
  const dialog: Record<Level, Dialog> = {
    A1: { ...baseCity.dialog.A1, ...(pack.dialog?.A1 ?? {}) },
    A2: { ...baseCity.dialog.A2, ...(pack.dialog?.A2 ?? {}) },
    B1: { ...baseCity.dialog.B1, ...(pack.dialog?.B1 ?? {}) },
  }
  const challenges = mergeById(baseCity.challenges, pack.challenges)
  const storylets = mergeById(baseCity.storylets, pack.storylets)
  const travelLeads = mergeById(baseCity.travelLeads, pack.travelLeads)
  const spots = mergeById(baseCity.spots, pack.spots)

  const clueNotes = baseCity.clueNotes || pack.clueNotes ? { ...baseCity.clueNotes, ...pack.clueNotes } : undefined
  const clueAliases = baseCity.clueAliases || pack.clueAliases ? { ...baseCity.clueAliases, ...pack.clueAliases } : undefined

  return {
    ...baseCity,
    speakers: { ...baseCity.speakers, ...(pack.speakers ?? {}) },
    npcs: mergeNpcs(baseCity.npcs, pack.npcs),
    ...(spots.length ? { spots } : {}),
    dialog,
    lexicon: mergeLexicon(baseCity.lexicon, pack.lexicon),
    challenges,
    ...(clueNotes ? { clueNotes } : {}),
    ...(clueAliases ? { clueAliases } : {}),
    ...(storylets.length ? { storylets } : {}),
    ...(travelLeads.length ? { travelLeads } : {}),
  }
}

/** Pacote completo: a única adaptação de representação é null → Infinity (só quando o campo existe). */
export type CityPackJson = Omit<CityContent, 'tuning'> & {
  v: number
  tuning: Record<Level, Omit<LevelTuning, 'boatVisible'> & { boatVisible?: number | null }>
}

export function loadCityPack(raw: CityPackJson): CityContent {
  const { v, tuning, ...city } = structuredClone(raw)
  if (v !== 1 || !city.id?.trim() || !city.name?.trim() || !city.lang?.trim()) throw new Error('pacote de cidade inválido')
  const ids = Object.keys(city.dialog.A1 ?? {}).sort()
  if (!ids.length) throw new Error('dialog.A1 vazio')
  for (const n of city.npcs) {
    if (!city.speakers[n.who]) throw new Error(`speaker desconhecido: ${n.who}`)
    if (n.node && !ids.includes(n.node)) throw new Error(`nó inexistente: ${n.node}`)
  }
  const levels = {} as CityContent['tuning']
  for (const level of LEVELS) {
    if (Object.keys(city.dialog[level] ?? {}).sort().join('|') !== ids.join('|')) throw new Error(`nós de ${level} diferem de A1`)
    const { boatVisible, ...tuningLimpo } = tuning[level]
    levels[level] = boatVisible === undefined ? tuningLimpo : { ...tuningLimpo, boatVisible: boatVisible ?? Infinity }
    for (const [id, node] of Object.entries(city.dialog[level])) {
      for (const l of [...node.lines, ...node.choices.flatMap(c => c.reply ?? [])]) {
        if (!city.speakers[l.who]) throw new Error(`speaker desconhecido: ${l.who}`)
      }
      for (const c of node.choices) {
        if (c.next && !ids.includes(c.next)) throw new Error(`${id}: next inexistente`)
        if (!c.ok && !c.reply?.length) throw new Error(`${id}: falta reply`)
      }
    }
  }
  return { ...city, tuning: levels }
}

/** Expande aliases declarados de pistas (inclusive saves de versões anteriores). */
export function expandClueAliases(city: CityContent, flags: string[]) {
  let previous = -1
  while (previous !== flags.length) {
    previous = flags.length
    for (const [source, aliases] of Object.entries(city.clueAliases ?? {})) {
      if (flags.includes(source)) for (const f of aliases) if (!flags.includes(f)) flags.push(f)
    }
  }
}

/** Avalia flags reais e virtuais (relógio do mundo, revisão, elos/medalhas, contagens). */
const temFlagView = (s: StoryletStateView, f: string): boolean =>
  s.flags.includes(f)
  || (ehRelogio(f) && (s.jogoBase !== undefined || s.clockBase !== undefined) && relogio(agoraJogo(s)).includes(f))
  || (ehRev(f) && Boolean(s.rev?.flags.includes(f)))
  || (ehFlagDeElo(f) && Boolean(flagDeElo({ profile: s.profile, hero: s.hero }, f)))
  || (ehContagem(f) && Boolean(flagDeContagem(s.flags, s.hero, s.ausenciaDias, f)))
const hasOneView = (s: StoryletStateView, f: string): boolean => (f.startsWith('!') ? !temFlagView(s, f.slice(1)) : temFlagView(s, f))
const hasCondView = (s: StoryletStateView, cond?: FlagCond): boolean =>
  !cond ? true : typeof cond === 'string' ? hasOneView(s, cond) : cond.every(x => hasOneView(s, x))

/** Avalia uma condição declarativa sobre estado, herói e memória do NPC (zero `if` de personagem). */
export function matchesCondition(
  state: StoryletStateView,
  cond: StoryletCondition | undefined,
  storyletId: string,
  defaultNpcId: string,
): boolean {
  if (!cond?.repeatable && state.completedStorylets.includes(storyletId)) return false
  if (!cond) return true

  for (const f of cond.ifFlags ?? []) {
    if (!hasOneView(state, f)) return false
  }
  for (const f of cond.notFlags ?? []) {
    if (temFlagView(state, f)) return false
  }

  const memNpc = cond.affinityNpcId ?? defaultNpcId
  const mem = state.npcMemory[memNpc]
  const affinity = mem?.affinity ?? 0
  if (typeof cond.minAffinity === 'number' && affinity < cond.minAffinity) return false
  if (typeof cond.maxAffinity === 'number' && affinity > cond.maxAffinity) return false

  const tags = mem?.tags ?? []
  for (const t of cond.requiredTags ?? []) {
    if (!tags.includes(t)) return false
  }
  for (const t of cond.notTags ?? []) {
    if (tags.includes(t)) return false
  }

  if (cond.requiredJob && state.hero.job !== cond.requiredJob) return false
  if (cond.requiredSkill && !state.hero.skills.includes(cond.requiredSkill)) return false
  if (cond.requiredItem && (state.hero.items[cond.requiredItem] ?? 0) <= 0) return false

  return true
}

function storyletsForNpc(city: CityContent, npcId: string): StoryletDef[] {
  const all = city.storylets ?? []
  const npc = city.npcs.find(n => n.id === npcId)
  const linked = new Set(npc?.storyletIds ?? [])
  return all.filter(st => st.npcId === npcId || linked.has(st.id))
}

/** Lista todos os storylets elegíveis da cidade (ou de um NPC específico), ordenados por prioridade. */
export function eligibleStorylets(state: StoryletStateView, city: CityContent, npcId?: string): StoryletDef[] {
  const pool = npcId ? storyletsForNpc(city, npcId) : (city.storylets ?? [])
  return pool
    .map((st, idx) => ({ st, idx }))
    .filter(({ st }) => matchesCondition(state, st.conditions, st.id, st.npcId))
    .sort((a, b) => ((b.st.priority ?? 0) - (a.st.priority ?? 0)) || (a.idx - b.idx))
    .map(({ st }) => st)
}

/** Resolve o storylet ativo de um NPC com base em `storylets` e `npcMemory`. */
export function resolveNpcStorylet(state: StoryletStateView, city: CityContent, npcId: string): StoryletDef | null {
  const dialog = city.dialog[state.level]
  for (const st of eligibleStorylets(state, city, npcId)) {
    if (dialog[st.entryNode]) return st
  }
  return null
}

/** Conversa que o morador tem agora: `antes`, 1º capítulo (`node`/`done`) e depois os `capitulos` cuja condição vale. */
export function capituloAtual(state: StoryletStateView, npc: NpcDef): { node: string; done?: string } | null {
  if (!hasCondView(state, npc.if)) return null
  const antes = npc.capitulos?.find(c => c.antes && hasCondView(state, c.if) && !state.flags.includes(c.done))
  if (antes) return antes
  if (npc.node && !(npc.done && state.flags.includes(npc.done))) return { node: npc.node, done: npc.done }
  const hoje = diaDe(agoraJogo(state))
  for (const c of npc.capitulos ?? []) {
    // Ritual diário espera o dia seguinte se hoje já houve outra conversa encerrada com o morador.
    if ((c.diario || c.outroDia) && state.flags.includes(`${npc.id}:visto@${hoje}`)) continue
    const done = c.diario ? `${c.done}@${hoje}` : c.done
    if (hasCondView(state, c.if) && !state.flags.includes(done)) return { node: c.node, done }
  }
  return null
}

/** Escolhe o nó de diálogo ativo de um NPC (prioriza capítulos ativos da main; senão storylets declarativos). */
export function resolveNpcNode(state: StoryletStateView, city: CityContent, npcId: string): string | null {
  const npc = city.npcs.find(n => n.id === npcId)
  if (!npc) return null
  const dialog = city.dialog[state.level]
  const npcStorylets = storyletsForNpc(city, npcId)
  if (npc.capitulos?.length || npcStorylets.length === 0) {
    const cap = capituloAtual(state, npc)
    if (cap && dialog[cap.node]) return cap.node
  }
  if (npcStorylets.length > 0) {
    const st = resolveNpcStorylet(state, city, npcId)
    if (!st) return null
    if (npc.if && !hasCondView(state, npc.if) && !state.freeExplore) {
      const hasPositiveCond = (cond?: FlagCond) => {
        if (!cond) return false
        const list = typeof cond === 'string' ? [cond] : cond
        return list.some(f => !f.startsWith('!')) && hasCondView(state, cond)
      }
      const entry = dialog[st.entryNode]
      const hasEntryLead = Boolean(entry?.lines.some(l => hasPositiveCond(l.if)))
        || Boolean(st.conditions?.ifFlags?.some(f => !f.startsWith('!') && temFlagView(state, f)))
      if (!hasEntryLead) return null
    }
    return st.entryNode
  }
  return null
}

/** Custo efetivo de uma escolha em centavos, considerando o ajuste de preço salvo na memória do NPC. */
export function effectiveChoiceCost(
  state: Pick<StoryletStateView, 'npcMemory'>,
  choice: Pick<Choice, 'cost'>,
  npcId?: string | null,
): number {
  if (!choice.cost || choice.cost <= 0) return 0
  const delta = npcId ? (state.npcMemory[npcId]?.priceDelta ?? 0) : 0
  return Math.max(0, choice.cost + delta)
}

const toList = (v?: string | string[]): string[] => !v ? [] : Array.isArray(v) ? v : [v]

/**
 * Aplica consequências declarativas de uma escolha no estado, na memória do NPC e no herói.
 * Altera flags, afinidade, tags lembradas, ajuste de preço/desconto, pistas, conclusão de storylets e recompensas.
 */
export function applyStoryletConsequences(
  state: StoryletStateView,
  hero: Hero,
  rpg: RpgCatalog,
  choice: Choice,
  npcId?: string | null,
): RpgEvent[] {
  const cons = choice.consequences
  if (!cons) return []
  const events: RpgEvent[] = []

  for (const f of cons.setFlags ?? []) {
    if (!state.flags.includes(f)) state.flags.push(f)
  }
  for (const f of cons.unsetFlags ?? []) {
    const idx = state.flags.indexOf(f)
    if (idx >= 0) state.flags.splice(idx, 1)
  }

  const targetNpc = cons.npcId ?? npcId ?? undefined
  const tags = toList(cons.rememberTag)
  const clues = cons.clues ?? []
  const doneIds = toList(cons.completeStorylet)

  const touchesMemory = Boolean(
    targetNpc && (
      typeof cons.affinityDelta === 'number' ||
      tags.length > 0 ||
      typeof cons.priceDelta === 'number' ||
      clues.length > 0 ||
      doneIds.length > 0
    ),
  )

  const mem = touchesMemory && targetNpc
    ? (state.npcMemory[targetNpc] ??= emptyNpcMemory())
    : null

  if (mem) {
    mem.interactions++
    if (typeof cons.affinityDelta === 'number') mem.affinity += cons.affinityDelta
    for (const tag of tags) if (!mem.tags.includes(tag)) mem.tags.push(tag)
    if (typeof cons.priceDelta === 'number') mem.priceDelta = Math.min(mem.priceDelta, cons.priceDelta)
    for (const clue of clues) if (!mem.clues.includes(clue)) mem.clues.push(clue)
    for (const sid of doneIds) if (!mem.completed.includes(sid)) mem.completed.push(sid)
  }

  for (const clue of clues) {
    const flagName = clue.startsWith('pista:') ? clue : `pista:${clue}`
    if (!state.flags.includes(flagName)) state.flags.push(flagName)
  }
  for (const sid of doneIds) {
    if (!state.completedStorylets.includes(sid)) state.completedStorylets.push(sid)
  }
  if (cons.log && state.log && !state.log.includes(cons.log)) {
    state.log.push(cons.log)
  }
  if (cons.reward) {
    events.push(...applyReward(hero, cons.reward, rpg))
  }
  return events
}

/** Verdadeiro se o NPC possui qualquer interação (storylets declarativos ou nó legado). */
export function npcIsInteractive(city: CityContent, npc: NpcDef): boolean {
  return Boolean(npc.node || npc.capitulos?.length || npc.storyletIds?.length || city.storylets?.some(st => st.npcId === npc.id))
}

export interface NpcProgressView {
  npcId: string
  name: string
  role?: string
  summary?: string
  affinity: number
  priceDelta: number
  tags: string[]
  clues: string[]
  completed: number
  total: number
  activeStorylet: StoryletDef | null
  available: boolean
  done: boolean
}

/** Projeção pura do progresso por NPC na cidade atual (usada pelo quadro de escolhas). */
export function npcProgress(state: StoryletStateView, city: CityContent, npcId: string): NpcProgressView {
  const npc = city.npcs.find(n => n.id === npcId)
  const mem = state.npcMemory[npcId]
  const npcStories = storyletsForNpc(city, npcId)
  const nonRepeatable = npcStories.filter(s => !s.conditions?.repeatable)
  const completedCount = nonRepeatable.filter(s => state.completedStorylets.includes(s.id)).length
  const activeStorylet = resolveNpcStorylet(state, city, npcId)
  const activeNode = resolveNpcNode(state, city, npcId)
  const legacyFlags = [npc?.done, ...(npc?.capitulos ?? []).map(c => c.done)].filter((f): f is string => !!f)
  const legacyCompleted = legacyFlags.filter(f => state.flags.includes(f)).length
  const legacyDone = legacyFlags.length > 0 && legacyCompleted === legacyFlags.length
  const finishedChallenge = city.challenges?.some(ch => ch.contexto.npc === npcId &&
    ch.contexto.fimFlags?.some(f => state.flags.includes(f)))
  const done = Boolean(legacyDone || finishedChallenge || (nonRepeatable.length > 0 && completedCount >= nonRepeatable.length))
  const who = npc?.who ?? npcId
  return {
    npcId,
    name: city.speakers[who] ?? npcId,
    role: npc?.role,
    summary: activeStorylet?.summary ?? npc?.summary,
    affinity: mem?.affinity ?? 0,
    priceDelta: mem?.priceDelta ?? 0,
    tags: [...(mem?.tags ?? [])],
    clues: [...(mem?.clues ?? [])],
    completed: nonRepeatable.length > 0 ? completedCount : legacyCompleted,
    total: nonRepeatable.length > 0 ? nonRepeatable.length : ((npc?.node ? 1 : 0) + (npc?.capitulos?.length ?? 0)),
    activeStorylet,
    available: Boolean(activeNode),
    done,
  }
}
