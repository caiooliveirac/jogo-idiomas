// Mapa de Dublin (missão #674 / integração visual #802 · t2): recorte compacto e denso (120 × 125 m = 15.000 m²)
// conectando Centro + Connolly Station em torno do Rio Liffey, Ha'penny Bridge, Samuel Beckett Bridge (Docklands)
// e Guinness Storehouse (eixo oeste/Liberties), sem inflar bounds nem criar fachadas vazias.
// Norte = -z (Connolly Station, Moore Street Market, Bachelors Walk).
// Sul = +z (Temple Bar, Trinity College, Grafton Street, George's Street Arcade,
// St Stephen's Green, Merrion Square, Dublin Castle · Record Tower, Christ Church Cathedral e Guinness Storehouse).
// Nota sobre GLBs (#806): `modelo` e `kitCasas` só são declarados quando o `.glb` existe e foi aprovado em `t1` (#805);
// enquanto `t1` não entregar `public/modelos/dublin-*.glb`, o fallback procedural explícito permanece ativo sem 404.
import type { PavilhaoEstacao } from '../core/estacoes.ts'
import type { MapData } from '../core/map.ts'
import type { EstacaoVisual } from './estacoes.ts'
import { dublinInteriors } from './dublin-interiores.ts'
import { multidaoDublin } from './multidao-dublin.ts'

/** Pavilhão físico da Connolly Station (exportado aqui até t5 registrar em PAVILHOES). */
export const PAVILHAO_DUBLIN: PavilhaoEstacao = {
  centro: { x: 32, z: -48 },
  w: 9.2,
  d: 5.0,
  h: 5.0,
  topo: 8.2,
  frente: '+z',
  marquise: 1.1,
}

/** Identidade cultural da Connolly Station (exportada aqui até t5 registrar em ESTACOES_VISUAIS). */
export const ESTACAO_VISUAL_DUBLIN: EstacaoVisual = {
  id: 'dublin',
  letreiro: 'Connolly Station',
  subtitulo: 'Iarnród Éireann',
  fonte: 'serifa',
  cobertura: 'frontao-vitoriano',
  entrada: 'arcos-italianate',
  paleta: {
    parede: '#c4b6a2',
    acento: '#14452f',
    cobertura: '#3c434a',
    vidro: '#9dbbc9',
    piso: '#b3b0a8',
    placaFundo: '#14452f',
    placaTexto: '#f7f4ec',
    luz: '#ffe19e',
  },
  kit: ['plataforma', 'banco', 'relogio', 'quadro-partidas', 'lampiao', 'bilheteria', 'bicicletario'],
  bancos: 2,
  referencia: 'Dublin Connolly Station (William Deane Butler, 1844, fachada italianate em granito e tijolo em Amiens Street): duas torres laterais baixas, arcada de arcos redondos, cornija de granito, frontão vitoriano com relógio central e sinalização verde da Iarnród Éireann.',
  tracos: [
    'fachada italianate em granito com duas torres laterais de telhado piramidal',
    'três arcos redondos e frontão vitoriano central com relógio ferroviário',
    'placa verde Iarnród Éireann com letreiro serifado Connolly Station',
  ],
}

