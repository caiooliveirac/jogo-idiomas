// Orçamento de contexto (T-12): o que toda sessão carrega precisa continuar pequeno.
// Falha se algum arquivo passar do limite. Roda dentro de `npm run check`.
import { readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const vault = join(homedir(), 'Idiomas/Idiomas')
const KB = 1024
const rules = [
  ['CLAUDE.md', 1 * KB],
  ['docs/direcao.md', 3.5 * KB], ['docs/pedagogia.md', 4 * KB], ['docs/vault-patch.md', 4 * KB],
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
// Cada critério de aceite citado numa spec (`arquivo.test.ts › nome`) precisa existir de verdade.
try {
  for (const f of readdirSync(join(vault, 'specs'))) {
    const txt = readFileSync(join(vault, 'specs', f), 'utf8')
    for (const m of txt.matchAll(/`(\w+\.test\.ts) › ([^`]+?)(?:…)?`/g)) {
      const src = readFileSync(join('src/core', m[1]), 'utf8')
      const needle = m[2].replace('<nível>: ', '').trim()
      if (!src.includes(needle)) { bad++; console.log(`SPEC   specs/${f}: teste não encontrado: ${m[1]} › ${needle}`) }
    }
  }
} catch { /* vault ausente (CI) */ }
process.exit(bad ? 1 : 0)
