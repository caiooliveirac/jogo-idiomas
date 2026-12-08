// Greybox da rua Beiyuanmen (北院门), no bairro muçulmano (回民街) de Xi'an, do sul até a Torre do Tambor (鼓楼).
// Norte = −z: quem chega da estação (sul, +z) já olha pela rua até a Torre do Tambor, que fecha o eixo.
// A oeste sai a viela Huajuexiang (化觉巷), que leva à Grande Mesquita com o pavilhão 省心楼.
// Arquitetura própria (estilo 'china', render/china.ts). Nada de Freiburg, Strasbourg ou Kyoto: sem água, sem
// fachada europeia, sem kit de casas de outra cidade. O casario sem nome é `loja-xian` pronto para o kit chinês.
// O rumo inicial do herói é `anchors.lookAt` (pacote de cidade, #620): nasce olhando pela rua até a Torre do Tambor.
import type { Box, MapData } from '../core/map.ts'
import { xianInteriors } from './xian-interiores.ts'
import { multidaoXian } from './multidao-xian.ts'

const TIJOLO = '#7d807d', TIJOLO_CLARO = '#969792', TELHA = '#343a40', TELHA_VERDE = '#2f5a4a', VERMELHO = '#8e2f26'

/** Casario de uma face da rua: `frente` para a Beiyuanmen (oeste olha +x, leste olha −x). */
const lojas = (x: number, frente: '+x' | '-x', zs: [z: number, d: number][]): Box[] =>
  zs.map(([z, d], i) => ({ x, z, w: 8, d, floors: 2, color: i % 2 ? TIJOLO_CLARO : TIJOLO, roof: TELHA, kind: 'loja-xian', frente }))

/** Fileira ao longo de uma rua N-S (fachada no comprimento z): centro x, profundidade `w`, trechos [z, d]. */
const fileiraNS = (x: number, w: number, frente: '+x' | '-x', zs: [z: number, d: number][], par = 0): Box[] =>
  zs.map(([z, d], i) => ({ x, z, w, d, floors: (i + par) % 3 === 1 ? 1 : 2, color: (i + par) % 2 ? TIJOLO_CLARO : TIJOLO, roof: TELHA, kind: 'loja-xian', frente }))

/** Fileira ao longo de uma rua L-O (fachada no comprimento x): centro z, profundidade `d`, trechos [x, w]. */
const fileiraLO = (z: number, d: number, frente: '+z' | '-z', xs: [x: number, w: number][], par = 0): Box[] =>
  xs.map(([x, w], i) => ({ x, z, w, d, floors: (i + par) % 3 === 1 ? 1 : 2, color: (i + par) % 2 ? TIJOLO_CLARO : TIJOLO, roof: TELHA, kind: 'loja-xian', frente }))

/** Trechos contíguos de `de` até `ate` com fachadas de `passo` m (o último absorve a sobra). */
const trechos = (de: number, ate: number, passo: number): [number, number][] => {
  const n = Math.max(1, Math.floor((ate - de) / passo)), larg = (ate - de) / n
  return Array.from({ length: n }, (_, i) => [de + larg * (i + 0.5), larg])
}

/**
 * Quarteirões novos (lote xian-area-7496), sem mexer no traçado antigo:
 * - leste da Beiyuanmen: 西羊市 (x 19,5–27,5) e 大皮院 (x 41,5–50), ruas N-S de 8 e 8,5 m, ligadas
 *   pela travessa 庙后街 (z 2–8, 6 m); ao norte, o 鼓楼东广场 (largo leste da Torre do Tambor);
 * - sul: a rua da estação (z 29–38, 9 m) corre de ponta a ponta, com o casario do lado de lá.
 * Entradas pela brecha entre a Torre e a fileira leste (z −23…−20), pelo norte da Torre e pela rua da estação.
 */
