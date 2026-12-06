// Núcleo puro de interiores (sem DOM, three.js ou áudio).
// Contrato reutilizável de entrada/saída, colisão interna, fixtures, persistência e integração por interface.
import { INTERIORS } from '../content/interiores.ts'
import type { Solid } from './entrada.ts'
import { escala } from './escala.ts'
import type { Game } from './game.ts'
import { dist, isBlocked } from './map.ts'
import type { FlagCond, Vec } from './types.ts'

export interface InteriorBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export type InteriorSolidKind = 'balcao' | 'estante' | 'vitrine' | 'mesa' | 'parede'

export interface InteriorSolid extends Solid {
  id: string
  kind: InteriorSolidKind
  color: string
  label?: string
}

export interface InteriorInspectVariant {
  if: FlagCond
  subtitle?: string
  de: string
  pt: string
  historyNote?: string
}

export interface InteriorInspectDef {
  title: string
  subtitle?: string
  de: string
  pt: string
  historyNote?: string
  variants?: readonly InteriorInspectVariant[]
}

export interface ResolvedInspect {
  title: string
  subtitle?: string
  de: string
  pt: string
  historyNote?: string
  variantMatched: boolean
}

export interface InteriorNpcDef {
  id: string
  who: string
  name: string
  at: Vec
  interactAt: Vec
  radius: number
  actionLabel: string
  work?: boolean
  modelo?: string
  nodeId?: string
  doneFlag?: string
  fallbackInspect?: InteriorInspectDef
  orderId?: string
}

export type InteriorFixtureKind = 'inspect' | 'order' | 'dialog'

export interface InteriorFixtureDef {
  id: string
  kind: InteriorFixtureKind
  label: string
  actionLabel: string
  at: Vec
  interactAt: Vec
  radius: number
  inspect?: InteriorInspectDef
  orderId?: string
  nodeId?: string
  doneFlag?: string
  npcId?: string
  fallbackInspect?: InteriorInspectDef
}

export interface InteriorPortalDef {
  at: Vec
  returnAt: Vec
  radius: number
  label: string
  actionLabel: string
}

export interface InteriorExitDef {
  at: Vec
  radius: number
  label: string
  actionLabel: string
}

export interface InteriorDef {
  id: string
  cityId: string
  name: string
  subtitle?: string
  floorColor: string
  wallColor: string
  bounds: InteriorBounds
  entry: Vec
  exit: InteriorExitDef
  portal: InteriorPortalDef
  solids: readonly InteriorSolid[]
  npcs: readonly InteriorNpcDef[]
  fixtures: readonly InteriorFixtureDef[]
}

export interface ActiveInteriorState {
  id: string
  returnAt: Vec
}

export interface InteriorHistory {
  visited: string[]
  inspected: string[]
}

export interface SavedInteriorActive {
  id: string
  at: Vec
  returnAt: Vec
}

export interface SavedCityInteriors {
  active?: SavedInteriorActive
  visited: string[]
  inspected: string[]
}

export interface InteriorPortalMatch {
  interior: InteriorDef
  dist: number
  actionLabel: string
}

export type InteriorActionMatch =
  | {
      kind: 'exit'
      interior: InteriorDef
      id: 'exit'
      label: string
      actionLabel: string
      at: Vec
      dist: number
    }
  | {
      kind: 'dialog'
      interior: InteriorDef
      id: string
      npcId: string
      nodeId: string
      doneFlag?: string
      fallbackInspect?: InteriorInspectDef
      label: string
      actionLabel: string
      at: Vec
      dist: number
    }
  | {
      kind: 'order'
      interior: InteriorDef
      id: string
      orderId: string
      label: string
      actionLabel: string
      at: Vec
      dist: number
    }
  | {
      kind: 'inspect'
      interior: InteriorDef
      id: string
      inspect: InteriorInspectDef
      label: string
      actionLabel: string
      at: Vec
      dist: number
    }

export interface InteriorHost {
  openDialog(req: {
    interior: InteriorDef
    id: string
    npcId: string
    nodeId: string
    doneFlag?: string
    fallbackInspect?: InteriorInspectDef
  }): void
  openOrder(req: {
    interior: InteriorDef
    id: string
    orderId: string
  }): void
  openInspect(req: {
    interior: InteriorDef
    id: string
    inspect: InteriorInspectDef
  }): void
  exit(req: { interior: InteriorDef }): void
}

export interface InteriorLabel {
  key: string
  text: string
  at: Vec
  y: number
  kind: 'exit' | 'npc' | 'fixture'
}

