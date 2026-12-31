// Motor declarativo de desafios de descoberta de informação (sem DOM, three.js, áudio ou rede).
// Regras 2, 3, 4, 9, 10 e 12: zero hardcoding de personagem, cidade ou ID de descoberta.
// Modalidades não intercambiáveis, ajuda graduada = exposição, efeito físico no mundo e auditoria sem gabarito.
import { award, zonasDeAtividade, newGame, npcPos, walkTo, TALK_RADIUS, type Game } from './game.ts'
import { dist, distToPath, isBlocked, moveToward, walkingRoute, type MapData } from './map.ts'
import {
  applyEvidenceByLang,
  CHALLENGE_SCHEMA,
  DISCOVERY_STAGES,
  migrate,
  normalizeDiscoveriesMap,
  normalizeDiscoveryProgress,
  saveV,
  sanitizeCityProgress,
  type Assist,
  type ChallengeDef,
  type CityProgress,
  type DiscoveryProgress,
  type DiscoveryResolvedMode,
  type DiscoveryStage,
  type Evidence,
  type Modalidade,
} from './pedagogia.ts'
import type { Reward, RpgCatalog } from './rpg.ts'
import {
  auditarIsolamentoVisao,
  classificarResultados,
  PROPRIEDADES_GABARITO,
  resumirEvidencia,
  type ResultadoEncontro,
} from './turista.ts'
import { LEVELS, type CityContent, type Level, type Vec, type Word } from './types.ts'
import { review, saveWord, vocabKey, type VocabEntry } from './vocab.ts'
import type { WorldDef } from './world.ts'

export { DISCOVERY_STAGES, normalizeDiscoveriesMap, normalizeDiscoveryProgress }
export type { DiscoveryProgress, DiscoveryResolvedMode, DiscoveryStage }

export type DiscoveryPropKind = 'mapa' | 'mesa' | 'placa' | 'banco' | 'estante' | 'balcao' | 'vitrine'
export const DISCOVERY_PROP_KINDS: readonly DiscoveryPropKind[] = [
  'mapa',
  'mesa',
  'placa',
  'banco',
  'estante',
  'balcao',
  'vitrine',
]

export type DiscoveryArtworkKind = 'rect' | 'circle' | 'ellipse' | 'line' | 'path' | 'polygon'
export const ALLOWED_DISCOVERY_ARTWORK_KINDS: readonly DiscoveryArtworkKind[] = [
  'rect',
  'circle',
  'ellipse',
  'line',
  'path',
  'polygon',
]

export const ALLOWED_DISCOVERY_SVG_ATTRS: readonly string[] = [
  'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r',
  'x1', 'y1', 'x2', 'y2', 'd', 'points',
  'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity',
]

export const SAFE_DISCOVERY_VIEWBOX_RE = /^\s*-?\d+(?:\.\d+)?(?:\s+-?\d+(?:\.\d+)?){3}\s*$/
export const SAFE_DISCOVERY_COLOR_RE = /^(?:#[\da-f]{3,8}|none|[a-z]+)$/i

const SAFE_SVG_ATTR_SET = new Set<string>(ALLOWED_DISCOVERY_SVG_ATTRS)
const SAFE_SVG_PATH_RE = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]+$/
const SAFE_SVG_POINTS_RE = /^[0-9.,\s+-]+$/
const SAFE_LINECAP_SET = new Set(['butt', 'round', 'square'])
const SAFE_LINEJOIN_SET = new Set(['miter', 'round', 'bevel'])

export interface DiscoveryLocalizedText {
  /** Texto no idioma alvo da descoberta. */
  text: string
  /** Tradução/glosa em português. */
  pt: string
  /** ID opcional de clipe no manifesto de voz pré-gravada. */
  audioClipId?: string
}

export interface DiscoveryArtworkLayer {
  kind: DiscoveryArtworkKind
  attrs: Record<string, string | number>
}

/** Ilustração vetorial SVG local 100% declarativa e validada por whitelist. */
export interface DiscoveryArtwork {
  viewBox: string
  alt: string
  background?: string
  layers: DiscoveryArtworkLayer[]
}

export interface DiscoveryPoint {
  cityId: string
  at: Vec
  /** Opcional: acompanha uma placa do mapa quando a geometria da cidade muda.
   * `at` continua sendo a posição de referência em mapas sem esta placa. */
  mapAnchor?: { label: string; offset: Vec }
  label: string
  propKind?: DiscoveryPropKind
  /** ID opcional de morador quando presente em `city.npcs`. */
  npcId?: string
  /** Texto curto para o botão contextual. */
  actionLabel?: string
  /** Cor opcional (hex) para destaque no minimapa/cenário. */
  color?: string
  /** Letreiro opcional exibido no objeto. */
  sign?: string
}

export interface DiscoveryTarget {
  id: string
  title: string
  subtitle?: string
  /** Posição física caminhável do marco/destino no mapa da cidade. */
  at: Vec
  /** Opcional: acompanha uma placa do mapa quando a geometria da cidade muda.
   * `at` continua sendo a posição de referência em mapas sem esta placa. */
  mapAnchor?: { label: string; offset: Vec }
  /** Cidade opcional do destino quando diferir da cidade da fonte. */
  cityId?: string
  /** Rótulo curto da característica distintiva (para logs e resumos). */
  featureLabel: string
  /** Ilustração vetorial SVG local segura (apoio visual em A1). */
  artwork: DiscoveryArtwork
  /** Legenda curta no idioma alvo (exibida em A1/A2). */
  caption: DiscoveryLocalizedText
  /** Descrição textual no idioma alvo (exibida ao inspecionar em B1). */
  description: DiscoveryLocalizedText
  /** Detalhe exibido ao inspecionar este destino no painel, graduado por nível. */
  inspect: Record<Level, DiscoveryLocalizedText>
  /** Cena ao chegar presencialmente a este destino no mundo. */
  arrivalScene: Record<Level, {
    speaker: string
    lines: DiscoveryLocalizedText[]
  }>
  /** Rótulo opcional de ação ao se aproximar do marco. */
  arrivalLabel?: string
}

export interface DiscoveryVariant {
  id: string
  /** ID de um dos destinos fixos declarados em `targets`. */
  correctTargetId: string
  /** Resumo curto desta variante para histórico/auditoria. */
  summary: string
  /** Fonte de informação (mapa, placa, conversa, bilhete), graduada por nível. */
  source: Record<Level, {
    speaker: string
    heading: string
    lines: DiscoveryLocalizedText[]
  }>
  /** Ajuda graduada no idioma alvo, sem revelar o ID interno. */
  hint: Record<Level, DiscoveryLocalizedText>
  /** Feedback concreto recuperável em caso de escolha errada. */
  wrongFeedback: Record<Level, DiscoveryLocalizedText>
  /** Feedback concreto opcional específico por destino errado. */
  wrongTargetFeedback?: Record<string, Record<Level, DiscoveryLocalizedText>>
  /** Confirmação ao descobrir corretamente o destino. */
  rightFeedback: Record<Level, DiscoveryLocalizedText>
  /** Confirmação ao chegar presencialmente ao destino descoberto (1ª tentativa vs. recuperação). */
  arrivalConfirm: Record<Level, {
    speaker: string
    firstTry: DiscoveryLocalizedText[]
    afterRecovery: DiscoveryLocalizedText[]
  }>
  /** Variantes autorais não exibidas para validar escrita/fala própria (nunca fuzzy match). */
  producoes: Record<Level, string[]>
}

export interface DiscoveryStageEffect {
  reward?: Reward
  flags?: string[]
  /** Se esta flag já existir no estado do jogador, não duplica a recompensa RPG. */
  alreadyRewardedIfFlag?: string
}

export type DiscoveryTravelWhen = 'to-source' | 'to-destination' | 'after-complete'

export interface DiscoveryTravelPrompt {
  fromCity: string
  toCity: string
  when: DiscoveryTravelWhen
  title: string
  summary: string
  /** Passagem de prática quando o jogador já concluiu uma variante e ficou sem saldo. */
  replayFareIfBroke?: boolean
}

export interface DiscoveryActions {
  inspectSourceLabel?: string
  inspectTargetPrompt: Record<Level, DiscoveryLocalizedText>
  hintLabel: string
  chooseLabel: string
  productionPlaceholder?: string
  arrivalActionLabel?: string
  retryHint: string
}

export interface DiscoveryDef {
  id: string
  title: string
  summary: string
  /** Idioma principal da descoberta (código ISO, compatível com a cidade). */
  lang: string
  /** ID opcional do desafio pedagógico (padrão: `descoberta:${id}`). */
  challengeId?: string
  pedagogy?: {
    title?: string
    interest?: { id: string; titulo: string; detalhe: string }
    vocabAlvo?: string[]
  }
  sourcePoint: DiscoveryPoint
  /** Cidade opcional dos destinos quando diferir de `sourcePoint.cityId`. */
  targetCityId?: string
  /** Pelo menos 3 destinos plausíveis em posições fixas. */
  targets: DiscoveryTarget[]
  /** Pelo menos 2 variantes cobrindo `correctTargetId` em posições distintas. */
  variants: DiscoveryVariant[]
  /** Glossário tocável opcional no próprio dado, separado por idioma. */
  lexicon?: Record<string, Word[]>
  actions: DiscoveryActions
  discoverReward?: DiscoveryStageEffect
  arrivalReward?: DiscoveryStageEffect
  travelPrompts?: DiscoveryTravelPrompt[]
}

export interface DiscoveryAudioContext {
  /** Se o jogo está mudo (`true` impede qualquer crédito em `escuta`). */
  muted: boolean
  /** Conjunto de `clipId`s com arquivo `.mp3` real disponível no manifesto. */
  availableAudioIds?: ReadonlySet<string>
  /** Verdadeiro somente quando a escuta ocorreu sem depender de texto escrito/glosa. */
  audioOnly?: boolean
}

export type DiscoveryViewMode = 'source' | 'need-source' | 'discovered-wait-arrival' | 'arrival' | 'done'

export interface NearbyDiscoveryPointMatch {
  discovery: DiscoveryDef
  point: DiscoveryPoint
  mode: DiscoveryViewMode
  actionLabel: string
  distance: number
}

export interface NearbyDiscoveryArrivalMatch {
  discovery: DiscoveryDef
  target: DiscoveryTarget
  isExpectedDestination: boolean
  actionLabel: string
  distance: number
}

export interface OpenDiscoveryResult {
  progress: DiscoveryProgress
  variant: DiscoveryVariant
  newlyStarted: boolean
  source: DiscoveryVariant['source'][Level]
}

export interface InspectDiscoverySourceResult {
  ok: boolean
  progress: DiscoveryProgress
  variant: DiscoveryVariant
  source: DiscoveryVariant['source'][Level]
  assisted: boolean
}

export interface InspectDiscoveryTargetResult {
  ok: boolean
  progress: DiscoveryProgress
  target?: DiscoveryTarget
  inspectLine?: DiscoveryLocalizedText
  showArtwork: boolean
  showCaption: boolean
  showDescription: boolean
}

export interface RequestDiscoveryHintResult {
  ok: boolean
  progress: DiscoveryProgress
  variant: DiscoveryVariant
  hint?: DiscoveryLocalizedText
  assisted: boolean
}

export interface SubmitDiscoveryChoiceResult {
  ok: boolean
  stage: DiscoveryStage
  progress: DiscoveryProgress
  variant: DiscoveryVariant
  chosenTarget?: DiscoveryTarget
  feedback?: DiscoveryLocalizedText
  canRetry: boolean
  recovered: boolean
  rewardGranted: boolean
  alreadyResolved?: boolean
  evidences: Evidence[]
}

export interface SubmitDiscoveryProductionResult {
  ok: boolean
  stage: DiscoveryStage
  progress: DiscoveryProgress
  variant: DiscoveryVariant
  chosenTarget?: DiscoveryTarget
  feedback?: DiscoveryLocalizedText
  rejectedAsCopy: boolean
  canRetry: boolean
  recovered: boolean
  rewardGranted: boolean
  alreadyResolved?: boolean
  evidences: Evidence[]
}

export interface ConfirmDiscoveryArrivalResult {
  ok: boolean
  stage: DiscoveryStage
  progress: DiscoveryProgress
  variant: DiscoveryVariant
  target?: DiscoveryTarget
  speaker: string
  lines: DiscoveryLocalizedText[]
  feedback?: DiscoveryLocalizedText
  arrivalScene?: DiscoveryTarget['arrivalScene'][Level]
  firstTry: boolean
  rewardGranted: boolean
  alreadyCompleted: boolean
  wrongLandmark: boolean
  tooFar?: boolean
}

/** Propriedades internas de gabarito que NUNCA podem vazar para `VisaoDescoberta`. */
export const PROPRIEDADES_GABARITO_DESCOBERTA = [
  ...PROPRIEDADES_GABARITO,
  'correctTargetId',
  'correctOptionId',
  'expectedTargetId',
  'isExpectedDestination',
  'wrongFeedback',
  'wrongTargetFeedback',
  'rightFeedback',
  'arrivalConfirm',
  // IDs editoriais podem conter o destino (e não aparecem na cena).
  'variantId',
  'varianteId',
] as const

const GABARITO_DESCOBERTA_SET = new Set<string>(PROPRIEDADES_GABARITO_DESCOBERTA)