const QUARTEIROES_NOVOS: Box[] = [
  // A: de costas para a fileira leste antiga, fachada para o 西羊市
  ...fileiraNS(16, 7, '+x', trechos(-20, 29, 7)),
  // B e C: quarteirão entre 西羊市 e 大皮院, cortado pela travessa 庙后街 (z 2–8)
  ...fileiraNS(31, 7, '-x', trechos(-20, 2, 7), 1),
  ...fileiraNS(31, 7, '-x', trechos(8, 29, 7)),
  ...fileiraNS(38, 7, '+x', trechos(-20, 2, 7)),
  ...fileiraNS(38, 7, '+x', trechos(8, 29, 7), 1),
  // D: lado leste do 大皮院, do largo até a rua da estação
  ...fileiraNS(54, 8, '-x', trechos(-40, 29, 7), 1),
  // fecho norte do largo leste da Torre do Tambor (o canto x 44–50 fica livre, diante da fileira D)
  ...fileiraLO(-36.5, 7, '+z', trechos(20, 44, 6)),
  // lado sul da rua da estação, de ponta a ponta
  ...fileiraLO(42, 8, '-z', trechos(-32, 58, 6)),
  // 牌坊: marcam as entradas das ruas novas (passa-se por baixo, só os pilares colidem)
  { x: 23.5, z: -21.5, w: 7, d: 0.6, h: 5.5, color: VERMELHO, name: '牌坊 · 西羊市', kind: 'paifang' },
  { x: 45.75, z: 27.5, w: 7, d: 0.6, h: 5.5, color: VERMELHO, name: '牌坊 · 大皮院', kind: 'paifang' },
  // quiosques de comida de rua no largo
  { x: 30, z: -27, w: 3.2, d: 2.4, h: 2.6, color: TIJOLO, roof: TELHA, kind: 'quiosque', frente: '+z' },
  { x: 42, z: -26, w: 3.2, d: 2.4, h: 2.6, color: TIJOLO_CLARO, roof: TELHA, kind: 'quiosque', frente: '+z' },
]

/**
 * Quarteirões a oeste (lote xian-area-11740), anexados depois dos anteriores, sem mexer em nada:
 * - 大学习巷 (x −27,5…−19,5, 8 m): de costas para a fileira oeste da Beiyuanmen, da rua da Estação até a
 *   fachada sul da Mesquita; uma travessa (z −1…3, 4 m) contorna a Mesquita pelo oeste (x −34,5…−30, 4,5 m);
 * - 北广济街 (x −49,5…−41,5, 8 m) e 大麦市街 (x −72…−63,5, 8,5 m), ruas N-S cortadas pela travessa
 *   光明巷 (z −10…−5, 5 m); ao norte, a rua 红埠街 (z −33…−25, 8 m) abre no 鼓楼西广场 (largo oeste da Torre);
 * - a rua da Estação ganha o casario do lado de lá até a ponta oeste (x −80).
 */
const QUARTEIROES_OESTE: Box[] = [
  // fecho norte do 红埠街
  ...fileiraLO(-36.5, 7, '+z', trechos(-80, -32, 6)),
  // de costas para a fileira oeste antiga, ao norte da Mesquita, de frente para o largo oeste da Torre
  { x: -16, z: -19, w: 7, d: 8, floors: 2, color: TIJOLO_CLARO, roof: TELHA, kind: 'loja-xian', frente: '-z' },
  // 大学习巷: lado leste (costas para a Beiyuanmen) e lado oeste
  ...fileiraNS(-16, 7, '-x', trechos(-1, 29, 6), 1),
  ...fileiraNS(-31, 7, '+x', trechos(3, 29, 6.5)),
  // 北广济街: lado leste (costas para o beco da Mesquita / 大学习巷) e lado oeste, cortados pelo 光明巷
  ...fileiraNS(-38, 7, '-x', trechos(-25, -10, 7)),
  ...fileiraNS(-38, 7, '-x', trechos(-5, 29, 6), 1),
  ...fileiraNS(-53, 7, '+x', trechos(-25, -10, 7), 1),
  ...fileiraNS(-53, 7, '+x', trechos(-5, 29, 6)),
  // 大麦市街: lado leste (costas para o 北广济街) e a ponta oeste do bairro
  ...fileiraNS(-60, 7, '-x', trechos(-25, -10, 7)),
  ...fileiraNS(-60, 7, '-x', trechos(-5, 29, 6), 1),
  ...fileiraNS(-76, 8, '+x', trechos(-25, 29, 6.5), 1),
  // lado sul da rua da Estação, continuação até a ponta oeste
  ...fileiraLO(42, 8, '-z', trechos(-80, -32, 6), 1),
  // 牌坊 nas bocas das ruas novas, vindo da rua da Estação
  { x: -23.5, z: 27.5, w: 7, d: 0.6, h: 5.5, color: VERMELHO, name: '牌坊 · 大学习巷', kind: 'paifang' },
  { x: -45.5, z: 27.5, w: 7, d: 0.6, h: 5.5, color: VERMELHO, name: '牌坊 · 北广济街', kind: 'paifang' },
  // quiosques no largo oeste da Torre e na esquina do 红埠街 com o 大麦市街
  { x: -24, z: -31, w: 3.2, d: 2.4, h: 2.6, color: TIJOLO_CLARO, roof: TELHA, kind: 'quiosque', frente: '+z' },
  { x: -67.75, z: -29, w: 3.2, d: 2.4, h: 2.6, color: TIJOLO, roof: TELHA, kind: 'quiosque', frente: '+z' },
]

