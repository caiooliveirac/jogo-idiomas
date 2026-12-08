// Modelos 3D pintados (Meshy, acervo do jogo antigo; procedência em public/modelos/CREDITOS.md).
// Suporta carga crítica (propaga falha de rede/aborto e limpa cache para retry), carga suave (fallback),
// detecção de cache quente (`emCache`) e descarte seletivo/total de memória GPU + clipes retargetados.
import * as THREE from 'three'
import { sorteador } from '../core/comportamento.ts'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import { retargetar } from './clipe.ts'
import { montarRosto } from './rosto.ts'
import { rostos } from '../content/rostos.ts'
import { reduzirTexturas } from './gpu.ts'
import { resolverUrlModelo, selecionarPerfilAssets } from './perfis-bridge.ts'
import {
  criarErroAborto,
  descartarArvore,
  descartarEsqueletos,
  desmarcarCompartilhado,
  ehErroAborto,
  marcarArvoreCompartilhada,
  marcarCompartilhado,
} from './descarte.ts'

export interface OpcoesCarregar {
  /** Quando true, falha de rede/decodificação ou aborto rejeita em vez de retornar null. */
  obrigatorio?: boolean
  /** Permite cancelar a espera de carregamento (rejeita com AbortError se obrigatorio). */
  signal?: AbortSignal
  /** Em `ator()`, cede ao event loop entre clipes retargetados pesados (ondas incrementais/multidão). */
  fatiarRetarget?: boolean
}

export interface EstatisticasCacheModelos {
  total: number
  prontos: number
  emVoo: number
  clipes: number
  passos: number
  nomes: string[]
}

export interface EstatisticasReducaoTexturas {
  total: number
  modelos: Record<string, number>
}

export interface ResumoEviccaoModelos {
  descartados: string[]
  clipesRemovidos: number
}

interface EntradaCache {
  nome: string
  url: string
  promessa: Promise<GLTF>
  gltf: GLTF | null
  evictado: boolean
}

const loader = new GLTFLoader()
loader.setMeshoptDecoder(MeshoptDecoder)
const cache = new Map<string, EntradaCache>()
let texturasReduzidasFallback = 0
const reducoesPorModelo = new Map<string, number>()

const ehMobile = () => selecionarPerfilAssets() === 'mobile'

/** Quantas texturas precisaram do fallback defensivo `reduzirTexturas` (deve ser 0 com variantes mobile ≤ 1024 px). */
export function estatisticasReducaoTexturas(): EstatisticasReducaoTexturas {
  return {
    total: texturasReduzidasFallback,
    modelos: Object.fromEntries(reducoesPorModelo.entries()),
  }
}

/** Preparo na GPU antes de o modelo ser entregue (só no celular, ligado por scene.ts; ver gpu.ts). */
let preparoGpu: ((o: THREE.Object3D) => Promise<void>) | null = null
export function usarPreparoGpu(fn: ((o: THREE.Object3D) => Promise<void>) | null) { preparoGpu = fn }
/** Desliga o preparo GPU apenas se o callback ativo ainda for `fn` (evita cancelar uma cena mais nova). */
export function desligarPreparoGpu(fn: (o: THREE.Object3D) => Promise<void>) { if (preparoGpu === fn) preparoGpu = null }

function normalizarNome(nome: string): string {
  const limpo = nome.replace(/^\/+/, '').replace(/\.glb$/i, '')
  const idx = limpo.indexOf('modelos/')
  return idx >= 0 ? limpo.slice(idx + 'modelos/'.length) : limpo
}

/** Resolve a URL do modelo antes do pedido de rede usando o contrato de perfis (mobile ≤ 1024 px vs desktop 2K). */
export function urlModelo(nome: string): string {
  const chave = normalizarNome(nome)
  return resolverUrlModelo(chave, { perfil: selecionarPerfilAssets(), base: import.meta.env.BASE_URL })
}

function descartarGltf(gltf: GLTF): void {
  const cenas = new Set<THREE.Object3D>()
  if (gltf.scene) cenas.add(gltf.scene)
  for (const s of gltf.scenes ?? []) if (s) cenas.add(s)
  for (const s of cenas) descartarArvore(s, { ignorarCompartilhados: false })
}