export interface FalaDescobertaVisivel {
  readonly texto: string
  readonly traducao?: string
}

export interface AlvoDescobertaVisivel {
  readonly indice: number
  readonly id: string
  readonly titulo: string
  readonly subtitulo?: string
  readonly legenda?: string
  readonly descricao?: string
  readonly inspecao?: string
  readonly arteAlt?: string
  readonly posicao: Readonly<Vec>
}

/** Snapshot imutável e sem gabarito com apenas o que o jogador vê na descoberta. */
export interface VisaoDescoberta {
  readonly descobertaId: string
  readonly cidade: string
  readonly idioma: string
  readonly nivel: Level
  readonly tituloFonte: string
  readonly falanteFonte: string
  readonly falasFonte: readonly FalaDescobertaVisivel[]
  readonly alvos: readonly AlvoDescobertaVisivel[]
}

export type DecisorDescoberta = (visao: VisaoDescoberta) => number

export interface AuditDiscoveriesOptions {
  now?: number
  rpg?: RpgCatalog
  decisor?: DecisorDescoberta
  aoObservarVisao?: (visao: VisaoDescoberta) => void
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

function answerKey(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .trim()
}

function containsPhrase(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false
  if (haystack === needle) return true
  return ` ${haystack} `.includes(` ${needle} `)
}

function isAlwaysGloss(g: Game): boolean {
  return g.state.level === 'A1' || g.city.tuning[g.state.level].gloss === 'sempre'
}

export function discoveryChallengeId(def: Pick<DiscoveryDef, 'id' | 'challengeId'>): string {
  return def.challengeId?.trim() || `descoberta:${def.id}`
}

function targetCityOf(def: DiscoveryDef, target?: DiscoveryTarget): string {
  return target?.cityId ?? def.targetCityId ?? def.sourcePoint.cityId
}

function defaultProgress(def: DiscoveryDef, variantId: string, now: number): DiscoveryProgress {
  return {
    discoveryId: def.id,
    variantId,
    stage: 'nao-iniciada',
    inspectedSource: false,
    inspectedTargets: [],
    hintUsed: false,
    wrongAttempts: 0,
    wrongArrivals: 0,
    firstTry: true,
    resolvedFirstTry: false,
    assists: [],
    writtenSeen: false,
    rewarded: {},
    completedVariants: [],
    updatedAt: now,
  }
}

function applyDiscoveryStageEffect(
  g: Game,
  progress: DiscoveryProgress,
  stageKey: 'discover' | 'arrival',
  effect?: DiscoveryStageEffect,
): boolean {
  if (!effect) return false
  const alreadyFlagged = Boolean(effect.alreadyRewardedIfFlag && g.state.flags.includes(effect.alreadyRewardedIfFlag))
  let granted = false
  if (!progress.rewarded[stageKey] && !alreadyFlagged && effect.reward) {
    award(g, effect.reward)
    granted = true
  }
  progress.rewarded[stageKey] = true
  for (const f of effect.flags ?? []) setFlag(g, f)
  return granted
}

function sameCoords(a: Vec, b: Vec): boolean {
  return dist(a, b) < 0.75
}

export function getDiscoveryProgress(g: Game, def: Pick<DiscoveryDef, 'id'> | string): DiscoveryProgress | undefined {
  const id = typeof def === 'string' ? def : def.id
  return g.state.discoveries[id]
}

export function getActiveDiscoveryVariant(def: DiscoveryDef, progress?: DiscoveryProgress): DiscoveryVariant {
  if (progress?.variantId) {
    const found = def.variants.find(v => v.id === progress.variantId)
    if (found) return found
  }
  return def.variants[0]
}

/** Reconcilia campos dependentes do catálogo depois da migração estrutural do save. */
export function restoreDiscoveries(
  raw: unknown,
  discoveries: readonly DiscoveryDef[],
): Record<string, DiscoveryProgress> {
  const map = normalizeDiscoveriesMap(raw)
  for (const def of discoveries) {
    const progress = map[def.id]
    if (!progress) continue
    const resolved = progress.stage === 'destino-descoberto' || progress.stage === 'concluida'
    const variant = def.variants.find(v => v.id === progress.variantId)
      ?? (resolved ? def.variants.find(v => v.correctTargetId === progress.chosenTargetId) : undefined)
    if (!variant) {
      progress.variantId = def.variants[0].id
      if (!resolved) {
        progress.stage = 'nao-iniciada'
        addUnique(progress.assists, 'escolha-guiada')
      }
      delete progress.audioVerified
      progress.firstTry = false
      progress.resolvedFirstTry = false
    } else {
      progress.variantId = variant.id
    }
    progress.inspectedTargets = progress.inspectedTargets.filter(id => def.targets.some(t => t.id === id))
    progress.completedVariants = progress.completedVariants.filter(id => def.variants.some(v => v.id === id))
    if (progress.lastWrongTargetId && !def.targets.some(t => t.id === progress.lastWrongTargetId)) {
      delete progress.lastWrongTargetId
    }
    if (resolved) {
      progress.chosenTargetId = getActiveDiscoveryVariant(def, progress).correctTargetId
      delete progress.lastWrongTargetId
      if (progress.stage === 'concluida') addUnique(progress.completedVariants, progress.variantId)
    }
  }
  return map
}

/** Flags duráveis de etapas já pagas pertencem à cidade correspondente. */
export function discoveryRewardFlags(
  discoveries: readonly DiscoveryDef[],
  progress: Record<string, DiscoveryProgress> | undefined,
  cityId: string,
  previousFlags: readonly string[] = [],
): string[] {
  const flags = new Set<string>()
  for (const def of discoveries) {
    const p = progress?.[def.id]
    // A flag legada pode anteceder o catálogo (storylets) e não ter um
    // DiscoveryProgress. Preservá-la ao reiniciar visita impede repagamento.
    if (def.sourcePoint.cityId === cityId) {
      const effect = def.discoverReward
      if (p?.rewarded.discover) for (const f of effect?.flags ?? []) flags.add(f)
      if (effect?.alreadyRewardedIfFlag && previousFlags.includes(effect.alreadyRewardedIfFlag)) {
        flags.add(effect.alreadyRewardedIfFlag)
        for (const f of effect.flags ?? []) if (previousFlags.includes(f)) flags.add(f)
      }
    }
    if (p?.rewarded.arrival) {
      const chosen = def.targets.find(t => t.id === p.chosenTargetId)
      const destCity = targetCityOf(def, chosen)
      if (destCity === cityId) {
        for (const f of def.arrivalReward?.flags ?? []) flags.add(f)
      }
    }
    const arrival = def.arrivalReward
    if (def.targets.some(t => targetCityOf(def, t) === cityId) &&
        arrival?.alreadyRewardedIfFlag && previousFlags.includes(arrival.alreadyRewardedIfFlag)) {
      flags.add(arrival.alreadyRewardedIfFlag)
      for (const f of arrival.flags ?? []) if (previousFlags.includes(f)) flags.add(f)
    }
  }
  return [...flags]
}

/** Resolve o vocabulário tocável para um idioma na descoberta, mesclando com o da cidade quando compatível. */
export function discoveryLexiconForLang(
  def: DiscoveryDef,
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
  for (const w of def.lexicon?.[norm] ?? []) push(w)
  if (cityLexicon && (!cityLang || cityLang.trim().toLowerCase() === norm)) {
    for (const w of cityLexicon) push(w)
  }
  return out
}

/** Constrói uma especificação `ChallengeDef` válida para exibição de evidências na UI pedagógica. */
export function discoveryEvidenceChallenge(
  def: DiscoveryDef,
  mode: DiscoveryResolvedMode = 'leitura',
): ChallengeDef {
  const modalidade: Modalidade = mode === 'escuta'
    ? 'escuta-identificar'
    : mode === 'escrita'
      ? 'escrita-curta'
      : mode === 'fala'
        ? 'fala-livre'
        : 'leitura-identificar'
  const exigeProducao = mode === 'escrita' || mode === 'fala'
  return {
    id: discoveryChallengeId(def),
    v: CHALLENGE_SCHEMA,
    lang: def.lang.trim().toLowerCase(),
    titulo: def.pedagogy?.title ?? def.title,
    modalidade,
    skill: mode,
    skillsSecundarias: ['vocabulario'],
    mecanismo: def.summary,
    contexto: {
      quest: `descoberta:${def.id}`,
      no: 'fonte',
      cena: def.summary,
      ...(def.sourcePoint.npcId ? { npc: def.sourcePoint.npcId } : {}),
    },
    porNivel: {
      A1: {
        suporte: 'Ilustração vetorial local, glosa visível e legenda guiada.',
        complexidade: 'Reconhecer o destino certo a partir da fonte com apoio visual.',
        assistPadrao: ['glosa', 'seta'],
      },
      A2: {
        suporte: 'Legenda curta no idioma alvo e ajuda sob demanda.',
        complexidade: 'Cruzar pistas concretas da fonte para identificar o destino sem tradução aberta.',
      },
      B1: {
        suporte: 'Sem tradução aberta e sem ilustração; exame da fonte e descrições no idioma alvo.',
        complexidade: 'Interpretar pistas no idioma alvo e localizar ou formular o destino por conta própria.',
      },
    },
    evidencia: {
      demonstrado: exigeProducao
        ? 'Produzir resposta própria validada (não copiada da cena) sem ajuda na 1ª tentativa.'
        : 'Examinar a fonte e identificar o destino certo sem ajuda na 1ª tentativa.',
      exposicao: 'A1, ajuda (glosa, dica, painel), erro recuperável, palpite cego ou repetição de variante.',
      ...(exigeProducao ? { exigeProducao: true } : {}),
    },
    assistPermitida: ['nenhuma', 'glosa', 'seta', 'painel', 'escolha-guiada'],
    ...(def.pedagogy?.vocabAlvo?.length ? { vocabAlvo: [...def.pedagogy.vocabAlvo] } : {}),
    ...(def.pedagogy?.interest ? { interesse: { ...def.pedagogy.interest } } : {}),
  }
}

function resolveMapAnchor(
  fallback: Vec,
  anchor: { label: string; offset: Vec } | undefined,
  map?: MapData,
): Vec {
  const label = anchor && map?.labels.find(l => l.text === anchor.label)
  return label && anchor && Number.isFinite(anchor.offset?.x) && Number.isFinite(anchor.offset?.z)
    ? { x: label.at.x + anchor.offset.x, z: label.at.z + anchor.offset.z }
    : { ...fallback }
}

/** Posição física de um ponto consultável; resolve `mapAnchor` e evita sobrepor o raio de conversa de NPCs já presentes na cidade. */
export function discoveryPointPosition(
  point: DiscoveryPoint,
  city: Pick<CityContent, 'npcs'>,
  map?: MapData,
): Vec {
  const base = resolveMapAnchor(point.at, point.mapAnchor, map)
  // Só afasta o ponto quando o morador está colado nele (#21: o morador fica ao lado do ponto, não em cima).
  if (!point.npcId || !city.npcs.some(n => n.id === point.npcId && dist(n.at, base) <= TALK_RADIUS + 0.7)) return base
  for (const radius of [3.6, 4.2, 5, 6]) {
    for (let i = 0; i < 8; i++) {
      const at = {
        x: base.x + Math.cos(i * Math.PI / 4) * radius,
        z: base.z + Math.sin(i * Math.PI / 4) * radius,
      }
      if ((!map || !isBlocked(map, at)) && city.npcs.every(n => dist(at, n.at) > TALK_RADIUS + 0.7)) return at
    }
  }
  return base
}

/** Caminhada guiada da descoberta: evita moradores e rondas inteiras quando há
 * caminho livre; se um circuito fechado cercar o destino (ex.: ciclista ao redor
 * da praça), recua para evitar moradores estáticos e a posição viva daquela ronda. */
export function walkToDiscovery(g: Game, dest: Vec): void {
  if (g.state.phase !== 'explorar') return
  const clearanceOf = (n: CityContent['npcs'][number]) => (n.node ? TALK_RADIUS + 0.4 : 1.2)
  const reachesDest = () => {
    const end = g.state.route.at(-1) ?? g.state.target ?? g.state.player
    return dist(end, dest) <= 0.2
  }
  const zonas = zonasDeAtividade(g)
  const personClearance = TALK_RADIUS + 0.6
  const player = g.state.player
  // Invariantes da chamada, calculados uma única vez.
  const staticNpcs = g.city.npcs
    .filter(n => !zonas.some(z => z.npcId === n.id))
    .map(n => { const c = clearanceOf(n); return { x: n.at.x, z: n.at.z, r2: c * c } })
  const activeSpots = (g.city.spots ?? []).filter(sp =>
    dist(player, sp.at) >= personClearance && dist(dest, sp.at) >= personClearance)
  const activeZonas = zonas.filter(z =>
    !(dist(player, z.pos) < personClearance || dist(dest, z.pos) < personClearance))
  const activeBands = activeZonas
    .flatMap(z => z.band && distToPath(player, z.band) >= personClearance
      && distToPath(dest, z.band) >= personClearance ? [z.band] : [])
  const avoidStatic = (p: Vec) => {
    for (const n of staticNpcs) {
      const dx = p.x - n.x, dz = p.z - n.z
      if (dx * dx + dz * dz < n.r2) return true
    }
    for (const sp of activeSpots) if (dist(p, sp.at) < personClearance) return true
    for (const z of activeZonas) if (dist(p, z.pos) < personClearance) return true
    for (const band of activeBands) if (distToPath(p, band) < personClearance) return true
    return false
  }
  const patrols = g.city.npcs.filter(n => Boolean(n.ronda)).map(n => {
    const cycle = [...n.ronda!.pontos, n.ronda!.pontos[0]]
    const clearance = clearanceOf(n)
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
    for (const q of cycle) {
      minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x)
      minZ = Math.min(minZ, q.z); maxZ = Math.max(maxZ, q.z)
    }
    return {
      id: n.id, cycle, clearance, clearance2: clearance * clearance, live: npcPos(g, n.id),
      minX: minX - clearance, maxX: maxX + clearance, minZ: minZ - clearance, maxZ: maxZ + clearance,
    }
  })
  type Patrol = typeof patrols[number]
  const hitsCycle = (n: Patrol, p: Vec) =>
    p.x >= n.minX && p.x <= n.maxX && p.z >= n.minZ && p.z <= n.maxZ
    && distToPath(p, n.cycle) < n.clearance
  const hitsLive = (n: Patrol, p: Vec) => {
    const dx = p.x - n.live.x, dz = p.z - n.live.z
    return dx * dx + dz * dz < n.clearance2
  }

