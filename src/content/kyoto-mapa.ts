// Greybox de uma rua de templo em Kyoto. Arquitetura própria (estilo 'japao', render/japao.ts): templo, torii, machiya.
// Nada de Freiburg aqui: sem Bächle (sem curso d'água), sem enxaimel, sem casario europeu ao fundo.
// O rumo inicial do herói é `anchors.lookAt` (pacote de cidade, #620): a casa de chá da Tanaka, do outro lado da rua.
import type { Box, MapData } from '../core/map.ts'
import { chayaInterior } from './interiores.ts'

const MADEIRA = '#8a5a3c', TELHA = '#3c3f46', CAL = '#ece4d4', VERMELHO = '#b8432f'

const CORES = [CAL, '#b9b2a2', '#d8c3a0']

/** Fileira de machiyas ao longo de uma rua L-O (fachada no comprimento x): centro z, fundo `d`, trechos [x, w]. */
const fileiraLO = (z: number, d: number, frente: '+z' | '-z', xs: [x: number, w: number][], par = 0): Box[] =>
  xs.map(([x, w], i) => ({ x, z, w, d, floors: 2, color: CORES[(i + par) % 3], roof: TELHA, kind: 'casa', frente }))

/** Fileira de machiyas ao longo de uma rua N-S (fachada no comprimento z): centro x, fundo `w`, trechos [z, d]. */
const fileiraNS = (x: number, w: number, frente: '+x' | '-x', zs: [z: number, d: number][], par = 0): Box[] =>
  zs.map(([z, d], i) => ({ x, z, w, d, floors: 2, color: CORES[(i + par) % 3], roof: TELHA, kind: 'casa', frente }))

/** Trechos contíguos de `de` até `ate` com fachadas de ~`passo` m (centro, comprimento). */
const trechos = (de: number, ate: number, passo: number): [number, number][] => {
  const n = Math.max(1, Math.floor((ate - de) / passo)), larg = (ate - de) / n
  return Array.from({ length: n }, (_, i) => [de + larg * (i + 0.5), larg])
}

/** Quarteirões ao sul do largo: 2 blocos de 11 m a oeste da travessa (x −8…−2) e 3 a leste, até a rua leste (x 31). */
const BLOCOS_SUL: [number, number][] = [...trechos(-30, -8, 11), ...trechos(-2, 31, 11)]

/**
 * Lote kyoto-area-6880 (bounds 60 × 48 → 78 × 94 m), sem mexer no traçado antigo. Machiyas de 2 andares do kit,
 * fachadas de 5,5–6 m (escala real contra o herói de 1,74 m):
 * - 東の通り (rua leste, N-S, x 33/31–40, 7–9 m): a oeste, uma fileira costas com costas com a casa leste antiga
 *   (x 27–33, z −12…0); a leste, a fileira da borda (x 40–48) olhando para dentro, de z −24 a 64;
 * - o largo antigo termina ao sul nas fachadas da 1ª fileira (z 27–33); atrás dela, costas com costas, a fileira
 *   que olha para a 南の通り (rua sul, L-O, z 39–46, 7 m); depois mais um par costas com costas (z 46–58), o
 *   裏通り (rua de trás, z 58–64, 6 m) e a fileira da borda sul (z 64–70, x −30…40, fechando o fim da rua leste) olhando para dentro;
 * - a 小路 (travessa, x −8…−2, 6 m) corta os quarteirões do sul, do largo até a rua de trás.
 */
const QUARTEIROES_NOVOS: Box[] = [
  ...fileiraNS(30, 6, '+x', [[-6, 12]]),
  ...fileiraNS(44, 8, '-x', trechos(-24, 64, 11), 1),
  ...fileiraLO(30, 6, '-z', BLOCOS_SUL),
  ...fileiraLO(36, 6, '+z', BLOCOS_SUL, 1),
  ...fileiraLO(49, 6, '-z', BLOCOS_SUL, 2),
  ...fileiraLO(55, 6, '+z', BLOCOS_SUL),
  ...fileiraLO(67, 6, '-z', trechos(-30, 40, 11), 1),
]

