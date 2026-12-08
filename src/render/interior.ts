// Kit 3D reutilizável de interiores e gerenciador sob demanda (issue #98).
// Tudo aqui é orientado a dados (`InteriorDef`) e compartilha os mesmos volumes `Solid`
// entre arquitetura, mobília, colisão do jogador e câmera interna.
import * as THREE from 'three'
import { comportamento, sementeDe, type Comportamento, type Gesto } from '../core/comportamento.ts'
import { sideAngle, type Side, type Solid } from '../core/entrada.ts'
import { escala } from '../core/escala.ts'
import { interiorNpcPosition, type InteriorNpcDef as NpcInternoNucleo } from '../core/interiores.ts'
import type { NpcDef, Vec } from '../core/types.ts'
import { elenco, type Papel } from '../content/elenco.ts'
import { animador, type Animar } from './animador.ts'
import { streetCamera } from './camera.ts'
import { ator, marco, objeto, type Ator } from './modelo.ts'
import { person } from './person.ts'
import { aplicarDirecao } from './rtl.ts'
import { mapaParedeDe, objetoMaoDe, textoQuadroDe, type MapaParede } from './pacote.ts'

export type FixtureKind = 'balcao' | 'estante' | 'vitrine' | 'mesa' | 'forno' | 'quadro'
export type FixtureStock = 'paes' | 'livros' | 'gravuras' | 'mapas' | 'cardapio' | 'nenhum'
export type FloorPattern = 'ladrilho' | 'madeira'

export interface InteriorBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface InteriorTheme {
  id: string
  floorPattern: FloorPattern
  floorColor: string
  floorAccent: string
  floorTextureUrl?: string
  wallColor: string
  wainscotColor: string
  ceilingColor: string
  beamColor: string
  woodColor: string
  trimColor: string
  accentColor: string
  background: string
  fogColor: string
  ambientSky: string
  ambientGround: string
  lampColor: string
  lampIntensity: number
  cameraDistance: number
  cameraPortraitDistance: number
}

export interface InteriorFixture {
  id: string
  kind: FixtureKind
  label?: string
  /** Volume sólido único usado por render, colisão e câmera. */
  solid: Solid
  facing?: number | Side
  stock?: FixtureStock
  vitrine?: boolean
  text?: string
  /** Mapa de parede declarativo: pontos (coords normalizadas 0..1) e legenda; sem isto, neutro. */
  mapa?: MapaParede
  color?: string
  collides?: boolean
  /** Peça pintada (public/modelos/<modelo>.glb) no lugar do desenho procedural. */
  modelo?: string
}

export interface InteriorNpcWorkConfig {
  axis: 'x' | 'z'
  span?: number
  places?: { negative: string; positive: string }
  facingNegative?: number
  facingPositive?: number
}

export interface InteriorNpcDef extends Omit<NpcDef, 'work'> {
  work?: boolean | InteriorNpcWorkConfig
  facing?: number
}

export interface InteriorExit {
  at: Vec
  side: Side
  width?: number
  height?: number
}

export interface InteriorEntrance {
  at: Vec
  side?: Side
  label?: string
  sign?: string
  returnAt?: Vec
  returnHeading?: number
  buildingName?: string
}

export interface InteriorDef {
  id: string
  name: string
  bounds?: InteriorBounds
  w?: number
  d?: number
  h?: number
  wallThickness?: number
  theme?: 'padaria' | 'antiquario' | Partial<InteriorTheme>
  spawn: Vec
  spawnHeading?: number
  exit: InteriorExit
  entrance?: InteriorEntrance
  fixtures: readonly InteriorFixture[]
  npcs: readonly InteriorNpcDef[]
}

export interface InteriorSession {
  id: string
  returnPos: Vec
  returnHeading: number
  spawnPos?: Vec
  spawnHeading?: number
}

export interface InteriorUpdateContext {
  t: number
  workClock: number
  player: Vec
  phase: string
  talking: string | null
  /** morador na conversa livre aberta (main.ts → State.conversaCom) */
  conversaCom?: string | null
}

export interface InteriorBuildOptions {
  loadModel?: typeof objeto
  loadActor?: typeof ator
  loadTexture?: (url: string) => THREE.Texture | null
}

export interface ResolvedRoom {
  bounds: InteriorBounds
  w: number
  d: number
  h: number
  cx: number
  cz: number
  wallThickness: number
  exit: { at: Vec; side: Side; width: number; height: number }
}

export interface InteriorNpcRuntime {
  def: InteriorNpcDef
  group: THREE.Group
  mesh: THREE.Object3D
  ator: Ator | null
  animar: Animar | null
  mente: Comportamento | null
  lastGesto: Gesto | null
  lastLugar: string | null
}

export interface InteriorResourceStats {
  meshes: number
  geometries: number
  materials: number
  textures: number
}

export interface InteriorSceneInstance {
  id: string
  def: InteriorDef
  room: ResolvedRoom
  theme: InteriorTheme
  root: THREE.Group
  pickWalls: THREE.Object3D[]
  references: Record<string, THREE.Box3>
  npcs: InteriorNpcRuntime[]
  update(ctx: InteriorUpdateContext, dt: number): void
  ready(): Promise<void>
  stats(): InteriorResourceStats
  dispose(): void
}

export interface ActiveInterior {
  id: string
  def: InteriorDef
  room: ResolvedRoom
  theme: InteriorTheme
  scene: InteriorSceneInstance
  rig: ReturnType<typeof streetCamera>
}

export interface InteriorManagerStats extends InteriorResourceStats {
  loadedInteriors: number
  activeId: string | null
  byInterior: Record<string, InteriorResourceStats>
}

export const INTERIOR_THEMES: Record<'padaria' | 'antiquario', InteriorTheme> = {
  padaria: {
    id: 'padaria',
    floorPattern: 'ladrilho',
    floorColor: '#c78c5d',
    floorAccent: '#b07145',
    wallColor: '#f1e2c8',
    wainscotColor: '#8d5b34',
    ceilingColor: '#ebd9bd',
    beamColor: '#5c3b24',
    woodColor: '#9c683e',
    trimColor: '#6d4528',
    accentColor: '#c94f3d',
    background: '#3d2a1e',
    fogColor: '#4c3525',
    ambientSky: '#fff0d4',
    ambientGround: '#9b7454',
    lampColor: '#ffcf86',
    lampIntensity: 1.85,
    cameraDistance: 2.55,
    cameraPortraitDistance: 2.85,
  },
  antiquario: {
    id: 'antiquario',
    floorPattern: 'madeira',
    floorColor: '#634530',
    floorAccent: '#4d3423',
    wallColor: '#dfd2b6',
    wainscotColor: '#4f3524',
    ceilingColor: '#d3c4a6',
    beamColor: '#3a2518',
    woodColor: '#5d3c27',
    trimColor: '#3f281a',
    accentColor: '#3c5c4b',
    background: '#2a211b',
    fogColor: '#352a22',
    ambientSky: '#f7e6c6',
    ambientGround: '#6f5540',
    lampColor: '#ffd48f',
    lampIntensity: 1.65,
    cameraDistance: 2.45,
    cameraPortraitDistance: 2.75,
  },
}

const SIDES: readonly Side[] = ['north', 'south', 'east', 'west']
const DEFAULT_WALL_THICKNESS = 0.24
const DEFAULT_CEILING_HEIGHT = 3.2

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null
}

function asNumber(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}

function asString(v: unknown): string | undefined {
  return typeof v === 'string' && v.length > 0 ? v : undefined
}

function asSide(v: unknown): Side | undefined {
  return typeof v === 'string' && (SIDES as readonly string[]).includes(v) ? (v as Side) : undefined
}

function asVec(v: unknown): Vec | undefined {
  if (!isRecord(v)) return undefined
  const x = asNumber(v.x), z = asNumber(v.z)
  return x !== undefined && z !== undefined ? { x, z } : undefined
}

function virar(o: THREE.Object3D, alvo: number, dt: number, taxa = 8) {
  const d = Math.atan2(Math.sin(alvo - o.rotation.y), Math.cos(alvo - o.rotation.y))
  o.rotation.y += d * (1 - Math.exp(-taxa * Math.max(0, dt)))
}

/** Direção (+Z local) apontando da parede para dentro do cômodo. */
function inwardAngle(side: Side): number {
  switch (side) {
    case 'north': return 0
    case 'south': return Math.PI
    case 'west': return Math.PI / 2
    case 'east': return -Math.PI / 2
  }
}

export function resolveInteriorTheme(def: InteriorDef): InteriorTheme {
  const raw = def.theme
  const rec: Record<string, unknown> | undefined = isRecord(raw) ? (raw as Record<string, unknown>) : undefined
  const rawId = typeof raw === 'string' ? raw : asString(rec?.id) ?? asString(rec?.kind)
  const floorPatternRaw = asString(rec?.floorPattern) ?? asString(rec?.floorStyle) ?? asString(rec?.piso) ?? asString(rec?.floor)
  const presetKey: 'padaria' | 'antiquario' =
    rawId ? (rawId.includes('antiq') || rawId.includes('livro') ? 'antiquario' : 'padaria')
      : floorPatternRaw === 'madeira' ? 'antiquario' : 'padaria'
  const base = INTERIOR_THEMES[presetKey]
  if (!rec) return { ...base }
  const floorPattern: FloorPattern =
    floorPatternRaw === 'madeira' || floorPatternRaw === 'ladrilho' ? floorPatternRaw : base.floorPattern
  return {
    ...base,
    ...(raw as Partial<InteriorTheme>),
    id: rawId ?? base.id,
    floorPattern,
    floorColor: asString(rec.floorColor) ?? asString(rec.corPiso) ?? base.floorColor,
    wallColor: asString(rec.wallColor) ?? asString(rec.parede) ?? asString(rec.wall) ?? base.wallColor,
    ceilingColor: asString(rec.ceilingColor) ?? asString(rec.teto) ?? asString(rec.ceiling) ?? base.ceilingColor,
    woodColor: asString(rec.woodColor) ?? asString(rec.madeira) ?? asString(rec.wood) ?? base.woodColor,
    background: asString(rec.background) ?? asString(rec.backdropHex) ?? asString(rec.fundo) ?? base.background,
    fogColor: asString(rec.fogColor) ?? asString(rec.backdropHex) ?? asString(rec.neblina) ?? asString(rec.fog) ?? base.fogColor,
    ambientSky: asString(rec.ambientSky) ?? asString(rec.ambientHex) ?? base.ambientSky,
    lampColor: asString(rec.lampColor) ?? asString(rec.keyHex) ?? base.lampColor,
    cameraDistance: asNumber(rec.cameraDistance) ?? asNumber(rec.distancia) ?? base.cameraDistance,
    cameraPortraitDistance:
      asNumber(rec.cameraPortraitDistance)
      ?? asNumber(rec.cameraDistancePortrait)
      ?? asNumber(rec.distanciaRetrato)
      ?? base.cameraPortraitDistance,
  }
}

