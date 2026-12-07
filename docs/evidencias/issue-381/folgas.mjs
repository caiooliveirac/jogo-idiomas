// Folga real da Konviktstraße (faixa x ∈ [36, 43], z ∈ [-18, 10]) a cada obstáculo existente.
// Rodar: node docs/evidencias/issue-381/folgas.mjs
// Distância ponto→faixa exata (distanciaFaixa); sólidos/mosaicos/canais medidos pelo contorno (8×8) + interior.
import { freiburgMapa as m } from '../../../src/content/freiburg-mapa.ts'
import { freiburgInteriors } from '../../../src/content/interiores.ts'
import { geometriaRua, distanciaFaixa } from '../../../src/core/ruas.ts'
import { buildingSolids } from '../../../src/core/entrada.ts'
import { benchSeat } from '../../../src/core/ambiente.ts'
const g = geometriaRua(m.ruas[0])
const distRet = (s) => {
  let best = Infinity
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
    best = Math.min(best, distanciaFaixa(g, { x: s.x - s.w / 2 + s.w * i / 8, z: s.z - s.d / 2 + s.d * j / 8 }))
  }
  return best
}
const linhas = []
for (const s of m.boxes.flatMap(buildingSolids)) linhas.push([`prédio/sólido (${s.x}, ${s.z})`, distRet(s)])
for (const b of m.props.filter(p => p.kind === 'banco')) linhas.push([`banco (${b.x}, ${b.z})`, distRet(benchSeat(b))])
for (const p of m.props.filter(p => p.kind === 'arvore' || p.kind === 'fonte')) linhas.push([`${p.kind} (${p.x}, ${p.z}) r=${p.r ?? 0.6}`, distanciaFaixa(g, p) - (p.r ?? 0.6)])
for (const mo of m.mosaicos ?? []) { const l = mo.lado ?? 1.2; linhas.push([`mosaico ${mo.tipo} (${mo.at.x}, ${mo.at.z})`, distRet({ x: mo.at.x, z: mo.at.z, w: l, d: l })]) }
for (const c of m.canais ?? []) linhas.push([`canal (${c.x}, ${c.z})`, distRet(c)])
for (const i of freiburgInteriors) linhas.push([`portal ${i.id} (${i.portal.at.x}, ${i.portal.at.z})`, distanciaFaixa(g, i.portal.at) - 0.6])
let agua = Infinity
for (const path of [m.water, m.branchOk, m.branchWrong]) for (let i = 1; i < path.length; i++) {
  const a = path[i - 1], b = path[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.05)
  for (let j = 0; j <= n; j++) agua = Math.min(agua, distanciaFaixa(g, { x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n }))
}
linhas.push(['Bächle (water + braços)', agua])
linhas.sort((a, b) => a[1] - b[1])
console.log('Faixa Konviktstraße: x ∈ [36, 43], z ∈ [-18, 10] · folga mínima por obstáculo (m):')
for (const [nome, d] of linhas.slice(0, 12)) console.log(`  ${d.toFixed(2).padStart(6)}  ${nome}`)
console.log(`FOLGA MÍNIMA GLOBAL: ${Math.min(...linhas.map(l => l[1])).toFixed(2)} m`)
