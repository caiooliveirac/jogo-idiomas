// Núcleo RPG reaproveitável (sem DOM): herói, nível, atributos de jogo,
// dinheiro, inventário, coleções, amizades, profissões (jobs) e skills. Vale para todas as cidades.
// Atenção: nível/XP/stats aqui são progressão de RPG e NÃO proficiência linguística demonstrada
// (a proficiência por idioma vive em pedagogia.ts e sobe apenas com evidência observável).

export type StatId = 'escuta' | 'fala' | 'leitura' | 'cultura' | 'folego'
export const STATS: StatId[] = ['escuta', 'fala', 'leitura', 'cultura', 'folego']

export interface SkillDef { id: string; job: string; level: number; name: string; pt: string }
export interface JobDef { id: string; name: string; pt: string; resumo?: string }
export interface ItemDef { id: string; name: string; pt: string; kind: 'comida' | 'lembranca' | 'ferramenta' | 'bilhete'; utility?: string }

export type ProvenanceMethod = 'compra' | 'recompensa' | 'fabricacao' | 'troca' | 'descoberta'

export interface ItemProvenance {
  itemId: string
  source: string
  cityId: string
  npcId?: string
  method: ProvenanceMethod
  utility: string
  obtainedAt: number
}

export interface RpgCatalog { jobs: JobDef[]; skills: SkillDef[]; items: ItemDef[] }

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
  /** Procedência e utilidade real de cada item obtido (autobiografia do inventário, regra 7). */
  itemProvenance: Record<string, ItemProvenance>
  collection: string[]
  friends: Record<string, number>
  city: string
}

export interface Reward {
  xp?: number
  money?: number
  item?: string
  collect?: string
  jobXp?: number
  friend?: string
  stat?: Partial<Record<StatId, number>>
  provenance?: Omit<ItemProvenance, 'itemId' | 'obtainedAt'> & { obtainedAt?: number }
}

export interface RpgEvent { kind: 'xp' | 'level' | 'item' | 'collect' | 'money' | 'skill' | 'job' | 'friend' | 'stat'; text: string }

export function newHero(city = 'freiburg'): Hero {
  return {
    level: 1, xp: 0, money: 3000,
    stats: { escuta: 0, fala: 0, leitura: 0, cultura: 0, folego: 0 },
    job: 'viajante', jobs: { viajante: 0 }, skills: [], items: {}, itemProvenance: {}, collection: [], friends: {}, city,
  }
}

/** Proposta de curva (P-20): 60 XP para o nível 2, crescendo ~1,5×. */
export const xpToNext = (level: number) => Math.round(60 * level ** 1.5)
export const statLevel = (xp: number) => Math.floor(Math.sqrt(xp / 8)) + 1
export const jobLevel = (xp: number) => Math.floor(Math.sqrt(xp / 15)) + 1

const VALID_PROVENANCE_METHODS = new Set<ProvenanceMethod>(['compra', 'recompensa', 'fabricacao', 'troca', 'descoberta'])

function normalizeItemProvenance(raw: unknown, fallbackCity: string): Record<string, ItemProvenance> {
  const out: Record<string, ItemProvenance> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!id.trim() || !v || typeof v !== 'object') continue
    const p = v as Partial<ItemProvenance>
    const source = typeof p.source === 'string' ? p.source.trim() : ''
    const utility = typeof p.utility === 'string' ? p.utility.trim() : ''
    if (!source) continue
    out[id] = {
      itemId: id,
      source,
      cityId: typeof p.cityId === 'string' && p.cityId.trim() ? p.cityId.trim() : fallbackCity,
      ...(typeof p.npcId === 'string' && p.npcId ? { npcId: p.npcId } : {}),
      method: p.method && VALID_PROVENANCE_METHODS.has(p.method) ? p.method : 'descoberta',
      utility: utility || 'Lembrança e registro da jornada.',
      obtainedAt: Math.max(0, Number(p.obtainedAt) || 0),
    }
  }
  return out
}

/** Garante campos novos em heróis salvos por versões antigas. */
export function normalizeHero(h: Partial<Hero> | undefined, city = 'freiburg'): Hero {
  const base = newHero(city)
  if (!h) return base
  const resolvedCity = typeof h.city === 'string' && h.city ? h.city : city
  return {
    ...base,
    ...h,
    city: resolvedCity,
    stats: { ...base.stats, ...h.stats },
    jobs: { ...base.jobs, ...h.jobs },
    items: { ...h.items },
    itemProvenance: normalizeItemProvenance(h.itemProvenance, resolvedCity),
    friends: { ...h.friends },
    skills: [...(h.skills ?? [])],
    collection: [...(h.collection ?? [])],
  }
}

export function recordItemProvenance(h: Hero, prov: ItemProvenance) {
  h.itemProvenance ??= {}
  h.itemProvenance[prov.itemId] = { ...prov }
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

export function addItem(h: Hero, id: string, n = 1) { h.items[id] = (h.items[id] ?? 0) + n }

export function applyReward(h: Hero, r: Reward, cat: RpgCatalog): RpgEvent[] {
  const ev: RpgEvent[] = []
  const itemDef = (id: string) => cat.items.find(i => i.id === id)
  const name = (id: string) => itemDef(id)?.name ?? id
  if (r.money) { h.money += r.money; ev.push({ kind: 'money', text: `${r.money > 0 ? '+' : '−'}${fmtMoney(Math.abs(r.money))}` }) }
  if (r.item) {
    addItem(h, r.item)
    if (r.provenance) {
      recordItemProvenance(h, {
        itemId: r.item,
        source: r.provenance.source,
        cityId: r.provenance.cityId,
        ...(r.provenance.npcId ? { npcId: r.provenance.npcId } : {}),
        method: r.provenance.method,
        utility: r.provenance.utility || itemDef(r.item)?.utility || 'Item obtido na aventura.',
        obtainedAt: r.provenance.obtainedAt ?? 0,
      })
    }
    ev.push({ kind: 'item', text: `Inventário: ${name(r.item)}` })
  }
  if (r.collect && !h.collection.includes(r.collect)) { h.collection.push(r.collect); ev.push({ kind: 'collect', text: `Coleção: ${name(r.collect)}` }) }
  if (r.friend) { h.friends[r.friend] = (h.friends[r.friend] ?? 0) + 1; ev.push({ kind: 'friend', text: `Amizade: ${r.friend} ♥${h.friends[r.friend]}` }) }
  for (const [k, v] of Object.entries(r.stat ?? {})) ev.push(...gainStat(h, k as StatId, v!))
  if (r.jobXp) ev.push(...gainJobXp(h, r.jobXp, cat))
  if (r.xp) ev.push(...gainXp(h, r.xp))
  return ev
}

export const fmtMoney = (c: number) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')} €`
