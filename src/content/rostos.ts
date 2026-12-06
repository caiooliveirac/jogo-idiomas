// Rosto animável dos moradores principais (só dados): onde ficam olhos e boca, no espaço do osso
// Head de cada .glb, medido por raycast numa vista frontal do modelo (ver vault specs/rostos.md).
// Os modelos pintados (Meshy/Tripo) não têm ossos de rosto; o piscar e a fala são pálpebra e
// boca pintadas por cima, presas à cabeça. Frau Hug aprovada pelo Caio (06/12); demais medidos no mesmo dia.
export interface RostoDef {
  /** centro de cada olho e normal da pele ali (espaço local do osso Head) */
  olhos: { centro: [number, number, number]; normal: [number, number, number] }[]
  /** meia-largura e meia-altura do olho (m) */
  raioOlho: [number, number]
  boca: { centro: [number, number, number]; normal: [number, number, number]; largura: number; altura: number }
  pele: string
  labio: string
  cilios: string
}

export const rostos: Record<string, RostoDef> = {
  frau_hug: {
    olhos: [
      { centro: [-0.0376, 0.1488, 0.078], normal: [0.253, 0.106, 0.962] },
      { centro: [0.0402, 0.162, 0.0639], normal: [-0.086, 0.188, 0.978] },
    ],
    raioOlho: [0.0145, 0.0172],
    boca: { centro: [0.0146, 0.0757, 0.0896], normal: [0.141, 0.032, 0.989], largura: 0.08, altura: 0.04 },
    pele: '#eea77c',
    labio: '#a4503f',
    cilios: '#4a3426',
  },
  lena: {
    olhos: [
      { centro: [0.0592,0.0659,0.0268], normal: [0.955,0.293,-0.038] },
      { centro: [0.0508,0.0669,-0.035], normal: [0.985,0.158,-0.074] },
    ],
    raioOlho: [0.0108, 0.0098],
    boca: { centro: [0.0779,0.0179,-0.0049], normal: [0.833,-0.552,0.035], largura: 0.0442, altura: 0.0123 },
    pele: '#ec9a54', labio: '#9a4a3c', cilios: '#3e2a20',
  },
  heroi_ele: {
    olhos: [
      { centro: [0.0566,0.07,0.0253], normal: [0.999,0.037,-0.036] },
      { centro: [0.0499,0.0699,-0.032], normal: [0.986,0.035,-0.165] },
    ],
    raioOlho: [0.0131, 0.0131],
    boca: { centro: [0.0821,0.0234,0.003], normal: [0.924,-0.223,0.309], largura: 0.0524, altura: 0.0144 },
    pele: '#e58e42', labio: '#9a4a3c', cilios: '#3e2a20',
  },
  jonas_hoffmann: {
    olhos: [
      { centro: [0.0609,0.0705,0.0282], normal: [0.993,0.1,0.061] },
      { centro: [0.0536,0.0704,-0.0267], normal: [0.918,0.181,-0.354] },
    ],
    raioOlho: [0.0118, 0.0106],
    boca: { centro: [0.0843,0.029,-0.0028], normal: [0.991,0.097,-0.094], largura: 0.0471, altura: 0.0118 },
    pele: '#ee9045', labio: '#9a4a3c', cilios: '#3e2a20',
  },
  sommer: {
    olhos: [
      { centro: [0.0605,0.0786,0.0136], normal: [0.972,0.233,0.028] },
      { centro: [0.0433,0.0772,-0.0393], normal: [0.78,0.564,-0.271] },
    ],
    raioOlho: [0.0122, 0.0083],
    boca: { centro: [0.0797,0.029,-0.0118], normal: [0.843,-0.536,0.044], largura: 0.0390, altura: 0.0100 },
    pele: '#e5975e', labio: '#9a4a3c', cilios: '#3e2a20',
  },
  meier: {
    olhos: [
      { centro: [0.0554,0.0784,0.017], normal: [0.901,0.368,-0.231] },
      { centro: [0.0383,0.0802,-0.0372], normal: [0.947,0.268,-0.178] },
    ],
    raioOlho: [0.0108, 0.0098],
    boca: { centro: [0.0884,0.0348,-0.0207], normal: [0.347,-0.596,-0.724], largura: 0.0344, altura: 0.0108 },
    pele: '#e59146', labio: '#9a4a3c', cilios: '#3e2a20',
  },
  joris: {
    olhos: [
      { centro: [0.0603,0.0703,0.0321], normal: [0.972,0.167,0.165] },
      { centro: [0.0525,0.0701,-0.0276], normal: [0.969,0.063,-0.238] },
    ],
    raioOlho: [0.0118, 0.0111],
    boca: { centro: [0.0839,0.0283,-0.0018], normal: [1,-0.007,-0.023], largura: 0.0458, altura: 0.0118 },
    pele: '#ec9246', labio: '#9a4a3c', cilios: '#3e2a20',
  },
  seidel: {
    olhos: [
      { centro: [0.0613,0.0647,0.0219], normal: [0.997,-0.051,0.054] },
      { centro: [0.0558,0.0647,-0.0267], normal: [0.972,0.226,0.058] },
    ],
    raioOlho: [0.0111, 0.0100],
    boca: { centro: [0.0867,0.0215,-0.004], normal: [0.989,0.103,0.105], largura: 0.0390, altura: 0.0100 },
    pele: '#e78946', labio: '#9a4a3c', cilios: '#3e2a20',
  },
  lenz: {
    olhos: [
      { centro: [0.0666,0.0828,0.0143], normal: [0.973,0.079,-0.216] },
      { centro: [0.0512,0.0821,-0.041], normal: [0.967,0.129,-0.218] },
    ],
    raioOlho: [0.0101, 0.0092],
    boca: { centro: [0.0924,0.0404,-0.0179], normal: [0.998,-0.033,-0.054], largura: 0.0367, altura: 0.0092 },
    pele: '#eea262', labio: '#9a4a3c', cilios: '#3e2a20',
  },
  mia: {
    olhos: [
      { centro: [-0.0257,0.0787,0.0678], normal: [0.027,0.297,0.954] },
      { centro: [0.0345,0.0831,0.063], normal: [0.143,0.427,0.893] },
    ],
    raioOlho: [0.0117, 0.0065],
    boca: { centro: [0.0085,0.0272,0.0802], normal: [-0.031,0.855,0.518], largura: 0.0455, altura: 0.0143 },
    pele: '#e0b19b', labio: '#9a4a3c', cilios: '#3e2a20',
  },
  yilmaz: {
    olhos: [
      { centro: [-0.0429,0.141,0.0838], normal: [0.224,0.244,0.943] },
      { centro: [0.0503,0.149,0.0663], normal: [-0.222,-0.15,0.963] },
    ],
    raioOlho: [0.0244, 0.0223],
    boca: { centro: [0.0144,0.0595,0.0992], normal: [-0.099,-0.021,0.995], largura: 0.1016, altura: 0.0457 },
    pele: '#e0ab86', labio: '#9a4a3c', cilios: '#3e2a20',
  },
  mia_diorama: {
    olhos: [
      { centro: [0.1438,0.087,0.0087], normal: [0.969,0.238,0.067] },
      { centro: [0.1268,0.0886,-0.0616], normal: [0.845,0.363,-0.393] },
    ],
    raioOlho: [0.0136, 0.0119],
    boca: { centro: [0.1618,0.046,-0.0325], normal: [0.806,0.59,-0.045], largura: 0.0468, altura: 0.0106 },
    pele: '#e89846', labio: '#9a4a3c', cilios: '#3e2a20',
  },
}
