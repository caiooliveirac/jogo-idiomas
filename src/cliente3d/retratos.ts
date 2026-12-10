// Retratos chibi estilizados em SVG vetorial 100% originais para os 6 moradores de Dublin (/jogo/3d/).
// Licença: CC0 1.0 Universal (domínio público) — arte vetorial autoral, sem pixel art e sem IP de terceiros.
// Cada retrato é definido por uma árvore declarativa de primitivas SVG, permitindo tanto serialização pura
// (obterRetratoChibiSvg) quanto montagem segura via DOM/SVG (criarElementoRetratoChibi) sem innerHTML.

import type { NpcId2D } from '../cliente2d/ponte2d.ts'

export const LICENCA_RETRATOS_3D = 'CC0-1.0' as const

export const NPCS_RETRATOS_3D: readonly NpcId2D[] = [
  'ciaran',
  'aoife',
  'niamh',
  'maeve',
  'eoin',
  'seamus',
] as const

export interface MetaRetratoChibi {
  readonly id: NpcId2D
  readonly nome: string
  readonly corDestaque: string
  readonly corFundo: string
  readonly corHalo: string
  readonly descricao: string
}

export const METADADOS_RETRATOS_3D: Readonly<Record<NpcId2D, MetaRetratoChibi>> = {
  ciaran: {
    id: 'ciaran',
    nome: 'Ciarán',
    corDestaque: '#234a84',
    corFundo: '#e6effc',
    corHalo: '#c6dbf7',
    descricao: 'Retrato chibi de Ciarán com quepe ferroviário azul-marinho, distintivo dourado e bigode grisalho',
  },
  aoife: {
    id: 'aoife',
    nome: 'Aoife',
    corDestaque: '#1e7852',
    corFundo: '#e5f6ee',
    corHalo: '#c0ebd7',
    descricao: 'Retrato chibi de Aoife com coque ruivo, blusa clara e avental verde-esmeralda do pub',
  },
  niamh: {
    id: 'niamh',
    nome: 'Niamh',
    corDestaque: '#9b3348',
    corFundo: '#fcebf0',
    corHalo: '#f6d0db',
    descricao: 'Retrato chibi de Niamh com lenço mostarda e cardigã bordô da feira',
  },
  maeve: {
    id: 'maeve',
    nome: 'Maeve',
    corDestaque: '#584487',
    corFundo: '#efeafb',
    corHalo: '#dad0f5',
    descricao: 'Retrato chibi de Maeve com cabelos pretos compridos, óculos redondos e blazer azul-ameixa',
  },
  eoin: {
    id: 'eoin',
    nome: 'Eoin',
    corDestaque: '#8a6834',
    corFundo: '#f8f2e4',
    corHalo: '#ebdcc0',
    descricao: 'Retrato chibi de Eoin com cabelo loiro-acobreado despenteado, capa bege e alça de bolsa',
  },
  seamus: {
    id: 'seamus',
    nome: 'Séamus',
    corDestaque: '#7b4137',
    corFundo: '#f6ebe7',
    corHalo: '#e7cfc7',
    descricao: 'Retrato chibi de Séamus com boina tweed, óculos finos, barba grisalha e gravata-borboleta vinho',
  },
}

interface NoSvg {
  readonly tag: 'svg' | 'g' | 'rect' | 'circle' | 'ellipse' | 'path' | 'polygon' | 'line'
  readonly attrs: Readonly<Record<string, string | number>>
  readonly filhos?: readonly NoSvg[]
}

const SVG_NS = 'http://www.w3.org/2000/svg'

function no(
  tag: NoSvg['tag'],
  attrs: Readonly<Record<string, string | number>>,
  filhos?: readonly NoSvg[],
): NoSvg {
  return filhos ? { tag, attrs, filhos } : { tag, attrs }
}

interface ConfigRostoChibi {
  readonly pele: string
  readonly peleSombra: string
  readonly blush: string
  readonly olho: string
  readonly sobrancelha: string
  readonly sorriso: string
  readonly bocaPath?: string
}

