// Motor de renderização 3D em Three.js para a cena de Dublin estilo diorama chibi (/jogo/3d/).
// Câmera em perspectiva inclinada (46-54°, FOV 38°), sombras suaves PCFSoft (<=1024px),
// pixelRatio limitado a <=2, pausa em visibilitychange, raycast tela->tile e descarte completo.

import * as THREE from 'three'
import {
  DELTA_DIRECAO,
  alvoInterativoAFrente,
  obterMapa as obterMapaPadrao,
  obterNpcNoTile,
  obterObjetoNoTile,
  obterTile,
  type Direcao,
  type Mapa2D,
  type MapaId,
} from '../cliente2d/mapa.ts'
import {
  ESCALA_TILE_3D,
  construirMapa3D,
  alturaPiso3D,
  type Mapa3DConstruido,
} from './cenarios.ts'
import {
  PALETA_DIORAMA,
  descartarCacheMateriais,
  descartarMateriaisForaDaCena,
  obterMaterialBasico,
} from './materiais.ts'
import {
  atualizarAnimacaoChibi,
  criarMarcadorInteracao3D,
  criarPersonagemChibi,
} from './personagens.ts'

export const FOV_CAMERA_DIORAMA = 38 as const
export const PITCH_EXPLORACAO_GRAUS = 50 as const
export const PITCH_DIALOGO_GRAUS = 47 as const
export const DISTANCIA_EXTERIOR = 12.2 as const
export const DISTANCIA_INTERIOR = 10.6 as const
export const DISTANCIA_DIALOGO = 8.4 as const
export const TAMANHO_SHADOW_MAP = 1024 as const
export const PIXEL_RATIO_MAXIMO = 2 as const

export interface EstadoJogador3D {
  readonly mapa: MapaId
  readonly x: number
  readonly y: number
  readonly direcao: Direcao
  readonly deX: number
  readonly deY: number
  readonly progressoPasso: number
  readonly andando: boolean
  readonly framePasso?: 0 | 1
}

export interface DestinoToque3D {
  readonly mapa: MapaId
  readonly x: number
  readonly y: number
}

export interface EstadoRender3D {
  readonly jogador: EstadoJogador3D
  readonly destinoToque: DestinoToque3D | null
  readonly mostrarMala: boolean
  readonly opacidadeFade?: number
  readonly emDialogo?: boolean
  readonly tempoMs: number
}

export interface Renderer3DMinimo {
  readonly domElement?: HTMLCanvasElement
  shadowMap: { enabled: boolean; type: THREE.ShadowMapType }
  outputColorSpace?: string
  toneMapping?: THREE.ToneMapping
  toneMappingExposure?: number
  setPixelRatio: (value: number) => void
  getPixelRatio?: () => number
  setSize: (width: number, height: number, updateStyle?: boolean) => void
  setClearColor?: (color: THREE.ColorRepresentation, alpha?: number) => void
  render: (scene: THREE.Scene, camera: THREE.Camera) => void
  dispose: () => void
}

export interface OpcoesRender3D {
  readonly canvas: HTMLCanvasElement
  readonly obterEstado: () => EstadoRender3D
  readonly aoAtualizar?: (dtMs: number, agoraMs: number) => void
  readonly obterMapa?: (id: MapaId) => Mapa2D
  readonly criarRenderer?: (canvas: HTMLCanvasElement) => Renderer3DMinimo
  readonly doc?: Document
  readonly win?: Window | null
}

export interface MetricasCena3D {
  readonly mapaId: MapaId
  readonly triangulos: number
  readonly objetosRenderizaveis: number
  readonly instancedMeshes: number
  readonly objetosComSombra: number
  readonly triangulosComSombra: number
  readonly materiaisUnicos: number
  readonly geometriasUnicas: number
  readonly pixelRatio: number
  readonly shadowMapTamanho: number
  readonly fovGraus: number
  readonly anguloCameraGraus: number
}

