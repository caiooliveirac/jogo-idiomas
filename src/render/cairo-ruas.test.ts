// Cairo · شارع المعز · Shari' al-Muizz (#575) e سوق الصاغة · Suq al-Sagha (#907) no render: calçamento + guias de
// montarRuas (paleta egito) e o grupo sob streetRoot do createView real (WebGL, ambiente e GLTF substituídos por dublês,
// como em scene-interiores.test.ts). Sem navegador.
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { cairo } from '../content/cairo.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { ahwaSayyidInterior } from '../content/cairo-interiores.ts'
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

const NOME = "شارع المعز · Shari' al-Muizz"
const NOME2 = 'سوق الصاغة · Suq al-Sagha'
const NOME3 = 'حارة الدرب الأصفر · Harat al-Darb al-Asfar'
const rua = cairoMapa.ruas![0]
const rua2 = cairoMapa.ruas![1]
const rua3 = cairoMapa.ruas![2]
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
const ordena = (vs: { x: number; z: number }[]) => vs.map(v => ({ x: +v.x.toFixed(6), z: +v.z.toFixed(6) })).sort((a, b) => a.x - b.x || a.z - b.z)

describe("Cairo · montarRuas (شارع المعز · Shari' al-Muizz)", () => {
  it('grupo "ruas" com rua:shari-al-muizz; a faixa ocupa exatamente cantosRua em y = RUA_Y', () => {
    const pai = new THREE.Group()
    const g = montarRuas(cairoMapa, pai)!
    expect(g.name).toBe('ruas')
    expect(g.parent).toBe(pai)
    expect(g.children.map(o => o.name)).toEqual(['rua:shari-al-muizz', 'rua:suq-al-sagha', 'rua:harat-al-darb-al-asfar'])
    expect(g.children[0].userData).toEqual({ nome: NOME, comprimento: 80, largura: 4 })
    const [faixa] = malhas(g.children[0], 'rua-calcamento')
    expect(faixa.receiveShadow).toBe(true)
    const mundo = vertices(faixa)
    expect(mundo).toHaveLength(4)
    const cantos = ordena(cantosRua(rua)), vs = ordena(mundo)
    vs.forEach((v, i) => { expect(v.x).toBeCloseTo(cantos[i].x, 6); expect(v.z).toBeCloseTo(cantos[i].z, 6) })
    for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
  })

  it('2 guias baixas dentro dos 4 m de largura, ao longo dos 80 m, recebendo sombra', () => {
    const g = montarRuas(cairoMapa, new THREE.Group())!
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
    expect(geo.comprimento).toBe(80)
  })

  it('paleta egito com Canvas 2D: textura de calçamento repetida 40 × 2 (quadros de 2 m), cor das guias', () => {
    const pinturas: string[] = []
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (o, k) => (k in o ? o[k as string] : () => {}),
      set: (o, k, v) => { if (k === 'fillStyle') pinturas.push(v as string); o[k as string] = v; return true },
    })
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) })
    const g = montarRuas(cairoMapa, new THREE.Group())!
    const [faixa] = malhas(g.children[0], 'rua-calcamento')
    const mat = faixa.material as THREE.MeshStandardMaterial
    expect(mat.map).toBeTruthy()
    expect(mat.map!.repeat.x).toBeCloseTo(80 / LADO_TEXTURA, 9)
    expect(mat.map!.repeat.y).toBeCloseTo(4 / LADO_TEXTURA, 9)
    expect([mat.map!.repeat.x, mat.map!.repeat.y]).toEqual([40, 2])
    expect(cairoMapa.estilo).toBe('egito')
    expect(pinturas[0]).toBe('#8a7558') // junta da paleta egito
    expect(new Set(pinturas.slice(1))).toEqual(new Set(['#c2ab86', '#b89f7a', '#cdb894', '#a98f6b']))
    const guia = malhas(g, 'rua-guia')[0].material as THREE.MeshStandardMaterial
    expect('#' + guia.color.getHexString(THREE.SRGBColorSpace)).toBe('#d6c3a0')
  })
})

