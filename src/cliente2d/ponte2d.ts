// Ponte do cliente 2D (/jogo/2d/):
// 1) Carrega automaticamente mapa.ts e sprites.ts da parte r2t2 via import.meta.glob quando presentes,
//    com fallback fiel (mesmas 3 salas de Dublin, 6 moradores, mala verde e pixel art 16×16 CC0 autoral)
//    enquanto os PRs paralelos ainda não foram integrados.
// 2) Conecta a sessão da cena "A mala perdida" diretamente ao motor real de conversa (src/core/conversa)
//    e às fichas autorais de Dublin (src/content/conversa/dublin.ts), sem duplicar lógica e sem three.js.

import { FICHAS_DUBLIN, PERCURSO_EN } from '../content/conversa/dublin.ts'
import { curriculoEn } from '../content/curriculo/en.ts'
import { PAUTA_MALA } from '../content/dublin-pauta-mala.ts'
import { caderno, type Caderno, type LinhaCaderno } from '../core/conversa/caderno.ts'
import { sugestoesDosItens } from '../core/conversa/local.ts'
import { registrar } from '../core/conversa/motor.ts'
import {
  normalizarPartida,
  partidaVazia,
  processarTurno,
  relacao,
  type Partida,
} from '../core/conversa/turno.ts'
import type {
  Correcao,
  ErroRegistrado,
  Fala,
  PedidoTurno,
  ResultadoTurno,
} from '../core/conversa/tipos.ts'
import type { EvidenciaNivel } from '../core/curriculo.ts'
import type { Level } from '../core/types.ts'

// ============================================================================
// 1. CONTRATOS DE MAPA E SPRITES (compatíveis 1:1 com src/cliente2d/mapa.ts e sprites.ts)
// ============================================================================

export const TILE_SIZE = 16 as const

export type MapaId = 'exterior' | 'interior-connolly' | 'interior-lantern'

export type Direcao = 'norte' | 'sul' | 'leste' | 'oeste'

export type NpcId2D = 'ciaran' | 'aoife' | 'niamh' | 'maeve' | 'eoin' | 'seamus'

export const NPCS_DUBLIN_2D: readonly NpcId2D[] = [
  'ciaran',
  'aoife',
  'niamh',
  'maeve',
  'eoin',
  'seamus',
] as const

export type TileId =
  | 'calcada'
  | 'rua'
  | 'grama'
  | 'agua'
  | 'muro-cais'
  | 'ponte'
  | 'madeira'
  | 'plataforma'
  | 'trilho'
  | 'tapete'
  | 'porta'
  | 'parede-estacao'
  | 'telhado-estacao'
  | 'parede-pub'
  | 'telhado-pub'
  | 'parede-georgiana'
  | 'telhado-georgiano'
  | 'parede-interior'
  | 'janela'
  | 'arvore'
  | 'banco'
  | 'barraca'
  | 'balcao'
  | 'mesa'
  | 'prateleira'
  | 'painel'
  | 'placa'
  | 'poste'

export interface TileMeta {
  readonly id: TileId
  readonly solido: boolean
  readonly animado?: boolean
  readonly descricao: string
}

export interface Portal2D {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly destinoMapa: MapaId
  readonly destinoX: number
  readonly destinoY: number
  readonly destinoDirecao: Direcao
  readonly rotulo: string
}

export interface NpcNoMapa {
  readonly id: NpcId2D
  readonly mapa: MapaId
  readonly x: number
  readonly y: number
  readonly direcao: Direcao
  readonly rotulo: string
  readonly papel: string
}

export interface ObjetoNoMapa {
  readonly id: 'mala-verde'
  readonly mapa: MapaId
  readonly x: number
  readonly y: number
  readonly sprite: 'mala-verde'
  readonly solido: boolean
  readonly rotulo: string
  readonly descricao: string
}

export interface PlacaNoMapa {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly titulo: string
  readonly texto: string
}

export interface Mapa2D {
  readonly id: MapaId
  readonly nome: string
  readonly subtitulo: string
  readonly externo: boolean
  readonly largura: number
  readonly altura: number
  readonly grade: readonly (readonly TileId[])[]
  readonly portais: readonly Portal2D[]
  readonly npcs: readonly NpcNoMapa[]
  readonly objetos: readonly ObjetoNoMapa[]
  readonly placas: readonly PlacaNoMapa[]
}

export interface SpawnInicial {
  readonly mapa: MapaId
  readonly x: number
  readonly y: number
  readonly direcao: Direcao
}

export type AlvoInterativo =
  | { readonly tipo: 'npc'; readonly npc: NpcNoMapa; readonly atravesDeBalcao: boolean }
  | { readonly tipo: 'objeto'; readonly objeto: ObjetoNoMapa }
  | { readonly tipo: 'placa'; readonly placa: PlacaNoMapa }

export interface ResultadoMovimento {
  readonly moveu: boolean
  readonly mapa: MapaId
  readonly x: number
  readonly y: number
  readonly direcao: Direcao
  readonly portal: Portal2D | null
}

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

export interface ModuloMapa2D {
  readonly TILE_SIZE: 16
  readonly MAPAS_DUBLIN_2D: Readonly<Record<MapaId, Mapa2D>>
  readonly SPAWN_INICIAL: SpawnInicial
  readonly DELTA_DIRECAO: Readonly<Record<Direcao, { readonly dx: number; readonly dy: number }>>
  obterMapa(id: MapaId): Mapa2D
  dentroDosLimites(mapa: Mapa2D | MapaId, x: number, y: number): boolean
  obterTile(mapa: Mapa2D | MapaId, x: number, y: number): TileId | null
  tileEhSolido(tile: TileId): boolean
  obterPortalNoTile(mapa: Mapa2D | MapaId, x: number, y: number): Portal2D | null
  obterNpcNoTile(mapa: Mapa2D | MapaId, x: number, y: number): NpcNoMapa | null
  obterObjetoNoTile(mapa: Mapa2D | MapaId, x: number, y: number): ObjetoNoMapa | null
  obterPlacaNoTile(mapa: Mapa2D | MapaId, x: number, y: number): PlacaNoMapa | null
  ehCaminhavel(mapa: Mapa2D | MapaId, x: number, y: number): boolean
  alvoInterativoAFrente(mapa: Mapa2D | MapaId, x: number, y: number, direcao: Direcao): AlvoInterativo | null
  tentarMover(mapaId: MapaId, x: number, y: number, direcao: Direcao): ResultadoMovimento
  listarTodosNpcs(): readonly NpcNoMapa[]
}

export interface ModuloSprites2D {
  obterSpriteTile(tileId: TileId, frameAnimacao?: number): Sprite16
  obterSpriteJogador(direcao: Direcao, frame?: number): Sprite16
  obterSpriteNpc(npcId: NpcId2D): Sprite16
  obterRetratoNpc(npcId: NpcId2D): Sprite16
  obterSpriteObjeto(id: 'mala-verde'): Sprite16
  desenharSprite(ctx: ContextoDesenho2D, sprite: Sprite16, x: number, y: number, escala?: number): void
}

export const DELTA_DIRECAO: Readonly<Record<Direcao, { readonly dx: number; readonly dy: number }>> = {
  norte: { dx: 0, dy: -1 },
  sul: { dx: 0, dy: 1 },
  leste: { dx: 1, dy: 0 },
  oeste: { dx: -1, dy: 0 },
}

// ============================================================================
// 2. FALLBACK FIEL DE MAPAS E SPRITES CC0 (usado somente quando mapa.ts / sprites.ts ainda não estão na branch)
// ============================================================================

const TILES_SOLIDOS: ReadonlySet<TileId> = new Set([
  'agua',
  'muro-cais',
  'trilho',
  'parede-estacao',
  'telhado-estacao',
  'parede-pub',
  'telhado-pub',
  'parede-georgiana',
  'telhado-georgiano',
  'parede-interior',
  'janela',
  'arvore',
  'banco',
  'barraca',
  'balcao',
  'mesa',
  'prateleira',
  'painel',
  'placa',
  'poste',
])

function decodificarGrade(
  linhas: readonly string[],
  legenda: Readonly<Record<string, TileId>>,
): readonly (readonly TileId[])[] {
  return linhas.map((linha, y) =>
    [...linha].map((ch, x) => {
      const tile = legenda[ch]
      if (!tile) throw new Error(`Símbolo "${ch}" desconhecido em (${x}, ${y})`)
      return tile
    }),
  )
}

const LEGENDA_EXTERIOR: Readonly<Record<string, TileId>> = {
  '.': 'calcada', r: 'rua', G: 'grama', '~': 'agua', '=': 'muro-cais', H: 'ponte',
  R: 'telhado-estacao', E: 'parede-estacao', p: 'telhado-pub', P: 'parede-pub',
  g: 'telhado-georgiano', Q: 'parede-georgiana', W: 'janela', O: 'porta',
  A: 'arvore', B: 'banco', K: 'barraca', S: 'placa', L: 'poste',
}

