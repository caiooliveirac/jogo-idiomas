// Mapas feitos à mão em tiles (16×16 px lógicos) para o MVP 2D da cena da mala perdida em Dublin.
// Zona isolada `cliente2d`: zero import de `three`, `src/render/` ou DOM.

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

export const TILES_META: Readonly<Record<TileId, TileMeta>> = {
  calcada: { id: 'calcada', solido: false, descricao: 'Calçada de pedra de Dublin' },
  rua: { id: 'rua', solido: false, descricao: 'Rua pavimentada' },
  grama: { id: 'grama', solido: false, descricao: 'Grama de praça' },
  agua: { id: 'agua', solido: true, animado: true, descricao: 'Água do rio Liffey' },
  'muro-cais': { id: 'muro-cais', solido: true, descricao: 'Muro de granito do cais do Liffey' },
  ponte: { id: 'ponte', solido: false, descricao: "Passarela da Ha'penny Bridge" },
  madeira: { id: 'madeira', solido: false, descricao: 'Assoalho de madeira de interior' },
  plataforma: { id: 'plataforma', solido: false, descricao: 'Piso da plataforma 2 de Connolly Station' },
  trilho: { id: 'trilho', solido: true, descricao: 'Trilho de trem da estação' },
  tapete: { id: 'tapete', solido: false, descricao: 'Tapete de saída do interior' },
  porta: { id: 'porta', solido: false, descricao: 'Porta de acesso a interior' },
  'parede-estacao': { id: 'parede-estacao', solido: true, descricao: 'Fachada de tijolo de Connolly Station' },
  'telhado-estacao': { id: 'telhado-estacao', solido: true, descricao: 'Telhado de ardósia da estação' },
  'parede-pub': { id: 'parede-pub', solido: true, descricao: 'Fachada verde da The Liffey Lantern' },
  'telhado-pub': { id: 'telhado-pub', solido: true, descricao: 'Telhado do pub-café' },
  'parede-georgiana': { id: 'parede-georgiana', solido: true, descricao: 'Fachada georgiana de tijolo vermelho' },
  'telhado-georgiano': { id: 'telhado-georgiano', solido: true, descricao: 'Telhado georgiano' },
  'parede-interior': { id: 'parede-interior', solido: true, descricao: 'Parede interna' },
  janela: { id: 'janela', solido: true, descricao: 'Janela iluminada' },
  arvore: { id: 'arvore', solido: true, descricao: 'Árvore urbana' },
  banco: { id: 'banco', solido: true, descricao: 'Banco de madeira' },
  barraca: { id: 'barraca', solido: true, descricao: 'Barraca da Moore Street Market' },
  balcao: { id: 'balcao', solido: true, descricao: 'Balcão de atendimento' },
  mesa: { id: 'mesa', solido: true, descricao: 'Mesa de pub-café' },
  prateleira: { id: 'prateleira', solido: true, descricao: 'Prateleira com bules e livros' },
  painel: { id: 'painel', solido: true, descricao: 'Painel de partidas de Connolly Station' },
  placa: { id: 'placa', solido: true, descricao: 'Placa informativa' },
  poste: { id: 'poste', solido: true, descricao: 'Poste de ferro fundido' },
}

export const TILES_VALIDOS: ReadonlySet<TileId> = new Set(Object.keys(TILES_META) as TileId[])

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

export const DELTA_DIRECAO: Readonly<Record<Direcao, { readonly dx: number; readonly dy: number }>> = {
  norte: { dx: 0, dy: -1 },
  sul: { dx: 0, dy: 1 },
  leste: { dx: 1, dy: 0 },
  oeste: { dx: -1, dy: 0 },
}

function decodificarGrade(linhas: readonly string[], legenda: Readonly<Record<string, TileId>>): readonly (readonly TileId[])[] {
  return linhas.map((linha, y) =>
    [...linha].map((ch, x) => {
      const tile = legenda[ch]
      if (!tile) {
        throw new Error(`Símbolo desconhecido "${ch}" na grade em (${x}, ${y})`)
      }
      return tile
    }),
  )
}

