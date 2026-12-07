// Strasbourg · Rue Mercière (#397), Rue du Vieux-Marché-aux-Poissons (#432) e Rue des Moulins (#447) no render: calçamento + guias de montarRuas e o grupo sob streetRoot do
// createView real (WebGL, ambiente e GLTF substituídos por dublês, como em scene-interiores.test.ts). Sem navegador.
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rouxInterior } from '../content/interiores.ts'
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

const ruas = strasbourgMapa.ruas!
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

describe('Strasbourg · montarRuas (Rue Mercière + Rue du Vieux-Marché-aux-Poissons + Rue des Moulins)', () => {
  it('grupo "ruas" com as 3 ruas; cada faixa ocupa exatamente cantosRua em y = RUA_Y', () => {
    const pai = new THREE.Group()
    const g = montarRuas(strasbourgMapa, pai)!
    expect(g.name).toBe('ruas')
    expect(g.parent).toBe(pai)
    expect(g.children.map(o => o.name)).toEqual(['rua:rue-merciere', 'rua:rue-du-vieux-marche-aux-poissons', 'rua:rue-des-moulins'])
    expect(g.children.map(o => o.userData)).toEqual([
      { nome: 'Rue Mercière', comprimento: 28, largura: 6 },
      { nome: 'Rue du Vieux-Marché-aux-Poissons', comprimento: 51, largura: 4 },
      { nome: 'Rue des Moulins', comprimento: 15.5, largura: 4 },
    ])
    expect(malhas(g, 'rua-calcamento')).toHaveLength(3)
    const ordena = (vs: { x: number; z: number }[]) => vs.map(v => ({ x: +v.x.toFixed(6), z: +v.z.toFixed(6) })).sort((a, b) => a.x - b.x || a.z - b.z)
    g.children.forEach((filho, i) => {
      const [faixa, ...sobra] = malhas(filho, 'rua-calcamento')
      expect(sobra).toHaveLength(0)
      expect(faixa.receiveShadow).toBe(true)
      const mundo = vertices(faixa)
      expect(mundo).toHaveLength(4)
      const cantos = ordena(cantosRua(ruas[i])), vs = ordena(mundo)
      vs.forEach((v, j) => { expect(v.x).toBeCloseTo(cantos[j].x, 6); expect(v.z).toBeCloseTo(cantos[j].z, 6) })
      for (const v of mundo) expect(v.y).toBeCloseTo(RUA_Y, 6)
    })
  })

  it('6 guias baixas (2 por rua), dentro da largura e do comprimento de cada faixa, recebendo sombra', () => {
    const g = montarRuas(strasbourgMapa, new THREE.Group())!
    expect(malhas(g, 'rua-guia')).toHaveLength(6)
    g.children.forEach((filho, i) => {
      const rua = ruas[i], geo = geometriaRua(rua)
      const guias = malhas(filho, 'rua-guia')
      expect(guias).toHaveLength(2)
      const lados = new Set<number>()
      for (const guia of guias) {
        expect(guia.receiveShadow).toBe(true)
        for (const v of vertices(guia)) {
          // coordenadas locais da faixa: u ao longo do eixo (0..comprimento), n transversal (±largura/2)
          const dx = v.x - rua.de.x, dz = v.z - rua.de.z
          const u = dx * geo.ux + dz * geo.uz, n = dx * geo.nx + dz * geo.nz
          expect(Math.abs(n)).toBeLessThanOrEqual(rua.largura / 2 + 1e-6)
          expect(Math.abs(n)).toBeGreaterThanOrEqual(rua.largura / 2 - GUIA.largura - 1e-6)
          expect(u).toBeGreaterThanOrEqual(-1e-6)
          expect(u).toBeLessThanOrEqual(geo.comprimento + 1e-6)
          expect(v.y).toBeGreaterThanOrEqual(-1e-6)
          expect(v.y).toBeLessThanOrEqual(GUIA.altura + 1e-6)
          lados.add(Math.sign(n))
        }
      }
      expect(lados, rua.nome).toEqual(new Set([-1, 1])) // uma guia de cada lado
    })
    expect(geometriaRua(ruas[0]).comprimento).toBe(28)
    expect(geometriaRua(ruas[1]).comprimento).toBe(51)
    expect(geometriaRua(ruas[2]).comprimento).toBe(15.5)
  })
})

it('createView em Strasbourg: ruas sob street-root; some ao entrar na Boulangerie Roux e volta ao sair', () => {
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })
  const g = newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000 })
  const view = createView(canvas, strasbourgMapa, strasbourg)
  view.draw(g, 1 / 30)
  const scene = loads.scene!
  const street = scene.getObjectByName('street-root')!
  const grupo = scene.getObjectByName('ruas')!
  expect(grupo.parent).toBe(street)
  expect(grupo.children.map(o => o.userData.nome)).toEqual(['Rue Mercière', 'Rue du Vieux-Marché-aux-Poissons', 'Rue des Moulins'])
  const visivel = () => { let v = true; for (let o: THREE.Object3D | null = grupo; o; o = o.parent) v &&= o.visible; return v }
  expect(visivel()).toBe(true)
  g.state.player = { ...rouxInterior.portal.at }
  enterInterior(g, rouxInterior.id)
  view.draw(g, 1 / 30)
  expect(scene.children.some(o => o.name === `interior:${rouxInterior.id}`)).toBe(true)
  expect(street.visible).toBe(false)
  expect(visivel()).toBe(false)
  exitInterior(g)
  view.draw(g, 1 / 30)
  expect(visivel()).toBe(true)
})
