// Xi'an · 北院门 · Beiyuanmen (#439), 化觉巷 · Huajuexiang (#456) e 大皮院 · Dapiyuan (#471) no render: calçamento + guias de montarRuas e o grupo sob streetRoot do
// createView real (WebGL, ambiente e GLTF substituídos por dublês, como em scene-interiores.test.ts). Sem navegador.
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { xian } from '../content/xian.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { paomoLaomaInterior } from '../content/xian-interiores.ts'
import { newGame } from '../core/game.ts'
import { enterInterior, exitInterior } from '../core/interiores.ts'
import { cantosRua, geometriaRua } from '../core/ruas.ts'
import { GUIA, LADO_TEXTURA, RUA_Y, montarRuas } from './ruas.ts'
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

const rua = xianMapa.ruas![0]
const rua2 = xianMapa.ruas![1]
const rua3 = xianMapa.ruas![2]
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

describe('Xi\'an · montarRuas (北院门 · Beiyuanmen)', () => {
  it('grupo "ruas" com rua:beiyuanmen; a faixa ocupa exatamente cantosRua em y = RUA_Y', () => {
    const pai = new THREE.Group()
    const g = montarRuas(xianMapa, pai)!
    expect(g.name).toBe('ruas')
    expect(g.parent).toBe(pai)
    expect(g.children.map(o => o.name)).toEqual(['rua:beiyuanmen', 'rua:huajuexiang', 'rua:dapiyuan'])
    expect(g.children[0].userData).toEqual({ nome: '北院门 · Beiyuanmen', comprimento: 50, largura: 4 })
    const [faixa] = malhas(g.children[0], 'rua-calcamento')
    expect(faixa.receiveShadow).toBe(true)
    const mundo = vertices(faixa)
    expect(mundo).toHaveLength(4)
    const ordena = (vs: { x: number; z: number }[]) => vs.map(v => ({ x: +v.x.toFixed(6), z: +v.z.toFixed(6) })).sort((a, b) => a.x - b.x || a.z - b.z)
    const cantos = ordena(cantosRua(rua)), vs = ordena(mundo)
    vs.forEach((v, i) => { expect(v.x).toBeCloseTo(cantos[i].x, 6); expect(v.z).toBeCloseTo(cantos[i].z, 6) })
    for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
  })

  it('2 guias baixas dentro dos 4 m de largura, ao longo dos 50 m, recebendo sombra', () => {
    const g = montarRuas(xianMapa, new THREE.Group())!
    const guias = malhas(g.children[0], 'rua-guia')
    expect(guias).toHaveLength(2)
    const geo = geometriaRua(rua)
    const lados = new Set<number>()
    for (const guia of guias) {
      expect(guia.receiveShadow).toBe(true)
      for (const v of vertices(guia)) {
        expect(Math.abs(v.x)).toBeLessThanOrEqual(rua.largura / 2 + 1e-6)
        expect(Math.abs(v.x)).toBeGreaterThanOrEqual(rua.largura / 2 - GUIA.largura - 1e-6)
        expect(v.z).toBeGreaterThanOrEqual(rua.ate.z - 1e-6)
        expect(v.z).toBeLessThanOrEqual(rua.de.z + 1e-6)
        expect(v.y).toBeGreaterThanOrEqual(-1e-6)
        expect(v.y).toBeLessThanOrEqual(GUIA.altura + 1e-6)
        lados.add(Math.sign(v.x))
      }
    }
    expect(lados).toEqual(new Set([-1, 1])) // uma guia de cada lado
    expect(geo.comprimento).toBe(50)
  })
  it('paleta china com Canvas 2D: textura de calçamento repetida 25 × 2 (quadros de 2 m), cor das guias', () => {
    const pinturas: string[] = []
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (o, k) => (k in o ? o[k as string] : () => {}),
      set: (o, k, v) => { if (k === 'fillStyle') pinturas.push(v as string); o[k as string] = v; return true },
    })
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) })
    const g = montarRuas(xianMapa, new THREE.Group())!
    const [faixa] = malhas(g.children[0], 'rua-calcamento')
    const mat = faixa.material as THREE.MeshStandardMaterial
    expect(mat.map).toBeTruthy()
    expect(mat.map!.repeat.x).toBeCloseTo(50 / LADO_TEXTURA, 9)
    expect(mat.map!.repeat.y).toBeCloseTo(4 / LADO_TEXTURA, 9)
    expect([mat.map!.repeat.x, mat.map!.repeat.y]).toEqual([25, 2])
    expect(xianMapa.estilo).toBe('china')
    expect(pinturas[0]).toBe('#5e5a54') // junta da paleta china
    expect(new Set(pinturas.slice(1))).toEqual(new Set(['#868078', '#918a80', '#7a756d', '#9b948a']))
    const guia = malhas(g, 'rua-guia')[0].material as THREE.MeshStandardMaterial
    expect('#' + guia.color.getHexString(THREE.SRGBColorSpace)).toBe('#aea596')
  })
})