const LINHAS_EXTERIOR: readonly string[] = [
  'ARRRRRRRAAggggggggggggAA',
  'ARRRRRRRAAGQWWQWWQWWQGAA',
  'AEWEEEWEAGGQQQQQQQQQQGAA',
  'AEWEOWEA.B...L.KKK.L..AA',
  'A..S..L..............S.A',
  'A......................A',
  'ArrrrrrrrrrrrrrrrrrrrrrA',
  'ArrrrrrrrrrrrrrrrrrrrrrA',
  'A.B...L........L....B..A',
  '==========HHH===========',
  '~~~~~~~~~~HHH~~~~~~~~~~~',
  '==========HHH===========',
  'A..L.....S...L......L..A',
  'A.ppppppp......ggggggg.A',
  'A.PWPOPWP..GG..QWQWQWQ.A',
  'A..S......GGBG..S...B..A',
  'A.GG.....GGGGGG.....GG.A',
  'AAAAAAAAAAAAAAAAAAAAAAAA',
]

const LEGENDA_CONNOLLY: Readonly<Record<string, TileId>> = {
  '=': 'trilho', _: 'plataforma', '#': 'parede-interior', '.': 'calcada',
  D: 'painel', C: 'balcao', B: 'banco', S: 'placa', M: 'tapete',
}

const LINHAS_CONNOLLY: readonly string[] = [
  '==============',
  '#________B___#',
  '#____________#',
  '#____________#',
  '#.....S..DD..#',
  '#............#',
  '#.CCC........#',
  '#............#',
  '#..B......B..#',
  '#............#',
  '######M#######',
]

const LEGENDA_LANTERN: Readonly<Record<string, TileId>> = {
  '#': 'parede-interior', W: 'janela', R: 'prateleira', C: 'balcao',
  m: 'madeira', T: 'mesa', B: 'banco', S: 'placa', M: 'tapete',
}

const LINHAS_LANTERN: readonly string[] = [
  '##WW#RRRR#WW##',
  '#RRRRmmmmmmRR#',
  '#mmmmmmmmmmTm#',
  '#mCCCCmmmmmmm#',
  '#mmmmmmmmmmmm#',
  '#mmTmmmmmmmmm#',
  '#mmBmmmmmmTmm#',
  '#mmmmmmmmmBmm#',
  '#mSmmmmmmmmmm#',
  '#mmmmmmmmmmmm#',
  '######M#######',
]

const MAPAS_FALLBACK: Readonly<Record<MapaId, Mapa2D>> = {
  exterior: {
    id: 'exterior',
    nome: 'Dublin · Cais do Liffey',
    subtitulo: "Connolly Station, Moore Street, Ha'penny Bridge e The Liffey Lantern",
    externo: true,
    largura: 24,
    altura: 18,
    grade: decodificarGrade(LINHAS_EXTERIOR, LEGENDA_EXTERIOR),
    portais: [
      { id: 'exterior-para-connolly', x: 4, y: 3, destinoMapa: 'interior-connolly', destinoX: 6, destinoY: 9, destinoDirecao: 'norte', rotulo: 'Entrar em Connolly Station' },
      { id: 'exterior-para-lantern', x: 5, y: 14, destinoMapa: 'interior-lantern', destinoX: 6, destinoY: 9, destinoDirecao: 'norte', rotulo: 'Entrar na The Liffey Lantern' },
    ],
    npcs: [
      { id: 'niamh', mapa: 'exterior', x: 16, y: 4, direcao: 'sul', rotulo: 'Niamh', papel: 'Feirante · Moore Street' },
      { id: 'eoin', mapa: 'exterior', x: 8, y: 8, direcao: 'norte', rotulo: 'Eoin', papel: 'Estudante · Perto do Liffey' },
      { id: 'seamus', mapa: 'exterior', x: 18, y: 15, direcao: 'sul', rotulo: 'Séamus', papel: 'Livreiro · Merrion Square' },
    ],
    objetos: [],
    placas: [
      { id: 'placa-connolly', x: 3, y: 4, titulo: 'Connolly Station', texto: 'Connolly Station · Platform 2 & Lost and Found inside.' },
      { id: 'placa-moore', x: 21, y: 4, titulo: 'Moore Street Market', texto: 'Moore Street Market · Fresh soda bread & stew vegetables.' },
      { id: 'placa-hapenny', x: 9, y: 12, titulo: "Ha'penny Bridge", texto: "Ha'penny Bridge (1816) · River Liffey · South Quay." },
      { id: 'placa-lantern', x: 3, y: 15, titulo: 'The Liffey Lantern', texto: 'The Liffey Lantern · Tea 2.50€ · Irish Stew 8.50€.' },
      { id: 'placa-merrion', x: 16, y: 15, titulo: 'Merrion Bookshop', texto: 'Merrion Bookshop & Tea Room · Guidebooks & Georgian Dublin.' },
    ],
  },
  'interior-connolly': {
    id: 'interior-connolly',
    nome: 'Connolly Station',
    subtitulo: 'Saguão e Plataforma 2 · Achados e Perdidos',
    externo: false,
    largura: 14,
    altura: 11,
    grade: decodificarGrade(LINHAS_CONNOLLY, LEGENDA_CONNOLLY),
    portais: [
      { id: 'connolly-para-exterior', x: 6, y: 10, destinoMapa: 'exterior', destinoX: 4, destinoY: 4, destinoDirecao: 'sul', rotulo: 'Sair para Dublin' },
    ],
    npcs: [
      { id: 'ciaran', mapa: 'interior-connolly', x: 3, y: 5, direcao: 'sul', rotulo: 'Ciarán', papel: 'Balcão · Achados e Perdidos' },
    ],
    objetos: [
      {
        id: 'mala-verde',
        mapa: 'interior-connolly',
        x: 10,
        y: 1,
        sprite: 'mala-verde',
        solido: true,
        rotulo: 'Mala verde',
        descricao: 'Uma mala verde esquecida na plataforma 2, com etiqueta "E. D." do trem das 10:15 de Belfast e um recibo da Moore Street.',
      },
    ],
    placas: [
      { id: 'placa-plataforma-2', x: 6, y: 4, titulo: 'Platform 2', texto: 'Platform 2 ↑ · Information & Lost and Found ←.' },
      { id: 'painel-partidas-esq', x: 9, y: 4, titulo: 'Departures · Timetable', texto: '10:15 Belfast (Arrived · Platform 2) · 11:00 Howth DART (Platform 1).' },
      { id: 'painel-partidas-dir', x: 10, y: 4, titulo: 'Departures · Timetable', texto: '10:15 Belfast (Arrived · Platform 2) · 11:00 Howth DART (Platform 1).' },
    ],
  },
  'interior-lantern': {
    id: 'interior-lantern',
    nome: 'The Liffey Lantern',
    subtitulo: 'Pub-café à beira do Liffey',
    externo: false,
    largura: 14,
    altura: 11,
    grade: decodificarGrade(LINHAS_LANTERN, LEGENDA_LANTERN),
    portais: [
      { id: 'lantern-para-exterior', x: 6, y: 10, destinoMapa: 'exterior', destinoX: 5, destinoY: 15, destinoDirecao: 'sul', rotulo: 'Sair para o cais' },
    ],
    npcs: [
      { id: 'aoife', mapa: 'interior-lantern', x: 3, y: 2, direcao: 'sul', rotulo: 'Aoife', papel: 'Dona · The Liffey Lantern' },
      { id: 'maeve', mapa: 'interior-lantern', x: 10, y: 2, direcao: 'leste', rotulo: 'Maeve', papel: 'Estudante · Trinity College' },
    ],
    objetos: [],
    placas: [
      { id: 'lousa-lantern', x: 2, y: 8, titulo: 'Today at The Liffey Lantern', texto: "Cup of tea (with milk) 2.50€ · Granny's Irish Stew 8.50€ · Live fiddle on Friday!" },
    ],
  },
}

const SPAWN_FALLBACK: SpawnInicial = {
  mapa: 'interior-connolly',
  x: 6,
  y: 7,
  direcao: 'norte',
}