export function resolveInteriorRoom(def: InteriorDef): ResolvedRoom {
  const bounds: InteriorBounds = def.bounds
    ? { ...def.bounds }
    : {
        minX: -(def.w ?? 6.8) / 2,
        maxX: (def.w ?? 6.8) / 2,
        minZ: -(def.d ?? 5.6) / 2,
        maxZ: (def.d ?? 5.6) / 2,
      }
  const w = bounds.maxX - bounds.minX
  const d = bounds.maxZ - bounds.minZ
  const h = def.h ?? DEFAULT_CEILING_HEIGHT
  const cx = (bounds.minX + bounds.maxX) / 2
  const cz = (bounds.minZ + bounds.maxZ) / 2
  const wallThickness = def.wallThickness ?? DEFAULT_WALL_THICKNESS
  const side = def.exit?.side ?? 'south'
  const width = def.exit?.width ?? escala.porta.largura
  const height = def.exit?.height ?? escala.porta.altura
  const defaultExitAt: Vec =
    side === 'south' ? { x: cx, z: bounds.maxZ }
      : side === 'north' ? { x: cx, z: bounds.minZ }
        : side === 'east' ? { x: bounds.maxX, z: cz }
          : { x: bounds.minX, z: cz }
  const at = def.exit?.at ?? defaultExitAt
  return { bounds, w, d, h, cx, cz, wallThickness, exit: { at, side, width, height } }
}

/**
 * Quatro paredes do cômodo derivadas dos limites internos, com o vão exato da porta
 * (`escala.porta.largura` × `escala.porta.altura`) recortado na parede de saída.
 */
export function interiorWallSolids(def: InteriorDef): Solid[] {
  const room = resolveInteriorRoom(def)
  const { minX, maxX, minZ, maxZ } = room.bounds
  const { h, wallThickness: t, exit } = room
  const solids: Solid[] = []

  const addSplitWall = (side: Side) => {
    const alongX = side === 'north' || side === 'south'
    const min = alongX ? minX - t : minZ
    const max = alongX ? maxX + t : maxZ
    const wallCenter =
      side === 'north' ? minZ - t / 2
        : side === 'south' ? maxZ + t / 2
          : side === 'west' ? minX - t / 2
            : maxX + t / 2
    const doorPos = alongX ? exit.at.x : exit.at.z
    const dMin = Math.max(min, doorPos - exit.width / 2)
    const dMax = Math.min(max, doorPos + exit.width / 2)
    const pushSeg = (a: number, b: number, bottom: number, top: number) => {
      const span = b - a
      if (span <= 1e-4 || top <= bottom) return
      const mid = (a + b) / 2
      solids.push(
        alongX
          ? { x: mid, z: wallCenter, w: span, d: t, bottom, top }
          : { x: wallCenter, z: mid, w: t, d: span, bottom, top },
      )
    }
    pushSeg(min, dMin, 0, h)
    pushSeg(dMax, max, 0, h)
    pushSeg(dMin, dMax, exit.height, h)
  }

  const addSolidWall = (side: Side) => {
    if (side === 'north') solids.push({ x: room.cx, z: minZ - t / 2, w: room.w + 2 * t, d: t, bottom: 0, top: h })
    else if (side === 'south') solids.push({ x: room.cx, z: maxZ + t / 2, w: room.w + 2 * t, d: t, bottom: 0, top: h })
    else if (side === 'west') solids.push({ x: minX - t / 2, z: room.cz, w: t, d: room.d, bottom: 0, top: h })
    else solids.push({ x: maxX + t / 2, z: room.cz, w: t, d: room.d, bottom: 0, top: h })
  }

  for (const side of SIDES) {
    if (side === exit.side) addSplitWall(side)
    else addSolidWall(side)
  }
  return solids
}

/** Folha/vedação física do vão da porta para impedir travessia da câmera e do jogador. */
export function interiorDoorBackingSolid(def: InteriorDef): Solid {
  const room = resolveInteriorRoom(def)
  const { minX, maxX, minZ, maxZ } = room.bounds
  const { wallThickness: t, exit } = room
  if (exit.side === 'north') return { x: exit.at.x, z: minZ - t / 2, w: exit.width, d: t, bottom: 0, top: exit.height }
  if (exit.side === 'south') return { x: exit.at.x, z: maxZ + t / 2, w: exit.width, d: t, bottom: 0, top: exit.height }
  if (exit.side === 'west') return { x: minX - t / 2, z: exit.at.z, w: t, d: exit.width, bottom: 0, top: exit.height }
  return { x: maxX + t / 2, z: exit.at.z, w: t, d: exit.width, bottom: 0, top: exit.height }
}

/** Sólidos colidíveis dos móveis internos (fonte única de verdade). */
export function interiorFixtureSolids(def: InteriorDef): Solid[] {
  return def.fixtures.filter(f => f.collides !== false && f.kind !== 'quadro').map(f => f.solid)
}

/** Todos os sólidos que contêm a câmera dentro do cômodo (paredes + vedação da porta + mobília). */
export function interiorCameraSolids(def: InteriorDef): Solid[] {
  return [...interiorWallSolids(def), interiorDoorBackingSolid(def), ...interiorFixtureSolids(def)]
}

/** Sólidos caminháveis do interior para navegação e testes de colisão. */
export function interiorWalkSolids(def: InteriorDef): Solid[] {
  return interiorCameraSolids(def).filter(s => s.bottom < escala.adulto.altura && s.top > 0)
}

export function interiorIsBlocked(def: InteriorDef, p: Vec): boolean {
  const room = resolveInteriorRoom(def)
  const R = escala.adulto.raioColisao
  const b = room.bounds
  if (p.x < b.minX + R || p.x > b.maxX - R || p.z < b.minZ + R || p.z > b.maxZ - R) return true
  for (const o of interiorWalkSolids(def)) {
    if (Math.abs(p.x - o.x) < o.w / 2 + R && Math.abs(p.z - o.z) < o.d / 2 + R) return true
  }
  return false
}

export function interiorMoveToward(def: InteriorDef, from: Vec, to: Vec, step: number): Vec {
  const d = Math.hypot(to.x - from.x, to.z - from.z)
  if (d < 1e-6) return from
  const k = Math.min(1, step / d)
  const nx = from.x + (to.x - from.x) * k
  const nz = from.z + (to.z - from.z) * k
  if (!interiorIsBlocked(def, { x: nx, z: nz })) return { x: nx, z: nz }
  if (!interiorIsBlocked(def, { x: nx, z: from.z })) return { x: nx, z: from.z }
  if (!interiorIsBlocked(def, { x: from.x, z: nz })) return { x: from.x, z: nz }
  return from
}

/** Textura procedural em Canvas 2D no navegador; em Node retorna null com segurança. */
function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat?: [number, number],
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext?.('2d')
  if (!ctx) return null
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat[0], repeat[1])
  }
  return tex
}

function floorTexture(theme: InteriorTheme, w: number, d: number): THREE.CanvasTexture | null {
  if (theme.floorPattern === 'madeira') {
    return makeCanvasTexture(
      256,
      256,
      (ctx, cw, ch) => {
        ctx.fillStyle = theme.floorColor
        ctx.fillRect(0, 0, cw, ch)
        const rows = 8
        const rh = ch / rows
        let seed = 19
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
        for (let r = 0; r < rows; r++) {
          const y = r * rh
          const shade = 0.88 + rnd() * 0.24
          ctx.fillStyle = r % 2 === 0 ? theme.floorColor : theme.floorAccent
          ctx.fillRect(0, y, cw, rh - 2)
          ctx.fillStyle = `rgba(255,235,205,${(0.06 * shade).toFixed(3)})`
          ctx.fillRect(0, y + 3, cw, 3)
          ctx.strokeStyle = 'rgba(30,18,10,0.35)'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(0, y + rh - 1)
          ctx.lineTo(cw, y + rh - 1)
          const seam = ((r * 83) % (cw - 32)) + 16
          ctx.moveTo(seam, y)
          ctx.lineTo(seam, y + rh)
          ctx.stroke()
        }
      },
      [Math.max(1, w / 1.5), Math.max(1, d / 1.5)],
    )
  }

  return makeCanvasTexture(
    256,
    256,
    (ctx, cw, ch) => {
      ctx.fillStyle = '#8b6a50'
      ctx.fillRect(0, 0, cw, ch)
      const grid = 4
      const cell = cw / grid
      let seed = 13
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      for (let r = 0; r < grid; r++) {
        for (let c = 0; c < grid; c++) {
          const alt = (r + c) % 2 === 0
          ctx.fillStyle = alt ? theme.floorColor : theme.floorAccent
          ctx.fillRect(c * cell + 3, r * cell + 3, cell - 6, cell - 6)
          ctx.fillStyle = `rgba(255,244,220,${(0.05 + rnd() * 0.08).toFixed(3)})`
          ctx.fillRect(c * cell + 6, r * cell + 6, cell - 16, cell - 16)
        }
      }
    },
    [Math.max(1, w / 1.4), Math.max(1, d / 1.4)],
  )
}