function comAborto<T>(promessa: Promise<T>, nome: string, signal?: AbortSignal): Promise<T> {
  if (!signal) return promessa
  if (signal.aborted) return Promise.reject(criarErroAborto(nome, signal.reason))
  return new Promise<T>((resolve, reject) => {
    const aoAbortar = () => reject(criarErroAborto(nome, signal.reason))
    signal.addEventListener('abort', aoAbortar, { once: true })
    promessa.then(
      val => { signal.removeEventListener('abort', aoAbortar); resolve(val) },
      err => { signal.removeEventListener('abort', aoAbortar); reject(err) },
    )
  })
}

/** Indica se o modelo já está carregado e pronto em cache quente para o perfil ativo (sem espera de rede). */
export function emCache(nome: string): boolean {
  const chave = normalizarNome(nome)
  const entrada = cache.get(chave)
  return Boolean(entrada && !entrada.evictado && entrada.gltf !== null && entrada.url === urlModelo(chave))
}

/**
 * Carregamento crítico de GLB: propaga falha de rede/decodificação e aborto,
 * removendo entradas falhas do cache para permitir retry limpo.
 */
export function carregarCritico(nome: string, signal?: AbortSignal): Promise<GLTF> {
  const chave = normalizarNome(nome)
  if (signal?.aborted) return Promise.reject(criarErroAborto(chave, signal.reason))
  const url = urlModelo(chave)
  const existente = cache.get(chave)
  if (existente && !existente.evictado) {
    if (existente.url === url) {
      if (existente.gltf) return Promise.resolve(existente.gltf)
      return comAborto(existente.promessa, chave, signal)
    }
    // Perfil de ativos mudou dinamicamente (ex.: testes alternando mobile/desktop): evicta a variante anterior.
    evictarModelos([chave])
  }
  const entrada: EntradaCache = {
    nome: chave,
    url,
    promessa: null as unknown as Promise<GLTF>,
    gltf: null,
    evictado: false,
  }
  let cargaBruta: Promise<GLTF>
  try {
    cargaBruta = Promise.resolve(loader.loadAsync(url))
  } catch (err) {
    cargaBruta = Promise.reject(err)
  }
  entrada.promessa = cargaBruta
    .then(async g => {
      if (entrada.evictado) {
        descartarGltf(g)
        throw criarErroAborto(chave, 'evictado durante o carregamento')
      }
      if (g.scene) marcarArvoreCompartilhada(g.scene)
      for (const s of g.scenes ?? []) if (s && s !== g.scene) marcarArvoreCompartilhada(s)
      // Rede de segurança defensiva no perfil mobile: não toca nem cria canvas em texturas já ≤ 1024 px.
      if (ehMobile()) {
        const reduzidas = reduzirTexturas(g.scene)
        if (reduzidas > 0) {
          texturasReduzidasFallback += reduzidas
          reducoesPorModelo.set(chave, (reducoesPorModelo.get(chave) ?? 0) + reduzidas)
        }
      }
      if (preparoGpu) await preparoGpu(g.scene)
      if (entrada.evictado) {
        descartarGltf(g)
        throw criarErroAborto(chave, 'evictado durante o preparo GPU')
      }
      entrada.gltf = g
      return g
    })
    .catch(err => {
      if (cache.get(chave) === entrada) cache.delete(chave)
      if (ehErroAborto(err)) throw err
      const detalhe = err instanceof Error ? err.message : String(err)
      throw new Error(`Falha ao carregar modelo "${chave}": ${detalhe}`, { cause: err })
    })
  // Evita rejeição órfã na entrada interna caso o chamador aborte antes de `loader.loadAsync` terminar.
  entrada.promessa.catch(() => {})
  cache.set(chave, entrada)
  return comAborto(entrada.promessa, chave, signal)
}

export function carregar(nome: string, opcoes?: OpcoesCarregar): Promise<GLTF | null> {
  if (opcoes?.obrigatorio) return carregarCritico(nome, opcoes.signal)
  return carregarCritico(nome, opcoes?.signal).catch(err => {
    if (!ehErroAborto(err)) console.warn('modelo', nome, err)
    return null
  })
}

