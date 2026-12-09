import { normalizeEloHero, type EloHero, type Medalha } from './elos.ts'
// Núcleo RPG reaproveitável (sem DOM): herói, nível, atributos de jogo,
// dinheiro, inventário, coleções, amizades, profissões (jobs) e skills. Vale para todas as cidades.
// Atenção: nível/XP/stats aqui são progressão de RPG e NÃO proficiência linguística demonstrada
// (a proficiência por idioma vive em pedagogia.ts e sobe apenas com evidência observável).

export type StatId = 'escuta' | 'fala' | 'leitura' | 'cultura' | 'folego'
export const STATS: StatId[] = ['escuta', 'fala', 'leitura', 'cultura', 'folego']

export interface SkillDef { id: string; job: string; level: number; name: string; pt: string }
export interface JobDef { id: string; name: string; pt: string; resumo?: string }
export interface ItemDef {
  id: string
  name: string
  pt: string
  kind: 'comida' | 'lembranca' | 'ferramenta' | 'bilhete'
  /** Utilidade prática real do item no mundo (abre diálogo, desconto, reparo ou orientação). */
  utility?: string
  /** Múltiplas rotas não-lineares para obter o item sem grind. */
  routes?: string[]
}

export interface ItemProvenance {
  city: string
  npc?: string
  story: string
  note?: string
}

export interface RpgCatalog {
  jobs: JobDef[]
  skills: SkillDef[]
  items: ItemDef[]
  /** Medalhas de surpresa (vault specs/elos-e-conquistas.md): cada uma é um item `medalha-<id>` na coleção. */
  medalhas?: Medalha[]
}

export interface Hero {
  level: number
  xp: number
  /** Dinheiro em centavos. */
  money: number
  /** XP por atributo; o nível do atributo sai de statLevel(). */
  stats: Record<StatId, number>
  job: string
  jobs: Record<string, number>
  skills: string[]
  items: Record<string, number>
  /** Procedência autobiográfica por item (cidade, NPC, história e nota). Opcional para retrocompatibilidade. */
  itemProvenance?: Record<string, ItemProvenance[]>
  /** Recibos de turnos de compra já aplicados, inclusive após reconexão/save. */
  vendasConversa?: string[]
  /** Produto já pago na conversa, aguardando o passo pago da cena (por cidade/morador). */
  trocasCena?: Record<string, string>
  collection: string[]
  friends: Record<string, number>
  city: string
  /** Pontos e memória anti-repetição do elo por idioma (teto diário por par, intervalo crescente 1/3/7/14d e palavra-alvo nova); ver core/elos.ts. */
  elo?: EloHero
}

export interface Reward {
  xp?: number
  money?: number
  item?: string
  /** Procedência autobiográfica registrada quando o item/lembrança é entregue. */
  provenance?: ItemProvenance
  collect?: string
  jobXp?: number
  friend?: string
  stat?: Partial<Record<StatId, number>>
}

export interface RpgEvent { kind: 'xp' | 'level' | 'item' | 'collect' | 'money' | 'skill' | 'job' | 'friend' | 'stat'; text: string }

export function newHero(city = 'freiburg'): Hero {
  return {
    level: 1, xp: 0, money: 3000,
    stats: { escuta: 0, fala: 0, leitura: 0, cultura: 0, folego: 0 },
    job: 'viajante', jobs: { viajante: 0 }, skills: [], items: {}, collection: [], friends: {}, city,
  }
}

/** Proposta de curva (P-20): 60 XP para o nível 2, crescendo ~1,5×. */
export const xpToNext = (level: number) => Math.round(60 * level ** 1.5)
export const statLevel = (xp: number) => Math.floor(Math.sqrt(xp / 8)) + 1
export const jobLevel = (xp: number) => Math.floor(Math.sqrt(xp / 15)) + 1

function normalizeProvenanceEntry(raw: unknown): ItemProvenance | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Partial<ItemProvenance>
  const city = typeof o.city === 'string' ? o.city.trim() : ''
  const story = typeof o.story === 'string' ? o.story.trim() : ''
  if (!city || !story) return null
  const npc = typeof o.npc === 'string' && o.npc.trim() ? o.npc.trim() : undefined
  const note = typeof o.note === 'string' && o.note.trim() ? o.note.trim() : undefined
  return { city, ...(npc ? { npc } : {}), story, ...(note ? { note } : {}) }
}

