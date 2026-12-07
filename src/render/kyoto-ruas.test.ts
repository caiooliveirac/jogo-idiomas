// Kyoto · Sannenzaka (#434), Ninenzaka (#448) e Yasaka-dōri (#460) no render: calçamento + guias de montarRuas e o grupo sob streetRoot do
// createView real (WebGL, ambiente e GLTF substituídos por dublês, como em scene-interiores.test.ts). Sem navegador.
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { kyoto } from '../content/kyoto.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { chayaInterior } from '../content/interiores.ts'
import { newGame } from '../core/game.ts'
import { enterInterior, exitInterior } from '../core/interiores.ts'
import { cantosRua, geometriaRua } from '../core/ruas.ts'
import { GUIA, RUA_Y, montarRuas } from './ruas.ts'
import { createView } from './scene.ts'
import type { Ator } from './modelo.ts'

const loads = vi.hoisted(() => ({ scene: null as THREE.Scene | null }))
vi.mock('three', async importOriginal => {
  const three = await importOriginal<typeof THREE>()
  return {
    ...three,
    TextureLoader: class { load() { return new three.Texture() } },
    WebGLRenderer: class {
      shadowMap = {}
      capabilities = { getMaxAnisotropy: () => 1 }
      setPixelRatio() {}
      setSize() {}
      render(scene: THREE.Scene) { scene.updateMatrixWorld(true); loads.scene = scene }
    },
  }
})
vi.mock('./bicicleta.ts', async importOriginal => {
  const mod = await importOriginal<typeof import('./bicicleta.ts')>()
  return { ...mod, medidas: () => ({ perna: 0.82, braco: 0.55 }), ciclista: () => ({ posar() {} }) }
})
vi.mock('./ambiente.ts', async () => {
  const three = await vi.importActual<typeof THREE>('three')
  return {
    montarAmbiente: (renderer: { render: (s: THREE.Scene, c: THREE.Camera) => void }, scene: THREE.Scene, _rua: THREE.Object3D, camera: THREE.Camera) =>
      ({ seguirSol() {}, resize() {}, tempo() {}, animar() {}, registrarLampiao() {}, aoMudarLuz() {}, render() { renderer.render(scene, camera) } }),
    texturaChao: () => new three.Texture(),
    materialAgua: () => new three.MeshPhysicalMaterial({ normalMap: new three.Texture(), clearcoatNormalMap: new three.Texture() }),
    correnteza() {},
  }
})
vi.mock('./modelo.ts', () => ({
  ator: () => new Promise<Ator>(() => {}),
  objeto: async () => null,
  marco: async () => null,
  casaNaVaga: async () => null,
}))

afterEach(() => { vi.unstubAllGlobals(); loads.scene = null })

const rua = kyotoMapa.ruas![0]
const malhas = (o: THREE.Object3D, nome: string) => {
  const r: THREE.Mesh[] = []
  o.traverse(c => { if ((c as THREE.Mesh).isMesh && c.name === nome) r.push(c as THREE.Mesh) })
  return r
}
const vertices = (malha: THREE.Mesh) => {
  malha.updateWorldMatrix(true, false)
  const pos = malha.geometry.getAttribute('position')
  return Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(malha.matrixWorld))
}

