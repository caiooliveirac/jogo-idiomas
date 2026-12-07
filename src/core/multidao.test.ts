import { describe, expect, it } from 'vitest'
import { ehFeira, multidao, ondeEsta, quantos, PALETAS_N, type Figurante } from './multidao.ts'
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

describe('aparência, fase e paradas dos figurantes (#592)', () => {
  const aPe = (ms: number) => multidao(c, mapa, ms).filter(f => f.papel !== 'ciclista')
  /** ponto da cidade mais próximo da parada (o desloca sorteia até ~1,6 m em volta do ponto) */
  const pontoDe = (f: Figurante, tr: Figurante['trechos'][number]) => {
    let melhor = c.pontos[0], d = Infinity
    for (const p of c.pontos) {
      const q = Math.hypot(p.at.x - tr.parada.at.x, p.at.z - tr.parada.at.z)
      if (q < d) { d = q; melhor = p }
    }
    return melhor
  }

  it('vizinhos consecutivos não clonam modelo+paleta+jeito; quem compartilha ponto veste paletas distintas', () => {
    for (const h of [9, 10, 12, 15, 18]) {
      const fs = aPe(em(7, h))
      expect(fs.length).toBeGreaterThan(4)
      for (let i = 1; i < fs.length; i++) {
        const a = fs[i - 1].aparencia, b = fs[i].aparencia
        expect(a.modeloIdx === b.modeloIdx && a.paletaIdx === b.paletaIdx, `${fs[i - 1].id} × ${fs[i].id}`).toBe(false)
        expect(a.jeito === b.jeito && a.modeloIdx === b.modeloIdx && a.paletaIdx === b.paletaIdx).toBe(false)
      }
      const porPonto = new Map<string, Map<string, number>>()
      for (const f of fs) for (const tr of f.trechos) {
        const id = pontoDe(f, tr).id
        if (!porPonto.has(id)) porPonto.set(id, new Map())
        porPonto.get(id)!.set(f.id, f.aparencia.paletaIdx)
      }
      for (const [id, porFig] of porPonto) {
        const ps = [...porFig.values()]
        if (ps.length <= PALETAS_N) expect(new Set(ps).size, `paletas em ${id}: ${ps}`).toBe(ps.length)
      }
    }
  })

  it('silhuetas, ritmos e jeitos variam dentro de faixas seguras; criança tem jeito de criança', () => {
    const fs = aPe(em(7, 10))
    const paletas = new Set(fs.map(f => f.aparencia.paletaIdx))
    expect(paletas.size).toBeGreaterThanOrEqual(5)
    const alturas = fs.map(f => f.aparencia.escalaAltura), larguras = fs.map(f => f.aparencia.escalaLargura)
    for (const a of alturas) { expect(a).toBeGreaterThanOrEqual(0.94); expect(a).toBeLessThanOrEqual(1.06) }
    for (const l of larguras) { expect(l).toBeGreaterThanOrEqual(0.92); expect(l).toBeLessThanOrEqual(1.08) }
    expect(Math.max(...alturas) - Math.min(...alturas)).toBeGreaterThan(0.05)
    expect(Math.max(...larguras) - Math.min(...larguras)).toBeGreaterThan(0.06)
    const ritmos = fs.map(f => f.aparencia.ritmo)
    expect(Math.max(...ritmos) - Math.min(...ritmos)).toBeGreaterThan(0.1)
    const jeitos = new Set(fs.filter(f => f.corpo !== 'crianca').map(f => f.aparencia.jeito))
    expect(jeitos.size).toBeGreaterThanOrEqual(2)
    for (const f of fs) if (f.corpo === 'crianca') expect(f.aparencia.jeito).toBe('crianca')
    for (const f of fs) { expect(f.aparencia.fase).toBeGreaterThanOrEqual(0); expect(f.aparencia.fase).toBeLessThan(1) }
  })

  it('a aparência é determinística na mesma hora e desacoplada do matiz', () => {
    const a = multidao(c, mapa, em(7, 10)), b = multidao(c, mapa, em(7, 10))
    expect(a.map(f => JSON.stringify(f.aparencia))).toEqual(b.map(f => JSON.stringify(f.aparencia)))
    // o sorteio da aparência não perturba rotas nem elenco: mesmas pessoas, mesmos caminhos
    expect(a.map(f => f.id + f.corpo + f.papel + f.ciclo.toFixed(3))).toEqual(b.map(f => f.id + f.corpo + f.papel + f.ciclo.toFixed(3)))
  })

  it('entradas em instantes diferentes do relógio do mundo (mesma hora) dão posições/fases diferentes', () => {
    const fs = aPe(em(7, 10))
    const base1 = 20 * 60, base2 = 30 * 60 // :20 e :30 da mesma hora, como agoraJogo entrega
    let diferentes = 0
    for (const f of fs) {
      const p1 = ondeEsta(f, base1), p2 = ondeEsta(f, base2)
      if (Math.hypot(p1.pos.x - p2.pos.x, p1.pos.z - p2.pos.z) > 0.5 || p1.gesto !== p2.gesto) diferentes++
    }
    // ciclos que dividem o intervalo podem cair na mesma fase; a maioria tem de estar em outra
    expect(diferentes).toBeGreaterThanOrEqual(Math.ceil(fs.length * 0.7))
    // a fase não acelera ninguém: o deslocamento em 1 s continua ≤ velocidade
    for (const f of fs) {
      const p1 = ondeEsta(f, base1), p2 = ondeEsta(f, base1 + 1)
      expect(Math.hypot(p2.pos.x - p1.pos.x, p2.pos.z - p1.pos.z)).toBeLessThanOrEqual(f.velocidade + 0.05)
    }
  })

  it('paradas longas alternam gestos, miram o olharPara do lugar e devolvem o lugar', () => {
    const fs = aPe(em(7, 10))
    let longas = 0, alternaram = 0, miraram = 0, comLugar = 0
    for (const f of fs) {
      const porParada = new Map<string, { gestos: Set<string>; dirs: { x: number; z: number }[]; tr: Figurante['trechos'][number] }>()
      for (let t = 0; t < f.ciclo; t += 0.5) {
        const e = ondeEsta(f, t)
        if (e.v !== 0 || !e.gesto) continue
        const chave = `${e.pos.x.toFixed(2)},${e.pos.z.toFixed(2)}`
        if (!porParada.has(chave)) {
          const tr = f.trechos.find(q => Math.hypot(q.parada.at.x - e.pos.x, q.parada.at.z - e.pos.z) < 0.01)!
          porParada.set(chave, { gestos: new Set(), dirs: [], tr })
        }
        const reg = porParada.get(chave)!
        reg.gestos.add(e.gesto)
        reg.dirs.push(e.dir)
        if (e.lugar) comLugar++
      }
      for (const { gestos, dirs, tr } of porParada.values()) {
        if (tr.parada.dur >= 12 && (tr.parada.gestos?.length ?? 0) > 1) {
          longas++
          if (gestos.size >= 2) alternaram++
        }
        if (tr.parada.olharPara) {
          const dx = tr.parada.olharPara.x - tr.parada.at.x, dz = tr.parada.olharPara.z - tr.parada.at.z
          const L = Math.hypot(dx, dz) || 1
          if (dirs.every(d => (d.x * dx + d.z * dz) / L > 0.99)) miraram++
        }
      }
    }
    expect(longas).toBeGreaterThan(0)
    expect(alternaram).toBe(longas)
    expect(miraram).toBeGreaterThan(0)
    expect(comLugar).toBeGreaterThan(0)
    // todo ponto de Freiburg declara lugar e alvo de olhar
    for (const p of c.pontos) { expect(p.lugar, p.id).toBeTruthy(); expect(p.olharPara, p.id).toBeTruthy() }
  })
})

import { multidaoCairo } from '../content/multidao-cairo.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
describe('multidão do Cairo continua compatível (#592)', () => {
  it('gera figurantes caminháveis com aparência própria, sem lugar nem olharPara declarados', () => {
    for (const h of [9, 14, 19]) {
      const ms = em(7, h)
      const fs = multidao(multidaoCairo, cairoMapa, ms)
      // rua estreita: mais rotas bloqueadas que na praça de Freiburg; o contrato aqui é compatibilidade
      expect(fs.length).toBeGreaterThanOrEqual(quantos(multidaoCairo, ms) * 0.6)
      for (const f of fs) {
        expect(f.aparencia.paletaIdx).toBeLessThan(PALETAS_N)
        for (let t = 0; t < f.ciclo; t += 0.5) expect(isBlocked(cairoMapa, ondeEsta(f, t).pos), `${f.id} em ${t}s`).toBe(false)
      }
    }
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
