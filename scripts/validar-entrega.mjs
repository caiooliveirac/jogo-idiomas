// Validador CLI de entrega (regras 1–12): roda em `npm run validar` e dentro de `npm run check`.
// Read-only: nunca chama APIs pagas, nunca muta public/voz/manifest.json nem grava arquivos.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { inspecionarGeometriaGlbArquivo } from './assets-mobile.mjs'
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
    else if (/\.(ts|tsx|mts|cts|mjs|cjs|js|jsx)$/.test(name)) out.push(full)
  }
  return out
}

// 1. Auditoria read-only de public/voz/
const voiceDir = join(root, 'public/voz')
const mp3Files = existsSync(voiceDir) ? readdirSync(voiceDir, { withFileTypes: true }).filter(f => f.isFile() && f.name.endsWith('.mp3') && statSync(join(voiceDir, f.name)).size > 0).map(f => f.name).sort() : []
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

// 3. Pureza de src/content/ e ausência de chamadas/URLs a APIs pagas em src/
const contentDir = join(root, 'src/content')
for (const file of listCodeFiles(contentDir).sort()) {
  const src = readFileSync(file, 'utf8')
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

// Não avaliar módulos de conteúdo que já violaram a fronteira estática.
if (failures.length) {
  console.log('=== VALIDAÇÃO DE ENTREGA: FAIL (pré-auditoria) ===')
  for (const failure of failures) console.log(failure)
  process.exit(1)
}
const { QUESTS } = await import('../src/content/desafios.ts')
const { rpg } = await import('../src/content/rpg.ts')
const { world } = await import('../src/content/world.ts')
const { ORDERS } = await import('../src/content/encomendas/index.ts')
const { ESTACOES_VISUAIS } = await import('../src/content/estacoes.ts')

// 2. Validação determinística de cidades, quests, modalidades, escolhas, áudio e catálogo RPG
const result = validateWorldContent(world, QUESTS, rpg, { availableAudioFiles: mp3Files, orders: ORDERS })
for (const err of result.errors) {
  failures.push(`[${err.code}] ${err.scope}: ${err.message}`)
}

// Roteiro A1→B1 (src/core/roteiro.ts): zero trava por nível, escuta só com mp3 real, digitar ≠ falar,
// ajuda ≠ domínio e marca do Wanderbuch só por evidência demonstrada.
const { validarRoteiro } = await import('../src/core/roteiro.ts')
const { ROTEIROS } = await import('../src/content/roteiro.ts')
const { curriculoDe: curriculoDoRoteiro } = await import('../src/content/curriculo/index.ts')
// Régua de autoria (a mesma do `npm run lexico`), estrita nos nós das semanas jogáveis: sem `antigos` nem exceção.
const { lerFreq, reguaDoRoteiro } = await import('../src/core/lexico.ts')
const { lerRegua } = await import('./dados/regua.mjs')
const freqsRoteiro = {}
// Só os idiomas que os roteiros usam (o próprio e o das cidades das semanas): ler os demais não muda nenhuma checagem.
const langsRoteiro = new Set()
for (const r of Object.values(ROTEIROS)) {
  langsRoteiro.add(r.lang)
  for (const a of r.arcos) for (const s of a.semanas) {
    const l = world.cities[s.cidade]?.content.lang
    if (l) langsRoteiro.add(l)
  }
}
for (const lang of langsRoteiro) {
  const f = join(root, 'scripts/dados', `freq-${lang}.txt`)
  if (existsSync(f)) freqsRoteiro[lang] = lerFreq(readFileSync(f, 'utf8'))
}
const reguaRoteiro = reguaDoRoteiro(freqsRoteiro, lerRegua())
for (const [lang, roteiro] of Object.entries(ROTEIROS)) {
  const erros = validarRoteiro(roteiro, { world, quests: QUESTS, curriculo: curriculoDoRoteiro(lang), audioFiles: mp3Files, itens: rpg.items, regua: reguaRoteiro })
  for (const e of erros) failures.push(`[roteiro:${e.code}] ${e.scope}: ${e.message}`)
  console.log(`Roteiro ${roteiro.id} validado: ${roteiro.arcos.length} arcos · ${roteiro.arcos.reduce((n, a) => n + a.semanas.length, 0)} semanas · régua do léxico estrita nas semanas jogáveis · erros: ${erros.length}`)
}

// Encomendas são parte do mesmo gate, inclusive quando uma nova cena entra só por JSON.
const { validateOrderDef } = await import('../src/core/encomendas.ts')
const orderIds = new Set()
for (const order of ORDERS) {
  if (orderIds.has(order.id)) failures.push(`[order] id duplicado: ${order.id}`)
  orderIds.add(order.id)
  for (const error of validateOrderDef(order, { world, rpg }).errors) {
    failures.push(`[order] ${order.id}: ${error}`)
  }
}
console.log(`Encomendas validadas: ${ORDERS.length} · variantes: ${ORDERS.reduce((n, o) => n + o.variants.length, 0)}`)

// Descobertas de informação também entram no gate de entrega.
const { DISCOVERIES } = await import('../src/content/descobertas/index.ts')
const { discoveryChallengeId, validateDiscoveryDef } = await import('../src/core/descobertas.ts')
const discoveryIds = new Set()
// Uma descoberta não pode confundir histórico/evidências/vocabulário de outra
// aventura. As modalidades usam o mesmo ID somente dentro da própria definição.
const usedChallengeIds = new Set([
  ...Object.values(world.cities).flatMap(c => (c.content.challenges ?? []).map(ch => ch.id)),
  ...ORDERS.flatMap(o => Object.values(o.challengeIds ?? {})),
])
for (const discovery of DISCOVERIES) {
  if (discoveryIds.has(discovery.id)) failures.push(`[discovery] id duplicado: ${discovery.id}`)
  discoveryIds.add(discovery.id)
  const challengeId = discoveryChallengeId(discovery)
  if (usedChallengeIds.has(challengeId)) failures.push(`[discovery] challengeId em uso: ${challengeId}`)
  usedChallengeIds.add(challengeId)
  for (const error of validateDiscoveryDef(discovery, { world, rpg }).errors) {
    failures.push(`[discovery] ${discovery.id}: ${error}`)
  }
}
console.log(`Descobertas validadas: ${DISCOVERIES.length} · variantes: ${DISCOVERIES.reduce((n, d) => n + d.variants.length, 0)}`)

// Tarefas comunicativas das 5 fases (city.tarefas) + lista-alvo do idioma/nível.
const { validarInstanciaTarefa } = await import('../src/core/conversa/tarefa-estado.ts')
const { FICHAS } = await import('../src/content/conversa/index.ts')
const { curriculoDe } = await import('../src/content/curriculo/index.ts')
const { fichasDaCidade } = await import('../src/core/conversa/ficha-derivada.ts')
const { CANONICAL_KNOWLEDGE } = await import('../src/core/conhecimento.ts')
const listaCache = new Map()
const carregarListaAlvo = (lang, nivel) => {
  const chave = `${lang}-${nivel.toLowerCase()}`
  if (listaCache.has(chave)) return listaCache.get(chave)
  const arq = join(root, 'src/content/lista-alvo', `${chave}.json`)
  const dado = existsSync(arq) ? JSON.parse(readFileSync(arq, 'utf8')) : null
  listaCache.set(chave, dado)
  return dado
}
const tarefaIds = new Set()
let totalTarefas = 0
let cidadesComTarefas = 0
let tarefasComVariacao = 0
let tarefasComPosProblema = 0
for (const entry of Object.values(world.cities)) {
  const city = entry.content
  const rawTarefas = Array.isArray(city.tarefas) ? city.tarefas : []
  if (!rawTarefas.length) continue
  cidadesComTarefas++
  const fichas = fichasDaCidade(city, FICHAS[city.id], CANONICAL_KNOWLEDGE.npcs)
  const curriculo = curriculoDe(city.lang)
  for (const raw of rawTarefas) {
    totalTarefas++
    if (raw?.variacao !== undefined || raw?.fazer?.variacao !== undefined) tarefasComVariacao++
    if (raw?.conversaPosProblema !== undefined || raw?.posProblema !== undefined) tarefasComPosProblema++
    const tid = typeof raw?.id === 'string' && raw.id.trim() ? raw.id.trim() : `(sem-id-${totalTarefas})`
    if (tarefaIds.has(tid)) failures.push(`[tarefa] id duplicado: ${tid}`)
    tarefaIds.add(tid)
    const nivel = typeof raw?.nivel === 'string' && raw.nivel.trim() ? raw.nivel.trim().toLowerCase() : 'a1'
    const listaAlvo = carregarListaAlvo(city.lang, nivel)
    if (!listaAlvo && (nivel === 'a1' || nivel === 'a2')) {
      failures.push(`[tarefa] ${city.id}/${tid}: lista-alvo ausente (src/content/lista-alvo/${city.lang}-${nivel}.json)`)
    }
    const erros = validarInstanciaTarefa(raw, { city, fichas, curriculo, listaAlvo, rpg })
    for (const err of erros) failures.push(`[tarefa] ${city.id}/${tid}: ${err}`)
  }
}
console.log(`Tarefas comunicativas validadas: ${totalTarefas} (${cidadesComTarefas} cidade(s); variação: ${tarefasComVariacao}, pós-problema: ${tarefasComPosProblema})`)

// 3b. Rastreabilidade de modelos arquitetônicos declarados (anti-placeholder, 25 cidades)
const modelosDir = join(root, 'public/modelos')
const creditosPath = join(modelosDir, 'CREDITOS.md')
const creditosByFile = new Map()
if (!existsSync(creditosPath)) {
  failures.push('[modelos] public/modelos/CREDITOS.md ausente')
} else {
  for (const line of readFileSync(creditosPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\|\s*([^\s|]+\.glb)\s*\|(.*)$/)
    if (!m) continue
    const shas = [...m[2].matchAll(/\b[0-9a-f]{64}\b/gi)].map(x => x[0].toLowerCase())
    const prev = creditosByFile.get(m[1]) ?? []
    creditosByFile.set(m[1], [...prev, ...shas])
  }
}
const archModels = new Map()
const addArchModel = (nome, source) => {
  if (!nome) return
  if (!archModels.has(nome)) archModels.set(nome, [])
  archModels.get(nome).push(source)
}
for (const [cityId, city] of Object.entries(world.cities)) {
  for (const box of city.map.boxes ?? []) {
    if (box.modelo?.nome) addArchModel(box.modelo.nome, `${cityId}:boxes.modelo`)
    for (const k of box.kit ?? []) addArchModel(k, `${cityId}:boxes.kit`)
  }
  for (const k of city.map.kitCasas ?? []) addArchModel(k, `${cityId}:kitCasas`)
  for (const enf of city.map.enfeites ?? []) addArchModel(enf.nome, `${cityId}:enfeites`)
  for (const prop of city.map.props ?? []) {
    if (prop.modelo?.nome) addArchModel(prop.modelo.nome, `${cityId}:props.modelo`)
  }
}
for (const [cityId, est] of Object.entries(ESTACOES_VISUAIS)) {
  if (est?.modelo) addArchModel(est.modelo, `${cityId}:ESTACOES_VISUAIS`)
}
let archModelsOk = 0
for (const [nome, sources] of [...archModels.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  const relGlb = `${nome}.glb`
  const absGlb = join(modelosDir, relGlb)
  if (!existsSync(absGlb) || statSync(absGlb).size === 0) {
    failures.push(`[modelos] ${relGlb} ausente ou vazio (declarado em ${sources.join(', ')})`)
    continue
  }
  const sha = createHash('sha256').update(readFileSync(absGlb)).digest('hex')
  const registered = creditosByFile.get(relGlb)
  if (!registered?.length) {
    failures.push(`[modelos] ${relGlb} sem entrada com SHA256 em public/modelos/CREDITOS.md (declarado em ${sources.join(', ')})`)
    continue
  }
  if (!registered.includes(sha)) {
    failures.push(`[modelos] ${relGlb} com SHA256 divergente em public/modelos/CREDITOS.md (esperado ${sha})`)
    continue
  }
  try {
    if (inspecionarGeometriaGlbArquivo(absGlb).triangulos <= 0) throw new Error('sem triângulos')
  } catch (err) {
    failures.push(`[modelos] ${relGlb} GLB inválido ou sem geometria: ${err.message}`)
    continue
  }
  archModelsOk++
}

// 4. Integridade dos links relativos da constituição e contratos
const constitutionDocs = ['docs/constituicao.md', 'docs/pedagogia.md', 'docs/direcao.md', 'docs/oficina-visual.md', 'docs/vault-patch.md', 'README.md']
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

// 5. Mesmo gate de orçamento e referências de npm run peso (sem tetos duplicados).
const budget = spawnSync(process.execPath, [join(root, 'scripts/peso.mjs')], { encoding: 'utf8' })
console.log(budget.stdout ?? '')
if (budget.status !== 0) failures.push(`[budget/spec] peso falhou: ${budget.stderr || budget.error || budget.status}`)

// Relatório objetivo
const status = failures.length === 0 ? 'PASS' : 'FAIL'
console.log(`=== VALIDAÇÃO DE ENTREGA: ${status} ===`)
console.log(`Cidades validadas: ${result.totals.cities} · Quests: ${result.totals.quests} · Desafios: ${result.totals.challenges}`)
for (const c of result.cities) {
  const cityFailed = result.errors.some(e => e.scope === `city:${c.cityId}` || e.scope.startsWith(`city:${c.cityId}/`) || e.scope.startsWith(`city:${c.cityId}:`) || QUESTS.some(q => q.city === c.cityId && (e.scope === `quest:${q.id}` || e.scope.startsWith(`quest:${q.id}:`))))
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
console.log(`Modelos arquitetônicos: ${archModelsOk}/${archModels.size} GLBs verificados com SHA256 em CREDITOS.md`)
console.log(`Constituição: ${checkedLinks} links relativos verificados (${brokenLinks} quebrados)`)


if (failures.length > 0) {
  console.log('\nFalhas encontradas:')
  for (const f of failures) console.log(`  - ${f}`)
}

console.log('\nChecklist de prova no jogo (regras não automatizáveis estaticamente):')
console.log('  [ ] Princípio #8 (teste criativo): uma pessoa fluente no idioma ainda teria vontade de jogar?')
console.log('  [ ] Princípio #9 (desempenho real): 30–60 FPS estáveis no celular testando empiricamente 4 / 8 / 12 NPCs animados.')
console.log('  [ ] Princípio #11 (julgamento humano): sensação, ergonomia, ritmo e arte no link de preview (após aprovação).')
console.log('  [ ] Percorrer barco/padaria e Strasbourg: escolhas, falha recuperável, retorno, save/reload e previsão/evidência por idioma.')
console.log('  [ ] Vault Obsidian: sincronizar docs/vault-patch.md em ~/Idiomas/Idiomas no Mac e rodar `npm run peso`.')
console.log('  [ ] Legado `idiomas`: inventariar áudios ElevenLabs, narrativas Fable, gramática e FSRS no Mac/magalu antes de gerar novo áudio/texto pago.')

process.exit(failures.length ? 1 : 0)
