// Motor genérico de encomendas orientado a dados (sem DOM, three.js ou áudio).
// Regras 2, 3, 4, 9 e 10: zero hardcoding de personagem ou ID de encomenda.
// Suporta encomendas entre cidades (ex.: Freiburg ↔ Strasbourg) e na mesma cidade.
import { award, recordDialogCluesInDiary, TALK_RADIUS, type Game } from './game.ts'
import { dist, isBlocked, type MapData } from './map.ts'
import {
  applyEvidenceByLang, CHALLENGE_SCHEMA, normalizeOrderProgress, normalizeOrdersMap, ORDER_STAGES,
  type Assist, type ChallengeDef, type Evidence, type OrderProgress, type OrderStage,
} from './pedagogia.ts'
import { applyStoryletConsequences } from './storylets.ts'
import { resolveDiaryEntry } from './diario.ts'
import type { Reward, RpgCatalog } from './rpg.ts'
import { LEVELS, type Choice, type CityContent, type Level, type Vec, type Word } from './types.ts'
import { review, saveWord, type VocabEntry } from './vocab.ts'
import type { WorldDef } from './world.ts'

export { normalizeOrderProgress, normalizeOrdersMap, ORDER_STAGES }
export type { OrderProgress, OrderStage }

export type OrderPropKind = 'estante' | 'balcao' | 'mesa' | 'vitrine'
export const ORDER_PROP_KINDS: readonly OrderPropKind[] = ['estante', 'balcao', 'mesa', 'vitrine']

export type OrderArtworkKind = 'rect' | 'circle' | 'ellipse' | 'line' | 'path' | 'polygon'
export const ALLOWED_ARTWORK_KINDS: readonly OrderArtworkKind[] = ['rect', 'circle', 'ellipse', 'line', 'path', 'polygon']

export interface OrderPoint {
  cityId: string
  at: Vec
  label: string
  propKind: OrderPropKind
  /** ID opcional de morador quando presente em `city.npcs` (compatibilidade com PR #46). */
  npcId?: string
  /** Texto curto para o botão contextual `#acao`. */
  actionLabel?: string
  /** Cor opcional do móvel 3D na praça (hex). */
  color?: string
  /** Letreiro opcional exibido no objeto na praça. */
  sign?: string
}

export interface LocalizedText {
  /** Texto no idioma alvo da etapa. */
  text: string
  /** Tradução/glosa em português. */
  pt: string
  /** ID opcional de clipe no manifesto `public/voz/manifest.json`. */
  audioClipId?: string
}

export interface OrderArtworkLayer {
  kind: OrderArtworkKind
  attrs: Record<string, string | number>
}

/** Ilustração vetorial SVG local 100% declarativa (usada como apoio visual em A1). */
export interface OrderArtwork {
  viewBox: string
  alt: string
  background?: string
  layers: OrderArtworkLayer[]
}

export interface OrderOption {
  id: string
  /** Título exibido na capa/embrulho (pode ser idêntico nas duas opções fixas). */
  title: string
  /** Subtítulo opcional exibido sob o título. */
  subtitle?: string
  /** Desenho vetorial SVG local parametrizado por dados (apoio visual de A1). */
  artwork: OrderArtwork
  /** Resposta do atendente ao pedir para ver o detalhe/gravura no idioma do balcão. */
  inspect: Record<Level, LocalizedText>
  /** Legenda curta no idioma do balcão (exibida em A2). */
  caption: LocalizedText
  /** Descrição textual no idioma do balcão (exibida ao inspecionar em B1, sem desenho). */
  description: LocalizedText
  /** Rótulo curto da característica distintiva (para logs e resumos). */
  featureLabel: string
}

export interface OrderVariant {
  id: string
  /** ID de uma das duas opções fixas (`options[0].id` ou `options[1].id`). */
  correctOptionId: string
  /** Resumo curto deste pedido para histórico/cartão. */
  summary: string
  /** Texto da carta/pista no idioma `clueLang`, graduado por nível. */
  clue: Record<Level, {
    speaker: string
    heading: string
    lines: LocalizedText[]
  }>
  /** Abertura do balcão no idioma `counterLang`, graduada por nível. */
  counterIntro: Record<Level, {
    speaker: string
    lines: LocalizedText[]
  }>
  /** Feedback concreto no idioma `counterLang` em caso de engano (sem travar). */
  wrongFeedback: Record<Level, LocalizedText>
  /** Confirmação no idioma `counterLang` ao escolher a opção certa. */
  rightFeedback: Record<Level, LocalizedText>
  /** Reencontro/retorno no idioma `clueLang`, diferenciando acerto de primeira vs. após troca. */
  returnScene: Record<Level, {
    speaker: string
    firstTry: LocalizedText[]
    afterSwap: LocalizedText[]
  }>
}

export interface OrderStageEffect {
  reward?: Reward
  flags?: string[]
  /** Se esta flag já existir (ex.: concedida por NPC do PR #46), não duplica a recompensa RPG. */
  alreadyRewardedIfFlag?: string
}

export interface OrderTravelPrompt {
  fromCity: string
  toCity: string
  when: 'to-counter' | 'to-return'
  title: string
  summary: string
  /** Passagem de prática quando o jogador já concluiu um pedido e ficou sem saldo. */
  replayFareIfBroke?: boolean
}

export interface OrderDef {
  id: string
  title: string
  summary: string
  clueLang: string
  counterLang: string
  challengeIds?: {
    clue?: string
    counter?: string
    return?: string
  }
  pedagogy?: {
    clueTitle: string
    counterTitle: string
    interest?: { id: string; titulo: string; detalhe: string }
  }
  cluePoint: OrderPoint
  counterPoint: OrderPoint
  returnPoint: OrderPoint
  /** Exatamente 2 alternativas plausíveis em posições fixas `[0, 1]`. */
  options: [OrderOption, OrderOption]
  /** Pelo menos 2 variantes cobrindo ambas as opções fixas. */
  variants: OrderVariant[]
  /** Glossário tocável opcional no próprio dado, separado por idioma. */
  lexicon?: Record<string, Word[]>
  actions: {
    inspectPrompt: Record<Level, LocalizedText>
    consultClueLabel: string
    guessChooseLabel: string
    confirmChooseLabel: string
    swapHint: string
    returnActionLabel: string
  }
  clueReward?: OrderStageEffect
  counterReward?: OrderStageEffect
  returnReward?: OrderStageEffect
  travelPrompts?: OrderTravelPrompt[]
}

export interface OrderAudioContext {
  /** Se o jogo está mudo (`true` impede qualquer crédito em `escuta`). */
  muted: boolean
  /** Conjunto de `clipId`s com arquivo `.mp3` real disponível no manifesto. */
  availableAudioIds?: ReadonlySet<string>
  /** Verdadeiro somente quando a escuta ocorreu sem depender de texto escrito/glosa. */
  audioOnly?: boolean
}

export interface OrderSceneProp {
  key: string
  orderId: string
  at: Vec
  /** Posição ajustada de renderização (evita sobrepor NPC quando presente em `city.npcs`). */
  renderAt: Vec
  label: string
  propKind: OrderPropKind
  color: string
  sign?: string
  npcId?: string
  hasNpc: boolean
}