  // 1. Tenta evitar moradores estáticos + todos os circuitos inteiros de ronda,
  //    anotando quais rondas de fato bloquearam algum ponto testado.
  const touched = new Set<string>()
  walkTo(g, dest, p => {
    if (avoidStatic(p)) return true
    let hit = false
    for (const n of patrols) if (hitsCycle(n, p)) { touched.add(n.id); hit = true }
    return hit
  })
  if (reachesDest()) return

  // 2. Se um circuito fechado cerca o destino/origem, relaxa apenas essa ronda
  //    para a posição viva atual, preservando o circuito inteiro das demais.
  //    Ronda nunca tocada pela exploração do passo 1 não pode destravar o destino.
  for (const cand of patrols) {
    if (!touched.has(cand.id)) continue
    walkTo(g, dest, p => avoidStatic(p) || patrols.some(n =>
      n.id === cand.id ? hitsLive(n, p) : hitsCycle(n, p)))
    if (reachesDest()) return
  }

  // 3. Recuo geral: evita moradores estáticos + posição viva de todas as rondas.
  walkTo(g, dest, p => avoidStatic(p) || patrols.some(n => hitsLive(n, p)))
  if (reachesDest()) return

  // 4. Último recuo: evita apenas moradores estáticos (ou rota livre).
  walkTo(g, dest, avoidStatic)
  if (!reachesDest()) walkTo(g, dest)
}

/** Uma única posição física para caminhada, confirmação, HUD, minimapa e gate. */
export function discoveryTargetPosition(target: DiscoveryTarget, map: MapData): Vec {
  return resolveMapAnchor(target.at, target.mapAnchor, map)
}

function validateSvgAttrValue(key: string, value: unknown): boolean {
  if (typeof value !== 'string' && typeof value !== 'number') return false
  if (typeof value === 'number') return Number.isFinite(value)
  const trimmed = value.trim()
  if (!trimmed) return false
  if (key === 'fill' || key === 'stroke') return SAFE_DISCOVERY_COLOR_RE.test(trimmed)
  if (key === 'stroke-linecap') return SAFE_LINECAP_SET.has(trimmed)
  if (key === 'stroke-linejoin') return SAFE_LINEJOIN_SET.has(trimmed)
  if (key === 'd') return SAFE_SVG_PATH_RE.test(trimmed)
  if (key === 'points') return SAFE_SVG_POINTS_RE.test(trimmed)
  return Number.isFinite(Number(trimmed))
}

function isValidLocalizedText(t: DiscoveryLocalizedText | undefined): boolean {
  return Boolean(t && typeof t.text === 'string' && t.text.trim() && typeof t.pt === 'string' && t.pt.trim())
}

function isValidLineList(lines: DiscoveryLocalizedText[] | undefined): boolean {
  return Array.isArray(lines) && lines.length > 0 && lines.every(isValidLocalizedText)
}

function levelsDistinct(values: readonly string[]): boolean {
  const norm = values.map(v => answerKey(v))
  return norm.every(Boolean) && new Set(norm).size === values.length
}

/**
 * Valida uma definição declarativa `DiscoveryDef`:
 * - >= 3 targets em posições fixas caminháveis (`!isBlocked`)
 * - >= 2 variantes cobrindo `correctTargetId` em posições distintas
 * - textos completos e distintos entre A1/A2/B1
 * - `producoes` não vazias por nível e sem cópia idêntica de títulos ou falas visíveis
 * - SVG restrito a tags e atributos permitidos
 * - regexes de `lexicon` válidas, idioma compatível com a cidade e itens presentes em `RpgCatalog`
 */
