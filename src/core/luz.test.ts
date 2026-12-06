import { describe, expect, it } from 'vitest'
import { horaAtual, luzDaHora } from './luz.ts'

describe('luz pela hora', () => {
  it('dia claro sem lampião, noite com lampião e sol abaixo do horizonte', () => {
    expect(luzDaHora(12.5).noite).toBe(0)
    expect(luzDaHora(12.5).elevacao).toBeGreaterThan(15)
    expect(luzDaHora(23).noite).toBeCloseTo(1, 5)
    expect(luzDaHora(23).elevacao).toBeLessThan(0)
  })
  it('passa sem salto: nenhum minuto muda a intensidade do sol mais que 0,05', () => {
    for (let m = 0; m < 24 * 60; m++) {
      const a = luzDaHora(m / 60), b = luzDaHora((m + 1) / 60)
      expect(Math.abs(a.intensidadeSol - b.intensidadeSol)).toBeLessThan(0.05)
      expect(Math.abs(a.densidadeNevoa - b.densidadeNevoa)).toBeLessThan(0.001)
    }
  })
  it('névoa sempre discreta (some a ~30% só depois de 60 m ou mais, de dia)', () => {
    // FogExp2: visibilidade = exp(-(d·dens)²); a 40 m de dia a névoa cobre menos de 10%
    const dia = luzDaHora(13).densidadeNevoa
    expect(1 - Math.exp(-((40 * dia) ** 2))).toBeLessThan(0.1)
  })
  it('?hora= força a hora para ver noite ou manhã', () => {
    expect(horaAtual(0, '?hora=21.5')).toBe(21.5)
    expect(horaAtual(new Date(2026, 11, 6, 15, 30).getTime(), '')).toBeCloseTo(15.5, 5)
  })
})
