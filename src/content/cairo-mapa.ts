// Mapa da Shari' al-Muizz li-Din Allah, trecho Bayn al-Qasrayn (Cairo islâmico), missão #309.
// Eixo sul → norte (norte = -z): da estação, passa a ahwa do ʿAmm Sayyid (oeste), o Complexo de Qalawun (oeste,
// marco do trecho Bayn al-Qasrayn) e chega ao Sabil-Kuttab de ʿAbd al-Raḥman Katkhuda (leste, solto no norte).
// Arquitetura própria (estilo 'egito', render/egito.ts): casas de telhado plano com muxarabi, mesquita monumental com
// cúpula e minarete (lado menor ≥ 7 m), sabil-kuttab (lado menor < 7 m) e arco pontudo sobre a rua.
// Nada de Freiburg/Strasbourg/Kyoto: sem Bächle (sem curso d'água), sem telhado de duas águas nem mosaicos;
// kit de casas (`cairo-casa1`..`cairo-casa6`) e marcos pintados (`cairo-ahwa`, `cairo-qalawun`, `cairo-sabil-katkhuda`) próprios do Cairo.
// Os `name` das caixas são estáveis: o motor visual troca o greybox pelo .glb pelo nome (desenhoPorNome).
// Rua livre entre x = -5 e x = 5 (10 m); o arco deixa 8,2 m entre os pilares. Fachadas da rua: casas a oeste
// (x < 0, d > w) olham para +x; a leste (x > 0, d > w) para -x (streetSide).
// Coordenadas: desenho fiel ao pedido da #309; arte/cidades/cairo/rua.json (vault) não estava acessível no sandbox.
import type { Box, MapData } from '../core/map.ts'
import { cairoInteriors } from './cairo-interiores.ts'
import { multidaoCairo } from './multidao-cairo.ts'

const ARENITO = '#d9c29a', OCRE = '#c99a5b', CAL = '#e8dcc4', POEIRA = '#bfa882', PEDRA = '#cbb48a'
const PALETA = [ARENITO, OCRE, CAL, POEIRA, PEDRA]

/** Fileira ao longo de uma rua N-S (fachada no comprimento z): centro x, profundidade `w`, trechos [z, d]. */
const fileiraNS = (x: number, w: number, frente: '+x' | '-x', zs: [number, number][], par = 0): Box[] =>
  zs.map(([z, d], i) => ({ x, z, w, d, floors: (i + par) % 2 ? 3 : 2, color: PALETA[(i + par) % PALETA.length], kind: 'cairo', frente }))

/** Fileira ao longo de uma rua L-O (fachada no comprimento x): centro z, profundidade `d`, trechos [x, w]. */
const fileiraLO = (z: number, d: number, frente: '+z' | '-z', xs: [number, number][], par = 0): Box[] =>
  xs.map(([x, w], i) => ({ x, z, w, d, floors: (i + par) % 2 ? 3 : 2, color: PALETA[(i + par) % PALETA.length], kind: 'cairo', frente }))

/** Trechos contíguos de `de` até `ate` com fachadas de ~`passo` m (o último absorve a sobra). */
const trechos = (de: number, ate: number, passo: number): [number, number][] => {
  const n = Math.max(1, Math.floor((ate - de) / passo)), larg = (ate - de) / n
  return Array.from({ length: n }, (_, i) => [de + larg * (i + 0.5), larg])
}

/**
 * Quarteirões a leste da Shari' al-Muizz (lote cairo-area-8416, #479), anexados sem mexer no traçado antigo:
 * o bairro de Suq al-Sagha / Khan el-Khalili / Harat al-Darb al-Asfar, em escala real contra o herói de 1,74 m.
 * - costas com costas atrás da fileira leste antiga (x 12–18.5, frente '+x'), preservando as aberturas ao sul
 *   (z 27–32), na travessa junto a Katkhuda (z −40.75…−37) e ao norte (z −60…−47.25); Katkhuda fica solto;
 * - três ruas N-S de 7 m entre paredes — سوق الصاغة (x 18.5–25.5), حارة الدرب الأصفر (x 38.5–45.5) e
 *   خان الخليلي (x 58.5–65.5) — margeadas por pares de fileiras geminadas (costas com costas em x 32 e 52);
 * - duas travessas L-O de 6 m (z −16…−10 e z 8…14) cortam as fileiras do miolo e ligam as três ruas;
 * - ao norte, a ساحة الخان (largo do Khan, z −52…−37) recebe as ruas e a passagem norte da al-Muizz, fechada
 *   ao norte por uma fileira contínua (z −60…−52, frente '+z'); a borda leste (x 65.5–72) olha para dentro ('-x');
 * - dois arcos (kind 'arco', só pilares colidem) marcam as bocas sul do Suq al-Sagha e do Darb al-Asfar.
 * Entradas: pela faixa sul (z 27–32), pela travessa junto a Katkhuda e pela passagem norte (z ≈ −50).
 */
