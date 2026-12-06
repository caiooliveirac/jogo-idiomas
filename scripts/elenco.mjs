// Prova numérica do elenco (sem navegador), com a mesma montagem do jogo (src/render/modelo.ts):
// - altura real em pé (vértice mais alto da pele durante o gesto parado) contra a porta;
// - velocidade em que o pé de apoio não patina em cada clipe de andar;
// - cada clipe transferido mantém rosto, pés e chão do clipe original (scripts/referencia-clipes.json).
// Uso: node scripts/elenco.mjs
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import { readFileSync } from 'node:fs'
import { retargetar } from '../src/render/clipe.ts'
import { medirPasso } from '../src/render/modelo.ts'
import { elenco } from '../src/content/elenco.ts'
import { escala } from '../src/content/escala.ts'

const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder)
L.register(() => ({ name: 'semTextura', loadTexture: () => Promise.resolve(new THREE.Texture()) }))
// textura WebP (modelos leves do acervo) também não carrega no Node: o teste só mede malha e ossos
L.register(() => ({ name: 'EXT_texture_webp', loadTexture: () => Promise.resolve(new THREE.Texture()) }))
const carregar = n => new Promise((ok, e) => { const b = readFileSync(`public/modelos/${n}.glb`); L.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, e) })

/** Monta o personagem como `ator()` faz: altura em repouso = `altura`, pé em y = 0, clipes transferidos. */
export async function montar(papel) {
  const [g, ...fontes] = await Promise.all([carregar(papel.modelo), ...papel.clipes.map(carregar)])
  const o = SkeletonUtils.clone(g.scene)
  o.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(o)
  const root = new THREE.Group(); root.add(o)
  o.scale.multiplyScalar(papel.altura / (box.max.y - box.min.y || 1))
  root.updateMatrixWorld(true)
  o.position.y -= new THREE.Box3().setFromObject(o).min.y
  root.updateMatrixWorld(true)
  const clipes = new Map()
  const origens = [[g.animations, SkeletonUtils.clone(g.scene)], ...fontes.map(f => [f.animations, f.scene])]
  for (const [lista, origem] of origens) for (const c of lista) if (c.duration >= 0.05) clipes.set(c.name.split('|').pop(), retargetar(c, origem, o))
  return { root, o, clipes }
}

function pele(o) { const ms = []; o.traverse(x => { if (x.isSkinnedMesh) ms.push(x) }); return ms }

/** Topo da cabeça (m) ao longo do clipe: [menor, maior]. */
export function alturaNoClipe({ root, o }, clip) {
  const mixer = new THREE.AnimationMixer(o); mixer.clipAction(clip).play()
  const ms = pele(o), v = new THREE.Vector3()
  let menor = Infinity, maior = -Infinity
  for (let k = 0; k <= 12; k++) {
    mixer.setTime(clip.duration * k / 12); root.updateMatrixWorld(true)
    let topo = -Infinity
    for (const m of ms) { const n = m.geometry.attributes.position.count; for (let i = 0; i < n; i += 3) topo = Math.max(topo, m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).y) }
    menor = Math.min(menor, topo); maior = Math.max(maior, topo)
  }
  mixer.stopAllAction(); mixer.uncacheRoot(o)
  return [menor, maior]
}

export function passo({ o }, clip) {
  const mixer = new THREE.AnimationMixer(o)
  const r = medirPasso(o, mixer, mixer.clipAction(clip))
  mixer.stopAllAction(); mixer.uncacheRoot(o)
  return r
}

export async function medirElenco() {
  const out = {}
  for (const [id, papel] of Object.entries(elenco)) {
    const m = await montar(papel)
    const parado = papel.gestos.ocioso.find(c => m.clipes.has(c))
    const [menor, maior] = alturaNoClipe(m, m.clipes.get(parado))
    const andar = Object.fromEntries([...new Set([...(papel.gestos.andar ?? []), ...(papel.gestos.apressado ?? []), ...(papel.gestos.saltitar ?? []), ...(papel.gestos.correr ?? [])])]
      .filter(c => m.clipes.has(c)).map(c => [c, +passo(m, m.clipes.get(c)).toFixed(2)]))
    out[id] = { alturaPe: [+menor.toFixed(3), +maior.toFixed(3)], porta: escala.porta.altura, passoMps: andar }
  }
  return out
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  console.log(JSON.stringify(await medirElenco(), null, 1))
}
