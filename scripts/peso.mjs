// Orçamento de contexto (T-12): o que toda sessão carrega precisa continuar pequeno.
// Falha se algum arquivo passar do limite ou se algum teste citado não existir. Roda dentro de `npm run check`.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const vault = join(homedir(), 'Idiomas/Idiomas')
const KB = 1024
const contractFiles = existsSync('docs/contratos')
  ? readdirSync('docs/contratos').filter(f => f.endsWith('.md')).sort().map(f => [`docs/contratos/${f}`, 2.5 * KB])
  : []

const rules = [
  ['CLAUDE.md', 1 * KB],
  ['docs/constituicao.md', 6 * KB],
  ['docs/direcao.md', 3.5 * KB],
  ['docs/pedagogia.md', 4.5 * KB],
  ['docs/vault-patch.md', 4 * KB],
  ...contractFiles,
  ...readdirSync('.claude/skills').map(d => [`.claude/skills/${d}/SKILL.md`, 2.5 * KB]),
  [join(vault, '00-decisoes.md'), 2.6 * KB],
  [join(vault, '01-pendentes.md'), 3 * KB],
]
try {
  const hs = readdirSync(join(vault, 'handoffs')).filter(f => f.endsWith('.md') && !f.startsWith('_')).sort().map(f => join(vault, 'handoffs', f))
  const last = hs.at(-1)
  if (last) rules.push([last, 1 * KB])
  for (const f of readdirSync(join(vault, 'codigo'))) rules.push([join(vault, 'codigo', f), 1.8 * KB])
  for (const f of readdirSync(join(vault, 'specs'))) rules.push([join(vault, 'specs', f), 1.6 * KB])
  rules.push([join(vault, 'inicio.md'), 2 * KB], [join(vault, '02-gdd.md'), 1.2 * KB])
} catch { /* vault ausente (CI): confere só o repo */ }

let bad = 0, sessionLoad = 0
for (const [file, max] of rules) {
  let size
  try { size = Buffer.byteLength(readFileSync(file, 'utf8')) } catch { continue }
  const name = file.replace(vault + '/', 'vault/')
  // skill: só a descrição carrega sempre; o corpo entra quando a skill é usada (jogo-sessao é usada sempre)
  if (name.includes('.claude/skills/') && !name.includes('-sessao/')) sessionLoad += Buffer.byteLength(readFileSync(file, 'utf8').match(/^description:.*$/m)?.[0] ?? '')
  else if (!/^vault\/(codigo|specs)|inicio|gdd|^docs\//.test(name)) sessionLoad += size
  if (size > max) { bad++; console.log(`ACIMA  ${name}: ${size} B (limite ${max})`) }
}
console.log(`peso fixo por sessão (CLAUDE.md + descrições das skills + skill jogo-sessao + decisões + pendentes + último handoff): ${(sessionLoad / KB).toFixed(1)} KB ≈ ${Math.round(sessionLoad / 3.5)} tokens`)

function checkTestRefs(label, txt) {
  for (const m of txt.matchAll(/`([\w-]+\.test\.ts) › ([^`]+?)(?:…)?`/g)) {
    const file = m[1]
    const needle = m[2].replace('<nível>: ', '').trim()
    if (file === 'arquivo.test.ts' || needle === 'nome') continue
    const candidates = [join('src/core', file), join('src/ui', file)]
    const foundPath = candidates.find(p => existsSync(p))
    if (!foundPath) {
      bad++
      console.log(`SPEC   ${label}: arquivo de teste não encontrado: ${file}`)
      continue
    }
    const src = readFileSync(foundPath, 'utf8')
    if (!src.includes(needle)) {
      bad++
      console.log(`SPEC   ${label}: teste não encontrado: ${file} › ${needle}`)
    }
  }
}

// Cada critério de aceite citado em specs do vault, vault-patch ou contratos (`arquivo.test.ts › nome`) precisa existir.
try {
  for (const f of readdirSync(join(vault, 'specs'))) {
    checkTestRefs(`specs/${f}`, readFileSync(join(vault, 'specs', f), 'utf8'))
  }
} catch { /* vault ausente (CI) */ }

const repoDocs = [
  'docs/vault-patch.md',
  'docs/constituicao.md',
  'docs/pedagogia.md',
  ...contractFiles.map(([f]) => f),
]
for (const doc of repoDocs) {
  if (!existsSync(doc)) continue
  checkTestRefs(doc, readFileSync(doc, 'utf8'))
}

process.exit(bad ? 1 : 0)
