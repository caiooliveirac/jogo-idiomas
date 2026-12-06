import { describe, expect, it } from 'vitest'
import { ronda } from './ronda.ts'
import { isBlocked, type MapData } from './map.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'

describe('ronda dos moradores', () => {
  const r = { pontos: [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 5 }], velocidade: 1.2, parada: 3 }

  it('sem salto: entre dois quadros a posição anda no máximo 1,5× a velocidade de cruzeiro', () => {
    const dt = 1 / 30
    let antes = ronda(r, 0).pos, maxV = 0
    for (let t = dt; t < 120; t += dt) {
      const p = ronda(r, t).pos
      maxV = Math.max(maxV, Math.hypot(p.x - antes.x, p.z - antes.z) / dt)
      antes = p
    }
    expect(maxV).toBeLessThanOrEqual(1.5 * r.velocidade + 1e-6)
  })

  it('para em cada ponto o tempo combinado, com velocidade zero, e é repetível pelo relógio', () => {
    expect(ronda(r, 1).velocidade).toBe(0)
    expect(ronda(r, 1).pos).toEqual(r.pontos[0])
    expect(ronda(r, 47.3)).toEqual(ronda(r, 47.3))
  })

  it('toda ronda de Freiburg passa só por chão livre (nem prédio, nem barraca, nem água)', () => {
    for (const n of freiburg.npcs) {
      if (!n.ronda) continue
      const ps = n.ronda.pontos
      for (let i = 0; i < ps.length; i++) {
        const a = ps[i], b = ps[(i + 1) % ps.length]
        for (let k = 0; k <= 50; k++) {
          const p = { x: a.x + (b.x - a.x) * k / 50, z: a.z + (b.z - a.z) * k / 50 }
          expect(isBlocked(freiburgMapa as MapData, p), `${n.id} trecho ${i} em ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(false)
        }
      }
    }
  })
})