/** Tira do cache os modelos listados em `nomes`, descartando GPU/CPU e clipes retargetados associados. */
export function evictarModelos(nomes: Iterable<string>): number {
  const remover = new Set<string>()
  for (const nome of nomes) remover.add(normalizarNome(nome))
  if (remover.size === 0) return 0
  let n = 0
  for (const chave of remover) {
    const entrada = cache.get(chave)
    if (!entrada) continue
    entrada.evictado = true
    cache.delete(chave)
    if (entrada.gltf) {
      descartarGltf(entrada.gltf)
      entrada.gltf = null
    }
    n++
  }
  for (const chave of [...clipesProntos.keys()]) {
    const partes = chave.split('|')
    const nomeModelo = normalizarNome(partes[0] ?? '')
    const fonteModelo = normalizarNome(partes[2] ?? '')
    if (remover.has(nomeModelo) || remover.has(fonteModelo)) {
      clipesProntos.delete(chave)
    }
  }
  for (const chave of [...passosProntos.keys()]) {
    const partes = chave.split('|')
    const nomeModelo = normalizarNome(partes[0] ?? '')
    const fonteModelo = normalizarNome(partes[2] ?? '')
    if (remover.has(nomeModelo) || remover.has(fonteModelo)) {
      passosProntos.delete(chave)
    }
  }
  return n
}


/** Textura pintada: nada de metal; anisotropia para o tecido não borrar em ângulo. */
export function ajustarMateriais(o: THREE.Object3D) {
  o.traverse(x => {
    const m = x as THREE.Mesh
    if (!m.isMesh) return
    for (const mt of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[]) {
      if (mt.isMeshStandardMaterial) { mt.metalness = 0; if (mt.map) mt.map.anisotropy = 8 }
    }
  })
}

/** Celular: não desenhar (nem na sombra nem na oclusão) o modelo que está fora da tela. Ligado por scene.ts. */
let recorte = false
export function usarRecorte(v: boolean) { recorte = v }
/** Folga da esfera de um personagem animado: o gesto não pode tirar braço ou perna da esfera medida em repouso. */
export const FOLGA_ESFERA_ANIMADA = 1.6

function prepara(o: THREE.Object3D) {
  const mobile = ehMobile()
  if (recorte) o.updateMatrixWorld(true)
  o.traverse(x => {
    const m = x as THREE.Mesh
    if (!m.isMesh) return
    m.castShadow = !mobile // perfil leve (celular): sem mapa de sombra; a sombra de contato continua
    m.frustumCulled = recorte
    if (recorte && (m as THREE.SkinnedMesh).isSkinnedMesh) {
      const sk = m as THREE.SkinnedMesh
      sk.computeBoundingSphere()
      if (sk.boundingSphere) sk.boundingSphere.radius *= FOLGA_ESFERA_ANIMADA
    }
  })
  ajustarMateriais(o)
}

/** Objeto parado com o maior lado em `tamanho` metros, apoiado no chão (y = 0) e centrado em x/z. */
export async function objeto(nome: string, tamanho: number, opcoes?: OpcoesCarregar): Promise<THREE.Group | null> {
  const g = await carregar(nome, opcoes)
  if (opcoes?.signal?.aborted) {
    if (opcoes.obrigatorio) throw criarErroAborto(nome, opcoes.signal.reason)
    return null
  }
  if (!g) return null
  const o = g.scene.clone(true)
  prepara(o)
  const box = new THREE.Box3().setFromObject(o)
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3())
  o.position.set(-c.x, -box.min.y, -c.z)
  const wrap = new THREE.Group()
  wrap.add(o)
  wrap.scale.setScalar(tamanho / Math.max(size.x, size.y, size.z, 1e-6))
  return wrap
}

/** Velocidade (m/s) em que o Walk/Run originais do Meshy assentam o pé, medida no modelo de 1,6–1,7 m. */
export const ritmoNatural = { Walk: 1.3, Run: 3.0 }