export interface MotorRender3D {
  readonly iniciar: () => void
  readonly pausar: () => void
  readonly retomar: () => void
  readonly destruir: () => void
  readonly redimensionar: () => void
  readonly renderizarQuadro: (agoraMs?: number) => MetricasCena3D
  readonly estaRodando: () => boolean
  readonly estaPausado: () => boolean
  readonly telaParaTile: (clientX: number, clientY: number) => { x: number; y: number } | null
  readonly obterMetricasCena: () => MetricasCena3D
  readonly obterAnguloCameraGraus: () => number
}

let motoresAtivos = 0

/** Calcula a posição visual interpolada do jogador em coordenadas de tile. */
export function posicaoVisualJogador3D(jogador: EstadoJogador3D): { vx: number; vy: number } {
  const t = Math.max(0, Math.min(1, jogador.progressoPasso))
  return {
    vx: jogador.deX + (jogador.x - jogador.deX) * t,
    vy: jogador.deY + (jogador.y - jogador.deY) * t,
  }
}

/** Calcula o ângulo de inclinação (pitch) real da câmera em graus abaixo da horizontal. */
export function calcularPitchCameraGraus(camera: THREE.Camera): number {
  camera.updateMatrixWorld(true)
  const dir = new THREE.Vector3()
  camera.getWorldDirection(dir)
  const horizontal = Math.hypot(dir.x, dir.z)
  return Math.atan2(-dir.y, horizontal) * (180 / Math.PI)
}

function calcularTriangulosGeometria(geo: THREE.BufferGeometry): number {
  const index = geo.getIndex()
  if (index) return Math.floor(index.count / 3)
  const pos = geo.getAttribute('position')
  if (!pos) return 0
  return Math.floor(pos.count / 3)
}

/** Inspeciona a cena Three.js e computa orçamento numérico exato (triângulos reais com instâncias, draw calls). */
export function medirCena3D(
  cena: THREE.Object3D,
  mapaId: MapaId,
  meta: {
    readonly pixelRatio: number
    readonly shadowMapTamanho: number
    readonly fovGraus: number
    readonly anguloCameraGraus: number
  },
): MetricasCena3D {
  let triangulos = 0
  let objetosRenderizaveis = 0
  let instancedMeshes = 0
  let objetosComSombra = 0
  let triangulosComSombra = 0
  const materiais = new Set<THREE.Material>()
  const geometrias = new Set<THREE.BufferGeometry>()

  cena.traverse(obj => {
    if (obj instanceof THREE.Mesh) {
      objetosRenderizaveis++
      const ehInstanciado = obj instanceof THREE.InstancedMesh
      if (ehInstanciado) instancedMeshes++
      const qtdInstancias = ehInstanciado ? obj.count : 1
      const tris = calcularTriangulosGeometria(obj.geometry) * qtdInstancias
      triangulos += tris
      if (obj.castShadow) {
        objetosComSombra++
        triangulosComSombra += tris
      }
      geometrias.add(obj.geometry)
      if (Array.isArray(obj.material)) {
        for (const m of obj.material) materiais.add(m)
      } else if (obj.material) {
        materiais.add(obj.material)
      }
    }
  })

  return {
    mapaId,
    triangulos,
    objetosRenderizaveis,
    instancedMeshes,
    objetosComSombra,
    triangulosComSombra,
    materiaisUnicos: materiais.size,
    geometriasUnicas: geometrias.size,
    pixelRatio: meta.pixelRatio,
    shadowMapTamanho: meta.shadowMapTamanho,
    fovGraus: meta.fovGraus,
    anguloCameraGraus: meta.anguloCameraGraus,
  }
}

interface AlvoBolha3D {
  readonly x: number
  readonly y: number
  readonly alturaBase: number
  readonly simbolo: '…' | '!' | '?'
}