function sameProvenance(a: ItemProvenance, b: ItemProvenance): boolean {
  return a.city === b.city && a.story === b.story && (a.npc ?? '') === (b.npc ?? '') && (a.note ?? '') === (b.note ?? '')
}

function normalizeProvenanceMap(raw: unknown): Record<string, ItemProvenance[]> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const out: Record<string, ItemProvenance[]> = {}
  for (const [id, list] of Object.entries(raw as Record<string, unknown>)) {
    const key = id.trim()
    if (!key || !Array.isArray(list)) continue
    const entries: ItemProvenance[] = []
    for (const item of list) {
      const norm = normalizeProvenanceEntry(item)
      if (norm && !entries.some(e => sameProvenance(e, norm))) entries.push(norm)
    }
    if (entries.length) out[key] = entries
  }
  return Object.keys(out).length ? out : undefined
}

const finiteCount = (raw: unknown, fallback = 0) =>
  typeof raw === 'number' && Number.isFinite(raw) ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.trunc(raw))) : fallback
const stringIds = (raw: unknown) => Array.isArray(raw) ? [...new Set(raw.filter((v): v is string => typeof v === 'string' && v.trim() !== ''))] : []
const countMap = (raw: unknown): Record<string, number> =>
  raw && typeof raw === 'object' && !Array.isArray(raw)
    ? Object.fromEntries(Object.entries(raw).filter(([id, v]) => id.trim() && typeof v === 'number' && Number.isFinite(v)).map(([id, v]) => [id, finiteCount(v)]))
    : {}

/** Garante campos novos e descarta tipos inválidos de saves, preservando dados históricos válidos. */
export function normalizeHero(h: Partial<Hero> | undefined, city = 'freiburg'): Hero {
  const base = newHero(city)
  if (!h || typeof h !== 'object' || Array.isArray(h)) return base
  const itemProvenance = normalizeProvenanceMap(h.itemProvenance)
  const elo = normalizeEloHero(h.elo)
  return {
    level: Math.max(1, finiteCount(h.level, 1)),
    xp: finiteCount(h.xp),
    money: finiteCount(h.money, base.money),
    stats: Object.fromEntries(STATS.map(s => [s, finiteCount(h.stats?.[s])])) as Hero['stats'],
    job: typeof h.job === 'string' && h.job.trim() ? h.job : base.job,
    jobs: { ...base.jobs, ...countMap(h.jobs) },
    items: countMap(h.items),
    friends: countMap(h.friends),
    skills: stringIds(h.skills),
    collection: stringIds(h.collection),
    ...(h.vendasConversa ? { vendasConversa: stringIds(h.vendasConversa).slice(-256) } : {}),
    ...(h.trocasCena && typeof h.trocasCena === 'object' ? { trocasCena: Object.fromEntries(Object.entries(h.trocasCena).filter(([, v]) => typeof v === 'string')) } : {}),
    city: typeof h.city === 'string' && h.city.trim() ? h.city : city,
    ...(itemProvenance ? { itemProvenance } : {}),
    ...(elo ? { elo } : {}),
  }
}

export function gainXp(h: Hero, n: number): RpgEvent[] {
  const ev: RpgEvent[] = []
  if (n <= 0) return ev
  h.xp += n
  ev.push({ kind: 'xp', text: `+${n} XP` })
  while (h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level)
    h.level++
    ev.push({ kind: 'level', text: `Nível ${h.level}!` })
  }
  return ev
}

export function gainStat(h: Hero, stat: StatId, n: number): RpgEvent[] {
  const before = statLevel(h.stats[stat])
  h.stats[stat] += n
  const after = statLevel(h.stats[stat])
  return after > before ? [{ kind: 'stat', text: `${stat[0].toUpperCase()}${stat.slice(1)} ${after}` }] : []
}