export type OrderViewMode = 'clue' | 'counter' | 'return' | 'need-clue' | 'delivered-wait-return' | 'done'

export interface NearbyOrderMatch {
  order: OrderDef
  point: OrderPoint
  mode: OrderViewMode
  actionLabel: string
  distance: number
}

export interface OpenClueResult {
  progress: OrderProgress
  variant: OrderVariant
  newlyStarted: boolean
  rewardGranted: boolean
  clue: OrderVariant['clue'][Level]
}

export interface ConsultClueResult {
  progress: OrderProgress
  variant: OrderVariant
  clue: OrderVariant['clue'][Level]
  assisted: boolean
}

export interface InspectOptionResult {
  ok: boolean
  progress: OrderProgress
  option?: OrderOption
  inspectLine?: LocalizedText
  showArtwork: boolean
  showCaption: boolean
  showDescription: boolean
}

export interface ChooseOptionResult {
  ok: boolean
  stage: OrderStage
  progress: OrderProgress
  variant: OrderVariant
  chosenOption?: OrderOption
  feedback?: LocalizedText
  canSwap: boolean
  swapped: boolean
  rewardGranted: boolean
  alreadyResolved?: boolean
  evidences: Evidence[]
}

export interface ConfirmReturnResult {
  ok: boolean
  stage: OrderStage
  progress: OrderProgress
  variant: OrderVariant
  speaker: string
  lines: LocalizedText[]
  firstTry: boolean
  rewardGranted: boolean
  alreadyCompleted: boolean
}

const clock = (g: Game) => g.state.clockBase + Math.round(g.state.t * 1000)

function addUnique<T>(list: T[], item: T) {
  if (!list.includes(item)) list.push(item)
}

function setFlag(g: Game, f: string) {
  if (!g.state.flags.includes(f)) {
    g.state.flags.push(f)
    g.state.memoryRevision++
  }
}

function logOnce(g: Game, msg: string) {
  if (!g.state.log.includes(msg)) g.state.log.push(msg)
}

function applyEvidenceToGame(g: Game, ev: Evidence) {
  g.state.evidence.push(ev)
  g.state.profile = applyEvidenceByLang(g.state.profile, ev)
  g.state.memoryRevision++
}

// Ponte de integração #46: reutiliza a consequência já declarada pelo
// morador quando o guard de unicidade identifica a mesma entrega. Não roda
// um segundo diálogo nem registra uma evidência adicional.
function compatibleChoice(g: Game, order: OrderDef, stage: 'clue' | 'counter' | 'return', effect: OrderStageEffect): Choice | undefined {
  const point = order[`${stage}Point`]
  const guard = effect.alreadyRewardedIfFlag
  if (!guard || !point.npcId || g.city.id !== point.cityId) return
  const nodes = g.city.storylets?.filter(st => st.npcId === point.npcId).flatMap(st => st.nodes ?? [st.entryNode]) ?? []
  return nodes.flatMap(id => g.city.dialog[g.state.level][id]?.choices ?? []).find(choice =>
    choice.ok && [...(choice.set ?? []), ...(choice.consequences?.setFlags ?? [])].includes(guard) &&
    Boolean(choice.reward || choice.consequences?.reward))
}

function applyStageEffect(
  g: Game,
  order: OrderDef,
  progress: OrderProgress,
  stageKey: 'clue' | 'counter' | 'return',
  effect?: OrderStageEffect,
): boolean {
  if (!effect) return false
  const alreadyFlagged = Boolean(effect.alreadyRewardedIfFlag && g.state.flags.includes(effect.alreadyRewardedIfFlag))
  let granted = false
  if (!progress.rewarded[stageKey] && !alreadyFlagged && effect.reward) {
    const choice = compatibleChoice(g, order, stageKey, effect)
    const point = order[`${stageKey}Point`]
    const reward = choice?.consequences?.reward ?? choice?.reward
    award(g, { ...effect.reward, ...reward, ...((effect.reward.item || effect.reward.collect) ? {
      provenance: reward?.provenance ?? { city: g.city.id, npc: point.npcId, story: order.title },
    } : {}) })
    if (choice) {
      for (const f of choice.set ?? []) setFlag(g, f)
      if (choice.consequences) {
        applyStoryletConsequences(g.state, g.state.hero, g.rpg, {
          ...choice, consequences: { ...choice.consequences, reward: undefined },
        }, point.npcId)
      }
      recordDialogCluesInDiary(g, choice, point.npcId ?? null)
      for (const clue of choice.consequences?.resolveClues ?? []) g.state.diary = resolveDiaryEntry(g.state.diary, clue)
    }
    granted = true
  }
  progress.rewarded[stageKey] = true
  for (const f of effect.flags ?? []) setFlag(g, f)
  return granted
}

function samePoint(a: OrderPoint, b: OrderPoint): boolean {
  return a.cityId === b.cityId && dist(a.at, b.at) < 0.75
}

function defaultProgress(order: OrderDef, variantId: string, now: number): OrderProgress {
  return {
    orderId: order.id,
    variantId,
    stage: 'nao-iniciada',
    inspectedOptions: [],
    clueConsultCount: 0,
    wrongAttempts: 0,
    mistakes: 0,
    firstTry: true,
    deliveredFirstTry: false,
    clueAssists: [],
    counterAssists: [],
    audioVerified: {},
    writtenSeen: {},
    rewarded: {},
    completedVariants: [],
    updatedAt: now,
  }
}

export function getOrderProgress(g: Game, order: OrderDef): OrderProgress | undefined {
  return g.state.orders[order.id]
}

export function getActiveVariant(order: OrderDef, progress?: OrderProgress): OrderVariant {
  if (progress?.variantId) {
    const found = order.variants.find(v => v.id === progress.variantId)
    if (found) return found
  }
  return order.variants[0]
}

/** Reconcilia campos dependentes do catálogo depois da migração estrutural do save. */
export function restoreOrders(raw: unknown, orders: readonly OrderDef[]): Record<string, OrderProgress> {
  const map = normalizeOrdersMap(raw)
  for (const order of orders) {
    const progress = map[order.id]
    if (!progress) continue
    const resolved = progress.stage === 'entregue' || progress.stage === 'concluida'
    const variant = order.variants.find(v => v.id === progress.variantId)
      ?? (resolved ? order.variants.find(v => v.correctOptionId === progress.chosenOptionId) : undefined)
    if (!variant) {
      // Sem a pista original, não inventar prova autônoma. Reabre a pista recuperável.
      progress.variantId = order.variants[0].id
      if (!resolved) {
        progress.stage = 'nao-iniciada'
        addUnique(progress.clueAssists, 'escolha-guiada')
      }
      progress.audioVerified = {}
      progress.firstTry = false
      progress.deliveredFirstTry = false
    } else {
      progress.variantId = variant.id
    }
    progress.inspectedOptions = progress.inspectedOptions.filter(id => order.options.some(o => o.id === id))
    progress.completedVariants = progress.completedVariants.filter(id => order.variants.some(v => v.id === id))
    if (resolved) {
      progress.chosenOptionId = getActiveVariant(order, progress).correctOptionId
      delete progress.lastWrongOptionId
      if (progress.stage === 'concluida') addUnique(progress.completedVariants, progress.variantId)
    }
  }
  return map
}