const LEGENDA_EXTERIOR: Readonly<Record<string, TileId>> = {
  '.': 'calcada',
  r: 'rua',
  G: 'grama',
  '~': 'agua',
  '=': 'muro-cais',
  H: 'ponte',
  R: 'telhado-estacao',
  E: 'parede-estacao',
  p: 'telhado-pub',
  P: 'parede-pub',
  g: 'telhado-georgiano',
  Q: 'parede-georgiana',
  W: 'janela',
  O: 'porta',
  A: 'arvore',
  B: 'banco',
  K: 'barraca',
  S: 'placa',
  L: 'poste',
}

// 24 × 18 tiles: Connolly Station (NO), Moore Street Market (NE), rio Liffey + Ha'penny Bridge (centro),
// The Liffey Lantern (SO) e esquina georgiana da Merrion Bookshop (SE).
const LINHAS_EXTERIOR: readonly string[] = [
  'ARRRRRRRAAggggggggggggAA', // y=0  telhados da estação e do terraço norte
  'ARRRRRRRAAGQWWQWWQWWQGAA', // y=1  fachada superior
  'AEWEEEWEAGGQQQQQQQQQQGAA', // y=2  Connolly e fundo da Moore Street
  'AEWEOWEA.B...L.KKK.L..AA', // y=3  porta Connolly (4,3) · barraca Moore St (15..17,3)
  'A..S..L..............S.A', // y=4  chegada Connolly (4,4) · Niamh em (16,4)
  'A......................A', // y=5  calçada norte ligando estação e feira
  'ArrrrrrrrrrrrrrrrrrrrrrA', // y=6  rua principal norte
  'ArrrrrrrrrrrrrrrrrrrrrrA', // y=7  rua principal norte
  'A.B...L........L....B..A', // y=8  cais norte · Eoin em (8,8) perto da ponte
  '==========HHH===========', // y=9  muro norte do cais + entrada da Ha'penny Bridge
  '~~~~~~~~~~HHH~~~~~~~~~~~', // y=10 rio Liffey (animado) + passarela da ponte
  '==========HHH===========', // y=11 muro sul do cais + saída da Ha'penny Bridge
  'A..L.....S...L......L..A', // y=12 cais sul
  'A.ppppppp......ggggggg.A', // y=13 telhados Liffey Lantern (SO) e Merrion Bookshop (SE)
  'A.PWPOPWP..GG..QWQWQWQ.A', // y=14 porta Liffey Lantern (5,14) · fachada georgiana
  'A..S......GGBG..S...B..A', // y=15 chegada Liffey Lantern (5,15) · Séamus em (18,15)
  'A.GG.....GGGGGG.....GG.A', // y=16 praça sul e canteiros
  'AAAAAAAAAAAAAAAAAAAAAAAA', // y=17 borda arborizada sul
]

const LEGENDA_CONNOLLY: Readonly<Record<string, TileId>> = {
  '=': 'trilho',
  _: 'plataforma',
  '#': 'parede-interior',
  '.': 'calcada',
  D: 'painel',
  C: 'balcao',
  B: 'banco',
  S: 'placa',
  M: 'tapete',
}

// 14 × 11 tiles: plataforma 2 com trilho, mala verde esquecida, painel de partidas e balcão do Ciarán.
const LINHAS_CONNOLLY: readonly string[] = [
  '==============', // y=0  trilho da plataforma 2
  '#________B___#', // y=1  plataforma 2 · banco (9,1) · mala-verde em (10,1)
  '#____________#', // y=2  circulação da plataforma 2
  '#____________#', // y=3  acesso ao saguão
  '#.....S..DD..#', // y=4  placa plataforma (6,4) · painel de partidas (9..10,4)
  '#............#', // y=5  Ciarán em (3,5) atrás/ao lado do balcão
  '#.CCC........#', // y=6  balcão de informações e achados e perdidos (2..4,6)
  '#............#', // y=7  spawn inicial do jogador em (6,7) olhando para o norte
  '#..B......B..#', // y=8  bancos de espera
  '#............#', // y=9  chegada vinda do exterior em (6,9)
  '######M#######', // y=10 tapete/saída para o exterior em (6,10)
]

