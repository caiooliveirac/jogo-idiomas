// Greybox da rua Beiyuanmen (北院门), no bairro muçulmano (回民街) de Xi'an, do sul até a Torre do Tambor (鼓楼).
// Norte = −z: quem chega da estação (sul, +z) já olha pela rua até a Torre do Tambor, que fecha o eixo.
// A oeste sai a viela Huajuexiang (化觉巷), que leva à Grande Mesquita com o pavilhão 省心楼.
// Arquitetura própria (estilo 'china', render/china.ts). Nada de Freiburg, Strasbourg ou Kyoto: sem água, sem
// fachada europeia, sem kit de casas de outra cidade. O casario sem nome é `loja-xian` pronto para o kit chinês.
// Hug/lena/decoys são âncoras do barquinho de Freiburg; aqui só servem para apontar o rumo inicial do herói.
import type { Box, MapData } from '../core/map.ts'
import { xianInteriors } from './xian-interiores.ts'
import { multidaoXian } from './multidao-xian.ts'

const TIJOLO = '#7d807d', TIJOLO_CLARO = '#969792', TELHA = '#343a40', TELHA_VERDE = '#2f5a4a', VERMELHO = '#8e2f26'

/** Casario de uma face da rua: `frente` para a Beiyuanmen (oeste olha +x, leste olha −x). */
const lojas = (x: number, frente: '+x' | '-x', zs: [z: number, d: number][]): Box[] =>
  zs.map(([z, d], i) => ({ x, z, w: 8, d, floors: 2, color: i % 2 ? TIJOLO_CLARO : TIJOLO, roof: TELHA, kind: 'loja-xian', frente }))

/** Loja de paomo do Lǎo Mǎ: porta na face oeste, para a Beiyuanmen (vestíbulo = escala.porta.vestibulo). */
export const LOJA_PAOMO: Box = { x: 8.5, z: 4.5, w: 8, d: 7, floors: 2, color: TIJOLO, roof: TELHA, name: '老马泡馍馆 · Loja de Paomo', entry: 'west', kind: 'loja-xian' }

export const xianMapa: MapData = {
  estilo: 'china',
  bounds: { minX: -32, maxX: 14, minZ: -40, maxZ: 36 },
  ground: '#beb9ac',
  boxes: [
    // 鼓楼: fecha a rua ao norte, porte dominante (24 × 14 m)
    { x: 0, z: -30, w: 24, d: 14, h: 9, color: TIJOLO, roof: TELHA, name: '鼓楼 · Gulou (Torre do Tambor)', kind: 'torre-tambor' },
    // 化觉巷 省心楼: no fim da viela, portal voltado para leste (para a viela)
    { x: -24, z: -8, w: 12, d: 14, h: 4.5, color: TIJOLO_CLARO, roof: TELHA_VERDE, name: '化觉巷 省心楼 · Mesquita', kind: 'mesquita' },
    LOJA_PAOMO,
    // lado oeste da Beiyuanmen (a viela 化觉巷 corta entre z −10 e −6)
    ...lojas(-8.5, '+x', [[25.5, 7], [18.5, 7], [11.5, 7], [4.5, 7], [-2.5, 7], [-13, 6], [-19.5, 7]]),
    // lado leste (a loja de paomo ocupa z 1–8)
    ...lojas(8.5, '-x', [[25.5, 7], [18.5, 7], [11.5, 7], [-2.5, 7], [-9.5, 7], [-16.5, 7]]),
    // bocas da viela 化觉巷, entre a rua e a mesquita
    { x: -15.25, z: -3.5, w: 5.5, d: 5, floors: 1, color: TIJOLO, roof: TELHA, kind: 'loja-xian', frente: '-z' },
    { x: -15.25, z: -12.5, w: 5.5, d: 5, floors: 1, color: TIJOLO_CLARO, roof: TELHA, kind: 'loja-xian', frente: '+z' },
  ],
  props: [
    { x: -3.6, z: 22, kind: 'banco' },
    { x: 3.6, z: -14, kind: 'arvore', r: 0.6 },
    { x: -3.6, z: -18, kind: 'arvore', r: 0.6 },
  ],
  water: [],
  branchOk: [],
  branchWrong: [],
  // start no sul da rua, hug adiante (−z): o herói nasce olhando para a Torre do Tambor
  anchors: { start: { x: 0, z: 30 }, hug: { x: 0, z: 18 }, lena: { x: 0, z: -18 }, lenaWait: { x: 0, z: -18 }, decoys: [], clumps: [] },
  labels: [
    { text: '鼓楼 · Torre do Tambor', at: { x: 0, z: -24 } },
    { text: '北院门 · Beiyuanmen', at: { x: 0, z: 10 } },
    { text: '化觉巷 · viela da Mesquita', at: { x: -11, z: -8 } },
    { text: '省心楼 · Grande Mesquita', at: { x: -17.5, z: -8 } },
    { text: '老马泡馍馆 · Loja de Paomo', at: { x: 4, z: 4.5 } },
    { text: '西安站 · estação', at: { x: -3, z: 34 } },
  ],
  stations: [{ id: 'xian', at: { x: -3, z: 33 }, label: '西安站' }],
  interiors: xianInteriors,
  multidao: multidaoXian,
}