const QUARTEIROES_LESTE: Box[] = [
  // A: de costas para a fileira leste antiga, fachada para o Suq al-Sagha
  ...fileiraNS(15.25, 6.5, '+x', trechos(-37, 27, 8)),
  // B/C: quarteirão entre o Suq al-Sagha e o Darb al-Asfar, cortado pelas duas travessas
  ...fileiraNS(28.75, 6.5, '-x', trechos(-37, -16, 7)),
  ...fileiraNS(28.75, 6.5, '-x', trechos(-10, 8, 6), 1),
  ...fileiraNS(28.75, 6.5, '-x', trechos(14, 27, 6.5)),
  ...fileiraNS(35.25, 6.5, '+x', trechos(-37, -16, 7), 1),
  ...fileiraNS(35.25, 6.5, '+x', trechos(-10, 8, 6)),
  ...fileiraNS(35.25, 6.5, '+x', trechos(14, 27, 6.5), 1),
  // D/E: quarteirão entre o Darb al-Asfar e o Khan el-Khalili, cortado pelas mesmas travessas
  ...fileiraNS(48.75, 6.5, '-x', trechos(-37, -16, 7)),
  ...fileiraNS(48.75, 6.5, '-x', trechos(-10, 8, 6), 1),
  ...fileiraNS(48.75, 6.5, '-x', trechos(14, 27, 6.5)),
  ...fileiraNS(55.25, 6.5, '+x', trechos(-37, -16, 7), 1),
  ...fileiraNS(55.25, 6.5, '+x', trechos(-10, 8, 6)),
  ...fileiraNS(55.25, 6.5, '+x', trechos(14, 27, 6.5), 1),
  // F: borda leste do bairro, olhando para dentro (para o Khan el-Khalili)
  ...fileiraNS(68.75, 6.5, '-x', trechos(-37, 27, 8), 1),
  // fecho norte do largo do Khan: fileira contínua de frente para a praça
  ...fileiraLO(-56, 8, '+z', trechos(18.5, 72, 7.6)),
  // arcos nas bocas sul das ruas novas, na faixa junto à estação (vão central livre, só os pilares colidem)
  { x: 22, z: 29.5, w: 7, d: 0.9, h: 7, color: OCRE, kind: 'arco' },
  { x: 42, z: 29.5, w: 7, d: 0.9, h: 7, color: OCRE, kind: 'arco' },
]

/**
 * Quarteirões ao norte da Shari' al-Muizz e do Largo do Khan (lote cairo-area-12832, #841): o bairro de
 * al-Gamaliyya / Harat al-Khurunfish / Largo de Bab al-Futuh, em escala real contra o herói de 1,74 m,
 * anexados sem alterar nenhuma das 72 caixas anteriores nem o traçado antigo.
 * - costas com costas atrás do fecho norte do Largo do Khan (z −67…−60, x 18.5–72, frente '-z'), sem fundo exposto;
 * - abertura de 13,5 m (x 5–18.5, z −67…−60) ligando a passagem atrás de Katkhuda e o Largo do Khan à via L-O
 *   حارة الجمالية (Harat al-Gamaliyya, z −74…−67, 7 m livres de ponta a ponta);
 * - prolongamento norte da Shari' al-Muizz (x −5…5, 10 m desimpedidos até minZ = −104) e 4 vias N-S paralelas de
 *   7 m: حارة الخرنفش (Harat al-Khurunfish, x −24…−17, aberta ao vale do Nilo a oeste) e o prolongamento norte
 *   de سوق النحاسين / Suq al-Sagha (x 18.5–25.5), Darb al-Asfar (x 38.5–45.5) e Khan el-Khalili (x 58.5–65.5),
 *   margeadas por pares geminados costas-com-costas (x −11, 11.75, 32 e 52) e borda leste;
 * - ao norte (z −97…−88, 9 m livres), o ساحة باب الفتوح (Largo de Bab al-Futuh) cruza todo o bairro e termina
 *   num fecho norte contínuo (z −104…−97, frente '+z' para o largo; esquinas da al-Muizz voltadas para a rua);
 * - dois arcos (kind 'arco', só pilares colidem) marcam a saída norte da al-Muizz rumo a Bab al-Futuh (z −95.5)
 *   e a boca norte do Suq al-Nahhasin no largo (z −90).
 */