export function boardTexture(text: string, isMap: boolean, theme: InteriorTheme, mapa?: MapaParede): THREE.CanvasTexture | null {
  return makeCanvasTexture(512, 320, (ctx, cw, ch) => {
    if (isMap) {
      ctx.fillStyle = '#efe0be'
      ctx.fillRect(0, 0, cw, ch)
      ctx.strokeStyle = '#7c5d3c'
      ctx.lineWidth = 8
      ctx.strokeRect(10, 10, cw - 20, ch - 20)
      // Rio serpenteando no mapa de parede (genérico; os pontos é que o pacote declara)
      ctx.strokeStyle = '#4e7c96'
      ctx.lineWidth = 10
      ctx.beginPath()
      ctx.moveTo(cw * 0.48, 28)
      ctx.bezierCurveTo(cw * 0.42, ch * 0.35, cw * 0.56, ch * 0.65, cw * 0.46, ch - 26)
      ctx.stroke()
      // Pontos declarados na fixture (coords normalizadas); sem declaração, mapa sem nomes
      ctx.font = 'bold 24px Georgia, serif'
      ctx.textAlign = 'center'
      for (const p of mapa?.pontos ?? []) {
        const x = cw * p.x, y = ch * p.y
        ctx.fillStyle = '#a43a2b'
        ctx.beginPath()
        ctx.arc(x, y, 8, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#3b281a'
        aplicarDirecao(ctx, p.label)
        ctx.fillText(p.label, x, y - 14)
      }
      const legenda = text || mapa?.legenda || ''
      if (legenda) {
        ctx.fillStyle = '#533925'
        ctx.font = 'italic bold 26px Georgia, serif'
        aplicarDirecao(ctx, legenda)
        ctx.fillText(legenda, cw / 2, ch - 28)
      }
      return
    }
    ctx.fillStyle = '#2d241f'
    ctx.fillRect(0, 0, cw, ch)
    ctx.strokeStyle = theme.woodColor
    ctx.lineWidth = 10
    ctx.strokeRect(8, 8, cw - 16, ch - 16)
    // Texto declarado na fixture; sem texto, quadro de giz vazio (fallback neutro, sem cidade)
    const lines = text.split('\n').filter(l => l.length > 0)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    lines.forEach((line, i) => {
      ctx.fillStyle = i === 0 ? '#f4d382' : '#f4ece0'
      ctx.font = `${i === 0 ? 'bold 38px' : '26px'} Georgia, serif`
      aplicarDirecao(ctx, line) // quadro em árabe (ahwa do Cairo): direita para a esquerda
      ctx.fillText(line, cw / 2, 74 + i * 64)
    })
  })
}

function fixtureFacing(f: InteriorFixture, room: ResolvedRoom): number {
  if (typeof f.facing === 'number') return f.facing
  if (f.facing) return sideAngle[f.facing]
  const s = f.solid
  if (s.w >= s.d) return s.z < room.cz ? 0 : Math.PI
  return s.x < room.cx ? Math.PI / 2 : -Math.PI / 2
}

/** SkeletonUtils.clone cria esqueleto próprio por ator; material/geometria continuam cacheados. */
function disposeActorSkeletons(a: Ator) {
  const skeletons = new Set<THREE.Skeleton>()
  a.root.traverse(obj => {
    const mesh = obj as THREE.SkinnedMesh
    if (mesh.isSkinnedMesh) skeletons.add(mesh.skeleton)
  })
  for (const skeleton of skeletons) skeleton.dispose()
}

/**
 * Constrói qualquer interior puramente a partir de `InteriorDef`, reaproveitando os
 * volumes `Solid`, o estilo diorama pintado de Freiburg e os assets existentes.
 */
export function buildInteriorScene(def: InteriorDef, opts: InteriorBuildOptions = {}): InteriorSceneInstance {
  const room = resolveInteriorRoom(def)
  const theme = resolveInteriorTheme(def)
  const loadModel = opts.loadModel ?? objeto
  const loadActor = opts.loadActor ?? ator

  const root = new THREE.Group()
  root.name = `interior:${def.id}`
  const pickWalls: THREE.Object3D[] = []
  const references: Record<string, THREE.Box3> = {}
  const pendingLoads: Promise<void>[] = []
  let disposed = false

  // Controle explícito dos recursos criados por este interior (sem tocar em singletons de person.ts nem cache de modelo.ts)
  const ownedGeos = new Set<THREE.BufferGeometry>()
  const ownedMats = new Set<THREE.Material>()
  const ownedTexs = new Set<THREE.Texture>()
  const ownGeo = <T extends THREE.BufferGeometry>(g: T): T => { ownedGeos.add(g); return g }
  const ownMat = <T extends THREE.Material>(m: T): T => { ownedMats.add(m); return m }
  const ownTex = <T extends THREE.Texture>(t: T): T => { ownedTexs.add(t); return t }

  const unitBox = ownGeo(new THREE.BoxGeometry(1, 1, 1))
  const unitCyl = ownGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 8))
  const unitLoaf = ownGeo(new THREE.SphereGeometry(0.14, 9, 7))
  const unitPretzel = ownGeo(new THREE.TorusGeometry(0.11, 0.036, 6, 12))

  const externalFloorTex = theme.floorTextureUrl && opts.loadTexture ? opts.loadTexture(theme.floorTextureUrl) : null
  const floorTex = externalFloorTex ?? floorTexture(theme, room.w, room.d)
  if (floorTex && !externalFloorTex) ownTex(floorTex)

  const matFloor = ownMat(new THREE.MeshStandardMaterial({
    color: floorTex ? '#ffffff' : theme.floorColor,
    ...(floorTex ? { map: floorTex } : {}),
    roughness: 0.92,
  }))
  const matWall = ownMat(new THREE.MeshStandardMaterial({ color: theme.wallColor, roughness: 0.94 }))
  const matWainscot = ownMat(new THREE.MeshStandardMaterial({ color: theme.wainscotColor, roughness: 0.86 }))
  const matCeiling = ownMat(new THREE.MeshStandardMaterial({ color: theme.ceilingColor, roughness: 0.96 }))
  const matBeam = ownMat(new THREE.MeshStandardMaterial({ color: theme.beamColor, roughness: 0.88 }))
  const matWood = ownMat(new THREE.MeshStandardMaterial({ color: theme.woodColor, roughness: 0.82 }))
  const matTrim = ownMat(new THREE.MeshStandardMaterial({ color: theme.trimColor, roughness: 0.85 }))
  const matCounterTop = ownMat(new THREE.MeshStandardMaterial({ color: '#d8b686', roughness: 0.72 }))
  const matGlass = ownMat(new THREE.MeshStandardMaterial({
    color: '#eef6fa', transparent: true, opacity: 0.36, roughness: 0.18, metalness: 0.05,
  }))
  const matWindow = ownMat(new THREE.MeshStandardMaterial({
    color: '#fff4d4', emissive: '#ffde99', emissiveIntensity: 0.72, roughness: 0.25,
  }))
  const matBrass = ownMat(new THREE.MeshStandardMaterial({ color: '#d4ab4e', metalness: 0.55, roughness: 0.32 }))
  const matPaper = ownMat(new THREE.MeshStandardMaterial({ color: '#f5ead2', roughness: 0.88 }))
  const matBread = ownMat(new THREE.MeshStandardMaterial({ color: '#b76f2d', roughness: 0.72 }))
  const matAccent = ownMat(new THREE.MeshStandardMaterial({ color: theme.accentColor, roughness: 0.84 }))
  const matBrick = ownMat(new THREE.MeshStandardMaterial({ color: '#9c4c36', roughness: 0.92 }))
  const matEmber = ownMat(new THREE.MeshStandardMaterial({
    color: '#ff9642', emissive: '#ff6a1c', emissiveIntensity: 0.95, roughness: 0.4,
  }))
  const matLampBulb = ownMat(new THREE.MeshStandardMaterial({
    color: '#fff5d8', emissive: theme.lampColor, emissiveIntensity: 0.95, roughness: 0.25,
  }))
  const matMatRug = ownMat(new THREE.MeshStandardMaterial({ color: '#7b4f34', roughness: 0.96 }))

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    name?: string,
  ) => {
    const m = new THREE.Mesh(unitBox, mat)
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    if (name) m.name = name
    parent.add(m)
    return m
  }

  // 1. Iluminação própria e isolada dentro do grupo (zero sombra pesada para preservar FPS mobile)
  const hemi = new THREE.HemisphereLight(theme.ambientSky, theme.ambientGround, 1.35)
  root.add(hemi)
  const fill = new THREE.DirectionalLight('#ffe8c4', 0.75)
  fill.position.set(room.cx + 1.5, room.h - 0.3, room.cz + 2.5)
  fill.castShadow = false
  root.add(fill)

  // 2. Piso
  const floorGeo = ownGeo(new THREE.PlaneGeometry(room.w + room.wallThickness, room.d + room.wallThickness))
  const floor = new THREE.Mesh(floorGeo, matFloor)
  floor.name = 'interior-floor'
  floor.rotation.x = -Math.PI / 2
  floor.position.set(room.cx, 0, room.cz)
  root.add(floor)
  references.piso = new THREE.Box3(
    new THREE.Vector3(room.bounds.minX, 0, room.bounds.minZ),
    new THREE.Vector3(room.bounds.maxX, 0, room.bounds.maxZ),
  )

  // 3. Paredes a partir de `interiorWallSolids(def)` + lambris/rodapé de madeira
  const wallSolids = interiorWallSolids(def)
  const wallsGroup = new THREE.Group()
  wallsGroup.name = 'interior-walls'
  for (const s of wallSolids) {
    const wall = addBox(wallsGroup, s.w, s.top - s.bottom, s.d, s.x, (s.bottom + s.top) / 2, s.z, matWall)
    pickWalls.push(wall)
  }
  root.add(wallsGroup)

  // Lambris e rodapé nos trechos térreos das paredes (param automaticamente nos batentes da porta)
  const wainscotMatrices: THREE.Matrix4[] = []
  const wainscotColors: THREE.Color[] = []
  const pose = new THREE.Object3D()
  const cWainscot = new THREE.Color(theme.wainscotColor)
  const cTrim = new THREE.Color(theme.trimColor)
  const pushPanel = (x: number, y: number, z: number, w: number, h: number, d: number, col: THREE.Color) => {
    pose.position.set(x, y, z)
    pose.rotation.set(0, 0, 0)
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    wainscotMatrices.push(pose.matrix.clone())
    wainscotColors.push(col)
  }
  const { minX, maxX, minZ, maxZ } = room.bounds
  for (const s of wallSolids) {
    if (s.bottom > 0.05) continue
    const nearNorth = Math.abs((s.z + s.d / 2) - minZ) < 0.08
    const nearSouth = Math.abs((s.z - s.d / 2) - maxZ) < 0.08
    const nearWest = Math.abs((s.x + s.w / 2) - minX) < 0.08
    const nearEast = Math.abs((s.x - s.w / 2) - maxX) < 0.08
    if (nearNorth || nearSouth) {
      const x0 = Math.max(minX, s.x - s.w / 2)
      const x1 = Math.min(maxX, s.x + s.w / 2)
      if (x1 - x0 > 0.12) {
        const iz = nearNorth ? minZ + 0.018 : maxZ - 0.018
        pushPanel((x0 + x1) / 2, 0.46, iz, x1 - x0, 0.92, 0.032, cWainscot)
        pushPanel((x0 + x1) / 2, 0.94, iz, x1 - x0, 0.055, 0.052, cTrim)
        pushPanel((x0 + x1) / 2, 0.06, iz, x1 - x0, 0.12, 0.048, cTrim)
      }
    } else if (nearWest || nearEast) {
      const z0 = Math.max(minZ, s.z - s.d / 2)
      const z1 = Math.min(maxZ, s.z + s.d / 2)
      if (z1 - z0 > 0.12) {
        const ix = nearWest ? minX + 0.018 : maxX - 0.018
        pushPanel(ix, 0.46, (z0 + z1) / 2, 0.032, 0.92, z1 - z0, cWainscot)
        pushPanel(ix, 0.94, (z0 + z1) / 2, 0.052, 0.055, z1 - z0, cTrim)
        pushPanel(ix, 0.06, (z0 + z1) / 2, 0.048, 0.12, z1 - z0, cTrim)
      }
    }
  }
  if (wainscotMatrices.length > 0) {
    const wainscotMat = ownMat(new THREE.MeshStandardMaterial({ roughness: 0.86 }))
    const inst = new THREE.InstancedMesh(unitBox, wainscotMat, wainscotMatrices.length)
    inst.name = 'interior-wainscoting'
    wainscotMatrices.forEach((m, i) => {
      inst.setMatrixAt(i, m)
      inst.setColorAt(i, wainscotColors[i])
    })
    root.add(inst)
  }

  // 4. Teto, vigas de madeira e luminárias quentes pendentes
  const ceilingGeo = ownGeo(new THREE.PlaneGeometry(room.w + room.wallThickness, room.d + room.wallThickness))
  const ceiling = new THREE.Mesh(ceilingGeo, matCeiling)
  ceiling.name = 'interior-ceiling'
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.set(room.cx, room.h, room.cz)
  root.add(ceiling)
  references.teto = new THREE.Box3(
    new THREE.Vector3(minX, room.h, minZ),
    new THREE.Vector3(maxX, room.h, maxZ),
  )

  const beamCount = Math.max(3, Math.round(room.d / 1.7))
  const beams = new THREE.InstancedMesh(unitBox, matBeam, beamCount + 1)
  beams.name = 'interior-beams'
  for (let i = 0; i < beamCount; i++) {
    const bz = minZ + ((i + 0.5) / beamCount) * room.d
    pose.position.set(room.cx, room.h - 0.09, bz)
    pose.rotation.set(0, 0, 0)
    pose.scale.set(room.w + 0.08, 0.18, 0.16)
    pose.updateMatrix()
    beams.setMatrixAt(i, pose.matrix)
  }
  pose.position.set(room.cx, room.h - 0.07, room.cz)
  pose.rotation.set(0, 0, 0)
  pose.scale.set(0.16, 0.14, room.d + 0.08)
  pose.updateMatrix()
  beams.setMatrixAt(beamCount, pose.matrix)
  root.add(beams)

  const lampOffsets = [-room.w * 0.22, room.w * 0.22]
  lampOffsets.forEach((lx, i) => {
    const lampGroup = new THREE.Group()
    lampGroup.name = `interior-lamp-${i}`
    const lampY = room.h - 0.58
    lampGroup.position.set(room.cx + lx, lampY, room.cz - 0.2)
    const cord = new THREE.Mesh(unitCyl, matTrim)
    cord.scale.set(0.025, 0.52, 0.025)
    cord.position.y = 0.28
    lampGroup.add(cord)
    const shade = new THREE.Mesh(unitCyl, matAccent)
    shade.scale.set(0.36, 0.16, 0.36)
    shade.position.y = 0.02
    lampGroup.add(shade)
    const bulb = new THREE.Mesh(unitLoaf, matLampBulb)
    bulb.scale.setScalar(0.55)
    bulb.position.y = -0.05
    lampGroup.add(bulb)
    const pt = new THREE.PointLight(theme.lampColor, theme.lampIntensity, Math.max(room.w, room.d) * 1.45, 1.5)
    pt.position.set(0, -0.14, 0)
    pt.castShadow = false
    lampGroup.add(pt)
    root.add(lampGroup)
  })

  // 5. Porta de saída na escala real (`escala.porta`) + tapete + janela frontal iluminada
  const doorGroup = new THREE.Group()
  doorGroup.name = 'interior-exit-door'
  const exitYaw = inwardAngle(room.exit.side)
  doorGroup.position.set(room.exit.at.x, 0, room.exit.at.z)
  doorGroup.rotation.y = exitYaw

  const dw = room.exit.width
  const dh = room.exit.height
  const frameDepth = room.wallThickness * 0.72
  // Batentes e verga de madeira
  addBox(doorGroup, 0.09, dh, frameDepth, -(dw / 2 + 0.045), dh / 2, -frameDepth * 0.35, matTrim)
  addBox(doorGroup, 0.09, dh, frameDepth, dw / 2 + 0.045, dh / 2, -frameDepth * 0.35, matTrim)
  addBox(doorGroup, dw + 0.22, 0.10, frameDepth, 0, dh + 0.05, -frameDepth * 0.35, matTrim)
  // Folha da porta recuada no vão
  const leafZ = -room.wallThickness * 0.52
  const doorLeaf = addBox(doorGroup, dw, dh, 0.05, 0, dh / 2, leafZ, matWood, 'door-leaf')
  addBox(doorGroup, dw * 0.68, dh * 0.32, 0.025, 0, dh * 0.24, leafZ + 0.025, matWainscot)
  addBox(doorGroup, dw * 0.68, dh * 0.38, 0.022, 0, dh * 0.71, leafZ + 0.026, matWindow, 'door-glass')
  addBox(doorGroup, 0.035, dh * 0.38, 0.03, 0, dh * 0.71, leafZ + 0.034, matTrim)
  addBox(doorGroup, dw * 0.68, 0.035, 0.03, 0, dh * 0.71, leafZ + 0.034, matTrim)
  // Maçaneta em latão na altura real (`escala.porta.macaneta = 1,03 m`)
  const handle = addBox(doorGroup, 0.13, 0.035, 0.08, dw * 0.34, escala.porta.macaneta, leafZ + 0.06, matBrass, 'door-handle')
  // Tapete de entrada do lado de dentro
  addBox(doorGroup, dw + 0.28, 0.018, 0.74, 0, 0.009, 0.44, matMatRug, 'door-mat')
  addBox(doorGroup, dw + 0.14, 0.02, 0.58, 0, 0.01, 0.44, matAccent)
  root.add(doorGroup)

  const alongXExit = room.exit.side === 'north' || room.exit.side === 'south'
  doorGroup.updateMatrixWorld(true)
  references.portaFolha = new THREE.Box3().setFromObject(doorLeaf)
  references.macaneta = new THREE.Box3().setFromObject(handle)
  references.portaVao = alongXExit
    ? new THREE.Box3(
        new THREE.Vector3(room.exit.at.x - dw / 2, 0, room.exit.at.z - 0.05),
        new THREE.Vector3(room.exit.at.x + dw / 2, dh, room.exit.at.z + 0.05),
      )
    : new THREE.Box3(
        new THREE.Vector3(room.exit.at.x - 0.05, 0, room.exit.at.z - dw / 2),
        new THREE.Vector3(room.exit.at.x + 0.05, dh, room.exit.at.z + dw / 2),
      )

  // Janelas frontais iluminadas ladeando a porta (sugerindo luz da praça lá fora)
  const doorCoord = alongXExit ? room.exit.at.x : room.exit.at.z
  const spanMin = alongXExit ? minX : minZ
  const spanMax = alongXExit ? maxX : maxZ
  const flanks: [number, number][] = [
    [spanMin + 0.35, doorCoord - dw / 2 - 0.3],
    [doorCoord + dw / 2 + 0.3, spanMax - 0.35],
  ]
  flanks.forEach(([a, b], idx) => {
    const avail = b - a
    if (avail < 0.95) return
    const winW = Math.min(escala.janela.largura + 0.25, avail * 0.78)
    const winH = escala.janela.altura
    const sillY = escala.janela.peitoril
    const mid = (a + b) / 2
    const winGroup = new THREE.Group()
    winGroup.name = `interior-window-${idx}`
    winGroup.position.set(
      alongXExit ? mid : room.exit.at.x,
      0,
      alongXExit ? room.exit.at.z : mid,
    )
    winGroup.rotation.y = exitYaw
    const wy = sillY + winH / 2
    addBox(winGroup, winW + 0.14, winH + 0.14, 0.08, 0, wy, 0.01, matTrim)
    const pane = addBox(winGroup, winW, winH, 0.03, 0, wy, 0.035, matWindow, 'window-pane')
    addBox(winGroup, 0.045, winH, 0.05, 0, wy, 0.048, matTrim)
    addBox(winGroup, winW, 0.045, 0.05, 0, wy + 0.12, 0.048, matTrim)
    addBox(winGroup, winW + 0.22, 0.06, 0.18, 0, sillY - 0.03, 0.08, matWood)
    root.add(winGroup)
    if (idx === 0) {
      winGroup.updateMatrixWorld(true)
      references.janela = new THREE.Box3().setFromObject(pane)
    }
  })

  // 6. Mobiliário modular a partir dos mesmos `Solid` de `def.fixtures`
  const breadPlaceholders: { group: THREE.Group; brezelSlots: { pos: THREE.Vector3; rotY: number }[]; basketSlots: { pos: THREE.Vector3; rotY: number }[]; provisionalBrezels: THREE.Object3D[]; provisionalBaskets: THREE.Object3D[] }[] = []

  const buildBooksInstanced = (parent: THREE.Object3D, span: number, depth: number, shelfYs: number[], seedStr: string) => {
    const palette = ['#8f2f24', '#2e5575', '#3d6b4c', '#b47c32', '#6a4068', '#d7c59d', '#73422a']
    let seed = sementeDe(seedStr) || 17
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const matrices: THREE.Matrix4[] = []
    const colors: THREE.Color[] = []
    const dummy = new THREE.Object3D()
    for (const sy of shelfYs) {
      let cursor = -span / 2 + 0.11
      const end = span / 2 - 0.11
      while (cursor < end - 0.06) {
        const bw = 0.042 + rnd() * 0.036
        const bh = 0.20 + rnd() * 0.11
        const bd = Math.min(depth * 0.72, 0.20 + rnd() * 0.06)
        if (cursor + bw > end) break
        if (rnd() > 0.14) {
          dummy.position.set(cursor + bw / 2, sy + bh / 2 + 0.015, depth * 0.05)
          dummy.rotation.set(0, 0, (rnd() - 0.5) * 0.06)
          dummy.scale.set(bw, bh, bd)
          dummy.updateMatrix()
          matrices.push(dummy.matrix.clone())
          colors.push(new THREE.Color(palette[Math.floor(rnd() * palette.length)]))
        }
        cursor += bw + 0.008
      }
    }
    if (matrices.length > 0) {
      const bookMat = ownMat(new THREE.MeshStandardMaterial({ roughness: 0.78 }))
      const books = new THREE.InstancedMesh(unitBox, bookMat, matrices.length)
      books.name = 'books-instanced'
      matrices.forEach((m, i) => { books.setMatrixAt(i, m); books.setColorAt(i, colors[i]) })
      parent.add(books)
    }
    // Rolos de pergaminho / mapas na prateleira superior (em 1 InstancedMesh)
    const topY = shelfYs[shelfYs.length - 1] ?? 1.4
    const scrolls = new THREE.InstancedMesh(unitCyl, matPaper, 3)
    scrolls.name = 'scrolls-instanced'
    for (let i = 0; i < 3; i++) {
      dummy.position.set(-span * 0.22 + i * 0.24, topY + 0.34, depth * 0.06)
      dummy.rotation.set(0, 0, Math.PI / 2)
      dummy.scale.set(0.065, Math.min(0.42, span * 0.24), 0.065)
      dummy.updateMatrix()
      scrolls.setMatrixAt(i, dummy.matrix)
    }
    parent.add(scrolls)
  }

  for (const fixture of def.fixtures) {
    const s = fixture.solid
    const yaw = fixtureFacing(fixture, room)
    const alongX = Math.abs(Math.cos(yaw)) > 0.5
    const span = alongX ? s.w : s.d
    const depth = alongX ? s.d : s.w
    const h = Math.max(0.1, s.top - s.bottom)
    const fg = new THREE.Group()
    fg.name = `fixture:${fixture.kind}:${fixture.id}`
    fg.position.set(s.x, 0, s.z)
    fg.rotation.y = yaw
    const mainWood = fixture.color ? ownMat(new THREE.MeshStandardMaterial({ color: fixture.color, roughness: 0.82 })) : matWood

    if (fixture.kind === 'balcao') {
      const topY = s.top
      const bodyH = Math.max(0.2, topY - 0.06)
      // Base e corpo com painéis frontais
      const body = addBox(fg, span, bodyH, depth, 0, bodyH / 2, 0, mainWood, 'counter-body')
      pickWalls.push(body)
      addBox(fg, span + 0.04, 0.08, depth - 0.04, 0, 0.04, 0, matTrim)
      const panelCount = Math.max(2, Math.round(span / 0.85))
      const pw = (span - 0.16) / panelCount
      for (let i = 0; i < panelCount; i++) {
        const px = -span / 2 + 0.08 + (i + 0.5) * pw
        addBox(fg, pw - 0.08, bodyH - 0.22, 0.025, px, bodyH / 2 + 0.03, depth / 2 + 0.012, matWainscot)
      }
      // Tampo de madeira exatamente em `s.top` (0,95 m)
      const counterTop = addBox(fg, span + 0.06, 0.06, depth + 0.06, 0, topY - 0.03, 0, matCounterTop, 'counter-top')
      fg.updateMatrixWorld(true)
      if (!references.balcao) references.balcao = new THREE.Box3().setFromObject(counterTop)

      if (fixture.vitrine) {
        const vw = Math.min(span * 0.55, 1.45)
        const vh = 0.34
        const vd = depth * 0.72
        const vx = -span * 0.18
        addBox(fg, vw, vh, vd, vx, topY + vh / 2, 0.03, matGlass, 'counter-vitrine-glass')
        addBox(fg, vw + 0.03, 0.025, vd + 0.03, vx, topY + vh, 0.03, matBrass)
        addBox(fg, vw - 0.08, 0.02, vd - 0.08, vx, topY + 0.012, 0.03, matPaper)
      }

      if (fixture.stock === 'paes') {
        const provisionalBrezels: THREE.Object3D[] = []
        const provisionalBaskets: THREE.Object3D[] = []
        const brezelSlots: { pos: THREE.Vector3; rotY: number }[] = []
        const basketSlots: { pos: THREE.Vector3; rotY: number }[] = []
        const provBrezels = new THREE.InstancedMesh(unitPretzel, matBread, 3)
        for (let i = 0; i < 3; i++) {
          const px = -span * 0.28 + i * 0.34
          pose.position.set(px, topY + 0.06, 0.04)
          pose.rotation.set(-Math.PI / 2, 0, 0)
          pose.scale.set(1, 1, 1)
          pose.updateMatrix()
          provBrezels.setMatrixAt(i, pose.matrix)
          brezelSlots.push({ pos: new THREE.Vector3(px, topY + 0.02, 0.04), rotY: (i - 1) * 0.2 })
        }
        fg.add(provBrezels)
        provisionalBrezels.push(provBrezels)
        const bx = span * 0.28
        const provBasket = new THREE.Mesh(unitLoaf, matBread)
        provBasket.scale.set(1.8, 0.9, 1.3)
        provBasket.position.set(bx, topY + 0.12, -0.02)
        fg.add(provBasket)
        provisionalBaskets.push(provBasket)
        basketSlots.push({ pos: new THREE.Vector3(bx, topY, -0.02), rotY: 0.35 })
        breadPlaceholders.push({ group: fg, brezelSlots, basketSlots, provisionalBrezels, provisionalBaskets })
      } else {
        // Escrivaninha / balcão de livraria: livro aberto, pilha e tinteiro
        addBox(fg, 0.34, 0.035, 0.26, -span * 0.18, topY + 0.018, 0.04, matPaper)
        addBox(fg, 0.24, 0.06, 0.18, span * 0.24, topY + 0.03, -0.04, matAccent)
        addBox(fg, 0.20, 0.05, 0.16, span * 0.25, topY + 0.085, -0.05, matBrick)
        const inkwell = new THREE.Mesh(unitCyl, matBrass)
        inkwell.scale.set(0.06, 0.08, 0.06)
        inkwell.position.set(0.06, topY + 0.04, -0.08)
        fg.add(inkwell)
      }
    } else if (fixture.kind === 'estante') {
      // Fundo, laterais, cornija e 4 prateleiras (madeira agrupada em InstancedMesh para baixo custo)
      const back = addBox(fg, span, h, 0.04, 0, s.bottom + h / 2, -depth / 2 + 0.02, matTrim, 'shelf-back')
      pickWalls.push(back)
      addBox(fg, span + 0.06, 0.07, depth + 0.05, 0, s.top - 0.035, 0.01, matTrim)
      const shelfYs = [0.22, 0.72, 1.22, 1.70].filter(y => y < s.top - 0.18)
      const shelfParts = new THREE.InstancedMesh(unitBox, mainWood, 2 + shelfYs.length)
      shelfParts.name = 'shelf-boards'
      pose.rotation.set(0, 0, 0)
      pose.position.set(-span / 2 + 0.028, s.bottom + h / 2, 0); pose.scale.set(0.055, h, depth); pose.updateMatrix()
      shelfParts.setMatrixAt(0, pose.matrix)
      pose.position.set(span / 2 - 0.028, s.bottom + h / 2, 0); pose.scale.set(0.055, h, depth); pose.updateMatrix()
      shelfParts.setMatrixAt(1, pose.matrix)
      shelfYs.forEach((sy, idx) => {
        pose.position.set(0, sy, 0.01); pose.scale.set(span - 0.06, 0.035, depth - 0.04); pose.updateMatrix()
        shelfParts.setMatrixAt(2 + idx, pose.matrix)
      })
      fg.add(shelfParts)

      if (fixture.stock === 'paes') {
        const provisionalBrezels: THREE.Object3D[] = []
        const provisionalBaskets: THREE.Object3D[] = []
        const brezelSlots: { pos: THREE.Vector3; rotY: number }[] = []
        const basketSlots: { pos: THREE.Vector3; rotY: number }[] = []
        const loafMatrices: THREE.Matrix4[] = []
        const pretzelMatrices: THREE.Matrix4[] = []
        const cols = Math.max(2, Math.floor((span - 0.35) / 0.52))
        shelfYs.forEach((sy, rowIdx) => {
          for (let c = 0; c < cols; c++) {
            const px = -span / 2 + 0.32 + (cols > 1 ? (c / (cols - 1)) * (span - 0.64) : (span - 0.64) / 2)
            if (rowIdx === 0 && c % 2 === 0) {
              pose.position.set(px, sy + 0.11, 0.02)
              pose.rotation.set(0, 0, 0)
              pose.scale.set(1.5, 0.85, 1.1)
              pose.updateMatrix()
              loafMatrices.push(pose.matrix.clone())
              basketSlots.push({ pos: new THREE.Vector3(px, sy + 0.02, 0.02), rotY: (c - 1) * 0.25 })
            } else {
              pose.position.set(px, sy + 0.14, 0.03)
              pose.rotation.set(0, (c % 3 - 1) * 0.2, 0)
              pose.scale.set(1, 1, 1)
              pose.updateMatrix()
              pretzelMatrices.push(pose.matrix.clone())
              brezelSlots.push({ pos: new THREE.Vector3(px, sy + 0.02, 0.03), rotY: (c % 3 - 1) * 0.22 })
            }
          }
        })
        if (loafMatrices.length > 0) {
          const instLoaves = new THREE.InstancedMesh(unitLoaf, matBread, loafMatrices.length)
          loafMatrices.forEach((m, i) => instLoaves.setMatrixAt(i, m))
          fg.add(instLoaves)
          provisionalBaskets.push(instLoaves)
        }
        if (pretzelMatrices.length > 0) {
          const instPretzels = new THREE.InstancedMesh(unitPretzel, matBread, pretzelMatrices.length)
          pretzelMatrices.forEach((m, i) => instPretzels.setMatrixAt(i, m))
          fg.add(instPretzels)
          provisionalBrezels.push(instPretzels)
        }
        breadPlaceholders.push({ group: fg, brezelSlots, basketSlots, provisionalBrezels, provisionalBaskets })
      } else if (fixture.stock === 'livros') {
        buildBooksInstanced(fg, span, depth, shelfYs, fixture.id)
      } else {
        for (const sy of shelfYs.slice(0, 2)) {
          addBox(fg, span * 0.3, 0.18, depth * 0.6, -span * 0.2, sy + 0.11, 0, matPaper)
          addBox(fg, span * 0.28, 0.18, depth * 0.6, span * 0.2, sy + 0.11, 0, matAccent)
        }
      }
    } else if (fixture.kind === 'vitrine') {
      const baseH = Math.min(0.82, h * 0.64)
      const glassH = Math.max(0.28, h - baseH)
      const body = addBox(fg, span, baseH, depth, 0, baseH / 2, 0, mainWood, 'vitrine-base')
      pickWalls.push(body)
      addBox(fg, span + 0.04, 0.04, depth + 0.04, 0, baseH, 0, matTrim)
      addBox(fg, span - 0.08, 0.02, depth - 0.08, 0, baseH + 0.02, 0, matPaper)
      addBox(fg, span - 0.04, glassH, depth - 0.04, 0, baseH + glassH / 2, 0, matGlass, 'vitrine-glass')
      addBox(fg, span + 0.02, 0.03, depth + 0.02, 0, baseH + glassH, 0, matBrass)
      if (fixture.stock === 'paes') {
        const provisionalBrezels: THREE.Object3D[] = []
        const provisionalBaskets: THREE.Object3D[] = []
        const brezelSlots: { pos: THREE.Vector3; rotY: number }[] = []
        const basketSlots: { pos: THREE.Vector3; rotY: number }[] = []
        const count = Math.max(2, Math.floor((span - 0.3) / 0.45))
        const provVitrine = new THREE.InstancedMesh(unitPretzel, matBread, count)
        for (let i = 0; i < count; i++) {
          const px = -span / 2 + 0.3 + (count > 1 ? (i / (count - 1)) * (span - 0.6) : (span - 0.6) / 2)
          pose.position.set(px, baseH + 0.07, 0)
          pose.rotation.set(-Math.PI / 2, 0, 0)
          pose.scale.set(1, 1, 1)
          pose.updateMatrix()
          provVitrine.setMatrixAt(i, pose.matrix)
          brezelSlots.push({ pos: new THREE.Vector3(px, baseH + 0.03, 0), rotY: 0.2 * (i - 1) })
        }
        fg.add(provVitrine)
        provisionalBrezels.push(provVitrine)
        breadPlaceholders.push({ group: fg, brezelSlots, basketSlots, provisionalBrezels, provisionalBaskets })
      } else {
        // Gravuras e mapas antigos sobre cavaletes inclinados
        const count = Math.max(2, Math.floor((span - 0.24) / 0.56))
        for (let i = 0; i < count; i++) {
          const px = -span / 2 + 0.32 + (count > 1 ? (i / (count - 1)) * (span - 0.64) : (span - 0.64) / 2)
          const frame = addBox(fg, 0.38, 0.26, 0.025, px, baseH + 0.14, 0, matTrim)
          frame.rotation.x = -0.55
          const sheet = addBox(fg, 0.32, 0.20, 0.028, px, baseH + 0.145, 0.008, matPaper)
          sheet.rotation.x = -0.55
        }
      }
    } else if (fixture.kind === 'mesa') {
      const topY = s.top
      const top = addBox(fg, span, 0.055, depth, 0, topY - 0.028, 0, matCounterTop, 'table-top')
      pickWalls.push(top)
      const legH = Math.max(0.2, topY - 0.055)
      const legs = new THREE.InstancedMesh(unitBox, mainWood, 4)
      let li = 0
      pose.rotation.set(0, 0, 0)
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          pose.position.set(sx * (span / 2 - 0.08), legH / 2, sz * (depth / 2 - 0.08))
          pose.scale.set(0.065, legH, 0.065)
          pose.updateMatrix()
          legs.setMatrixAt(li++, pose.matrix)
        }
      }
      fg.add(legs)
      // Livro aberto, pergaminho e abajur acolhedor
      addBox(fg, 0.36, 0.03, 0.26, -0.16, topY + 0.015, 0.04, matPaper)
      const pageL = addBox(fg, 0.16, 0.015, 0.23, -0.24, topY + 0.038, 0.04, matPaper)
      pageL.rotation.z = -0.14
      const pageR = addBox(fg, 0.16, 0.015, 0.23, -0.08, topY + 0.038, 0.04, matPaper)
      pageR.rotation.z = 0.14
      const lampBase = new THREE.Mesh(unitCyl, matBrass)
      lampBase.scale.set(0.12, 0.24, 0.12)
      lampBase.position.set(span * 0.26, topY + 0.12, -depth * 0.16)
      fg.add(lampBase)
      const lampShade = new THREE.Mesh(unitCyl, matLampBulb)
      lampShade.scale.set(0.24, 0.16, 0.24)
      lampShade.position.set(span * 0.26, topY + 0.28, -depth * 0.16)
      fg.add(lampShade)
    } else if (fixture.kind === 'forno') {
      // Nicho de forno a lenha com alvenaria, chaminé e braseiro quente
      const baseH = 0.88
      const chamberH = Math.min(0.86, Math.max(0.55, h * 0.34))
      const hoodH = Math.max(0.4, h - baseH - chamberH)
      const base = addBox(fg, span, baseH, depth, 0, baseH / 2, 0, matBrick, 'oven-base')
      pickWalls.push(base)
      // Lenha sob o forno
      addBox(fg, span * 0.65, 0.42, depth * 0.72, 0, 0.26, depth * 0.15, matTrim)
      // Câmara do forno + abertura com brilho suave quente
      addBox(fg, span * 0.96, chamberH, depth * 0.92, 0, baseH + chamberH / 2, -0.02, matBrick)
      addBox(fg, span * 0.56, chamberH * 0.62, 0.08, 0, baseH + chamberH * 0.36, depth * 0.44, matTrim)
      addBox(fg, span * 0.44, chamberH * 0.48, 0.04, 0, baseH + chamberH * 0.34, depth * 0.47, matEmber, 'oven-glow')
      // Chaminé superior até próximo ao teto
      addBox(fg, span * 0.68, hoodH, depth * 0.72, 0, baseH + chamberH + hoodH / 2, -depth * 0.08, matWall)
    } else if (fixture.kind === 'quadro') {
      const cy = (s.bottom + s.top) / 2
      const isMap = fixture.stock === 'mapas' || fixture.stock === 'gravuras' || theme.id === 'antiquario'
      const texto = isMap ? (fixture.text ?? fixture.label ?? '') : textoQuadroDe(fixture)
      const tex = boardTexture(texto, isMap, theme, mapaParedeDe(fixture))
      if (tex) ownTex(tex)
      const faceMat = ownMat(new THREE.MeshStandardMaterial({
        color: tex ? '#ffffff' : (isMap ? '#ebdbb6' : '#2f2520'),
        ...(tex ? { map: tex } : {}),
        roughness: 0.82,
      }))
      addBox(fg, span, h, Math.max(0.05, depth), 0, cy, 0, matTrim, 'board-frame')
      const face = new THREE.Mesh(ownGeo(new THREE.PlaneGeometry(span - 0.10, h - 0.10)), faceMat)
      face.position.set(0, cy, Math.max(0.05, depth) / 2 + 0.008)
      fg.add(face)
    }

    root.add(fg)
    if (fixture.modelo) {
      // peça pintada (Tripo, frente +x): gira para a frente do móvel (+z local) e cabe no sólido;
      // o desenho procedural some quando ela chega e continua servindo de toque e colisão
      void marco(fixture.modelo, s.x, s.z, s.w, s.d, yaw - Math.PI / 2).then(m => {
        if (disposed || !m) return
        fg.traverse(o => { if ((o as THREE.Mesh).isMesh) o.visible = false })
        m.traverse(o => { const mm = o as THREE.Mesh; if (mm.isMesh) { mm.castShadow = true; mm.receiveShadow = true } })
        root.add(m)
      })
    }
  }

  // Carregamento assíncrono dos modelos pintados de pães (hug_brezel + baker_basket), com fallback instantâneo
  if (breadPlaceholders.length > 0) {
    const loadBreads = Promise.all([
      breadPlaceholders.some(h => h.brezelSlots.length) ? loadModel('hug_brezel', 0.28).catch(() => null) : Promise.resolve(null),
      breadPlaceholders.some(h => h.basketSlots.length) ? loadModel('baker_basket', 0.52).catch(() => null) : Promise.resolve(null),
    ]).then(([brezel, basket]) => {
      if (disposed || (!brezel && !basket)) return
      for (const holder of breadPlaceholders) {
        if (brezel) {
          for (const slot of holder.brezelSlots) {
            const clone = brezel.clone(true)
            clone.position.copy(slot.pos)
            clone.rotation.set(-0.08, slot.rotY, 0)
            holder.group.add(clone)
          }
        }
        if (basket) {
          for (const slot of holder.basketSlots) {
            const clone = basket.clone(true)
            clone.position.copy(slot.pos)
            clone.rotation.y = slot.rotY
            holder.group.add(clone)
          }
        }
        if (brezel) for (const p of holder.provisionalBrezels) p.visible = false
        if (basket) for (const p of holder.provisionalBaskets) p.visible = false
      }
    }).catch(() => {})
    pendingLoads.push(loadBreads)
  }

  // 7. NPCs internos (person() imediato; troca assíncrona para ator() quando houver `.glb`)
  const shelfFixture = def.fixtures.find(f => f.kind === 'estante')
  const counterFixture = def.fixtures.find(f => f.kind === 'balcao')

  const npcs: InteriorNpcRuntime[] = []
  const npcControllers: {
    runtime: InteriorNpcRuntime
    stride: (d: number, dt: number) => void
    bread: THREE.Mesh | null
    defaultFacing: number
    shelfLeft: boolean
    /** o mesmo NPC no formato do núcleo (`interiorNpcPosition`), para a pose sair idêntica à de npcPos */
    nucleo: NpcInternoNucleo
  }[] = []

  for (const n of def.npcs) {
    const npcGroup = new THREE.Group()
    npcGroup.name = `interior-npc:${n.id}`
    const semente = sementeDe(`${def.id}:${n.id}`)
    const actor = person(n.color, n.scale ?? 1, n.apron, semente)
    const defaultFacing = n.facing ?? Math.atan2(room.cx - n.at.x, room.cz - n.at.z)
    npcGroup.position.set(n.at.x, 0, n.at.z)
    npcGroup.rotation.y = defaultFacing
    npcGroup.add(actor.mesh)

    let bread: THREE.Mesh | null = null
    if (n.work) {
      bread = new THREE.Mesh(unitLoaf, matBread)
      bread.scale.set(1.3, 0.7, 0.9)
      bread.position.set(0.28, 1.05, 0.32)
      actor.mesh.add(bread)
    }
    root.add(npcGroup)

    const papel: Papel | undefined = (elenco as Record<string, Papel>)[n.id] ?? Object.values(elenco).find(e => e.modelo === n.modelo)
    const mente = papel ? comportamento(`${def.id}:${n.id}`, papel.perfil) : null

    const runtime: InteriorNpcRuntime = {
      def: n,
      group: npcGroup,
      mesh: actor.mesh,
      ator: null,
      animar: null,
      mente,
      lastGesto: null,
      lastLugar: null,
    }
    npcs.push(runtime)

    // Determina qual extremidade de `trabalho()` fica mais próxima da estante
    let shelfLeft = true
    if (shelfFixture) {
      const dLeft = Math.hypot((n.at.x - 1.2) - shelfFixture.solid.x, n.at.z - shelfFixture.solid.z)
      const dRight = Math.hypot((n.at.x + 1.2) - shelfFixture.solid.x, n.at.z - shelfFixture.solid.z)
      shelfLeft = dLeft <= dRight
    }
    const nucleo: NpcInternoNucleo = { id: n.id, who: n.who, name: n.id, at: n.at, facing: n.facing ?? defaultFacing, color: n.color,
      work: typeof n.work === 'object' ? n.work : { axis: 'x' } }
    npcControllers.push({ runtime, stride: actor.stride, bread, defaultFacing, shelfLeft, nucleo })

    if (n.modelo) {
      const mao = objetoMaoDe(n)
      const loadNpc = loadActor(papel?.modelo ?? n.modelo, (papel?.altura ?? 1.64) * (n.scale ?? 1), mao, papel?.clipes ?? [], undefined, semente)
        .then(a => {
          if (!a) return
          if (disposed) { disposeActorSkeletons(a); return }
          npcGroup.remove(actor.mesh)
          npcGroup.add(a.root)
          runtime.mesh = a.root
          runtime.ator = a
          if (papel) runtime.animar = animador(a, papel.gestos, sementeDe(`${def.id}:${n.id}`))
        })
        .catch(() => {})
      pendingLoads.push(loadNpc)
    }
  }

  function update(ctx: InteriorUpdateContext, dt: number) {
    if (disposed) return
    for (const ctrl of npcControllers) {
      const { runtime, stride, bread, defaultFacing, shelfLeft } = ctrl
      const n = runtime.def
      // diálogo de cena ou conversa livre: para, vira para o jogador e retoma do mesmo ponto (workClock não corre)
      const talking = (ctx.phase === 'dialogo' && ctx.talking === n.id) || ctx.conversaCom === n.id
      if (n.work) {
        const workCfg = typeof n.work === 'object' ? n.work : null
        // circulação de trabalho do núcleo (estante → vitrine → balcão): a mesma posição que npcPos usa para abordar
        const pose = interiorNpcPosition(ctrl.nucleo, ctx.workClock)
        const w = { sentido: pose.sentido }
        const wx = pose.pos.x, wz = pose.pos.z
        const velocidade = pose.velocidade
        const offset = workCfg?.axis === 'z' ? wz - n.at.z : wx - n.at.x
        const delta = Math.hypot(wx - runtime.group.position.x, wz - runtime.group.position.z)
        runtime.group.position.set(wx, 0, wz)
        const andando = !talking && w.sentido !== 0 && velocidade > 0.12
        const atNegative = offset < 0
        const noMeio = pose.place === 'vitrine'
        const atShelf = !noMeio && (workCfg?.places
          ? (atNegative ? workCfg.places.negative === 'estante' : workCfg.places.positive === 'estante')
          : (shelfLeft ? offset < 0 : offset > 0))
        const lugar = pose.place ?? (atShelf ? 'estante' : 'balcao')
        let alvo: number
        if (talking) {
          alvo = Math.atan2(ctx.player.x - wx, ctx.player.z - wz)
        } else if (andando) {
          alvo = workCfg?.axis === 'z' ? Math.atan2(0, w.sentido) : Math.atan2(w.sentido, 0)
        } else if (noMeio) {
          // parada rápida no meio: confere a vitrine/o balcão de frente para a loja
          alvo = counterFixture ? Math.atan2(counterFixture.solid.x - wx, counterFixture.solid.z - wz) : pose.facing
        } else if (workCfg && atNegative && workCfg.facingNegative !== undefined) {
          alvo = workCfg.facingNegative
        } else if (workCfg && !atNegative && workCfg.facingPositive !== undefined) {
          alvo = workCfg.facingPositive
        } else if (atShelf && shelfFixture) {
          alvo = Math.atan2(shelfFixture.solid.x - wx, shelfFixture.solid.z - wz)
        } else if (counterFixture) {
          alvo = Math.atan2(counterFixture.solid.x - wx, counterFixture.solid.z - wz)
        } else {
          alvo = defaultFacing
        }
        virar(runtime.group, alvo, dt, talking ? 6 : 9)
        const distPlayer = Math.hypot(ctx.player.x - wx, ctx.player.z - wz)
        if (runtime.mente) {
          const dec = runtime.mente.decidir({
            t: ctx.t,
            velocidade: andando ? velocidade : 0,
            conversando: talking,
            distJogador: distPlayer,
            lugar,
          })
          runtime.lastGesto = dec.gesto
          runtime.lastLugar = lugar
          if (!talking && !andando && dec.gesto === 'acenar') {
            virar(runtime.group, Math.atan2(ctx.player.x - wx, ctx.player.z - wz), dt, 6)
          }
          if (runtime.ator && runtime.animar) {
            runtime.animar(dec.gesto, velocidade)
            runtime.ator.update(dt)
          }
        }
        if (!runtime.ator) {
          stride(andando ? delta : 0, dt)
          const arm = runtime.mesh.getObjectByName('arm')
          if (arm) arm.rotation.x = -0.85 + Math.sin(ctx.t * 3) * 0.35
          if (bread) bread.visible = w.sentido === 0
        }
      } else {
        // NPC estacionário (ex.: Herr Weber): volta-se gentilmente para o jogador ao se aproximar
        const distPlayer = Math.hypot(ctx.player.x - n.at.x, ctx.player.z - n.at.z)
        const alvo = (talking || distPlayer < 4.5)
          ? Math.atan2(ctx.player.x - n.at.x, ctx.player.z - n.at.z)
          : defaultFacing
        virar(runtime.group, alvo, dt, talking ? 6 : 4.5)
        if (runtime.mente) {
          const dec = runtime.mente.decidir({
            t: ctx.t,
            velocidade: 0,
            conversando: talking,
            distJogador: distPlayer,
          })
          runtime.lastGesto = dec.gesto
          if (runtime.ator && runtime.animar) {
            runtime.animar(dec.gesto, 0)
            runtime.ator.update(dt)
          }
        }
        if (!runtime.ator) {
          stride(0, dt)
          const arm = runtime.mesh.getObjectByName('arm')
          if (arm) arm.rotation.x = talking ? -0.45 + Math.sin(ctx.t * 4) * 0.2 : Math.sin(ctx.t * 1.4) * 0.08
        }
      }
    }
  }

  function stats(): InteriorResourceStats {
    const geos = new Set<THREE.BufferGeometry>()
    const mats = new Set<THREE.Material>()
    const texs = new Set<THREE.Texture>()
    let meshes = 0
    root.traverse(obj => {
      const m = obj as THREE.Mesh
      if (!m.isMesh) return
      meshes++
      if (m.geometry) geos.add(m.geometry)
      const list = Array.isArray(m.material) ? m.material : [m.material]
      for (const mt of list) {
        if (!mt) continue
        mats.add(mt)
        const std = mt as THREE.MeshStandardMaterial
        if (std.map) texs.add(std.map)
      }
    })
    return { meshes, geometries: geos.size, materials: mats.size, textures: texs.size }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    root.traverse(obj => {
      if ((obj as THREE.InstancedMesh).isInstancedMesh) (obj as THREE.InstancedMesh).dispose()
    })
    for (const npc of npcs) if (npc.ator) disposeActorSkeletons(npc.ator)
    npcs.length = 0
    npcControllers.length = 0
    breadPlaceholders.length = 0
    root.removeFromParent()
    root.clear()
    pickWalls.length = 0
    for (const tex of ownedTexs) tex.dispose()
    for (const mat of ownedMats) mat.dispose()
    for (const geo of ownedGeos) geo.dispose()
    ownedTexs.clear()
    ownedMats.clear()
    ownedGeos.clear()
  }

  return {
    id: def.id,
    def,
    room,
    theme,
    root,
    pickWalls,
    references,
    npcs,
    update,
    ready: () => Promise.all(pendingLoads).then(() => {}),
    stats,
    dispose,
  }
}

