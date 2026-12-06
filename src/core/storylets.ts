// Motor não linear de storylets, memória por NPC e progresso por cidade (sem DOM).
// Regra 1 (múltiplas opções simultâneas) e Regra 2 (situações, ações, condições e consequências por dados).
import type { Skill } from './pedagogia.ts'

export const WORLD_PROGRESS_SCHEMA = 1 as const

export type NpcStatus = 'disponivel' | 'em-andamento' | 'concluido'

export interface NpcMemoryEntry {
  npcId: string
  visits: number
  affinity: number
  status: NpcStatus
  choices: string[]
  notes: string[]
  lastNode?: string
  lastInteractionAt: number
}

export interface CityProgress {
  flags: string[]
  completedStorylets: string[]
  npcMemory: Record<string, NpcMemoryEntry>
}

export interface WorldProgress {
  v: typeof WORLD_PROGRESS_SCHEMA
  cities: Record<string, CityProgress>
}

export interface StoryletDef {
  id: string
  city: string
  npcId: string
  npcName: string
  role: string
  title: string
  summary: string
  entryNode: string
  challengeId?: string
  interesses: string[]
  skills: Skill[]
  requiresFlags?: string[]
  doneFlags?: string[]
  /** Se verdadeiro, aguarda uma condição narrativa leve (ex.: corrida no reencontro), nunca por CEFR. */
  requiresConditionNote?: string
}

export interface EvaluatedStorylet {
  storylet: StoryletDef
  status: NpcStatus
  ready: boolean
  memory: NpcMemoryEntry
}

export function emptyNpcMemory(npcId: string): NpcMemoryEntry {
  return {
    npcId,
    visits: 0,
    affinity: 0,
    status: 'disponivel',
    choices: [],
    notes: [],
    lastInteractionAt: 0,
  }
}

export function emptyCityProgress(): CityProgress {
  return { flags: [], completedStorylets: [], npcMemory: {} }
}

export function emptyWorldProgress(): WorldProgress {
  return { v: WORLD_PROGRESS_SCHEMA, cities: {} }
}

const VALID_STATUS = new Set<NpcStatus>(['disponivel', 'em-andamento', 'concluido'])

export function normalizeNpcMemoryEntry(npcId: string, raw: unknown): NpcMemoryEntry {
  const base = emptyNpcMemory(npcId)
  if (!raw || typeof raw !== 'object') return base
  const obj = raw as Partial<NpcMemoryEntry>
  return {
    npcId,
    visits: Math.max(0, Math.floor(Number(obj.visits) || 0)),
    affinity: Math.max(0, Math.floor(Number(obj.affinity) || 0)),
    status: obj.status && VALID_STATUS.has(obj.status) ? obj.status : 'disponivel',
    choices: Array.isArray(obj.choices) ? [...new Set(obj.choices.filter((x): x is string => typeof x === 'string' && x.length > 0))] : [],
    notes: Array.isArray(obj.notes) ? [...new Set(obj.notes.filter((x): x is string => typeof x === 'string' && x.length > 0))] : [],
    ...(typeof obj.lastNode === 'string' && obj.lastNode ? { lastNode: obj.lastNode } : {}),
    lastInteractionAt: Math.max(0, Number(obj.lastInteractionAt) || 0),
  }
}

export function normalizeCityProgress(raw: unknown): CityProgress {
  if (!raw || typeof raw !== 'object') return emptyCityProgress()
  const obj = raw as Partial<CityProgress>
  const npcMemory: Record<string, NpcMemoryEntry> = {}
  if (obj.npcMemory && typeof obj.npcMemory === 'object') {
    for (const [id, entry] of Object.entries(obj.npcMemory)) {
      if (!id.trim()) continue
      npcMemory[id] = normalizeNpcMemoryEntry(id, entry)
    }
  }
  return {
    flags: Array.isArray(obj.flags) ? [...new Set(obj.flags.filter((x): x is string => typeof x === 'string' && x.length > 0))] : [],
    completedStorylets: Array.isArray(obj.completedStorylets)
      ? [...new Set(obj.completedStorylets.filter((x): x is string => typeof x === 'string' && x.length > 0))]
      : [],
    npcMemory,
  }
}

