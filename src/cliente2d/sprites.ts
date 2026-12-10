// Biblioteca de pixel art 16×16 original para o MVP 2D de Dublin.
// Licença: CC0 1.0 Universal (domínio público) — 100% autoral, zero material de terceiros ou franquias.
// Ver src/cliente2d/CREDITOS-2D.md.

import type { Direcao, NpcId2D, TileId } from './mapa.ts'

export const LICENCA_SPRITES = 'CC0-1.0' as const
export const TAMANHO_SPRITE = 16 as const

export type PaletaCores = Readonly<Record<string, string>>

export interface Sprite16 {
  readonly nome: string
  readonly largura: 16
  readonly altura: 16
  readonly linhas: readonly string[]
  readonly paleta: PaletaCores
}

export interface ContextoDesenho2D {
  fillStyle: string | CanvasGradient | CanvasPattern
  imageSmoothingEnabled?: boolean
  fillRect(x: number, y: number, w: number, h: number): void
  drawImage?: (
    image: CanvasImageSource,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ) => void
}

function criarSprite16(nome: string, linhas: readonly string[], paleta: PaletaCores): Sprite16 {
  if (linhas.length !== TAMANHO_SPRITE) {
    throw new Error(`Sprite "${nome}" deve ter 16 linhas (recebeu ${linhas.length})`)
  }
  for (let y = 0; y < linhas.length; y++) {
    const linha = linhas[y]
    if (linha.length !== TAMANHO_SPRITE) {
      throw new Error(`Sprite "${nome}" linha ${y} deve ter 16 colunas (recebeu ${linha.length})`)
    }
    for (let x = 0; x < linha.length; x++) {
      const ch = linha[x]
      if (ch !== '.' && !(ch in paleta)) {
        throw new Error(`Sprite "${nome}" usa cor não declarada "${ch}" em (${x}, ${y})`)
      }
    }
  }
  return { nome, largura: 16, altura: 16, linhas, paleta }
}

// Paleta urbana original de Dublin: granito do Liffey, tijolo georgiano, verde-pub, ardósia, latão e madeira.
const PALETA_CENARIO: PaletaCores = {
  // Pedra e calçada
  s: '#cfc9be',
  S: '#b5aea0',
  d: '#8f887a',
  D: '#645f55',
  h: '#e4dfd4',
  // Asfalto / rua
  a: '#575c63',
  A: '#484d54',
  l: '#727880',
  y: '#e2c567',
  // Grama e folhagem
  g: '#5f9a53',
  G: '#487d3f',
  v: '#7db86a',
  V: '#2d572a',
  f: '#1f3e1e',
  // Água do rio Liffey
  w: '#356d88',
  W: '#28566d',
  c: '#5b9ab5',
  C: '#88c0d4',
  // Madeira / bancos / balcão / piso pub
  m: '#9c673b',
  M: '#7a4d29',
  k: '#59351a',
  o: '#bd8552',
  // Tijolo (Connolly / Georgiano)
  b: '#a64d3b',
  B: '#853829',
  r: '#c76852',
  // Verde-esmeralda do pub The Liffey Lantern
  e: '#255c44',
  E: '#19402f',
  q: '#3a7a5c',
  // Telhado ardósia / azul-chumbo
  t: '#4a5566',
  T: '#353e4d',
  u: '#657285',
  // Vidro / janelas iluminadas / latão / placas
  j: '#f2d072',
  J: '#d9a441',
  n: '#232830',
  N: '#3c434f',
  p: '#f4f0e6',
  P: '#d8cfb8',
  z: '#c84b3a', // vermelho faixa barraca / detalhe tapete
  x: '#4b86a8', // azul vidro frio / detalhe
}

// ---------- TILES DE PISO ----------

const TILE_CALCADA = criarSprite16(
  'tile:calcada',
  [
    'dddddddddddddddd',
    'dhhhhhSddhhhhhSd',
    'dhssssSddhssssSd',
    'dhssssSddhssssSd',
    'dhssssSddhssssSd',
    'dSSSSSSddSSSSSSd',
    'dddddddddddddddd',
    'hhhSddhhhhhSddhh',
    'sssSddhssssSddhs',
    'sssSddhssssSddhs',
    'sssSddhssssSddhs',
    'SSSSddSSSSSSddSS',
    'dddddddddddddddd',
    'dhhhhhSddhhhhhSd',
    'dhssssSddhssssSd',
    'dSSSSSSddSSSSSSd',
  ],
  PALETA_CENARIO,
)

const TILE_RUA = criarSprite16(
  'tile:rua',
  [
    'aaaaaaaaaaaaaaaa',
    'aAaAaAaAaAaAaAaA',
    'aaaaaaaaaaaaaaaa',
    'aaalAaaaaaalAaaa',
    'aaaaaaaaaaaaaaaa',
    'aAaAaAaAaAaAaAaA',
    'aaaaaaaaaaaaaaaa',
    'aaayyyyaaaayyyya',
    'aaayyyyaaaayyyya',
    'aaaaaaaaaaaaaaaa',
    'aAaAaAaAaAaAaAaA',
    'aaaaaaaaaaaaaaaa',
    'aaaaalAaaaaalAaa',
    'aaaaaaaaaaaaaaaa',
    'aAaAaAaAaAaAaAaA',
    'aaaaaaaaaaaaaaaa',
  ],
  PALETA_CENARIO,
)

const TILE_GRAMA = criarSprite16(
  'tile:grama',
  [
    'gggggggggggggggg',
    'ggvgggggggGggggg',
    'ggvggGggggggggvg',
    'ggggggggggggggvg',
    'gggggGgggggggggg',
    'gGggggggvggggggg',
    'ggggggggvgggGggg',
    'gggggggggggggggg',
    'gggGgggggggggggg',
    'ggggggggggvggggg',
    'ggvgggggggvggggg',
    'ggvgggGggggggggg',
    'ggggggggggggGggg',
    'ggggggGggggggggg',
    'gGggggggggggvggg',
    'gggggggggggggggg',
  ],
  PALETA_CENARIO,
)

const TILE_AGUA_F0 = criarSprite16(
  'tile:agua:0',
  [
    'wwwwwwwwwwwwwwww',
    'wWWwwwwwwcCwwwww',
    'wwwwwwwwwwwwwwww',
    'wwwcCCwwwwwwwWWw',
    'wwwwwwwwwwwwwwww',
    'wwwwwwwWWwwwwwww',
    'wWWwwwwwwwwcCwww',
    'wwwwwwwwwwwwwwww',
    'wwwwcCwwwwwwwwwW',
    'wwwwwwwwWWwwwwww',
    'wwwwwwwwwwwwcCCw',
    'wWWwwwwwwwwwwwww',
    'wwwwwwcCwwwwwwww',
    'wwwwwwwwwwwWWwww',
    'wwwWWwwwwwwwwwww',
    'wwwwwwwwcCwwwwww',
  ],
  PALETA_CENARIO,
)

