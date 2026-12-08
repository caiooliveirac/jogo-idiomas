// Núcleo puro de interiores (sem DOM, three.js ou áudio).
// Kit reutilizável: geometria/colisão compartilhada com map.ts, máquina de entrada/saída,
// contrato declarativo de interações por interface, persistência sanitizada e validação estrutural.
import { escala } from './escala.ts'
import type { Side, Solid } from './entrada.ts'
import { capituloAtual, npcPos, type Game, type State } from './game.ts'
import { dist, isBlocked, walkingRoute, type MapData } from './map.ts'
import { ehRelogio, relogio } from './relogio.ts'
import { agoraJogo } from './tempo.ts'
import { ehFlagDeElo, flagDeElo } from './elos.ts'
import { ehContagem, flagDeContagem } from './contagem.ts'
import { rotina, trabalho } from './trabalho.ts'
import { LEVELS, type CityContent, type FlagCond, type Speaker, type Vec, type Word } from './types.ts'

export const INTERIOR_WALL_THICKNESS = 0.24
export const MIN_INTERIOR_CORRIDOR = escala.adulto.raioColisao * 2 + 0.12
export const DEFAULT_FIXTURE_INTERACT_RADIUS = 1.6
export const DEFAULT_NPC_INTERACT_RADIUS = 2.4
const STREET_TALK_RADIUS = 2.6
const FLUSH_TOLERANCE = 0.05
const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export type InteriorFloorStyle = 'ladrilho' | 'madeira'

export interface InteriorTheme {
  wallColor: string
  floorColor: string
  floorAccent?: string
  woodColor: string
  ceilingColor: string
  trimColor?: string
  floorStyle: InteriorFloorStyle
  ambientHex: string
  keyHex: string
  backdropHex: string
  cameraDistance: number
  cameraDistancePortrait: number
}

export interface InteriorPortalDef {
  at: Vec
  facing: Side
  radius: number
  returnAt: Vec
  returnHeading: number
  label: string
  plaque?: string
  mosaic?: string
}

export interface InteriorExitDef {
  at: Vec
  facing: Side
  radius: number
  spawnAt: Vec
  spawnHeading: number
  label: string
}

export interface InteriorInspectVariant {
  if: FlagCond
  textDe?: string
  textPt: string
  notePt?: string
}

export interface InteriorInspectPayload {
  title: string
  subtitle?: string
  speaker?: string
  textDe?: string
  textPt: string
  notePt?: string
  vocab?: Word[]
  variants?: InteriorInspectVariant[]
}

export interface ResolvedInspectPayload {
  title: string
  subtitle?: string
  speaker?: string
  textDe?: string
  textPt: string
  notePt?: string
  vocab?: Word[]
  matchedVariant?: InteriorInspectVariant
}

export type InteriorInteraction =
  | {
      kind: 'dialog'
      node: string
      speakerId: string
      actionLabel?: string
      doneFlag?: string
      fallbackInspect?: InteriorInspectPayload
    }
  | { kind: 'order'; orderId: string; actionLabel?: string }
  | { kind: 'inspect'; id: string; actionLabel: string; payload: InteriorInspectPayload }
  | { kind: 'exit'; actionLabel?: string }

export type InteriorFixtureKind = 'balcao' | 'estante' | 'vitrine' | 'mesa' | 'forno' | 'quadro' | 'decor'
export type InteriorFixtureStock = 'paes' | 'livros' | 'gravuras' | 'nenhum'

export interface InteriorFixtureDef {
  id: string
  label: string
  kind: InteriorFixtureKind
  x: number
  z: number
  w: number
  d: number
  bottom: number
  top: number
  solid?: boolean
  rotationY?: number
  color?: string
  stock?: InteriorFixtureStock
  sign?: string
  /** Texto explícito da lousa/quadro (linhas separadas por \n); sem ele o render não inventa texto (#620, t3 lê). */
  text?: string
  /** Rótulos explícitos de mapa de parede (ex.: cidades do Alto Reno), em frações 0..1 da largura/altura do quadro. */
  rotulos?: { texto: string; x: number; y: number }[]
  interactAt?: Vec
  interactRadius?: number
  interaction?: InteriorInteraction
  /** Peça pintada em public/modelos/<modelo>.glb (ex.: 'interior/ofi_bancada'); o volume continua o do sólido. */
  modelo?: string
}

export interface InteriorNpcWorkDef {
  axis: 'x' | 'z'
  /** Meia-volta em metros (padrão: `rotina.meiaVolta`). */
  span?: number
  places?: { negative: string; positive: string }
  facingNegative?: number
  facingPositive?: number
}

export interface InteriorNpcDef {
  id: string
  who: Speaker
  name: string
  at: Vec
  facing: number
  color: string
  apron?: string
  scale?: number
  modelo?: string
  /** Objeto que o morador carrega na mão (nome do modelo em public/modelos/); só dado, o render decide o desenho. */
  objetoMao?: string
  work?: InteriorNpcWorkDef
  interactRadius?: number
  interaction?: InteriorInteraction
}

export interface InteriorDef {
  id: string
  cityId: string
  name: string
  subtitle: string
  width: number
  depth: number
  height: number
  theme: InteriorTheme
  portal: InteriorPortalDef
  exit: InteriorExitDef
  fixtures: InteriorFixtureDef[]
  npcs: InteriorNpcDef[]
}

export interface InteriorSession {
  id: string
  returnAt: Vec
  returnHeading: number
}

export interface InteriorHistory {
  visited: string[]
  inspected: string[]
}

export interface SavedActiveInterior {
  id: string
  player: Vec
  returnAt: Vec
  returnHeading: number
}

export interface SavedCityInteriors {
  active?: SavedActiveInterior
  visited: string[]
  inspected: string[]
}

export interface InteriorHost {
  openDialog(req: {
    node: string
    speakerId: string
    interior: InteriorDef
    sourceId: string
    doneFlag?: string
    fallbackInspect?: ResolvedInspectPayload
  }): void
  openOrder(req: {
    orderId: string
    interior: InteriorDef
    sourceId: string
    actionLabel?: string
  }): void
  openInspect(req: {
    id: string
    interior: InteriorDef
    sourceId: string
    payload: ResolvedInspectPayload
    alreadyInspected?: boolean
  }): void
  exit(req: { interior: InteriorDef }): void
  onChanged?: () => void
}

export interface NearbyPortalMatch {
  interior: InteriorDef
  portal: InteriorPortalDef
  label: string
  distance: number
}