const R = escala.adulto.raioColisao

function matchesCond(flags: readonly string[], cond?: FlagCond): boolean {
  if (!cond) return true
  const check = (f: string) => (f.startsWith('!') ? !flags.includes(f.slice(1)) : flags.includes(f))
  return typeof cond === 'string' ? check(cond) : cond.every(check)
}

function cleanIdList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return [...new Set(raw.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map(x => x.trim()))]
}

function cleanVec(raw: unknown): Vec | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const v = raw as { x?: unknown; z?: unknown }
  const x = typeof v.x === 'number' ? v.x : Number.NaN
  const z = typeof v.z === 'number' ? v.z : Number.NaN
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null
  return { x: Math.round(x * 1000) / 1000, z: Math.round(z * 1000) / 1000 }
}

export function interiorsForCity(cityId: string): readonly InteriorDef[] {
  const key = cityId.trim().toLowerCase()
  return INTERIORS.filter(item => item.cityId === key)
}

export function interiorById(id: string): InteriorDef | undefined {
  return INTERIORS.find(item => item.id === id)
}

export function activeInterior(g: Game): InteriorDef | null {
  const cur = g.state.interior
  if (!cur) return null
  const def = interiorById(cur.id)
  if (!def || def.cityId !== g.city.id) return null
  return def
}

export function isInteriorBlocked(def: InteriorDef, p: Vec): boolean {
  const b = def.bounds
  if (p.x < b.minX + R || p.x > b.maxX - R || p.z < b.minZ + R || p.z > b.maxZ - R) return true
  for (const s of def.solids) {
    if (s.bottom >= escala.adulto.altura || s.top <= 0) continue
    if (Math.abs(p.x - s.x) < s.w / 2 + R && Math.abs(p.z - s.z) < s.d / 2 + R) return true
  }
  return false
}

export function clampSafeInteriorPos(def: InteriorDef, p: Vec): Vec {
  const clamped: Vec = {
    x: Math.max(def.bounds.minX + R + 0.05, Math.min(def.bounds.maxX - R - 0.05, p.x)),
    z: Math.max(def.bounds.minZ + R + 0.05, Math.min(def.bounds.maxZ - R - 0.05, p.z)),
  }
  if (!isInteriorBlocked(def, clamped)) return clamped
  return { ...def.entry }
}

export function moveInsideInterior(def: InteriorDef, from: Vec, to: Vec, stepDist: number): Vec {
  const d = dist(from, to)
  if (d < 1e-6) return from
  const k = Math.min(1, stepDist / d)
  const nx = from.x + (to.x - from.x) * k
  const nz = from.z + (to.z - from.z) * k
  if (!isInteriorBlocked(def, { x: nx, z: nz })) return { x: nx, z: nz }
  if (!isInteriorBlocked(def, { x: nx, z: from.z })) return { x: nx, z: from.z }
  if (!isInteriorBlocked(def, { x: from.x, z: nz })) return { x: from.x, z: nz }
  return from
}

export function nearbyPortal(g: Game): InteriorPortalMatch | null {
  if (g.state.interior || g.state.phase !== 'explorar') return null
  let best: InteriorPortalMatch | null = null
  for (const interior of interiorsForCity(g.city.id)) {
    const d = dist(g.state.player, interior.portal.at)
    if (d <= interior.portal.radius && (!best || d < best.dist)) {
      best = { interior, dist: d, actionLabel: interior.portal.actionLabel }
    }
  }
  return best
}