const TILE_AGUA_F1 = criarSprite16(
  'tile:agua:1',
  [
    'wwwwwwwwwwwwwwww',
    'wwwwWWwwwwwwcCww',
    'wwwwwwwwwwwwwwww',
    'wwwwwwcCCwwwWWww',
    'wwwwwwwwwwwwwwww',
    'wWWwwwwwwwWWwwww',
    'wwwwwwwwwcCwwwww',
    'wwwwwwwwwwwwwwww',
    'wCwwwwwwcCwwwwww',
    'wwwwWWwwwwwwwWWw',
    'wCCwwwwwwwwwwwww',
    'wwwwWWwwwwwwcCww',
    'wwwwwwwwwcCwwwww',
    'wwWWwwwwwwwwwwww',
    'wwwwwwWWwwwwcCww',
    'wwwwwwwwwwwWWwww',
  ],
  PALETA_CENARIO,
)

const TILE_MURO_CAIS = criarSprite16(
  'tile:muro-cais',
  [
    'nnnnnnnnnnnnnnnn',
    'nhhhSnhhhSnhhhSn',
    'nDDDnDDDDDnDDDDn',
    'nDnnDnDnnDnDnnDn',
    'nnnnnnnnnnnnnnnn',
    'hhhhhhhhhhhhhhhh',
    'ssssssssssssssss',
    'sSSSdssssSSSdsss',
    'sSSSdssssSSSdsss',
    'dddddddddddddddd',
    'SSdssssSSdssssSS',
    'SSdssssSSdssssSS',
    'DDDDDDDDDDDDDDDD',
    'wWWwwwwwwcCwwwww',
    'wwwwcCwwwwwwwWWw',
    'wwwwwwwwwwwwwwww',
  ],
  PALETA_CENARIO,
)

const TILE_PONTE = criarSprite16(
  'tile:ponte',
  [
    'pDhhhhhhhhhhhhDp',
    'pDssssssssssssDp',
    'pDsSSssSSssSSsDp',
    'pDddddddddddddDp',
    'pDhhhhhhhhhhhhDp',
    'pDssssssssssssDp',
    'pDsSSssSSssSSsDp',
    'pDddddddddddddDp',
    'pDhhhhhhhhhhhhDp',
    'pDssssssssssssDp',
    'pDsSSssSSssSSsDp',
    'pDddddddddddddDp',
    'pDhhhhhhhhhhhhDp',
    'pDssssssssssssDp',
    'pDsSSssSSssSSsDp',
    'pDddddddddddddDp',
  ],
  PALETA_CENARIO,
)

const TILE_MADEIRA = criarSprite16(
  'tile:madeira',
  [
    'kkkkkkkkkkkkkkkk',
    'mooommmmmmmkmoom',
    'mmmmmmmmMMmkmmmm',
    'mMMmmmmmmmmkmmMm',
    'kkkkkkkkkkkkkkkk',
    'mmmmkmooommmmmmm',
    'mmMmkmmmmmmmMMmm',
    'mmmmkmMMmmmmmmmm',
    'kkkkkkkkkkkkkkkk',
    'mooommmmmmmkmoom',
    'mmmmmmmmMMmkmmmm',
    'mMMmmmmmmmmkmmMm',
    'kkkkkkkkkkkkkkkk',
    'mmmmkmooommmmmmm',
    'mmMmkmmmmmmmMMmm',
    'mmmmkmMMmmmmmmmm',
  ],
  PALETA_CENARIO,
)

const TILE_PLATAFORMA = criarSprite16(
  'tile:plataforma',
  [
    'yyyyyyyyyyyyyyyy',
    'yJyJyJyJyJyJyJyJ',
    'dddddddddddddddd',
    'hssssssSdhsssssS',
    'hssssssSdhsssssS',
    'hssssssSdhsssssS',
    'hssssssSdhsssssS',
    'SSSSSSSSdSSSSSSS',
    'dddddddddddddddd',
    'hssssssSdhsssssS',
    'hssssssSdhsssssS',
    'hssssssSdhsssssS',
    'hssssssSdhsssssS',
    'SSSSSSSSdSSSSSSS',
    'dddddddddddddddd',
    'hssssssSdhsssssS',
  ],
  PALETA_CENARIO,
)

const TILE_TRILHO = criarSprite16(
  'tile:trilho',
  [
    'DADADADADADADADA',
    'DkkDADkkDADkkDAD',
    'DkkDADkkDADkkDAD',
    'hhhhhhhhhhhhhhhh',
    'NNNNNNNNNNNNNNNN',
    'DkkDADkkDADkkDAD',
    'DkkDADkkDADkkDAD',
    'DkkDADkkDADkkDAD',
    'DkkDADkkDADkkDAD',
    'DkkDADkkDADkkDAD',
    'DkkDADkkDADkkDAD',
    'hhhhhhhhhhhhhhhh',
    'NNNNNNNNNNNNNNNN',
    'DkkDADkkDADkkDAD',
    'DkkDADkkDADkkDAD',
    'ADADADADADADADAD',
  ],
  PALETA_CENARIO,
)

const TILE_TAPETE = criarSprite16(
  'tile:tapete',
  [
    'ssssssssssssssss',
    'skkkkkkkkkkkkkks',
    'skzzzzzzzzzzzzks',
    'skzJJJJJJJJJJzks',
    'skzJzzzzzzzzJzks',
    'skzJzzppppzzJzks',
    'skzJzzppppzzJzks',
    'skzJzzzppzzzJzks',
    'skzJzzppppzzJzks',
    'skzJzzzppzzzJzks',
    'skzJzzzzzzzzJzks',
    'skzJJJJJJJJJJzks',
    'skzzzzzzzzzzzzks',
    'skkkkkkkkkkkkkks',
    'ssssssssssssssss',
    'dddddddddddddddd',
  ],
  PALETA_CENARIO,
)

const TILE_PORTA = criarSprite16(
  'tile:porta',
  [
    'DDDDDDDDDDDDDDDD',
    'DhhhhhhhhhhhhhhD',
    'DhkkkkkkkkkkkkhD',
    'DhkmmmmmmmmmmkhD',
    'DhkmmooooommmkhD',
    'DhkmmjJJjmmmmkhD',
    'DhkmmjJJjmmmmkhD',
    'DhkmmooooommmkhD',
    'DhkmmmmmmmmmmkhD',
    'DhkmmmmmmmJmmkhD',
    'DhkmmmmmmmmmmkhD',
    'DhkmmMMMMmmmmkhD',
    'DhkmmMMMMmmmmkhD',
    'DhkmmmmmmmmmmkhD',
    'DhkkkkkkkkkkkkhD',
    'dssssssssssssssd',
  ],
  PALETA_CENARIO,
)

// ---------- PAREDES, FACHADAS E TELHADOS ----------