describe('Kyoto · montarRuas (Sannenzaka)', () => {
  it('grupo "ruas" com rua:sannenzaka; a faixa ocupa exatamente cantosRua em y = RUA_Y', () => {
    const pai = new THREE.Group()
    const g = montarRuas(kyotoMapa, pai)!
    expect(g.name).toBe('ruas')
    expect(g.parent).toBe(pai)
    expect(g.children.map(o => o.name)).toEqual(['rua:sannenzaka', 'rua:ninenzaka', 'rua:yasaka-dori'])
    expect(g.children[0].userData).toEqual({ nome: 'Sannenzaka', comprimento: 44, largura: 5 })
    const [faixa, ...sobra] = malhas(g.children[0], 'rua-calcamento')
    expect(sobra).toHaveLength(0)
    expect(faixa.receiveShadow).toBe(true)
    const mundo = vertices(faixa)
    expect(mundo).toHaveLength(4)
    const ordena = (vs: { x: number; z: number }[]) => vs.map(v => ({ x: +v.x.toFixed(6), z: +v.z.toFixed(6) })).sort((a, b) => a.x - b.x || a.z - b.z)
    const cantos = ordena(cantosRua(rua)), vs = ordena(mundo)
    vs.forEach((v, i) => { expect(v.x).toBeCloseTo(cantos[i].x, 6); expect(v.z).toBeCloseTo(cantos[i].z, 6) })
    for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
  })

  it('2 guias baixas dentro dos 5 m de largura, ao longo dos 44 m, recebendo sombra', () => {
    const g = montarRuas(kyotoMapa, new THREE.Group())!
    const guias = malhas(g.children[0], 'rua-guia')
    expect(guias).toHaveLength(2)
    const geo = geometriaRua(rua)
    const lados = new Set<number>()
    for (const guia of guias) {
      expect(guia.receiveShadow).toBe(true)
      for (const v of vertices(guia)) {
        const dz = v.z - rua.de.z // a rua corre em x; a largura é em z, centrada em z = 3
        expect(Math.abs(dz)).toBeLessThanOrEqual(rua.largura / 2 + 1e-6)
        expect(Math.abs(dz)).toBeGreaterThanOrEqual(rua.largura / 2 - GUIA.largura - 1e-6)
        expect(v.x).toBeGreaterThanOrEqual(rua.de.x - 1e-6)
        expect(v.x).toBeLessThanOrEqual(rua.ate.x + 1e-6)
        expect(v.y).toBeGreaterThanOrEqual(-1e-6)
        expect(v.y).toBeLessThanOrEqual(GUIA.altura + 1e-6)
        lados.add(Math.sign(dz))
      }
    }
    expect(lados).toEqual(new Set([-1, 1])) // uma guia de cada lado
    expect(geo.comprimento).toBe(44)
  })

  it('paleta japao (sem Canvas 2D): calçamento #8a8780 e guias #b3ada2', () => {
    const g = montarRuas(kyotoMapa, new THREE.Group())!
    const cor = (m: THREE.Mesh) => '#' + (m.material as THREE.MeshStandardMaterial).color.getHexString()
    expect(malhas(g, 'rua-calcamento').map(cor)).toEqual(['#8a8780', '#8a8780', '#8a8780'])
    expect(malhas(g, 'rua-guia').map(cor)).toEqual(['#b3ada2', '#b3ada2', '#b3ada2', '#b3ada2', '#b3ada2', '#b3ada2'])
  })
})

const rua2 = kyotoMapa.ruas![1]

describe('Kyoto · montarRuas (Ninenzaka, 2ª rua)', () => {
  it('rua:ninenzaka: a faixa ocupa exatamente cantosRua em y = RUA_Y', () => {
    const g = montarRuas(kyotoMapa, new THREE.Group())!
    expect(malhas(g, 'rua-calcamento')).toHaveLength(3)
    const filho = g.children[1]
    expect(filho.name).toBe('rua:ninenzaka')
    expect(filho.userData).toEqual({ nome: 'Ninenzaka', comprimento: 27, largura: 5 })
    const [faixa, ...sobra] = malhas(filho, 'rua-calcamento')
    expect(sobra).toHaveLength(0)
    expect(faixa.receiveShadow).toBe(true)
    const mundo = vertices(faixa)
    expect(mundo).toHaveLength(4)
    const ordena = (vs: { x: number; z: number }[]) => vs.map(v => ({ x: +v.x.toFixed(6), z: +v.z.toFixed(6) })).sort((a, b) => a.x - b.x || a.z - b.z)
    const cantos = ordena(cantosRua(rua2)), vs = ordena(mundo)
    vs.forEach((v, i) => { expect(v.x).toBeCloseTo(cantos[i].x, 6); expect(v.z).toBeCloseTo(cantos[i].z, 6) })
    for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
  })

  it('6 guias no total; as 2 da Ninenzaka ficam dentro dos 5 m de largura e dos 27 m de comprimento', () => {
    const g = montarRuas(kyotoMapa, new THREE.Group())!
    expect(malhas(g, 'rua-guia')).toHaveLength(6)
    const guias = malhas(g.children[1], 'rua-guia')
    expect(guias).toHaveLength(2)
    const geo = geometriaRua(rua2)
    expect(geo.comprimento).toBe(27)
    const lados = new Set<number>()
    for (const guia of guias) {
      expect(guia.receiveShadow).toBe(true)
      for (const v of vertices(guia)) {
        // coordenadas locais da faixa: u ao longo do eixo (0..comprimento), n transversal (±largura/2)
        const dx = v.x - rua2.de.x, dz = v.z - rua2.de.z
        const u = dx * geo.ux + dz * geo.uz, n = dx * geo.nx + dz * geo.nz
        expect(Math.abs(n)).toBeLessThanOrEqual(rua2.largura / 2 + 1e-6)
        expect(Math.abs(n)).toBeGreaterThanOrEqual(rua2.largura / 2 - GUIA.largura - 1e-6)
        expect(u).toBeGreaterThanOrEqual(-1e-6)
        expect(u).toBeLessThanOrEqual(geo.comprimento + 1e-6)
        expect(v.y).toBeGreaterThanOrEqual(-1e-6)
        expect(v.y).toBeLessThanOrEqual(GUIA.altura + 1e-6)
        lados.add(Math.sign(n))
      }
    }
    expect(lados).toEqual(new Set([-1, 1])) // uma guia de cada lado
  })
})