export interface NearbyInteriorAction {
  interior: InteriorDef
  kind: InteriorInteraction['kind']
  targetKind: 'exit' | 'npc' | 'fixture'
  targetId: string
  label: string
  at: Vec
  distance: number
  interaction: InteriorInteraction
}

export interface InteriorNpcPose {
  pos: Vec
  sentido: number
  velocidade: number
  facing: number
  place?: string
}

export interface InteriorLabel {
  key: string
  text: string
  at: Vec
  y: number
  kind: 'exit' | 'npc' | 'fixture'
}

export interface InteriorValidationIssue {
  code: string
  message: string
}

export interface InteriorValidationResult {
  ok: boolean
  errors: InteriorValidationIssue[]
}

type FlagState = Pick<State, 'flags'> & Partial<Pick<State, 'clockBase' | 'jogoBase' | 't' | 'profile' | 'hero' | 'ausenciaDias'>>

const hasOneFlag = (state: FlagState, f: string) => {
  if (state.flags.includes(f)) return true
  if (ehFlagDeElo(f)) return Boolean(flagDeElo(state, f))
  if (ehContagem(f)) return Boolean(flagDeContagem(state.flags, state.hero, state.ausenciaDias, f))
  if (typeof state.clockBase === 'number' && ehRelogio(f)) {
    return relogio(agoraJogo(state)).includes(f)
  }
  return false
}

/** Mesma semântica de `has(state, cond)` em `game.ts` (inclusive flags de relógio), sem acoplamento circular. */
export function matchesFlag(state: FlagState, cond?: FlagCond): boolean {
  if (!cond) return true
  const evalOne = (f: string) => (f.startsWith('!') ? !hasOneFlag(state, f.slice(1)) : hasOneFlag(state, f))
  return typeof cond === 'string' ? evalOne(cond) : cond.every(evalOne)
}

export function fixtureInspectKey(interiorId: string, fixtureId: string): string {
  return `${interiorId.trim()}:${fixtureId.trim()}`
}

export function interiorBounds(def: InteriorDef): MapData['bounds'] {
  const hw = def.width / 2
  const hd = def.depth / 2
  return { minX: -hw, maxX: hw, minZ: -hd, maxZ: hd }
}

function fixtureToSolid(f: InteriorFixtureDef): Solid {
  return { x: f.x, z: f.z, w: f.w, d: f.d, bottom: f.bottom, top: f.top }
}

function splitWallWithDoor(params: {
  alongX: boolean
  wallCenter: number
  wallThickness: number
  spanStart: number
  spanEnd: number
  doorCenter: number
  doorWidth: number
  doorHeight: number
  height: number
}): Solid[] {
  const { alongX, wallCenter, wallThickness, spanStart, spanEnd, doorCenter, doorWidth, doorHeight, height } = params
  const dMin = Math.max(spanStart, doorCenter - doorWidth / 2)
  const dMax = Math.min(spanEnd, doorCenter + doorWidth / 2)
  const solids: Solid[] = []
  const make = (a: number, b: number, bottom: number, top: number) => {
    const len = b - a
    if (len <= 1e-4 || top <= bottom) return
    const mid = (a + b) / 2
    solids.push(
      alongX
        ? { x: mid, z: wallCenter, w: len, d: wallThickness, bottom, top }
        : { x: wallCenter, z: mid, w: wallThickness, d: len, bottom, top },
    )
  }
  make(spanStart, dMin, 0, height)
  make(dMax, spanEnd, 0, height)
  make(dMin, dMax, doorHeight, height)
  return solids
}

/**
 * 4 paredes perimetrais com vão da porta em `escala.porta.largura × altura`
 * na parede `def.exit.facing` + teto sólido no topo `def.height`.
 */
export function interiorWallSolids(def: InteriorDef): Solid[] {
  const hw = def.width / 2
  const hd = def.depth / 2
  const t = INTERIOR_WALL_THICKNESS
  const h = def.height
  const dw = escala.porta.largura
  const dh = escala.porta.altura
  const solids: Solid[] = []

  // Paredes norte e sul cobrem [-hw - t, +hw + t] para cantos sem fresta nem sobreposição.
  if (def.exit.facing === 'north') {
    solids.push(...splitWallWithDoor({
      alongX: true, wallCenter: -hd - t / 2, wallThickness: t,
      spanStart: -hw - t, spanEnd: hw + t, doorCenter: def.exit.at.x,
      doorWidth: dw, doorHeight: dh, height: h,
    }))
  } else {
    solids.push({ x: 0, z: -hd - t / 2, w: def.width + 2 * t, d: t, bottom: 0, top: h })
  }

  if (def.exit.facing === 'south') {
    solids.push(...splitWallWithDoor({
      alongX: true, wallCenter: hd + t / 2, wallThickness: t,
      spanStart: -hw - t, spanEnd: hw + t, doorCenter: def.exit.at.x,
      doorWidth: dw, doorHeight: dh, height: h,
    }))
  } else {
    solids.push({ x: 0, z: hd + t / 2, w: def.width + 2 * t, d: t, bottom: 0, top: h })
  }

  // Paredes oeste e leste cobrem [-hd, +hd], encostadas entre norte e sul.
  if (def.exit.facing === 'west') {
    solids.push(...splitWallWithDoor({
      alongX: false, wallCenter: -hw - t / 2, wallThickness: t,
      spanStart: -hd, spanEnd: hd, doorCenter: def.exit.at.z,
      doorWidth: dw, doorHeight: dh, height: h,
    }))
  } else {
    solids.push({ x: -hw - t / 2, z: 0, w: t, d: def.depth, bottom: 0, top: h })
  }

  if (def.exit.facing === 'east') {
    solids.push(...splitWallWithDoor({
      alongX: false, wallCenter: hw + t / 2, wallThickness: t,
      spanStart: -hd, spanEnd: hd, doorCenter: def.exit.at.z,
      doorWidth: dw, doorHeight: dh, height: h,
    }))
  } else {
    solids.push({ x: hw + t / 2, z: 0, w: t, d: def.depth, bottom: 0, top: h })
  }

  // Teto sólido no topo do cômodo (usado pela câmera; ignorado na colisão de caminhada por `bottom >= adulto.altura`).
  solids.push({ x: 0, z: 0, w: def.width + 2 * t, d: def.depth + 2 * t, bottom: h, top: h + t })
  return solids
}

