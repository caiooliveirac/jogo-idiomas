// Carregador e validador puro de pacotes de cidade em JSON (StoryletPackJson → CityContent).
// Mantido em src/content/data/ para ser 100% livre de DOM e compatível com o contrato de t1 (loadStoryletPack).
import type { ChallengeDef } from '../../core/pedagogia.ts'
import type {
  Barks,
  BarkKey,
  Choice,
  CityContent,
  Dialog,
  DialogNode,
  Effect,
  Level,
  LevelTuning,
  Line,
  NpcDef,
  Speaker,
  Vec,
  Word,
} from '../../core/types.ts'
import type { Reward } from '../../core/rpg.ts'

const PACK_LEVELS: readonly Level[] = ['A1', 'A2', 'B1']

export interface LineJson {
  who: string
  de: string
  pt: string
  if?: string
  pista?: boolean
}

export interface ChoiceJson {
  de: string
  pt: string
  ok: boolean
  producoes?: string[]
  info?: boolean
  reply?: LineJson[]
  next?: string
  effect?: Effect
  set?: string[]
  if?: string
  reward?: Reward
  cost?: number
  skill?: string
}

export interface DialogNodeJson {
  lines: LineJson[]
  choices: ChoiceJson[]
}

export type DialogJson = Record<string, DialogNodeJson>

export type BarksJson = Partial<Record<BarkKey, LineJson>> & { wie_bitte: LineJson }

export interface NpcJson {
  id: string
  who: string
  at: Vec
  node?: string
  done?: string
  if?: string
  color: string
  apron?: string
  scale?: number
  work?: boolean
}

export interface LevelTuningJson {
  boatSpeed: number
  headStart: number
  /** `null` no JSON representa `Infinity` (sempre visível). */
  boatVisible: number | null
  marker: boolean
  lenaWait: number
  gloss: 'sempre' | 'toque' | 'ajuda'
}

export interface StoryletPackJson {
  v: number
  id: string
  name: string
  lang: string
  lostItem?: boolean
  intro: string
  speakers: Record<string, string>
  npcs: NpcJson[]
  dialog: Record<Level, DialogJson>
  barks: Record<Level, BarksJson>
  tuning: Record<Level, LevelTuningJson>
  lexicon: Word[]
  helpers: { repeat: string; slow: string }
  shop?: Record<Level, Record<string, number>>
  eventRewards?: CityContent['eventRewards']
  challenges?: ChallengeDef[]
}

function asSpeaker(who: string, speakers: Record<string, string>, ctx: string): Speaker {
  if (!speakers[who]) throw new Error(`storylet pack (${ctx}): speaker desconhecido "${who}"`)
  return who as Speaker
}

function convertLine(l: LineJson, speakers: Record<string, string>, ctx: string): Line {
  return {
    who: asSpeaker(l.who, speakers, ctx),
    de: l.de,
    pt: l.pt,
    ...(l.if ? { if: l.if } : {}),
    ...(l.pista ? { pista: true } : {}),
  }
}

function convertChoice(c: ChoiceJson, speakers: Record<string, string>, nodeIds: Set<string>, ctx: string): Choice {
  if (c.next && !nodeIds.has(c.next)) {
    throw new Error(`storylet pack (${ctx}): next aponta para nó inexistente "${c.next}"`)
  }
  if (!c.ok && (!c.reply || c.reply.length === 0)) {
    throw new Error(`storylet pack (${ctx}): escolha ok=false precisa de reply amigável ("${c.de}")`)
  }
  return {
    de: c.de,
    pt: c.pt,
    ok: c.ok,
    ...(c.producoes ? { producoes: [...c.producoes] } : {}),
    ...(c.info ? { info: true } : {}),
    ...(c.reply ? { reply: c.reply.map(l => convertLine(l, speakers, ctx)) } : {}),
    ...(c.next ? { next: c.next } : {}),
    ...(c.effect ? { effect: c.effect } : {}),
    ...(c.set ? { set: [...c.set] } : {}),
    ...(c.if ? { if: c.if } : {}),
    ...(c.reward ? { reward: { ...c.reward } } : {}),
    ...(typeof c.cost === 'number' ? { cost: c.cost } : {}),
    ...(c.skill ? { skill: c.skill } : {}),
  }
}

