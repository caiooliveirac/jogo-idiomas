// Rotina de quem trabalha no balcão (ex.: Frau Hug): para numa ponta, anda até a outra, para de novo.
// Função pura do relógio de trabalho (`state.workClock`), que não corre durante o diálogo: por isso ela não salta
// de posição ao abrir nem ao fechar a conversa.
import type { Vec } from './types.ts'

export const rotina = { meiaVolta: 1.2, parada: 4, velocidade: 1.0 }

/** Posição, sentido do passo (+1/-1, 0 parada) e velocidade em m/s no instante `t` do trabalho. */
export function trabalho(at: Vec, t: number): { pos: Vec; sentido: number; velocidade: number } {
  const span = rotina.meiaVolta * 2
  const andar = span / rotina.velocidade
  const ciclo = 2 * (rotina.parada + andar)
  let u = ((t % ciclo) + ciclo) % ciclo
  // 0: parada à esquerda · andar para a direita · parada à direita · andar para a esquerda
  const trechos: [number, number][] = [[rotina.parada, 0], [andar, 1], [rotina.parada, 0], [andar, -1]]
  let x = -rotina.meiaVolta
  for (const [dur, dir] of trechos) {
    if (u < dur) {
      if (dir === 0) return { pos: { x: at.x + x, z: at.z }, sentido: 0, velocidade: 0 }
      // passo com saída e chegada suaves (smoothstep), sem tranco
      const k = u / dur
      const s = k * k * (3 - 2 * k)
      const v = 6 * k * (1 - k) * span / dur
      return { pos: { x: at.x + x + dir * span * s, z: at.z }, sentido: dir, velocidade: v }
    }
    u -= dur
    x += dir * span
  }
  return { pos: { x: at.x + x, z: at.z }, sentido: 0, velocidade: 0 }
}
