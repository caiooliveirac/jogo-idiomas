// Provas sem navegador do ciclo de pré-carregamento de cena, progresso real, cache quente/frio,
// propagação/recuperação de falhas de rede, reuso de WebGLRenderer e descarte completo (CPU + GPU + cache).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { MapData } from '../core/map.ts'
import type { CityContent } from '../core/types.ts'
import { newGame } from '../core/game.ts'
import { elenco } from '../content/elenco.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { multidaoFreiburg } from '../content/multidao-freiburg.ts'
import { ESTACOES_VISUAIS } from '../content/estacoes.ts'
import {
  ator,
  carregar,
  carregarCritico,
  descartarModelosExceto,
  emCache,
  estatisticasCache,
  estatisticasReducaoTexturas,
  evictarModelos,
  limparCacheModelos,
  usarPreparoGpu,
  usarRecorte,
} from './modelo.ts'
import { definirIndicePerfisTeste, definirPerfilAssetsTeste } from './perfis-bridge.ts'
import { limparCacheTexturas, montarAmbiente, texturaEmCache, urlChao } from './ambiente.ts'
import { montarHorizonte } from './horizonte.ts'
import { cenaMultidao } from './multidao.ts'
import {
  criarRenderer,
  createView,
  MODELOS_COMPARTILHADOS,
  modelosCriticosDaCidade,
  type SceneLoadProgress,
} from './scene.ts'
import { novaAcao } from '../core/acao.ts'

interface Deferred<T> {
  promise: Promise<T>
  resolve: (v: T) => void
  reject: (err: unknown) => void
}

function deferred<T>(): Deferred<T> {
  let resolve!: (v: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

/** Cria um GLTF sintético com geometria, material, textura e (opcionalmente) esqueleto + clipes de animação. */
function criarGltfSintetico(
  nome: string,
  opcoes: { animado?: boolean; clipe?: string; clipes?: string[]; comPes?: boolean; tamanhoTex?: number } = {},
) {
  const scene = new THREE.Group()
  scene.name = `gltf:${nome}`
  const geo = new THREE.BoxGeometry(1, 1.7, 1)
  const tam = opcoes.tamanhoTex ?? 512
  const tex = new THREE.Texture({ width: tam, height: tam } as unknown as HTMLImageElement)
  tex.name = `tex:${nome}`
  const mat = new THREE.MeshStandardMaterial({ map: tex, color: '#cccccc' })
  const animations: THREE.AnimationClip[] = []
  let mesh: THREE.Mesh
  if (opcoes.animado) {
    const nVerts = geo.attributes.position.count
    const skinIndices = new Uint16Array(nVerts * 4)
    const skinWeights = new Float32Array(nVerts * 4)
    for (let i = 0; i < nVerts; i++) skinWeights[i * 4] = 1
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4))
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4))
    const skMesh = new THREE.SkinnedMesh(geo, mat)
    const hips = new THREE.Bone(); hips.name = 'mixamorigHips'; hips.position.set(0, 0.9, 0)
    const spine = new THREE.Bone(); spine.name = 'mixamorigSpine'; spine.position.set(0, 0.3, 0)
    const head = new THREE.Bone(); head.name = 'mixamorigHead'; head.position.set(0, 0.4, 0)
    hips.add(spine); spine.add(head)
    const ossos: THREE.Bone[] = [hips, spine, head]
    if (opcoes.comPes) {
      const peE = new THREE.Bone(); peE.name = 'mixamorigLeftToeBase'; peE.position.set(-0.15, -0.9, 0.1)
      const peD = new THREE.Bone(); peD.name = 'mixamorigRightToeBase'; peD.position.set(0.15, -0.9, -0.1)
      hips.add(peE, peD)
      ossos.push(peE, peD)
    }
    const skeleton = new THREE.Skeleton(ossos)
    skMesh.add(hips)
    skMesh.bind(skeleton)
    mesh = skMesh
    const nomesClipes = opcoes.clipes ?? [opcoes.clipe ?? 'Idle']
    for (const cNome of nomesClipes) {
      const tracks: THREE.KeyframeTrack[] = [
        new THREE.QuaternionKeyframeTrack(
          'mixamorigHips.quaternion',
          [0, 0.5, 1],
          [0, 0, 0, 1, 0, 0.05, 0, 0.998, 0, 0, 0, 1],
        ),
      ]
      if (opcoes.comPes && /walk|run|skip|strut/i.test(cNome)) {
        tracks.push(
          new THREE.VectorKeyframeTrack('mixamorigLeftToeBase.position', [0, 0.5, 1], [-0.15, -0.9, 0.3, -0.15, -0.88, -0.3, -0.15, -0.9, 0.3]),
          new THREE.VectorKeyframeTrack('mixamorigRightToeBase.position', [0, 0.5, 1], [0.15, -0.88, -0.3, 0.15, -0.9, 0.3, 0.15, -0.88, -0.3]),
        )
      }
      animations.push(new THREE.AnimationClip(cNome, 1, tracks))
    }
  } else {
    mesh = new THREE.Mesh(geo, mat)
  }
  mesh.name = `mesh:${nome}`
  scene.add(mesh)
  const gltf = { scene, scenes: [scene], animations } as unknown as GLTF
  return { gltf, geo, mat, tex }
}

const mocks = vi.hoisted(() => ({
  skeletonClones: 0,
  gltfHandler: null as null | ((url: string) => Promise<GLTF>),
  gltfCalls: [] as string[],
  texHandler: null as null | ((url: string, onLoad?: (t: THREE.Texture) => void, onError?: (e: unknown) => void) => THREE.Texture),
  texCalls: [] as string[],
  composers: [] as { dispose: ReturnType<typeof vi.fn>; passes: unknown[]; render: ReturnType<typeof vi.fn> }[],
  pmrems: [] as { dispose: ReturnType<typeof vi.fn>; targets: { texture: THREE.Texture; dispose: ReturnType<typeof vi.fn> }[] }[],
  n8aos: [] as Record<string, { dispose: ReturnType<typeof vi.fn> }>[],
  blooms: [] as { dispose: ReturnType<typeof vi.fn>; strength: number }[],
  outputs: [] as { dispose: ReturnType<typeof vi.fn> }[],
  smaas: [] as { dispose: ReturnType<typeof vi.fn> }[],
  renderers: [] as {
    dispose: ReturnType<typeof vi.fn>
    render: ReturnType<typeof vi.fn>
    initTexture: ReturnType<typeof vi.fn>
    compileAsync: ReturnType<typeof vi.fn>
    renderLists: { dispose: ReturnType<typeof vi.fn> }
    info: { autoReset: boolean; memory: { geometries: number; textures: number }; programs: unknown[]; render: { calls: number; triangles: number }; reset: ReturnType<typeof vi.fn> }
  }[],
}))

vi.mock('three', async importOriginal => {
  const three = await importOriginal<typeof THREE>()
  return {
    ...three,
    TextureLoader: class {
      load(url: string, onLoad?: (t: THREE.Texture) => void, _onProgress?: unknown, onError?: (e: unknown) => void) {
        mocks.texCalls.push(url)
        if (mocks.texHandler) return mocks.texHandler(url, onLoad, onError)
        const t = new three.Texture()
        onLoad?.(t)
        return t
      }
    },
    PMREMGenerator: class {
      targets: { texture: THREE.Texture; dispose: ReturnType<typeof vi.fn> }[] = []
      dispose = vi.fn()
      constructor() { mocks.pmrems.push(this) }
      fromScene() {
        const target = { texture: new three.Texture(), dispose: vi.fn() }
        this.targets.push(target)
        return target
      }
    },
    WebGLRenderer: class {
      shadowMap = { enabled: false, type: 0 }
      toneMapping = 0
      toneMappingExposure = 1
      capabilities = { getMaxAnisotropy: () => 8 }
      info = { autoReset: true, memory: { geometries: 12, textures: 7 }, programs: [{}, {}], render: { calls: 4, triangles: 200 }, reset: vi.fn() }
      renderLists = { dispose: vi.fn() }
      setPixelRatio = vi.fn()
      getPixelRatio = () => 1
      setSize = vi.fn()
      render = vi.fn((scene: THREE.Scene) => { scene.updateMatrixWorld(true) })
      initTexture = vi.fn()
      compileAsync = vi.fn(async () => {})
      dispose = vi.fn()
      constructor() { mocks.renderers.push(this) }
    },
  }
})

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
  GLTFLoader: class {
    setMeshoptDecoder() {}
    loadAsync(url: string) {
      mocks.gltfCalls.push(url)
      if (!mocks.gltfHandler) return Promise.reject(new Error(`sem mock para ${url}`))
      return mocks.gltfHandler(url)
    }
  },
}))

