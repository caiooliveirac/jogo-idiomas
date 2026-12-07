// Xi'an · ruas nomeadas, lote 1 (#439): a 北院门 · Beiyuanmen liga a entrada sul (西安站) à 鼓楼, passando
// diante do 老马泡馍馆 e da boca da 化觉巷. Lote 2 (#456): a viela 化觉巷 · Huajuexiang leva da 北院门 ao portal
// da Grande Mesquita, passando pela loja de 皮影 da Yáng Āyí. Lote 3 (#471): o 大皮院 · Dapiyuan abre a metade leste,
// da rua da estação, sob o 牌坊 · 大皮院 e pela farmácia da Hé Jiě, até o 鼓楼东广场. Só números: sem navegador.
import { describe, expect, it } from 'vitest'
import { xian } from '../content/xian.ts'
import { xianMapa as m } from '../content/xian-mapa.ts'
import { paomoLaomaInterior } from '../content/xian-interiores.ts'
import { LOJA_PAOMO_PORTA } from '../content/xian-porta.ts'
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
const NOME = '北院门 · Beiyuanmen'
const NOME2 = '化觉巷 · Huajuexiang'
const NOME3 = '大皮院 · Dapiyuan'
const rua = m.ruas![0]
const g = geometriaRua(rua)
const solidos = [...m.boxes.flatMap(buildingSolids), ...furnishings(m), ...(m.extraSolids ?? [])].filter(s => s.top > 0)
const infla = (s: { x: number; z: number; w: number; d: number }, f: number) => ({ x: s.x, z: s.z, w: s.w + 2 * f, d: s.d + 2 * f })