const LEGENDA_LANTERN: Readonly<Record<string, TileId>> = {
  '#': 'parede-interior',
  W: 'janela',
  R: 'prateleira',
  C: 'balcao',
  m: 'madeira',
  T: 'mesa',
  B: 'banco',
  S: 'placa',
  M: 'tapete',
}

// 14 × 11 tiles: interior acolhedor da The Liffey Lantern com balcão da Aoife e canto de estudo da Maeve.
const LINHAS_LANTERN: readonly string[] = [
  '##WW#RRRR#WW##', // y=0  janelas para o Liffey e prateleiras centrais
  '#RRRRmmmmmmRR#', // y=1  prateleiras do bar (esq.) e estante de livros (dir.)
  '#mmmmmmmmmmTm#', // y=2  Aoife em (3,2) · Maeve em (10,2) junto à mesa (11,2)
  '#mCCCCmmmmmmm#', // y=3  balcão do pub-café (2..5,3)
  '#mmmmmmmmmmmm#', // y=4  salão principal
  '#mmTmmmmmmmmm#', // y=5  mesa do salão
  '#mmBmmmmmmTmm#', // y=6  banco e mesa ao fundo
  '#mmmmmmmmmBmm#', // y=7  banco
  '#mSmmmmmmmmmm#', // y=8  lousa do cardápio (2,8)
  '#mmmmmmmmmmmm#', // y=9  chegada vinda do exterior em (6,9)
  '######M#######', // y=10 tapete/saída para o exterior em (6,10)
]

const MAPA_EXTERIOR: Mapa2D = {
  id: 'exterior',
  nome: 'Dublin · Cais do Liffey',
  subtitulo: "Connolly Station, Moore Street, Ha'penny Bridge e The Liffey Lantern",
  externo: true,
  largura: 24,
  altura: 18,
  grade: decodificarGrade(LINHAS_EXTERIOR, LEGENDA_EXTERIOR),
  portais: [
    {
      id: 'exterior-para-connolly',
      x: 4,
      y: 3,
      destinoMapa: 'interior-connolly',
      destinoX: 6,
      destinoY: 9,
      destinoDirecao: 'norte',
      rotulo: 'Entrar em Connolly Station',
    },
    {
      id: 'exterior-para-lantern',
      x: 5,
      y: 14,
      destinoMapa: 'interior-lantern',
      destinoX: 6,
      destinoY: 9,
      destinoDirecao: 'norte',
      rotulo: 'Entrar na The Liffey Lantern',
    },
  ],
  npcs: [
    {
      id: 'niamh',
      mapa: 'exterior',
      x: 16,
      y: 4,
      direcao: 'sul',
      rotulo: 'Niamh',
      papel: 'Feirante · Moore Street',
    },
    {
      id: 'eoin',
      mapa: 'exterior',
      x: 8,
      y: 8,
      direcao: 'norte',
      rotulo: 'Eoin',
      papel: 'Estudante · Perto do Liffey',
    },
    {
      id: 'seamus',
      mapa: 'exterior',
      x: 18,
      y: 15,
      direcao: 'sul',
      rotulo: 'Séamus',
      papel: 'Livreiro · Merrion Square',
    },
  ],
  objetos: [],
  placas: [
    {
      id: 'placa-connolly',
      x: 3,
      y: 4,
      titulo: 'Connolly Station',
      texto: 'Connolly Station · Platform 2 & Lost and Found inside.',
    },
    {
      id: 'placa-moore',
      x: 21,
      y: 4,
      titulo: 'Moore Street Market',
      texto: 'Moore Street Market · Fresh soda bread & stew vegetables.',
    },
    {
      id: 'placa-hapenny',
      x: 9,
      y: 12,
      titulo: "Ha'penny Bridge",
      texto: "Ha'penny Bridge (1816) · River Liffey · South Quay.",
    },
    {
      id: 'placa-lantern',
      x: 3,
      y: 15,
      titulo: 'The Liffey Lantern',
      texto: 'The Liffey Lantern · Tea 2.50€ · Irish Stew 8.50€.',
    },
    {
      id: 'placa-merrion',
      x: 16,
      y: 15,
      titulo: 'Merrion Bookshop',
      texto: 'Merrion Bookshop & Tea Room · Guidebooks & Georgian Dublin.',
    },
  ],
}

