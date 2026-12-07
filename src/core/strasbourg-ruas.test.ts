// Strasbourg · ruas nomeadas, lote 1 (#397): a Rue Mercière liga a Rua do Cais (diante da Boulangerie Roux)
// à Place de la Cathédrale. Só números: sem navegador.
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa as m } from '../content/strasbourg-mapa.ts'
import { rouxInterior } from '../content/interiores.ts'
import { world } from '../content/world.ts'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { furnishings } from './ambiente.ts'
import { buildingSolids } from './entrada.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import type { Vec } from './types.ts'
import { medir } from './metas.ts'
import { amostrasRua, cantosRua, distanciaFaixa, faixaTocaRetangulo, geometriaRua, validarRuas } from './ruas.ts'
import { validateWorldContent } from './validar-conteudo.ts'

const FOLGA = 0.6
const rua = m.ruas![0]
const g = geometriaRua(rua)
const solidos = [...m.boxes.flatMap(buildingSolids), ...furnishings(m), ...(m.extraSolids ?? [])].filter(s => s.top > 0)
const infla = (s: { x: number; z: number; w: number; d: number }, f: number) => ({ x: s.x, z: s.z, w: s.w + 2 * f, d: s.d + 2 * f })

describe('Strasbourg · Rue Mercière (ruas 0 → 1, #397)', () => {
  it('exatamente 1 rua: Rue Mercière, 28 m × 6 m, da Rua do Cais (sul) à praça (norte)', () => {
    expect(m.ruas).toHaveLength(1)
    expect(rua).toEqual({ nome: 'Rue Mercière', de: { x: 0, z: 5 }, ate: { x: 0, z: -23 }, largura: 6 })
    expect(g.comprimento).toBeCloseTo(28, 9)
    expect(g.largura).toBe(6)
    expect(g.uz).toBeCloseTo(-1, 9) // sobe para o norte (−z)
    const xs = cantosRua(rua).map(c => c.x), zs = cantosRua(rua).map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([-3, 3, -23, 5])
  })

  it('metas: ruas = 1 e os outros eixos intactos', () => {
    const r = medir(m, strasbourg)
    expect(r.ruas).toBe(1)
    expect(r.nomes.ruas).toEqual(['Rue Mercière'])
    expect(r.area).toBeGreaterThanOrEqual(15000)
    expect(r.marcos).toBe(4)
    expect(r.interiores).toBe(1)
    expect(m.bounds).toEqual({ minX: -40, maxX: 65, minZ: -112, maxZ: 34 })
    // o rótulo antigo segue em labels (placas e mapa não perdem nada); o mapa grande só não o repete
    expect(m.labels.filter(l => l.text === 'Rue Mercière')).toHaveLength(1)
  })

  it('validarRuas e validateWorldContent aprovam', () => {
    expect(validarRuas(m)).toEqual([])
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  it('toda a faixa é caminhável (amostra a 0,25 m)', () => {
    const pts = amostrasRua(rua, 0.25)
    expect(pts.length).toBeGreaterThan(500)
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios e móveis; a mais justa é exatamente 1 m (fachadas em x = ±4)`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g, infla(s, 0.999)))).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g, infla(s, 1)))).toBe(true)
    const cat = m.boxes.find(b => b.name === 'Cathédrale')!, kam = m.boxes.find(b => b.name === 'Maison Kammerzell')!
    expect(cat.z + cat.d / 2 - rua.ate.z).toBe(-8) // fachada em z = −31, 8 m além do fim
    expect(kam.x - kam.w / 2 - g.largura / 2).toBe(10)
  })

  it(`folga ≥ ${FOLGA} m de árvores, do portal da Boulangerie Roux e do rio`, () => {
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g, { x: -10, z: -18 }) - 0.8).toBeCloseTo(6.2, 9)
    expect(distanciaFaixa(g, rouxInterior.portal.at)).toBeGreaterThanOrEqual(FOLGA)
    const roux = m.boxes.find(b => b.name === 'Boulangerie Roux')!
    expect(roux.z - roux.d / 2 - rua.de.z).toBe(8)
    const [a, b] = m.water
    for (let i = 0; i <= 200; i++) {
      const p = { x: a.x + (b.x - a.x) * i / 200, z: a.z + (b.z - a.z) * i / 200 }
      expect(distanciaFaixa(g, p)).toBeGreaterThanOrEqual(19)
    }
    for (const c of m.canais ?? []) expect(faixaTocaRetangulo(g, infla(c, FOLGA))).toBe(false)
  })

  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('da Gare (anchors.start) e da porta da Roux se anda pela rua até a Cathédrale e a Kammerzell', () => {
    const cathedrale = { x: 0, z: -26 }, kammerzell = { x: 10, z: -21 }
    for (const origem of [m.anchors.start, rouxInterior.portal.at]) {
      rotaValida(origem, rua.de)
      const subida = rotaValida(rua.de, rua.ate)
      // a subida corre dentro da faixa: é a rua que leva à praça
      for (const p of subida) expect(distanciaFaixa(g, p)).toBeLessThanOrEqual(1e-9)
      expect(dist(subida.at(-1)!, rua.ate)).toBe(0)
      rotaValida(rua.ate, cathedrale)
      rotaValida(rua.ate, kammerzell)
    }
  })
})
