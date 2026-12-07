// Rotina de quem trabalha no balcão (ex.: Frau Hug): circula pelo trabalho com pausas de duração diferente —
// arruma a estante numa ponta, confere a vitrine no meio do caminho, atende no balcão na outra ponta e volta.
// Função pura do relógio de trabalho (`hugWork`), que não corre durante o diálogo: por isso ela não salta
// de posição ao abrir nem ao fechar a conversa. O ciclo total continua 2 × (parada + andar) (validador de interiores).
import type { Vec } from './types.ts'

export const rotina = { meiaVolta: 1.2, parada: 4, velocidade: 1.0 }

/** Onde ela está parada no ciclo: ponta negativa (estante), meio (vitrine) ou ponta positiva (balcão). */
export type PostoTrabalho = 'estante' | 'vitrine' | 'balcao'

/** Posição, sentido do passo (+1/-1, 0 parada), velocidade em m/s e posto (parada) no instante `t` do trabalho. */
export function trabalho(at: Vec, t: number): { pos: Vec; sentido: number; velocidade: number; posto?: PostoTrabalho } {
  const span = rotina.meiaVolta * 2
  const andar = span / rotina.velocidade
  const ciclo = 2 * (rotina.parada + andar)
  let u = ((t % ciclo) + ciclo) % ciclo
  // pausas desiguais (somam 2 × parada): estante curta, vitrine rápida no meio da ida, balcão demorado
  const pVitrine = rotina.parada * 0.4, pEstante = rotina.parada * 0.5, pBalcao = rotina.parada * 2 - pEstante - pVitrine
  // [duração, sentido, metros andados no trecho, posto]
  const trechos: [number, number, number, PostoTrabalho | undefined][] = [
    [pEstante, 0, 0, 'estante'], [andar / 2, 1, span / 2, undefined], [pVitrine, 0, 0, 'vitrine'],
    [andar / 2, 1, span / 2, undefined], [pBalcao, 0, 0, 'balcao'], [andar, -1, span, undefined],
  ]
  let x = -rotina.meiaVolta
  for (const [dur, dir, L, posto] of trechos) {
    if (u < dur) {
      if (dir === 0) return { pos: { x: at.x + x, z: at.z }, sentido: 0, velocidade: 0, posto }
      // passo com saída e chegada suaves (smoothstep), sem tranco
      const k = u / dur
      const s = k * k * (3 - 2 * k)
      const v = 6 * k * (1 - k) * L / dur
      return { pos: { x: at.x + x + dir * L * s, z: at.z }, sentido: dir, velocidade: v }
    }
    u -= dur
    x += dir * L
  }
  return { pos: { x: at.x + x, z: at.z }, sentido: 0, velocidade: 0, posto: 'estante' }
}
