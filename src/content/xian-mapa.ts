// Greybox de uma rua perto da Torre do Tambor (鼓楼) e da entrada do bairro muçulmano (回民街) em Xi'an.
// Arquitetura própria (estilo 'china', render/china.ts): Torre do Tambor, arco paifang, lojas de tijolo cinza e quiosque.
// Nada de Freiburg ou Kyoto aqui: sem Bächle (`water` vazio), sem enxaimel, sem casario europeu ao fundo.
// Hug/lena/decoys são âncoras do encontro do barquinho (Freiburg); aqui ficam paradas em pontos caminháveis.
import type { MapData } from '../core/map.ts'

const TIJOLO = '#7d807d', TIJOLO_CLARO = '#969792', TELHA = '#343a40', VERMELHO = '#a92c24'

export const xianMapa: MapData = {
  estilo: 'china',
  bounds: { minX: -30, maxX: 30, minZ: -24, maxZ: 24 },
  ground: '#beb9ac',
  boxes: [
    { x: 0, z: -13, w: 18, d: 10, h: 5.5, color: TIJOLO, roof: TELHA, name: '鼓楼 · Torre do Tambor', kind: 'torre-tambor' },
    { x: 0, z: -2.5, w: 7, d: 0.9, h: 5.8, color: VERMELHO, roof: TELHA, name: '回民街 · paifang', kind: 'paifang' },
    { x: -16, z: 12, w: 10, d: 7, floors: 2, color: TIJOLO, roof: TELHA, name: '鼓楼茶馆 · casa de chá', entry: 'north', kind: 'loja-xian' },
    { x: 15, z: 11, w: 7, d: 4.5, h: 3.4, color: TIJOLO, roof: TELHA, name: '老马面馆 · quiosque do Lǎo Mǎ', kind: 'quiosque' },
    { x: -25, z: -7, w: 6, d: 12, floors: 2, color: TIJOLO_CLARO, roof: TELHA, name: '西安书店 · livraria', entry: 'east', kind: 'loja-xian' },
    { x: 25, z: -7, w: 6, d: 12, floors: 2, color: TIJOLO, roof: TELHA, name: '长安老铺 · loja tradicional', entry: 'west', kind: 'loja-xian' },
    { x: 24, z: 12, w: 6, d: 8, floors: 2, color: TIJOLO_CLARO, roof: TELHA, kind: 'loja-xian' },
  ],
  props: [
    { x: -10, z: -5.5, kind: 'arvore', r: 0.8 },
    { x: 10, z: -5.5, kind: 'arvore', r: 0.8 },
    { x: -5, z: -5.5, kind: 'banco' },
  ],
  water: [],
  branchOk: [],
  branchWrong: [],
  anchors: { start: { x: -23, z: 3 }, hug: { x: 15, z: 6.8 }, lena: { x: 0, z: 1.2 }, lenaWait: { x: 0, z: 1.2 }, decoys: [], clumps: [] },
  labels: [
    { text: '鼓楼 · Torre do Tambor', at: { x: 0, z: -13 } },
    { text: '回民街 · entrada do bairro muçulmano', at: { x: 0, z: -2.5 } },
    { text: '鼓楼茶馆 · casa de chá', at: { x: -16, z: 7.5 } },
    { text: '老马面馆 · quiosque do Lǎo Mǎ', at: { x: 15, z: 8 } },
    { text: '西安站 · estação', at: { x: -26, z: 5 } },
  ],
  stations: [{ id: 'xian', at: { x: -26, z: 3 }, label: '西安站' }],
}
