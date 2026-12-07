// Portabilidade do render (missão #613, t3): a cena monta sem Freiburg, Lena vem do loop
// genérico de NPCs e scene.ts não importa conteúdo de cidade. Sem navegador nem WebGL.
import { readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import type { MapData } from '../core/map.ts'
import { newGame } from '../core/game.ts'
import { createView } from './scene.ts'
import { npcsVisuais, poseAtividadeNpc } from './pacote.ts'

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
vi.mock('./modelo.ts', async () => {
  const three = await vi.importActual<typeof THREE>('three')
  return {
    ator: () => new Promise(() => {}),
    objeto: async () => null,
    marco: async () => { const g = new three.Group(); g.add(new three.Mesh()); return g },
    casaNaVaga: async () => null,
  }
})

afterEach(() => { vi.unstubAllGlobals(); loads.scene = null })

function stubDom() {
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })
  return { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
}

it('createView monta uma cidade sintética mínima: sem water, multidão, anchors.hug/lena nem lostItem', () => {
  const canvas = stubDom()
  const mapa = {
    ...strasbourgMapa,
    boxes: [], props: [], canais: [], interiores: [], ruas: [],
    water: undefined, branchOk: undefined, branchWrong: undefined, multidao: undefined,
    anchors: { start: { x: 0, z: 0 } },
  } as unknown as MapData
  const cidade = { ...strasbourg, npcs: [], spots: [], lostItem: undefined }
  const view = createView(canvas, mapa, cidade, [])
  view.resize()
  expect(view.moradores()).toEqual([])
  expect(view.multidao()).toBe(0)
  // sem anchors.hug a direção inicial cai no centro do mapa, sem erro
  expect(Number.isFinite(view.frente().x)).toBe(true)
  expect(Number.isFinite(view.frente().z)).toBe(true)
})

it('Lena aparece pelo loop genérico de NPCs em Freiburg e segue a posição da atividade', () => {
  const canvas = stubDom()
  const view = createView(canvas, freiburgMapa, freiburg, [])
  const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
  view.draw(g, 1 / 30)
  const ids = view.moradores().map(m => m.id)
  expect(ids).toContain('lena')
  // a posição desenhada acompanha a posição viva da atividade no núcleo (posAtividade), não um bloco especial
  g.state.posAtividade['lena'] = { x: 12, z: -7 }
  view.draw(g, 1 / 30)
  const lena = view.moradores().find(m => m.id === 'lena')!
  expect(lena.pos.x).toBeCloseTo(12)
  expect(lena.pos.z).toBeCloseTo(-7)
  // o elenco visual é o do pacote: Lena é NPC real em Freiburg; Strasbourg não a tem
  expect(npcsVisuais(freiburg, freiburgMapa).some(n => n.id === 'lena')).toBe(true)
  expect(npcsVisuais(strasbourg, strasbourgMapa).some(n => n.id === 'lena')).toBe(false)
})

it('poseAtividadeNpc dá os gestos da história de Lena (socorro/acenar/comemorar)', () => {
  const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
  g.state.boat = 'fugindo'
  g.state.boats = [{ id: 0, s: 0, pos: { x: 5, z: 5 }, dir: { x: 1, z: 0 }, moving: true, decoy: false }]
  expect(poseAtividadeNpc(g, 'lena')?.gestoParado).toBe('socorro')
  g.state.boat = 'devolvido'
  g.state.flags.push('reencontro')
  g.state.phase = 'explorar'
  // no reencontro ela já voltou ao ponto de início declarado pela atividade (Fischbrunnen)
  g.state.posAtividade['lena'] = { ...g.map.anchors.lena! }
  expect(poseAtividadeNpc(g, 'lena')?.gestoParado).toBe('acenar')
  g.state.phase = 'fim'
  expect(poseAtividadeNpc(g, 'lena')?.gestoParado).toBe('comemorar')
  // morador que não participa da atividade: rotina normal (null)
  expect(poseAtividadeNpc(g, 'hug')).toBeNull()
})

it('scene.ts não importa nenhum módulo de conteúdo específico de cidade', () => {
  const src = readFileSync(new URL('./scene.ts', import.meta.url), 'utf8')
  const imports = [...src.matchAll(/from\s+'(\.\.\/content\/[^']+)'/g)].map(m => m[1])
  // só o elenco compartilhado é permitido; nada de multidão/pacote por cidade
  for (const imp of imports) {
    expect(imp, `import de cidade em scene.ts: ${imp}`).not.toMatch(/content\/(multidao-|freiburg|cairo|strasbourg|kyoto|xian)/)
  }
  expect(src).not.toContain('MULTIDAO_POR_CIDADE')
})
