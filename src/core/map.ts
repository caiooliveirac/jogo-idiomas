// Geometria do mapa e utilidades de caminho, sem render (T-03).
import { furnishings } from './ambiente.ts'
import { buildingSolids, type Side, type Solid } from './entrada.ts'
import { escala } from './escala.ts'
import type { Vec } from './types.ts'

export type Box = ({ h: number; floors?: never } | { floors: number; h?: never }) & { x: number; z: number; w: number; d: number; color: string; entry?: Side; roof?: string; name?: string; kind?: 'casa' | 'muenster' | 'barraca' }
export interface Prop { x: number; z: number; kind: 'arvore' | 'fonte' | 'grade' | 'banco'; r?: number }

export interface MapData {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
  ground: string
  street?: { x: number; z: number; w: number; d: number }
  boxes: Box[]
  props: Prop[]
  /** Canaleta principal até a bifurcação. */
  water: Vec[]
  /** Braço certo (o barco segue) e braço errado (balão de ajuda). */
  branchOk: Vec[]
  branchWrong: Vec[]
  anchors: { start: Vec; hug: Vec; lena: Vec; lenaWait: Vec; decoys: number[]; clumps: number[] }
  labels: { text: string; at: Vec }[]
  /** Estações de trem: chegar perto abre o painel de viagem. */
  stations?: { id: string; at: Vec; label: string }[]
}

export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z)

export function pathLength(pts: Vec[]) {
  let L = 0
  for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i])
  return L
}

/** Ponto a `s` metros do início da polilinha, com a direção do trecho. */
export function pointAt(pts: Vec[], s: number): Vec & { dx: number; dz: number } {
  let left = Math.max(0, s)
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], seg = dist(a, b)
    if (left <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, left / seg) : 0
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / (seg || 1), dz: (b.z - a.z) / (seg || 1) }
    }
    left -= seg
  }
  const p = pts[pts.length - 1]
  return { x: p.x, z: p.z, dx: 0, dz: 0 }
}

/** Distância do ponto até a polilinha (para saber se o jogador pisou na água). */
export function distToPath(p: Vec, pts: Vec[]) {
  let best = Infinity
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]
    const vx = b.x - a.x, vz = b.z - a.z
    const L2 = vx * vx + vz * vz || 1
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.z - a.z) * vz) / L2))
    best = Math.min(best, Math.hypot(p.x - (a.x + vx * t), p.z - (a.z + vz * t)))
  }
  return best
}

const R = escala.adulto.raioColisao
const walls = new WeakMap<MapData, Solid[]>()
function walkBarriers(m: MapData) {
  let solids = walls.get(m)
  if (!solids) {
    solids = [...m.boxes.flatMap(buildingSolids), ...furnishings(m)].filter(s => s.bottom < escala.adulto.altura && s.top > 0)
    walls.set(m, solids)
  }
  return solids
}

function blocked(m: MapData, p: Vec) {
  const b = m.bounds
  if (p.x < b.minX + R || p.x > b.maxX - R || p.z < b.minZ + R || p.z > b.maxZ - R) return true
  for (const o of walkBarriers(m)) {
    if (Math.abs(p.x - o.x) < o.w / 2 + R && Math.abs(p.z - o.z) < o.d / 2 + R) return true
  }
  for (const o of m.props) {
    if ((o.kind === 'fonte' || o.kind === 'arvore') && dist(p, o) < (o.r ?? 0.6) + R) return true
  }
  return false
}

/** Anda de `from` rumo a `to` no máximo `step` metros, deslizando nas paredes. */
export function moveToward(m: MapData, from: Vec, to: Vec, step: number): Vec {
  const d = dist(from, to)
  if (d < 1e-6) return from
  const k = Math.min(1, step / d)
  const nx = from.x + (to.x - from.x) * k, nz = from.z + (to.z - from.z) * k
  if (!blocked(m, { x: nx, z: nz })) return { x: nx, z: nz }
  if (!blocked(m, { x: nx, z: from.z })) return { x: nx, z: from.z }
  if (!blocked(m, { x: from.x, z: nz })) return { x: from.x, z: nz }
  return from
}

export function isBlocked(m: MapData, p: Vec) { return blocked(m, p) }
