// Render de rua em terceira pessoa (T-02, T-05). Só lê o estado do jogo; não decide nada.
import { agoraJogo } from '../core/tempo.ts'
import * as THREE from 'three'
import type { OrderSceneProp } from '../core/encomendas.ts'
import type { Game, State as GameState } from '../core/game.ts'
import { interlocutor, npcRotina } from '../core/game.ts'
import type { EstadoRotina } from '../core/ronda.ts'
import { isBlocked, type MapData } from '../core/map.ts'
import type { CityContent, Vec } from '../core/types.ts'

import { escala, wallHeight } from '../core/escala.ts'
import { benchSeat, shopCounter } from '../core/ambiente.ts'
import { buildingSolids, type Solid } from '../core/entrada.ts'
import { pavilhoes } from '../core/estacoes.ts'
import { ESTACOES_VISUAIS } from '../content/estacoes.ts'
import { facade } from './facade.ts'
import { person, updatePlayer } from './person.ts'
import { animador, type Animar } from './animador.ts'
import { bicicleta, ciclista, medidas, type Bicicleta, type Ciclista } from './bicicleta.ts'
import { novaAcao, type EstadoAcao } from '../core/acao.ts'
import { alcance, cenaMultidao } from './multidao.ts'
import { vivacidade, jeitos, type Vivacidade } from './vivacidade.ts'
import { criarCorrenteza, type PoseAtividadeNpc } from './atividade-correnteza.ts'
import {
  atividadeVisual, detalheFachadaDe, multidaoDoMapa, npcsVisuais, objetoMaoDe,
  orientacaoInicial, poseAtividadeNpc, workClock,
} from './pacote.ts'
import { comportamento, sementeDe, type Gesto, type Perfil } from '../core/comportamento.ts'
import { elenco, estilosAndar, type Papel } from '../content/elenco.ts'
import { streetCamera } from './camera.ts'
import * as ambienteMod from './ambiente.ts'
import { correnteza, materialAgua, montarAmbiente, texturaChao } from './ambiente.ts'
import { montarHorizonte } from './horizonte.ts'
import { montarRuas } from './ruas.ts'
import { machiya, telhadoJapones, templo, torii } from './japao.ts'
import { arcoCairo, casaCairo, mesquita } from './egito.ts'
import { aplicarDirecao } from './rtl.ts'
import { lojaXian, mesquitaXian, paifang, quiosque, telhadoChines, torreTambor } from './china.ts'
import { casaGeorgiana, galeriaDublin, ponteDublin, porticoDublin, pubDublin, torreDublin } from './irlanda.ts'
import { bordasDaAgua, espumaBordas } from './espuma.ts'
import * as modeloMod from './modelo.ts'
import {
  ajustarMateriais,
  ator,
  casaNaVaga,
  marco,
  objeto,
  usarPreparoGpu,
  usarRecorte,
  type Ator,
  type OpcoesCarregar,
} from './modelo.ts'
import { montarEstacoes } from './estacao.ts'
import { filaGpu, perfilLeve, texturasDe, type FilaGpu } from './gpu.ts'
import { criarErroAborto, descartarArvore, ehErroAborto } from './descarte.ts'
import {
  planejarOndasCidade,
  candidatasIncrementais,
  priorizarPendentes,
  type OpcoesOndasCarga,
} from '../core/ondas-carga.ts'

/** Lê um export opcional sem disparar erro em mocks enxutos de testes antigos (Vitest lança no trap `get`). */
function exportOpcional<T>(mod: object, chave: string): T | undefined {
  try {
    return Object.prototype.hasOwnProperty.call(mod, chave) ? (mod as Record<string, T>)[chave] : undefined
  } catch {
    return undefined
  }
}
import { casario, giroPara } from '../core/casario.ts'
import { trabalho } from '../core/trabalho.ts'
import {
  createInteriorManager,
  defaultReturnHeading,
  extractExitHeading,
  extractInteriorSession,
  extractMapInteriors,
  type ActiveInterior,
  type InteriorBuildOptions,
  type InteriorDef,
} from './interior.ts'

/** Gira devagar até o ângulo alvo pelo menor caminho (sem estalo de 180°). */
function virar(o: THREE.Object3D, alvo: number, dt: number, taxa = 8) {
  const d = Math.atan2(Math.sin(alvo - o.rotation.y), Math.cos(alvo - o.rotation.y))
  o.rotation.y += d * (1 - Math.exp(-taxa * dt))
}

export type SceneLoadStage = 'mapa' | 'texturas' | 'geometria' | 'personagens' | 'gpu' | 'pronto'

export interface SceneLoadProgress {
  loaded: number
  total: number
  ratio: number
  stage: SceneLoadStage
  warm: boolean
}

export interface SceneReadyInfo {
  cityId: string
  loaded: number
  total: number
  warm: boolean
  elapsedMs: number
  modelos: string[]
}

export interface SceneMemoryMetrics {
  geometries: number
  textures: number
  programs: number
  cacheModelos: number
}

export interface ContagemOnda {
  prontos: number
  total: number
  carregando: number
  falhas: number
  concluida: boolean
}

export interface EstadoOndasView {
  inicial: ContagemOnda
  corredor: ContagemOnda
  resto: ContagemOnda
  /** Bonecos geométricos provisórios de personagens com `.glb` atualmente visíveis (sempre 0). */
  provisoriosVisiveis: number
  multidaoIniciada: boolean
}

export interface CreateViewOptions {
  /** Reutiliza um WebGLRenderer único entre cidades (não descartado por `view.dispose()`). */
  renderer?: THREE.WebGLRenderer
  /** Estado de ação do herói compartilhado entre cidades (ui/acoes-heroi.ts guarda a referência). */
  acaoHeroi?: View['acaoHeroi']
  /** Emite progresso monotônico real (0..1) durante o pré-carregamento da cidade. */
  onProgress?: (p: SceneLoadProgress) => void
  /** Cancela o pré-carregamento em curso (rejeita `view.ready` com AbortError). */
  signal?: AbortSignal
  /** Quando true (padrão), falhas de rede em assets críticos rejeitam `view.ready`. */
  aguardarCriticos?: boolean
  /** Quando false, desativa o fatiamento em ondas e carrega toda a cidade na onda inicial (padrão: true). */
  ondas?: boolean
  /** Modelos extras a manter no cache ao descartar esta cidade (ex.: assets já conhecidos do destino). */
  manterNoCacheAoDescartar?: Iterable<string>
}

/** Cria o WebGLRenderer compartilhado entre cidades (injetado em `createView(..., { renderer })`). */
export function criarRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  return new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
}

/** Modelos compartilhados entre todas as cidades (herói + pacotes de animação comuns). */
export const MODELOS_COMPARTILHADOS: ReadonlySet<string> = new Set([
  elenco.heroi.modelo,
  ...elenco.heroi.clipes,
  'anim/mulher',
])

/** Texturas já inicializadas por instância de WebGLRenderer (evita re-upload redundante em recarga quente). */
const texturasNaGpuPorRenderer = new WeakMap<THREE.WebGLRenderer, WeakSet<THREE.Texture>>()

/** Clipes efetivamente usados por um papel (evita transferir dezenas de clipes ociosos por NPC). */
function clipesDoPapel(papel?: Papel, extras?: readonly string[]): string[] | undefined {
  if (!papel) return undefined
  const lista = [...Object.values(papel.gestos).flat(), ...(extras ?? [])]
  return lista.length ? [...new Set(lista)] : undefined
}

const GESTOS_LOCOMOCAO: readonly Gesto[] = ['andar', 'correr', 'apressado', 'saltitar', 'carregar']
function clipesLocomocaoDoPapel(papel?: Papel): string[] {
  if (!papel) return []
  return [...new Set(GESTOS_LOCOMOCAO.flatMap(g => papel.gestos[g] ?? []))]
}

function opcoesPlanoOndas(forcarTudoInicial = false): OpcoesOndasCarga {
  return {
    forcarTudoInicial,
    modelosHeroi: [elenco.heroi.modelo, ...elenco.heroi.clipes],
    resolverModeloEstacao: id => ESTACOES_VISUAIS[id]?.modelo,
    resolverModelosNpc: n => {
      if (!n.modelo) return []
      const papel: Papel | undefined = (elenco as Record<string, Papel>)[n.id] ?? Object.values(elenco).find(e => e.modelo === n.modelo)
      const out = [papel?.modelo ?? n.modelo, ...(papel?.clipes ?? [])]
      const mao = objetoMaoDe(n)
      if (mao) out.push(mao.nome)
      return out
    },
  }
}

/** Modelos .glb necessários apenas para a onda inicial (1º enquadramento) de uma cidade. */
export function modelosIniciaisDaCidade(map: MapData, city: CityContent): Set<string> {
  return new Set(planejarOndasCidade(map, city, opcoesPlanoOndas(false)).modelosPorOnda.inicial)
}

/** Lista determinística de todos os modelos .glb críticos necessários para exibir uma cidade sem pop-in. */
export function modelosCriticosDaCidade(map: MapData, city: CityContent): Set<string> {
  const nomes = new Set<string>([elenco.heroi.modelo, ...elenco.heroi.clipes])
  for (const o of map.boxes) {
    if (o.modelo) nomes.add(o.modelo.nome)
    if (detalheFachadaDe(o) === 'padaria-vitrine') { nomes.add('hug_brezel'); nomes.add('baker_basket') }
  }
  for (const e of map.enfeites ?? []) nomes.add(e.nome)
  for (const v of casario(map)) nomes.add(v.modelo)
  for (const p of map.props) if (p.modelo) nomes.add(p.modelo.nome)
  for (const { id } of pavilhoes(map)) {
    const m = ESTACOES_VISUAIS[id]?.modelo
    if (m) nomes.add(m)
  }
  for (const n of city.npcs) {
    if (!n.modelo) continue
    const papel: Papel | undefined = (elenco as Record<string, Papel>)[n.id] ?? Object.values(elenco).find(e => e.modelo === n.modelo)
    nomes.add(papel?.modelo ?? n.modelo)
    for (const c of papel?.clipes ?? []) nomes.add(c)
    const mao = objetoMaoDe(n)
    if (mao) nomes.add(mao.nome)
  }
  return nomes
}

export interface View {
  renderer: THREE.WebGLRenderer
  /** Modelos pintados das estações ainda chegando (true = trocou a casca); o pré-carregador de cena espera estas. */
  carregamentosEstacoes?: Promise<boolean>[]
  /** Resolve somente após mapa caminhável, texturas, geometria, estações, personagens/animações e preparo GPU concluírem. */
  ready: Promise<SceneReadyInfo>
  /** Inscreve um ouvinte de progresso real (recebe imediatamente o último estado). Devolve função para cancelar. */
  onProgress(cb: (p: SceneLoadProgress) => void): () => void
  /** Sincroniza câmera, ambiente e poses iniciais e renderiza o 1º quadro jogável antes de revelar a cena. */
  prepararPrimeiroQuadro(g: Game): Promise<void>
  /** Descarta cena, ambiente, horizonte, multidão, interiores e modelos exclusivos da cidade (preserva renderer injetado). */
  dispose(manterModelos?: ReadonlySet<string>, manterTexturas?: ReadonlySet<string>): string[]
  /** Métricas instantâneas de GPU (`renderer.info.memory`) e cache de modelos GLB. */
  metricasMemoria(): SceneMemoryMetrics
  /** Estado leve das 3 ondas de carregamento e auditoria de bonecos provisórios visíveis (sempre 0). */
  estadoOndas(): EstadoOndasView
  draw(g: Game, dt: number): void
  referenceFrame(): { fraction: number; visible: boolean }
  orbit(dx: number, dy: number): void
  movement(right: number, forward: number): Vec
  resize(): void
  pick(clientX: number, clientY: number): Vec | null
  project(p: Vec, y: number): { x: number; y: number; visible: boolean }
  /** para onde o herói olha (unitário, plano do chão) */
  frente(): Vec
  /** duração do clipe que toca um gesto do herói (s), para a ação durar o mesmo que a animação */
  duracaoGesto(g: Gesto): number | undefined
  /** quantos figurantes estão animando agora */
  multidao(): number
  /** personagens com pose/animação rodando no último quadro da rua (recorte mobile por distância) */
  animando(): { moradores: number; figurantes: number; total: number }
  /** onde cada morador com fala está desenhado agora (para minimapa e HUD) */
  moradores(): { id: string; pos: Vec }[]
  /** ações do herói (src/core/acao.ts), atualizadas pelo main antes de desenhar */
  acaoHeroi: { estado: EstadoAcao; quadro: { altura: number; avanco: number; progresso: number }; campainhaEm: number }
  /** destaque do Guia (#612): ponto no chão marcado por anel azul/ouro pulsante (null apaga) */
  destaqueGuia: Vec | null
}

/** Onde desenhar o destaque do Guia: o do main (`view.destaqueGuia`) ou o do núcleo (`state.guideHighlight.at`). */
export function pontoDestaqueGuia(state: unknown, doMain: Vec | null): Vec | null {
  if (doMain) return doMain
  const at = (state as { guideHighlight?: { at?: Vec } | null } | null)?.guideHighlight?.at
  return at && Number.isFinite(at.x) && Number.isFinite(at.z) ? at : null
}

function solidMesh(v: Solid, mat: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(v.w, v.top - v.bottom, v.d), mat)
  mesh.position.set(v.x, (v.bottom + v.top) / 2, v.z)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** Esconde todo o desenho simples (greybox) de um prédio quando o modelo pintado (.glb) chega pelo `name`:
 * malhas, instâncias (muxarabi, platibanda) e subgrupos (minarete). Os objetos continuam na cena (picking/oclusão). */
/** Perfil de quem não tem papel no elenco (boneco simples): respira, olha em volta, cumprimenta, conversa. */
const PERFIL_SIMPLES: Perfil = {
  ocioso: [
    { gesto: 'ocioso', dur: [3, 6], peso: 3 }, { gesto: 'olhar', dur: [2, 4], peso: 2 },
    { gesto: 'cocar', dur: [1.5, 2.5], peso: 1 }, { gesto: 'telefone', dur: [3, 5], peso: 1 },
  ],
  conversa: ['falar', 'ouvir', 'concordar'],
  cumprimento: ['acenar'],
  andar: ['andar'],
  raioNotar: 4,
  intervaloCumprimento: 25,
}

function preservadoComModelo(obj: THREE.Object3D, raiz: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj
  while (cur && cur !== raiz) {
    if (cur.userData?.preservarComModelo === true) return true
    cur = cur.parent
  }
  return false
}

export function esconderDesenho(grupo: THREE.Object3D) {
  grupo.traverse(x => {
    if (x === grupo || (x as THREE.Group).isGroup) return
    if (preservadoComModelo(x, grupo)) return
    x.visible = false
  })
}

function gableRoof(w: number, d: number, h: number, color: string) {
  // prisma triangular ao longo do maior lado
  const along = w >= d
  const span = along ? d : w, len = along ? w : d
  const s = new THREE.Shape()
  s.moveTo(-span / 2 - 0.3, 0); s.lineTo(span / 2 + 0.3, 0); s.lineTo(0, h); s.closePath()
  const geo = new THREE.ExtrudeGeometry(s, { depth: len + 0.4, bevelEnabled: false })
  geo.translate(0, 0, -(len + 0.4) / 2)
  if (along) geo.rotateY(Math.PI / 2)
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true }))
}