/** Flags históricas de etapas pagas pertencem à cidade correspondente.
 * Usado também ao restaurar/reiniciar uma visita sem apagar o livro já obtido. */
export function orderRewardFlags(orders: readonly OrderDef[], progress: Record<string, OrderProgress> | undefined, cityId: string): string[] {
  const flags = new Set<string>()
  for (const order of orders) {
    const p = progress?.[order.id]
    if (!p) continue
    for (const stage of ['clue', 'counter', 'return'] as const) {
      if (p.rewarded[stage] && order[`${stage}Point`].cityId === cityId) {
        for (const f of order[`${stage}Reward`]?.flags ?? []) flags.add(f)
      }
    }
  }
  return [...flags]
}

/**
 * Valida uma definição declarativa `OrderDef`, garantindo duas opções fixas,
 * pelo menos duas variantes cobrindo ambas, textos nos três níveis e pontos caminháveis.
 */
export function validateOrderDef(
  order: OrderDef,
  opts: { world?: WorldDef; rpg?: RpgCatalog } = {},
): { ok: boolean; errors: string[] } {
  const errors: string[] = []
  const req = (cond: boolean, msg: string) => { if (!cond) errors.push(msg) }

  req(Boolean(order.id?.trim()), 'id ausente')
  req(Boolean(order.title?.trim()), 'title ausente')
  req(Boolean(order.summary?.trim()), 'summary ausente')
  req(Boolean(order.clueLang?.trim()), 'clueLang ausente')
  req(Boolean(order.counterLang?.trim()), 'counterLang ausente')

  const checkPoint = (name: string, pt: OrderPoint | undefined) => {
    if (!pt) { errors.push(`${name} ausente`); return }
    req(Boolean(pt.cityId?.trim()), `${name}.cityId ausente`)
    req(Boolean(pt.label?.trim()), `${name}.label ausente`)
    req(ORDER_PROP_KINDS.includes(pt.propKind), `${name}.propKind inválido: ${String(pt.propKind)}`)
    req(Number.isFinite(pt.at?.x) && Number.isFinite(pt.at?.z), `${name}.at inválido`)
    if (opts.world && pt.cityId) {
      const city = opts.world.cities[pt.cityId]
      if (!city) errors.push(`${name}.cityId inexistente no mundo: ${pt.cityId}`)
      else if (Number.isFinite(pt.at?.x) && Number.isFinite(pt.at?.z)) {
        if (isBlocked(city.map, pt.at)) errors.push(`${name} não é caminhável em ${pt.cityId} (${pt.at.x}, ${pt.at.z})`)
        const at = orderPointPosition(pt, city.content, city.map)
        if (pt.npcId && city.content.npcs.some(n => n.id === pt.npcId)) {
          req(city.content.npcs.every(n => dist(at, n.at) > TALK_RADIUS + 0.6), `${name} interfere no raio de conversa`)
        }
      }
    }
  }
  checkPoint('cluePoint', order.cluePoint)
  checkPoint('counterPoint', order.counterPoint)
  checkPoint('returnPoint', order.returnPoint)
  if (opts.world) {
    for (const [point, lang] of [[order.cluePoint, order.clueLang], [order.counterPoint, order.counterLang], [order.returnPoint, order.clueLang]] as const) {
      const city = opts.world.cities[point?.cityId]
      if (city) req(city.content.lang === lang, `idioma incompatível em ${point.cityId}: ${lang}`)
    }
  }

  const optionIds = new Set<string>()
  if (!Array.isArray(order.options) || order.options.length !== 2) {
    errors.push('options deve conter exatamente 2 alternativas plausíveis')
  } else {
    for (const [idx, opt] of order.options.entries()) {
      req(Boolean(opt.id?.trim()), `options[${idx}].id ausente`)
      if (opt.id) {
        if (optionIds.has(opt.id)) errors.push(`options[${idx}].id duplicado: ${opt.id}`)
        optionIds.add(opt.id)
      }
      req(Boolean(opt.title?.trim()), `options[${idx}].title ausente`)
      req(Boolean(opt.featureLabel?.trim()), `options[${idx}].featureLabel ausente`)
      req(Boolean(opt.caption?.text?.trim() && opt.caption?.pt?.trim()), `options[${idx}].caption incompleta`)
      req(Boolean(opt.description?.text?.trim() && opt.description?.pt?.trim()), `options[${idx}].description incompleta`)
      req(Boolean(opt.artwork?.viewBox?.trim() && opt.artwork?.alt?.trim()), `options[${idx}].artwork sem viewBox ou alt`)
      req(Array.isArray(opt.artwork?.layers) && opt.artwork.layers.length > 0, `options[${idx}].artwork sem camadas`)
      for (const [li, layer] of (opt.artwork?.layers ?? []).entries()) {
        req(ALLOWED_ARTWORK_KINDS.includes(layer.kind), `options[${idx}].artwork.layers[${li}].kind inválido`)
      }
      for (const lv of LEVELS) {
        const ins = opt.inspect?.[lv]
        req(Boolean(ins?.text?.trim() && ins?.pt?.trim()), `options[${idx}].inspect.${lv} incompleto`)
      }
    }
  }

  const variantIds = new Set<string>()
  const coveredOptions = new Set<string>()
  if (!Array.isArray(order.variants) || order.variants.length < 2) {
    errors.push('variants deve conter pelo menos 2 variantes de pedido')
  } else {
    for (const [idx, v] of order.variants.entries()) {
      req(Boolean(v.id?.trim()), `variants[${idx}].id ausente`)
      if (v.id) {
        if (variantIds.has(v.id)) errors.push(`variants[${idx}].id duplicado: ${v.id}`)
        variantIds.add(v.id)
      }
      req(optionIds.has(v.correctOptionId), `variants[${idx}].correctOptionId não pertence a options: ${v.correctOptionId}`)
      if (optionIds.has(v.correctOptionId)) coveredOptions.add(v.correctOptionId)
      req(Boolean(v.summary?.trim()), `variants[${idx}].summary ausente`)
      for (const lv of LEVELS) {
        const cl = v.clue?.[lv]
        req(Boolean(cl?.speaker?.trim() && cl?.heading?.trim() && cl?.lines?.length), `variants[${idx}].clue.${lv} incompleto`)
        const ci = v.counterIntro?.[lv]
        req(Boolean(ci?.speaker?.trim() && ci?.lines?.length), `variants[${idx}].counterIntro.${lv} incompleto`)
        const wf = v.wrongFeedback?.[lv]
        req(Boolean(wf?.text?.trim() && wf?.pt?.trim()), `variants[${idx}].wrongFeedback.${lv} incompleto`)
        const rf = v.rightFeedback?.[lv]
        req(Boolean(rf?.text?.trim() && rf?.pt?.trim()), `variants[${idx}].rightFeedback.${lv} incompleto`)
        const rs = v.returnScene?.[lv]
        req(Boolean(rs?.speaker?.trim() && rs?.firstTry?.length && rs?.afterSwap?.length), `variants[${idx}].returnScene.${lv} incompleto`)
      }
    }
    for (const optId of optionIds) {
      req(coveredOptions.has(optId), `nenhuma variante aponta para a opção fixa "${optId}"`)
    }
  }

  if (order.actions) {
    for (const lv of LEVELS) {
      const p = order.actions.inspectPrompt?.[lv]
      req(Boolean(p?.text?.trim() && p?.pt?.trim()), `actions.inspectPrompt.${lv} incompleto`)
    }
    req(Boolean(order.actions.consultClueLabel?.trim()), 'actions.consultClueLabel ausente')
    req(Boolean(order.actions.guessChooseLabel?.trim()), 'actions.guessChooseLabel ausente')
    req(Boolean(order.actions.confirmChooseLabel?.trim()), 'actions.confirmChooseLabel ausente')
    req(Boolean(order.actions.swapHint?.trim()), 'actions.swapHint ausente')
    req(Boolean(order.actions.returnActionLabel?.trim()), 'actions.returnActionLabel ausente')
  } else {
    errors.push('actions ausente')
  }

  if (order.lexicon) {
    for (const [lang, words] of Object.entries(order.lexicon)) {
      for (const w of words) {
        req(Boolean(w.de?.trim() && w.pt?.trim() && w.re?.trim()), `lexicon.${lang} tem entrada incompleta`)
        try { new RegExp(w.re, 'i') } catch { errors.push(`lexicon.${lang} regex inválida: ${w.re}`) }
      }
    }
  }

  if (opts.rpg) {
    const itemIds = new Set(opts.rpg.items.map(i => i.id))
    for (const [name, eff] of [
      ['clueReward', order.clueReward],
      ['counterReward', order.counterReward],
      ['returnReward', order.returnReward],
    ] as const) {
      if (eff?.reward?.item && !itemIds.has(eff.reward.item)) {
        errors.push(`${name}.reward.item não existe no catálogo RPG: ${eff.reward.item}`)
      }
      if (eff?.reward?.collect && !itemIds.has(eff.reward.collect)) {
        errors.push(`${name}.reward.collect não existe no catálogo RPG: ${eff.reward.collect}`)
      }
    }
  }

  return { ok: errors.length === 0, errors }
}