function interiorDoorLeafSolid(def: InteriorDef): Solid {
  const hw = def.width / 2
  const hd = def.depth / 2
  const t = INTERIOR_WALL_THICKNESS
  const leaf = 0.06
  const dw = escala.porta.largura
  const dh = escala.porta.altura
  switch (def.exit.facing) {
    case 'north': return { x: def.exit.at.x, z: -hd - t + leaf / 2, w: dw, d: leaf, bottom: 0, top: dh }
    case 'south': return { x: def.exit.at.x, z: hd + t - leaf / 2, w: dw, d: leaf, bottom: 0, top: dh }
    case 'west': return { x: -hw - t + leaf / 2, z: def.exit.at.z, w: leaf, d: dw, bottom: 0, top: dh }
    case 'east': return { x: hw + t - leaf / 2, z: def.exit.at.z, w: leaf, d: dw, bottom: 0, top: dh }
  }
}

/** Volumes de colisão pedestre do interior (paredes + fixtures sólidos na altura do adulto). */
export function interiorWalkSolids(def: InteriorDef): Solid[] {
  const fixtureSolids = def.fixtures.filter(f => f.solid !== false).map(fixtureToSolid)
  return [...interiorWallSolids(def), ...fixtureSolids].filter(
    s => s.bottom < escala.adulto.altura && s.top > 0,
  )
}

/** Volumes de colisão da câmera interna (paredes, teto, folha da porta fechada e fixtures sólidos). */
export function interiorCameraSolids(def: InteriorDef): Solid[] {
  const fixtureSolids = def.fixtures.filter(f => f.solid !== false).map(fixtureToSolid)
  return [...interiorWallSolids(def), interiorDoorLeafSolid(def), ...fixtureSolids]
}

const interiorMaps = new WeakMap<InteriorDef, MapData>()

/** Constrói (e faz cache por referência) um `MapData` puro para reaproveitar `isBlocked`, `moveToward` e `walkingRoute`. */
export function interiorMapData(def: InteriorDef): MapData {
  let m = interiorMaps.get(def)
  if (!m) {
    const spawn = { ...def.exit.spawnAt }
    m = {
      bounds: interiorBounds(def),
      ground: def.theme.floorColor,
      boxes: [],
      props: [],
      extraSolids: interiorWalkSolids(def),
      anchors: { start: spawn },
      labels: [],
    }
    interiorMaps.set(def, m)
  }
  return m
}

/** Verifica colisão pedestre no interior usando a mesma física de `map.ts`. */
export function isInteriorBlocked(def: InteriorDef, p: Vec): boolean {
  return isBlocked(interiorMapData(def), p)
}

/** Ponto caminhável logo dentro da soleira da porta interna (para saída e validação de rota). */
export function exitApproachPoint(def: InteriorDef): Vec {
  const inset = escala.adulto.raioColisao + 0.24
  switch (def.exit.facing) {
    case 'north': return { x: def.exit.at.x, z: -def.depth / 2 + inset }
    case 'south': return { x: def.exit.at.x, z: def.depth / 2 - inset }
    case 'west': return { x: -def.width / 2 + inset, z: def.exit.at.z }
    case 'east': return { x: def.width / 2 - inset, z: def.exit.at.z }
  }
}

/** Mapear um toque na porta ou sobre um móvel interativo para sua aproximação caminhável. */
export function interiorNavigationTarget(def: InteriorDef, p: Vec): Vec {
  if (dist(p, def.exit.at) <= escala.adulto.raioColisao + 0.25) return exitApproachPoint(def)
  const fixture = def.fixtures.find(f => f.interaction && f.interactAt &&
    Math.abs(p.x - f.x) <= f.w / 2 + 1e-6 && Math.abs(p.z - f.z) <= f.d / 2 + 1e-6)
  return fixture?.interactAt ?? p
}

export function findInterior(map: MapData, interiorId: string | null | undefined): InteriorDef | null {
  if (!interiorId || !map.interiors?.length) return null
  return map.interiors.find(i => i.id === interiorId) ?? null
}

export function activeInterior(g: Game): InteriorDef | null {
  return findInterior(g.map, g.state.interior?.id)
}

/** Posição, velocidade, orientação e lugar atual de um NPC interno (usa `trabalho()` quando `work` está ativo). */
export function interiorNpcPosition(npc: InteriorNpcDef, workClock: number): InteriorNpcPose {
  if (!npc.work) {
    return { pos: { ...npc.at }, sentido: 0, velocidade: 0, facing: npc.facing }
  }
  const w = trabalho(npc.at, workClock)
  const scale = npc.work.span && Number.isFinite(npc.work.span) && npc.work.span > 0
    ? npc.work.span / rotina.meiaVolta
    : 1
  const offset = (w.pos.x - npc.at.x) * scale
  const pos: Vec = npc.work.axis === 'z'
    ? { x: npc.at.x, z: npc.at.z + offset }
    : { x: npc.at.x + offset, z: npc.at.z }
  const velocidade = w.velocidade * scale
  const atNegative = offset < 0
  // parada no meio do balcão (vitrine): olha para a frente da loja, rótulo próprio para o gesto
  const noMeio = w.posto === 'vitrine'
  const place = noMeio ? 'vitrine' : npc.work.places
    ? (atNegative ? npc.work.places.negative : npc.work.places.positive)
    : undefined
  const moving = w.sentido !== 0 && velocidade > 0.12
  const moveFacing = npc.work.axis === 'z'
    ? Math.atan2(0, w.sentido)
    : Math.atan2(w.sentido, 0)
  const idleFacing = noMeio ? npc.facing : atNegative
    ? (npc.work.facingNegative ?? npc.facing)
    : (npc.work.facingPositive ?? npc.facing)
  return {
    pos,
    sentido: w.sentido,
    velocidade,
    facing: moving ? moveFacing : idleFacing,
    ...(place ? { place } : {}),
  }
}

/** Rótulos projetáveis no espaço interno (porta de saída, NPCs e fixtures interativas). */
export function interiorLabels(def: InteriorDef, workClock = 0): InteriorLabel[] {
  return [
    { key: `interior:${def.id}:exit`, text: `🚪 ${def.exit.label}`, at: { ...def.exit.at }, y: 1.4, kind: 'exit' },
    ...def.npcs.map(npc => ({
      key: `interior:${def.id}:npc:${npc.id}`,
      text: npc.name,
      at: interiorNpcPosition(npc, workClock).pos,
      y: 2.1,
      kind: 'npc' as const,
    })),
    ...def.fixtures
      .filter(fx => Boolean(fx.interaction))
      .map(fx => ({
        key: `interior:${def.id}:fx:${fx.id}`,
        text: fx.interaction?.kind === 'order' ? `📜 ${fx.label}` : `🔍 ${fx.label}`,
        at: { x: fx.x, z: fx.z },
        y: Math.min(2.1, fx.top + 0.45),
        kind: 'fixture' as const,
      })),
  ]
}

