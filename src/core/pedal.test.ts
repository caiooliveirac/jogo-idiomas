import { describe, expect, it } from 'vitest'
import { frenteDe, novoPedal, passoPedal, pedalar, rumoAte, type EstadoPedal } from './pedal.ts'
import type { Vec } from './types.ts'

const dt = 1 / 60
function simular(e: EstadoPedal, seg: number, cmd: (e: EstadoPedal, p: Vec) => { acelerar: number; frear: number; virar: number } | null, p: Vec = { x: 0, z: 0 }) {
  const rastro: Vec[] = []
  for (let t = 0; t < seg; t += dt) {
    const c = cmd(e, p)
    if (!c) break
    passoPedal(e, c, dt, (d, dir) => { p = { x: p.x + dir.x * d, z: p.z + dir.z * d }; return d })
    rastro.push(p)
  }
  return { p, rastro }
}

describe('bicicleta: física', () => {
  it('pedalando reto: passa de 4 m/s em menos de 5 s e nunca passa da máxima', () => {
    const e = novoPedal()
    let t4 = Infinity
    for (let t = 0; t < 20; t += dt) {
      passoPedal(e, { acelerar: 1, frear: 0, virar: 0 }, dt, d => d)
      if (e.v >= 4 && t4 === Infinity) t4 = t
      expect(e.v).toBeLessThanOrEqual(pedalar.vMax)
    }
    expect(t4).toBeLessThan(5)
  })

  it('soltando os pedais desacelera aos poucos (inércia) e o freio para em menos de 4 m a 5 m/s', () => {
    const e = { ...novoPedal(), v: 5 }
    passoPedal(e, { acelerar: 0, frear: 0, virar: 0 }, 1, d => d)
    expect(e.v).toBeGreaterThan(4.3)
    expect(e.pedalando).toBe(0)
    const f = { ...novoPedal(), v: 5 }
    let andou = 0
    while (f.v > 0) passoPedal(f, { acelerar: 0, frear: 1, virar: 0 }, dt, d => { andou += d; return d })
    expect(andou).toBeLessThan(4)
  })

  it('guidão fixo faz um círculo com raio de bicicleta de verdade (entre-eixos / tan) e inclina para dentro', () => {
    const e = { ...novoPedal(), v: 4 }
    // mantém 4 m/s e guidão leve à direita até estabilizar
    const { rastro } = simular(e, 12, () => ({ acelerar: e.v < 4 ? 1 : 0.35, frear: 0, virar: 0.5 }))
    const r = pedalar.entreEixos / Math.tan(e.guidao)
    // raio medido pelo rastro: maior distância entre pontos do último giro ≈ diâmetro
    const ult = rastro.slice(-Math.round((2 * Math.PI * r) / (e.v * dt)))
    let diam = 0
    for (const a of ult) for (const b of ult) diam = Math.max(diam, Math.hypot(a.x - b.x, a.z - b.z))
    expect(diam / 2).toBeGreaterThan(r * 0.85)
    expect(diam / 2).toBeLessThan(r * 1.15)
    expect(e.inclinacao).toBeGreaterThan(0)
    expect(e.inclinacao).toBeCloseTo(Math.atan((e.v * e.v) / (pedalar.g * r)), 1)
  })

  it('direção livre: chega a pontos em qualquer ângulo (não só 8 direções), sem passar do alvo', () => {
    for (const graus of [17, 37, 101, 163, -71, -142]) {
      const a = (graus * Math.PI) / 180, alvo = { x: Math.sin(a) * 25, z: Math.cos(a) * 25 }
      const e = novoPedal(0)
      const { p } = simular(e, 40, (s, pos) => rumoAte(s, pos, alvo))
      expect(Math.hypot(p.x - alvo.x, p.z - alvo.z), `${graus}°`).toBeLessThan(1.5)
    }
  })

  it('bater na parede tira quase toda a velocidade', () => {
    const e = { ...novoPedal(), v: 5 }
    passoPedal(e, { acelerar: 1, frear: 0, virar: 0 }, dt, () => 0)
    expect(e.v).toBeLessThan(2)
  })

  it('frente: rumo 0 olha para +Z e cresce para +X', () => {
    expect(frenteDe(0).z).toBeCloseTo(1)
    expect(frenteDe(Math.PI / 2).x).toBeCloseTo(1)
  })
})