export const dublinMapa: MapData = {
  estilo: 'europa',
  bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 65 },
  ground: '#8f9396',
  multidao: multidaoDublin,
  // Horizonte de Dublin: Dublin & Wicklow Mountains ao sul (azimute ~270°), Howth Head a nordeste (azimute ~45°)
  // e Dublin Bay aberta ao mar da Irlanda a leste (azimute 0°).
  horizonte: {
    cristas: [
      {
        distancia: 340,
        cor: '#526c5c',
        perfil: [
          { azimute: 0, altura: 0.05 },
          { azimute: 45, altura: 0.34 },
          { azimute: 90, altura: 0.14 },
          { azimute: 180, altura: 0.18 },
          { azimute: 240, altura: 0.48 },
          { azimute: 270, altura: 0.62 },
          { azimute: 305, altura: 0.36 },
        ],
      },
      {
        distancia: 720,
        cor: '#6c838a',
        perfil: [
          { azimute: 0, altura: 0.06 },
          { azimute: 45, altura: 0.46 },
          { azimute: 110, altura: 0.18 },
          { azimute: 190, altura: 0.24 },
          { azimute: 245, altura: 0.72 },
          { azimute: 275, altura: 0.88 },
          { azimute: 315, altura: 0.42 },
        ],
      },
      {
        distancia: 1200,
        cor: '#92a4b0',
        perfil: [
          { azimute: 0, altura: 0.05 },
          { azimute: 45, altura: 0.38 },
          { azimute: 130, altura: 0.16 },
          { azimute: 210, altura: 0.34 },
          { azimute: 255, altura: 0.86 },
          { azimute: 280, altura: 0.94 },
          { azimute: 325, altura: 0.26 },
        ],
      },
    ],
    marco: { nome: 'Three Rock · Dublin Mountains', azimute: 265, altura: 0.72 },
    planicie: { nome: 'Dublin Bay · Mar da Irlanda', azimute: 0 },
  },
  boxes: [
    // ── Eixo central sobre o Rio Liffey ──
    { x: 0, z: 0, w: 6.0, d: 13.0, h: 3.8, color: '#f2efe8', kind: 'ponte-dublin', name: "Ha'penny Bridge" },

    // ── Norte do Liffey: entorno de Connolly Station, Bachelors Walk e Moore Street Market ──
    { x: 14, z: -50, w: 14, d: 8, floors: 4, color: '#9e4736', kind: 'georgiana', frente: '+z', name: 'Amiens Street Terrace' },
    { x: 50, z: -46, w: 10, d: 12, floors: 4, color: '#8f3f31', kind: 'georgiana', frente: '-x' },
    { x: 46, z: -24, w: 14, d: 10, floors: 4, color: '#a8533b', kind: 'georgiana', frente: '-z' },
    { x: 24, z: -24, w: 12, d: 10, floors: 4, color: '#964433', kind: 'georgiana', frente: '-z' },
    { x: 2, z: -26, w: 12, d: 10, floors: 4, color: '#b25e42', kind: 'georgiana', frente: '+z', name: "O'Connell Georgian Terrace" },
    { x: -18, z: -53, w: 22, d: 8, floors: 4, color: '#9c4a38', kind: 'georgiana', frente: '+z' },
    { x: -42, z: -34, w: 12, d: 22, floors: 3, color: '#a44d3a', kind: 'georgiana', frente: '+x' },
    // Barracas abertas do Moore Street Market (com toldos)
    { x: -24, z: -36, w: 3.4, d: 2.2, h: 2.8, color: '#2b6a4f', kind: 'barraca', name: 'Moore Street Fruit Stall' },
    { x: -24, z: -29, w: 3.4, d: 2.2, h: 2.8, color: '#b5382e', kind: 'barraca', name: 'Moore Street Flower Stall' },
    { x: -12, z: -36, w: 3.4, d: 2.2, h: 2.8, color: '#2e5178', kind: 'barraca', name: 'Moore Street Bakery Stall' },
    { x: -12, z: -29, w: 3.4, d: 2.2, h: 2.8, color: '#c48f2b', kind: 'barraca', name: 'Moore Street Fish & Cheese Stall' },

    // ── Sul do Liffey: Temple Bar, Trinity College, Grafton Street, George's Street Arcade ──
    // Interior #1: The Liffey Lantern (pub em Temple Bar, entrada transitável ao norte)
    { x: -12, z: 20, w: 12, d: 8, floors: 3, color: '#9c3d30', kind: 'pub-dublin', entry: 'north', name: 'The Liffey Lantern' },
    { x: -26, z: 20, w: 10, d: 8, floors: 3, color: '#ab563e', kind: 'georgiana', frente: '-z', name: 'Temple Bar Music House' },
    // Trinity College Dublin (Front Square + Campanile)
    { x: 40, z: 24, w: 16, d: 14, h: 9.2, color: '#bdb9b0', kind: 'portico-dublin', frente: '-x', name: 'Trinity College · Campanile' },
    { x: 38, z: 11, w: 16, d: 5, floors: 3, color: '#b5b1a8', kind: 'georgiana', frente: '+z', name: 'Trinity North Wing' },
    // Eixo de Grafton Street
    { x: 14, z: 26, w: 6, d: 10, floors: 3, color: '#a84f3c', kind: 'georgiana', frente: '-x', name: 'Grafton Street Books & Coffee' },
    // Interior #2: George's Street Arcade (fachada vitoriana e arco envidraçado, entrada a leste)
    { x: -12, z: 36, w: 14, d: 9, h: 7.4, color: '#a44032', kind: 'galeria-dublin', entry: 'east', name: "George's Street Arcade" },

    // ── Borda oeste/sudoeste: marcos de silhueta medieval/gótica ──
    { x: -42, z: 22, w: 9, d: 9, h: 12.5, color: '#948f84', kind: 'torre-dublin', frente: '+x', name: 'Dublin Castle · Record Tower' },
    { x: -42, z: 45, w: 18, d: 11, h: 11.5, color: '#9c9689', kind: 'torre-dublin', frente: '+x', name: 'Christ Church Cathedral' },

    // ── Merrion Square South: fileira georgiana de portas coloridas + Interior #3 ──
    { x: 22, z: 54, w: 9, d: 8, floors: 4, color: '#a34836', kind: 'georgiana', frente: '-z', name: 'Merrion Square No. 12' },
    { x: 32, z: 54, w: 9, d: 8, floors: 4, color: '#944032', kind: 'georgiana', entry: 'north', name: 'Merrion Bookshop & Tea Room' },
    { x: 42, z: 54, w: 9, d: 8, floors: 4, color: '#ad563d', kind: 'georgiana', frente: '-z', name: 'Merrion Square No. 16' },
    { x: 52, z: 54, w: 9, d: 8, floors: 4, color: '#8c3b2e', kind: 'georgiana', frente: '-z', name: 'Merrion Square No. 18' },

    // ── Integração coerente dos 2 marcos restantes dentro dos mesmos 120 × 125 m (sem inflar bounds) ──
    // Eixo oeste/Liberties (sul da Christ Church Cathedral, voltado para o largo livre a leste): Guinness Storehouse
    { x: -48, z: 59, w: 16, d: 9, h: 13.5, color: '#8c3b2f', kind: 'torre-dublin', frente: '+x', name: 'Guinness Storehouse' },
    // Trecho leste sobre o Rio Liffey rumo às Docklands (ponte estaiada em harpa 100% transitável a pé): Samuel Beckett Bridge
    { x: 46.5, z: 0, w: 6.0, d: 13.0, h: 3.8, color: '#eef1f4', kind: 'ponte-dublin', name: 'Samuel Beckett Bridge' },
  ],
  props: [
    // Árvores e bancos nos cais do Liffey (fora das ruas nomeadas)
    { x: -30, z: -15.5, kind: 'arvore', r: 0.8 },
    { x: -8, z: -15.5, kind: 'arvore', r: 0.8 },
    { x: 14, z: -15.5, kind: 'arvore', r: 0.8 },
    { x: 34, z: -15.5, kind: 'arvore', r: 0.8 },
    { x: 10, z: -15.5, kind: 'banco' },
    { x: -12, z: -15.5, kind: 'banco' },
    // Front Square (Trinity College)
    { x: 22, z: 18, kind: 'arvore', r: 0.8 },
    { x: 22, z: 31, kind: 'arvore', r: 0.8 },
    { x: 28, z: 18, kind: 'banco' },
    // St Stephen's Green (parque com fonte central, árvores e bancos)
    { x: -1, z: 54, kind: 'fonte', r: 1.5 },
    { x: -14, z: 50, kind: 'arvore', r: 0.9 },
    { x: -14, z: 59, kind: 'arvore', r: 0.9 },
    { x: 12, z: 50, kind: 'arvore', r: 0.9 },
    { x: 12, z: 59, kind: 'arvore', r: 0.9 },
    { x: -6, z: 60, kind: 'arvore', r: 0.9 },
    { x: 6, z: 60, kind: 'arvore', r: 0.9 },
    { x: -7, z: 54, kind: 'banco' },
    { x: 5, z: 54, kind: 'banco' },
    { x: -1, z: 49.2, kind: 'banco' },
    // Jardim de Merrion Square (faixa norte da praça)
    { x: 24, z: 38, kind: 'arvore', r: 0.8 },
    { x: 36, z: 38, kind: 'arvore', r: 0.8 },
    { x: 48, z: 38, kind: 'arvore', r: 0.8 },
    { x: 30, z: 38, kind: 'banco' },
    { x: 42, z: 38, kind: 'banco' },
  ],
  // Rio Liffey correndo de oeste a leste: `water` dá o curso contínuo e `canais` dão o leito largo
  // nos três trechos entre as duas pontes transitáveis — oeste (x ∈ [-60, -3]), centro-leste
  // (x ∈ [+3, +43.5]) e leste/Docklands (x ∈ [+49.5, +60]) — mantendo sempre w > d (muretas L-O)
  // e deixando livres a Ha'penny Bridge (x ∈ [-3, +3]) e a Samuel Beckett Bridge (x ∈ [43.5, 49.5]).
  water: [{ x: -58, z: 0 }, { x: 58, z: 0 }],
  canais: [
    { x: -31.5, z: 0, w: 57, d: 10 },
    { x: 23.25, z: 0, w: 40.5, d: 10 },
    { x: 54.75, z: 0, w: 10.5, d: 10 },
  ],
  interiors: dublinInteriors,
  // Âncoras nomeadas: chegada + câmera + 8 locais funcionais + os 14 NPCs de t3 (todas caminháveis e alcançáveis!)
  anchors: {
    start: { x: 24, z: -40 },
    lookAt: { x: 10, z: -22 },
    // Locais funcionais e marcos
    connollyStation: { x: 32, z: -42.5 },
    mooreStreet: { x: -18, z: -32 },
    hapennyBridge: { x: 0, z: 0 },
    templeBar: { x: -12, z: 14.2 },
    trinityCollege: { x: 26, z: 24 },
    graftonStreet: { x: 6, z: 30 },
    georgesArcade: { x: -2.8, z: 36 },
    stStephensGreen: { x: -1, z: 51.2 },
    merrionSquare: { x: 32, z: 46 },
    dublinCastle: { x: -34, z: 22 },
    christChurch: { x: -29, z: 45 },
    guinnessStorehouse: { x: -36, z: 59 },
    samuelBeckettBridge: { x: 46.5, z: 0 },
    // 14 NPCs canônicos (posições livres para t3)
    ciaran: { x: 28, z: -41.5 },
    aoife: { x: -14.5, z: 14.8 },
    niamh: { x: 27, z: 21.5 },
    padraig: { x: -21, z: -34 },
    maeve: { x: 2, z: -8.5 },
    declan: { x: 8.5, z: 26 },
    orla: { x: -2.5, z: 34 },
    seamus: { x: 29, z: 48.2 },
    fiona: { x: -4.5, z: 51.5 },
    ronan: { x: -15, z: -27 },
    siobhan: { x: 25, z: 27.5 },
    eoin: { x: -34, z: 24.5 },
    aisling: { x: 40, z: 48.2 },
    colin: { x: 4, z: 37 },
  },
  labels: [
    { text: 'Connolly Station', at: { x: 32, z: -42.5 } },
    { text: 'Moore Street Market', at: { x: -18, z: -32 } },
    { text: "Ha'penny Bridge · ~ River Liffey ~", at: { x: 0, z: 0 } },
    { text: 'Liffey Quays', at: { x: 18, z: -10.5 } },
    { text: 'The Liffey Lantern · Temple Bar', at: { x: -12, z: 15.2 } },
    { text: 'Trinity College · Campanile', at: { x: 30, z: 24 } },
    { text: 'Grafton Street', at: { x: 6, z: 30 } },
    { text: "George's Street Arcade", at: { x: -4, z: 36 } },
    { text: "St Stephen's Green", at: { x: -1, z: 51.5 } },
    { text: 'Merrion Square · Bookshop & Tea Room', at: { x: 32, z: 48.8 } },
    { text: 'Dublin Castle · Record Tower', at: { x: -36, z: 22 } },
    { text: 'Christ Church Cathedral', at: { x: -31, z: 45 } },
    { text: 'Guinness Storehouse · The Liberties', at: { x: -37, z: 59 } },
    { text: 'Samuel Beckett Bridge · ~ Docklands ~', at: { x: 46.5, z: 0 } },
  ],
  stations: [{ id: 'dublin', at: { x: 32, z: -42.5 }, label: 'Connolly Station' }],
  // Ambiente atlântico irlandês próprio (distinto de Freiburg, Strasbourg, Kyoto, Xi'an, Cairo e padrão):
  // céu prateado suave do Atlântico Norte (~53°N, sol um pouco mais baixo), bruma leve do Liffey,
  // rebote frio de granito, AO azul-ardósia e calçamento em granito de Dublin (Poly Haven granite_tile_04, CC0).
  ambiente: {
    ceu: {
      turbidity: 6.4,
      rayleigh: 1.75,
      mieCoefficient: 0.01,
      mieDirectionalG: 0.76,
      fundoDia: '#bfd2dc',
      fundoNoite: '#16253b',
      intensidadeAmbiente: 0.35,
    },
    luz: {
      elevacao: -2,
      azimute: -10,
      corSol: '#ffebd2',
      intensidadeSol: 0.98,
      ceuHemi: '#c7d9e6',
      chaoHemi: '#798084',
      intensidadeHemi: 1.16,
      corNevoa: '#d6dfe3',
      densidadeNevoa: 1.24,
      exposicao: 1.02,
      peso: 0.46,
      corAO: '#24343c',
      intensidadeAO: 2.3,
    },
    chao: 'chao_dublin.jpg', // Poly Haven granite_tile_04 (CC0), ver public/texturas/CREDITOS.md
  },
  // 5 ruas nomeadas reais de Dublin, todas livres de prédios, árvores, bancos e canais
  ruas: [
    { nome: 'Bachelors Walk', de: { x: -46, z: -10.5 }, ate: { x: 46, z: -10.5 }, largura: 4.5 },
    { nome: 'Moore Street', de: { x: -18, z: -44 }, ate: { x: -18, z: -14 }, largura: 5.0 },
    { nome: 'Temple Bar', de: { x: -32, z: 11.5 }, ate: { x: 16, z: 11.5 }, largura: 4.5 },
    { nome: 'Grafton Street', de: { x: 6, z: 16 }, ate: { x: 6, z: 44 }, largura: 5.0 },
    { nome: 'Merrion Square South', de: { x: 16, z: 45 }, ate: { x: 52, z: 45 }, largura: 4.5 },
  ],
}

