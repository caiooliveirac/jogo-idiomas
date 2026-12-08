// Kyoto · ruas nomeadas, lote 1 (#434): a Sannenzaka corre L-O pelo largo da rua do templo, do 京都駅 até a casa
// leste, diante da oficina do Haruto, do torii da Yasaka-no-tō e da casa de chá da Tanaka. Lote 2 (#448): a Ninenzaka
// sobe da beira da Sannenzaka, defronte da casa de chá, pelo lado leste do pátio da Yasaka-no-tō até a 裏の通り.
// Lote 3 (#460): a Yasaka-dōri abre a metade sul, do largo à rua de trás, de frente para o torii e a pagoda.
// Só números: sem navegador.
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
  it('Sannenzaka intacta no índice 0: 44 m × 5 m, do 京都駅 (oeste) à casa leste', () => {
    expect(m.ruas).toHaveLength(3)
    expect(rua).toEqual({ nome: 'Sannenzaka', de: { x: -24, z: 3 }, ate: { x: 20, z: 3 }, largura: 5 })
    expect(g.comprimento).toBeCloseTo(44, 9)
    expect(g.largura).toBe(5)
    expect(g.ux).toBeCloseTo(1, 9) // corre para leste (+x)
    const xs = cantosRua(rua).map(c => c.x), zs = cantosRua(rua).map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([-24, 20, 0.5, 5.5])
  })

  it('metas: ruas = 3 e os outros eixos intactos', () => {
    const r = medir(m, kyoto)
    expect(r.ruas).toBe(3)
    expect(r.nomes.ruas).toEqual(['Sannenzaka', 'Ninenzaka', 'Yasaka-dōri'])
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
    expect(m.water).toBeUndefined()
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

const rua2 = m.ruas![1]
const g2 = geometriaRua(rua2)

describe('Kyoto · Ninenzaka (ruas 1 → 2, #448)', () => {
  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('2ª rua: 27 m × 5 m no eixo x = 15, da beira da Sannenzaka (sul) à 裏の通り atrás da pagoda (norte)', () => {
    expect(rua2).toEqual({ nome: 'Ninenzaka', de: { x: 15, z: -1 }, ate: { x: 15, z: -28 }, largura: 5 })
    expect(g2.comprimento).toBe(27)
    expect(g2.largura).toBe(5)
    expect(g2.uz).toBe(-1) // sobe para o norte (−z)
    const xs = cantosRua(rua2).map(c => c.x), zs = cantosRua(rua2).map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([12.5, 17.5, -28, -1])
    const b = m.bounds
    for (const c of cantosRua(rua2)) expect(c.x >= b.minX && c.x <= b.maxX && c.z >= b.minZ && c.z <= b.maxZ).toBe(true)
  })

  it('toda a faixa é caminhável (eixo e bordas a cada 0,25 m)', () => {
    const pts = amostrasRua(rua2, 0.25, [-0.5, -0.4, -0.2, 0, 0.2, 0.4, 0.5])
    expect(pts.length).toBeGreaterThan(700)
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios e móveis; a mais justa é exatamente 2 m (quarteirão norte em z = −30)`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g2, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g2, infla(s, 1.999)))).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g2, infla(s, 2.001)))).toBe(true)
    const templo = m.boxes[0], leste = m.boxes[4], chaya = m.boxes[3]
    expect(rua2.de.x - g2.largura / 2 - (templo.x + templo.w / 2)).toBe(6) // pátio da pagoda a oeste
    expect(leste.x - leste.w / 2 - (rua2.de.x + g2.largura / 2)).toBe(3.5)
    expect(chaya.z - chaya.d / 2 - rua2.de.z).toBe(10) // a casa de chá fica logo ao sul, do outro lado da Sannenzaka
  })

  it(`folga ≥ ${FOLGA} m de árvores e banco; portal da casa de chá fora; não sobrepõe a Sannenzaka`, () => {
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g2, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g2, { x: 9, z: -5 }) - 0.8).toBeCloseTo(2.7, 9)
    expect(distanciaFaixa(g2, { x: -4, z: -6 })).toBeGreaterThanOrEqual(FOLGA + 1)
    expect(distanciaFaixa(g2, chayaInterior.portal.at)).toBeCloseTo(10.6, 9)
    expect(distanciaFaixa(g2, chayaInterior.portal.returnAt!)).toBeCloseTo(9.3, 9)
    // Sannenzaka (x −24..20, z 0,5..5,5): 1,5 m entre a borda norte dela e a ponta sul desta
    const san = { x: -2, z: 3, w: 44, d: 5 }
    expect(faixaTocaRetangulo(g2, san)).toBe(false)
    expect(faixaTocaRetangulo(g2, infla(san, 1.49))).toBe(false)
    expect(faixaTocaRetangulo(g2, infla(san, 1.5))).toBe(true)
    for (const c of cantosRua(rua)) expect(distanciaFaixa(g2, c)).toBeGreaterThanOrEqual(1.5)
  })

  it('validarRuas, metas e validateWorldContent aprovam com as três ruas', () => {
    expect(validarRuas(m)).toEqual([])
    expect(medir(m, kyoto).nomes.ruas).toEqual(['Sannenzaka', 'Ninenzaka', 'Yasaka-dōri'])
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  it('do 京都駅 pela Sannenzaka se sobe a rua inteira, até o pátio e o fundo da Yasaka-no-tō e a casa de chá', () => {
    rotaValida(m.anchors.start, rua2.de)
    rotaValida({ x: 15, z: 3 }, rua2.de) // da Sannenzaka, defronte da casa de chá
    const subida = rotaValida(rua2.de, rua2.ate)
    for (const p of subida) expect(distanciaFaixa(g2, p)).toBeLessThanOrEqual(1e-9)
    rotaValida(m.anchors.start, rua2.ate)
    rotaValida({ x: 15, z: -14 }, { x: 8, z: -14 }) // face leste da pagoda
    rotaValida(rua2.ate, { x: 0, z: -24 }) // fundo da pagoda, na 裏の通り
    rotaValida(rua2.de, chayaInterior.portal.returnAt!) // porta da casa de chá da Tanaka
  })
})

const rua3 = m.ruas![2]
const g3 = geometriaRua(rua3)

describe('Kyoto · Yasaka-dōri (ruas 2 → 3, #460)', () => {
  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('índices intactos e 3ª rua no índice 2: 55 m × 4 m no eixo x = −5, do largo à rua de trás', () => {
    expect(m.ruas![0]).toEqual({ nome: 'Sannenzaka', de: { x: -24, z: 3 }, ate: { x: 20, z: 3 }, largura: 5 })
    expect(m.ruas![1]).toEqual({ nome: 'Ninenzaka', de: { x: 15, z: -1 }, ate: { x: 15, z: -28 }, largura: 5 })
    expect(rua3).toEqual({ nome: 'Yasaka-dōri', de: { x: -5, z: 7 }, ate: { x: -5, z: 62 }, largura: 4 })
    expect(g3.comprimento).toBe(55)
    expect(g3.largura).toBe(4)
    expect(g3.uz).toBe(1) // desce para o sul (+z)
    const xs = cantosRua(rua3).map(c => c.x), zs = cantosRua(rua3).map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([-7, -3, 7, 62])
    const b = m.bounds
    for (const c of cantosRua(rua3)) expect(c.x >= b.minX && c.x <= b.maxX && c.z >= b.minZ && c.z <= b.maxZ).toBe(true)
  })

  it('toda a faixa é caminhável (eixo e bordas a cada 0,25 m)', () => {
    const pts = amostrasRua(rua3, 0.25, [-0.5, -0.4, -0.2, 0, 0.2, 0.4, 0.5])
    expect(pts.length).toBeGreaterThan(1400)
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios e móveis; a mais justa é exatamente 1 m (fachadas da 小路)`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g3, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g3, infla(s, 0.999)))).toBe(false)
    expect(solidos.some(s => faixaTocaRetangulo(g3, infla(s, 1)))).toBe(true)
    const haruto = m.boxes[2], chaya = m.boxes[3]
    expect((rua3.de.x - g3.largura / 2) - (haruto.x + haruto.w / 2)).toBe(6) // a oficina do Haruto fica 6 m a oeste da faixa
    expect(rua3.de.z - (rua.de.z + g.largura / 2)).toBe(1.5) // da borda sul da Sannenzaka à ponta norte da faixa
    expect((chaya.x - chaya.w / 2) - (rua3.de.x + g3.largura / 2)).toBe(12) // a casa de chá da Tanaka fica 12 m a leste da faixa
    // borda sul: 2 m até as fachadas da fileira da borda (z 64)
    const borda = m.boxes.find(b => b.z === 67)
    expect(borda).toBeDefined()
    expect(borda!.z - borda!.d / 2 - rua3.ate.z).toBe(2)
  })

  it(`folga ≥ ${FOLGA} m de árvores e banco; portal e returnAt da casa de chá a 17 m; sem sobreposição das irmãs`, () => {
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g3, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g3, { x: -9, z: -5 }) - 0.8).toBeCloseTo(11.365525060596436, 9)
    expect(distanciaFaixa(g3, { x: 9, z: -5 }) - 0.8).toBeCloseTo(16.170562748477142, 9)
    expect(distanciaFaixa(g3, { x: -4, z: -6 })).toBe(13)
    expect(distanciaFaixa(g3, chayaInterior.portal.at)).toBe(17)
    expect(distanciaFaixa(g3, chayaInterior.portal.returnAt!)).toBe(17)
    // Sannenzaka (x −24..20, z 0,5..5,5): 1,5 m entre a borda sul dela e a ponta norte desta
    const san = { x: -2, z: 3, w: 44, d: 5 }
    expect(faixaTocaRetangulo(g3, san)).toBe(false)
    expect(faixaTocaRetangulo(g3, infla(san, 1.49))).toBe(false)
    expect(faixaTocaRetangulo(g3, infla(san, 1.5))).toBe(true)
    // Ninenzaka (x 12,5..17,5, z −28..−1): mais de 15 m a leste
    const nin = { x: 15, z: -14.5, w: 5, d: 27 }
    expect(faixaTocaRetangulo(g3, nin)).toBe(false)
    expect(faixaTocaRetangulo(g3, infla(nin, 15))).toBe(false)
    for (const c of cantosRua(rua)) expect(distanciaFaixa(g3, c)).toBeGreaterThanOrEqual(1.5)
    for (const c of cantosRua(rua2)) expect(distanciaFaixa(g3, c)).toBeGreaterThan(15)
  })

  it('validarRuas vazio, metas 3/3 e validateWorldContent sem erros', () => {
    expect(validarRuas(m)).toEqual([])
    const r = medir(m, kyoto)
    expect(r.ruas).toBe(3)
    expect(r.nomes.ruas).toEqual(['Sannenzaka', 'Ninenzaka', 'Yasaka-dōri'])
    expect(r.area).toBeGreaterThanOrEqual(15000)
    expect(r.marcos).toBe(3)
    expect(r.kit).toBe(6)
    expect(r.ambiente).toBe(3)
    expect(r.interiores).toBe(1)
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  it('do 京都駅 pela Sannenzaka se desce a rua inteira, até o torii, a pagoda, a oficina, a casa de chá e o trecho sul', () => {
    rotaValida(m.anchors.start, rua3.de)
    rotaValida({ x: -5, z: 3 }, rua3.de) // da Sannenzaka, no eixo da nova rua
    const descida = rotaValida(rua3.de, rua3.ate)
    for (const p of descida) expect(distanciaFaixa(g3, p)).toBeLessThanOrEqual(1e-9)
    rotaValida(rua3.de, { x: -18, z: 5.6 }) // porta da oficina do Haruto, a oeste do largo
    rotaValida({ x: -5, z: 7 }, { x: 0, z: -5.5 }) // pelo torii até o pátio da Yasaka-no-tō
    rotaValida(rua3.de, chayaInterior.portal.returnAt!) // porta da casa de chá da Tanaka, a leste
    rotaValida(m.anchors.start, rua3.ate) // o trecho sul inteiro, no fim da rua
    rotaValida(rua3.ate, { x: -5, z: 58 }) // a rua de trás, diante da nova rua
  })
})
