// Os mesmos volumes alimentam paredes visíveis, colisão do pedestre e braço da câmera.
import type { Box } from './map.ts'
import { escala, wallHeight } from './escala.ts'

export type Side = 'north' | 'south' | 'east' | 'west'
export interface Solid { x: number; z: number; w: number; d: number; bottom: number; top: number }
export const sideAngle: Record<Side, number> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }
export function streetSide(b: Box): Side {
  return b.entry ?? (b.w >= b.d ? (b.z > 0 ? 'north' : 'south') : (b.x > 0 ? 'west' : 'east'))
}
export function buildingSolids(b: Box): Solid[] {
  const height = wallHeight(b)
  if (b.kind === 'torii' || b.kind === 'paifang') {
    // só os dois pilares bloqueiam; passa-se por baixo
    const ao = b.w >= b.d, vao = ao ? b.w : b.d
    return [-1, 1].map(s => ({ x: b.x + (ao ? s * (vao / 2 - 0.4) : 0), z: b.z + (ao ? 0 : s * (vao / 2 - 0.4)), w: 0.6, d: 0.6, bottom: 0, top: height }))
  }
  if (b.kind === 'arco') {
    // arco de passagem do Cairo: só os dois pilares bloqueiam; o vão central fica livre
    return pilaresDoArco(b).map(p => ({ ...p, bottom: 0, top: height }))
  }
  if (b.kind === 'ponte-dublin') {
    // Ha'penny Bridge: só os dois guarda-corpos laterais bloqueiam; o tabuleiro central é transitável
    const altoGuarda = Math.min(height, 1.35)
    return guardaCorposDaPonte(b).map(g => ({ ...g, bottom: 0, top: altoGuarda }))
  }
  if (!b.entry) return [{ x: b.x, z: b.z, w: b.w, d: b.d, bottom: 0, top: height }]
  const alongX = b.entry === 'north' || b.entry === 'south'
  const width = alongX ? b.w : b.d, depth = alongX ? b.d : b.w
  const sign = (b.entry === 'north' || b.entry === 'west') ? -1 : 1
  const opening = escala.porta.largura
  const recess = Math.min(escala.porta.vestibulo, depth / 2)
  function block(across: number, inward: number, span: number, length: number, bottom: number, top: number): Solid {
    const offset = sign * (depth / 2 - inward)
    return { x: b.x + (alongX ? across : offset), z: b.z + (alongX ? offset : across),
      w: alongX ? span : length, d: alongX ? length : span, bottom, top }
  }
  const flank = (width - opening) / 2
  return [
    block(-(opening + flank) / 2, recess / 2, flank, recess, 0, height),
    block((opening + flank) / 2, recess / 2, flank, recess, 0, height),
    block(0, recess / 2, opening, recess, escala.porta.altura, height),
    block(0, (depth + recess) / 2, width, depth - recess, 0, height),
  ]
}

/** Pilares do arco (kind 'arco'): largura `PILAR_ARCO`, encostados nas pontas do vão. Render e colisão usam a mesma conta. */
export const PILAR_ARCO = 0.9
export function pilaresDoArco(b: Box): { x: number; z: number; w: number; d: number }[] {
  const ao = b.w >= b.d, vao = ao ? b.w : b.d, fundo = ao ? b.d : b.w
  const off = vao / 2 - PILAR_ARCO / 2
  return [-1, 1].map(s => ({
    x: b.x + (ao ? s * off : 0), z: b.z + (ao ? 0 : s * off),
    w: ao ? PILAR_ARCO : fundo, d: ao ? fundo : PILAR_ARCO,
  }))
}

/** Guarda-corpos laterais de uma ponte pedestre (`kind: 'ponte-dublin'`): mesma geometria para colisão e render. */
export const GUARDA_CORPO_PONTE = 0.36
export function guardaCorposDaPonte(b: Box): { x: number; z: number; w: number; d: number }[] {
  const aoZ = b.d >= b.w
  const largura = aoZ ? b.w : b.d
  const off = largura / 2 - GUARDA_CORPO_PONTE / 2
  return [-1, 1].map(s => ({
    x: b.x + (aoZ ? s * off : 0), z: b.z + (aoZ ? 0 : s * off),
    w: aoZ ? GUARDA_CORPO_PONTE : b.w, d: aoZ ? b.d : GUARDA_CORPO_PONTE,
  }))
}
