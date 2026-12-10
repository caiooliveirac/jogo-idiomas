// Testes headless (sem navegador / sem WebGL) do motor 3D diorama chibi de Dublin (/jogo/3d/).
// Valida câmera (45-55°, FOV diorama), proporções chibi, 3 mapas, visibilidade da mala,
// orçamento 60fps (InstancedMesh, <= 35.000 triângulos, <= 220 objetos, pixelRatio <= 2, shadowMap <= 1024),
// raycast tela->tile, visibilitychange, dispose sem vazamento e isolamento de assets/módulos.

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as THREE from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MAPAS_DUBLIN_2D,
  NPCS_DUBLIN_2D,
  SPAWN_INICIAL,
  type MapaId,
} from '../cliente2d/mapa.ts'
import { alturaPiso3D, construirMapa3D } from './cenarios.ts'
import {
  contarCacheMateriais,
  descartarCacheMateriais,
  obterMapaGradienteToon,
  obterTexturaProcedural,
  type TexturaProceduralId,
} from './materiais.ts'
import {
  PERFIS_PERSONAGENS,
  atualizarAnimacaoChibi,
  criarPersonagemChibi,
  medirProporcaoChibi,
  type PersonagemChibiId,
} from './personagens.ts'
import {
  FOV_CAMERA_DIORAMA,
  TAMANHO_SHADOW_MAP,
  criarRender3D,
  type EstadoRender3D,
  type Renderer3DMinimo,
} from './render3d.ts'

interface StubRendererControle {
  readonly renderer: Renderer3DMinimo
  pixelRatioRecebido: number
  chamadasRender: number
  chamadasDispose: number
  larguraRecebida: number
  alturaRecebida: number
  ultimaCena: THREE.Scene | null
  ultimaCamera: THREE.Camera | null
}

function criarRendererStub(): StubRendererControle {
  const controle: StubRendererControle = {
    pixelRatioRecebido: 1,
    chamadasRender: 0,
    chamadasDispose: 0,
    larguraRecebida: 0,
    alturaRecebida: 0,
    ultimaCena: null,
    ultimaCamera: null,
    renderer: {
      shadowMap: { enabled: false, type: THREE.BasicShadowMap },
      outputColorSpace: THREE.SRGBColorSpace,
      toneMapping: THREE.NoToneMapping,
      toneMappingExposure: 1,
      setPixelRatio(valor: number) {
        controle.pixelRatioRecebido = valor
      },
      getPixelRatio() {
        return controle.pixelRatioRecebido
      },
      setSize(w: number, h: number) {
        controle.larguraRecebida = w
        controle.alturaRecebida = h
      },
      setClearColor() {
        // no-op headless
      },
      render(scene: THREE.Scene, camera: THREE.Camera) {
        controle.chamadasRender++
        controle.ultimaCena = scene
        controle.ultimaCamera = camera
      },
      dispose() {
        controle.chamadasDispose++
      },
    },
  }
  return controle
}

interface AmbienteDomFake {
  readonly canvas: HTMLCanvasElement
  readonly doc: Document
  readonly win: Window
  definirHidden: (hidden: boolean) => void
  dispararVisibilidade: () => void
  dispararResize: (largura: number, altura: number, dpr?: number) => void
  executarProximoRaf: (ts: number) => void
  pendentesRaf: () => number
}