export function normalizeWorldProgress(raw: unknown): WorldProgress {
  const out = emptyWorldProgress()
  if (!raw || typeof raw !== 'object') return out
  const cities = (raw as Partial<WorldProgress>).cities
  if (!cities || typeof cities !== 'object') return out
  for (const [cityId, progress] of Object.entries(cities)) {
    if (!cityId.trim()) continue
    out.cities[cityId] = normalizeCityProgress(progress)
  }
  return out
}

export function cloneWorldProgress(w: WorldProgress): WorldProgress {
  return normalizeWorldProgress(w)
}

export function ensureNpcMemory(map: Record<string, NpcMemoryEntry>, npcId: string): NpcMemoryEntry {
  return (map[npcId] ??= emptyNpcMemory(npcId))
}

export interface NoteNpcInteractionInput {
  nodeId?: string
  choice?: string
  note?: string
  affinityDelta?: number
  status?: NpcStatus
  now?: number
  countVisit?: boolean
}

export function noteNpcInteraction(
  map: Record<string, NpcMemoryEntry>,
  npcId: string,
  input: NoteNpcInteractionInput = {},
): NpcMemoryEntry {
  const m = ensureNpcMemory(map, npcId)
  if (input.countVisit) m.visits++
  if (input.affinityDelta) m.affinity = Math.max(0, m.affinity + input.affinityDelta)
  if (input.nodeId) m.lastNode = input.nodeId
  if (input.choice && !m.choices.includes(input.choice)) m.choices.push(input.choice)
  if (input.note && !m.notes.includes(input.note)) m.notes.push(input.note)
  if (input.status) {
    if (m.status !== 'concluido' || input.status === 'concluido') m.status = input.status
  } else if (m.status === 'disponivel' && (input.countVisit || input.choice || input.note)) {
    m.status = 'em-andamento'
  }
  if (input.now !== undefined) m.lastInteractionAt = Math.max(m.lastInteractionAt, input.now)
  return m
}

export function storyletStatus(
  st: StoryletDef,
  flags: readonly string[],
  npcMemory: Record<string, NpcMemoryEntry>,
): NpcStatus {
  if (st.doneFlags?.some(f => flags.includes(f))) return 'concluido'
  const mem = npcMemory[st.npcId]
  if (mem?.status === 'concluido' && (!st.doneFlags || st.doneFlags.length === 0)) return 'concluido'
  if (mem && (mem.visits > 0 || mem.choices.length > 0 || mem.notes.length > 0)) return 'em-andamento'
  return 'disponivel'
}

export function evaluateStorylets(
  storylets: readonly StoryletDef[],
  flags: readonly string[],
  npcMemory: Record<string, NpcMemoryEntry>,
): EvaluatedStorylet[] {
  return storylets.map(storylet => {
    const status = storyletStatus(storylet, flags, npcMemory)
    const ready = !storylet.requiresFlags?.length || storylet.requiresFlags.every(f =>
      f.startsWith('!') ? !flags.includes(f.slice(1)) : flags.includes(f))
    return {
      storylet,
      status,
      ready,
      memory: npcMemory[storylet.npcId] ?? emptyNpcMemory(storylet.npcId),
    }
  })
}

export interface SituationActionRule {
  storyId: string
  action: string
  ifFlags?: string[]
  setFlags?: string[]
  npcId: string
  note: string
  affinityDelta?: number
}

/** Prova pura da regra 2: a mesma ação em duas histórias distintas produz consequências só pelos dados. */
export function applySituationAction(
  rules: readonly SituationActionRule[],
  storyId: string,
  action: string,
  flags: string[],
  npcMemory: Record<string, NpcMemoryEntry>,
  now = 0,
): SituationActionRule | null {
  const rule = rules.find(r =>
    r.storyId === storyId &&
    r.action === action &&
    (r.ifFlags ?? []).every(f => f.startsWith('!') ? !flags.includes(f.slice(1)) : flags.includes(f)),
  )
  if (!rule) return null
  for (const f of rule.setFlags ?? []) if (!flags.includes(f)) flags.push(f)
  noteNpcInteraction(npcMemory, rule.npcId, {
    choice: `${storyId}:${action}`,
    note: rule.note,
    affinityDelta: rule.affinityDelta ?? 1,
    now,
  })
  return rule
}