export type StatusMarcoDublin = 'glb-integrado' | 'fallback-procedural-pendente-t1'

export interface MarcoDublinSpec {
  id: string
  nome: string
  eixo: string
  origem: 'box' | 'estacao'
  ancora: string
  coordenadas: { x: number; z: number }
  pegada: { w: number; d: number }
  frente: '+x' | '-x' | '+z' | '-z' | 'travessia-ns'
  /** Slug canônico do GLB esperado quando t1 (#805) entregar em `public/modelos/`. */
  modeloEsperado: string
  /** Modelo efetivamente conectado no mapa/estação (`null` enquanto o GLB não existir). */
  modeloAtivo: string | null
  status: StatusMarcoDublin
}

function modeloDaCaixa(nomeCaixa: string): string | null {
  return dublinMapa.boxes.find(b => b.name === nomeCaixa)?.modelo?.nome ?? null
}

function registroMarco(
  spec: Omit<MarcoDublinSpec, 'modeloAtivo' | 'status'>,
  nomeCaixa?: string,
): MarcoDublinSpec {
  const modeloAtivo = spec.origem === 'estacao'
    ? (ESTACAO_VISUAL_DUBLIN.modelo ?? null)
    : modeloDaCaixa(nomeCaixa ?? spec.nome)
  return {
    ...spec,
    modeloAtivo,
    status: modeloAtivo ? 'glb-integrado' : 'fallback-procedural-pendente-t1',
  }
}

