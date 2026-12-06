// Física da bicicleta do herói (pura, determinística, sem three.js nem DOM).
// Direção livre e contínua: o guidão vira aos poucos, a curva depende da velocidade (bicicleta de
// verdade: raio = entre-eixos / tan(guidão)), a inclinação sai da força centrípeta e há inércia,
// atrito e freio. Prova numérica em src/core/pedal.test.ts.
import type { Vec } from './types.ts'

export const pedalar = {
  entreEixos: 1.05,
  vMax: 6.2,
  /** m/s² pedalando forte */
  forca: 1.7,
  /** m/s² no freio */
  freio: 4.2,
  /** atrito de rolamento + ar: a = rolamento + ar·v² */
  rolamento: 0.12,
  ar: 0.022,
  /** guidão máximo (rad) parado e na velocidade máxima */
  guidaoParado: 0.62,
  guidaoRapido: 0.16,
  /** rad/s que o guidão gira */
  giroGuidao: 2.6,
  /** inclinação máxima (rad) e quanto segue a física por segundo */
  inclinacaoMax: 0.55,
  seguirInclinacao: 6,
  g: 9.81,
} as const

export interface EstadoPedal {
  rumo: number
  v: number
  guidao: number
  inclinacao: number
  /** quanto está pedalando agora (0–1): move a pedivela; 0 = roda livre (catraca) */
  pedalando: number
  /** distância rodada no total (m), para rodas e pedivela */
  rodado: number
}

export interface Comando {
  acelerar: number
  frear: number
  /** -1 (esquerda) a 1 (direita), do ponto de vista de quem pedala */
  virar: number
}

export function novoPedal(rumo = 0): EstadoPedal {
  return { rumo, v: 0, guidao: 0, inclinacao: 0, pedalando: 0, rodado: 0 }
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const aproxima = (x: number, alvo: number, passo: number) => (x < alvo ? Math.min(alvo, x + passo) : Math.max(alvo, x - passo))

/** Frente da bicicleta (rumo 0 = +Z, cresce girando para +X), como o resto do jogo. */
export const frenteDe = (rumo: number): Vec => ({ x: Math.sin(rumo), z: Math.cos(rumo) })

/**
 * Comando para ir até um ponto tocado na tela: vira na direção dele, pedala e freia ao chegar.
 * Devolve null quando já chegou (menos de 0,8 m).
 */
export function rumoAte(e: EstadoPedal, de: Vec, alvo: Vec): Comando | null {
  const dx = alvo.x - de.x, dz = alvo.z - de.z, d = Math.hypot(dx, dz)
  if (d < 0.8) return null
  let erro = Math.atan2(dx, dz) - e.rumo
  erro = Math.atan2(Math.sin(erro), Math.cos(erro))
  // distância de frenagem na velocidade atual
  const parar = (e.v * e.v) / (2 * pedalar.freio) + 0.6
  return {
    acelerar: d > parar && Math.abs(erro) < 1.2 ? 1 : 0.25,
    frear: d <= parar ? 1 : Math.abs(erro) > 1.6 && e.v > 2 ? 0.6 : 0,
    // virar à direita = rumo diminuindo? rumo cresce para +X; à direita de quem olha +Z fica −X
    virar: clamp(-erro * 1.8, -1, 1),
  }
}

/**
 * Um passo de física. `andar(distancia, direcao)` move o herói com a colisão do mapa e devolve quanto
 * de fato andou (bater num prédio freia a bicicleta).
 */
export function passoPedal(e: EstadoPedal, c: Comando, dt: number, andar: (dist: number, dir: Vec) => number) {
  const p = pedalar
  const frac = clamp(e.v / p.vMax, 0, 1)
  const maxGuidao = p.guidaoParado + (p.guidaoRapido - p.guidaoParado) * frac
  e.guidao = aproxima(e.guidao, clamp(c.virar, -1, 1) * maxGuidao, p.giroGuidao * dt)
  // força: pedalar perde força perto da velocidade máxima
  const pedal = clamp(c.acelerar, 0, 1) * p.forca * (1 - frac * frac)
  const resist = p.rolamento + p.ar * e.v * e.v + clamp(c.frear, 0, 1) * p.freio
  e.v = clamp(e.v + (pedal - resist) * dt, 0, p.vMax)
  e.pedalando = aproxima(e.pedalando, c.acelerar > 0.05 ? 1 : 0, dt * 5)
  // curva: velocidade angular = v·tan(guidão)/entre-eixos; virar à direita (guidão +) diminui o rumo
  const w = (e.v * Math.tan(e.guidao)) / p.entreEixos
  e.rumo -= w * dt
  e.rumo = Math.atan2(Math.sin(e.rumo), Math.cos(e.rumo))
  // inclinação de equilíbrio: tan(θ) = v·ω/g (para dentro da curva)
  const alvo = clamp(Math.atan((e.v * w) / p.g), -p.inclinacaoMax, p.inclinacaoMax)
  e.inclinacao += (alvo - e.inclinacao) * Math.min(1, p.seguirInclinacao * dt)
  const quer = e.v * dt
  if (quer > 0) {
    const foi = andar(quer, frenteDe(e.rumo))
    e.rodado += foi
    // bateu: perde quase toda a velocidade
    if (foi < quer * 0.5) e.v *= 0.25
  }
  return e
}
