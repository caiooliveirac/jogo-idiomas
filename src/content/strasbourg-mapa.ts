// Mapa greybox da praça da catedral de Strasbourg (pacote multi-NPC). Mesma linguagem visual de Freiburg.
import type { MapData } from '../core/map.ts'

const ROSA = '#c98c7a', ENXAIMEL = '#efe2c8', TELHA = '#7f3b2c'

export const strasbourgMapa: MapData = {
  bounds: { minX: -30, maxX: 30, minZ: -24, maxZ: 24 },
  ground: '#cbbfa6',
  boxes: [
    { x: 0, z: -8, w: 24, d: 12, h: 15, color: ROSA, roof: '#5b4a46', name: 'Cathédrale', kind: 'muenster' },
    { x: -14, z: -8, w: 6, d: 6, h: 26, color: ROSA, roof: ROSA, kind: 'muenster' },
    { x: -14, z: 16, w: 12, d: 6, floors: 4, color: ENXAIMEL, roof: TELHA, name: 'Maison Kammerzell', kind: 'casa' },
    { x: 4, z: 16, w: 12, d: 6, floors: 3, color: '#e6c79a', roof: TELHA, name: 'Boulangerie Roux', entry: 'north', kind: 'casa' },
    { x: 20, z: 16, w: 10, d: 6, floors: 3, color: '#d9a89a', roof: TELHA, kind: 'casa' },
    { x: 24, z: -6, w: 6, d: 14, floors: 3, color: ENXAIMEL, roof: TELHA, kind: 'casa' },
    { x: -26, z: -6, w: 6, d: 14, floors: 3, color: '#b9c6a8', roof: TELHA, kind: 'casa' },
  ],
  props: [
    { x: 14, z: 4, kind: 'arvore', r: 0.8 },
    { x: -20, z: 6, kind: 'arvore', r: 0.8 },
    { x: 12.5, z: 19.6, kind: 'estojo' },
  ],
  water: [{ x: 29, z: 21 }, { x: -29, z: 21 }],
  branchOk: [],
  branchWrong: [],
  anchors: { start: { x: -24, z: 8 }, hug: { x: 6, z: 9.6 }, lena: { x: 0, z: 0 }, lenaWait: { x: 0, z: 0 }, decoys: [], clumps: [] },
  labels: [
    { text: 'Cathédrale', at: { x: 0, z: -8 } },
    { text: 'Maison Kammerzell', at: { x: -14, z: 14.8 } },
    { text: 'Bouquiniste Henri', at: { x: -14, z: 12.2 } },
    { text: 'Boulangerie Roux', at: { x: 4, z: 13.5 } },
    { text: 'Quai de l’Ill · ~ l’Ill ~', at: { x: 10, z: 22.5 } },
    { text: 'Gare', at: { x: -27, z: 10 } },
  ],
  stations: [{ id: 'strasbourg', at: { x: -27, z: 10 }, label: 'Gare' }],
}
