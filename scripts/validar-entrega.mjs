// Validador CLI de entrega (regras 1–12): roda em `npm run validar` e dentro de `npm run check`.
// Read-only: nunca chama APIs pagas, nunca muta public/voz/manifest.json nem grava arquivos.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { QUESTS } from '../src/content/desafios.ts'
import { rpg } from '../src/content/rpg.ts'
import { world } from '../src/content/world.ts'
import {
  findPaidApiReferences,
  validateContentPurity,
  validateWorldContent,
} from '../src/core/validar-conteudo.ts'

const root = process.cwd()
const failures = []

function listCodeFiles(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...listCodeFiles(full))
    else if (/\.(ts|mjs|js)$/.test(name)) out.push(full)
  }
  return out
}

// 1. Auditoria read-only de public/voz/
const voiceDir = join(root, 'public/voz')
const mp3Files = existsSync(voiceDir) ? readdirSync(voiceDir).filter(f => f.endsWith('.mp3')).sort() : []
const manifestPath = join(voiceDir, 'manifest.json')
let manifestClips = 0
let manifestWithBytes = 0
if (existsSync(manifestPath)) {
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    manifestClips = Array.isArray(manifest.clips) ? manifest.clips.length : 0
    manifestWithBytes = Array.isArray(manifest.clips)
      ? manifest.clips.filter(c => (c.bytes ?? 0) > 0 && Boolean(c.sha256)).length
      : 0
  } catch (err) {
    failures.push(`public/voz/manifest.json inválido: ${err instanceof Error ? err.message : String(err)}`)
  }
}

// 2. Validação determinística de cidades, quests, modalidades, escolhas, áudio e catálogo RPG
const result = validateWorldContent(world, QUESTS, rpg, { availableAudioFiles: mp3Files })
for (const err of result.errors) {
  failures.push(`[${err.code}] ${err.scope}: ${err.message}`)
}

// 3. Pureza de src/content/ e ausência de chamadas/URLs a APIs pagas em src/
const contentDir = join(root, 'src/content')
for (const file of readdirSync(contentDir).filter(f => f.endsWith('.ts')).sort()) {
  const src = readFileSync(join(contentDir, file), 'utf8')
  for (const issue of validateContentPurity(file, src)) {
    failures.push(`[${issue.code}] ${issue.scope}: ${issue.message}`)
  }
}

const srcFiles = listCodeFiles(join(root, 'src'))
let paidHits = 0
for (const file of srcFiles) {
  const src = readFileSync(file, 'utf8')
  const hits = findPaidApiReferences(src)
  if (hits.length) {
    paidHits += hits.length
    failures.push(`[paid-api] ${relative(root, file)}: referência proibida a API paga (${hits.join(', ')})`)
  }
}

// 4. Integridade dos links relativos da constituição e contratos
const constitutionDocs = ['docs/constituicao.md', 'docs/pedagogia.md']
const contractsDir = join(root, 'docs/contratos')
if (existsSync(contractsDir)) {
  for (const f of readdirSync(contractsDir).filter(x => x.endsWith('.md')).sort()) {
    constitutionDocs.push(join('docs/contratos', f))
  }
}

