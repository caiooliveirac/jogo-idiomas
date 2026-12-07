// Greybox da Shari' al-Muizz li-Din Allah, trecho Bayn al-Qasrayn (Cairo islâmico), missão #309.
// Eixo sul → norte (norte = -z): da estação, passa a ahwa do ʿAmm Sayyid (oeste), o Complexo de Qalawun (oeste,
// marco do trecho Bayn al-Qasrayn) e chega ao Sabil-Kuttab de ʿAbd al-Raḥman Katkhuda (leste, solto no norte).
// Arquitetura própria (estilo 'egito', render/egito.ts): casas de telhado plano com muxarabi, mesquita monumental com
// cúpula e minarete (lado menor ≥ 7 m), sabil-kuttab (lado menor < 7 m) e arco pontudo sobre a rua.
// Nada de Freiburg/Strasbourg/Kyoto: sem Bächle (`water` vazio), sem telhado de duas águas, sem kit de casas nem mosaicos.
// Os `name` das caixas são estáveis: o motor visual troca o greybox pelo .glb pelo nome (desenhoPorNome).
// Rua livre entre x = -5 e x = 5 (10 m); o arco deixa 8,2 m entre os pilares. Fachadas da rua: casas a oeste
// (x < 0, d > w) olham para +x; a leste (x > 0, d > w) para -x (streetSide).
// Coordenadas: desenho fiel ao pedido da #309; arte/cidades/cairo/rua.json (vault) não estava acessível no sandbox.
import type { MapData } from '../core/map.ts'
import { cairoInteriors } from './cairo-interiores.ts'

const ARENITO = '#d9c29a', OCRE = '#c99a5b', CAL = '#e8dcc4', POEIRA = '#bfa882', PEDRA = '#cbb48a'

/** Nomes estáveis dos marcos (testes e motor visual usam estes textos). */
export const CAIRO_NOMES = {
  qalawun: 'مجموعة قلاوون · Complexo de Qalawun',
  katkhuda: 'سبيل وكتاب كتخدا · Sabil-Kuttab de Katkhuda',
  ahwa: 'قهوة عم سيد · ahwa do ʿAmm Sayyid',
  arco: 'قوس · arco da al-Muizz',
} as const