/**
 * Gerenciador de interiores com carregamento estritamente sob demanda:
 * no boot da praça, 0 interiores são construídos e 0 assets internos são carregados.
 */
export function createInteriorManager(
  parentScene: THREE.Object3D,
  defs: readonly InteriorDef[],
  deps: InteriorBuildOptions = {},
) {
  const registry = new Map<string, InteriorDef>()
  for (const d of defs) registry.set(d.id, d)
  const loaded = new Map<string, ActiveInterior>()
  let currentId: string | null = null

  function activate(id: string, aspect: number, spawnPos?: Vec, spawnHeading?: number): ActiveInterior | null {
    const def = registry.get(id)
    if (!def) return null
    if (currentId && currentId !== id) {
      const prev = loaded.get(currentId)
      if (prev) prev.scene.root.visible = false
    }
    let entry = loaded.get(id)
    const pos = spawnPos ?? def.spawn
    const heading = spawnHeading ?? def.spawnHeading ?? inwardAngle(resolveInteriorRoom(def).exit.side)
    if (!entry) {
      const scene = buildInteriorScene(def, deps)
      const rig = streetCamera(null, {
        solids: interiorCameraSolids(def),
        distancia: scene.theme.cameraDistance,
        distanciaRetrato: scene.theme.cameraPortraitDistance,
        initialPos: pos,
        initialHeading: heading,
        ceilingY: scene.room.h,
      })
      parentScene.add(scene.root)
      entry = { id, def, room: scene.room, theme: scene.theme, scene, rig }
      loaded.set(id, entry)
    }
    entry.scene.root.visible = true
    entry.rig.camera.aspect = aspect > 0 ? aspect : 1
    entry.rig.camera.updateProjectionMatrix()
    entry.rig.snap(pos, heading)
    currentId = id
    return entry
  }

  function deactivate() {
    if (!currentId) return
    const cur = loaded.get(currentId)
    if (cur) cur.scene.root.visible = false
    currentId = null
  }

  function active(): ActiveInterior | null {
    return currentId ? loaded.get(currentId) ?? null : null
  }

  function loadedIds(): string[] {
    return [...loaded.keys()]
  }

  function stats(): InteriorManagerStats {
    const byInterior: Record<string, InteriorResourceStats> = {}
    let meshes = 0, geometries = 0, materials = 0, textures = 0
    for (const [id, entry] of loaded) {
      const s = entry.scene.stats()
      byInterior[id] = s
      meshes += s.meshes
      geometries += s.geometries
      materials += s.materials
      textures += s.textures
    }
    return { loadedInteriors: loaded.size, activeId: currentId, meshes, geometries, materials, textures, byInterior }
  }

  function dispose(id?: string) {
    if (id !== undefined) {
      const entry = loaded.get(id)
      if (!entry) return
      if (currentId === id) currentId = null
      entry.scene.dispose()
      loaded.delete(id)
      return
    }
    for (const entry of loaded.values()) entry.scene.dispose()
    loaded.clear()
    currentId = null
  }

  return { activate, deactivate, active, loadedIds, stats, dispose }
}