const TILE_PAREDE_ESTACAO = criarSprite16(
  'tile:parede-estacao',
  [
    'hhhhhhhhhhhhhhhh',
    'ssssssssssssssss',
    'BBBBBBBBBBBBBBBB',
    'brrbBbrrbBbrrbBb',
    'bbbbBbbbbBbbbbBb',
    'BBBBBBBBBBBBBBBB',
    'bbBbrrbBbrrbBbrr',
    'bbBbbbbBbbbbBbbb',
    'BBBBBBBBBBBBBBBB',
    'brrbBbrrbBbrrbBb',
    'bbbbBbbbbBbbbbBb',
    'BBBBBBBBBBBBBBBB',
    'hhhhhhhhhhhhhhhh',
    'ssssssssssssssss',
    'SSSSSSSSSSSSSSSS',
    'DDDDDDDDDDDDDDDD',
  ],
  PALETA_CENARIO,
)

const TILE_TELHADO_ESTACAO = criarSprite16(
  'tile:telhado-estacao',
  [
    'TTTTTTTTTTTTTTTT',
    'tuuTtuuTtuuTtuuT',
    'tttTtttTtttTtttT',
    'TTTTTTTTTTTTTTTT',
    'tTtuuTtuuTtuuTtu',
    'tTtttTtttTtttTtt',
    'TTTTTTTTTTTTTTTT',
    'tuuTtuuTtuuTtuuT',
    'tttTtttTtttTtttT',
    'TTTTTTTTTTTTTTTT',
    'tTtuuTtuuTtuuTtu',
    'tTtttTtttTtttTtt',
    'TTTTTTTTTTTTTTTT',
    'uuuuuuuuuuuuuuuu',
    'tttttttttttttttt',
    'TTTTTTTTTTTTTTTT',
  ],
  PALETA_CENARIO,
)

const TILE_PAREDE_PUB = criarSprite16(
  'tile:parede-pub',
  [
    'JJJJJJJJJJJJJJJJ',
    'EEEEEEEEEEEEEEEE',
    'eqqqqqqqqqqqqqqE',
    'eqeeeeeeeeeeeeeE',
    'eqeeJJeeeeJJeeeE',
    'eqeeeeeeeeeeeeeE',
    'eqeeeeeeeeeeeeeE',
    'EEEEEEEEEEEEEEEE',
    'ekkkkkkkkkkkkkkE',
    'ekmmmooooommmmkE',
    'ekmmmmmmmmmmmmkE',
    'ekmmMMMMMMmmmmkE',
    'ekmmMMMMMMmmmmkE',
    'ekkkkkkkkkkkkkkE',
    'EEEEEEEEEEEEEEEE',
    'DDDDDDDDDDDDDDDD',
  ],
  PALETA_CENARIO,
)

const TILE_TELHADO_PUB = criarSprite16(
  'tile:telhado-pub',
  [
    'EEEEEEEEEEEEEEEE',
    'EqqEqqEqqEqqEqqE',
    'EeeEeeEeeEeeEeeE',
    'EEEEEEEEEEEEEEEE',
    'qEqqEqqEqqEqqEqq',
    'eEeeEeeEeeEeeEee',
    'EEEEEEEEEEEEEEEE',
    'EqqEqqEqqEqqEqqE',
    'EeeEeeEeeEeeEeeE',
    'EEEEEEEEEEEEEEEE',
    'qEqqEqqEqqEqqEqq',
    'eEeeEeeEeeEeeEee',
    'EEEEEEEEEEEEEEEE',
    'JJJJJJJJJJJJJJJJ',
    'eeeeeeeeeeeeeeee',
    'EEEEEEEEEEEEEEEE',
  ],
  PALETA_CENARIO,
)

const TILE_PAREDE_GEORGIANA = criarSprite16(
  'tile:parede-georgiana',
  [
    'pppppppppppppppp',
    'PPPPPPPPPPPPPPPP',
    'BBBBBBBBBBBBBBBB',
    'rbbBrbbBrbbBrbbB',
    'bbbBbbbBbbbBbbbB',
    'BBBBBBBBBBBBBBBB',
    'bBrbbBrbbBrbbBrb',
    'bBbbbBbbbBbbbBbb',
    'BBBBBBBBBBBBBBBB',
    'rbbBrbbBrbbBrbbB',
    'bbbBbbbBbbbBbbbB',
    'BBBBBBBBBBBBBBBB',
    'bBrbbBrbbBrbbBrb',
    'pppppppppppppppp',
    'ssssssssssssssss',
    'DDDDDDDDDDDDDDDD',
  ],
  PALETA_CENARIO,
)

const TILE_TELHADO_GEORGIANO = criarSprite16(
  'tile:telhado-georgiano',
  [
    'BBBBBBBBBBBBBBBB',
    'trrTtrrTtrrTtrrT',
    'tttTtttTtttTtttT',
    'TTTTTTTTTTTTTTTT',
    'tTtuuTtuuTtuuTtu',
    'tTtttTtttTtttTtt',
    'TTTTTTTTTTTTTTTT',
    'tuuTtuuTtuuTtuuT',
    'tttTtttTtttTtttT',
    'TTTTTTTTTTTTTTTT',
    'tTtuuTtuuTtuuTtu',
    'tTtttTtttTtttTtt',
    'TTTTTTTTTTTTTTTT',
    'pppppppppppppppp',
    'PPPPPPPPPPPPPPPP',
    'DDDDDDDDDDDDDDDD',
  ],
  PALETA_CENARIO,
)

const TILE_PAREDE_INTERIOR = criarSprite16(
  'tile:parede-interior',
  [
    'kkkkkkkkkkkkkkkk',
    'pppppppppppppppp',
    'pPPppppppPPppppp',
    'pPPppppppPPppppp',
    'pppppppppppppppp',
    'pppppppppppppppp',
    'PPPPPPPPPPPPPPPP',
    'kkkkkkkkkkkkkkkk',
    'oooooooooooooooo',
    'mMMmmoomMMmmoomM',
    'mMMmmmmmmMMmmmmm',
    'mMMmmmmmmMMmmmmm',
    'mMMmmmmmmMMmmmmm',
    'MMMMMMMMMMMMMMMM',
    'kkkkkkkkkkkkkkkk',
    'DDDDDDDDDDDDDDDD',
  ],
  PALETA_CENARIO,
)

const TILE_JANELA = criarSprite16(
  'tile:janela',
  [
    'DDDDDDDDDDDDDDDD',
    'DppppppppppppppD',
    'DpnnnnnnnnnnnnpD',
    'DpnjjjjnjjjjnnpD',
    'DpnjjJjnJJjjnnpD',
    'DpnjjJjnJJjjnnpD',
    'DpnjJJjnJJJjnnpD',
    'DpnnnnnnnnnnnnpD',
    'DpnjjjjnjjjjnnpD',
    'DpnjjJjnJJjjnnpD',
    'DpnjJJjnJJJjnnpD',
    'DpnJJJJnJJJJnnpD',
    'DpnnnnnnnnnnnnpD',
    'DppppppppppppppD',
    'DSSSSSSSSSSSSSSD',
    'DDDDDDDDDDDDDDDD',
  ],
  PALETA_CENARIO,
)

