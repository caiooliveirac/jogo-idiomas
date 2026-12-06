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
export function furnishings(map: MapData): Solid[] {
  return [...map.props.filter(p => p.kind === 'banco').map(benchSeat),
    ...map.boxes.filter(b => b.name === 'Bäckerei Hug').map(shopCounter)]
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