/**
 * Adaptadores estruturais resilientes para ler `map.interiors` e `g.state.interior`
 * sem acoplar `scene.ts` a detalhes internos de módulos paralelos.
 */
function normalizeSolid(raw: unknown): Solid | null {
  if (!isRecord(raw)) return null
  const s = isRecord(raw.solid) ? raw.solid : raw
  const x = asNumber(s.x), z = asNumber(s.z), w = asNumber(s.w), d = asNumber(s.d)
  if (x === undefined || z === undefined || w === undefined || d === undefined) return null
  const bottom = asNumber(s.bottom) ?? 0
  const top = asNumber(s.top) ?? asNumber(s.h) ?? asNumber(s.height) ?? 1.0
  return { x, z, w, d, bottom, top }
}

function normalizeFixture(raw: unknown, idx: number): InteriorFixture | null {
  if (!isRecord(raw)) return null
  const solid = normalizeSolid(raw)
  if (!solid) return null
  const kindAliases: Record<string, FixtureKind> = {
    balcao: 'balcao', counter: 'balcao', desk: 'balcao', escrivaninha: 'balcao',
    estante: 'estante', shelf: 'estante', bookshelf: 'estante', prateleira: 'estante',
    vitrine: 'vitrine', display: 'vitrine',
    mesa: 'mesa', table: 'mesa',
    forno: 'forno', oven: 'forno',
    quadro: 'quadro', board: 'quadro', sign: 'quadro', mapa: 'quadro',
    decor: 'mesa',
  }
  const kindRaw = (asString(raw.kind) ?? asString(raw.type) ?? 'balcao').toLowerCase()
  const kind: FixtureKind = kindAliases[kindRaw] ?? 'balcao'
  const stockRaw = asString(raw.stock) ?? asString(raw.items) ?? asString(raw.content)
  const validStocks: readonly FixtureStock[] = ['paes', 'livros', 'gravuras', 'mapas', 'cardapio', 'nenhum']
  const stock = stockRaw && (validStocks as readonly string[]).includes(stockRaw) ? (stockRaw as FixtureStock) : undefined
  // Rótulos do mapa de parede declarados na fixture (`rotulos`, contrato t2): viram os pontos do desenho.
  const rotulos = Array.isArray(raw.rotulos) ? raw.rotulos.filter(isRecord) : []
  const pontos = rotulos
    .map(r => ({ x: asNumber(r.x), y: asNumber(r.y), label: asString(r.texto) ?? asString(r.label) }))
    .filter((p): p is { x: number; y: number; label: string } => p.x !== undefined && p.y !== undefined && !!p.label)
  return {
    id: asString(raw.id) ?? `fixture-${idx}`,
    kind,
    label: asString(raw.label) ?? asString(raw.title),
    solid,
    facing: asNumber(raw.facing) ?? asSide(raw.facing) ?? asNumber(raw.rotationY),
    stock,
    vitrine: typeof raw.vitrine === 'boolean' ? raw.vitrine : typeof raw.glass === 'boolean' ? raw.glass : undefined,
    text: asString(raw.text) ?? asString(raw.caption) ?? asString(raw.sign) ?? asString(raw.label),
    color: asString(raw.color),
    collides: typeof raw.collides === 'boolean' ? raw.collides : typeof raw.solid === 'boolean' ? raw.solid : undefined,
    modelo: asString(raw.modelo),
    mapa: pontos.length ? { pontos } : undefined,
  }
}