/**
 * Quarteirões ao norte (lote xian-area-15000), anexados depois de todos os anteriores, sem mexer em nada:
 * - costas com costas sobre as fileiras antigas de z −40 (红埠街 x −80…−32 e largo leste x 20…44), de frente
 *   para a rua nova 莲湖路 (z −56…−48, 8 m), que corre de ponta a ponta e é fechada ao norte por uma fileira contínua;
 * - a fileira D desce até a rua nova, e a continuação do 大皮院 (x 44…50, 6 m) liga o largo leste ao 莲湖路;
 * - atrás da Torre (x −32…20) abre o 鼓楼北广场 (largo norte), que liga os largos oeste e leste à rua nova.
 */
const QUARTEIROES_NORTE: Box[] = [
  // costas para o fecho norte do 红埠街, fachada para o 莲湖路
  ...fileiraLO(-44, 8, '-z', trechos(-80, -32, 6), 1),
  // costas para o fecho norte do largo leste
  ...fileiraLO(-44, 8, '-z', trechos(20, 44, 6)),
  // ponta norte da fileira D, de frente para a continuação do 大皮院
  ...fileiraNS(54, 8, '-x', [[-44, 8]]),
  // fecho norte do bairro: fileira contínua de frente para o 莲湖路 e o largo norte
  ...fileiraLO(-60, 8, '+z', trechos(-80, 58, 6), 1),
  // 牌坊 na boca norte do 大皮院 (6 m de vão, pilares rentes às paredes)
  { x: 47, z: -46, w: 6, d: 0.6, h: 5.5, color: VERMELHO, name: '牌坊 · 大皮院北口', kind: 'paifang' },
  // quiosques no largo norte da Torre
  { x: -6, z: -50, w: 3.2, d: 2.4, h: 2.6, color: TIJOLO, roof: TELHA, kind: 'quiosque', frente: '+z' },
  { x: 8, z: -50, w: 3.2, d: 2.4, h: 2.6, color: TIJOLO_CLARO, roof: TELHA, kind: 'quiosque', frente: '+z' },
]

/** Loja de paomo do Lǎo Mǎ: porta na face oeste, para a Beiyuanmen (vestíbulo = escala.porta.vestibulo). */
export const LOJA_PAOMO: Box = { x: 8.5, z: 4.5, w: 8, d: 7, floors: 2, color: TIJOLO, roof: TELHA, name: '老马泡馍馆 · Loja de Paomo', entry: 'west', kind: 'loja-xian', modelo: { nome: 'xian-loja-paomo', giro: Math.PI } }