describe('Xi\'an · 北院门 · Beiyuanmen (ruas 0 → 1, #439)', () => {
  it('北院门 · Beiyuanmen intacta no índice 0: 50 m × 4 m, da entrada sul à Torre do Tambor (norte)', () => {
    expect(m.ruas).toHaveLength(3)
    expect(rua).toEqual({ nome: NOME, de: { x: 0, z: 29 }, ate: { x: 0, z: -21 }, largura: 4 })
    expect(g.comprimento).toBeCloseTo(50, 9)
    expect(g.largura).toBe(4)
    expect(g.uz).toBeCloseTo(-1, 9) // sobe para o norte (−z)
    const xs = cantosRua(rua).map(c => c.x), zs = cantosRua(rua).map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)].map(v => v + 0)).toEqual([-2, 2, -21, 29])
  })

  it('metas: ruas = 3 e os outros eixos intactos', () => {
    const r = medir(m, xian)
    expect(r.ruas).toBe(3)
    expect(r.nomes.ruas).toEqual([NOME, NOME2, NOME3])
    expect(r.area).toBeGreaterThanOrEqual(15000)
    expect(r.marcos).toBe(3)
    expect(r.interiores).toBe(1)
    expect(r.ambiente).toBe(3)
    expect(m.bounds).toEqual({ minX: -80, maxX: 58, minZ: -64, maxZ: 46 })
    // o rótulo antigo segue em labels; o mapa grande só não o repete
    expect(m.labels.filter(l => l.text === NOME)).toHaveLength(1)
  })

  it('validarRuas e validateWorldContent aprovam', () => {
    expect(validarRuas(m)).toEqual([])
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  it('toda a faixa é caminhável (amostra a 0,25 m)', () => {
    const pts = amostrasRua(rua, 0.25)
    expect(pts.length).toBeGreaterThan(800)
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios e móveis (banco em −3,6, 22 incluso) e da Torre do Tambor`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    const banco = furnishings(m).find(s => s.x === -3.6 && s.z === 22)
    expect(banco).toBeTruthy()
    expect(faixaTocaRetangulo(g, infla(banco!, FOLGA))).toBe(false)
    const torre = m.boxes.find(b => b.kind === 'torre-tambor')!
    expect(torre.z + torre.d / 2 - rua.ate.z).toBe(-2) // face sul em z = −23, 2 m além do fim
  })

  it(`folga ≥ ${FOLGA} m das árvores e do portal da Loja de Paomo (na calçada leste)`, () => {
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g, { x: 3.6, z: -14 }) - 0.6).toBeCloseTo(1, 9)
    expect(distanciaFaixa(g, paomoLaomaInterior.portal.at)).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g, LOJA_PAOMO_PORTA.fora)).toBeCloseTo(1.4, 9)
  })

  it('os 4 moradores da Beiyuanmen ficam nas calçadas, fora da faixa', () => {
    const at = (id: string) => xian.npcs.find(n => n.id === id)!.at
    for (const id of ['xiaoyun', 'laoma', 'laobai', 'laozhou']) {
      expect(Math.abs(at(id).x), id).toBeGreaterThan(rua.largura / 2)
      expect(distanciaFaixa(g, at(id)), id).toBeGreaterThan(0)
    }
  })

  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('do início e do 西安站 se anda pela rua até a Torre do Tambor, a Loja de Paomo e a Mesquita', () => {
    const torre = { x: 0, z: -22 }, mesquita = { x: -17, z: -8 }
    for (const origem of [m.anchors.start, m.stations![0].at]) {
      rotaValida(origem, rua.de)
      const subida = rotaValida(rua.de, rua.ate)
      // a subida corre dentro da faixa: é a rua que leva à Torre
      for (const p of subida) expect(distanciaFaixa(g, p)).toBeLessThanOrEqual(1e-9)
      expect(dist(subida.at(-1)!, rua.ate)).toBe(0)
      rotaValida(rua.ate, torre)
      rotaValida(rua.de, LOJA_PAOMO_PORTA.fora)
      rotaValida(rua.ate, mesquita)
    }
  })
})

describe('Xi\'an · 化觉巷 · Huajuexiang (ruas 1 → 2, #456)', () => {
  const rua2 = m.ruas![1]
  const g2 = geometriaRua(rua2)
  const mesquita = m.boxes.find(b => b.kind === 'mesquita')!
  const portal = { x: -17, z: -8 }, yang = { x: -13, z: -7.4 }

  it('2ª rua: 化觉巷 · Huajuexiang, 14 m × 2,4 m, da boca na 北院门 (oeste) até a Mesquita, dentro dos bounds', () => {
    expect(rua2).toEqual({ nome: NOME2, de: { x: -3, z: -8 }, ate: { x: -17, z: -8 }, largura: 2.4 })
    expect(g2.comprimento).toBeCloseTo(14, 9)
    expect(g2.largura).toBe(2.4)
    expect(g2.ux).toBeCloseTo(-1, 9) // corre para oeste
    const cs = cantosRua(rua2), xs = cs.map(c => c.x), zs = cs.map(c => c.z)
    expect(Math.min(...xs)).toBeCloseTo(-17, 9); expect(Math.max(...xs)).toBeCloseTo(-3, 9)
    expect(Math.min(...zs)).toBeCloseTo(-9.2, 9); expect(Math.max(...zs)).toBeCloseTo(-6.8, 9)
    for (const c of cs) {
      expect(c.x).toBeGreaterThan(m.bounds.minX); expect(c.x).toBeLessThan(m.bounds.maxX)
      expect(c.z).toBeGreaterThan(m.bounds.minZ); expect(c.z).toBeLessThan(m.bounds.maxZ)
    }
  })

  it('validarRuas e validateWorldContent aprovam com as 2 ruas', () => {
    expect(validarRuas(m)).toEqual([])
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  it('toda a viela é caminhável (amostra a 0,25 m)', () => {
    const pts = amostrasRua(rua2, 0.25)
    expect(pts.length).toBeGreaterThan(250) // 14 m × 2,4 m
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios, móveis, árvores e do portal da Loja de Paomo; 0,8 m das paredes da viela`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g2, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g2, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g2, paomoLaomaInterior.portal.at)).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g2, LOJA_PAOMO_PORTA.fora)).toBeGreaterThanOrEqual(FOLGA)
    // paredes norte (z −10) e sul (z −6) da viela
    expect(distanciaFaixa(g2, { x: -10, z: -10 })).toBeCloseTo(0.8, 9)
    expect(distanciaFaixa(g2, { x: -10, z: -6 })).toBeCloseTo(0.8, 9)
  })

  it('não sobrepõe a 北院门: 1 m entre a ponta leste (x −3) e a borda oeste da Beiyuanmen (x −2)', () => {
    const cs = cantosRua(rua2)
    for (const c of cs) expect(distanciaFaixa(g, c)).toBeGreaterThanOrEqual(1 - 1e-9)
    expect(Math.min(...cs.map(c => distanciaFaixa(g, c)))).toBeCloseTo(1, 9)
    expect(amostrasRua(rua2, 0.25).filter(p => distanciaFaixa(g, p) < 1 - 1e-9)).toEqual([])
  })

  it('chega a 1 m da face leste da Mesquita (x −18), onde fica o portal', () => {
    const faceLeste = mesquita.x + mesquita.w / 2
    expect(faceLeste).toBe(-18)
    expect(rua2.ate.x - faceLeste).toBe(1)
    expect(distanciaFaixa(g2, { x: faceLeste, z: -8 })).toBeCloseTo(1, 9)
  })

  it('a Yáng Āyí (皮影) fica na borda sul da viela, no lugar de sempre', () => {
    expect(xian.npcs.find(n => n.id === 'yangayi')!.at).toEqual(yang)
    expect(distanciaFaixa(g2, yang)).toBeLessThanOrEqual(1e-9)
  })

  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('do início e do 西安站 se sobe a 北院门, dobra na 化觉巷 e chega à Yáng Āyí e ao portal da Mesquita', () => {
    const boca = { x: 0, z: -8 }
    for (const origem of [m.anchors.start, m.stations![0].at]) {
      rotaValida(origem, rua.de)
      rotaValida(rua.de, boca)
      rotaValida(boca, rua2.de)
      const viela = rotaValida(rua2.de, rua2.ate)
      for (const p of viela) expect(distanciaFaixa(g2, p)).toBeLessThanOrEqual(1e-9)
      rotaValida(rua2.de, yang)
      rotaValida(rua2.de, portal)
      rotaValida(origem, portal)
    }
  })
})