function normalizeNpcWork(raw: unknown): boolean | InteriorNpcWorkConfig | undefined {
  if (typeof raw === 'boolean') return raw
  if (!isRecord(raw)) return undefined
  const placesRaw = isRecord(raw.places) ? raw.places : undefined
  const neg = asString(placesRaw?.negative)
  const pos = asString(placesRaw?.positive)
  return {
    axis: raw.axis === 'z' ? 'z' : 'x',
    span: asNumber(raw.span),
    places: neg && pos ? { negative: neg, positive: pos } : undefined,
    facingNegative: asNumber(raw.facingNegative),
    facingPositive: asNumber(raw.facingPositive),
  }
}

function normalizeNpc(raw: unknown, idx: number): InteriorNpcDef | null {
  if (!isRecord(raw)) return null
  const at = asVec(raw.at) ?? asVec(raw.pos)
  if (!at) return null
  return {
    id: asString(raw.id) ?? `npc-${idx}`,
    who: asString(raw.who) ?? asString(raw.id) ?? `npc-${idx}`,
    at,
    node: asString(raw.node),
    done: asString(raw.done),
    color: asString(raw.color) ?? '#6b5a4e',
    apron: asString(raw.apron),
    scale: asNumber(raw.scale),
    work: normalizeNpcWork(raw.work),
    modelo: asString(raw.modelo),
    objetoMao: asString(raw.objetoMao),
    facing: asNumber(raw.facing),
  }
}