/** Rosto chibi base: cabeça arredondada grande, orelhas delicadas, olhos com brilho duplo e bochechas suaves. */
function criarRostoBase(cfg: ConfigRostoChibi): readonly NoSvg[] {
  return [
    // Pescoço curto
    no('rect', { x: 42, y: 63, width: 12, height: 10, rx: 5, fill: cfg.peleSombra }),
    // Orelhas
    no('circle', { cx: 24, cy: 50, r: 5.2, fill: cfg.pele, stroke: '#2c2930', 'stroke-width': 2 }),
    no('circle', { cx: 72, cy: 50, r: 5.2, fill: cfg.pele, stroke: '#2c2930', 'stroke-width': 2 }),
    // Cabeça chibi arredondada
    no('ellipse', {
      cx: 48,
      cy: 47,
      rx: 23.5,
      ry: 21.5,
      fill: cfg.pele,
      stroke: '#2c2930',
      'stroke-width': 2.2,
    }),
    // Sombra suave no queixo
    no('path', {
      d: 'M 32 61 Q 48 68 64 61',
      fill: 'none',
      stroke: cfg.peleSombra,
      'stroke-width': 2.6,
      'stroke-linecap': 'round',
      opacity: 0.55,
    }),
    // Bochechas rosadas
    no('ellipse', { cx: 34, cy: 54.5, rx: 4.6, ry: 2.6, fill: cfg.blush, opacity: 0.45 }),
    no('ellipse', { cx: 62, cy: 54.5, rx: 4.6, ry: 2.6, fill: cfg.blush, opacity: 0.45 }),
    // Sobrancelhas
    no('path', {
      d: 'M 33.5 41.5 Q 38 39.2 42.5 41.2',
      fill: 'none',
      stroke: cfg.sobrancelha,
      'stroke-width': 2.1,
      'stroke-linecap': 'round',
    }),
    no('path', {
      d: 'M 53.5 41.2 Q 58 39.2 62.5 41.5',
      fill: 'none',
      stroke: cfg.sobrancelha,
      'stroke-width': 2.1,
      'stroke-linecap': 'round',
    }),
    // Olhos chibi expressivos com brilho duplo
    no('ellipse', { cx: 38.5, cy: 48.5, rx: 3.7, ry: 4.4, fill: cfg.olho }),
    no('ellipse', { cx: 57.5, cy: 48.5, rx: 3.7, ry: 4.4, fill: cfg.olho }),
    no('circle', { cx: 37.3, cy: 47, r: 1.4, fill: '#ffffff' }),
    no('circle', { cx: 56.3, cy: 47, r: 1.4, fill: '#ffffff' }),
    no('circle', { cx: 39.7, cy: 50.1, r: 0.75, fill: '#ffffff', opacity: 0.85 }),
    no('circle', { cx: 58.7, cy: 50.1, r: 0.75, fill: '#ffffff', opacity: 0.85 }),
    // Sorriso gentil
    no('path', {
      d: cfg.bocaPath ?? 'M 43.2 57.2 Q 48 61 52.8 57.2',
      fill: 'none',
      stroke: cfg.sorriso,
      'stroke-width': 2.1,
      'stroke-linecap': 'round',
    }),
  ]
}

function montarRetrato(id: NpcId2D, camadasAtras: readonly NoSvg[], rosto: ConfigRostoChibi, camadasFrente: readonly NoSvg[]): NoSvg {
  const meta = METADADOS_RETRATOS_3D[id]
  return no(
    'svg',
    {
      xmlns: SVG_NS,
      viewBox: '0 0 96 96',
      width: 96,
      height: 96,
      role: 'img',
      'aria-label': meta.descricao,
      'data-retrato-npc': id,
    },
    [
      // Fundo suave com halo luminoso estilizado
      no('rect', { x: 0, y: 0, width: 96, height: 96, rx: 22, fill: meta.corFundo }),
      no('circle', { cx: 48, cy: 44, r: 34, fill: meta.corHalo, opacity: 0.7 }),
      no('circle', { cx: 21, cy: 20, r: 6, fill: '#ffffff', opacity: 0.55 }),
      ...camadasAtras,
      ...criarRostoBase(rosto),
      ...camadasFrente,
    ],
  )
}