function criarAmbienteDomFake(largura = 800, altura = 600, dprInicial = 2): AmbienteDomFake {
  let w = largura
  let h = altura
  let dpr = dprInicial
  let hidden = false
  let nextRafId = 1
  const rafFila = new Map<number, FrameRequestCallback>()
  const docListeners = new Map<string, Set<EventListener>>()
  const winListeners = new Map<string, Set<EventListener>>()

  const canvas = {
    width: w,
    height: h,
    get clientWidth() {
      return w
    },
    get clientHeight() {
      return h
    },
    getBoundingClientRect: () => ({
      left: 40,
      top: 20,
      width: w,
      height: h,
      right: 40 + w,
      bottom: 20 + h,
      x: 40,
      y: 20,
      toJSON: () => ({}),
    }),
  } as unknown as HTMLCanvasElement

  const doc = {
    get hidden() {
      return hidden
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!docListeners.has(tipo)) docListeners.set(tipo, new Set())
      docListeners.get(tipo)!.add(fn)
    },
    removeEventListener(tipo: string, fn: EventListener) {
      docListeners.get(tipo)?.delete(fn)
    },
  } as unknown as Document

  const win = {
    get devicePixelRatio() {
      return dpr
    },
    get innerWidth() {
      return w
    },
    get innerHeight() {
      return h
    },
    requestAnimationFrame(cb: FrameRequestCallback) {
      const id = nextRafId++
      rafFila.set(id, cb)
      return id
    },
    cancelAnimationFrame(id: number) {
      rafFila.delete(id)
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!winListeners.has(tipo)) winListeners.set(tipo, new Set())
      winListeners.get(tipo)!.add(fn)
    },
    removeEventListener(tipo: string, fn: EventListener) {
      winListeners.get(tipo)?.delete(fn)
    },
  } as unknown as Window

  return {
    canvas,
    doc,
    win,
    definirHidden(valor: boolean) {
      hidden = valor
    },
    dispararVisibilidade() {
      for (const fn of docListeners.get('visibilitychange') ?? []) fn({} as Event)
    },
    dispararResize(novaL: number, novaA: number, novoDpr?: number) {
      w = novaL
      h = novaA
      if (novoDpr !== undefined) dpr = novoDpr
      for (const fn of winListeners.get('resize') ?? []) fn({} as Event)
    },
    executarProximoRaf(ts: number) {
      const primeiro = rafFila.entries().next()
      if (primeiro.done) return
      const [id, cb] = primeiro.value
      rafFila.delete(id)
      cb(ts)
    },
    pendentesRaf: () => rafFila.size,
  }
}