/** Portal de interior mais próximo na rua (null se já estiver dentro de um interior ou fora de `explorar`). */
export function nearbyPortal(g: Game): NearbyPortalMatch | null {
  if (g.state.interior || g.state.phase !== 'explorar') return null
  const interiors = g.map.interiors ?? []
  let best: NearbyPortalMatch | null = null
  for (const interior of interiors) {
    const d = dist(g.state.player, interior.portal.at)
    if (d <= interior.portal.radius && (!best || d < best.distance)) {
      best = {
        interior,
        portal: interior.portal,
        label: interior.portal.label,
        distance: d,
      }
    }
  }
  return best
}

function labelForInteraction(
  interaction: InteriorInteraction,
  fallbackName: string,
  state: FlagState,
  exitLabel: string,
): string {
  switch (interaction.kind) {
    case 'exit':
      return interaction.actionLabel ?? exitLabel
    case 'inspect':
      return interaction.actionLabel
    case 'order':
      return interaction.actionLabel ?? `Abrir: ${fallbackName}`
    case 'dialog': {
      const done = Boolean(interaction.doneFlag && matchesFlag(state, interaction.doneFlag))
      if (done && interaction.fallbackInspect) {
        return interaction.actionLabel ?? `Conversar com ${fallbackName}`
      }
      return interaction.actionLabel ?? `Falar com ${fallbackName}`
    }
  }
}

/**
 * Ação contextual mais relevante no interior ativo.
 * Prioriza a saída quando rente à porta (`exit.radius`); em seguida compara NPCs e fixtures por proximidade.
 */
export function nearbyInteriorAction(g: Game): NearbyInteriorAction | null {
  const def = activeInterior(g)
  if (!def || g.state.phase !== 'explorar') return null

  const exitDist = dist(g.state.player, def.exit.at)
  if (exitDist <= def.exit.radius) {
    return {
      interior: def,
      kind: 'exit',
      targetKind: 'exit',
      targetId: `${def.id}:exit`,
      label: def.exit.label,
      at: { ...def.exit.at },
      distance: exitDist,
      interaction: { kind: 'exit', actionLabel: def.exit.label },
    }
  }

  let best: NearbyInteriorAction | null = null

  for (const npc of def.npcs) {
    if (!npc.interaction) continue
    const pos = interiorNpcPosition(npc, g.state.workClock).pos
    const d = dist(g.state.player, pos)
    const radius = npc.interactRadius ?? DEFAULT_NPC_INTERACT_RADIUS
    if (d <= radius && (!best || d < best.distance - 1e-6)) {
      best = {
        interior: def,
        kind: npc.interaction.kind,
        targetKind: 'npc',
        targetId: npc.id,
        label: labelForInteraction(npc.interaction, npc.name, g.state, def.exit.label),
        at: pos,
        distance: d,
        interaction: npc.interaction,
      }
    }
  }

  for (const fixture of def.fixtures) {
    if (!fixture.interaction) continue
    const at = fixture.interactAt ?? { x: fixture.x, z: fixture.z }
    const d = dist(g.state.player, at)
    const radius = fixture.interactRadius ?? DEFAULT_FIXTURE_INTERACT_RADIUS
    if (d <= radius && (!best || d < best.distance - 1e-6)) {
      best = {
        interior: def,
        kind: fixture.interaction.kind,
        targetKind: 'fixture',
        targetId: fixture.id,
        label: labelForInteraction(fixture.interaction, fixture.label, g.state, def.exit.label),
        at: { ...at },
        distance: d,
        interaction: fixture.interaction,
      }
    }
  }

  return best
}

/** Entra num interior declarado em `g.map.interiors`, isolando o espaço interno da rua. */
export function enterInterior(g: Game, interiorId: string): InteriorDef | null {
  const s = g.state
  if (s.interior || s.phase !== 'explorar') return null
  const def = findInterior(g.map, interiorId)
  if (!def) return null

  const returnAt = !isBlocked(g.map, def.portal.returnAt)
    ? { ...def.portal.returnAt }
    : { ...g.map.anchors.start }

  s.interior = {
    id: def.id,
    returnAt,
    returnHeading: def.portal.returnHeading,
  }
  s.player = { ...def.exit.spawnAt }
  s.target = null
  s.route = []
  s.atStation = null
  s.bubble = null
  s.closedNear = null
  s.interiorClosedNear = null
  if (!s.interiorHistory.visited.includes(def.id)) {
    s.interiorHistory.visited.push(def.id)
  }
  s.memoryRevision++
  return def
}

function nearestStreetTriggerId(g: Game, at: Vec): string | null {
  const s = g.state
  let bestActive: { id: string; d: number } | null = null
  let bestAny: { id: string; d: number } | null = null

  for (const npc of g.city.npcs) {
    // Morador conduzido por atividade: vale a posição viva (e não é gatilho de capítulo por `at`).
    const viva = g.state.posAtividade[npc.id]
    if (viva) {
      const d = dist(at, viva)
      if (d < STREET_TALK_RADIUS && (!bestAny || d < bestAny.d)) bestAny = { id: npc.id, d }
      continue
    }
    const d = dist(at, npcPos(g, npc.id))
    if (d >= STREET_TALK_RADIUS) continue
    const activeFirst = Boolean(npc.node && !(npc.done && s.flags.includes(npc.done)))
    const activeChapter = Boolean(npc.capitulos?.some(c => matchesFlag(s, c.if) && !s.flags.includes(c.done)))
    const active = matchesFlag(s, npc.if) && (activeFirst || activeChapter)
    if (active && (!bestActive || d < bestActive.d)) bestActive = { id: npc.id, d }
    if (!bestAny || d < bestAny.d) bestAny = { id: npc.id, d }
  }
  for (const sp of g.city.spots ?? []) {
    const d = dist(at, sp.at)
    if (d >= STREET_TALK_RADIUS) continue
    const active = sp.entries.some(e => matchesFlag(s, e.if))
    if (active && (!bestActive || d < bestActive.d)) bestActive = { id: sp.id, d }
    if (!bestAny || d < bestAny.d) bestAny = { id: sp.id, d }
  }
  return bestActive?.id ?? bestAny?.id ?? null
}