export interface Ator {
  root: THREE.Group
  /** Toca um clipe pelo nome (troca com transição curta); `ritmo` acelera ou freia. */
  gesto(clipe: string, ritmo?: number): void
  atual(): string
  tem(clipe: string): boolean
  clipes(): string[]
  /** duração do clipe em segundos */
  duracao(clipe: string): number | undefined
  /** Velocidade (m/s) em que o pé de apoio não patina no clipe de locomoção, medida no próprio modelo. */
  passo(clipe: string): number | undefined
  /** Pré-mede e coloca em cache de módulo os clipes de locomoção antes do 1º passo (evita engasgo no quadro). */
  aquecerPassos?(clipes?: readonly string[]): void
  update(dt: number): void
  /** Libera AnimationMixer, esqueletos clonados, plano de sombra local e malhas do rosto (sem tocar no cache GLTF). */
  dispose?(): void
}

const LOCOMOCAO = /walk|run|skip|strut/i
/** Clipes de conversa: a boca mexe enquanto um deles toca. */
const FALA = /talk|chat|interact|conversation|explain|argu/i

/**
 * Velocidade do pé de apoio em relação ao quadril num clipe que anda sem sair do lugar:
 * em cada quadro, o dedo mais baixo é o que está no chão; a velocidade dele para trás é a do corpo para a frente.
 */
export function medirPasso(o: THREE.Object3D, mixer: THREE.AnimationMixer, acao: THREE.AnimationAction): number | undefined {
  const toes: THREE.Object3D[] = [], hips: THREE.Object3D[] = []
  o.traverse(x => {
    const n = x.name.replace(/^.*mixamorig:?/i, '').toLowerCase()
    if ((x as THREE.Bone).isBone && (n === 'lefttoebase' || n === 'righttoebase')) toes.push(x)
    if ((x as THREE.Bone).isBone && n === 'hips') hips.push(x)
  })
  if (toes.length < 2 || !hips.length) return undefined
  const d = acao.getClip().duration, N = 60, dt = d / N
  const pw = (x: THREE.Object3D) => x.getWorldPosition(new THREE.Vector3())
  acao.reset().play()
  const vs: number[] = []
  let antes: { i: number; p: THREE.Vector3 } | null = null
  for (let k = 0; k <= N; k++) {
    mixer.setTime(k * dt); o.updateMatrixWorld(true)
    const h = pw(hips[0]), ps = toes.map(pw)
    const i = ps[0].y <= ps[1].y ? 0 : 1
    const rel = ps[i].sub(h).setY(0)
    if (antes && antes.i === i) vs.push(rel.distanceTo(antes.p) / dt)
    antes = { i, p: rel }
  }
  acao.stop()
  vs.sort((a, b) => a - b)
  return vs.length ? vs[Math.floor(vs.length / 2)] : undefined
}

/** Clipes já transferidos, por modelo/altura/fonte/clipe: clones do mesmo modelo reusam (figurantes). */
const clipesProntos = new Map<string, THREE.AnimationClip>()
/** Velocidades de passo medidas por `${nomeNorm}|${altura}|${fonte}|${clip.name}`: compartilhadas entre instâncias. */
const passosProntos = new Map<string, number | undefined>()

const cederEventLoop = () => new Promise<void>(r => setTimeout(r, 0))

let sombraMat: THREE.MeshBasicMaterial | null = null
/** Gradiente radial escuro e transparente, compartilhado por todos os personagens. */
function materialSombraContato() {
  if (sombraMat) return sombraMat
  let tex: THREE.Texture
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 31)
    r.addColorStop(0, 'rgba(0,0,0,0.85)'); r.addColorStop(0.55, 'rgba(0,0,0,0.35)'); r.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = r; g.fillRect(0, 0, 64, 64)
    tex = new THREE.CanvasTexture(c)
  } else tex = new THREE.Texture()
  marcarCompartilhado(tex)
  sombraMat = marcarCompartilhado(new THREE.MeshBasicMaterial({ map: tex, color: '#2a2030', transparent: true, opacity: 0.55, depthWrite: false }))
  return sombraMat
}