function criarModuloMapaFallback(): ModuloMapa2D {
  const resolver = (mapa: Mapa2D | MapaId): Mapa2D => (typeof mapa === 'string' ? MAPAS_FALLBACK[mapa] : mapa)
  const dentroDosLimites = (mapa: Mapa2D | MapaId, x: number, y: number) => {
    const m = resolver(mapa)
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < m.largura && y < m.altura
  }
  const obterTile = (mapa: Mapa2D | MapaId, x: number, y: number): TileId | null => {
    const m = resolver(mapa)
    return dentroDosLimites(m, x, y) ? (m.grade[y]?.[x] ?? null) : null
  }
  const tileEhSolido = (tile: TileId) => TILES_SOLIDOS.has(tile)
  const obterPortalNoTile = (mapa: Mapa2D | MapaId, x: number, y: number) => resolver(mapa).portais.find(p => p.x === x && p.y === y) ?? null
  const obterNpcNoTile = (mapa: Mapa2D | MapaId, x: number, y: number) => resolver(mapa).npcs.find(n => n.x === x && n.y === y) ?? null
  const obterObjetoNoTile = (mapa: Mapa2D | MapaId, x: number, y: number) => resolver(mapa).objetos.find(o => o.x === x && o.y === y) ?? null
  const obterPlacaNoTile = (mapa: Mapa2D | MapaId, x: number, y: number) => resolver(mapa).placas.find(p => p.x === x && p.y === y) ?? null
  const ehCaminhavel = (mapa: Mapa2D | MapaId, x: number, y: number) => {
    const m = resolver(mapa)
    const tile = obterTile(m, x, y)
    if (!tile || tileEhSolido(tile)) return false
    if (obterNpcNoTile(m, x, y)) return false
    const obj = obterObjetoNoTile(m, x, y)
    if (obj?.solido) return false
    return true
  }
  const alvoInterativoAFrente = (mapa: Mapa2D | MapaId, x: number, y: number, direcao: Direcao): AlvoInterativo | null => {
    const m = resolver(mapa)
    const { dx, dy } = DELTA_DIRECAO[direcao]
    const fx = x + dx
    const fy = y + dy
    if (!dentroDosLimites(m, fx, fy)) return null
    const npcDireto = obterNpcNoTile(m, fx, fy)
    if (npcDireto) return { tipo: 'npc', npc: npcDireto, atravesDeBalcao: false }
    const objeto = obterObjetoNoTile(m, fx, fy)
    if (objeto) return { tipo: 'objeto', objeto }
    if (obterTile(m, fx, fy) === 'balcao') {
      const bx = fx + dx
      const by = fy + dy
      if (dentroDosLimites(m, bx, by)) {
        const npcAtras = obterNpcNoTile(m, bx, by)
        if (npcAtras) return { tipo: 'npc', npc: npcAtras, atravesDeBalcao: true }
      }
    }
    const placa = obterPlacaNoTile(m, fx, fy)
    if (placa) return { tipo: 'placa', placa }
    return null
  }
  const tentarMover = (mapaId: MapaId, x: number, y: number, direcao: Direcao): ResultadoMovimento => {
    const m = MAPAS_FALLBACK[mapaId]
    const { dx, dy } = DELTA_DIRECAO[direcao]
    const nx = x + dx
    const ny = y + dy
    if (!ehCaminhavel(m, nx, ny)) return { moveu: false, mapa: mapaId, x, y, direcao, portal: null }
    const portal = obterPortalNoTile(m, nx, ny)
    if (portal) {
      return { moveu: true, mapa: portal.destinoMapa, x: portal.destinoX, y: portal.destinoY, direcao: portal.destinoDirecao, portal }
    }
    return { moveu: true, mapa: mapaId, x: nx, y: ny, direcao, portal: null }
  }
  return {
    TILE_SIZE,
    MAPAS_DUBLIN_2D: MAPAS_FALLBACK,
    SPAWN_INICIAL: SPAWN_FALLBACK,
    DELTA_DIRECAO,
    obterMapa: id => MAPAS_FALLBACK[id],
    dentroDosLimites,
    obterTile,
    tileEhSolido,
    obterPortalNoTile,
    obterNpcNoTile,
    obterObjetoNoTile,
    obterPlacaNoTile,
    ehCaminhavel,
    alvoInterativoAFrente,
    tentarMover,
    listarTodosNpcs: () => (Object.values(MAPAS_FALLBACK) as readonly Mapa2D[]).flatMap(m => m.npcs),
  }
}

// ---------- Fallback compacto de pixel art 16×16 CC0 (gerado por código, zero dependências) ----------

function grade16(fn: (x: number, y: number) => string): readonly string[] {
  const linhas: string[] = []
  for (let y = 0; y < 16; y++) {
    let row = ''
    for (let x = 0; x < 16; x++) row += fn(x, y)
    linhas.push(row)
  }
  return linhas
}

function spriteTileFallback(tileId: TileId, frame: number): Sprite16 {
  const f = Math.abs(Math.floor(frame)) % 2
  const paletas: Record<TileId, PaletaCores> = {
    calcada: { a: '#c7c1b3', b: '#b7b0a0', c: '#a29b8b' },
    rua: { a: '#535862', b: '#494e58', c: '#d8d2be' },
    grama: { a: '#4f8c4a', b: '#3f783c', c: '#65a659' },
    agua: { a: '#245d7a', b: '#2f7293', c: '#75b7d1' },
    'muro-cais': { a: '#8c887d', b: '#6f6c63', c: '#aba69a' },
    ponte: { a: '#d9d4c7', b: '#a5a095', c: '#485966' },
    madeira: { a: '#8c5a34', b: '#754928', c: '#5c381d' },
    plataforma: { a: '#b9b4a8', b: '#a6a094', c: '#e3c046' },
    trilho: { a: '#3b3733', b: '#6b533e', c: '#9fa7ad' },
    tapete: { a: '#8f2e2b', b: '#c48f3b', c: '#6e211f' },
    porta: { a: '#4a2b18', b: '#29170d', c: '#d9b252' },
    'parede-estacao': { a: '#9e5440', b: '#824231', c: '#c9b8a3' },
    'telhado-estacao': { a: '#3d4c5c', b: '#2f3b47', c: '#52657a' },
    'parede-pub': { a: '#225943', b: '#184231', c: '#d6b458' },
    'telhado-pub': { a: '#2b3834', b: '#1f2926', c: '#40544e' },
    'parede-georgiana': { a: '#a64d3b', b: '#8a3e2f', c: '#d4cab8' },
    'telhado-georgiano': { a: '#464d57', b: '#353a42', c: '#5d6673' },
    'parede-interior': { a: '#ded2bc', b: '#b8a88e', c: '#6e5c47' },
    janela: { a: '#4a3c31', b: '#f2d98a', c: '#fff2bd' },
    arvore: { a: '#4f8c4a', b: '#2f6b36', c: '#69472b' },
    banco: { a: '#c7c1b3', b: '#8a5832', c: '#453a34' },
    barraca: { a: '#c94338', b: '#f2ece1', c: '#7d502e' },
    balcao: { a: '#734828', b: '#946038', c: '#472c18' },
    mesa: { a: '#8c5a34', b: '#a86e42', c: '#59361d' },
    prateleira: { a: '#694225', b: '#c9883e', c: '#386e5c' },
    painel: { a: '#222830', b: '#f0c44d', c: '#6e7680' },
    placa: { a: '#c7c1b3', b: '#365446', c: '#f2ead8' },
    poste: { a: '#c7c1b3', b: '#2d3338', c: '#f5dc78' },
  }
  const linhas = grade16((x, y) => {
    if (tileId === 'agua') {
      const onda = ((x + y * 2 + f * 4) % 8 === 0) && y % 3 === 1
      return onda ? 'c' : (x + y + f) % 4 === 0 ? 'b' : 'a'
    }
    if (tileId === 'plataforma') return y <= 2 ? 'c' : (x + y) % 5 === 0 ? 'b' : 'a'
    if (tileId === 'trilho') return y === 4 || y === 11 ? 'c' : x % 4 === 1 ? 'b' : 'a'
    if (tileId === 'tapete') return x === 0 || x === 15 || y === 0 || y === 15 ? 'c' : x === 2 || x === 13 || y === 2 || y === 13 ? 'b' : 'a'
    if (tileId === 'porta') return x <= 1 || x >= 14 || y <= 1 ? 'b' : (x === 11 && y === 8) ? 'c' : 'a'
    if (tileId === 'janela') return x <= 1 || x >= 14 || y <= 1 || y >= 14 || x === 7 || y === 7 ? 'a' : (x + y) % 3 === 0 ? 'c' : 'b'
    if (tileId === 'balcao') return y <= 2 || y >= 13 ? 'c' : y <= 6 ? 'b' : 'a'
    if (tileId === 'painel') return x === 0 || x === 15 || y === 0 || y === 15 ? 'c' : (y === 4 || y === 8 || y === 11) && x >= 2 && x <= 13 && x % 2 === 0 ? 'b' : 'a'
    if (tileId === 'arvore') {
      const dx = x - 7.5
      const dy = y - 6
      if (dx * dx + dy * dy <= 28) return (x + y) % 3 === 0 ? 'a' : 'b'
      if (y >= 10 && x >= 6 && x <= 9) return 'c'
      return 'a'
    }
    if (tileId === 'banco') return y >= 4 && y <= 11 && x >= 2 && x <= 13 ? (y === 6 || y === 10 ? 'c' : 'b') : 'a'
    if (tileId === 'mesa') return x >= 2 && x <= 13 && y >= 3 && y <= 12 ? (y === 3 || y === 12 ? 'c' : 'b') : 'a'
    if (tileId === 'barraca') return y <= 6 ? (Math.floor(x / 3) % 2 === 0 ? 'a' : 'b') : 'c'
    if (tileId === 'placa') return x >= 3 && x <= 12 && y >= 2 && y <= 10 ? (y === 5 || y === 8 ? 'c' : 'b') : (x >= 7 && x <= 8 && y > 10 ? 'b' : 'a')
    if (tileId === 'poste') return x >= 6 && x <= 9 && y >= 2 && y <= 5 ? 'c' : (x >= 7 && x <= 8 && y > 5 ? 'b' : 'a')
    if (tileId === 'rua') return y === 7 && x % 6 < 3 ? 'c' : (x + y) % 4 === 0 ? 'b' : 'a'
    if (tileId === 'madeira') return y % 4 === 0 ? 'c' : (x + y) % 5 === 0 ? 'b' : 'a'
    if (tileId === 'ponte') return y <= 1 || y >= 14 ? 'c' : x % 4 === 0 ? 'b' : 'a'
    if (tileId.startsWith('parede')) return y % 4 === 0 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0 ? 'b' : 'a'
    if (tileId.startsWith('telhado')) return y % 3 === 0 ? 'c' : y % 3 === 1 ? 'a' : 'b'
    return (x + y) % 4 === 0 ? 'b' : (x === 0 || y === 0 ? 'c' : 'a')
  })
  return { nome: `fallback-tile-${tileId}-${f}`, largura: 16, altura: 16, linhas, paleta: paletas[tileId] }
}

