// Cairo · ruas nomeadas:
// - lote 1 (#575): a شارع المعز · Shari' al-Muizz liga a estação محطة مصر ao arco norte, passando diante da ahwa do
//   ʿAmm Sayyid, do Complexo de Qalawun e do Sabil-Kuttab de Katkhuda.
// - lote 2 (#907): o سوق الصاغة · Suq al-Sagha sai da faixa sul junto à estação, atravessa o arco sul passando pelo
//   Omar na calçada oeste e sobe até desembocar no Largo do Khan (Amira e travessa de Katkhuda).
// Só números: sem navegador.
import { describe, expect, it } from 'vitest'
import { cairo } from '../content/cairo.ts'
import { cairoMapa as m } from '../content/cairo-mapa.ts'
import { ahwaSayyidInterior } from '../content/cairo-interiores.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { world } from '../content/world.ts'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { cameraSolids, furnishings } from './ambiente.ts'
import { buildingSolids } from './entrada.ts'
import { stationCameraSolids } from './estacoes.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import type { Vec } from './types.ts'
import { medir } from './metas.ts'
import { amostrasRua, cantosRua, distanciaFaixa, faixaTocaRetangulo, geometriaRua, validarRuas } from './ruas.ts'
import { validateWorldContent } from './validar-conteudo.ts'

const FOLGA = 0.6
const NOME = "شارع المعز · Shari' al-Muizz"
const NOME2 = 'سوق الصاغة · Suq al-Sagha'
const NOME3 = 'حارة الدرب الأصفر · Harat al-Darb al-Asfar'
const rua = m.ruas![0]
const g = geometriaRua(rua)
const solidos = [...m.boxes.flatMap(buildingSolids), ...furnishings(m), ...(m.extraSolids ?? [])].filter(s => s.top > 0)
const infla = (s: { x: number; z: number; w: number; d: number }, f: number) => ({ x: s.x, z: s.z, w: s.w + 2 * f, d: s.d + 2 * f })