describe('Xi\'an · montarRuas (化觉巷 · Huajuexiang, #456)', () => {
  const ordena = (vs: { x: number; z: number }[]) => vs.map(v => ({ x: +v.x.toFixed(6), z: +v.z.toFixed(6) })).sort((a, b) => a.x - b.x || a.z - b.z)

  it('rua:huajuexiang: a faixa ocupa exatamente os 4 cantos de cantosRua em y = RUA_Y', () => {
    const g = montarRuas(xianMapa, new THREE.Group())!
    const viela = g.getObjectByName('rua:huajuexiang')!
    expect(viela.userData).toEqual({ nome: '化觉巷 · Huajuexiang', comprimento: 14, largura: 2.4 })
    const faixas = malhas(viela, 'rua-calcamento')
    expect(faixas).toHaveLength(1)
    expect(faixas[0].receiveShadow).toBe(true)
    const mundo = vertices(faixas[0])
    expect(mundo).toHaveLength(4)
    const cantos = ordena(cantosRua(rua2)), vs = ordena(mundo)
    vs.forEach((v, i) => { expect(v.x).toBeCloseTo(cantos[i].x, 6); expect(v.z).toBeCloseTo(cantos[i].z, 6) })
    for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
  })

  it('2 guias próprias dentro dos 2,4 m de largura, ao longo dos 14 m (x −17 a −3)', () => {
    const g = montarRuas(xianMapa, new THREE.Group())!
    const guias = malhas(g.getObjectByName('rua:huajuexiang')!, 'rua-guia')
    expect(guias).toHaveLength(2)
    const lados = new Set<number>()
    for (const guia of guias) {
      expect(guia.receiveShadow).toBe(true)
      for (const v of vertices(guia)) {
        const dz = v.z - rua2.de.z
        expect(Math.abs(dz)).toBeLessThanOrEqual(rua2.largura / 2 + 1e-6)
        expect(Math.abs(dz)).toBeGreaterThanOrEqual(rua2.largura / 2 - GUIA.largura - 1e-6)
        expect(v.x).toBeGreaterThanOrEqual(rua2.ate.x - 1e-6)
        expect(v.x).toBeLessThanOrEqual(rua2.de.x + 1e-6)
        expect(v.y).toBeGreaterThanOrEqual(-1e-6)
        expect(v.y).toBeLessThanOrEqual(GUIA.altura + 1e-6)
        lados.add(Math.sign(dz))
      }
    }
    expect(lados).toEqual(new Set([-1, 1]))
    expect(geometriaRua(rua2).comprimento).toBe(14)
  })

  it('paleta china: textura repetida 7 × 1,2 (14 / LADO_TEXTURA, 2,4 / LADO_TEXTURA)', () => {
    const ctx = new Proxy({} as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : () => {}), set: (o, k, v) => { o[k as string] = v; return true } })
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) })
    const g = montarRuas(xianMapa, new THREE.Group())!
    const [faixa] = malhas(g.getObjectByName('rua:huajuexiang')!, 'rua-calcamento')
    const mat = faixa.material as THREE.MeshStandardMaterial
    expect(mat.map).toBeTruthy()
    expect(mat.map!.repeat.x).toBeCloseTo(14 / LADO_TEXTURA, 9)
    expect(mat.map!.repeat.y).toBeCloseTo(2.4 / LADO_TEXTURA, 9)
    expect(mat.map!.repeat.x).toBeCloseTo(7, 9)
    expect(mat.map!.repeat.y).toBeCloseTo(1.2, 9)
    const guia = malhas(g.getObjectByName('rua:huajuexiang')!, 'rua-guia')[0].material as THREE.MeshStandardMaterial
    expect('#' + guia.color.getHexString(THREE.SRGBColorSpace)).toBe('#aea596')
  })
})

