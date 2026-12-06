// Lugares para sentar (bancos do mapa): o herói senta virado para o lado de onde chegou e vê a cidade passar.
import { escala } from './escala.ts'
import type { MapData } from './map.ts'
import type { Vec } from './types.ts'

export interface Assento { pos: Vec; altura: number; /** comprimento do banco ao longo de x */ banco: Vec }

export function assentos(m: MapData): Assento[] {
  // cada banco (1,55 m ao longo de x) tem dois lugares
  return m.props.filter(p => p.kind === 'banco').flatMap(p =>
    [-0.4, 0.4].map(dx => ({ pos: { x: p.x + dx, z: p.z }, altura: escala.mobiliario.banco, banco: { x: p.x, z: p.z } })))
}

/** Lugar livre mais perto, até `raio` m. */
export function assentoPerto(lista: Assento[], de: Vec, raio = 1.6): Assento | null {
  let melhor: Assento | null = null, d = raio
  for (const a of lista) {
    const x = Math.hypot(a.pos.x - de.x, a.pos.z - de.z)
    if (x < d) { d = x; melhor = a }
  }
  return melhor
}

/** Vira para o lado (frente/trás do banco) em que o herói estava: rumo 0 = +Z. Os pés ficam 0,45 m à frente. */
export function comoSentar(a: Assento, de: Vec): { rumo: number; pes: Vec; levantar: Vec } {
  const lado = de.z >= a.banco.z ? 1 : -1
  return { rumo: lado > 0 ? 0 : Math.PI, pes: { x: a.pos.x, z: a.pos.z + lado * 0.42 }, levantar: { x: a.pos.x, z: a.pos.z + lado * 0.75 } }
}