const MAPA_CONNOLLY: Mapa2D = {
  id: 'interior-connolly',
  nome: 'Connolly Station',
  subtitulo: 'Saguão e Plataforma 2 · Achados e Perdidos',
  externo: false,
  largura: 14,
  altura: 11,
  grade: decodificarGrade(LINHAS_CONNOLLY, LEGENDA_CONNOLLY),
  portais: [
    {
      id: 'connolly-para-exterior',
      x: 6,
      y: 10,
      destinoMapa: 'exterior',
      destinoX: 4,
      destinoY: 4,
      destinoDirecao: 'sul',
      rotulo: 'Sair para Dublin',
    },
  ],
  npcs: [
    {
      id: 'ciaran',
      mapa: 'interior-connolly',
      x: 3,
      y: 5,
      direcao: 'sul',
      rotulo: 'Ciarán',
      papel: 'Balcão · Achados e Perdidos',
    },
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
      descricao:
        'Uma mala verde esquecida na plataforma 2, com etiqueta "E. D." do trem das 10:15 de Belfast e um recibo da Moore Street.',
    },
  ],
  placas: [
    {
      id: 'placa-plataforma-2',
      x: 6,
      y: 4,
      titulo: 'Platform 2',
      texto: 'Platform 2 ↑ · Information & Lost and Found ←.',
    },
    {
      id: 'painel-partidas-esq',
      x: 9,
      y: 4,
      titulo: 'Departures · Timetable',
      texto: '10:15 Belfast (Arrived · Platform 2) · 11:00 Howth DART (Platform 1).',
    },
    {
      id: 'painel-partidas-dir',
      x: 10,
      y: 4,
      titulo: 'Departures · Timetable',
      texto: '10:15 Belfast (Arrived · Platform 2) · 11:00 Howth DART (Platform 1).',
    },
  ],
}

const MAPA_LANTERN: Mapa2D = {
  id: 'interior-lantern',
  nome: 'The Liffey Lantern',
  subtitulo: 'Pub-café à beira do Liffey',
  externo: false,
  largura: 14,
  altura: 11,
  grade: decodificarGrade(LINHAS_LANTERN, LEGENDA_LANTERN),
  portais: [
    {
      id: 'lantern-para-exterior',
      x: 6,
      y: 10,
      destinoMapa: 'exterior',
      destinoX: 5,
      destinoY: 15,
      destinoDirecao: 'sul',
      rotulo: 'Sair para o cais',
    },
  ],
  npcs: [
    {
      id: 'aoife',
      mapa: 'interior-lantern',
      x: 3,
      y: 2,
      direcao: 'sul',
      rotulo: 'Aoife',
      papel: 'Dona · The Liffey Lantern',
    },
    {
      id: 'maeve',
      mapa: 'interior-lantern',
      x: 10,
      y: 2,
      direcao: 'leste',
      rotulo: 'Maeve',
      papel: 'Estudante · Trinity College',
    },
  ],
  objetos: [],
  placas: [
    {
      id: 'lousa-lantern',
      x: 2,
      y: 8,
      titulo: 'Today at The Liffey Lantern',
      texto: 'Cup of tea (with milk) 2.50€ · Granny’s Irish Stew 8.50€ · Live fiddle on Friday!',
    },
  ],
}

export const MAPAS_DUBLIN_2D: Readonly<Record<MapaId, Mapa2D>> = {
  exterior: MAPA_EXTERIOR,
  'interior-connolly': MAPA_CONNOLLY,
  'interior-lantern': MAPA_LANTERN,
}

/** O jogador começa no saguão de Connolly Station diante do balcão do Ciarán, do painel e da plataforma 2 com a mala verde. */
export const SPAWN_INICIAL: SpawnInicial = {
  mapa: 'interior-connolly',
  x: 6,
  y: 7,
  direcao: 'norte',
}

export function obterMapa(id: MapaId): Mapa2D {
  return MAPAS_DUBLIN_2D[id]
}

function resolverMapa(mapa: Mapa2D | MapaId): Mapa2D {
  return typeof mapa === 'string' ? MAPAS_DUBLIN_2D[mapa] : mapa
}

