// Regenera docs/evidencias/issue-479/medidas.txt — geometria/escala/conectividade por código, sem navegador.
// Rodar: node docs/evidencias/issue-479/medidas.mjs  (Node 24, type stripping nativo dos .ts)
import { writeFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
const { cairoMapa: m } = await import(new URL('../../../src/content/cairo-mapa.ts', import.meta.url))
const { casario, casasComuns } = await import(new URL('../../../src/core/casario.ts', import.meta.url))
const { buildingSolids } = await import(new URL('../../../src/core/entrada.ts', import.meta.url))
const { escala, wallHeight } = await import(new URL('../../../src/core/escala.ts', import.meta.url))
const { dist, isBlocked, walkingRoute } = await import(new URL('../../../src/core/map.ts', import.meta.url))

const L = []
const say = s => L.push(s)
const r2 = n => Math.round(n * 100) / 100
const ANTIGOS = 15
const novos = m.boxes.slice(ANTIGOS)
const casas = novos.filter(b => b.kind === 'cairo')

const sha = execSync('git rev-parse --short HEAD', { cwd: new URL('../../../', import.meta.url).pathname }).toString().trim()
say(`# base ${sha} · node docs/evidencias/issue-479/medidas.mjs`)
say(`bounds: ${JSON.stringify(m.bounds)}`)
const area = (m.bounds.maxX - m.bounds.minX) * (m.bounds.maxZ - m.bounds.minZ)
say(`area: ${area} m²  (antes 4416; meta lote 8416; meta final 15000)`)
say(`caixas: ${m.boxes.length} total = ${ANTIGOS} antigas + ${novos.length} novas (${casas.length} casas cairo + ${novos.filter(b => b.kind === 'arco').length} arcos)`)
const alturas = casas.map(wallHeight)
say(`parede: ${r2(Math.min(...alturas))}–${r2(Math.max(...alturas))} m = ${r2(Math.min(...alturas) / escala.adulto.altura)}–${r2(Math.max(...alturas) / escala.adulto.altura)}× o herói de ${escala.adulto.altura} m`)
const fachada = b => (b.frente === '+x' || b.frente === '-x') ? b.d : b.w
const fundo = b => (b.frente === '+x' || b.frente === '-x') ? b.w : b.d
say(`fachada: ${r2(Math.min(...casas.map(fachada)))}–${r2(Math.max(...casas.map(fachada)))} m · profundidade: ${r2(Math.min(...casas.map(fundo)))}–${r2(Math.max(...casas.map(fundo)))} m`)
let sobre = 0
m.boxes.forEach((p, i) => { for (const q of m.boxes.slice(i + 1)) if (Math.abs(p.x - q.x) < (p.w + q.w) / 2 - 1e-6 && Math.abs(p.z - q.z) < (p.d + q.d) / 2 - 1e-6) sobre++ })
say(`sobreposições entre caixas: ${sobre}`)

function larguraLivre(em, eixo) {
  let a = 0, b = 0
  const p = s => eixo === 'x' ? { x: em.x + s, z: em.z } : { x: em.x, z: em.z + s }
  if (isBlocked(m, em)) throw new Error(`bloqueado: ${JSON.stringify(em)}`)
  while (!isBlocked(m, p(a - 0.05)) && a > -60) a -= 0.05
  while (!isBlocked(m, p(b + 0.05)) && b < 60) b += 0.05
  return b - a + 2 * escala.adulto.raioColisao
}
say('ruas N-S (largura livre entre paredes, m):')
for (const [nome, x] of [['Suq al-Sagha', 22], ['Darb al-Asfar', 42], ['Khan el-Khalili', 62]])
  say(`  ${nome} (x=${x}): ` + [-30, -20, 0, 5, 20].map(z => r2(larguraLivre({ x, z }, 'x'))).join(', '))
say('travessas L-O (m):')
for (const x of [30, 50]) say(`  x=${x}: norte(z=-13)=${r2(larguraLivre({ x, z: -13 }, 'z'))}  sul(z=11)=${r2(larguraLivre({ x, z: 11 }, 'z'))}`)
// faixa sul e largo: medidos sobre as fileiras (x de prédio), não sobre a boca das ruas — ver seções no fim
const arcos = novos.filter(b => b.kind === 'arco')
say('vão dos arcos: ' + arcos.map(a => `x=${a.x} → ${r2(larguraLivre({ x: a.x, z: a.z }, a.w >= a.d ? 'x' : 'z'))} m (${buildingSolids(a).length} pilares)`).join(' · '))

const destinos = {
  'Suq al-Sagha sul': { x: 22, z: 20 }, 'Suq al-Sagha norte': { x: 22, z: -30 },
  'Darb al-Asfar': { x: 42, z: 0 }, 'Khan el-Khalili': { x: 62, z: 0 },
  'travessa norte': { x: 30, z: -13 }, 'travessa sul': { x: 50, z: 11 },
  'largo do Khan': { x: 45, z: -44.5 }, 'faixa sul leste': { x: 60, z: 29.5 },
  'passagem norte (Katkhuda)': { x: 15, z: -50 }, 'borda leste': { x: 64, z: -30 },
  'arco al-Muizz': { x: 0, z: -54 }, 'Qalawun': { x: -4.4, z: -20 }, 'estação': { x: 0, z: 28 },
}
say(`conectividade walkingRoute desde anchors.start (${m.anchors.start.x},${m.anchors.start.z}):`)
let ok = 0
for (const [nome, p] of Object.entries(destinos)) {
  const rota = walkingRoute(m, m.anchors.start, p)
  const erro = dist(rota[rota.length - 1], p)
  if (!isBlocked(m, p) && erro < 1e-6) ok++
  say(`  ${erro < 1e-6 ? 'OK ' : 'FALHA'} ${nome}: ${rota.length} pontos, erro ${erro.toFixed(3)} m`)
}
say(`destinos alcançados: ${ok}/${Object.keys(destinos).length}`)
let livre = true
for (let z = m.bounds.maxZ - 1; z >= m.bounds.minZ + 1; z -= 0.25) if (isBlocked(m, { x: 0, z })) livre = false
say(`eixo x=0 livre de ponta a ponta: ${livre}`)
say(`casario sem kit: ${casario(m).length} vagas (fachadas=0)`)
const vagas = casario({ ...m, kitCasas: ['cairo-casa1', 'cairo-casa2', 'cairo-casa3'] })
say(`casario com kit futuro: ${vagas.length} vagas; casas comuns: ${casasComuns(m).length}`)
say('faixa sul (z=29.5, largura em z sobre as fileiras, m):')
for (const x of [10, 15, 30, 50, 68]) say(`  x=${x}: ${r2(larguraLivre({ x, z: 29.5 }, 'z'))}`)
say('largo do Khan (z=-44.5, fundo em z, m):')
for (const x of [30, 50, 68]) say(`  x=${x}: ${r2(larguraLivre({ x, z: -44.5 }, 'z'))}`)

writeFileSync(new URL('./medidas.txt', import.meta.url), L.join('\n') + '\n')
console.log(L.join('\n'))