/**
 * Lote kyoto-area-11332 (bounds 78 × 94 → 121 × 94 m), crescendo só para oeste (x −73…−30) e sem mexer no traçado
 * antigo nem no lote 6880. Mesmas machiyas de 2 andares do kit, fachadas de 5,6–6 m, fundos de 6–8 m:
 * - costas com costas com a casa oeste antiga (x −35…−29, z −14…−2), fechando o fundo dela e olhando para oeste;
 * - 中の通り (rua do meio, N-S, x −42…−35, 7 m) diante dessa fileira; a oeste dela, um quarteirão de duas fileiras
 *   costas com costas (x −58…−42, z −24…21) e a 西の通り (rua oeste, N-S, x −65…−58, 7 m) até a borda sul;
 * - a fileira da borda oeste (x −73…−65, z −24…64) olha para dentro (o canto sudoeste fica vazio, como o sudeste);
 * - entre o fim do quarteirão (z 21) e a 1ª fileira do sul (z 27) fica uma passagem L-O de 6 m, ligando o largo à rua oeste;
 * - as quatro fileiras do sul continuam para oeste (x −58…−30), e com elas a 南の通り (z 39–46) e o 裏通り (z 58–64)
 *   chegam até a 西の通り; a borda sul (z 64–70) segue de x −65 a −30.
 */
const OESTE_SUL = trechos(-58, -30, 5.5)
const QUARTEIROES_OESTE: Box[] = [
  ...fileiraNS(-32, 6, '-x', [[-8, 12]], 1),
  ...fileiraNS(-54, 8, '-x', trechos(-24, 21, 11), 2),
  ...fileiraNS(-46, 8, '+x', trechos(-24, 21, 11)),
  ...fileiraNS(-69, 8, '+x', trechos(-24, 64, 11), 1),
  ...fileiraLO(30, 6, '-z', OESTE_SUL, 2),
  ...fileiraLO(36, 6, '+z', OESTE_SUL),
  ...fileiraLO(49, 6, '-z', OESTE_SUL, 1),
  ...fileiraLO(55, 6, '+z', OESTE_SUL, 2),
  ...fileiraLO(67, 6, '-z', trechos(-65, -30, 11)),
]

/**
 * Lote kyoto-area-15000 (bounds 121 × 94 → 121 × 125 m), crescendo só para o norte (z −55…−24) e sem mexer no
 * traçado antigo nem nos lotes 6880 e 11332. Mesmas machiyas de 2 andares do kit, fachadas de 5,5–6 m, fundos de 6–8 m:
 * - a fileira da borda norte (z −55…−48, de ponta a ponta) olha para dentro, para a 北の通り (rua norte, L-O,
 *   z −48…−42, 6 m), que liga as pontas das três ruas N-S (西の通り, 中の通り e 東の通り);
 * - as fileiras das bordas oeste (x −73…−65) e leste (x 40…48) sobem de z −24 até z −41,5, olhando para dentro
 *   (fachadas de 5,8 m); diante da ponta delas a 北の通り se alarga num recanto (cantos noroeste e nordeste);
 * - entre a 北の通り e o largo, quarteirões de duas fileiras costas com costas (z −42…−30): um entre a 西の通り e a
 *   中の通り (x −58…−41, que estreita a rua do meio para 6 m nesse trecho) e dois entre a 中の通り e a 東の通り
 *   (x −35…−2 e 3,5…33), separados pela 小路 do norte (x −2…3,5, 5,5 m) que sobe de trás da pagoda;
 * - a 裏の通り (rua de trás, L-O, z −30…−24, 6 m) passa atrás da Yasaka-no-tō: da face norte da pagoda (z −20,5) até as
 *   fachadas do quarteirão ficam 9,5 m de respiro.
 */
