// Mapa greybox da Münsterplatz (T-05). Escala de jogo, não 1:1: x = leste, z = sul, metros.
// Inspiração: docs/research/freiburg-viva/01-cidade-osm-desempenho.md (catedral no meio,
// Kaufhaus vermelho ao sul, Kornhaus ao norte, Bächle rente às casas).
import type { MapData } from '../core/map.ts'

const ARENITO = '#b0563f', OCRE = '#d9a85b', CREME = '#e9dcc0', ROSA = '#d99a8a', VERDE = '#9fb48a', AZUL = '#9db3c8'
const TELHA = '#8e3b2c', ARDOSIA = '#55606b'

export const freiburgMapa: MapData = {
  bounds: { minX: -34, maxX: 34, minZ: -27, maxZ: 28 },
  // Casario pintado (Tripo, conceito do vault arte/casas/): enche as casas comuns em fileira geminada
  kitCasas: ['casa1', 'casa2', 'casa3', 'casa4', 'casa5', 'casa6', 'casa7', 'casa8', 'casa9', 'casa10', 'casa11', 'casa12',
    'casa13', 'casa14', 'casa15', 'casa16', 'casa17', 'casa18'],
  // Pflastermosaike: o ofício da loja em seixos do Reno, diante da porta (cultura-visual no vault)
  mosaicos: [
    { at: { x: -4, z: 14.4 }, tipo: 'brezel' },
    { at: { x: -20, z: 13.3 }, tipo: 'brasao', lado: 1.6 },
    { at: { x: 8, z: 14.3 }, tipo: 'cafe' },
    { at: { x: 22, z: 14.3 }, tipo: 'vinho' },
    { at: { x: 10, z: -19.3 }, tipo: 'livro' },
    { at: { x: 26, z: -18.3 }, tipo: 'chave' },
  ],
  ground: '#cdbb9c',
  boxes: [
    // Münster: nave, torre oeste, coro
    { x: 2, z: -8, w: 26, d: 11, h: 13, color: ARENITO, roof: ARDOSIA, name: 'Münster', kind: 'muenster', modelo: { nome: 'muenster', giro: Math.PI, area: { x: 2, z: -8, w: 38, d: 13 } } },
    { x: -14, z: -8, w: 6, d: 6, h: 22, color: ARENITO, roof: ARENITO, kind: 'muenster', parteDe: 'Münster' },
    { x: 18, z: -8, w: 6, d: 8, h: 11, color: ARENITO, roof: ARDOSIA, kind: 'muenster', parteDe: 'Münster' },
    // Lado sul: Kaufhaus, padaria, casas
    { x: -20, z: 17, w: 12, d: 6, floors: 4, color: '#b8432f', roof: TELHA, name: 'Historisches Kaufhaus', kind: 'casa', modelo: { nome: 'kaufhaus', giro: Math.PI / 2 } },
    { x: -4, z: 18, w: 10, d: 6, floors: 3, color: OCRE, roof: TELHA, name: 'Bäckerei Hug', entry: 'north', kind: 'casa' },
    { x: 8, z: 18, w: 13, d: 6, floors: 3, color: CREME, roof: TELHA, kind: 'casa' },
    { x: 22, z: 18, w: 12, d: 6, floors: 3, color: ROSA, roof: TELHA, kind: 'casa' },
    { x: -30.5, z: 17, w: 7, d: 6, floors: 3, color: VERDE, roof: TELHA, kind: 'casa' },
    // Atrás do lado sul (forma a Gasse rumo ao Martinstor)
    { x: -20, z: 24.5, w: 12, d: 7, floors: 3, color: CREME, roof: TELHA, kind: 'casa' },
    { x: -4, z: 24.5, w: 10, d: 7, floors: 4, color: AZUL, roof: TELHA, kind: 'casa' },
    { x: 8, z: 24.5, w: 13, d: 7, floors: 3, color: OCRE, roof: TELHA, kind: 'casa' },
    // Münstermarkt: o carrinho de mel e presunto da Floresta Negra fecha a fileira de barracas
    { x: -8, z: 2.5, w: 2.4, d: 1.6, h: 1.4, color: '#8b6a4a', kind: 'barraca', modelo: { nome: 'mercado6', giro: -Math.PI / 2 } },
    // Schwabentor a leste, de onde vem o Bächle (fora dos limites caminháveis, horizonte)
    { x: 38.5, z: 11, w: 5, d: 5, h: 18, color: CREME, roof: '#6b4a3a', name: 'Schwabentor', kind: 'casa', modelo: { nome: 'schwabentor', giro: Math.PI } },
    // Martinstor ao fundo da Gasse (fora dos limites caminháveis: é o horizonte do braço certo do Bächle)
    { x: -11.5, z: 31.5, w: 5, d: 5, h: 18, color: CREME, roof: '#5f8f7a', name: 'Martinstor', kind: 'casa', modelo: { nome: 'martinstor', giro: Math.PI / 2 } },
    // Lado norte: Kornhaus e vizinhos
    { x: -24, z: -22, w: 12, d: 6, floors: 3, color: CREME, roof: TELHA, kind: 'casa' },
    { x: -8, z: -23, w: 14, d: 6, floors: 4, color: '#c9b79a', roof: TELHA, name: 'Kornhaus', kind: 'casa', modelo: { nome: 'kornhaus', giro: -Math.PI / 2, area: { x: -8, z: -28, w: 10, d: 16 } } },
    { x: 10, z: -23, w: 12, d: 6, floors: 3, color: ROSA, roof: TELHA, kind: 'casa' },
    { x: 26, z: -22, w: 10, d: 6, floors: 4, color: OCRE, roof: TELHA, kind: 'casa' },
    // Leste e oeste
    { x: 31, z: -4, w: 6, d: 12, floors: 3, color: AZUL, roof: TELHA, kind: 'casa' },
    { x: -31, z: -6, w: 6, d: 14, floors: 3, color: OCRE, roof: TELHA, kind: 'casa' },
    // Barracas do mercado (fora da faixa do Bächle)
    { x: -20, z: 0, w: 3, d: 2.4, h: 2.4, color: '#c94f3d', kind: 'barraca', modelo: { nome: 'mercado1', giro: -Math.PI / 2 } },
    { x: -14, z: 2, w: 3, d: 2.4, h: 2.4, color: '#3d7fc9', kind: 'barraca', modelo: { nome: 'mercado2', giro: -Math.PI / 2 } },
    { x: 6, z: 3, w: 3, d: 2.4, h: 2.4, color: '#e0b030', kind: 'barraca', modelo: { nome: 'mercado3', giro: -Math.PI / 2 } },
    { x: 11, z: 3, w: 3, d: 2.4, h: 2.4, color: '#5aa05a', kind: 'barraca', modelo: { nome: 'mercado4', giro: -Math.PI / 2 } },
    { x: 24, z: -14, w: 3, d: 2.4, h: 2.4, color: '#c94f3d', kind: 'barraca', modelo: { nome: 'mercado5', giro: -Math.PI / 2 } },
  ],
  props: [
    { x: 18, z: 4, kind: 'fonte', r: 1.2, modelo: { nome: 'fischbrunnen', giro: Math.PI / 2 } },
    { x: -28, z: -17, kind: 'arvore', r: 0.8 },
    { x: 29, z: -15, kind: 'arvore', r: 0.8 },
    { x: 30, z: 6, kind: 'arvore', r: 0.8 },
    { x: -27, z: 5, kind: 'arvore', r: 0.8 },
    { x: -11.5, z: 26.2, kind: 'grade' },
    { x: -32.6, z: 11, kind: 'grade' },
  ],
  water: [{ x: 31, z: 11 }, { x: -14, z: 11 }],
  branchOk: [{ x: -14, z: 11 }, { x: -11.5, z: 13 }, { x: -11.5, z: 26 }],
  branchWrong: [{ x: -14, z: 11 }, { x: -32, z: 11 }],
  anchors: {
    start: { x: -25, z: 3 },
    hug: { x: -4, z: 13.6 },
    lena: { x: 20, z: 9.4 },
    lenaWait: { x: -2.2, z: 12.8 },
    decoys: [9, 17],
    clumps: [10, 22],
  },
  labels: [
    { text: 'Münster', at: { x: 2, z: -8 } },
    { text: 'Bäckerei Hug', at: { x: -4, z: 15.5 } },
    { text: 'Historisches Kaufhaus', at: { x: -20, z: 14.5 } },
    { text: 'Kornhaus', at: { x: -8, z: -20.5 } },
    { text: 'Fischbrunnen', at: { x: 18, z: 4 } },
    { text: '↓ Martinstor', at: { x: -11.5, z: 27 } },
    { text: '← Rathaus', at: { x: -30, z: 9 } },
  ],
  stations: [{ id: 'freiburg', at: { x: -31.5, z: 5 }, label: 'Hauptbahnhof' }],
}