export function dentroDosLimites(mapa: Mapa2D | MapaId, x: number, y: number): boolean {
  const m = resolverMapa(mapa)
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < m.largura && y < m.altura
}

export function obterTile(mapa: Mapa2D | MapaId, x: number, y: number): TileId | null {
  const m = resolverMapa(mapa)
  if (!dentroDosLimites(m, x, y)) return null
  return m.grade[y]?.[x] ?? null
}

export function tileEhSolido(tile: TileId): boolean {
  return TILES_META[tile].solido
}

export function obterPortalNoTile(mapa: Mapa2D | MapaId, x: number, y: number): Portal2D | null {
  const m = resolverMapa(mapa)
  return m.portais.find((p) => p.x === x && p.y === y) ?? null
}

export function obterNpcNoTile(mapa: Mapa2D | MapaId, x: number, y: number): NpcNoMapa | null {
  const m = resolverMapa(mapa)
  return m.npcs.find((n) => n.x === x && n.y === y) ?? null
}

export function obterObjetoNoTile(mapa: Mapa2D | MapaId, x: number, y: number): ObjetoNoMapa | null {
  const m = resolverMapa(mapa)
  return m.objetos.find((o) => o.x === x && o.y === y) ?? null
}

export function obterPlacaNoTile(mapa: Mapa2D | MapaId, x: number, y: number): PlacaNoMapa | null {
  const m = resolverMapa(mapa)
  return m.placas.find((p) => p.x === x && p.y === y) ?? null
}

/** Verifica se o jogador pode caminhar para o tile `(x, y)` (dentro do mapa, piso livre, sem NPC nem objeto sólido). */
export function ehCaminhavel(mapa: Mapa2D | MapaId, x: number, y: number): boolean {
  const m = resolverMapa(mapa)
  const tile = obterTile(m, x, y)
  if (!tile || tileEhSolido(tile)) return false
  if (obterNpcNoTile(m, x, y)) return false
  const obj = obterObjetoNoTile(m, x, y)
  if (obj?.solido) return false
  return true
}

/**
 * Consulta o alvo interativo imediatamente à frente do jogador.
 * Se houver um balcão à frente e um NPC logo atrás dele, permite conversar pelo balcão.
 */
export function alvoInterativoAFrente(
  mapa: Mapa2D | MapaId,
  x: number,
  y: number,
  direcao: Direcao,
): AlvoInterativo | null {
  const m = resolverMapa(mapa)
  const { dx, dy } = DELTA_DIRECAO[direcao]
  const fx = x + dx
  const fy = y + dy
  if (!dentroDosLimites(m, fx, fy)) return null

  const npcDireto = obterNpcNoTile(m, fx, fy)
  if (npcDireto) return { tipo: 'npc', npc: npcDireto, atravesDeBalcao: false }

  const objeto = obterObjetoNoTile(m, fx, fy)
  if (objeto) return { tipo: 'objeto', objeto }

  const tileFrente = obterTile(m, fx, fy)
  if (tileFrente === 'balcao') {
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

/** Tenta dar um passo em grade na direção informada, aplicando portal automaticamente se o tile destino for um portal. */
export function tentarMover(mapa: MapaId | Mapa2D, x: number, y: number, direcao: Direcao): ResultadoMovimento {
  const m = resolverMapa(mapa)
  const mapaId = m.id
  const { dx, dy } = DELTA_DIRECAO[direcao]
  const nx = x + dx
  const ny = y + dy

  if (!ehCaminhavel(m, nx, ny)) {
    return { moveu: false, mapa: mapaId, x, y, direcao, portal: null }
  }

  const portal = obterPortalNoTile(m, nx, ny)
  if (portal) {
    return {
      moveu: true,
      mapa: portal.destinoMapa,
      x: portal.destinoX,
      y: portal.destinoY,
      direcao: portal.destinoDirecao,
      portal,
    }
  }

  return { moveu: true, mapa: mapaId, x: nx, y: ny, direcao, portal: null }
}

/** Lista todos os NPCs dos 3 mapas em ordem determinística. */
export function listarTodosNpcs(): readonly NpcNoMapa[] {
  return (Object.values(MAPAS_DUBLIN_2D) as readonly Mapa2D[]).flatMap((m) => m.npcs)
}
