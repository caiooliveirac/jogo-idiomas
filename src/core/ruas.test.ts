import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { freiburgInteriors } from '../content/interiores.ts'
import { isBlocked, walkingRoute, dist, type MapData } from './map.ts'
import { benchSeat } from './ambiente.ts'
import { buildingSolids } from './entrada.ts'
import { medir } from './metas.ts'
import { amostrasRua, cantosRua, distanciaFaixa, faixaTocaRetangulo, geometriaRua, validarRuas, type Rua } from './ruas.ts'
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
  it('Konviktstraße, Fischerau e Salzstraße são válidas', () => expect(validarRuas(freiburgMapa)).toEqual([]))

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

  it("meta de ruas: Freiburg 3 (Konviktstraße + Fischerau + Salzstraße), Cairo, Xi'an, Strasbourg e Kyoto ≥ 1", () => {
    expect(world.cities.freiburg.map).toBe(freiburgMapa)
    const m = medir(world.cities.freiburg.map, world.cities.freiburg.content)
    expect(m.ruas).toBe(3)
    expect(m.nomes.ruas).toEqual(['Konviktstraße', 'Fischerau', 'Salzstraße'])
    // #434: Kyoto ganhou a Sannenzaka (lotes seguintes sobem mais)
    expect(medir(world.cities.kyoto.map, world.cities.kyoto.content).ruas).toBeGreaterThanOrEqual(1)
    // #439: Xi'an ganhou a 北院门 · Beiyuanmen (lotes seguintes sobem mais)
    expect(medir(world.cities.xian.map, world.cities.xian.content).ruas).toBeGreaterThanOrEqual(1)
    // #397: Strasbourg ganhou a Rue Mercière (lotes seguintes sobem mais)
    expect(medir(world.cities.strasbourg.map, world.cities.strasbourg.content).ruas).toBeGreaterThanOrEqual(1)
    // #575: Cairo ganhou a شارع المعز · Shari' al-Muizz (lotes seguintes sobem mais)
    expect(medir(world.cities.cairo.map, world.cities.cairo.content).ruas).toBeGreaterThanOrEqual(1)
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

// Mapa mínimo para casos sintéticos do validador (sem o conteúdo real de Freiburg).
const mapaMinimo = (over: Partial<MapData>): MapData => ({
  bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 60 },
  ground: '#000', boxes: [], props: [], water: [], branchOk: [], branchWrong: [],
  anchors: { start: { x: 0, z: 0 }, hug: { x: 0, z: 0 }, lena: { x: 0, z: 0 }, lenaWait: { x: 0, z: 0 }, decoys: [], clumps: [] },
  labels: [], ...over,
})

describe('validarRuas: sobreposição exata (regressão da amostragem de pontos — issue #381)', () => {
  it('banco no meio da faixa de 7 m, entre as linhas de amostra, reprova', () => {
    // amostras transversais a cada 1,75 m; banco (1,55 × 0,42 m) a 0,9 m do eixo escapava da amostragem
    const m = mapaMinimo({ props: [{ x: 5, z: 0.9, kind: 'banco' }], ruas: [{ nome: 'Beco do Banco', de: { x: 0, z: 0 }, ate: { x: 10, z: 0 }, largura: 7 }] })
    expect(isBlocked(m, { x: 5, z: 0.9 })).toBe(true) // o banco está mesmo no meio do caminho
    expect(validarRuas(m).map(e => e.code)).toEqual(['rua-sobre-solido'])
  })

  it('árvore no meio da faixa de 10 m, entre as linhas de amostra, reprova', () => {
    // linhas a cada 2,5 m; árvore r = 0,6 a 1,25 m do eixo: nem a amostragem nem o raio + margem a pegavam
    const m = mapaMinimo({ props: [{ x: 5, z: 1.25, kind: 'arvore', r: 0.6 }], ruas: [{ nome: 'Rua da Árvore', de: { x: 0, z: 0 }, ate: { x: 10, z: 0 }, largura: 10 }] })
    expect(isBlocked(m, { x: 5, z: 1.25 })).toBe(true)
    expect(validarRuas(m).map(e => e.code)).toEqual(['rua-sobre-prop'])
  })

  it('diagonal não-simétrica: sólido que invade a borda reprova; a 1 m da borda, não', () => {
    const r: Rua = { nome: 'Diagonal', de: { x: 0, z: 0 }, ate: { x: 10, z: 4 }, largura: 2 }
    const g = geometriaRua(r)
    const solido = (offset: number) => ({ x: g.centro.x + g.nx * offset, z: g.centro.z + g.nz * offset, w: 0.3, d: 0.3, bottom: 0, top: 1 })
    expect(validarRuas(mapaMinimo({ extraSolids: [solido(1.05)], ruas: [r] })).map(e => e.code)).toContain('rua-sobre-solido')
    expect(validarRuas(mapaMinimo({ extraSolids: [solido(2)], ruas: [r] }))).toEqual([])
  })

  it('sólido que só encosta na borda da faixa conta como sobreposição (conservador)', () => {
    const r: Rua = { nome: 'Encosta', de: { x: 0, z: 0 }, ate: { x: 10, z: 0 }, largura: 4 }
    const m = mapaMinimo({ extraSolids: [{ x: 5, z: 2.5, w: 2, d: 1, bottom: 0, top: 1 }], ruas: [r] })
    expect(validarRuas(m).map(e => e.code)).toContain('rua-sobre-solido')
  })

  it('comprimento zero e largura ≤ 0 reprovam', () => {
    const zero: Rua = { nome: 'Zero', de: { x: 0, z: 0 }, ate: { x: 0, z: 0 }, largura: 4 }
    expect(validarRuas(mapaMinimo({ ruas: [zero] })).map(e => e.code)).toEqual(['rua-curta'])
    const eixo = { ...zero, ate: { x: 10, z: 0 } }
    expect(validarRuas(mapaMinimo({ ruas: [{ ...eixo, largura: 0 }] })).map(e => e.code)).toEqual(['rua-estreita'])
    expect(validarRuas(mapaMinimo({ ruas: [{ ...eixo, largura: -2 }] })).map(e => e.code)).toEqual(['rua-estreita'])
  })

  it('distanciaFaixa e faixaTocaRetangulo são exatos na diagonal', () => {
    const g = geometriaRua({ nome: 'D', de: { x: 0, z: 0 }, ate: { x: 10, z: 4 }, largura: 2 })
    expect(distanciaFaixa(g, g.centro)).toBe(0)
    // ponto sobre a borda lateral, no meio do comprimento
    const borda = { x: g.centro.x + g.nx, z: g.centro.z + g.nz }
    expect(distanciaFaixa(g, borda)).toBeCloseTo(0, 9)
    expect(distanciaFaixa(g, { x: g.centro.x + g.nx * 3, z: g.centro.z + g.nz * 3 })).toBeCloseTo(2, 9)
    // além da ponta: distância euclidiana até o canto mais próximo
    const ponta = { x: g.centro.x + g.ux * (g.comprimento / 2 + 3), z: g.centro.z + g.uz * (g.comprimento / 2 + 3) }
    expect(distanciaFaixa(g, ponta)).toBeCloseTo(3, 9)
    expect(faixaTocaRetangulo(g, { x: g.centro.x, z: g.centro.z, w: 0.1, d: 0.1 })).toBe(true)
    expect(faixaTocaRetangulo(g, { x: g.centro.x + g.nx * 5, z: g.centro.z + g.nz * 5, w: 0.1, d: 0.1 })).toBe(false)
  })
})

describe('Konviktstraße: folga real de tudo que já existe na praça (issue #381)', () => {
  const g = geometriaRua(freiburgMapa.ruas![0])
  const FOLGA = 0.3 // margem mínima além do obstáculo; as guias moram dentro da faixa, então herdam a folga
  const infla = (s: { x: number; z: number; w: number; d: number }) => ({ x: s.x, z: s.z, w: s.w + 2 * FOLGA, d: s.d + 2 * FOLGA })

  it('prédios, barracas, bancos, árvores e fonte ficam a ≥ 30 cm da faixa inteira', () => {
    for (const s of freiburgMapa.boxes.flatMap(buildingSolids)) {
      expect(faixaTocaRetangulo(g, infla(s)), `sólido em (${s.x}, ${s.z})`).toBe(false)
    }
    for (const b of freiburgMapa.props.filter(p => p.kind === 'banco')) {
      expect(faixaTocaRetangulo(g, infla(benchSeat(b))), `banco em (${b.x}, ${b.z})`).toBe(false)
    }
    for (const p of freiburgMapa.props.filter(p => p.kind === 'arvore' || p.kind === 'fonte')) {
      expect(distanciaFaixa(g, p), `${p.kind} em (${p.x}, ${p.z})`).toBeGreaterThan((p.r ?? 0.6) + FOLGA)
    }
  })

  it('mosaicos, canais e portais (capacho 0,98 × 0,58 m) não encostam na faixa', () => {
    for (const m of freiburgMapa.mosaicos ?? []) {
      const lado = m.lado ?? 1.2 // o mesmo padrão do render (scene.ts)
      expect(faixaTocaRetangulo(g, infla({ x: m.at.x, z: m.at.z, w: lado, d: lado })), `mosaico ${m.tipo}`).toBe(false)
    }
    for (const c of freiburgMapa.canais ?? []) expect(faixaTocaRetangulo(g, infla(c))).toBe(false)
    for (const i of freiburgInteriors) {
      expect(distanciaFaixa(g, i.portal.at), `portal ${i.id}`).toBeGreaterThan(0.6 + FOLGA)
    }
  })

  it('Bächle e braços passam a ≥ 30 cm da faixa (a rua não cruza a água)', () => {
    for (const path of [freiburgMapa.water, freiburgMapa.branchOk, freiburgMapa.branchWrong]) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], n = Math.ceil(dist(a, b) / 0.1)
        for (let j = 0; j <= n; j++) {
          const p = { x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n }
          expect(distanciaFaixa(g, p), `água em (${p.x}, ${p.z})`).toBeGreaterThan(FOLGA)
        }
      }
    }
  })
})