/** Resolve o vocabulário tocável para um idioma na encomenda, mesclando com o da cidade quando aplicável. */
export function orderLexiconForLang(
  order: OrderDef,
  lang: string,
  cityLexicon?: readonly Word[],
  cityLang?: string,
): Word[] {
  const norm = lang.trim().toLowerCase()
  const out: Word[] = []
  const seen = new Set<string>()
  const push = (w: Word) => {
    const key = w.de.trim().toLowerCase()
    if (!key || seen.has(key)) return
    seen.add(key)
    out.push(w)
  }
  for (const w of order.lexicon?.[norm] ?? []) push(w)
  if (cityLexicon && (!cityLang || cityLang.trim().toLowerCase() === norm)) {
    for (const w of cityLexicon) push(w)
  }
  return out
}

/** Determina qual cena abrir quando o jogador interage com um ponto específico de uma encomenda. */
export function resolveOrderViewMode(
  order: OrderDef,
  progress: OrderProgress | undefined,
  point: OrderPoint,
): OrderViewMode {
  const stage: OrderStage = progress?.stage ?? 'nao-iniciada'
  const isClue = samePoint(point, order.cluePoint)
  const isCounter = samePoint(point, order.counterPoint)
  const isReturn = samePoint(point, order.returnPoint)

  if (stage === 'concluida') return 'done'
  if (stage === 'nao-iniciada') return isClue ? 'clue' : 'need-clue'
  if (stage === 'pista-lida') {
    if (isCounter) return 'counter'
    if (isClue) return 'clue'
    return 'need-clue'
  }
  // stage === 'entregue'
  if (isReturn) return 'return'
  if (isCounter) return 'delivered-wait-return'
  return 'return'
}

/** Devolve o ponto consultável mais relevante para a encomenda na cidade atual. */
export function activeOrderPointInCity(
  order: OrderDef,
  progress: OrderProgress | undefined,
  cityId: string,
): { point: OrderPoint; mode: OrderViewMode } | null {
  const stage: OrderStage = progress?.stage ?? 'nao-iniciada'
  const candidates: OrderPoint[] = stage === 'nao-iniciada'
    ? [order.cluePoint, order.counterPoint, order.returnPoint]
    : stage === 'pista-lida'
      ? [order.counterPoint, order.cluePoint, order.returnPoint]
      : stage === 'entregue'
        ? [order.returnPoint, order.counterPoint, order.cluePoint]
        : [order.returnPoint, order.cluePoint, order.counterPoint]

  const match = candidates.find(pt => pt.cityId === cityId)
  if (!match) return null
  return { point: match, mode: resolveOrderViewMode(order, progress, match) }
}

const DEFAULT_PROP_COLORS: Record<OrderPropKind, string> = {
  estante: '#6f4e37',
  balcao: '#7b4b3a',
  mesa: '#8b6a4a',
  vitrine: '#b58450',
}

/** Ponto físico do móvel. No mundo com moradores, deixa o raio de diálogo
 * livre para que seja possível escolher o objeto OU conversar com o morador. */
export function orderPointPosition(point: OrderPoint, city: Pick<CityContent, 'npcs'>, map?: MapData): Vec {
  if (!point.npcId || city.npcs.every(n => dist(point.at, n.at) > TALK_RADIUS + 0.6)) return { ...point.at }
  for (const radius of [3.6, 4.2, 5, 6]) {
    for (let i = 0; i < 8; i++) {
      const at = { x: point.at.x + Math.cos(i * Math.PI / 4) * radius, z: point.at.z + Math.sin(i * Math.PI / 4) * radius }
      if ((!map || !isBlocked(map, at)) && city.npcs.every(n => dist(at, n.at) > TALK_RADIUS + 0.7)) return at
    }
  }
  return { ...point.at }
}

/**
 * Projeção genérica dos objetos consultáveis de encomendas na cidade atual para o render 3D e rótulos.
 * Deduplica pontos nas mesmas coordenadas e evita colidir visualmente quando o NPC já está em `city.npcs`.
 */
export function cityOrderProps(
  orders: readonly OrderDef[],
  city: Pick<CityContent, 'id' | 'npcs'>,
  map?: MapData,
): OrderSceneProp[] {
  const props: OrderSceneProp[] = []
  for (const order of orders) {
    const points: OrderPoint[] = [order.cluePoint, order.counterPoint, order.returnPoint]
    for (const pt of points) {
      if (pt.cityId !== city.id) continue
      if (props.some(existing => dist(existing.at, pt.at) < 0.75)) continue
      const hasNpc = Boolean(pt.npcId && city.npcs.some(n => n.id === pt.npcId))
      const renderAt = orderPointPosition(pt, city, map)
      props.push({
        key: `${order.id}:${pt.cityId}:${pt.at.x}:${pt.at.z}`,
        orderId: order.id,
        at: { ...pt.at },
        renderAt,
        label: pt.label,
        propKind: pt.propKind,
        color: pt.color ?? DEFAULT_PROP_COLORS[pt.propKind],
        sign: pt.sign,
        npcId: pt.npcId,
        hasNpc,
      })
    }
  }
  return props
}

function actionLabelForMode(order: OrderDef, point: OrderPoint, mode: OrderViewMode): string {
  if (mode === 'clue') return point.actionLabel ?? `Consultar: ${point.label}`
  if (mode === 'counter') return point.actionLabel ?? `Abrir: ${point.label}`
  if (mode === 'return') return order.actions.returnActionLabel || point.actionLabel || `Entregar: ${point.label}`
  if (mode === 'done') return `Ver encomenda: ${order.title}`
  return point.actionLabel ?? point.label
}