/** Sai do interior ativo para `returnAt` na rua e marca `closedNear` contra diálogo acidental na saída. */
export function exitInterior(g: Game): InteriorSession | null {
  const s = g.state
  if (!s.interior) return null
  const session = s.interior
  const def = findInterior(g.map, session.id)

  const returnAt = !isBlocked(g.map, session.returnAt)
    ? { ...session.returnAt }
    : def && !isBlocked(g.map, def.portal.returnAt)
      ? { ...def.portal.returnAt }
      : { ...g.map.anchors.start }

  s.interior = null
  s.player = returnAt
  s.target = null
  s.route = []
  s.node = null
  s.shown = []
  s.nodeAssists = []
  s.talking = null
  if (s.phase === 'dialogo') s.phase = 'explorar'
  s.bubble = null
  s.interiorClosedNear = null
  s.closedNear = nearestStreetTriggerId(g, returnAt)
  s.memoryRevision++

  return { id: session.id, returnAt, returnHeading: session.returnHeading }
}

/** Marca uma fixture/alvo interno como inspecionado (idempotente). */
export function markFixtureInspected(g: Game, interiorId: string, fixtureId: string): boolean {
  const iId = interiorId.trim()
  const fId = fixtureId.trim()
  if (!iId || !fId) return false
  const key = fixtureInspectKey(iId, fId)
  if (g.state.interiorHistory.inspected.includes(key)) return false
  g.state.interiorHistory.inspected.push(key)
  g.state.memoryRevision++
  return true
}

/** Verifica se uma fixture/alvo interno já foi inspecionado nesta cidade. */
export function isFixtureInspected(g: Game, interiorId: string, fixtureId: string): boolean {
  const iId = interiorId.trim()
  const fId = fixtureId.trim()
  if (!iId || !fId) return false
  return g.state.interiorHistory.inspected.includes(fixtureInspectKey(iId, fId))
}

/** Resolve o texto inspecionável aplicando a primeira variação compatível com as flags do estado. */
export function resolveInspectPayload(
  payload: InteriorInspectPayload,
  state: FlagState,
): ResolvedInspectPayload {
  const matched = payload.variants?.find(v => matchesFlag(state, v.if))
  if (!matched) {
    return {
      title: payload.title,
      ...(payload.subtitle ? { subtitle: payload.subtitle } : {}),
      ...(payload.speaker ? { speaker: payload.speaker } : {}),
      ...(payload.textDe ? { textDe: payload.textDe } : {}),
      textPt: payload.textPt,
      ...(payload.notePt ? { notePt: payload.notePt } : {}),
      ...(payload.vocab ? { vocab: payload.vocab } : {}),
    }
  }
  return {
    title: payload.title,
    ...(payload.subtitle ? { subtitle: payload.subtitle } : {}),
    ...(payload.speaker ? { speaker: payload.speaker } : {}),
    ...(matched.textDe ?? payload.textDe ? { textDe: matched.textDe ?? payload.textDe } : {}),
    textPt: matched.textPt,
    ...(matched.notePt ?? payload.notePt ? { notePt: matched.notePt ?? payload.notePt } : {}),
    ...(payload.vocab ? { vocab: payload.vocab } : {}),
    matchedVariant: matched,
  }
}

/** Despacha uma ação interna pelo contrato `InteriorHost`, sem acoplar UI, encomendas ou pedagogia. */
export function executeInteriorAction(
  g: Game,
  action: NearbyInteriorAction,
  host: InteriorHost,
): boolean {
  // Um clique pode chegar depois de uma troca de espaço, movimento ou diálogo.
  // Nunca execute um alvo do HUD antigo (nem aceite a interação guardada nele).
  const current = nearbyInteriorAction(g)
  if (!current || current.interior.id !== action.interior.id ||
      current.targetKind !== action.targetKind || current.targetId !== action.targetId) return false
  const { interaction, interior, targetId } = current
  switch (interaction.kind) {
    case 'exit':
      host.exit({ interior })
      host.onChanged?.()
      return true
    case 'order':
      host.openOrder({
        orderId: interaction.orderId,
        interior,
        sourceId: targetId,
        ...(interaction.actionLabel ? { actionLabel: interaction.actionLabel } : {}),
      })
      host.onChanged?.()
      return true
    case 'inspect': {
      const newlyMarked = markFixtureInspected(g, interior.id, interaction.id)
      const payload = resolveInspectPayload(interaction.payload, g.state)
      host.openInspect({ id: interaction.id, interior, sourceId: targetId, payload, alreadyInspected: !newlyMarked })
      host.onChanged?.()
      return true
    }
    case 'dialog': {
      // Capítulos do morador (enredo): se o mesmo morador da rua tem um capítulo ativo, ele acontece aqui dentro.
      const moradorRua = g.city.npcs.find(n => n.id === targetId)
      const cap = moradorRua ? capituloAtual(g.state, moradorRua) : null
      if (cap && cap.node !== interaction.node) {
        host.openDialog({ node: cap.node, speakerId: interaction.speakerId, interior, sourceId: targetId })
        host.onChanged?.()
        return true
      }
      const done = Boolean(interaction.doneFlag && matchesFlag(g.state, interaction.doneFlag))
      if (done && interaction.fallbackInspect) {
        const newlyMarked = markFixtureInspected(g, interior.id, targetId)
        const payload = resolveInspectPayload(interaction.fallbackInspect, g.state)
        host.openInspect({ id: targetId, interior, sourceId: targetId, payload, alreadyInspected: !newlyMarked })
        host.onChanged?.()
        return true
      }
      host.openDialog({
        node: interaction.node,
        speakerId: interaction.speakerId,
        interior,
        sourceId: targetId,
        ...(interaction.doneFlag ? { doneFlag: interaction.doneFlag } : {}),
        ...(interaction.fallbackInspect
          ? { fallbackInspect: resolveInspectPayload(interaction.fallbackInspect, g.state) }
          : {}),
      })
      host.onChanged?.()
      return true
    }
  }
}

function cleanIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const out: string[] = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const clean = item.trim()
    if (!clean || PROTOTYPE_KEYS.has(clean) || out.includes(clean)) continue
    out.push(clean)
  }
  return out
}

function cleanVec(raw: unknown): Vec | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const v = raw as { x?: unknown; z?: unknown }
  if (typeof v.x !== 'number' || typeof v.z !== 'number') return null
  if (!Number.isFinite(v.x) || !Number.isFinite(v.z)) return null
  return { x: v.x, z: v.z }
}