export function validateDiscoveryDef(
  def: DiscoveryDef,
  opts: { world?: WorldDef; rpg?: RpgCatalog } = {},
): { ok: boolean; errors: string[] } {
  const errors: string[] = []
  const req = (cond: boolean, msg: string) => { if (!cond) errors.push(msg) }

  req(Boolean(def.id?.trim()), 'id ausente')
  req(Boolean(def.title?.trim()), 'title ausente')
  req(Boolean(def.summary?.trim()), 'summary ausente')
  req(Boolean(def.lang?.trim()), 'lang ausente')

  // sourcePoint
  if (!def.sourcePoint) {
    errors.push('sourcePoint ausente')
  } else {
    const sp = def.sourcePoint
    req(Boolean(sp.cityId?.trim()), 'sourcePoint.cityId ausente')
    req(Boolean(sp.label?.trim()), 'sourcePoint.label ausente')
    if (sp.propKind !== undefined) {
      req(DISCOVERY_PROP_KINDS.includes(sp.propKind), `sourcePoint.propKind inválido: ${String(sp.propKind)}`)
    }
    req(Number.isFinite(sp.at?.x) && Number.isFinite(sp.at?.z), 'sourcePoint.at inválido')
    if (sp.mapAnchor) {
      req(
        typeof sp.mapAnchor.label === 'string' && Boolean(sp.mapAnchor.label.trim()) &&
        Number.isFinite(sp.mapAnchor.offset?.x) && Number.isFinite(sp.mapAnchor.offset?.z),
        'sourcePoint.mapAnchor inválido',
      )
    }
    if (opts.world && sp.cityId) {
      const city = opts.world.cities[sp.cityId]
      if (!city) {
        errors.push(`sourcePoint.cityId inexistente no mundo: ${sp.cityId}`)
      } else {
        if (def.lang?.trim()) {
          req(
            city.content.lang.trim().toLowerCase() === def.lang.trim().toLowerCase(),
            `idioma incompatível em ${sp.cityId}: esperado ${city.content.lang}, recebido ${def.lang}`,
          )
        }
        if (sp.mapAnchor) {
          req(
            city.map.labels.some(l => l.text === sp.mapAnchor!.label),
            `sourcePoint.mapAnchor: placa inexistente em ${sp.cityId}`,
          )
        }
        if (Number.isFinite(sp.at?.x) && Number.isFinite(sp.at?.z)) {
          const resolvedAt = discoveryPointPosition(sp, city.content, city.map)
          if (isBlocked(city.map, resolvedAt) ||
              (sp.mapAnchor && isBlocked(city.map, resolveMapAnchor(sp.at, sp.mapAnchor, city.map)))) {
            errors.push(`sourcePoint não é caminhável em ${sp.cityId} (${resolvedAt.x}, ${resolvedAt.z})`)
          }
          req(
            city.content.npcs.every(n => dist(resolvedAt, n.at) > TALK_RADIUS + 0.6),
            'sourcePoint interfere no raio de conversa de NPC',
          )
        }
      }
    }
  }

  if (opts.world && def.targetCityId) {
    req(Boolean(opts.world.cities[def.targetCityId]), `targetCityId inexistente no mundo: ${def.targetCityId}`)
  }

  // targets (>= 3)
  const targetIds = new Set<string>()
  const targetIndexById = new Map<string, number>()
  if (!Array.isArray(def.targets) || def.targets.length < 3) {
    errors.push('targets deve conter pelo menos 3 destinos plausíveis em posições fixas')
  } else {
    for (const [idx, target] of def.targets.entries()) {
      req(Boolean(target.id?.trim()), `targets[${idx}].id ausente`)
      if (target.id?.trim()) {
        if (targetIds.has(target.id)) errors.push(`targets[${idx}].id duplicado: ${target.id}`)
        targetIds.add(target.id)
        targetIndexById.set(target.id, idx)
      }
      req(Boolean(target.title?.trim()), `targets[${idx}].title ausente`)
      req(Boolean(target.featureLabel?.trim()), `targets[${idx}].featureLabel ausente`)
      req(Number.isFinite(target.at?.x) && Number.isFinite(target.at?.z), `targets[${idx}].at inválido`)
      if (target.mapAnchor) {
        req(typeof target.mapAnchor.label === 'string' && Boolean(target.mapAnchor.label.trim()) && Number.isFinite(target.mapAnchor.offset?.x) &&
          Number.isFinite(target.mapAnchor.offset?.z), `targets[${idx}].mapAnchor inválido`)
      }
      req(isValidLocalizedText(target.caption), `targets[${idx}].caption incompleta`)
      req(isValidLocalizedText(target.description), `targets[${idx}].description incompleta`)

      // Posição caminhável e não sobreposta a outro target na mesma cidade
      const tCityId = targetCityOf(def, target)
      const map = opts.world?.cities[tCityId]?.map
      for (let j = 0; j < idx; j++) {
        const prev = def.targets[j]
        if (
          targetCityOf(def, prev) === tCityId &&
          Number.isFinite(prev.at?.x) && Number.isFinite(prev.at?.z) &&
          Number.isFinite(target.at?.x) && Number.isFinite(target.at?.z) &&
          sameCoords(map ? discoveryTargetPosition(prev, map) : prev.at, map ? discoveryTargetPosition(target, map) : target.at)
        ) {
          errors.push(`targets[${idx}] sobrepõe posição fixa de targets[${j}] em ${tCityId}`)
        }
      }
      if (opts.world && tCityId) {
        const city = opts.world.cities[tCityId]
        if (!city) {
          errors.push(`targets[${idx}].cityId inexistente no mundo: ${tCityId}`)
        } else if (Number.isFinite(target.at?.x) && Number.isFinite(target.at?.z)) {
          if (target.mapAnchor) req(city.map.labels.some(l => l.text === target.mapAnchor!.label),
            `targets[${idx}].mapAnchor: placa inexistente em ${tCityId}`)
          const at = discoveryTargetPosition(target, city.map)
          if (isBlocked(city.map, at)) {
            errors.push(`targets[${idx}] (${target.id}) não é caminhável em ${tCityId} (${at.x}, ${at.z})`)
          }
        }
      }

      // SVG whitelist (tags + atributos + valores)
      const art = target.artwork
      if (!art) {
        errors.push(`targets[${idx}].artwork ausente`)
      } else {
        req(Boolean(art.viewBox?.trim() && SAFE_DISCOVERY_VIEWBOX_RE.test(art.viewBox)), `targets[${idx}].artwork.viewBox inválido`)
        req(Boolean(art.alt?.trim()), `targets[${idx}].artwork.alt ausente`)
        if (art.background !== undefined) {
          req(SAFE_DISCOVERY_COLOR_RE.test(art.background), `targets[${idx}].artwork.background inválido: ${art.background}`)
        }
        req(Array.isArray(art.layers) && art.layers.length > 0, `targets[${idx}].artwork.layers vazio`)
        for (const [li, layer] of (art.layers ?? []).entries()) {
          req(
            ALLOWED_DISCOVERY_ARTWORK_KINDS.includes(layer.kind),
            `targets[${idx}].artwork.layers[${li}].kind não permitido: ${String(layer.kind)}`,
          )
          if (!layer.attrs || typeof layer.attrs !== 'object' || Array.isArray(layer.attrs)) {
            errors.push(`targets[${idx}].artwork.layers[${li}].attrs inválido`)
          } else {
            for (const [k, v] of Object.entries(layer.attrs)) {
              if (!SAFE_SVG_ATTR_SET.has(k)) {
                errors.push(`targets[${idx}].artwork.layers[${li}] atributo SVG não permitido: ${k}`)
              } else if (!validateSvgAttrValue(k, v)) {
                errors.push(`targets[${idx}].artwork.layers[${li}] valor SVG inválido em ${k}: ${String(v)}`)
              }
            }
          }
        }
      }

      // inspect e arrivalScene completos e distintos em A1/A2/B1
      const inspectTexts: string[] = []
      const arrivalTexts: string[] = []
      for (const lv of LEVELS) {
        const ins = target.inspect?.[lv]
        req(isValidLocalizedText(ins), `targets[${idx}].inspect.${lv} incompleto`)
        if (ins?.text) inspectTexts.push(ins.text)

        const arr = target.arrivalScene?.[lv]
        req(Boolean(arr?.speaker?.trim() && isValidLineList(arr?.lines)), `targets[${idx}].arrivalScene.${lv} incompleto`)
        if (arr?.lines?.length) arrivalTexts.push(arr.lines.map(l => l.text).join(' '))
      }
      if (inspectTexts.length === LEVELS.length && !levelsDistinct(inspectTexts)) {
        errors.push(`targets[${idx}].inspect deve ter textos distintos entre A1, A2 e B1`)
      }
      if (arrivalTexts.length === LEVELS.length && !levelsDistinct(arrivalTexts)) {
        errors.push(`targets[${idx}].arrivalScene deve ter textos distintos entre A1, A2 e B1`)
      }
    }
  }

  // variants (>= 2, cobrindo posições distintas)
  const variantIds = new Set<string>()
  const coveredPositions = new Set<number>()
  if (!Array.isArray(def.variants) || def.variants.length < 2) {
    errors.push('variants deve conter pelo menos 2 variantes contrastantes')
  } else {
    for (const [idx, v] of def.variants.entries()) {
      req(Boolean(v.id?.trim()), `variants[${idx}].id ausente`)
      if (v.id?.trim()) {
        if (variantIds.has(v.id)) errors.push(`variants[${idx}].id duplicado: ${v.id}`)
        variantIds.add(v.id)
      }
      req(Boolean(v.summary?.trim()), `variants[${idx}].summary ausente`)
      const targetPos = targetIndexById.get(v.correctTargetId)
      if (targetPos === undefined) {
        errors.push(`variants[${idx}].correctTargetId não pertence a targets: ${v.correctTargetId}`)
      } else {
        coveredPositions.add(targetPos)
      }

      const sourceTexts: string[] = []
      const hintTexts: string[] = []
      const wrongTexts: string[] = []
      const rightTexts: string[] = []
      const confirmFirstTexts: string[] = []
      const confirmRecTexts: string[] = []

      for (const lv of LEVELS) {
        const src = v.source?.[lv]
        req(
          Boolean(src?.speaker?.trim() && src?.heading?.trim() && isValidLineList(src?.lines)),
          `variants[${idx}].source.${lv} incompleto`,
        )
        if (src?.lines?.length) sourceTexts.push(src.lines.map(l => l.text).join(' '))

        const hint = v.hint?.[lv]
        req(isValidLocalizedText(hint), `variants[${idx}].hint.${lv} incompleto`)
        if (hint?.text) hintTexts.push(hint.text)

        const wf = v.wrongFeedback?.[lv]
        req(isValidLocalizedText(wf), `variants[${idx}].wrongFeedback.${lv} incompleto`)
        if (wf?.text) wrongTexts.push(wf.text)

        const rf = v.rightFeedback?.[lv]
        req(isValidLocalizedText(rf), `variants[${idx}].rightFeedback.${lv} incompleto`)
        if (rf?.text) rightTexts.push(rf.text)

        const ac = v.arrivalConfirm?.[lv]
        req(
          Boolean(ac?.speaker?.trim() && isValidLineList(ac?.firstTry) && isValidLineList(ac?.afterRecovery)),
          `variants[${idx}].arrivalConfirm.${lv} incompleto`,
        )
        if (ac?.firstTry?.length) confirmFirstTexts.push(ac.firstTry.map(l => l.text).join(' '))
        if (ac?.afterRecovery?.length) confirmRecTexts.push(ac.afterRecovery.map(l => l.text).join(' '))

        // producoes por nível: não vazias e não copiadas de título nem de textos visíveis da fonte
        const prods = v.producoes?.[lv]
        if (!Array.isArray(prods) || prods.length === 0) {
          errors.push(`variants[${idx}].producoes.${lv} deve conter pelo menos 1 produção autoral`)
        } else {
          const forbiddenVisibleKeys = collectVisibleKeysForValidation(def, v, lv)
          for (const [pi, p] of prods.entries()) {
            const pk = typeof p === 'string' ? answerKey(p) : ''
            if (!pk) {
              errors.push(`variants[${idx}].producoes.${lv}[${pi}] vazia`)
              continue
            }
            if (forbiddenVisibleKeys.some(vk => containsPhrase(vk, pk))) {
              errors.push(`variants[${idx}].producoes.${lv}[${pi}] copia título ou fala visível da cena: "${p}"`)
            }
          }
        }
      }

      if (sourceTexts.length === LEVELS.length && !levelsDistinct(sourceTexts)) {
        errors.push(`variants[${idx}].source deve ter textos distintos entre A1, A2 e B1`)
      }
      if (hintTexts.length === LEVELS.length && !levelsDistinct(hintTexts)) {
        errors.push(`variants[${idx}].hint deve ter textos distintos entre A1, A2 e B1`)
      }
      if (wrongTexts.length === LEVELS.length && !levelsDistinct(wrongTexts)) {
        errors.push(`variants[${idx}].wrongFeedback deve ter textos distintos entre A1, A2 e B1`)
      }
      if (rightTexts.length === LEVELS.length && !levelsDistinct(rightTexts)) {
        errors.push(`variants[${idx}].rightFeedback deve ter textos distintos entre A1, A2 e B1`)
      }
      if (confirmFirstTexts.length === LEVELS.length && !levelsDistinct(confirmFirstTexts)) {
        errors.push(`variants[${idx}].arrivalConfirm.firstTry deve ter textos distintos entre A1, A2 e B1`)
      }
      if (confirmRecTexts.length === LEVELS.length && !levelsDistinct(confirmRecTexts)) {
        errors.push(`variants[${idx}].arrivalConfirm.afterRecovery deve ter textos distintos entre A1, A2 e B1`)
      }

      if (v.wrongTargetFeedback) {
        for (const [tid, byLevel] of Object.entries(v.wrongTargetFeedback)) {
          req(targetIds.has(tid), `variants[${idx}].wrongTargetFeedback referencia destino inexistente: ${tid}`)
          for (const lv of LEVELS) {
            req(isValidLocalizedText(byLevel?.[lv]), `variants[${idx}].wrongTargetFeedback.${tid}.${lv} incompleto`)
          }
        }
      }
    }

    req(
      coveredPositions.size >= 2,
      'variants deve cobrir correctTargetId em pelo menos 2 posições distintas de targets (anti-1º-botão)',
    )
  }

  // actions
  if (!def.actions) {
    errors.push('actions ausente')
  } else {
    for (const lv of LEVELS) {
      req(isValidLocalizedText(def.actions.inspectTargetPrompt?.[lv]), `actions.inspectTargetPrompt.${lv} incompleto`)
    }
    req(Boolean(def.actions.hintLabel?.trim()), 'actions.hintLabel ausente')
    req(Boolean(def.actions.chooseLabel?.trim()), 'actions.chooseLabel ausente')
    req(Boolean(def.actions.retryHint?.trim()), 'actions.retryHint ausente')
  }

  // lexicon
  if (def.lexicon) {
    for (const [lang, words] of Object.entries(def.lexicon)) {
      for (const w of words) {
        req(Boolean(w.de?.trim() && w.pt?.trim() && w.re?.trim()), `lexicon.${lang} tem entrada incompleta`)
        if (w.re?.trim()) {
          try { new RegExp(w.re, 'iu') } catch { errors.push(`lexicon.${lang} regex inválida: ${w.re}`) }
        }
      }
    }
  }

  // travelPrompts
  for (const [ti, tp] of (def.travelPrompts ?? []).entries()) {
    req(Boolean(tp.fromCity?.trim() && tp.toCity?.trim()), `travelPrompts[${ti}] sem cidades`)
    req(Boolean(tp.title?.trim() && tp.summary?.trim()), `travelPrompts[${ti}] sem título ou resumo`)
    req(
      tp.when === 'to-source' || tp.when === 'to-destination' || tp.when === 'after-complete',
      `travelPrompts[${ti}].when inválido: ${String(tp.when)}`,
    )
    if (opts.world) {
      if (tp.fromCity) req(Boolean(opts.world.cities[tp.fromCity]), `travelPrompts[${ti}].fromCity inexistente: ${tp.fromCity}`)
      if (tp.toCity) req(Boolean(opts.world.cities[tp.toCity]), `travelPrompts[${ti}].toCity inexistente: ${tp.toCity}`)
    }
  }

  // RpgCatalog items
  if (opts.rpg) {
    const itemIds = new Set(opts.rpg.items.map(i => i.id))
    for (const [name, eff] of [
      ['discoverReward', def.discoverReward],
      ['arrivalReward', def.arrivalReward],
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

function collectVisibleKeysForValidation(def: DiscoveryDef, variant: DiscoveryVariant, level: Level): string[] {
  const texts: string[] = []
  for (const t of def.targets ?? []) {
    if (t.title) texts.push(t.title)
    if (t.subtitle) texts.push(t.subtitle)
    if (t.caption?.text) texts.push(t.caption.text)
    if (t.description?.text) texts.push(t.description.text)
    if (t.inspect?.[level]?.text) texts.push(t.inspect[level].text)
  }
  const src = variant.source?.[level]
  if (src?.heading) texts.push(src.heading)
  for (const l of src?.lines ?? []) {
    if (l?.text) texts.push(l.text)
  }
  if (variant.hint?.[level]?.text) texts.push(variant.hint[level].text)
  return texts.map(answerKey).filter(Boolean)
}

function collectVisibleKeysAtRuntime(
  def: DiscoveryDef,
  variant: DiscoveryVariant,
  prog: DiscoveryProgress,
  level: Level,
): string[] {
  const texts: string[] = []
  for (const t of def.targets) {
    texts.push(t.title)
    if (t.subtitle) texts.push(t.subtitle)
    texts.push(t.caption.text)
    texts.push(t.inspect[level].text)
    texts.push(t.description.text)
  }
  const src = variant.source[level]
  texts.push(src.heading)
  for (const l of src.lines) texts.push(l.text)
  if (prog.hintUsed) texts.push(variant.hint[level].text)
  if (prog.wrongAttempts > 0) {
    texts.push(variant.wrongFeedback[level].text)
    if (prog.lastWrongTargetId) {
      const specific = variant.wrongTargetFeedback?.[prog.lastWrongTargetId]?.[level]
      if (specific) texts.push(specific.text)
    }
  }
  return texts.map(answerKey).filter(Boolean)
}

function targetAsPoint(def: DiscoveryDef, target: DiscoveryTarget): DiscoveryPoint {
  return {
    cityId: targetCityOf(def, target),
    at: { ...target.at },
    ...(target.mapAnchor ? { mapAnchor: { label: target.mapAnchor.label, offset: { ...target.mapAnchor.offset } } } : {}),
    label: target.title,
    actionLabel: target.arrivalLabel ?? def.actions.arrivalActionLabel ?? `Confirmar chegada: ${target.title}`,
  }
}

/** Determina qual modo de painel abrir ao interagir com a fonte ou com um marco da descoberta. */
export function resolveDiscoveryViewMode(
  def: DiscoveryDef,
  progress: DiscoveryProgress | undefined,
  point?: DiscoveryPoint | DiscoveryTarget | { cityId?: string; at: Vec; id?: string },
): DiscoveryViewMode {
  const stage: DiscoveryStage = progress?.stage ?? 'nao-iniciada'
  if (stage === 'concluida') return 'done'

  let isTarget = false
  if (point) {
    if ('id' in point && typeof point.id === 'string' && def.targets.some(t => t.id === point.id)) {
      isTarget = true
    } else {
      const ptCity = point.cityId ?? def.sourcePoint.cityId
      const matchesSource = ptCity === def.sourcePoint.cityId && sameCoords(point.at, def.sourcePoint.at)
      if (!matchesSource) {
        isTarget = def.targets.some(t => targetCityOf(def, t) === ptCity && sameCoords(point.at, t.at))
      }
    }
  }

  if (isTarget) {
    return stage === 'destino-descoberto' ? 'arrival' : 'need-source'
  }
  return stage === 'destino-descoberto' ? 'discovered-wait-arrival' : 'source'
}

/** Devolve o destino físico descoberto enquanto a chegada ainda está pendente (sem spoilers antes). */
export function activeDiscoveryDestination(
  def: DiscoveryDef,
  progress: DiscoveryProgress | undefined,
): { target: DiscoveryTarget; cityId: string } | null {
  if (progress?.stage !== 'destino-descoberto') return null
  const targetId = progress.chosenTargetId ?? getActiveDiscoveryVariant(def, progress).correctTargetId
  const target = def.targets.find(t => t.id === targetId)
  if (!target) return null
  return { target, cityId: targetCityOf(def, target) }
}

/** Devolve o ponto mais relevante da descoberta na cidade atual (fonte ou destino descoberto). */
export function activeDiscoveryPointInCity(
  def: DiscoveryDef,
  progress: DiscoveryProgress | undefined,
  cityId: string,
): { point: DiscoveryPoint; mode: DiscoveryViewMode; target?: DiscoveryTarget } | null {
  const stage: DiscoveryStage = progress?.stage ?? 'nao-iniciada'
  if (stage === 'destino-descoberto') {
    const dest = activeDiscoveryDestination(def, progress)
    if (dest && dest.cityId === cityId) {
      return { point: targetAsPoint(def, dest.target), mode: 'arrival', target: dest.target }
    }
    if (def.sourcePoint.cityId === cityId) {
      return { point: def.sourcePoint, mode: 'discovered-wait-arrival' }
    }
    return null
  }
  if (def.sourcePoint.cityId === cityId) {
    return { point: def.sourcePoint, mode: stage === 'concluida' ? 'done' : 'source' }
  }
  return null
}

function actionLabelForSourceMode(def: DiscoveryDef, mode: DiscoveryViewMode): string {
  if (mode === 'done') return `Ver descoberta: ${def.title}`
  if (mode === 'discovered-wait-arrival') return def.sourcePoint.actionLabel ?? `Rever pista: ${def.title}`
  return def.sourcePoint.actionLabel ?? `Consultar: ${def.sourcePoint.label}`
}

/** Localiza o ponto de fonte de descoberta mais próximo do jogador na cidade atual. */
export function nearbyDiscoveryPoint(
  g: Game,
  discoveries: readonly DiscoveryDef[],
  radius = TALK_RADIUS,
): NearbyDiscoveryPointMatch | null {
  let best: NearbyDiscoveryPointMatch | null = null
  for (const def of discoveries) {
    if (def.sourcePoint.cityId !== g.city.id) continue
    const pos = discoveryPointPosition(def.sourcePoint, g.city, g.map)
    const d = dist(g.state.player, pos)
    if (d <= radius && (!best || d < best.distance)) {
      const prog = g.state.discoveries[def.id]
      const mode = resolveDiscoveryViewMode(def, prog, def.sourcePoint)
      best = {
        discovery: def,
        point: def.sourcePoint,
        mode,
        actionLabel: actionLabelForSourceMode(def, mode),
        distance: d,
      }
    }
  }
  return best
}

/** Localiza um marco/destino próximo quando existe uma descoberta aguardando chegada presencial. */
export function nearbyDiscoveryArrival(
  g: Game,
  discoveries: readonly DiscoveryDef[],
  radius = TALK_RADIUS,
): NearbyDiscoveryArrivalMatch | null {
  let best: NearbyDiscoveryArrivalMatch | null = null
  for (const def of discoveries) {
    const prog = g.state.discoveries[def.id]
    if (!prog || prog.stage !== 'destino-descoberto') continue
    const expectedId = prog.chosenTargetId ?? getActiveDiscoveryVariant(def, prog).correctTargetId
    for (const target of def.targets) {
      if (targetCityOf(def, target) !== g.city.id) continue
      const d = dist(g.state.player, discoveryTargetPosition(target, g.map))
      if (d <= radius && (!best || d < best.distance)) {
        best = {
          discovery: def,
          target,
          isExpectedDestination: target.id === expectedId,
          actionLabel: target.arrivalLabel ?? def.actions.arrivalActionLabel ?? `Confirmar chegada: ${target.title}`,
          distance: d,
        }
      }
    }
  }
  return best
}

/** Pistas narrativas ativas de viagem entre cidades para destacar no painel da estação. */
export function activeDiscoveryTravelPrompts(
  discoveries: readonly DiscoveryDef[],
  progressMap: Record<string, DiscoveryProgress>,
  fromCity: string,
): Array<DiscoveryTravelPrompt & { discoveryId: string; discoveryTitle: string }> {
  const out: Array<DiscoveryTravelPrompt & { discoveryId: string; discoveryTitle: string }> = []
  for (const def of discoveries) {
    const prog = progressMap[def.id]
    const stage: DiscoveryStage = prog?.stage ?? 'nao-iniciada'
    for (const prompt of def.travelPrompts ?? []) {
      if (prompt.fromCity !== fromCity) continue
      if (prompt.when === 'to-source' && (stage === 'nao-iniciada' || stage === 'fonte-aberta')) {
        out.push({ ...prompt, discoveryId: def.id, discoveryTitle: def.title })
      } else if (prompt.when === 'to-destination' && stage === 'destino-descoberto') {
        out.push({ ...prompt, discoveryId: def.id, discoveryTitle: def.title })
      } else if (prompt.when === 'after-complete' && (stage === 'concluida' || Boolean(prog?.completedVariants.length))) {
        out.push({ ...prompt, discoveryId: def.id, discoveryTitle: def.title })
      }
    }
  }
  return out
}

/**
 * Abre (ou reabre) uma descoberta de informação.
 * Fixa deterministicamente a variante ao iniciar; reabrir nunca troca `variantId`.
 * Abrir em A1 registra assistência automática (`glosa`, `seta`) imediatamente,
 * impedindo fechar e trocar para B1 para forjar demonstração autônoma.
 */
export function openDiscovery(
  g: Game,
  def: DiscoveryDef,
  opts: { variantId?: string; seed?: number } = {},
): OpenDiscoveryResult {
  const now = clock(g)
  const existing = g.state.discoveries[def.id]

  if (existing && existing.stage !== 'nao-iniciada') {
    const variant = getActiveDiscoveryVariant(def, existing)
    if (existing.stage === 'fonte-aberta') {
      recordDiscoveryTextPresented(g, def)
    }
    return {
      progress: existing,
      variant,
      newlyStarted: false,
      source: variant.source[g.state.level],
    }
  }

  let chosenVariant: DiscoveryVariant | undefined
  if (existing?.variantId) chosenVariant = def.variants.find(v => v.id === existing.variantId)
  if (!chosenVariant && opts.variantId) chosenVariant = def.variants.find(v => v.id === opts.variantId)
  if (!chosenVariant) {
    const idx = Number.isFinite(opts.seed) ? Math.abs(Math.floor(opts.seed!)) % def.variants.length : 0
    chosenVariant = def.variants[idx]
  }

  const prog: DiscoveryProgress = existing
    ? {
        ...existing,
        variantId: chosenVariant.id,
        stage: 'fonte-aberta',
        updatedAt: now,
      }
    : {
        ...defaultProgress(def, chosenVariant.id, now),
        stage: 'fonte-aberta',
      }

  if (isAlwaysGloss(g)) {
    addUnique(prog.assists, 'glosa')
    addUnique(prog.assists, 'seta')
    prog.writtenSeen = true
    delete prog.audioVerified
  }

  g.state.discoveries[def.id] = prog
  g.state.memoryRevision++

  return {
    progress: prog,
    variant: chosenVariant,
    newlyStarted: true,
    source: chosenVariant.source[g.state.level],
  }
}

/** Registra assistência explícita durante a descoberta ativa (`fonte-aberta`). */
export function recordDiscoveryAssist(g: Game, def: DiscoveryDef, assist: Assist): boolean {
  if (assist === 'nenhuma') return false
  const prog = g.state.discoveries[def.id]
  if (!prog || prog.stage !== 'fonte-aberta') return false
  addUnique(prog.assists, assist)
  if (assist === 'glosa') g.state.stats.glossUsed++
  if (assist === 'repetir' || assist === 'devagar') g.state.stats.helpers++
  if (assist === 'glosa' || assist === 'painel') {
    delete prog.audioVerified
  }
  prog.updatedAt = clock(g)
  g.state.memoryRevision++
  return true
}

/** Revela tradução/glosa na descoberta, registrando assistência `glosa` e invalidando somente-áudio. */
export function revealDiscoveryGloss(g: Game, def: DiscoveryDef): boolean {
  return recordDiscoveryAssist(g, def, 'glosa')
}

/** Registra que texto escrito foi apresentado na cena (invalida modo somente-áudio e fixa apoio de A1). */
export function recordDiscoveryTextPresented(g: Game, def: DiscoveryDef): boolean {
  const prog = g.state.discoveries[def.id]
  if (!prog || prog.stage !== 'fonte-aberta') return false
  const beforeAssists = prog.assists.length
  const hadAudio = Boolean(prog.audioVerified)
  const wasWritten = prog.writtenSeen === true
  prog.writtenSeen = true
  delete prog.audioVerified
  if (isAlwaysGloss(g)) {
    addUnique(prog.assists, 'glosa')
    addUnique(prog.assists, 'seta')
  }
  if (!wasWritten || hadAudio || prog.assists.length !== beforeAssists) {
    prog.updatedAt = clock(g)
    g.state.memoryRevision++
    return true
  }
  return false
}

/** Examina/lê a fonte de informação (necessário para leitura autônoma sem palpite cego). */
export function inspectDiscoverySource(
  g: Game,
  def: DiscoveryDef,
  opts: { revealGloss?: boolean } = {},
): InspectDiscoverySourceResult {
  const prog = g.state.discoveries[def.id] ?? openDiscovery(g, def).progress
  const variant = getActiveDiscoveryVariant(def, prog)
  const level = g.state.level
  if (prog.stage === 'nao-iniciada') {
    return { ok: false, progress: prog, variant, source: variant.source[level], assisted: false }
  }
  if (prog.stage === 'fonte-aberta') {
    prog.inspectedSource = true
    recordDiscoveryTextPresented(g, def)
    if (opts.revealGloss) revealDiscoveryGloss(g, def)
    prog.updatedAt = clock(g)
    g.state.memoryRevision++
  }
  const assisted = Boolean(opts.revealGloss || isAlwaysGloss(g) || prog.assists.length > 0)
  return {
    ok: true,
    progress: prog,
    variant,
    source: variant.source[level],
    assisted,
  }
}

/** Inspeciona um dos destinos fixos (A1: desenho+legenda, A2: legenda, B1: descrição textual). */
export function inspectDiscoveryTarget(
  g: Game,
  def: DiscoveryDef,
  targetId: string,
  opts: { revealGloss?: boolean } = {},
): InspectDiscoveryTargetResult {
  const prog = g.state.discoveries[def.id] ?? defaultProgress(def, def.variants[0].id, clock(g))
  const target = def.targets.find(t => t.id === targetId)
  const level = g.state.level
  if (!target || prog.stage !== 'fonte-aberta') {
    return {
      ok: false,
      progress: prog,
      showArtwork: level === 'A1',
      showCaption: level === 'A1' || level === 'A2',
      showDescription: level === 'B1',
    }
  }
  recordDiscoveryTextPresented(g, def)
  addUnique(prog.inspectedTargets, target.id)
  if (opts.revealGloss) revealDiscoveryGloss(g, def)
  prog.updatedAt = clock(g)
  g.state.memoryRevision++
  return {
    ok: true,
    progress: prog,
    target,
    inspectLine: target.inspect[level],
    showArtwork: level === 'A1',
    showCaption: level === 'A1' || level === 'A2',
    showDescription: level === 'B1',
  }
}

/** Pede ajuda graduada na descoberta (marca `hintUsed`, assistência `seta` e invalida somente-áudio). */
export function requestDiscoveryHint(
  g: Game,
  def: DiscoveryDef,
  opts: { revealGloss?: boolean } = {},
): RequestDiscoveryHintResult {
  const prog = g.state.discoveries[def.id]
  const level = g.state.level
  if (!prog || prog.stage === 'nao-iniciada') {
    const fallback = prog ?? defaultProgress(def, def.variants[0].id, clock(g))
    return { ok: false, progress: fallback, variant: getActiveDiscoveryVariant(def, fallback), assisted: false }
  }
  const variant = getActiveDiscoveryVariant(def, prog)
  if (prog.stage === 'fonte-aberta') {
    prog.hintUsed = true
    g.state.stats.helpers++
    addUnique(prog.assists, 'seta')
    recordDiscoveryTextPresented(g, def)
    if (opts.revealGloss) revealDiscoveryGloss(g, def)
    prog.updatedAt = clock(g)
    g.state.memoryRevision++
  }
  return {
    ok: true,
    progress: prog,
    variant,
    hint: variant.hint[level],
    assisted: prog.hintUsed,
  }
}

function relevantSourceAudioIds(def: DiscoveryDef, prog: DiscoveryProgress, level: Level): string[] {
  const variant = getActiveDiscoveryVariant(def, prog)
  return variant.source[level].lines.flatMap(l => (l.audioClipId ? [l.audioClipId] : []))
}

function verifiedDiscoveryAudio(
  g: Game,
  def: DiscoveryDef,
  prog: DiscoveryProgress,
  audio?: DiscoveryAudioContext,
): boolean {
  const id = prog.audioVerified
  return Boolean(
    id &&
      !prog.writtenSeen &&
      !prog.hintUsed &&
      !isAlwaysGloss(g) &&
      !prog.assists.includes('glosa') &&
      !prog.assists.includes('painel') &&
      audio?.muted === false &&
      audio.audioOnly === true &&
      audio.availableAudioIds?.has(id) &&
      relevantSourceAudioIds(def, prog, g.state.level).includes(id),
  )
}

/**
 * Registra reprodução de áudio pré-gravado da fonte.
 * Só autoriza `escuta` quando `!muted && audioOnly === true && !writtenSeen`,
 * o clipe existe em `availableAudioIds`, está declarado nas falas da fonte do nível/variante atual,
 * e não há `glosa` nem `painel` (nem A1).
 */
export function recordDiscoveryAudioPlayed(
  g: Game,
  def: DiscoveryDef,
  clipIdPlayed: string,
  audio: DiscoveryAudioContext,
): boolean {
  const prog = g.state.discoveries[def.id]
  if (!prog || prog.stage !== 'fonte-aberta') return false
  if (audio.muted || audio.audioOnly !== true || prog.writtenSeen || prog.hintUsed) return false
  if (!clipIdPlayed || !audio.availableAudioIds?.has(clipIdPlayed)) return false
  if (!relevantSourceAudioIds(def, prog, g.state.level).includes(clipIdPlayed)) return false
  if (isAlwaysGloss(g)) return false
  if (prog.assists.includes('glosa') || prog.assists.includes('painel')) return false
  prog.audioVerified = clipIdPlayed
  prog.updatedAt = clock(g)
  g.state.memoryRevision++
  return true
}

/** Consulta palavra tocável na descoberta usando o `VocabStore` único (conta apenas exposição em `vocabulario`). */
export function consultDiscoveryWord(
  g: Game,
  def: DiscoveryDef,
  word: Word,
  context: string,
  glossRevealed = g.city.tuning[g.state.level].gloss !== 'ajuda',
  retrospectivo = false,
): VocabEntry {
  const now = clock(g)
  const normLang = def.lang.trim().toLowerCase()
  const entry = saveWord(g.state.vocab, {
    lang: normLang,
    termo: word.de,
    pt: word.pt,
    contexto: context,
    fonte: 'desafio',
    now,
    saved: false,
    heard: false,
  })
  review(g.state.vocab, entry.key, 'reconheceu-assistido', { now })
  const assists: Assist[] = ['painel']
  if (glossRevealed) assists.push('glosa')
  if (!retrospectivo) {
    for (const a of assists) recordDiscoveryAssist(g, def, a)
  }
  applyEvidenceToGame(g, {
    challengeId: discoveryChallengeId(def),
    lang: normLang,
    skill: 'vocabulario',
    ok: true,
    firstTry: true,
    assists,
    t: now,
    producaoPropria: false,
    detalhe: `Consultou ${entry.termo} na descoberta.`,
  })
  return entry
}

/** Salva explicitamente uma palavra da descoberta no `VocabStore` único com deduplicação por idioma/artigo/caixa. */
export function saveDiscoveryWord(
  g: Game,
  def: DiscoveryDef,
  word: Word,
  context: string,
): { entry: VocabEntry; duplicate: boolean } {
  const now = clock(g)
  const normLang = def.lang.trim().toLowerCase()
  const key = vocabKey(normLang, word.de)
  const duplicate = Boolean(g.state.vocab.entries[key]?.saved)
  const entry = saveWord(g.state.vocab, {
    lang: normLang,
    termo: word.de,
    pt: word.pt,
    contexto: context,
    fonte: 'desafio',
    now,
    saved: true,
    heard: false,
  })
  const cid = discoveryChallengeId(def)
  const keys = g.state.savedByChallenge[cid] ??= []
  if (!keys.includes(entry.key)) keys.push(entry.key)
  g.state.memoryRevision++
  return { entry, duplicate }
}

/**
 * Valida a escolha entre os destinos fixos da descoberta.
 * - Erro nunca trava: registra `wrongAttempts`, `firstTry = false`, evidência `ok: false` (exposição 0.3)
 *   e devolve feedback concreto recuperável.
 * - Acerto exige exame da fonte (ou áudio verificado) para demonstração autônoma (palpite cego vira `escolha-guiada`),
 *   separa rigorosamente `leitura` vs `escuta`, avança para `'destino-descoberto'` e aplica `discoverReward` 1x.
 */
export function submitDiscoveryChoice(
  g: Game,
  def: DiscoveryDef,
  targetId: string,
  opts: { audio?: DiscoveryAudioContext } = {},
): SubmitDiscoveryChoiceResult {
  const prog = g.state.discoveries[def.id]
  if (!prog || prog.stage === 'nao-iniciada') {
    const fallback = prog ?? defaultProgress(def, def.variants[0].id, clock(g))
    return {
      ok: false,
      stage: fallback.stage,
      progress: fallback,
      variant: getActiveDiscoveryVariant(def, fallback),
      canRetry: false,
      recovered: false,
      rewardGranted: false,
      evidences: [],
    }
  }

  const variant = getActiveDiscoveryVariant(def, prog)
  const level = g.state.level
  const chosenTarget = def.targets.find(t => t.id === targetId)

  if (prog.stage === 'destino-descoberto' || prog.stage === 'concluida') {
    const resolved = def.targets.find(t => t.id === prog.chosenTargetId) ?? chosenTarget
    return {
      ok: true,
      stage: prog.stage,
      progress: prog,
      variant,
      chosenTarget: resolved,
      feedback: variant.rightFeedback[level],
      canRetry: false,
      recovered: !prog.resolvedFirstTry,
      rewardGranted: false,
      alreadyResolved: true,
      evidences: [],
    }
  }

  if (!chosenTarget) {
    return {
      ok: false,
      stage: prog.stage,
      progress: prog,
      variant,
      canRetry: true,
      recovered: false,
      rewardGranted: false,
      evidences: [],
    }
  }

  const now = clock(g)
  const a1 = isAlwaysGloss(g)
  const muted = opts.audio?.muted ?? true
  const challengeId = discoveryChallengeId(def)
  const normLang = def.lang.trim().toLowerCase()

  if (a1) {
    addUnique(prog.assists, 'glosa')
    addUnique(prog.assists, 'seta')
    delete prog.audioVerified
  }

  const hasVerifiedAudio = verifiedDiscoveryAudio(g, def, prog, opts.audio)

  if (chosenTarget.id !== variant.correctTargetId) {
    const wasFirstAttempt = prog.wrongAttempts === 0
    prog.wrongAttempts++
    prog.firstTry = false
    prog.lastWrongTargetId = chosenTarget.id
    prog.updatedAt = now
    g.state.stats.mistakes++

    const assists = prog.assists.filter((a): a is Exclude<Assist, 'nenhuma'> => a !== 'nenhuma')
    const canListening = !muted && hasVerifiedAudio && !a1 && !assists.includes('glosa') && !assists.includes('painel')
    const wrongEv: Evidence = {
      challengeId,
      lang: normLang,
      skill: canListening ? 'escuta' : 'leitura',
      modalidade: canListening ? 'escuta-identificar' : 'leitura-identificar',
      ok: false,
      firstTry: wasFirstAttempt,
      assists: assists.length ? assists : ['nenhuma'],
      t: now,
      detalhe: `Escolheu ${chosenTarget.featureLabel} e recebeu correção recuperável.`,
    }
    applyEvidenceToGame(g, wrongEv)
    logOnce(g, `Em "${def.title}", recebeu correção após escolher ${chosenTarget.featureLabel}.`)

    const feedback = variant.wrongTargetFeedback?.[chosenTarget.id]?.[level] ?? variant.wrongFeedback[level]
    return {
      ok: false,
      stage: prog.stage,
      progress: prog,
      variant,
      chosenTarget,
      feedback,
      canRetry: true,
      recovered: false,
      rewardGranted: false,
      evidences: [wrongEv],
    }
  }

  const firstTry = prog.firstTry && prog.wrongAttempts === 0
  const isReplay = prog.completedVariants.includes(variant.id)
  // Palpite sem examinar a fonte (nem ouvir áudio verificado) não comprova compreensão.
  const blindGuess = !a1 && !prog.inspectedSource && !hasVerifiedAudio
  const assists = [...prog.assists.filter((a): a is Exclude<Assist, 'nenhuma'> => a !== 'nenhuma')]
  if (isReplay) addUnique(assists, 'escolha-guiada')
  if (blindGuess) addUnique(assists, 'escolha-guiada')

  const canCreditListening = !muted &&
    hasVerifiedAudio &&
    !a1 &&
    !assists.includes('glosa') &&
    !assists.includes('painel')
  const skill: 'escuta' | 'leitura' = canCreditListening ? 'escuta' : 'leitura'
  const modalidade: Modalidade = canCreditListening ? 'escuta-identificar' : 'leitura-identificar'

  const ev: Evidence = {
    challengeId,
    lang: normLang,
    skill,
    modalidade,
    ok: true,
    firstTry,
    assists: assists.length ? assists : ['nenhuma'],
    t: now,
    detalhe: blindGuess
      ? `Escolheu ${chosenTarget.featureLabel} por palpite sem examinar a fonte.`
      : isReplay
        ? `Rejogou variante já concluída (${chosenTarget.featureLabel}; só exposição).`
        : canCreditListening
          ? `Identificou ${chosenTarget.featureLabel} por escuta verificada da fonte.`
          : `Identificou ${chosenTarget.featureLabel} a partir da leitura da fonte.`,
  }
  applyEvidenceToGame(g, ev)

  prog.stage = 'destino-descoberto'
  prog.chosenTargetId = chosenTarget.id
  prog.assists = assists
  prog.resolvedFirstTry = firstTry
  prog.resolvedMode = skill
  delete prog.lastWrongTargetId
  prog.updatedAt = now

  const rewardGranted = applyDiscoveryStageEffect(g, prog, 'discover', def.discoverReward)
  logOnce(
    g,
    firstTry
      ? `Em "${def.title}", descobriu o destino (${chosenTarget.featureLabel}) de primeira.`
      : `Em "${def.title}", corrigiu a pista e descobriu o destino (${chosenTarget.featureLabel}).`,
  )

  return {
    ok: true,
    stage: prog.stage,
    progress: prog,
    variant,
    chosenTarget,
    feedback: variant.rightFeedback[level],
    canRetry: false,
    recovered: !firstTry,
    rewardGranted,
    evidences: [ev],
  }
}

/**
 * Valida produção própria (escrita ou fala) estritamente contra `variant.producoes[level]`.
 * - Normaliza caixa, pontuação e apóstrofos; sem fuzzy match.
 * - Rejeita cópia literal de qualquer texto ou opção visível na cena.
 * - `escrita` credita exclusivamente `skill: 'escrita'` (`modalidade: 'escrita-curta'`);
 *   `fala` credita exclusivamente `skill: 'fala'` (`modalidade: 'fala-livre'`).
 */
export function submitDiscoveryProduction(
  g: Game,
  def: DiscoveryDef,
  text: string,
  input: 'escrita' | 'fala',
): SubmitDiscoveryProductionResult {
  const prog = g.state.discoveries[def.id]
  if (!prog || prog.stage === 'nao-iniciada') {
    const fallback = prog ?? defaultProgress(def, def.variants[0].id, clock(g))
    return {
      ok: false,
      stage: fallback.stage,
      progress: fallback,
      variant: getActiveDiscoveryVariant(def, fallback),
      rejectedAsCopy: false,
      canRetry: false,
      recovered: false,
      rewardGranted: false,
      evidences: [],
    }
  }

  const variant = getActiveDiscoveryVariant(def, prog)
  const level = g.state.level

  if (prog.stage === 'destino-descoberto' || prog.stage === 'concluida') {
    const resolved = def.targets.find(t => t.id === prog.chosenTargetId)
    return {
      ok: true,
      stage: prog.stage,
      progress: prog,
      variant,
      chosenTarget: resolved,
      feedback: variant.rightFeedback[level],
      rejectedAsCopy: false,
      canRetry: false,
      recovered: !prog.resolvedFirstTry,
      rewardGranted: false,
      alreadyResolved: true,
      evidences: [],
    }
  }

  const now = clock(g)
  const a1 = isAlwaysGloss(g)
  const challengeId = discoveryChallengeId(def)
  const normLang = def.lang.trim().toLowerCase()
  const modalidade: Modalidade = input === 'fala' ? 'fala-livre' : 'escrita-curta'

  if (a1) {
    addUnique(prog.assists, 'glosa')
    addUnique(prog.assists, 'seta')
    delete prog.audioVerified
  }

  g.state.stats.freeText++

  const key = answerKey(text)
  const visibleKeys = collectVisibleKeysAtRuntime(def, variant, prog, level)
  const isCopy = Boolean(key) && visibleKeys.some(vk => containsPhrase(vk, key))
  const strictMatch = Boolean(key) && !isCopy && variant.producoes[level].some(p => answerKey(p) === key)

  if (!strictMatch) {
    const wasFirstAttempt = prog.wrongAttempts === 0
    prog.wrongAttempts++
    prog.firstTry = false
    prog.updatedAt = now
    g.state.stats.mistakes++

    const assists = prog.assists.filter((a): a is Exclude<Assist, 'nenhuma'> => a !== 'nenhuma')
    const ev: Evidence = {
      challengeId,
      lang: normLang,
      skill: input,
      modalidade,
      ok: false,
      firstTry: wasFirstAttempt,
      assists: assists.length ? assists : ['nenhuma'],
      t: now,
      producaoPropria: !isCopy,
      detalhe: isCopy
        ? `Texto copiado de elemento visível na cena ("${text.trim()}"); formule com suas próprias palavras.`
        : `Produção não reconhecida (${input}): "${text.trim()}".`,
    }
    applyEvidenceToGame(g, ev)
    return {
      ok: false,
      stage: prog.stage,
      progress: prog,
      variant,
      feedback: variant.wrongFeedback[level],
      rejectedAsCopy: isCopy,
      canRetry: true,
      recovered: false,
      rewardGranted: false,
      evidences: [ev],
    }
  }

  const target = def.targets.find(t => t.id === variant.correctTargetId)!
  const firstTry = prog.firstTry && prog.wrongAttempts === 0
  const isReplay = prog.completedVariants.includes(variant.id)
  const assists = [...prog.assists.filter((a): a is Exclude<Assist, 'nenhuma'> => a !== 'nenhuma')]
  // Uma frase decorada antes de consultar a fonte não prova que o jogador
  // interpretou esta variante: a aventura avança, mas só como exposição.
  if (isReplay || !prog.inspectedSource) addUnique(assists, 'escolha-guiada')

  const ev: Evidence = {
    challengeId,
    lang: normLang,
    skill: input,
    modalidade,
    ok: true,
    firstTry,
    assists: assists.length ? assists : ['nenhuma'],
    t: now,
    producaoPropria: true,
    detalhe: isReplay
      ? `Rejogou variante concluída com produção própria (${input}; só exposição).`
      : `Formulou o destino (${target.featureLabel}) com produção própria (${input}).`,
  }
  applyEvidenceToGame(g, ev)

  prog.stage = 'destino-descoberto'
  prog.chosenTargetId = target.id
  prog.assists = assists
  prog.resolvedFirstTry = firstTry
  prog.resolvedMode = input
  delete prog.lastWrongTargetId
  prog.updatedAt = now

  const rewardGranted = applyDiscoveryStageEffect(g, prog, 'discover', def.discoverReward)
  logOnce(g, `Em "${def.title}", formulou o destino (${target.featureLabel}) por ${input}.`)

  return {
    ok: true,
    stage: prog.stage,
    progress: prog,
    variant,
    chosenTarget: target,
    feedback: variant.rightFeedback[level],
    rejectedAsCopy: false,
    canRetry: false,
    recovered: !firstTry,
    rewardGranted,
    evidences: [ev],
  }
}

/**
 * Efeito físico no mundo ao chegar presencialmente a um marco da descoberta.
 * - Marco errado da mesma descoberta: incrementa `wrongArrivals` e devolve erro recuperável no idioma alvo.
 * - Destino certo (por `arrivedTargetId` ou jogador dentro de `TALK_RADIUS`): conclui, registra `completedVariants`,
 *   aplica `arrivalReward` uma única vez e diferencia cena `firstTry` vs `afterRecovery`.
 */
export function confirmDiscoveryArrival(
  g: Game,
  def: DiscoveryDef,
  arrivedTargetId?: string,
): ConfirmDiscoveryArrivalResult {
  const prog = g.state.discoveries[def.id]
  const level = g.state.level
  if (!prog || prog.stage === 'nao-iniciada' || prog.stage === 'fonte-aberta') {
    const empty = prog ?? defaultProgress(def, def.variants[0].id, clock(g))
    const v = getActiveDiscoveryVariant(def, empty)
    return {
      ok: false,
      stage: empty.stage,
      progress: empty,
      variant: v,
      speaker: v.arrivalConfirm[level].speaker,
      lines: [],
      firstTry: false,
      rewardGranted: false,
      alreadyCompleted: false,
      wrongLandmark: false,
    }
  }

  const variant = getActiveDiscoveryVariant(def, prog)
  const expectedId = prog.chosenTargetId ?? variant.correctTargetId
  const expectedTarget = def.targets.find(t => t.id === expectedId)!
  const confirmScene = variant.arrivalConfirm[level]

  if (prog.stage === 'concluida') {
    const firstTry = prog.resolvedFirstTry && prog.wrongArrivals === 0
    return {
      ok: true,
      stage: 'concluida',
      progress: prog,
      variant,
      target: expectedTarget,
      speaker: confirmScene.speaker,
      lines: firstTry ? confirmScene.firstTry : confirmScene.afterRecovery,
      arrivalScene: expectedTarget.arrivalScene[level],
      firstTry,
      rewardGranted: false,
      alreadyCompleted: true,
      wrongLandmark: false,
    }
  }

  // Determina qual marco foi alcançado
  let reachedTarget: DiscoveryTarget | undefined
  if (arrivedTargetId !== undefined) {
    reachedTarget = def.targets.find(t => t.id === arrivedTargetId)
    if (!reachedTarget) {
      return {
        ok: false,
        stage: prog.stage,
        progress: prog,
        variant,
        speaker: confirmScene.speaker,
        lines: [],
        firstTry: false,
        rewardGranted: false,
        alreadyCompleted: false,
        wrongLandmark: false,
      }
    }
  } else {
    if (targetCityOf(def, expectedTarget) === g.city.id && dist(g.state.player, discoveryTargetPosition(expectedTarget, g.map)) <= TALK_RADIUS) {
      reachedTarget = expectedTarget
    } else {
      let bestWrong: { target: DiscoveryTarget; d: number } | undefined
      for (const t of def.targets) {
        if (targetCityOf(def, t) !== g.city.id) continue
        const d = dist(g.state.player, discoveryTargetPosition(t, g.map))
        if (d <= TALK_RADIUS && (!bestWrong || d < bestWrong.d)) {
          bestWrong = { target: t, d }
        }
      }
      if (!bestWrong) {
        return {
          ok: false,
          stage: prog.stage,
          progress: prog,
          variant,
          speaker: confirmScene.speaker,
          lines: [],
          firstTry: false,
          rewardGranted: false,
          alreadyCompleted: false,
          wrongLandmark: false,
          tooFar: true,
        }
      }
      reachedTarget = bestWrong.target
    }
  }

  // O ID identifica o marco, não substitui a presença física. A mesma
  // guarda vale para o marco errado e para o correto, inclusive entre cidades.
  if (targetCityOf(def, reachedTarget) !== g.city.id || dist(g.state.player, discoveryTargetPosition(reachedTarget, g.map)) > TALK_RADIUS) {
    return {
      ok: false, stage: prog.stage, progress: prog, variant,
      speaker: confirmScene.speaker, lines: [], firstTry: false,
      rewardGranted: false, alreadyCompleted: false, wrongLandmark: false, tooFar: true,
    }
  }

  if (reachedTarget.id !== expectedTarget.id) {
    prog.wrongArrivals++
    prog.updatedAt = clock(g)
    g.state.stats.mistakes++
    g.state.memoryRevision++
    const feedback = variant.wrongTargetFeedback?.[reachedTarget.id]?.[level] ?? variant.wrongFeedback[level]
    logOnce(g, `Em "${def.title}", chegou ao marco errado (${reachedTarget.featureLabel}) e recebeu orientação.`)
    return {
      ok: false,
      stage: prog.stage,
      progress: prog,
      variant,
      target: reachedTarget,
      speaker: reachedTarget.arrivalScene[level].speaker,
      lines: [feedback],
      feedback,
      arrivalScene: reachedTarget.arrivalScene[level],
      firstTry: false,
      rewardGranted: false,
      alreadyCompleted: false,
      wrongLandmark: true,
    }
  }

  prog.stage = 'concluida'
  addUnique(prog.completedVariants, variant.id)
  prog.updatedAt = clock(g)
  const rewardGranted = applyDiscoveryStageEffect(g, prog, 'arrival', def.arrivalReward)
  const firstTry = prog.resolvedFirstTry && prog.wrongArrivals === 0
  const lines = firstTry ? confirmScene.firstTry : confirmScene.afterRecovery
  logOnce(g, `Concluiu a descoberta "${def.title}" ao chegar em ${expectedTarget.title} (${variant.summary}).`)
  g.state.memoryRevision++

  return {
    ok: true,
    stage: 'concluida',
    progress: prog,
    variant,
    target: expectedTarget,
    speaker: confirmScene.speaker,
    lines,
    arrivalScene: expectedTarget.arrivalScene[level],
    firstTry,
    rewardGranted,
    alreadyCompleted: false,
    wrongLandmark: false,
  }
}

/**
 * Permite jogar outra variante mantendo posições fixas dos destinos.
 * Preserva `rewarded` e `completedVariants` para evitar farm de recompensas e de proficiência.
 */
export function resetDiscoveryForNextVariant(
  g: Game,
  def: DiscoveryDef,
  explicitVariantId?: string,
): DiscoveryProgress {
  const prev = g.state.discoveries[def.id]
  if (prev && prev.stage !== 'concluida') return prev
  const now = clock(g)
  let nextVariant = explicitVariantId
    ? def.variants.find(v => v.id === explicitVariantId)
    : undefined
  if (!nextVariant && prev) {
    nextVariant = def.variants.find(v => !prev.completedVariants.includes(v.id) && v.id !== prev.variantId)
      ?? def.variants[(def.variants.findIndex(v => v.id === prev.variantId) + 1) % def.variants.length]
  }
  if (!nextVariant) nextVariant = def.variants[0]

  const next: DiscoveryProgress = {
    ...defaultProgress(def, nextVariant.id, now),
    rewarded: prev ? { ...prev.rewarded } : {},
    completedVariants: prev ? [...prev.completedVariants] : [],
  }
  g.state.discoveries[def.id] = next
  g.state.memoryRevision++
  return next
}

// ---------------------------------------------------------------------------
// Auditoria anti-clique-cego (compatível com #49 / src/core/turista.ts)
// ---------------------------------------------------------------------------

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj)
    for (const v of Object.values(obj as Record<string, unknown>)) {
      deepFreeze(v)
    }
  }
  return obj
}

/** Audita recursivamente um snapshot de descoberta para garantir ausência total de gabarito. */
export function auditarIsolamentoVisaoDescoberta(valor: unknown, caminho = 'visaoDescoberta'): string[] {
  const violacoes = auditarIsolamentoVisao(valor, caminho)
  const extras: string[] = []
  const walk = (v: unknown, path: string) => {
    if (!v || typeof v !== 'object') return
    if (Array.isArray(v)) {
      v.forEach((item, i) => walk(item, `${path}[${i}]`))
      return
    }
    for (const [k, sub] of Object.entries(v as Record<string, unknown>)) {
      const subPath = `${path}.${k}`
      if (GABARITO_DESCOBERTA_SET.has(k) && !violacoes.includes(subPath)) {
        extras.push(subPath)
      }
      walk(sub, subPath)
    }
  }
  walk(valor, caminho)
  return [...violacoes, ...extras]
}

/** Constrói snapshot imutável e sem gabarito com apenas o que aparece na tela da descoberta. */
export function construirVisaoDescoberta(
  def: DiscoveryDef,
  variant: DiscoveryVariant,
  prog: DiscoveryProgress,
  level: Level,
  comTraducao: boolean,
  world?: WorldDef,
): VisaoDescoberta {
  const src = variant.source[level]
  const sourceVisible = prog.inspectedSource || level === 'A1' || comTraducao
  const falasFonte: FalaDescobertaVisivel[] = (sourceVisible ? src.lines : []).map(l => (
    comTraducao ? { texto: l.text, traducao: l.pt } : { texto: l.text }
  ))
  const inspected = new Set(prog.inspectedTargets)
  const alvos: AlvoDescobertaVisivel[] = def.targets.map((t, indice) => {
    const isInspected = inspected.has(t.id)
    const map = world?.cities[targetCityOf(def, t)]?.map
    return {
      indice,
      id: t.id,
      titulo: t.title,
      ...(t.subtitle ? { subtitulo: t.subtitle } : {}),
      ...(level === 'A1' || level === 'A2' ? { legenda: t.caption.text } : {}),
      ...(level === 'B1' && isInspected ? { descricao: t.description.text } : {}),
      ...(isInspected ? { inspecao: t.inspect[level].text } : {}),
      ...(level === 'A1' ? { arteAlt: t.artwork.alt } : {}),
      posicao: map ? discoveryTargetPosition(t, map) : { ...t.at },
    }
  })

  return deepFreeze({
    descobertaId: def.id,
    cidade: def.sourcePoint.cityId,
    idioma: def.lang.trim().toLowerCase(),
    nivel: level,
    tituloFonte: src.heading,
    falanteFonte: src.speaker,
    falasFonte,
    alvos,
  })
}

const AUDIT_STOPWORDS = new Set([
  // de
  'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines',
  'und', 'oder', 'mit', 'von', 'vom', 'zum', 'zur', 'auf', 'aus', 'bei', 'fur', 'nach', 'vor',
  'uber', 'unter', 'hier', 'dort', 'ist', 'sind', 'war', 'hat', 'haben', 'wird', 'wir', 'sie',
  'ich', 'ihr', 'uns', 'sich', 'man', 'nur', 'noch', 'schon', 'sehr', 'aber', 'sondern', 'dann',
  'geht', 'gehen', 'zeigt', 'liegt', 'steht', 'findet', 'sehen', 'sieht', 'heute', 'bitte', 'danke',
  // fr
  'les', 'une', 'des', 'aux', 'par', 'pour', 'avec', 'dans', 'sur', 'sous', 'vers', 'chez', 'est',
  'sont', 'ete', 'nous', 'vous', 'ils', 'elles', 'qui', 'que', 'quoi', 'dont', 'cette', 'cet',
  'ces', 'mon', 'ton', 'son', 'notre', 'votre', 'leur', 'mais', 'donc', 'alors', 'tres', 'plus',
  'tout', 'tous', 'toute', 'ici', 'voir', 'voit', 'aller', 'allez', 'trouve', 'pres', 'cote',
  // pt / en
  'que', 'com', 'para', 'por', 'uma', 'uns', 'umas', 'dos', 'das', 'nos', 'nas', 'este', 'esta',
  'esse', 'essa', 'aquele', 'aquela', 'mais', 'mas', 'como', 'onde', 'aqui', 'the', 'and', 'for',
  'with', 'from', 'that', 'this', 'are', 'was', 'you', 'near',
])

const NEGATION_RE = /^(?:nicht|kein\w*|ohne|weder|pas|sans|jamais|aucun\w*|nao|sem|not|never|without)$/

function foldAuditText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function auditTokens(text: string): string[] {
  return foldAuditText(text)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(w => w.length >= 3 && !AUDIT_STOPWORDS.has(w))
}

function tokensMatch(a: string, b: string): boolean {
  if (a === b) return true
  const minLen = Math.min(a.length, b.length)
  if (minLen >= 4) {
    const prefix = Math.min(5, minLen)
    if (a.slice(0, prefix) === b.slice(0, prefix)) return true
  }
  if (a.length >= 4 && b.length >= 6 && b.includes(a)) return true
  if (b.length >= 4 && a.length >= 6 && a.includes(b)) return true
  return false
}

/**
 * Decisor padrão `segue-pista`: escolhe um alvo usando EXCLUSIVAMENTE o texto visível
 * da fonte e das opções em `VisaoDescoberta` (sem acessar nenhum gabarito).
 */
export function decisorPadraoDescoberta(visao: VisaoDescoberta): number {
  const n = visao.alvos.length
  if (n === 0) return -1

  const targetTitleToks = visao.alvos.map(a => auditTokens([a.titulo, a.subtitulo ?? ''].join(' ')))
  const targetAllToks = visao.alvos.map((a, i) => [
    ...targetTitleToks[i],
    ...auditTokens([a.legenda ?? '', a.inspecao ?? '', a.descricao ?? '', a.arteAlt ?? ''].join(' ')),
  ])

  const sourceRaw = [visao.tituloFonte, ...visao.falasFonte.map(f => f.texto)].join('. ')
  const clauses = foldAuditText(sourceRaw)
    .split(/[.!?;,:—–]+|\b(?:aber|sondern|mais|pourtant|porem|mas|but)\b/g)
    .map(c => c.trim())
    .filter(Boolean)

  const scoredSource: Array<{ tok: string; negated: boolean }> = []
  for (const clause of clauses) {
    const rawWords = clause.replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean)
    let negWindow = 0
    for (const w of rawWords) {
      if (NEGATION_RE.test(w)) {
        negWindow = 5
        continue
      }
      if (w.length < 3 || AUDIT_STOPWORDS.has(w)) {
        if (negWindow > 0) negWindow--
        continue
      }
      scoredSource.push({ tok: w, negated: negWindow > 0 })
      if (negWindow > 0) negWindow--
    }
  }

  const scores = new Array<number>(n).fill(0)
  for (const { tok, negated } of scoredSource) {
    const matchedTargets: number[] = []
    for (let i = 0; i < n; i++) {
      if (targetAllToks[i].some(tt => tokensMatch(tok, tt))) matchedTargets.push(i)
    }
    if (matchedTargets.length === 0) continue
    // Palavras exclusivas de um alvo pesam muito mais que termos genéricos compartilhados.
    const idf = 1 + Math.log(n / matchedTargets.length)
    for (const i of matchedTargets) {
      const titleBonus = targetTitleToks[i].some(tt => tokensMatch(tok, tt)) ? 1.25 : 1
      const w = idf * titleBonus
      scores[i] += negated ? -0.75 * w : w
    }
  }

  let bestIdx = 0
  let bestScore = scores[0]
  for (let i = 1; i < n; i++) {
    if (scores[i] > bestScore) {
      bestScore = scores[i]
      bestIdx = i
    }
  }
  return bestIdx
}

