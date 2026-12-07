// Lotes xian-area-7496 e xian-area-11740: Xi'an cresce com quarteirões novos (a leste e a oeste), sem mexer no traçado antigo.
import { describe, expect, it } from 'vitest'
import { LOJA_PAOMO, xianMapa } from '../content/xian-mapa.ts'
import { multidaoXian } from '../content/multidao-xian.ts'
import { xian } from '../content/xian.ts'
import { casario, casasComuns } from './casario.ts'
import { buildingSolids } from './entrada.ts'
import { isBlocked, walkingRoute, type Box } from './map.ts'
import { medir } from './metas.ts'
import type { Vec } from './types.ts'

const m = xianMapa
const ANTIGOS = 3 + 7 + 6 + 2 // Torre, Mesquita, paomo + fileiras oeste e leste + bocas da viela
/** Lote 7496 (QUARTEIROES_NOVOS, índices 18..68): [x, z, w, d, kind, frente], como foram entregues. */
const LOTE_7496: [number, number, number, number, string, string | null][] = [[16,-16.5,7,7,"loja-xian","+x"],[16,-9.5,7,7,"loja-xian","+x"],[16,-2.5,7,7,"loja-xian","+x"],[16,4.5,7,7,"loja-xian","+x"],[16,11.5,7,7,"loja-xian","+x"],[16,18.5,7,7,"loja-xian","+x"],[16,25.5,7,7,"loja-xian","+x"],[31,-16.333,7,7.333,"loja-xian","-x"],[31,-9,7,7.333,"loja-xian","-x"],[31,-1.667,7,7.333,"loja-xian","-x"],[31,11.5,7,7,"loja-xian","-x"],[31,18.5,7,7,"loja-xian","-x"],[31,25.5,7,7,"loja-xian","-x"],[38,-16.333,7,7.333,"loja-xian","+x"],[38,-9,7,7.333,"loja-xian","+x"],[38,-1.667,7,7.333,"loja-xian","+x"],[38,11.5,7,7,"loja-xian","+x"],[38,18.5,7,7,"loja-xian","+x"],[38,25.5,7,7,"loja-xian","+x"],[54,-36.167,8,7.667,"loja-xian","-x"],[54,-28.5,8,7.667,"loja-xian","-x"],[54,-20.833,8,7.667,"loja-xian","-x"],[54,-13.167,8,7.667,"loja-xian","-x"],[54,-5.5,8,7.667,"loja-xian","-x"],[54,2.167,8,7.667,"loja-xian","-x"],[54,9.833,8,7.667,"loja-xian","-x"],[54,17.5,8,7.667,"loja-xian","-x"],[54,25.167,8,7.667,"loja-xian","-x"],[23,-36.5,6,7,"loja-xian","+z"],[29,-36.5,6,7,"loja-xian","+z"],[35,-36.5,6,7,"loja-xian","+z"],[41,-36.5,6,7,"loja-xian","+z"],[-29,42,6,8,"loja-xian","-z"],[-23,42,6,8,"loja-xian","-z"],[-17,42,6,8,"loja-xian","-z"],[-11,42,6,8,"loja-xian","-z"],[-5,42,6,8,"loja-xian","-z"],[1,42,6,8,"loja-xian","-z"],[7,42,6,8,"loja-xian","-z"],[13,42,6,8,"loja-xian","-z"],[19,42,6,8,"loja-xian","-z"],[25,42,6,8,"loja-xian","-z"],[31,42,6,8,"loja-xian","-z"],[37,42,6,8,"loja-xian","-z"],[43,42,6,8,"loja-xian","-z"],[49,42,6,8,"loja-xian","-z"],[55,42,6,8,"loja-xian","-z"],[23.5,-21.5,7,0.6,"paifang",null],[45.75,27.5,7,0.6,"paifang",null],[30,-27,3.2,2.4,"quiosque","+z"],[42,-26,3.2,2.4,"quiosque","+z"]]
const normal = { '+x': [1, 0], '-x': [-1, 0], '+z': [0, 1], '-z': [0, -1] } as const
const loja = (x: number, z: number, d: number, frente: Box['frente']) => ({ x, z, w: 8, d, kind: 'loja-xian', frente })

