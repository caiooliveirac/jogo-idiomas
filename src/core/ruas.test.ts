import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { freiburgInteriors } from '../content/interiores.ts'
import { isBlocked, walkingRoute, dist, type MapData } from './map.ts'
import { medir } from './metas.ts'
import { amostrasRua, cantosRua, geometriaRua, validarRuas, type Rua } from './ruas.ts'
import { validateWorldContent } from './validar-conteudo.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { rpg } from '../content/rpg.ts'
import { QUESTS } from '../content/desafios.ts'

const perto = (a: { x: number; z: number }, b: { x: number; z: number }) => {
  expect(a.x).toBeCloseTo(b.x, 6); expect(a.z).toBeCloseTo(b.z, 6)
}

describe('geometriaRua e cantosRua', () => {
  it('rua leste-oeste: eixo +x, normal +z, giro 0', () => {
    const r: Rua = { nome: 'A', de: { x: 0, z: 0 }, ate: { x: 10, z: 0 }, largura: 4 }
    const g = geometriaRua(r)
    perto(g.centro, { x: 5, z: 0 })
    expect(g.comprimento).toBe(10)
    expect([g.ux, g.uz, g.nx, g.nz].map(v => v + 0)).toEqual([1, 0, -0, 1].map(v => v + 0))
    expect(g.anguloY + 0).toBe(0)
    const c = cantosRua(r)
    ;[{ x: 0, z: 2 }, { x: 10, z: 2 }, { x: 10, z: -2 }, { x: 0, z: -2 }].forEach((p, i) => perto(c[i], p))
  })

  it('rua norte-sul (Konviktstraße): eixo −z, giro +90°', () => {
    const r: Rua = { nome: 'K', de: { x: 39.5, z: 10 }, ate: { x: 39.5, z: -18 }, largura: 7 }
    const g = geometriaRua(r)
    perto(g.centro, { x: 39.5, z: -4 })
    expect(g.comprimento).toBe(28)
    expect(g.ux).toBeCloseTo(0); expect(g.uz).toBeCloseTo(-1)
    expect(g.anguloY).toBeCloseTo(Math.PI / 2)
    const xs = cantosRua(r).map(p => p.x), zs = cantosRua(r).map(p => p.z)
    expect([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]).toEqual([36, 43, -18, 10])
  })

  it('sentido invertido cobre o mesmo retângulo', () => {
    const a: Rua = { nome: 'A', de: { x: 0, z: 0 }, ate: { x: 10, z: 0 }, largura: 4 }
    const b: Rua = { ...a, de: a.ate, ate: a.de }
    const key = (r: Rua) => cantosRua(r).map(p => `${p.x.toFixed(6)},${(p.z + 0).toFixed(6)}`).sort()
    expect(key(b)).toEqual(key(a))
    expect(geometriaRua(b).anguloY).toBeCloseTo(-Math.PI)
  })

  it('diagonal 45°: cantos a meia largura perpendicular ao eixo', () => {
    const r: Rua = { nome: 'D', de: { x: 0, z: 0 }, ate: { x: 10, z: 10 }, largura: 2 }
    const g = geometriaRua(r)
    expect(g.comprimento).toBeCloseTo(Math.SQRT2 * 10)
    expect(g.anguloY).toBeCloseTo(-Math.PI / 4)
    const c = cantosRua(r)
    const h = Math.SQRT1_2
    perto(c[0], { x: -h, z: h }); perto(c[1], { x: 10 - h, z: 10 + h }); perto(c[2], { x: 10 + h, z: 10 - h }); perto(c[3], { x: h, z: -h })
    expect(dist(c[0], c[3])).toBeCloseTo(2)
  })
})

const vazio = (ruas: MapData['ruas']): MapData => ({ ...freiburgMapa, ruas })

