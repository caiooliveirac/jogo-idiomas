// Gate único de orçamento e referências (repo obrigatório; vault opcional).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const vault = join(homedir(), 'Idiomas/Idiomas')
const KB = 1024
const contracts = ['agenda-recompensas', 'narrativa-estado', 'npc-knowledge', 'mundo-cidade', 'pipeline-conteudo']
const skills = ['jogo-sessao', 'jogo-cena', 'jogo-verificar', 'jogo-publicar', 'jogo-vozes']
const list = dir => existsSync(dir) ? readdirSync(dir) : []
const unique = xs => [...new Set(xs)].sort()
const contractFiles = unique([...contracts.map(n => n + '.md'), ...list('docs/contratos').filter(f => f.endsWith('.md'))])
const rules = [
  ['CLAUDE.md', KB], ['docs/constituicao.md', 6 * KB], ['docs/direcao.md', 3.5 * KB],
  ['docs/pedagogia.md', 4.5 * KB], ['docs/vault-patch.md', 4 * KB],
  ...contractFiles.map(f => ['docs/contratos/' + f, 2.5 * KB]),
  ...unique([...skills, ...list('.claude/skills')]).map(d => [`.claude/skills/${d}/SKILL.md`, 2.5 * KB]),
]
const vaultRules = [
  ['00-decisoes.md', 2.6 * KB], ['01-pendentes.md', 3 * KB], ['inicio.md', 2 * KB], ['02-gdd.md', 1.2 * KB],
  ...list(join(vault, 'codigo')).filter(f => f.endsWith('.md')).map(f => ['codigo/' + f, 1.8 * KB]),
  ...list(join(vault, 'specs')).filter(f => f.endsWith('.md')).map(f => ['specs/' + f, 1.6 * KB]),
]
const last = list(join(vault, 'handoffs')).filter(f => f.endsWith('.md') && !f.startsWith('_')).sort().at(-1)
if (last) vaultRules.push(['handoffs/' + last, KB])

let bad = 0, sessionLoad = 0
function fail(msg) { bad++; console.log(msg) }
function measure(name, txt, max) {
  const bytes = Buffer.byteLength(txt)
  console.log(`${bytes > max ? 'ACIMA' : 'OK'}  ${name}: ${bytes} B / ${Math.floor(max)} B`)
  if (bytes > max) bad++
  return bytes
}
function checkTestRefs(label, txt) {
  for (const m of txt.matchAll(/`([\w/.-]+\.test\.ts) › ([^`]+)`/g)) {
    const [, file, raw] = m
    const needle = raw.replace('<nível>: ', '').trim()
    if (file === 'arquivo.test.ts' && needle === 'nome') continue
    const found = [file, join('src/core', file), join('src/ui', file)].find(p => existsSync(p))
    if (!found) { fail(`SPEC ${label}: arquivo não encontrado: ${file}`); continue }
    const src = readFileSync(found, 'utf8')
    // Só títulos de testes, não comentários ou mensagens de assertions.
    const titles = [...src.matchAll(/^\s*(?:it|test)\(\s*(['"`])([^\n]*?)\1\s*,/gm)].map(m => m[2])
    if (!titles.some(title => needle.endsWith('…') ? title.includes(needle.slice(0, -1)) : title === needle || title.endsWith(': ' + needle))) {
      fail(`SPEC ${label}: teste não encontrado: ${file} › ${needle}`)
    }
  }
}
for (const [file, max] of rules) {
  if (!existsSync(file)) { fail(`AUSENTE  ${file}`); continue }
  const txt = readFileSync(file, 'utf8')
  const bytes = measure(file, txt, max)
  if (file.includes('/skills/') && !file.includes('-sessao/')) sessionLoad += Buffer.byteLength(txt.match(/^description:.*$/m)?.[0] ?? '')
  else if (!file.startsWith('docs/')) sessionLoad += bytes
  if (file.startsWith('docs/')) checkTestRefs(file, txt)
}
if (existsSync(vault)) {
  for (const [file, max] of vaultRules) {
    const path = join(vault, file)
    if (!existsSync(path)) { fail(`AUSENTE vault/${file}`); continue }
    const txt = readFileSync(path, 'utf8')
    const bytes = measure('vault/' + file, txt, max)
    if (/^(00-|01-|handoffs\/)/.test(file)) sessionLoad += bytes
    if (file.startsWith('specs/')) checkTestRefs(file, txt)
  }
} else console.log('Vault real ausente: somente patch auditado (não sincronizado).')

if (existsSync('docs/vault-patch.md')) {
  const patch = readFileSync('docs/vault-patch.md', 'utf8')
  const seen = new Set()
  for (const m of patch.matchAll(/^## `([^`]+)`[^\n]*\n\s*```markdown\n([\s\S]*?)^```\s*$/gm)) {
    const [, file, block] = m
    const max = vaultRules.find(([f]) => f === file)?.[1] ??
      (file.startsWith('specs/') ? 1.6 * KB : file.startsWith('handoffs/') ? KB : undefined)
    if (!max) { fail(`PATCH sem teto: ${file}`); continue }
    if (seen.has(file)) fail(`PATCH duplicado: ${file}`)
    seen.add(file)
    measure('patch/' + file, block, max)
  }
  for (const f of ['00-decisoes.md', 'inicio.md', '01-pendentes.md', 'specs/pedagogia.md']) {
    if (!seen.has(f)) fail(`PATCH ausente: ${f}`)
  }
  if (![...seen].some(f => f.startsWith('handoffs/'))) fail('PATCH ausente: handoff')
}
console.log(`peso fixo por sessão: ${sessionLoad} B ≈ ${Math.round(sessionLoad / 3.5)} tokens (sem contrato sob demanda)`)
process.exitCode = bad ? 1 : 0
