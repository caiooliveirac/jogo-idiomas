// Greybox de uma rua de templo em Kyoto. Arquitetura própria (estilo 'japao', render/japao.ts): templo, torii, machiya.
// Nada de Freiburg aqui: sem Bächle (`water` vazio), sem enxaimel, sem casario europeu ao fundo.
// Hug/lena/decoys são âncoras do encontro do barquinho (Freiburg); aqui ficam paradas num ponto caminhável.
import type { MapData } from '../core/map.ts'

const MADEIRA = '#8a5a3c', TELHA = '#3c3f46', CAL = '#ece4d4', VERMELHO = '#b8432f'

export const kyotoMapa: MapData = {
  estilo: 'japao',
  bounds: { minX: -30, maxX: 30, minZ: -24, maxZ: 24 },
  ground: '#c9c0ad',
  boxes: [
    { x: 0, z: -12, w: 18, d: 9, h: 6, color: MADEIRA, roof: TELHA, name: 'お寺 · Tempel', kind: 'templo' },
    { x: 0, z: -2, w: 6, d: 0.6, h: 5.5, color: VERMELHO, name: '鳥居 · torii', kind: 'torii' },
    { x: -18, z: 10, w: 10, d: 7, floors: 2, color: CAL, roof: TELHA, name: 'はるとの こうぼう', entry: 'north', kind: 'machiya' },
    { x: 14, z: 12, w: 10, d: 6, floors: 2, color: '#d8c3a0', roof: TELHA, name: 'たなかの おちゃや', entry: 'north', kind: 'machiya' },
    { x: 24, z: -6, w: 6, d: 12, floors: 2, color: CAL, roof: TELHA, kind: 'machiya' },
    { x: -26, z: -8, w: 6, d: 12, floors: 2, color: '#b9b2a2', roof: TELHA, kind: 'machiya' },
  ],
  props: [
    { x: -9, z: -5, kind: 'arvore', r: 0.8 },
    { x: 9, z: -5, kind: 'arvore', r: 0.8 },
    { x: -4, z: -6, kind: 'banco' },
  ],
  water: [],
  branchOk: [],
  branchWrong: [],
  anchors: { start: { x: -24, z: 2 }, hug: { x: 14, z: 6 }, lena: { x: 0, z: 4 }, lenaWait: { x: 0, z: 4 }, decoys: [], clumps: [] },
  labels: [
    { text: 'お寺 · templo', at: { x: 0, z: -12 } },
    { text: 'はるとの こうぼう · oficina do Haruto', at: { x: -18, z: 5.5 } },
    { text: 'たなかの おちゃや · casa de chá', at: { x: 14, z: 8 } },
    { text: '京都駅 · estação', at: { x: -27, z: 4 } },
  ],
  stations: [{ id: 'kyoto', at: { x: -27, z: 2 }, label: '京都駅' }],
}