// ---------- OBJETOS DE CENÁRIO E MOBÍLIA ----------

const TILE_ARVORE = criarSprite16(
  'tile:arvore',
  [
    'gggggVVVVVVggggg',
    'gggVVvvvvvvVVggg',
    'ggVvvvggggvvvVgg',
    'gVvvggggggggvvVg',
    'gVvggvvggvvggvVg',
    'gVggggggggggggVg',
    'gVGggGggggGggGVg',
    'gVGGggggggggGGVg',
    'ggVGGGggggGGGVgg',
    'gggVVGGGGGGVVggg',
    'gggggVVkkVVggggg',
    'ggggggkmmkgggggg',
    'ggggggkmMkgggggg',
    'ggggggkmMkgggggg',
    'gggggGkkkkGggggg',
    'ggggGGggggGGgggg',
  ],
  PALETA_CENARIO,
)

const TILE_BANCO = criarSprite16(
  'tile:banco',
  [
    'ssssssssssssssss',
    'ssssssssssssssss',
    'sskkkkkkkkkkkkss',
    'sskoooooooooooss',
    'sskmmmmmmmmmmkss',
    'sskkkkkkkkkkkkss',
    'sskoooooooooooss',
    'sskmmmmmmmmmmkss',
    'sskkkkkkkkkkkkss',
    'ssknMMMMMMMMnkss',
    'ssknkkkkkkkkknss',
    'ssknssssssssnkss',
    'ssknssssssssnkss',
    'ssddssssssssddss',
    'ssssssssssssssss',
    'dddddddddddddddd',
  ],
  PALETA_CENARIO,
)

const TILE_BARRACA = criarSprite16(
  'tile:barraca',
  [
    'kkkkkkkkkkkkkkkk',
    'kzzppzzppzzppzzk',
    'kzzppzzppzzppzzk',
    'kzzppzzppzzppzzk',
    'kzzppzzppzzppzzk',
    'kzzppzzppzzppzzk',
    'kBBPPBBPPBBPPBBk',
    'kmssssssssssssmk',
    'kmkooooooooookmk',
    'kmkJJooggzzoommk',
    'kmkJJovgvzzoommk',
    'kmkkkkkkkkkkkkkm',
    'kmkmmmmmmmmmmkmk',
    'kmkmmMMMMMMmmkmk',
    'kkkkkkkkkkkkkkkk',
    'dddddddddddddddd',
  ],
  PALETA_CENARIO,
)

const TILE_BALCAO = criarSprite16(
  'tile:balcao',
  [
    'kkkkkkkkkkkkkkkk',
    'kooooooooooooook',
    'kooooooooooooook',
    'kmmmmmmmmmmmmmmk',
    'kkkkkkkkkkkkkkkk',
    'kMMmmmmmmmmmmMMk',
    'kMmooooooooooMMk',
    'kMmmooooooooomMk',
    'kMmmmmmmmmmmmmMk',
    'kMmmmmJJJJmmmmMk',
    'kMmmmmmmmmmmmmMk',
    'kMmmmmmmmmmmmmMk',
    'kMMMMMMMMMMMMMMk',
    'kkkkkkkkkkkkkkkk',
    'dddddddddddddddd',
    'ssssssssssssssss',
  ],
  PALETA_CENARIO,
)

const TILE_MESA = criarSprite16(
  'tile:mesa',
  [
    'mmmmmmmmmmmmmmmm',
    'mkkkkkkkkkkkkkkm',
    'mkoooooooooooook',
    'mkoooooppooooomk',
    'mkoooopJJpooommk',
    'mkoooooppooooomk',
    'mkmmmmmmmmmmmmmk',
    'mkmmmmmmmmmmmmmk',
    'mkkkkkkkkkkkkkkm',
    'mMkMMMMMMMMMMkMm',
    'mMkMmmmmmmmmMkMm',
    'mMkkmmmmmmmmkkMm',
    'mmkkmmmmmmmmkkmm',
    'mmDDmmmmmmmmDDmm',
    'mmmmmmmmmmmmmmmm',
    'mmmmmmmmmmmmmmmm',
  ],
  PALETA_CENARIO,
)

const TILE_PRATELEIRA = criarSprite16(
  'tile:prateleira',
  [
    'kkkkkkkkkkkkkkkk',
    'kMMMMMMMMMMMMMMk',
    'kMzzxJbeezzxJMMk',
    'kMzzxJbeezzxJMMk',
    'kkoooooooooooook',
    'kMMMMMMMMMMMMMMk',
    'kMppJzzbxxeeJMMk',
    'kMppJzzbxxeeJMMk',
    'kkoooooooooooook',
    'kMMMMMMMMMMMMMMk',
    'kMeebppJzzJxxMMk',
    'kMeebppJzzJxxMMk',
    'kkoooooooooooook',
    'kMMMMMMMMMMMMMMk',
    'kkkkkkkkkkkkkkkk',
    'DDDDDDDDDDDDDDDD',
  ],
  PALETA_CENARIO,
)

const TILE_PAINEL = criarSprite16(
  'tile:painel',
  [
    'NNNNNNNNNNNNNNNN',
    'NnnnnnnnnnnnnnnN',
    'NnjjjjnppnppnnnN',
    'NnnnnnnnnnnnnnnN',
    'NnjjnjjjjnjjnnnN',
    'NnnnnnnnnnnnnnnN',
    'NnppnjjjnppnnnnN',
    'NnnnnnnnnnnnnnnN',
    'NnjjjnppnjjnnnnN',
    'NnnnnnnnnnnnnnnN',
    'NNNNNNNNNNNNNNNN',
    'ssNNssssssssNNss',
    'ssNNssssssssNNss',
    'ssDDssssssssDDss',
    'ssssssssssssssss',
    'dddddddddddddddd',
  ],
  PALETA_CENARIO,
)

const TILE_PLACA = criarSprite16(
  'tile:placa',
  [
    'ssssssssssssssss',
    'sskkkkkkkkkkkkss',
    'sskppppppppppkss',
    'sskpnnnpnnnnpkss',
    'sskppppppppppkss',
    'sskpnnnnnnpppkss',
    'sskppppppppppkss',
    'sskpnnnppnnpkkss',
    'sskppppppppppkss',
    'sskkkkkkkkkkkkss',
    'sssssskmMkssssss',
    'sssssskmMkssssss',
    'sssssskmMkssssss',
    'sssssskkkkssssss',
    'sssssddddddsssss',
    'ssssssssssssssss',
  ],
  PALETA_CENARIO,
)