function spritePersonagemFallback(
  nome: string,
  cores: { cabelo: string; pele: string; roupa: string; detalhe: string; calca: string },
  direcao: Direcao,
  frame: number,
): Sprite16 {
  const passo = Math.abs(Math.floor(frame)) % 2
  const paleta: PaletaCores = {
    h: cores.cabelo,
    s: cores.pele,
    r: cores.roupa,
    d: cores.detalhe,
    c: cores.calca,
    k: '#1c1d21',
  }
  const linhas = grade16((x, y) => {
    // Cabeça
    if (y >= 1 && y <= 3 && x >= 5 && x <= 10) return 'h'
    if (y >= 4 && y <= 6 && x >= 5 && x <= 10) {
      if (direcao === 'norte') return 'h'
      if (y === 5 && direcao === 'sul' && (x === 6 || x === 9)) return 'k'
      if (y === 5 && direcao === 'leste' && x === 9) return 'k'
      if (y === 5 && direcao === 'oeste' && x === 6) return 'k'
      return 's'
    }
    // Tronco
    if (y >= 7 && y <= 11 && x >= 4 && x <= 11) {
      if (y === 7 && x >= 6 && x <= 9) return 'd'
      return 'r'
    }
    // Pernas (2 frames)
    if (y >= 12 && y <= 14) {
      const esq = passo === 0 ? x >= 5 && x <= 7 : x >= 4 && x <= 6
      const dir = passo === 0 ? x >= 8 && x <= 10 : x >= 9 && x <= 11
      if (esq || dir) return y === 14 ? 'k' : 'c'
    }
    return '.'
  })
  return { nome, largura: 16, altura: 16, linhas, paleta }
}

function spriteRetratoFallback(
  nome: string,
  cores: { fundo: string; cabelo: string; pele: string; roupa: string; detalhe: string },
): Sprite16 {
  const paleta: PaletaCores = {
    b: cores.fundo,
    h: cores.cabelo,
    s: cores.pele,
    r: cores.roupa,
    d: cores.detalhe,
    k: '#1c1d21',
    w: '#ffffff',
  }
  const linhas = grade16((x, y) => {
    if (y === 0 || y === 15 || x === 0 || x === 15) return 'k'
    if (y >= 2 && y <= 4 && x >= 4 && x <= 11) return 'h'
    if (y >= 5 && y <= 10 && x >= 4 && x <= 11) {
      if (y === 7 && (x === 6 || x === 9)) return 'k'
      if (y === 9 && x >= 7 && x <= 8) return 'd'
      return 's'
    }
    if (y >= 11 && y <= 14 && x >= 3 && x <= 12) {
      if (y === 11 && x >= 6 && x <= 9) return 'w'
      return 'r'
    }
    return 'b'
  })
  return { nome, largura: 16, altura: 16, linhas, paleta }
}

const CORES_NPCS_FALLBACK: Readonly<Record<NpcId2D, { fundo: string; cabelo: string; pele: string; roupa: string; detalhe: string; calca: string }>> = {
  ciaran: { fundo: '#334d5c', cabelo: '#6b7280', pele: '#f2c9a0', roupa: '#1f3b5c', detalhe: '#e0b84c', calca: '#222933' },
  aoife: { fundo: '#2f5945', cabelo: '#9e3b24', pele: '#f7d5b5', roupa: '#2c6e49', detalhe: '#f5ead6', calca: '#3b302a' },
  niamh: { fundo: '#694732', cabelo: '#4a2e1d', pele: '#f0c49b', roupa: '#b0413e', detalhe: '#f0d8a8', calca: '#363b47' },
  maeve: { fundo: '#3b4f6b', cabelo: '#2b2420', pele: '#f5cfa8', roupa: '#496387', detalhe: '#c74c3e', calca: '#2c3240' },
  eoin: { fundo: '#4c5941', cabelo: '#5e4028', pele: '#f2cba2', roupa: '#5c6e46', detalhe: '#d9c598', calca: '#33302c' },
  seamus: { fundo: '#523b31', cabelo: '#c7ccd1', pele: '#efc29c', roupa: '#6b4932', detalhe: '#c99c4a', calca: '#2f2925' },
}

function criarModuloSpritesFallback(): ModuloSprites2D {
  const cache = new Map<string, Sprite16>()
  const cacheCanvas = new Map<string, HTMLCanvasElement>()

  const cached = (chave: string, build: () => Sprite16): Sprite16 => {
    const hit = cache.get(chave)
    if (hit) return hit
    const sp = build()
    cache.set(chave, sp)
    return sp
  }

  const malaVerde: Sprite16 = {
    nome: 'fallback-mala-verde',
    largura: 16,
    altura: 16,
    paleta: { g: '#2d7a4f', d: '#1d5435', l: '#4ca670', h: '#5c3c24', t: '#f2e6c2', k: '#1c1d21' },
    linhas: grade16((x, y) => {
      if (y >= 3 && y <= 4 && x >= 6 && x <= 9) return 'h'
      if (y >= 5 && y <= 13 && x >= 2 && x <= 13) {
        if (y === 5 || y === 13 || x === 2 || x === 13) return 'k'
        if (x === 5 || x === 10) return 'd'
        if (x >= 10 && x <= 12 && y >= 7 && y <= 9) return 't'
        return y <= 7 ? 'l' : 'g'
      }
      return '.'
    }),
  }

  const obterCanvas = (sprite: Sprite16): HTMLCanvasElement | null => {
    if (typeof document === 'undefined') return null
    const hit = cacheCanvas.get(sprite.nome)
    if (hit) return hit
    const canvas = document.createElement('canvas')
    canvas.width = sprite.largura
    canvas.height = sprite.altura
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    for (let y = 0; y < sprite.altura; y++) {
      const row = sprite.linhas[y]
      for (let x = 0; x < sprite.largura; x++) {
        const ch = row[x]
        if (ch === '.') continue
        ctx.fillStyle = sprite.paleta[ch]
        ctx.fillRect(x, y, 1, 1)
      }
    }
    cacheCanvas.set(sprite.nome, canvas)
    return canvas
  }

  return {
    obterSpriteTile: (tileId, frameAnimacao = 0) =>
      cached(`tile:${tileId}:${Math.abs(Math.floor(frameAnimacao)) % 2}`, () => spriteTileFallback(tileId, frameAnimacao)),
    obterSpriteJogador: (direcao, frame = 0) =>
      cached(`jog:${direcao}:${Math.abs(Math.floor(frame)) % 2}`, () =>
        spritePersonagemFallback(
          `fallback-jog-${direcao}-${frame}`,
          { cabelo: '#36261d', pele: '#f2c8a0', roupa: '#d15a38', detalhe: '#f5ead6', calca: '#2e4663' },
          direcao,
          frame,
        ),
      ),
    obterSpriteNpc: npcId =>
      cached(`npc:${npcId}`, () =>
        spritePersonagemFallback(`fallback-npc-${npcId}`, CORES_NPCS_FALLBACK[npcId], 'sul', 0),
      ),
    obterRetratoNpc: npcId =>
      cached(`ret:${npcId}`, () =>
        spriteRetratoFallback(`fallback-ret-${npcId}`, CORES_NPCS_FALLBACK[npcId]),
      ),
    obterSpriteObjeto: () => malaVerde,
    desenharSprite: (ctx, sprite, x, y, escala = 1) => {
      const off = obterCanvas(sprite)
      if (off && typeof ctx.drawImage === 'function') {
        if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false
        ctx.drawImage(off, x, y, sprite.largura * escala, sprite.altura * escala)
        return
      }
      for (let py = 0; py < sprite.altura; py++) {
        const row = sprite.linhas[py]
        for (let px = 0; px < sprite.largura; px++) {
          const ch = row[px]
          if (ch === '.') continue
          ctx.fillStyle = sprite.paleta[ch]
          ctx.fillRect(x + px * escala, y + py * escala, escala, escala)
        }
      }
    },
  }
}

// Carregamento automático dos módulos de r2t2 (mapa.ts e sprites.ts) via Vite glob quando integrados.
const modulosMapaGlob = import.meta.glob<Partial<ModuloMapa2D>>('./mapa.ts', { eager: true })
const modulosSpritesGlob = import.meta.glob<Partial<ModuloSprites2D>>('./sprites.ts', { eager: true })

function validarModuloMapa(raw: Partial<ModuloMapa2D> | undefined): ModuloMapa2D | null {
  if (
    raw
    && raw.MAPAS_DUBLIN_2D
    && raw.SPAWN_INICIAL
    && typeof raw.obterMapa === 'function'
    && typeof raw.ehCaminhavel === 'function'
    && typeof raw.alvoInterativoAFrente === 'function'
    && typeof raw.tentarMover === 'function'
  ) {
    return raw as ModuloMapa2D
  }
  return null
}

function validarModuloSprites(raw: Partial<ModuloSprites2D> | undefined): ModuloSprites2D | null {
  if (
    raw
    && typeof raw.obterSpriteTile === 'function'
    && typeof raw.obterSpriteJogador === 'function'
    && typeof raw.obterSpriteNpc === 'function'
    && typeof raw.obterRetratoNpc === 'function'
    && typeof raw.obterSpriteObjeto === 'function'
    && typeof raw.desenharSprite === 'function'
  ) {
    return raw as ModuloSprites2D
  }
  return null
}