const QUARTEIROES_NORTE: Box[] = [
  // G: costas com costas atrás do fecho norte do Largo do Khan, frente para Harat al-Gamaliyya (−z)
  ...fileiraLO(-63.5, 7, '-z', trechos(18.5, 72, 7.6), 1),
  // H: par oeste ao sul de Harat al-Gamaliyya (costas em x −11; frente '+x' na al-Muizz e '-x' em al-Khurunfish)
  ...fileiraNS(-8, 6, '+x', [[-63.5, 7]]),
  ...fileiraNS(-14, 6, '-x', [[-63.5, 7]], 1),
  // I..M: quarteirões do miolo norte (z −88…−74) entre Harat al-Gamaliyya e o Largo de Bab al-Futuh
  ...fileiraNS(-8, 6, '+x', trechos(-88, -74, 7), 1),
  ...fileiraNS(-14, 6, '-x', trechos(-88, -74, 7)),
  ...fileiraNS(8.375, 6.75, '-x', trechos(-88, -74, 7)),
  ...fileiraNS(15.125, 6.75, '+x', trechos(-88, -74, 7), 1),
  ...fileiraNS(28.75, 6.5, '-x', trechos(-88, -74, 7), 1),
  ...fileiraNS(35.25, 6.5, '+x', trechos(-88, -74, 7)),
  ...fileiraNS(48.75, 6.5, '-x', trechos(-88, -74, 7), 1),
  ...fileiraNS(55.25, 6.5, '+x', trechos(-88, -74, 7)),
  ...fileiraNS(68.75, 6.5, '-x', trechos(-88, -74, 7), 1),
  // N: fecho norte do Largo de Bab al-Futuh (esquinas da al-Muizz voltadas para a rua; demais '+z' para o largo)
  ...fileiraLO(-100.5, 7, '+z', trechos(-24, -11, 6.5)),
  ...fileiraNS(-8, 6, '+x', [[-100.5, 7]], 1),
  ...fileiraNS(8.375, 6.75, '-x', [[-100.5, 7]], 1),
  ...fileiraLO(-100.5, 7, '+z', trechos(11.75, 72, 7.5)),
  // arcos norte: saída da al-Muizz rumo a Bab al-Futuh e boca norte do Suq al-Nahhasin no largo
  { x: 0, z: -95.5, w: 10, d: 0.9, h: 7, color: OCRE, kind: 'arco' },
  { x: 22, z: -90, w: 7, d: 0.9, h: 7, color: OCRE, kind: 'arco' },
]

/**
 * Quarteirões ao norte do Largo de Bab al-Futuh (lote cairo-area-15000, #896): o trecho de Suq al-Laymun e
 * Shari' Bab al-Nasr até o fecho norte (meta final de 15000 m²), em escala real contra o herói de 1,74 m,
 * anexados sem alterar nenhuma das 113 caixas anteriores nem o traçado antigo.
 * - costas com costas atrás do fecho norte do Largo de Bab al-Futuh (z −111…−104, x −24…−11 e x 11.75…72,
 *   frente '-z'), sem fundo exposto; esquinas da al-Muizz voltadas para a rua ('+x' e '-x');
 * - via/alameda L-O de 8 m livres de ponta a ponta (z −119…−111): سوق الليمون (Suq al-Laymun, a oeste, aberta ao
 *   vale do Nilo) e شارع باب النصر (Shari' Bab al-Nasr, a leste), cruzadas pelo prolongamento norte da Shari' al-Muizz
 *   (x −5…5, 10 m desimpedidos até minZ = −126);
 * - fecho norte contínuo (z −126…−119, frente '+z' para a via; esquinas da al-Muizz voltadas para a rua);
 * - dois arcos (kind 'arco', só pilares colidem, vão livre 6,2 m) emolduram as bocas oeste (Suq al-Laymun, x −8)
 *   e leste (Shari' Bab al-Nasr, x 8.375) a partir do cruzamento da al-Muizz.
 */
