// Mapa greybox da Münsterplatz (T-05). Escala de jogo, não 1:1: x = leste, z = sul, metros.
// Inspiração: docs/research/freiburg-viva/01-cidade-osm-desempenho.md (catedral no meio,
// Kaufhaus vermelho ao sul, Kornhaus ao norte, Bächle rente às casas).
import type { MapData } from '../core/map.ts'
import type { Vec } from '../core/types.ts'
import { multidaoFreiburg } from './multidao-freiburg.ts'

/** Mapa de Freiburg: além de `start`/`lookAt`, declara os pontos nomeados que a atividade do Bächle usa. */
export type MapaFreiburg = MapData & { water: Vec[]; branchOk: Vec[]; branchWrong: Vec[]
  anchors: MapData['anchors'] & { hug: Vec; lena: Vec; lenaWait: Vec; decoys: number[]; clumps: number[] } }
import { freiburgInteriors } from './interiores.ts'

const ARENITO = '#b0563f', OCRE = '#d9a85b', CREME = '#e9dcc0', ROSA = '#d99a8a', VERDE = '#9fb48a', AZUL = '#9db3c8'
const TELHA = '#8e3b2c', ARDOSIA = '#55606b'

// Escala da cidade ×1,5 em 06/12 (Caio jogou: portas e andares pequenos perto de gente de 1,65–1,74 m).
// Distâncias e pegadas de prédio cresceram; barracas, letreiros, ponte, mosaicos e a largura do canal
// e do Bächle ficaram do tamanho de gente. O teste de proporção (src/render/proporcao.test.ts) trava isso.
export const freiburgMapa: MapaFreiburg = {
  multidao: multidaoFreiburg,
  // Horizonte em dados: Schlossberg com a torre colado a leste, Floresta Negra alta a leste/sudeste,
  // planície do Reno baixa a oeste (render/horizonte.ts desenha as cristas).
  horizonte: {
    cristas: [
      { distancia: 260, cor: '#4d5e45', perfil: [{ azimute: -40, altura: 0.25 }, { azimute: 0, altura: 0.9 }, { azimute: 25, altura: 0.7 }, { azimute: 60, altura: 0.3 }] },
      { distancia: 520, cor: '#64745f', perfil: [{ azimute: -70, altura: 0.45 }, { azimute: -20, altura: 1 }, { azimute: 40, altura: 0.8 }, { azimute: 110, altura: 0.35 }] },
      { distancia: 900, cor: '#8a9aa6', perfil: [{ azimute: -110, altura: 0.5 }, { azimute: -45, altura: 1 }, { azimute: 30, altura: 0.9 }, { azimute: 150, altura: 0.2 }] },
    ],
    marco: { nome: 'Schlossberg', azimute: 5, altura: 0.9, torre: true },
    planicie: { nome: 'Oberrheinische Tiefebene', azimute: 180 },
  },
  escala: 1.5,
  bounds: { minX: -60, maxX: 73.5, minZ: -49.5, maxZ: 67.5 },
  // Casario pintado (Tripo, conceito do vault arte/casas/): enche as casas comuns em fileira geminada
  kitCasas: ['casa1', 'casa2', 'casa3', 'casa4', 'casa5', 'casa6', 'casa7', 'casa8', 'casa9', 'casa10', 'casa11', 'casa12',
    'casa13', 'casa14', 'casa15', 'casa16', 'casa17', 'casa18'],
  // Pflastermosaike: o ofício da loja em seixos do Reno, diante da porta (cultura-visual no vault)
  canais: [{ x: -11.5, z: 58.5, w: 2, d: 18 }],
  enfeites: [
    { nome: 'canal_ponte', at: { x: -11.5, z: 55.5 }, giro: Math.PI / 2, tamanho: 2.6 },
    { nome: 'crocodilo', at: { x: -13, z: 62.25 }, giro: Math.PI / 2, tamanho: 1.1 },
    { nome: 'placa_brezel', at: { x: -0.75, z: 21.675 }, giro: 0, tamanho: 1.1, y: 4.35 },
    { nome: 'placa_uva', at: { x: 27, z: 21.675 }, giro: 0, tamanho: 1.0, y: 4.35 },
    { nome: 'cucos', at: { x: -3, z: 6 }, giro: -Math.PI / 2, tamanho: 1.6 },
    { nome: 'bonde', at: { x: -64.5, z: 9 }, giro: 0, tamanho: 10 },
    { nome: 'gargula', at: { x: 6, z: -1.5 }, giro: Math.PI, tamanho: 1.2, y: 13.5 },
  ],
  mosaicos: [
    { at: { x: -6, z: 21.6 }, tipo: 'brezel' },
    { at: { x: -31.5, z: 19.95 }, tipo: 'brasao', lado: 1.6 },
    { at: { x: 12, z: 21.45 }, tipo: 'cafe' },
    { at: { x: 33, z: 21.45 }, tipo: 'vinho' },
    { at: { x: 15, z: -36.45 }, tipo: 'livro' },
    { at: { x: 39, z: -34.95 }, tipo: 'chave' },
  ],
  ground: '#cdbb9c',
  // ruas nomeadas (core/ruas.ts): Konviktstraße sai da Münsterplatz, passa diante do Antiquariat Weber e da
  // Uhrmacherwerkstatt Sommer e segue atrás do coro do Münster rumo ao quarteirão leste
  // Fischerau: começa na saída sul do arco do Martinstor e margeia o canal até a ponte e o crocodilo
  // Salzstraße: continua a linha do Bächle (que nasce no Schwabentor) e leva o calçamento até o arco do portão
  ruas: [
    { nome: 'Konviktstraße', de: { x: 39.5, z: 10 }, ate: { x: 39.5, z: -18 }, largura: 7 },
    { nome: 'Fischerau', de: { x: -18.25, z: 50.5 }, ate: { x: -18.25, z: 66 }, largura: 6 },
    { nome: 'Salzstraße', de: { x: 47.5, z: 16.5 }, ate: { x: 58.5, z: 16.5 }, largura: 6 },
  ],
  boxes: [
    // Münster: nave, torre oeste, coro
    { x: 3, z: -12, w: 39, d: 16.5, h: 19.5, color: ARENITO, roof: ARDOSIA, name: 'Münster', kind: 'muenster', modelo: { nome: 'muenster', giro: Math.PI, area: { x: 3, z: -12, w: 57, d: 19.5 } } },
    { x: -21, z: -12, w: 9, d: 9, h: 33, color: ARENITO, roof: ARENITO, kind: 'muenster', parteDe: 'Münster' },
    { x: 27, z: -12, w: 9, d: 12, h: 16.5, color: ARENITO, roof: ARDOSIA, kind: 'muenster', parteDe: 'Münster' },
    // Lado sul: Kaufhaus, padaria, casas
    { x: -31.5, z: 25.5, w: 18, d: 9, floors: 4, color: '#b8432f', roof: TELHA, name: 'Historisches Kaufhaus', detalheFachada: 'arcadas', kind: 'casa', modelo: { nome: 'kaufhaus', giro: Math.PI / 2 } },
    { x: -6, z: 27, w: 15, d: 9, floors: 3, color: OCRE, roof: TELHA, name: 'Bäckerei Hug', balcaoRua: true, detalheFachada: 'padaria-vitrine', entry: 'north', kind: 'casa' },
    // Pension Sonne: o quarto do herói (porta no meio da fileira)
    { x: 12, z: 27, w: 19.5, d: 9, floors: 3, color: CREME, roof: TELHA, entry: 'north', kind: 'casa' },
    { x: 33, z: 27, w: 18, d: 9, floors: 3, color: ROSA, roof: TELHA, kind: 'casa' },
    { x: -45.75, z: 25.5, w: 10.5, d: 9, floors: 3, color: VERDE, roof: TELHA, kind: 'casa' },
    // Atrás do lado sul (forma a Gasse rumo ao Martinstor)
    { x: -31.5, z: 36.75, w: 15, d: 10.5, floors: 3, color: CREME, roof: TELHA, kind: 'casa' },
    // Weinstube am Bächle (Martina Seidel, Stammtisch de quinta): fachada para a Gasse, perto do braço do Bächle
    { x: -9, z: 37, w: 9, d: 10.5, floors: 3, color: OCRE, roof: TELHA, name: 'Weinstube am Bächle', entry: 'west', kind: 'casa', modelo: { nome: 'weinstube', giro: Math.PI } },
    { x: -1.5, z: 36.75, w: 6, d: 10.5, floors: 4, color: AZUL, roof: TELHA, kind: 'casa' },
    { x: 12, z: 36.75, w: 19.5, d: 10.5, floors: 3, color: OCRE, roof: TELHA, kind: 'casa' },
    // Münstermarkt: o carrinho de mel e presunto da Floresta Negra fecha a fileira de barracas
    { x: -12, z: 3.75, w: 2.4, d: 1.6, h: 1.4, color: '#8b6a4a', kind: 'barraca', modelo: { nome: 'mercado6', giro: -Math.PI / 2 } },
    // Schwabentor a leste, de onde vem o Bächle (fora dos limites caminháveis, horizonte)
    { x: 63, z: 16.5, w: 7.5, d: 7.5, h: 27, color: CREME, roof: '#6b4a3a', name: 'Schwabentor', kind: 'casa', modelo: { nome: 'schwabentor', giro: Math.PI } },
    // Martinstor no fim da Gasse: dá para passar pelo arco (dois pilares de colisão, vão de 2,5 m)
    { x: -19.75, z: 45.75, w: 2.5, d: 7.5, h: 27, color: CREME, roof: '#5f8f7a', name: 'Martinstor', kind: 'casa', modelo: { nome: 'martinstor', giro: Math.PI / 2, area: { x: -17.25, z: 45.75, w: 7.5, d: 7.5 } } },
    { x: -14.75, z: 45.75, w: 2.5, d: 7.5, h: 27, color: CREME, roof: '#5f8f7a', kind: 'casa', parteDe: 'Martinstor' },
    // Fischerau, depois do Martinstor: viela com canal raso e estreito (~2 m) e casas com varanda sobre a água
    { x: -29.25, z: 58.5, w: 10.5, d: 18, floors: 3, color: OCRE, roof: TELHA, kind: 'casa', frente: '+x', kit: ['casa7', 'casa16', 'casa11'] },
    { x: -6, z: 58.5, w: 9, d: 18, floors: 3, color: CREME, roof: TELHA, kind: 'casa', frente: '-x', kit: ['canal_casa1', 'canal_casa2'] },
    { x: -17.25, z: 72, w: 21, d: 9, floors: 3, color: ROSA, roof: TELHA, kind: 'casa', frente: '-z' },
    // quarteirões que fecham a área nova dos dois lados
    { x: -47.25, z: 55.5, w: 25.5, d: 27, floors: 3, color: CREME, roof: TELHA, kind: 'casa', frente: '+x' },
    { x: 25.5, z: 55.5, w: 51, d: 27, floors: 3, color: OCRE, roof: TELHA, kind: 'casa', frente: '-z' },
    { x: 3, z: 45.75, w: 33, d: 7.5, floors: 3, color: ROSA, roof: TELHA, kind: 'casa', frente: '-z' },
    { x: -42, z: 45.75, w: 36, d: 7.5, floors: 3, color: VERDE, roof: TELHA, kind: 'casa', frente: '-z' },
    // Lado norte: Kornhaus e vizinhos
    // Stadtarchiv (Dr. Lenz): lado norte, de frente para o Münster
    { x: -39, z: -40.5, w: 12, d: 9, floors: 3, color: CREME, roof: ARDOSIA, name: 'Stadtarchiv', entry: 'south', kind: 'casa', modelo: { nome: 'archiv', giro: -Math.PI / 2 } },
    { x: -30, z: -40.5, w: 6, d: 9, floors: 3, color: CREME, roof: TELHA, kind: 'casa', kit: ['casa10'] },
    { x: -12, z: -42, w: 21, d: 9, floors: 4, color: '#c9b79a', roof: TELHA, name: 'Kornhaus', kind: 'casa', modelo: { nome: 'kornhaus', giro: -Math.PI / 2, area: { x: -12, z: -49.5, w: 15, d: 24 } } },
    { x: 15, z: -42, w: 18, d: 9, floors: 3, color: ROSA, roof: TELHA, kind: 'casa' },
    { x: 39, z: -40.5, w: 15, d: 9, floors: 4, color: OCRE, roof: TELHA, kind: 'casa' },
    // Leste e oeste
    // Uhrmacherwerkstatt Sommer, atrás do coro do Münster, rumo à Konviktstraße (era a oficina do Opa Vogt)
    { x: 52.5, z: -11, w: 9, d: 9, floors: 3, color: CREME, roof: TELHA, name: 'Uhrmacherwerkstatt Sommer', entry: 'west', kind: 'casa', modelo: { nome: 'werkstatt', giro: Math.PI } },
    { x: 52.5, z: -1.5, w: 9, d: 9, floors: 3, color: AZUL, roof: TELHA, kind: 'casa' },
    { x: -54.75, z: -9, w: 9, d: 21, floors: 3, color: OCRE, roof: TELHA, kind: 'casa' },
    // Barracas do mercado (fora da faixa do Bächle)
    { x: -30, z: 0, w: 3, d: 2.4, h: 2.4, color: '#c94f3d', kind: 'barraca', modelo: { nome: 'mercado1', giro: -Math.PI / 2 } },
    { x: -21, z: 3, w: 3, d: 2.4, h: 2.4, color: '#3d7fc9', kind: 'barraca', modelo: { nome: 'mercado2', giro: -Math.PI / 2 } },
    { x: 9, z: 4.5, w: 3, d: 2.4, h: 2.4, color: '#e0b030', kind: 'barraca', modelo: { nome: 'mercado3', giro: -Math.PI / 2 } },
    { x: 16.5, z: 4.5, w: 3, d: 2.4, h: 2.4, color: '#5aa05a', kind: 'barraca', modelo: { nome: 'mercado4', giro: -Math.PI / 2 } },
    { x: 36, z: -21, w: 3, d: 2.4, h: 2.4, color: '#c94f3d', kind: 'barraca', modelo: { nome: 'mercado5', giro: -Math.PI / 2 } },
    // Leste (07/12, área 15000 m²): sempre no fim da lista, para o casario sorteado das casas antigas não mudar.
    // Konviktstraße atrás do coro: fileira norte continua, fecho leste e quarteirão costas-com-costas
    // atrás da Sommer e do Weber (esconde o fundo dos .glb que sobra além de x = 57).
    { x: 55.5, z: -42.75, w: 18, d: 13.5, floors: 3, color: CREME, roof: TELHA, kind: 'casa', frente: '+z' },
    { x: 69, z: -32.5, w: 9, d: 34, floors: 3, color: OCRE, roof: TELHA, kind: 'casa', frente: '-x' },
    { x: 65.25, z: -10.875, w: 16.5, d: 9.25, floors: 3, color: ROSA, roof: TELHA, kind: 'casa', frente: '-z' },
    // Oberlinden: o largo diante do Schwabentor, com casas ladeando o portão
    { x: 65.25, z: -1.625, w: 16.5, d: 9.25, floors: 3, color: VERDE, roof: TELHA, kind: 'casa', frente: '+z' },
    { x: 69, z: 7.875, w: 9, d: 9.75, floors: 4, color: CREME, roof: TELHA, kind: 'casa', frente: '-x' },
    { x: 69, z: 31.125, w: 9, d: 21.75, floors: 3, color: AZUL, roof: TELHA, kind: 'casa', frente: '-x' },
    // Salzstraße sudeste: casa solta entre duas vielas e o quarteirão que fecha o canto sudeste
    { x: 53.25, z: 36.75, w: 7.5, d: 10.5, floors: 3, color: OCRE, roof: TELHA, kind: 'casa', frente: '-z' },
    // (passa 2,25 m da borda leste para a fachada caber em 3 casas do kit, não 2 largas demais)
    { x: 63.375, z: 54.75, w: 24.75, d: 25.5, floors: 3, color: CREME, roof: TELHA, kind: 'casa', frente: '-z' },
  ],
  props: [
    // bancos para sentar e ver a cidade passar (src/core/assentos.ts)
    { x: 24, z: 12.5, kind: 'banco' }, { x: 31, z: 12.5, kind: 'banco' }, { x: -36, z: 13, kind: 'banco' }, { x: -6, z: 1, kind: 'banco' }, { x: 20, z: 1, kind: 'banco' },
    { x: 27, z: 6, kind: 'fonte', r: 1.2, modelo: { nome: 'fischbrunnen', giro: Math.PI / 2 } },
    { x: -42, z: -25.5, kind: 'arvore', r: 0.8 },
    { x: 43.5, z: -22.5, kind: 'arvore', r: 0.8 },
    { x: 45, z: 9, kind: 'arvore', r: 0.8 },
    { x: -40.5, z: 7.5, kind: 'arvore', r: 0.8 },
    { x: -17.25, z: 39.3, kind: 'grade' },
    { x: -48.9, z: 16.5, kind: 'grade' },
  ],
  water: [{ x: 46.5, z: 16.5 }, { x: -21, z: 16.5 }],
  branchOk: [{ x: -21, z: 16.5 }, { x: -17.25, z: 19.5 }, { x: -17.25, z: 39 }],
  branchWrong: [{ x: -21, z: 16.5 }, { x: -48, z: 16.5 }],
  anchors: {
    start: { x: -37.5, z: 4.5 },
    // Ao chegar, a câmera olha para a padaria (a mesma direção de antes, agora declarada).
    lookAt: { x: -6, z: 20.4 },
    hug: { x: -6, z: 20.4 },
    lena: { x: 30, z: 14.1 },
    lenaWait: { x: -3.3, z: 19.2 },
    decoys: [13.5, 25.5],
    clumps: [10, 22],
  },
  labels: [
    { text: 'Münster', at: { x: 3, z: -12 } },
    { text: 'Bäckerei Hug', at: { x: -6, z: 23.25 } },
    { text: 'Historisches Kaufhaus', at: { x: -31.5, z: 21.75 } },
    { text: 'Weinstube am Bächle', at: { x: -15, z: 37 } },
    { text: 'Stadtarchiv', at: { x: -39, z: -34.5 } },
    { text: 'Uhrmacherwerkstatt', at: { x: 46.5, z: -11 } },
    { text: 'Kornhaus', at: { x: -12, z: -38.25 } },
    { text: 'Werkstatt', at: { x: 3, z: -24.75 } },
    { text: 'Buchhandlung Weber', at: { x: 39, z: -6 } },
    { text: 'Marktstand', at: { x: 9, z: 4.5 } },
    { text: 'Bächle', at: { x: 13.5, z: 16.5 } },
    { text: 'Fischbrunnen', at: { x: 27, z: 6 } },
    { text: '↓ Martinstor', at: { x: -17.25, z: 40.5 } },
    { text: '← Rathaus', at: { x: -45, z: 13.5 } },
  ],
  stations: [{ id: 'freiburg', at: { x: -47.25, z: 7.5 }, label: 'Hauptbahnhof' }],
  interiors: freiburgInteriors,
  // Céu, luz e chão próprios (Art Bible §4): fim de tarde dourado, céu límpido do Breisgau com bruma
  // quente discreta vinda do vale do Reno, sombra de AO fria e arroxeada, seixos de pedra no chão.
  // A noite e os lampiões seguem o ciclo comum (core/luz.ts pesa o perfil por `1 - noite`).
  ambiente: {
    ceu: { turbidity: 4.5, rayleigh: 1.9, mieCoefficient: 0.008, mieDirectionalG: 0.86, fundoDia: '#c6d8da', fundoNoite: '#1a2848', intensidadeAmbiente: 0.34 },
    luz: {
      corSol: '#ffc786', intensidadeSol: 1.08, ceuHemi: '#c9dced', chaoHemi: '#9c7457', intensidadeHemi: 1.05,
      corNevoa: '#ecd3b0', densidadeNevoa: 0.9, exposicao: 1.03, peso: 0.45, corAO: '#2e2a4a', intensidadeAO: 2.6,
    },
    chao: 'chao_freiburg.jpg', // Poly Haven cobblestone_floor_08 (CC0), ver public/texturas/CREDITOS.md
  },
}