describe("Cairo · شارع المعز · Shari' al-Muizz (ruas 0 → 1, #575)", () => {
  it('1ª rua: 80 m × 4 m, da estação (sul) ao arco norte, dentro dos bounds', () => {
    expect(m.ruas).toHaveLength(3)
    expect(rua).toEqual({ nome: NOME, de: { x: 0, z: 26 }, ate: { x: 0, z: -54 }, largura: 4 })
    expect(g.comprimento).toBeCloseTo(80, 9)
    expect(g.largura).toBe(4)
    expect(g.uz).toBeCloseTo(-1, 9) // sobe para o norte (−z)
    const cs = cantosRua(rua), xs = cs.map(c => c.x), zs = cs.map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)].map(v => v + 0)).toEqual([-2, 2, -54, 26])
    for (const c of cs) {
      expect(c.x).toBeGreaterThan(m.bounds.minX); expect(c.x).toBeLessThan(m.bounds.maxX)
      expect(c.z).toBeGreaterThan(m.bounds.minZ); expect(c.z).toBeLessThan(m.bounds.maxZ)
    }
  })

  it('metas: a rua conta, e os outros eixos não regridem', () => {
    // Sem fixar o valor dos outros eixos: outras missões do Cairo os mudam (moradores 6 → 8 quebrou este teste
    // na mesma tarde). A rua não pode diminuir nada que já existia quando ela entrou.
    const r = medir(m, cairo, Object.keys(FICHAS.cairo ?? {}).length)
    expect(r.ruas).toBeGreaterThanOrEqual(1)
    expect(r.nomes.ruas).toContain(NOME)
    expect(r.area).toBeGreaterThanOrEqual(8832)
    expect(r.ambiente).toBeGreaterThanOrEqual(3)
    expect(r.interiores).toBeGreaterThanOrEqual(1)
    expect(r.npcs).toBeGreaterThanOrEqual(6)
    expect(r.conversa).toBeGreaterThanOrEqual(6)
    // o rótulo antigo segue em labels; o mapa grande só não o repete
    expect(m.labels.filter(l => l.text === NOME)).toHaveLength(1)
  })

  it('validarRuas e validateWorldContent aprovam', () => {
    expect(validarRuas(m)).toEqual([])
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  it('toda a faixa é caminhável (amostra a 0,25 m)', () => {
    const pts = amostrasRua(rua, 0.25)
    expect(pts.length).toBeGreaterThan(1600) // 80 m × 4 m
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios e móveis; bancos a 1,525 m e paredes a 3 m`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    for (const [bx, bz] of [[-4.3, 10.5], [4.3, -2]] as [number, number][]) {
      const banco = furnishings(m).find(s => s.x === bx && s.z === bz)
      expect(banco, `banco ${bx},${bz}`).toBeTruthy()
      expect(faixaTocaRetangulo(g, infla(banco!, FOLGA))).toBe(false)
      const faceInterna = bx < 0 ? bx + banco!.w / 2 : bx - banco!.w / 2
      expect(distanciaFaixa(g, { x: faceInterna, z: bz })).toBeCloseTo(1.525, 9)
    }
    // calçadas de 3 m até as fachadas oeste/leste (x = ±5)
    expect(distanciaFaixa(g, { x: -5, z: 0 })).toBeCloseTo(3, 9)
    expect(distanciaFaixa(g, { x: 5, z: 0 })).toBeCloseTo(3, 9)
  })

  it(`vão livre do arco: pilares a 2,1 m, fim da rua 1,55 m ao norte do arco`, () => {
    const arco = m.boxes.find(b => b.name === 'قوس · arco da al-Muizz')!
    const pilares = buildingSolids(arco)
    expect(pilares).toHaveLength(2)
    for (const p of pilares) {
      expect(faixaTocaRetangulo(g, infla(p, FOLGA))).toBe(false)
      const faceInterna = p.x < 0 ? p.x + p.w / 2 : p.x - p.w / 2
      expect(distanciaFaixa(g, { x: faceInterna, z: p.z })).toBeCloseTo(2.1, 9)
    }
    expect(arco.z - arco.d / 2 - rua.ate.z).toBeCloseTo(1.55, 9) // face norte em z −52,45; fim em z −54
    expect(isBlocked(m, { x: 0, z: arco.z })).toBe(false) // passa-se por baixo do vão
  })

  it(`folga ≥ ${FOLGA} m das árvores, do portal/returnAt da ahwa e do volume da estação`, () => {
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g, ahwaSayyidInterior.portal.at)).toBeCloseTo(3.6, 9)
    expect(distanciaFaixa(g, ahwaSayyidInterior.portal.returnAt)).toBeCloseTo(1.8, 9)
    // estação محطة مصر: pavilhão cultural (#598, 7,4 × 4,4 m em x −5,1, z 29,6) no cameraSolids; a face norte (z 27,4) fica 1,4 m ao sul da rua (z 26)
    const volumesEstacao = stationCameraSolids(m)
    expect(volumesEstacao.length).toBeGreaterThan(0)
    const cam = cameraSolids(m)
    for (const v of volumesEstacao) {
      expect(cam).toContainEqual(v)
      expect(faixaTocaRetangulo(g, infla(v, FOLGA))).toBe(false)
    }
    const estacao = volumesEstacao[0]
    expect(distanciaFaixa(g, { x: estacao.x + estacao.w / 2, z: estacao.z - estacao.d / 2 })).toBeCloseTo(1.4, 9)
    expect(rua.de.z).toBeLessThan(m.stations![0].at.z) // sai ao norte da estação
    expect(distanciaFaixa(g, m.anchors.start)).toBeLessThanOrEqual(1e-9) // engloba o ponto de partida
  })

  it('os 5 moradores ficam nas calçadas; Ḥasan na borda leste (x = 2)', () => {
    const at = (id: string) => cairo.npcs.find(n => n.id === id)!.at
    for (const id of ['sayyid', 'salma', 'nadia', 'karim', 'tarek']) {
      expect(Math.abs(at(id).x), id).toBeGreaterThan(rua.largura / 2)
      expect(distanciaFaixa(g, at(id)), id).toBeGreaterThan(0)
    }
    expect(at('hasan')).toEqual({ x: 2, z: 13 })
    expect(distanciaFaixa(g, at('hasan'))).toBeLessThanOrEqual(1e-9) // sobre a borda leste do calçamento
  })

  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('do início e da estação se sobe a rua até a ahwa, Qalawun, Katkhuda e o lado norte do arco', () => {
    const ahwa = ahwaSayyidInterior.portal.returnAt
    const qalawun = { x: -4.4, z: -20 }, katkhuda = { x: 4.4, z: -44 }, norteDoArco = { x: 0, z: -56 }
    for (const origem of [m.anchors.start, m.stations![0].at]) {
      rotaValida(origem, rua.de)
      const subida = rotaValida(rua.de, rua.ate)
      // a subida corre dentro da faixa: é a rua que leva ao arco
      for (const p of subida) expect(distanciaFaixa(g, p)).toBeLessThanOrEqual(1e-9)
      expect(dist(subida.at(-1)!, rua.ate)).toBe(0)
      rotaValida(rua.ate, norteDoArco)
      rotaValida(rua.de, ahwa)
      rotaValida(origem, qalawun)
      rotaValida(origem, katkhuda)
    }
  })
})

describe('Cairo · سوق الصاغة · Suq al-Sagha (ruas 1 → 2, #907)', () => {
  const rua2 = m.ruas![1]
  const g2 = geometriaRua(rua2)
  const omar = { x: 20.3, z: 21 }
  const amira = { x: 34, z: -49.5 }

  it('2ª rua: 68 m × 3 m, da faixa sul sob o arco até o Largo do Khan, dentro dos bounds', () => {
    expect(m.ruas).toHaveLength(3)
    expect(m.ruas![0]).toEqual({ nome: NOME, de: { x: 0, z: 26 }, ate: { x: 0, z: -54 }, largura: 4 })
    expect(rua2).toEqual({ nome: NOME2, de: { x: 22, z: 31 }, ate: { x: 22, z: -37 }, largura: 3 })
    expect(g2.comprimento).toBeCloseTo(68, 9)
    expect(g2.largura).toBe(3)
    expect(g2.uz).toBeCloseTo(-1, 9) // sobe para o norte (−z)
    const cs = cantosRua(rua2), xs = cs.map(c => c.x), zs = cs.map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)].map(v => v + 0)).toEqual([20.5, 23.5, -37, 31])
    for (const c of cs) {
      expect(c.x).toBeGreaterThan(m.bounds.minX); expect(c.x).toBeLessThan(m.bounds.maxX)
      expect(c.z).toBeGreaterThan(m.bounds.minZ); expect(c.z).toBeLessThan(m.bounds.maxZ)
    }
    expect(m.bounds.maxZ - rua2.de.z).toBeCloseTo(1, 9) // 1 m de margem antes de maxZ = 32
  })

  it('metas: ruas = 3 (Shari\' al-Muizz, Suq al-Sagha e Harat al-Darb al-Asfar), sem regressão nos demais eixos', () => {
    const r = medir(m, cairo, Object.keys(FICHAS.cairo ?? {}).length)
    expect(r.ruas).toBe(3)
    expect(r.nomes.ruas).toEqual([NOME, NOME2, NOME3])
    expect(r.area).toBeGreaterThanOrEqual(15000)
    expect(r.fachadas).toBeGreaterThanOrEqual(24)
    expect(r.ambiente).toBeGreaterThanOrEqual(3)
    expect(r.interiores).toBeGreaterThanOrEqual(1)
    expect(r.npcs).toBeGreaterThanOrEqual(10)
    expect(r.conversa).toBeGreaterThanOrEqual(6)
    // o rótulo solto labels[5] segue nos dados; o mapa grande só não o repete
    expect(m.labels.filter(l => l.text === NOME2)).toHaveLength(1)
  })

  it('validarRuas e validateWorldContent aprovam com as 3 ruas', () => {
    expect(validarRuas(m)).toEqual([])
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  it('toda a faixa é caminhável (amostra a 0,25 m)', () => {
    const pts = amostrasRua(rua2, 0.25)
    expect(pts.length).toBeGreaterThan(1000) // 68 m × 3 m
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios, móveis, árvores, portal da ahwa e estação; calçadas de 2 m e pilares do arco sul a 1,1 m`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g2, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g2, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g2, ahwaSayyidInterior.portal.at)).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g2, ahwaSayyidInterior.portal.returnAt)).toBeGreaterThanOrEqual(FOLGA)
    for (const v of stationCameraSolids(m))
      expect(faixaTocaRetangulo(g2, infla(v, FOLGA))).toBe(false)
    // calçadas de 2 m até as fachadas da fileira A (x = 18,5) e da fileira B (x = 25,5)
    expect(distanciaFaixa(g2, { x: 18.5, z: 0 })).toBeCloseTo(2, 9)
    expect(distanciaFaixa(g2, { x: 25.5, z: 0 })).toBeCloseTo(2, 9)
    // arco sul em { x: 22, z: 29.5, w: 7, d: 0.9 }: pilares com faces internas em x 19,4 e 24,6 (1,1 m da faixa)
    const arcoSul = m.boxes.find(b => b.kind === 'arco' && b.x === 22 && b.z === 29.5)!
    expect(arcoSul).toBeTruthy()
    const pilares = buildingSolids(arcoSul)
    expect(pilares).toHaveLength(2)
    for (const p of pilares) {
      expect(faixaTocaRetangulo(g2, infla(p, FOLGA))).toBe(false)
      const faceInterna = p.x < rua2.de.x ? p.x + p.w / 2 : p.x - p.w / 2
      expect(distanciaFaixa(g2, { x: faceInterna, z: p.z })).toBeCloseTo(1.1, 9)
    }
    expect(rua2.de.z - (arcoSul.z + arcoSul.d / 2)).toBeCloseTo(1.05, 9) // face sul em z 29,95; início em z 31
    expect(isBlocked(m, { x: 22, z: arcoSul.z })).toBe(false) // passa-se por baixo do vão livre
  })

  it('não sobrepõe a Shari\' al-Muizz: separação exata de 18,5 m', () => {
    const cs2 = cantosRua(rua2)
    for (const c of cs2) expect(distanciaFaixa(g, c)).toBeGreaterThanOrEqual(18.5 - 1e-9)
    expect(Math.min(...cs2.map(c => distanciaFaixa(g, c)))).toBeCloseTo(18.5, 9)
    for (const c of cantosRua(rua)) expect(distanciaFaixa(g2, c)).toBeGreaterThanOrEqual(18.5 - 1e-9)
    expect(amostrasRua(rua2, 0.25).filter(p => distanciaFaixa(g, p) < 18.5 - 1e-9)).toEqual([])
  })

  it('Omar segue intacto na calçada oeste, a 0,2 m fora do meio-fio', () => {
    const posOmar = cairo.npcs.find(n => n.id === 'omar')!.at
    expect(posOmar).toEqual(omar)
    expect(posOmar.x).toBeLessThan(rua2.de.x - rua2.largura / 2)
    expect(distanciaFaixa(g2, posOmar)).toBeCloseTo(0.2, 9)
  })

  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('do início e da estação se entra no Suq al-Sagha, sobe toda a faixa e alcança Omar, Amira (Largo do Khan) e Katkhuda', () => {
    const katkhuda = { x: 4.4, z: -44 }
    expect(cairo.npcs.find(n => n.id === 'amira')!.at).toEqual(amira)
    for (const origem of [m.anchors.start, m.stations![0].at]) {
      rotaValida(origem, rua2.de)
      const subida = rotaValida(rua2.de, rua2.ate)
      for (const p of subida) expect(distanciaFaixa(g2, p)).toBeLessThanOrEqual(1e-9)
      expect(dist(subida.at(-1)!, rua2.ate)).toBe(0)
      rotaValida(rua2.de, omar)
      rotaValida(rua2.ate, amira)
      rotaValida(rua2.ate, katkhuda)
    }
  })
})