/** XP da profissão atual; destrava as skills do job ao atingir o nível. */
export function gainJobXp(h: Hero, n: number, cat: RpgCatalog, job = h.job): RpgEvent[] {
  const ev: RpgEvent[] = []
  const before = jobLevel(h.jobs[job] ?? 0)
  h.jobs[job] = (h.jobs[job] ?? 0) + n
  const after = jobLevel(h.jobs[job])
  const jobName = cat.jobs.find(j => j.id === job)?.pt ?? job
  if (after > before) ev.push({ kind: 'job', text: `${jobName} nível ${after}` })
  ev.push(...unlockSkills(h, cat))
  return ev
}

export function unlockSkills(h: Hero, cat: RpgCatalog): RpgEvent[] {
  const ev: RpgEvent[] = []
  for (const s of cat.skills) {
    if (h.skills.includes(s.id)) continue
    if (jobLevel(h.jobs[s.job] ?? 0) >= s.level && (h.jobs[s.job] !== undefined)) {
      h.skills.push(s.id)
      ev.push({ kind: 'skill', text: `Nova skill: ${s.pt}` })
    }
  }
  return ev
}

export function setJob(h: Hero, job: string, cat: RpgCatalog): RpgEvent[] {
  if (!cat.jobs.some(j => j.id === job) || h.job === job) return []
  h.job = job
  h.jobs[job] ??= 0
  return [{ kind: 'job', text: `Profissão: ${cat.jobs.find(j => j.id === job)!.pt}` }, ...unlockSkills(h, cat)]
}

export function canPay(h: Hero, cents: number) { return h.money >= cents }

export function recordItemProvenance(h: Hero, id: string, provenance: ItemProvenance): ItemProvenance | null {
  const key = id.trim()
  const entry = normalizeProvenanceEntry(provenance)
  if (!key || !entry) return null
  h.itemProvenance ??= {}
  const list = (h.itemProvenance[key] ??= [])
  if (!list.some(e => sameProvenance(e, entry))) list.push(entry)
  return entry
}

export function getItemProvenance(h: Hero, id: string): ItemProvenance[] {
  return (h.itemProvenance?.[id] ?? []).map(e => ({ ...e }))
}

export function addItem(h: Hero, id: string, n = 1, provenance?: ItemProvenance) {
  h.items[id] = (h.items[id] ?? 0) + n
  if (provenance) recordItemProvenance(h, id, provenance)
}

export function applyReward(h: Hero, r: Reward, cat: RpgCatalog, fallbackProvenance?: Partial<ItemProvenance>): RpgEvent[] {
  const ev: RpgEvent[] = []
  const name = (id: string) => cat.items.find(i => i.id === id)?.name ?? id
  const resolveProv = (): ItemProvenance | undefined =>
    r.provenance
      ? { ...fallbackProvenance, ...r.provenance }
      : (fallbackProvenance?.city && fallbackProvenance?.story ? fallbackProvenance as ItemProvenance : undefined)
  if (r.money) { h.money += r.money; ev.push({ kind: 'money', text: `${r.money > 0 ? '+' : '−'}${fmtMoney(Math.abs(r.money))}` }) }
  if (r.item) {
    addItem(h, r.item, 1, resolveProv())
    ev.push({ kind: 'item', text: `Inventário: ${name(r.item)}` })
  }
  if (r.collect) {
    const prov = resolveProv()
    if (prov) recordItemProvenance(h, r.collect, prov)
    if (!h.collection.includes(r.collect)) { h.collection.push(r.collect); ev.push({ kind: 'collect', text: `Coleção: ${name(r.collect)}` }) }
  }
  if (r.friend) { h.friends[r.friend] = (h.friends[r.friend] ?? 0) + 1; ev.push({ kind: 'friend', text: `Amizade: ${r.friend} ♥${h.friends[r.friend]}` }) }
  for (const [k, v] of Object.entries(r.stat ?? {})) ev.push(...gainStat(h, k as StatId, v!))
  if (r.jobXp) ev.push(...gainJobXp(h, r.jobXp, cat))
  if (r.xp) ev.push(...gainXp(h, r.xp))
  return ev
}

export const fmtMoney = (c: number) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')} €`