const QUARTEIROES_BAB_AL_NASR: Box[] = [
  // O: costas com costas atrás do fecho norte do Largo de Bab al-Futuh (z −111…−104)
  ...fileiraLO(-107.5, 7, '-z', trechos(-24, -11, 6.5), 1),
  ...fileiraNS(-8, 6, '+x', [[-107.5, 7]]),
  ...fileiraNS(8.375, 6.75, '-x', [[-107.5, 7]]),
  ...fileiraLO(-107.5, 7, '-z', trechos(11.75, 72, 7.5), 1),
  // P: fecho norte junto às muralhas fatímidas (z −126…−119; esquinas da al-Muizz voltadas para a rua)
  ...fileiraLO(-122.5, 7, '+z', trechos(-24, -11, 6.5)),
  ...fileiraNS(-8, 6, '+x', [[-122.5, 7]], 1),
  ...fileiraNS(8.375, 6.75, '-x', [[-122.5, 7]], 1),
  ...fileiraLO(-122.5, 7, '+z', trechos(11.75, 72, 7.5)),
  // arcos nas bocas oeste (Suq al-Laymun) e leste (Shari' Bab al-Nasr) a partir da al-Muizz
  { x: -8, z: -115, w: 0.9, d: 8, h: 7, color: OCRE, kind: 'arco' },
  { x: 8.375, z: -115, w: 0.9, d: 8, h: 7, color: OCRE, kind: 'arco' },
]

/** Nomes estáveis dos marcos (testes e motor visual usam estes textos). */
export const CAIRO_NOMES = {
  qalawun: 'مجموعة قلاوون · Complexo de Qalawun',
  katkhuda: 'سبيل وكتاب كتخدا · Sabil-Kuttab de Katkhuda',
  ahwa: 'قهوة عم سيد · ahwa do ʿAmm Sayyid',
  arco: 'قوس · arco da al-Muizz',
} as const

