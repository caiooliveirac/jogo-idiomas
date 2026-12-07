// Xi'an · ruas nomeadas, lote 1 (#439): a 北院门 · Beiyuanmen liga a entrada sul (西安站) à 鼓楼, passando
// diante do 老马泡馍馆 e da boca da 化觉巷. Só números: sem navegador.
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
const rua = m.ruas![0]
const g = geometriaRua(rua)
const solidos = [...m.boxes.flatMap(buildingSolids), ...furnishings(m), ...(m.extraSolids ?? [])].filter(s => s.top > 0)
const infla = (s: { x: number; z: number; w: number; d: number }, f: number) => ({ x: s.x, z: s.z, w: s.w + 2 * f, d: s.d + 2 * f })

describe('Xi\'an · 北院门 · Beiyuanmen (ruas 0 → 1, #439)', () => {
  it('exatamente 1 rua: 北院门 · Beiyuanmen, 50 m × 4 m, da entrada sul à Torre do Tambor (norte)', () => {
    expect(m.ruas).toHaveLength(1)
    expect(rua).toEqual({ nome: NOME, de: { x: 0, z: 29 }, ate: { x: 0, z: -21 }, largura: 4 })
    expect(g.comprimento).toBeCloseTo(50, 9)
    expect(g.largura).toBe(4)
    expect(g.uz).toBeCloseTo(-1, 9) // sobe para o norte (−z)
    const xs = cantosRua(rua).map(c => c.x), zs = cantosRua(rua).map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)].map(v => v + 0)).toEqual([-2, 2, -21, 29])
  })

  it('metas: ruas = 1 e os outros eixos intactos', () => {
    const r = medir(m, xian)
    expect(r.ruas).toBe(1)
    expect(r.nomes.ruas).toEqual([NOME])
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