const TILE_POSTE = criarSprite16(
  'tile:poste',
  [
    'ssssssnnnnssssss',
    'sssssnjjjjnsssss',
    'sssssnjJJjnsssss',
    'sssssnjJJjnsssss',
    'sssssnnnnnnsssss',
    'sssssssnnsssssss',
    'sssssssnnsssssss',
    'sssssssnnsssssss',
    'sssssssnnsssssss',
    'sssssssnnsssssss',
    'sssssssnnsssssss',
    'sssssssnnsssssss',
    'ssssssnnnnssssss',
    'sssssnNNNNnsssss',
    'sssssddddddsssss',
    'ssssssssssssssss',
  ],
  PALETA_CENARIO,
)

export const TILES_SPRITES: Readonly<Record<TileId, Sprite16>> = {
  calcada: TILE_CALCADA,
  rua: TILE_RUA,
  grama: TILE_GRAMA,
  agua: TILE_AGUA_F0,
  'muro-cais': TILE_MURO_CAIS,
  ponte: TILE_PONTE,
  madeira: TILE_MADEIRA,
  plataforma: TILE_PLATAFORMA,
  trilho: TILE_TRILHO,
  tapete: TILE_TAPETE,
  porta: TILE_PORTA,
  'parede-estacao': TILE_PAREDE_ESTACAO,
  'telhado-estacao': TILE_TELHADO_ESTACAO,
  'parede-pub': TILE_PAREDE_PUB,
  'telhado-pub': TILE_TELHADO_PUB,
  'parede-georgiana': TILE_PAREDE_GEORGIANA,
  'telhado-georgiano': TILE_TELHADO_GEORGIANO,
  'parede-interior': TILE_PAREDE_INTERIOR,
  janela: TILE_JANELA,
  arvore: TILE_ARVORE,
  banco: TILE_BANCO,
  barraca: TILE_BARRACA,
  balcao: TILE_BALCAO,
  mesa: TILE_MESA,
  prateleira: TILE_PRATELEIRA,
  painel: TILE_PAINEL,
  placa: TILE_PLACA,
  poste: TILE_POSTE,
}

export const TILES_ANIMADOS: Readonly<Partial<Record<TileId, readonly [Sprite16, Sprite16]>>> = {
  agua: [TILE_AGUA_F0, TILE_AGUA_F1],
}

// ---------- OBJETO INTERATIVO: MALA VERDE ----------

const PALETA_MALA: PaletaCores = {
  k: '#1c2b21', // contorno verde escuro
  g: '#2f7a49', // couro verde principal
  G: '#215935', // sombra couro verde
  l: '#52a36c', // brilho tampa verde
  b: '#7a4d29', // alça/correia couro marrom
  B: '#59351a', // sombra correia
  y: '#e6c35c', // fecho latão
  p: '#f4edd8', // etiqueta E. D.
  d: '#8a7e68', // texto etiqueta / sombra chão
}

const SPRITE_MALA_VERDE = criarSprite16(
  'objeto:mala-verde',
  [
    '................',
    '................',
    '.....bbbbbb.....',
    '....bB....Bb....',
    '..kkkkkkkkkkkk..',
    '.klllbllllblllk.',
    '.kgggbggggbgggk.',
    '.kgggyggggygppk.',
    '.kgggbggggbgdpk.',
    '.kGGGbGGGGbGGpk.',
    '.kGGGbGGGGbGGGk.',
    '.kGGGbGGGGbGGGk.',
    '..kkkkkkkkkkkk..',
    '...dddddddddd...',
    '................',
    '................',
  ],
  PALETA_MALA,
)

export const OBJETOS_SPRITES: Readonly<Record<'mala-verde', Sprite16>> = {
  'mala-verde': SPRITE_MALA_VERDE,
}

// ---------- JOGADOR (4 DIREÇÕES × 2 FRAMES DE CAMINHADA) ----------

const PALETA_JOGADOR: PaletaCores = {
  k: '#1d222b', // contorno
  h: '#4a3122', // cabelo castanho
  H: '#6b4933', // brilho cabelo
  s: '#f2c7a2', // pele
  S: '#d6a47e', // sombra pele
  e: '#1e242b', // olhos
  j: '#2d7c86', // jaqueta azul-petróleo
  J: '#1e5861', // sombra jaqueta
  f: '#e39b3b', // cachecol âmbar
  b: '#8a5230', // mochila couro
  p: '#323c4f', // calça azul-escuro
  t: '#4d3321', // botas
  w: '#f4f1ea', // detalhe gola
}

