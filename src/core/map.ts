// Geometria do mapa e utilidades de caminho, sem render (T-03).
import { furnishings } from './ambiente.ts'
import { stationSolids } from './estacoes.ts'
import { buildingSolids, type Side, type Solid } from './entrada.ts'
import { escala } from './escala.ts'
import type { InteriorDef } from './interiores.ts'
import type { AmbienteLuz } from './luz.ts'
import type { ConteudoMultidao } from './multidao.ts'
import type { Vec } from './types.ts'

/** Modelo pintado (public/modelos/<nome>.glb) que substitui o desenho simples; a colisão continua a da caixa.
 * `giro` em radianos sobre y (0 = frente do modelo para +x, a convenção do Tripo, medida nos .glb); `area` ocupa outra pegada (ex.: o Münster inteiro). */
export interface Marco { nome: string; giro?: number; area?: { x: number; z: number; w: number; d: number } }
export type Box = ({ h: number; floors?: never } | { floors: number; h?: never }) & { x: number; z: number; w: number; d: number; color: string; entry?: Side; roof?: string; name?: string; kind?: 'casa' | 'muenster' | 'barraca' | 'machiya' | 'templo' | 'torii' | 'cairo' | 'mesquita' | 'arco' | 'torre-tambor' | 'loja-xian' | 'paifang' | 'quiosque' | 'georgiana' | 'pub-dublin' | 'ponte-dublin' | 'portico-dublin' | 'torre-dublin' | 'galeria-dublin'; modelo?: Marco; parteDe?: string
  /** Casario: lado da fachada (senão, o voltado para o centro) e kit próprio (senão, o do mapa). */
  frente?: '+x' | '-x' | '+z' | '-z'; kit?: string[]
  /** Balcão de rua (loja com balcão e prateleiras dentro da porta): gera a colisão do balcão (core/ambiente.ts). */
  balcaoRua?: boolean
  /** Detalhe declarativo de fachada que o render desenha (vitrine de padaria, arcadas). */
  detalheFachada?: 'padaria-vitrine' | 'arcadas' }
export interface Prop { x: number; z: number; kind: 'arvore' | 'fonte' | 'grade' | 'banco' | 'estojo'; r?: number; modelo?: Marco }

export interface MapData {
  /** Arquitetura da cidade: 'europa' (padrão: enxaimel, calcário, casario pintado ao fundo), 'japao' (render/japao.ts)
   * ou 'egito' (render/egito.ts) ou 'china' (render/china.ts). Fora de 'europa', nada de fachada, telhado de duas águas nem casario europeu ao fundo. */
  estilo?: 'europa' | 'japao' | 'egito' | 'china'
  /** Gente sem fala da cidade (core/multidao.ts); Freiburg usa content/multidao-freiburg.ts se ausente. */
  multidao?: ConteudoMultidao
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
  ground: string
  street?: { x: number; z: number; w: number; d: number }
  boxes: Box[]
  props: Prop[]
  /** Curso d'água principal (opcional): trilha que atividades e gatilhos culturais referenciam por nome. */
  water?: Vec[]
  /** Ramos opcionais do curso d'água (ex.: o certo e o errado de uma bifurcação). */
  branchOk?: Vec[]
  branchWrong?: Vec[]
  /** Pontos nomeados. Só `start` é obrigatório; `lookAt` orienta a câmera inicial (core/pacote-cidade.ts). */
  anchors: AnchorsMapa
  /** Relevo/horizonte declarativo atrás da cidade (render/horizonte.ts lê; sem isto, horizonte neutro). */
  horizonte?: HorizonteMapa
  labels: { text: string; at: Vec }[]
  /** Estações de trem: chegar perto abre o painel de viagem. */
  stations?: { id: string; at: Vec; label: string }[]
  /** Kit de casas pintadas (public/modelos/<nome>.glb) que enche as casas comuns, em fileira geminada. */
  kitCasas?: string[]
  /** Fator de escala aplicado ao desenho base (escalarMapa); 1 se ausente. */
  escala?: number
  /** Mosaicos de seixos do Reno na calçada diante das lojas (public/texturas/mosaico_<tipo>.jpg). */
  mosaicos?: { at: Vec; tipo: string; lado?: number }[]
  /** Canais rasos (Fischerau/Gerberau): retângulos de água com meio-fio baixo; não se anda dentro. */
  canais?: { x: number; z: number; w: number; d: number }[]
  /** Peças pintadas soltas (letreiros, ponte, crocodilo, bonde…): maior lado da pegada em `tamanho` m, `y` acima do chão. */
  enfeites?: { nome: string; at: Vec; giro?: number; tamanho: number; y?: number }[]
  /** Interiores acessíveis a partir deste mapa (espaço isolado da rua). */
  interiors?: InteriorDef[]
  /** Volumes sólidos extras para colisão pedestre (reaproveitados pelos interiores). */
  extraSolids?: Solid[]
  /** Ruas nomeadas da cidade (nome real, eixo de/até, largura em m): contam na meta de ruas (core/metas.ts). */
  ruas?: { nome: string; de: Vec; ate: Vec; largura: number }[]
  /** Céu, luz e chão próprios da cidade (meta de ambiente). Sem isto, a cidade usa o ambiente padrão de render/ambiente.ts. */
  ambiente?: AmbienteMapa
}