describe('cena 3D de Dublin estilo diorama chibi', () => {
  let spyError: ReturnType<typeof vi.spyOn>
  let spyWarn: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    descartarCacheMateriais()
    spyError = vi.spyOn(console, 'error').mockImplementation(() => {})
    spyWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    descartarCacheMateriais()
    expect(spyError).not.toHaveBeenCalled()
    expect(spyWarn).not.toHaveBeenCalled()
    spyError.mockRestore()
    spyWarn.mockRestore()
  })

  it('gera gradiente toon NearestFilter, texturas procedurais em fallback headless e limpa cache ao descartar', () => {
    const grad = obterMapaGradienteToon()
    expect(grad).toBeInstanceOf(THREE.DataTexture)
    expect(grad.minFilter).toBe(THREE.NearestFilter)
    expect(grad.magFilter).toBe(THREE.NearestFilter)
    expect(grad.generateMipmaps).toBe(false)
    expect(obterMapaGradienteToon()).toBe(grad)

    const idsTextura: readonly TexturaProceduralId[] = [
      'grama',
      'calcada',
      'terra',
      'rua',
      'tijolo',
      'madeira',
      'telha',
      'agua',
      'plataforma',
      'placa-madeira',
      'painel-partidas',
      'lousa-pub',
      'sombra-contato',
    ]
    for (const id of idsTextura) {
      const tex1 = obterTexturaProcedural(id)
      const tex2 = obterTexturaProcedural(id)
      expect(tex1).toBeInstanceOf(THREE.Texture)
      expect(tex2).toBe(tex1)
    }

    expect(contarCacheMateriais().texturas).toBeGreaterThanOrEqual(idsTextura.length + 1)
    descartarCacheMateriais()
    expect(contarCacheMateriais()).toEqual({ materiais: 0, texturas: 0 })
  })

  it('modela jogador e todos os 6 NPCs em proporção chibi (cabeça >= 35%) com paletas distintas e animação', () => {
    const todosIds: readonly PersonagemChibiId[] = ['jogador', ...NPCS_DUBLIN_2D]
    const coresPrincipais = new Set<number>()

    for (const id of todosIds) {
      const chibi = criarPersonagemChibi(id)
      const prop = medirProporcaoChibi(chibi)

      expect(prop.alturaTotal, `alturaTotal de ${id}`).toBeGreaterThan(0.95)
      expect(prop.razaoCabeca, `razaoCabeca de ${id}`).toBeGreaterThanOrEqual(0.35)
      expect(prop.razaoCabeca, `razaoCabeca de ${id}`).toBeLessThanOrEqual(0.55)
      coresPrincipais.add(PERFIS_PERSONAGENS[id].roupaPrincipalCor)

      // Animação andando produz passo saltitante e alternância de pernas
      atualizarAnimacaoChibi(chibi, {
        andando: true,
        direcao: 'leste',
        tempoMs: 100,
        dtSec: 0.05,
      })
      expect(chibi.partes.corpo.position.y).toBeGreaterThan(0)
      expect(Math.abs(chibi.partes.pernaEsq.rotation.x)).toBeGreaterThan(0.05)
      expect(Math.sign(chibi.partes.pernaEsq.rotation.x)).toBe(-Math.sign(chibi.partes.pernaDir.rotation.x))

      // Giro instantâneo alinha corretamente para cada direção
      atualizarAnimacaoChibi(chibi, {
        andando: false,
        direcao: 'norte',
        tempoMs: 250,
        dtSec: 0.05,
        giroInstantaneo: true,
      })
      expect(chibi.grupo.rotation.y).toBeCloseTo(Math.PI, 4)

      chibi.descartar()
    }

    expect(coresPrincipais.size).toBe(todosIds.length)
  })

  it('constrói os 3 mapas de Dublin com todos os 6 NPCs, placas, portais, marcos e alternância da mala-verde', () => {
    const npcsEncontrados = new Set<string>()

    for (const mapaId of ['exterior', 'interior-connolly', 'interior-lantern'] as const) {
      const mapa = MAPAS_DUBLIN_2D[mapaId]
      const construido = construirMapa3D(mapa)

      expect(construido.npcs.size).toBe(mapa.npcs.length)
      for (const npc of mapa.npcs) {
        const chibi = construido.npcs.get(npc.id)
        expect(chibi).toBeDefined()
        expect(chibi!.grupo.position.x).toBeCloseTo(npc.x + 0.5, 4)
        expect(chibi!.grupo.position.z).toBeCloseTo(npc.y + 0.5, 4)
        npcsEncontrados.add(npc.id)
      }

      expect(construido.placasGrupos.length).toBeGreaterThan(0)
      expect(construido.portaisGrupos.length).toBe(mapa.portais.length)

      if (mapaId === 'exterior') {
        expect(construido.grupo.getObjectByName('predio-connolly-station')).toBeDefined()
        expect(construido.grupo.getObjectByName('predio-liffey-lantern')).toBeDefined()
        expect(construido.grupo.getObjectByName('predio-merrion-bookshop')).toBeDefined()
        expect(construido.grupo.getObjectByName('ext-hapenny-bridge')).toBeDefined()
        expect(construido.grupo.getObjectByName('ext-caixa-correio-irlandesa')).toBeDefined()
        expect(construido.grupo.getObjectByName('ext-flores-inst')).toBeInstanceOf(THREE.InstancedMesh)
        expect(construido.grupo.getObjectByName('ext-arvores-copa1-inst')).toBeInstanceOf(THREE.InstancedMesh)
        expect(construido.malaGrupo).toBeNull()
      } else if (mapaId === 'interior-connolly') {
        expect(construido.malaGrupo).not.toBeNull()
        expect(construido.malaGrupo!.visible).toBe(true)
        construido.definirVisibilidadeMala(false)
        expect(construido.malaGrupo!.visible).toBe(false)
        construido.definirVisibilidadeMala(true)
        expect(construido.malaGrupo!.visible).toBe(true)
      } else {
        expect(construido.grupo.getObjectByName('int-lantern-piso-madeira')).toBeDefined()
        expect(construido.grupo.getObjectByName('int-lantern-livros-bules-inst')).toBeInstanceOf(THREE.InstancedMesh)
      }

      // Garante que atualização de animação dos mapas roda limpa
      construido.atualizarAnimacao(1200, 0.016)
      construido.descartar()
    }

    expect([...npcsEncontrados].sort()).toEqual([...NPCS_DUBLIN_2D].sort())
  })

  it('mantém câmera 45-55°, FOV diorama, sombras <=1024, pixelRatio <=2 e orçamento 60fps nos 3 mapas', () => {
    const dom = criarAmbienteDomFake(960, 540, 3.5)
    const stub = criarRendererStub()

    let estado: EstadoRender3D = {
      jogador: {
        mapa: SPAWN_INICIAL.mapa,
        x: SPAWN_INICIAL.x,
        y: SPAWN_INICIAL.y,
        direcao: SPAWN_INICIAL.direcao,
        deX: SPAWN_INICIAL.x,
        deY: SPAWN_INICIAL.y,
        progressoPasso: 1,
        andando: false,
      },
      destinoToque: { mapa: 'interior-connolly', x: 10, y: 1 },
      mostrarMala: true,
      emDialogo: false,
      tempoMs: 1000,
    }

    const motor = criarRender3D({
      canvas: dom.canvas,
      doc: dom.doc,
      win: dom.win,
      criarRenderer: () => stub.renderer,
      obterEstado: () => estado,
    })

    motor.iniciar()

    // PixelRatio limitado a <= 2 mesmo com DPR 3.5 e sombras PCFSoft <= 1024
    expect(stub.pixelRatioRecebido).toBeLessThanOrEqual(2)
    expect(stub.renderer.shadowMap.enabled).toBe(true)
    expect(stub.renderer.shadowMap.type).toBe(THREE.PCFSoftShadowMap)
    expect(TAMANHO_SHADOW_MAP).toBeLessThanOrEqual(1024)

    // Verifica FOV e inclinação da câmera real (PerspectiveCamera) em exploração e em diálogo
    expect(stub.ultimaCamera).toBeInstanceOf(THREE.PerspectiveCamera)
    expect((stub.ultimaCamera as THREE.PerspectiveCamera).fov).toBe(FOV_CAMERA_DIORAMA)
    expect(FOV_CAMERA_DIORAMA).toBeGreaterThanOrEqual(36)
    expect(FOV_CAMERA_DIORAMA).toBeLessThanOrEqual(42)
    const anguloExploracao = motor.obterAnguloCameraGraus()
    expect(anguloExploracao).toBeGreaterThanOrEqual(45)
    expect(anguloExploracao).toBeLessThanOrEqual(55)

    // Valida iluminação suave (HemisphereLight + DirectionalLight com shadowMap <= 1024) e mala visível
    const cenaInicial = stub.ultimaCena!
    let temHemi = false
    let temSolComSombra = false
    cenaInicial.traverse(obj => {
      if (obj instanceof THREE.HemisphereLight) temHemi = true
      if (obj instanceof THREE.DirectionalLight && obj.castShadow) {
        temSolComSombra = true
        expect(obj.shadow.mapSize.width).toBeLessThanOrEqual(1024)
        expect(obj.shadow.mapSize.height).toBeLessThanOrEqual(1024)
      }
    })
    expect(temHemi).toBe(true)
    expect(temSolComSombra).toBe(true)
    expect(cenaInicial.getObjectByName('objeto-mala-verde')?.visible).toBe(true)
    expect(cenaInicial.getObjectByName('indicador-destino-toque')?.visible).toBe(true)

    // Testa aproximação em diálogo mantendo inclinação dentro de 45-55° e alternância mostrarMala = false
    estado = { ...estado, emDialogo: true, mostrarMala: false, tempoMs: 1400 }
    motor.renderizarQuadro(1400)
    expect(cenaInicial.getObjectByName('objeto-mala-verde')?.visible).toBe(false)
    const anguloDialogo = motor.obterAnguloCameraGraus()
    expect(anguloDialogo).toBeGreaterThanOrEqual(45)
    expect(anguloDialogo).toBeLessThanOrEqual(55)

    const mala = cenaInicial.getObjectByName('objeto-mala-verde')!
    const materialMala = (mala.children.find(o => o instanceof THREE.Mesh) as THREE.Mesh).material as THREE.Material
    const descarteMala = vi.fn()
    materialMala.addEventListener('dispose', descarteMala)

    // Verifica orçamento 60fps para cada um dos 3 mapas e alternância da mala
    const mapasParaMedir: readonly { readonly id: MapaId; readonly x: number; readonly y: number }[] = [
      { id: 'exterior', x: 11, y: 10 },
      { id: 'interior-connolly', x: 6, y: 7 },
      { id: 'interior-lantern', x: 6, y: 5 },
    ]

    for (const alvo of mapasParaMedir) {
      estado = {
        ...estado,
        emDialogo: false,
        mostrarMala: alvo.id === 'interior-connolly' ? false : true,
        jogador: {
          mapa: alvo.id,
          x: alvo.x,
          y: alvo.y,
          direcao: 'sul',
          deX: alvo.x,
          deY: alvo.y,
          progressoPasso: 1,
          andando: false,
        },
        destinoToque: { mapa: alvo.id, x: alvo.x, y: alvo.y },
        tempoMs: 2000,
      }

      const metricas = motor.renderizarQuadro(2000)
      if (process.env.METRICAS_3D) console.log("CENA_3D " + JSON.stringify(metricas))
      expect(metricas.mapaId).toBe(alvo.id)
      expect(metricas.triangulos, `triângulos em ${alvo.id}`).toBeLessThanOrEqual(35_000)
      expect(metricas.objetosRenderizaveis, `objetos em ${alvo.id}`).toBeLessThanOrEqual(220)
      expect(metricas.pixelRatio).toBeLessThanOrEqual(2)
      expect(metricas.shadowMapTamanho).toBeLessThanOrEqual(1024)
      expect(metricas.anguloCameraGraus).toBeGreaterThanOrEqual(45)
      expect(metricas.anguloCameraGraus).toBeLessThanOrEqual(55)

      if (alvo.id === 'exterior') {
        expect(metricas.instancedMeshes).toBeGreaterThanOrEqual(8)
        expect(stub.ultimaCena?.fog).toBeInstanceOf(THREE.Fog)
      } else {
        expect(stub.ultimaCena?.fog).toBeNull()
      }
    }

    expect(descarteMala).toHaveBeenCalledOnce()

    // Pausa automática em visibilitychange e retomada limpa
    expect(motor.estaRodando()).toBe(true)
    expect(motor.estaPausado()).toBe(false)
    dom.definirHidden(true)
    dom.dispararVisibilidade()
    expect(motor.estaPausado()).toBe(true)
    expect(dom.pendentesRaf()).toBe(0)

    dom.definirHidden(false)
    dom.dispararVisibilidade()
    expect(motor.estaPausado()).toBe(false)
    expect(dom.pendentesRaf()).toBe(1)

    // Destruição completa libera renderer, RAF e cache compartilhado sem vazamentos
    motor.destruir()
    expect(motor.estaRodando()).toBe(false)
    expect(dom.pendentesRaf()).toBe(0)
    expect(stub.chamadasDispose).toBe(1)
    expect(contarCacheMateriais()).toEqual({ materiais: 0, texturas: 0 })
  })

  it('mantém o canal aberto, pés na ponte e libera buffers instanciados', () => {
    const mapa = MAPAS_DUBLIN_2D.exterior
    const construido = construirMapa3D(mapa)
    construido.grupo.updateMatrixWorld(true)
    const agua = construido.grupo.getObjectByName('ext-rio-superficie')!
    const raio = new THREE.Raycaster(new THREE.Vector3(5.5, 10, 10.5), new THREE.Vector3(0, -1, 0))
    expect(raio.intersectObject(construido.grupo, true)[0]?.object).toBe(agua)
    expect(alturaPiso3D(mapa, 11, 10)).toBeCloseTo(0.12)
    const inst = construido.grupo.getObjectByName('ext-flores-inst') as THREE.InstancedMesh
    const dispose = vi.fn()
    inst.addEventListener('dispose', dispose)
    construido.descartar()
    expect(dispose).toHaveBeenCalledOnce()
  })

  it('projeta telaParaTile via Raycaster no centro da tela para o tile do jogador e devolve null fora do mapa', () => {
    const dom = criarAmbienteDomFake(800, 600, 1)
    const stub = criarRendererStub()
    let estado: EstadoRender3D = {
      jogador: {
        mapa: 'interior-connolly',
        x: 6,
        y: 7,
        direcao: 'norte',
        deX: 6,
        deY: 7,
        progressoPasso: 1,
        andando: false,
      },
      destinoToque: null,
      mostrarMala: true,
      tempoMs: 0,
    }

    const motor = criarRender3D({
      canvas: dom.canvas,
      doc: dom.doc,
      win: dom.win,
      criarRenderer: () => stub.renderer,
      obterEstado: () => estado,
    })

    motor.redimensionar()
    motor.renderizarQuadro(0)

    // Centro exato do retângulo do canvas (left=40, top=20, 800×600 -> centro = 440, 320)
    expect(motor.telaParaTile(440, 320)).toEqual({ x: 6, y: 7 })

    // O toque na cabeça deve identificar o morador, não o piso ao fundo.
    const npc = MAPAS_DUBLIN_2D['interior-connolly'].npcs[0]
    const ponto = new THREE.Vector3(npc.x + 0.5, 0.95, npc.y + 0.5).project(stub.ultimaCamera!)
    expect(motor.telaParaTile(40 + (ponto.x + 1) * 400, 20 + (1 - ponto.y) * 300))
      .toEqual({ x: npc.x, y: npc.y })

    // Troca para o exterior em (11, 10) na Ha'penny Bridge
    estado = {
      ...estado,
      jogador: {
        mapa: 'exterior',
        x: 11,
        y: 10,
        direcao: 'sul',
        deX: 11,
        deY: 10,
        progressoPasso: 1,
        andando: false,
      },
    }
    motor.renderizarQuadro(500)
    expect(motor.telaParaTile(440, 320)).toEqual({ x: 11, y: 10 })

    // Coordenadas muito fora da área do mapa devolvem null
    expect(motor.telaParaTile(40 - 4000, 20 - 4000)).toBeNull()
    expect(motor.telaParaTile(40 + 8000, 20 + 8000)).toBeNull()

    motor.destruir()
  })

  it('mantém isolamento total (zero import de src/render/ ou public/modelos/) e CREDITOS-3D.md completo', () => {
    const dir3d = import.meta.dirname
    const modulos = ['materiais.ts', 'personagens.ts', 'cenarios.ts', 'render3d.ts']

    for (const arq of modulos) {
      const codigo = readFileSync(resolve(dir3d, arq), 'utf8')
      expect(codigo, `import proibido de src/render/ em ${arq}`).not.toMatch(
        /(?:from|import)\s*['"][^'"]*(?:src\/)?render\//,
      )
      expect(codigo, `referência proibida a public/modelos/ em ${arq}`).not.toContain('public/modelos/')
      expect(codigo, `referência proibida a .glb em ${arq}`).not.toMatch(/\.glb\b/i)
    }

    const creditosPath = resolve(dir3d, 'CREDITOS-3D.md')
    expect(existsSync(creditosPath)).toBe(true)
    const creditos = readFileSync(creditosPath, 'utf8')
    expect(creditos).toContain('CC0-1.0')
    expect(creditos).toContain('Zero assets pagos')
    expect(creditos).toContain('Nintendo')
    expect(creditos).toContain('Game Freak')
  })
})
