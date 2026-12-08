// Rotina de quem trabalha no balcão (ex.: Frau Hug): circula pelo trabalho com pausas de duração diferente —
// arruma a estante numa ponta, confere a vitrine no meio do caminho, atende no balcão na outra ponta e volta.
// Função pura do relógio de trabalho (`state.workClock`), que não corre durante o diálogo: por isso ela não salta
// de posição ao abrir nem ao fechar a conversa. O ciclo total continua 2 × (parada + andar) (validador de interiores).
import type { Vec } from './types.ts'
import { rotinaRonda, type EstadoRotina, type PontoRonda, type Ronda } from './ronda.ts'

export const rotina = { meiaVolta: 1.2, parada: 4, velocidade: 1.0 }

/** Onde ela está parada no ciclo: ponta negativa (estante), meio (vitrine) ou ponta positiva (balcão). */
export type PostoBalcao = 'estante' | 'vitrine' | 'balcao'

/** Posição, sentido do passo (+1/-1, 0 parada), velocidade em m/s e posto (parada) no instante `t` do trabalho. */
export function trabalho(at: Vec, t: number): { pos: Vec; sentido: number; velocidade: number; posto?: PostoBalcao } {
  const span = rotina.meiaVolta * 2
  const andar = span / rotina.velocidade
  const ciclo = 2 * (rotina.parada + andar)
  let u = ((t % ciclo) + ciclo) % ciclo
  // pausas desiguais (somam 2 × parada): estante curta, vitrine rápida no meio da ida, balcão demorado
  const pVitrine = rotina.parada * 0.4, pEstante = rotina.parada * 0.5, pBalcao = rotina.parada * 2 - pEstante - pVitrine
  // [duração, sentido, metros andados no trecho, posto]
  const trechos: [number, number, number, PostoBalcao | undefined][] = [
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