/** Âncoras do mapa: `start` + `lookAt` e pontos nomeados que atividades referenciam por chave (`anchorInicio`…). */
export interface AnchorsMapa {
  start: Vec
  lookAt?: Vec
  [nome: string]: Vec | undefined
}

/** Relevo ao fundo: cristas em camadas e um marco no alto (ex.: morro com torre), tudo em dados. */
export interface HorizonteMapa {
  /** Cristas da mais perto à mais longe: azimute (graus, 0 = +x, anti-horário) onde sobem, altura relativa e cor. */
  cristas: { distancia: number; cor: string; perfil: { azimute: number; altura: number }[] }[]
  /** Marco sobre o relevo (nome real), na direção `azimute`, para orientar o jogador.
   * `torre: true` desenha o mirante fino no topo (ex.: Schlossberg); sem isto, só o morro. */
  marco?: { nome: string; azimute: number; altura: number; torre?: boolean }
  /** Lado baixo/aberto (ex.: uma planície de rio), só descritivo. */
  planicie?: { nome: string; azimute: number }
}

/** Trilhas nomeadas do mapa que atividades e gatilhos referenciam (sem supor que existam). */
export function trilhaDoMapa(m: MapData, nome: string): Vec[] {
  const v = (m as unknown as Record<string, unknown>)[nome]
  return Array.isArray(v) && v.every(p => p && typeof p === 'object' && 'x' in p) ? v as Vec[] : []
}

/** Ponto nomeado em `anchors` (Vec), ou undefined. */
export function ancora(m: MapData, nome: string): Vec | undefined {
  const v = m.anchors?.[nome]
  return v && typeof v.x === 'number' && typeof v.z === 'number' ? v : undefined
}

/** Céu físico (Sky do three.js, também usado no reflexo/IBL) e fundo da cidade. Omitido = padrão. */
export interface AmbienteCeu {
  turbidity?: number
  rayleigh?: number
  mieCoefficient?: number
  mieDirectionalG?: number
  /** Cor de fundo atrás do céu de dia e de noite (hex). */
  fundoDia?: string
  fundoNoite?: string
  /** Base de `scene.environmentIntensity` (luz que vem do céu refletido). */
  intensidadeAmbiente?: number
}

export type { AmbienteLuz }

/** Ambiente próprio da cidade: céu, luz (core/luz.ts) e textura do chão em public/texturas/. */
export interface AmbienteMapa {
  ceu?: AmbienteCeu
  luz?: AmbienteLuz
  /** Arquivo em public/texturas/ (ex.: 'chao_freiburg.jpg'); sem isto, o chão padrão. */
  chao?: string
}

export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z)