export const SPRITE_JOGADOR: Readonly<Record<Direcao, readonly [Sprite16, Sprite16]>> = {
  sul: [
    criarSprite16(
      'jogador:sul:0',
      [
        '....kkkkkkkk....',
        '...kHHhhhhhhk...',
        '..kHhhhhhhhhhk..',
        '..khsssssssshk..',
        '..khsesssseshk..',
        '...kssssssssk...',
        '...kkffffffkk...',
        '..kjjjjffjjjjk..',
        '..kjjjjjjjjjjk..',
        '..ksjJJjjJJjsk..',
        '...kjjjjjjjjk...',
        '...kppppppppk...',
        '...kpppkkpppk...',
        '...kttkkkkppk...',
        '....kk....ttk...',
        '..........kk....',
      ],
      PALETA_JOGADOR,
    ),
    criarSprite16(
      'jogador:sul:1',
      [
        '....kkkkkkkk....',
        '...kHHhhhhhhk...',
        '..kHhhhhhhhhhk..',
        '..khsssssssshk..',
        '..khsesssseshk..',
        '...kssssssssk...',
        '...kkffffffkk...',
        '..kjjjjffjjjjk..',
        '..kjjjjjjjjjjk..',
        '..ksjJJjjJJjsk..',
        '...kjjjjjjjjk...',
        '...kppppppppk...',
        '...kpppkkpppk...',
        '...kppkkkkttk...',
        '...ktt....kk....',
        '....kk..........',
      ],
      PALETA_JOGADOR,
    ),
  ],
  norte: [
    criarSprite16(
      'jogador:norte:0',
      [
        '....kkkkkkkk....',
        '...kHHhhhhhhk...',
        '..kHhhhhhhhhhk..',
        '..khhhhhhhhhhk..',
        '..khhhhhhhhhhk..',
        '...khhhhhhhhk...',
        '...kkffffffkk...',
        '..kjjbbbbbbjjk..',
        '..kjjbbbbbbjjk..',
        '..kJJbbbbbbJJk..',
        '...kjjbbbbjjk...',
        '...kppppppppk...',
        '...kpppkkpppk...',
        '...kttkkkkppk...',
        '....kk....ttk...',
        '..........kk....',
      ],
      PALETA_JOGADOR,
    ),
    criarSprite16(
      'jogador:norte:1',
      [
        '....kkkkkkkk....',
        '...kHHhhhhhhk...',
        '..kHhhhhhhhhhk..',
        '..khhhhhhhhhhk..',
        '..khhhhhhhhhhk..',
        '...khhhhhhhhk...',
        '...kkffffffkk...',
        '..kjjbbbbbbjjk..',
        '..kjjbbbbbbjjk..',
        '..kJJbbbbbbJJk..',
        '...kjjbbbbjjk...',
        '...kppppppppk...',
        '...kpppkkpppk...',
        '...kppkkkkttk...',
        '...ktt....kk....',
        '....kk..........',
      ],
      PALETA_JOGADOR,
    ),
  ],
  leste: [
    criarSprite16(
      'jogador:leste:0',
      [
        '....kkkkkkkk....',
        '...kHHhhhhhhk...',
        '..kHhhhhhhhhhk..',
        '..khhhhssssssk..',
        '..khhhssssesk...',
        '...khhssssssk...',
        '...kkffffffkk...',
        '..kbbjjjjjjjjk..',
        '..kbbjjjJJjjjk..',
        '..kbbjjjsjjjjk..',
        '...kkjjjjjjjk...',
        '....kpppppppk...',
        '...kpppk.kppk...',
        '..kttkk...kttk..',
        '..kk.......kk...',
        '................',
      ],
      PALETA_JOGADOR,
    ),
    criarSprite16(
      'jogador:leste:1',
      [
        '....kkkkkkkk....',
        '...kHHhhhhhhk...',
        '..kHhhhhhhhhhk..',
        '..khhhhssssssk..',
        '..khhhssssesk...',
        '...khhssssssk...',
        '...kkffffffkk...',
        '..kbbjjjjjjjjk..',
        '..kbbjjjJJjjjk..',
        '..kbbjjjjjsjjk..',
        '...kkjjjjjjjk...',
        '....kpppppppk...',
        '....kpppkppk....',
        '....kttk.kttk...',
        '.....kk...kk....',
        '................',
      ],
      PALETA_JOGADOR,
    ),
  ],
  oeste: [
    criarSprite16(
      'jogador:oeste:0',
      [
        '....kkkkkkkk....',
        '...khhhhhhHHk...',
        '..khhhhhhhhhHk..',
        '..ksssssshhhhk..',
        '...ksesssshhhk..',
        '...ksssssshhk...',
        '...kkffffffkk...',
        '..kjjjjjjjjbbk..',
        '..kjjjJJjjjbbk..',
        '..kjjjjsjjjbbk..',
        '...kjjjjjjjkk...',
        '...kpppppppk....',
        '...kppk.kpppk...',
        '..kttk...kkttk..',
        '...kk.......kk..',
        '................',
      ],
      PALETA_JOGADOR,
    ),
    criarSprite16(
      'jogador:oeste:1',
      [
        '....kkkkkkkk....',
        '...khhhhhhHHk...',
        '..khhhhhhhhhHk..',
        '..ksssssshhhhk..',
        '...ksesssshhhk..',
        '...ksssssshhk...',
        '...kkffffffkk...',
        '..kjjjjjjjjbbk..',
        '..kjjjJJjjjbbk..',
        '..kjjsjjjjjbbk..',
        '...kjjjjjjjkk...',
        '...kpppppppk....',
        '....kppkpppk....',
        '...kttk.kttk....',
        '....kk...kk.....',
        '................',
      ],
      PALETA_JOGADOR,
    ),
  ],
}

// ---------- 6 MORADORES DISTINTOS DE DUBLIN (SPRITE DE CORPO + RETRATO 16×16) ----------

// 1. Ciarán Byrne — uniforme azul-marinho de Connolly Station, boné com distintivo dourado, bigode grisalho
const PALETA_CIARAN: PaletaCores = {
  k: '#18202c',
  u: '#243c63', // uniforme azul-marinho
  U: '#182945', // sombra uniforme
  y: '#e6c253', // distintivo e botões dourados
  h: '#6c727d', // cabelo/bigode grisalho
  s: '#efc4a0', // pele
  S: '#cfa07c', // sombra pele
  e: '#1a2029', // olhos
  w: '#f0efe9', // camisa branca
  t: '#262b33', // sapatos
  b: '#5c3c24', // prancheta
}

const SPRITE_CIARAN = criarSprite16(
  'npc:ciaran',
  [
    '....kkkkkkkk....',
    '...kuuuuyuuuk...',
    '..kUUUUUUUUUUk..',
    '..khsssssssshk..',
    '..khsesssseshk..',
    '...ksshhhhssk...',
    '...kkuwwwwukk...',
    '..kuuuuuyuuuuk..',
    '..kuuuuuyuuuuk..',
    '..ksUUuuuuUbsk..',
    '...kuuuuuuuuk...',
    '...kUUUUUUUUk...',
    '...kUUUkkUUUk...',
    '...ktttkktttk...',
    '....kkk..kkk....',
    '................',
  ],
  PALETA_CIARAN,
)

const RETRATO_CIARAN = criarSprite16(
  'retrato:ciaran',
  [
    'UUUUUUUUUUUUUUUU',
    'UUUkkkkkkkkkkUUU',
    'UUkuuuuyyuuuukUU',
    'UkUUUUUUUUUUUUkU',
    'UkhsssssssssshkU',
    'UkhsssssssssshkU',
    'UkhssessssesshkU',
    'UkhsssssssssshkU',
    'UUksshhhhhhsskUU',
    'UUkSssssssssSkUU',
    'UUUkSSssssSSkUUU',
    'UUkkuwwwwwwukkUU',
    'UkkuuuuuyuuuukkU',
    'UkuuuuuuyuuuuukU',
    'UkuuuuuuyuuuuukU',
    'UUUUUUUUUUUUUUUU',
  ],
  PALETA_CIARAN,
)

// 2. Aoife Doyle — cabelos ruivos presos em coque, suéter verde-esmeralda, avental creme de pub
const PALETA_AOIFE: PaletaCores = {
  k: '#261b18',
  h: '#b84f2b', // cabelo ruivo
  H: '#d67145', // brilho ruivo
  s: '#f6ceb0', // pele clara
  r: '#e3968c', // bochechas rosadas
  e: '#1f2924', // olhos
  g: '#266e4c', // suéter verde-esmeralda
  G: '#1b4f36', // sombra verde
  a: '#f5efe1', // avental creme
  A: '#d9ceb8', // sombra avental
  y: '#e3b84f', // pingente dourado
  p: '#382f2b', // saia/calça escura
}

const SPRITE_AOIFE = criarSprite16(
  'npc:aoife',
  [
    '.....kkkkkk.....',
    '....kHHhhhhk....',
    '...kHhhhhhhhk...',
    '..khhsssssshhk..',
    '..khsesssseshk..',
    '..khsrssssrshk..',
    '...kkggyyggkk...',
    '..kggaaaaaaggk..',
    '..kggaaaaaaggk..',
    '..ksgaaAAaagsk..',
    '...kgaaaaaagk...',
    '...kgaaaaaagk...',
    '...kpppkkpppk...',
    '...kpppkkpppk...',
    '....kkk..kkk....',
    '................',
  ],
  PALETA_AOIFE,
)