function walkPlayerTo(g: Game, dest: Vec): boolean {
  if (dist(g.state.player, dest) <= TALK_RADIUS) return true
  const route = walkingRoute(g.map, g.state.player, dest)
  const maxSteps = 2000
  let steps = 0
  for (const wp of route) {
    while (dist(g.state.player, wp) > 0.25 && steps < maxSteps) {
      const prev = { ...g.state.player }
      g.state.player = moveToward(g.map, g.state.player, wp, 0.35)
      g.state.t += 0.2
      steps++
      if (dist(prev, g.state.player) < 1e-4) break
      if (dist(g.state.player, dest) <= TALK_RADIUS) return true
    }
    if (dist(g.state.player, dest) <= TALK_RADIUS) return true
  }
  return dist(g.state.player, dest) <= TALK_RADIUS
}

function checkDiscoveryPersistence(
  g: Game,
  def: DiscoveryDef,
  variantId: string,
  now: number,
): { persistedCompleted: boolean; flagsPersistidas: string[] } {
  const s = g.state
  const rawProgress: CityProgress = {
    flags: [...s.flags],
    boat: s.boat === 'devolvido' ? 'devolvido' : 'antes',
    evidence: s.evidence.map(e => ({ ...e, assists: [...e.assists] })),
    savedByChallenge: Object.fromEntries(Object.entries(s.savedByChallenge).map(([k, v]) => [k, [...v]])),
    choiceReasons: {},
    challengeAssists: Object.fromEntries(Object.entries(s.challengeAssists).map(([k, v]) => [k, [...v]])),
  }
  const serialized = saveV({
    visitas: 1,
    lenaAmiga: s.flags.includes('devolvido') || s.flags.includes('amiga'),
    lex: s.lex,
    hero: s.hero,
    level: s.level,
    profile: s.profile,
    vocab: s.vocab,
    progresso: { [g.city.id]: rawProgress },
    discoveries: s.discoveries,
  })
  const restored = migrate(serialized, { defaultLang: g.city.lang, now })
  const restoredDiscoveries = restoreDiscoveries(restored.discoveries, [def])
  const d = restoredDiscoveries[def.id]
  const persistedCompleted = Boolean(d && d.stage === 'concluida' && d.completedVariants.includes(variantId))
  const savedCity = sanitizeCityProgress(restored.progresso[g.city.id])
  return { persistedCompleted, flagsPersistidas: [...savedCity.flags] }
}