export function normalizeInteriorDef(raw: unknown): InteriorDef | null {
  if (!isRecord(raw)) return null
  const id = asString(raw.id)
  if (!id) return null
  const size = isRecord(raw.size) ? raw.size : isRecord(raw.room) ? raw.room : undefined
  const boundsRaw = isRecord(raw.bounds) ? raw.bounds : isRecord(raw.roomBounds) ? raw.roomBounds : undefined
  const bounds: InteriorBounds | undefined = boundsRaw &&
    asNumber(boundsRaw.minX) !== undefined && asNumber(boundsRaw.maxX) !== undefined &&
    asNumber(boundsRaw.minZ) !== undefined && asNumber(boundsRaw.maxZ) !== undefined
    ? { minX: boundsRaw.minX as number, maxX: boundsRaw.maxX as number, minZ: boundsRaw.minZ as number, maxZ: boundsRaw.maxZ as number }
    : undefined
  const w = asNumber(raw.w) ?? asNumber(raw.width) ?? asNumber(size?.w) ?? asNumber(size?.width)
  const d = asNumber(raw.d) ?? asNumber(raw.depth) ?? asNumber(size?.d) ?? asNumber(size?.depth)
  const h = asNumber(raw.h) ?? asNumber(raw.height) ?? asNumber(raw.ceilingY) ?? asNumber(raw.ceiling) ?? asNumber(size?.h) ?? asNumber(size?.height) ?? asNumber(size?.ceiling)
  const exitRaw = isRecord(raw.exit) ? raw.exit : isRecord(raw.door) ? raw.door : undefined
  const exitSide = asSide(exitRaw?.side) ?? asSide(exitRaw?.facing) ?? asSide(raw.exitSide) ?? 'south'
  const bMinX = bounds ? bounds.minX : -(w ?? 6.8) / 2
  const bMaxX = bounds ? bounds.maxX : (w ?? 6.8) / 2
  const bMinZ = bounds ? bounds.minZ : -(d ?? 5.6) / 2
  const bMaxZ = bounds ? bounds.maxZ : (d ?? 5.6) / 2
  const exitAt = asVec(exitRaw?.at) ?? asVec(exitRaw) ?? asVec(raw.exitAt) ?? (
    exitSide === 'south' ? { x: (bMinX + bMaxX) / 2, z: bMaxZ }
      : exitSide === 'north' ? { x: (bMinX + bMaxX) / 2, z: bMinZ }
        : exitSide === 'east' ? { x: bMaxX, z: (bMinZ + bMaxZ) / 2 }
          : { x: bMinX, z: (bMinZ + bMaxZ) / 2 }
  )
  const entranceRaw = isRecord(raw.entrance) ? raw.entrance : isRecord(raw.portal) ? raw.portal : isRecord(raw.streetPortal) ? raw.streetPortal : isRecord(raw.entry) ? raw.entry : undefined
  const entranceAt = asVec(entranceRaw?.at) ?? asVec(entranceRaw) ?? asVec(raw.entranceAt) ?? asVec(raw.streetAt) ?? asVec(raw.doorAt)
  const entrance: InteriorEntrance | undefined = entranceAt
    ? {
        at: entranceAt,
        side: asSide(entranceRaw?.side) ?? asSide(entranceRaw?.facing) ?? asSide(raw.entranceSide),
        label: asString(entranceRaw?.label) ?? asString(raw.name) ?? asString(raw.label),
        sign: asString(entranceRaw?.sign) ?? asString(entranceRaw?.plaque) ?? asString(raw.sign) ?? asString(raw.name),
        returnAt: asVec(entranceRaw?.returnAt) ?? asVec(raw.returnAt) ?? entranceAt,
        returnHeading: asNumber(entranceRaw?.returnHeading) ?? asNumber(raw.returnHeading),
        buildingName: asString(entranceRaw?.buildingName) ?? asString(raw.buildingName) ?? asString(raw.building),
      }
    : undefined

  const spawn = asVec(raw.spawn) ?? asVec(raw.spawnPos) ?? asVec(exitRaw?.spawnAt) ?? asVec(exitRaw?.spawn) ?? {
    x: exitSide === 'west' ? bMinX + 1.25 : exitSide === 'east' ? bMaxX - 1.25 : (bMinX + bMaxX) / 2,
    z: exitSide === 'south' ? bMaxZ - 1.25 : exitSide === 'north' ? bMinZ + 1.25 : (bMinZ + bMaxZ) / 2,
  }
  const fixturesRaw = Array.isArray(raw.fixtures) ? raw.fixtures : Array.isArray(raw.furniture) ? raw.furniture : []
  const npcsRaw = Array.isArray(raw.npcs) ? raw.npcs : []

  return {
    id,
    name: asString(raw.name) ?? asString(raw.label) ?? id,
    bounds,
    w,
    d,
    h,
    wallThickness: asNumber(raw.wallThickness),
    theme: typeof raw.theme === 'string' || isRecord(raw.theme) ? (raw.theme as InteriorDef['theme']) : undefined,
    spawn,
    spawnHeading: asNumber(raw.spawnHeading) ?? asNumber(exitRaw?.spawnHeading) ?? inwardAngle(exitSide),
    exit: {
      at: exitAt,
      side: exitSide,
      width: asNumber(exitRaw?.width) ?? escala.porta.largura,
      height: asNumber(exitRaw?.height) ?? escala.porta.altura,
    },
    entrance,
    fixtures: fixturesRaw.map(normalizeFixture).filter((f): f is InteriorFixture => f !== null),
    npcs: npcsRaw.map(normalizeNpc).filter((n): n is InteriorNpcDef => n !== null),
  }
}