vi.mock('three/examples/jsm/postprocessing/EffectComposer.js', () => ({
  EffectComposer: class {
    passes: unknown[] = []
    readBuffer = { width: 1280, height: 720 }
    dispose = vi.fn()
    render = vi.fn()
    constructor() { mocks.composers.push(this) }
    addPass(p: unknown) { this.passes.push(p) }
    setPixelRatio() {}
    setSize() {}
  },
}))
vi.mock('three/examples/jsm/postprocessing/OutputPass.js', () => ({
  OutputPass: class { dispose = vi.fn(); constructor() { mocks.outputs.push(this) } },
}))
vi.mock('three/examples/jsm/postprocessing/SMAAPass.js', () => ({
  SMAAPass: class { dispose = vi.fn(); constructor() { mocks.smaas.push(this) } },
}))
vi.mock('three/examples/jsm/postprocessing/UnrealBloomPass.js', () => ({
  UnrealBloomPass: class { strength = 0; dispose = vi.fn(); constructor() { mocks.blooms.push(this) } },
}))
vi.mock('n8ao', () => ({
  N8AOPass: class {
    configuration: Record<string, unknown> = {}
    beautyRenderTarget = { dispose: vi.fn(), depthTexture: { dispose: vi.fn() } }
    writeTargetInternal = { dispose: vi.fn() }
    readTargetInternal = { dispose: vi.fn() }
    outputTargetInternal = { dispose: vi.fn() }
    accumulationRenderTarget = { dispose: vi.fn() }
    copyQuad = { dispose: vi.fn() }
    bluenoise = { dispose: vi.fn() }
    constructor() { mocks.n8aos.push(this as unknown as Record<string, { dispose: ReturnType<typeof vi.fn>; depthTexture?: { dispose: ReturnType<typeof vi.fn> } }>) }
    setQualityMode() {}
  },
}))

vi.mock('./clipe.ts', () => ({
  retargetar: (clip: THREE.AnimationClip) => clip.clone(),
}))
vi.mock('three/examples/jsm/utils/SkeletonUtils.js', async importOriginal => {
  const mod = await importOriginal<typeof import('three/examples/jsm/utils/SkeletonUtils.js')>()
  return {
    ...mod,
    clone: (source: THREE.Object3D) => {
      mocks.skeletonClones++
      return mod.clone(source)
    },
  }
})
vi.mock('./bicicleta.ts', async importOriginal => {
  const mod = await importOriginal<typeof import('./bicicleta.ts')>()
  return { ...mod, medidas: () => ({ perna: 0.82, braco: 0.55 }), ciclista: () => ({ posar() {} }) }
})

function criarCanvasFake() {
  const listeners = new Map<string, Set<EventListener>>()
  const canvas = {
    clientWidth: 1280,
    clientHeight: 720,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
    addEventListener: vi.fn((type: string, fn: EventListener) => {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type)!.add(fn)
    }),
    removeEventListener: vi.fn((type: string, fn: EventListener) => {
      listeners.get(type)?.delete(fn)
    }),
  }
  return { canvas: canvas as unknown as HTMLCanvasElement, listeners }
}

function stubBrowserGlobals() {
  const ctx = new Proxy({}, {
    get: (_t, prop) => {
      if (prop === 'createRadialGradient' || prop === 'createLinearGradient') return () => ({ addColorStop() {} })
      return () => {}
    },
  })
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720 })
}

/** Mapa compacto com todos os tipos de assets críticos (chão, mosaico, água, marco, casario, enfeite, fonte, estação, NPC). */
function cidadeTesteA(): { map: MapData; city: CityContent } {
  const map: MapData = {
    estilo: 'europa',
    bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 },
    ground: '#c7b89e',
    ambiente: { ceu: { fundoDia: '#c6d8da', fundoNoite: '#1a2848' }, chao: 'chao_freiburg.jpg' },
    boxes: [
      { x: 0, z: -14, w: 10, d: 8, h: 12, color: '#b0563f', name: 'Münster', modelo: { nome: 'muenster' } },
      { x: -12, z: 0, w: 6, d: 6, floors: 2, color: '#e6d3b3', kind: 'casa', frente: '+x' },
    ],
    kitCasas: ['casa1'],
    enfeites: [{ nome: 'bonde', at: { x: 8, z: 4 }, tamanho: 3 }],
    props: [{ x: 4, z: 0, kind: 'fonte', r: 1, modelo: { nome: 'fischbrunnen' } }],
    mosaicos: [{ at: { x: 2, z: 2 }, tipo: 'pao' }],
    water: [{ x: -5, z: 8 }, { x: 5, z: 8 }],
    branchOk: [],
    branchWrong: [],
    anchors: { start: { x: 0, z: 6 }, hug: { x: 0, z: -4 }, lena: { x: 2, z: 6 }, lenaWait: { x: 2, z: 6 }, decoys: [], clumps: [] },
    labels: [],
    stations: [{ id: 'kyoto', at: { x: 12, z: 12 }, label: '京都駅' }],
  }
  const city: CityContent = {
    ...freiburg,
    id: 'cidade-a',
    lostItem: undefined,
    npcs: [{ id: 'hug', who: 'hug', at: { x: 0, z: -4 }, color: '#b5702f', modelo: 'frau_hug' }],
  }
  return { map, city }
}

/** Segunda cidade com modelos e texturas exclusivos diferentes da Cidade A (mantendo apenas o herói em comum). */
function cidadeTesteB(): { map: MapData; city: CityContent } {
  const map: MapData = {
    estilo: 'egito',
    bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 },
    ground: '#d8b98a',
    ambiente: { ceu: { fundoDia: '#dfd3bc', fundoNoite: '#18213a' }, chao: 'chao_cairo.jpg' },
    boxes: [
      { x: 0, z: -14, w: 12, d: 10, h: 10, color: '#e6d3ae', kind: 'mesquita', name: 'Qalawun', modelo: { nome: 'qalawun' } },
    ],
    props: [],
    water: [],
    branchOk: [],
    branchWrong: [],
    anchors: { start: { x: 0, z: 6 }, hug: { x: 0, z: -4 }, lena: { x: 2, z: 6 }, lenaWait: { x: 2, z: 6 }, decoys: [], clumps: [] },
    labels: [],
    stations: [{ id: 'cairo', at: { x: 10, z: 10 }, label: 'محطة مصر' }],
  }
  const city: CityContent = {
    ...freiburg,
    id: 'cidade-b',
    lostItem: undefined,
    npcs: [{ id: 'haruto', who: 'haruto', at: { x: 2, z: -4 }, color: '#4c5a4a', modelo: 'fig_trabalhador' }],
  }
  return { map, city }
}