/** Localiza o ponto consultável de encomenda mais próximo do jogador na cidade atual. */
export function nearbyOrderPoint(
  g: Game,
  orders: readonly OrderDef[],
  radius = TALK_RADIUS,
): NearbyOrderMatch | null {
  if (g.state.interior) return null
  let best: NearbyOrderMatch | null = null
  for (const order of orders) {
    const prog = g.state.orders[order.id]
    const seenCoords: OrderPoint[] = []
    const stage: OrderStage = prog?.stage ?? 'nao-iniciada'
    // Prioridade na ordem relevante para o estágio atual quando pontos compartilham coordenadas.
    const orderedPoints = stage === 'pista-lida'
      ? [order.counterPoint, order.cluePoint, order.returnPoint]
      : stage === 'entregue' || stage === 'concluida'
        ? [order.returnPoint, order.counterPoint, order.cluePoint]
        : [order.cluePoint, order.counterPoint, order.returnPoint]

    for (const pt of orderedPoints) {
      if (pt.cityId !== g.city.id) continue
      if (seenCoords.some(prev => samePoint(prev, pt))) continue
      seenCoords.push(pt)
      const d = dist(g.state.player, orderPointPosition(pt, g.city, g.map))
      if (d <= radius && (!best || d < best.distance)) {
        const mode = resolveOrderViewMode(order, prog, pt)
        best = {
          order,
          point: pt,
          mode,
          actionLabel: actionLabelForMode(order, pt, mode),
          distance: d,
        }
      }
    }
  }
  return best
}

/** Pistas narrativas ativas de viagem entre cidades para destacar no painel da estação (`#estacao`). */
export function activeOrderTravelPrompts(
  orders: readonly OrderDef[],
  progressMap: Record<string, OrderProgress>,
  fromCity: string,
): Array<OrderTravelPrompt & { orderId: string; orderTitle: string }> {
  const out: Array<OrderTravelPrompt & { orderId: string; orderTitle: string }> = []
  for (const order of orders) {
    const prog = progressMap[order.id]
    if (!prog) continue
    for (const prompt of order.travelPrompts ?? []) {
      if (prompt.fromCity !== fromCity) continue
      if (prompt.when === 'to-counter' && prog.stage === 'pista-lida') {
        out.push({ ...prompt, orderId: order.id, orderTitle: order.title })
      } else if (prompt.when === 'to-return' && prog.stage === 'entregue') {
        out.push({ ...prompt, orderId: order.id, orderTitle: order.title })
      }
    }
  }
  return out
}

/**
 * Inicia (ou reabre) a pista de uma encomenda.
 * Fixa a variante deterministicamente ao iniciar; se já iniciada, NUNCA altera `variantId`
 * nem concede `clueReward` mais de uma vez.
 */
export function startOrder(
  g: Game,
  order: OrderDef,
  opts: { variantId?: string; seed?: number } = {},
): OpenClueResult {
  const now = clock(g)
  const existing = g.state.orders[order.id]

  if (existing && existing.stage !== 'nao-iniciada') {
    const variant = getActiveVariant(order, existing)
    recordOrderTextPresented(g, order, 'clue')
    return {
      progress: existing,
      variant,
      newlyStarted: false,
      rewardGranted: false,
      clue: variant.clue[g.state.level],
    }
  }

  let chosenVariant: OrderVariant | undefined
  if (existing?.variantId) chosenVariant = order.variants.find(v => v.id === existing.variantId)
  if (!chosenVariant && opts.variantId) chosenVariant = order.variants.find(v => v.id === opts.variantId)
  if (!chosenVariant) {
    const idx = Number.isFinite(opts.seed) ? Math.abs(Math.floor(opts.seed!)) % order.variants.length : 0
    chosenVariant = order.variants[idx]
  }

  const prog = existing
    ? {
      ...existing,
      variantId: chosenVariant.id,
      stage: 'pista-lida' as OrderStage,
      updatedAt: now,
    }
    : {
      ...defaultProgress(order, chosenVariant.id, now),
      stage: 'pista-lida' as OrderStage,
    }

  if (g.city.tuning[g.state.level].gloss === 'sempre') {
    addUnique(prog.clueAssists, 'glosa')
  }

  g.state.orders[order.id] = prog
  const rewardGranted = applyStageEffect(g, order, prog, 'clue', order.clueReward)
  g.state.memoryRevision++

  return {
    progress: prog,
    variant: chosenVariant,
    newlyStarted: true,
    rewardGranted,
    clue: chosenVariant.clue[g.state.level],
  }
}

export const openClue = startOrder

/** Registra assistência explícita (glosa, painel, repetir, devagar) numa etapa da encomenda. */
export function recordOrderAssist(
  g: Game,
  order: OrderDef,
  stage: 'clue' | 'counter',
  assist: Assist,
) {
  if (assist === 'nenhuma') return
  const prog = g.state.orders[order.id]
  if (!prog || prog.stage !== 'pista-lida') return
  const list = stage === 'clue' ? prog.clueAssists : prog.counterAssists
  addUnique(list, assist)
  if (assist === 'glosa') g.state.stats.glossUsed++
  if (assist === 'repetir' || assist === 'devagar') g.state.stats.helpers++
  // Se recorreu a texto/glosa ou painel, a etapa não é mais compreensão pura por escuta.
  if (assist === 'glosa' || assist === 'painel') {
    delete prog.audioVerified[stage]
  }
  prog.updatedAt = clock(g)
  g.state.memoryRevision++
}

/** Revela a tradução de uma fala/pista na encomenda, marcando assistência `glosa`. */
export function revealOrderGloss(g: Game, order: OrderDef, stage: 'clue' | 'counter') {
  recordOrderAssist(g, order, stage, 'glosa')
}

/** Registra apoio no momento da apresentação, inclusive se fechar antes de escolher. */
export function recordOrderTextPresented(g: Game, order: OrderDef, stage: 'clue' | 'counter'): boolean {
  const prog = getOrderProgress(g, order)
  if (prog?.stage !== 'pista-lida') return false
  const list = stage === 'clue' ? prog.clueAssists : prog.counterAssists
  const before = list.length
  const hadAudio = Boolean(prog.audioVerified[stage])
  const written = prog.writtenSeen ??= {}
  const wasWritten = written[stage] === true
  written[stage] = true
  delete prog.audioVerified[stage]
  if (g.state.level === 'A1' || g.city.tuning[g.state.level].gloss === 'sempre') {
    addUnique(list, 'glosa')
    if (stage === 'counter') addUnique(list, 'seta')
  }
  if (!wasWritten || hadAudio || list.length !== before) {
    prog.updatedAt = clock(g)
    g.state.memoryRevision++
    return true
  }
  return false
}

function relevantAudioIds(order: OrderDef, progress: OrderProgress, level: Level, stage: 'clue' | 'counter'): string[] {
  const variant = getActiveVariant(order, progress)
  const lines = stage === 'clue' ? variant.clue[level].lines
    : order.options.flatMap(o => [o.inspect[level], level === 'B1' ? o.description : o.caption])
  return lines.flatMap(l => l.audioClipId ? [l.audioClipId] : [])
}

