// Greybox de uma rua velha do Cairo (Sayyida Zeinab). Arquitetura própria (estilo 'egito', render/egito.ts):
// casas de telhado plano com muxarabi, mesquita com minarete e um arco pontudo (باب) sobre a rua.
// Nada de Freiburg aqui: sem Bächle (`water` vazio), sem telhado de duas águas, sem casario europeu ao fundo.
// Hug/lena/decoys são âncoras do encontro do barquinho (Freiburg); aqui ficam paradas num ponto caminhável.
import type { MapData } from '../core/map.ts'

const ARENITO = '#d9c29a', OCRE = '#c99a5b', CAL = '#e8dcc4', POEIRA = '#bfa882'

export const cairoMapa: MapData = {
  estilo: 'egito',
  bounds: { minX: -30, maxX: 30, minZ: -24, maxZ: 24 },
  ground: '#cdb994',
  boxes: [
    { x: 2, z: -13, w: 16, d: 10, h: 9, color: ARENITO, name: 'جامع · mesquita', kind: 'mesquita' },
    // arco sobre a rua: d > w, então o vão se atravessa ao longo de x (a rua corre leste–oeste)
    { x: -9, z: 3, w: 0.9, d: 10, h: 6, color: OCRE, name: 'باب · portão', kind: 'arco' },
    { x: -17, z: 12, w: 10, d: 7, floors: 3, color: CAL, name: 'كشري سيد · kušari do ʿAmm Sayyid', entry: 'north', kind: 'cairo' },
    { x: 16, z: 12, w: 10, d: 7, floors: 2, color: POEIRA, name: 'عيش · padaria da Mona', entry: 'north', kind: 'cairo' },
    { x: 2, z: 13, w: 9, d: 6, floors: 3, color: OCRE, kind: 'cairo' },
    { x: 24, z: -8, w: 6, d: 12, floors: 3, color: CAL, kind: 'cairo' },
    { x: -24, z: -10, w: 8, d: 10, floors: 2, color: ARENITO, kind: 'cairo' },
  ],
  props: [
    { x: -4, z: -5, kind: 'arvore', r: 0.8 },
    { x: 12, z: -5, kind: 'arvore', r: 0.8 },
    { x: 6, z: 7.5, kind: 'banco' },
  ],
  water: [],
  branchOk: [],
  branchWrong: [],
  anchors: { start: { x: -24, z: 2 }, hug: { x: -16, z: 6 }, lena: { x: 0, z: 4 }, lenaWait: { x: 0, z: 4 }, decoys: [], clumps: [] },
  labels: [
    { text: 'جامع · mesquita', at: { x: 2, z: -13 } },
    { text: 'كشري · kušari do ʿAmm Sayyid', at: { x: -17, z: 7.5 } },
    { text: 'عيش · pão da Mona', at: { x: 16, z: 7.5 } },
    { text: 'محطة · estação', at: { x: -27, z: 4 } },
  ],
  stations: [{ id: 'cairo', at: { x: -27, z: 2 }, label: 'محطة مصر' }],
}
