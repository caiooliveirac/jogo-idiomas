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
