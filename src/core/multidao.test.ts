import { describe, expect, it } from 'vitest'
import { ehFeira, multidao, ondeEsta, quantos } from './multidao.ts'
import { isBlocked, type MapData } from './map.ts'
import { multidaoFreiburg as c } from '../content/multidao-freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'

const mapa = freiburgMapa as MapData
// 2026-12-07 é segunda-feira; 2026-12-06, domingo (hora local do aparelho)
const em = (dia: number, hora: number) => new Date(2026, 11, dia, hora, 20).getTime()

describe('multidão da cidade', () => {
  it('segue o relógio: madrugada quase vazia, feira cheia, domingo mais vazio e sem feira', () => {
    expect(quantos(c, em(7, 3))).toBe(0)
    expect(ehFeira(em(7, 10))).toBe(true)
    expect(ehFeira(em(6, 10))).toBe(false)
    expect(quantos(c, em(7, 10))).toBeGreaterThanOrEqual(12)
    expect(quantos(c, em(6, 10))).toBeLessThan(quantos(c, em(7, 10)))
    for (let h = 0; h < 24; h++) expect(quantos(c, em(7, h))).toBeLessThanOrEqual(c.teto)
  })

  it('quem não tem rota livre fica em casa, mas a rua não esvazia: ≥ 80% do previsto sai', () => {
    for (const h of [8, 10, 12, 15, 18]) {
      const ms = em(7, h)
      expect(multidao(c, mapa, ms).filter(f => f.papel !== 'ciclista').length).toBeGreaterThanOrEqual(quantos(c, ms) * 0.8)
    }
  })

  it('a mesma hora dá as mesmas pessoas; a hora seguinte troca o elenco', () => {
    const a = multidao(c, mapa, em(7, 10)), b = multidao(c, mapa, em(7, 10)), d = multidao(c, mapa, em(7, 11))
    expect(a.map(f => f.id + f.corpo + f.papel)).toEqual(b.map(f => f.id + f.corpo + f.papel))
    expect(a.map(f => f.corpo + f.papel).join()).not.toEqual(d.map(f => f.corpo + f.papel).join())
  })

  it('variedade: na feira há passantes, clientes, crianças brincando e ciclistas, de corpos diferentes', () => {
    const papeis = new Set<string>(), corpos = new Set<string>()
    for (const h of [9, 10, 11, 12]) for (const f of multidao(c, mapa, em(7, h))) { papeis.add(f.papel); corpos.add(f.corpo) }
    for (const p of ['passante', 'cliente', 'brincando', 'ciclista']) expect(papeis).toContain(p)
    expect(corpos.size).toBeGreaterThanOrEqual(4)
    // fora da feira ninguém para nas barracas
    for (const f of multidao(c, mapa, em(6, 16))) for (const t of f.trechos) expect(f.papel === 'cliente' && /barraca/.test(JSON.stringify(t)) ? 'barraca' : 'ok').toBe('ok')
  })

  it('todos andam só por chão livre e param em lugares livres, cada um num ponto próprio', () => {
    for (const h of [8, 10, 15, 18]) {
      const fs = multidao(c, mapa, em(7, h))
      const paradas = new Set<string>()
      for (const f of fs) {
        for (let t = 0; t < f.ciclo; t += 0.5) expect(isBlocked(mapa, ondeEsta(f, t).pos), `${f.id} em ${t}s`).toBe(false)
        for (const tr of f.trechos) paradas.add(`${tr.parada.at.x.toFixed(2)},${tr.parada.at.z.toFixed(2)}`)
      }
      const total = fs.reduce((s, f) => s + f.trechos.length, 0)
      expect(paradas.size).toBeGreaterThanOrEqual(total * 0.9)
    }
  })

  it('andando sem salto: entre dois instantes próximos ninguém se teletransporta', () => {
    for (const f of multidao(c, mapa, em(7, 10))) {
      let antes = ondeEsta(f, 0).pos
      for (let t = 0.1; t < f.ciclo; t += 0.1) {
        const p = ondeEsta(f, t).pos
        expect(Math.hypot(p.x - antes.x, p.z - antes.z), f.id).toBeLessThanOrEqual(f.velocidade * 0.1 + 0.05)
        antes = p
      }
    }
  })
})

