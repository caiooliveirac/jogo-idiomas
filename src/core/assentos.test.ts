import { describe, expect, it } from 'vitest'
import { assentoPerto, assentos, comoSentar } from './assentos.ts'
import { iniciarAcao, moveu, novaAcao, sentar } from './acao.ts'
import { isBlocked, type MapData } from './map.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'

const mapa = freiburgMapa as MapData

describe('sentar nos bancos', () => {
  it('Freiburg tem bancos; cada um dá dois lugares e quem levanta fica em chão livre', () => {
    const l = assentos(mapa)
    expect(l.length).toBeGreaterThanOrEqual(8)
    for (const a of l) for (const lado of [1, -1]) {
      const c = comoSentar(a, { x: a.pos.x, z: a.pos.z + lado })
      expect(isBlocked(mapa, c.levantar), `${a.pos.x},${a.pos.z}`).toBe(false)
      expect(c.rumo).toBe(lado > 0 ? 0 : Math.PI)
    }
  })

  it('só senta perto (≤ 1,6 m), a pé e sem outra ação; andar levanta no lugar livre', () => {
    const l = assentos(mapa), a = l[0]
    expect(assentoPerto(l, { x: a.pos.x + 5, z: a.pos.z })).toBeNull()
    const e = novaAcao(), c = comoSentar(a, { x: a.pos.x, z: a.pos.z + 1 })
    expect(sentar(e, { pos: a.pos, altura: a.altura, ...c })).toBe(true)
    expect(iniciarAcao(e, 'pular', 10)).toBe(false)
    expect(iniciarAcao(e, 'gesto', 10, 'acenar')).toBe(true)
    expect(moveu(e)).toEqual(c.levantar)
    expect(e.sentado).toBeNull()
  })
})