export function pathLength(pts: Vec[]) {
  let L = 0
  for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i])
  return L
}

/** Ponto a `s` metros do início da polilinha, com a direção do trecho. */
export function pointAt(pts: Vec[], s: number): Vec & { dx: number; dz: number } {
  let left = Math.max(0, s)
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], seg = dist(a, b)
    if (left <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, left / seg) : 0
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / (seg || 1), dz: (b.z - a.z) / (seg || 1) }
    }
    left -= seg
  }
  const p = pts[pts.length - 1]
  return { x: p.x, z: p.z, dx: 0, dz: 0 }
}

/** Distância do ponto até a polilinha (para saber se o jogador pisou na água). */
export function distToPath(p: Vec, pts: Vec[]) {
  let best = Infinity
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]
    const vx = b.x - a.x, vz = b.z - a.z
    const L2 = vx * vx + vz * vz || 1
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.z - a.z) * vz) / L2))
    best = Math.min(best, Math.hypot(p.x - (a.x + vx * t), p.z - (a.z + vz * t)))
  }
  return best
}

const R = escala.adulto.raioColisao
const walls = new WeakMap<MapData, Solid[]>()
function walkBarriers(m: MapData) {
  let solids = walls.get(m)
  if (!solids) {
    solids = [...m.boxes.flatMap(buildingSolids), ...furnishings(m), ...stationSolids(m), ...(m.extraSolids ?? [])]
      .filter(s => s.bottom < escala.adulto.altura && s.top > 0)
    walls.set(m, solids)
  }
  return solids
}

const blockingProps = new WeakMap<MapData, MapData['props']>()
function walkProps(m: MapData) {
  let props = blockingProps.get(m)
  if (!props) {
    props = m.props.filter(o => o.kind === 'fonte' || o.kind === 'arvore')
    blockingProps.set(m, props)
  }
  return props
}

function blocked(m: MapData, p: Vec) {
  const b = m.bounds
  if (p.x < b.minX + R || p.x > b.maxX - R || p.z < b.minZ + R || p.z > b.maxZ - R) return true
  for (const o of walkBarriers(m)) {
    if (Math.abs(p.x - o.x) < o.w / 2 + R && Math.abs(p.z - o.z) < o.d / 2 + R) return true
  }
  for (const o of walkProps(m)) {
    if (dist(p, o) < (o.r ?? 0.6) + R) return true
  }
  return false
}

/** Anda de `from` rumo a `to` no máximo `step` metros, deslizando nas paredes. */
export function moveToward(m: MapData, from: Vec, to: Vec, step: number): Vec {
  const d = dist(from, to)
  if (d < 1e-6) return from
  const k = Math.min(1, step / d)
  const nx = from.x + (to.x - from.x) * k, nz = from.z + (to.z - from.z) * k
  if (!blocked(m, { x: nx, z: nz })) return { x: nx, z: nz }
  if (!blocked(m, { x: nx, z: from.z })) return { x: nx, z: from.z }
  if (!blocked(m, { x: from.x, z: nz })) return { x: from.x, z: nz }
  return from
}

export function isBlocked(m: MapData, p: Vec) { return blocked(m, p) }

/**
 * Rota pedestre para destinos explícitos (quadro/diário). Grade de 1 m, com
 * ligações verificadas contra os mesmos obstáculos do movimento; não simula
 * teleporte nem depende da geometria do renderizador.
 */
