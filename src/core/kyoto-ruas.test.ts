// Kyoto · ruas nomeadas, lote 1 (#434): a Sannenzaka corre L-O pelo largo da rua do templo, do 京都駅 até a casa
// leste, diante da oficina do Haruto, do torii da Yasaka-no-tō e da casa de chá da Tanaka. Só números: sem navegador.
import { describe, expect, it } from 'vitest'
import { kyoto } from '../content/kyoto.ts'
import { kyotoMapa as m } from '../content/kyoto-mapa.ts'
import { chayaInterior } from '../content/interiores.ts'
import { world } from '../content/world.ts'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { furnishings } from './ambiente.ts'
import { buildingSolids } from './entrada.ts'
import { isBlocked, walkingRoute } from './map.ts'
import type { Vec } from './types.ts'
import { medir } from './metas.ts'
import { amostrasRua, cantosRua, distanciaFaixa, faixaTocaRetangulo, geometriaRua, validarRuas } from './ruas.ts'
import { validateWorldContent } from './validar-conteudo.ts'

const FOLGA = 0.6
const rua = m.ruas![0]
const g = geometriaRua(rua)
const solidos = [...m.boxes.flatMap(buildingSolids), ...furnishings(m), ...(m.extraSolids ?? [])].filter(s => s.top > 0)
const infla = (s: { x: number; z: number; w: number; d: number }, f: number) => ({ x: s.x, z: s.z, w: s.w + 2 * f, d: s.d + 2 * f })

describe('Kyoto · Sannenzaka (ruas 0 → 1, #434)', () => {
  it('exatamente 1 rua: Sannenzaka, 44 m × 5 m, do 京都駅 (oeste) à casa leste', () => {
    expect(m.ruas).toHaveLength(1)
    expect(rua).toEqual({ nome: 'Sannenzaka', de: { x: -24, z: 3 }, ate: { x: 20, z: 3 }, largura: 5 })
    expect(g.comprimento).toBeCloseTo(44, 9)
    expect(g.largura).toBe(5)
    expect(g.ux).toBeCloseTo(1, 9) // corre para leste (+x)
    const xs = cantosRua(rua).map(c => c.x), zs = cantosRua(rua).map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([-24, 20, 0.5, 5.5])
  })

  it('metas: ruas = 1 e os outros eixos intactos', () => {
    const r = medir(m, kyoto)
    expect(r.ruas).toBe(1)
    expect(r.nomes.ruas).toEqual(['Sannenzaka'])
    expect(r.area).toBeGreaterThanOrEqual(15000)
    expect(r.marcos).toBe(3)
    expect(r.kit).toBe(6)
    expect(r.ambiente).toBe(3)
    expect(r.interiores).toBe(1)
    expect(m.bounds).toEqual({ minX: -73, maxX: 48, minZ: -55, maxZ: 70 })
    // nenhum rótulo novo: o nome da rua aparece só no mapa grande, desenhado pelo motor
    expect(m.labels).toHaveLength(4)
  })

  it('validarRuas e validateWorldContent aprovam', () => {
    expect(validarRuas(m)).toEqual([])
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  it('toda a faixa é caminhável (eixo e bordas a cada 0,25 m)', () => {
    const pts = amostrasRua(rua, 0.25, [-0.5, -0.4, -0.2, 0, 0.2, 0.4, 0.5])
    expect(pts.length).toBeGreaterThan(1200)
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios e móveis; a mais justa é exatamente 1 m (oficina em z = 6,5 e casa leste em x = 21)`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g, infla(s, 0.999)))).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g, infla(s, 1)))).toBe(true)
    const haruto = m.boxes[2], leste = m.boxes[4], oeste = m.boxes[5], torii = m.boxes[1]
    expect(haruto.z - haruto.d / 2 - (rua.de.z + g.largura / 2)).toBe(1)
    expect(leste.x - leste.w / 2 - rua.ate.x).toBe(1)
    expect(rua.de.z - g.largura / 2 - (oeste.z + oeste.d / 2)).toBe(2.5)
    expect(rua.de.z - g.largura / 2 - (torii.z + torii.d / 2)).toBeCloseTo(2.2, 9)
  })

  it(`folga ≥ ${FOLGA} m de árvores e banco; portal e returnAt da casa de chá fora da faixa`, () => {
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g, { x: 9, z: -5 }) - 0.8).toBeCloseTo(4.7, 9)
    expect(distanciaFaixa(g, { x: -4, z: -6 })).toBeGreaterThanOrEqual(FOLGA + 1)
    expect(distanciaFaixa(g, chayaInterior.portal.at)).toBeCloseTo(4.1, 9)
    expect(distanciaFaixa(g, chayaInterior.portal.returnAt!)).toBeGreaterThanOrEqual(FOLGA)
    expect(m.water).toEqual([])
  })

  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('do 京都駅 (anchors.start) se anda pela rua até a oficina do Haruto, o pátio do templo e a casa de chá', () => {
    expect(distanciaFaixa(g, m.anchors.start)).toBe(0) // o herói nasce sobre o calçamento
    rotaValida(m.anchors.start, rua.de)
    const travessia = rotaValida(rua.de, rua.ate)
    for (const p of travessia) expect(distanciaFaixa(g, p)).toBeLessThanOrEqual(1e-9)
    rotaValida(rua.de, { x: -18, z: 5.6 }) // porta da oficina do Haruto
    rotaValida({ x: 0, z: 3 }, { x: 0, z: -5.5 }) // pelo torii até o pátio da Yasaka-no-tō
    rotaValida(rua.ate, chayaInterior.portal.returnAt!) // porta da casa de chá da Tanaka
  })
})