export const MAPA_2D: ModuloMapa2D = validarModuloMapa(modulosMapaGlob['./mapa.ts']) ?? criarModuloMapaFallback()
export const SPRITES_2D: ModuloSprites2D = validarModuloSprites(modulosSpritesGlob['./sprites.ts']) ?? criarModuloSpritesFallback()

// ============================================================================
// 3. SESSÃO DA CENA "A MALA PERDIDA", CONVERSA PELO MOTOR REAL E CADERNO
// ============================================================================

export type EstadoMala2D = 'inicio' | 'investigando' | 'encontrada' | 'resolvida'

export type DesfechoMala2D = 'devolvida_eoin' | 'registrada_ciaran' | null

export type ModoConversa2D = 'online' | 'local'

export interface NotaPedagogica2D {
  readonly tipo: 'ensino' | 'reformulacao' | 'correcao'
  readonly titulo: string
  readonly orig: string
  readonly pt: string
  readonly detalhe: string
}

export interface MensagemDialogo2D {
  readonly quem: 'jogador' | 'npc'
  readonly falas: readonly Fala[]
  readonly notas?: readonly NotaPedagogica2D[]
  readonly origem?: 'api' | 'local'
  readonly t: number
}

export interface TurnoConversa2D {
  readonly npcId: NpcId2D
  readonly npcNome: string
  readonly npcPapel: string
  readonly falas: readonly Fala[]
  readonly sugestoes: readonly Fala[]
  readonly notas: readonly NotaPedagogica2D[]
  readonly origem: 'api' | 'local'
  readonly custoUsd: number
  readonly resolveuMalaAgora: boolean
  readonly estadoMala: EstadoMala2D
  readonly resultado: ResultadoTurno
}

export interface InfoMala2D {
  readonly titulo: string
  readonly resumo: string
  readonly pistas: readonly string[]
  readonly vocabulos: readonly { readonly orig: string; readonly pt: string }[]
  readonly estadoMala: EstadoMala2D
}

export interface ItemVocabularioCaderno2D {
  readonly id: string
  readonly termo: string
  readonly pt: string
  readonly nivel: EvidenciaNivel | 'pauta'
  readonly nivelRotulo: string
  readonly contexto: string
  readonly daCenaMala: boolean
}

export interface DicaCaderno2D {
  readonly frase: string
  readonly nota: string
}

export interface ErroCaderno2D {
  readonly disse: string
  readonly natural: string
  readonly pt: string
  readonly porque: string
  readonly tipo: string
}

export interface ResumoCaderno2D {
  readonly estadoMala: EstadoMala2D
  readonly desfechoMala: DesfechoMala2D
  readonly resumoCena: string
  readonly modo: ModoConversa2D
  readonly turnosTotais: number
  readonly custoUsdTotal: number
  readonly totalAprendidas: number
  readonly vocabulario: readonly ItemVocabularioCaderno2D[]
  readonly dicas: readonly DicaCaderno2D[]
  readonly erros: readonly ErroCaderno2D[]
  readonly cadernoBruto: Caderno
}

export interface EstadoSessao2D {
  readonly nivel: Level
  readonly modo: ModoConversa2D
  readonly estadoMala: EstadoMala2D
  readonly desfechoMala: DesfechoMala2D
  readonly turnosTotais: number
  readonly custoUsdTotal: number
  readonly totalPalavrasAprendidas: number
  readonly npcsConversados: readonly NpcId2D[]
}

export interface ArmazenamentoTexto {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem?(key: string): void
}

export interface OpcoesSessao2D {
  readonly apiBase?: string
  readonly fetchImpl?: typeof fetch
  readonly storage?: ArmazenamentoTexto
  readonly agora?: () => number
  readonly forcarLocal?: boolean
  readonly nivelInicial?: Level
}

export interface Sessao2D {
  obterEstado(): EstadoSessao2D
  obterObjetivo(): string
  definirNivel(nivel: Level): void
  inspecionarMala(): InfoMala2D
  obterHistorico(npcId: NpcId2D): readonly MensagemDialogo2D[]
  obterSugestoes(npcId: NpcId2D): readonly Fala[]
  abrirConversa(npcId: NpcId2D): Promise<TurnoConversa2D>
  enviarFala(npcId: NpcId2D, texto: string, opcoes?: { deSugestao?: boolean }): Promise<TurnoConversa2D>
  gerarCaderno(): ResumoCaderno2D
  reiniciarCena(): void
  assinar(listener: () => void): () => void
}

const CHAVE_STORAGE_2D = 'jogo-idiomas-2d-dublin-v1'
const ITENS_EN = curriculoEn.itens
const ITENS_EN_POR_ID = new Map(ITENS_EN.map(i => [i.id, i]))
const PALAVRAS_PAUTA_SET = new Set<string>(PAUTA_MALA.palavras)

const ROTULO_NIVEL_EVIDENCIA: Record<EvidenciaNivel | 'pauta', string> = {
  pauta: 'da cena',
  visto: 'visto',
  entendido: 'entendido',
  recuperado: 'recuperado',
  reutilizado: 'reutilizado',
}

const PAPEL_POR_NPC: Readonly<Record<NpcId2D, string>> = {
  ciaran: 'Balcão · Connolly Station',
  aoife: 'Dona · The Liffey Lantern',
  niamh: 'Feirante · Moore Street Market',
  maeve: 'Estudante · Trinity College',
  eoin: 'Estudante · Dono da mala',
  seamus: 'Livreiro · Merrion Bookshop',
}

const ASSUNTOS_POR_NPC: Readonly<Record<NpcId2D, readonly string[]>> = {
  ciaran: ['en.can.localizar', 'en.can.descrever-objeto', 'en.can.pedir-ajuda'],
  eoin: ['en.can.descrever-objeto', 'en.can.contar-passado', 'en.can.agradecer'],
  niamh: ['en.can.pedir-comida', 'en.can.perguntar-preco', 'en.can.cumprimentar'],
  aoife: ['en.can.pedir-comida', 'en.can.apresentar-se', 'en.can.cumprimentar'],
  maeve: ['en.can.localizar', 'en.can.apresentar-se', 'en.can.contar-passado'],
  seamus: ['en.can.pedir-informacao', 'en.can.cumprimentar', 'en.can.agradecer'],
}

function normalizarTexto(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/\s+/g, ' ').trim()
}

/** Detecta se a fala do jogador entrega/registra detalhes da mala verde para Eoin ou Ciarán. */
function detectarResolucaoMala(
  npcId: NpcId2D,
  texto: string,
  estadoAtual: EstadoMala2D,
): DesfechoMala2D {
  if (estadoAtual === 'resolvida') return null
  const t = normalizarTexto(texto)
  const citaMala = /\b(green|bag|suitcase|luggage|mala)\b/.test(t)
  const citaDetalhe = /\b(e\.?\s*d\.?|tag|belfast|10:?15|platform\s*(2|two)|receipt|moore|owner|lost\s*(and|&)\s*found|found|return|yours|your)\b/.test(t)
  if (npcId === 'eoin' && (citaMala || (estadoAtual === 'encontrada' && citaDetalhe))) {
    return 'devolvida_eoin'
  }
  if (npcId === 'ciaran' && estadoAtual === 'encontrada' && (citaMala || citaDetalhe)) {
    return 'registrada_ciaran'
  }
  return null
}

/** Gera nota pedagógica local determinística quando o jogador comete erro típico do passado da pauta ou para enriquecer o modo local. */
function diagnosticarEnsinoLocal(
  npcId: NpcId2D,
  entrada: string,
  estadoMala: EstadoMala2D,
  resultado: ResultadoTurno,
): { notas: NotaPedagogica2D[]; erroExtra: Correcao | null } {
  const notas: NotaPedagogica2D[] = []
  let erroExtra: Correcao | null = null

  for (const c of resultado.resposta.correcao ?? []) {
    notas.push({
      tipo: 'correcao',
      titulo: 'Correção gentil',
      orig: c.natural.orig,
      pt: c.natural.pt,
      detalhe: c.porque,
    })
  }
  for (const r of resultado.resposta.reformulacao ?? []) {
    notas.push({
      tipo: 'reformulacao',
      titulo: 'Outra forma de dizer',
      orig: r.orig,
      pt: r.pt,
      detalhe: 'Forma mais natural no inglês de Dublin.',
    })
  }
  for (const e of resultado.resposta.ensino ?? []) {
    notas.push({
      tipo: 'ensino',
      titulo: 'Outra forma de dizer',
      orig: e.orig,
      pt: e.pt,
      detalhe: e.nota,
    })
  }

  // Se o modelo online já respondeu, preserva integralmente suas notas sem sobrescrever.
  if (resultado.metricas.origem === 'api') {
    return { notas: notas.slice(0, 3), erroExtra: null }
  }

  const t = normalizarTexto(entrada)
  if (t) {
    if (/\bi\s+find\s+(a|the)\s+(green\s+)?(bag|suitcase)\b/.test(t)) {
      erroExtra = {
        disse: entrada.trim(),
        natural: { orig: 'I found a green bag on platform two.', rom: '', pt: 'Encontrei uma mala verde na plataforma dois.' },
        porque: PAUTA_MALA.tentativa.regra,
        tipo: 'gramatica',
      }
      notas.unshift({
        tipo: 'correcao',
        titulo: 'Nota gramatical (Passado)',
        orig: erroExtra.natural.orig,
        pt: erroExtra.natural.pt,
        detalhe: erroExtra.porque,
      })
    } else if (/\bi\s+leave\s+(a|the|my)\s+(green\s+)?(bag|suitcase)\b/.test(t)) {
      erroExtra = {
        disse: entrada.trim(),
        natural: { orig: 'Someone left a green suitcase on platform two.', rom: '', pt: 'Alguém deixou uma mala verde na plataforma dois.' },
        porque: PAUTA_MALA.tentativa.regra,
        tipo: 'gramatica',
      }
      notas.unshift({
        tipo: 'correcao',
        titulo: 'Nota gramatical (Passado)',
        orig: erroExtra.natural.orig,
        pt: erroExtra.natural.pt,
        detalhe: erroExtra.porque,
      })
    }
  }

  // Em modo local, oferece uma dica útil de registro/expressão contextual (sem excesso).
  if (notas.length === 0) {
    if (npcId === 'ciaran' || npcId === 'eoin') {
      const idx = estadoMala === 'resolvida' ? 2 : estadoMala === 'encontrada' ? 1 : 0
      const reg = PAUTA_MALA.registros[idx] ?? PAUTA_MALA.registros[0]
      notas.push({
        tipo: 'ensino',
        titulo: 'Outra forma de dizer',
        orig: reg.frase,
        pt: idx === 0
          ? 'Posso ajudar com a mala?'
          : idx === 1
            ? 'Eu poderia ajudar a encontrar o dono?'
            : 'Sem problema, posso dar uma mão com a mala.',
        detalhe: reg.quando,
      })
    } else {
      const ficha = FICHAS_DUBLIN[npcId]
      const obj = ficha?.objetos?.[0]
      if (obj) {
        notas.push({
          tipo: 'ensino',
          titulo: 'Vocabulário do local',
          orig: obj.orig,
          pt: obj.pt,
          detalhe: obj.nota,
        })
      }
    }
  }

  return { notas: notas.slice(0, 3), erroExtra }
}

