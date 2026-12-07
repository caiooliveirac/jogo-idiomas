// Modelos 3D pintados (Meshy, acervo do jogo antigo; procedência em public/modelos/CREDITOS.md).
// Carregam depois da cena: até chegarem, fica o boneco simples; se falharem, ele continua.
import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import { retargetar } from './clipe.ts'
import { montarRosto } from './rosto.ts'
import { rostos } from '../content/rostos.ts'
import { perfilLeve, reduzirTexturas } from './gpu.ts'

const loader = new GLTFLoader()
loader.setMeshoptDecoder(MeshoptDecoder)
const cache = new Map<string, Promise<GLTF | null>>()
/** Perfil leve (celular, ver gpu.ts): texturas a 1024, sem sombra projetada e com recorte do que está fora da tela. */
const LEVE = perfilLeve()

/** Preparo na GPU antes de o modelo ser entregue (só no celular, ligado por scene.ts; ver gpu.ts). */
let preparoGpu: ((o: THREE.Object3D) => Promise<void>) | null = null
export function usarPreparoGpu(fn: ((o: THREE.Object3D) => Promise<void>) | null) { preparoGpu = fn }

export function carregar(nome: string): Promise<GLTF | null> {
  const url = `${import.meta.env.BASE_URL}modelos/${nome}.glb`
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url)
    .then(async g => { if (LEVE) reduzirTexturas(g.scene); if (preparoGpu) await preparoGpu(g.scene); return g })
    .catch(err => {
      console.warn('modelo', nome, err)
      // falha de rede (offline, abortado): não fica presa no cache, para "Tentar novamente" buscar de novo
      if (falhaDeRede(err)) { cache.delete(url); rastreio?.falhas.push(nome) }
      return null
    }))
  const p = cache.get(url)!
  if (rastreio) rastreio.registrar(nome, p)
  return p
}

// ---- Rastreio de carga (tela de transição, #595) ----
// Cada cena montada abre um rastreio: conta os modelos pedidos durante o preparo (progresso real, sem
// timer) e lembra os nomes para a evicção ao trocar de cidade. Só existe uma cena viva por vez.

/** Progresso real do preparo de uma cena (src/ui/transicao.ts mostra). */
export interface SceneLoadProgress {
  carregados: number
  total: number
  /** 0..1 (1 só quando tudo assentou) */
  fracao: number
  etapa: 'modelos' | 'primeiro-quadro' | 'pronto'
}

export interface RastreioCarga {
  nomes: Set<string>
  falhas: string[]
  registrar(nome: string, p: Promise<unknown>): void
  /** Resolve quando todo modelo pedido (inclusive os pedidos em cadeia) assentou; rejeita em falha de rede. */
  aguardar(onProgress?: (p: SceneLoadProgress) => void): Promise<void>
  encerrar(): void
}

let rastreio: RastreioCarga | null = null

/** Erro de transporte (sem rede, abortado, timeout); 404 de arquivo ausente segue com o boneco simples. */
export function falhaDeRede(err: unknown): boolean {
  if (err instanceof TypeError) return true
  const m = String((err as { message?: string })?.message ?? err)
  return /failed to fetch|networkerror|network error|abort|timed? ?out|ERR_/i.test(m)
}

export function iniciarRastreio(): RastreioCarga {
  const pendentes = new Set<Promise<unknown>>()
  let total = 0, feitos = 0, aberto = true
  const r: RastreioCarga = {
    nomes: new Set(),
    falhas: [],
    registrar(nome, p) {
      if (!aberto) return
      r.nomes.add(nome)
      if (pendentes.has(p)) return
      total++
      pendentes.add(p)
      void p.finally(() => { feitos++; pendentes.delete(p) })
    },
    async aguardar(onProgress) {
      const avisar = () => onProgress?.({ carregados: feitos, total, fracao: total ? Math.min(0.99, feitos / total) : 0, etapa: 'modelos' })
      avisar()
      for (;;) {
        if (r.falhas.length) throw new Error(`rede: ${r.falhas.join(', ')}`)
        if (pendentes.size) {
          await Promise.race([...pendentes].map(p => p.then(() => {}, () => {})))
          avisar()
          continue
        }
        // cede um ciclo para as cadeias (.then que pedem o próximo modelo) se registrarem; não é espera artificial
        await new Promise(res => setTimeout(res, 0))
        if (!pendentes.size) break
      }
      if (r.falhas.length) throw new Error(`rede: ${r.falhas.join(', ')}`)
      onProgress?.({ carregados: feitos, total, fracao: 1, etapa: 'modelos' })
    },
    encerrar() { aberto = false; if (rastreio === r) rastreio = null },
  }
  rastreio = r
  return r
}

/** Tira do cache os modelos usados pela cidade que saiu (e libera a GPU deles). */
export function evictarModelos(nomes: Iterable<string>): number {
  let n = 0
  for (const nome of nomes) {
    const url = `${import.meta.env.BASE_URL}modelos/${nome}.glb`
    const p = cache.get(url)
    if (!p) continue
    cache.delete(url)
    n++
    void p.then(g => { if (g) liberarObjeto(g.scene) })
  }
  return n
}

/** Quantos modelos estão no cache agora (medição de memória). */
export function cacheModelos(): number { return cache.size }