describe('Cairo · حارة الدرب الأصفر · Harat al-Darb al-Asfar (ruas 2 → 3, #969)', () => {
  const rua3 = m.ruas![2]
  const g2 = geometriaRua(m.ruas![1])
  const g3 = geometriaRua(rua3)
  const amira = { x: 34, z: -49.5 }

  it('3ª rua: 68 m × 3 m, da faixa sul sob o arco até o Largo do Khan, dentro dos bounds', () => {
    expect(m.ruas).toHaveLength(3)
    expect(m.ruas![0]).toEqual({ nome: NOME, de: { x: 0, z: 26 }, ate: { x: 0, z: -54 }, largura: 4 })
    expect(m.ruas![1]).toEqual({ nome: NOME2, de: { x: 22, z: 31 }, ate: { x: 22, z: -37 }, largura: 3 })
    expect(rua3).toEqual({ nome: NOME3, de: { x: 42, z: 31 }, ate: { x: 42, z: -37 }, largura: 3 })
    expect(g3.comprimento).toBeCloseTo(68, 9)
    expect(g3.largura).toBe(3)
    expect(g3.uz).toBeCloseTo(-1, 9) // sobe para o norte (−z)
    const cs = cantosRua(rua3), xs = cs.map(c => c.x), zs = cs.map(c => c.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)].map(v => v + 0)).toEqual([40.5, 43.5, -37, 31])
    for (const c of cs) {
      expect(c.x).toBeGreaterThan(m.bounds.minX); expect(c.x).toBeLessThan(m.bounds.maxX)
      expect(c.z).toBeGreaterThan(m.bounds.minZ); expect(c.z).toBeLessThan(m.bounds.maxZ)
    }
    expect(m.bounds.maxZ - rua3.de.z).toBeCloseTo(1, 9) // 1 m de margem antes de maxZ = 32
  })

  it('metas: ruas = 3, sem regressão nos demais eixos', () => {
    const r = medir(m, cairo, Object.keys(FICHAS.cairo ?? {}).length)
    expect(r.ruas).toBe(3)
    expect(r.nomes.ruas).toEqual([NOME, NOME2, NOME3])
    expect(r.area).toBeGreaterThanOrEqual(15000)
    expect(r.fachadas).toBeGreaterThanOrEqual(24)
    expect(r.ambiente).toBeGreaterThanOrEqual(3)
    expect(r.interiores).toBeGreaterThanOrEqual(1)
    expect(r.npcs).toBeGreaterThanOrEqual(10)
    expect(r.conversa).toBeGreaterThanOrEqual(6)
    // o rótulo solto labels[6] segue nos dados; o mapa grande só não o repete
    expect(m.labels.filter(l => l.text === NOME3)).toHaveLength(1)
  })

  it('validarRuas e validateWorldContent aprovam com as 3 ruas', () => {
    expect(validarRuas(m)).toEqual([])
    expect(validateWorldContent(world, QUESTS, rpg).errors).toEqual([])
  })

  it('toda a faixa é caminhável (amostra a 0,25 m)', () => {
    const pts = amostrasRua(rua3, 0.25)
    expect(pts.length).toBeGreaterThan(1000) // 68 m × 3 m
    expect(pts.filter(p => isBlocked(m, p))).toEqual([])
  })

  it(`folga ≥ ${FOLGA} m de prédios, móveis, árvores, portal da ahwa e estação; calçadas de 2 m e pilares do arco sul a 1,1 m`, () => {
    for (const s of solidos) expect(faixaTocaRetangulo(g3, infla(s, FOLGA)), `${s.x},${s.z}`).toBe(false)
    for (const p of m.props.filter(o => o.kind === 'arvore' || o.kind === 'fonte'))
      expect(distanciaFaixa(g3, p) - (p.r ?? 0.6), `${p.x},${p.z}`).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g3, ahwaSayyidInterior.portal.at)).toBeGreaterThanOrEqual(FOLGA)
    expect(distanciaFaixa(g3, ahwaSayyidInterior.portal.returnAt)).toBeGreaterThanOrEqual(FOLGA)
    for (const v of stationCameraSolids(m))
      expect(faixaTocaRetangulo(g3, infla(v, FOLGA))).toBe(false)
    // calçadas de 2 m até as fachadas da fileira C (x = 38,5) e da fileira D (x = 45,5)
    expect(distanciaFaixa(g3, { x: 38.5, z: 0 })).toBeCloseTo(2, 9)
    expect(distanciaFaixa(g3, { x: 45.5, z: 0 })).toBeCloseTo(2, 9)
    // arco sul em { x: 42, z: 29.5, w: 7, d: 0.9 }: pilares com faces internas em x 39,4 e 44,6 (1,1 m da faixa)
    const arcoSul = m.boxes.find(b => b.kind === 'arco' && b.x === 42 && b.z === 29.5)!
    expect(arcoSul).toBeTruthy()
    const pilares = buildingSolids(arcoSul)
    expect(pilares).toHaveLength(2)
    for (const p of pilares) {
      expect(faixaTocaRetangulo(g3, infla(p, FOLGA))).toBe(false)
      const faceInterna = p.x < rua3.de.x ? p.x + p.w / 2 : p.x - p.w / 2
      expect(distanciaFaixa(g3, { x: faceInterna, z: p.z })).toBeCloseTo(1.1, 9)
    }
    expect(rua3.de.z - (arcoSul.z + arcoSul.d / 2)).toBeCloseTo(1.05, 9) // face sul em z 29,95; início em z 31
    expect(isBlocked(m, { x: 42, z: arcoSul.z })).toBe(false) // passa-se por baixo do vão livre
  })

  it('não sobrepõe as outras ruas: separação exata de 38,5 m da Shari\' al-Muizz e 17 m do Suq al-Sagha', () => {
    const cs3 = cantosRua(rua3)
    for (const c of cs3) expect(distanciaFaixa(g, c)).toBeGreaterThanOrEqual(38.5 - 1e-9)
    expect(Math.min(...cs3.map(c => distanciaFaixa(g, c)))).toBeCloseTo(38.5, 9)
    for (const c of cantosRua(rua)) expect(distanciaFaixa(g3, c)).toBeGreaterThanOrEqual(38.5 - 1e-9)
    expect(amostrasRua(rua3, 0.25).filter(p => distanciaFaixa(g, p) < 38.5 - 1e-9)).toEqual([])
    for (const c of cs3) expect(distanciaFaixa(g2, c)).toBeGreaterThanOrEqual(17 - 1e-9)
    expect(Math.min(...cs3.map(c => distanciaFaixa(g2, c)))).toBeCloseTo(17, 9)
    for (const c of cantosRua(m.ruas![1])) expect(distanciaFaixa(g3, c)).toBeGreaterThanOrEqual(17 - 1e-9)
    expect(amostrasRua(rua3, 0.25).filter(p => distanciaFaixa(g2, p) < 17 - 1e-9)).toEqual([])
  })

  const rotaValida = (de: Vec, para: Vec) => {
    const r = walkingRoute(m, de, para)
    expect(r.at(-1), `${para.x},${para.z}`).toEqual(para)
    for (const p of r) expect(isBlocked(m, p), `${p.x},${p.z}`).toBe(false)
    return r
  }

  it('do início e da estação se entra no Harat al-Darb al-Asfar, sobe toda a faixa e alcança Amira (Largo do Khan), Katkhuda e Omar (pelas travessas)', () => {
    const katkhuda = { x: 4.4, z: -44 }
    const omar = { x: 20.3, z: 21 }
    expect(cairo.npcs.find(n => n.id === 'amira')!.at).toEqual(amira)
    for (const origem of [m.anchors.start, m.stations![0].at]) {
      rotaValida(origem, rua3.de)
      const subida = rotaValida(rua3.de, rua3.ate)
      for (const p of subida) expect(distanciaFaixa(g3, p)).toBeLessThanOrEqual(1e-9)
      expect(dist(subida.at(-1)!, rua3.ate)).toBe(0)
      rotaValida(rua3.ate, amira)
      rotaValida(rua3.ate, katkhuda)
      rotaValida(rua3.ate, omar)
    }
  })
})
