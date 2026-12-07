import type { Vec } from './types.ts'
import type { Box, MapData } from './map.ts'
import { buildingSolids, type Solid } from './entrada.ts'
import { escala } from './escala.ts'

export function benchSeat(p: Vec): Solid {
  return { ...p, w: 1.55, d: 0.42, bottom: escala.mobiliario.banco - 0.08, top: escala.mobiliario.banco }
}
export function shopCounter(b: Box): Solid {
  return { x: b.x + 2.6, z: b.z - b.d / 2 - 1.25, w: 3.2, d: 0.8, bottom: 0, top: escala.mobiliario.balcao }
}
/** Estantes da vitrine, dos dois lados da porta de uma loja com `balcaoRua` (antes só desenhadas, sem volume:
 * quem atendia e o jogador atravessavam). */
export function shopShelves(b: Box): Solid[] {
  return [-2.6, 2.6].map(bay => ({ x: b.x + bay, z: b.z - b.d / 2 - 0.19, w: 3.46, d: 0.64, bottom: 0, top: 1.45 }))
}
export function furnishings(map: MapData): Solid[] {
  return [...map.props.filter(p => p.kind === 'banco').map(benchSeat),
    ...map.boxes.filter(b => Boolean(b.balcaoRua)).flatMap(b => [shopCounter(b), ...shopShelves(b)]),
    ...(map.canais ?? []).map(c => ({ ...c, bottom: 0, top: 0.18 }))]
}
export function cameraSolids(map: MapData): Solid[] {
  const volumes = [...map.boxes.flatMap(buildingSolids), ...furnishings(map)]
  for (const p of map.props) {
    if (p.kind === 'arvore') volumes.push(
      { x: p.x, z: p.z, w: 0.5, d: 0.5, bottom: 0, top: 2.05 },
      { x: p.x, z: p.z, w: 2.9, d: 2.9, bottom: 1.75, top: 4.80 })
    if (p.kind === 'fonte') volumes.push({ x: p.x, z: p.z, w: 0.52, d: 0.52, bottom: 0, top: 2.6 })
  }
  for (const s of map.stations ?? []) volumes.push({ x: s.at.x - 1.2, z: s.at.z, w: 2.2, d: 1.6, bottom: 0, top: 2.6 })
  return volumes
}
