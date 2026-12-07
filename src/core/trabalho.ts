// Rotina de quem trabalha no balcão (ex.: Frau Hug): para numa ponta, anda até a outra, para de novo.
// Função pura do relógio de trabalho (`hugWork`), que não corre durante o diálogo: por isso ela não salta
// de posição ao abrir nem ao fechar a conversa.
import type { Vec } from './types.ts'
import { rotinaRonda, type EstadoRotina, type PontoRonda, type Ronda } from './ronda.ts'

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

// ── Circulação por postos de trabalho ─────────────────────────────────────────────────────────────
// Quem atende (padaria, barraca) não só vai e vem num eixo: circula entre postos (balcão, estante,
// forno, vitrine), para em cada um olhando para o que faz, e a volta muda de ordem e de ritmo.

/** Posto de trabalho: um ponto de parada com lugar, olhar e duração próprios. */
export type PostoTrabalho = PontoRonda

export interface RotinaTrabalho {
  postos: PostoTrabalho[]
  /** m/s entre postos (padrão: `rotina.velocidade`, a mesma do clipe da Frau Hug) */
  velocidade?: number
  /** parada padrão em cada posto (padrão: `rotina.parada`) */
  parada?: number
  /** 'laco' (A→B→C→A) ou 'vaivem' (A→B→C→B→A); padrão: vaivem, que nunca corta por trás do balcão */
  ordem?: 'laco' | 'vaivem'
}

const comoRonda = new WeakMap<RotinaTrabalho, Ronda>()
/** A rotina de trabalho como ronda (o motor de passos é um só). */
export function rondaDoTrabalho(rt: RotinaTrabalho): Ronda {
  let r = comoRonda.get(rt)
  if (!r) {
    const ps = rt.postos
    const pontos = (rt.ordem ?? 'vaivem') === 'vaivem' && ps.length > 2 ? [...ps, ...ps.slice(1, -1).reverse()] : ps
    r = { pontos, velocidade: rt.velocidade ?? rotina.velocidade, parada: rt.parada ?? rotina.parada }
    comoRonda.set(rt, r)
  }
  return r
}

/** Estado da circulação no instante `t` do relógio de trabalho (mesmo motor e mesmo estado rico da ronda). */
export function trabalhoRotina(rt: RotinaTrabalho, t: number, semente = 0): EstadoRotina {
  return rotinaRonda(rondaDoTrabalho(rt), t, semente)
}