describe('validarRuas', () => {
  it('Konviktstraße é válida', () => expect(validarRuas(freiburgMapa)).toEqual([]))

  it('recusa nome vazio, duplicado (sem caixa), números inválidos, curta e estreita', () => {
    const ok = freiburgMapa.ruas![0]
    const codes = (ruas: Rua[]) => validarRuas(vazio(ruas)).map(e => e.code)
    expect(codes([{ ...ok, nome: '  ' }])).toContain('rua-sem-nome')
    expect(codes([ok, { ...ok, nome: 'KONVIKTSTRASSE'.replace('SS', 'ß') }])).toContain('rua-duplicada')
    expect(codes([{ ...ok, largura: NaN }])).toEqual(['rua-numero'])
    expect(codes([{ ...ok, ate: { x: 39.5, z: 7 } }])).toEqual(['rua-curta'])
    expect(codes([{ ...ok, largura: 1.5 }])).toEqual(['rua-estreita'])
  })

  it('recusa rua fora do mapa, sobre prédio, sobre árvore/fonte e sobre canal', () => {
    const b = freiburgMapa.bounds
    const codes = (r: Rua) => validarRuas(vazio([r])).map(e => e.code)
    expect(codes({ nome: 'Fora', de: { x: b.maxX - 1, z: 0 }, ate: { x: b.maxX + 10, z: 0 }, largura: 4 })).toContain('rua-fora')
    // atravessa o Münster
    expect(codes({ nome: 'Münster', de: { x: -10, z: -12 }, ate: { x: 10, z: -12 }, largura: 4 })).toEqual(expect.arrayContaining(['rua-bloqueada', 'rua-sobre-solido']))
    const arvore = freiburgMapa.props.find(p => p.kind === 'arvore')!
    expect(codes({ nome: 'Árvore', de: { x: arvore.x - 3, z: arvore.z }, ate: { x: arvore.x + 3, z: arvore.z }, largura: 2 })).toContain('rua-sobre-prop')
    const canal = freiburgMapa.canais?.[0]
    if (canal) expect(codes({ nome: 'Canal', de: { x: canal.x - 3, z: canal.z }, ate: { x: canal.x + 3, z: canal.z }, largura: 2 })).toContain('rua-sobre-canal')
  })

  it('o validador de conteúdo (npm run validar) reprova rua quebrada', () => {
    const quebrado = { ...world, cities: { ...world.cities, freiburg: { ...world.cities.freiburg, map: vazio([{ nome: '', de: { x: -10, z: -12 }, ate: { x: 10, z: -12 }, largura: 4 }]) } } }
    const res = validateWorldContent(quebrado as typeof world, QUESTS, rpg, { orders: ORDERS })
    expect(validateWorldContent(world, QUESTS, rpg, { orders: ORDERS }).errors.filter(e => e.code.startsWith('rua-'))).toEqual([])
    expect(res.errors.map(e => e.code)).toEqual(expect.arrayContaining(['rua-sem-nome', 'rua-sobre-solido']))
  })
})

describe('Konviktstraße em Freiburg', () => {
  const rua = freiburgMapa.ruas![0]

  it('meta de ruas: Freiburg 1, outras cidades intactas em 0', () => {
    expect(world.cities.freiburg.map).toBe(freiburgMapa)
    const m = medir(world.cities.freiburg.map, world.cities.freiburg.content)
    expect(m.ruas).toBe(1)
    expect(m.nomes.ruas).toEqual(['Konviktstraße'])
    for (const id of ['strasbourg', 'kyoto', 'xian'] as const) expect(medir(world.cities[id].map, world.cities[id].content).ruas).toBe(0)
  })

  it('toda a faixa é caminhável (eixo e bordas a cada 0,25 m)', () => {
    const pts = amostrasRua(rua, 0.25, [-0.5, -0.4, -0.2, 0, 0.2, 0.4, 0.5])
    expect(pts.length).toBeGreaterThan(700)
    expect(pts.filter(p => isBlocked(freiburgMapa, p))).toEqual([])
  })

  it('anda-se do início da praça até as pontas da rua, o Antiquariat Weber e a Uhrmacherwerkstatt Sommer', () => {
    const portal = (id: string) => freiburgInteriors.find(i => i.id === id)!.portal.returnAt
    const destinos = { de: rua.de, ate: rua.ate, weber: portal('antiquario-weber'), sommer: portal('werkstatt-sommer') }
    for (const [nome, alvo] of Object.entries(destinos)) {
      const rota = walkingRoute(freiburgMapa, freiburgMapa.anchors.start, alvo)
      expect(dist(rota.at(-1)!, alvo), nome).toBeLessThan(0.01)
    }
    // as portas das duas lojas ficam a poucos passos da borda leste do calçamento (x = 43)
    for (const p of [destinos.weber, destinos.sommer]) {
      expect(p.x - 43).toBeGreaterThan(0)
      expect(p.x - 43).toBeLessThan(5)
      expect(p.z).toBeGreaterThan(-18); expect(p.z).toBeLessThan(10)
    }
  })
})
