// Diário de pistas, encaminhamentos e descobertas (sem DOM, áudio ou rede).
// Garante que o jogador nunca fique preso (regra 12) e preserva pistas de viagem (#8) e NPCs (#7).

export const DIARY_SCHEMA = 1 as const

export type DiaryEntryKind = 'pista' | 'encaminhamento' | 'profissao' | 'viagem' | 'descoberta'

export interface DiaryEntry {
  id: string
  kind: DiaryEntryKind
  city: string
  title: string
  summary: string
  npcId?: string
  referToNpcId?: string
  travelTo?: string
  intentId?: string
  createdAt: number
}

export interface DiaryStore {
  v: typeof DIARY_SCHEMA
  entries: DiaryEntry[]
}

export function emptyDiary(): DiaryStore {
  return { v: DIARY_SCHEMA, entries: [] }
}

export function cloneDiary(store: DiaryStore): DiaryStore {
  return {
    v: DIARY_SCHEMA,
    entries: store.entries.map(e => ({ ...e })),
  }
}

const VALID_KINDS = new Set<DiaryEntryKind>(['pista', 'encaminhamento', 'profissao', 'viagem', 'descoberta'])

export function normalizeDiary(raw: unknown): DiaryStore {
  if (!raw || typeof raw !== 'object') return emptyDiary()
  const rawEntries = (raw as Partial<DiaryStore>).entries
  if (!Array.isArray(rawEntries)) return emptyDiary()
  const seen = new Set<string>()
  const entries: DiaryEntry[] = []
  for (const item of rawEntries) {
    if (!item || typeof item !== 'object') continue
    const e = item as Partial<DiaryEntry>
    const id = typeof e.id === 'string' ? e.id.trim() : ''
    const title = typeof e.title === 'string' ? e.title.trim() : ''
    const summary = typeof e.summary === 'string' ? e.summary.trim() : ''
    if (!id || !title || !summary || seen.has(id)) continue
    seen.add(id)
    const kind: DiaryEntryKind = e.kind && VALID_KINDS.has(e.kind) ? e.kind : 'pista'
    entries.push({
      id,
      kind,
      city: typeof e.city === 'string' && e.city.trim() ? e.city.trim() : 'freiburg',
      title,
      summary,
      ...(typeof e.npcId === 'string' && e.npcId ? { npcId: e.npcId } : {}),
      ...(typeof e.referToNpcId === 'string' && e.referToNpcId ? { referToNpcId: e.referToNpcId } : {}),
      ...(typeof e.travelTo === 'string' && e.travelTo ? { travelTo: e.travelTo } : {}),
      ...(typeof e.intentId === 'string' && e.intentId ? { intentId: e.intentId } : {}),
      createdAt: Math.max(0, Number(e.createdAt) || 0),
    })
  }
  return { v: DIARY_SCHEMA, entries }
}

export interface AddDiaryInput {
  id: string
  kind: DiaryEntryKind
  city: string
  title: string
  summary: string
  npcId?: string
  referToNpcId?: string
  travelTo?: string
  intentId?: string
  createdAt?: number
}

/** Grava uma pista/encaminhamento no diário sem duplicar o mesmo id. */
export function addDiaryEntry(store: DiaryStore, input: AddDiaryInput): { entry: DiaryEntry; added: boolean } {
  const id = input.id.trim()
  const existing = store.entries.find(e => e.id === id)
  if (existing) {
    if (!existing.travelTo && input.travelTo) existing.travelTo = input.travelTo
    if (!existing.referToNpcId && input.referToNpcId) existing.referToNpcId = input.referToNpcId
    return { entry: existing, added: false }
  }
  const entry: DiaryEntry = {
    id,
    kind: input.kind,
    city: input.city,
    title: input.title.trim(),
    summary: input.summary.trim(),
    ...(input.npcId ? { npcId: input.npcId } : {}),
    ...(input.referToNpcId ? { referToNpcId: input.referToNpcId } : {}),
    ...(input.travelTo ? { travelTo: input.travelTo } : {}),
    ...(input.intentId ? { intentId: input.intentId } : {}),
    createdAt: Math.max(0, Number(input.createdAt) || 0),
  }
  store.entries.push(entry)
  return { entry, added: true }
}

export function hasDiaryEntry(store: DiaryStore, id: string): boolean {
  return store.entries.some(e => e.id === id)
}

export function diaryEntriesForCity(store: DiaryStore, cityId?: string): DiaryEntry[] {
  const list = cityId ? store.entries.filter(e => e.city === cityId || e.travelTo === cityId) : store.entries
  return [...list].sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id))
}

export function diaryTravelClues(store: DiaryStore, toCity?: string): DiaryEntry[] {
  return store.entries.filter(e => Boolean(e.travelTo) && (!toCity || e.travelTo === toCity))
}