export function extractMapInteriors(map: unknown): InteriorDef[] {
  if (!isRecord(map) || !Array.isArray(map.interiors)) return []
  return map.interiors.map(normalizeInteriorDef).filter((d): d is InteriorDef => d !== null)
}

export function defaultReturnHeading(def?: InteriorDef): number {
  const side = def?.entrance?.side
  if (side) return sideAngle[side]
  return 0
}

export function extractInteriorSession(state: unknown, defs: readonly InteriorDef[]): InteriorSession | null {
  if (!isRecord(state)) return null
  const raw = state.interior
  if (!raw) return null
  if (typeof raw === 'string') {
    const def = defs.find(d => d.id === raw)
    return {
      id: raw,
      returnPos: asVec(state.returnPos) ?? def?.entrance?.returnAt ?? def?.entrance?.at ?? { x: 0, z: 0 },
      returnHeading: asNumber(state.returnHeading) ?? def?.entrance?.returnHeading ?? defaultReturnHeading(def),
      spawnPos: def?.spawn,
      spawnHeading: def?.spawnHeading,
    }
  }
  if (!isRecord(raw)) return null
  const id = asString(raw.id) ?? asString(raw.interiorId)
  if (!id) return null
  const def = defs.find(d => d.id === id)
  return {
    id,
    returnPos: asVec(raw.returnPos) ?? asVec(raw.returnAt) ?? asVec(raw.returnTo) ?? asVec(raw.streetPos) ?? asVec(raw.fromPos) ?? asVec(raw.from) ?? def?.entrance?.returnAt ?? def?.entrance?.at ?? { x: 0, z: 0 },
    returnHeading: asNumber(raw.returnHeading) ?? asNumber(raw.streetHeading) ?? asNumber(raw.fromHeading) ?? def?.entrance?.returnHeading ?? defaultReturnHeading(def),
    spawnPos: asVec(raw.spawnPos) ?? asVec(raw.spawn) ?? def?.spawn,
    spawnHeading: asNumber(raw.spawnHeading) ?? def?.spawnHeading,
  }
}

export function extractExitHeading(state: unknown): number | null {
  if (!isRecord(state)) return null
  const h = asNumber(state.returnHeading) ?? asNumber(state.lastReturnHeading) ?? asNumber(state.playerHeading)
  return h ?? null
}