export function textSign(text: string, w: number, h: number, bg: string, fg: string) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: bg, roughness: 0.8 }))
  }
  const c = document.createElement('canvas')
  c.width = 512; c.height = Math.round(512 * h / w)
  const x = c.getContext('2d')
  if (!x) return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: bg, roughness: 0.8 }))
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height)
  x.fillStyle = fg; x.font = `bold ${Math.round(c.height * 0.55)}px Georgia, serif`
  x.textAlign = 'center'; x.textBaseline = 'middle'
  aplicarDirecao(x, text) // placa em árabe (Cairo) corre da direita para a esquerda
  x.fillText(text, c.width / 2, c.height / 2 + 2)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }))
}

// Um mesmo objeto pode ser declarado no mapa, no spot ou em ambos.
export function accordionCasePositions(map: MapData, city: CityContent): Vec[] {
  const positions: Vec[] = []
  const add = (p: Vec) => {
    if (!positions.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 0.6)) positions.push({ x: p.x, z: p.z })
  }
  for (const p of map.props) if (p.kind === 'estojo') add(p)
  for (const sp of city.spots ?? []) if (sp.kind === 'estojo-acordeao') add(sp.at)
  return positions
}

export function accordionCase(x: number, z: number) {
  const g = new THREE.Group()
  const leather = new THREE.MeshStandardMaterial({ color: '#3f2417', roughness: 0.78 })
  const lidLeather = new THREE.MeshStandardMaterial({ color: '#4d2d1d', roughness: 0.75 })
  const lining = new THREE.MeshStandardMaterial({ color: '#a6333a', roughness: 0.9 })
  const cream = new THREE.MeshStandardMaterial({ color: '#f6ecd7', roughness: 0.85 })
  const brass = new THREE.MeshStandardMaterial({ color: '#d8b048', metalness: 0.65, roughness: 0.3 })
  const darkWood = new THREE.MeshStandardMaterial({ color: '#2c1e16', roughness: 0.8 })

  // Base do estojo de couro/madeira escura em escala humana (~0,78 × 0,28 × 0,52 m)
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.28, 0.52), leather)
  base.position.y = 0.14; base.castShadow = base.receiveShadow = true; g.add(base)

  // Forro avermelhado visível na abertura + caderno de partitura claro apoiado dentro
  const inner = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.42), lining)
  inner.position.y = 0.27; g.add(inner)
  const booklet = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.22), cream)
  booklet.position.set(-0.12, 0.305, 0.02); booklet.rotation.y = 0.16; g.add(booklet)
  // Sugestão do teclado/fole do acordeão ao lado do forro
  const keys = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.10), cream)
  keys.position.set(0.16, 0.315, -0.07); g.add(keys)
  const bellows = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.16), darkWood)
  bellows.position.set(0.16, 0.325, 0.07); g.add(bellows)

  // Tampa aberta inclinada para trás expondo o forro avermelhado para quem chega pela praça
  const lidPivot = new THREE.Group()
  lidPivot.position.set(0, 0.28, 0.25)
  lidPivot.rotation.x = 0.28
  const lidShell = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.50, 0.06), lidLeather)
  lidShell.position.set(0, 0.25, 0.03); lidShell.castShadow = true; lidPivot.add(lidShell)
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.42, 0.025), cream)
  lidTrim.position.set(0, 0.25, -0.004); lidPivot.add(lidTrim)
  const lidLining = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.36, 0.025), lining)
  lidLining.position.set(0, 0.25, -0.012); lidPivot.add(lidLining)
  g.add(lidPivot)

  // Fechos dourados e alça frontal (lado -z voltado para quem chega da praça)
  for (const sx of [-0.24, 0.24]) {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.04), brass)
    clasp.position.set(sx, 0.21, -0.27); g.add(clasp)
  }
  for (const sx of [-0.38, 0.38]) {
    const corner = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), brass)
    corner.position.set(sx, 0.26, -0.25); g.add(corner)
  }
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.055, 0.05), darkWood)
  handle.position.set(0, 0.145, -0.28); g.add(handle)

  // Pequeno apoio musical (estante de partitura ~1,02 m) ao lado do estojo
  const stand = new THREE.Group()
  stand.position.set(0.68, 0, 0.08)
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.05, 6), darkWood)
  foot.position.y = 0.025; foot.castShadow = true; stand.add(foot)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 1.0, 8), darkWood)
  pole.position.y = 0.52; pole.castShadow = true; stand.add(pole)
  const desk = new THREE.Group()
  desk.position.set(0, 1.02, 0)
  desk.rotation.x = -0.52
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.035), darkWood)
  board.castShadow = true; desk.add(board)
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.26, 0.02), cream)
  sheet.position.z = -0.02; desk.add(sheet)
  for (const sy of [0.06, -0.03]) {
    const stave = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.015, 0.01), darkWood)
    stave.position.set(0, sy, -0.032); desk.add(stave)
  }
  stand.add(desk)
  g.add(stand)

  g.position.set(x, 0, z)
  g.rotation.y = -Math.PI / 8
  return g
}

function waterStrip(pts: Vec[], parent: THREE.Object3D, criarAgua: (rapida: boolean) => THREE.MeshPhysicalMaterial) {
  // Bächle como é em Freiburg: canaleta de ~50 cm rente à rua, entre lajes de arenito/granito
  // um pouco mais altas, leito de seixos escuro e lâmina d'água correndo logo abaixo da borda.
  const mats: THREE.MeshPhysicalMaterial[] = []
  const laje = new THREE.MeshStandardMaterial({ color: '#b9ab94', roughness: 0.95 })
  const leito = new THREE.MeshStandardMaterial({ color: '#5d5a50', roughness: 1 })
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]
    const len = Math.hypot(b.x - a.x, b.z - a.z)
    const g = new THREE.Group()
    g.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2)
    g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    const fundo = new THREE.Mesh(new THREE.BoxGeometry(len + 0.5, 0.02, 0.5), leito)
    fundo.position.y = 0.005; g.add(fundo)
    const m = criarAgua(true)
    m.normalMap!.repeat.set((len + 0.5) / 1.4, 0.35); m.clearcoatNormalMap!.repeat.set((len + 0.5) / 2.2, 0.3)
    mats.push(m)
    const agua = new THREE.Mesh(new THREE.BoxGeometry(len + 0.5, 0.01, 0.46), m)
    agua.position.y = 0.045; agua.receiveShadow = true; g.add(agua)
    for (const lado of [-1, 1]) {
      const borda = new THREE.Mesh(new THREE.BoxGeometry(len + 0.5, 0.08, 0.32), laje)
      borda.position.set(0, 0.04, lado * (0.25 + 0.16)); borda.receiveShadow = true; g.add(borda)
    }
    parent.add(g)
  }
  return mats
}

/**
 * Marcador discreto na rua para cada entrada declarada em `map.interiors`:
 * - em fachadas com vestíbulo transitável (ex.: padaria com vitrine), adiciona brilho acolhedor na soleira;
 * - em fachadas do casario pintado (ex.: Antiquariat Weber), adiciona tapete, brilho suave e placa
 *   de madeira junto à porta sem esconder nem substituir as casas pintadas.
 */
export function interiorEntranceMarker(def: InteriorDef, map: MapData): THREE.Group | null {
  const entrance = def.entrance
  if (!entrance) return null
  const g = new THREE.Group()
  g.name = `entrance-marker:${def.id}`
  const side = entrance.side ?? 'north'
  const yaw = side === 'north' ? Math.PI : side === 'south' ? 0 : side === 'east' ? Math.PI / 2 : -Math.PI / 2
  g.position.set(entrance.at.x, 0, entrance.at.z)
  g.rotation.y = yaw

  const hasVestibule = map.boxes.some(box => {
    if (!box.entry) return false
    if (entrance.buildingName && box.name === entrance.buildingName) return true
    return Math.hypot(box.x - entrance.at.x, box.z - entrance.at.z) < Math.max(box.w, box.d) * 0.75
  })

  // Brilho acolhedor discreto no chão da soleira + tapete de entrada
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.82),
    new THREE.MeshBasicMaterial({ color: '#ffcf7d', transparent: true, opacity: hasVestibule ? 0.34 : 0.28, depthWrite: false }),
  )
  glow.name = 'entrance-glow'
  glow.rotation.x = -Math.PI / 2
  glow.position.set(0, 0.016, 0)
  g.add(glow)

  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.018, 0.58),
    new THREE.MeshStandardMaterial({ color: hasVestibule ? '#7c4c2f' : '#583d2b', roughness: 0.94 }),
  )
  mat.name = 'entrance-mat'
  mat.position.set(0, 0.009, 0.02)
  g.add(mat)

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 8, 6),
    new THREE.MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffbe63', emissiveIntensity: 0.95, roughness: 0.3 }),
  )
  lantern.name = 'entrance-lantern'
  lantern.position.set(0, escala.porta.altura + 0.22, -0.15)
  g.add(lantern)

  if (!hasVestibule) {
    // Placa discreta em madeira para entradas junto ao casario (não oculta as fachadas pintadas)
    const wood = new THREE.MeshStandardMaterial({ color: '#4c3221', roughness: 0.85 })
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.38, 0.08), wood)
    post.position.set(0.86, 1.19, -0.14)
    g.add(post)
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.06), wood)
    arm.position.set(0.62, 2.26, -0.14)
    g.add(arm)
    const label = entrance.sign ?? entrance.label ?? def.name
    const sign = textSign(label, 1.55, 0.36, '#3b2a1e', '#f5dca0')
    sign.name = 'entrance-sign'
    sign.position.set(0.16, 2.12, -0.12)
    g.add(sign)
    const signBack = sign.clone()
    signBack.rotation.y = Math.PI
    signBack.position.z = -0.145
    g.add(signBack)
  }

  return g
}

export interface SpaceBridge {
  interiors: ReturnType<typeof createInteriorManager>
  active(): ActiveInterior | null
  activeRig(): ReturnType<typeof streetCamera>
  activeCamera(): THREE.PerspectiveCamera
  sync(
    state: unknown,
    playerPos: Vec,
    aspect: number,
    player: THREE.Object3D,
    avatarRoot?: THREE.Object3D | null,
  ): { switched: boolean; entry: ActiveInterior | null }
  pick(ndc: THREE.Vector2): Vec | null
  resize(aspect: number): void
  dispose(): void
}

/**
 * Controlador de alternância isolada rua ↔ interior compartilhado entre `createView` e testes sem WebGL.
 */
export function createSpaceBridge(opts: {
  scene: THREE.Scene
  streetRoot: THREE.Group
  streetRig: ReturnType<typeof streetCamera>
  streetBg: THREE.Color
  streetFog: THREE.Fog | THREE.FogExp2
  streetBuildings: readonly THREE.Object3D[]
  streetBounds: MapData['bounds']
  interiorDefs: readonly InteriorDef[]
  initialReturnHeading: number
  deps?: InteriorBuildOptions
}): SpaceBridge {
  const { scene, streetRoot, streetRig, streetBg, streetFog, streetBuildings, streetBounds, interiorDefs } = opts
  const interiors = createInteriorManager(scene, interiorDefs, opts.deps)
  let currentInteriorId: string | null = null
  let lastReturnHeading = opts.initialReturnHeading
  const ray = new THREE.Raycaster()
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const groundHit = new THREE.Vector3()

  const active = () => interiors.active()
  const activeRig = () => active()?.rig ?? streetRig
  const activeCamera = () => activeRig().camera

  function sync(
    state: unknown,
    playerPos: Vec,
    aspect: number,
    player: THREE.Object3D,
    avatarRoot?: THREE.Object3D | null,
  ) {
    const session = extractInteriorSession(state, interiorDefs)
    const nextId = session?.id ?? null
    if (nextId === currentInteriorId) return { switched: false, entry: active() }

    if (nextId) {
      const safeAspect = aspect > 0 ? aspect : streetRig.camera.aspect
      const heading = session?.spawnHeading
      const entry = interiors.activate(nextId, safeAspect, playerPos, heading)
      if (!entry) return { switched: false, entry: active() }
      currentInteriorId = nextId
      lastReturnHeading = session?.returnHeading ?? defaultReturnHeading(entry.def)
      streetRoot.visible = false
      scene.background = new THREE.Color(entry.theme.background)
      scene.fog = new THREE.Fog(entry.theme.fogColor, 14, 34)
      const finalHeading = heading ?? entry.def.spawnHeading ?? Math.PI
      player.position.set(playerPos.x, 0, playerPos.z)
      player.rotation.y = finalHeading
      player.visible = entry.rig.snap(playerPos, finalHeading)
      if (avatarRoot) {
        avatarRoot.position.copy(player.position)
        avatarRoot.rotation.y = player.rotation.y
        avatarRoot.visible = player.visible
      }
      return { switched: true, entry }
    }

    interiors.deactivate()
    currentInteriorId = null
    streetRoot.visible = true
    scene.background = streetBg
    scene.fog = streetFog
    const exitHeading = extractExitHeading(state) ?? lastReturnHeading
    player.position.set(playerPos.x, 0, playerPos.z)
    player.rotation.y = exitHeading
    player.visible = streetRig.snap(playerPos, exitHeading)
    if (avatarRoot) {
      avatarRoot.position.copy(player.position)
      avatarRoot.rotation.y = player.rotation.y
      avatarRoot.visible = player.visible
    }
    return { switched: true, entry: null }
  }

  function pick(ndc: THREE.Vector2): Vec | null {
    const entry = active()
    const cam = activeCamera()
    const bounds = entry ? entry.room.bounds : streetBounds
    const walls = entry ? entry.scene.pickWalls : streetBuildings
    if (entry) entry.scene.root.updateMatrixWorld(true)
    ray.setFromCamera(ndc, cam)
    const hitGround = ray.ray.intersectPlane(plane, groundHit)
    const wall = ray.intersectObjects(walls as THREE.Object3D[], false)[0]
    if (wall && wall.face && (!hitGround || wall.distance < groundHit.distanceTo(ray.ray.origin))) {
      // Transforma a normal da face para espaço de mundo (paredes/móveis girados).
      const worldNormal = wall.face.normal.clone().transformDirection(wall.object.matrixWorld)
      if (Math.abs(worldNormal.y) > 0.5) {
        if (!entry) return null
        return {
          x: THREE.MathUtils.clamp(wall.point.x, bounds.minX + escala.adulto.raioColisao, bounds.maxX - escala.adulto.raioColisao),
          z: THREE.MathUtils.clamp(wall.point.z, bounds.minZ + escala.adulto.raioColisao, bounds.maxZ - escala.adulto.raioColisao),
        }
      }
      const wx = wall.point.x + worldNormal.x * 0.48
      const wz = wall.point.z + worldNormal.z * 0.48
      if (entry) {
        return {
          x: THREE.MathUtils.clamp(wx, bounds.minX + escala.adulto.raioColisao, bounds.maxX - escala.adulto.raioColisao),
          z: THREE.MathUtils.clamp(wz, bounds.minZ + escala.adulto.raioColisao, bounds.maxZ - escala.adulto.raioColisao),
        }
      }
      return { x: wx, z: wz }
    }
    if (!hitGround) return null
    return {
      x: THREE.MathUtils.clamp(groundHit.x, bounds.minX + escala.adulto.raioColisao, bounds.maxX - escala.adulto.raioColisao),
      z: THREE.MathUtils.clamp(groundHit.z, bounds.minZ + escala.adulto.raioColisao, bounds.maxZ - escala.adulto.raioColisao),
    }
  }

  function resize(aspect: number) {
    if (!(aspect > 0)) return
    streetRig.camera.aspect = aspect
    streetRig.camera.updateProjectionMatrix()
    const entry = active()
    if (entry) {
      entry.rig.camera.aspect = aspect
      entry.rig.camera.updateProjectionMatrix()
    }
  }

  return {
    interiors,
    active,
    activeRig,
    activeCamera,
    sync,
    pick,
    resize,
    dispose() {
      interiors.dispose()
      currentInteriorId = null
      streetRoot.visible = true
      scene.background = streetBg
      scene.fog = streetFog
    },
  }
}

