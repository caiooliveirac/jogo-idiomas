// Amostra em metros. A fachada e sua colisão usam o mesmo gerador das padarias jogáveis.
import { escala } from './escala.ts'
import type { MapData } from '../core/map.ts'
import type { Vec } from '../core/types.ts'

export const calibrationDoor = { center: { x: 0, z: 0 }, width: escala.porta.largura, height: escala.porta.altura }
export const calibrationObstacle = { x: 2, z: -5 }
export const calibrationRoute: Vec[] = [{ x: 0, z: -11 }, { x: 0, z: 1.2 }, { x: 0, z: -3 }, { x: 4, z: -3 }, { x: 4, z: -8 }]
export const calibrationMap: MapData = {
  bounds: { minX: -12, maxX: 12, minZ: -18, maxZ: 10 }, ground: '#cdbb9c',
  street: { x: 0, z: -escala.rua.calcada - escala.rua.larguraReferencia / 2, w: 12, d: escala.rua.larguraReferencia },
  boxes: [
    { x: 0, z: 3, w: 12, d: 6, floors: 3, entry: 'north', kind: 'casa', color: '#d7ab75', name: 'Bäckerei Hug' },
    { x: -6, z: -12, w: 3, d: 4, floors: 2, kind: 'casa', color: '#bc8772' },
  ],
  props: [{ ...calibrationObstacle, kind: 'arvore', r: 0.45 }, { x: -3.5, z: -1, kind: 'banco' }],
  water: [], branchOk: [], branchWrong: [],
  anchors: { start: calibrationRoute[0], hug: calibrationDoor.center, lena: { x: -8, z: 3 },
    lenaWait: { x: -8, z: 3 }, clumps: [], decoys: [] }, labels: [],
}