function nomeDoUrl(url: string): string {
  return url.replace(/^.*modelos\//, '').replace(/\.glb$/, '')
}

beforeEach(() => {
  definirIndicePerfisTeste(null)
  definirPerfilAssetsTeste(null)
  limparCacheModelos()
  limparCacheTexturas()
  usarPreparoGpu(null)
  usarRecorte(false)
  mocks.skeletonClones = 0
  mocks.gltfHandler = null
  mocks.gltfCalls.length = 0
  mocks.texHandler = null
  mocks.texCalls.length = 0
  mocks.composers.length = 0
  mocks.pmrems.length = 0
  mocks.n8aos.length = 0
  mocks.blooms.length = 0
  mocks.outputs.length = 0
  mocks.smaas.length = 0
  mocks.renderers.length = 0
  stubBrowserGlobals()
})

afterEach(() => {
  definirIndicePerfisTeste(null)
  definirPerfilAssetsTeste(null)
  limparCacheModelos()
  limparCacheTexturas()
  usarPreparoGpu(null)
  usarRecorte(false)
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('pré-carregamento de cena, progresso real, cache quente/frio e falha de rede', () => {
  it('view.ready só resolve após texturas (decode), marcos, estação, casario, personagens/animações e compileAsync concluírem, com progresso monotônico até 1', async () => {
    const estKyoto = ESTACOES_VISUAIS.kyoto
    const modeloEstAntes = estKyoto.modelo
    estKyoto.modelo = 'kyoto-estacao'

    const pendentesGltf = new Map<string, Deferred<GLTF>>()
    const pendentesTex = new Map<string, { onLoad?: (t: THREE.Texture) => void; tex: THREE.Texture; decode: Deferred<void> }>()
    const decodeCalls: string[] = []

    mocks.gltfHandler = (url: string) => {
      const nome = nomeDoUrl(url)
      const d = deferred<GLTF>()
      pendentesGltf.set(nome, d)
      return d.promise
    }
    mocks.texHandler = (url: string, onLoad?: (t: THREE.Texture) => void) => {
      const dec = deferred<void>()
      const tex = new THREE.Texture({
        width: 512,
        height: 512,
        decode: () => { decodeCalls.push(url); return dec.promise },
      } as unknown as HTMLImageElement)
      pendentesTex.set(url, { onLoad, tex, decode: dec })
      return tex
    }

    try {
      const { map, city } = cidadeTesteA()
      const { canvas } = criarCanvasFake()
      const renderer = new THREE.WebGLRenderer({ canvas })
      const compileGate = deferred<void>()
      let cenaCompilada: THREE.Scene | null = null
      vi.mocked(renderer.compileAsync).mockImplementation((s: THREE.Object3D) => {
        cenaCompilada = s as THREE.Scene
        return compileGate.promise as unknown as Promise<THREE.Object3D>
      })

      const eventos: SceneLoadProgress[] = []
      const view = createView(canvas, map, city, [], { renderer, onProgress: p => eventos.push({ ...p }) })

      const drenar = async (n = 16) => { for (let i = 0; i < n; i++) await Promise.resolve() }
      let resolveu = false
      void view.ready.then(() => { resolveu = true })
      await drenar(4)
      expect(resolveu).toBe(false)
      expect(eventos[0]).toMatchObject({ stage: 'mapa', warm: false })

      // 1) Dispara onLoad das texturas, mas ainda sem decodificar: ready NÃO pode resolver.
      for (const [, entry] of pendentesTex) entry.onLoad?.(entry.tex)
      await drenar(4)
      expect(decodeCalls.length).toBeGreaterThanOrEqual(4) // chão + mosaico + 2 normal maps da água
      expect(resolveu).toBe(false)

      // Conclui decodificação das texturas: ainda faltam geometria e personagens.
      for (const [, entry] of pendentesTex) entry.decode.resolve()
      await drenar(4)
      expect(resolveu).toBe(false)

      // 2) Resolve marcos, enfeite, fonte e estação (ainda faltam casario e personagens).
      for (const nome of ['muenster', 'bonde', 'fischbrunnen', 'kyoto-estacao']) {
        expect(pendentesGltf.has(nome), `modelo pendente: ${nome}`).toBe(true)
        pendentesGltf.get(nome)!.resolve(criarGltfSintetico(nome).gltf)
      }
      await drenar(4)
      expect(resolveu).toBe(false)

      // 3) Resolve casario: ainda faltam herói, NPC e pacotes de animação.
      expect(pendentesGltf.has('casa1')).toBe(true)
      pendentesGltf.get('casa1')!.resolve(criarGltfSintetico('casa1').gltf)
      await drenar(4)
      expect(resolveu).toBe(false)

      // 4) Resolve herói, Frau Hug e pacotes de animação (e brezel da mão da Hug).
      const animModels = [elenco.heroi.modelo, ...elenco.heroi.clipes, 'frau_hug', 'anim/hug']
      for (const nome of animModels) {
        expect(pendentesGltf.has(nome), `ator/clipe pendente: ${nome}`).toBe(true)
        pendentesGltf.get(nome)!.resolve(criarGltfSintetico(nome, { animado: true, clipe: 'Idle' }).gltf)
      }
      // `hug_brezel` é requisitado depois de `frau_hug` resolver dentro de `ator()`
      await drenar(8)
      expect(pendentesGltf.has('hug_brezel')).toBe(true)
      pendentesGltf.get('hug_brezel')!.resolve(criarGltfSintetico('hug_brezel').gltf)
      await drenar(16)
      // compileAsync ainda pendente: ready NÃO pode ter resolvido ainda!
      expect(resolveu).toBe(false)
      expect(renderer.initTexture).toHaveBeenCalled()
      expect(renderer.compileAsync).toHaveBeenCalledTimes(1)

      // 5) Libera compileAsync: agora ready resolve com tudo pronto!
      compileGate.resolve()
      const info = await view.ready
      expect(resolveu).toBe(true)
      expect(info.cityId).toBe('cidade-a')
      expect(info.warm).toBe(false)
      expect(info.loaded).toBe(info.total)
      expect(info.modelos).toEqual(expect.arrayContaining(['muenster', 'casa1', 'bonde', 'fischbrunnen', 'kyoto-estacao', elenco.heroi.modelo, 'frau_hug']))

      // Verifica que todos os modelos críticos estão acoplados e seus greyboxes ocultados ANTES de revelar a cena.
      expect(cenaCompilada).toBeTruthy()
      const street = cenaCompilada!.getObjectByName('street-root')!
      expect(street.getObjectByName('gltf:muenster')).toBeTruthy()
      expect(street.getObjectByName('gltf:casa1')).toBeTruthy()
      expect(street.getObjectByName('gltf:bonde')).toBeTruthy()
      expect(street.getObjectByName('gltf:fischbrunnen')).toBeTruthy()
      expect(street.getObjectByName('estacao-modelo:kyoto')).toBeTruthy()
      const estGrupo = street.getObjectByName('estacao:kyoto')!
      expect(estGrupo.getObjectByName('estacao-casca')!.visible).toBe(false)
      expect(estGrupo.getObjectByName('estacao-kit')!.visible).toBe(true)
      expect(cenaCompilada!.getObjectByName('gltf:heroi_ele')).toBeTruthy()
      expect(street.getObjectByName('gltf:frau_hug')).toBeTruthy()

      // Progresso monotônico de 0 até 1 e estágio final 'pronto'.
      for (let i = 1; i < eventos.length; i++) {
        expect(eventos[i].ratio).toBeGreaterThanOrEqual(eventos[i - 1].ratio)
        expect(eventos[i].loaded).toBeGreaterThanOrEqual(eventos[i - 1].loaded)
      }
      expect(eventos.at(-1)).toMatchObject({ ratio: 1, stage: 'pronto', warm: false })
      expect(eventos.some(e => e.stage === 'texturas')).toBe(true)
      expect(eventos.some(e => e.stage === 'geometria')).toBe(true)
      expect(eventos.some(e => e.stage === 'personagens')).toBe(true)
      expect(eventos.some(e => e.stage === 'gpu')).toBe(true)

      // 1º quadro jogável antes de revelar a cena + métricas de memória.
      const g = newGame(city, map, 'A1', { now: 1000 })
      const rendersAntes = mocks.composers.at(-1)!.render.mock.calls.length + vi.mocked(renderer.render).mock.calls.length
      view.prepararPrimeiroQuadro(g)
      const rendersDepois = mocks.composers.at(-1)!.render.mock.calls.length + vi.mocked(renderer.render).mock.calls.length
      expect(rendersDepois).toBe(rendersAntes + 1)

      const mem = view.metricasMemoria()
      expect(mem).toEqual({ geometries: 12, textures: 7, programs: 2, cacheModelos: estatisticasCache().total })

      view.dispose()
    } finally {
      estKyoto.modelo = modeloEstAntes
    }
  })

  it('carregamento quente (cache populado) resolve imediatamente sem setTimeout artificial e reporta warm === true', async () => {
    mocks.gltfHandler = async url => {
      const nome = nomeDoUrl(url)
      return criarGltfSintetico(nome, { animado: !['muenster', 'casa1', 'bonde', 'fischbrunnen', 'hug_brezel'].includes(nome) }).gltf
    }
    mocks.texHandler = (_url, onLoad) => {
      const tex = new THREE.Texture()
      onLoad?.(tex)
      return tex
    }

    const { map, city } = cidadeTesteA()
    const { canvas } = criarCanvasFake()
    const renderer = new THREE.WebGLRenderer({ canvas })

    // 1ª carga (fria): popula cache de modelos e texturas.
    const view1 = createView(canvas, map, city, [], { renderer })
    const info1 = await view1.ready
    expect(info1.warm).toBe(false)
    expect(emCache('muenster')).toBe(true)
    expect(texturaEmCache(urlChao(map.ambiente?.chao))).toBe(true)

    // Mantém os assets da cidade A para simular recarga quente (mesma cidade em cache).
    const texManter = new Set<string>([
      urlChao(map.ambiente?.chao),
      `${import.meta.env.BASE_URL}texturas/mosaico_pao.jpg`,
    ])
    view1.dispose(modelosCriticosDaCidade(map, city), texManter)

    // 2ª carga (quente) sob fake timers: ZERO setTimeout e ZERO pedidos de rede!
    vi.useFakeTimers()
    const gltfAntes = mocks.gltfCalls.length
    const texAntes = mocks.texCalls.length
    const eventos: SceneLoadProgress[] = []
    const view2 = createView(canvas, map, city, [], { renderer, onProgress: p => eventos.push({ ...p }) })
    const info2 = await view2.ready

    expect(info2.warm).toBe(true)
    expect(mocks.gltfCalls.length).toBe(gltfAntes)
    expect(mocks.texCalls.length).toBe(texAntes)
    expect(eventos.every(e => e.warm === true)).toBe(true)
    expect(eventos.at(-1)).toMatchObject({ ratio: 1, stage: 'pronto', warm: true })
    expect(vi.getTimerCount()).toBe(0)
    view2.dispose()
  })

  it('falha de rede em modelo crítico rejeita view.ready, remove entrada falha do cache e permite retry bem-sucedido', async () => {
    let falharMarco = true
    mocks.gltfHandler = async url => {
      const nome = nomeDoUrl(url)
      if (nome === 'muenster' && falharMarco) throw new Error('503 indisponível')
      return criarGltfSintetico(nome, { animado: !['muenster', 'casa1', 'bonde', 'fischbrunnen', 'hug_brezel'].includes(nome) }).gltf
    }
    mocks.texHandler = (_url, onLoad) => {
      const tex = new THREE.Texture()
      onLoad?.(tex)
      return tex
    }

    const { map, city } = cidadeTesteA()
    const { canvas } = criarCanvasFake()
    const renderer = new THREE.WebGLRenderer({ canvas })

    const view1 = createView(canvas, map, city, [], { renderer })
    await expect(view1.ready).rejects.toThrow(/muenster|503/)
    expect(emCache('muenster')).toBe(false)
    expect(estatisticasCache().nomes).not.toContain('muenster')
    view1.dispose()

    // Retry após restabelecer a rede: `muenster` é pedido de novo e a cena conclui limpa.
    falharMarco = false
    const view2 = createView(canvas, map, city, [], { renderer })
    const info = await view2.ready
    expect(info.cityId).toBe('cidade-a')
    expect(emCache('muenster')).toBe(true)
    view2.dispose()
  })

  it('falha de rede na textura do chão rejeita view.ready e recupera no retry', async () => {
    let falharChao = true
    mocks.gltfHandler = async url => criarGltfSintetico(nomeDoUrl(url), { animado: true }).gltf
    mocks.texHandler = (url, onLoad, onError) => {
      const tex = new THREE.Texture()
      if (url.includes('chao_cairo.jpg') && falharChao) {
        queueMicrotask(() => onError?.(new Error('offline')))
      } else {
        queueMicrotask(() => onLoad?.(tex))
      }
      return tex
    }

    const { map, city } = cidadeTesteB()
    const { canvas } = criarCanvasFake()
    const renderer = new THREE.WebGLRenderer({ canvas })

    const view1 = createView(canvas, map, city, [], { renderer })
    await expect(view1.ready).rejects.toThrow(/chao_cairo\.jpg|offline/)
    expect(texturaEmCache(urlChao('chao_cairo.jpg'))).toBe(false)
    view1.dispose()

    falharChao = false
    const view2 = createView(canvas, map, city, [], { renderer })
    await expect(view2.ready).resolves.toMatchObject({ cityId: 'cidade-b' })
    expect(texturaEmCache(urlChao('chao_cairo.jpg'))).toBe(true)
    view2.dispose()
  })

  it('AbortSignal cancela carregamento crítico em curso sem vazar acoplamentos tardios', async () => {
    const pendentes = new Map<string, Deferred<GLTF>>()
    mocks.gltfHandler = url => {
      const d = deferred<GLTF>()
      pendentes.set(nomeDoUrl(url), d)
      return d.promise
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }

    const { map, city } = cidadeTesteB()
    const { canvas } = criarCanvasFake()
    const ctrl = new AbortController()
    const view = createView(canvas, map, city, [], { signal: ctrl.signal })

    ctrl.abort('usuário voltou')
    await expect(view.ready).rejects.toMatchObject({ name: 'AbortError' })
    view.dispose()
  })

  it('carregar() suave retorna null sem envenenar o cache, enquanto carregarCritico() propaga falha', async () => {
    let tentar = 0
    mocks.gltfHandler = async url => {
      tentar++
      if (tentar <= 2) throw new Error('falha temporária')
      return criarGltfSintetico(nomeDoUrl(url)).gltf
    }
    await expect(carregar('teste_retry')).resolves.toBeNull()
    expect(emCache('teste_retry')).toBe(false)
    await expect(carregarCritico('teste_retry')).rejects.toThrow(/teste_retry/)
    expect(emCache('teste_retry')).toBe(false)
    await expect(carregarCritico('teste_retry')).resolves.toBeTruthy()
    expect(emCache('teste_retry')).toBe(true)
  })

  it('Freiburg com Lena aguarda o modelo e pacotes de animação da Lena antes de resolver view.ready', async () => {
    const pendentes = new Map<string, Deferred<GLTF>>()
    mocks.gltfHandler = url => {
      const d = deferred<GLTF>()
      pendentes.set(nomeDoUrl(url), d)
      return d.promise
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }

    const { map, city } = cidadeTesteB()
    const freiburgCurta: CityContent = { ...city, id: 'freiburg', lostItem: freiburg.lostItem, npcs: [] }
    const mapaComAgua: MapData = { ...map, water: [{ x: 0, z: 0 }, { x: 4, z: 0 }] }
    const { canvas } = criarCanvasFake()
    const view = createView(canvas, mapaComAgua, freiburgCurta)

    let pronto = false
    void view.ready.then(() => { pronto = true })
    // Resolve tudo exceto Lena
    for (const [nome, d] of pendentes) {
      if (nome === elenco.lena.modelo || elenco.lena.clipes.includes(nome)) continue
      d.resolve(criarGltfSintetico(nome, { animado: nome !== 'qalawun' }).gltf)
    }
    for (let i = 0; i < 8; i++) await Promise.resolve()
    expect(pronto).toBe(false)

    // Agora resolve Lena e seus clipes
    for (const nome of [elenco.lena.modelo, ...elenco.lena.clipes]) {
      expect(pendentes.has(nome), `faltou ${nome}`).toBe(true)
      pendentes.get(nome)!.resolve(criarGltfSintetico(nome, { animado: true }).gltf)
    }
    const info = await view.ready
    expect(pronto).toBe(true)
    expect(info.modelos).toEqual(expect.arrayContaining([elenco.lena.modelo, ...elenco.lena.clipes]))
    view.dispose()
  })

  it('modo aguardarCriticos: false tolera falha de rede com fallback suave sem rejeitar view.ready', async () => {
    mocks.gltfHandler = async url => {
      if (nomeDoUrl(url) === 'qalawun') throw new Error('404')
      return criarGltfSintetico(nomeDoUrl(url), { animado: true }).gltf
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const { map, city } = cidadeTesteB()
      const { canvas } = criarCanvasFake()
      const view = createView(canvas, map, city, [], { aguardarCriticos: false })
      await expect(view.ready).resolves.toMatchObject({ cityId: 'cidade-b' })
      view.dispose()
    } finally {
      warnSpy.mockRestore()
    }
  })

  it('modelosCriticosDaCidade lista assets críticos de todas as 5 cidades sem misturar exclusivos', async () => {
    const { world } = await import('../content/world.ts')
    for (const [id, c] of Object.entries(world.cities)) {
      const m = modelosCriticosDaCidade(c.map, c.content)
      expect(m.has(elenco.heroi.modelo), id).toBe(true)
      for (const clipe of elenco.heroi.clipes) expect(m.has(clipe), `${id}:${clipe}`).toBe(true)
    }
    const fr = modelosCriticosDaCidade(world.cities.freiburg.map, world.cities.freiburg.content)
    const ca = modelosCriticosDaCidade(world.cities.cairo.map, world.cities.cairo.content)
    expect(fr.has('frau_hug')).toBe(true)
    expect(fr.has(elenco.lena.modelo)).toBe(true)
    expect(ca.has('frau_hug')).toBe(false)
    expect(ca.has(elenco.lena.modelo)).toBe(false)
  })
})

describe('descarte completo (CPU + GPU + cache), reuso de WebGLRenderer e evicção entre cidades', () => {
  it('view.dispose() libera ambiente, horizonte, estações e cena preservando WebGLRenderer compartilhado; sem injeção, descarta o renderer', async () => {
    mocks.gltfHandler = async url => {
      const nome = nomeDoUrl(url)
      return criarGltfSintetico(nome, { animado: !['muenster', 'casa1', 'bonde', 'fischbrunnen', 'hug_brezel'].includes(nome) }).gltf
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }

    const { map, city } = cidadeTesteA()
    const { canvas, listeners } = criarCanvasFake()
    const rendererCompartilhado = new THREE.WebGLRenderer({ canvas })
    const view = createView(canvas, map, city, [], { renderer: rendererCompartilhado })
    await view.ready
    expect(listeners.get('webglcontextlost')?.size).toBe(1)

    const composer = mocks.composers.at(-1)!
    const pmrem = mocks.pmrems.at(-1)!
    const ao = mocks.n8aos.at(-1)!
    const bloom = mocks.blooms.at(-1)!
    const output = mocks.outputs.at(-1)!
    const smaa = mocks.smaas.at(-1)!

    view.dispose()

    // Todos os passes, composer, PMREM, N8AO e ouvinte webglcontextlost foram liberados.
    expect(composer.dispose).toHaveBeenCalledTimes(1)
    expect(ao.beautyRenderTarget.dispose).toHaveBeenCalledTimes(1)
    expect((ao.beautyRenderTarget as unknown as { depthTexture: { dispose: ReturnType<typeof vi.fn> } }).depthTexture.dispose).toHaveBeenCalledTimes(1)
    expect(ao.writeTargetInternal.dispose).toHaveBeenCalledTimes(1)
    expect(ao.readTargetInternal.dispose).toHaveBeenCalledTimes(1)
    expect(ao.outputTargetInternal.dispose).toHaveBeenCalledTimes(1)
    expect(ao.accumulationRenderTarget.dispose).toHaveBeenCalledTimes(1)
    expect(ao.copyQuad.dispose).toHaveBeenCalledTimes(1)
    expect(ao.bluenoise.dispose).toHaveBeenCalledTimes(1)
    expect(bloom.dispose).toHaveBeenCalledTimes(1)
    expect(output.dispose).toHaveBeenCalledTimes(1)
    expect(smaa.dispose).toHaveBeenCalledTimes(1)
    expect(pmrem.dispose).toHaveBeenCalledTimes(1)
    expect(pmrem.targets[0].dispose).toHaveBeenCalledTimes(1)
    expect(listeners.get('webglcontextlost')?.size).toBe(0)

    // WebGLRenderer injetado é preservado, mas renderLists é limpo.
    expect(rendererCompartilhado.renderLists.dispose).toHaveBeenCalledTimes(1)
    expect(rendererCompartilhado.dispose).not.toHaveBeenCalled()

    // Quando o WebGLRenderer é criado internamente, view.dispose() também chama renderer.dispose().
    const viewProprio = createView(canvas, map, city)
    await viewProprio.ready
    const rendererInterno = viewProprio.renderer
    viewProprio.dispose()
    expect(rendererInterno.dispose).toHaveBeenCalledTimes(1)
  })

  it('troca Cidade A → Cidade B evicta GLBs exclusivos e clipes da Cidade A e descarta GPU (nunca mantém duas cidades completas em cache)', async () => {
    const recursosPorModelo = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material; tex: THREE.Texture }>()
    mocks.gltfHandler = async url => {
      const nome = nomeDoUrl(url)
      const animado = !['muenster', 'casa1', 'bonde', 'fischbrunnen', 'hug_brezel', 'qalawun'].includes(nome)
      const built = criarGltfSintetico(nome, { animado, clipe: 'Idle' })
      vi.spyOn(built.geo, 'dispose')
      vi.spyOn(built.mat, 'dispose')
      vi.spyOn(built.tex, 'dispose')
      recursosPorModelo.set(nome, { geo: built.geo, mat: built.mat, tex: built.tex })
      return built.gltf
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }

    const a = cidadeTesteA()
    const b = cidadeTesteB()
    const { canvas } = criarCanvasFake()
    const renderer = new THREE.WebGLRenderer({ canvas })

    // Monta Cidade A
    const viewA = createView(canvas, a.map, a.city, [], { renderer })
    await viewA.ready
    expect(emCache('muenster')).toBe(true)
    expect(emCache('casa1')).toBe(true)
    expect(emCache('frau_hug')).toBe(true)
    expect(emCache(elenco.heroi.modelo)).toBe(true)
    const clipesAntes = estatisticasCache().clipes
    expect(clipesAntes).toBeGreaterThan(0)

    // Descarta Cidade A preservando apenas conjunto compartilhado + assets do destino (Cidade B).
    viewA.dispose(modelosCriticosDaCidade(b.map, b.city))

    // Exclusivos da Cidade A foram evictados e tiveram geometry/material/texture descartados!
    for (const exclusivoA of ['muenster', 'casa1', 'bonde', 'fischbrunnen', 'frau_hug', 'anim/hug', 'hug_brezel']) {
      expect(emCache(exclusivoA), `${exclusivoA} ainda em cache`).toBe(false)
      const r = recursosPorModelo.get(exclusivoA)!
      expect(r.geo.dispose, `${exclusivoA}.geo`).toHaveBeenCalled()
      expect(r.mat.dispose, `${exclusivoA}.mat`).toHaveBeenCalled()
      expect(r.tex.dispose, `${exclusivoA}.tex`).toHaveBeenCalled()
    }
    // Herói e pacotes compartilhados continuaram quentes e íntegros!
    expect(emCache(elenco.heroi.modelo)).toBe(true)
    const recHeroi = recursosPorModelo.get(elenco.heroi.modelo)!
    expect(recHeroi.geo.dispose).not.toHaveBeenCalled()
    expect(recHeroi.tex.dispose).not.toHaveBeenCalled()
    // Clipes da Frau Hug foram removidos enquanto os do herói ficaram.
    expect(estatisticasCache().clipes).toBeLessThan(clipesAntes)
    expect(estatisticasCache().clipes).toBeGreaterThan(0)

    // Monta Cidade B no MESMO renderer: herói vem do cache quente; Cidade A não está na memória.
    const gltfAntesB = mocks.gltfCalls.length
    const viewB = createView(canvas, b.map, b.city, [], { renderer })
    await viewB.ready

    const pedidosB = mocks.gltfCalls.slice(gltfAntesB).map(nomeDoUrl)
    expect(pedidosB).toContain('qalawun')
    expect(pedidosB).toContain('fig_trabalhador')
    expect(pedidosB).not.toContain(elenco.heroi.modelo) // herói reutilizado do cache!

    const nomesFinais = estatisticasCache().nomes
    expect(nomesFinais).toContain('qalawun')
    expect(nomesFinais).toContain(elenco.heroi.modelo)
    expect(nomesFinais).not.toContain('muenster')
    expect(nomesFinais).not.toContain('casa1')
    expect(nomesFinais).not.toContain('frau_hug')

    viewB.dispose()
  })

  it('multidao.dispose() cancela cadeia de setTimeout pendente, remove raízes e descarta materiais tingidos e pombos sem corromper cache GLTF', async () => {
    vi.useFakeTimers()
    const recursos = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material; tex: THREE.Texture }>()
    mocks.gltfHandler = async url => {
      const nome = nomeDoUrl(url)
      const built = criarGltfSintetico(nome, { animado: true, clipe: 'Idle' })
      vi.spyOn(built.tex, 'dispose')
      recursos.set(nome, { geo: built.geo, mat: built.mat, tex: built.tex })
      return built.gltf
    }

    const rua = new THREE.Group()
    const mult = cenaMultidao(rua, freiburgMapa, multidaoFreiburg)
    // Pombos já nascem na cena; primeiro update agenda a cadeia de setTimeout(350 ms).
    expect(rua.children.length).toBeGreaterThan(0)
    mult.update(12 * 3_600_000, 0, 1 / 30, { pos: { x: 0, z: 0 }, bicicleta: false, v: 0, rumo: 0, campainhaEm: -99 })

    // Avança 400 ms para montar o 1º figurante enquanto os demais ainda aguardam na fila.
    await vi.advanceTimersByTimeAsync(400)
    const chamadasAntesDispose = mocks.gltfCalls.length
    expect(chamadasAntesDispose).toBeGreaterThan(0)

    // Espiona o material clonado pelo `tingir()` no figurante montado.
    const matsClonados: THREE.Material[] = []
    rua.traverse(o => {
      const m = o as THREE.Mesh
      if (m.isMesh && m.material && !Array.isArray(m.material)) {
        const ehCache = [...recursos.values()].some(r => r.mat === m.material)
        if (!ehCache && (m.material as THREE.MeshStandardMaterial).map) {
          vi.spyOn(m.material, 'dispose')
          matsClonados.push(m.material)
        }
      }
    })
    expect(matsClonados.length).toBeGreaterThan(0)

    mult.dispose()

    // Raízes removidas, materiais clonados descartados, texturas do cache GLTF intactas e timers zerados.
    expect(rua.children).toHaveLength(0)
    for (const m of matsClonados) expect(m.dispose).toHaveBeenCalled()
    for (const r of recursos.values()) expect(r.tex.dispose).not.toHaveBeenCalled()

    // Após 60s de timers, a multidão descartada não dispara novos carregamentos nem anexa nada.
    await vi.advanceTimersByTimeAsync(60_000)
    expect(mocks.gltfCalls.length).toBe(chamadasAntesDispose)
    expect(rua.children).toHaveLength(0)

    // Valida também o descarte de bicicletas e pombos numa multidão com ciclistas.
    const conteudoCiclista = {
      ...multidaoFreiburg,
      porHora: Array(24).fill(2),
      extraFeira: 0,
      ciclistas: 2,
      teto: 2,
    }
    const ruaBike = new THREE.Group()
    const multBike = cenaMultidao(ruaBike, freiburgMapa, conteudoCiclista)
    multBike.update(12 * 3_600_000, 0, 1 / 30, { pos: { x: 0, z: 0 }, bicicleta: false, v: 0, rumo: 0, campainhaEm: -99 })
    await vi.advanceTimersByTimeAsync(1_000)
    const bikeGeos: THREE.BufferGeometry[] = []
    ruaBike.traverse(o => {
      const m = o as THREE.Mesh
      if (m.isMesh && m.geometry && ![...recursos.values()].some(r => r.geo === m.geometry)) {
        vi.spyOn(m.geometry, 'dispose')
        bikeGeos.push(m.geometry)
      }
    })
    // Pombos + bicicleta (TorusGeometry/TubeGeometry/etc.) foram montados e espionados.
    expect(bikeGeos.length).toBeGreaterThan(20)
    const chamadasAntesDisposeBike = mocks.gltfCalls.length
    multBike.dispose()
    for (const g of bikeGeos) expect(g.dispose).toHaveBeenCalled()
    expect(ruaBike.children).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(mocks.gltfCalls.length).toBe(chamadasAntesDisposeBike)
  })

  it('horizonte.dispose() e montarAmbiente().dispose() liberam atlas CanvasTexture, geometrias, nuvens, poeira e shadow map', () => {
    const rua = new THREE.Group()
    const h = montarHorizonte(freiburgMapa, rua, true)
    const telhados = rua.getObjectByName('telhados-ao-longe') as THREE.Mesh
    const atlasTex = (telhados.material as THREE.MeshLambertMaterial).map!
    const spyAtlas = vi.spyOn(atlasTex, 'dispose')
    const spyGeo = vi.spyOn(telhados.geometry, 'dispose')

    h.dispose()
    expect(spyAtlas).toHaveBeenCalledTimes(1)
    expect(spyGeo).toHaveBeenCalledTimes(1)
    expect(rua.children).toHaveLength(0)

    const { canvas } = criarCanvasFake()
    const renderer = new THREE.WebGLRenderer({ canvas })
    const scene = new THREE.Scene()
    const ruaAmb = new THREE.Group()
    const amb = montarAmbiente(renderer, scene, ruaAmb, new THREE.PerspectiveCamera())
    const sun = ruaAmb.getObjectByName('sun') as THREE.DirectionalLight
    const shadowMapDispose = vi.fn()
    sun.shadow.map = { dispose: shadowMapDispose } as unknown as THREE.WebGLRenderTarget
    const poeira = ruaAmb.getObjectByName('poeira-no-sol') as THREE.Points
    const spyPoeiraGeo = vi.spyOn(poeira.geometry, 'dispose')

    amb.dispose()
    expect(shadowMapDispose).toHaveBeenCalledTimes(1)
    expect(sun.shadow.map).toBeNull()
    expect(spyPoeiraGeo).toHaveBeenCalledTimes(1)
    expect(scene.environment).toBeNull()
    expect(ruaAmb.children).toHaveLength(0)
  })

  it('compatibilidade com usarPreparoGpu, usarRecorte, descartarModelosExceto e limparCacheModelos', async () => {
    mocks.gltfHandler = async url => criarGltfSintetico(nomeDoUrl(url), { animado: true }).gltf
    const preparados: string[] = []
    usarPreparoGpu(async o => { preparados.push(o.name) })
    usarRecorte(true)

    await carregarCritico('modelo_x')
    await carregarCritico('modelo_x') // cache quente não refaz preparoGpu
    expect(preparados).toEqual(['gltf:modelo_x'])

    const ev = descartarModelosExceto(new Set(['outro']))
    expect(ev.descartados).toEqual(['modelo_x'])
    expect(estatisticasCache()).toMatchObject({ total: 0, prontos: 0, emVoo: 0, clipes: 0 })

    await carregarCritico('modelo_y')
    expect(estatisticasCache().total).toBe(1)
    limparCacheModelos()
    expect(estatisticasCache()).toMatchObject({ total: 0, prontos: 0, emVoo: 0, clipes: 0 })
  })

  it('integração com viagem em página: criarRenderer compartilhado, view.onProgress(), acaoHeroi compartilhada e evictarModelos(v.dispose())', async () => {
    const recursos = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material; tex: THREE.Texture }>()
    mocks.gltfHandler = async url => {
      const nome = nomeDoUrl(url)
      const animado = !['muenster', 'casa1', 'bonde', 'fischbrunnen', 'hug_brezel', 'qalawun'].includes(nome)
      const built = criarGltfSintetico(nome, { animado, clipe: 'Idle' })
      vi.spyOn(built.geo, 'dispose')
      vi.spyOn(built.mat, 'dispose')
      vi.spyOn(built.tex, 'dispose')
      recursos.set(nome, { geo: built.geo, mat: built.mat, tex: built.tex })
      return built.gltf
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }

    const a = cidadeTesteA()
    const b = cidadeTesteB()
    const { canvas } = criarCanvasFake()
    const rendererCompartilhado = criarRenderer(canvas)
    const acaoCompartilhada = { estado: novaAcao(), quadro: { altura: 0, avanco: 0, progresso: 0 }, campainhaEm: -99 }

    // 1ª cidade com renderer compartilhado e inscrição tardia em view.onProgress()
    const viewA = createView(canvas, a.map, a.city, [], { renderer: rendererCompartilhado, acaoHeroi: acaoCompartilhada })
    expect(viewA.acaoHeroi).toBe(acaoCompartilhada)
    const vistos: SceneLoadProgress[] = []
    const desligar = viewA.onProgress(p => vistos.push({ ...p }))
    // Recebe imediatamente o último progresso já emitido (`mapa` concluído).
    expect(vistos.length).toBeGreaterThanOrEqual(1)
    await viewA.ready
    expect(vistos.at(-1)).toMatchObject({ ratio: 1, stage: 'pronto' })
    desligar()

    // `prepararPrimeiroQuadro` devolve Promise<void> compatível com `viagem.ts` e renderiza imediatamente.
    const gA = newGame(a.city, a.map, 'A1', { now: 1000 })
    await expect(viewA.prepararPrimeiroQuadro(gA)).resolves.toBeUndefined()

    // Fluxo real do `main.ts`: `evictarModelos(v.dispose())` é idempotente, preserva o renderer e mantém o herói quente.
    const evictados = viewA.dispose()
    expect(evictados).toEqual(expect.arrayContaining(['muenster', 'casa1', 'frau_hug']))
    expect(evictarModelos(evictados)).toBe(0)
    expect(rendererCompartilhado.dispose).not.toHaveBeenCalled()
    expect(emCache('muenster')).toBe(false)
    for (const m of MODELOS_COMPARTILHADOS) {
      if (recursos.has(m)) expect(emCache(m), `${m} deve ficar quente`).toBe(true)
    }

    // 2ª cidade no mesmo renderer + evicção direta por `evictarModelos([nome])`.
    const viewB = createView(canvas, b.map, b.city, [], { renderer: rendererCompartilhado, acaoHeroi: acaoCompartilhada })
    await viewB.ready
    expect(emCache('qalawun')).toBe(true)
    expect(evictarModelos(['qalawun'])).toBe(1)
    expect(emCache('qalawun')).toBe(false)
    expect(recursos.get('qalawun')!.geo.dispose).toHaveBeenCalled()
    expect(recursos.get('qalawun')!.tex.dispose).toHaveBeenCalled()
    expect(viewB.dispose()).toEqual(expect.arrayContaining(['fig_trabalhador']))
    expect(viewB.dispose()).toEqual([]) // segunda chamada é segura e devolve []
    expect(rendererCompartilhado.dispose).not.toHaveBeenCalled()
  })
})