export interface OpcoesAtor extends OpcoesCarregar {
  /** Variação repetível por personagem (ritmo, transição e fases); sem ela, sorteio livre. */
  semente?: number
}

/**
 * Evicta e descarta da GPU/CPU todos os GLTFs que NÃO estão em `manter`,
 * limpando também os clipes retargetados associados aos modelos evictados.
 */
export function descartarModelosExceto(manter: ReadonlySet<string>): ResumoEviccaoModelos {
  const manterNorm = new Set<string>()
  for (const m of manter) manterNorm.add(normalizarNome(m))
  const descartados: string[] = []
  for (const [chave, entrada] of [...cache.entries()]) {
    if (manterNorm.has(chave)) continue
    entrada.evictado = true
    cache.delete(chave)
    if (entrada.gltf) {
      descartarGltf(entrada.gltf)
      entrada.gltf = null
    }
    descartados.push(chave)
  }
  let clipesRemovidos = 0
  for (const chave of [...clipesProntos.keys()]) {
    const partes = chave.split('|')
    const nomeModelo = normalizarNome(partes[0] ?? '')
    const fonteModelo = normalizarNome(partes[2] ?? '')
    if (!manterNorm.has(nomeModelo) || !manterNorm.has(fonteModelo)) {
      clipesProntos.delete(chave)
      clipesRemovidos++
    }
  }
  for (const chave of [...passosProntos.keys()]) {
    const partes = chave.split('|')
    const nomeModelo = normalizarNome(partes[0] ?? '')
    const fonteModelo = normalizarNome(partes[2] ?? '')
    if (!manterNorm.has(nomeModelo) || !manterNorm.has(fonteModelo)) {
      passosProntos.delete(chave)
    }
  }
  return { descartados, clipesRemovidos }
}

/** Evicta todos os modelos do cache e libera recursos compartilhados auxiliares (como a sombra de contato). */
export function limparCacheModelos(): ResumoEviccaoModelos {
  const res = descartarModelosExceto(new Set())
  texturasReduzidasFallback = 0
  reducoesPorModelo.clear()
  if (sombraMat) {
    if (sombraMat.map) { desmarcarCompartilhado(sombraMat.map); sombraMat.map.dispose?.() }
    desmarcarCompartilhado(sombraMat)
    sombraMat.dispose?.()
    sombraMat = null
  }
  return res
}

/** Estatísticas instantâneas do cache de GLTFs e clipes retargetados (telemetria e testes). */
export function estatisticasCache(): EstatisticasCacheModelos {
  let prontos = 0, emVoo = 0
  for (const e of cache.values()) {
    if (e.evictado) continue
    if (e.gltf) prontos++
    else emVoo++
  }
  return {
    total: prontos + emVoo,
    prontos,
    emVoo,
    clipes: clipesProntos.size,
    passos: passosProntos.size,
    nomes: [...cache.keys()],
  }
}

/**
 * Personagem com esqueleto: altura em metros, frente em +Z, clipes sem deslocar a raiz.
 * `clipsDe`: modelos ou pacotes de animação (só esqueleto + clipes, em public/modelos/anim/) cujos clipes
 * este personagem também usa; o mesmo nome em mais de uma fonte fica com a última.
 * `sementeOuOpcoes`: semente numérica repetível por personagem (ritmo, transição e fases), ou `OpcoesAtor`
 * (combinando carga obrigatória/AbortSignal e `semente` opcional). `opcoes` aceita `OpcoesCarregar` quando
 * o 6º argumento é a semente numérica.
 */