import { reagir, type Heroi } from './multidao.ts'
describe('figurantes reagem ao herói', () => {
  const heroi = (p: Partial<Heroi>): Heroi => ({ pos: { x: 0, z: 0 }, bicicleta: false, v: 0, rumo: 0, campainhaEm: -99, ...p })
  it('saem da frente da bicicleta (para o lado em que já estão) e não se mexem se ela vem devagar ou já passou', () => {
    const r = reagir({ corpo: 'homem', pos: { x: 0.3, z: 3 }, ultimoAceno: -99 }, heroi({ bicicleta: true, v: 4 }), 10)
    expect(r.desvio.x).toBeGreaterThan(0.3)
    expect(r.olhar).toBe(true)
    const outro = reagir({ corpo: 'homem', pos: { x: -0.3, z: 3 }, ultimoAceno: -99 }, heroi({ bicicleta: true, v: 4 }), 10)
    expect(outro.desvio.x).toBeLessThan(-0.3)
    expect(reagir({ corpo: 'homem', pos: { x: 0.3, z: 3 }, ultimoAceno: -99 }, heroi({ bicicleta: true, v: 0.5 }), 10).desvio).toEqual({ x: 0, z: 0 })
    expect(reagir({ corpo: 'homem', pos: { x: 0.3, z: -3 }, ultimoAceno: -99 }, heroi({ bicicleta: true, v: 4 }), 10).desvio).toEqual({ x: 0, z: 0 })
  })
  it('campainha: quem está perto se vira e criança acena; longe ninguém liga', () => {
    expect(reagir({ corpo: 'crianca', pos: { x: 5, z: 2 }, ultimoAceno: -99 }, heroi({ bicicleta: true, campainhaEm: 9 }), 10).gesto).toBe('acenar')
    expect(reagir({ corpo: 'mulher', pos: { x: 5, z: 2 }, ultimoAceno: -99 }, heroi({ bicicleta: true, campainhaEm: 9 }), 10).olhar).toBe(true)
    expect(reagir({ corpo: 'mulher', pos: { x: 20, z: 2 }, ultimoAceno: -99 }, heroi({ bicicleta: true, campainhaEm: 9 }), 10).olhar).toBe(false)
  })
  it('a pé, chegar perto faz olhar e acenar no máximo a cada 30 s', () => {
    const a = reagir({ corpo: 'idoso', pos: { x: 1, z: 1 }, ultimoAceno: -99 }, heroi({}), 100)
    expect(a.gesto).toBe('acenar'); expect(a.acenou).toBe(100)
    expect(reagir({ corpo: 'idoso', pos: { x: 1, z: 1 }, ultimoAceno: 100 }, heroi({}), 110).gesto).toBeNull()
    expect(reagir({ corpo: 'idoso', pos: { x: 1, z: 1 }, ultimoAceno: 100 }, heroi({}), 131).gesto).toBe('acenar')
  })
})

import { multidaoXian } from '../content/multidao-xian.ts'
import { xianMapa } from '../content/xian-mapa.ts'
describe("multidão de Xi'an (Beiyuanmen)", () => {
  it('o mapa declara a multidão; sem ciclistas, todo ponto em chão livre', () => {
    expect(xianMapa.multidao).toBe(multidaoXian)
    expect(multidaoXian.ciclistas).toBe(0)
    expect(multidaoXian.voltaCiclistas).toEqual([])
    for (const p of multidaoXian.pontos) expect(isBlocked(xianMapa, p.at), p.id).toBe(false)
  })
  it('gera figurantes caminháveis o dia todo, sem rota bloqueada e sem ciclista', () => {
    for (const h of [8, 12, 18]) {
      const ms = em(7, h)
      const fs = multidao(multidaoXian, xianMapa, ms)
      expect(fs.length).toBeGreaterThanOrEqual(quantos(multidaoXian, ms) * 0.8)
      expect(fs.length).toBeGreaterThan(0)
      for (const f of fs) {
        expect(f.papel).not.toBe('ciclista')
        for (let t = 0; t < f.ciclo; t += 0.5) expect(isBlocked(xianMapa, ondeEsta(f, t).pos), `${f.id} em ${t}s`).toBe(false)
      }
    }
  })
})
