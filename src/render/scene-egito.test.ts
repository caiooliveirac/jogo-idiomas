// createView real com prédios do Cairo: despacho para render/egito.ts (nada de telhado de duas águas nem
// fachada europeia) e o modelo pintado (.glb) escondendo todo o greybox pelo `name`. Sem navegador nem WebGL.
import { afterEach, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import type { Box, MapData } from '../core/map.ts'
import { newGame } from '../core/game.ts'
import { createView } from './scene.ts'
import { multidaoDoMapa } from './pacote.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import { cairo } from '../content/cairo.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'

const loads = vi.hoisted(() => ({ scene: null as THREE.Scene | null, marcos: [] as string[] }))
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
    // o "modelo pintado" chega na hora: um grupo marcado
    marco: async (nome: string) => { loads.marcos.push(nome); const g = new three.Group(); g.name = `glb:${nome}`; g.add(new three.Mesh()); return g },
    casaNaVaga: async () => null,
  }
})

afterEach(() => { vi.unstubAllGlobals(); loads.scene = null; loads.marcos.length = 0 })

// longe da rua de Freiburg, para não mexer no resto do mapa
const casa: Box = { x: 400, z: 400, w: 8, d: 8, floors: 3, color: '#d8b98a', kind: 'cairo', entry: 'south', name: 'بيت · casa' }
const qalawun: Box = { x: 420, z: 400, w: 14, d: 12, h: 9, color: '#e6d3ae', kind: 'mesquita', entry: 'west', name: 'مجمع قلاوون · Qalawun', modelo: { nome: 'qalawun' } }
const sabil: Box = { x: 440, z: 400, w: 6, d: 5, h: 7, color: '#e6d3ae', kind: 'mesquita', entry: 'south', name: 'سبيل كتخدا · sabil-kuttab' }
const arco: Box = { x: 400, z: 380, w: 7, d: 1, h: 6.5, color: '#d8b98a', kind: 'arco', name: 'باب · porta' }

function montar(): THREE.Object3D {
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })
  const mapa: MapData = { ...freiburgMapa, boxes: [...freiburgMapa.boxes, casa, qalawun, sabil, arco] }
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  // Caixas sintéticas de teste ficam em (400, 400) longe de Freiburg: desativa fatiamento por ondas neste teste isolado.
  const view = createView(canvas, mapa, freiburg, [], { ondas: false })
  view.draw(newGame(freiburg, mapa, 'A1', { now: 1000 }), 1 / 30)
  return loads.scene!.getObjectByName('street-root')!
}

function grupoDe(rua: THREE.Object3D, b: Box): THREE.Object3D {
  // o grupo do prédio é o filho direto da rua cujas paredes ficam no centro da caixa
  const achado = rua.children.find(g => g.type === 'Group' && g.children.some(m => {
    const mesh = m as THREE.Mesh
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return false
    const c = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3())
    return Math.abs(c.x - b.x) < b.w / 2 && Math.abs(c.z - b.z) < b.d / 2
  }))
  expect(achado, b.name).toBeTruthy()
  return achado!
}

const extrusoes = (g: THREE.Object3D) => {
  const out: string[] = []
  g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry?.type === 'ExtrudeGeometry') out.push(m.name) })
  return out
}

it('casa, mesquita, sabil-kuttab e arco do Cairo vão para egito.ts: sem duas águas, sem fachada europeia', async () => {
  const rua = montar()
  await Promise.resolve()
  const g = grupoDe(rua, casa)
  expect(g.getObjectByName('casa-cairo')).toBeTruthy()
  // gableRoof é uma ExtrudeGeometry sem nome; facade.ts põe outra instanciada: nenhuma das duas aqui
  expect(extrusoes(g)).toEqual([])
  expect(g.children.filter(o => (o as THREE.InstancedMesh).isInstancedMesh).map(o => o.name)).toEqual(['casa-cairo'])
  const s = grupoDe(rua, sabil)
  expect(s.getObjectByName('sabil-kuttab')).toBeTruthy()
  expect(s.getObjectByName('minarete')).toBeUndefined()
  expect(extrusoes(s)).toEqual([])
  // o arco só tem a extrusão do arco pontudo
  const a = grupoDe(rua, arco)
  expect(extrusoes(a)).toEqual(['arco-pontudo'])
})

it('modelo pintado acoplado pelo name esconde todo o greybox egípcio (instâncias e minarete inclusos)', async () => {
  const rua = montar()
  for (let i = 0; i < 5; i++) await Promise.resolve()
  expect(loads.marcos).toContain('qalawun')
  const q = grupoDe(rua, qalawun)
  const visiveis: string[] = []
  q.traverse(o => { if (o !== q && !(o as THREE.Group).isGroup && o.visible) visiveis.push(o.name || o.type) })
  expect(visiveis).toEqual([])
  expect(rua.getObjectByName('glb:qalawun')).toBeTruthy()
  // os outros prédios do Cairo continuam desenhados
  expect(grupoDe(rua, casa).getObjectByName('casa-cairo')!.visible).toBe(true)
})

it('multidão vem do pacote da cidade (map.multidao); o render não registra cidade nenhuma', () => {
  // Cairo declara a sua multidão no mapa (t2): o repasse lê a declaração, sem registro por cidade.
  expect(cairoMapa.multidao).toBe(multidaoCairo)
  expect(multidaoDoMapa(cairoMapa, cairo)).toBe(multidaoCairo)
  // cidade sintética sem multidão declarada: fica de fora, sem erro
  const synthetic = { ...cairoMapa, multidao: undefined }
  expect(multidaoDoMapa(synthetic, { ...cairo, id: 'cidade-sintetica' })).toBeUndefined()
})