const NORTE_MEIO: [number, number][] = [[-49.5, 17], ...trechos(-35, -2, 11), ...trechos(3.5, 33, 5.5)]
// a borda leste vem antes da oeste: assim nenhuma emenda com as fileiras laterais repete modelo do kit
const QUARTEIROES_NORTE: Box[] = [
  ...fileiraLO(-51.5, 7, '+z', trechos(-73, 48, 11)),
  ...fileiraNS(44, 8, '-x', [[-32.75, 17.5]]),
  ...fileiraNS(-69, 8, '+x', [[-32.75, 17.5]], 2),
  ...fileiraLO(-39, 6, '-z', NORTE_MEIO, 1),
  ...fileiraLO(-33, 6, '+z', NORTE_MEIO, 2),
]

export const kyotoMapa: MapData = {
  estilo: 'japao',
  bounds: { minX: -73, maxX: 48, minZ: -55, maxZ: 70 },
  ground: '#c9c0ad',
  // Machiya do motor visual (kit próprio de Kyoto: kōshi, inuyarai, noren, telha kawara).
  kitCasas: ['kyoto-casa1', 'kyoto-casa2', 'kyoto-casa3', 'kyoto-casa4', 'kyoto-casa5', 'kyoto-casa6'],
  boxes: [
    // Yasaka-no-tō (pagoda do Hōkan-ji), a お寺 do fim da Ninenzaka/Sannenzaka: modelo do motor visual (~30 m), frente para a rua.
    { x: 0, z: -14, w: 13, d: 13, h: 30, color: MADEIRA, roof: TELHA, name: 'お寺 · Tempel', kind: 'templo', modelo: { nome: 'kyoto-yasaka-no-to', giro: -Math.PI / 2 } },
    { x: 0, z: -2, w: 6, d: 0.6, h: 5.5, color: VERMELHO, name: '鳥居 · torii', kind: 'torii' },
    { x: -18, z: 10, w: 10, d: 7, floors: 2, color: CAL, roof: TELHA, name: 'はるとの こうぼう', entry: 'north', kind: 'machiya', modelo: { nome: 'kyoto-oficina-haruto', giro: Math.PI / 2 } },
    { x: 14, z: 12, w: 10, d: 6, floors: 2, color: '#d8c3a0', roof: TELHA, name: 'たなかの おちゃや', entry: 'north', kind: 'machiya', modelo: { nome: 'kyoto-chaya-tanaka', giro: Math.PI / 2 } },
    { x: 24, z: -6, w: 6, d: 12, floors: 2, color: CAL, roof: TELHA, kind: 'casa', frente: '-x' },
    { x: -26, z: -8, w: 6, d: 12, floors: 2, color: '#b9b2a2', roof: TELHA, kind: 'casa', frente: '+x' },
    ...QUARTEIROES_NOVOS,
    ...QUARTEIROES_OESTE,
    ...QUARTEIROES_NORTE,
  ],
  props: [
    { x: -9, z: -5, kind: 'arvore', r: 0.8 },
    { x: 9, z: -5, kind: 'arvore', r: 0.8 },
    { x: -4, z: -6, kind: 'banco' },
  ],
  anchors: { start: { x: -24, z: 2 }, lookAt: { x: 14, z: 6 } },
  // Horizonte em dados: a bacia de Kyoto cercada pelas colinas de Higashiyama a leste (t3 lê).
  horizonte: {
    cristas: [
      { distancia: 280, cor: '#5c6b52', perfil: [{ azimute: -50, altura: 0.35 }, { azimute: 0, altura: 0.6 }, { azimute: 50, altura: 0.4 }] },
      { distancia: 600, cor: '#74806b', perfil: [{ azimute: -70, altura: 0.5 }, { azimute: -10, altura: 0.85 }, { azimute: 60, altura: 0.55 }] },
      { distancia: 1000, cor: '#93a09a', perfil: [{ azimute: -90, altura: 0.4 }, { azimute: 0, altura: 0.75 }, { azimute: 90, altura: 0.35 }] },
    ],
    marco: { nome: 'Higashiyama · 東山', azimute: 10, altura: 0.7 },
    planicie: { nome: 'Bacia de Kyoto · 京都盆地', azimute: 180 },
  },
  labels: [
    { text: 'お寺 · templo', at: { x: 0, z: -12 } },
    { text: 'はるとの こうぼう · oficina do Haruto', at: { x: -18, z: 5.5 } },
    { text: 'たなかの おちゃや · casa de chá', at: { x: 14, z: 8 } },
    { text: '京都駅 · estação', at: { x: -27, z: 4 } },
  ],
  stations: [{ id: 'kyoto', at: { x: -27, z: 2 }, label: '京都駅' }],
  // ruas nomeadas (core/ruas.ts), lote kyoto-ruas-1: a Sannenzaka (三年坂) corre L-O pelo largo, da boca diante do
  // 京都駅 até a casa leste, passando pela oficina do Haruto, pelo torii da Yasaka-no-tō e pela casa de chá da Tanaka
  // (que já se apresenta como "Sannenzaka"). 44 m × 5 m, z 0,5…5,5: 1 m da fachada norte da oficina (z 6,5) e da casa leste (x 21).
  // Lote kyoto-ruas-2: a Ninenzaka (二年坂), irmã real da Sannenzaka em Higashiyama, sobe do largo para o norte
  // pela alameda leste do pátio do templo: da beira da Sannenzaka (1,5 m de respiro, z −1) até a 裏の通り atrás da
  // Yasaka-no-tō (z −28), defronte da casa de chá da Tanaka (do outro lado da Sannenzaka). 27 m × 5 m, x 12,5…17,5: 3,5 m da casa leste (x 21) e
  // 2,7 m da árvore em (9, −5); fecha 2 m antes das fachadas do quarteirão norte (z −30).
  // Lote kyoto-ruas-3 (#460): a Yasaka-dōri (八坂通), rua real de Higashiyama, abre a metade sul do mapa (hoje sem
  // rua nomeada): no eixo x = −5, 4 m de largura (x −7…−3), do largo (z 7, 1,5 m da borda sul da Sannenzaka) até a rua
  // de trás (z 62, 2 m da borda sul). Aproveita a travessa 小路 (x −8…−2): 1 m de respiro das fachadas das machiyas,
  // 1 m da oficina do Haruto a oeste e 12 m da casa de chá da Tanaka a leste; desemboca de frente para o torii e a pagoda.
  ruas: [
    { nome: 'Sannenzaka', de: { x: -24, z: 3 }, ate: { x: 20, z: 3 }, largura: 5 },
    { nome: 'Ninenzaka', de: { x: 15, z: -1 }, ate: { x: 15, z: -28 }, largura: 5 },
    { nome: 'Yasaka-dōri', de: { x: -5, z: 7 }, ate: { x: -5, z: 62 }, largura: 4 },
  ],
  // Casa de chá da Tanaka por dentro (motor visual): vitrine de doces, tatame, mesa baixa e lousa em japonês.
  interiors: [chayaInterior],
  // Céu, luz e chão próprios (Art Bible §4): bacia úmida de Higashiyama (~35°N, sol mais alto que
  // em Freiburg/Strasbourg no inverno), céu limpo com leve umidade de montanha, sol claro e pouco
  // dourado sobre madeira escura, cal e kawara; rebote cinza de pedra, névoa verde-acinzentada suave,
  // AO de ardósia quente e lajes de ardósia (ishidatami). Noite aizome; lampiões seguem o ciclo comum.
  ambiente: {
    ceu: { turbidity: 5.2, rayleigh: 2.1, mieCoefficient: 0.007, mieDirectionalG: 0.84, fundoDia: '#c2d4d0', fundoNoite: '#1b2340', intensidadeAmbiente: 0.36 },
    luz: {
      corSol: '#fff0d8', intensidadeSol: 1.04, ceuHemi: '#c4d8e2', chaoHemi: '#7e7a72', intensidadeHemi: 1.08,
      corNevoa: '#d9e0da', densidadeNevoa: 1.12, exposicao: 1.01, peso: 0.42, corAO: '#2f2c36', intensidadeAO: 2.4,
      elevacao: 8, azimute: 8,
    },
    chao: 'chao_kyoto.jpg', // Poly Haven stone_tiles_02 (CC0), ver public/texturas/CREDITOS.md
  },
}