export function nearbyInteriorAction(g: Game): InteriorActionMatch | null {
  const def = activeInterior(g)
  if (!def || g.state.phase !== 'explorar') return null

  let best: InteriorActionMatch | null = null
  const consider = (cand: InteriorActionMatch) => {
    if (!best || cand.dist < best.dist) best = cand
  }

  const exitDist = dist(g.state.player, def.exit.at)
  if (exitDist <= def.exit.radius) {
    consider({
      kind: 'exit',
      interior: def,
      id: 'exit',
      label: def.exit.label,
      actionLabel: def.exit.actionLabel,
      at: def.exit.at,
      dist: exitDist,
    })
  }

  for (const npc of def.npcs) {
    const d = Math.min(dist(g.state.player, npc.interactAt), dist(g.state.player, npc.at))
    if (d > npc.radius) continue
    if (npc.nodeId) {
      consider({
        kind: 'dialog',
        interior: def,
        id: npc.id,
        npcId: npc.id,
        nodeId: npc.nodeId,
        doneFlag: npc.doneFlag,
        fallbackInspect: npc.fallbackInspect,
        label: npc.name,
        actionLabel: npc.actionLabel,
        at: npc.at,
        dist: d,
      })
    } else if (npc.orderId) {
      consider({
        kind: 'order',
        interior: def,
        id: npc.id,
        orderId: npc.orderId,
        label: npc.name,
        actionLabel: npc.actionLabel,
        at: npc.at,
        dist: d,
      })
    } else if (npc.fallbackInspect) {
      consider({
        kind: 'inspect',
        interior: def,
        id: npc.id,
        inspect: npc.fallbackInspect,
        label: npc.name,
        actionLabel: npc.actionLabel,
        at: npc.at,
        dist: d,
      })
    }
  }

  for (const fx of def.fixtures) {
    const d = Math.min(dist(g.state.player, fx.interactAt), dist(g.state.player, fx.at))
    if (d > fx.radius) continue
    if (fx.kind === 'order' && fx.orderId) {
      consider({
        kind: 'order',
        interior: def,
        id: fx.id,
        orderId: fx.orderId,
        label: fx.label,
        actionLabel: fx.actionLabel,
        at: fx.at,
        dist: d,
      })
    } else if (fx.kind === 'dialog' && fx.nodeId) {
      consider({
        kind: 'dialog',
        interior: def,
        id: fx.id,
        npcId: fx.npcId ?? fx.id,
        nodeId: fx.nodeId,
        doneFlag: fx.doneFlag,
        fallbackInspect: fx.fallbackInspect,
        label: fx.label,
        actionLabel: fx.actionLabel,
        at: fx.at,
        dist: d,
      })
    } else if (fx.inspect) {
      consider({
        kind: 'inspect',
        interior: def,
        id: fx.id,
        inspect: fx.inspect,
        label: fx.label,
        actionLabel: fx.actionLabel,
        at: fx.at,
        dist: d,
      })
    }
  }

  return best
}

export function enterInterior(g: Game, interiorId: string): boolean {
  const def = interiorById(interiorId)
  if (!def || def.cityId !== g.city.id) return false
  if (g.state.phase !== 'explorar') return false

  const returnAt = !g.state.interior && !isBlocked(g.map, g.state.player)
    ? { x: g.state.player.x, z: g.state.player.z }
    : { ...def.portal.returnAt }

  g.state.interior = { id: def.id, returnAt }
  g.state.player = clampSafeInteriorPos(def, def.entry)
  g.state.target = null
  g.state.route = []
  g.state.atStation = null
  g.state.closedNear = null
  if (!g.state.interiorHistory.visited.includes(def.id)) {
    g.state.interiorHistory.visited.push(def.id)
  }
  g.state.memoryRevision++
  return true
}

export function exitInterior(g: Game): boolean {
  const cur = g.state.interior
  if (!cur) return false
  const def = interiorById(cur.id)
  const preferred = cur.returnAt
  const fallback = def?.portal.returnAt ?? g.map.anchors.start
  const safeOut = !isBlocked(g.map, preferred)
    ? { x: preferred.x, z: preferred.z }
    : !isBlocked(g.map, fallback)
      ? { x: fallback.x, z: fallback.z }
      : { ...g.map.anchors.start }

  g.state.interior = null
  g.state.player = safeOut
  g.state.target = null
  g.state.route = []
  g.state.atStation = null
  // Se saiu rente a um morador na rua, evita abrir diálogo automático indesejado no mesmo frame.
  const nearNpc = g.city.npcs.find(n => n.node && dist(safeOut, n.at) < 2.6)
  if (nearNpc) g.state.closedNear = nearNpc.id
  g.state.memoryRevision++
  return true
}

export function fixtureHistoryKey(interiorId: string, fixtureId: string): string {
  return fixtureId.includes(':') ? fixtureId : `${interiorId}:${fixtureId}`
}

export function markFixtureInspected(g: Game, interiorId: string, fixtureId: string): boolean {
  const key = fixtureHistoryKey(interiorId, fixtureId)
  if (g.state.interiorHistory.inspected.includes(key)) return false
  g.state.interiorHistory.inspected.push(key)
  g.state.memoryRevision++
  return true
}

export function isFixtureInspected(g: Game, interiorId: string, fixtureId: string): boolean {
  const key = fixtureHistoryKey(interiorId, fixtureId)
  return g.state.interiorHistory.inspected.includes(key)
}