describe('Xi\'an · montarRuas (大皮院 · Dapiyuan, #471)', () => {
  const ordena = (vs: { x: number; z: number }[]) => vs.map(v => ({ x: +v.x.toFixed(6), z: +v.z.toFixed(6) })).sort((a, b) => a.x - b.x || a.z - b.z)

  it('rua:dapiyuan: a faixa ocupa exatamente os 4 cantos de cantosRua em y = RUA_Y', () => {
    const g = montarRuas(xianMapa, new THREE.Group())!
    const rua = g.getObjectByName('rua:dapiyuan')!
    expect(rua.userData).toEqual({ nome: '大皮院 · Dapiyuan', comprimento: 49, largura: 4 })
    const faixas = malhas(rua, 'rua-calcamento')
    expect(faixas).toHaveLength(1)
    expect(faixas[0].receiveShadow).toBe(true)
    const mundo = vertices(faixas[0])
    expect(mundo).toHaveLength(4)
    const cantos = ordena(cantosRua(rua3)), vs = ordena(mundo)
    vs.forEach((v, i) => { expect(v.x).toBeCloseTo(cantos[i].x, 6); expect(v.z).toBeCloseTo(cantos[i].z, 6) })
    for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
  })

  it('2 guias próprias dentro dos 4 m de largura, ao longo dos 49 m (z −20 a 29)', () => {
    const g = montarRuas(xianMapa, new THREE.Group())!
    const guias = malhas(g.getObjectByName('rua:dapiyuan')!, 'rua-guia')
    expect(guias).toHaveLength(2)
    const lados = new Set<number>()
    for (const guia of guias) {
      expect(guia.receiveShadow).toBe(true)
      for (const v of vertices(guia)) {
        const dx = v.x - rua3.de.x
        expect(Math.abs(dx)).toBeLessThanOrEqual(rua3.largura / 2 + 1e-6)
        expect(Math.abs(dx)).toBeGreaterThanOrEqual(rua3.largura / 2 - GUIA.largura - 1e-6)
        expect(v.z).toBeGreaterThanOrEqual(rua3.ate.z - 1e-6)
        expect(v.z).toBeLessThanOrEqual(rua3.de.z + 1e-6)
        expect(v.y).toBeGreaterThanOrEqual(-1e-6)
        expect(v.y).toBeLessThanOrEqual(GUIA.altura + 1e-6)
        lados.add(Math.sign(dx))
      }
    }
    expect(lados).toEqual(new Set([-1, 1]))
    expect(geometriaRua(rua3).comprimento).toBe(49)
  })

  it('paleta china: textura repetida 24,5 × 2 (49 / LADO_TEXTURA, 4 / LADO_TEXTURA)', () => {
    const ctx = new Proxy({} as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : () => {}), set: (o, k, v) => { o[k as string] = v; return true } })
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) })
    const g = montarRuas(xianMapa, new THREE.Group())!
    const [faixa] = malhas(g.getObjectByName('rua:dapiyuan')!, 'rua-calcamento')
    const mat = faixa.material as THREE.MeshStandardMaterial
    expect(mat.map).toBeTruthy()
    expect(mat.map!.repeat.x).toBeCloseTo(49 / LADO_TEXTURA, 9)
    expect(mat.map!.repeat.y).toBeCloseTo(4 / LADO_TEXTURA, 9)
    expect(mat.map!.repeat.x).toBeCloseTo(24.5, 9)
    expect(mat.map!.repeat.y).toBeCloseTo(2, 9)
    const guia = malhas(g.getObjectByName('rua:dapiyuan')!, 'rua-guia')[0].material as THREE.MeshStandardMaterial
    expect('#' + guia.color.getHexString(THREE.SRGBColorSpace)).toBe('#aea596')
  })
})

it('createView em Xi\'an: ruas sob street-root; some ao entrar no 老马泡馍馆 e volta ao sair', () => {
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })
  const g = newGame(xian, xianMapa, 'A1', { now: 1000 })
  const view = createView(canvas, xianMapa, xian)
  view.draw(g, 1 / 30)
  const scene = loads.scene!
  const street = scene.getObjectByName('street-root')!
  const ruas = scene.getObjectByName('ruas')!
  expect(ruas.parent).toBe(street)
  expect(ruas.children.map(o => o.userData.nome)).toEqual(['北院门 · Beiyuanmen', '化觉巷 · Huajuexiang', '大皮院 · Dapiyuan'])
  const visivel = () => { let v = true; for (let o: THREE.Object3D | null = ruas; o; o = o.parent) v &&= o.visible; return v }
  expect(visivel()).toBe(true)
  g.state.player = { ...paomoLaomaInterior.portal.at }
  enterInterior(g, paomoLaomaInterior.id)
  view.draw(g, 1 / 30)
  expect(scene.children.some(o => o.name === `interior:${paomoLaomaInterior.id}`)).toBe(true)
  expect(street.visible).toBe(false)
  expect(visivel()).toBe(false)
  exitInterior(g)
  view.draw(g, 1 / 30)
  expect(visivel()).toBe(true)
})