const RETRATO_AOIFE = criarSprite16(
  'retrato:aoife',
  [
    'GGGGGGGGGGGGGGGG',
    'GGGGkkkkkkkkGGGG',
    'GGkkHHhhhhhhkkGG',
    'GkHhhhhhhhhhhHkG',
    'GkhhsssssssshhkG',
    'GkhhsssssssshhkG',
    'GkhsessssesshhkG',
    'GkhsssssssssskkG',
    'GkhssrssssrsskGG',
    'GGksssssssssskGG',
    'GGGkksssssskkGGG',
    'GGkgggaaaagggkGG',
    'GkggggayyaggggkG',
    'GkgggaaaaaagggkG',
    'GkgggaaaaaagggkG',
    'GGGGGGGGGGGGGGGG',
  ],
  PALETA_AOIFE,
)

// 3. Niamh Gallagher — gorro/lenço mostarda, casaco bordô de feira, avental listrado
const PALETA_NIAMH: PaletaCores = {
  k: '#24191c',
  c: '#d9a134', // gorro/lenço mostarda
  C: '#b07b1e', // sombra mostarda
  h: '#6e3f27', // cabelo castanho
  s: '#f0c49e', // pele
  r: '#db8c7b', // bochechas
  e: '#1f1c1e', // olhos
  m: '#8f2c3c', // casaco bordô
  M: '#661d29', // sombra bordô
  w: '#f2ece1', // avental listrado
  p: '#3b3733', // calça
  t: '#4d311f', // botas
}

const SPRITE_NIAMH = criarSprite16(
  'npc:niamh',
  [
    '....kkkkkkkk....',
    '...kcccccccck...',
    '..kCCCCCCCCCCk..',
    '..khhsssssshhk..',
    '..khsesssseshk..',
    '..khsrssssrshk..',
    '...kkcccccckk...',
    '..kmmmmmmmmmmk..',
    '..kmmwmwmwmmmk..',
    '..ksmmwmwmwmsk..',
    '...kmwmwmwmwk...',
    '...kppppppppk...',
    '...kpppkkpppk...',
    '...ktttkktttk...',
    '....kkk..kkk....',
    '................',
  ],
  PALETA_NIAMH,
)

const RETRATO_NIAMH = criarSprite16(
  'retrato:niamh',
  [
    'MMMMMMMMMMMMMMMM',
    'MMMkkkkkkkkkkMMM',
    'MMkcccccccccckMM',
    'MkCCCCCCCCCCCCkM',
    'MkhhsssssssshhkM',
    'MkhhsssssssshhkM',
    'MkhsessssesshhkM',
    'Mkhsssssssssshhk',
    'Mkhssrssssrsshhk',
    'MMksssssssssskMM',
    'MMMkcccccccckMMM',
    'MMkmmccccccmmkMM',
    'MkmmmmmmmmmmmmkM',
    'MkmmwmwmwmwmmmkM',
    'MkmmwmwmwmwmmmkM',
    'MMMMMMMMMMMMMMMM',
  ],
  PALETA_NIAMH,
)

// 4. Maeve O'Sullivan — cabelo preto comprido, óculos redondos, blazer azul-ameixa Trinity, livro
const PALETA_MAEVE: PaletaCores = {
  k: '#191724',
  h: '#252236', // cabelo preto-azulado
  H: '#3e3a59', // brilho cabelo
  s: '#f4ccb0', // pele
  e: '#191724', // olhos
  g: '#c7b8d9', // lente óculos
  f: '#6e5082', // armação/cachecol ameixa
  b: '#3b4f7a', // blazer Trinity
  B: '#283757', // sombra blazer
  w: '#efe8d8', // suéter creme Aran
  l: '#9c4338', // livro encadernado
  p: '#2b2d3b', // calça escura
}

const SPRITE_MAEVE = criarSprite16(
  'npc:maeve',
  [
    '....kkkkkkkk....',
    '...kHHhhhhhhk...',
    '..kHhhhhhhhhhk..',
    '..khhsssssshhk..',
    '..khhgegggehhk..',
    '..khhsssssshhk..',
    '..khhkffffkhhk..',
    '..kbbwwwwwwbbk..',
    '..kbbwwwwwwbbk..',
    '..ksbwwllwwbsk..',
    '...kbwwllwwbk...',
    '...kBBBBBBBBk...',
    '...kpppkkpppk...',
    '...kpppkkpppk...',
    '....kkk..kkk....',
    '................',
  ],
  PALETA_MAEVE,
)

const RETRATO_MAEVE = criarSprite16(
  'retrato:maeve',
  [
    'BBBBBBBBBBBBBBBB',
    'BBBkkkkkkkkkkBBB',
    'BBkHHhhhhhhhhkBB',
    'BkHhhhhhhhhhhhkB',
    'BkhhsssssssshhkB',
    'BkhhfggffggfhhkB',
    'BkhhgegfgegfhhkB',
    'BkhhfggffggfhhkB',
    'BkhhsssssssshhkB',
    'BkhhhsssssshhhkB',
    'BBkhkffffffkhkBB',
    'BBkbbwwwwwwbbkBB',
    'BkbbbwwwwwwbbbkB',
    'BkbbbwwllwwbbbkB',
    'BkbbbwwllwwbbbkB',
    'BBBBBBBBBBBBBBBB',
  ],
  PALETA_MAEVE,
)

// 5. Eoin Duffy — cabelo loiro-acobreado despenteado, casaco tweed oliva-marrom, alça diagonal de bolsa
const PALETA_EOIN: PaletaCores = {
  k: '#211d17',
  h: '#c98842', // cabelo loiro-acobreado
  H: '#e3a862', // brilho cabelo
  s: '#f2c8a7', // pele
  e: '#21262e', // olhos
  j: '#6f6c47', // casaco tweed oliva
  J: '#524f33', // sombra tweed
  w: '#cfe3f0', // camisa azul-claro
  b: '#7a4b2a', // alça da bolsa carteiro
  p: '#3f3b35', // calça cinza-marrom
  t: '#4a3322', // sapatos
}

const SPRITE_EOIN = criarSprite16(
  'npc:eoin',
  [
    '....kkkkkkkk....',
    '...kHhhHhhhhk...',
    '..kHhhhhhhhhhk..',
    '..khsssssssshk..',
    '..khsesssseshk..',
    '...kssssssssk...',
    '...kkjwwwwjkk...',
    '..kjjjbwwjjjjk..',
    '..kjjjjbjjjjjk..',
    '..ksJJjjbJJjsk..',
    '...kjjjjjbjjk...',
    '...kppppppppk...',
    '...kpppkkpppk...',
    '...ktttkktttk...',
    '....kkk..kkk....',
    '................',
  ],
  PALETA_EOIN,
)

