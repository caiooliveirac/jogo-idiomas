// Rosto animável dos moradores principais (só dados): onde ficam olhos e boca, no espaço do osso
// Head de cada .glb, medido por raycast numa vista frontal do modelo (ver vault specs/rostos.md).
// Os modelos pintados (Meshy/Tripo) não têm ossos de rosto; o piscar e a fala são pálpebra e
// boca pintadas por cima, presas à cabeça. Amostra: Frau Hug (06/12) — se o Caio aprovar, o resto.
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
}