export async function ator(
  nome: string,
  altura: number,
  mao?: { nome: string; tamanho: number; offset: [number, number, number] },
  clipsDe: string | string[] = [],
  so?: string[],
  sementeOuOpcoes?: number | OpcoesAtor,
  opcoes?: OpcoesCarregar,
): Promise<Ator | null> {
  const semente = typeof sementeOuOpcoes === 'number' ? sementeOuOpcoes : sementeOuOpcoes?.semente
  const opcoesCarga: OpcoesCarregar | undefined = typeof sementeOuOpcoes === 'object' && sementeOuOpcoes !== null
    ? sementeOuOpcoes
    : opcoes
  const fontes = Array.isArray(clipsDe) ? clipsDe : [clipsDe]
  const [g, ...outras] = await Promise.all([carregar(nome, opcoesCarga), ...fontes.map(f => carregar(f, opcoesCarga))])
  if (opcoesCarga?.signal?.aborted) {
    if (opcoesCarga.obrigatorio) throw criarErroAborto(nome, opcoesCarga.signal.reason)
    return null
  }
  if (!g) return null
  const o = SkeletonUtils.clone(g.scene)
  prepara(o)
  o.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(o)
  const root = new THREE.Group()
  root.add(o)
  o.scale.multiplyScalar(altura / (box.max.y - box.min.y || 1))
  root.updateMatrixWorld(true)
  o.position.y -= new THREE.Box3().setFromObject(o).min.y
  // sombra de contato: mancha macia sob os pés (a sombra do sol some à noite e sob toldos)
  const blobGeo = new THREE.PlaneGeometry(altura * 0.6, altura * 0.6)
  const blob = new THREE.Mesh(blobGeo, materialSombraContato())
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; blob.renderOrder = 1; blob.name = 'sombra-contato'
  root.add(blob)

  if (mao) {
    let bone: THREE.Bone | null = null
    o.traverse(x => { if (!bone && (x as THREE.Bone).isBone && x.name.replace(/[:_]/g, '').toLowerCase().endsWith('righthand')) bone = x as THREE.Bone })
    let item: THREE.Group | null
    try {
      item = await objeto(mao.nome, 1, opcoesCarga)
    } catch (err) {
      blobGeo.dispose()
      descartarEsqueletos(o)
      throw err
    }
    if (opcoesCarga?.signal?.aborted) {
      blobGeo.dispose()
      descartarEsqueletos(o)
      if (opcoesCarga.obrigatorio) throw criarErroAborto(nome, opcoesCarga.signal.reason)
      return null
    }
    if (bone && item) {
      const b = bone as THREE.Bone
      const ws = b.getWorldScale(new THREE.Vector3()).x || 1
      const holder = new THREE.Group()
      // `objeto` sai com o maior lado em 1 m e a base na origem; centraliza na palma
      item.position.y = -0.5 * mao.tamanho
      item.scale.multiplyScalar(mao.tamanho)
      holder.add(item)
      holder.scale.setScalar(1 / ws)
      holder.position.set(mao.offset[0] / ws, mao.offset[1] / ws, mao.offset[2] / ws)
      b.add(holder)
    }
  }

  // Todo clipe passa pela transferência (mesmo o do próprio modelo): alinha eixos e repouso
  // entre esqueletos e assenta o pé no chão. Ver clipe.ts e a prova em scripts/postura.mjs.
  const mixer = new THREE.AnimationMixer(o)
  const acoes = new Map<string, THREE.AnimationAction>()
  const chavePorClipe = new Map<string, string>()
  const soSet = so && so.length > 0 ? new Set(so) : null
  const origemPropria = SkeletonUtils.clone(g.scene)
  const origens: [THREE.AnimationClip[], THREE.Object3D, string][] = [[g.animations, origemPropria, normalizarNome(nome)]]
  outras.forEach((f, i) => { if (f) origens.push([f.animations, f.scene, normalizarNome(fontes[i])]) })
  const nomeNorm = normalizarNome(nome)
  let abortouNoRetarget = false
  let retargetados = 0
  try {
    const registrarClipe = async (clip: THREE.AnimationClip, origem: THREE.Object3D, fonte: string, nomeClip: string) => {
      const chave = `${nomeNorm}|${altura}|${fonte}|${clip.name}`
      let pronto = clipesProntos.get(chave)
      if (!pronto) {
        if (opcoesCarga?.fatiarRetarget && retargetados > 0) {
          await cederEventLoop()
          if (opcoesCarga?.signal?.aborted) {
            abortouNoRetarget = true
            return
          }
        }
        pronto = retargetar(clip, origem, o)
        clipesProntos.set(chave, pronto)
        retargetados++
      }
      const a = mixer.clipAction(pronto)
      if (nomeClip === 'Wave') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true }
      acoes.get(nomeClip)?.stop()
      acoes.set(nomeClip, a)
      chavePorClipe.set(nomeClip, chave)
    }

    for (const [clips, origem, fonte] of origens) {
      for (const clip of clips) {
        if (clip.duration < 0.05) continue
        const nomeClip = clip.name.split('|').pop()!
        if (soSet && !soSet.has(nomeClip)) continue
        await registrarClipe(clip, origem, fonte, nomeClip)
        if (abortouNoRetarget) break
      }
      if (abortouNoRetarget) break
    }
    // Fallback para modelos sintéticos de teste que só trazem um clipe base (ex.: 'Idle') fora da lista `so`.
    if (!abortouNoRetarget && soSet && acoes.size === 0) {
      const baseClip = g.animations.find(c => c.duration >= 0.05 && c.name.split('|').pop() === 'Idle')
        ?? g.animations.find(c => c.duration >= 0.05)
      if (baseClip) {
        await registrarClipe(baseClip, origemPropria, nomeNorm, baseClip.name.split('|').pop()!)
      }
    }
  } finally {
    descartarEsqueletos(origemPropria)
  }
  if (abortouNoRetarget || opcoesCarga?.signal?.aborted) {
    mixer.stopAllAction()
    mixer.uncacheRoot(o)
    blobGeo.dispose()
    descartarEsqueletos(o)
    if (opcoesCarga?.obrigatorio && opcoesCarga.signal) throw criarErroAborto(nome, opcoesCarga.signal.reason)
    return null
  }
  // variação por personagem: ritmo dos gestos (±8%), transição e fases. Com `semente`, tudo é
  // determinístico (figurantes e moradores); sem ela, aleatório por carregamento.
  const rnd = semente === undefined ? Math.random : sorteador(semente)
  const proprio = 0.92 + rnd() * 0.16, transicao = 0.25 + rnd() * 0.2
  let cur = acoes.has('Idle') ? 'Idle' : [...acoes.keys()][0] ?? 'Idle'
  const inicial = acoes.get(cur)
  if (inicial) {
    // o clipe inicial não começa em time = 0: dois personagens lado a lado não respiram em uníssono
    if (inicial.loop === THREE.LoopRepeat) inicial.time = rnd() * inicial.getClip().duration
    inicial.play()
  }
  // rosto animável (pálpebras e boca) para quem tem medidas em content/rostos.ts
  const rosto = rostos[nome] ? montarRosto(o, rostos[nome]) : null
  let descartado = false

  function obterPasso(c: string): number | undefined {
    if (descartado || !LOCOMOCAO.test(c) || !acoes.has(c)) return undefined
    const chave = chavePorClipe.get(c)
    if (chave && passosProntos.has(chave)) return passosProntos.get(chave)
    // mede num clone para não interromper o que está tocando
    const copia = SkeletonUtils.clone(o)
    const m = new THREE.AnimationMixer(copia)
    root.add(copia); root.updateMatrixWorld(true)
    const medido = medirPasso(copia, m, m.clipAction(acoes.get(c)!.getClip()))
    root.remove(copia); m.uncacheRoot(copia); descartarEsqueletos(copia)
    if (chave) passosProntos.set(chave, medido)
    return medido
  }

  return {
    root,
    atual: () => cur,
    tem: c => acoes.has(c),
    clipes: () => [...acoes.keys()],
    duracao: c => acoes.get(c)?.getClip().duration,
    passo: obterPasso,
    aquecerPassos(clipes) {
      if (descartado) return
      const lista = clipes ? [...new Set(clipes)] : [...acoes.keys()]
      for (const c of lista) {
        if (LOCOMOCAO.test(c) && acoes.has(c)) obterPasso(c)
      }
    },
    gesto(clipe, ritmo = 1) {
      if (descartado) return
      const a = acoes.get(clipe)
      if (!a) return
      // ritmo próprio de cada personagem nos gestos (andar fica no ritmo do passo, para o pé não patinar)
      const anda = LOCOMOCAO.test(clipe)
      a.timeScale = anda ? ritmo : ritmo * proprio
      if (cur === clipe) return
      const prev = acoes.get(cur)
      a.reset()
      // fase própria em todo clipe em laço — parado E andando: vizinhos com o mesmo clipe não
      // gesticulam nem marcham em uníssono (a fase não muda o ritmo, então o pé não patina)
      if (a.loop === THREE.LoopRepeat) a.time = rnd() * a.getClip().duration
      a.fadeIn(transicao).play()
      prev?.fadeOut(transicao)
      cur = clipe
    },
    update(dt) { if (descartado) return; mixer.update(dt); rosto?.update(dt, FALA.test(cur)) },
    dispose() {
      if (descartado) return
      descartado = true
      mixer.stopAllAction()
      mixer.uncacheRoot(o)
      acoes.clear()
      chavePorClipe.clear()
      // Libera esqueletos clonados, plano local da sombra e malhas locais do rosto sem tocar nos recursos do cache GLTF.
      descartarArvore(root, { ignorarCompartilhados: true })
      root.removeFromParent()
      root.clear()
    },
  }
}