function orderPropMesh(prop: OrderSceneProp) {
  const g = new THREE.Group()
  const wood = new THREE.MeshStandardMaterial({ color: prop.color, roughness: 0.85 })
  const topMat = new THREE.MeshStandardMaterial({ color: '#d8be98', roughness: 0.8 })
  const paperMat = new THREE.MeshStandardMaterial({ color: '#fbf5ea', roughness: 0.9 })
  const coverA = new THREE.MeshStandardMaterial({ color: '#8f2f20', roughness: 0.75 })
  const coverB = new THREE.MeshStandardMaterial({ color: '#2f5d8a', roughness: 0.75 })

  if (prop.propKind === 'estante') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 0.5), wood)
    body.position.y = 0.75; body.castShadow = true; g.add(body)
    const shelfA = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.36), coverA)
    shelfA.position.set(0, 1.15, 0.14); g.add(shelfA)
    const shelfB = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.36), coverB)
    shelfB.position.set(0, 0.65, 0.14); g.add(shelfB)
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.32), paperMat)
    note.position.set(0, 1.53, 0); g.add(note)
  } else if (prop.propKind === 'balcao') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.92, 0.85), wood)
    base.position.y = 0.46; base.castShadow = true; g.add(base)
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.1, 0.95), topMat)
    top.position.y = 0.96; top.castShadow = true; g.add(top)
    const itemA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.42), coverA)
    itemA.position.set(-0.38, 1.05, 0); g.add(itemA)
    const itemB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.42), coverB)
    itemB.position.set(0.38, 1.05, 0); g.add(itemB)
  } else if (prop.propKind === 'vitrine') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.75), wood)
    base.position.y = 0.425; base.castShadow = true; g.add(base)
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.48, 0.68), new THREE.MeshStandardMaterial({ color: '#fff0d0', transparent: true, opacity: 0.6, roughness: 0.3 }))
    glass.position.y = 1.09; g.add(glass)
  } else {
    // 'mesa'
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.8), wood)
    base.position.y = 0.4; base.castShadow = true; g.add(base)
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.42), paperMat)
    note.position.y = 0.82; g.add(note)
  }

  if (prop.sign && !prop.hasNpc) {
    const sign = textSign(prop.sign, 2.0, 0.42, '#3b2a1e', '#f6e4b8')
    sign.position.set(0, 1.95, 0)
    sign.rotation.y = Math.PI * 0.75
    g.add(sign)
  }

  g.position.set(prop.renderAt.x, 0, prop.renderAt.z)
  return g
}