function verifiedAudio(g: Game, order: OrderDef, prog: OrderProgress, stage: 'clue' | 'counter', audio?: OrderAudioContext): boolean {
  const id = prog.audioVerified[stage]
  return Boolean(id && !prog.writtenSeen?.[stage] && audio?.muted === false && audio.audioOnly === true &&
    audio.availableAudioIds?.has(id) && relevantAudioIds(order, prog, g.state.level, stage).includes(id))
}

/**
 * Registra reprodução real de áudio pré-gravado para a etapa.
 * Regra 3 / 10: só autoriza crédito de `escuta` quando o jogo NÃO está mudo,
 * o `clipId` existe de fato no manifesto, está em modo somente-áudio (sem texto/glosa)
 * e sem glosa automática de A1.
 */
export function recordOrderAudioPlayed(
  g: Game,
  order: OrderDef,
  stage: 'clue' | 'counter',
  clipIdPlayed: string,
  audio: OrderAudioContext,
): boolean {
  const prog = g.state.orders[order.id]
  if (!prog || prog.stage !== 'pista-lida') return false
  if (audio.muted || prog.writtenSeen?.[stage]) return false
  if (!clipIdPlayed || !audio.availableAudioIds?.has(clipIdPlayed)) return false
  if (audio.audioOnly !== true || !relevantAudioIds(order, prog, g.state.level, stage).includes(clipIdPlayed)) return false
  if (g.city.tuning[g.state.level].gloss === 'sempre') return false
  const assists = stage === 'clue' ? prog.clueAssists : prog.counterAssists
  if (assists.includes('glosa') || assists.includes('painel')) return false
  prog.audioVerified[stage] = clipIdPlayed
  prog.updatedAt = clock(g)
  g.state.memoryRevision++
  return true
}

/** Consulta uma palavra tocável dentro da encomenda usando o serviço único `vocab`. */
export function consultOrderWord(
  g: Game,
  order: OrderDef,
  lang: string,
  word: Word,
  context: string,
  stage: 'clue' | 'counter',
  glossRevealed = g.city.tuning[g.state.level].gloss !== 'ajuda',
  retrospectivo = false,
): VocabEntry {
  const now = clock(g)
  const normLang = lang.trim().toLowerCase()
  const entry = saveWord(g.state.vocab, {
    lang: normLang,
    termo: word.de,
    pt: word.pt,
    contexto: context,
    fonte: 'quest',
    now,
    saved: false,
    heard: false,
  })
  review(g.state.vocab, entry.key, 'reconheceu-assistido', { now })
  const assists: Assist[] = ['painel']
  if (glossRevealed) assists.push('glosa')
  if (!retrospectivo) {
    for (const a of assists) recordOrderAssist(g, order, stage, a)
  }
  const challengeId = stage === 'clue'
    ? (order.challengeIds?.clue ?? `encomenda:${order.id}:pista`)
    : (order.challengeIds?.counter ?? `encomenda:${order.id}:balcao`)
  applyEvidenceToGame(g, {
    challengeId,
    lang: normLang,
    skill: 'vocabulario',
    ok: true,
    firstTry: true,
    assists,
    t: now,
    producaoPropria: false,
    detalhe: `Consultou ${entry.termo} na encomenda.`,
  })
  return entry
}

/** Salva explicitamente uma palavra da encomenda na fila universal de revisão espaçada. */
export function saveOrderWord(
  g: Game,
  order: OrderDef,
  lang: string,
  word: Word,
  context: string,
  stage: 'clue' | 'counter' = 'clue',
): { entry: VocabEntry; duplicate: boolean } {
  const now = clock(g)
  const normLang = lang.trim().toLowerCase()
  const before = Object.values(g.state.vocab.entries).find(
    e => e.lang === normLang && e.termo.toLowerCase() === word.de.toLowerCase(),
  )
  const duplicate = Boolean(before?.saved)
  const entry = saveWord(g.state.vocab, {
    lang: normLang,
    termo: word.de,
    pt: word.pt,
    contexto: context,
    fonte: 'quest',
    now,
    saved: true,
    heard: false,
  })
  const challengeId = stage === 'clue'
    ? (order.challengeIds?.clue ?? `encomenda:${order.id}:pista`)
    : (order.challengeIds?.counter ?? `encomenda:${order.id}:balcao`)
  const keys = g.state.savedByChallenge[challengeId] ??= []
  if (!keys.includes(entry.key)) keys.push(entry.key)
  g.state.memoryRevision++
  return { entry, duplicate }
}

/**
 * Permite consultar a carta/pista durante a escolha no balcão sem travar nem alterar a variante.
 * Re-ler no idioma alvo (sem abrir tradução em A2/B1) não penaliza; abrir tradução/glosa conta como assistência.
 */
export function consultClue(
  g: Game,
  order: OrderDef,
  opts: { revealGloss?: boolean } = {},
): ConsultClueResult {
  const prog = g.state.orders[order.id] ?? startOrder(g, order).progress
  const variant = getActiveVariant(order, prog)
  if (prog.stage === 'pista-lida') {
    prog.clueConsultCount++
    recordOrderTextPresented(g, order, 'clue')
  }
  const isAlwaysGloss = g.city.tuning[g.state.level].gloss === 'sempre'
  const assisted = Boolean(opts.revealGloss || isAlwaysGloss)
  if (assisted && prog.stage === 'pista-lida') {
    addUnique(prog.clueAssists, 'glosa')
    delete prog.audioVerified.clue
    if (opts.revealGloss) g.state.stats.glossUsed++
  }
  prog.updatedAt = clock(g)
  g.state.memoryRevision++
  return {
    progress: prog,
    variant,
    clue: variant.clue[g.state.level],
    assisted,
  }
}

/**
 * Simula pedir para ver a gravura/detalhe de uma das duas opções fixas no idioma do balcão.
 * - A1: desenho SVG local + tradução sempre visível (`glosa` + `seta`).
 * - A2: legenda curta no idioma do balcão.
 * - B1: descrição textual no idioma do balcão (sem desenho e sem tradução aberta).
 */
export function inspectOption(
  g: Game,
  order: OrderDef,
  optionId: string,
  opts: { revealGloss?: boolean } = {},
): InspectOptionResult {
  const prog = g.state.orders[order.id] ?? defaultProgress(order, order.variants[0].id, clock(g))
  const option = order.options.find(o => o.id === optionId)
  const level = g.state.level
  if (!option || prog.stage !== 'pista-lida') {
    return {
      ok: false,
      progress: prog,
      showArtwork: level === 'A1',
      showCaption: level === 'A1' || level === 'A2',
      showDescription: level === 'B1',
    }
  }
  recordOrderTextPresented(g, order, 'counter')
  addUnique(prog.inspectedOptions, option.id)
  if (g.city.tuning[level].gloss === 'sempre') {
    addUnique(prog.counterAssists, 'glosa')
    addUnique(prog.counterAssists, 'seta')
  }
  if (opts.revealGloss) {
    recordOrderAssist(g, order, 'counter', 'glosa')
  }
  prog.updatedAt = clock(g)
  g.state.memoryRevision++
  return {
    ok: true,
    progress: prog,
    option,
    inspectLine: option.inspect[level],
    showArtwork: level === 'A1',
    showCaption: level === 'A1' || level === 'A2',
    showDescription: level === 'B1',
  }
}

