import { describe, expect, it } from 'vitest'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { horaAtual, luzDaHora, type AmbienteLuz } from './luz.ts'

const FREIBURG = freiburgMapa.ambiente!.luz!
const STRASBOURG = strasbourgMapa.ambiente!.luz!
const KYOTO = kyotoMapa.ambiente!.luz!
const XIAN = xianMapa.ambiente!.luz!
const CAIRO = cairoMapa.ambiente!.luz!
const OUTRA: AmbienteLuz = { corSol: '#fff4e6', intensidadeSol: 0.9, ceuHemi: '#d6e2f0', corNevoa: '#d8dde4', densidadeNevoa: 1.2, exposicao: 0.95, elevacao: 3 }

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

describe('luz com perfil da cidade (MapData.ambiente.luz)', () => {
  it('sem perfil (ou perfil vazio), a luz é exatamente a de sempre', () => {
    for (let m = 0; m < 24 * 60; m += 7) {
      expect(luzDaHora(m / 60, undefined)).toEqual(luzDaHora(m / 60))
      expect(luzDaHora(m / 60, {})).toEqual(luzDaHora(m / 60))
    }
    expect(luzDaHora(15)).toMatchObject({ corSol: '#ffd9a0', intensidadeSol: 2.3, ceuHemi: '#bfd8e8', exposicao: 0.88, densidadeNevoa: 0.005 })
  })
  it('dois perfis dão luzes diferentes de dia', () => {
    for (const h of [10, 12.5, 15]) {
      const p = luzDaHora(h), fr = luzDaHora(h, FREIBURG), ou = luzDaHora(h, OUTRA)
      for (const [a, b] of [[fr, p], [fr, ou], [ou, p]]) {
        expect(a).not.toEqual(b)
        expect(a.corSol).not.toBe(b.corSol)
        expect(a.corNevoa).not.toBe(b.corNevoa)
        expect(a.exposicao).not.toBeCloseTo(b.exposicao, 4)
      }
    }
    expect(luzDaHora(13, OUTRA).elevacao).toBeCloseTo(luzDaHora(13).elevacao + 3, 5)
  })
  it('a noite e os lampiões são os mesmos em toda cidade', () => {
    expect(luzDaHora(23, FREIBURG)).toEqual(luzDaHora(23))
    expect(luzDaHora(21, OUTRA)).toEqual(luzDaHora(21))
    // na madrugada clareando o perfil entra aos poucos: perto da noite plena, quase nada
    expect(Math.abs(luzDaHora(2, OUTRA).exposicao - luzDaHora(2).exposicao)).toBeLessThan(0.02)
  })
  it('com o perfil de Freiburg passa sem salto minuto a minuto', () => {
    for (let m = 0; m < 24 * 60; m++) {
      const a = luzDaHora(m / 60, FREIBURG), b = luzDaHora((m + 1) / 60, FREIBURG)
      expect(Math.abs(a.intensidadeSol - b.intensidadeSol)).toBeLessThan(0.05)
      expect(Math.abs(a.densidadeNevoa - b.densidadeNevoa)).toBeLessThan(0.001)
      expect(Math.abs(a.exposicao - b.exposicao)).toBeLessThan(0.02)
      expect(Math.abs(a.elevacao - b.elevacao)).toBeLessThan(0.5)
    }
  })
  it('com um segundo perfil distinto também passa sem salto minuto a minuto', () => {
    for (let m = 0; m < 24 * 60; m++) {
      const a = luzDaHora(m / 60, OUTRA), b = luzDaHora((m + 1) / 60, OUTRA)
      expect(Math.abs(a.intensidadeSol - b.intensidadeSol)).toBeLessThan(0.05)
      expect(Math.abs(a.densidadeNevoa - b.densidadeNevoa)).toBeLessThan(0.001)
      expect(Math.abs(a.exposicao - b.exposicao)).toBeLessThan(0.02)
      expect(Math.abs(a.elevacao - b.elevacao)).toBeLessThan(0.5)
    }
  })
  it('perfil forte (peso 1, escalas e deslocamentos grandes) continua suave e não mexe na noite', () => {
    // blindagem do contrato para as próximas cidades: ajustes maiores não podem introduzir salto
    const FORTE: AmbienteLuz = { peso: 1, elevacao: 8, azimute: 20, corSol: '#ffdf9f', intensidadeSol: 1.4, ceuHemi: '#dceaf5', chaoHemi: '#a08060', intensidadeHemi: 1.2, corNevoa: '#f0e0c0', densidadeNevoa: 0.6, exposicao: 1.1 }
    for (let m = 0; m < 24 * 60; m++) {
      const a = luzDaHora(m / 60, FORTE), b = luzDaHora((m + 1) / 60, FORTE)
      expect(Math.abs(a.intensidadeSol - b.intensidadeSol)).toBeLessThan(0.05)
      expect(Math.abs(a.densidadeNevoa - b.densidadeNevoa)).toBeLessThan(0.001)
      expect(Math.abs(a.exposicao - b.exposicao)).toBeLessThan(0.02)
      expect(Math.abs(a.elevacao - b.elevacao)).toBeLessThan(0.5)
    }
    expect(luzDaHora(23, FORTE)).toEqual(luzDaHora(23))
    expect(luzDaHora(0, FORTE)).toEqual(luzDaHora(0))
    expect(luzDaHora(15, FORTE)).not.toEqual(luzDaHora(15))
  })
  it('névoa de Freiburg continua discreta de dia', () => {
    for (const h of [10, 13, 15]) {
      const dens = luzDaHora(h, FREIBURG).densidadeNevoa
      expect(1 - Math.exp(-((40 * dens) ** 2))).toBeLessThan(0.1)
    }
  })
  it('Strasbourg e Freiburg (perfis reais) dão luzes diferentes entre si e do padrão de dia', () => {
    for (const h of [10, 12.5, 15]) {
      const p = luzDaHora(h), fr = luzDaHora(h, FREIBURG), st = luzDaHora(h, STRASBOURG)
      for (const [a, b] of [[st, p], [st, fr]]) {
        expect(a).not.toEqual(b)
        expect(a.corSol, `corSol ${h}h`).not.toBe(b.corSol)
        expect(a.ceuHemi, `ceuHemi ${h}h`).not.toBe(b.ceuHemi)
        expect(a.chaoHemi, `chaoHemi ${h}h`).not.toBe(b.chaoHemi)
        expect(a.corNevoa, `corNevoa ${h}h`).not.toBe(b.corNevoa)
        expect(a.intensidadeSol).not.toBeCloseTo(b.intensidadeSol, 4)
        expect(a.densidadeNevoa).not.toBeCloseTo(b.densidadeNevoa, 6)
        expect(a.exposicao).not.toBeCloseTo(b.exposicao, 4)
        expect(a.azimute).not.toBeCloseTo(b.azimute, 4)
      }
    }
  })
  it('à noite Strasbourg segue o ciclo comum (lua e lampiões iguais)', () => {
    expect(luzDaHora(23, STRASBOURG)).toEqual(luzDaHora(23))
    expect(luzDaHora(0, STRASBOURG)).toEqual(luzDaHora(0))
  })
  it('com o perfil de Strasbourg passa sem salto minuto a minuto', () => {
    for (let m = 0; m < 24 * 60; m++) {
      const a = luzDaHora(m / 60, STRASBOURG), b = luzDaHora((m + 1) / 60, STRASBOURG)
      expect(Math.abs(a.intensidadeSol - b.intensidadeSol)).toBeLessThan(0.05)
      expect(Math.abs(a.densidadeNevoa - b.densidadeNevoa)).toBeLessThan(0.001)
      expect(Math.abs(a.exposicao - b.exposicao)).toBeLessThan(0.02)
      expect(Math.abs(a.elevacao - b.elevacao)).toBeLessThan(0.5)
    }
  })
  it('a bruma do Ill em Strasbourg é mais densa que a padrão, mas continua discreta de dia', () => {
    for (const h of [10, 13, 15]) {
      const dens = luzDaHora(h, STRASBOURG).densidadeNevoa
      expect(dens).toBeGreaterThan(luzDaHora(h).densidadeNevoa)
      expect(1 - Math.exp(-((40 * dens) ** 2))).toBeLessThan(0.1)
    }
  })
  it('Kyoto (perfil real) dá luz diferente de Freiburg, Strasbourg e do padrão de dia, com sol mais alto e azimute próprio', () => {
    for (const h of [10, 12.5, 15]) {
      const p = luzDaHora(h), fr = luzDaHora(h, FREIBURG), st = luzDaHora(h, STRASBOURG), ky = luzDaHora(h, KYOTO)
      for (const b of [p, fr, st]) {
        expect(ky).not.toEqual(b)
        expect(ky.corSol, `corSol ${h}h`).not.toBe(b.corSol)
        expect(ky.ceuHemi, `ceuHemi ${h}h`).not.toBe(b.ceuHemi)
        expect(ky.chaoHemi, `chaoHemi ${h}h`).not.toBe(b.chaoHemi)
        expect(ky.corNevoa, `corNevoa ${h}h`).not.toBe(b.corNevoa)
        expect(ky.intensidadeSol).not.toBeCloseTo(b.intensidadeSol, 4)
        expect(ky.intensidadeHemi).not.toBeCloseTo(b.intensidadeHemi, 4)
        expect(ky.densidadeNevoa).not.toBeCloseTo(b.densidadeNevoa, 6)
        expect(ky.exposicao).not.toBeCloseTo(b.exposicao, 4)
        expect(ky.elevacao).toBeGreaterThan(b.elevacao) // ~35°N: sol mais alto
        expect(ky.azimute).not.toBeCloseTo(b.azimute, 4)
      }
    }
  })
  it('à noite Kyoto segue o ciclo comum (lua e lampiões iguais)', () => {
    expect(luzDaHora(23, KYOTO)).toEqual(luzDaHora(23))
    expect(luzDaHora(0, KYOTO)).toEqual(luzDaHora(0))
  })
  it('com o perfil de Kyoto passa sem salto minuto a minuto', () => {
    for (let m = 0; m < 24 * 60; m++) {
      const a = luzDaHora(m / 60, KYOTO), b = luzDaHora((m + 1) / 60, KYOTO)
      expect(Math.abs(a.intensidadeSol - b.intensidadeSol)).toBeLessThan(0.05)
      expect(Math.abs(a.densidadeNevoa - b.densidadeNevoa)).toBeLessThan(0.001)
      expect(Math.abs(a.exposicao - b.exposicao)).toBeLessThan(0.02)
      expect(Math.abs(a.elevacao - b.elevacao)).toBeLessThan(0.5)
    }
  })
  it('a névoa de montanha de Kyoto fica entre a de Freiburg e a de Strasbourg, discreta de dia', () => {
    for (const h of [10, 13, 15]) {
      const dens = luzDaHora(h, KYOTO).densidadeNevoa
      expect(dens).toBeGreaterThan(luzDaHora(h, FREIBURG).densidadeNevoa)
      expect(dens).toBeLessThan(luzDaHora(h, STRASBOURG).densidadeNevoa)
      expect(1 - Math.exp(-((40 * dens) ** 2))).toBeLessThan(0.1)
    }
  })
  it("Xi'an (perfil real) dá luz diferente de Freiburg, Strasbourg, Kyoto e do padrão de dia, com sol alto e azimute próprio", () => {
    for (const h of [10, 12.5, 15]) {
      const p = luzDaHora(h), fr = luzDaHora(h, FREIBURG), st = luzDaHora(h, STRASBOURG), ky = luzDaHora(h, KYOTO), xi = luzDaHora(h, XIAN)
      for (const b of [p, fr, st, ky]) {
        expect(xi).not.toEqual(b)
        expect(xi.corSol, `corSol ${h}h`).not.toBe(b.corSol)
        expect(xi.ceuHemi, `ceuHemi ${h}h`).not.toBe(b.ceuHemi)
        expect(xi.chaoHemi, `chaoHemi ${h}h`).not.toBe(b.chaoHemi)
        expect(xi.corNevoa, `corNevoa ${h}h`).not.toBe(b.corNevoa)
        expect(xi.intensidadeSol).not.toBeCloseTo(b.intensidadeSol, 4)
        expect(xi.intensidadeHemi).not.toBeCloseTo(b.intensidadeHemi, 4)
        expect(xi.densidadeNevoa).not.toBeCloseTo(b.densidadeNevoa, 6)
        expect(xi.exposicao).not.toBeCloseTo(b.exposicao, 4)
        expect(xi.elevacao).not.toBeCloseTo(b.elevacao, 4)
        expect(xi.azimute).not.toBeCloseTo(b.azimute, 4)
      }
      for (const b of [p, fr, st]) expect(xi.elevacao).toBeGreaterThan(b.elevacao) // ~34°N: sol mais alto que no Reno
    }
  })
  it("à noite Xi'an segue o ciclo comum (lua e lampiões iguais)", () => {
    expect(luzDaHora(23, XIAN)).toEqual(luzDaHora(23))
    expect(luzDaHora(0, XIAN)).toEqual(luzDaHora(0))
  })
  it("com o perfil de Xi'an passa sem salto minuto a minuto", () => {
    for (let m = 0; m < 24 * 60; m++) {
      const a = luzDaHora(m / 60, XIAN), b = luzDaHora((m + 1) / 60, XIAN)
      expect(Math.abs(a.intensidadeSol - b.intensidadeSol)).toBeLessThan(0.05)
      expect(Math.abs(a.densidadeNevoa - b.densidadeNevoa)).toBeLessThan(0.001)
      expect(Math.abs(a.exposicao - b.exposicao)).toBeLessThan(0.02)
      expect(Math.abs(a.elevacao - b.elevacao)).toBeLessThan(0.5)
    }
  })
  it("a poeira de loess de Xi'an é mais densa que a padrão, mas a névoa segue discreta de dia (< 10% a 40 m)", () => {
    for (const h of [10, 12.5, 13, 15]) {
      const dens = luzDaHora(h, XIAN).densidadeNevoa
      expect(dens).toBeGreaterThan(luzDaHora(h).densidadeNevoa)
      expect(1 - Math.exp(-((40 * dens) ** 2))).toBeLessThan(0.1)
    }
  })
  it('Cairo (perfil real) dá luz diferente de Freiburg, Strasbourg, Kyoto, Xi\'an e do padrão de dia, com o sol mais alto de todas', () => {
    for (const h of [10, 12.5, 15]) {
      const p = luzDaHora(h), fr = luzDaHora(h, FREIBURG), st = luzDaHora(h, STRASBOURG), ky = luzDaHora(h, KYOTO), xi = luzDaHora(h, XIAN), ca = luzDaHora(h, CAIRO)
      for (const b of [p, fr, st, ky, xi]) {
        expect(ca).not.toEqual(b)
        expect(ca.corSol, `corSol ${h}h`).not.toBe(b.corSol)
        expect(ca.ceuHemi, `ceuHemi ${h}h`).not.toBe(b.ceuHemi)
        expect(ca.chaoHemi, `chaoHemi ${h}h`).not.toBe(b.chaoHemi)
        expect(ca.corNevoa, `corNevoa ${h}h`).not.toBe(b.corNevoa)
        expect(ca.intensidadeSol).not.toBeCloseTo(b.intensidadeSol, 4)
        expect(ca.intensidadeHemi).not.toBeCloseTo(b.intensidadeHemi, 4)
        expect(ca.densidadeNevoa).not.toBeCloseTo(b.densidadeNevoa, 6)
        expect(ca.exposicao).not.toBeCloseTo(b.exposicao, 4)
        expect(ca.azimute).not.toBeCloseTo(b.azimute, 4)
        // ~30°N: meio-dia de inverno ~37°, sol mais alto que nas quatro cidades ao norte
        expect(ca.elevacao).toBeGreaterThan(b.elevacao)
      }
      expect(ca.elevacao).toBeCloseTo(luzDaHora(h).elevacao + 16, 5)
    }
    expect(luzDaHora(12.5, CAIRO).elevacao).toBeCloseTo(37, 5)
  })
  it('à noite Cairo segue o ciclo comum (lua e lampiões iguais)', () => {
    expect(luzDaHora(23, CAIRO)).toEqual(luzDaHora(23))
    expect(luzDaHora(0, CAIRO)).toEqual(luzDaHora(0))
  })
  it('com o perfil de Cairo passa sem salto minuto a minuto', () => {
    for (let m = 0; m < 24 * 60; m++) {
      const a = luzDaHora(m / 60, CAIRO), b = luzDaHora((m + 1) / 60, CAIRO)
      expect(Math.abs(a.intensidadeSol - b.intensidadeSol)).toBeLessThan(0.05)
      expect(Math.abs(a.densidadeNevoa - b.densidadeNevoa)).toBeLessThan(0.001)
      expect(Math.abs(a.exposicao - b.exposicao)).toBeLessThan(0.02)
      expect(Math.abs(a.elevacao - b.elevacao)).toBeLessThan(0.5)
    }
  })
  it('a poeira fina do Cairo é mais densa que a padrão, mas a névoa segue discreta de dia (< 10% a 40 m)', () => {
    for (const h of [10, 12.5, 13, 15]) {
      const dens = luzDaHora(h, CAIRO).densidadeNevoa
      expect(dens).toBeGreaterThan(luzDaHora(h).densidadeNevoa)
      expect(1 - Math.exp(-((40 * dens) ** 2))).toBeLessThan(0.1)
    }
  })
})
