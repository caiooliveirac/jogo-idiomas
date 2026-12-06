// Frente de um .glb do Tripo: lado com mais detalhe nas paredes (janelas, portas, molduras).
// Convenção medida: +x. Uso: node scripts/frente.mjs public/modelos/casa1.glb ...
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { readFileSync } from 'node:fs'
const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder)
L.register(() => ({ name: 'semTextura', loadTexture: () => Promise.resolve(new THREE.Texture()) }))
export async function frente(arquivo) {
  const b = readFileSync(arquivo); const g = await new Promise((ok, e) => L.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, e))
  g.scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g.scene), s = box.getSize(new THREE.Vector3())
  const cnt = { '+x': 0, '-x': 0, '+z': 0, '-z': 0 }
  g.scene.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position, v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)
      if (v.y < box.min.y + s.y * 0.05 || v.y > box.min.y + s.y * 0.6) continue
      if (v.x > box.max.x - s.x * 0.1) cnt['+x']++; if (v.x < box.min.x + s.x * 0.1) cnt['-x']++
      if (v.z > box.max.z - s.z * 0.1) cnt['+z']++; if (v.z < box.min.z + s.z * 0.1) cnt['-z']++ } })
  const lado = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0]
  return { lado, cnt, tamanho: s.toArray().map(x => +x.toFixed(2)) }
}
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href)
  for (const f of process.argv.slice(2)) console.log(f.split('/').pop(), JSON.stringify(await frente(f)))