/** Sanitiza dados persistidos de interiores de uma cidade (tolerante a saves corrompidos ou parciais). */
export function sanitizeCityInteriors(raw: unknown): SavedCityInteriors {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { visited: [], inspected: [] }
  }
  const obj = raw as Record<string, unknown>
  const visited = cleanIdList(obj.visited)
  const inspected = cleanIdList(obj.inspected)
  let active: SavedActiveInterior | undefined

  if (obj.active && typeof obj.active === 'object' && !Array.isArray(obj.active)) {
    const a = obj.active as Record<string, unknown>
    const id = typeof a.id === 'string' ? a.id.trim() : ''
    const player = cleanVec(a.player) ?? cleanVec(a.at)
    const returnAt = cleanVec(a.returnAt)
    const returnHeading = typeof a.returnHeading === 'number' && Number.isFinite(a.returnHeading) ? a.returnHeading : 0
    if (id && !PROTOTYPE_KEYS.has(id) && player && returnAt) {
      active = { id, player, returnAt, returnHeading }
    }
  }

  return {
    ...(active ? { active } : {}),
    visited,
    inspected,
  }
}

export function hasCityInteriorsData(saved: SavedCityInteriors): boolean {
  return Boolean(saved.active || saved.visited.length > 0 || saved.inspected.length > 0)
}

/** Normaliza o mapa de interiores por cidade para `SavedState.interiors` (omite cidades vazias). */
export function normalizeInteriorsMap(raw: unknown): Record<string, SavedCityInteriors> {
  const out: Record<string, SavedCityInteriors> = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [cityId, entry] of Object.entries(raw as Record<string, unknown>)) {
    const key = cityId.trim().toLowerCase()
    if (!key || PROTOTYPE_KEYS.has(key)) continue
    const clean = sanitizeCityInteriors(entry)
    if (hasCityInteriorsData(clean)) out[key] = clean
  }
  return out
}

/** Extrai o estado persistível de interiores do `Game` atual (null quando vazio). */
export function captureCityInteriors(g: Game): SavedCityInteriors | null {
  const s = g.state
  const clean = sanitizeCityInteriors({
    ...(s.interior
      ? {
          active: {
            id: s.interior.id,
            player: { ...s.player },
            returnAt: { ...s.interior.returnAt },
            returnHeading: s.interior.returnHeading,
          },
        }
      : {}),
    visited: s.interiorHistory.visited,
    inspected: s.interiorHistory.inspected,
  })
  return hasCityInteriorsData(clean) ? clean : null
}

/** Remove apenas a sessão ativa de interior (ex.: "Nova visita"), preservando histórico se existir. */
export function clearActiveCityInteriors(saved: SavedCityInteriors | undefined | null): SavedCityInteriors | null {
  if (!saved) return null
  const clean = sanitizeCityInteriors({ visited: saved.visited, inspected: saved.inspected })
  return hasCityInteriorsData(clean) ? clean : null
}

/**
 * Restaura a sessão de interior a partir do save de uma cidade com fallbacks seguros:
 * - ID inexistente no mapa → volta para a rua preservando `visited`/`inspected`.
 * - Posição salva bloqueada no interior → reposiciona em `def.exit.spawnAt`.
 * - `returnAt` bloqueado ou distante da fachada atual → usa `def.portal.returnAt`.
 */
export function restoreInteriorSession(
  map: MapData,
  saved: SavedCityInteriors | undefined | null,
): {
  interior: InteriorSession | null
  player: Vec | null
  history: { visited: string[]; inspected: string[] }
} {
  const clean = sanitizeCityInteriors(saved)
  const history = { visited: [...clean.visited], inspected: [...clean.inspected] }
  if (!clean.active) return { interior: null, player: null, history }

  const def = findInterior(map, clean.active.id)
  if (!def) return { interior: null, player: null, history }

  const iMap = interiorMapData(def)
  const player = !isBlocked(iMap, clean.active.player)
    ? { ...clean.active.player }
    : { ...def.exit.spawnAt }
  // Um preview antigo pode ter salvo um ponto caminhável, mas na escala anterior da rua.
  // A saída precisa continuar junto à fachada atual.
  const validReturn = !isBlocked(map, clean.active.returnAt) &&
    dist(clean.active.returnAt, def.portal.returnAt) <= def.portal.radius
  const returnAt = validReturn
    ? { ...clean.active.returnAt }
    : !isBlocked(map, def.portal.returnAt)
      ? { ...def.portal.returnAt }
      : { ...map.anchors.start }
  const returnHeading = validReturn
    ? clean.active.returnHeading
    : def.portal.returnHeading

  if (!history.visited.includes(def.id)) history.visited.push(def.id)

  return {
    interior: { id: def.id, returnAt, returnHeading },
    player,
    history,
  }
}

function inRange(value: number, [min, max]: readonly [number, number]): boolean {
  return Number.isFinite(value) && value >= min - 1e-6 && value <= max + 1e-6
}

function measureDoorOpening(def: InteriorDef, wallSolids: Solid[]): { width: number; height: number } {
  const hw = def.width / 2
  const hd = def.depth / 2
  const t = INTERIOR_WALL_THICKNESS
  const alongX = def.exit.facing === 'north' || def.exit.facing === 'south'
  const plane = def.exit.facing === 'north'
    ? -hd - t / 2
    : def.exit.facing === 'south'
      ? hd + t / 2
      : def.exit.facing === 'west'
        ? -hw - t / 2
        : hw + t / 2
  const doorCenter = alongX ? def.exit.at.x : def.exit.at.z

  const onDoorWall = wallSolids.filter(s => {
    if (s.bottom >= def.height - 1e-5) return false
    const center = alongX ? s.z : s.x
    const thick = alongX ? s.d : s.w
    return center - thick / 2 <= plane + 1e-5 && center + thick / 2 >= plane - 1e-5
  })

  const leftEdges = onDoorWall
    .filter(s => s.bottom < 0.01 && (alongX ? s.x + s.w / 2 : s.z + s.d / 2) <= doorCenter + 1e-5)
    .map(s => (alongX ? s.x + s.w / 2 : s.z + s.d / 2))
  const rightEdges = onDoorWall
    .filter(s => s.bottom < 0.01 && (alongX ? s.x - s.w / 2 : s.z - s.d / 2) >= doorCenter - 1e-5)
    .map(s => (alongX ? s.x - s.w / 2 : s.z - s.d / 2))
  const lintels = onDoorWall
    .filter(s => {
      const lo = alongX ? s.x - s.w / 2 : s.z - s.d / 2
      const hi = alongX ? s.x + s.w / 2 : s.z + s.d / 2
      return s.bottom > 0.01 && lo <= doorCenter + 1e-5 && hi >= doorCenter - 1e-5
    })
    .map(s => s.bottom)

  const left = leftEdges.length ? Math.max(...leftEdges) : NaN
  const right = rightEdges.length ? Math.min(...rightEdges) : NaN
  const lintel = lintels.length ? Math.min(...lintels) : NaN
  return { width: right - left, height: lintel }
}