const MAX_GRID_CELLS = 4_000_000
interface RouteGrid {
  x0: number; z0: number; w: number; h: number
  cell: Uint8Array // 0 desconhecido, 1 livre, 2 bloqueado (ponto da grade)
  edgeX: Uint8Array // aresta (x,z)->(x+1,z): 0 desconhecido, 1 livre, 2 bloqueada
  edgeZ: Uint8Array // aresta (x,z)->(x,z+1)
}
const routeGrids = new WeakMap<MapData, RouteGrid | null>()
function routeGrid(m: MapData): RouteGrid | null {
  if (routeGrids.has(m)) return routeGrids.get(m)!
  const b = m.bounds
  const x0 = Math.floor(b.minX), z0 = Math.floor(b.minZ)
  const w = Math.ceil(b.maxX) - x0 + 1, h = Math.ceil(b.maxZ) - z0 + 1
  const grid = w > 0 && h > 0 && w * h <= MAX_GRID_CELLS
    ? { x0, z0, w, h, cell: new Uint8Array(w * h), edgeX: new Uint8Array(w * h), edgeZ: new Uint8Array(w * h) }
    : null
  routeGrids.set(m, grid)
  return grid
}

export function walkingRoute(m: MapData, from: Vec, to: Vec, avoid?: (p: Vec) => boolean): Vec[] {
  const clear = (a: Vec, b: Vec) => {
    const n = Math.max(1, Math.ceil(dist(a, b) / 0.2))
    for (let i = 1; i <= n; i++) {
      const p = { x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n }
      if (isBlocked(m, p) || avoid?.(p)) return false
    }
    return true
  }
  if (clear(from, to)) return [to]
  const G = routeGrid(m)
  if (!G) return walkingRouteBfs(m, from, to, clear)
  const { x0, z0, w, h } = G
  const total = w * h
  const gx = (i: number) => x0 + (i % w), gz = (i: number) => z0 + Math.floor(i / w)
  const staticEdge = (arr: Uint8Array, i: number, dx: number, dz: number) => {
    let v = arr[i]
    if (v) return v === 1
    const ax = gx(i), az = gz(i)
    v = 1
    for (let k = 1; k <= 5; k++) {
      if (blocked(m, { x: ax + dx * k / 5, z: az + dz * k / 5 })) { v = 2; break }
    }
    arr[i] = v
    return v === 1
  }
  const avoidCell = avoid ? new Int8Array(total) : null // 0 desconhecido, 1 evitar, -1 livre
  const avoids = (i: number) => {
    let v = avoidCell![i]
    if (!v) { v = avoid!({ x: gx(i), z: gz(i) }) ? 1 : -1; avoidCell![i] = v }
    return v === 1
  }
  /** Aresta de 1 m entre pontos da grade vizinhos (a = origem do índice da aresta). */
  const edgeClear = (lo: number, horizontal: boolean, hi: number, reverse: boolean) => {
    if (!(horizontal ? staticEdge(G.edgeX, lo, 1, 0) : staticEdge(G.edgeZ, lo, 0, 1))) return false
    if (!avoid) return true
    // destino da caminhada (hi se vai para frente; lo se vem de trás)
    const dstI = reverse ? lo : hi
    if (avoids(dstI)) return false
    const dxy = horizontal ? [1, 0] : [0, 1]
    const sI = reverse ? hi : lo
    const px = gx(sI), pz = gz(sI)
    const ddx = (reverse ? -1 : 1) * dxy[0], ddz = (reverse ? -1 : 1) * dxy[1]
    for (let k = 1; k < 5; k++) {
      if (avoid({ x: px + ddx * k / 5, z: pz + ddz * k / 5 })) return false
    }
    return true
  }
  const inGrid = (x: number, z: number) => x >= x0 && x < x0 + w && z >= z0 && z < z0 + h
  const hOf = (i: number) => Math.hypot(gx(i) - to.x, gz(i) - to.z)
  const START = -2
  const prev = new Int32Array(total).fill(-1)
  const gScore = new Int32Array(total)
  const closed = new Uint8Array(total)
  // min-heap por f
  const heapI: number[] = [], heapF: number[] = []
  const push = (i: number, f: number) => {
    let c = heapI.length
    heapI.push(i); heapF.push(f)
    while (c > 0) {
      const p = (c - 1) >> 1
      if (heapF[p] <= f) break
      heapI[c] = heapI[p]; heapF[c] = heapF[p]; c = p
    }
    heapI[c] = i; heapF[c] = f
  }
  const pop = () => {
    const top = heapI[0]
    const li = heapI.pop()!, lf = heapF.pop()!
    const n = heapI.length
    if (n > 0) {
      let c = 0
      for (;;) {
        let k = 2 * c + 1
        if (k >= n) break
        if (k + 1 < n && heapF[k + 1] < heapF[k]) k++
        if (heapF[k] >= lf) break
        heapI[c] = heapI[k]; heapF[c] = heapF[k]; c = k
      }
      heapI[c] = li; heapF[c] = lf
    }
    return top
  }
  const sx = Math.round(from.x), sz = Math.round(from.z)
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const x = sx + dx, z = sz + dz
    if (!inGrid(x, z)) continue
    if (!clear(from, { x, z })) continue
    const i = (x - x0) + (z - z0) * w
    if (prev[i] !== -1) continue
    prev[i] = START
    gScore[i] = 0
    push(i, hOf(i))
  }
  let best = -1
  let bestD = dist(from, to)
  while (heapI.length) {
    const i = pop()
    if (closed[i]) continue
    closed[i] = 1
    const p = { x: gx(i), z: gz(i) }
    const d = dist(p, to)
    if (d < bestD) { bestD = d; best = i }
    if (d <= 2 && clear(p, to)) { best = i; break }
    const px = i % w, pz = (i - px) / w
    for (let k = 0; k < 4; k++) {
      const nx = px + (k === 0 ? 1 : k === 1 ? -1 : 0), nz = pz + (k === 2 ? 1 : k === 3 ? -1 : 0)
      if (nx < 0 || nx >= w || nz < 0 || nz >= h) continue
      const j = nx + nz * w
      if (closed[j]) continue
      const ok = k === 0 ? edgeClear(i, true, j, false)
        : k === 1 ? edgeClear(j, true, i, true)
        : k === 2 ? edgeClear(i, false, j, false)
        : edgeClear(j, false, i, true)
      if (!ok) continue
      const ng = gScore[i] + 1
      if (prev[j] !== -1 && gScore[j] <= ng) continue
      prev[j] = i
      gScore[j] = ng
      push(j, ng + hOf(j))
    }
  }
  const bestV = best < 0 ? from : { x: gx(best), z: gz(best) }
  const path = clear(bestV, to) ? [to] : []
  for (let i = best; i >= 0; i = prev[i]) path.unshift({ x: gx(i), z: gz(i) })
  // Retira degraus da grade quando há linha de visão caminhável.
  const result: Vec[] = []
  let at = from
  for (let i = 0; i < path.length;) {
    let j = i
    while (j + 1 < path.length && clear(at, path[j + 1])) j++
    result.push(path[j])
    at = path[j]
    i = j + 1
  }
  return result
}