function buildStageEvidence(params: {
  challengeId: string
  lang: string
  ok: boolean
  firstTry: boolean
  assists: Assist[]
  audioVerified: boolean
  muted: boolean
  isA1: boolean
  t: number
  detalhe: string
}): Evidence {
  const effectiveAssists = [...new Set(params.assists.filter((a): a is Exclude<Assist, 'nenhuma'> => a !== 'nenhuma'))]
  const canCreditListening = !params.muted
    && params.audioVerified
    && !params.isA1
    && !effectiveAssists.includes('glosa')
    && !effectiveAssists.includes('painel')
  return {
    challengeId: params.challengeId,
    lang: params.lang.trim().toLowerCase(),
    skill: canCreditListening ? 'escuta' : 'leitura',
    modalidade: canCreditListening ? 'escuta-identificar' : 'leitura-identificar',
    ok: params.ok,
    firstTry: params.firstTry,
    assists: effectiveAssists.length ? effectiveAssists : ['nenhuma'],
    t: params.t,
    detalhe: params.detalhe,
  }
}

/**
 * Escolhe uma das duas opções fixas no balcão (por palpite ou após inspecionar).
 * - Se errar: NÃO trava; incrementa `mistakes`/`wrongAttempts`, marca `firstTry: false`
 *   e devolve feedback concreto apontando a diferença real para permitir trocar.
 * - Se acertar: registra evidência pedagógica rigorosa (ajuda vs. domínio, leitura vs. escuta),
 *   marca etapa `'entregue'` e aplica `counterReward` uma única vez.
 */
export function chooseOption(
  g: Game,
  order: OrderDef,
  optionId: string,
  opts: { audio?: OrderAudioContext } = {},
): ChooseOptionResult {
  const prog = g.state.orders[order.id]
  if (!prog || prog.stage === 'nao-iniciada') {
    const fallbackProg = prog ?? defaultProgress(order, order.variants[0].id, clock(g))
    return {
      ok: false,
      stage: fallbackProg.stage,
      progress: fallbackProg,
      variant: getActiveVariant(order, fallbackProg),
      canSwap: false,
      swapped: false,
      rewardGranted: false,
      evidences: [],
    }
  }

  const variant = getActiveVariant(order, prog)
  const level = g.state.level
  const chosenOption = order.options.find(o => o.id === optionId)

  // Idempotente após já ter sido entregue ou concluída.
  if (prog.stage === 'entregue' || prog.stage === 'concluida') {
    const resolvedOpt = order.options.find(o => o.id === prog.chosenOptionId) ?? chosenOption
    return {
      ok: true,
      stage: prog.stage,
      progress: prog,
      variant,
      chosenOption: resolvedOpt,
      feedback: variant.rightFeedback[level],
      canSwap: false,
      swapped: !prog.deliveredFirstTry,
      rewardGranted: false,
      alreadyResolved: true,
      evidences: [],
    }
  }

  if (!chosenOption) {
    return {
      ok: false,
      stage: prog.stage,
      progress: prog,
      variant,
      canSwap: true,
      swapped: false,
      rewardGranted: false,
      evidences: [],
    }
  }

  const now = clock(g)
  const isA1 = level === 'A1' || g.city.tuning[level].gloss === 'sempre'
  const muted = opts.audio?.muted ?? true

  if (isA1) {
    addUnique(prog.clueAssists, 'glosa')
    addUnique(prog.counterAssists, 'glosa')
    addUnique(prog.counterAssists, 'seta')
  }

  const clueChallengeId = order.challengeIds?.clue ?? `encomenda:${order.id}:pista`
  const counterChallengeId = order.challengeIds?.counter ?? `encomenda:${order.id}:balcao`

  if (chosenOption.id !== variant.correctOptionId) {
    const wasFirstAttempt = prog.wrongAttempts === 0
    prog.wrongAttempts++
    prog.mistakes++
    prog.firstTry = false
    prog.lastWrongOptionId = chosenOption.id
    prog.updatedAt = now
    g.state.stats.mistakes++

    const wrongEv = buildStageEvidence({
      challengeId: counterChallengeId,
      lang: order.counterLang,
      ok: false,
      firstTry: wasFirstAttempt,
      assists: prog.counterAssists,
      audioVerified: verifiedAudio(g, order, prog, 'counter', opts.audio),
      muted,
      isA1,
      t: now,
      detalhe: `Escolheu ${chosenOption.featureLabel} e recebeu correção no balcão (troca disponível).`,
    })
    applyEvidenceToGame(g, wrongEv)
    logOnce(g, `Em "${order.title}", percebeu o engano (${chosenOption.featureLabel}) pelo detalhe concreto no balcão.`)

    return {
      ok: false,
      stage: prog.stage,
      progress: prog,
      variant,
      chosenOption,
      feedback: variant.wrongFeedback[level],
      canSwap: true,
      swapped: false,
      rewardGranted: false,
      evidences: [wrongEv],
    }
  }

  // Escolha correta! Avalia evidência linguística real antes de marcar entregue.
  const firstTry = prog.firstTry && prog.wrongAttempts === 0
  const clueAudio = verifiedAudio(g, order, prog, 'clue', opts.audio)
  const counterAudio = verifiedAudio(g, order, prog, 'counter', opts.audio)
  const blindGuessInB1 = level === 'B1' && !order.options.some(o => prog.inspectedOptions.includes(o.id)) && !counterAudio
  // Uma decisão cruza as duas pistas: ajuda em qualquer ponta contamina a inferência.
  const sharedAssists = [...new Set([...prog.clueAssists, ...prog.counterAssists])]
  if (prog.completedVariants.includes(variant.id)) addUnique(sharedAssists, 'escolha-guiada')
  const clueAssists = [...sharedAssists]
  const counterAssists = [...sharedAssists]
  if (blindGuessInB1) {
    addUnique(clueAssists, 'escolha-guiada')
    addUnique(counterAssists, 'escolha-guiada')
  }

  const evidences: Evidence[] = []
  const sameLang = order.clueLang.trim().toLowerCase() === order.counterLang.trim().toLowerCase()

  if (sameLang) {
    const mergedAssists = [...new Set([...clueAssists, ...counterAssists])]
    const audioBoth = clueAudio && counterAudio
    const ev = buildStageEvidence({
      challengeId: counterChallengeId,
      lang: order.clueLang,
      ok: true,
      firstTry,
      assists: mergedAssists,
      audioVerified: audioBoth,
      muted,
      isA1,
      t: now,
      detalhe: blindGuessInB1
        ? `Escolheu ${chosenOption.featureLabel} por palpite sem inspecionar o detalhe.`
        : `Identificou ${chosenOption.featureLabel} a partir da pista da encomenda.`,
    })
    applyEvidenceToGame(g, ev)
    evidences.push(ev)
  } else {
    const clueEv = buildStageEvidence({
      challengeId: clueChallengeId,
      lang: order.clueLang,
      ok: true,
      firstTry,
      assists: clueAssists,
      audioVerified: clueAudio,
      muted,
      isA1,
      t: now,
      detalhe: blindGuessInB1
        ? `Levou ${chosenOption.featureLabel} por palpite sem confirmar a descrição no balcão.`
        : `Decifrou a pista (${chosenOption.featureLabel}) para escolher o exemplar certo.`,
    })
    const counterEv = buildStageEvidence({
      challengeId: counterChallengeId,
      lang: order.counterLang,
      ok: true,
      firstTry,
      assists: counterAssists,
      audioVerified: counterAudio,
      muted,
      isA1,
      t: now,
      detalhe: blindGuessInB1
        ? `Escolheu ${chosenOption.featureLabel} no balcão por palpite (sem inspecionar).`
        : `Confirmou ${chosenOption.featureLabel} no balcão a partir do detalhe no idioma alvo.`,
    })
    applyEvidenceToGame(g, clueEv)
    applyEvidenceToGame(g, counterEv)
    evidences.push(clueEv, counterEv)
  }

  prog.stage = 'entregue'
  prog.chosenOptionId = chosenOption.id
  prog.deliveredFirstTry = firstTry
  delete prog.lastWrongOptionId
  prog.updatedAt = now

  const rewardGranted = applyStageEffect(g, order, prog, 'counter', order.counterReward)
  logOnce(
    g,
    firstTry
      ? `Em "${order.title}", acertou de primeira (${chosenOption.featureLabel}).`
      : `Em "${order.title}", corrigiu o engano no balcão e levou o exemplar certo (${chosenOption.featureLabel}).`,
  )

  return {
    ok: true,
    stage: prog.stage,
    progress: prog,
    variant,
    chosenOption,
    feedback: variant.rightFeedback[level],
    canSwap: false,
    swapped: !firstTry,
    rewardGranted,
    evidences,
  }
}