/** Catálogo dos 8 marcos aprovados de Dublin (#674 / #802): estado derivado direto do mapa e da estação. */
export const MARCOS_DUBLIN: readonly MarcoDublinSpec[] = [
  registroMarco({
    id: 'hapenny-bridge',
    nome: "Ha'penny Bridge",
    eixo: 'Centro · Rio Liffey',
    origem: 'box',
    ancora: 'hapennyBridge',
    coordenadas: { x: 0, z: 0 },
    pegada: { w: 6.0, d: 13.0 },
    frente: 'travessia-ns',
    modeloEsperado: 'dublin-hapenny-bridge',
  }),
  registroMarco({
    id: 'trinity-college',
    nome: 'Trinity College · Campanile',
    eixo: 'Leste · College Green',
    origem: 'box',
    ancora: 'trinityCollege',
    coordenadas: { x: 40, z: 24 },
    pegada: { w: 16, d: 14 },
    frente: '-x',
    modeloEsperado: 'dublin-trinity-campanile',
  }),
  registroMarco({
    id: 'temple-bar',
    nome: 'The Liffey Lantern',
    eixo: 'Sul do Liffey · Temple Bar',
    origem: 'box',
    ancora: 'templeBar',
    coordenadas: { x: -12, z: 20 },
    pegada: { w: 12, d: 8 },
    frente: '-z',
    modeloEsperado: 'dublin-temple-bar',
  }),
  registroMarco({
    id: 'christ-church',
    nome: 'Christ Church Cathedral',
    eixo: 'Oeste · Dublin Medieval',
    origem: 'box',
    ancora: 'christChurch',
    coordenadas: { x: -42, z: 45 },
    pegada: { w: 18, d: 11 },
    frente: '+x',
    modeloEsperado: 'dublin-christ-church',
  }),
  registroMarco({
    id: 'dublin-castle',
    nome: 'Dublin Castle · Record Tower',
    eixo: 'Oeste · Dublin Medieval',
    origem: 'box',
    ancora: 'dublinCastle',
    coordenadas: { x: -42, z: 22 },
    pegada: { w: 9, d: 9 },
    frente: '+x',
    modeloEsperado: 'dublin-record-tower',
  }),
  registroMarco({
    id: 'connolly-station',
    nome: 'Connolly Station',
    eixo: 'Norte · Amiens Street',
    origem: 'estacao',
    ancora: 'connollyStation',
    coordenadas: { ...PAVILHAO_DUBLIN.centro },
    pegada: { w: PAVILHAO_DUBLIN.w, d: PAVILHAO_DUBLIN.d },
    frente: PAVILHAO_DUBLIN.frente,
    modeloEsperado: 'dublin-estacao',
  }),
  registroMarco({
    id: 'guinness-storehouse',
    nome: 'Guinness Storehouse',
    eixo: 'Sudoeste · The Liberties',
    origem: 'box',
    ancora: 'guinnessStorehouse',
    coordenadas: { x: -48, z: 59 },
    pegada: { w: 16, d: 9 },
    frente: '+x',
    modeloEsperado: 'dublin-guinness-storehouse',
  }),
  registroMarco({
    id: 'samuel-beckett-bridge',
    nome: 'Samuel Beckett Bridge',
    eixo: 'Leste · Rio Liffey / Docklands',
    origem: 'box',
    ancora: 'samuelBeckettBridge',
    coordenadas: { x: 46.5, z: 0 },
    pegada: { w: 6.0, d: 13.0 },
    frente: 'travessia-ns',
    modeloEsperado: 'dublin-samuel-beckett-bridge',
  }),
]
