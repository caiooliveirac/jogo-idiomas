// Prova da animação na pele deformada (sem navegador). Pegaria o avatar torto do 1º preview:
// rosto a 100° da frente e canelas coladas (0,8% da altura) com clipes copiados sem retarget.
import { describe, expect, it } from 'vitest'
// @ts-expect-error script .mjs sem tipos
import { postura } from '../../scripts/postura.mjs'

const casos: [string, string | undefined][] = [['frau_hug', undefined], ['heroi_ele', 'frau_hug']]

describe('postura dos modelos animados', () => {
  for (const [modelo, clipsDe] of casos) {
    it(`${modelo}${clipsDe ? ` com clipes de ${clipsDe}` : ''}: rosto e pés para a frente, pernas separadas, pé no chão`, async () => {
      const r = await postura(modelo, clipsDe) as Record<string, { rostoGraus: number; pesGraus: number; separacaoPernas: number; peMaisBaixoM: [number, number] }>
      expect(Object.keys(r).sort()).toEqual(['Idle', 'Run', 'Walk'])
      for (const [clip, m] of Object.entries(r)) {
        expect(m.rostoGraus, `${clip} rosto`).toBeLessThanOrEqual(35)
        expect(m.pesGraus, `${clip} pés`).toBeLessThanOrEqual(60)
        expect(m.separacaoPernas, `${clip} pernas`).toBeGreaterThanOrEqual(0.06)
        expect(m.peMaisBaixoM[0], `${clip} afunda`).toBeGreaterThanOrEqual(-0.02)
        expect(m.peMaisBaixoM[1], `${clip} flutua`).toBeLessThanOrEqual(clip === 'Run' ? 0.12 : 0.04)
      }
    }, 240_000)
  }
})