const rua3 = kyotoMapa.ruas![2]

describe('Kyoto · montarRuas (Yasaka-dōri, 3ª rua, #460)', () => {
  it('rua:yasaka-dori: a faixa ocupa exatamente cantosRua em y = RUA_Y', () => {
    const g = montarRuas(kyotoMapa, new THREE.Group())!
    const filho = g.children[2]
    expect(filho.name).toBe('rua:yasaka-dori')
    expect(filho.userData).toEqual({ nome: 'Yasaka-dōri', comprimento: 55, largura: 4 })
    const [faixa, ...sobra] = malhas(filho, 'rua-calcamento')
    expect(sobra).toHaveLength(0)
    expect(faixa.receiveShadow).toBe(true)
    const mundo = vertices(faixa)
    expect(mundo).toHaveLength(4)
    const ordena = (vs: { x: number; z: number }[]) => vs.map(v => ({ x: +v.x.toFixed(6), z: +v.z.toFixed(6) })).sort((a, b) => a.x - b.x || a.z - b.z)
    const cantos = ordena(cantosRua(rua3)), vs = ordena(mundo)
    vs.forEach((v, i) => { expect(v.x).toBeCloseTo(cantos[i].x, 6); expect(v.z).toBeCloseTo(cantos[i].z, 6) })
    for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
  })

  it('6 guias no total; as 2 da Yasaka-dōri ficam dentro dos 4 m de largura e dos 55 m de comprimento', () => {
    const g = montarRuas(kyotoMapa, new THREE.Group())!
    expect(malhas(g, 'rua-guia')).toHaveLength(6)
    const guias = malhas(g.children[2], 'rua-guia')
    expect(guias).toHaveLength(2)
    const geo = geometriaRua(rua3)
    expect(geo.comprimento).toBe(55)
    const lados = new Set<number>()
    for (const guia of guias) {
      expect(guia.receiveShadow).toBe(true)
      for (const v of vertices(guia)) {
        const dx = v.x - rua3.de.x, dz = v.z - rua3.de.z
        const u = dx * geo.ux + dz * geo.uz, n = dx * geo.nx + dz * geo.nz
        expect(Math.abs(n)).toBeLessThanOrEqual(rua3.largura / 2 + 1e-6)
        expect(Math.abs(n)).toBeGreaterThanOrEqual(rua3.largura / 2 - GUIA.largura - 1e-6)
        expect(u).toBeGreaterThanOrEqual(-1e-6)
        expect(u).toBeLessThanOrEqual(geo.comprimento + 1e-6)
        expect(v.y).toBeGreaterThanOrEqual(-1e-6)
        expect(v.y).toBeLessThanOrEqual(GUIA.altura + 1e-6)
        lados.add(Math.sign(n))
      }
    }
    expect(lados).toEqual(new Set([-1, 1])) // uma guia de cada lado
  })
})

it('createView em Kyoto: as 3 ruas sob street-root; some ao entrar na casa de chá da Tanaka e volta ao sair', () => {
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })
  const g = newGame(kyoto, kyotoMapa, 'A1', { now: 1000 })
  const view = createView(canvas, kyotoMapa, kyoto)
  view.draw(g, 1 / 30)
  const scene = loads.scene!
  const street = scene.getObjectByName('street-root')!
  const ruas = scene.getObjectByName('ruas')!
  expect(ruas.parent).toBe(street)
  expect(ruas.children.map(o => o.userData.nome)).toEqual(['Sannenzaka', 'Ninenzaka', 'Yasaka-dōri'])
  const visivel = () => { let v = true; for (let o: THREE.Object3D | null = ruas; o; o = o.parent) v &&= o.visible; return v }
  expect(visivel()).toBe(true)
  g.state.player = { ...chayaInterior.portal.at }
  enterInterior(g, chayaInterior.id)
  view.draw(g, 1 / 30)
  expect(scene.children.some(o => o.name === `interior:${chayaInterior.id}`)).toBe(true)
  expect(street.visible).toBe(false)
  expect(visivel()).toBe(false)
  exitInterior(g)
  view.draw(g, 1 / 30)
  expect(visivel()).toBe(true)
})