/** Sugestões de resposta rápidas (2–3 chips clicáveis) alinhadas à cena da mala e ao morador. */
function montarSugestoes2D(
  npcId: NpcId2D,
  estadoMala: EstadoMala2D,
  doMotor: readonly Fala[],
): Fala[] {
  const lista: Fala[] = []
  const vistos = new Set<string>()
  const add = (f: Fala) => {
    const k = normalizarTexto(f.orig)
    if (!k || vistos.has(k) || lista.length >= 3) return
    vistos.add(k)
    lista.push(f)
  }

  if (npcId === 'ciaran') {
    if (estadoMala === 'inicio' || estadoMala === 'investigando') {
      add({ orig: 'Can I help with the green bag on platform two?', rom: '', pt: 'Posso ajudar com a mala verde na plataforma dois?' })
      add({ orig: 'Which platform is the train from Belfast?', rom: '', pt: 'Em qual plataforma chegou o trem de Belfast?' })
      add({ orig: 'Is there a lost and found here?', rom: '', pt: 'Há achados e perdidos aqui?' })
    } else if (estadoMala === 'encontrada') {
      add({ orig: 'I found a green suitcase with luggage tag E. D.', rom: '', pt: 'Encontrei uma mala verde com etiqueta E. D.' })
      add({ orig: 'Could I register the green bag at lost and found?', rom: '', pt: 'Posso registrar a mala verde nos achados e perdidos?' })
      add({ orig: 'Could I help you find the owner?', rom: '', pt: 'Eu poderia ajudar a encontrar o dono?' })
    } else {
      add({ orig: 'Which platform does the train to Howth leave from?', rom: '', pt: 'De qual plataforma sai o trem para Howth?' })
      add({ orig: 'What time is the next DART train?', rom: '', pt: 'A que horas sai o próximo trem DART?' })
      add({ orig: 'Thanks a million! Mind your own bag too.', rom: '', pt: 'Muito obrigado! Cuide da sua bolsa também.' })
    }
  } else if (npcId === 'eoin') {
    if (estadoMala === 'resolvida') {
      add({ orig: 'How are your history classes at Trinity?', rom: '', pt: 'Como estão suas aulas de história no Trinity?' })
      add({ orig: 'What do you like about Dublin?', rom: '', pt: 'Do que você gosta em Dublin?' })
      add({ orig: 'No bother! Glad you got your suitcase back.', rom: '', pt: 'Sem problema! Que bom que recuperou sua mala.' })
    } else if (estadoMala === 'encontrada') {
      add({ orig: 'I found a green suitcase on platform two with tag E. D.', rom: '', pt: 'Encontrei uma mala verde na plataforma dois com etiqueta E. D.' })
      add({ orig: 'Was your train the 10:15 from Belfast?', rom: '', pt: 'Seu trem era o das 10:15 de Belfast?' })
      add({ orig: 'Is this your green bag? There is a Moore Street receipt.', rom: '', pt: 'Esta mala verde é sua? Há um recibo da Moore Street.' })
    } else {
      add({ orig: 'Did you lose a green suitcase at Connolly Station?', rom: '', pt: 'Você perdeu uma mala verde em Connolly Station?' })
      add({ orig: 'What does your bag look like?', rom: '', pt: 'Como é a sua mala?' })
      add({ orig: 'Hello! Can I help you?', rom: '', pt: 'Olá! Posso ajudar?' })
    }
  } else if (npcId === 'niamh') {
    add({ orig: 'Do you know E. D. from a Moore Street receipt?', rom: '', pt: 'Você conhece E. D. de um recibo da Moore Street?' })
    add({ orig: 'Could I have a loaf of soda bread, please?', rom: '', pt: 'Poderia me dar um pão de soda, por favor?' })
    add({ orig: 'How much are the vegetables?', rom: '', pt: 'Quanto custam os legumes?' })
  } else if (npcId === 'aoife') {
    add({ orig: 'A cup of tea with milk, please.', rom: '', pt: 'Uma xícara de chá com leite, por favor.' })
    add({ orig: 'Have you seen someone looking for a green suitcase?', rom: '', pt: 'Você viu alguém procurando uma mala verde?' })
    add({ orig: 'Is there live fiddle music on Friday?', rom: '', pt: 'Tem música de violino ao vivo na sexta?' })
  } else if (npcId === 'maeve') {
    add({ orig: 'Do you know Eoin from your history class?', rom: '', pt: 'Você conhece o Eoin da sua aula de história?' })
    add({ orig: 'Which train goes to Howth on the weekend?', rom: '', pt: 'Qual trem vai para Howth no fim de semana?' })
    add({ orig: 'Is the Book of Kells in the Old Library?', rom: '', pt: 'O Livro de Kells fica na Antiga Biblioteca?' })
  } else if (npcId === 'seamus') {
    add({ orig: 'Could I see a pocket guidebook of Dublin?', rom: '', pt: 'Posso ver um guia de bolso de Dublin?' })
    add({ orig: 'Where is Merrion Square from here?', rom: '', pt: 'Onde fica Merrion Square a partir daqui?' })
    add({ orig: 'Thank you very much!', rom: '', pt: 'Muito obrigado!' })
  }

  for (const f of doMotor) add(f)
  if (lista.length < 2) {
    for (const f of sugestoesDosItens(ITENS_EN, [...PAUTA_MALA.itensCaderno])) add(f)
  }
  return lista.slice(0, 3)
}

interface SnapshotSalvo2D {
  v: 1
  nivel: Level
  estadoMala: EstadoMala2D
  desfechoMala: DesfechoMala2D
  custoUsdTotal: number
  turnosTotais: number
  npcsConversados: NpcId2D[]
  partida: Partida
  errosExtras: ErroCaderno2D[]
}

function obterStoragePadrao(): ArmazenamentoTexto | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage
  } catch {
    // Modo privado sem localStorage.
  }
  return null
}

/**
 * Cria a sessão jogável da cena da mala perdida em Dublin (reaproveitando src/core/conversa).
 * Tenta /jogo/api/conversa/turno quando disponível e cai de forma transparente para processarTurno local.
 */
