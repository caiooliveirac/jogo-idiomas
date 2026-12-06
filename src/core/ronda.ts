// Ronda de um morador pela cidade: percorre os pontos em laço, parando em cada um.
// Função pura do relógio (como `trabalho`): o mesmo instante dá a mesma posição, sem estado.
import type { Vec } from './types.ts'

export interface Ronda {
  pontos: Vec[]
  /** m/s andando */
  velocidade: number
  /** segundos parado em cada ponto */
  parada: number
}

export function ronda(r: Ronda, t: number): { pos: Vec; velocidade: number; dir: Vec; parado: number } {
  const n = r.pontos.length
  if (n < 2) return { pos: r.pontos[0] ?? { x: 0, z: 0 }, velocidade: 0, dir: { x: 0, z: 1 }, parado: 0 }
  const trechos = r.pontos.map((a, i) => {
    const b = r.pontos[(i + 1) % n]
    return { a, b, L: Math.hypot(b.x - a.x, b.z - a.z) }
  })
  const ciclo = trechos.reduce((s, x) => s + r.parada + x.L / r.velocidade, 0)
  let u = ((t % ciclo) + ciclo) % ciclo
  for (const { a, b, L } of trechos) {
    const dir = { x: (b.x - a.x) / (L || 1), z: (b.z - a.z) / (L || 1) }
    if (u < r.parada) return { pos: a, velocidade: 0, dir, parado: u }
    u -= r.parada
    const dur = L / r.velocidade
    if (u < dur) {
      // saída e chegada suaves (smoothstep), sem tranco
      const k = u / dur, s = k * k * (3 - 2 * k)
      return { pos: { x: a.x + (b.x - a.x) * s, z: a.z + (b.z - a.z) * s }, velocidade: (6 * k * (1 - k) * L) / dur, dir, parado: 0 }
    }
    u -= dur
  }
  return { pos: r.pontos[0], velocidade: 0, dir: { x: 0, z: 1 }, parado: 0 }
}