describe('Cairo · montarRuas (سوق الصاغة · Suq al-Sagha, #907)', () => {
  it('rua:suq-al-sagha: a faixa ocupa exatamente os 4 cantos de cantosRua em y = RUA_Y', () => {
    const g = montarRuas(cairoMapa, new THREE.Group())!
    const suq = g.getObjectByName('rua:suq-al-sagha')!
    expect(suq.userData).toEqual({ nome: NOME2, comprimento: 68, largura: 3 })
    const faixas = malhas(suq, 'rua-calcamento')
    expect(faixas).toHaveLength(1)
    expect(faixas[0].receiveShadow).toBe(true)
    const mundo = vertices(faixas[0])
    expect(mundo).toHaveLength(4)
    const cantos = ordena(cantosRua(rua2)), vs = ordena(mundo)
    vs.forEach((v, i) => { expect(v.x).toBeCloseTo(cantos[i].x, 6); expect(v.z).toBeCloseTo(cantos[i].z, 6) })
    for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
  })

  it('2 guias próprias dentro dos 3 m de largura, ao longo dos 68 m (z −37 a 31), recebendo sombra', () => {
    const g = montarRuas(cairoMapa, new THREE.Group())!
    const guias = malhas(g.getObjectByName('rua:suq-al-sagha')!, 'rua-guia')
    expect(guias).toHaveLength(2)
    const lados = new Set<number>()
    for (const guia of guias) {
      expect(guia.receiveShadow).toBe(true)
      for (const v of vertices(guia)) {
        const dx = v.x - rua2.de.x
        expect(Math.abs(dx)).toBeLessThanOrEqual(rua2.largura / 2 + 1e-6)
        expect(Math.abs(dx)).toBeGreaterThanOrEqual(rua2.largura / 2 - GUIA.largura - 1e-6)
        expect(v.z).toBeGreaterThanOrEqual(rua2.ate.z - 1e-6)
        expect(v.z).toBeLessThanOrEqual(rua2.de.z + 1e-6)
        expect(v.y).toBeGreaterThanOrEqual(-1e-6)
        expect(v.y).toBeLessThanOrEqual(GUIA.altura + 1e-6)
        lados.add(Math.sign(dx))
      }
    }
    expect(lados).toEqual(new Set([-1, 1]))
    expect(geometriaRua(rua2).comprimento).toBe(68)
  })

  it('paleta egito: textura repetida 34 × 1,5 (68 / LADO_TEXTURA, 3 / LADO_TEXTURA) e cor das guias #d6c3a0', () => {
    const ctx = new Proxy({} as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : () => {}), set: (o, k, v) => { o[k as string] = v; return true } })
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) })
    const g = montarRuas(cairoMapa, new THREE.Group())!
    const [faixa] = malhas(g.getObjectByName('rua:suq-al-sagha')!, 'rua-calcamento')
    const mat = faixa.material as THREE.MeshStandardMaterial
    expect(mat.map).toBeTruthy()
    expect(mat.map!.repeat.x).toBeCloseTo(68 / LADO_TEXTURA, 9)
    expect(mat.map!.repeat.y).toBeCloseTo(3 / LADO_TEXTURA, 9)
    expect([mat.map!.repeat.x, mat.map!.repeat.y]).toEqual([34, 1.5])
    const guia = malhas(g.getObjectByName('rua:suq-al-sagha')!, 'rua-guia')[0].material as THREE.MeshStandardMaterial
    expect('#' + guia.color.getHexString(THREE.SRGBColorSpace)).toBe('#d6c3a0')
  })
})

describe('Cairo · montarRuas (حارة الدرب الأصفر · Harat al-Darb al-Asfar, #969)', () => {
  it('rua:harat-al-darb-al-asfar: a faixa ocupa exatamente os 4 cantos de cantosRua em y = RUA_Y', () => {
    const g = montarRuas(cairoMapa, new THREE.Group())!
    const darb = g.getObjectByName('rua:harat-al-darb-al-asfar')!
    expect(darb.userData).toEqual({ nome: NOME3, comprimento: 68, largura: 3 })
    const faixas = malhas(darb, 'rua-calcamento')
    expect(faixas).toHaveLength(1)
    expect(faixas[0].receiveShadow).toBe(true)
    const mundo = vertices(faixas[0])
    expect(mundo).toHaveLength(4)
    const cantos = ordena(cantosRua(rua3)), vs = ordena(mundo)
    vs.forEach((v, i) => { expect(v.x).toBeCloseTo(cantos[i].x, 6); expect(v.z).toBeCloseTo(cantos[i].z, 6) })
    for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
  })

  it('2 guias próprias dentro dos 3 m de largura, ao longo dos 68 m (z −37 a 31), recebendo sombra', () => {
    const g = montarRuas(cairoMapa, new THREE.Group())!
    const guias = malhas(g.getObjectByName('rua:harat-al-darb-al-asfar')!, 'rua-guia')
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
    expect(geometriaRua(rua3).comprimento).toBe(68)
  })

  it('paleta egito: textura repetida 34 × 1,5 (68 / LADO_TEXTURA, 3 / LADO_TEXTURA) e cor das guias #d6c3a0', () => {
    const ctx = new Proxy({} as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : () => {}), set: (o, k, v) => { o[k as string] = v; return true } })
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) })
    const g = montarRuas(cairoMapa, new THREE.Group())!
    const [faixa] = malhas(g.getObjectByName('rua:harat-al-darb-al-asfar')!, 'rua-calcamento')
    const mat = faixa.material as THREE.MeshStandardMaterial
    expect(mat.map).toBeTruthy()
    expect(mat.map!.repeat.x).toBeCloseTo(68 / LADO_TEXTURA, 9)
    expect(mat.map!.repeat.y).toBeCloseTo(3 / LADO_TEXTURA, 9)
    expect([mat.map!.repeat.x, mat.map!.repeat.y]).toEqual([34, 1.5])
    const guia = malhas(g.getObjectByName('rua:harat-al-darb-al-asfar')!, 'rua-guia')[0].material as THREE.MeshStandardMaterial
    expect('#' + guia.color.getHexString(THREE.SRGBColorSpace)).toBe('#d6c3a0')
  })
})

it("createView no Cairo: ruas sob street-root; some ao entrar na ahwa do ʿAmm Sayyid e volta ao sair", () => {
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })
  const g = newGame(cairo, cairoMapa, 'A1', { now: 1000 })
  const view = createView(canvas, cairoMapa, cairo)
  view.draw(g, 1 / 30)
  const scene = loads.scene!
  const street = scene.getObjectByName('street-root')!
  const ruas = scene.getObjectByName('ruas')!
  expect(ruas.parent).toBe(street)
  expect(ruas.children.map(o => o.userData.nome)).toEqual([NOME, NOME2, NOME3])
  const visivel = () => { let v = true; for (let o: THREE.Object3D | null = ruas; o; o = o.parent) v &&= o.visible; return v }
  expect(visivel()).toBe(true)
  g.state.player = { ...ahwaSayyidInterior.portal.at }
  enterInterior(g, ahwaSayyidInterior.id)
  view.draw(g, 1 / 30)
  expect(scene.children.some(o => o.name === `interior:${ahwaSayyidInterior.id}`)).toBe(true)
  expect(street.visible).toBe(false)
  expect(visivel()).toBe(false)
  exitInterior(g)
  view.draw(g, 1 / 30)
  expect(visivel()).toBe(true)
})