export function criarSessao2d(opcoes: OpcoesSessao2D = {}): Sessao2D {
  const apiBase = (opcoes.apiBase ?? '/jogo/api').replace(/\/+$/, '')
  const fetchFn = opcoes.fetchImpl ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : undefined)
  const storage = opcoes.storage ?? obterStoragePadrao()
  const agoraFn = opcoes.agora ?? (() => Date.now())
  const forcarLocal = opcoes.forcarLocal ?? false

  let nivel: Level = opcoes.nivelInicial ?? 'A1'
  let modo: ModoConversa2D = forcarLocal ? 'local' : 'local'
  let estadoMala: EstadoMala2D = 'inicio'
  let desfechoMala: DesfechoMala2D = null
  let custoUsdTotal = 0
  let turnosTotais = 0
  let npcsConversados = new Set<NpcId2D>()
  let partida: Partida = partidaVazia()
  let errosExtras: ErroCaderno2D[] = []
  let contaId: string | null = null
  let contaTentada = false
  let seqTurno = 0

  const historicoPorNpc = new Map<NpcId2D, MensagemDialogo2D[]>()
  const sugestoesPorNpc = new Map<NpcId2D, Fala[]>()
  const listeners = new Set<() => void>()

  const notificar = () => {
    for (const fn of listeners) fn()
  }

  const salvar = () => {
    if (!storage) return
    const snap: SnapshotSalvo2D = {
      v: 1,
      nivel,
      estadoMala,
      desfechoMala,
      custoUsdTotal,
      turnosTotais,
      npcsConversados: [...npcsConversados],
      partida,
      errosExtras: errosExtras.slice(-20),
    }
    try {
      storage.setItem(CHAVE_STORAGE_2D, JSON.stringify(snap))
    } catch {
      // Cota cheia ou indisponível: segue em memória.
    }
  }

  // Restaura sessão salva, se válida.
  if (storage) {
    try {
      const raw = storage.getItem(CHAVE_STORAGE_2D)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SnapshotSalvo2D>
        if (parsed && parsed.v === 1) {
          if (parsed.nivel === 'A1' || parsed.nivel === 'A2' || parsed.nivel === 'B1') nivel = parsed.nivel
          if (parsed.estadoMala === 'inicio' || parsed.estadoMala === 'investigando' || parsed.estadoMala === 'encontrada' || parsed.estadoMala === 'resolvida') {
            estadoMala = parsed.estadoMala
          }
          if (parsed.desfechoMala === 'devolvida_eoin' || parsed.desfechoMala === 'registrada_ciaran') {
            desfechoMala = parsed.desfechoMala
          }
          if (typeof parsed.custoUsdTotal === 'number' && Number.isFinite(parsed.custoUsdTotal)) custoUsdTotal = parsed.custoUsdTotal
          if (typeof parsed.turnosTotais === 'number' && Number.isFinite(parsed.turnosTotais)) turnosTotais = parsed.turnosTotais
          if (Array.isArray(parsed.npcsConversados)) {
            npcsConversados = new Set(parsed.npcsConversados.filter((x): x is NpcId2D => NPCS_DUBLIN_2D.includes(x as NpcId2D)))
          }
          if (parsed.partida) partida = normalizarPartida(parsed.partida)
          if (Array.isArray(parsed.errosExtras)) errosExtras = parsed.errosExtras.slice(-20)
        }
      }
    } catch {
      // Estado corrompido: recomeça limpo.
    }
  }

  const obterObjetivo = (): string => {
    if (estadoMala === 'inicio') return 'Fale com Ciarán sobre a mala'
    if (estadoMala === 'investigando') return 'Investigue a mala verde na plataforma 2 ou fale com os moradores'
    if (estadoMala === 'encontrada') return 'Devolva a mala ao dono (Eoin) ou registre com Ciarán'
    return 'Mala resolvida! Continue conversando ou abra o Caderno'
  }

  const enredoParaMotor = (): string => {
    if (estadoMala === 'inicio') {
      return 'O viajante acabou de chegar a Connolly Station e ainda não investigou a mala verde na plataforma 2.'
    }
    if (estadoMala === 'investigando') {
      return 'O viajante está investigando a mala verde esquecida na plataforma 2 de Connolly Station.'
    }
    if (estadoMala === 'encontrada') {
      return 'O viajante examinou a mala verde na plataforma 2: etiqueta "E. D.", trem das 10:15 de Belfast e recibo da Moore Street. Ainda precisa devolver ao dono (Eoin) ou registrar nos Achados e Perdidos com Ciarán.'
    }
    if (desfechoMala === 'devolvida_eoin') {
      return 'A mala verde (etiqueta E. D., trem das 10:15 de Belfast) já foi devolvida ao dono Eoin Duffy. O viajante agora continua conversando livremente por Dublin para praticar inglês.'
    }
    return 'A mala verde (etiqueta E. D., trem das 10:15 de Belfast) já foi registrada nos Achados e Perdidos com Ciarán em Connolly Station. O viajante agora continua conversando livremente por Dublin para praticar inglês.'
  }

  const conectarConta = async (): Promise<string | null> => {
    if (forcarLocal || !fetchFn) return null
    if (contaId) return contaId
    if (contaTentada) return null
    contaTentada = true
    try {
      const resp = await fetchFn(`${apiBase}/conta`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ aparelho: 'dublin-2d' }),
      })
      if (!resp.ok) return null
      const corpo = (await resp.json()) as { conta?: string }
      if (typeof corpo.conta === 'string' && corpo.conta) {
        contaId = corpo.conta
        return contaId
      }
    } catch {
      // Sem servidor disponível: fallback local.
    }
    return null
  }

  const executarTurnoNoMotor = async (ped: PedidoTurno): Promise<ResultadoTurno> => {
    if (!forcarLocal && fetchFn) {
      const idConta = await conectarConta()
      if (idConta) {
        try {
          const resp = await fetchFn(`${apiBase}/conversa/turno`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'content-type': 'application/json',
              'x-jogo-conta': idConta,
            },
            body: JSON.stringify(ped),
          })
          if (resp.ok) {
            const corpo = (await resp.json()) as { ok?: boolean; resultado?: ResultadoTurno }
            if (corpo.resultado) {
              const res = corpo.resultado
              // Espelha evidências e erros na partida local para manter o Caderno sempre atualizado.
              if (res.evidencias.length > 0) registrar(partida.registro, res.evidencias)
              if (res.erros?.novos?.length) {
                partida.registro.erros = [...(partida.registro.erros ?? []), ...res.erros.novos].slice(-60)
              }
              const mem = relacao(partida, 'dublin', ped.npc)
              mem.turnos += 1
              mem.ultimasFalas = res.resposta.fala
              modo = res.metricas.origem === 'api' ? 'online' : 'local'
              return res
            }
          }
        } catch {
          // Falha de rede/servidor: cai de forma limpa para o motor local.
        }
      }
    }

    modo = 'local'
    return processarTurno(partida, ped, {
      fichas: FICHAS_DUBLIN,
      percurso: PERCURSO_EN,
      itens: ITENS_EN,
      agora: agoraFn(),
      modelo: async () => null,
    })
  }

  const totalPalavrasAprendidas = (): number => {
    const c = caderno(partida.registro, ITENS_EN, 'en', PERCURSO_EN)
    return c.itens.length
  }

  const obterEstado = (): EstadoSessao2D => ({
    nivel,
    modo,
    estadoMala,
    desfechoMala,
    turnosTotais,
    custoUsdTotal,
    totalPalavrasAprendidas: totalPalavrasAprendidas(),
    npcsConversados: [...npcsConversados],
  })

  const registrarErroExtra = (erro: Correcao, npcId: NpcId2D) => {
    const chave = normalizarTexto(erro.natural.orig)
    if (!errosExtras.some(e => normalizarTexto(e.natural) === chave && normalizarTexto(e.disse) === normalizarTexto(erro.disse))) {
      errosExtras.push({
        disse: erro.disse,
        natural: erro.natural.orig,
        pt: erro.natural.pt,
        porque: erro.porque,
        tipo: erro.tipo,
      })
    }
    const listaReg: ErroRegistrado[] = partida.registro.erros ?? []
    if (!listaReg.some(e => e.chave === chave)) {
      listaReg.push({
        id: `err2d-${Date.now()}-${listaReg.length}`,
        chave,
        lang: 'en',
        natural: erro.natural,
        disse: [erro.disse],
        porque: erro.porque,
        tipo: erro.tipo,
        itens: ['en.gram.past-simple'],
        npc: npcId,
        vezes: 1,
        acertos: 0,
        t: agoraFn(),
        proxima: agoraFn() + 86_400_000,
        intervalo: 1,
      })
      partida.registro.erros = listaReg
    }
  }

  const rodarTurno = async (
    npcId: NpcId2D,
    entrada: string,
    deSugestao = false,
  ): Promise<TurnoConversa2D> => {
    const ficha = FICHAS_DUBLIN[npcId]
    if (!ficha) throw new Error(`Morador desconhecido em Dublin 2D: ${npcId}`)

    const textoLimpo = entrada.trim()
    const agora = agoraFn()
    seqTurno += 1

    if (estadoMala === 'inicio' && npcId === 'ciaran') {
      estadoMala = 'investigando'
    }

    let resolveuMalaAgora = false
    if (textoLimpo) {
      const desfecho = detectarResolucaoMala(npcId, textoLimpo, estadoMala)
      if (desfecho) {
        estadoMala = 'resolvida'
        desfechoMala = desfecho
        resolveuMalaAgora = true
      }
    }

    const sugestoesAtuais = sugestoesPorNpc.get(npcId) ?? []
    const ped: PedidoTurno = {
      turno: `2d-${npcId}-${agora}-${seqTurno}`,
      cidade: 'dublin',
      npc: npcId,
      entrada: textoLimpo,
      nivel,
      hora: 11,
      tJogo: agora,
      dinheiro: 2000,
      missao: obterObjetivo(),
      revisar: [],
      camadas: { rom: false, pt: true },
      sugestoesMostradas: deSugestao ? [...sugestoesAtuais] : [],
      enredo: enredoParaMotor(),
      assuntos: [...(ASSUNTOS_POR_NPC[npcId] ?? [])],
    }

    const res = await executarTurnoNoMotor(ped)
    npcsConversados.add(npcId)
    turnosTotais += 1
    custoUsdTotal += res.metricas.custoUsd ?? 0

    let falas: Fala[] = [...res.resposta.fala]
    // Se resolveu a mala agora no modo local, acrescenta confirmação natural no tom do morador e convite para seguir conversando.
    if (resolveuMalaAgora && res.metricas.origem === 'local') {
      if (desfechoMala === 'devolvida_eoin') {
        falas = [
          { orig: 'Thanks a million! That is my green suitcase from the 10:15 Belfast train!', rom: '', pt: 'Muito obrigado! Essa é a minha mala verde do trem das 10:15 de Belfast!' },
          { orig: 'My luggage tag E. D. and the Moore Street receipt are right there. Fancy a chat about Dublin?', rom: '', pt: 'Minha etiqueta E. D. e o recibo da Moore Street estão bem aí. Topa conversar sobre Dublin?' },
        ]
      } else {
        falas = [
          { orig: 'Grand, so. I have logged the green suitcase at Lost and Found with tag E. D.', rom: '', pt: 'Ótimo, então. Registrei a mala verde nos Achados e Perdidos com a etiqueta E. D.' },
          { orig: PAUTA_MALA.depois.recapitulacao, rom: '', pt: 'Ótimo. Você sabe descrever uma mala, ler a etiqueta e perguntar pelo dono. Cuide da sua bolsa!' },
        ]
      }
    } else if (estadoMala === 'resolvida' && res.metricas.origem === 'local' && !textoLimpo && npcId === 'ciaran') {
      falas = [
        { orig: 'The green suitcase is all sorted! Where are you off to next — Howth on the DART?', rom: '', pt: 'A mala verde está resolvida! Para onde você vai agora — Howth no DART?' },
      ]
    }

    const { notas, erroExtra } = diagnosticarEnsinoLocal(npcId, textoLimpo, estadoMala, res)
    if (erroExtra) registrarErroExtra(erroExtra, npcId)

    const novasSugestoes = montarSugestoes2D(npcId, estadoMala, res.resposta.sugestoes ?? [])
    sugestoesPorNpc.set(npcId, novasSugestoes)

    const hist = historicoPorNpc.get(npcId) ?? []
    if (textoLimpo) {
      hist.push({ quem: 'jogador', falas: [{ orig: textoLimpo, rom: '', pt: '' }], t: agora })
    }
    hist.push({ quem: 'npc', falas, notas, origem: res.metricas.origem, t: agora })
    historicoPorNpc.set(npcId, hist.slice(-24))

    salvar()
    notificar()

    return {
      npcId,
      npcNome: ficha.nome,
      npcPapel: PAPEL_POR_NPC[npcId] ?? ficha.quem,
      falas,
      sugestoes: novasSugestoes,
      notas,
      origem: res.metricas.origem,
      custoUsd: res.metricas.custoUsd ?? 0,
      resolveuMalaAgora,
      estadoMala,
      resultado: res,
    }
  }

  const inspecionarMala = (): InfoMala2D => {
    if (estadoMala === 'inicio' || estadoMala === 'investigando') {
      estadoMala = 'encontrada'
      // Registra exposição ao vocabulário observado fisicamente na etiqueta e no recibo.
      const agora = agoraFn()
      registrar(partida.registro, [
        { item: 'en.lex.green-bag', nivel: 'visto', iniciativa: 'npc', apoios: [], onde: 'interior-connolly', t: agora, modo: 'exposicao', npc: 'ciaran', trecho: 'green suitcase on platform two', conversa: 'mala-2d', lang: 'en', origem: 'conversa', canal: 'leitura' },
        { item: 'en.lex.luggage-tag', nivel: 'visto', iniciativa: 'npc', apoios: [], onde: 'interior-connolly', t: agora, modo: 'exposicao', npc: 'ciaran', trecho: 'luggage tag E. D.', conversa: 'mala-2d', lang: 'en', origem: 'conversa', canal: 'leitura' },
        { item: 'en.lex.receipt', nivel: 'visto', iniciativa: 'npc', apoios: [], onde: 'interior-connolly', t: agora, modo: 'exposicao', npc: 'ciaran', trecho: 'Moore Street receipt', conversa: 'mala-2d', lang: 'en', origem: 'conversa', canal: 'leitura' },
      ])
      salvar()
      notificar()
    }
    return {
      titulo: 'Mala verde · Plataforma 2',
      resumo: 'Você examinou a mala verde esquecida na plataforma 2 de Connolly Station.',
      pistas: [
        'Luggage tag (etiqueta): "E. D."',
        'Train (trem): 10:15 from Belfast · Platform 2',
        'Receipt (recibo): Moore Street Market (soda bread)',
      ],
      vocabulos: [
        { orig: 'green suitcase', pt: 'mala verde' },
        { orig: 'luggage tag', pt: 'etiqueta da mala' },
        { orig: 'receipt', pt: 'recibo' },
        { orig: 'lost and found', pt: 'achados e perdidos' },
      ],
      estadoMala,
    }
  }

  const gerarCaderno = (): ResumoCaderno2D => {
    const bruto = caderno(partida.registro, ITENS_EN, 'en', PERCURSO_EN)
    const vocabulario: ItemVocabularioCaderno2D[] = []
    const vistos = new Set<string>()

    const formatarLinha = (linha: LinhaCaderno): ItemVocabularioCaderno2D => {
      const item = ITENS_EN_POR_ID.get(linha.id)
      const termo = item?.formas?.[0] ?? linha.titulo
      const pt = item?.pt ?? linha.titulo
      const nivelEv: EvidenciaNivel = linha.nivel ?? 'visto'
      const ultimoTrecho = linha.trechos[linha.trechos.length - 1]
      const contexto = ultimoTrecho
        ? `${ultimoTrecho.npc}: "${ultimoTrecho.trecho}"`
        : (linha.fontes[0] ?? 'Dublin · Connolly Station')
      return {
        id: linha.id,
        termo,
        pt,
        nivel: nivelEv,
        nivelRotulo: ROTULO_NIVEL_EVIDENCIA[nivelEv],
        contexto,
        daCenaMala: PALAVRAS_PAUTA_SET.has(linha.id),
      }
    }

    for (const linha of bruto.itens) {
      vistos.add(linha.id)
      vocabulario.push(formatarLinha(linha))
    }

    // Completa com vocabulário-chave da cena da mala ainda não visto, claramente marcado como "da cena".
    for (const id of PAUTA_MALA.itensCaderno) {
      if (vistos.has(id)) continue
      const item = ITENS_EN_POR_ID.get(id)
      if (!item) continue
      vocabulario.push({
        id: item.id,
        termo: item.formas?.[0] ?? item.titulo,
        pt: item.pt ?? item.titulo,
        nivel: 'pauta',
        nivelRotulo: ROTULO_NIVEL_EVIDENCIA.pauta,
        contexto: 'Vocabulário-chave da cena da mala em Connolly Station',
        daCenaMala: true,
      })
    }

    const dicas: DicaCaderno2D[] = [
      ...PAUTA_MALA.registros.map(r => ({ frase: r.frase, nota: r.quando })),
      { frase: PAUTA_MALA.tentativa.reformulacao, nota: PAUTA_MALA.tentativa.regra },
    ]

    const erros: ErroCaderno2D[] = bruto.erros.map(e => ({
      disse: e.disse[0] ?? '',
      natural: e.natural,
      pt: e.pt,
      porque: e.porque,
      tipo: e.tipo,
    }))
    for (const extra of errosExtras) {
      if (!erros.some(e => normalizarTexto(e.natural) === normalizarTexto(extra.natural))) {
        erros.push(extra)
      }
    }

    const resumoCena = estadoMala === 'resolvida'
      ? desfechoMala === 'devolvida_eoin'
        ? 'Mala verde devolvida ao dono Eoin Duffy! Você pode continuar praticando inglês com qualquer morador de Dublin.'
        : 'Mala verde registrada nos Achados e Perdidos com Ciarán! Você pode continuar conversando livremente por Dublin.'
      : estadoMala === 'encontrada'
        ? 'Você já anotou as pistas da mala verde (etiqueta E. D., trem 10:15 de Belfast, recibo da Moore Street). Fale com Eoin perto do rio Liffey ou volte ao balcão do Ciarán.'
        : 'Uma mala verde foi esquecida na plataforma 2 de Connolly Station. Converse com Ciarán e examine a mala para ajudar.'

    return {
      estadoMala,
      desfechoMala,
      resumoCena,
      modo,
      turnosTotais,
      custoUsdTotal,
      totalAprendidas: bruto.itens.length,
      vocabulario,
      dicas,
      erros,
      cadernoBruto: bruto,
    }
  }

  const reiniciarCena = () => {
    estadoMala = 'inicio'
    desfechoMala = null
    custoUsdTotal = 0
    turnosTotais = 0
    npcsConversados = new Set()
    partida = partidaVazia()
    errosExtras = []
    historicoPorNpc.clear()
    sugestoesPorNpc.clear()
    if (storage) {
      try {
        storage.removeItem?.(CHAVE_STORAGE_2D)
      } catch {
        // Ignora indisponibilidade de storage.
      }
    }
    notificar()
  }

  return {
    obterEstado,
    obterObjetivo,
    definirNivel: novo => {
      if (nivel === novo) return
      nivel = novo
      salvar()
      notificar()
    },
    inspecionarMala,
    obterHistorico: npcId => historicoPorNpc.get(npcId) ?? [],
    obterSugestoes: npcId => sugestoesPorNpc.get(npcId) ?? montarSugestoes2D(npcId, estadoMala, []),
    abrirConversa: npcId => rodarTurno(npcId, '', false),
    enviarFala: (npcId, texto, opcoes) => rodarTurno(npcId, texto, Boolean(opcoes?.deSugestao)),
    gerarCaderno,
    reiniciarCena,
    assinar: listener => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}
