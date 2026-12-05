// Orçamento de contexto (T-12): o que toda sessão carrega precisa continuar pequeno.
// Falha se algum arquivo passar do limite. Roda dentro de `npm run check`.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const vault = join(homedir(), 'Idiomas/Idiomas')
const KB = 1024
const rules = [
  ['CLAUDE.md', 1 * KB],
  ...readdirSync('.claude/skills').map(d => [`.claude/skills/${d}/SKILL.md`, 2.5 * KB]),
  [join(vault, '00 Decisões travadas.md'), 2.6 * KB],
  [join(vault, '01 Pendentes do Caio.md'), 3 * KB],
]
try {
  const hs = readdirSync(join(vault, 'handoffs')).filter(f => f.endsWith('.md')).map(f => join(vault, 'handoffs', f))
  const last = hs.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0]
  if (last) rules.push([last, 1 * KB])
  for (const f of readdirSync(join(vault, 'sistemas'))) rules.push([join(vault, 'sistemas', f), 1.8 * KB])
} catch { /* vault ausente (CI): confere só o repo */ }

let bad = 0, sessionLoad = 0
for (const [file, max] of rules) {
  let size
  try { size = Buffer.byteLength(readFileSync(file, 'utf8')) } catch { continue }
  const name = file.replace(vault + '/', 'vault/')
  // skill: só a descrição carrega sempre; o corpo entra quando a skill é usada (sessao é usada sempre)
  if (name.includes('.claude/skills/') && !name.includes('/sessao/')) sessionLoad += Buffer.byteLength(readFileSync(file, 'utf8').match(/^description:.*$/m)?.[0] ?? '')
  else if (!name.startsWith('vault/sistemas')) sessionLoad += size
  if (size > max) { bad++; console.log(`ACIMA  ${name}: ${size} B (limite ${max})`) }
}
console.log(`peso fixo por sessão (CLAUDE.md + descrições das skills + skill sessao + decisões + pendentes + último handoff): ${(sessionLoad / KB).toFixed(1)} KB ≈ ${Math.round(sessionLoad / 3.5)} tokens`)
process.exit(bad ? 1 : 0)