describe('Xi\'an · Beiyuanmen: área caminhável (lote 11740)', () => {
  it('bateu o lote e parou; os outros eixos ficam como estavam', () => {
    const md = medir(m, xian)
    expect(md.area).toBeGreaterThanOrEqual(11740)
    expect(md.area).toBeLessThan(15000)
    expect(m.bounds).toEqual({ minX: -80, maxX: 58, minZ: -40, maxZ: 46 })
    // o eixo kit é do motor visual (casas-loja próprias de Xi'an), não deste lote
    expect(md.ruas).toBe(0)
    expect(md.ambiente).toBe(0)
    expect(m.estilo).toBe('china')
    expect(m.kitCasas?.every(k => k.startsWith('xian-')) ?? true).toBe(true)
    expect(m.water).toEqual([])
  })

  it('o traçado antigo continua idêntico (caixas, âncoras, estação, multidão)', () => {
    expect(m.boxes[0]).toMatchObject({ x: 0, z: -30, w: 24, d: 14, h: 9, kind: 'torre-tambor' })
    expect(m.boxes[1]).toMatchObject({ x: -24, z: -8, w: 12, d: 14, h: 4.5, kind: 'mesquita' })
    expect(m.boxes[2]).toBe(LOJA_PAOMO)
    expect(LOJA_PAOMO).toMatchObject({ x: 8.5, z: 4.5, w: 8, d: 7, entry: 'west' })
    const oeste = [[25.5, 7], [18.5, 7], [11.5, 7], [4.5, 7], [-2.5, 7], [-13, 6], [-19.5, 7]] as const
    const leste = [[25.5, 7], [18.5, 7], [11.5, 7], [-2.5, 7], [-9.5, 7], [-16.5, 7]] as const
    oeste.forEach(([z, d], i) => expect(m.boxes[3 + i]).toMatchObject(loja(-8.5, z, d, '+x')))
    leste.forEach(([z, d], i) => expect(m.boxes[10 + i]).toMatchObject(loja(8.5, z, d, '-x')))
    expect(m.boxes[16]).toMatchObject({ x: -15.25, z: -3.5, w: 5.5, d: 5, frente: '-z' })
    expect(m.boxes[17]).toMatchObject({ x: -15.25, z: -12.5, w: 5.5, d: 5, frente: '+z' })
    expect(m.anchors).toEqual({ start: { x: 0, z: 30 }, hug: { x: 0, z: 18 }, lena: { x: 0, z: -18 }, lenaWait: { x: 0, z: -18 }, decoys: [], clumps: [] })
    expect(m.stations).toEqual([{ id: 'xian', at: { x: -3, z: 33 }, label: '西安站' }])
    expect(m.multidao).toBe(multidaoXian)
    expect(m.ruas).toBeUndefined()
    expect(m.ambiente).toBeUndefined()
  })

  it('o lote 7496 (índices 18..68) continua idêntico e o lote novo só vem depois', () => {
    const r = (n: number) => Math.round(n * 1000) / 1000
    expect(m.boxes.slice(18, 69).map(b => [r(b.x), r(b.z), r(b.w), r(b.d), b.kind, b.frente ?? null])).toEqual(LOTE_7496)
    const novos = m.boxes.slice(69)
    expect(novos.length).toBeGreaterThan(0)
    // o lote novo fica todo a oeste da Beiyuanmen, longe dos moradores e da viela 化觉巷
    for (const b of novos) expect(b.x + b.w / 2, JSON.stringify(b)).toBeLessThanOrEqual(-12.5)
  })

  it('nenhuma caixa invade outra, e tudo cabe nos limites', () => {
    const b = m.bounds
    m.boxes.forEach((p, i) => {
      expect(p.x - p.w / 2, JSON.stringify(p)).toBeGreaterThanOrEqual(b.minX)
      expect(p.x + p.w / 2, JSON.stringify(p)).toBeLessThanOrEqual(b.maxX)
      expect(p.z - p.d / 2, JSON.stringify(p)).toBeGreaterThanOrEqual(b.minZ)
      expect(p.z + p.d / 2, JSON.stringify(p)).toBeLessThanOrEqual(b.maxZ)
      for (const q of m.boxes.slice(i + 1)) {
        const sobrepoe = Math.abs(p.x - q.x) < (p.w + q.w) / 2 - 1e-6 && Math.abs(p.z - q.z) < (p.d + q.d) / 2 - 1e-6
        expect(sobrepoe, `${JSON.stringify(p)} × ${JSON.stringify(q)}`).toBe(false)
      }
    })
    for (const p of m.props) {
      expect(p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ, JSON.stringify(p)).toBe(true)
    }
  })

  it('casario sem nome: frente explícita, escala humana, porta livre e vagas para o kit', () => {
    const comuns = casasComuns(m)
    expect(comuns.length).toBeGreaterThan(ANTIGOS)
    for (const b of comuns) {
      expect(b.kind).toBe('loja-xian')
      expect(b.frente, JSON.stringify(b)).toBeDefined()
      expect([1, 2]).toContain(b.floors)
      const [nx, nz] = normal[b.frente!]
      const fachada = nx ? b.d : b.w, fundo = nx ? b.w : b.d
      expect(fachada, JSON.stringify(b)).toBeGreaterThanOrEqual(5)
      expect(fundo).toBeGreaterThanOrEqual(5)
      expect(fundo).toBeLessThanOrEqual(8)
      const diante = { x: b.x + nx * (fundo / 2 + 1.2), z: b.z + nz * (fundo / 2 + 1.2) }
      expect(isBlocked(m, diante), `diante de ${JSON.stringify(b)}`).toBe(false)
    }
    const vagas = casario({ ...m, kitCasas: ['xian-1', 'xian-2', 'xian-3'] })
    expect(new Set(vagas.map(v => v.box))).toEqual(new Set(comuns))
    for (const v of vagas) {
      expect(v.frente).toBe(v.box.frente)
      expect(v.largura).toBeGreaterThanOrEqual(4.5)
      expect(v.largura).toBeLessThanOrEqual(8)
    }
  })

  /** Largura livre (contra colisão) ao cruzar a via no ponto `em`, varrendo no eixo indicado. */
  function larguraLivre(em: Vec, eixo: 'x' | 'z') {
    let a = 0, b = 0
    const p = (s: number) => eixo === 'x' ? { x: em.x + s, z: em.z } : { x: em.x, z: em.z + s }
    expect(isBlocked(m, em), JSON.stringify(em)).toBe(false)
    while (!isBlocked(m, p(a - 0.05)) && a > -20) a -= 0.05
    while (!isBlocked(m, p(b + 0.05)) && b < 20) b += 0.05
    return b - a + 2 * 0.36 // devolve a distância entre paredes (centro livre + raio do herói)
  }

  it('ruas novas com 6–9 m entre paredes e travessa com ≥ 4 m', () => {
    for (const z of [-15, 0, 12, 25]) {
      expect(larguraLivre({ x: 23.5, z }, 'x'), `西羊市 z=${z}`).toBeGreaterThanOrEqual(6)
      expect(larguraLivre({ x: 23.5, z }, 'x')).toBeLessThanOrEqual(9.05)
      expect(larguraLivre({ x: 45.75, z }, 'x'), `大皮院 z=${z}`).toBeGreaterThanOrEqual(6)
      expect(larguraLivre({ x: 45.75, z }, 'x')).toBeLessThanOrEqual(9.05)
    }
    expect(larguraLivre({ x: 34.5, z: 5 }, 'z'), '庙后街').toBeGreaterThanOrEqual(4)
    for (const x of [-20, 20, 50]) expect(larguraLivre({ x, z: 33.5 }, 'z'), `rua da Estação x=${x}`).toBeGreaterThanOrEqual(6)
  })

  it('ruas novas do oeste com 6–9 m entre paredes e travessas com ≥ 4 m', () => {
    const ruas: [string, number][] = [['大学习巷', -23.5], ['北广济街', -45.5], ['大麦市街', -67.75]]
    for (const [nome, x] of ruas) for (const z of [-20, 0, 12, 22]) {
      if (nome === '大学习巷' && z <= 0) continue // nasce na fachada sul da Mesquita (z 0 é o cruzamento com a travessa)
      const l = larguraLivre({ x, z }, 'x')
      expect(l, `${nome} z=${z}`).toBeGreaterThanOrEqual(6)
      expect(l, `${nome} z=${z}`).toBeLessThanOrEqual(9.05)
    }
    for (const x of [-76, -56, -38]) {
      const l = larguraLivre({ x, z: -29 }, 'z')
      expect(l, `红埠街 x=${x}`).toBeGreaterThanOrEqual(6)
      expect(l, `红埠街 x=${x}`).toBeLessThanOrEqual(9.05)
    }
    for (const x of [-60, -40]) expect(larguraLivre({ x, z: -7.5 }, 'z'), `光明巷 x=${x}`).toBeGreaterThanOrEqual(4)
    expect(larguraLivre({ x: -32.25, z: -8 }, 'x'), 'beco oeste da Mesquita').toBeGreaterThanOrEqual(4)
    expect(larguraLivre({ x: -31, z: 1 }, 'z'), 'travessa sul da Mesquita').toBeGreaterThanOrEqual(4)
    for (const x of [-75, -56]) expect(larguraLivre({ x, z: 33.5 }, 'z'), `rua da Estação x=${x}`).toBeGreaterThanOrEqual(6)
  })

  it('passa-se por baixo de cada paifang com folga', () => {
    const arcos = m.boxes.filter(b => b.kind === 'paifang')
    expect(arcos.length).toBeGreaterThanOrEqual(1)
    for (const a of arcos) {
      expect(Math.max(a.w, a.d)).toBeGreaterThanOrEqual(6)
      const pilares = buildingSolids(a)
      expect(pilares).toHaveLength(2)
      expect(isBlocked(m, { x: a.x, z: a.z })).toBe(false)
      expect(larguraLivre({ x: a.x, z: a.z }, a.w >= a.d ? 'x' : 'z')).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('do ponto de partida se chega a pé a cada quarteirão, rua e largo novo', () => {
    const destinos: Record<string, Vec> = {
      'largo leste da Torre': { x: 36, z: -25 },
      'canto NE do largo': { x: 47, z: -37 },
      '西羊市 norte': { x: 23.5, z: -15 },
      '西羊市 sul': { x: 23.5, z: 25 },
      '庙后街': { x: 34.5, z: 5 },
      '大皮院': { x: 45.75, z: 0 },
      'rua da Estação leste': { x: 55, z: 33 },
      'rua da Estação oeste': { x: -30, z: 36 },
      'atrás da Torre': { x: 0, z: -38.5 },
      'largo oeste da Torre': { x: -22, z: -28 },
      '大学习巷 diante da Mesquita': { x: -23.5, z: 1 },
      'beco oeste da Mesquita': { x: -32.25, z: -8 },
      '北广济街': { x: -45.5, z: 0 },
      '光明巷': { x: -56.5, z: -7.5 },
      '大麦市街': { x: -67.75, z: 10 },
      '红埠街 ponta oeste': { x: -78, z: -29 },
      'canto SO da rua da Estação': { x: -79, z: 37 },
      'canto NO do 大麦市街': { x: -70, z: -26 },
    }
    for (const [nome, p] of Object.entries(destinos)) {
      expect(isBlocked(m, p), nome).toBe(false)
      const rota = walkingRoute(m, m.anchors.start, p)
      const fim = rota[rota.length - 1]
      expect(Math.hypot(fim.x - p.x, fim.z - p.z), nome).toBeLessThan(1e-6)
    }
  })

  it('o eixo da Beiyuanmen segue desimpedido do spawn até a Torre (banco e árvores antigos ficam nas bordas)', () => {
    for (let z = 30; z >= -22; z -= 0.5) for (const x of [-2, 0, 2]) expect(isBlocked(m, { x, z }), `${x},${z}`).toBe(false)
  })
})
