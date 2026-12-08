// Estações de trem: volume físico do pavilhão de cada cidade, indexado por `station.id`.
// Os mapas (`stations`, `boxes`) não mudam: o pavilhão fica ao lado do ponto da estação (`st.at`),
// que continua livre para o jogador chegar e abrir o painel de viagem. Código puro, sem DOM.
import type { MapData } from './map.ts'
import type { Solid } from './entrada.ts'
import type { Vec } from './types.ts'

export type FrenteEstacao = '+x' | '-x' | '+z' | '-z'

/** Pavilhão da estação: centro absoluto (m), pegada `w` (eixo x) × `d` (eixo z), altura do corpo `h`,
 * altura total com torre/cúpula/telhado `topo`, frente voltada para a rua e balanço da marquise. */
export interface PavilhaoEstacao {
  centro: Vec
  w: number
  d: number
  h: number
  topo: number
  frente: FrenteEstacao
  /** Quanto a marquise/beiral avança da fachada sobre a calçada (passa-se por baixo). */
  marquise: number
}

/** Medidas conferidas contra caixas, ruas nomeadas, moradores e rotas de cada mapa (core/estacoes.test.ts). */
export const PAVILHOES: Record<string, PavilhaoEstacao> = {
  // Freiburg: área livre a oeste da praça central (x ∈ [-58, -49.5]); frente para +x.
  freiburg: { centro: { x: -54, z: 8.5 }, w: 7, d: 8, h: 5.2, topo: 8.6, frente: '+x', marquise: 1.8 },
  // Strasbourg: entre a Rue des Moulins e a Camille (x ∈ [-33.5, -29]); frente para +x.
  strasbourg: { centro: { x: -31.4, z: 8.85 }, w: 4, d: 6.2, h: 4.6, topo: 5.6, frente: '+x', marquise: 1.4 },
  // Kyoto: oeste de Sannenzaka (x ∈ [-34, -29.2]); frente para +x.
  kyoto: { centro: { x: -31.6, z: 4 }, w: 4.6, d: 7.6, h: 5.6, topo: 6.2, frente: '+x', marquise: 1.2 },
  // Cairo: no terreno livre a oeste do eixo da al-Muizz (x = 0 segue livre até z = 31, cairo-mapa.test),
  // entre a casa de esquina (z ≤ 27) e o limite sul (maxZ = 32); frente para +x, olhando a rua e o ponto da estação.
  cairo: { centro: { x: -5.1, z: 29.6 }, w: 7.4, d: 4.4, h: 4.8, topo: 7.4, frente: '+x', marquise: 0 },
  // Xi'an: borda sul do 站前街, deixando o corredor z ∈ [29, 34.2] e um beco de 1,6 m até as portas
  // das lojas do sul (z = 38); frente para -z (Beiyuanmen).
  xian: { centro: { x: -3, z: 35.3 }, w: 7, d: 2.2, h: 4.4, topo: 6.6, frente: '-z', marquise: 0.9 },
  // Dublin: Connolly Station ao norte do Liffey (mesmos valores de PAVILHAO_DUBLIN em content/dublin-mapa.ts).
  dublin: { centro: { x: 32, z: -48 }, w: 9.2, d: 5.0, h: 5.0, topo: 8.2, frente: '+z', marquise: 1.1 },
}

/** Rotação em y que leva a frente padrão de um modelo (+z) para a frente do pavilhão. */
export function giroEstacao(frente: FrenteEstacao): number {
  return { '+z': 0, '+x': Math.PI / 2, '-z': Math.PI, '-x': -Math.PI / 2 }[frente]
}

/** Vetor unitário da frente (para onde a fachada olha). */
export function direcaoFrente(frente: FrenteEstacao): Vec {
  return { '+x': { x: 1, z: 0 }, '-x': { x: -1, z: 0 }, '+z': { x: 0, z: 1 }, '-z': { x: 0, z: -1 } }[frente]
}

export function pavilhaoDe(id: string): PavilhaoEstacao | undefined {
  return PAVILHOES[id]
}

/** Pavilhões das estações do mapa (estação sem pavilhão conhecido não gera volume). */
export function pavilhoes(map: MapData): { id: string; at: Vec; label: string; pav: PavilhaoEstacao }[] {
  return (map.stations ?? []).flatMap(st => {
    const pav = PAVILHOES[st.id]
    return pav ? [{ ...st, pav }] : []
  })
}

/** Sólido pedestre de cada pavilhão: o corpo inteiro (não se entra no prédio; a viagem abre no `st.at`). */
export function stationSolids(map: MapData): Solid[] {
  return pavilhoes(map).map(({ pav }) => ({ x: pav.centro.x, z: pav.centro.z, w: pav.w, d: pav.d, bottom: 0, top: pav.topo }))
}

/** Volumes de oclusão de câmera: o corpo e a laje da marquise sobre a calçada. */
export function stationCameraSolids(map: MapData): Solid[] {
  const out: Solid[] = []
  for (const { pav } of pavilhoes(map)) {
    out.push({ x: pav.centro.x, z: pav.centro.z, w: pav.w, d: pav.d, bottom: 0, top: pav.topo })
    if (pav.marquise > 0) {
      const f = direcaoFrente(pav.frente), alongX = f.x !== 0
      const meio = (alongX ? pav.w : pav.d) / 2 + pav.marquise / 2
      out.push({
        x: pav.centro.x + f.x * meio, z: pav.centro.z + f.z * meio,
        w: alongX ? pav.marquise : pav.w, d: alongX ? pav.d : pav.marquise,
        bottom: Math.min(2.6, pav.h - 0.3), top: Math.min(2.6, pav.h - 0.3) + 0.25,
      })
    }
  }
  return out
}
