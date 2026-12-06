// Prova numérica da animação dos modelos (sem navegador): pele deformada de verdade (vértices),
// não só ossos. Durante Idle/Walk/Run, o rosto e as pontas dos pés têm de apontar para a frente
// do personagem (+Z, para onde o jogo o vira) e as duas pernas têm de seguir separadas.
// Uso: node scripts/postura.mjs <modelo> [clipsDe]   (arquivos em public/modelos/)
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { readFileSync } from 'node:fs'
import { retargetar } from '../src/render/clipe.ts'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'

const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder)
L.register(() => ({ name: 'semTextura', loadTexture: () => Promise.resolve(new THREE.Texture()) }))
// textura WebP (modelos leves do acervo) também não carrega no Node: o teste só mede malha e ossos
L.register(() => ({ name: 'EXT_texture_webp', loadTexture: () => Promise.resolve(new THREE.Texture()) }))
const carregar = n => new Promise((ok, e) => { const b = readFileSync(n.endsWith(".glb") ? n : `public/modelos/${n}.glb`); L.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, e) })

export async function postura(nome, clipsDe, nomes = ['Idle', 'Walk', 'Run']) {
  const [g, fonte] = await Promise.all([carregar(nome), clipsDe ? carregar(clipsDe) : null])
  const o = g.scene
  let mesh; o.traverse(x => { if (!mesh && x.isSkinnedMesh) mesh = x })
  const bones = mesh.skeleton.bones, idx = n => bones.findIndex(b => b.name.replace(/[:_]/g, '').endsWith(n))
  const pos = mesh.geometry.attributes.position, si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight
  const dono = i => { let best = -1, w = 0; for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > w) { w = sw.getComponent(i, k); best = si.getComponent(i, k) } return best }
  o.updateMatrixWorld(true)
  const v = new THREE.Vector3(), skinned = i => mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld)
  // frente em repouso: dos calcanhares para os dedos
  const p = n => bones[idx(n)].getWorldPosition(new THREE.Vector3())
  const frenteRepouso = p('LeftToeBase').sub(p('LeftFoot')).setY(0).normalize()
  const regiao = (nomes, frac) => {
    const ids = nomes.map(idx), vs = []
    for (let i = 0; i < pos.count; i++) if (ids.includes(dono(i))) vs.push(i)
    const proj = vs.map(i => skinned(i).dot(frenteRepouso)).sort((a, b) => a - b)
    const corte = proj[Math.floor(proj.length * (1 - frac))]
    return { todos: vs, frente: vs.filter(i => skinned(i).dot(frenteRepouso) >= corte) }
  }
  const cabeca = regiao(['Head'], 0.15), peE = regiao(['LeftFoot', 'LeftToeBase'], 0.2), peD = regiao(['RightFoot', 'RightToeBase'], 0.2)
  const pernaE = regiao(['LeftLeg'], 1).todos, pernaD = regiao(['RightLeg'], 1).todos
  const centro = ids => ids.reduce((a, i) => a.add(skinned(i)), new THREE.Vector3()).divideScalar(ids.length)
  const dirH = r => centro(r.frente).sub(centro(r.todos)).setY(0).normalize()
  const altura = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y
  const clips = fonte?.animations ?? g.animations
  const res = {}
  for (const nomeClip of nomes) {
    const bruto = clips.find(c => c.name.split('|').pop() === nomeClip)
    if (!bruto) continue
    const clip = retargetar(bruto, fonte ? fonte.scene : SkeletonUtils.clone(o), o)
    const mixer = new THREE.AnimationMixer(o); mixer.clipAction(clip).play()
    let rosto = 0, pes = 0, pernasMin = 9, chaoMin = 9, chaoMax = -9
    for (let t = 0; t < clip.duration; t += clip.duration / 16) {
      mixer.setTime(t); o.updateMatrixWorld(true)
      const z = new THREE.Vector3(0, 0, 1)
      rosto = Math.max(rosto, dirH(cabeca).angleTo(z) * 180 / Math.PI)
      // pé só conta apoiado (no ar, a ponta aponta para baixo e a direção horizontal some)
      let chao = 9
      for (const pe of [peE, peD]) {
        const baixo = Math.min(...pe.todos.filter((_, k) => k % 7 === 0).map(i => skinned(i).y))
        chao = Math.min(chao, baixo)
        if (baixo < altura * 0.03) pes = Math.max(pes, dirH(pe).angleTo(z) * 180 / Math.PI)
      }
      chaoMin = Math.min(chaoMin, chao); chaoMax = Math.max(chaoMax, chao)
      const a = centro(pernaE), b = centro(pernaD)
      pernasMin = Math.min(pernasMin, Math.hypot(a.x - b.x, a.z - b.z) / altura)
    }
    mixer.stopAllAction(); mixer.uncacheRoot(o)
    res[nomeClip] = { rostoGraus: +rosto.toFixed(1), pesGraus: +pes.toFixed(1), separacaoPernas: +pernasMin.toFixed(3), peMaisBaixoM: [+(chaoMin / altura).toFixed(3), +(chaoMax / altura).toFixed(3)] }
  }
  return res
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href && process.argv[2]) {
  const r = await postura(process.argv[2], process.argv[3] || undefined, process.argv[4] ? process.argv[4].split(',') : undefined)
  let ok = true
  for (const [c, m] of Object.entries(r)) {
    // rosto até 35° (olhar de lado faz parte do Idle), pés de apoio até 60° (ponta aberta é natural), canelas separadas ≥ 6% da altura
    // e o pé de apoio no chão: entre -2% e +4% da altura (sem afundar nem flutuar)
    const bom = m.rostoGraus <= 35 && m.pesGraus <= 60 && m.separacaoPernas >= 0.06 && m.peMaisBaixoM[0] >= -0.02 && m.peMaisBaixoM[1] <= (/run|jump|hop|skip|cheer/i.test(c) ? 0.12 : 0.04)
    ok &&= bom
    console.log(`${bom ? 'OK  ' : 'FALHA'} ${process.argv[2]} ${c}`, JSON.stringify(m))
  }
  process.exitCode = ok ? 0 : 1
}