function convertDialog(raw: DialogJson, speakers: Record<string, string>, ctx: string): Dialog {
  const nodeIds = new Set(Object.keys(raw))
  const out: Dialog = {}
  for (const [nodeId, node] of Object.entries(raw)) {
    const nodeCtx = `${ctx}/${nodeId}`
    const choices = node.choices.map(c => convertChoice(c, speakers, nodeIds, nodeCtx))
    const hasFreeExit = choices.some(c => c.ok && !c.info && !c.skill)
    if (!hasFreeExit) {
      throw new Error(`storylet pack (${nodeCtx}): nó sem escolha ok livre (sem skill/info)`)
    }
    const built: DialogNode = {
      lines: node.lines.map(l => convertLine(l, speakers, nodeCtx)),
      choices,
    }
    out[nodeId] = built
  }
  return out
}

function convertBarks(raw: BarksJson, speakers: Record<string, string>, ctx: string): Barks {
  const out: Partial<Record<BarkKey, Line>> = {}
  for (const [key, line] of Object.entries(raw) as Array<[BarkKey, LineJson | undefined]>) {
    if (!line) continue
    out[key] = convertLine(line, speakers, `${ctx}/bark:${key}`)
  }
  if (!out.wie_bitte) throw new Error(`storylet pack (${ctx}): bark obrigatório "wie_bitte" ausente`)
  return out as Barks
}

function convertTuning(raw: LevelTuningJson): LevelTuning {
  return {
    boatSpeed: raw.boatSpeed,
    headStart: raw.headStart,
    boatVisible: raw.boatVisible === null ? Infinity : raw.boatVisible,
    marker: raw.marker,
    lenaWait: raw.lenaWait,
    gloss: raw.gloss,
  }
}

/** Valida e converte um pacote JSON de cidade em `CityContent` pronto para o motor. */
export function loadStoryletPack(pack: StoryletPackJson): CityContent {
  if (!pack.id?.trim() || !pack.name?.trim() || !pack.lang?.trim()) {
    throw new Error('storylet pack: id, name e lang são obrigatórios')
  }
  const baseNodes = Object.keys(pack.dialog.A1 ?? {}).sort()
  if (baseNodes.length === 0) throw new Error(`storylet pack (${pack.id}): dialog.A1 vazio`)

  const dialog = {} as Record<Level, Dialog>
  const barks = {} as Record<Level, Barks>
  const tuning = {} as Record<Level, LevelTuning>

  for (const level of PACK_LEVELS) {
    const levelNodes = Object.keys(pack.dialog[level] ?? {}).sort()
    if (levelNodes.length !== baseNodes.length || levelNodes.some((id, i) => id !== baseNodes[i])) {
      throw new Error(`storylet pack (${pack.id}): nós de ${level} diferem de A1`)
    }
    dialog[level] = convertDialog(pack.dialog[level], pack.speakers, `${pack.id}/${level}`)
    barks[level] = convertBarks(pack.barks[level], pack.speakers, `${pack.id}/${level}`)
    tuning[level] = convertTuning(pack.tuning[level])
  }

  const nodeSet = new Set(baseNodes)
  const npcs: NpcDef[] = pack.npcs.map(n => {
    if (n.node && !nodeSet.has(n.node)) {
      throw new Error(`storylet pack (${pack.id}): NPC "${n.id}" aponta para nó inexistente "${n.node}"`)
    }
    return {
      id: n.id,
      who: asSpeaker(n.who, pack.speakers, `${pack.id}/npc:${n.id}`),
      at: { x: n.at.x, z: n.at.z },
      ...(n.node ? { node: n.node } : {}),
      ...(n.done ? { done: n.done } : {}),
      ...(n.if ? { if: n.if } : {}),
      color: n.color,
      ...(n.apron ? { apron: n.apron } : {}),
      ...(typeof n.scale === 'number' ? { scale: n.scale } : {}),
      ...(n.work ? { work: true } : {}),
    }
  })

  const speakers = { ...pack.speakers } as CityContent['speakers']

  return {
    id: pack.id,
    name: pack.name,
    lang: pack.lang,
    ...(pack.lostItem ? { lostItem: true } : {}),
    intro: pack.intro,
    speakers,
    npcs,
    dialog,
    barks,
    tuning,
    lexicon: pack.lexicon.map(w => ({ ...w })),
    helpers: { ...pack.helpers },
    ...(pack.shop ? { shop: pack.shop } : {}),
    ...(pack.eventRewards ? { eventRewards: pack.eventRewards } : {}),
    ...(pack.challenges ? { challenges: pack.challenges } : {}),
  }
}