describe('Fischerau em Freiburg (2ª rua, saída sul do Martinstor)', () => {
  const rua = freiburgMapa.ruas![1]
  const g = geometriaRua(rua)
  const FOLGA = 0.3
  const infla = (s: { x: number; z: number; w: number; d: number }) => ({ x: s.x, z: s.z, w: s.w + 2 * FOLGA, d: s.d + 2 * FOLGA })

  it('Konviktstraße continua intacta no índice 0 e a Fischerau vem depois', () => {
    expect(freiburgMapa.ruas!.length).toBeGreaterThanOrEqual(2)
    expect(freiburgMapa.ruas![0]).toEqual({ nome: 'Konviktstraße', de: { x: 39.5, z: 10 }, ate: { x: 39.5, z: -18 }, largura: 7 })
    expect(rua.nome).toBe('Fischerau')
  })

  it('toda a faixa é caminhável (eixo e bordas a cada 0,25 m)', () => {
    const pts = amostrasRua(rua, 0.25, [-0.5, -0.4, -0.2, 0, 0.2, 0.4, 0.5])
    expect(pts.length).toBeGreaterThan(400)
    expect(pts.filter(p => isBlocked(freiburgMapa, p))).toEqual([])
  })

  it('o vão do arco do Martinstor desemboca inteiro dentro da faixa', () => {
    const pilares = freiburgMapa.boxes.filter(b => b.name === 'Martinstor' || b.parteDe === 'Martinstor')
    expect(pilares).toHaveLength(2)
    const vaoMin = Math.min(...pilares.map(b => b.x + b.w / 2)), vaoMax = Math.max(...pilares.map(b => b.x - b.w / 2))
    const sulDoArco = Math.max(...pilares.map(b => b.z + b.d / 2))
    expect(vaoMin).toBeGreaterThanOrEqual(rua.de.x - rua.largura / 2)
    expect(vaoMax).toBeLessThanOrEqual(rua.de.x + rua.largura / 2)
    // a rua começa logo depois dos pilares, sem encostar neles
    expect(rua.de.z - sulDoArco).toBeGreaterThan(FOLGA)
    expect(rua.de.z - sulDoArco).toBeLessThan(2)
  })

  it('anda-se do início da praça, pelo arco do Martinstor, até as pontas da rua e a placa do crocodilo', () => {
    const spot = world.cities.freiburg.content.spots!.find(s => s.id === 'krokodil-schild')!
    const destinos = { de: rua.de, ate: rua.ate, 'krokodil-schild': spot.at }
    for (const [nome, alvo] of Object.entries(destinos)) {
      const rota = walkingRoute(freiburgMapa, freiburgMapa.anchors.start, alvo)
      expect(dist(rota.at(-1)!, alvo), nome).toBeLessThan(0.01)
    }
    // a placa fica a poucos passos da borda leste do calçamento
    expect(distanciaFaixa(g, spot.at)).toBeLessThan(1.5)
  })

  it('prédios, barracas, bancos, árvores e fonte ficam a ≥ 30 cm da faixa inteira', () => {
    for (const s of freiburgMapa.boxes.flatMap(buildingSolids)) {
      expect(faixaTocaRetangulo(g, infla(s)), `sólido em (${s.x}, ${s.z})`).toBe(false)
    }
    for (const b of freiburgMapa.props.filter(p => p.kind === 'banco')) {
      expect(faixaTocaRetangulo(g, infla(benchSeat(b))), `banco em (${b.x}, ${b.z})`).toBe(false)
    }
    for (const p of freiburgMapa.props.filter(p => p.kind === 'arvore' || p.kind === 'fonte')) {
      expect(distanciaFaixa(g, p), `${p.kind} em (${p.x}, ${p.z})`).toBeGreaterThan((p.r ?? 0.6) + FOLGA)
    }
  })

  it('mosaicos, canal da Fischerau e portais não encostam na faixa', () => {
    for (const m of freiburgMapa.mosaicos ?? []) {
      const lado = m.lado ?? 1.2
      expect(faixaTocaRetangulo(g, infla({ x: m.at.x, z: m.at.z, w: lado, d: lado })), `mosaico ${m.tipo}`).toBe(false)
    }
    expect((freiburgMapa.canais ?? []).length).toBeGreaterThan(0)
    for (const c of freiburgMapa.canais ?? []) expect(faixaTocaRetangulo(g, infla(c))).toBe(false)
    for (const i of freiburgInteriors) {
      expect(distanciaFaixa(g, i.portal.at), `portal ${i.id}`).toBeGreaterThan(0.6 + FOLGA)
    }
  })

  it('Bächle e braços passam a ≥ 30 cm da faixa', () => {
    for (const path of [freiburgMapa.water, freiburgMapa.branchOk, freiburgMapa.branchWrong]) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], n = Math.ceil(dist(a, b) / 0.1)
        for (let j = 0; j <= n; j++) {
          const p = { x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n }
          expect(distanciaFaixa(g, p), `água em (${p.x}, ${p.z})`).toBeGreaterThan(FOLGA)
        }
      }
    }
  })

  it('não se sobrepõe à Konviktstraße', () => {
    const k = geometriaRua(freiburgMapa.ruas![0])
    for (const c of cantosRua(rua)) expect(distanciaFaixa(k, c)).toBeGreaterThan(FOLGA)
    for (const c of cantosRua(freiburgMapa.ruas![0])) expect(distanciaFaixa(g, c)).toBeGreaterThan(FOLGA)
  })
})