function walkingRouteBfs(m: MapData, from: Vec, to: Vec, clear: (a: Vec, b: Vec) => boolean): Vec[] {
  void m
  const key = (p: Vec) => `${p.x},${p.z}`
  const grid = (p: Vec) => ({ x: Math.round(p.x), z: Math.round(p.z) })
  const start = grid(from)
  const queue: Vec[] = []
  const previous = new Map<string, Vec>()
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const p = { x: start.x + dx, z: start.z + dz }
    if (!clear(from, p)) continue
    queue.push(p)
    previous.set(key(p), from)
  }
  let best = from
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]
    if (dist(p, to) < dist(best, to)) best = p
    if (dist(p, to) <= 2 && clear(p, to)) { best = p; break }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = { x: p.x + dx, z: p.z + dz }
      if (previous.has(key(next)) || !clear(p, next)) continue
      previous.set(key(next), p)
      queue.push(next)
    }
  }
  const path = clear(best, to) ? [to] : []
  for (let p = best; p !== from; p = previous.get(key(p))!) path.unshift(p)
  const result: Vec[] = []
  let at = from
  for (let i = 0; i < path.length;) {
    let j = i
    while (j + 1 < path.length && clear(at, path[j + 1])) j++
    result.push(path[j])
    at = path[j]
    i = j + 1
  }
  return result
}
