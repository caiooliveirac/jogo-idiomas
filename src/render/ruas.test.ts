import { afterEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import type { MapData } from '../core/map.ts'
import { cantosRua, geometriaRua, type Rua } from '../core/ruas.ts'
import { GUIA, RUA_Y, montarRuas } from './ruas.ts'

afterEach(() => vi.unstubAllGlobals())

const comRuas = (ruas: Rua[]): MapData => ({ ...freiburgMapa, ruas })
const malhas = (o: THREE.Object3D, nome: string) => {
  const r: THREE.Mesh[] = []
  o.traverse(c => { if ((c as THREE.Mesh).isMesh && c.name === nome) r.push(c as THREE.Mesh) })
  return r
}
const caixa = (o: THREE.Object3D) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o) }

const CASOS: Rua[] = [
  { nome: 'Leste-Oeste', de: { x: -5, z: 2 }, ate: { x: 15, z: 2 }, largura: 5 },
  { nome: 'Konviktstraße', de: { x: 39.5, z: 10 }, ate: { x: 39.5, z: -18 }, largura: 7 },
  { nome: 'Invertida', de: { x: 15, z: 2 }, ate: { x: -5, z: 2 }, largura: 5 },
  { nome: 'Diagonal', de: { x: 0, z: 0 }, ate: { x: 12, z: 12 }, largura: 3 },
  { nome: 'Oblíqua', de: { x: 3, z: -4 }, ate: { x: -9, z: 5 }, largura: 4 },
  // diagonais não-simétricas pedidas na revisão (#381): comprimento ≠ largura, dx ≠ dz, e o inverso
  { nome: 'Assimétrica', de: { x: 0, z: 0 }, ate: { x: 10, z: 4 }, largura: 4 },
  { nome: 'Assimétrica invertida', de: { x: 10, z: 4 }, ate: { x: 0, z: 0 }, largura: 4 },
]