describe('variantes mobile pré-pedido, entrada em ondas de Freiburg, zero bonecos provisórios e aquecimento de passo (#664)', () => {
  it('perfil mobile (?perfil=mobile / ?leve=1) só requisita mobile/modelos/*.glb para ativos >1024 sem baixar desktop; desktop só pede desktop e zero mobile/', async () => {
    const modelosComVarianteMobile = ['muenster', 'casa1', 'bonde', 'fischbrunnen', 'heroi_ele', 'frau_hug', 'hug_brezel']
    definirIndicePerfisTeste({
      modelos: modelosComVarianteMobile,
      texturas: ['chao_freiburg.jpg'],
    })
    mocks.gltfHandler = async url => {
      const nome = nomeDoUrl(url)
      const animado = !['muenster', 'casa1', 'bonde', 'fischbrunnen', 'hug_brezel'].includes(nome)
      const ehPacoteAnim = nome.startsWith('anim/')
      // Variantes mobile já chegam com texturas ≤ 1024 px (e pacotes anim/* não trazem texturas 2K) → fallback deve ser 0!
      const tamanhoTex = ehPacoteAnim ? 256 : (url.includes('/mobile/') ? 1024 : 2048)
      return criarGltfSintetico(nome, { animado, clipe: 'Idle', tamanhoTex }).gltf
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }

    const { map, city } = cidadeTesteA()
    const { canvas } = criarCanvasFake()
    const renderer = new THREE.WebGLRenderer({ canvas })

    // 1) Perfil mobile via ?perfil=mobile
    vi.stubGlobal('location', { search: '?perfil=mobile', href: 'https://idiomas.mnrs.com.br/jogo/?perfil=mobile' })
    const viewMob = createView(canvas, map, city, [], { renderer })
    await viewMob.ready
    const pedidosMob = mocks.gltfCalls.slice()
    const texMob = mocks.texCalls.slice()
    for (const m of modelosComVarianteMobile) {
      expect(pedidosMob.some(u => u.endsWith(`mobile/modelos/${m}.glb`)), `mobile faltou: ${m}`).toBe(true)
      expect(pedidosMob.some(u => u.endsWith(`/modelos/${m}.glb`) && !u.includes('/mobile/')), `desktop vazou no mobile: ${m}`).toBe(false)
    }
    // Pacotes somente-animação (sem textura >1024) seguem no caminho compartilhado sem duplicar pedido
    expect(pedidosMob.some(u => u.endsWith('/modelos/anim/heroi.glb') && !u.includes('/mobile/'))).toBe(true)
    expect(texMob.some(u => u.endsWith('mobile/texturas/chao_freiburg.jpg'))).toBe(true)
    expect(texMob.some(u => u.endsWith('/texturas/chao_freiburg.jpg') && !u.includes('/mobile/'))).toBe(false)
    // Variantes mobile já têm texturas ≤ 1024 px: zero reduções defensivas via canvas!
    expect(estatisticasReducaoTexturas().total).toBe(0)
    viewMob.dispose()

    // 2) Perfil mobile via ?leve=1
    limparCacheModelos()
    limparCacheTexturas()
    mocks.gltfCalls.length = 0
    vi.stubGlobal('location', { search: '?leve=1', href: 'https://idiomas.mnrs.com.br/jogo/?leve=1' })
    const viewLeve = createView(canvas, map, city, [], { renderer })
    await viewLeve.ready
    for (const m of modelosComVarianteMobile) {
      expect(mocks.gltfCalls.some(u => u.endsWith(`mobile/modelos/${m}.glb`)), `?leve=1 faltou: ${m}`).toBe(true)
      expect(mocks.gltfCalls.some(u => u.endsWith(`/modelos/${m}.glb`) && !u.includes('/mobile/')), `?leve=1 vazou desktop: ${m}`).toBe(false)
    }
    viewLeve.dispose()

    // 3) Perfil desktop via ?perfil=desktop e ?leve=0: ZERO pedidos mobile/
    for (const busca of ['?perfil=desktop', '?leve=0']) {
      limparCacheModelos()
      limparCacheTexturas()
      mocks.gltfCalls.length = 0
      mocks.texCalls.length = 0
      vi.stubGlobal('location', { search: busca, href: `https://idiomas.mnrs.com.br/jogo/${busca}` })
      const viewDesk = createView(canvas, map, city, [], { renderer })
      await viewDesk.ready
      expect(mocks.gltfCalls.filter(u => u.includes('/mobile/')), busca).toEqual([])
      expect(mocks.texCalls.filter(u => u.includes('/mobile/')), busca).toEqual([])
      for (const m of modelosComVarianteMobile) {
        expect(mocks.gltfCalls.some(u => u.endsWith(`/modelos/${m}.glb`) && !u.includes('/mobile/')), `${busca} desktop: ${m}`).toBe(true)
      }
      viewDesk.dispose()
    }
  })

  it('Freiburg real: view.ready resolve só com a onda inicial (muito abaixo dos 69 modelos), sem bonecos provisórios visíveis e sem aguardar Fischerau/norte/leste/multidão', async () => {
    const pendentes = new Map<string, Deferred<GLTF>>()
    mocks.gltfHandler = url => {
      const nome = nomeDoUrl(url)
      if (!pendentes.has(nome)) pendentes.set(nome, deferred<GLTF>())
      return pendentes.get(nome)!.promise
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }

    const { canvas } = criarCanvasFake()
    const renderer = new THREE.WebGLRenderer({ canvas })
    const view = createView(canvas, freiburgMapa, freiburg, [], { renderer })

    const drenar = async (n = 12) => { for (let i = 0; i < n; i++) await Promise.resolve() }
    await drenar(4)

    // Antes da revelação: zero bonecos provisórios de personagens .glb visíveis!
    expect(view.estadoOndas().provisoriosVisiveis).toBe(0)
    expect(view.estadoOndas().multidaoIniciada).toBe(false)

    // Apenas a onda inicial foi pedida (muito menos que os ~69 modelos da cidade inteira).
    const pedidosIniciais = new Set(mocks.gltfCalls.map(nomeDoUrl))
    expect(pedidosIniciais.size).toBeLessThan(25)
    for (const esperado of [elenco.heroi.modelo, 'muenster', 'kaufhaus', 'mercado1', 'mercado2', 'mercado6', 'frau_hug', 'joris']) {
      expect(pedidosIniciais.has(esperado), `faltou na onda inicial: ${esperado}`).toBe(true)
    }
    // Fischerau, norte atrás do Münster, leste distante, corredor Bächle e multidão NÃO são aguardados na entrada!
    for (const fora of ['martinstor', 'weinstube', 'canal_ponte', 'crocodilo', 'kornhaus', 'archiv', 'werkstatt', 'schwabentor', 'mercado5', 'bonde', 'sommer', 'lenz', 'seidel', 'lena', 'fischbrunnen', 'mia_diorama', 'fig_estudante', 'fig_senhora', 'fig_turista', 'kid_boy']) {
      expect(pedidosIniciais.has(fora), `não deveria bloquear onda inicial: ${fora}`).toBe(false)
    }

    // Resolve apenas os modelos da onda inicial (incluindo hug_brezel pedido pela mão da Frau Hug).
    for (const [nome, d] of pendentes) {
      d.resolve(criarGltfSintetico(nome, { animado: true, clipe: 'Idle' }).gltf)
    }
    await drenar(12)
    for (const [nome, d] of pendentes) {
      d.resolve(criarGltfSintetico(nome, { animado: true, clipe: 'Idle' }).gltf)
    }

    const info = await view.ready
    expect(info.cityId).toBe('freiburg')
    expect(info.modelos.length).toBeLessThan(25)
    const stPosReady = view.estadoOndas()
    expect(stPosReady.inicial.concluida).toBe(true)
    expect(stPosReady.corredor.total).toBeGreaterThan(0)
    expect(stPosReady.corredor.prontos).toBe(0)
    expect(stPosReady.resto.total).toBeGreaterThan(0)
    expect(stPosReady.resto.prontos).toBe(0)
    expect(stPosReady.provisoriosVisiveis).toBe(0)
    expect(stPosReady.multidaoIniciada).toBe(false)

    // Prepara o 1º quadro: dispara incrementalmente a onda 'corredor' (Frau Hug → Bächle), mantendo zero provisórios.
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
    await view.prepararPrimeiroQuadro(g)
    expect(view.estadoOndas().provisoriosVisiveis).toBe(0)

    // Libera os modelos conforme a fila incremental (concorrência 2 + fatiarRetarget) vai pedindo a onda 'corredor'.
    const pedidosCorredor = new Set<string>()
    for (let passo = 0; passo < 80; passo++) {
      await drenar(6)
      await new Promise(r => setTimeout(r, 0))
      for (const [nome, d] of pendentes) {
        if (!pedidosIniciais.has(nome)) pedidosCorredor.add(nome)
        d.resolve(criarGltfSintetico(nome, { animado: true, clipe: 'Idle' }).gltf)
      }
      expect(view.estadoOndas().provisoriosVisiveis).toBe(0)
      if (view.estadoOndas().corredor.concluida) break
    }
    expect(view.estadoOndas().corredor.concluida).toBe(true)
    expect(view.estadoOndas().provisoriosVisiveis).toBe(0)
    // Itens-chave do corredor Frau Hug → Bächle foram preparados incrementalmente antes do resto.
    for (const itemCorredor of ['lena', 'fischbrunnen', 'mercado3', 'mercado4', 'meier', 'yilmaz', 'cucos', 'gargula']) {
      expect(pedidosCorredor.has(itemCorredor), `faltou no corredor: ${itemCorredor}`).toBe(true)
    }
    // Multidão só inicia depois de o corredor terminar!
    expect(view.estadoOndas().multidaoIniciada).toBe(true)

    view.dispose()
  })

  it('#689: .glb da Lena falha no corredor → boneco simples volta a aparecer (nunca morador invisível) e a tarefa conta como falha', async () => {
    mocks.gltfHandler = async url => {
      const nome = nomeDoUrl(url)
      if (nome === elenco.lena.modelo) throw new Error('rede caiu: lena.glb')
      return criarGltfSintetico(nome, { animado: true, clipe: 'Idle' }).gltf
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }
    const { canvas } = criarCanvasFake()
    const renderer = new THREE.WebGLRenderer({ canvas })
    const view = createView(canvas, freiburgMapa, freiburg, [], { renderer })
    await view.ready
    expect(view.estadoOndas().provisoriosVisiveis).toBe(0)
    await view.prepararPrimeiroQuadro(newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }))
    for (let i = 0; i < 200 && !view.estadoOndas().corredor.concluida; i++) {
      for (let j = 0; j < 6; j++) await Promise.resolve()
      await new Promise(r => setTimeout(r, 0))
    }
    const st = view.estadoOndas()
    expect(st.corredor.concluida).toBe(true)
    expect(st.corredor.falhas).toBe(1)
    expect(st.provisoriosVisiveis).toBe(1) // a Lena aparece como boneco simples em vez de sumir da missão
    view.dispose()
  })

  it('avatar.passo() já está aquecido após prepararPrimeiroQuadro() (zero SkeletonUtils.clone extra ao 1º passo) e `so` filtra clipes não usados', async () => {
    mocks.gltfHandler = async url => {
      const nome = nomeDoUrl(url)
      if (nome === elenco.heroi.modelo || elenco.heroi.clipes.includes(nome)) {
        return criarGltfSintetico(nome, {
          animado: true,
          comPes: true,
          clipes: ['Idle_02', 'walking_2', 'Run_02', 'ClipeNaoUsadoA', 'ClipeNaoUsadoB'],
        }).gltf
      }
      return criarGltfSintetico(nome, { animado: nome === 'frau_hug' || nome === 'anim/hug', comPes: true, clipes: ['Idle', 'Walk', 'ClipeInutil'] }).gltf
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }

    const { map, city } = cidadeTesteA()
    const { canvas } = criarCanvasFake()
    const renderer = new THREE.WebGLRenderer({ canvas })
    const view = createView(canvas, map, city, [], { renderer })
    await view.ready

    const g = newGame(city, map, 'A1', { now: 1000 })
    await view.prepararPrimeiroQuadro(g)

    // Clipes de locomoção já estão medidos no cache de módulo antes do primeiro passo.
    expect(estatisticasCache().passos).toBeGreaterThanOrEqual(2)

    // Clipes não usados declarados no GLB foram ignorados pelo filtro `so`.
    const aTeste = await ator(elenco.heroi.modelo, elenco.heroi.altura, undefined, elenco.heroi.clipes, ['Idle_02', 'walking_2', 'Run_02'])
    expect(aTeste).toBeTruthy()
    expect(aTeste!.tem('walking_2')).toBe(true)
    expect(aTeste!.tem('ClipeNaoUsadoA')).toBe(false)
    expect(aTeste!.tem('ClipeNaoUsadoB')).toBe(false)

    // Mede `SkeletonUtils.clone` após prepararPrimeiroQuadro: o 1º passo NÃO faz clone nem medição síncrona!
    const clonesAntesDoPrimeiroPasso = mocks.skeletonClones
    const passoWalk = aTeste!.passo('walking_2')
    const passoRun = aTeste!.passo('Run_02')
    expect(passoWalk).toBeGreaterThan(0)
    expect(passoRun).toBeGreaterThan(0)
    // Simula deslocamento real do jogador no 1º quadro de caminhada.
    g.state.player.x += 0.35
    g.state.t += 1 / 30
    view.draw(g, 1 / 30)
    expect(mocks.skeletonClones).toBe(clonesAntesDoPrimeiroPasso)

    aTeste!.dispose?.()
    view.dispose()
  })

  it('view.dispose() no meio da onda corredor aborta cargas pendentes e descarta sem vazamento', async () => {
    const pendentes = new Map<string, Deferred<GLTF>>()
    const descartesTardios: { geo: ReturnType<typeof vi.spyOn>; tex: ReturnType<typeof vi.spyOn> }[] = []
    mocks.gltfHandler = url => {
      const nome = nomeDoUrl(url)
      if (!pendentes.has(nome)) pendentes.set(nome, deferred<GLTF>())
      return pendentes.get(nome)!.promise
    }
    mocks.texHandler = (_url, onLoad) => { const t = new THREE.Texture(); onLoad?.(t); return t }

    const { canvas } = criarCanvasFake()
    const renderer = new THREE.WebGLRenderer({ canvas })
    let cenaMontada: THREE.Scene | null = null
    vi.mocked(renderer.compileAsync).mockImplementation(async (s: THREE.Object3D) => {
      if (s instanceof THREE.Scene) cenaMontada = s
      return s
    })

    const view = createView(canvas, freiburgMapa, freiburg, [], { renderer })
    const drenar = async (n = 12) => { for (let i = 0; i < n; i++) await Promise.resolve() }
    await drenar(4)
    const nomesIniciais = new Set(pendentes.keys())
    for (const [nome, d] of pendentes) d.resolve(criarGltfSintetico(nome, { animado: true, clipe: 'Idle' }).gltf)
    await drenar(10)
    for (const [nome, d] of pendentes) {
      nomesIniciais.add(nome)
      d.resolve(criarGltfSintetico(nome, { animado: true, clipe: 'Idle' }).gltf)
    }
    await view.ready

    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
    await view.prepararPrimeiroQuadro(g)
    await drenar(6)

    // Onda 'corredor' já colocou pedidos em voo (ainda não resolvidos).
    const emVooCorredor = [...pendentes.entries()].filter(([n]) => !nomesIniciais.has(n))
    expect(emVooCorredor.length).toBeGreaterThan(0)
    expect(view.estadoOndas().corredor.concluida).toBe(false)

    // Descarta a cena no meio do carregamento incremental!
    view.dispose()
    const chamadasAposDispose = mocks.gltfCalls.length

    // Resolve tardiamente as promessas que estavam em voo no corredor: devem ser descartadas sem vazar.
    for (const [nome, d] of emVooCorredor) {
      const built = criarGltfSintetico(nome, { animado: true, clipe: 'Idle' })
      descartesTardios.push({ geo: vi.spyOn(built.geo, 'dispose'), tex: vi.spyOn(built.tex, 'dispose') })
      d.resolve(built.gltf)
    }
    await drenar(20)

    expect(mocks.gltfCalls.length).toBe(chamadasAposDispose)
    expect(cenaMontada!.children).toHaveLength(0)
    for (const r of descartesTardios) {
      expect(r.geo).toHaveBeenCalled()
      expect(r.tex).toHaveBeenCalled()
    }
    for (const [nome] of emVooCorredor) {
      if (!MODELOS_COMPARTILHADOS.has(nome)) expect(emCache(nome), `${nome} vazou no cache`).toBe(false)
    }
  })
})