function encontrarAlvoBolha3D(mapa: Mapa2D, jogador: EstadoJogador3D, mostrarMala: boolean): AlvoBolha3D | null {
  const frente = alvoInterativoAFrente(mapa, jogador.x, jogador.y, jogador.direcao)
  if (frente) {
    if (frente.tipo === 'npc') return { x: frente.npc.x, y: frente.npc.y, alturaBase: 1.48, simbolo: '…' }
    if (frente.tipo === 'objeto' && mostrarMala) {
      return { x: frente.objeto.x, y: frente.objeto.y, alturaBase: 0.96, simbolo: '!' }
    }
    if (frente.tipo === 'placa') return { x: frente.placa.x, y: frente.placa.y, alturaBase: 1.32, simbolo: '?' }
  }

  const direcoes: readonly Direcao[] = ['norte', 'sul', 'leste', 'oeste']
  for (const dir of direcoes) {
    const { dx, dy } = DELTA_DIRECAO[dir]
    const nx = jogador.x + dx
    const ny = jogador.y + dy
    const npc = obterNpcNoTile(mapa, nx, ny)
    if (npc) return { x: npc.x, y: npc.y, alturaBase: 1.48, simbolo: '…' }
    const obj = obterObjetoNoTile(mapa, nx, ny)
    if (obj && mostrarMala) return { x: obj.x, y: obj.y, alturaBase: 0.96, simbolo: '!' }
    if (obterTile(mapa, nx, ny) === 'balcao') {
      const npcAtras = obterNpcNoTile(mapa, nx + dx, ny + dy)
      if (npcAtras) return { x: npcAtras.x, y: npcAtras.y, alturaBase: 1.48, simbolo: '…' }
    }
  }
  return null
}

function criarRendererPadrao(canvas: HTMLCanvasElement): Renderer3DMinimo {
  return new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  })
}