export const cairoMapa: MapData = {
  estilo: 'egito',
  bounds: { minX: -24, maxX: 24, minZ: -60, maxZ: 32 },
  ground: '#cdb994',
  street: { x: 0, z: -14, w: 10, d: 88 },
  boxes: [
    // ── oeste (x < 0), do sul para o norte ──
    { x: -8.5, z: 23, w: 7, d: 8, floors: 3, color: CAL, kind: 'cairo', frente: '+x' },
    { x: -8.5, z: 14, w: 7, d: 8, floors: 3, color: POEIRA, kind: 'cairo', frente: '+x' },
    // a ahwa: porta para a rua (leste); o portal do interior fica no vestíbulo (cairo-interiores.ts)
    { x: -8.5, z: 4, w: 7, d: 8, floors: 2, color: OCRE, name: CAIRO_NOMES.ahwa, entry: 'east', kind: 'cairo', frente: '+x' },
    { x: -8.5, z: -4, w: 7, d: 7.5, floors: 3, color: ARENITO, kind: 'cairo', frente: '+x' },
    // Bayn al-Qasrayn: o Complexo de Qalawun (madrasa, mausoléu e bimaristan) toma a frente oeste da rua
    { x: -14, z: -20, w: 18, d: 22, h: 14, color: ARENITO, name: CAIRO_NOMES.qalawun, kind: 'mesquita' },
    { x: -8.5, z: -36, w: 7, d: 8, floors: 3, color: CAL, kind: 'cairo', frente: '+x' },
    { x: -8.5, z: -46, w: 7, d: 9, floors: 2, color: POEIRA, kind: 'cairo', frente: '+x' },
    // ── leste (x > 0), do sul para o norte ──
    { x: 8.5, z: 23, w: 7, d: 8, floors: 2, color: ARENITO, kind: 'cairo', frente: '-x' },
    { x: 8.5, z: 13, w: 7, d: 9, floors: 3, color: CAL, kind: 'cairo', frente: '-x' },
    { x: 8.5, z: 3, w: 7, d: 9, floors: 2, color: POEIRA, kind: 'cairo', frente: '-x' },
    { x: 8.5, z: -8, w: 7, d: 10, floors: 3, color: OCRE, kind: 'cairo', frente: '-x' },
    { x: 8.5, z: -21, w: 7, d: 12, floors: 3, color: PEDRA, kind: 'cairo', frente: '-x' },
    { x: 8.5, z: -33, w: 7, d: 8, floors: 2, color: ARENITO, kind: 'cairo', frente: '-x' },
    // sabil-kuttab solto no norte (lado menor 6 m < MONUMENTAL: grade de bronze do sabil e loggia do kuttab, sem cúpula)
    { x: 8, z: -44, w: 6, d: 6.5, h: 10, color: PEDRA, name: CAIRO_NOMES.katkhuda, kind: 'mesquita' },
    // arco pontudo atravessando a rua no fim do trecho: só os pilares bloqueiam
    { x: 0, z: -52, w: 10, d: 0.9, h: 7, color: OCRE, name: CAIRO_NOMES.arco, kind: 'arco' },
  ],
  props: [
    // mesa da ahwa na calçada, encostada na fachada (longe do eixo da rua)
    { x: -4.3, z: 10.5, kind: 'banco' },
    { x: 4.3, z: -2, kind: 'banco' },
  ],
  water: [],
  branchOk: [],
  branchWrong: [],
  anchors: { start: { x: 0, z: 24 }, hug: { x: -3.4, z: 7.4 }, lena: { x: 2, z: 13 }, lenaWait: { x: 2, z: 13 }, decoys: [], clumps: [] },
  labels: [
    { text: "شارع المعز · Shari' al-Muizz", at: { x: 0, z: 20 } },
    { text: 'قهوة · ahwa do ʿAmm Sayyid', at: { x: -4.4, z: 4 } },
    { text: 'مجموعة قلاوون · Complexo de Qalawun', at: { x: -4.4, z: -20 } },
    { text: 'سبيل كتخدا · Sabil-Kuttab de Katkhuda', at: { x: 4.4, z: -44 } },
    { text: 'محطة مصر · estação', at: { x: 2.5, z: 28 } },
  ],
  stations: [{ id: 'cairo', at: { x: 0, z: 28 }, label: 'محطة مصر' }],
  interiors: cairoInteriors,
  // Céu, luz e chão próprios (Art Bible §4, #481): vale do Nilo / Muqattam (~30°N, sol de inverno mais
  // alto que em Freiburg/Strasbourg/Kyoto/Xi'an), ar seco luminoso com poeira fina (céu pálido e turvo,
  // Mie largo), sol direto intenso e rebote quente de arenito; névoa dourada discreta que casa com o
  // horizonte ocre do Muqattam (PALETA_HORIZONTE.egito), AO quente de pedra e lajes de arenito claro.
  // A noite e os lampiões seguem o ciclo comum (core/luz.ts pesa o perfil por `1 - noite`).
  ambiente: {
    ceu: { turbidity: 9, rayleigh: 1.15, mieCoefficient: 0.013, mieDirectionalG: 0.88, fundoDia: '#d6d8ca', fundoNoite: '#1f1b34', intensidadeAmbiente: 0.38 },
    luz: {
      corSol: '#ffe6b8', intensidadeSol: 1.18, ceuHemi: '#c3d2d6', chaoHemi: '#b08a5e', intensidadeHemi: 0.9,
      corNevoa: '#dcc49a', densidadeNevoa: 1.15, exposicao: 0.99, peso: 0.52, corAO: '#362a20', intensidadeAO: 2.8,
      elevacao: 16, azimute: -14,
    },
    chao: 'chao_cairo.jpg', // Poly Haven sandstone_blocks_08 (CC0), ver public/texturas/CREDITOS.md
  },
}
