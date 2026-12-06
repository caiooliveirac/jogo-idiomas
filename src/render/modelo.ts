// Modelos 3D pintados (Meshy, acervo do jogo antigo; procedência em public/modelos/CREDITOS.md).
// Carregam depois da cena: até chegarem, fica o boneco simples; se falharem, ele continua.
import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import { retargetar } from './clipe.ts'

const loader = new GLTFLoader()
loader.setMeshoptDecoder(MeshoptDecoder)
const cache = new Map<string, Promise<GLTF | null>>()

export function carregar(nome: string): Promise<GLTF | null> {
  const url = `${import.meta.env.BASE_URL}modelos/${nome}.glb`
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url).catch(err => { console.warn('modelo', nome, err); return null }))
  return cache.get(url)!
}

function prepara(o: THREE.Object3D) {
  o.traverse(x => {
    const m = x as THREE.Mesh
    if (!m.isMesh) return
    m.castShadow = true
    m.frustumCulled = false
    for (const mt of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[]) {
      // textura pintada: nada de metal; anisotropia para o tecido não borrar em ângulo
      if (mt.isMeshStandardMaterial) { mt.metalness = 0; if (mt.map) mt.map.anisotropy = 8 }
    }
  })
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

export type Gesto = 'Idle' | 'Walk' | 'Run' | 'Wave' | 'Interact'

/** Velocidade (m/s) em que cada clipe do Meshy assenta o pé sem patinar, medida no modelo de 1,6–1,7 m. */
export const ritmoNatural = { Walk: 1.3, Run: 3.0 }

export interface Ator {
  root: THREE.Group
  /** Troca de gesto com transição curta; `ritmo` acelera ou freia o clipe. */
  gesto(g: Gesto, ritmo?: number): void
  atual(): Gesto
  update(dt: number): void
}

/** Personagem com esqueleto: altura em metros, frente em +Z, clipes sem deslocar a raiz. */
export async function ator(nome: string, altura: number, mao?: { nome: string; tamanho: number; offset: [number, number, number] }, clipsDe?: string): Promise<Ator | null> {
  // Esqueletos Mixamo (Meshy, Tripo) aceitam os mesmos clipes: um modelo sem animação pega os de outro.
  const [g, fonte] = await Promise.all([carregar(nome), clipsDe ? carregar(clipsDe) : null])
  if (!g) return null
  const clips = fonte?.animations ?? g.animations
  const o = SkeletonUtils.clone(g.scene)
  prepara(o)
  o.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(o)
  const root = new THREE.Group()
  root.add(o)
  o.scale.multiplyScalar(altura / (box.max.y - box.min.y || 1))
  root.updateMatrixWorld(true)
  o.position.y -= new THREE.Box3().setFromObject(o).min.y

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
  const origem = fonte ? fonte.scene : SkeletonUtils.clone(g.scene)
  const mixer = new THREE.AnimationMixer(o)
  const acoes = new Map<string, THREE.AnimationAction>()
  for (const clip of clips) {
    const nomeClip = clip.name.split('|').pop()!
    const c = retargetar(clip, origem, o)
    const a = mixer.clipAction(c)
    if (nomeClip === 'Wave') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true }
    acoes.set(nomeClip, a)
  }
  let cur: Gesto = 'Idle'
  acoes.get('Idle')?.play()
  return {
    root,
    atual: () => cur,
    gesto(gesto, ritmo = 1) {
      const a = acoes.get(gesto)
      if (!a) return
      a.timeScale = ritmo
      if (cur === gesto) return
      const prev = acoes.get(cur)
      a.reset().fadeIn(0.25).play()
      prev?.fadeOut(0.25)
      cur = gesto
    },
    update(dt) { mixer.update(dt) },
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
  const k = Math.min(v.largura / (ao || 1), v.profundidade / (fundo || 1))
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
