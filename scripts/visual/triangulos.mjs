// Motor visual · conta triângulos de um .glb lendo só o bloco JSON (sem three, sem decodificar buffers).
// Malha usada por N nós conta N vezes (é o que a GPU desenha); malha sem nó conta 1 (estimativa conservadora).
// Uso: node scripts/visual/triangulos.mjs <arquivo.glb> ...   → "<arquivo> <triângulos>"
import { readFileSync } from 'node:fs'

export function triangulosGlb(buf) {
  if (buf.length < 20 || buf.toString('ascii', 0, 4) !== 'glTF') throw new Error('não é GLB (magic glTF ausente)')
  const tam = buf.readUInt32LE(12)
  if (buf.toString('ascii', 16, 20) !== 'JSON') throw new Error('GLB sem bloco JSON no início')
  const g = JSON.parse(buf.toString('utf8', 20, 20 + tam))
  const acc = g.accessors ?? [], nos = g.nodes ?? []
  let total = 0
  ;(g.meshes ?? []).forEach((m, i) => {
    const usos = nos.filter(n => n.mesh === i).length || 1
    for (const p of m.primitives ?? []) {
      const n = acc[p.indices ?? p.attributes?.POSITION]?.count ?? 0, modo = p.mode ?? 4
      total += usos * (modo === 4 ? Math.floor(n / 3) : modo === 5 || modo === 6 ? Math.max(0, n - 2) : 0)
    }
  })
  return total
}

if (import.meta.url === `file://${process.argv[1]}`)
  for (const f of process.argv.slice(2)) console.log(f, triangulosGlb(readFileSync(f)))