describe('Xi\'an · 大皮院 · Dapiyuan (ruas 2 → 3, #471)', () => {
  const rua3 = m.ruas![2]
  const g3 = geometriaRua(rua3)
  const paifang = m.boxes.find(b => b.name === '牌坊 · 大皮院')!
  const hejie = { x: 44.5, z: 14 }, largo = { x: 45.75, z: -22 }

  it('3ª rua: 大皮院 · Dapiyuan, 49 m × 4 m, da rua da estação (sul) ao 鼓楼东广场 (norte), dentro dos bounds', () => {
    expect(m.ruas![0]).toEqual({ nome: NOME, de: { x: 0, z: 29 }, ate: { x: 0, z: -21 }, largura: 4 })
    expect(m.ruas![1]).toEqual({ nome: NOME2, de: { x: -3, z: -8 }, ate: { x: -17, z: -8 }, largura: 2.4 })
    expect(rua3).toEqual({ nome: NOME3, de: { x: 45.75, z: 29 }, ate: { x: 45.75, z: -20 }, largura: 4 })
    expect(g3.comprimento).toBeCloseTo(49, 9)
    expect(g3.largura).toBe(4)
    expect(g3.uz).toBeCloseTo(-1, 9)
    const cs = cantosRua(rua3), xs = cs.map(c => c.x), zs = cs.map(c => c.z)
    expect(Math.min(...xs)).toBeCloseTo(43.75, 9); expect(Math.max(...xs)).toBeCloseTo(47.75, 9)
    expect(Math.min(...zs)).toBeCloseTo(-20, 9); expect(Math.max(...zs)).toBeCloseTo(29, 9)
    for (const c of cs) {
      expect(c.x).toBeGreaterThan(m.bounds.minX); expect(c.x).toBeLessThan(m.bounds.maxX)
      expect(c.z).toBeGreaterThan(m.bounds.minZ); expect(c.z).toBeLessThan(m.bounds.maxZ)
    }
  })

  it('validarRuas e validateWorldContent aprovam com as 3 ruas', () => {
    expect(validarRuas(m)).toEqual([])
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  it('toda a rua é caminhável (amostra a 0,25 m)', () => {
    const pts = amostrasRua(rua3, 0.25)
    expect(pts.length).toBeGreaterThan(950) // 49 m × 4 m, como os > 800 da Beiyuanmen
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios, móveis, árvores, portal do paomo e pilares do 牌坊; 0,8 m exatos nos pilares`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g3, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g3, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g3, paomoLaomaInterior.portal.at)).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g3, LOJA_PAOMO_PORTA.fora)).toBeGreaterThanOrEqual(FOLGA)
    const pilares = buildingSolids(paifang)
    expect(pilares).toHaveLength(2)
    for (const p of pilares) {
      expect(faixaTocaRetangulo(g3, infla(p, FOLGA))).toBe(false)
      const faceInterna = p.x < rua3.de.x ? p.x + p.w / 2 : p.x - p.w / 2
      expect(distanciaFaixa(g3, { x: faceInterna, z: p.z })).toBeCloseTo(0.8, 9)
    }
    // paredes do corredor (x 41,5 e 50): calçadas de 2,25 m
    expect(distanciaFaixa(g3, { x: 41.5, z: 0 })).toBeCloseTo(2.25, 9)
    expect(distanciaFaixa(g3, { x: 50, z: 0 })).toBeCloseTo(2.25, 9)
  })

  it('não sobrepõe nem encosta nas 2 ruas anteriores (> 40 m)', () => {
    for (const anterior of [m.ruas![0], m.ruas![1]]) {
      const ga = geometriaRua(anterior)
      for (const c of cantosRua(rua3)) expect(distanciaFaixa(ga, c)).toBeGreaterThan(40)
      for (const c of cantosRua(anterior)) expect(distanciaFaixa(g3, c)).toBeGreaterThan(40)
    }
  })

  it('passa pela farmácia da Hé Jiě (borda oeste) e desemboca no 鼓楼东广场', () => {
    expect(xian.npcs.find(n => n.id === 'hejie')!.at).toEqual(hejie)
    expect(distanciaFaixa(g3, hejie)).toBeLessThanOrEqual(1e-9)
    expect(hejie.x - (rua3.de.x - rua3.largura / 2)).toBeCloseTo(0.75, 9)
    expect(m.labels.some(l => l.text.startsWith('鼓楼东广场'))).toBe(true)
    // o fim da rua (z −20) é a borda sul do largo: as fileiras B/C e D do corredor começam em z −20
    expect(isBlocked(m, largo)).toBe(false)
    expect(paifang.z).toBeLessThan(rua3.de.z); expect(paifang.z).toBeGreaterThan(rua3.ate.z)
  })

  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('do início e do 西安站 se chega à boca do 大皮院, sobe-se a rua pela Hé Jiě até o largo leste', () => {
    for (const origem of [m.anchors.start, m.stations![0].at]) {
      rotaValida(origem, rua3.de)
      const subida = rotaValida(rua3.de, rua3.ate)
      for (const p of subida) expect(distanciaFaixa(g3, p)).toBeLessThanOrEqual(1e-9)
      expect(dist(subida.at(-1)!, rua3.ate)).toBe(0)
      rotaValida(rua3.de, hejie)
      rotaValida(rua3.ate, largo)
      rotaValida(origem, hejie)
    }
  })
})