describe('montarRuas', () => {
  it('sem ruas devolve null e não mexe no pai', () => {
    const pai = new THREE.Group()
    expect(montarRuas({ ...freiburgMapa, ruas: undefined }, pai)).toBeNull()
    expect(montarRuas({ ...freiburgMapa, ruas: [] }, pai)).toBeNull()
    expect(pai.children).toEqual([])
  })

  it.each(CASOS)('$nome: a faixa ocupa no mundo exatamente o retângulo de cantosRua (±0,02 m)', r => {
    const pai = new THREE.Group()
    const g = montarRuas(comRuas([r]), pai)!
    expect(g.name).toBe('ruas')
    expect(g.parent).toBe(pai)
    const rua = g.children[0]
    expect(rua.name).toMatch(/^rua:[a-z0-9-]+$/)
    expect(rua.userData.nome).toBe(r.nome)
    expect(rua.userData.largura).toBe(r.largura)
    const [faixa] = malhas(rua, 'rua-calcamento')
    // os 4 vértices da faixa no mundo batem com os cantos (prova o sinal de rotation.y, não só a caixa)
    faixa.updateWorldMatrix(true, false)
    const pos = faixa.geometry.getAttribute('position')
    const mundo = Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(faixa.matrixWorld))
    for (const c of cantosRua(r)) expect(Math.min(...mundo.map(v => Math.hypot(v.x - c.x, v.z - c.z)))).toBeLessThanOrEqual(0.02)
    for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
    // bijeção vértice ↔ canto (ordenados): prova que nenhum canto sobra nem se repete
    const ordena = (vs: { x: number; z: number }[]) => [...vs].sort((a, b) => a.x - b.x || a.z - b.z)
    const cantosOrd = ordena(cantosRua(r)), mundoOrd = ordena(mundo.map(v => ({ x: v.x, z: v.z })))
    mundoOrd.forEach((v, i) => { expect(v.x).toBeCloseTo(cantosOrd[i].x, 6); expect(v.z).toBeCloseTo(cantosOrd[i].z, 6) })
    const b = caixa(faixa), xs = cantosRua(r).map(c => c.x), zs = cantosRua(r).map(c => c.z)
    expect(Math.abs(b.min.x - Math.min(...xs))).toBeLessThanOrEqual(0.02)
    expect(Math.abs(b.max.x - Math.max(...xs))).toBeLessThanOrEqual(0.02)
    expect(Math.abs(b.min.z - Math.min(...zs))).toBeLessThanOrEqual(0.02)
    expect(Math.abs(b.max.z - Math.max(...zs))).toBeLessThanOrEqual(0.02)
    // guias estritamente contidas na largura declarada, no referencial da rua (vale para diagonais também)
    const geo = geometriaRua(r)
    for (const guia of malhas(rua, 'rua-guia')) {
      guia.updateWorldMatrix(true, false)
      const gp = guia.geometry.getAttribute('position')
      for (let i = 0; i < gp.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(gp, i).applyMatrix4(guia.matrixWorld)
        const dx = v.x - geo.centro.x, dz = v.z - geo.centro.z
        const ao = Math.abs(dx * geo.ux + dz * geo.uz), an = Math.abs(dx * geo.nx + dz * geo.nz)
        expect(ao).toBeLessThanOrEqual(geo.comprimento / 2 + 1e-6)
        expect(an).toBeLessThanOrEqual(r.largura / 2 + 1e-6)
        expect(an).toBeGreaterThanOrEqual(r.largura / 2 - GUIA.largura - 1e-6)
      }
    }
    // a pegada inteira (faixa + guias) nunca passa da caixa da rua
    const tudo = caixa(rua)
    expect(tudo.min.x).toBeGreaterThanOrEqual(Math.min(...xs) - 0.02)
    expect(tudo.max.x).toBeLessThanOrEqual(Math.max(...xs) + 0.02)
    expect(tudo.min.z).toBeGreaterThanOrEqual(Math.min(...zs) - 0.02)
    expect(tudo.max.z).toBeLessThanOrEqual(Math.max(...zs) + 0.02)
  })

  it('cada rua de Freiburg: faixa entre o chão (0) e os mosaicos (0,012); sombra recebida; material com polygonOffset', () => {
    const g = montarRuas(freiburgMapa, new THREE.Group())!
    expect(g.children.map(o => o.userData.nome)).toEqual(freiburgMapa.ruas!.map(r => r.nome))
    expect(malhas(g, 'rua-calcamento')).toHaveLength(freiburgMapa.ruas!.length)
    for (const rua of g.children) {
      const [faixa] = malhas(rua, 'rua-calcamento')
      const b = caixa(faixa)
      expect(b.min.y).toBeGreaterThan(0); expect(b.max.y).toBeLessThan(0.012)
      expect(faixa.receiveShadow).toBe(true)
      const m = faixa.material as THREE.MeshStandardMaterial
      expect(m.polygonOffset).toBe(true)
      expect(m.polygonOffsetFactor).toBe(-1); expect(m.polygonOffsetUnits).toBe(-1)
      expect(m.roughness).toBe(0.94)
    }
  })

  it('guias baixas por dentro da largura de cada rua, rentes ao chão; material da guia compartilhado', () => {
    const g = montarRuas(freiburgMapa, new THREE.Group())!
    expect(freiburgMapa.ruas).toHaveLength(3)
    expect(malhas(g, 'rua-guia')).toHaveLength(6)
    const todas: THREE.Mesh[] = []
    g.traverse(c => { if ((c as THREE.Mesh).isMesh) todas.push(c as THREE.Mesh) })
    expect(todas).toHaveLength(9)
    expect(new Set(todas.map(m => m.material)).size).toBe(4)
    expect(new Set(malhas(g, 'rua-guia').map(m => m.material)).size).toBe(1)
    freiburgMapa.ruas!.forEach((r, i) => {
      const guias = malhas(g.children[i], 'rua-guia')
      expect(guias, r.nome).toHaveLength(2)
      for (const guia of guias) {
        expect(guia.receiveShadow).toBe(true)
        const b = caixa(guia)
        expect(b.min.y).toBeCloseTo(0, 6)
        expect(b.max.y).toBeCloseTo(GUIA.altura, 6)
        // no referencial da rua (eixo u, normal n): a guia é fina em n e fica dentro da largura e do comprimento
        const gr = geometriaRua(r)
        const cantos = [b.min.x, b.max.x].flatMap(x => [b.min.z, b.max.z].map(z => ({ x: x - gr.centro.x, z: z - gr.centro.z })))
        const us = cantos.map(p => p.x * gr.ux + p.z * gr.uz), ns = cantos.map(p => p.x * gr.nx + p.z * gr.nz)
        expect(Math.max(...ns) - Math.min(...ns), r.nome).toBeCloseTo(GUIA.largura, 3)
        expect(Math.min(...ns)).toBeGreaterThanOrEqual(-r.largura / 2 - 1e-6)
        expect(Math.max(...ns)).toBeLessThanOrEqual(r.largura / 2 + 1e-6)
        expect(Math.min(...us)).toBeGreaterThanOrEqual(-gr.comprimento / 2 - 1e-6)
        expect(Math.max(...us)).toBeLessThanOrEqual(gr.comprimento / 2 + 1e-6)
      }
    })
  })

  it('sem document (Node) usa cor sólida; com Canvas 2D usa textura repetida em metros', () => {
    const sem = malhas(montarRuas(freiburgMapa, new THREE.Group())!, 'rua-calcamento')[0].material as THREE.MeshStandardMaterial
    expect(sem.map).toBeNull()
    expect(sem.color.getHexString()).not.toBe('ffffff')
    const ctx = new Proxy({}, { get: () => () => {} })
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) })
    const com = malhas(montarRuas(freiburgMapa, new THREE.Group())!, 'rua-calcamento')[0].material as THREE.MeshStandardMaterial
    expect(com.map).toBeInstanceOf(THREE.CanvasTexture)
    expect(com.map!.repeat.x).toBeCloseTo(28 / 2)
    expect(com.map!.repeat.y).toBeCloseTo(7 / 2)
    expect(com.map!.wrapS).toBe(THREE.RepeatWrapping)
  })

  it('sem Canvas 2D utilizável (getContext devolve null ou não existe) cai na cor sólida', () => {
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => null }) })
    const semCtx = malhas(montarRuas(freiburgMapa, new THREE.Group())!, 'rua-calcamento')[0].material as THREE.MeshStandardMaterial
    expect(semCtx.map).toBeNull()
    expect(semCtx.color.getHexString()).not.toBe('ffffff')
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0 }) })
    const semFn = malhas(montarRuas(freiburgMapa, new THREE.Group())!, 'rua-calcamento')[0].material as THREE.MeshStandardMaterial
    expect(semFn.map).toBeNull()
  })

  it('orçamento de render: 3 ruas → 9 malhas, 4 materiais, geometria só por rua (nada por metro)', () => {
    const ruas: Rua[] = [0, 1, 2].map(i => ({ nome: `Rua ${i}`, de: { x: i * 20, z: 0 }, ate: { x: i * 20 + 15, z: 3 }, largura: 4 }))
    const g = montarRuas(comRuas(ruas), new THREE.Group())!
    const faixas = malhas(g, 'rua-calcamento'), guias = malhas(g, 'rua-guia')
    expect(faixas).toHaveLength(3)
    expect(guias).toHaveLength(6)
    // cada faixa é um único quad (4 vértices): sem explosão de geometrias por metro
    for (const f of faixas) expect(f.geometry.getAttribute('position').count).toBe(4)
    const mats = new Set([...faixas, ...guias].map(m => m.material))
    expect(mats.size).toBe(4) // 1 material por faixa (repeat próprio) + 1 de guia comum a todas
    expect(guias[0].geometry).toBe(guias[1].geometry) // as duas guias da mesma rua partilham a geometria
    expect(guias[0].material).toBe(guias[2].material) // material de guia compartilhado entre ruas
  })
})