/** Cria o motor 3D completo de Dublin com câmera diorama, iluminação suave, raycast e loop pausável. */
export function criarRender3D(opcoes: OpcoesRender3D): MotorRender3D {
  const { canvas, obterEstado, aoAtualizar } = opcoes
  const obterMapa = opcoes.obterMapa ?? obterMapaPadrao
  const doc = opcoes.doc ?? (typeof document !== 'undefined' ? document : undefined)
  const win = opcoes.win !== undefined ? opcoes.win : (doc?.defaultView ?? (typeof window !== 'undefined' ? window : null))

  const renderer = (opcoes.criarRenderer ?? criarRendererPadrao)(canvas)
  motoresAtivos++
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace
  if ('toneMapping' in renderer) renderer.toneMapping = THREE.LinearToneMapping
  if ('toneMappingExposure' in renderer) renderer.toneMappingExposure = 1.02

  const cena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV_CAMERA_DIORAMA, 16 / 9, 0.5, 110)

  // --- Iluminação suave estilo diorama ensolarado ---
  const luzHemisferica = new THREE.HemisphereLight(0xe4f5ff, 0x73ac59, 1.05)
  cena.add(luzHemisferica)

  const luzSolar = new THREE.DirectionalLight(0xfff4d8, 1.42)
  luzSolar.castShadow = true
  luzSolar.shadow.mapSize.set(TAMANHO_SHADOW_MAP, TAMANHO_SHADOW_MAP)
  luzSolar.shadow.camera.left = -9.5
  luzSolar.shadow.camera.right = 9.5
  luzSolar.shadow.camera.top = 9.5
  luzSolar.shadow.camera.bottom = -9.5
  luzSolar.shadow.camera.near = 1.0
  luzSolar.shadow.camera.far = 36.0
  luzSolar.shadow.bias = -0.0006
  luzSolar.shadow.normalBias = 0.025
  cena.add(luzSolar)
  cena.add(luzSolar.target)

  const luzPreenchimento = new THREE.DirectionalLight(0xb8dcff, 0.34)
  luzPreenchimento.position.set(-10, 9, -8)
  cena.add(luzPreenchimento)

  const neblinaExterior = new THREE.Fog(PALETA_DIORAMA.neblinaExterior, 22, 48)
  const corCeuExterior = new THREE.Color(PALETA_DIORAMA.ceuExterior)
  const corFundoInterior = new THREE.Color(PALETA_DIORAMA.fundoInterior)

  // --- Jogador chibi + indicador de destino + bolha 3D ---
  const chibiJogador = criarPersonagemChibi('jogador')
  cena.add(chibiJogador.grupo)

  const geoAnelDestino = new THREE.RingGeometry(0.28, 0.42, 24)
  geoAnelDestino.rotateX(-Math.PI / 2)
  const matAnelDestino = obterMaterialBasico('render-anel-destino', {
    color: PALETA_DIORAMA.destaqueToque,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const anelDestino = new THREE.Mesh(geoAnelDestino, matAnelDestino)
  anelDestino.name = 'indicador-destino-toque'
  anelDestino.visible = false
  cena.add(anelDestino)

  const marcadorInteracao = criarMarcadorInteracao3D()
  cena.add(marcadorInteracao.grupo)

  // Raycaster reutilizado sem alocações por clique
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const planoChao = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const pontoImpacto = new THREE.Vector3()

  // Estado interno do loop e da câmera
  let rodando = false
  let pausado = false
  let destruido = false
  let rafId: number | null = null
  let ultimoTs = 0
  let pixelRatioAtual = 1
  let mapaConstruido: Mapa3DConstruido | null = null
  let cameraInicializada = false
  let metricasSujas = true

  const alvoCameraAtual = new THREE.Vector3(0, 0, 0)
  let distanciaAtual: number = DISTANCIA_INTERIOR
  let pitchAtualGraus: number = PITCH_EXPLORACAO_GRAUS
  let ultimasMetricas: MetricasCena3D = {
    mapaId: 'interior-connolly',
    triangulos: 0,
    objetosRenderizaveis: 0,
    instancedMeshes: 0,
    objetosComSombra: 0,
    triangulosComSombra: 0,
    materiaisUnicos: 0,
    geometriasUnicas: 0,
    pixelRatio: 1,
    shadowMapTamanho: TAMANHO_SHADOW_MAP,
    fovGraus: FOV_CAMERA_DIORAMA,
    anguloCameraGraus: PITCH_EXPLORACAO_GRAUS,
  }

  const aplicarAtmosferaMapa = (mapa: Mapa2D) => {
    if (mapa.externo) {
      cena.background = corCeuExterior
      cena.fog = neblinaExterior
      luzHemisferica.color.setHex(0xe4f5ff)
      luzHemisferica.groundColor.setHex(0x73ac59)
      luzHemisferica.intensity = 1.05
      luzSolar.color.setHex(0xfff4d8)
      luzSolar.intensity = 1.42
      renderer.setClearColor?.(PALETA_DIORAMA.ceuExterior, 1)
    } else {
      cena.background = corFundoInterior
      cena.fog = null
      luzHemisferica.color.setHex(0xfff3de)
      luzHemisferica.groundColor.setHex(0x886a4c)
      luzHemisferica.intensity = 1.0
      luzSolar.color.setHex(0xffe9c2)
      luzSolar.intensity = 1.28
      renderer.setClearColor?.(PALETA_DIORAMA.fundoInterior, 1)
    }
  }

  const garantirMapa = (mapaId: MapaId): Mapa3DConstruido => {
    if (mapaConstruido && mapaConstruido.mapa.id === mapaId) {
      return mapaConstruido
    }
    if (mapaConstruido) {
      cena.remove(mapaConstruido.grupo)
      mapaConstruido.descartar()
      mapaConstruido = null
    }
    const mapa = obterMapa(mapaId)
    mapaConstruido = construirMapa3D(mapa)
    cena.add(mapaConstruido.grupo)
    // O cache é global; só podar com um único motor para não invalidar outra cena.
    if (motoresAtivos === 1) descartarMateriaisForaDaCena(cena)
    aplicarAtmosferaMapa(mapa)
    cameraInicializada = false
    metricasSujas = true
    return mapaConstruido
  }

  const atualizarCameraELuzes = (
    worldX: number,
    worldZ: number,
    mapa: Mapa2D,
    emDialogo: boolean,
    dtSec: number,
  ) => {
    const distAlvo = emDialogo
      ? DISTANCIA_DIALOGO
      : mapa.externo
        ? DISTANCIA_EXTERIOR
        : DISTANCIA_INTERIOR
    const pitchAlvo = emDialogo ? PITCH_DIALOGO_GRAUS : PITCH_EXPLORACAO_GRAUS

    if (!cameraInicializada || dtSec <= 0) {
      alvoCameraAtual.set(worldX, 0, worldZ)
      distanciaAtual = distAlvo
      pitchAtualGraus = pitchAlvo
      cameraInicializada = true
    } else {
      const fator = 1 - Math.exp(-10 * dtSec)
      alvoCameraAtual.x = THREE.MathUtils.lerp(alvoCameraAtual.x, worldX, fator)
      alvoCameraAtual.y = 0
      alvoCameraAtual.z = THREE.MathUtils.lerp(alvoCameraAtual.z, worldZ, fator)
      distanciaAtual = THREE.MathUtils.lerp(distanciaAtual, distAlvo, fator)
      pitchAtualGraus = THREE.MathUtils.lerp(pitchAtualGraus, pitchAlvo, fator)
    }

    const pitchRad = THREE.MathUtils.degToRad(pitchAtualGraus)
    const offsetY = Math.sin(pitchRad) * distanciaAtual
    const offsetZ = Math.cos(pitchRad) * distanciaAtual

    camera.position.set(alvoCameraAtual.x, alvoCameraAtual.y + offsetY, alvoCameraAtual.z + offsetZ)
    camera.lookAt(alvoCameraAtual)
    camera.updateMatrixWorld(true)

    // Mantém frustum da sombra centralizado ao redor do jogador para máxima nitidez
    luzSolar.position.set(alvoCameraAtual.x + 8.5, 15.0, alvoCameraAtual.z + 6.5)
    luzSolar.target.position.set(alvoCameraAtual.x, 0, alvoCameraAtual.z)
    luzSolar.target.updateMatrixWorld(true)
  }

  const redimensionar = () => {
    if (destruido) return
    const dprBruto = win?.devicePixelRatio ?? 1
    pixelRatioAtual = Math.max(1, Math.min(PIXEL_RATIO_MAXIMO, dprBruto))
    const larguraCss = Math.max(1, Math.floor(canvas.clientWidth || win?.innerWidth || 640))
    const alturaCss = Math.max(1, Math.floor(canvas.clientHeight || win?.innerHeight || 360))

    metricasSujas = true
    camera.aspect = larguraCss / alturaCss
    camera.updateProjectionMatrix()

    renderer.setPixelRatio(pixelRatioAtual)
    renderer.setSize(larguraCss, alturaCss, false)
  }

  let ultimoTempoQuadroMs = 0

  const renderizarQuadro = (agoraMs?: number): MetricasCena3D => {
    if (destruido) return ultimasMetricas

    const estado = obterEstado()
    const tempoAtual = agoraMs !== undefined ? agoraMs : estado.tempoMs
    const dtSec = ultimoTempoQuadroMs > 0
      ? Math.min(0.1, Math.max(0, (tempoAtual - ultimoTempoQuadroMs) / 1000))
      : 0
    ultimoTempoQuadroMs = tempoAtual

    const atual = garantirMapa(estado.jogador.mapa)
    atual.definirVisibilidadeMala(estado.mostrarMala)

    const { vx, vy } = posicaoVisualJogador3D(estado.jogador)
    const worldX = (vx + 0.5) * ESCALA_TILE_3D
    const worldZ = (vy + 0.5) * ESCALA_TILE_3D
    const alturaPisoJogador = THREE.MathUtils.lerp(
      alturaPiso3D(atual.mapa, estado.jogador.deX, estado.jogador.deY),
      alturaPiso3D(atual.mapa, estado.jogador.x, estado.jogador.y),
      THREE.MathUtils.clamp(estado.jogador.progressoPasso, 0, 1),
    )

    chibiJogador.grupo.position.set(worldX, alturaPisoJogador, worldZ)
    atualizarAnimacaoChibi(chibiJogador, {
      andando: estado.jogador.andando,
      direcao: estado.jogador.direcao,
      tempoMs: tempoAtual,
      dtSec,
      giroInstantaneo: !cameraInicializada,
    })

    // Anel 3D pulsante no tile de destino ao tocar para andar
    const dest = estado.destinoToque
    if (dest && dest.mapa === atual.mapa.id) {
      anelDestino.visible = true
      const pulso = 0.88 + Math.sin(tempoAtual * 0.008) * 0.14
      anelDestino.position.set(dest.x + 0.5, alturaPiso3D(atual.mapa, dest.x, dest.y) + 0.012, dest.y + 0.5)
      anelDestino.scale.set(pulso, pulso, pulso)
      matAnelDestino.opacity = 0.65 + Math.sin(tempoAtual * 0.008) * 0.25
    } else {
      anelDestino.visible = false
    }

    // Bolha 3D flutuante suave sobre NPC, mala verde ou placa interativa
    const alvoBolha = encontrarAlvoBolha3D(atual.mapa, estado.jogador, estado.mostrarMala)
    if (alvoBolha && !estado.emDialogo) {
      marcadorInteracao.definirAlvo(
        true,
        alvoBolha.simbolo,
        alvoBolha.x + 0.5,
        alvoBolha.alturaBase,
        alvoBolha.y + 0.5,
        tempoAtual,
      )
    } else {
      marcadorInteracao.definirAlvo(false, '…', 0, 0, 0, tempoAtual)
    }

    atual.atualizarAnimacao(tempoAtual, dtSec)
    atualizarCameraELuzes(worldX, worldZ, atual.mapa, Boolean(estado.emDialogo), dtSec)

    renderer.render(cena, camera)

    if (metricasSujas) {
      metricasSujas = false
      ultimasMetricas = medirCena3D(cena, atual.mapa.id, {
        pixelRatio: pixelRatioAtual,
        shadowMapTamanho: TAMANHO_SHADOW_MAP,
        fovGraus: camera.fov,
        anguloCameraGraus: pitchAtualGraus,
      })
    } else if (ultimasMetricas.anguloCameraGraus !== pitchAtualGraus) {
      ultimasMetricas = { ...ultimasMetricas, anguloCameraGraus: pitchAtualGraus }
    }
    return ultimasMetricas
  }

  const raf = win?.requestAnimationFrame?.bind(win) ?? globalThis.requestAnimationFrame
  const caf = win?.cancelAnimationFrame?.bind(win) ?? globalThis.cancelAnimationFrame
  const agendarProximo = () => {
    if (!rodando || pausado || destruido) return
    if (typeof raf !== 'function') return
    rafId = raf(ts => {
      rafId = null
      if (!rodando || pausado || destruido) return
      const dtMs = ultimoTs > 0 ? Math.min(64, Math.max(0, ts - ultimoTs)) : 16
      ultimoTs = ts
      aoAtualizar?.(dtMs, ts)
      renderizarQuadro(ts)
      agendarProximo()
    })
  }

  const cancelarRaf = () => {
    if (rafId === null) return
    if (typeof caf === 'function') caf(rafId)
    rafId = null
  }

  const aoVisibilidade = () => {
    if (doc?.hidden) {
      pausar()
    } else if (rodando && !destruido) {
      retomar()
    }
  }

  const aoResize = () => {
    redimensionar()
    if (!pausado) renderizarQuadro()
  }

  const iniciar = () => {
    if (rodando || destruido) return
    rodando = true
    pausado = Boolean(doc?.hidden)
    ultimoTs = 0
    redimensionar()
    renderizarQuadro()
    win?.addEventListener('resize', aoResize)
    doc?.addEventListener('visibilitychange', aoVisibilidade)
    if (!pausado) agendarProximo()
  }

  const pausar = () => {
    pausado = true
    ultimoTs = 0
    cancelarRaf()
  }

  const retomar = () => {
    if (!rodando || destruido) return
    if (!pausado && rafId !== null) return
    pausado = false
    ultimoTs = 0
    renderizarQuadro()
    agendarProximo()
  }

  const destruir = () => {
    if (destruido) return
    destruido = true
    rodando = false
    pausado = true
    cancelarRaf()
    win?.removeEventListener('resize', aoResize)
    doc?.removeEventListener('visibilitychange', aoVisibilidade)

    if (mapaConstruido) {
      cena.remove(mapaConstruido.grupo)
      mapaConstruido.descartar()
      mapaConstruido = null
    }
    cena.remove(chibiJogador.grupo)
    chibiJogador.descartar()

    cena.remove(anelDestino)
    geoAnelDestino.dispose()

    cena.remove(marcadorInteracao.grupo)
    marcadorInteracao.descartar()

    luzSolar.shadow.map?.dispose()
    renderer.dispose()

    motoresAtivos = Math.max(0, motoresAtivos - 1)
    if (motoresAtivos === 0) {
      descartarCacheMateriais()
    }
  }

  const telaParaTile = (clientX: number, clientY: number): { x: number; y: number } | null => {
    if (destruido) return null
    const estado = obterEstado()
    const atual = garantirMapa(estado.jogador.mapa)
    if (!cameraInicializada) {
      const { vx, vy } = posicaoVisualJogador3D(estado.jogador)
      atualizarCameraELuzes(vx + 0.5, vy + 0.5, atual.mapa, Boolean(estado.emDialogo), 0)
    }

    const rect = canvas.getBoundingClientRect?.() ?? {
      left: 0,
      top: 0,
      width: canvas.clientWidth || canvas.width || 640,
      height: canvas.clientHeight || canvas.height || 360,
    }
    if (rect.width <= 0 || rect.height <= 0) return null

    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1

    camera.updateMatrixWorld(true)
    raycaster.setFromCamera(ndc, camera)

    // Tocar no rosto do morador não equivale a tocar no piso atrás dele.
    atual.grupo.updateMatrixWorld(true)
    const alvos: THREE.Object3D[] = [...atual.npcs.values()].map(npc => npc.grupo)
    if (estado.mostrarMala && atual.malaGrupo) alvos.push(atual.malaGrupo)
    alvos.push(...atual.placasGrupos)
    for (const hit of raycaster.intersectObjects(alvos, true)) {
      let raiz = hit.object
      while (raiz.parent && raiz.parent !== atual.grupo) raiz = raiz.parent
      if (!alvos.includes(raiz)) continue
      if (atual.placasGrupos.includes(raiz)) {
        if (raiz instanceof THREE.InstancedMesh && hit.instanceId !== undefined) {
          const placa = atual.mapa.placas[hit.instanceId]
          if (placa) return { x: placa.x, y: placa.y }
        }
        // Placas internas podem compartilhar um painel físico (partidas).
        const placa = atual.mapa.placas.reduce((melhor, p) =>
          Math.hypot(p.x + 0.5 - hit.point.x, p.y + 0.5 - hit.point.z) <
          Math.hypot(melhor.x + 0.5 - hit.point.x, melhor.y + 0.5 - hit.point.z) ? p : melhor)
        return { x: placa.x, y: placa.y }
      }
      return { x: Math.floor(raiz.position.x), y: Math.floor(raiz.position.z) }
    }
    const acerto = raycaster.ray.intersectPlane(planoChao, pontoImpacto)
    if (!acerto) return null

    const tx = Math.floor(pontoImpacto.x / ESCALA_TILE_3D)
    const ty = Math.floor(pontoImpacto.z / ESCALA_TILE_3D)
    if (tx < 0 || ty < 0 || tx >= atual.mapa.largura || ty >= atual.mapa.altura) {
      return null
    }
    return { x: tx, y: ty }
  }

  return {
    iniciar,
    pausar,
    retomar,
    destruir,
    redimensionar,
    renderizarQuadro,
    estaRodando: () => rodando,
    estaPausado: () => pausado,
    telaParaTile,
    obterMetricasCena: () => ultimasMetricas,
    obterAnguloCameraGraus: () => calcularPitchCameraGraus(camera),
  }
}