function findReachableApproach(iMap: MapData, spawnAt: Vec, center: Vec, maxRadius: number): Vec | null {
  const candidates: Vec[] = []
  if (!isBlocked(iMap, center)) candidates.push(center)
  for (const r of [0.4, 0.8, 1.2, 1.6, 2.0, Math.max(0.2, maxRadius - 0.15)]) {
    if (r > maxRadius + 1e-6) continue
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16
      const p = { x: center.x + Math.cos(a) * r, z: center.z + Math.sin(a) * r }
      if (!isBlocked(iMap, p)) candidates.push(p)
    }
  }
  for (const pt of candidates) {
    const route = walkingRoute(iMap, spawnAt, pt)
    if (route.length > 0 && dist(route[route.length - 1], pt) <= 0.25) return pt
  }
  return null
}

/**
 * Validação estrutural completa de um interior:
 * - portal e retorno caminháveis na rua;
 * - porta e pé-direito dentro de `escala.limites`;
 * - `spawnAt` e aproximação da saída livres e conectados;
 * - altura de balcões em `escala.limites.balcaoM`;
 * - corredores livres `>= 2 * raioColisao + 0.12` (sem frestas estreitas);
 * - NPCs e ciclo inteiro de `trabalho` sem colidir com nenhum sólido;
 * - todas as fixtures e NPCs interativos alcançáveis via `walkingRoute` a partir de `spawnAt`.
 */