const RETRATO_EOIN = criarSprite16(
  'retrato:eoin',
  [
    'JJJJJJJJJJJJJJJJ',
    'JJJkkkkkkkkkkJJJ',
    'JJkHhhHhhhhhhkJJ',
    'JkHhhhhhhhhhhhkJ',
    'JkhsssssssssshkJ',
    'JkhsssssssssshkJ',
    'JkhsessssesshhkJ',
    'JkhsssssssssskkJ',
    'JJksssssssssskJJ',
    'JJJksssssssskJJJ',
    'JJkkjwwwwwwjkkJJ',
    'JkjjjbwwwwjjjjkJ',
    'JkjjjjbwwjjjjjkJ',
    'JkjjjjjbjjjjjjkJ',
    'JkjjjjjjbjjjjjkJ',
    'JJJJJJJJJJJJJJJJ',
  ],
  PALETA_EOIN,
)

// 6. Séamus Kelly — cabelo e barba grisalho-prateados, óculos finos, colete marrom, gravata-borboleta vinho
const PALETA_SEAMUS: PaletaCores = {
  k: '#1e1b18',
  h: '#d9dce0', // cabelo e barba brancos/prateados
  H: '#aeb4bd', // sombra prata
  s: '#ecc09f', // pele
  e: '#232830', // olhos
  g: '#c9d7e0', // óculos
  v: '#6e513b', // colete de livreiro marrom
  V: '#4f3827', // sombra colete
  w: '#f2ece1', // camisa creme
  r: '#9e2b3b', // gravata-borboleta vinho
  p: '#3b3938', // calça chumbo
}

const SPRITE_SEAMUS = criarSprite16(
  'npc:seamus',
  [
    '....kkkkkkkk....',
    '...khhhhhhhhk...',
    '..kHhhhhhhhhHk..',
    '..khsssssssshk..',
    '..khsgegggeshk..',
    '...kshhhhhhsk...',
    '...kHhhhhhhHk...',
    '..kvvwwrrwwvvk..',
    '..kvvvwwwwvvvk..',
    '..ksvvVVVVvvsk..',
    '...kvvvvvvvvk...',
    '...kppppppppk...',
    '...kpppkkpppk...',
    '...kpppkkpppk...',
    '....kkk..kkk....',
    '................',
  ],
  PALETA_SEAMUS,
)

const RETRATO_SEAMUS = criarSprite16(
  'retrato:seamus',
  [
    'VVVVVVVVVVVVVVVV',
    'VVVkkkkkkkkkkVVV',
    'VVkhhhhhhhhhhkVV',
    'VkHhhhhhhhhhhHkV',
    'VkhsssssssssshkV',
    'VkhsggssssggshkV',
    'VkhsgegssgegshkV',
    'VkhsssssssssshkV',
    'VVkshhhhhhhhskVV',
    'VVkHhhhhhhhhHkVV',
    'VVVkHhhhhhhHkVVV',
    'VVkvvwwrrwwvvkVV',
    'VkvvvwwrrwwvvvkV',
    'VkvvvvwwwwvvvvkV',
    'VkvvvvvvvvvvvvkV',
    'VVVVVVVVVVVVVVVV',
  ],
  PALETA_SEAMUS,
)

export const SPRITES_NPCS: Readonly<Record<NpcId2D, Sprite16>> = {
  ciaran: SPRITE_CIARAN,
  aoife: SPRITE_AOIFE,
  niamh: SPRITE_NIAMH,
  maeve: SPRITE_MAEVE,
  eoin: SPRITE_EOIN,
  seamus: SPRITE_SEAMUS,
}

export const RETRATOS_NPCS: Readonly<Record<NpcId2D, Sprite16>> = {
  ciaran: RETRATO_CIARAN,
  aoife: RETRATO_AOIFE,
  niamh: RETRATO_NIAMH,
  maeve: RETRATO_MAEVE,
  eoin: RETRATO_EOIN,
  seamus: RETRATO_SEAMUS,
}

// ---------- CONSULTA E RENDERIZAÇÃO CANVAS 2D ----------

export function obterSpriteTile(tileId: TileId, frameAnimacao = 0): Sprite16 {
  const frames = TILES_ANIMADOS[tileId]
  if (frames) {
    const indice = Math.abs(Math.floor(frameAnimacao)) % frames.length
    return frames[indice]
  }
  return TILES_SPRITES[tileId]
}

export function obterSpriteJogador(direcao: Direcao, frame = 0): Sprite16 {
  const par = SPRITE_JOGADOR[direcao]
  return par[Math.abs(Math.floor(frame)) % par.length]
}

export function obterSpriteNpc(npcId: NpcId2D): Sprite16 {
  return SPRITES_NPCS[npcId]
}

export function obterRetratoNpc(npcId: NpcId2D): Sprite16 {
  return RETRATOS_NPCS[npcId]
}

export function obterSpriteObjeto(id: 'mala-verde'): Sprite16 {
  return OBJETOS_SPRITES[id]
}

/** Gera assinatura canônica de cores por pixel para auditoria de unicidade visual em testes. */
export function assinaturaSprite(sprite: Sprite16): string {
  return sprite.linhas
    .map((linha) =>
      [...linha].map((ch) => (ch === '.' ? '.' : (sprite.paleta[ch] ?? '?'))).join(','),
    )
    .join(';')
}

const cacheCanvas = new Map<string, HTMLCanvasElement>()

function obterCanvasEmCache(sprite: Sprite16): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const existente = cacheCanvas.get(sprite.nome)
  if (existente) return existente

  const canvas = document.createElement('canvas')
  canvas.width = sprite.largura
  canvas.height = sprite.altura
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  for (let y = 0; y < sprite.altura; y++) {
    const linha = sprite.linhas[y]
    for (let x = 0; x < sprite.largura; x++) {
      const ch = linha[x]
      if (ch === '.') continue
      ctx.fillStyle = sprite.paleta[ch]
      ctx.fillRect(x, y, 1, 1)
    }
  }
  cacheCanvas.set(sprite.nome, canvas)
  return canvas
}

/**
 * Desenha um Sprite16 em um contexto Canvas 2D com pixels nítidos (sem borrado).
 * Usa cache offscreen em `HTMLCanvasElement` no navegador e cai para `fillRect` direto fora do DOM.
 */
export function desenharSprite(
  ctx: ContextoDesenho2D,
  sprite: Sprite16,
  x: number,
  y: number,
  escala = 1,
): void {
  const cached = obterCanvasEmCache(sprite)
  if (cached && typeof ctx.drawImage === 'function') {
    if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false
    ctx.drawImage(cached, x, y, sprite.largura * escala, sprite.altura * escala)
    return
  }

  for (let py = 0; py < sprite.altura; py++) {
    const linha = sprite.linhas[py]
    for (let px = 0; px < sprite.largura; px++) {
      const ch = linha[px]
      if (ch === '.') continue
      ctx.fillStyle = sprite.paleta[ch]
      ctx.fillRect(x + px * escala, y + py * escala, escala, escala)
    }
  }
}

export function limparCacheSprites(): void {
  cacheCanvas.clear()
}