describe('Salzstraße em Freiburg (3ª rua, do Bächle até o Schwabentor)', () => {
  const rua = freiburgMapa.ruas![2]
  const g = geometriaRua(rua)
  const FOLGA = 0.3
  // lajes de pedra do Bächle (render/scene.ts): até ±0,57 m do eixo e 0,25 m além das pontas
  const FOLGA_AGUA = 0.6
  const infla = (s: { x: number; z: number; w: number; d: number }) => ({ x: s.x, z: s.z, w: s.w + 2 * FOLGA, d: s.d + 2 * FOLGA })
  const schwabentor = freiburgMapa.boxes.find(b => b.name === 'Schwabentor')!

  it('Konviktstraße e Fischerau intactas nos índices 0 e 1; Salzstraße fecha a meta 3 / 3', () => {
    expect(freiburgMapa.ruas).toHaveLength(3)
    expect(freiburgMapa.ruas![0]).toEqual({ nome: 'Konviktstraße', de: { x: 39.5, z: 10 }, ate: { x: 39.5, z: -18 }, largura: 7 })
    expect(freiburgMapa.ruas![1]).toEqual({ nome: 'Fischerau', de: { x: -18.25, z: 50.5 }, ate: { x: -18.25, z: 66 }, largura: 6 })
    expect(rua).toEqual({ nome: 'Salzstraße', de: { x: 47.5, z: 16.5 }, ate: { x: 58.5, z: 16.5 }, largura: 6 })
    const m = medir(world.cities.freiburg.map, world.cities.freiburg.content)
    expect(m.ruas).toBe(3)
    expect(medir(world.cities.kyoto.map, world.cities.kyoto.content).ruas).toBeGreaterThanOrEqual(1)
    expect(medir(world.cities.xian.map, world.cities.xian.content).ruas).toBeGreaterThanOrEqual(1)
    expect(medir(world.cities.strasbourg.map, world.cities.strasbourg.content).ruas).toBeGreaterThanOrEqual(1)
    expect(medir(world.cities.cairo.map, world.cities.cairo.content).ruas).toBeGreaterThanOrEqual(1) // #575
  })

  it('toda a faixa é caminhável (eixo e bordas a cada 0,25 m)', () => {
    const pts = amostrasRua(rua, 0.25, [-0.5, -0.4, -0.2, 0, 0.2, 0.4, 0.5])
    expect(pts.length).toBeGreaterThan(300)
    expect(pts.filter(p => isBlocked(freiburgMapa, p))).toEqual([])
  })

  it('segue o eixo do Bächle e termina diante do arco do Schwabentor, sem encostar nele', () => {
    const agua = freiburgMapa.water
    expect(rua.de.z).toBe(agua[0].z); expect(rua.ate.z).toBe(schwabentor.z)
    const faceOeste = schwabentor.x - schwabentor.w / 2
    expect(faceOeste - rua.ate.x).toBeGreaterThan(FOLGA)
    expect(faceOeste - rua.ate.x).toBeLessThan(1.5)
    // o vão do portão (centro da caixa em z) cai dentro da largura da rua
    expect(Math.abs(schwabentor.z - rua.ate.z)).toBeLessThan(rua.largura / 2)
  })

  it('anda-se do início da praça até as pontas da rua e o ponto da multidão diante do Schwabentor', () => {
    const ponto = { x: 56, z: 16.5 } // multidao-freiburg.ts: id 'schwabentor'
    const destinos = { de: rua.de, ate: rua.ate, schwabentor: ponto }
    for (const [nome, alvo] of Object.entries(destinos)) {
      const rota = walkingRoute(freiburgMapa, freiburgMapa.anchors.start, alvo)
      expect(dist(rota.at(-1)!, alvo), nome).toBeLessThan(0.01)
    }
    expect(distanciaFaixa(g, ponto)).toBe(0)
    expect(faixaTocaRetangulo(g, { x: schwabentor.x, z: schwabentor.z, w: schwabentor.w + 2 * 1.5, d: schwabentor.d })).toBe(true)
  })

  it('prédios, barracas, bancos, árvores e fonte ficam a ≥ 30 cm da faixa inteira', () => {
    for (const s of freiburgMapa.boxes.flatMap(buildingSolids)) {
      expect(faixaTocaRetangulo(g, infla(s)), `sólido em (${s.x}, ${s.z})`).toBe(false)
    }
    for (const b of freiburgMapa.props.filter(p => p.kind === 'banco')) {
      expect(faixaTocaRetangulo(g, infla(benchSeat(b))), `banco em (${b.x}, ${b.z})`).toBe(false)
    }
    for (const p of freiburgMapa.props.filter(p => p.kind === 'arvore' || p.kind === 'fonte')) {
      expect(distanciaFaixa(g, p), `${p.kind} em (${p.x}, ${p.z})`).toBeGreaterThan((p.r ?? 0.6) + FOLGA)
    }
  })

  it('mosaicos, canais e portais não encostam na faixa', () => {
    for (const m of freiburgMapa.mosaicos ?? []) {
      const lado = m.lado ?? 1.2
      expect(faixaTocaRetangulo(g, infla({ x: m.at.x, z: m.at.z, w: lado, d: lado })), `mosaico ${m.tipo}`).toBe(false)
    }
    for (const c of freiburgMapa.canais ?? []) expect(faixaTocaRetangulo(g, infla(c))).toBe(false)
    for (const i of freiburgInteriors) {
      expect(distanciaFaixa(g, i.portal.at), `portal ${i.id}`).toBeGreaterThan(0.6 + FOLGA)
    }
  })

  it('Bächle e braços (com as lajes de pedra) passam a > 60 cm da faixa', () => {
    for (const path of [freiburgMapa.water, freiburgMapa.branchOk, freiburgMapa.branchWrong]) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], n = Math.ceil(dist(a, b) / 0.1)
        for (let j = 0; j <= n; j++) {
          const p = { x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n }
          expect(distanciaFaixa(g, p), `água em (${p.x}, ${p.z})`).toBeGreaterThan(FOLGA_AGUA + 0.25)
        }
      }
    }
  })

  it('não se sobrepõe à Konviktstraße nem à Fischerau', () => {
    for (const outra of freiburgMapa.ruas!.slice(0, 2)) {
      const o = geometriaRua(outra)
      for (const c of cantosRua(rua)) expect(distanciaFaixa(o, c), outra.nome).toBeGreaterThan(FOLGA)
      for (const c of cantosRua(outra)) expect(distanciaFaixa(g, c), outra.nome).toBeGreaterThan(FOLGA)
    }
  })
})