/** Libera geometrias, materiais e texturas de um objeto (não toca no renderer). */
export function liberarObjeto(o: THREE.Object3D) {
  o.traverse(x => {
    const m = x as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []
    for (const mt of mats) {
      for (const v of Object.values(mt)) if (v && (v as THREE.Texture).isTexture) (v as THREE.Texture).dispose()
      mt.dispose()
    }
  })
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
  if (recorte) o.updateMatrixWorld(true)
  o.traverse(x => {
    const m = x as THREE.Mesh
    if (!m.isMesh) return
    m.castShadow = !LEVE // perfil leve (celular): sem mapa de sombra; a sombra de contato continua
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
export async function objeto(nome: string, tamanho: number): Promise<THREE.Group | null> {
  const g = await carregar(nome)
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
  update(dt: number): void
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

/**
 * Personagem com esqueleto: altura em metros, frente em +Z, clipes sem deslocar a raiz.
 * `clipsDe`: modelos ou pacotes de animação (só esqueleto + clipes, em public/modelos/anim/) cujos clipes
 * este personagem também usa; o mesmo nome em mais de uma fonte fica com a última.
 */
/** Clipes já transferidos, por modelo/altura/fonte/clipe: clones do mesmo modelo reusam (figurantes). */
const clipesProntos = new Map<string, THREE.AnimationClip>()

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
  sombraMat = new THREE.MeshBasicMaterial({ map: tex, color: '#2a2030', transparent: true, opacity: 0.55, depthWrite: false })
  return sombraMat
}

export async function ator(nome: string, altura: number, mao?: { nome: string; tamanho: number; offset: [number, number, number] }, clipsDe: string | string[] = [], so?: string[]): Promise<Ator | null> {
  const fontes = Array.isArray(clipsDe) ? clipsDe : [clipsDe]
  const [g, ...outras] = await Promise.all([carregar(nome), ...fontes.map(carregar)])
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
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(altura * 0.6, altura * 0.6), materialSombraContato())
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; blob.renderOrder = 1; blob.name = 'sombra-contato'
  root.add(blob)

  if (mao) {
    let bone: THREE.Bone | null = null
    o.traverse(x => { if (!bone && (x as THREE.Bone).isBone && x.name.replace(/[:_]/g, '').toLowerCase().endsWith('righthand')) bone = x as THREE.Bone })
    const item = await objeto(mao.nome, 1)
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
  const passos = new Map<string, number | undefined>()
  const origens: [THREE.AnimationClip[], THREE.Object3D, string][] = [[g.animations, SkeletonUtils.clone(g.scene), nome]]
  outras.forEach((f, i) => { if (f) origens.push([f.animations, f.scene, fontes[i]]) })
  for (const [clips, origem, fonte] of origens) for (const clip of clips) {
    if (clip.duration < 0.05) continue
    const nomeClip = clip.name.split('|').pop()!
    if (so && !so.includes(nomeClip)) continue
    const chave = `${nome}|${altura}|${fonte}|${clip.name}`
    let pronto = clipesProntos.get(chave)
    if (!pronto) { pronto = retargetar(clip, origem, o); clipesProntos.set(chave, pronto) }
    const a = mixer.clipAction(pronto)
    if (nomeClip === 'Wave') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true }
    acoes.get(nomeClip)?.stop()
    acoes.set(nomeClip, a)
    passos.delete(nomeClip)
  }
  // variação por personagem: ritmo dos gestos (±8%) e duração da transição entre clipes
  const proprio = 0.92 + Math.random() * 0.16, transicao = 0.25 + Math.random() * 0.2
  let cur = acoes.has('Idle') ? 'Idle' : [...acoes.keys()][0] ?? 'Idle'
  acoes.get(cur)?.play()
  // rosto animável (pálpebras e boca) para quem tem medidas em content/rostos.ts
  const rosto = rostos[nome] ? montarRosto(o, rostos[nome]) : null
  return {
    root,
    atual: () => cur,
    tem: c => acoes.has(c),
    clipes: () => [...acoes.keys()],
    duracao: c => acoes.get(c)?.getClip().duration,
    passo(c) {
      if (!LOCOMOCAO.test(c) || !acoes.has(c)) return undefined
      if (!passos.has(c)) {
        // mede num clone para não interromper o que está tocando
        const copia = SkeletonUtils.clone(o)
        const m = new THREE.AnimationMixer(copia)
        root.add(copia); root.updateMatrixWorld(true)
        passos.set(c, medirPasso(copia, m, m.clipAction(acoes.get(c)!.getClip())))
        root.remove(copia); m.uncacheRoot(copia)
      }
      return passos.get(c)
    },
    gesto(clipe, ritmo = 1) {
      const a = acoes.get(clipe)
      if (!a) return
      // ritmo próprio de cada personagem nos gestos (andar fica no ritmo do passo, para o pé não patinar)
      const anda = LOCOMOCAO.test(clipe)
      a.timeScale = anda ? ritmo : ritmo * proprio
      if (cur === clipe) return
      const prev = acoes.get(cur)
      a.reset()
      // parado em laço começa em ponto aleatório: dois personagens com o mesmo clipe não ficam em sincronia
      if (!anda && a.loop === THREE.LoopRepeat) a.time = Math.random() * a.getClip().duration
      a.fadeIn(transicao).play()
      prev?.fadeOut(transicao)
      cur = clipe
    },
    update(dt) { mixer.update(dt); rosto?.update(dt, FALA.test(cur)) },
  }
}

/** Marco da cidade: gira (`giro`), escala por igual para caber na pegada w × d e assenta no chão, centrado em (x, z). */
export async function marco(nome: string, x: number, z: number, w: number, d: number, giro = 0): Promise<THREE.Group | null> {
  const g = await carregar(nome)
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
export async function casaNaVaga(v: { modelo: string; x: number; z: number; largura: number; profundidade: number; frente: '+x' | '-x' | '+z' | '-z'; espelho: boolean }, giro: number): Promise<THREE.Group | null> {
  const g = await carregar(v.modelo)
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