let checkedLinks = 0
let brokenLinks = 0
for (const relDoc of constitutionDocs) {
  const absDoc = join(root, relDoc)
  if (!existsSync(absDoc)) {
    failures.push(`[doc-missing] arquivo obrigatório ausente: ${relDoc}`)
    continue
  }
  const md = readFileSync(absDoc, 'utf8')
  const withoutCode = md.replace(/```[\s\S]*?```/g, '')
  for (const m of withoutCode.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const rawTarget = m[1].trim()
    if (!rawTarget || /^(https?:|mailto:|#)/i.test(rawTarget)) continue
    const cleanTarget = rawTarget.split('#')[0].split('?')[0].trim()
    if (!cleanTarget) continue
    checkedLinks++
    const resolved = resolve(dirname(absDoc), cleanTarget)
    if (!existsSync(resolved)) {
      brokenLinks++
      failures.push(`[broken-link] ${relDoc}: link relativo quebrado → ${rawTarget}`)
    }
  }
}

// 5. Telemetria de orçamento de contexto
const budgetItems = [
  ['CLAUDE.md', 1024],
  ['docs/constituicao.md', 6 * 1024],
  ['docs/pedagogia.md', 4.5 * 1024],
  ['docs/vault-patch.md', 4 * 1024],
]
if (existsSync(contractsDir)) {
  for (const f of readdirSync(contractsDir).filter(x => x.endsWith('.md')).sort()) {
    budgetItems.push([join('docs/contratos', f), 2.5 * 1024])
  }
}
const skillsDir = join(root, '.claude/skills')
if (existsSync(skillsDir)) {
  for (const d of readdirSync(skillsDir).sort()) {
    budgetItems.push([`.claude/skills/${d}/SKILL.md`, 2.5 * 1024])
  }
}

const budgetSummary = []
for (const [rel, max] of budgetItems) {
  const abs = join(root, rel)
  if (!existsSync(abs)) continue
  const bytes = Buffer.byteLength(readFileSync(abs, 'utf8'))
  budgetSummary.push({ rel, bytes, max, ok: bytes <= max })
  if (bytes > max) failures.push(`[budget] ${rel}: ${bytes} B > ${max} B`)
}

// Relatório objetivo
const status = failures.length === 0 ? 'PASS' : 'FAIL'
console.log(`=== VALIDAÇÃO DE ENTREGA: ${status} ===`)
console.log(`Cidades validadas: ${result.totals.cities} · Quests: ${result.totals.quests} · Desafios: ${result.totals.challenges}`)
for (const c of result.cities) {
  const cityFailed = result.errors.some(e => e.scope.startsWith(`city:${c.cityId}`))
  console.log(
    `  [${cityFailed ? 'FAIL' : 'PASS'}] ${c.cityId} (${c.lang}) — ` +
    `densidade: ${c.npcsUteis} NPCs úteis (meta ${c.metaDensidade.npcsUteis}), ` +
    `${c.figurantes} figurantes (meta ${c.metaDensidade.figurantes}), ` +
    `${c.locaisNomeados} locais nomeados / ${c.placasMapa} placas (meta ${c.metaDensidade.locaisFuncionais}) · ` +
    `áudio: ${c.clipesComMp3}/${c.clipesTotais} MP3 (${c.coberturaAudioPct}%), ${c.caracteresFaltando} chars pendentes`,
  )
}
console.log(
  `Áudio (read-only public/voz/): ${mp3Files.length} MP3 em disco · ` +
  `manifest.json: ${manifestWithBytes}/${manifestClips} marcados com bytes · ` +
  `total mundo: ${result.totals.clipesComMp3}/${result.totals.clipesTotais} MP3, ${result.totals.caracteresFaltando} chars pendentes`,
)
console.log(`Custos / fronteira: ${paidHits} referências a APIs pagas em src/ (${srcFiles.length} arquivos)`)
console.log(`Constituição: ${checkedLinks} links relativos verificados (${brokenLinks} quebrados)`)
console.log(
  `Orçamento de contexto: ${budgetSummary.filter(b => b.ok).length}/${budgetSummary.length} arquivos dentro do teto ` +
  `(maior contrato: ${Math.max(0, ...budgetSummary.filter(b => b.rel.startsWith('docs/contratos/')).map(b => b.bytes))} B / 2560 B)`,
)

if (failures.length > 0) {
  console.log('\nFalhas encontradas:')
  for (const f of failures) console.log(`  - ${f}`)
}

console.log('\nChecklist de prova no jogo (regras não automatizáveis estaticamente):')
console.log('  [ ] Princípio #8 (teste criativo): uma pessoa fluente no idioma ainda teria vontade de jogar?')
console.log('  [ ] Princípio #9 (desempenho real): 30–60 FPS estáveis no celular testando empiricamente 4 / 8 / 12 NPCs animados.')
console.log('  [ ] Princípio #11 (julgamento humano): sensação, ergonomia, ritmo e arte no link de preview (após aprovação).')
console.log('  [ ] Vault Obsidian: sincronizar docs/vault-patch.md em ~/Idiomas/Idiomas no Mac e rodar `npm run peso`.')
console.log('  [ ] Legado `idiomas`: inventariar áudios ElevenLabs, narrativas Fable, gramática e FSRS no Mac/magalu antes de gerar novo áudio/texto pago.')

process.exit(failures.length ? 1 : 0)
