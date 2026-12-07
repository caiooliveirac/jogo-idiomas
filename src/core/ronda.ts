// Ronda de um morador pela cidade: percorre os pontos em laço, parando em cada um.
// Função pura do relógio (como `trabalho`): o mesmo instante dá a mesma posição, sem estado.
import type { Vec } from './types.ts'

export interface Ronda {
  pontos: Vec[]
  /** m/s andando */
  velocidade: number
  /** segundos parado em cada ponto */
  parada: number
  /** por ponto (mesma ordem de `pontos`): duração própria da parada e o que o morador faz/olha ali */
  paradas?: ParadaRonda[]
}

/** O que acontece numa parada da ronda: quanto dura, que lugar é (para o gesto) e para onde olha. */
export interface ParadaRonda {
  dur?: number
  /** rótulo do lugar para o motor de comportamento (ex.: 'barraca', 'fonte', 'vitrine') */
  lugar?: string
  /** ponto do mapa para onde vira durante a parada (a barraca, a fonte, a vitrine) */
  olhar?: Vec
}

export function ronda(r: Ronda, t: number): { pos: Vec; velocidade: number; dir: Vec; parado: number; ponto: number } {
  const n = r.pontos.length
  if (n < 2) return { pos: r.pontos[0] ?? { x: 0, z: 0 }, velocidade: 0, dir: { x: 0, z: 1 }, parado: 0, ponto: 0 }
  const trechos = r.pontos.map((a, i) => {
    const b = r.pontos[(i + 1) % n]
    return { a, b, L: Math.hypot(b.x - a.x, b.z - a.z) }
  })
  const parada = (i: number) => r.paradas?.[i]?.dur ?? r.parada
  const ciclo = trechos.reduce((s, x, i) => s + parada(i) + x.L / r.velocidade, 0)
  let u = ((t % ciclo) + ciclo) % ciclo
  for (const [i, { a, b, L }] of trechos.entries()) {
    const dir = { x: (b.x - a.x) / (L || 1), z: (b.z - a.z) / (L || 1) }
    if (u < parada(i)) return { pos: a, velocidade: 0, dir, parado: u, ponto: i }
    u -= parada(i)
    const dur = L / r.velocidade
    if (u < dur) {
      // saída e chegada suaves (smoothstep), sem tranco
      const k = u / dur, s = k * k * (3 - 2 * k)
      return { pos: { x: a.x + (b.x - a.x) * s, z: a.z + (b.z - a.z) * s }, velocidade: (6 * k * (1 - k) * L) / dur, dir, parado: 0, ponto: i }
    }
    u -= dur
  }
  return { pos: r.pontos[0], velocidade: 0, dir: { x: 0, z: 1 }, parado: 0, ponto: 0 }
}

/** Duração do laço inteiro (s). */
export function cicloRonda(r: Ronda): number {
  const n = r.pontos.length
  if (n < 2) return 0
  return r.pontos.reduce((s, a, i) => {
    const b = r.pontos[(i + 1) % n]
    return s + (r.paradas?.[i]?.dur ?? r.parada) + Math.hypot(b.x - a.x, b.z - a.z) / r.velocidade
  }, 0)
}