/**
 * Auditoria determinística anti-clique-cego compatível com `#49`:
 * compara `primeiro-botao` (sempre escolhe índice 0 sem examinar a fonte) contra `segue-pista`
 * (decide exclusivamente sobre `VisaoDescoberta` congelada e sem gabarito) em todas as variantes e níveis.
 */
export function auditDiscoveriesFirstButton(
  discoveries: readonly DiscoveryDef[],
  world: WorldDef,
  levels: readonly Level[] = LEVELS,
  opts: AuditDiscoveriesOptions = {},
): ResultadoEncontro[] {
  const now = opts.now ?? 1000
  const decisor = opts.decisor ?? decisorPadraoDescoberta
  const rawResultados: ResultadoEncontro[] = []

  for (const def of discoveries) {
    const sourceCity = world.cities[def.sourcePoint.cityId]
    if (!sourceCity) {
      throw new Error(`descoberta "${def.id}": cidade "${def.sourcePoint.cityId}" não encontrada no mundo`)
    }
    const grupoContrastante = `descoberta:${def.id}`
    const npcLabel = def.sourcePoint.npcId ?? def.id

    for (const level of levels) {
      for (const variant of def.variants) {
        const encounterId = `${def.id}:${variant.id}`
        const descricao = `${def.title} — ${variant.summary}`

        // 1) Estratégia `primeiro-botao`: abre e clica cegamente no índice 0 (sem examinar a fonte).
        {
          const g = newGame(sourceCity.content, sourceCity.map, level, { now }, opts.rpg)
          openDiscovery(g, def, { variantId: variant.id })
          const firstTarget = def.targets[0]
          const pick = firstTarget
            ? submitDiscoveryChoice(g, def, firstTarget.id, { audio: { muted: true } })
            : null

          let interrompidoPorGuarda = false
          let motivoParada: string | undefined
          let completed = false

          if (!pick || !pick.ok) {
            interrompidoPorGuarda = true
            motivoParada = `1º botão escolheu destino errado (${firstTarget?.id ?? 'nenhum'})`
          } else {
            const destCityId = targetCityOf(def, firstTarget)
            const destCity = world.cities[destCityId]
            const gDest = destCity && destCityId !== sourceCity.content.id
              ? newGame(destCity.content, destCity.map, level, {
                  hero: g.state.hero,
                  profile: g.state.profile,
                  vocab: g.state.vocab,
                  discoveries: g.state.discoveries,
                  now: now + 500,
                }, opts.rpg)
              : g
            const reached = walkPlayerTo(gDest, discoveryTargetPosition(firstTarget, gDest.map))
            const arrival = reached ? confirmDiscoveryArrival(gDest, def) : null
            if (arrival?.ok) {
              g.state.discoveries = gDest.state.discoveries
              g.state.flags = [...new Set([...g.state.flags, ...gDest.state.flags])]
              completed = true
            } else {
              interrompidoPorGuarda = true
              motivoParada = '1º botão não alcançou o destino físico'
            }
          }

          const { persistedCompleted, flagsPersistidas } = checkDiscoveryPersistence(g, def, variant.id, now)
          const evidencia = resumirEvidencia(g)
          const resultado = completed && persistedCompleted && !interrompidoPorGuarda
            ? 'cumpriu-objetivo'
            : 'errou-sem-concluir'

          rawResultados.push({
            id: encounterId,
            cidade: sourceCity.content.id,
            nivel: level,
            npc: npcLabel,
            estrategia: 'primeiro-botao',
            resultado,
            evidencia,
            erros: g.state.stats.mistakes,
            classificacao: 'ok',
            motivoClassificacao: '',
            persistiuNoSave: persistedCompleted,
            objetivoDeclarado: true,
            flagsFinais: [...g.state.flags],
            flagsPersistidas,
            interrompidoPorGuarda,
            motivoParada,
            dependeDePista: true,
            grupoContrastante,
            descricao,
          })
        }

        // 2) Estratégia `segue-pista`: examina fonte e alvos, recebe `VisaoDescoberta` congelada sem gabarito.
        {
          const g = newGame(sourceCity.content, sourceCity.map, level, { now }, opts.rpg)
          openDiscovery(g, def, { variantId: variant.id })
          inspectDiscoverySource(g, def)
          for (const t of def.targets) inspectDiscoveryTarget(g, def, t.id)

          const prog = g.state.discoveries[def.id]
          const comTraducao = sourceCity.content.tuning[level].gloss === 'sempre'
          const visao = construirVisaoDescoberta(def, variant, prog, level, comTraducao, world)
          const violacoes = auditarIsolamentoVisaoDescoberta(visao)
          opts.aoObservarVisao?.(visao)

          let interrompidoPorGuarda = false
          let motivoParada: string | undefined
          let completed = false

          if (violacoes.length > 0) {
            interrompidoPorGuarda = true
            motivoParada = `vazamento de gabarito na visão: ${violacoes.join(', ')}`
          } else {
            const chosenIdx = decisor(visao)
            const chosenTarget = def.targets[chosenIdx]
            if (!chosenTarget) {
              interrompidoPorGuarda = true
              motivoParada = `decisor retornou índice inválido: ${chosenIdx}`
            } else {
              const pick = submitDiscoveryChoice(g, def, chosenTarget.id, { audio: { muted: true } })
              if (!pick.ok) {
                interrompidoPorGuarda = true
                motivoParada = `decisor segue-pista escolheu destino errado (${chosenTarget.id})`
              } else {
                const destCityId = targetCityOf(def, chosenTarget)
                const destCity = world.cities[destCityId]
                const gDest = destCity && destCityId !== sourceCity.content.id
                  ? newGame(destCity.content, destCity.map, level, {
                      hero: g.state.hero,
                      profile: g.state.profile,
                      vocab: g.state.vocab,
                      discoveries: g.state.discoveries,
                      now: now + 500,
                    }, opts.rpg)
                  : g
                const reached = walkPlayerTo(gDest, discoveryTargetPosition(chosenTarget, gDest.map))
                const arrival = reached ? confirmDiscoveryArrival(gDest, def) : null
                if (arrival?.ok) {
                  g.state.discoveries = gDest.state.discoveries
                  g.state.flags = [...new Set([...g.state.flags, ...gDest.state.flags])]
                  completed = true
                } else {
                  interrompidoPorGuarda = true
                  motivoParada = `não alcançou fisicamente o destino ${chosenTarget.id}`
                }
              }
            }
          }

          const { persistedCompleted, flagsPersistidas } = checkDiscoveryPersistence(g, def, variant.id, now)
          const evidencia = resumirEvidencia(g)
          const resultado = completed && persistedCompleted && !interrompidoPorGuarda
            ? 'cumpriu-objetivo'
            : 'errou-sem-concluir'

          rawResultados.push({
            id: encounterId,
            cidade: sourceCity.content.id,
            nivel: level,
            npc: npcLabel,
            estrategia: 'segue-pista',
            resultado,
            evidencia,
            erros: g.state.stats.mistakes,
            classificacao: 'ok',
            motivoClassificacao: '',
            persistiuNoSave: persistedCompleted,
            objetivoDeclarado: true,
            flagsFinais: [...g.state.flags],
            flagsPersistidas,
            interrompidoPorGuarda,
            motivoParada,
            dependeDePista: true,
            grupoContrastante,
            descricao,
          })
        }
      }
    }
  }

  const classificados = classificarResultados(rawResultados)

  // Invariante pedagógico extra: clique cego no 1º botão jamais pode gerar evidência demonstrada > 0.
  const gruposComDemonstracaoCega = new Set<string>()
  for (const r of classificados) {
    if (r.estrategia === 'primeiro-botao' && r.evidencia.demonstradoTotal > 0 && r.grupoContrastante) {
      gruposComDemonstracaoCega.add(`${r.grupoContrastante}::${r.nivel}`)
    }
  }
  if (gruposComDemonstracaoCega.size > 0) {
    for (const r of classificados) {
      const chave = r.grupoContrastante ? `${r.grupoContrastante}::${r.nivel}` : ''
      if (gruposComDemonstracaoCega.has(chave)) {
        r.classificacao = 'regressao'
        r.motivoClassificacao = `regressão (${chave}): primeiro-botao obteve evidência demonstrada > 0`
      }
    }
  }

  return classificados
}
