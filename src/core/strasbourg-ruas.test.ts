// Strasbourg · ruas nomeadas, lote 1 (#397): a Rue Mercière liga a Rua do Cais (diante da Boulangerie Roux)
// à Place de la Cathédrale. Lote 2 (#432): a Rue du Vieux-Marché-aux-Poissons é a própria Rua do Cais, da Gare
// à Boulangerie Roux e à boca da Rue Mercière. Lote 3 (#447): a Rue des Moulins desce do cais às Ponts Couverts. Só números: sem navegador.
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
  it('Rue Mercière intacta no índice 0: 28 m × 6 m, da Rua do Cais (sul) à praça (norte)', () => {
    expect(m.ruas).toHaveLength(3)
    expect(rua).toEqual({ nome: 'Rue Mercière', de: { x: 0, z: 5 }, ate: { x: 0, z: -23 }, largura: 6 })
    expect(g.comprimento).toBeCloseTo(28, 9)
    expect(g.largura).toBe(6)
    expect(g.uz).toBeCloseTo(-1, 9) // sobe para o norte (−z)
    const xs = cantosRua(rua).map(c => c.x), zs = cantosRua(rua).map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([-3, 3, -23, 5])
  })

  it('metas: ruas = 3 e os outros eixos intactos', () => {
    const r = medir(m, strasbourg)
    expect(r.ruas).toBe(3)
    expect(r.nomes.ruas).toEqual(['Rue Mercière', 'Rue du Vieux-Marché-aux-Poissons', 'Rue des Moulins'])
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

  it('a Rue Mercière é caminhável (amostra a 0,25 m)', () => {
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
    const [a, b] = m.water!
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

const rua2 = m.ruas![1]
const g2 = geometriaRua(rua2)

describe('Strasbourg · Rue du Vieux-Marché-aux-Poissons (ruas 1 → 2, #432)', () => {
  it('2ª rua: 51 m × 4 m no eixo z = 8,5, da Gare (oeste) a leste da Boulangerie Roux', () => {
    expect(rua2).toEqual({ nome: 'Rue du Vieux-Marché-aux-Poissons', de: { x: -17, z: 8.5 }, ate: { x: 34, z: 8.5 }, largura: 4 })
    expect(g2.comprimento).toBe(51)
    expect(g2.largura).toBe(4)
    expect(g2.ux).toBe(1) // corre para leste (+x)
    const xs = cantosRua(rua2).map(c => c.x), zs = cantosRua(rua2).map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([-17, 34, 6.5, 10.5])
    const b = m.bounds
    for (const c of cantosRua(rua2)) expect(c.x >= b.minX && c.x <= b.maxX && c.z >= b.minZ && c.z <= b.maxZ).toBe(true)
  })

  it('toda a faixa é caminhável (amostra a 0,25 m)', () => {
    const pts = amostrasRua(rua2, 0.25)
    expect(pts.length).toBeGreaterThan(1000)
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios e móveis; a mais justa é exatamente 2,5 m (fileiras em z = 3 e z = 13)`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g2, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g2, infla(s, 2.499)))).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g2, infla(s, 2.5)))).toBe(true)
  })

  it(`folga ≥ ${FOLGA} m de árvores, do portal da Boulangerie Roux e do rio; não sobrepõe a Rue Mercière`, () => {
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g2, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g2, { x: -20, z: 6 }) - 0.8).toBeCloseTo(Math.hypot(3, 0.5) - 0.8, 9) // ≈ 2,24 m
    expect(distanciaFaixa(g2, rouxInterior.portal.at)).toBeCloseTo(3.1, 9)
    const [a, b] = m.water!
    for (let i = 0; i <= 200; i++) {
      const p = { x: a.x + (b.x - a.x) * i / 200, z: a.z + (b.z - a.z) * i / 200 }
      expect(distanciaFaixa(g2, p)).toBeGreaterThanOrEqual(13.5)
    }
    for (const c of m.canais ?? []) expect(faixaTocaRetangulo(g2, infla(c, FOLGA))).toBe(false)
    // Rue Mercière (x −3..3, z −23..5): 1,5 m entre a ponta sul dela e a borda norte desta, sem sobreposição
    const merc = { x: 0, z: -9, w: 6, d: 28 }
    expect(faixaTocaRetangulo(g2, merc)).toBe(false)
    expect(faixaTocaRetangulo(g2, infla(merc, 1.49))).toBe(false)
    expect(faixaTocaRetangulo(g2, infla(merc, 1.5))).toBe(true)
    for (const c of cantosRua(rua)) expect(distanciaFaixa(g2, c)).toBeGreaterThanOrEqual(1.5)
  })

  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('da Gare se anda pela rua inteira, até a porta da Boulangerie Roux e à boca da Rue Mercière', () => {
    rotaValida(m.anchors.start, rua2.de)
    const travessia = rotaValida(rua2.de, rua2.ate)
    for (const p of travessia) expect(distanciaFaixa(g2, p)).toBeLessThanOrEqual(1e-9)
    rotaValida(m.anchors.start, rua2.ate)
    rotaValida({ x: 4, z: 8.5 }, rouxInterior.portal.at)
    rotaValida(m.anchors.start, rouxInterior.portal.at)
    rotaValida({ x: 0, z: 8.5 }, rua.de)
    expect(m.boxes.find(b => b.name === 'Boulangerie Roux')!.z - 3 - (rua2.de.z + rua2.largura / 2)).toBe(2.5) // fachada a 2,5 m
  })
})

const rua3 = m.ruas![2]
const g3 = geometriaRua(rua3)

describe('Strasbourg · Rue des Moulins (ruas 2 → 3, #447)', () => {
  it('3ª rua: 15,5 m × 4 m no eixo x = −36, do cais (norte) às Ponts Couverts (sul); 0 e 1 intactas', () => {
    expect(m.ruas).toHaveLength(3)
    expect(m.ruas![0]).toEqual({ nome: 'Rue Mercière', de: { x: 0, z: 5 }, ate: { x: 0, z: -23 }, largura: 6 })
    expect(m.ruas![1]).toEqual({ nome: 'Rue du Vieux-Marché-aux-Poissons', de: { x: -17, z: 8.5 }, ate: { x: 34, z: 8.5 }, largura: 4 })
    expect(rua3).toEqual({ nome: 'Rue des Moulins', de: { x: -36, z: 5 }, ate: { x: -36, z: 20.5 }, largura: 4 })
    expect(g3.comprimento).toBe(15.5)
    expect(g3.largura).toBe(4)
    expect(g3.uz).toBe(1) // desce para o sul (+z), rumo ao Ill
    const xs = cantosRua(rua3).map(c => c.x), zs = cantosRua(rua3).map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([-38, -34, 5, 20.5])
    const b = m.bounds
    for (const c of cantosRua(rua3)) expect(c.x >= b.minX && c.x <= b.maxX && c.z >= b.minZ && c.z <= b.maxZ).toBe(true)
  })

  it('toda a faixa é caminhável (amostra a 0,25 m)', () => {
    const pts = amostrasRua(rua3, 0.25)
    expect(pts.length).toBeGreaterThan(300)
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios e móveis; a mais justa é exatamente 1,5 m (torre das Ponts Couverts em z = 22)`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g3, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g3, infla(s, 1.499)))).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g3, infla(s, 1.5)))).toBe(true)
    const ponts = m.boxes.find(b => b.name === 'Ponts Couverts')!
    expect(ponts.z - ponts.d / 2 - rua3.ate.z).toBe(1.5)
  })

  it(`folga ≥ ${FOLGA} m de árvores, do portal da Boulangerie Roux e do rio; não sobrepõe as outras ruas`, () => {
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g3, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g3, rouxInterior.portal.at)).toBeGreaterThanOrEqual(FOLGA)
    // rio l'Ill em z = 24 (borda de pedra ±0,57 m): 3,5 m da ponta sul, ≥ 2,9 m da pedra
    const [a, b] = m.water!
    for (let i = 0; i <= 200; i++) {
      const p = { x: a.x + (b.x - a.x) * i / 200, z: a.z + (b.z - a.z) * i / 200 }
      expect(distanciaFaixa(g3, p) - 0.57).toBeGreaterThanOrEqual(2.9)
    }
    for (const c of m.canais ?? []) expect(faixaTocaRetangulo(g3, infla(c, FOLGA))).toBe(false)
    // Rue Mercière (x −3..3) e Rue du Vieux-Marché-aux-Poissons (x −17..34, z 6,5..10,5): 31 m e 17 m de distância
    const merc = { x: 0, z: -9, w: 6, d: 28 }, poissons = { x: 8.5, z: 8.5, w: 51, d: 4 }
    expect(faixaTocaRetangulo(g3, infla(merc, 30.9))).toBe(false)
    expect(faixaTocaRetangulo(g3, infla(poissons, 16.9))).toBe(false)
    expect(faixaTocaRetangulo(g3, infla(poissons, 17))).toBe(true)
  })

  it('validarRuas e validateWorldContent aprovam as 3 ruas', () => {
    expect(validarRuas(m)).toEqual([])
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('da Gare (anchors.start) se anda pela rua inteira até a Plaque · Ponts Couverts, que fica dentro da faixa', () => {
    const plaque = { x: -35, z: 19 }
    expect(distanciaFaixa(g3, plaque)).toBe(0)
    rotaValida(m.anchors.start, rua3.de)
    const descida = rotaValida(rua3.de, rua3.ate)
    for (const p of descida) expect(distanciaFaixa(g3, p)).toBeLessThanOrEqual(1e-9)
    rotaValida(rua3.ate, plaque)
    rotaValida(m.anchors.start, plaque)
  })
})