/** Marco da cidade: gira (`giro`), escala por igual para caber na pegada w × d e assenta no chão, centrado em (x, z). */
export async function marco(nome: string, x: number, z: number, w: number, d: number, giro = 0, opcoes?: OpcoesCarregar): Promise<THREE.Group | null> {
  const g = await carregar(nome, opcoes)
  if (opcoes?.signal?.aborted) {
    if (opcoes.obrigatorio) throw criarErroAborto(nome, opcoes.signal.reason)
    return null
  }
  if (!g) return null
  const o = g.scene.clone(true)
  prepara(o)
  o.rotation.y = giro
  const wrap = new THREE.Group()
  wrap.add(o)
  wrap.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(wrap)
  const size = box.getSize(new THREE.Vector3())
  const k = Math.min(w / (size.x || 1), d / (size.z || 1))
  wrap.scale.setScalar(k)
  const c = box.getCenter(new THREE.Vector3())
  o.position.set(-c.x, -box.min.y, -c.z)
  wrap.position.set(x, 0, z)
  return wrap
}

/** Casa do kit numa vaga do casario: gira para a frente, escala por igual para caber na vaga,
 * alinha a fachada com a frente da caixa (para a fileira ficar reta) e espelha às vezes. */
export async function casaNaVaga(
  v: { modelo: string; x: number; z: number; largura: number; profundidade: number; frente: '+x' | '-x' | '+z' | '-z'; espelho: boolean },
  giro: number,
  opcoes?: OpcoesCarregar,
): Promise<THREE.Group | null> {
  const g = await carregar(v.modelo, opcoes)
  if (opcoes?.signal?.aborted) {
    if (opcoes.obrigatorio) throw criarErroAborto(v.modelo, opcoes.signal.reason)
    return null
  }
  if (!g) return null
  const o = g.scene.clone(true)
  prepara(o)
  o.rotation.y = giro
  const wrap = new THREE.Group()
  wrap.add(o)
  wrap.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(wrap)
  const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3())
  const aoLongoX = v.frente === '+z' || v.frente === '-z'
  const ao = aoLongoX ? s.x : s.z, fundo = aoLongoX ? s.z : s.x
  // 15% acima do que cabe na vaga (pedido do Caio: casas um pouco maiores perto de gente de 1,65–1,74 m);
  // a fachada continua na frente da caixa; casa funda pode passar até 40% para trás (fica escondida)
  const k = Math.min(v.largura / (ao || 1), v.profundidade * 1.4 / (fundo || 1)) * 1.15
  o.position.set(-c.x, -box.min.y, -c.z)
  const inner = new THREE.Group(); inner.add(o)
  inner.scale.setScalar(k)
  if (v.espelho) { if (aoLongoX) inner.scale.x *= -1; else inner.scale.z *= -1 }
  const recuo = (v.profundidade - fundo * k) / 2
  const sinal = v.frente[0] === '+' ? 1 : -1
  const out = new THREE.Group(); out.add(inner)
  out.position.set(v.x + (aoLongoX ? 0 : sinal * recuo), 0, v.z + (aoLongoX ? sinal * recuo : 0))
  return out
}