export const cairoMapa: MapData = {
  estilo: 'egito',
  multidao: multidaoCairo,
  bounds: { minX: -24, maxX: 72, minZ: -126, maxZ: 32 },
  ground: '#cdb994',
  // Casario do motor visual (kit próprio do Cairo: mashrabiya, faixas ablaq, portas de madeira).
  kitCasas: ['cairo-casa1', 'cairo-casa2', 'cairo-casa3', 'cairo-casa4', 'cairo-casa5', 'cairo-casa6'],
  street: { x: 0, z: -14, w: 10, d: 88 },
  boxes: [
    // ── oeste (x < 0), do sul para o norte ──
    { x: -8.5, z: 23, w: 7, d: 8, floors: 3, color: CAL, kind: 'cairo', frente: '+x' },
    { x: -8.5, z: 14, w: 7, d: 8, floors: 3, color: POEIRA, kind: 'cairo', frente: '+x' },
    // a ahwa: porta para a rua (leste); o portal do interior fica no vestíbulo (cairo-interiores.ts)
    { x: -8.5, z: 4, w: 7, d: 8, floors: 2, color: OCRE, name: CAIRO_NOMES.ahwa, entry: 'east', kind: 'cairo', frente: '+x', modelo: { nome: 'cairo-ahwa', giro: 0 } },
    { x: -8.5, z: -4, w: 7, d: 7.5, floors: 3, color: ARENITO, kind: 'cairo', frente: '+x' },
    // Bayn al-Qasrayn: o Complexo de Qalawun (madrasa, mausoléu e bimaristan) toma a frente oeste da rua
    { x: -14, z: -20, w: 18, d: 22, h: 14, color: ARENITO, name: CAIRO_NOMES.qalawun, kind: 'mesquita', modelo: { nome: 'cairo-qalawun', giro: 0 } },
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
    { x: 8, z: -44, w: 6, d: 6.5, h: 10, color: PEDRA, name: CAIRO_NOMES.katkhuda, kind: 'mesquita', modelo: { nome: 'cairo-sabil-katkhuda', giro: Math.PI } },
    // arco pontudo atravessando a rua no fim do trecho: só os pilares bloqueiam
    { x: 0, z: -52, w: 10, d: 0.9, h: 7, color: OCRE, name: CAIRO_NOMES.arco, kind: 'arco' },
    ...QUARTEIROES_LESTE,
    ...QUARTEIROES_NORTE,
    ...QUARTEIROES_BAB_AL_NASR,
  ],
  props: [
    // mesa da ahwa na calçada, encostada na fachada (longe do eixo da rua)
    { x: -4.3, z: 10.5, kind: 'banco' },
    { x: 4.3, z: -2, kind: 'banco' },
    // largo do Khan: bancos e árvores no meio da praça, longe do caminho das fachadas
    { x: 28, z: -44.5, kind: 'banco' },
    { x: 40, z: -44.5, kind: 'arvore', r: 0.6 },
    { x: 52, z: -44.5, kind: 'banco' },
    { x: 64, z: -44.5, kind: 'arvore', r: 0.6 },
    // largo de Bab al-Futuh (norte): bancos e árvores alinhados com os quarteirões, fora dos eixos das ruas
    { x: -11, z: -92.5, kind: 'banco' },
    { x: 12, z: -92.5, kind: 'arvore', r: 0.6 },
    { x: 32, z: -92.5, kind: 'banco' },
    { x: 52, z: -92.5, kind: 'arvore', r: 0.6 },
    // alameda de Suq al-Laymun / Shari' Bab al-Nasr (extremo norte): bancos e árvores no eixo, longe das fachadas
    { x: -17.5, z: -115, kind: 'arvore', r: 0.6 },
    { x: 24, z: -115, kind: 'banco' },
    { x: 40, z: -115, kind: 'arvore', r: 0.6 },
    { x: 56, z: -115, kind: 'banco' },
  ],
  // O rumo inicial do herói é `anchors.lookAt` (pacote de cidade, #620): a ahwa do ʿAmm Sayyid, a oeste.
  anchors: { start: { x: 0, z: 24 }, lookAt: { x: -3.4, z: 7.4 } },
  // Horizonte em dados: o vale do Nilo aberto a oeste e o ocre do Muqattam a leste/sudeste (t3 lê).
  horizonte: {
    cristas: [
      { distancia: 350, cor: '#a8875c', perfil: [{ azimute: -70, altura: 0.35 }, { azimute: -20, altura: 0.55 }, { azimute: 30, altura: 0.3 }] },
      { distancia: 750, cor: '#c2a57c', perfil: [{ azimute: -90, altura: 0.5 }, { azimute: -30, altura: 0.8 }, { azimute: 40, altura: 0.4 }] },
      { distancia: 1300, cor: '#d9c7a4', perfil: [{ azimute: -110, altura: 0.4 }, { azimute: -45, altura: 0.65 }, { azimute: 60, altura: 0.3 }] },
    ],
    marco: { nome: 'Muqattam · المقطم', azimute: -45, altura: 0.7 },
    planicie: { nome: 'Vale do Nilo · وادي النيل', azimute: 180 },
  },
  labels: [
    { text: "شارع المعز · Shari' al-Muizz", at: { x: 0, z: 20 } },
    { text: 'قهوة · ahwa do ʿAmm Sayyid', at: { x: -4.4, z: 4 } },
    { text: 'مجموعة قلاوون · Complexo de Qalawun', at: { x: -4.4, z: -20 } },
    { text: 'سبيل كتخدا · Sabil-Kuttab de Katkhuda', at: { x: 4.4, z: -44 } },
    { text: 'محطة مصر · estação', at: { x: 2.5, z: 28 } },
    { text: 'سوق الصاغة · Suq al-Sagha', at: { x: 22, z: 10 } },
    { text: 'حارة الدرب الأصفر · Harat al-Darb al-Asfar', at: { x: 42, z: 0 } },
    { text: 'خان الخليلي · Khan el-Khalili', at: { x: 62, z: 0 } },
    { text: 'ساحة الخان · Largo do Khan', at: { x: 45, z: -44.5 } },
    { text: 'حارة الخرنفش · Harat al-Khurunfish', at: { x: -20.5, z: -81 } },
    { text: 'حارة الجمالية · Harat al-Gamaliyya', at: { x: 32, z: -70.5 } },
    { text: 'سوق النحاسين · Suq al-Nahhasin', at: { x: 22, z: -81 } },
    { text: 'ساحة باب الفتوح · Largo de Bab al-Futuh', at: { x: 42, z: -92.5 } },
    { text: 'سوق الليمون · Suq al-Laymun', at: { x: -14, z: -115 } },
    { text: "شارع باب النصر · Shari' Bab al-Nasr", at: { x: 48, z: -115 } },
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
  // ruas nomeadas (core/ruas.ts):
  // - lote 1 (#575): a شارع المعز · Shari' al-Muizz sai 2 m ao norte da estação محطة مصر (z 28), engloba o
  //   anchors.start (z 24) e sobe o eixo sul → norte diante da ahwa do ʿAmm Sayyid (oeste, z 4), do Complexo de
  //   Qalawun (oeste, z −20) e do Sabil-Kuttab de Katkhuda (leste, z −44), atravessa o vão livre do arco da al-Muizz
  //   (z −52, pilares em x ±4,55) e para 1,55 m ao norte dele (6 m antes de minZ). Faixa x ∈ [−2, 2] (4 m): fachadas
  //   em x = ±5 (calçadas de 3 m), bancos (−4,3, 10,5) e (4,3, −2) a 1,525 m, pilares do arco a 2,1 m, returnAt da
  //   ahwa (−3,8, 4) a 1,8 m. Textura repetida 40 × 2 (LADO_TEXTURA = 2).
  // - lote 2 (#907): o سوق الصاغة · Suq al-Sagha sai da faixa sul junto à estação (z 31, 1 m antes de maxZ = 32 e
  //   1,05 m ao sul da face sul do arco em z 29,95), atravessa o vão livre do arco sul (x 22, z 29,5, pilares com
  //   faces internas em x 19,4 e 24,6 a 1,1 m da faixa), passa pelo Omar na calçada oeste (20,3, 21 — a 0,2 m do
  //   meio-fio) e sobe o corredor de 7 m (fachadas em x 18,5 e 25,5; calçadas de 2 m) até desembocar no Largo do
  //   Khan (z −37, levando à Amira e à travessa de Katkhuda). Faixa x ∈ [20,5, 23,5] (68 m × 3 m), separada 18,5 m
  //   da Shari' al-Muizz. Textura repetida 34 × 1,5 (LADO_TEXTURA = 2).
  // - lote 3 (#969): o حارة الدرب الأصفر · Harat al-Darb al-Asfar sai da faixa sul junto à estação (z 31, 1 m antes
  //   de maxZ = 32 e 1,05 m ao sul da face sul do arco em z 29,95), atravessa o vão livre do arco sul (x 42, z 29,5,
  //   pilares com faces internas em x 39,4 e 44,6 a 1,1 m da faixa) e sobe o corredor de 7 m (fachadas em x 38,5 e
  //   45,5; calçadas de 2 m) até desembocar no Largo do Khan (z −37, levando à Amira e à travessa de Katkhuda).
  //   Faixa x ∈ [40,5, 43,5] (68 m × 3 m), separada 38,5 m da Shari' al-Muizz e 17 m do Suq al-Sagha. Textura
  //   repetida 34 × 1,5 (LADO_TEXTURA = 2).
  ruas: [
    { nome: "شارع المعز · Shari' al-Muizz", de: { x: 0, z: 26 }, ate: { x: 0, z: -54 }, largura: 4 },
    { nome: 'سوق الصاغة · Suq al-Sagha', de: { x: 22, z: 31 }, ate: { x: 22, z: -37 }, largura: 3 },
    { nome: 'حارة الدرب الأصفر · Harat al-Darb al-Asfar', de: { x: 42, z: 31 }, ate: { x: 42, z: -37 }, largura: 3 },
  ],
}
