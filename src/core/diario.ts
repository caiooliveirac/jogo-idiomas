// Diário estruturado de pistas, encaminhamentos, NPCs e viagens (regras 5 e 12 — issue #26).
// Módulo 100% puro: zero DOM, three.js, áudio ou chamadas de rede.

export const DIARY_SCHEMA = 1 as const

export const DIARY_KINDS = ['pista', 'encaminhamento', 'npc', 'viagem', 'fato'] as const
export type DiaryKind = (typeof DIARY_KINDS)[number]

const VALID_KINDS = new Set<string>(DIARY_KINDS)

export interface DiaryEntry {
  id: string
  city: string
  kind: DiaryKind
  title: string
  detail: string
  npcId?: string
  place?: string
  targetCity?: string
  t: number
  resolved?: boolean
}

export type DiaryEntryInput = Omit<DiaryEntry, 't'> & { t?: number }

export interface DiaryStore {
  v: 1
  entries: DiaryEntry[]
}

/** Cria um diário vazio no schema atual. */
export function emptyDiary(): DiaryStore {
  return { v: DIARY_SCHEMA, entries: [] }
}

function cleanText(v: unknown): string {
  return typeof v === 'string' ? v.trim() : ''
}

function cleanOptionalText(v: unknown): string | undefined {
  const s = cleanText(v)
  return s ? s : undefined
}

function cleanTimestamp(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback
}

function cloneEntry(e: DiaryEntry): DiaryEntry {
  const out: DiaryEntry = {
    id: e.id,
    city: e.city,
    kind: e.kind,
    title: e.title,
    detail: e.detail,
    t: e.t,
  }
  if (e.npcId) out.npcId = e.npcId
  if (e.place) out.place = e.place
  if (e.targetCity) out.targetCity = e.targetCity
  if (e.resolved) out.resolved = true
  return out
}

function sanitizeEntry(raw: unknown): DiaryEntry | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const id = cleanText(r.id)
  const city = cleanText(r.city)
  const kind = cleanText(r.kind)
  const title = cleanText(r.title)
  const detail = cleanText(r.detail)
  if (!id || !city || !title || !detail || !VALID_KINDS.has(kind)) return null

  const entry: DiaryEntry = {
    id,
    city,
    kind: kind as DiaryKind,
    title,
    detail,
    t: cleanTimestamp(r.t, 0),
  }
  const npcId = cleanOptionalText(r.npcId)
  const place = cleanOptionalText(r.place)
  const targetCity = cleanOptionalText(r.targetCity)
  if (npcId) entry.npcId = npcId
  if (place) entry.place = place
  if (targetCity) entry.targetCity = targetCity
  if (r.resolved === true) entry.resolved = true
  return entry
}

/**
 * Normaliza e valida um objeto arbitrário (ex.: vindo de localStorage/JSON) em um `DiaryStore` seguro.
 * Descarta entradas corrompidas e deduplica por `id` mantendo a primeira ocorrência.
 */
export function normalizeDiary(raw: unknown): DiaryStore {
  if (!raw || typeof raw !== 'object') return emptyDiary()
  const obj = raw as Record<string, unknown>
  if (!Array.isArray(obj.entries)) return emptyDiary()

  const seen = new Set<string>()
  const entries: DiaryEntry[] = []
  for (const item of obj.entries) {
    const clean = sanitizeEntry(item)
    if (!clean || seen.has(clean.id)) continue
    seen.add(clean.id)
    entries.push(clean)
  }
  return { v: DIARY_SCHEMA, entries }
}

/**
 * Adiciona uma entrada ao diário de forma pura (sem mutar `store`), deduplicando por `id`.
 * Se já existir uma entrada com o mesmo `id`, preserva o registro existente (e seu estado `resolved`),
 * completando apenas metadados opcionais ausentes (`npcId`, `place`, `targetCity`).
 */
export function addDiaryEntry(
  store: DiaryStore,
  entry: DiaryEntryInput,
  now = Date.now(),
): DiaryStore {
  const base = normalizeDiary(store)
  const sanitized = sanitizeEntry({
    ...entry,
    t: entry.t ?? cleanTimestamp(now, 0),
  })
  if (!sanitized) return base

  const idx = base.entries.findIndex(e => e.id === sanitized.id)
  if (idx >= 0) {
    const prev = base.entries[idx]
    const merged: DiaryEntry = cloneEntry(prev)
    if (!merged.npcId && sanitized.npcId) merged.npcId = sanitized.npcId
    if (!merged.place && sanitized.place) merged.place = sanitized.place
    if (!merged.targetCity && sanitized.targetCity) merged.targetCity = sanitized.targetCity
    if (sanitized.resolved) merged.resolved = true
    const entries = base.entries.map((e, i) => (i === idx ? merged : e))
    return { v: DIARY_SCHEMA, entries }
  }

  return {
    v: DIARY_SCHEMA,
    entries: [...base.entries, sanitized],
  }
}

/** Marca uma entrada do diário como resolvida (função pura). */
export function resolveDiaryEntry(store: DiaryStore, id: string): DiaryStore {
  const base = normalizeDiary(store)
  const cleanId = cleanText(id)
  if (!cleanId) return base
  return {
    v: DIARY_SCHEMA,
    entries: base.entries.map(e => (e.id === cleanId ? { ...cloneEntry(e), resolved: true } : e)),
  }
}

/**
 * Retorna as entradas do diário para `cityId`.
 * Por padrão retorna entradas registradas naquela cidade; com `includeIncoming: true` inclui pistas
 * vindas de outras cidades cuja `targetCity` aponta para `cityId`.
 */
export function diaryForCity(
  store: DiaryStore,
  cityId: string,
  opts: { includeIncoming?: boolean } = {},
): DiaryEntry[] {
  const base = normalizeDiary(store)
  const target = cleanText(cityId)
  if (!target) return []
  return base.entries
    .filter(e => e.city === target || (opts.includeIncoming === true && e.targetCity === target))
    .map(cloneEntry)
}

/**
 * Retorna pistas e indicações de viagem que partem de `fromCity` para outra cidade.
 * Útil para motivar viagens a partir de pistas reais (regras 4 e 12).
 */
export function travelCluesFromDiary(
  store: DiaryStore,
  fromCity: string,
  opts: { onlyUnresolved?: boolean } = {},
): DiaryEntry[] {
  const base = normalizeDiary(store)
  const origin = cleanText(fromCity)
  if (!origin) return []
  return base.entries
    .filter(e => {
      if (e.city !== origin) return false
      if (!e.targetCity || e.targetCity === origin) return false
      if (opts.onlyUnresolved && e.resolved) return false
      return true
    })
    .sort((a, b) => Number(Boolean(a.resolved)) - Number(Boolean(b.resolved)) || b.t - a.t)
    .map(cloneEntry)
}