export const xianMapa: MapData = {
  estilo: 'china',
  bounds: { minX: -80, maxX: 58, minZ: -64, maxZ: 46 },
  ground: '#beb9ac',
  // Casas-loja do motor visual (kit próprio de Xi'an: tijolo cinza, telha cinza, lanternas, letreiros em hanzi).
  kitCasas: ['xian-casa1', 'xian-casa2', 'xian-casa3', 'xian-casa4', 'xian-casa5', 'xian-casa6'],
  boxes: [
    // 鼓楼: fecha a rua ao norte, porte dominante (24 × 14 m)
    { x: 0, z: -30, w: 24, d: 14, h: 9, color: TIJOLO, roof: TELHA, name: '鼓楼 · Gulou (Torre do Tambor)', kind: 'torre-tambor', modelo: { nome: 'xian-gulou', giro: -Math.PI / 2 } },
    // 化觉巷 省心楼: no fim da viela, portal voltado para leste (para a viela)
    { x: -24, z: -8, w: 12, d: 14, h: 4.5, color: TIJOLO_CLARO, roof: TELHA_VERDE, name: '化觉巷 省心楼 · Mesquita', kind: 'mesquita', modelo: { nome: 'xian-mesquita', giro: 0 } },
    LOJA_PAOMO,
    // lado oeste da Beiyuanmen (a viela 化觉巷 corta entre z −10 e −6)
    ...lojas(-8.5, '+x', [[25.5, 7], [18.5, 7], [11.5, 7], [4.5, 7], [-2.5, 7], [-13, 6], [-19.5, 7]]),
    // lado leste (a loja de paomo ocupa z 1–8)
    ...lojas(8.5, '-x', [[25.5, 7], [18.5, 7], [11.5, 7], [-2.5, 7], [-9.5, 7], [-16.5, 7]]),
    // bocas da viela 化觉巷, entre a rua e a mesquita
    { x: -15.25, z: -3.5, w: 5.5, d: 5, floors: 1, color: TIJOLO, roof: TELHA, kind: 'loja-xian', frente: '-z' },
    { x: -15.25, z: -12.5, w: 5.5, d: 5, floors: 1, color: TIJOLO_CLARO, roof: TELHA, kind: 'loja-xian', frente: '+z' },
    ...QUARTEIROES_NOVOS,
    ...QUARTEIROES_OESTE,
    ...QUARTEIROES_NORTE,
  ],
  props: [
    { x: -3.6, z: 22, kind: 'banco' },
    { x: 3.6, z: -14, kind: 'arvore', r: 0.6 },
    { x: -3.6, z: -18, kind: 'arvore', r: 0.6 },
    // largo leste da Torre do Tambor
    { x: 17, z: -29, kind: 'arvore', r: 0.6 },
    { x: 46, z: -31, kind: 'arvore', r: 0.6 },
    { x: 36, z: -30.5, kind: 'banco' },
    // largo oeste da Torre do Tambor
    { x: -16, z: -27, kind: 'arvore', r: 0.6 },
    { x: -29, z: -27, kind: 'arvore', r: 0.6 },
    { x: -20, z: -35, kind: 'banco' },
    { x: -26, z: -21, kind: 'banco' },
    // largo norte da Torre do Tambor
    { x: -24, z: -44, kind: 'arvore', r: 0.6 },
    { x: 14, z: -44, kind: 'arvore', r: 0.6 },
    { x: 1, z: -53, kind: 'banco' },
  ],
  // start no sul da rua, lookAt adiante (−z): o herói nasce olhando para a Torre do Tambor
  anchors: { start: { x: 0, z: 30 }, lookAt: { x: 0, z: 18 } },
  // Horizonte em dados: planície de Guanzhong aberta, planalto de Loess ao norte e Qinling ao sul (t3 lê).
  horizonte: {
    cristas: [
      { distancia: 400, cor: '#b09a6a', perfil: [{ azimute: 40, altura: 0.3 }, { azimute: 90, altura: 0.5 }, { azimute: 140, altura: 0.3 }] },
      { distancia: 900, cor: '#c2ae85', perfil: [{ azimute: 20, altura: 0.45 }, { azimute: 90, altura: 0.7 }, { azimute: 160, altura: 0.4 }] },
      { distancia: 1500, cor: '#d0c2a2', perfil: [{ azimute: -140, altura: 0.5 }, { azimute: -90, altura: 0.8 }, { azimute: -40, altura: 0.45 }] },
    ],
    marco: { nome: 'Planalto de Loess · 黄土高原', azimute: 90, altura: 0.6 },
    planicie: { nome: 'Planície de Guanzhong · 关中平原', azimute: 0 },
  },
  labels: [
    { text: '鼓楼 · Torre do Tambor', at: { x: 0, z: -24 } },
    { text: '北院门 · Beiyuanmen', at: { x: 0, z: 10 } },
    { text: '化觉巷 · viela da Mesquita', at: { x: -11, z: -8 } },
    { text: '省心楼 · Grande Mesquita', at: { x: -17.5, z: -8 } },
    { text: '老马泡馍馆 · Loja de Paomo', at: { x: 4, z: 4.5 } },
    { text: '西安站 · estação', at: { x: -3, z: 34 } },
    { text: '鼓楼东广场 · Largo Leste da Torre do Tambor', at: { x: 34, z: -24 } },
    { text: '西羊市 · Xiyangshi', at: { x: 23.5, z: 10 } },
    { text: '大皮院 · Dapiyuan', at: { x: 45.75, z: 10 } },
    { text: '庙后街 · travessa Miaohou', at: { x: 34.5, z: 5 } },
    { text: '站前街 · rua da Estação', at: { x: 30, z: 33.5 } },
    { text: '鼓楼西广场 · Largo Oeste da Torre do Tambor', at: { x: -22, z: -28 } },
    { text: '大学习巷 · Daxuexixiang', at: { x: -23.5, z: 14 } },
    { text: '北广济街 · Beiguangjijie', at: { x: -45.5, z: 10 } },
    { text: '大麦市街 · Damaishijie', at: { x: -67.75, z: 10 } },
    { text: '光明巷 · travessa Guangming', at: { x: -56.5, z: -7.5 } },
    { text: '红埠街 · Hongbujie', at: { x: -56, z: -29 } },
    { text: '站前街 · rua da Estação (oeste)', at: { x: -56, z: 33.5 } },
    { text: '鼓楼北广场 · Largo Norte da Torre do Tambor', at: { x: -6, z: -45 } },
    { text: '莲湖路 · Lianhulu', at: { x: -56, z: -52 } },
    { text: '莲湖路 · Lianhulu (leste)', at: { x: 32, z: -52 } },
    { text: '大皮院北口 · entrada norte de Dapiyuan', at: { x: 47, z: -43 } },
    { text: '洒金桥 · Sajinqiao', at: { x: -76, z: -52 } },
  ],
  stations: [{ id: 'xian', at: { x: -3, z: 33 }, label: '西安站' }],
  interiors: xianInteriors,
  multidao: multidaoXian,
  // Planície de Guanzhong / Planalto de Loess (~34,3°N): ar continental seco com poeira fina de loess
  // (céu mais turvo e areia-claro, Mie mais largo), sol alto e quente, rebote ocre do chão e noite
  // índigo-fumê para as lanternas vermelhas brilharem; o chão são lajes cinza de pedra (青石板).
  ambiente: {
    ceu: { turbidity: 8.5, rayleigh: 1.45, mieCoefficient: 0.011, mieDirectionalG: 0.8, fundoDia: '#d8cfb8', fundoNoite: '#1e1d36', intensidadeAmbiente: 0.33 },
    luz: {
      corSol: '#ffdcaa', intensidadeSol: 1.12, ceuHemi: '#d6d4c8', chaoHemi: '#a48a64', intensidadeHemi: 0.96,
      corNevoa: '#e4d5b6', densidadeNevoa: 1.2, exposicao: 1.05, peso: 0.48, corAO: '#3a2c2a', intensidadeAO: 2.0,
      elevacao: 10, azimute: 12,
    },
    chao: 'chao_xian.jpg', // Poly Haven large_grey_tiles (CC0), ver public/texturas/CREDITOS.md
  },
  // ruas nomeadas (core/ruas.ts), lote 1 (#439): a 北院门 sai da entrada sul (junto ao 西安站), passa diante do
  // 老马泡馍馆 (porta na calçada leste, x 3,4) e da boca da 化觉巷 e para 2 m antes da face sul da 鼓楼 (z −23).
  // Faixa x ∈ [−2, 2]: fachadas em x = ±4,5 (calçadas de 2,5 m), banco (−3,6, 22) a 0,825 m, árvores a 1 m.
  // Lote 2 (#456): a viela 化觉巷 sai da calçada oeste da 北院门 (boca em z −8, entre as paredes z −10 e −6) e
  // corre para oeste até 1 m antes do portal leste da Mesquita 省心楼 (x −18). Faixa x ∈ [−17, −3], z ∈ [−9,2; −6,8]:
  // 0,8 m das paredes, 1 m da borda oeste da Beiyuanmen (x −2, sem sobreposição); a Yáng Āyí (−13, −7,4) fica na borda sul.
  ruas: [
    { nome: '北院门 · Beiyuanmen', de: { x: 0, z: 29 }, ate: { x: 0, z: -21 }, largura: 4 },
    { nome: '化觉巷 · Huajuexiang', de: { x: -3, z: -8 }, ate: { x: -17, z: -8 }, largura: 2.4 },
    // Lote 3 (#471): o 大皮院 sai da rua da estação (z 29), passa sob o 牌坊 · 大皮院 (vão livre entre os pilares,
    // faces internas x 42,95 e 48,55: 0,8 m de cada lado), pela farmácia (药店) da Hé Jiě (44,5, 14, borda oeste)
    // e desemboca no 鼓楼东广场 (z −20). Faixa x ∈ [43,75; 47,75]: paredes em x 41,5 e 50 (calçadas de 2,25 m).
    { nome: '大皮院 · Dapiyuan', de: { x: 45.75, z: 29 }, ate: { x: 45.75, z: -20 }, largura: 4 },
  ],
}