export function resolveInspectContent(inspect: InteriorInspectDef, flags: readonly string[]): ResolvedInspect {
  for (const variant of inspect.variants ?? []) {
    if (matchesCond(flags, variant.if)) {
      return {
        title: inspect.title,
        subtitle: variant.subtitle ?? inspect.subtitle,
        de: variant.de,
        pt: variant.pt,
        historyNote: variant.historyNote ?? inspect.historyNote,
        variantMatched: true,
      }
    }
  }
  return {
    title: inspect.title,
    subtitle: inspect.subtitle,
    de: inspect.de,
    pt: inspect.pt,
    historyNote: inspect.historyNote,
    variantMatched: false,
  }
}

export function executeInteriorAction(action: InteriorActionMatch, host: InteriorHost): boolean {
  switch (action.kind) {
    case 'exit':
      host.exit({ interior: action.interior })
      return true
    case 'dialog':
      host.openDialog({
        interior: action.interior,
        id: action.id,
        npcId: action.npcId,
        nodeId: action.nodeId,
        doneFlag: action.doneFlag,
        fallbackInspect: action.fallbackInspect,
      })
      return true
    case 'order':
      host.openOrder({
        interior: action.interior,
        id: action.id,
        orderId: action.orderId,
      })
      return true
    case 'inspect':
      host.openInspect({
        interior: action.interior,
        id: action.id,
        inspect: action.inspect,
      })
      return true
  }
}

export function interiorLabels(def: InteriorDef): InteriorLabel[] {
  return [
    { key: `interior:${def.id}:exit`, text: `🚪 ${def.exit.label}`, at: def.exit.at, y: 1.4, kind: 'exit' },
    ...def.npcs.map(npc => ({
      key: `interior:${def.id}:npc:${npc.id}`,
      text: npc.name,
      at: npc.at,
      y: 2.1,
      kind: 'npc' as const,
    })),
    ...def.fixtures.map(fx => ({
      key: `interior:${def.id}:fx:${fx.id}`,
      text: fx.kind === 'order' ? `📜 ${fx.label}` : `🔍 ${fx.label}`,
      at: fx.at,
      y: 1.5,
      kind: 'fixture' as const,
    })),
  ]
}

export function hasCityInteriorsData(data: SavedCityInteriors | null | undefined): boolean {
  if (!data) return false
  return Boolean(data.active) || data.visited.length > 0 || data.inspected.length > 0
}

export function normalizeCityInteriors(raw: unknown): SavedCityInteriors | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const obj = raw as Record<string, unknown>
  const visited = cleanIdList(obj.visited)
  const inspected = cleanIdList(obj.inspected)
  let active: SavedInteriorActive | undefined
  if (obj.active && typeof obj.active === 'object' && !Array.isArray(obj.active)) {
    const a = obj.active as Record<string, unknown>
    const id = typeof a.id === 'string' ? a.id.trim() : ''
    const at = cleanVec(a.at)
    const returnAt = cleanVec(a.returnAt)
    if (id && at && returnAt) active = { id, at, returnAt }
  }
  const clean: SavedCityInteriors = {
    ...(active ? { active } : {}),
    visited,
    inspected,
  }
  return hasCityInteriorsData(clean) ? clean : null
}

export function normalizeInteriorsMap(raw: unknown): Record<string, SavedCityInteriors> {
  const out: Record<string, SavedCityInteriors> = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [cityId, entry] of Object.entries(raw as Record<string, unknown>)) {
    const key = cityId.trim().toLowerCase()
    if (!key || ['__proto__', 'constructor', 'prototype'].includes(key)) continue
    const clean = normalizeCityInteriors(entry)
    if (clean) out[key] = clean
  }
  return out
}

export function captureCityInteriors(g: Game): SavedCityInteriors | null {
  const def = activeInterior(g)
  const active: SavedInteriorActive | undefined = def && g.state.interior
    ? {
        id: def.id,
        at: clampSafeInteriorPos(def, g.state.player),
        returnAt: { x: g.state.interior.returnAt.x, z: g.state.interior.returnAt.z },
      }
    : undefined
  const visited = cleanIdList(g.state.interiorHistory.visited)
  const inspected = cleanIdList(g.state.interiorHistory.inspected)
  const data: SavedCityInteriors = {
    ...(active ? { active } : {}),
    visited,
    inspected,
  }
  return hasCityInteriorsData(data) ? data : null
}

export function clearActiveCityInteriors(data: SavedCityInteriors | undefined): SavedCityInteriors | null {
  if (!data) return null
  const clean = normalizeCityInteriors({ visited: data.visited, inspected: data.inspected })
  return clean
}