export function createView(
  canvas: HTMLCanvasElement,
  map: MapData,
  city: CityContent,
  orderProps: readonly OrderSceneProp[] = [],
  opts: CreateViewOptions = {},
): View {
  const rendererInjetado = Boolean(opts.renderer)
  const renderer = opts.renderer ?? criarRenderer(canvas)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  const leve = perfilLeve()
  renderer.shadowMap.enabled = !leve // perfil leve (celular): sem mapa de sombra (gpu.ts)
  // o celular sem memória de vídeo derruba o WebGL: avisa e recarrega uma vez no perfil leve, em vez de tela parada
  const aoPerderContexto = (e: Event) => {
    e.preventDefault()
    console.warn('webgl: contexto perdido')
    try {
      if (sessionStorage.getItem('webgl-perdido')) return
      sessionStorage.setItem('webgl-perdido', '1')
      const u = new URL(location.href); u.searchParams.set('leve', '1')
      setTimeout(() => location.replace(u.toString()), 300)
    } catch { /* sem sessionStorage: fica como está */ }
  }
  if (typeof canvas.addEventListener === 'function') canvas.addEventListener('webglcontextlost', aoPerderContexto)

  const internoCtrl = new AbortController()
  const signalExterno = opts?.signal
  const aoAbortarExterno = () => {
    if (!internoCtrl.signal.aborted) internoCtrl.abort(signalExterno?.reason)
  }
  if (signalExterno) {
    if (signalExterno.aborted) internoCtrl.abort(signalExterno.reason)
    else signalExterno.addEventListener('abort', aoAbortarExterno, { once: true })
  }

  const aguardarCriticos = opts?.aguardarCriticos ?? true
  const opcoesCarga: OpcoesCarregar = { obrigatorio: aguardarCriticos, signal: internoCtrl.signal }
  const opcoesTextura = { obrigatorio: aguardarCriticos, signal: internoCtrl.signal }
  const opcoesIncremental: OpcoesCarregar = { obrigatorio: false, signal: internoCtrl.signal, fatiarRetarget: true }
  const opcoesTexturaIncremental = { obrigatorio: false, signal: internoCtrl.signal }

  const emCacheFn = exportOpcional<typeof modeloMod.emCache>(modeloMod, 'emCache')
  const estatisticasCacheFn = exportOpcional<typeof modeloMod.estatisticasCache>(modeloMod, 'estatisticasCache')
  const descartarModelosExcetoFn = exportOpcional<typeof modeloMod.descartarModelosExceto>(modeloMod, 'descartarModelosExceto')
  const desligarPreparoGpuFn = exportOpcional<typeof modeloMod.desligarPreparoGpu>(modeloMod, 'desligarPreparoGpu')
  const prepararTexturaChaoFn = exportOpcional<typeof ambienteMod.prepararTexturaChao>(ambienteMod, 'prepararTexturaChao')
  const carregarTexturaComCargaFn = exportOpcional<typeof ambienteMod.carregarTexturaComCarga>(ambienteMod, 'carregarTexturaComCarga')
  const prepararMaterialAguaFn = exportOpcional<typeof ambienteMod.prepararMaterialAgua>(ambienteMod, 'prepararMaterialAgua')
  const descartarTexturasExcetoFn = exportOpcional<typeof ambienteMod.descartarTexturasExceto>(ambienteMod, 'descartarTexturasExceto')
  const texturasAguaConst = exportOpcional<typeof ambienteMod.TEXTURAS_AGUA>(ambienteMod, 'TEXTURAS_AGUA')
  const urlsTexturasAguaFn = exportOpcional<typeof ambienteMod.urlsTexturasAgua>(ambienteMod, 'urlsTexturasAgua')

  // Planejamento espacial em 3 ondas ('inicial' | 'corredor' | 'resto'): apenas a onda 'inicial' bloqueia `view.ready`.
  const planoOndas = planejarOndasCidade(map, city, opcoesPlanoOndas(opts.ondas === false))
  const modelosIniciais = [...planoOndas.modelosPorOnda.inicial]

  // Verifica cache quente da onda inicial ANTES de disparar qualquer carregamento assíncrono.
  const modelosQuentes = typeof emCacheFn === 'function' ? modelosIniciais.every(n => emCacheFn(n)) : false
  let todasTexturasQuentes = true

  type EtapaRastreada = 'mapa' | 'texturas' | 'geometria' | 'personagens' | 'gpu'
  const pendentes: Record<EtapaRastreada, number> = { mapa: 1, texturas: 0, geometria: 0, personagens: 0, gpu: 1 }
  const tarefas: { etapa: EtapaRastreada; promessa: Promise<unknown> }[] = []
  const registrarTarefa = (etapa: EtapaRastreada, promessa: Promise<unknown>) => {
    pendentes[etapa]++
    tarefas.push({ etapa, promessa })
  }

  interface TarefaIncremental {
    id: string
    onda: 'corredor' | 'resto'
    pos: Vec
    estado: 'pendente' | 'carregando' | 'pronta' | 'falha'
    executar: () => Promise<void>
  }
  const tarefasIncrementais: TarefaIncremental[] = []
  const registrarIncremental = (id: string, onda: 'corredor' | 'resto', pos: Vec, executar: () => Promise<void>) => {
    tarefasIncrementais.push({ id, onda, pos, estado: 'pendente', executar })
  }

  let disposed = false
  let falhou = false
  let prontoResolvido = false

  const scene = new THREE.Scene()
  const streetBg = new THREE.Color(map.ambiente?.ceu?.fundoDia ?? '#b8d4dc')
  // névoa quente só ao longe, para recortar o Münster (Art Bible §4); o céu do ambiente.ts cobre o fundo
  const streetFog = new THREE.FogExp2('#e6d6bd', 0.005) // discreta; cor e densidade mudam com a hora (core/luz.ts)
  scene.background = streetBg
  scene.fog = streetFog
  const rig = streetCamera(map)

  // Tudo o que é exclusivo da praça vive em `streetRoot` para ocultar/reexibir em bloco sem tocar no herói.
  const streetRoot = new THREE.Group()
  streetRoot.name = 'street-root'
  scene.add(streetRoot)

  // céu, sol e sombra macia que segue o jogador e oclusão de ambiente (ambiente.ts), só na rua
  let lampioesRegistrados = false
  const registrarLampioes = () => {
    if (lampioesRegistrados) return
    lampioesRegistrados = true
    streetRoot.traverse(o => { if (o.name === 'entrance-lantern') amb.registrarLampiao((o as THREE.Mesh).material as THREE.MeshStandardMaterial) })
  }
  // céu, luz e chão próprios da cidade (MapData.ambiente); sem isso, o ambiente padrão
  const amb = montarAmbiente(renderer, scene, streetRoot, rig.camera, streetFog, streetBg, map.ambiente)
  // medição de nitidez (scripts/nitidez.mjs): resolução real do alvo e passes em uso
  ;(globalThis as { __ambiente?: unknown }).__ambiente = amb
  // celular: enquanto #transicao cobre a tela (onda inicial), prepara em modo 'lote' sem dormir rAF por textura;
  // após a revelação, alterna para 'suave' (1 textura + 1 compileAsync por quadro) nas ondas incrementais.
  let preparoGpuLocal: FilaGpu | null = null
  if (leve) {
    preparoGpuLocal = filaGpu(renderer, rig.camera, scene, ajustarMateriais, { modoInicial: 'lote' })
    if (typeof usarPreparoGpu === 'function') usarPreparoGpu(preparoGpuLocal)
    if (typeof usarRecorte === 'function') usarRecorte(true)
  }

  const subirTexturaGpu = (t: THREE.Texture) => {
    if (typeof renderer.initTexture !== 'function') return
    let vistas = texturasNaGpuPorRenderer.get(renderer)
    if (!vistas) { vistas = new WeakSet(); texturasNaGpuPorRenderer.set(renderer, vistas) }
    if (vistas.has(t)) return
    renderer.initTexture(t)
    vistas.add(t)
  }

  const prepararIncrementalGpu = async (obj: THREE.Object3D) => {
    if (disposed || internoCtrl.signal.aborted) return
    // No perfil mobile, `preparoGpuLocal` (em modo 'suave') já fez initTexture + compileAsync dentro de modelo.ts.
    if (leve) return
    for (const t of texturasDe(obj)) subirTexturaGpu(t)
    if (typeof renderer.compileAsync === 'function') {
      await renderer.compileAsync(obj, rig.camera, scene).catch(() => {})
    }
  }
  // a cidade não acaba na borda: casario ao longe, campo, morros pintados e estrelas (horizonte.ts)
  const horizonte = montarHorizonte(map, streetRoot)
  amb.aoMudarLuz(l => horizonte.aplicar(l.corNevoa, l.noite))

  const b = map.bounds
  const gw = b.maxX - b.minX + 30, gd = b.maxZ - b.minZ + 30
  let tex: THREE.Texture
  if (typeof prepararTexturaChaoFn === 'function') {
    const chaoCarga = prepararTexturaChaoFn(renderer, gw, gd, map.ambiente?.chao, opcoesTextura)
    tex = chaoCarga.textura
    if (!chaoCarga.emCache) todasTexturasQuentes = false
    registrarTarefa('texturas', chaoCarga.pronto)
  } else {
    tex = texturaChao(renderer, gw, gd, map.ambiente?.chao)
    registrarTarefa('texturas', Promise.resolve(tex))
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.set((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2)
  ground.receiveShadow = true
  streetRoot.add(ground)

  // Rua lisa só quando a cidade não tem chão próprio: este plano em y = 0,002 cobriria a textura
  // de `ambiente.chao` no corredor caminhável (Cairo, #481). Com chão próprio, a textura já é a rua;
  // `map.street` continua declarado para o minimapa (ui/minimapa.ts) e a calibração (content/calibracao.ts).
  if (map.street && !map.ambiente?.chao) {
    const street = map.street
    const paving = new THREE.Mesh(new THREE.PlaneGeometry(street.w, street.d), new THREE.MeshStandardMaterial({ color: '#a99a83', roughness: 1 }))
    paving.rotation.x = -Math.PI / 2
    paving.position.set(street.x, 0.002, street.z)
    paving.receiveShadow = true
    streetRoot.add(paving)
  }
  // ruas nomeadas (MapData.ruas): calçamento e guias baixas; o nome só aparece no mapa grande
  montarRuas(map, streetRoot)
  const buildings: THREE.Mesh[] = []
  // grupos desenhados por prédio, para o modelo pintado esconder o desenho simples quando chegar
  const desenhoPorNome = new Map<string, THREE.Group[]>()
  const desenhoPorCaixa = new Map<object, THREE.Group>()
  for (const o of map.boxes) {
    const height = wallHeight(o)
    const g = new THREE.Group()
    g.name = o.name ? `casca:${o.name}` : `casca:${o.kind ?? 'box'}@${o.x},${o.z}`
    desenhoPorCaixa.set(o, g)
    const dono = o.parteDe ?? o.name
    if (dono) desenhoPorNome.set(dono, [...(desenhoPorNome.get(dono) ?? []), g])
    if (o.kind === 'torii') {
      torii(o, g)
    } else if (o.kind === 'arco') {
      // pilares (mesmos sólidos da colisão) entram em `buildings` para picking/oclusão
      buildings.push(...arcoCairo(o, g))
    } else if (o.kind === 'paifang') {
      paifang(o, g) // arco: só os pilares (entrada.ts), sem parede
    } else if (o.kind === 'quiosque') {
      quiosque(o, g) // balcão e pilares abertos, sem parede
    } else if (o.kind === 'ponte-dublin') {
      ponteDublin(o, g) // Ha'penny Bridge: só os guarda-corpos bloqueiam (entrada.ts), tabuleiro livre
    } else if (o.kind === 'barraca') {
      const table = new THREE.Mesh(new THREE.BoxGeometry(o.w, 0.9, o.d * 0.7), new THREE.MeshStandardMaterial({ color: '#8b6a4a' }))
      table.position.set(o.x, 0.45, o.z); table.castShadow = true; g.add(table)
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.4, 0.15, o.d + 0.4), new THREE.MeshStandardMaterial({ color: o.color }))
      canopy.position.set(o.x, height, o.z); canopy.castShadow = true; g.add(canopy)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, height), new THREE.MeshStandardMaterial({ color: '#5a4632' }))
        pole.position.set(o.x + sx * o.w / 2, height / 2, o.z + sz * o.d / 2); g.add(pole)
      }
    } else {
      const masonry = new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.95 })
      for (const v of buildingSolids(o)) {
        const wall = solidMesh(v, masonry)
        g.add(wall)
        buildings.push(wall)
      }
      if (o.kind === 'machiya' || o.kind === 'templo') {
        const telhado = telhadoJapones(o.w, o.d, Math.min(o.w, o.d) * (o.kind === 'templo' ? 0.32 : 0.22), o.roof ?? '#3c3f46', o.kind === 'templo' ? 1.8 : 0.7)
        telhado.position.set(o.x, height, o.z); g.add(telhado)
        if (o.kind === 'templo') templo(o, g); else machiya(o, g)
      } else if (o.kind === 'cairo' || (o.kind === 'mesquita' && map.estilo !== 'china')) {
        // telhado plano com platibanda (render/egito.ts): nada de duas águas nem fachada europeia no Cairo
        if (o.kind === 'mesquita') mesquita(o, g); else casaCairo(o, g)
      } else if (o.kind === 'torre-tambor') {
        torreTambor(o, g)
      } else if (o.kind === 'mesquita') {
        mesquitaXian(o, g)
      } else if (o.kind === 'loja-xian' || (map.estilo === 'china' && !o.kind)) {
        // Xi'an: telhado chinês de beiral curvo; nunca a fachada nem as duas águas europeias
        const telhado = telhadoChines(o.w, o.d, Math.min(o.w, o.d) * 0.24, o.roof ?? '#343a40', 0.85)
        telhado.position.set(o.x, height, o.z); g.add(telhado)
        if (o.kind === 'loja-xian') lojaXian(o, g)
      } else if (o.kind === 'georgiana') {
        casaGeorgiana(o, g)
      } else if (o.kind === 'pub-dublin') {
        pubDublin(o, g)
      } else if (o.kind === 'portico-dublin') {
        porticoDublin(o, g)
      } else if (o.kind === 'torre-dublin') {
        torreDublin(o, g)
      } else if (o.kind === 'galeria-dublin') {
        galeriaDublin(o, g)
      } else if (o.kind === 'muenster' && height > 20) {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(o.w * 0.55, 14, 8), new THREE.MeshStandardMaterial({ color: o.color, flatShading: true }))
        spire.position.set(o.x, height + 7, o.z); spire.castShadow = true; g.add(spire)
      } else {
        const roof = gableRoof(o.w, o.d, Math.min(o.w, o.d) * 0.55, o.roof ?? '#8e3b2c')
        roof.position.set(o.x, height, o.z); roof.castShadow = true; g.add(roof)
      }
      const detalhe = detalheFachadaDe(o)
      if (o.kind === 'casa' && (!map.estilo || map.estilo === 'europa')) facade(o, g, detalhe === 'padaria-vitrine')
      if (detalhe === 'padaria-vitrine') {
        const front = o.z - o.d / 2
        const awning = new THREE.Mesh(new THREE.BoxGeometry(o.w - 1, 0.12, 1.8), new THREE.MeshStandardMaterial({ color: '#c94f3d' }))
        awning.position.set(o.x, 3.1, front - 0.85); awning.rotation.x = 0.28; awning.castShadow = true; g.add(awning)
        for (let i = 0; i < 6; i++) {
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.13, 1.82), new THREE.MeshStandardMaterial({ color: '#f6efe2' }))
          stripe.position.set(o.x - (o.w - 1) / 2 + 0.75 + i * 1.5, 3.105, front - 0.85); stripe.rotation.x = 0.28; g.add(stripe)
        }
        const sign = textSign(o.name ?? '', 5.4, 0.58, '#3b2a1e', '#f3d27a')
        sign.position.set(o.x, 3.77, front - 0.18); sign.rotation.y = Math.PI; g.add(sign)
        // vitrine iluminada com pães
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.6), new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb860', emissiveIntensity: 0.6, roughness: 0.3 }))
        glass.position.set(o.x - 2.6, 1.6, front - 0.02); glass.rotation.y = Math.PI; g.add(glass)
        const glass2 = glass.clone(); glass2.position.x = o.x + 2.6; g.add(glass2)
        const shelfFinish = new THREE.MeshStandardMaterial({ color: '#77513a' })
        for (const bay of [-2.6, 2.6]) for (const y of [0.85, 1.40]) {
          g.add(solidMesh({ x: o.x + bay, z: front - 0.19, w: 3.46, d: 0.64, bottom: y - 0.055, top: y + 0.024 }, shelfFinish))
        }
        const breadMat = new THREE.MeshStandardMaterial({ color: '#b5702f', roughness: 0.7 })
        // Formas simples só até os modelos pintados chegarem (ou se falharem).
        const provisorio: THREE.Object3D[] = []
        const vitrine: { x: number; y: number }[] = []
        for (let i = 0; i < 8; i++) {
          const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), breadMat)
          loaf.scale.set(1.5, 0.8, 1)
          loaf.position.set(o.x + (i < 4 ? -3.8 : 1.4) + (i % 4) * 0.8, 1.05 + (i % 2) * 0.55, front - 0.15)
          g.add(loaf); provisorio.push(loaf)
        }
        for (const bay of [-2.6, 2.6]) for (const y of [0.85, 1.40]) for (let i = 0; i < 4; i++) vitrine.push({ x: o.x + bay - 1.2 + i * 0.8, y: y + 0.024 })
        const counter = solidMesh(shopCounter(o), new THREE.MeshStandardMaterial({ color: '#d8b98a' }))
        g.add(counter)
        const balcao = shopCounter(o)
        for (let i = 0; i < 4; i++) {
          const b = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 6, 12), breadMat)
          b.rotation.x = -Math.PI / 2; b.position.set(o.x + 1.5 + i * 0.7, 1.05, front - 1.25); g.add(b); provisorio.push(b)
        }
        const pretzel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.12, 8, 20), new THREE.MeshStandardMaterial({ color: '#c08a2a', metalness: 0.4 }))
        pretzel.position.set(o.x + o.w / 2 - 0.3, 3.9, front - 0.6); pretzel.rotation.y = Math.PI / 2; g.add(pretzel)
        const carregarPropsHug = (cfg: OpcoesCarregar, incremental: boolean) => Promise.all([
          objeto('hug_brezel', 0.3, cfg),
          objeto('baker_basket', 0.6, cfg),
          objeto('hug_brezel', 0.95, cfg),
        ]).then(async ([brezel, cesto, emblema]) => {
          if (disposed || internoCtrl.signal.aborted || !brezel || !cesto || !emblema) {
            if (brezel) descartarArvore(brezel, { ignorarCompartilhados: true })
            if (cesto) descartarArvore(cesto, { ignorarCompartilhados: true })
            if (emblema) descartarArvore(emblema, { ignorarCompartilhados: true })
            return
          }
          if (incremental) {
            await prepararIncrementalGpu(brezel)
            await prepararIncrementalGpu(cesto)
            await prepararIncrementalGpu(emblema)
            if (disposed || internoCtrl.signal.aborted) {
              descartarArvore(brezel, { ignorarCompartilhados: true })
              descartarArvore(cesto, { ignorarCompartilhados: true })
              descartarArvore(emblema, { ignorarCompartilhados: true })
              return
            }
          }
          for (const p of provisorio) p.visible = false
          pretzel.visible = false
          // Brezeln de pé nas prateleiras da vitrine, de frente para a rua, cada uma um pouco girada
          vitrine.forEach((v, i) => {
            const b = brezel.clone(); b.rotation.set(-0.12, Math.PI + (i % 3 - 1) * 0.25, 0)
            b.position.set(v.x, v.y, front - 0.19); g.add(b)
          })
          // cesto de pães e Brezeln de pé no balcão, viradas para quem compra
          cesto.position.set(balcao.x + 0.9, balcao.top, balcao.z); cesto.rotation.y = 0.4; g.add(cesto)
          for (let i = 0; i < 3; i++) {
            const b = brezel.clone(); b.rotation.set(0, Math.PI + (i - 1) * 0.15, 0)
            b.position.set(balcao.x - 1.1 + i * 0.4, balcao.top, balcao.z - 0.1); g.add(b)
          }
          // Brezel dourada pendurada como emblema da padaria
          emblema.position.set(o.x + o.w / 2 - 0.3, 3.45, front - 0.6); emblema.rotation.y = Math.PI / 2; g.add(emblema)
        })
        const ondaHug = planoOndas.hugProps.get(o) ?? 'inicial'
        if (ondaHug === 'inicial') registrarTarefa('geometria', carregarPropsHug(opcoesCarga, false))
        else registrarIncremental(`hug-props:${o.x},${o.z}`, ondaHug, { x: o.x, z: o.z }, () => carregarPropsHug(opcoesIncremental, true))
      }
      if (detalhe === 'arcadas') {
        for (let i = 0; i < 4; i++) {
          const arch = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.18, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: '#8f2f20' }))
          arch.position.set(o.x - 4.5 + i * 3, 2.1, o.z - o.d / 2 - 0.05); g.add(arch)
        }
      }
    }
    streetRoot.add(g)
  }
  // Marcos pintados (Tripo): a caixa continua dando colisão e toque; só o desenho some
  for (const o of map.boxes) {
    if (!o.modelo) continue
    const a = o.modelo.area ?? o
    const modeloBox = o.modelo
    const carregarMarco = (cfg: OpcoesCarregar, incremental: boolean) =>
      marco(modeloBox.nome, a.x, a.z, a.w, a.d, modeloBox.giro, cfg).then(async m => {
        if (disposed || internoCtrl.signal.aborted || !m) {
          if (m) descartarArvore(m, { ignorarCompartilhados: true })
          return
        }
        if (incremental) {
          await prepararIncrementalGpu(m)
          if (disposed || internoCtrl.signal.aborted) { descartarArvore(m, { ignorarCompartilhados: true }); return }
        }
        const grupos = o.name ? desenhoPorNome.get(o.name) ?? [] : [desenhoPorCaixa.get(o)!]
        for (const grupo of grupos) esconderDesenho(grupo)
        if (!m.name) m.name = `marco-modelo:${modeloBox.nome}`
        m.userData = { ...m.userData, modelo: modeloBox.nome, marco: o.name ?? `${o.x},${o.z}` }
        streetRoot.add(m)
      })
    const ondaBox = planoOndas.boxModelo.get(o) ?? 'inicial'
    if (ondaBox === 'inicial') registrarTarefa('geometria', carregarMarco(opcoesCarga, false))
    else registrarIncremental(`box:${modeloBox.nome}:${a.x},${a.z}`, ondaBox, { x: a.x, z: a.z }, () => carregarMarco(opcoesIncremental, true))
  }

  // Mosaicos de seixos no chão diante das lojas (textura plana, sem custo de modelo)
  const carregaTex = new THREE.TextureLoader()
  for (const m of map.mosaicos ?? []) {
    const url = `${import.meta.env.BASE_URL}texturas/mosaico_${m.tipo}.jpg`
    const lado = m.lado ?? 1.2
    const ondaMosaico = planoOndas.mosaico.get(m) ?? 'inicial'
    const montarPlaca = (texMosaico: THREE.Texture) => {
      texMosaico.colorSpace = THREE.SRGBColorSpace; texMosaico.anisotropy = 8
      const placa = new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), new THREE.MeshStandardMaterial({ map: texMosaico, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }))
      placa.rotation.x = -Math.PI / 2; placa.position.set(m.at.x, 0.012, m.at.z); placa.receiveShadow = true
      streetRoot.add(placa)
    }
    if (ondaMosaico === 'inicial') {
      let texMosaico: THREE.Texture
      if (typeof carregarTexturaComCargaFn === 'function') {
        const r = carregarTexturaComCargaFn(url, { ...opcoesTextura, carregador: carregaTex })
        texMosaico = r.textura
        if (!r.emCache) todasTexturasQuentes = false
        registrarTarefa('texturas', r.pronto)
      } else {
        texMosaico = carregaTex.load(url)
        registrarTarefa('texturas', Promise.resolve(texMosaico))
      }
      montarPlaca(texMosaico)
    } else {
      registrarIncremental(`mosaico:${m.tipo}:${m.at.x},${m.at.z}`, ondaMosaico, m.at, async () => {
        if (disposed || internoCtrl.signal.aborted) return
        let texMosaico: THREE.Texture
        if (typeof carregarTexturaComCargaFn === 'function') {
          const r = carregarTexturaComCargaFn(url, { ...opcoesTexturaIncremental, carregador: carregaTex })
          texMosaico = await r.pronto
        } else {
          texMosaico = carregaTex.load(url)
        }
        if (disposed || internoCtrl.signal.aborted) { texMosaico.dispose?.(); return }
        subirTexturaGpu(texMosaico)
        montarPlaca(texMosaico)
      })
    }
  }

  const promessasAgua: Promise<unknown>[] = []
  const criarAgua = (rapida: boolean): THREE.MeshPhysicalMaterial => {
    if (typeof prepararMaterialAguaFn === 'function') {
      const r = prepararMaterialAguaFn(rapida, opcoesTextura)
      if (!r.emCache) todasTexturasQuentes = false
      promessasAgua.push(r.pronto)
      return r.material
    }
    return materialAgua(rapida)
  }

  const aguasCanal: THREE.MeshPhysicalMaterial[] = []
  // Canais rasos (Fischerau): leito de seixos, lâmina d'água fina e meio-fio baixo de arenito
  for (const c of map.canais ?? []) {
    const leito = new THREE.Mesh(new THREE.PlaneGeometry(c.w, c.d), new THREE.MeshStandardMaterial({ color: '#8a8470', roughness: 1 }))
    leito.rotation.x = -Math.PI / 2; leito.position.set(c.x, 0.015, c.z); streetRoot.add(leito)
    for (let i = 0; i < 60; i++) {
      const seixo = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 3) * 0.02, 6, 4), new THREE.MeshStandardMaterial({ color: ['#a39e8c', '#7d786a', '#b8b1a0'][i % 3], roughness: 1 }))
      seixo.scale.y = 0.4; seixo.position.set(c.x + (((i * 37) % 100) / 100 - 0.5) * c.w * 0.8, 0.03, c.z + (((i * 61) % 100) / 100 - 0.5) * c.d * 0.95); streetRoot.add(seixo)
    }
    const aguaCanal = criarAgua(false)
    aguaCanal.normalMap!.repeat.set(c.w / 1.6, c.d / 1.6); aguaCanal.clearcoatNormalMap!.repeat.set(c.w / 2.4, c.d / 2.4)
    aguasCanal.push(aguaCanal)
    const agua = new THREE.Mesh(new THREE.PlaneGeometry(c.w, c.d), aguaCanal)
    agua.rotation.x = -Math.PI / 2; agua.position.set(c.x, 0.12, c.z); streetRoot.add(agua)
    // Canal da Fischerau: muretas de arenito de ~45 cm, água rasa bem abaixo da borda e
    // gradil de ferro do lado da viela (do outro, as casas saem direto da água)
    const arenito = new THREE.MeshStandardMaterial({ color: '#b0563f', roughness: 0.95 })
    const ferro = new THREE.MeshStandardMaterial({ color: '#2f3a34', roughness: 0.6, metalness: 0.5 })
    const longoZ = c.d >= c.w
    for (const lado of [-1, 1]) {
      const mureta = new THREE.Mesh(new THREE.BoxGeometry(longoZ ? 0.3 : c.w, 0.45, longoZ ? c.d : 0.3), arenito)
      mureta.position.set(c.x + (longoZ ? lado * (c.w / 2 + 0.15) : 0), 0.225, c.z + (longoZ ? 0 : lado * (c.d / 2 + 0.15))); mureta.receiveShadow = mureta.castShadow = true; streetRoot.add(mureta)
    }
    const comp = longoZ ? c.d : c.w, n = Math.max(2, Math.round(comp / 1.2))
    const bx = longoZ ? c.x - c.w / 2 - 0.15 : c.x, bz = longoZ ? c.z : c.z - c.d / 2 - 0.15
    const corrimao = new THREE.Mesh(new THREE.BoxGeometry(longoZ ? 0.05 : comp, 0.05, longoZ ? comp : 0.05), ferro)
    corrimao.position.set(bx, 1.05, bz); streetRoot.add(corrimao)
    for (let i = 0; i <= n; i++) {
      const t = -comp / 2 + comp * i / n
      const poste = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.04), ferro)
      poste.position.set(bx + (longoZ ? 0 : t), 0.75, bz + (longoZ ? t : 0)); streetRoot.add(poste)
    }
  }
  // Enfeites pintados (letreiros, ponte, crocodilo, bonde, cucos, gárgula)
  for (const e of map.enfeites ?? []) {
    const carregarEnfeite = (cfg: OpcoesCarregar, incremental: boolean) =>
      marco(e.nome, e.at.x, e.at.z, e.tamanho, e.tamanho, e.giro, cfg).then(async m => {
        if (disposed || internoCtrl.signal.aborted || !m) {
          if (m) descartarArvore(m, { ignorarCompartilhados: true })
          return
        }
        if (incremental) {
          await prepararIncrementalGpu(m)
          if (disposed || internoCtrl.signal.aborted) { descartarArvore(m, { ignorarCompartilhados: true }); return }
        }
        m.position.y = e.y ?? 0; streetRoot.add(m)
      })
    const ondaEnfeite = planoOndas.enfeite.get(e) ?? 'inicial'
    if (ondaEnfeite === 'inicial') registrarTarefa('geometria', carregarEnfeite(opcoesCarga, false))
    else registrarIncremental(`enfeite:${e.nome}:${e.at.x},${e.at.z}`, ondaEnfeite, e.at, () => carregarEnfeite(opcoesIncremental, true))
  }

  // Casario do kit: a caixa simples só some quando TODAS as casas da fileira chegaram
  const porCaixa = new Map<MapData['boxes'][number], ReturnType<typeof casario>>()
  const acoplamentosCasario: Promise<void>[] = []
  for (const v of casario(map)) porCaixa.set(v.box, [...(porCaixa.get(v.box) ?? []), v])
  for (const [caixa, vagas] of porCaixa) {
    const ondaCasario = planoOndas.casarioCaixa.get(caixa) ?? 'inicial'
    if (ondaCasario === 'inicial') {
      const promessasVagas = vagas.map(v => {
        const pCasa = casaNaVaga(v, giroPara(v.frente), opcoesCarga)
        registrarTarefa('geometria', pCasa)
        return pCasa
      })
      const pAcoplar = Promise.all(promessasVagas).then(casas => {
        if (disposed || internoCtrl.signal.aborted || casas.some(c => !c)) {
          for (const c of casas) if (c) descartarArvore(c, { ignorarCompartilhados: true })
          return
        }
        const grupoCaixa = desenhoPorCaixa.get(caixa)
        if (grupoCaixa) esconderDesenho(grupoCaixa)
        casas.forEach((c, idx) => {
          if (!c) return
          if (!c.name) c.name = `casario-modelo:${vagas[idx].modelo}`
          c.userData = { ...c.userData, modelo: vagas[idx].modelo }
          streetRoot.add(c)
        })
      })
      pAcoplar.catch(() => { /* rejeição já tratada em `ready` via `promessasVagas` */ })
      acoplamentosCasario.push(pAcoplar)
    } else {
      registrarIncremental(`casario:${caixa.x},${caixa.z}`, ondaCasario, { x: caixa.x, z: caixa.z }, async () => {
        const casas = await Promise.all(vagas.map(v => casaNaVaga(v, giroPara(v.frente), opcoesIncremental)))
        if (disposed || internoCtrl.signal.aborted || casas.some(c => !c)) {
          for (const c of casas) if (c) descartarArvore(c, { ignorarCompartilhados: true })
          return
        }
        for (const c of casas) await prepararIncrementalGpu(c!)
        if (disposed || internoCtrl.signal.aborted) {
          for (const c of casas) descartarArvore(c!, { ignorarCompartilhados: true })
          return
        }
        const grupoCaixa = desenhoPorCaixa.get(caixa)
        if (grupoCaixa) esconderDesenho(grupoCaixa)
        casas.forEach((c, idx) => {
          if (!c) return
          if (!c.name) c.name = `casario-modelo:${vagas[idx].modelo}`
          c.userData = { ...c.userData, modelo: vagas[idx].modelo }
          streetRoot.add(c)
        })
      })
    }
  }

  for (const p of map.props) {
    if (p.kind === 'arvore') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 2), new THREE.MeshStandardMaterial({ color: '#6b4a2f' }))
      trunk.position.set(p.x, 1, p.z); trunk.castShadow = true; streetRoot.add(trunk)
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), new THREE.MeshStandardMaterial({ color: '#6f9a4e', flatShading: true }))
      crown.position.set(p.x, 3.2, p.z); crown.castShadow = true; streetRoot.add(crown)
    } else if (p.kind === 'fonte') {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(p.r ?? 1, (p.r ?? 1) + 0.1, 0.7, 8), new THREE.MeshStandardMaterial({ color: '#b9a98f', flatShading: true }))
      basin.position.set(p.x, 0.35, p.z); basin.castShadow = true; streetRoot.add(basin)
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 2.6, 8), new THREE.MeshStandardMaterial({ color: '#a89676' }))
      col.position.set(p.x, 1.3, p.z); col.castShadow = true; streetRoot.add(col)
      if (p.modelo) {
        const r = (p.r ?? 1) + 0.6
        const modFonte = p.modelo
        const carregarFonte = (cfg: OpcoesCarregar, incremental: boolean) =>
          marco(modFonte.nome, p.x, p.z, r * 2, r * 2, modFonte.giro, cfg).then(async m => {
            if (disposed || internoCtrl.signal.aborted || !m) {
              if (m) descartarArvore(m, { ignorarCompartilhados: true })
              return
            }
            if (incremental) {
              await prepararIncrementalGpu(m)
              if (disposed || internoCtrl.signal.aborted) { descartarArvore(m, { ignorarCompartilhados: true }); return }
            }
            basin.visible = col.visible = false; streetRoot.add(m)
          })
        const ondaFonte = planoOndas.propModelo.get(p) ?? 'inicial'
        if (ondaFonte === 'inicial') registrarTarefa('geometria', carregarFonte(opcoesCarga, false))
        else registrarIncremental(`prop:${modFonte.nome}:${p.x},${p.z}`, ondaFonte, { x: p.x, z: p.z }, () => carregarFonte(opcoesIncremental, true))
      }
    } else if (p.kind === 'banco') {
      const wood = new THREE.MeshStandardMaterial({ color: '#84603e' })
      const seat = solidMesh(benchSeat(p), wood)
      streetRoot.add(seat)
      for (const sign of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, escala.mobiliario.banco - 0.08, 0.36), wood)
        leg.position.set(p.x + sign * 0.56, (escala.mobiliario.banco - 0.08) / 2, p.z); streetRoot.add(leg)
      }
    } else if (p.kind === 'grade') {
      const gr = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.8), new THREE.MeshStandardMaterial({ color: '#333333', metalness: 0.6 }))
      gr.position.set(p.x, 0.08, p.z); streetRoot.add(gr)
    }
    if (p.kind !== 'fonte' && p.modelo) {
      const r = (p.r ?? 1) + 0.6
      const modProp = p.modelo
      const carregarProp = (cfg: OpcoesCarregar, incremental: boolean) =>
        marco(modProp.nome, p.x, p.z, r * 2, r * 2, modProp.giro, cfg).then(async m => {
          if (disposed || internoCtrl.signal.aborted || !m) {
            if (m) descartarArvore(m, { ignorarCompartilhados: true })
            return
          }
          if (incremental) {
            await prepararIncrementalGpu(m)
            if (disposed || internoCtrl.signal.aborted) { descartarArvore(m, { ignorarCompartilhados: true }); return }
          }
          streetRoot.add(m)
        })
      const ondaProp = planoOndas.propModelo.get(p) ?? 'inicial'
      if (ondaProp === 'inicial') registrarTarefa('geometria', carregarProp(opcoesCarga, false))
      else registrarIncremental(`prop:${modProp.nome}:${p.x},${p.z}`, ondaProp, { x: p.x, z: p.z }, () => carregarProp(opcoesIncremental, true))
    }
  }
  for (const p of accordionCasePositions(map, city)) streetRoot.add(accordionCase(p.x, p.z))

  // Estações: kit modular + silhueta de cada cidade (render/estacao.ts); modelos fora da onda inicial entram nas ondas incrementais.
  const estacoes = montarEstacoes(map, streetRoot, marco, {
    signal: internoCtrl.signal,
    obrigatorio: aguardarCriticos,
    filtrarModelo: id => (planoOndas.estacao.get(id) ?? 'inicial') === 'inicial',
  })
  for (const pPlaca of estacoes.placasProntas) registrarTarefa('texturas', pPlaca)
  for (const pEst of estacoes.carregamentos) registrarTarefa('geometria', pEst)
  for (const { id, pav } of pavilhoes(map)) {
    const ondaEst = planoOndas.estacao.get(id) ?? 'inicial'
    if (ondaEst !== 'inicial' && ESTACOES_VISUAIS[id]?.modelo) {
      registrarIncremental(`estacao:${id}`, ondaEst, pav.centro, async () => {
        await estacoes.carregarModeloAdiado(id, opcoesIncremental)
      })
    }
  }

  // Objetos consultáveis de encomendas gerados puramente a partir de dados.
  for (const prop of orderProps) {
    streetRoot.add(orderPropMesh(prop))
  }

  // Marcadores discretos de entrada na rua para os interiores do mapa (sem carregar o cômodo interno no boot).
  const interiorDefs = extractMapInteriors(map)
  for (const def of interiorDefs) {
    const entranceObj = interiorEntranceMarker(def, map)
    if (entranceObj) streetRoot.add(entranceObj)
  }

  const waterMats = [
    ...waterStrip(map.water ?? [], streetRoot, criarAgua),
    ...waterStrip(map.branchOk ?? [], streetRoot, criarAgua),
    ...waterStrip(map.branchWrong ?? [], streetRoot, criarAgua),
  ]
  if (promessasAgua.length > 0) {
    registrarTarefa('texturas', Promise.all(promessasAgua))
  }
  // espuma fina onde a água encosta na pedra (uma malha só para todas as bordas)
  const espuma = espumaBordas(bordasDaAgua([map.water ?? [], map.branchOk ?? [], map.branchWrong ?? []], map.canais ?? []))
  streetRoot.add(espuma.malha)

  // Herói e anel de toque ficam direto na `scene`, compartilhados entre rua e interiores (zero recarregamento).
  // Zero bonecos provisórios: as malhas geométricas do placeholder do herói já nascem invisíveis;
  // o grupo `player` continua ditando posição, câmera e medidas enquanto o `.glb` carrega na onda inicial.
  const hero = person('#386d88')
  const player = hero.mesh
  player.traverse(x => { if ((x as THREE.Mesh).isMesh) x.visible = false })
  player.position.set(map.anchors.start.x, 0, map.anchors.start.z)
  const initialHeading = orientacaoInicial(map, city)
  player.rotation.y = initialHeading
  scene.add(player)
  let avatar: Ator | null = null
  let animarHeroi: Animar | null = null
  let estiloAtual = -1
  const mente = comportamento('heroi', elenco.heroi.perfil)
  const acaoHeroi: View['acaoHeroi'] = opts.acaoHeroi ?? { estado: novaAcao(), quadro: { altura: 0, avanco: 0, progresso: 0 }, campainhaEm: -99 }
  let bike: Bicicleta | null = null, pedalador: Ciclista | null = null, sentador: Ciclista | null = null
  // gente sem fala andando pela cidade, conforme a hora do aparelho (src/core/multidao.ts)
  // O pacote da cidade declara `map.multidao`; o render não conhece cidade nenhuma.
  // Multidão começa pausada quando há ondas incrementais: nunca compete com a entrada nem com o corredor.
  const conteudoMultidao = multidaoDoMapa(map, city)
  const temOndasIncrementais = planoOndas.porOnda.corredor.length > 0 || planoOndas.porOnda.resto.length > 0
  const multidaoCidade = conteudoMultidao
    ? cenaMultidao(streetRoot, map, conteudoMultidao, { pausado: temOndasIncrementais })
    : null
  const soHeroi = clipesDoPapel(elenco.heroi, estilosAndar.map(e => e.clipe))
  const pHeroi = ator(elenco.heroi.modelo, elenco.heroi.altura, undefined, elenco.heroi.clipes, soHeroi, opcoesCarga).then(a => {
    if (!a) return
    if (disposed || internoCtrl.signal.aborted) { a.dispose?.(); return }
    avatar = a; scene.add(a.root)
    animarHeroi = null // criado no primeiro quadro com o jeito de andar escolhido
    const estiloAtivo = estilosAndar[acaoHeroi.estado.estiloAndar % estilosAndar.length]
    a.aquecerPassos?.([estiloAtivo.clipe, ...(elenco.heroi.gestos.correr ?? [])])
    player.traverse(x => { if ((x as THREE.Mesh).isMesh) x.visible = false })
  })
  registrarTarefa('personagens', pHeroi)
  // Moradores genéricos vindos do conteúdo; quem tem `work` anda trabalhando com um pão na mão.
  // Morador sem balcão: segue a rotina viva do núcleo (npcRotina: ronda com fase da entrada, paradas com lugar
  // e olhar, pausa na conversa), na mesma posição que o núcleo usa para abordar; o motor escolhe o gesto.
  // Sem `.glb` (boneco simples) também anda, vira, respira e gesticula — ninguém fica estátua.
  function moradorParado(n: (typeof npcs)[number], dt: number) {
    if (!estadoAtual || !jogoAtual) return
    const s = estadoAtual
    const talking = interlocutor(s) === n.def.id
    // posição viva = a do núcleo (o relógio dele já desconta o tempo conversando: retoma sem salto)
    const r: Pick<EstadoRotina, 'pos' | 'velocidade' | 'dir' | 'andando' | 'lugar' | 'olharPara'> = npcRotina(jogoAtual, n.def.id) ?? { pos: n.def.at, velocidade: 0, dir: { x: 0, z: 1 }, andando: false }
    // npcRotina → rotinaRonda (src/core/ronda.ts): pura do relógio, já com a fase da entrada e a pausa da conversa
    const pos = r.pos
    const delta = Math.hypot(pos.x - n.mesh.position.x, pos.z - n.mesh.position.z)
    n.mesh.position.set(pos.x, 0, pos.z)
    const velocidade = talking ? 0 : r.velocidade
    const dist = Math.hypot(s.player.x - pos.x, s.player.z - pos.z)
    const mente = menteDe(n, s)
    const d = mente.decidir({ t: s.t, velocidade, conversando: talking, distJogador: dist, lugar: r.lugar })
    const andando = velocidade > 0.2
    const paraJogador = Math.atan2(s.player.x - pos.x, s.player.z - pos.z)
    if (talking) virar(n.mesh, paraJogador, dt, 6)
    else if (andando) virar(n.mesh, Math.atan2(r.dir.x, r.dir.z), dt, 8)
    else if (d.olharJogador) virar(n.mesh, paraJogador, dt, 4)
    else if (r.olharPara) virar(n.mesh, Math.atan2(r.olharPara.x - pos.x, r.olharPara.z - pos.z), dt, 3)
    // recorte mobile: longe (fora do alcance dos figurantes) só anda; a pose só roda perto, na conversa
    // ou uma vez ao carregar (nunca fica em T-pose ao longe)
    const anima = talking || dist < alcance.animar || !n.posado
    if (!n.ator || !n.animar) {
      if (!anima) return
      moradoresAnimando++
      n.posado = true
      bonecoVivo(n, s.t, delta, andando, d.gesto, dt)
      return
    }
    // de bicicleta (o entregador): pedala nos trechos, desce e deixa a bicicleta ao lado nas paradas
    if (n.def.bicicleta) {
      const a = n.ator
      if (!n.bike) { n.bike = { b: bicicleta(medidas(a.root)), rider: ciclista(a.root), rodado: 0, rumo: 0, incl: 0 }; streetRoot.add(n.bike.b.grupo) }
      const k = n.bike, pedalando = andando && !talking
      const rumoAlvo = r.andando ? Math.atan2(r.dir.x, r.dir.z) : k.rumo
      let dr = Math.atan2(Math.sin(rumoAlvo - k.rumo), Math.cos(rumoAlvo - k.rumo))
      const giro = Math.max(-2.5 * dt, Math.min(2.5 * dt, dr))
      k.rumo += giro
      const v = velocidade
      k.incl += (Math.max(-0.4, Math.min(0.4, Math.atan((v * -giro / Math.max(dt, 1e-3)) / 9.81))) - k.incl) * Math.min(1, dt * 5)
      k.rodado += v * dt
      if (pedalando) {
        k.b.estacionar(false)
        k.b.grupo.position.set(pos.x, 0, pos.z); k.b.grupo.rotation.set(0, k.rumo, 0)
        a.root.position.set(pos.x, 0, pos.z); a.root.rotation.set(0, k.rumo, k.incl, 'YXZ')
        if (!anima) return
        moradoresAnimando++; n.posado = true
        k.b.atualizar({ rodado: k.rodado, pedalando: 1, guidao: Math.max(-0.5, Math.min(0.5, dr)), inclinacao: k.incl })
        n.animar('ocioso', 0); n.ator.update(dt)
        k.b.grupo.updateMatrixWorld(true)
        const L = (q: THREE.Vector3) => k.b.grupo.localToWorld(q.clone())
        const [pE, pD] = k.b.pedais().map(L), [gE, gD] = k.b.punhos().map(L)
        k.rider?.posar({ selim: L(k.b.selim()), pedais: [pE, pD], punhos: [gE, gD], frente: new THREE.Vector3(Math.sin(k.rumo), 0, Math.cos(k.rumo)) })
        return
      }
      // parado: bicicleta no descanso ao lado dele
      const lado = { x: Math.cos(k.rumo), z: -Math.sin(k.rumo) }
      k.b.grupo.position.set(pos.x + lado.x * 0.9, 0, pos.z + lado.z * 0.9); k.b.grupo.rotation.set(0, k.rumo, 0)
      k.b.atualizar({ rodado: k.rodado, pedalando: 0, guidao: 0.3, inclinacao: 0 }); k.b.estacionar(true)
      a.root.rotation.set(0, n.mesh.rotation.y, 0)
    }
    if (!anima) return
    moradoresAnimando++
    n.posado = true
    n.animar(d.gesto, velocidade)
    n.ator.update(dt)
    // olha para o herói quando ele chega ou conversa; acena com a cabeça falando
    viver(n, dt, talking || d.olharJogador ? cabecaHeroi() : null, talking)
  }
  /** Boneco simples (sem `.glb`): passo pelo que andou, respiração e um gesto de braço conforme o motor. */
  function bonecoVivo(n: (typeof npcs)[number], t: number, delta: number, andando: boolean, gesto: Gesto, dt: number) {
    n.stride(andando ? delta : 0, dt)
    const fase = n.semente % 1000 / 159
    const corpo = n.placeholder.children[0]
    if (corpo) corpo.scale.y = 1 + Math.sin(t * 1.7 + fase) * 0.012
    const braco = n.placeholder.getObjectByName('arm')
    if (!braco || andando) return
    const alvo = gesto === 'acenar' || gesto === 'comemorar' ? Math.PI + Math.sin(t * 8 + fase) * 0.45
      : gesto === 'falar' || gesto === 'apregoar' || gesto === 'cobrar' ? -0.6 + Math.sin(t * 3 + fase) * 0.35
      : gesto === 'inspecionar' || gesto === 'arrumar' || gesto === 'pegar' ? -1.0 + Math.sin(t * 2 + fase) * 0.15
      : gesto === 'telefone' || gesto === 'cocar' ? -2.4
      : Math.sin(t * 1.1 + fase) * 0.08
    braco.rotation.x += (alvo - braco.rotation.x) * Math.min(1, dt * 6)
  }
  /** Motor de gesto do morador, refeito a cada entrada na cidade (semente da visita): outra sequência a cada visita. */
  function menteDe(n: (typeof npcs)[number], s: GameState) {
    const sem = s.rotinaFase ?? 0
    if (!n.mente || n.menteSemente !== sem) {
      n.mente = comportamento(n.def.id, n.papel?.perfil ?? PERFIL_SIMPLES, sem)
      n.menteSemente = sem
    }
    return n.mente
  }
  // NPC cuja posição/gesto a atividade controla (ex.: resgate/corrida): aponta o objeto que foge, acena no reencontro,
  // comemora no fim. O snapshot genérico dá a pose; o render só desenha (pintado ou boneco simples).
  function npcAtividade(n: (typeof npcs)[number], pose: PoseAtividadeNpc, dt: number, s: GameState) {
    const antes = n.mesh.position.clone()
    n.mesh.position.set(pose.pos.x, 0, pose.pos.z)
    const lm = n.mesh.position.clone().sub(antes)
    const parado = lm.lengthSq() < 1e-6
    const v = lm.length() / Math.max(dt, 1e-3)
    const talking = interlocutor(s) === n.def.id
    const dist = Math.hypot(s.player.x - pose.pos.x, s.player.z - pose.pos.z)
    if (talking) virar(n.mesh, Math.atan2(s.player.x - pose.pos.x, s.player.z - pose.pos.z), dt, 6)
    else if (parado && pose.olharParado) n.mesh.rotation.y = Math.atan2(pose.olharParado.x - pose.pos.x, pose.olharParado.z - pose.pos.z)
    else if (!parado) n.mesh.rotation.y = Math.atan2(lm.x, lm.z)
    let gesto: Gesto = menteDe(n, s).decidir({ t: s.t, velocidade: v, conversando: talking, distJogador: dist }).gesto
    if (parado && pose.gestoParado) gesto = pose.gestoParado
    const anima = talking || dist < alcance.animar || !n.posado
    if (!anima) return
    moradoresAnimando++
    n.posado = true
    if (n.ator && n.animar) {
      n.animar(gesto, v)
      n.ator.update(dt)
      viver(n, dt, dist < 4 || talking ? cabecaHeroi() : null, talking)
    } else {
      n.stride(lm.length(), dt)
      const arm = n.mesh.getObjectByName('arm')
      if (arm) {
        if (gesto === 'socorro') arm.rotation.x = -Math.PI / 2 + Math.sin(s.t * 6) * 0.1
        else if (gesto === 'acenar') arm.rotation.x = Math.PI + Math.sin(s.t * 8) * 0.5
        else arm.rotation.x = Math.sin(s.t * 10) * (parado ? 0 : 0.6)
      }
    }
  }
  const vidas = new Map<object, Vivacidade | null>()
  function viver(n: { ator: Ator | null; def: { id: string } }, dt: number, alvo: THREE.Vector3 | null, falando: boolean) {
    if (!n.ator) return
    if (!vidas.has(n.ator)) {
      const papel = (elenco as Record<string, Papel>)[n.def.id]
      vidas.set(n.ator, vivacidade(n.ator.root, jeitos[papel?.jeito ?? 'normal'], sementeDe(n.def.id) % 1000))
    }
    vidas.get(n.ator)?.update(dt, alvo, falando)
  }
  const cabecaHeroi = () => new THREE.Vector3(player.position.x, escala.adulto.altura - 0.12, player.position.z)
  let estadoAtual: GameState | null = null
  let jogoAtual: Game | null = null
  /** moradores com pose rodando no último quadro (recorte mobile) */
  let moradoresAnimando = 0
  /**
   * O `.glb` de um morador não veio (rede caiu, arquivo faltando). Sem modelo, o boneco simples volta a aparecer:
   * morador invisível mas falante (ex.: morador de atividade no corredor) é pior que um boneco simples.
   * Nas ondas incrementais a tarefa vira `falha` em `estadoOndas()` em vez de `pronta` (#689).
   */
  const semModelo = (mostrarBoneco: () => void, id: string, incremental: boolean): void => {
    if (disposed || internoCtrl.signal.aborted) return
    mostrarBoneco()
    if (incremental) throw new Error(`${id}: modelo indisponível; boneco simples no lugar`)
  }
  const npcs = npcsVisuais(city, map).map(n => {
    const semente = sementeDe(n.id)
    const actor = person(n.color, n.scale ?? 1, n.apron, semente)
    const p = actor.mesh
    p.name = `morador:${n.id}`
    p.position.set(n.at.x, 0, n.at.z)
    p.rotation.y = Math.PI
    // Zero bonecos provisórios: moradores com `.glb` nunca exibem o boneco geométrico enquanto aguardam carga.
    if (n.modelo) p.visible = false
    let bread: THREE.Mesh | null = null
    if (n.work) {
      bread = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshStandardMaterial({ color: '#b5702f' }))
      bread.scale.set(1.6, 0.8, 1); bread.position.set(0.3, 1.05, 0.35); p.add(bread)
    }
    streetRoot.add(p)
    const papel: Papel | undefined = (elenco as Record<string, Papel>)[n.id] ?? Object.values(elenco).find(e => e.modelo === n.modelo)
    const entry: {
      def: typeof n; mesh: THREE.Group; placeholder: THREE.Group; bread: THREE.Mesh | null; stride: typeof actor.stride;
      ator: Ator | null; animar: Animar | null; mente: ReturnType<typeof comportamento> | null; menteSemente: number;
      papel: Papel | undefined; semente: number; posado: boolean;
      bike?: { b: Bicicleta; rider: Ciclista | null; rodado: number; rumo: number; incl: number }
    } = {
      def: n, mesh: p, placeholder: p, bread, stride: actor.stride, ator: null, animar: null,
      mente: null, menteSemente: -1, papel, semente, posado: false,
    }
    if (n.modelo) {
      // Morador pintado (Meshy) com o objeto declarado na mão (`objetoMao`); o boneco simples sai quando ele chega
      const mao = objetoMaoDe(n)
      const soNpc = clipesDoPapel(papel)
      const carregarNpc = (cfg: OpcoesCarregar, incremental: boolean) =>
        ator(papel?.modelo ?? n.modelo!, (papel?.altura ?? 1.64) * (n.scale ?? 1), mao, papel?.clipes ?? [], soNpc, semente, cfg).then(async a => {
          if (!a) return semModelo(() => { p.visible = true }, `npc:${n.id}`, incremental)
          if (disposed || internoCtrl.signal.aborted) { a.dispose?.(); return }
          if (n.work || n.ronda || n.atividade || n.rotinaTrabalho) a.aquecerPassos?.(clipesLocomocaoDoPapel(papel))
          const anim = papel ? animador(a, papel.gestos, semente) : null
          if (anim) { anim('ocioso', 0); a.update(0) }
          if (incremental) {
            await prepararIncrementalGpu(a.root)
            if (disposed || internoCtrl.signal.aborted) { a.dispose?.(); return }
          }
          if (jogoAtual) {
            const pose = poseAtividadeNpc(jogoAtual, n.id)
            const viva = pose ? null : npcRotina(jogoAtual, n.id)
            if (pose) {
              p.position.set(pose.pos.x, 0, pose.pos.z)
              if (pose.olharParado) p.rotation.y = Math.atan2(pose.olharParado.x - pose.pos.x, pose.olharParado.z - pose.pos.z)
            } else if (viva) {
              p.position.set(viva.pos.x, 0, viva.pos.z)
              if (viva.andando) p.rotation.y = Math.atan2(viva.dir.x, viva.dir.z)
              else if (viva.olharPara) p.rotation.y = Math.atan2(viva.olharPara.x - viva.pos.x, viva.olharPara.z - viva.pos.z)
            }
          }
          a.root.position.copy(entry.mesh.position); a.root.rotation.copy(entry.mesh.rotation)
          streetRoot.remove(p); streetRoot.add(a.root)
          if (entry.bread) {
            entry.bread.removeFromParent()
            entry.bread.geometry.dispose()
            ;(entry.bread.material as THREE.Material).dispose()
            entry.bread = null
          }
          entry.mesh = a.root; entry.ator = a; entry.animar = anim
          // pose inicial garantida no próximo quadro, mesmo longe (sem T-pose)
          entry.posado = false
        })
      const ondaNpc = planoOndas.npc.get(n.id) ?? 'inicial'
      if (ondaNpc === 'inicial') registrarTarefa('personagens', carregarNpc(opcoesCarga, false))
      else registrarIncremental(`npc:${n.id}`, ondaNpc, n.at, () => carregarNpc(opcoesIncremental, true))
    }
    return entry
  })
  // Visual modular da atividade (barcos, item carregado, tufos, correnteza): só lê o snapshot genérico.
  const correntezaAtividade = criarCorrenteza(streetRoot, waterMats)

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }))
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; scene.add(ring)
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 4), new THREE.MeshBasicMaterial({ color: '#ffcc33' }))
  marker.rotation.x = Math.PI; streetRoot.add(marker)
  // destaque do Guia: geometrias criadas uma vez; por quadro só posição/escala/opacidade
  const destaqueMatAzul = new THREE.MeshBasicMaterial({ color: '#2f6fd6', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })
  const destaqueMatOuro = new THREE.MeshBasicMaterial({ color: '#f0be28', transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide })
  const destaque = new THREE.Group()
  const destaqueAnel = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.2, 40), destaqueMatAzul)
  const destaqueAnelOuro = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.7, 40), destaqueMatOuro)
  for (const a of [destaqueAnel, destaqueAnelOuro]) { a.rotation.x = -Math.PI / 2; a.position.y = 0.06; destaque.add(a) }
  const destaqueFeixe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#2f6fd6', transparent: true, opacity: 0.35, depthWrite: false }))
  destaqueFeixe.position.y = 3
  destaque.add(destaqueFeixe)
  destaque.visible = false
  streetRoot.add(destaque)

  const bridge = createSpaceBridge({
    scene,
    streetRoot,
    streetRig: rig,
    streetBg,
    streetFog,
    streetBuildings: buildings,
    streetBounds: b,
    interiorDefs,
    initialReturnHeading: initialHeading,
  })

  // ── Rastreador de progresso real (monotônico 0..1) e promessa `ready` ──
  const total = pendentes.mapa + pendentes.texturas + pendentes.geometria + pendentes.personagens + pendentes.gpu
  const warm = modelosQuentes && todasTexturasQuentes
  let loaded = 0
  let ultimoRatio = 0
  const ouvintesProgresso = new Set<(p: SceneLoadProgress) => void>()
  if (opts.onProgress) ouvintesProgresso.add(opts.onProgress)
  let ultimoProgresso: SceneLoadProgress | null = null
  const estagioAtual = (): SceneLoadStage => {
    if (pendentes.mapa > 0) return 'mapa'
    if (pendentes.texturas > 0) return 'texturas'
    if (pendentes.geometria > 0) return 'geometria'
    if (pendentes.personagens > 0) return 'personagens'
    if (pendentes.gpu > 0) return 'gpu'
    return 'pronto'
  }
  const emitirProgresso = () => {
    if (falhou || disposed) return
    const ratio = total > 0 ? Math.min(1, Math.max(ultimoRatio, loaded / total)) : 1
    ultimoRatio = ratio
    const evento: SceneLoadProgress = { loaded: Math.min(loaded, total), total, ratio, stage: estagioAtual(), warm }
    ultimoProgresso = evento
    for (const cb of ouvintesProgresso) cb(evento)
  }

  // Etapa 'mapa': aquece walkBarriers / isBlocked antes de iniciar a espera dos assets.
  if (!internoCtrl.signal.aborted) {
    emitirProgresso()
    isBlocked(map, map.anchors.start)
    for (const st of map.stations ?? []) isBlocked(map, st.at)
    pendentes.mapa = 0
    loaded = Math.min(total, loaded + 1)
    emitirProgresso()
  }

  const aguardadas = tarefas.map(({ etapa, promessa }) =>
    promessa.then(res => {
      if (!falhou && !disposed) {
        pendentes[etapa] = Math.max(0, pendentes[etapa] - 1)
        loaded = Math.min(total, loaded + 1)
        emitirProgresso()
      }
      return res
    }),
  )

  const inicioMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const ready: Promise<SceneReadyInfo> = (async () => {
    if (internoCtrl.signal.aborted) {
      falhou = true
      throw criarErroAborto(city.id, internoCtrl.signal.reason)
    }
    try {
      await Promise.all(aguardadas)
      await Promise.all(acoplamentosCasario)
      if (disposed || internoCtrl.signal.aborted) throw criarErroAborto(city.id, internoCtrl.signal.reason)

      // Etapa 'gpu': câmera/luz sincronizadas + initTexture + compileAsync antes de revelar a cidade.
      rig.snap(map.anchors.start, initialHeading)
      registrarLampioes()
      amb.seguirSol(player.position)
      amb.tempo(Date.now())
      horizonte.seguir(rig.camera)
      scene.updateMatrixWorld(true)

      if (typeof renderer.initTexture === 'function') {
        const todasTex = new Set<THREE.Texture>([...texturasDe(scene), ...estacoes.texturasPlaca])
        for (const t of todasTex) subirTexturaGpu(t)
      }
      if (typeof renderer.compileAsync === 'function') {
        await renderer.compileAsync(scene, rig.camera)
      } else if (typeof (renderer as { compile?: (s: THREE.Scene, c: THREE.Camera) => void }).compile === 'function') {
        ;(renderer as { compile: (s: THREE.Scene, c: THREE.Camera) => void }).compile(scene, rig.camera)
      }
      if (disposed || internoCtrl.signal.aborted) throw criarErroAborto(city.id, internoCtrl.signal.reason)

      pendentes.gpu = 0
      loaded = total
      prontoResolvido = true
      emitirProgresso()
      return {
        cityId: city.id,
        loaded: total,
        total,
        warm,
        elapsedMs: Math.max(0, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - inicioMs),
        modelos: modelosIniciais,
      }
    } catch (err) {
      falhou = true
      if (!internoCtrl.signal.aborted) internoCtrl.abort(err)
      if (ehErroAborto(err)) throw err
      const detalhe = err instanceof Error ? err.message : String(err)
      throw new Error(`Falha ao preparar cena de "${city.id}": ${detalhe}`, { cause: err })
    }
  })()

  // Evita unhandledRejection quando a cena é descartada sem que o chamador aguarde `view.ready`.
  ready.catch(() => {})

  // ── Fila incremental pós-revelação: Onda 1 ('corredor') → Onda 2 ('resto') + multidão ──
  let cargaIncrementalIniciada = false
  let emVooIncremental = 0
  let posJogadorAtual: Vec = { ...map.anchors.start }
  let frenteJogadorAtual: Vec = { ...planoOndas.frenteInicial }
  const MAX_CONCORRENCIA_INCREMENTAL = 2

  const contarOndaIncremental = (onda: 'corredor' | 'resto'): ContagemOnda => {
    let prontos = 0, totalOnda = 0, carregando = 0, falhas = 0
    for (const t of tarefasIncrementais) {
      if (t.onda !== onda) continue
      totalOnda++
      if (t.estado === 'pronta') prontos++
      else if (t.estado === 'carregando') carregando++
      else if (t.estado === 'falha') falhas++
    }
    return { prontos, total: totalOnda, carregando, falhas, concluida: prontos + falhas === totalOnda }
  }

  const contarProvisoriosVisiveis = (): number => {
    let n = 0
    if (player.visible) {
      let algumMesh = false
      player.traverse(x => { if ((x as THREE.Mesh).isMesh && x.visible) algumMesh = true })
      if (algumMesh) n++
    }
    for (const npc of npcs) {
      if (!npc.def.modelo || npc.ator) continue
      if (npc.placeholder.parent && npc.placeholder.visible) n++
    }
    return n
  }

  const liberarMultidaoSeCorredorConcluido = () => {
    if (disposed || internoCtrl.signal.aborted) return
    if (contarOndaIncremental('corredor').concluida) {
      multidaoCidade?.iniciar?.()
    }
  }

  const bombearIncremental = () => {
    if (disposed || internoCtrl.signal.aborted) return
    liberarMultidaoSeCorredorConcluido()
    while (emVooIncremental < MAX_CONCORRENCIA_INCREMENTAL) {
      const candidatas = candidatasIncrementais(tarefasIncrementais, posJogadorAtual)
      if (!candidatas.length) break
      const escolhida = priorizarPendentes(candidatas, posJogadorAtual, frenteJogadorAtual)[0]
      escolhida.estado = 'carregando'
      emVooIncremental++
      void escolhida.executar().then(
        () => { escolhida.estado = 'pronta' },
        () => { escolhida.estado = 'falha' },
      ).finally(() => {
        emVooIncremental--
        if (!disposed && !internoCtrl.signal.aborted) bombearIncremental()
      })
    }
  }

  const iniciarCargaIncremental = (pos?: Vec, frente?: Vec) => {
    if (disposed || internoCtrl.signal.aborted || cargaIncrementalIniciada) return
    cargaIncrementalIniciada = true
    if (pos) posJogadorAtual = { x: pos.x, z: pos.z }
    if (frente) frenteJogadorAtual = { x: frente.x, z: frente.z }
    // Alterna a fila GPU para fatiamento 1 textura / 1 compileAsync por quadro antes das ondas incrementais.
    preparoGpuLocal?.definirModo('suave')
    bombearIncremental()
  }

  const semMultidao = typeof location !== 'undefined' && new URLSearchParams(location.search).get('multidao') === '0'
  const view: View = {
    destaqueGuia: null,
    renderer,
    carregamentosEstacoes: estacoes.carregamentos,
    ready,
    onProgress(cb) {
      ouvintesProgresso.add(cb)
      if (ultimoProgresso) cb(ultimoProgresso)
      return () => { ouvintesProgresso.delete(cb) }
    },
    prepararPrimeiroQuadro(g) {
      if (disposed) return Promise.resolve()
      const s = g.state
      estadoAtual = s
      jogoAtual = g
      if (canvas.clientWidth > 0 && canvas.clientHeight > 0) view.resize()
      const aspect = canvas.clientHeight > 0 ? canvas.clientWidth / canvas.clientHeight : bridge.activeCamera().aspect
      const { entry } = bridge.sync(s, s.player, aspect, player, avatar?.root)
      if (!entry) {
        player.position.set(s.player.x, 0, s.player.z)
        player.visible = rig.snap(s.player, player.rotation.y)
        if (avatar) {
          avatar.root.position.copy(player.position)
          avatar.root.rotation.set(0, player.rotation.y, 0)
          avatar.root.visible = player.visible
          const estilo = acaoHeroi.estado.estiloAndar
          if (estilo !== estiloAtual || !animarHeroi) {
            estiloAtual = estilo
            const e = estilosAndar[estiloAtual % estilosAndar.length]
            animarHeroi = animador(avatar, { ...elenco.heroi.gestos, andar: [e.clipe] }, sementeDe('heroi'))
          }
          const eAtivo = estilosAndar[estiloAtual % estilosAndar.length]
          avatar.aquecerPassos?.([eAtivo.clipe, ...(elenco.heroi.gestos.correr ?? [])])
          animarHeroi('ocioso', 0)
          avatar.update(0)
        }
      }
      registrarLampioes()
      amb.seguirSol(player.position)
      amb.tempo(agoraJogo(s))
      amb.animar(0, player.position, rig.camera)
      horizonte.seguir(rig.camera)
      const relogio = workClock(g)
      for (const n of npcs) {
        const pose = poseAtividadeNpc(g, n.def.id)
        const viva = pose ? null : npcRotina(g, n.def.id)
        if (pose) {
          n.mesh.position.set(pose.pos.x, 0, pose.pos.z)
          if (pose.olharParado) n.mesh.rotation.y = Math.atan2(pose.olharParado.x - pose.pos.x, pose.olharParado.z - pose.pos.z)
        } else if (viva) {
          n.mesh.position.set(viva.pos.x, 0, viva.pos.z)
          if (viva.andando) n.mesh.rotation.y = Math.atan2(viva.dir.x, viva.dir.z)
          else if (viva.olharPara) n.mesh.rotation.y = Math.atan2(viva.olharPara.x - viva.pos.x, viva.olharPara.z - viva.pos.z)
        } else if (n.def.work) {
          const w = trabalho(n.def.at, relogio)
          n.mesh.position.set(w.pos.x, 0, w.pos.z)
          n.mesh.rotation.y = w.pos.x < n.def.at.x ? 0 : Math.PI
        } else {
          n.mesh.position.set(n.def.at.x, 0, n.def.at.z)
        }
        if (n.ator && n.animar) {
          const gestoInicial: Gesto = pose?.gestoParado ?? (viva?.andando ? 'andar' : 'ocioso')
          n.animar(gestoInicial, viva?.andando ? viva.velocidade : 0)
          n.ator.update(0)
          n.posado = true
        }
      }
      ring.visible = !!s.target
      if (s.target) ring.position.set(s.target.x, 0.05, s.target.z)
      const vis = atividadeVisual(g)
      correntezaAtividade.update(vis, 0, s.t, s.player, player.position.y)
      marker.visible = !!vis.objetivo
      if (vis.objetivo) marker.position.set(vis.objetivo.pos.x, vis.objetivo.sobreAgua ? 1.4 : 2.6, vis.objetivo.pos.z)
      scene.updateMatrixWorld(true)
      if (entry) renderer.render(scene, entry.rig.camera)
      else amb.render()
      // Dispara as ondas incrementais ('corredor' → 'resto' + multidão) logo após o 1º quadro desenhado.
      iniciarCargaIncremental(s.player, { x: Math.sin(player.rotation.y), z: Math.cos(player.rotation.y) })
      return Promise.resolve()
    },
    metricasMemoria() {
      const mem = renderer.info?.memory
      const progs = renderer.info?.programs
      return {
        geometries: mem?.geometries ?? 0,
        textures: mem?.textures ?? 0,
        programs: Array.isArray(progs) ? progs.length : 0,
        cacheModelos: typeof estatisticasCacheFn === 'function' ? estatisticasCacheFn().total : 0,
      }
    },
    estadoOndas() {
      const inicial: ContagemOnda = {
        prontos: Math.min(loaded, total),
        total,
        carregando: prontoResolvido || falhou ? 0 : Math.max(0, total - loaded),
        falhas: falhou ? 1 : 0,
        concluida: prontoResolvido,
      }
      return {
        inicial,
        corredor: contarOndaIncremental('corredor'),
        resto: contarOndaIncremental('resto'),
        provisoriosVisiveis: contarProvisoriosVisiveis(),
        multidaoIniciada: multidaoCidade?.iniciada?.() ?? false,
      }
    },
    dispose(manterModelos, manterTexturas) {
      if (disposed) return []
      disposed = true
      ouvintesProgresso.clear()
      if (signalExterno) signalExterno.removeEventListener('abort', aoAbortarExterno)
      if (!internoCtrl.signal.aborted) {
        internoCtrl.abort(criarErroAborto(city.id, 'cena descartada'))
      }
      if (typeof canvas.removeEventListener === 'function') {
        canvas.removeEventListener('webglcontextlost', aoPerderContexto)
      }
      if (preparoGpuLocal && typeof desligarPreparoGpuFn === 'function') {
        desligarPreparoGpuFn(preparoGpuLocal)
        preparoGpuLocal = null
      }
      if ((globalThis as { __ambiente?: unknown }).__ambiente === amb) {
        ;(globalThis as { __ambiente?: unknown }).__ambiente = undefined
      }

      bridge.dispose()
      multidaoCidade?.dispose?.()
      estacoes.dispose()
      ;(horizonte as { dispose?: () => void }).dispose?.()
      ;(amb as { dispose?: () => void }).dispose?.()

      avatar?.dispose?.(); avatar = null; animarHeroi = null
      correntezaAtividade.dispose()
      for (const n of npcs) {
        n.ator?.dispose?.(); n.ator = null; n.animar = null; n.mente = null
        if (!n.placeholder.parent) {
          descartarArvore(n.placeholder, { ignorarCompartilhados: true })
          n.placeholder.clear()
        }
        if (n.bread) {
          n.bread.removeFromParent()
          n.bread.geometry.dispose()
          ;(n.bread.material as THREE.Material).dispose()
          n.bread = null
        }
        if (n.bike) {
          n.bike.b.grupo.removeFromParent()
          descartarArvore(n.bike.b.grupo, { ignorarCompartilhados: true })
          n.bike.b.grupo.clear()
          n.bike = undefined
        }
      }
      if (bike) {
        bike.grupo.removeFromParent()
        descartarArvore(bike.grupo, { ignorarCompartilhados: true })
        bike.grupo.clear()
        bike = null; pedalador = null; sentador = null
      }

      descartarArvore(scene, { ignorarCompartilhados: true })
      scene.clear()
      streetRoot.clear()
      scene.environment = null
      scene.background = null
      scene.fog = null

      desenhoPorNome.clear()
      desenhoPorCaixa.clear()
      vidas.clear()
      buildings.length = 0
      waterMats.length = 0
      aguasCanal.length = 0
      npcs.length = 0
      tarefasIncrementais.length = 0
      estadoAtual = null
      jogoAtual = null

      // Evicta do cache global os modelos exclusivos da cidade anterior, mantendo apenas o conjunto compartilhado + destino.
      let descartados: string[] = []
      if (typeof descartarModelosExcetoFn === 'function') {
        const manter = new Set<string>(MODELOS_COMPARTILHADOS)
        if (opts.manterNoCacheAoDescartar) for (const m of opts.manterNoCacheAoDescartar) manter.add(m)
        if (manterModelos) for (const m of manterModelos) manter.add(m)
        descartados = descartarModelosExcetoFn(manter).descartados
      }
      if (typeof descartarTexturasExcetoFn === 'function') {
        const manterTex = new Set<string>(Array.isArray(texturasAguaConst) ? texturasAguaConst : [])
        if (typeof urlsTexturasAguaFn === 'function') for (const u of urlsTexturasAguaFn()) manterTex.add(u)
        if (manterTexturas) for (const t of manterTexturas) manterTex.add(t)
        descartarTexturasExcetoFn(manterTex)
      }

      ;(renderer as { renderLists?: { dispose?: () => void } }).renderLists?.dispose?.()
      if (!rendererInjetado) (renderer as { dispose?: () => void }).dispose?.()
      return descartados
    },
    multidao: () => multidaoCidade?.animados ?? 0,
    animando: () => {
      const figurantes = multidaoCidade && !semMultidao ? multidaoCidade.animados : 0
      return { moradores: moradoresAnimando, figurantes, total: moradoresAnimando + figurantes }
    },
    moradores: () => npcs.map(n => ({ id: n.def.id, pos: { x: n.mesh.position.x, z: n.mesh.position.z } })),
    acaoHeroi,
    frente: () => ({ x: Math.sin(player.rotation.y), z: Math.cos(player.rotation.y) }),
    duracaoGesto(g) {
      const c = (elenco.heroi.gestos as Record<string, string[]>)[g]?.[0]
      return c && avatar ? avatar.duracao(c) : undefined
    },
    referenceFrame() {
      const cam = bridge.activeCamera()
      const foot = new THREE.Vector3(player.position.x, 0, player.position.z).project(cam)
      const top = new THREE.Vector3(player.position.x, escala.adulto.altura, player.position.z).project(cam)
      return { fraction: Math.abs(top.y - foot.y) / 2, visible: player.visible && Math.abs(foot.z) < 1 }
    },
    orbit(dx, dy) {
      bridge.activeRig().orbit(dx, dy)
    },
    movement(right, forward) {
      return bridge.activeRig().movement(right, forward)
    },
    resize() {
      if (disposed) return
      const w = canvas.clientWidth, h = canvas.clientHeight
      renderer.setSize(w, h, false)
      bridge.resize(h > 0 ? w / h : 1)
      amb.resize(w, h)
    },
    pick(cx, cy) {
      const r = canvas.getBoundingClientRect()
      const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1)
      return bridge.pick(ndc)
    },
    project(p, y) {
      const cam = bridge.activeCamera()
      const v = new THREE.Vector3(p.x, y, p.z).project(cam)
      return { x: (v.x + 1) / 2 * canvas.clientWidth, y: (1 - v.y) / 2 * canvas.clientHeight, visible: Math.abs(v.z) < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 }
    },
    draw(g, dt) {
      if (disposed) return
      const s = g.state
      estadoAtual = s
      jogoAtual = g
      posJogadorAtual = { x: s.player.x, z: s.player.z }
      frenteJogadorAtual = { x: Math.sin(player.rotation.y), z: Math.cos(player.rotation.y) }
      if (prontoResolvido && !cargaIncrementalIniciada) iniciarCargaIncremental(posJogadorAtual, frenteJogadorAtual)
      const aspect = canvas.clientHeight > 0 ? canvas.clientWidth / canvas.clientHeight : bridge.activeCamera().aspect
      const { switched, entry } = bridge.sync(s, s.player, aspect, player, avatar?.root)
      const activeRig = bridge.activeRig()
      const vis = atividadeVisual(g)
      correnteza(aguasCanal, dt); espuma.correr(dt)
      amb.seguirSol(player.position)
      registrarLampioes()
      amb.tempo(agoraJogo(s))
      amb.animar(dt, player.position, rig.camera)
      horizonte.seguir(rig.camera)

      // jogador (compartilhado entre rua e interior; evita salto de velocidade no quadro da troca)
      const antes = player.position.clone()
      if (!switched) {
        updatePlayer(hero, activeRig, s.player, !!s.target, dt)
      }
      if (avatar) {
        const v = switched ? 0 : player.position.distanceTo(antes) / Math.max(dt, 1e-3)
        avatar.root.position.copy(player.position); avatar.root.rotation.set(0, player.rotation.y, 0)
        avatar.root.visible = player.visible
        const ac = acaoHeroi.estado
        const riding = !entry && ac.bicicleta
        const estilo = entry ? 0 : ac.estiloAndar
        // jeito de andar escolhido pelo jogador: o clipe de `andar` muda e o animador é refeito
        if (estilo !== estiloAtual || !animarHeroi) {
          estiloAtual = estilo
          const e = estilosAndar[estiloAtual % estilosAndar.length]
          avatar.aquecerPassos?.([e.clipe])
          animarHeroi = animador(avatar, { ...elenco.heroi.gestos, andar: [e.clipe] }, sementeDe('heroi'))
        }
        // andar, correr e, parado, o motor varia o gesto (respira, olha, coça a cabeça; na conversa, ouve e responde)
        const d = mente.decidir({ t: s.t, velocidade: v, conversando: s.phase === 'dialogo', distJogador: Infinity })
        // ação do jogador manda: pulo, rolagem, gesto; na bicicleta, a pose vem do IK sobre o parado
        let gesto: Gesto = d.gesto
        if (riding || (!entry && ac.sentado && ac.atual !== 'gesto')) gesto = 'ocioso'
        else if (!entry && ac.atual === 'pular') gesto = 'pular'
        else if (!entry && ac.atual === 'rolar') gesto = 'rolar'
        else if (!entry && ac.atual === 'gesto' && ac.gesto) gesto = ac.gesto as Gesto
        animarHeroi(gesto, v)
        avatar.update(dt)
        // o herói olha para quem fala com ele ou para o morador mais perto (até 4 m)
        if (!riding) {
          let alvoH: THREE.Vector3 | null = null
          const quem = s.phase === 'dialogo' ? npcs.find(n => n.def.id === s.talking) : npcs
            .filter(n => n.ator && Math.hypot(n.mesh.position.x - s.player.x, n.mesh.position.z - s.player.z) < 4)
            .sort((x, y) => Math.hypot(x.mesh.position.x - s.player.x, x.mesh.position.z - s.player.z) - Math.hypot(y.mesh.position.x - s.player.x, y.mesh.position.z - s.player.z))[0]
          if (quem) alvoH = new THREE.Vector3(quem.mesh.position.x, 1.5, quem.mesh.position.z)
          viver({ ator: avatar, def: { id: 'heroi' } }, dt, alvoH, s.phase === 'dialogo')
        }
        if (!entry && !riding) avatar.root.position.y += acaoHeroi.quadro.altura * (avatar.tem(elenco.heroi.gestos.pular[0]) ? 0 : 1)
        // bicicleta: estacionada no descanso onde o herói desceu, ou embaixo dele pedalando (sempre sob streetRoot)
        if (!entry && (ac.bicicleta || ac.estacionada) && !bike) {
          bike = bicicleta(medidas(avatar.root)); bike.grupo.name = 'bicicleta-heroi'; streetRoot.add(bike.grupo)
          pedalador = ciclista(avatar.root)
        }
        if (bike) {
          bike.grupo.visible = !entry && ((ac.bicicleta && avatar.root.visible) || !!ac.estacionada)
          if (riding && ac.pedal) {
            const pd = ac.pedal
            bike.estacionar(false)
            bike.grupo.position.set(player.position.x, 0, player.position.z); bike.grupo.rotation.set(0, pd.rumo, 0)
            bike.atualizar(pd)
            // corpo acompanha o rumo e inclina junto na curva
            avatar.root.rotation.set(0, pd.rumo, pd.inclinacao, 'YXZ')
            player.rotation.y = pd.rumo
            bike.grupo.updateMatrixWorld(true)
            const L = (p: THREE.Vector3) => bike!.grupo.localToWorld(p.clone())
            // saindo do lugar com força, levanta do selim
            const empe = pd.pedalando > 0.5 && pd.v < 2.2 ? 0.07 : 0
            const sel = L(bike.selim().add(new THREE.Vector3(0, empe, empe * 0.8)))
            const [pE, pD] = bike.pedais().map(L), [gE, gD] = bike.punhos().map(L)
            pedalador?.posar({ selim: sel, pedais: [pE, pD], punhos: [gE, gD],
              frente: new THREE.Vector3(Math.sin(pd.rumo), 0, Math.cos(pd.rumo)) })
          } else if (!entry && ac.estacionada) {
            avatar.root.rotation.set(0, player.rotation.y, 0)
            bike.grupo.position.set(ac.estacionada.pos.x, 0, ac.estacionada.pos.z); bike.grupo.rotation.set(0, ac.estacionada.rumo, 0)
            bike.atualizar({ rodado: 0, pedalando: 0, guidao: 0.35, inclinacao: 0 })
            bike.estacionar(true)
          }
        }
      }

      // marcador do alvo de toque (compartilhado)
      ring.visible = !!s.target
      if (s.target) ring.position.set(s.target.x, 0.05, s.target.z)

      if (entry) {
        entry.scene.update({ t: s.t, workClock: workClock(g), player: s.player, phase: s.phase, talking: s.talking, conversaCom: s.conversaCom ?? null }, dt)
        renderer.render(scene, entry.rig.camera)
        return
      }

      // sentado no banco: quadril no assento, pés no chão à frente, mãos nas coxas (IK, como na bicicleta)
      if (avatar && !entry && acaoHeroi.estado.sentado) {
        const st = acaoHeroi.estado.sentado
        sentador ??= ciclista(avatar.root)
        avatar.root.rotation.set(0, st.rumo, 0); player.rotation.y = st.rumo
        const f = new THREE.Vector3(Math.sin(st.rumo), 0, Math.cos(st.rumo)), lado = new THREE.Vector3(f.z, 0, -f.x)
        const base = new THREE.Vector3(st.pos.x, st.altura + 0.09, st.pos.z)
        const pe = (k: number) => new THREE.Vector3(st.pes.x, 0.09, st.pes.z).addScaledVector(lado, k * 0.13)
        const mao = (k: number) => base.clone().addScaledVector(f, 0.3).addScaledVector(lado, k * 0.15).setY(st.altura + 0.17)
        sentador?.posar({ selim: base, pedais: [pe(1), pe(-1)], punhos: [mao(1), mao(-1)], frente: f })
      }
      // ?multidao=0 desliga (medir FPS no celular com e sem)
      if (multidaoCidade && !semMultidao) {
        const ac = acaoHeroi.estado
        multidaoCidade.update(agoraJogo(s), s.t, dt, { pos: s.player, bicicleta: ac.bicicleta, v: ac.pedal?.v ?? 0, rumo: ac.pedal?.rumo ?? 0, campainhaEm: acaoHeroi.campainhaEm })
      }
      // Moradores: a atividade controla a pose de quem participa (ex.: resgate/corrida);
      // os demais seguem a rotina viva (ronda, trabalho ou parados) com recorte mobile.
      moradoresAnimando = 0
      const relogio = workClock(g)
      for (const n of npcs) {
        const pose = poseAtividadeNpc(g, n.def.id)
        if (pose) { npcAtividade(n, pose, dt, s); continue }
        if (!n.def.work) { moradorParado(n, dt); continue }
        const talking = interlocutor(s) === n.def.id
        // circulação no trabalho do núcleo (npcRotina → rotinaTrabalho: estante → balcão → vitrine), relógio
        // parado na conversa: sem salto, na mesma posição em que o núcleo a aborda; sem postos, o vai e vem antigo
        const viva = jogoAtual ? npcRotina(jogoAtual, n.def.id) : null
        const antigo = viva ? null : trabalho(n.def.at, relogio)
        const w = viva
          ? { pos: viva.pos, velocidade: viva.velocidade, sentido: viva.andando ? 1 : 0 }
          : antigo!
        const delta = Math.hypot(w.pos.x - n.mesh.position.x, w.pos.z - n.mesh.position.z)
        n.mesh.position.set(w.pos.x, 0, w.pos.z)
        const andando = !talking && w.sentido !== 0 && w.velocidade > 0.12
        const lugar = viva?.lugar ?? antigo?.posto ?? (w.pos.x < n.def.at.x ? 'estante' : 'balcao')
        // de frente para quem fala com ela; andando, para onde vai; parada, para o que faz no posto
        const alvo = talking ? Math.atan2(s.player.x - w.pos.x, s.player.z - w.pos.z)
          : andando ? (viva ? Math.atan2(viva.dir.x, viva.dir.z) : Math.atan2(antigo!.sentido, 0))
          : viva?.olharPara ? Math.atan2(viva.olharPara.x - w.pos.x, viva.olharPara.z - w.pos.z)
          // parada: na ponta da vitrine arruma a estante (de costas para a rua); no meio e no balcão, atende
          : lugar === 'estante' ? 0 : Math.PI
        virar(n.mesh, alvo, dt, talking ? 6 : 9)
        const distJ = Math.hypot(s.player.x - w.pos.x, s.player.z - w.pos.z)
        const d = menteDe(n, s).decidir({ t: s.t, velocidade: andando ? w.velocidade : 0, conversando: talking, distJogador: distJ, lugar })
        // notou o jogador chegando: cumprimenta de frente para ele
        if (!talking && !andando && d.gesto === 'acenar') virar(n.mesh, Math.atan2(s.player.x - w.pos.x, s.player.z - w.pos.z), dt, 6)
        if (!(talking || distJ < alcance.animar || !n.posado)) continue
        moradoresAnimando++
        n.posado = true
        if (n.ator && n.animar) {
          n.animar(d.gesto, w.velocidade)
          n.ator.update(dt)
          viver(n, dt, talking || d.olharJogador ? cabecaHeroi() : null, talking)
        } else {
          n.stride(andando ? delta : 0, dt)
          n.mesh.getObjectByName('arm')!.rotation.x = -0.9 + Math.sin(s.t * 3) * 0.4
          if (n.bread) n.bread.visible = w.sentido === 0
        }
      }
      // barcos, item carregado, tufos e correnteza: tudo pelo snapshot genérico da atividade
      correntezaAtividade.update(vis, dt, s.t, s.player, player.position.y)
      // seta do objetivo (A1)
      marker.visible = !!vis.objetivo
      if (vis.objetivo) marker.position.set(vis.objetivo.pos.x, (vis.objetivo.sobreAgua ? 1.4 : 2.6) + Math.sin(s.t * 4) * 0.15, vis.objetivo.pos.z)
      // destaque do Guia: aparece também em freeExplore (não depende do objetivo nem da seta A1)
      const dq = pontoDestaqueGuia(s, view.destaqueGuia)
      destaque.visible = !!dq && s.phase !== 'fim'
      if (dq && destaque.visible) {
        const p = 1 + 0.15 * Math.sin(s.t * 5)
        destaque.position.set(dq.x, 0, dq.z)
        destaqueAnel.scale.setScalar(p)
        destaqueAnelOuro.scale.setScalar(2 - p)
        destaqueMatAzul.opacity = 0.65 + 0.25 * Math.sin(s.t * 5)
      }
      amb.render()
    },
  }
  view.resize()
  return view
}