export function validateInteriorDef(
  def: InteriorDef,
  streetMap: MapData,
  city?: CityContent,
): InteriorValidationResult {
  const errors: InteriorValidationIssue[] = []
  const fail = (code: string, message: string) => errors.push({ code, message })

  if (!def.id?.trim()) fail('interior-id-missing', 'interior sem id')
  if (!def.cityId?.trim()) fail('interior-city-missing', 'interior sem cityId')
  if (city && def.cityId !== city.id) {
    fail('interior-city-mismatch', `interior "${def.id}" aponta para cidade "${def.cityId}" (esperado "${city.id}")`)
  }
  if (!def.name?.trim()) fail('interior-name-missing', `interior "${def.id}" sem nome`)
  if (!Number.isFinite(def.width) || def.width <= 2) fail('interior-width', `largura inválida: ${def.width}`)
  if (!Number.isFinite(def.depth) || def.depth <= 2) fail('interior-depth', `profundidade inválida: ${def.depth}`)
  if (!inRange(def.height, escala.limites.andarM)) {
    fail('interior-height', `pé-direito ${def.height} m fora de escala.limites.andarM [${escala.limites.andarM.join(', ')}]`)
  }

  // Portal e retorno caminháveis na rua
  if (isBlocked(streetMap, def.portal.at)) {
    fail('portal-blocked', `portal "${def.id}" (${def.portal.at.x}, ${def.portal.at.z}) está bloqueado na rua`)
  }
  if (isBlocked(streetMap, def.portal.returnAt)) {
    fail('return-blocked', `returnAt de "${def.id}" (${def.portal.returnAt.x}, ${def.portal.returnAt.z}) está bloqueado na rua`)
  }
  if (!(def.portal.radius > 0)) fail('portal-radius', `portal.radius deve ser positivo em "${def.id}"`)
  if (!(def.exit.radius > 0)) fail('exit-radius', `exit.radius deve ser positivo em "${def.id}"`)

  // Porta nas dimensões reais (medida diretamente nos sólidos das paredes)
  const expectedWallCoord = def.exit.facing === 'north'
    ? -def.depth / 2
    : def.exit.facing === 'south'
      ? def.depth / 2
      : def.exit.facing === 'west'
        ? -def.width / 2
        : def.width / 2
  const actualExitCoord = def.exit.facing === 'north' || def.exit.facing === 'south' ? def.exit.at.z : def.exit.at.x
  if (Math.abs(actualExitCoord - expectedWallCoord) > 0.45) {
    fail('exit-off-wall', `exit.at não está junto à parede ${def.exit.facing} de "${def.id}"`)
  }
  const wallSolids = interiorWallSolids(def)
  const door = measureDoorOpening(def, wallSolids)
  if (!inRange(door.width, escala.limites.portaLarguraM)) {
    fail('door-width', `vão da porta (${door.width.toFixed(2)} m) fora de escala.limites.portaLarguraM`)
  }
  if (!inRange(door.height, escala.limites.portaAlturaM)) {
    fail('door-height', `altura da porta (${door.height.toFixed(2)} m) fora de escala.limites.portaAlturaM`)
  }

  const iMap = interiorMapData(def)
  const bounds = interiorBounds(def)

  // Spawn e aproximação da saída
  if (isBlocked(iMap, def.exit.spawnAt)) {
    fail('spawn-blocked', `spawnAt (${def.exit.spawnAt.x}, ${def.exit.spawnAt.z}) está bloqueado em "${def.id}"`)
  }
  const exitApproach = exitApproachPoint(def)
  if (isBlocked(iMap, exitApproach)) {
    fail('exit-blocked', `aproximação da saída (${exitApproach.x.toFixed(2)}, ${exitApproach.z.toFixed(2)}) bloqueada em "${def.id}"`)
  } else if (dist(exitApproach, def.exit.at) > def.exit.radius) {
    fail('exit-radius-short', `exit.radius (${def.exit.radius}) não alcança o ponto caminhável da porta`)
  } else if (!isBlocked(iMap, def.exit.spawnAt)) {
    const routeToExit = walkingRoute(iMap, def.exit.spawnAt, exitApproach)
    if (!routeToExit.length || dist(routeToExit[routeToExit.length - 1], exitApproach) > 0.25) {
      fail('exit-unreachable', `saída não alcançável via walkingRoute a partir de spawnAt em "${def.id}"`)
    }
  }

  // Fixtures: limites, altura de balcão, corredores livres e alcançabilidade
  const seenFixtures = new Set<string>()
  const walkFixtures: InteriorFixtureDef[] = []
  for (const f of def.fixtures) {
    if (!f.id?.trim()) fail('fixture-id-missing', `fixture sem id em "${def.id}"`)
    else if (seenFixtures.has(f.id)) fail('fixture-duplicate', `fixture duplicada "${f.id}" em "${def.id}"`)
    else seenFixtures.add(f.id)

    if (f.w <= 0 || f.d <= 0 || f.top <= f.bottom) {
      fail('fixture-dimensions', `dimensões inválidas na fixture "${f.id}"`)
    }
    if (
      f.x - f.w / 2 < bounds.minX - 0.02 || f.x + f.w / 2 > bounds.maxX + 0.02
      || f.z - f.d / 2 < bounds.minZ - 0.02 || f.z + f.d / 2 > bounds.maxZ + 0.02
      || f.top > def.height + 0.02
    ) {
      fail('fixture-out-of-bounds', `fixture "${f.id}" extrapola o cômodo "${def.id}"`)
    }
    if (f.kind === 'balcao' && !inRange(f.top, escala.limites.balcaoM)) {
      fail('counter-height', `balcão "${f.id}" com altura ${f.top} m fora de escala.limites.balcaoM [${escala.limites.balcaoM.join(', ')}]`)
    }
    if (f.solid !== false && f.bottom < escala.adulto.altura && f.top > 0) {
      walkFixtures.push(f)
    }

    if (f.interaction) {
      if (city && f.interaction.kind === 'dialog') {
        for (const level of LEVELS) {
          if (!city.dialog[level]?.[f.interaction.node]) {
            fail('dialog-node-missing', `fixture "${f.id}" aponta para nó inexistente "${f.interaction.node}" em ${city.id}/${level}`)
          }
        }
      }
      if (!isBlocked(iMap, def.exit.spawnAt)) {
        const radius = f.interactRadius ?? DEFAULT_FIXTURE_INTERACT_RADIUS
        if (f.interactAt) {
          if (isBlocked(iMap, f.interactAt)) {
            fail('fixture-interact-blocked', `interactAt da fixture "${f.id}" está bloqueado`)
          } else {
            const route = walkingRoute(iMap, def.exit.spawnAt, f.interactAt)
            if (!route.length || dist(route[route.length - 1], f.interactAt) > 0.25) {
              fail('fixture-unreachable', `fixture "${f.id}" não é alcançável via walkingRoute a partir de spawnAt`)
            }
          }
        } else {
          const approach = findReachableApproach(iMap, def.exit.spawnAt, { x: f.x, z: f.z }, radius)
          if (!approach) {
            fail('fixture-unreachable', `fixture "${f.id}" não possui aproximação alcançável via walkingRoute`)
          }
        }
      }
    }
  }

  // Corredores livres >= 2 * raioColisao + 0.12 (evita frestas estreitas; encostado na parede <= 0.05 é permitido)
  for (let i = 0; i < walkFixtures.length; i++) {
    const a = walkFixtures[i]
    const wallGaps: [string, number][] = [
      ['parede oeste', (a.x - a.w / 2) - bounds.minX],
      ['parede leste', bounds.maxX - (a.x + a.w / 2)],
      ['parede norte', (a.z - a.d / 2) - bounds.minZ],
      ['parede sul', bounds.maxZ - (a.z + a.d / 2)],
    ]
    for (const [wallName, gap] of wallGaps) {
      if (gap > FLUSH_TOLERANCE && gap < MIN_INTERIOR_CORRIDOR - 1e-6) {
        fail(
          'narrow-corridor',
          `corredor estreito (${gap.toFixed(2)} m < ${MIN_INTERIOR_CORRIDOR.toFixed(2)} m) entre "${a.id}" e ${wallName}`,
        )
      }
    }
    for (let j = i + 1; j < walkFixtures.length; j++) {
      const b = walkFixtures[j]
      const gx = Math.max(0, Math.abs(a.x - b.x) - (a.w + b.w) / 2)
      const gz = Math.max(0, Math.abs(a.z - b.z) - (a.d + b.d) / 2)
      const gap = Math.hypot(gx, gz)
      const overlapX = (a.w + b.w) / 2 - Math.abs(a.x - b.x)
      const overlapZ = (a.d + b.d) / 2 - Math.abs(a.z - b.z)
      if (overlapX > 0.01 && overlapZ > 0.01) {
        fail('fixture-overlap', `fixtures sólidas "${a.id}" e "${b.id}" se sobrepõem`)
      } else if (gap > FLUSH_TOLERANCE && gap < MIN_INTERIOR_CORRIDOR - 1e-6) {
        fail(
          'narrow-corridor',
          `corredor estreito (${gap.toFixed(2)} m < ${MIN_INTERIOR_CORRIDOR.toFixed(2)} m) entre "${a.id}" e "${b.id}"`,
        )
      }
    }
  }

  // NPCs e ciclo completo de trabalho sem colisão
  const seenNpcs = new Set<string>()
  const workCycle = 2 * (rotina.parada + (rotina.meiaVolta * 2) / rotina.velocidade)
  for (const npc of def.npcs) {
    if (!npc.id?.trim()) fail('npc-id-missing', `NPC sem id em "${def.id}"`)
    else if (seenNpcs.has(npc.id)) fail('npc-duplicate', `NPC duplicado "${npc.id}" em "${def.id}"`)
    else seenNpcs.add(npc.id)

    if (isBlocked(iMap, npc.at)) {
      fail('npc-blocked', `NPC "${npc.id}" em (${npc.at.x}, ${npc.at.z}) colide com sólido ou parede em "${def.id}"`)
    }
    if (npc.work) {
      for (let t = 0; t <= workCycle + 0.05; t += 0.05) {
        const pose = interiorNpcPosition(npc, t)
        if (isBlocked(iMap, pose.pos)) {
          fail(
            'npc-work-collision',
            `rotina de "${npc.id}" colide em t=${t.toFixed(2)}s (${pose.pos.x.toFixed(2)}, ${pose.pos.z.toFixed(2)})`,
          )
          break
        }
      }
    }
    if (npc.interaction) {
      if (city && npc.interaction.kind === 'dialog') {
        for (const level of LEVELS) {
          if (!city.dialog[level]?.[npc.interaction.node]) {
            fail('dialog-node-missing', `NPC "${npc.id}" aponta para nó inexistente "${npc.interaction.node}" em ${city.id}/${level}`)
          }
        }
      }
      if (!isBlocked(iMap, def.exit.spawnAt)) {
        const radius = npc.interactRadius ?? DEFAULT_NPC_INTERACT_RADIUS
        const approach = findReachableApproach(iMap, def.exit.spawnAt, npc.at, radius)
        if (!approach) {
          fail('npc-unreachable', `NPC "${npc.id}" não possui ponto alcançável ao alcance de interação em "${def.id}"`)
        }
      }
    }
  }

  return { ok: errors.length === 0, errors }
}