const ARVORES_RETRATOS: Readonly<Record<NpcId2D, NoSvg>> = {
  // 1. Ciarán — quepe ferroviário azul-marinho com distintivo dourado, bigode grisalho, uniforme azul-marinho
  ciaran: montarRetrato(
    'ciaran',
    [
      // Ombros do uniforme ferroviário
      no('path', {
        d: 'M 18 96 Q 22 72 48 72 Q 74 72 78 96 Z',
        fill: '#233f6b',
        stroke: '#1b2434',
        'stroke-width': 2.2,
      }),
      // Camisa branca e gravata escura
      no('polygon', { points: '40,72 56,72 48,88', fill: '#f7f8fa' }),
      no('polygon', { points: '46,74 50,74 51,88 45,88', fill: '#192944' }),
      // Lapelas e botões dourados
      no('path', { d: 'M 38 73 L 46 86 M 58 73 L 50 86', stroke: '#162540', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      no('circle', { cx: 36, cy: 86, r: 2.3, fill: '#ecc351', stroke: '#9b7722', 'stroke-width': 1 }),
      no('circle', { cx: 60, cy: 86, r: 2.3, fill: '#ecc351', stroke: '#9b7722', 'stroke-width': 1 }),
      // Costeletas grisalhas atrás das orelhas
      no('rect', { x: 24, y: 36, width: 6, height: 15, rx: 3, fill: '#79818e' }),
      no('rect', { x: 66, y: 36, width: 6, height: 15, rx: 3, fill: '#79818e' }),
    ],
    {
      pele: '#f1c6a2',
      peleSombra: '#d7a580',
      blush: '#df8c7e',
      olho: '#1e2633',
      sobrancelha: '#68707d',
      sorriso: '#8b4d3f',
      bocaPath: 'M 44 60 Q 48 62.5 52 60',
    },
    [
      // Bigode grisalho simpático
      no('path', {
        d: 'M 36.5 57.5 Q 42 52.5 48 56 Q 54 52.5 59.5 57.5 Q 54 60.8 48 58.6 Q 42 60.8 36.5 57.5 Z',
        fill: '#8b93a0',
        stroke: '#464d59',
        'stroke-width': 1.5,
      }),
      // Quepe ferroviário (copa azul-marinho + faixa + distintivo dourado + aba)
      no('path', {
        d: 'M 22 31 Q 24 14 48 13 Q 72 14 74 31 Z',
        fill: '#244577',
        stroke: '#162235',
        'stroke-width': 2.2,
      }),
      no('rect', { x: 24, y: 27, width: 48, height: 6.5, rx: 2, fill: '#172844' }),
      no('rect', { x: 25, y: 27.5, width: 46, height: 1.8, fill: '#ecc351' }),
      // Distintivo ferroviário dourado no centro do quepe
      no('circle', { cx: 48, cy: 22.5, r: 4.5, fill: '#f2cb5b', stroke: '#8c6a1b', 'stroke-width': 1.4 }),
      no('circle', { cx: 48, cy: 22.5, r: 1.8, fill: '#244577' }),
      // Aba curva brilhante do quepe
      no('path', {
        d: 'M 21 33.5 Q 48 39.5 75 33.5 Q 72 30 48 31 Q 24 30 21 33.5 Z',
        fill: '#1b2638',
        stroke: '#121822',
        'stroke-width': 1.6,
      }),
    ],
  ),

  // 2. Aoife — coque ruivo, blusa creme e avental verde-esmeralda de pub
  aoife: montarRetrato(
    'aoife',
    [
      // Coque ruivo alto e volume traseiro do cabelo
      no('circle', { cx: 48, cy: 17, r: 10.5, fill: '#c4542d', stroke: '#2c1e18', 'stroke-width': 2.1 }),
      no('path', { d: 'M 41 14 Q 48 10 55 15', fill: 'none', stroke: '#e57e52', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
      no('ellipse', { cx: 48, cy: 40, rx: 27, ry: 22, fill: '#b84b26', stroke: '#2c1e18', 'stroke-width': 2.1 }),
      // Blusa creme por baixo do avental verde
      no('path', {
        d: 'M 19 96 Q 24 72 48 72 Q 72 72 77 96 Z',
        fill: '#f7f1e3',
        stroke: '#2c1e18',
        'stroke-width': 2.2,
      }),
      // Avental verde-esmeralda com alças e peitilho
      no('rect', { x: 33, y: 74, width: 5, height: 22, rx: 2, fill: '#1f7a53' }),
      no('rect', { x: 58, y: 74, width: 5, height: 22, rx: 2, fill: '#1f7a53' }),
      no('path', {
        d: 'M 32 79 L 64 79 L 68 96 L 28 96 Z',
        fill: '#23865c',
        stroke: '#164d36',
        'stroke-width': 2,
      }),
      // Bolso do avental e detalhe dourado
      no('rect', { x: 40, y: 85, width: 16, height: 9, rx: 3, fill: '#1b6b48' }),
      no('circle', { cx: 48, cy: 76.5, r: 2.3, fill: '#ecc250', stroke: '#8c6c1d', 'stroke-width': 1 }),
    ],
    {
      pele: '#f8d2b6',
      peleSombra: '#dfb090',
      blush: '#ec8c84',
      olho: '#1e322a',
      sobrancelha: '#9e3e1e',
      sorriso: '#a94c3e',
      bocaPath: 'M 42.5 56.8 Q 48 61.8 53.5 56.8',
    },
    [
      // Franja ruiva dividida com brilho suave
      no('path', {
        d: 'M 24 44 Q 25 23 48 23 Q 71 23 72 44 Q 63 32 52 34 Q 44 29 36 35 Q 29 36 24 44 Z',
        fill: '#c8562e',
        stroke: '#2c1e18',
        'stroke-width': 2,
      }),
      no('path', {
        d: 'M 33 29 Q 42 26 51 28',
        fill: 'none',
        stroke: '#e88255',
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
      }),
      // Sardas discretas
      no('circle', { cx: 33.5, cy: 52.5, r: 0.9, fill: '#c47b59', opacity: 0.65 }),
      no('circle', { cx: 36.2, cy: 53.6, r: 0.8, fill: '#c47b59', opacity: 0.65 }),
      no('circle', { cx: 62.5, cy: 52.5, r: 0.9, fill: '#c47b59', opacity: 0.65 }),
      no('circle', { cx: 59.8, cy: 53.6, r: 0.8, fill: '#c47b59', opacity: 0.65 }),
    ],
  ),

  // 3. Niamh — lenço mostarda e cardigã bordô de feira
  niamh: montarRetrato(
    'niamh',
    [
      // Cabelo castanho ondulado até os ombros
      no('path', {
        d: 'M 20 56 Q 19 24 48 22 Q 77 24 76 56 Q 77 73 67 78 L 29 78 Q 19 73 20 56 Z',
        fill: '#6f4027',
        stroke: '#281814',
        'stroke-width': 2.2,
      }),
      // Cardigã bordô aberto sobre blusa creme
      no('path', {
        d: 'M 17 96 Q 22 72 48 72 Q 74 72 79 96 Z',
        fill: '#972f42',
        stroke: '#2b161b',
        'stroke-width': 2.2,
      }),
      no('rect', { x: 42, y: 74, width: 12, height: 22, fill: '#f6efe2' }),
      no('path', { d: 'M 41 74 L 41 96 M 55 74 L 55 96', stroke: '#6d1e2d', 'stroke-width': 2.2 }),
      no('circle', { cx: 38, cy: 84, r: 1.9, fill: '#e8c48d' }),
      no('circle', { cx: 38, cy: 91, r: 1.9, fill: '#e8c48d' }),
    ],
    {
      pele: '#f1c7a2',
      peleSombra: '#d6a47e',
      blush: '#e3877d',
      olho: '#231d1f',
      sobrancelha: '#5d341f',
      sorriso: '#9b443e',
      bocaPath: 'M 42.5 56.6 Q 48 61.5 53.5 56.6',
    },
    [
      // Franja castanha quente
      no('path', {
        d: 'M 24 45 Q 25 25 48 25 Q 71 25 72 45 Q 64 35 55 34 Q 46 31 36 35 Q 29 37 24 45 Z',
        fill: '#7c482c',
        stroke: '#281814',
        'stroke-width': 2,
      }),
      // Lenço/faixa mostarda na cabeça e lenço mostarda amarrado no pescoço
      no('path', {
        d: 'M 24 33 Q 48 20 72 33 Q 71 24 48 19 Q 25 24 24 33 Z',
        fill: '#e2ab38',
        stroke: '#8a6014',
        'stroke-width': 1.8,
      }),
      no('path', {
        d: 'M 31 69 Q 48 77 65 69 Q 66 78 48 80 Q 30 78 31 69 Z',
        fill: '#e2ab38',
        stroke: '#8a6014',
        'stroke-width': 1.8,
      }),
      // Pontinha do lenço mostarda
      no('path', {
        d: 'M 53 76 L 62 87 L 52 89 L 47 78 Z',
        fill: '#d19828',
        stroke: '#8a6014',
        'stroke-width': 1.6,
      }),
    ],
  ),

  // 4. Maeve — cabelo preto-azulado comprido, óculos redondos, blazer azul-ameixa e cachecol ameixa
  maeve: montarRetrato(
    'maeve',
    [
      // Cabelo preto-azulado liso comprido
      no('path', {
        d: 'M 19 52 Q 19 20 48 19 Q 77 20 77 52 L 75 82 L 21 82 Z',
        fill: '#252338',
        stroke: '#151322',
        'stroke-width': 2.2,
      }),
      // Blazer Trinity azul-ameixa com suéter creme
      no('path', {
        d: 'M 18 96 Q 23 73 48 73 Q 73 73 78 96 Z',
        fill: '#3c4f7e',
        stroke: '#1d253d',
        'stroke-width': 2.2,
      }),
      no('polygon', { points: '40,73 56,73 48,91', fill: '#f3ecdd' }),
      // Cachecol ameixa leve
      no('path', {
        d: 'M 33 70 Q 48 76 63 70 Q 62 77 48 79 Q 34 77 33 70 Z',
        fill: '#6f508d',
        stroke: '#3a274d',
        'stroke-width': 1.7,
      }),
    ],
    {
      pele: '#f5cfb3',
      peleSombra: '#dcb091',
      blush: '#e3969c',
      olho: '#1b1829',
      sobrancelha: '#262338',
      sorriso: '#8f4f55',
    },
    [
      // Franja reta estilizada com reflexo azul-violeta
      no('path', {
        d: 'M 24 44 Q 25 22 48 21 Q 71 22 72 44 L 68 34 L 58 36 L 54 31 L 40 36 L 34 32 L 28 36 Z',
        fill: '#2b2840',
        stroke: '#151322',
        'stroke-width': 2,
      }),
      no('path', {
        d: 'M 34 27 Q 48 24 62 27',
        fill: 'none',
        stroke: '#58527d',
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
      }),
      // Óculos redondos característicos da Maeve
      no('circle', {
        cx: 38.5,
        cy: 48.5,
        r: 7.4,
        fill: '#dcd3f0',
        'fill-opacity': 0.28,
        stroke: '#4f3a6b',
        'stroke-width': 2.2,
      }),
      no('circle', {
        cx: 57.5,
        cy: 48.5,
        r: 7.4,
        fill: '#dcd3f0',
        'fill-opacity': 0.28,
        stroke: '#4f3a6b',
        'stroke-width': 2.2,
      }),
      no('line', { x1: 45.9, y1: 48.5, x2: 50.1, y2: 48.5, stroke: '#4f3a6b', 'stroke-width': 2.2 }),
      no('line', { x1: 24.5, y1: 47, x2: 31.2, y2: 48, stroke: '#4f3a6b', 'stroke-width': 1.8 }),
      no('line', { x1: 64.8, y1: 48, x2: 71.5, y2: 47, stroke: '#4f3a6b', 'stroke-width': 1.8 }),
    ],
  ),

  // 5. Eoin — cabelo loiro-acobreado despenteado, capa bege e alça de bolsa carteiro
  eoin: montarRetrato(
    'eoin',
    [
      // Volume traseiro do cabelo loiro-acobreado
      no('ellipse', { cx: 48, cy: 38, rx: 26, ry: 21, fill: '#c88740', stroke: '#2c2015', 'stroke-width': 2.1 }),
      // Capa / trench bege clara com gola levantada
      no('path', {
        d: 'M 17 96 Q 22 72 48 72 Q 74 72 79 96 Z',
        fill: '#d9c59d',
        stroke: '#5a4a31',
        'stroke-width': 2.2,
      }),
      // Camisa azul-claro no centro
      no('polygon', { points: '41,72 55,72 48,89', fill: '#d2e6f5' }),
      // Gola da capa bege
      no('polygon', { points: '34,73 43,73 44,86 32,82', fill: '#c6af82', stroke: '#5a4a31', 'stroke-width': 1.6 }),
      no('polygon', { points: '62,73 53,73 52,86 64,82', fill: '#c6af82', stroke: '#5a4a31', 'stroke-width': 1.6 }),
      // Alça diagonal de bolsa marrom
      no('path', {
        d: 'M 63 74 L 34 96',
        stroke: '#7b4c2a',
        'stroke-width': 5,
        'stroke-linecap': 'round',
      }),
      no('rect', { x: 47, y: 82, width: 6, height: 5, rx: 1.5, fill: '#d9b15c', stroke: '#6c4f1d', 'stroke-width': 1 }),
    ],
    {
      pele: '#f3caa8',
      peleSombra: '#d9aa84',
      blush: '#e39081',
      olho: '#212b38',
      sobrancelha: '#9d6428',
      sorriso: '#8f4d3b',
    },
    [
      // Topete e mechas despenteadas loiro-acobreadas
      no('path', {
        d: 'M 23 44 Q 23 23 39 20 L 44 15 L 49 20 L 58 17 L 60 22 Q 73 25 73 44 Q 65 33 58 35 L 52 29 L 44 36 L 38 30 Q 30 34 23 44 Z',
        fill: '#d49348',
        stroke: '#2c2015',
        'stroke-width': 2,
      }),
      no('path', {
        d: 'M 33 26 Q 46 22 59 27',
        fill: 'none',
        stroke: '#f0bc72',
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
      }),
    ],
  ),

  // 6. Séamus — boina tweed, óculos finos, barba grisalho-prateada, colete marrom e gravata-borboleta vinho
  seamus: montarRetrato(
    'seamus',
    [
      // Cabelos grisalhos laterais
      no('ellipse', { cx: 25, cy: 46, rx: 6, ry: 10, fill: '#d4d9e0', stroke: '#4c525c', 'stroke-width': 1.8 }),
      no('ellipse', { cx: 71, cy: 46, rx: 6, ry: 10, fill: '#d4d9e0', stroke: '#4c525c', 'stroke-width': 1.8 }),
      // Colete de livreiro marrom sobre camisa creme
      no('path', {
        d: 'M 17 96 Q 22 72 48 72 Q 74 72 79 96 Z',
        fill: '#73533d',
        stroke: '#2a1e17',
        'stroke-width': 2.2,
      }),
      no('polygon', { points: '39,72 57,72 48,88', fill: '#f6f0e3' }),
      // Gravata-borboleta vinho
      no('polygon', { points: '41,74 48,77.5 41,81', fill: '#9f2c3c', stroke: '#4c141d', 'stroke-width': 1.3 }),
      no('polygon', { points: '55,74 48,77.5 55,81', fill: '#9f2c3c', stroke: '#4c141d', 'stroke-width': 1.3 }),
      no('circle', { cx: 48, cy: 77.5, r: 2.3, fill: '#7c1f2c' }),
    ],
    {
      pele: '#eec3a2',
      peleSombra: '#d3a27e',
      blush: '#de8e80',
      olho: '#232934',
      sobrancelha: '#9ea5b0',
      sorriso: '#7c4b3f',
      bocaPath: 'M 44 59.5 Q 48 61.8 52 59.5',
    },
    [
      // Barba grisalho-prateada cheia e macia
      no('path', {
        d: 'M 26 52 Q 27 71 48 73 Q 69 71 70 52 Q 64 58 56 57 Q 48 54 40 57 Q 32 58 26 52 Z',
        fill: '#dde1e7',
        stroke: '#545b66',
        'stroke-width': 1.9,
      }),
      // Bigode integrado à barba + sorriso visível
      no('path', {
        d: 'M 38 56.8 Q 48 53 58 56.8',
        fill: 'none',
        stroke: '#9fa6b2',
        'stroke-width': 2.2,
        'stroke-linecap': 'round',
      }),
      no('path', {
        d: 'M 44 60 Q 48 62.2 52 60',
        fill: 'none',
        stroke: '#6e473e',
        'stroke-width': 1.8,
        'stroke-linecap': 'round',
      }),
      // Óculos finos de livreiro
      no('circle', { cx: 38.5, cy: 48.5, r: 6.2, fill: '#ffffff', 'fill-opacity': 0.22, stroke: '#5a6470', 'stroke-width': 1.6 }),
      no('circle', { cx: 57.5, cy: 48.5, r: 6.2, fill: '#ffffff', 'fill-opacity': 0.22, stroke: '#5a6470', 'stroke-width': 1.6 }),
      no('line', { x1: 44.7, y1: 48.5, x2: 51.3, y2: 48.5, stroke: '#5a6470', 'stroke-width': 1.6 }),
      // Boina irlandesa tweed inclinada com botão no topo
      no('path', {
        d: 'M 20 33 Q 20 16 49 15 Q 75 16 76 32 Q 60 28 20 33 Z',
        fill: '#6d5642',
        stroke: '#2b2017',
        'stroke-width': 2.2,
      }),
      no('path', {
        d: 'M 22 33 Q 48 37 74 32',
        fill: 'none',
        stroke: '#4a3829',
        'stroke-width': 2.6,
        'stroke-linecap': 'round',
      }),
      no('circle', { cx: 48, cy: 15.5, r: 2.3, fill: '#4a3829' }),
    ],
  ),
}

function escaparAttr(valor: string | number): string {
  return String(valor)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function serializarNoSvg(noAtual: NoSvg): string {
  const attrs = Object.entries(noAtual.attrs)
    .map(([k, v]) => ` ${k}="${escaparAttr(v)}"`)
    .join('')
  if (!noAtual.filhos || noAtual.filhos.length === 0) {
    return `<${noAtual.tag}${attrs}/>`
  }
  const filhos = noAtual.filhos.map(serializarNoSvg).join('')
  return `<${noAtual.tag}${attrs}>${filhos}</${noAtual.tag}>`
}

function criarNoDomSvg(doc: Document, noAtual: NoSvg): Element {
  const docComNs = doc as Document & { createElementNS?: (ns: string, tag: string) => Element }
  const el = typeof docComNs.createElementNS === 'function'
    ? docComNs.createElementNS(SVG_NS, noAtual.tag)
    : doc.createElement(noAtual.tag)
  for (const [k, v] of Object.entries(noAtual.attrs)) {
    el.setAttribute(k, String(v))
  }
  if (noAtual.filhos) {
    for (const filho of noAtual.filhos) {
      el.appendChild(criarNoDomSvg(doc, filho))
    }
  }
  return el
}

/** Retorna os metadados visuais (cor de destaque, fundo, halo e descrição) do morador. */
export function obterMetaRetratoNpc(npcId: NpcId2D): MetaRetratoChibi {
  return METADADOS_RETRATOS_3D[npcId]
}

/** Retorna a cor de destaque do crachá/moldura do morador no diálogo 3D. */
export function obterCorDestaqueNpc(npcId: NpcId2D): string {
  return METADADOS_RETRATOS_3D[npcId].corDestaque
}

/** Função pura que retorna o SVG vetorial chibi original (CC0) do morador informado. */
export function obterRetratoChibiSvg(npcId: NpcId2D): string {
  return serializarNoSvg(ARVORES_RETRATOS[npcId])
}

/** Constrói o elemento SVG chibi diretamente via DOM/SVG (sem innerHTML) pronto para inserção na UI. */
export function criarElementoRetratoChibi(doc: Document, npcId: NpcId2D): Element {
  return criarNoDomSvg(doc, ARVORES_RETRATOS[npcId])
}