/**
 * Conclui o reencontro/retorno, reagindo ao exemplar entregue (1ª tentativa vs. após troca).
 * Idempotente: reabrir ou confirmar novamente não duplica recompensas nem flags.
 */
export function confirmReturn(g: Game, order: OrderDef): ConfirmReturnResult {
  const prog = g.state.orders[order.id]
  const level = g.state.level
  if (!prog) {
    const empty = defaultProgress(order, order.variants[0].id, clock(g))
    const v = order.variants[0]
    return {
      ok: false,
      stage: empty.stage,
      progress: empty,
      variant: v,
      speaker: v.returnScene[level].speaker,
      lines: [],
      firstTry: false,
      rewardGranted: false,
      alreadyCompleted: false,
    }
  }

  const variant = getActiveVariant(order, prog)
  const scene = variant.returnScene[level]
  const lines = prog.deliveredFirstTry ? scene.firstTry : scene.afterSwap

  if (prog.stage === 'concluida') {
    return {
      ok: true,
      stage: 'concluida',
      progress: prog,
      variant,
      speaker: scene.speaker,
      lines,
      firstTry: prog.deliveredFirstTry,
      rewardGranted: false,
      alreadyCompleted: true,
    }
  }

  if (prog.stage !== 'entregue') {
    return {
      ok: false,
      stage: prog.stage,
      progress: prog,
      variant,
      speaker: scene.speaker,
      lines: [],
      firstTry: prog.deliveredFirstTry,
      rewardGranted: false,
      alreadyCompleted: false,
    }
  }

  prog.stage = 'concluida'
  addUnique(prog.completedVariants, variant.id)
  prog.updatedAt = clock(g)
  const rewardGranted = applyStageEffect(g, order, prog, 'return', order.returnReward)
  logOnce(g, `Concluiu a encomenda "${order.title}" (${variant.summary}).`)
  g.state.memoryRevision++

  return {
    ok: true,
    stage: 'concluida',
    progress: prog,
    variant,
    speaker: scene.speaker,
    lines,
    firstTry: prog.deliveredFirstTry,
    rewardGranted,
    alreadyCompleted: false,
  }
}

/**
 * Ação explícita do jogador para testar a outra variante de pedido mantendo as mesmas posições fixas.
 * Preserva o registro de recompensas já concedidas (`rewarded`) e `completedVariants` para evitar farm.
 */
export function resetOrderForNextVariant(
  g: Game,
  order: OrderDef,
  explicitVariantId?: string,
): OrderProgress {
  const prev = g.state.orders[order.id]
  if (prev && prev.stage !== 'concluida') return prev
  const now = clock(g)
  let nextVariant = explicitVariantId
    ? order.variants.find(v => v.id === explicitVariantId)
    : undefined
  if (!nextVariant && prev) {
    nextVariant = order.variants.find(v => !prev.completedVariants.includes(v.id) && v.id !== prev.variantId)
      ?? order.variants[(order.variants.findIndex(v => v.id === prev.variantId) + 1) % order.variants.length]
  }
  if (!nextVariant) nextVariant = order.variants[0]

  const next: OrderProgress = {
    ...defaultProgress(order, nextVariant.id, now),
    rewarded: prev ? { ...prev.rewarded } : {},
    completedVariants: prev ? [...prev.completedVariants] : [],
  }
  g.state.orders[order.id] = next
  g.state.memoryRevision++
  return next
}

/**
 * Constrói uma especificação `ChallengeDef` para exibir evidências da encomenda em `renderEvidenceCard`
 * sem alterar `city.challenges` nem quebrar a sequência da aventura clássica.
 */
export function orderEvidenceChallenge(order: OrderDef, side: 'clue' | 'counter'): ChallengeDef {
  const isClue = side === 'clue'
  const lang = isClue ? order.clueLang : order.counterLang
  const id = isClue
    ? (order.challengeIds?.clue ?? `encomenda:${order.id}:pista`)
    : (order.challengeIds?.counter ?? `encomenda:${order.id}:balcao`)
  const titulo = isClue
    ? (order.pedagogy?.clueTitle ?? `${order.title} (pista)`)
    : (order.pedagogy?.counterTitle ?? `${order.title} (balcão)`)

  return {
    id,
    v: CHALLENGE_SCHEMA,
    lang,
    titulo,
    modalidade: 'leitura-identificar',
    skill: 'leitura',
    skillsSecundarias: ['vocabulario'],
    mecanismo: order.summary,
    contexto: {
      quest: `encomenda:${order.id}`,
      no: isClue ? 'pista' : 'balcao',
      cena: order.summary,
    },
    porNivel: {
      A1: { suporte: 'Desenho local + tradução sempre visível.', complexidade: 'Reconhecer o detalhe com apoio visual.' },
      A2: { suporte: 'Legenda curta no idioma alvo; tradução sob toque.', complexidade: 'Cruzar pista e legenda para escolher.' },
      B1: { suporte: 'Descrição textual sem desenho e sem tradução inicial.', complexidade: 'Inspecionar e deduzir no idioma alvo sem ajuda.' },
    },
    evidencia: {
      demonstrado: 'Acertar a encomenda na 1ª tentativa sem tradução, painel ou palpite cego.',
      exposicao: 'Concluir com desenho/tradução (A1), consulta de tradução/painel ou após troca.',
    },
    assistPermitida: ['nenhuma', 'glosa', 'painel', 'repetir', 'devagar', 'seta', 'escolha-guiada'],
    oportunidades: { leitura: 3, vocabulario: 2 },
    interesse: order.pedagogy?.interest,
  }
}
