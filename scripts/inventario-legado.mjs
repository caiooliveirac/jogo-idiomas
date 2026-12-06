#!/usr/bin/env node
// Gerador determinístico de inventário do repositório legado `caiooliveirac/idiomas`.
// Somente leitura sobre a origem; zero dependência externa, zero chamada a API paga, zero navegador.
//
// Uso:
//   node scripts/inventario-legado.mjs --origem /caminho/para/idiomas
//   node scripts/inventario-legado.mjs --clone [url]
//   node scripts/inventario-legado.mjs --clone --check
//   node scripts/inventario-legado.mjs --origem /caminho --out docs/inventario/jogo-antigo.json --check
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const SCHEMA_VERSAO = 'inventario-legado/1'
export const DEFAULT_CLONE_URL = 'https://github.com/caiooliveirac/idiomas.git'
export const DEFAULT_OUT_REL = 'docs/inventario/jogo-antigo.json'

const CLASSIFICACOES_VALIDAS = new Set(['aproveitar', 'converter', 'largar'])
const ESFORCOS_APROVEITAVEIS = new Set(['pequeno', 'medio', 'grande'])
const ORDEM_CLASSIFICACAO = { aproveitar: 0, converter: 1, largar: 2 }

const cmpAscii = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const toPosix = p => p.split(sep).join('/')

function sortObjectKeys(obj) {
  const out = {}
  for (const k of Object.keys(obj).sort(cmpAscii)) out[k] = obj[k]
  return out
}

function walkFiles(baseDir, relDir = '', options = {}) {
  const { excludeDirs = new Set(['.git']) } = options
  const start = relDir ? join(baseDir, relDir) : baseDir
  if (!existsSync(start)) return []
  const st = statSync(start)
  if (!st.isDirectory()) {
    return [{ rel: toPosix(relDir), abs: start, size: st.size }]
  }
  const out = []
  const entries = readdirSync(start, { withFileTypes: true }).sort((a, b) => cmpAscii(a.name, b.name))
  for (const entry of entries) {
    if (entry.isDirectory() && excludeDirs.has(entry.name)) continue
    const childRel = relDir ? `${relDir}/${entry.name}` : entry.name
    const childAbs = join(start, entry.name)
    if (entry.isDirectory()) {
      out.push(...walkFiles(baseDir, childRel, options))
    } else if (entry.isFile()) {
      out.push({ rel: toPosix(childRel), abs: childAbs, size: statSync(childAbs).size })
    } else {
      throw new Error(`Tipo de arquivo não suportado na origem: ${childRel}`)
    }
  }
  return out
}

function lerJsonOpcional(filePath) {
  if (!existsSync(filePath)) return null
  try {
    const dados = JSON.parse(readFileSync(filePath, 'utf8'))
    if (dados === null || typeof dados !== 'object') throw new Error('esperado objeto ou lista JSON')
    return dados
  } catch (err) {
    throw new Error(`JSON inválido em ${filePath}: ${err.message}`)
  }
}

function listDirFiles(baseDir, relDir, predicate = () => true) {
  const dir = join(baseDir, relDir)
  if (!existsSync(dir)) return []
  if (!statSync(dir).isDirectory()) throw new Error(`Esperado diretório: ${dir}`)
  return readdirSync(dir, { withFileTypes: true })
    .filter(e => e.isFile() && predicate(e.name))
    .map(e => {
      const abs = join(dir, e.name)
      return { name: e.name, rel: toPosix(`${relDir}/${e.name}`), abs, size: statSync(abs).size }
    })
    .sort((a, b) => cmpAscii(a.name, b.name))
}

function sumBytes(files) {
  return files.reduce((acc, f) => acc + (f.size || 0), 0)
}

function lerMetadadosGit(origemDir, repoFallback) {
  const fallback = {
    repo: repoFallback || 'caiooliveirac/idiomas',
    branch: null,
    commit: null,
    commitCurto: null,
    dataCommit: null,
    mensagemCommit: null,
  }
  if (!existsSync(join(origemDir, '.git'))) return fallback
  const git = args => {
    try {
      return execFileSync('git', ['-C', origemDir, ...args], {
        encoding: 'utf8',
        env: { ...process.env, LC_ALL: 'C', GIT_CONFIG_NOSYSTEM: '1' },
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim()
    } catch {
      return ''
    }
  }
  const commit = git(['rev-parse', 'HEAD']) || null
  const commitCurto = commit ? commit.slice(0, 7) : null
  const branch = git(['branch', '--show-current']) || git(['rev-parse', '--abbrev-ref', 'HEAD']) || null
  const dataCommit = git(['log', '-1', '--format=%cI']) || null
  const mensagemCommit = git(['log', '-1', '--format=%s']) || null
  const remoteUrl = git(['remote', 'get-url', 'origin'])
  let repo = fallback.repo
  if (remoteUrl) {
    const m = remoteUrl.match(/github\.com[:/]([^/]+\/[^/.]+?)(?:\.git)?$/)
    if (m) repo = m[1]
  }
  return { repo, branch, commit, commitCurto, dataCommit, mensagemCommit }
}

function auditarAudiosElevenLabs(origemDir) {
  const falasPorChave = new Map()
  for (const f of listDirFiles(origemDir, 'src/data/rpg/historias', n => n.endsWith('.json'))) {
    const j = lerJsonOpcional(f.abs)
    for (const h of Array.isArray(j?.historias) ? j.historias : []) {
      for (const fala of Array.isArray(h?.falas) ? h.falas : []) {
        for (const [faixa, dados] of Object.entries(fala.nivel || {})) {
          falasPorChave.set(`${j.pack}/${fala.id}/${faixa}`, dados.fala)
        }
      }
    }
  }
  const pastas = [...new Set(walkFiles(origemDir, 'audio')
    .map(f => f.rel.match(/^audio\/[^/]+\/(?:eleven|npc)\//)?.[0].slice(0, -1))
    .filter(Boolean))].sort(cmpAscii)
  const porPasta = {}
  const porIdioma = {}
  let totalMp3 = 0
  let totalBytes = 0

  for (const pasta of pastas) {
    const mp3s = walkFiles(origemDir, pasta).filter(f => /\.mp3$/i.test(f.rel)).map(f => ({ ...f, name: f.rel.slice(pasta.length + 1) }))
    const bytes = sumBytes(mp3s)
    const lang = pasta.split('/')[1]
    porIdioma[lang] = (porIdioma[lang] || 0) + mp3s.length
    totalMp3 += mp3s.length
    totalBytes += bytes

    const info = { mp3: mp3s.length, bytes }
    if (pasta.endsWith('/eleven')) {
      const manifest = lerJsonOpcional(join(origemDir, `audio/${lang}/manifest.json`))
      if (manifest && Array.isArray(manifest.clips)) {
        info.clipesManifesto = manifest.clips.length
        info.creditosManifesto = manifest.clips.reduce((acc, c) => acc + (Number(c.credits) || 0), 0)
        info.modelo = manifest.model || null
      }
    } else {
      const script = lerJsonOpcional(join(origemDir, `${pasta}/script.json`))
      if (script && Array.isArray(script.clips)) {
        const noDisco = new Set(mp3s.map(m => m.name))
        const comMp3NoDisco = script.clips.filter(c => c.file && noDisco.has(c.file)).length
        info.clipesRoteirizados = script.clips.length
        info.clipesComMp3NoDisco = comMp3NoDisco
        info.clipesSemMp3NoDisco = Math.max(0, script.clips.length - comMp3NoDisco)
        info.modelo = script.model || null
        const correspondencias = {}
        for (const c of script.clips) {
          if (typeof c.key !== 'string' || !noDisco.has(c.file) || !falasPorChave.has(c.key)) continue
          const texto = falasPorChave.get(c.key)
          if (typeof texto !== 'string' || texto !== c[lang]) continue
          const pack = c.key.split('/')[0]
          ;(correspondencias[pack] ??= new Set()).add(c.file)
        }
        info.mp3ComChaveETextoHistoria = sortObjectKeys(Object.fromEntries(Object.entries(correspondencias).map(([k, v]) => [k, v.size])))
        info.clipesComMp3PorPacote = sortObjectKeys(script.clips.reduce((acc, c) => {
          if (c.key?.includes('/') && noDisco.has(c.file)) {
            const pack = c.key.split('/')[0]
            acc[pack] = (acc[pack] || 0) + 1
          }
          return acc
        }, {}))
      }
    }
    porPasta[pasta] = info
  }

  const voicesJson = lerJsonOpcional(join(origemDir, 'src/data/voices.json'))
  const langsObj = voicesJson?.langs && typeof voicesJson.langs === 'object' ? voicesJson.langs : {}
  const idiomasVozes = Object.keys(langsObj).length
  const vozesCatalogadas = Object.values(langsObj).reduce(
    (acc, entry) => acc + (Array.isArray(entry?.candidates) ? entry.candidates.length : 0),
    0,
  )

  return {
    quantidade: totalMp3,
    detalhes: {
      totalMp3,
      totalBytes,
      porIdioma: sortObjectKeys(porIdioma),
      porPasta: sortObjectKeys(porPasta),
      idiomasVozesCatalogadas: idiomasVozes,
      vozesCatalogadas,
    },
  }
}

function auditarAudiosHumanos(origemDir) {
  const mp3s = walkFiles(origemDir, 'audio').filter(f => /^audio\/[^/]+\/human\/.*\.mp3$/i.test(f.rel))
  const idiomas = [...new Set([
    ...mp3s.map(f => f.rel.split('/')[1]),
    ...walkFiles(origemDir, 'audio').filter(f => /^audio\/[^/]+\/human\.json$/.test(f.rel)).map(f => f.rel.split('/')[1]),
  ])].sort(cmpAscii)
  const licencas = {}
  const porIdioma = {}
  const fontes = new Set()
  const manifests = []
  let registrosManifesto = 0
  let registrosSemMp3 = 0
  for (const lang of idiomas) {
    const manifestoPath = `audio/${lang}/human.json`
    const humanJson = lerJsonOpcional(join(origemDir, manifestoPath))
    if (humanJson) manifests.push(manifestoPath)
    if (humanJson?.source) fontes.add(humanJson.source)
    const clips = Array.isArray(humanJson?.clips) ? humanJson.clips : []
    const arquivos = new Map(mp3s.filter(f => f.rel.split('/')[1] === lang).map(f => [f.rel, f]))
    const licPorArquivo = new Map()
    for (const clip of clips) {
      const rel = `audio/${lang}/${clip.file}`
      if (licPorArquivo.has(rel)) throw new Error(`Registro humano duplicado: ${rel}`)
      licPorArquivo.set(rel, clip.lic || 'desconhecida')
      if (!arquivos.has(rel)) registrosSemMp3++
    }
    registrosManifesto += clips.length
    porIdioma[lang] = arquivos.size
    for (const rel of arquivos.keys()) {
      const lic = licPorArquivo.get(rel) || 'desconhecida'
      licencas[lic] = (licencas[lic] || 0) + 1
    }
  }
  return {
    quantidade: mp3s.length,
    detalhes: {
      totalMp3: mp3s.length,
      totalBytes: sumBytes(mp3s),
      registrosManifesto,
      registrosSemMp3,
      porIdioma,
      manifests,
      fonte: [...fontes].sort(cmpAscii).join(', ') || null,
      licencas: sortObjectKeys(licencas),
    },
  }
}

function auditarModelos3D(origemDir) {
  const todos = walkFiles(origemDir, 'public/world')
  const porExtensao = {}
  const arquivosGlb = []
  let bytesGlb = 0

  for (const f of todos) {
    const ext = extname(f.rel).toLowerCase() || '(sem_ext)'
    if (!porExtensao[ext]) porExtensao[ext] = { arquivos: 0, bytes: 0 }
    porExtensao[ext].arquivos++
    porExtensao[ext].bytes += f.size
    if (ext === '.glb') {
      arquivosGlb.push(f.rel)
      bytesGlb += f.size
    }
  }
  arquivosGlb.sort(cmpAscii)

  return {
    quantidade: arquivosGlb.length,
    detalhes: {
      modelosGlb: arquivosGlb.length,
      bytesGlb,
      texturasJpg: porExtensao['.jpg']?.arquivos || 0,
      hdrEnv: porExtensao['.hdr']?.arquivos || 0,
      totalArquivos: todos.length,
      totalBytes: sumBytes(todos),
      porExtensao: sortObjectKeys(porExtensao),
      arquivosGlb,
    },
  }
}

// Registro de fonte/licença é dependência direta de pack.ts, não runtime do Corpus Engine.
const FONTES_LEXICO = ['src/lib/corpus/sources.json', 'src/lib/corpus/sources.ts', 'src/lib/corpus/types.ts']
function auditarVocabulario(origemDir) {
  const lexFiles = listDirFiles(origemDir, 'src/data/lang/lex', n => n.endsWith('.json'))
  const packFiles = listDirFiles(origemDir, 'src/data/lang/packs', n => n.endsWith('.json'))

  const idiomasSet = new Set()
  let totalSentidosSn = 0
  let totalSentidosIndividuais = 0
  let totalColocacoesCo = 0
  const destaqueLex = {}

  for (const f of lexFiles) {
    const lang = f.name.replace(/\.json$/, '')
    idiomasSet.add(lang)
    const j = lerJsonOpcional(f.abs)
    if (!j?.sn || typeof j.sn !== 'object' || Array.isArray(j.sn) ||
        !j?.co || typeof j.co !== 'object' || Array.isArray(j.co)) throw new Error(`Léxico inválido: ${f.rel}`)
    const sn = Object.keys(j.sn).length
    const co = Object.keys(j.co).length
    totalSentidosSn += sn
    totalSentidosIndividuais += Object.values(j?.sn || {}).reduce((n, v) => n + (Array.isArray(v) ? v.length : 1), 0)
    totalColocacoesCo += co
    if (lang === 'de' || lang === 'fr') {
      destaqueLex[lang] = { sentidosSn: sn, colocacoesCo: co, bytes: f.size }
    }
  }

  let totalFormas = 0
  let totalLemas = 0
  let totalExemplos = 0
  let totalTraducoes = 0
  const destaquePacks = {}

  for (const f of packFiles) {
    const lang = f.name.replace(/\.json$/, '')
    idiomasSet.add(lang)
    const j = lerJsonOpcional(f.abs)
    if (!['forms', 'lemmas', 'ex', 'tx'].every(k => Array.isArray(j?.[k]))) throw new Error(`Pack de idioma inválido: ${f.rel}`)
    const formas = j.forms.length
    const lemas = Array.isArray(j?.lemmas) ? j.lemmas.length : 0
    const exemplos = Array.isArray(j?.ex) ? j.ex.length : 0
    const traducoes = Array.isArray(j?.tx) ? j.tx.length : 0
    totalFormas += formas
    totalLemas += lemas
    totalExemplos += exemplos
    totalTraducoes += traducoes
    if (lang === 'de' || lang === 'fr') {
      destaquePacks[lang] = { formas, lemas, exemplos, traducoes, bytes: f.size }
    }
  }

  const idiomas = [...idiomasSet].sort(cmpAscii)
  const auxiliares = [
    ...listDirFiles(origemDir, 'src/data/lang', n => n.endsWith('.ts')),
    ...auditarGrupoArquivos(origemDir, [
      ...FONTES_LEXICO, 'src/lib/languages.ts', 'src/lib/text.ts', 'src/lib/words.ts', 'src/lib/polyglot.ts',
    ]).lista,
  ]

  return {
    quantidade: idiomas.length,
    detalhes: {
      idiomasTotal: idiomas.length,
      idiomasLex: lexFiles.length,
      idiomasPacks: packFiles.length,
      idiomas,
      totalSentidosSn,
      totalSentidosIndividuais,
      totalColocacoesCo,
      totalFormas,
      totalLemas,
      totalExemplos,
      totalTraducoes,
      totalBytes: sumBytes(lexFiles) + sumBytes(packFiles) + sumBytes(auxiliares),
      arquivosAuxiliares: auxiliares.map(f => f.rel).sort(cmpAscii),
      destaqueLex: sortObjectKeys(destaqueLex),
      destaquePacks: sortObjectKeys(destaquePacks),
      temVocabTest: existsSync(join(origemDir, 'src/data/lang/vocabtest.ts')),
    },
  }
}

function auditarModulosTs(origemDir, dominios) {
  let modulosProducao = 0
  let arquivosTeste = 0
  let totalBytes = 0
  const porDominio = {}

  for (const [chave, caminhos] of Object.entries(dominios)) {
    const vistos = new Map()
    for (const rel of caminhos) {
      for (const f of walkFiles(origemDir, rel)) vistos.set(f.rel, f)
    }
    const files = [...vistos.values()]
    let prod = 0
    let test = 0
    let bytes = 0
    for (const f of files) {
      bytes += f.size
      if (f.rel.endsWith('.test.ts') || f.rel.endsWith('.test.mjs')) test++
      else if (f.rel.endsWith('.ts') || f.rel.endsWith('.mjs')) prod++
    }
    modulosProducao += prod
    arquivosTeste += test
    totalBytes += bytes
    porDominio[chave] = { modulosProducao: prod, arquivosTeste: test, totalArquivos: files.length, bytes }
  }

  return {
    quantidade: modulosProducao,
    detalhes: {
      modulosProducao,
      arquivosTeste,
      totalBytes,
      porDominio: sortObjectKeys(porDominio),
    },
  }
}

function auditarRevisaoEnredo(origemDir) {
  const jsonFiles = listDirFiles(origemDir, 'src/data/rpg/revisao', n => n.endsWith('.json'))
  const libFiles = walkFiles(origemDir, 'src/lib/rpg/revisao')
  let totalPerfis = 0
  let totalModelos = 0
  let totalFalasModelos = 0
  let totalFalasEvocacao = 0
  let totalDicas = 0
  let totalGrupos = 0
  let totalAgendas = 0
  const porIdioma = {}

  for (const f of jsonFiles) {
    const j = lerJsonOpcional(f.abs)
    if (j?.formato !== 'revisao/1' || !Array.isArray(j.perfis)) throw new Error(`Formato revisao/1 inválido: ${f.rel}`)
    const lang = j.lingua || f.name.replace(/\.json$/, '')
    if (Object.hasOwn(porIdioma, lang)) throw new Error(`Revisão duplicada: ${lang}`)
    const modelosObj = j.modelos && typeof j.modelos === 'object' ? j.modelos : {}
    let falasModelos = 0
    for (const m of Object.values(modelosObj)) {
      if (!m || typeof m !== 'object') continue
      for (const v of Object.values(m)) {
        if (v && typeof v === 'object' && typeof v.fala === 'string') falasModelos++
      }
    }
    let falasEvocacao = 0
    const contarEvocacao = node => {
      if (!node || typeof node !== 'object') return
      if (typeof node.fala === 'string') {
        falasEvocacao++
        return
      }
      for (const v of Object.values(node)) contarEvocacao(v)
    }
    contarEvocacao(j.evocacao)

    const modelos = Object.keys(modelosObj).length
    const dicas = j.dicas && typeof j.dicas === 'object' ? Object.keys(j.dicas).length : 0
    const grupos = Array.isArray(j.grupos) ? j.grupos.length : 0
    const perfis = Array.isArray(j.perfis) ? j.perfis.length : 0
    const agendas = j.agendas && typeof j.agendas === 'object' ? Object.keys(j.agendas).length : 0

    totalPerfis += perfis
    totalModelos += modelos
    totalFalasModelos += falasModelos
    totalFalasEvocacao += falasEvocacao
    totalDicas += dicas
    totalGrupos += grupos
    totalAgendas += agendas

    porIdioma[lang] = {
      arquivo: f.rel,
      formato: j.formato || null,
      perfis,
      modelos,
      falasModelos,
      falasEvocacao,
      totalFalas: falasModelos + falasEvocacao,
      dicasTermos: dicas,
      gruposSemanticos: grupos,
      agendasNpc: agendas,
      bytes: f.size,
    }
  }

  const totalFalas = totalFalasModelos + totalFalasEvocacao
  return {
    quantidade: totalPerfis,
    detalhes: {
      arquivosJson: jsonFiles.length,
      perfisReencontro: totalPerfis,
      modelosPedido: totalModelos,
      falasModelos: totalFalasModelos,
      falasEvocacao: totalFalasEvocacao,
      totalFalas,
      dicasTermos: totalDicas,
      gruposSemanticos: totalGrupos,
      agendasNpc: totalAgendas,
      modulosRuntimeTs: libFiles.filter(f => f.rel.endsWith('.ts') && !f.rel.endsWith('.test.ts')).length,
      totalBytes: sumBytes(jsonFiles) + sumBytes(libFiles),
      porIdioma: sortObjectKeys(porIdioma),
    },
  }
}

function auditarHistoriasJson(origemDir) {
  const jsonFiles = listDirFiles(origemDir, 'src/data/rpg/historias', n => n.endsWith('.json'))
  let totalHistorias = 0
  let totalArcos = 0
  let totalNos = 0
  let totalSaidas = 0
  let totalFalasEstruturadas = 0
  let totalFalasFaixas = 0
  let totalFalasMemoria = 0
  let totalNpcsProprios = 0
  let totalItensProprios = 0
  const porPacote = {}

  for (const f of jsonFiles) {
    const j = lerJsonOpcional(f.abs)
    if (j?.formato !== 'historia/1' || !Array.isArray(j.historias)) throw new Error(`Formato historia/1 inválido: ${f.rel}`)
    const packId = j.pack || f.name.replace(/\.json$/, '')
    if (Object.hasOwn(porPacote, packId)) throw new Error(`Pacote duplicado: ${packId}`)
    const historiasArr = Array.isArray(j.historias) ? j.historias : []
    const arcosArr = Array.isArray(j.arcos) ? j.arcos : []
    const npcs = j.npcs && typeof j.npcs === 'object' ? Object.keys(j.npcs).length : 0
    const itens = Array.isArray(j.itens) ? j.itens.length : 0
    let nos = 0
    let saidas = 0
    let falasEstruturadas = 0
    let falasFaixas = 0
    const titulos = []

    for (const h of historiasArr) {
      if (h?.diario) titulos.push(h.diario)
      else if (h?.quest?.titulo) titulos.push(h.quest.titulo)
      const qNos = Array.isArray(h?.quest?.nos) ? h.quest.nos : []
      nos += qNos.length
      for (const no of qNos) {
        if (Array.isArray(no?.saidas)) saidas += no.saidas.length
      }
      const hFalas = Array.isArray(h?.falas) ? h.falas : []
      falasEstruturadas += hFalas.length
      for (const fl of hFalas) {
        if (fl?.nivel && typeof fl.nivel === 'object') {
          falasFaixas += Object.keys(fl.nivel).length
        }
      }
    }

    let falasMemoria = 0
    if (j.memoria && typeof j.memoria === 'object') {
      for (const memNpc of Object.values(j.memoria)) {
        if (memNpc && typeof memNpc === 'object') falasMemoria += Object.keys(memNpc).length
      }
    }

    totalHistorias += historiasArr.length
    totalArcos += arcosArr.length
    totalNos += nos
    totalSaidas += saidas
    totalFalasEstruturadas += falasEstruturadas
    totalFalasFaixas += falasFaixas
    totalFalasMemoria += falasMemoria
    totalNpcsProprios += npcs
    totalItensProprios += itens

    porPacote[packId] = {
      arquivo: f.rel,
      formato: j.formato || null,
      lingua: j.lingua || null,
      historias: historiasArr.length,
      arcos: arcosArr.length,
      nos,
      saidas,
      falasEstruturadas,
      falasPorFaixa: falasFaixas,
      falasMemoria,
      totalFalas: falasFaixas + falasMemoria,
      npcsProprios: npcs,
      itensProprios: itens,
      titulos,
      bytes: f.size,
    }
  }

  const personasJson = lerJsonOpcional(join(origemDir, 'src/data/personas.json'))
  const personasLangs = personasJson?.langs && typeof personasJson.langs === 'object' ? personasJson.langs : {}
  const personasTotal = Object.values(personasLangs).reduce(
    (acc, v) => acc + (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0),
    0,
  )
  const personasBytes = existsSync(join(origemDir, 'src/data/personas.json'))
    ? statSync(join(origemDir, 'src/data/personas.json')).size
    : 0

  const totalFalas = totalFalasFaixas + totalFalasMemoria
  return {
    quantidade: totalFalas,
    detalhes: {
      pacotesJson: jsonFiles.length,
      historias: totalHistorias,
      arcos: totalArcos,
      nos: totalNos,
      saidasEscolhas: totalSaidas,
      falasEstruturadas: totalFalasEstruturadas,
      falasPorFaixa: totalFalasFaixas,
      falasMemoria: totalFalasMemoria,
      totalFalas,
      npcsProprios: totalNpcsProprios,
      itensProprios: totalItensProprios,
      personas: personasTotal,
      totalBytes: sumBytes(jsonFiles) + personasBytes,
      porPacote: sortObjectKeys(porPacote),
    },
  }
}

function auditarSkillsPipeline(origemDir) {
  const skillsDir = join(origemDir, '.claude/skills')
  const nomes = []
  let bytesSkills = 0
  if (existsSync(skillsDir)) {
    for (const e of readdirSync(skillsDir, { withFileTypes: true }).sort((a, b) => cmpAscii(a.name, b.name))) {
      if (!e.isDirectory()) continue
      const skillFile = join(skillsDir, e.name, 'SKILL.md')
      if (existsSync(skillFile)) {
        nomes.push(e.name)
        bytesSkills += statSync(skillFile).size
      }
    }
  }
  const docsConteudo = walkFiles(origemDir, 'docs/conteudo')
  return {
    quantidade: nomes.length,
    detalhes: {
      skills: nomes,
      docsConteudo: docsConteudo.map(f => f.rel),
      totalArquivos: nomes.length + docsConteudo.length,
      totalBytes: bytesSkills + sumBytes(docsConteudo),
    },
  }
}

function auditarSyncProgresso(origemDir) {
  const migrations = listDirFiles(origemDir, 'db/migrations', n => n.endsWith('.sql'))
  const arquivosSync = [
    ...walkFiles(origemDir, 'server').filter(f => /^server\/sync/i.test(f.rel)),
    ...listDirFiles(origemDir, 'src/lib', n => /^sync.*\.ts$/.test(n)),
  ].sort((a,b) => cmpAscii(a.rel,b.rel))

  const apoio = listDirFiles(origemDir, 'src/lib', n => /^(?:store|bridge|exportData|importCards|events)(?:\.test)?\.ts$/.test(n))
  return {
    quantidade: migrations.length,
    detalhes: {
      migrationsSql: migrations.map(m => m.rel),
      modulosSync: arquivosSync.map(a => a.rel),
      arquivosApoioPersistencia: apoio.map(f => f.rel),
      totalArquivos: migrations.length + arquivosSync.length + apoio.length,
      totalBytes: sumBytes(migrations) + sumBytes(arquivosSync) + sumBytes(apoio),
      autenticacao: 'token_unico_bearer (IDIOMAS_TOKEN, sem login multiusuario)',
    },
  }
}

function auditarCompiladorPipeline(origemDir) {
  const files = walkFiles(origemDir, 'src/lib/rpg/conteudo')
  const modulosProducao = files.filter(f => f.rel.endsWith('.ts') && !f.rel.endsWith('.test.ts'))
  const testes = files.filter(f => f.rel.endsWith('.test.ts'))
  const fixtures = files.filter(f => f.rel.endsWith('.json'))
  return {
    quantidade: modulosProducao.length,
    detalhes: {
      modulosProducao: modulosProducao.map(f => f.rel),
      arquivosTeste: testes.length,
      fixturesJson: fixtures.length,
      totalArquivos: files.length,
      totalBytes: sumBytes(files),
    },
  }
}

function auditarPacotesRpgTs(origemDir) {
  const topFiles = listDirFiles(
    origemDir,
    'src/lib/rpg/packs',
    n => n.endsWith('.ts') && !n.endsWith('.test.ts'),
  )
  const wrappersJson = []
  const pacotesTsPorMigrar = []

  for (const f of topFiles) {
    const txt = readFileSync(f.abs, 'utf8')
    if (/\bpacoteJson\s*\(/.test(txt)) wrappersJson.push(f.rel)
    else pacotesTsPorMigrar.push(f.rel)
  }

  const missoesFiles = listDirFiles(
    origemDir,
    'src/lib/rpg/packs/missoes',
    n => n.endsWith('.ts') && !n.endsWith('.test.ts') && n !== 'index.ts' && n !== 'tipos.ts',
  )
  const allPackFiles = walkFiles(origemDir, 'src/lib/rpg/packs')
  const totalPorMigrar = pacotesTsPorMigrar.length + missoesFiles.length

  return {
    quantidade: totalPorMigrar,
    detalhes: {
      pacotesHistoriaPorMigrar: pacotesTsPorMigrar.length,
      missoesRpgPorMigrar: missoesFiles.length,
      wrappersJaEmJson: wrappersJson,
      totalPorMigrar,
      totalArquivosPasta: allPackFiles.length,
      totalBytes: sumBytes(allPackFiles),
      listaPacotesPorMigrar: pacotesTsPorMigrar.map(r => r.replace('src/lib/rpg/packs/', '')),
      listaMissoesRpg: missoesFiles.map(f => f.name),
    },
  }
}

function auditarMoradoresNpcs(origemDir) {
  const dataFiles = listDirFiles(origemDir, 'src/data/rpg/npcs', n => n.endsWith('.ts') && !n.endsWith('.test.ts'))
  const libFiles = walkFiles(origemDir, 'src/lib/rpg/npc')

  let moradoresFreiburg = 0
  const freiburgFile = join(origemDir, 'src/data/rpg/npcs/de-freiburg.ts')
  if (existsSync(freiburgFile)) {
    const txt = readFileSync(freiburgFile, 'utf8')
    const ids = new Set([...txt.matchAll(/\bid:\s*['"]([^'"]+)['"]/g)].map(m => m[1]))
    moradoresFreiburg = ids.size
  }

  let encontrosAssuntos = 0
  let npcsComEncontros = 0
  let favoresEncontros = 0
  const encontrosFile = join(origemDir, 'src/data/rpg/npcs/de-encontros.ts')
  if (existsSync(encontrosFile)) {
    const txt = readFileSync(encontrosFile, 'utf8')
    // Contagem estática das duas representações usadas no legado: objetos e chamadas encontro([...]).
    // Não importar nem executar código do checkout.
    const diretos = [...txt.matchAll(/^\s{2}['"]([a-z0-9-]+)['"]\s*:\s*\{/gm)]
    const gerados = [...txt.matchAll(/^\s{2}['"]([a-z0-9-]+)['"]\s*:\s*encontro\(\[([\s\S]*?)^\s{2}\],/gm)]
    npcsComEncontros = new Set([...diretos, ...gerados].map(m => m[1])).size
    encontrosAssuntos = [...txt.matchAll(/assuntos:\s*\[([\s\S]*?)\]\s*[,}]/g)]
      .reduce((n, m) => n + [...m[1].matchAll(/\bid:\s*['"]/g)].length, 0)
    encontrosAssuntos += gerados.reduce((n, m) => n + [...m[2].matchAll(/^\s{4}\[/gm)].length, 0)
    // O corpo da função auxiliar não é instância de favor.
    const declaracoesDiretas = txt.split(/\bfunction encontro\s*\(/)[0]
    favoresEncontros = [...declaracoesDiretas.matchAll(/\bfavor:\s*\{/g)].length + gerados.length
  }

  return {
    quantidade: moradoresFreiburg,
    detalhes: {
      moradoresFreiburg,
      npcsComEncontros,
      assuntosEncontros: encontrosAssuntos,
      favoresEncontros,
      arquivosDadosNpcs: dataFiles.length,
      modulosMotorNpcTs: libFiles.filter(f => f.rel.endsWith('.ts') && !f.rel.endsWith('.test.ts')).length,
      totalBytes: sumBytes(dataFiles) + sumBytes(libFiles),
    },
  }
}

function auditarCulturaBiblioteca(origemDir) {
  const culturaFiles = listDirFiles(origemDir, 'src/data/rpg/cultura', n => n.endsWith('.json'))
  const bibliotecaFiles = listDirFiles(origemDir, 'src/data/rpg/biblioteca', n => n.endsWith('.json'))
  const libCultura = walkFiles(origemDir, 'src/lib/rpg/cultura')
  const libBiblioteca = walkFiles(origemDir, 'src/lib/rpg/biblioteca')

  let fichasCultura = 0
  for (const f of culturaFiles) {
    const j = lerJsonOpcional(f.abs)
    if (Array.isArray(j)) fichasCultura += j.length
    else if (j && typeof j === 'object') fichasCultura += Object.keys(j).length
  }

  let entradasBiblioteca = 0
  for (const f of bibliotecaFiles) {
    const j = lerJsonOpcional(f.abs)
    if (Array.isArray(j)) entradasBiblioteca += j.length
    else if (j && typeof j === 'object') {
      const arrays = Object.values(j).filter(Array.isArray)
      entradasBiblioteca += arrays.length ? arrays.reduce((a, b) => a + b.length, 0) : Object.keys(j).length
    }
  }

  return {
    quantidade: fichasCultura + entradasBiblioteca,
    detalhes: {
      arquivosCulturaJson: culturaFiles.length,
      fichasCultura,
      arquivosBibliotecaJson: bibliotecaFiles.length,
      entradasBiblioteca,
      totalBytes: sumBytes(culturaFiles) + sumBytes(bibliotecaFiles) + sumBytes(libCultura) + sumBytes(libBiblioteca),
    },
  }
}

function auditarDiretorInventario(origemDir) {
  const diretorFiles = walkFiles(origemDir, 'src/lib/rpg/diretor')
  const familiasFiles = listDirFiles(
    origemDir,
    'src/lib/rpg/diretor/familias',
    n => n.endsWith('.ts') && !n.endsWith('.test.ts'),
  )
  const inventarioFiles = walkFiles(origemDir, 'src/lib/rpg/inventario')
  const diretorProd = diretorFiles.filter(f => f.rel.endsWith('.ts') && !f.rel.endsWith('.test.ts')).length
  const inventarioProd = inventarioFiles.filter(f => f.rel.endsWith('.ts') && !f.rel.endsWith('.test.ts')).length

  return {
    quantidade: diretorProd + inventarioProd,
    detalhes: {
      familiasAcontecimentos: familiasFiles.length,
      modulosDiretorTs: diretorProd,
      modulosInventarioTs: inventarioProd,
      totalArquivos: diretorFiles.length + inventarioFiles.length,
      totalBytes: sumBytes(diretorFiles) + sumBytes(inventarioFiles),
    },
  }
}

function auditarCidadesRegioes(origemDir) {
  const worldFiles = walkFiles(origemDir, 'src/lib/world')
  const regionFiles = listDirFiles(
    origemDir,
    'src/lib/world/regions',
    n => n.endsWith('.ts') && !n.endsWith('.test.ts'),
  )
  const modulosProducao = worldFiles.filter(
    f => (f.rel.endsWith('.ts') || f.rel.endsWith('.mjs')) && !f.rel.endsWith('.test.ts'),
  ).length
  const catalogosJson = worldFiles.filter(f => f.rel.endsWith('.json')).map(f => f.rel)

  return {
    quantidade: regionFiles.length,
    detalhes: {
      regioesDefinidas: regionFiles.map(f => f.name.replace(/\.ts$/, '')),
      modulosWorldTs: modulosProducao,
      catalogosJson,
      totalArquivos: worldFiles.length,
      totalBytes: sumBytes(worldFiles),
    },
  }
}

function auditarMissoesCenas(origemDir) {
  const missionFiles = listDirFiles(
    origemDir,
    'src/data/missions',
    n => n.endsWith('.ts') && !n.endsWith('.test.ts') && n !== 'index.ts' && n !== 'targets.ts',
  )
  const allMissionFiles = walkFiles(origemDir, 'src/data/missions')
  const sceneFiles = walkFiles(origemDir, 'src/data/scenes')

  let cenasEmbutidas = 0
  const scenesIdx = join(origemDir, 'src/data/scenes/index.ts')
  if (existsSync(scenesIdx)) {
    const txt = readFileSync(scenesIdx, 'utf8')
    const m = txt.match(/export const SCENES\s*:\s*Scene\[\]\s*=\s*\[([^\]]+)\]/)
    if (m) {
      cenasEmbutidas = m[1]
        .split(',')
        .map(s => s.trim())
        .filter(Boolean).length
    }
  }

  return {
    quantidade: missionFiles.length + cenasEmbutidas,
    detalhes: {
      missoesAgnosticas: missionFiles.length,
      listaMissoes: missionFiles.map(f => f.name.replace(/\.ts$/, '')),
      cenasVetoriais: cenasEmbutidas,
      arquivosMissoes: allMissionFiles.length,
      arquivosCenas: sceneFiles.length,
      totalBytes: sumBytes(allMissionFiles) + sumBytes(sceneFiles),
    },
  }
}

function auditarGrupoArquivos(origemDir, caminhos, filtro = () => true) {
  const coletados = new Map()
  for (const rel of caminhos) {
    for (const f of walkFiles(origemDir, rel)) {
      if (filtro(f)) coletados.set(f.rel, f)
    }
  }
  const lista = [...coletados.values()].sort((a, b) => cmpAscii(a.rel, b.rel))
  return {
    arquivos: lista.length,
    bytes: sumBytes(lista),
    lista,
  }
}

function auditarRotasBackendLegado(origemDir) {
  const todos = walkFiles(origemDir, 'server').filter(f => !/^server\/sync/i.test(f.rel))
  const rotasMjs = todos.filter(f => f.rel.endsWith('.mjs') && !f.rel.endsWith('.test.mjs'))
  const testes = todos.filter(f => f.rel.endsWith('.test.ts') || f.rel.endsWith('.test.mjs'))
  return {
    quantidade: rotasMjs.length,
    detalhes: {
      modulosServidorMjs: rotasMjs.map(f => f.rel),
      arquivosTeste: testes.length,
      totalArquivos: todos.length,
      totalBytes: sumBytes(todos),
    },
  }
}

function auditarDocsPlanosScripts(origemDir) {
  const docsTodos = walkFiles(origemDir, 'docs').filter(f => !f.rel.startsWith('docs/conteudo/'))
  const raizPlanos = ['DECISIONS.md', 'FINDINGS.md', 'ROADMAP.md']
    .map(rel => ({ rel, abs: join(origemDir, rel) }))
    .filter(x => existsSync(x.abs))
    .map(x => ({ ...x, size: statSync(x.abs).size }))
  const scriptsTodos = walkFiles(origemDir, 'scripts')

  const subpastasDocs = {}
  for (const f of docsTodos) {
    const parts = f.rel.split('/')
    const key = parts.length > 2 ? `docs/${parts[1]}` : 'docs/(raiz)'
    if (!subpastasDocs[key]) subpastasDocs[key] = { arquivos: 0, bytes: 0 }
    subpastasDocs[key].arquivos++
    subpastasDocs[key].bytes += f.size
  }

  const totalArquivos = docsTodos.length + raizPlanos.length + scriptsTodos.length
  const totalBytes = sumBytes(docsTodos) + sumBytes(raizPlanos) + sumBytes(scriptsTodos)

  return {
    quantidade: totalArquivos,
    detalhes: {
      arquivosDocsExcetoConteudo: docsTodos.length,
      bytesDocsExcetoConteudo: sumBytes(docsTodos),
      arquivosPlanosRaiz: raizPlanos.map(f => f.rel),
      bytesPlanosRaiz: sumBytes(raizPlanos),
      arquivosScriptsLegados: scriptsTodos.length,
      bytesScriptsLegados: sumBytes(scriptsTodos),
      totalArquivos,
      totalBytes,
      porSubpastaDocs: sortObjectKeys(subpastasDocs),
    },
  }
}

export function gerarInventario(origemDir, opcoes = {}) {
  const absOrigem = resolve(origemDir)
  if (!existsSync(absOrigem) || !statSync(absOrigem).isDirectory()) {
    throw new Error(`Diretório de origem não encontrado: ${absOrigem}`)
  }

  const todosRepo = walkFiles(absOrigem)
  // Um checkout Git deve representar o commit informado, não uma mistura com arquivos locais.
  if (existsSync(join(absOrigem, '.git'))) {
    const status = execFileSync('git', ['--no-optional-locks', '-C', absOrigem, 'status', '--porcelain', '--untracked-files=all', '--ignored'], { encoding: 'utf8' })
    if (status.trim()) throw new Error('Origem Git deve estar limpa (incluindo arquivos ignorados); use um clone dedicado.')
    const tracked = execFileSync('git', ['-C', absOrigem, 'ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean).sort(cmpAscii)
    const presentes = todosRepo.map(f => f.rel).sort(cmpAscii)
    if (tracked.length !== presentes.length || tracked.some((f, i) => f !== presentes[i])) throw new Error('Checkout Git incompleto ou divergente do índice')
  }
  const metaGit = lerMetadadosGit(absOrigem, opcoes.repo)

  const eleven = auditarAudiosElevenLabs(absOrigem)
  const humanos = auditarAudiosHumanos(absOrigem)
  const mp3Repo = todosRepo.filter(f => /\.mp3$/i.test(f.rel))
  const mp3SemClassificacao = mp3Repo.filter(f => !/^audio\/[^/]+\/(?:human|eleven|npc)\/.*\.mp3$/i.test(f.rel))
  const modelos3d = auditarModelos3D(absOrigem)
  const vocab = auditarVocabulario(absOrigem)
  const fsrsPed = auditarModulosTs(absOrigem, {
    cefr: ['src/lib/cefr'],
    fsrs: ['src/lib/fsrs.ts', 'src/lib/fsrs.test.ts'],
    lexicon: ['src/lib/lexicon'],
    mastery: ['src/lib/mastery'],
    mining: ['src/lib/mining'],
    schedule: ['src/lib/schedule'],
  })
  const revisao = auditarRevisaoEnredo(absOrigem)
  const historiasJson = auditarHistoriasJson(absOrigem)
  const skills = auditarSkillsPipeline(absOrigem)
  const sync = auditarSyncProgresso(absOrigem)

  const compilador = auditarCompiladorPipeline(absOrigem)
  const packsTs = auditarPacotesRpgTs(absOrigem)
  const moradores = auditarMoradoresNpcs(absOrigem)
  const culturaBib = auditarCulturaBiblioteca(absOrigem)
  const diretorInv = auditarDiretorInventario(absOrigem)
  const cidades = auditarCidadesRegioes(absOrigem)
  const missoesCenas = auditarMissoesCenas(absOrigem)
  const nucleoRpg = listDirFiles(absOrigem, 'src/lib/rpg', n => n.endsWith('.ts'))
  const nucleoRpgProd = nucleoRpg.filter(f => !f.name.endsWith('.test.ts'))

  const legacyHtml = auditarGrupoArquivos(absOrigem, ['legacy'])
  const viewsLegadas = auditarGrupoArquivos(absOrigem, ['src/views'])
  const camadasLibSw = auditarGrupoArquivos(absOrigem, [
    'src/lib/agents',
    'src/lib/formats',
    'src/lib/visual',
    'src/lib/speech',
    'src/lib/scenario',
    'src/lib/game',
    'src/lib/corpus',
    'src/sw',
  ], f => !FONTES_LEXICO.includes(f.rel))
  const backendLegado = auditarRotasBackendLegado(absOrigem)
  const pwaLegado = auditarGrupoArquivos(absOrigem, [
    'public/splash',
    'public/atalhos',
    'public/manifest.webmanifest',
    'public/apple-touch-icon.png',
    'public/icone-32.png',
    'public/icone-192.png',
    'public/icone-512.png',
    'public/icone-maskable-512.png',
  ])
  const docsPlanosScripts = auditarDocsPlanosScripts(absOrigem)

  const resumoLicencasHumanos =
    Object.entries(humanos.detalhes.licencas)
      .map(([lic, n]) => `${n} ${lic}`)
      .join(', ') || 'sem registros no manifesto'
  const mbDocsScripts = Math.round(docsPlanosScripts.detalhes.totalBytes / (1024 * 1024))

  const itens = [
    // --- APROVEITAR DIRETO ---
    {
      id: 'audios-elevenlabs-pagos',
      nome: 'Áudios ElevenLabs já pagos (alemão e francês) + catálogo de vozes',
      tipo: 'audio',
      quantidade: eleven.quantidade,
      unidade: 'arquivos_mp3',
      detalhes: eleven.detalhes,
      origem: [
        ...Object.keys(eleven.detalhes.porPasta).map(p => p + '/'),
        ...Object.keys(eleven.detalhes.porIdioma).map(l => `audio/${l}/manifest.json`),
        'src/data/voices.json',
      ],
      classificacao: 'aproveitar',
      esforco: 'pequeno',
      destino: 'public/voz/ e scripts/vozes.mjs',
      caminho:
        'Copiar os MP3 já pagos que casam por texto exato com as falas migradas para public/voz/, registrar no manifesto com hash de src/core/clip.ts e importar os IDs de elenco de src/data/voices.json sem gerar áudio novo.',
      fatia: 2,
      observacoes: `Economia imediata (regra 10): o jogo novo usa áudio pré-gravado; no legado foram auditados ${eleven.quantidade} MP3 ElevenLabs prontos no git (${eleven.detalhes.porIdioma.de || 0} em alemão e ${eleven.detalhes.porIdioma.fr || 0} em francês). Atenção: script.json lista clipes extras ainda sem MP3 no disco.`,
    },
    {
      id: 'audios-humanos-tatoeba',
      nome: 'Áudios humanos gravados (Tatoeba, alemão)',
      tipo: 'audio',
      quantidade: humanos.quantidade,
      unidade: 'arquivos_mp3',
      detalhes: humanos.detalhes,
      origem: [
        ...Object.keys(humanos.detalhes.porIdioma).map(l => `audio/${l}/human/`),
        ...humanos.detalhes.manifests,
        'audio/de/human/',
        'audio/de/human.json',
      ],
      classificacao: 'aproveitar',
      esforco: 'pequeno',
      destino: 'public/voz/human/ e src/core/vocab.ts',
      caminho: `Selecionar os ${humanos.quantidade} MP3 humanos e seus índices preservando autor e licença (${resumoLicencasHumanos}), filtrando por licença compatível com o uso pretendido e excluindo registros sem licença comprovada.`,
      fatia: 2,
      observacoes: `Custo zero e voz humana real (${resumoLicencasHumanos}); exige manter atribuição de autor registrada em human.json e respeitar restrição NC nos clipes CC BY-NC 4.0.`,
    },
    {
      id: 'modelos-3d-kit-cc0',
      nome: 'Modelos 3D (.glb), texturas PBR e skybox CC0',
      tipo: 'ativos_3d',
      quantidade: modelos3d.quantidade,
      unidade: 'modelos_glb',
      detalhes: modelos3d.detalhes,
      origem: ['public/world/CREDITS.md', 'public/world/env/', 'public/world/kit/', 'public/world/tex/', 'src/lib/world/kit.json'],
      classificacao: 'aproveitar',
      esforco: 'medio',
      destino: 'public/world/ e src/render/scene.ts',
      caminho:
        'Copiar os ativos CC0 de public/world/ com CREDITS.md e kit.json (conferindo sha256) e carregar seletivamente via GLTFLoader em src/render/scene.ts somente após validar o orçamento de render no celular.',
      fatia: 5,
      observacoes: `Segundo CREDITS.md no commit auditado, os modelos do kit são CC0 1.0 (Quaternius, Kenney e stadtarchiv.glb autoral); respeitar política "mecânica antes do visual" e piso de FPS da regra 9.`,
    },
    {
      id: 'vocabulario-lexico-packs',
      nome: 'Léxico multilíngue, packs de frequência/exemplos e X_Lex',
      tipo: 'dados_linguagem',
      quantidade: vocab.quantidade,
      unidade: 'idiomas',
      detalhes: vocab.detalhes,
      origem: [
        'src/data/lang/lex.ts',
        'src/data/lang/lex/',
        'src/data/lang/pack.ts',
        'src/data/lang/packs/',
        'src/data/lang/vocabtest.ts',
        'src/data/lang/human.ts',
        ...vocab.detalhes.arquivosAuxiliares,
      ],
      classificacao: 'aproveitar',
      esforco: 'pequeno',
      destino: 'public/lang/, src/core/vocab.ts e src/core/lexicon.ts',
      caminho:
        'Servir sob demanda os JSONs dos idiomas ativos (começando por de e fr, sem inflar o bundle inicial) e preservar registro de fontes/licenças e integrar lemas, sentidos, exemplos e o teste X_Lex (vocabtest.ts) no serviço único src/core/vocab.ts.',
      fatia: 2,
      observacoes: `Patrimônio já curado para ${vocab.quantidade} idiomas (${vocab.detalhes.totalFormas} formas, ${vocab.detalhes.totalLemas} lemas, ${vocab.detalhes.totalSentidosSn} entradas com sentidos, ${vocab.detalhes.totalExemplos} exemplos). Em jogo-idiomas, entra alimentando a fila única de vocab.ts sem duplicar dicionário.`,
    },
    {
      id: 'flashcards-fsrs-pedagogia',
      nome: 'Motor FSRS-6, agenda de revisão, mastery, mining e CEFR',
      tipo: 'motor_pedagogico',
      quantidade: fsrsPed.quantidade,
      unidade: 'modulos_ts',
      detalhes: fsrsPed.detalhes,
      origem: [
        'src/lib/cefr/',
        'src/lib/fsrs.ts',
        'src/lib/fsrs.test.ts',
        'src/lib/lexicon/',
        'src/lib/mastery/',
        'src/lib/mining/',
        'src/lib/schedule/',
      ],
      classificacao: 'aproveitar',
      esforco: 'medio',
      destino: 'src/core/vocab.ts e src/core/pedagogia.ts',
      caminho:
        'Substituir o SM-2 reduzido em src/core/vocab.ts pelo porte puro de FSRS-6 (src/lib/fsrs.ts) e portar seletivamente funções puras de mastery/cefr/mining para reforçar o contrato de evidência de src/core/pedagogia.ts sem criar SRS paralelo.',
      fatia: 3,
      observacoes:
        'Subsidiará a implementação da pendência P-27 de docs/vault-patch.md ("auditar FSRS do app antigo"). Manter src/core/ 100% puro sem DOM nem rede e respeitar regra 3 (exposição não prova recuperação).',
    },
    {
      id: 'revisao-espacada-enredo',
      nome: 'Revisão espaçada no enredo (formato revisao/1 e reencontros)',
      tipo: 'conteudo_dados',
      quantidade: revisao.quantidade,
      unidade: 'perfis_reencontro',
      detalhes: revisao.detalhes,
      origem: ['src/data/rpg/revisao/', 'src/lib/rpg/revisao/'],
      classificacao: 'aproveitar',
      esforco: 'pequeno',
      destino: 'src/content/revisao/ e src/core/vocab.ts',
      caminho:
        'Importar src/data/rpg/revisao/*.json intacto e ligar o adaptador/validador de src/lib/rpg/revisao/ à fila única de vencimento do src/core/vocab.ts (FSRS), mantendo zero cálculo paralelo de revisão.',
      fatia: 3,
      observacoes: `Entregue nos PRs 500–505 (decisão CT-10): já separa dados de motor (${revisao.detalhes.perfisReencontro} perfis de NPC, ${revisao.detalhes.modelosPedido} modelos, ${revisao.detalhes.totalFalas} falas e ${revisao.detalhes.dicasTermos} termos com pistas de sentido) e evita fila paralela.`,
    },
    {
      id: 'textos-dialogo-historias-json',
      nome: 'Histórias e falas em JSON (historia/1 — PRs 500–505, incl. Ajudante no café)',
      tipo: 'conteudo_dados',
      quantidade: historiasJson.quantidade,
      unidade: 'falas',
      detalhes: historiasJson.detalhes,
      origem: [
        'src/data/personas.json',
        'src/data/rpg/historias/',
      ],
      classificacao: 'aproveitar',
      esforco: 'pequeno',
      destino: 'src/content/historias/',
      caminho: `Copiar integralmente os ${historiasJson.detalhes.pacotesJson} arquivos historia/1 sem alterar nenhuma fala, preservando o casamento exato dos MP3 já pagos.`,
      fatia: 1,
      observacoes: `Trabalho mais recente do legado (PRs 500–505): ${historiasJson.detalhes.historias} histórias/capítulos, ${historiasJson.detalhes.arcos} arco(s), ${historiasJson.detalhes.nos} nós, ${historiasJson.detalhes.saidasEscolhas} saídas e ${historiasJson.detalhes.totalFalas} falas (${historiasJson.detalhes.falasPorFaixa} por faixa + ${historiasJson.detalhes.falasMemoria} de memória). Entra inteiro sem desperdício.`,
    },
    {
      id: 'skills-pipeline-conteudo',
      nome: 'Skills de autoria de conteúdo e guia do pipeline (PRs 500–505)',
      tipo: 'ferramenta_autoria',
      quantidade: skills.quantidade,
      unidade: 'skills',
      detalhes: skills.detalhes,
      origem: [
        ...skills.detalhes.skills.map(n => `.claude/skills/${n}/SKILL.md`),
        'docs/conteudo/',
      ],
      classificacao: 'aproveitar',
      esforco: 'pequeno',
      destino: '.claude/skills/ e docs/conteudo/',
      caminho: `Copiar as ${skills.quantidade} skills curtas e a documentação do contrato historia/1 para o jogo-idiomas (mantendo cada SKILL.md abaixo do teto de 2,5 KB em scripts/peso.mjs) apontando os caminhos para src/content/historias/.`,
      fatia: 1,
      observacoes:
        'Evita perder o fluxo validado de criar histórias, reencontros, falas e migrar pacotes TS para JSON com custo zero e sem navegador. Conferir scripts/peso.mjs ao adicionar skills.',
    },
    {
      id: 'sincronizacao-progresso-auth',
      nome: 'Sincronização multi-dispositivo de progresso e esquema Postgres',
      tipo: 'persistencia_sync',
      quantidade: sync.quantidade,
      unidade: 'migrations_sql',
      detalhes: sync.detalhes,
      origem: [
        'db/migrations/',
        ...sync.detalhes.modulosSync,
        ...sync.detalhes.arquivosApoioPersistencia,
      ],
      classificacao: 'aproveitar',
      esforco: 'medio',
      destino: 'server/sync/ (opcional), db/migrations/ e src/core/pedagogia.ts e src/main.ts',
      caminho:
        'Reaproveitar o protocolo de cursor rev + fusão determinística (sync.mjs, syncMerge.mjs e 002_sync.sql) quando o jogo novo precisar de backup/sync entre Mac e celular, mantendo o jogo 100% jogável offline com localStorage.',
      fatia: 6,
      observacoes:
        'Nota honesta: o legado não possui login multiusuário/OAuth, apenas autenticação por token único (Bearer IDIOMAS_TOKEN) para sincronizar o progresso do dono na tabela sync_doc.',
    },

    // --- CONVERTER ---
    {
      id: 'compilador-pipeline-historia',
      nome: 'Compilador, validador e relatório de falas do formato historia/1',
      tipo: 'motor_conteudo',
      quantidade: compilador.quantidade,
      unidade: 'modulos_ts',
      detalhes: compilador.detalhes,
      origem: ['src/lib/rpg/conteudo/'],
      classificacao: 'converter',
      esforco: 'medio',
      destino: 'src/core/storylets.ts e scripts/conteudo.mjs',
      caminho:
        'Adaptar formato.ts, compilar.ts, validar.ts, exportar.ts e falas.ts para emitir o contrato do motor de situações/storylets do jogo-idiomas (regra 2), ligando desafios ao contrato de evidência de src/core/pedagogia.ts e mantendo o portão anti-softlock + áudio.',
      fatia: 1,
      observacoes:
        'Peça-chave da Fatia 1: transforma o motor do jogo-idiomas em orientado a dados (tirando Lena/Hug/regata hardcoded de src/core/game.ts) e faz cafe-carreira.json, padaria.json e misterio-pao.json rodarem inteiros no jogo novo.',
    },
    {
      id: 'pacotes-historias-rpg-ts',
      nome: 'Pacotes de histórias e missões RPG ainda em TypeScript',
      tipo: 'conteudo_codigo',
      quantidade: packsTs.quantidade,
      unidade: 'modulos_ts',
      detalhes: packsTs.detalhes,
      origem: ['src/lib/rpg/packs/', 'src/lib/rpg/packs/missoes/'],
      classificacao: 'converter',
      esforco: 'grande',
      destino: 'src/content/historias/*.json',
      caminho:
        'Migrar em lotes pequenos para historia/1 usando a skill migrar-historia com prova de identidade e trava de fala inalterada, priorizando os pacotes com correspondência comprovada de texto e MP3 no disco.',
      fatia: 4,
      observacoes: `${packsTs.detalhes.wrappersJaEmJson.length} wrapper(s) já migrado(s) para JSON foram excluídos desta contagem (${packsTs.quantidade} módulos TS restantes). Conferir correspondência com MP3 versionados e cache externo antes de prometer cobertura de voz.`,
    },
    {
      id: 'moradores-elenco-memoria',
      nome: 'Moradores de Freiburg, encontros de rua e memória de NPCs',
      tipo: 'conteudo_codigo',
      quantidade: moradores.quantidade,
      unidade: 'moradores',
      detalhes: moradores.detalhes,
      origem: [
        'src/data/rpg/npcs/de-encontros.ts',
        'src/data/rpg/npcs/de-freiburg.ts',
        'src/lib/rpg/npc/',
      ],
      classificacao: 'converter',
      esforco: 'medio',
      destino: 'src/content/freiburg-npcs.json e src/core/npc-memoria.ts',
      caminho: `Converter os ${moradores.quantidade} moradores e ${moradores.detalhes.assuntosEncontros} assuntos e ${moradores.detalhes.favoresEncontros} favores de Freiburg para dados JSON tipados e adaptar o registro de memória/elenco de src/lib/rpg/npc/ para o contrato de NPCs úteis fora de missão (regra 5).`,
      fatia: 4,
      observacoes:
        'Elimina a duplicidade de personagens em Freiburg e fornece elenco consistente com IDs canônicos (frau-hug, cidade-res-selin, cidade-res-vogt, herr-kuhn etc.) já usados em cafe-carreira.json e misterio-pao.json.',
    },
    {
      id: 'cultura-biblioteca-narrativa',
      nome: 'Fichas culturais de Freiburg e biblioteca narrativa em JSON',
      tipo: 'conteudo_dados',
      quantidade: culturaBib.quantidade,
      unidade: 'verbetes',
      detalhes: culturaBib.detalhes,
      origem: [
        'src/data/rpg/biblioteca/',
        'src/data/rpg/cultura/',
        'src/lib/rpg/biblioteca/',
        'src/lib/rpg/cultura/',
      ],
      classificacao: 'converter',
      esforco: 'pequeno',
      destino: 'src/content/cultura/ e src/core/conhecimento.ts',
      caminho: `Normalizar os ${culturaBib.detalhes.fichasCultura} verbetes culturais e as ${culturaBib.detalhes.entradasBiblioteca} referências da biblioteca narrativa para o formato de base de conhecimento dos NPCs e diário/almanaque do jogo-idiomas (regras 5 e 12).`,
      fatia: 4,
      observacoes:
        'Já estão em JSON estruturado e revisado; a conversão é apenas de schema para indexar quem sabe responder o quê sem IA paga em runtime.',
    },
    {
      id: 'diretor-agenda-inventario-rpg',
      nome: 'Diretor de acontecimentos e inventário com procedência',
      tipo: 'motor_conteudo',
      quantidade: diretorInv.quantidade,
      unidade: 'modulos_ts',
      detalhes: diretorInv.detalhes,
      origem: ['src/lib/rpg/diretor/', 'src/lib/rpg/inventario/'],
      classificacao: 'converter',
      esforco: 'grande',
      destino: 'src/core/agenda.ts e src/core/rpg.ts',
      caminho: `Extrair o seletor determinístico de novidades (${diretorInv.detalhes.familiasAcontecimentos} famílias) sem punir ausência e o modelo de procedência de itens para cumprir as regras 6 (agenda viva) e 7 (inventário autobiográfico) no núcleo puro do jogo-idiomas.`,
      fatia: 5,
      observacoes:
        'A lógica pura de seleção determinística e procedência é valiosa; evitar importar acoplamentos com views React ou estado global antigo.',
    },
    {
      id: 'cidades-regioes-mundo',
      nome: 'Definições de regiões (Altstadt e Saint-Claire) e catálogo de mundo',
      tipo: 'conteudo_mundo',
      quantidade: cidades.quantidade,
      unidade: 'regioes',
      detalhes: cidades.detalhes,
      origem: ['src/lib/world/'],
      classificacao: 'converter',
      esforco: 'medio',
      destino: 'src/content/world.ts, src/content/freiburg*.ts e src/content/strasbourg*.ts',
      caminho:
        'Converter os metadados úteis de de-altstadt.ts e fr-saint-claire.ts para o contrato portável de pacote de cidade do jogo-idiomas (regra 9: Freiburg ↔ Strasbourg), descartando o código de renderização legado.',
      fatia: 5,
      observacoes:
        'Strasbourg já existe em esboço no jogo-idiomas (src/content/strasbourg.ts); o legado fornece referências de bairros, lugares e MP3s franceses prontos.',
    },
    {
      id: 'missoes-cenas-legadas',
      nome: 'Missões agnósticas de idioma e cenas vetoriais antigas',
      tipo: 'conteudo_codigo',
      quantidade: missoesCenas.quantidade,
      unidade: 'missoes_e_cenas',
      detalhes: missoesCenas.detalhes,
      origem: ['src/data/missions/', 'src/data/scenes/'],
      classificacao: 'converter',
      esforco: 'medio',
      destino: 'src/content/historias/ (temas selecionados)',
      caminho:
        'Aproveitar apenas os roteiros situacionais úteis (consulta, aluguel, aeroporto, mercado, entrevista etc.) reescrevendo-os seletivamente como pacotes historia/1 com falas concretas, sem trazer o formato vetorial 2D antigo.',
      fatia: 6,
      observacoes:
        'No legado, essas missões dependiam de geração/roteiro no idioma da sessão e cenas em primitivas 2D; só entram se convertidas em dados estáticos sem custo de runtime.',
    },

    {
      id: 'nucleo-rpg-legado',
      nome: 'Núcleo RPG: situações, profissões, economia, rotinas e persistência',
      tipo: 'motor_conteudo',
      quantidade: nucleoRpgProd.length,
      unidade: 'modulos_ts',
      detalhes: {
        modulosProducao: nucleoRpgProd.map(f => f.rel),
        arquivosTeste: nucleoRpg.length - nucleoRpgProd.length,
        totalArquivos: nucleoRpg.length,
        totalBytes: sumBytes(nucleoRpg),
      },
      origem: nucleoRpg.length ? nucleoRpg.map(f => f.rel) : ['src/lib/rpg/*.ts'],
      classificacao: 'converter',
      esforco: 'grande',
      destino: 'src/core/game.ts, src/core/rpg.ts, src/core/pedagogia.ts e src/content/',
      caminho: 'Selecionar contratos puros de quest, stories, arcos, skills, economia, rotinas e itens; adaptar estado e save sem duplicar o núcleo novo. Portar em lotes junto das histórias, agenda e inventário.',
      fatia: 1,
      observacoes: 'Inclui dados e regras que não ficam nas subpastas de packs: Luna, piloto, residentes e atividades. Não executar nem portar o runtime antigo em bloco.',
    },

    // --- LARGAR ---
    {
      id: 'prototipo-monolitico-legacy',
      nome: 'Protótipo HTML monolítico antigo (deutschwerk.html)',
      tipo: 'prototipo_obsoleto',
      quantidade: legacyHtml.arquivos,
      unidade: 'arquivos',
      detalhes: {
        totalArquivos: legacyHtml.arquivos,
        totalBytes: legacyHtml.bytes,
        arquivos: legacyHtml.lista.map(f => f.rel),
      },
      origem: ['legacy/'],
      classificacao: 'largar',
      esforco: 'nenhum',
      destino: 'nenhum',
      caminho: 'Não migrar: permanece congelado apenas no histórico do repositório legado.',
      fatia: null,
      observacoes: 'Superado tanto pelas ondas posteriores do legado quanto pela arquitetura modular do jogo-idiomas.',
    },
    {
      id: 'views-ui-legadas',
      nome: 'Interface React e vistas concorrentes (src/views/)',
      tipo: 'ui_legada',
      quantidade: viewsLegadas.arquivos,
      unidade: 'arquivos',
      detalhes: {
        totalArquivos: viewsLegadas.arquivos,
        totalBytes: viewsLegadas.bytes,
      },
      origem: ['src/views/'],
      classificacao: 'largar',
      esforco: 'nenhum',
      destino: 'nenhum',
      caminho: 'Não migrar: o jogo-idiomas usa HTML/CSS leve em src/ui/ e cena Three.js enxuta em src/render/scene.ts.',
      fatia: null,
      observacoes:
        'Concentra dezenas de telas sobrepostas (Today, Lab, World3D, worldConnected, Campaign, Studio, Drills etc.) que geravam sensação de dois jogos misturados.',
    },
    {
      id: 'camadas-sobrepostas-lib-sw',
      nome: 'Camadas sobrepostas de engines/protótipos em src/lib/ e Service Worker antigo',
      tipo: 'codigo_sobreposto',
      quantidade: camadasLibSw.arquivos,
      unidade: 'arquivos',
      detalhes: {
        totalArquivos: camadasLibSw.arquivos,
        totalBytes: camadasLibSw.bytes,
      },
      origem: [
        'src/lib/agents/',
        ...camadasLibSw.lista.filter(f => f.rel.startsWith('src/lib/corpus/')).map(f => f.rel),
        'src/lib/formats/',
        'src/lib/game/',
        'src/lib/scenario/',
        'src/lib/speech/',
        'src/lib/visual/',
        'src/sw/',
      ],
      classificacao: 'largar',
      esforco: 'nenhum',
      destino: 'nenhum',
      caminho: 'Não migrar: substituído pelo núcleo puro em src/core/ sem dependência de runtime pago ou caches legados.',
      fatia: null,
      observacoes:
        'Inclui protótipos antigos de agentes, drills visuais 2D, formatos de cartão paralelos e o service worker acoplado ao domínio antigo.',
    },
    {
      id: 'rotas-backend-legado',
      nome: 'Rotas de backend com API paga em runtime e servidor estático legado',
      tipo: 'backend_legado',
      quantidade: backendLegado.quantidade,
      unidade: 'modulos_mjs',
      detalhes: backendLegado.detalhes,
      origem: [
        ...walkFiles(absOrigem, 'server').filter(f => !/^server\/sync/i.test(f.rel)).map(f => f.rel),
        'server/audioPath.mjs',
        'server/convai.mjs',
        'server/convaiQuality.mjs',
        'server/corpus.mjs',
        'server/mcp.mjs',
        'server/speak.mjs',
        'server/speakLang.mjs',
        'server/static.mjs',
        'server/tts.mjs',
        'server/worldPath.mjs',
      ],
      classificacao: 'largar',
      esforco: 'nenhum',
      destino: 'nenhum',
      caminho: 'Não migrar: o jogo-idiomas é publicado estaticamente via nginx sem processo Node nem chamadas pagas em runtime.',
      fatia: null,
      observacoes:
        'Regra 10 proíbe runtime pago (ElevenLabs ao vivo, ConvAI, Forvo). O protocolo de sync (sync.mjs/syncMerge.mjs) foi isolado em item próprio.',
    },
    {
      id: 'assets-pwa-legado',
      nome: 'Assets PWA antigos (splash screens, ícones e atalhos)',
      tipo: 'assets_legados',
      quantidade: pwaLegado.arquivos,
      unidade: 'arquivos',
      detalhes: {
        totalArquivos: pwaLegado.arquivos,
        totalBytes: pwaLegado.bytes,
      },
      origem: [
        'public/apple-touch-icon.png',
        'public/atalhos/',
        'public/icone-192.png',
        'public/icone-32.png',
        'public/icone-512.png',
        'public/icone-maskable-512.png',
        'public/manifest.webmanifest',
        'public/splash/',
      ],
      classificacao: 'largar',
      esforco: 'nenhum',
      destino: 'nenhum',
      caminho: 'Não migrar: caso o jogo novo adote PWA no futuro, gerar manifesto e ícones limpos próprios.',
      fatia: null,
      observacoes: 'Acoplados às rotas antigas do app (estudar, campanha, mundo) e ao manifesto antigo.',
    },
    {
      id: 'planos-docs-evidencias-scripts',
      nome: 'Docs históricos, planos, evidências, capturas, arte pesada e scripts legados',
      tipo: 'documentacao_legada',
      quantidade: docsPlanosScripts.quantidade,
      unidade: 'arquivos',
      detalhes: docsPlanosScripts.detalhes,
      origem: ['DECISIONS.md', 'FINDINGS.md', 'ROADMAP.md', 'docs/', 'scripts/'],
      classificacao: 'largar',
      esforco: 'nenhum',
      destino: 'nenhum',
      caminho: 'Não migrar: manter como arquivo histórico somente leitura no repo idiomas (docs/conteudo/ foi preservado à parte).',
      fatia: null,
      observacoes: `Responde pela maior parte do peso do repo antigo (~${mbDocsScripts} MiB em evidências, arte, capturas, specs e ${docsPlanosScripts.detalhes.arquivosScriptsLegados} scripts). Trazer isso violaria a disciplina enxuta do jogo-idiomas.`,
    },
  ]

  // Normalização e ordenação 100% determinísticas
  for (const item of itens) {
    item.origem = [...new Set(item.origem)].sort(cmpAscii)
  }
  itens.sort((a, b) => {
    const c = ORDEM_CLASSIFICACAO[a.classificacao] - ORDEM_CLASSIFICACAO[b.classificacao]
    if (c !== 0) return c
    const fa = a.fatia === null ? Number.POSITIVE_INFINITY : a.fatia
    const fb = b.fatia === null ? Number.POSITIVE_INFINITY : b.fatia
    if (fa !== fb) return fa - fb
    return cmpAscii(a.id, b.id)
  })

  const porClassificacao = { aproveitar: 0, converter: 0, largar: 0 }
  const porEsforco = { pequeno: 0, medio: 0, grande: 0, nenhum: 0 }
  for (const item of itens) {
    porClassificacao[item.classificacao]++
    porEsforco[item.esforco]++
  }

  const arquivosLargar =
    legacyHtml.arquivos +
    viewsLegadas.arquivos +
    camadasLibSw.arquivos +
    backendLegado.detalhes.totalArquivos +
    pwaLegado.arquivos +
    docsPlanosScripts.detalhes.totalArquivos

  const bytesLargar =
    legacyHtml.bytes +
    viewsLegadas.bytes +
    camadasLibSw.bytes +
    backendLegado.detalhes.totalBytes +
    pwaLegado.bytes +
    docsPlanosScripts.detalhes.totalBytes

  // Cobertura por caminhos declarados, não soma de unidades heterogêneas.
  const cobertos = new Set()
  const sobrepostos = []
  const semClassificacao = {}
  for (const f of todosRepo) {
    const categorias = itens.filter(item => {
      if (item.id === 'planos-docs-evidencias-scripts' && f.rel.startsWith('docs/conteudo/')) return false
      return item.origem.some(o => o.endsWith('/') ? f.rel.startsWith(o) : f.rel === o)
    })
    if (categorias.length) cobertos.add(f.rel)
    if (categorias.length > 1) sobrepostos.push(f.rel)
    if (!categorias.length) {
      const partes = f.rel.split('/')
      const grupo = partes[0] === 'src' && partes.length > 3 ? partes.slice(0, 3).join('/') :
        partes[0] === 'src' && partes.length === 3 ? partes.slice(0, 2).join('/') : partes[0]
      semClassificacao[grupo] ??= { arquivos: 0, bytes: 0 }
      semClassificacao[grupo].arquivos++
      semClassificacao[grupo].bytes += f.size
    }
  }

  const manifesto = {
    schema: SCHEMA_VERSAO,
    fonte: {
      ...metaGit,
      totalArquivosRepo: todosRepo.length,
      totalBytesRepo: sumBytes(todosRepo),
    },
    resumo: {
      totalItens: itens.length,
      coberturaCaminhos: {
        arquivosCobertos: cobertos.size,
        arquivosSemClassificacao: todosRepo.length - cobertos.size,
        arquivosComReferenciaSobreposta: sobrepostos,
        semClassificacaoPorGrupo: sortObjectKeys(semClassificacao),
      },
      porClassificacao,
      porEsforco,
      totaisVerificados: {
        audiosMp3Repo: mp3Repo.length,
        audiosMp3SemClassificacao: mp3SemClassificacao.map(f => f.rel),
        audiosMp3ElevenLabs: eleven.quantidade,
        audiosMp3Humanos: humanos.quantidade,
        modelos3dGlb: modelos3d.quantidade,
        idiomasVocabulario: vocab.quantidade,
        historiasJson: historiasJson.detalhes.historias,
        arcosJson: historiasJson.detalhes.arcos,
        nosHistoriasJson: historiasJson.detalhes.nos,
        saidasHistoriasJson: historiasJson.detalhes.saidasEscolhas,
        falasHistoriasJson: historiasJson.detalhes.totalFalas,
        reencontrosPerfisJson: revisao.detalhes.perfisReencontro,
        falasRevisaoJson: revisao.detalhes.totalFalas,
        pacotesHistoriasTsPorMigrar: packsTs.quantidade,
        moradoresFreiburg: moradores.quantidade,
        fichasCultura: culturaBib.detalhes.fichasCultura,
        entradasBibliotecaNarrativa: culturaBib.detalhes.entradasBiblioteca,
        skillsPipeline: skills.quantidade,
        migrationsBanco: sync.quantidade,
        arquivosLargar,
        bytesLargar,
      },
    },
    limitesAuditoria: [
      {
        id: 'magalu-media-tts-cache',
        onde: 'magalu: $IDIOMAS_MEDIA_DIR (ex.: /dados/media)',
        motivo:
          'Cache de MP3 gerados ao vivo por /api/tts (ElevenLabs D-90) e áudios do Corpus Engine ficam fora do git no servidor de produção.',
      },
      {
        id: 'magalu-world-hd',
        onde: 'magalu: $IDIOMAS_WORLD_DIR (ex.: /dados/world/hd e /dados/world/regions)',
        motivo:
          'Pacote 3D HD (casas Objaverse CC BY 4.0, peças MakeHuman CC0, NPCs Meshy Pro e texturas KTX2) é servido fora do git.',
      },
      {
        id: 'magalu-postgres-progresso',
        onde: 'magalu: PostgreSQL ($DATABASE_URL — sync_doc, bridge_card, bridge_event, corpus_*)',
        motivo:
          'Progresso real do Caio, cartões FSRS salvos, eventos e corpus importado vivem apenas no banco de produção.',
      },
      {
        id: 'magalu-nginx-pm2-env',
        onde: 'magalu: /etc/nginx/sites-available/idiomas.mnrs.com.br.conf, /etc/nginx/snippets/jogo-idiomas.conf, /home/ubuntu/idiomas/.env e pm2/labctl',
        motivo:
          'Configuração ativa de vhost, snippet de /jogo/, segredos (.env) e processos em execução exigem conferência via SSH antes de alterar a URL.',
      },
      {
        id: 'vault-obsidian-mac',
        onde: 'Mac do Caio: ~/Idiomas/Idiomas',
        motivo:
          'Wiki única de decisões travadas e pendências (00-decisoes.md, 01-pendentes.md) vive localmente fora dos repositórios git.',
      },
    ],
    itens,
  }

  const check = validarManifesto(manifesto)
  if (!check.valido) {
    throw new Error(`Manifesto gerado falhou na autovalidação:\n- ${check.erros.join('\n- ')}`)
  }
  return manifesto
}

export function validarManifesto(manifesto) {
  const erros = []
  if (!manifesto || typeof manifesto !== 'object' || Array.isArray(manifesto)) {
    return { valido: false, erros: ['manifesto deve ser um objeto'] }
  }
  if (manifesto.schema !== SCHEMA_VERSAO) {
    erros.push(`schema esperado "${SCHEMA_VERSAO}", recebido "${manifesto.schema}"`)
  }
  if (!manifesto.fonte || typeof manifesto.fonte !== 'object') {
    erros.push('fonte ausente ou inválida')
  } else {
    if (typeof manifesto.fonte.repo !== 'string' || !manifesto.fonte.repo.trim()) {
      erros.push('fonte.repo deve ser string não vazia')
    }
    if (manifesto.fonte.commit !== null && (typeof manifesto.fonte.commit !== 'string' || !/^[0-9a-f]{40,64}$/.test(manifesto.fonte.commit))) erros.push('fonte.commit inválido')
    if (manifesto.fonte.commitCurto !== (typeof manifesto.fonte.commit === 'string' ? manifesto.fonte.commit.slice(0, 7) : null)) erros.push('fonte.commitCurto incoerente')
    if (!Number.isSafeInteger(manifesto.fonte.totalArquivosRepo) || manifesto.fonte.totalArquivosRepo < 0) {
      erros.push('fonte.totalArquivosRepo deve ser inteiro >= 0')
    }
  }
  if (!Number.isSafeInteger(manifesto.fonte?.totalBytesRepo) || manifesto.fonte.totalBytesRepo < 0) erros.push('fonte.totalBytesRepo inválido')
  if (!Array.isArray(manifesto.limitesAuditoria) || manifesto.limitesAuditoria.length === 0) {
    erros.push('limitesAuditoria deve listar ao menos um limite explícito')
  }
  if (Array.isArray(manifesto.limitesAuditoria) && manifesto.limitesAuditoria.some(l => !l || ['id', 'onde', 'motivo'].some(k => typeof l[k] !== 'string' || !l[k].trim()))) erros.push('limite de auditoria inválido')
  if (!Array.isArray(manifesto.itens) || manifesto.itens.length === 0) {
    erros.push('itens deve ser uma lista não vazia')
    return { valido: false, erros }
  }

  const ids = new Set()
  const contagemClass = { aproveitar: 0, converter: 0, largar: 0 }
  const contagemEsf = { pequeno: 0, medio: 0, grande: 0, nenhum: 0 }

  for (const [idx, item] of manifesto.itens.entries()) {
    const p = `itens[${idx}] (${item?.id || 'sem-id'})`
    if (!item || typeof item !== 'object') {
      erros.push(`${p}: item inválido`)
      continue
    }
    if (typeof item.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)) {
      erros.push(`${p}: id deve ser slug estável (a-z, 0-9, hífens)`)
    } else if (ids.has(item.id)) {
      erros.push(`${p}: id duplicado "${item.id}"`)
    } else {
      ids.add(item.id)
    }
    if (typeof item.nome !== 'string' || !item.nome.trim()) erros.push(`${p}: nome obrigatório`)
    if (typeof item.tipo !== 'string' || !item.tipo.trim()) erros.push(`${p}: tipo obrigatório`)
    if (typeof item.quantidade !== 'number' || !Number.isSafeInteger(item.quantidade) || item.quantidade < 0) {
      erros.push(`${p}: quantidade deve ser inteiro seguro >= 0`)
    }
    if (typeof item.unidade !== 'string' || !item.unidade.trim()) erros.push(`${p}: unidade obrigatória`)
    if (!item.detalhes || typeof item.detalhes !== 'object' || Array.isArray(item.detalhes)) {
      erros.push(`${p}: detalhes deve ser objeto`)
    }
    if (!Array.isArray(item.origem) || item.origem.length === 0 || item.origem.some(o => typeof o !== 'string' || !o.trim())) {
      erros.push(`${p}: origem deve ser lista não vazia de caminhos`)
    }
    if (!CLASSIFICACOES_VALIDAS.has(item.classificacao)) {
      erros.push(`${p}: classificacao inválida "${item.classificacao}"`)
    } else {
      contagemClass[item.classificacao]++
    }
    if (typeof item.caminho !== 'string' || !item.caminho.trim()) erros.push(`${p}: caminho obrigatório`)
    if (item.classificacao === 'largar') {
      if (item.esforco !== 'nenhum') erros.push(`${p}: item largar deve ter esforco "nenhum"`)
      if (item.destino !== 'nenhum') erros.push(`${p}: item largar deve ter destino "nenhum"`)
      if (item.fatia !== null) erros.push(`${p}: item largar deve ter fatia null`)
    } else if (CLASSIFICACOES_VALIDAS.has(item.classificacao)) {
      if (!ESFORCOS_APROVEITAVEIS.has(item.esforco)) {
        erros.push(`${p}: item ${item.classificacao} deve ter esforco pequeno|medio|grande`)
      }
      if (typeof item.destino !== 'string' || !item.destino.trim() || item.destino === 'nenhum') {
        erros.push(`${p}: item ${item.classificacao} exige destino concreto no jogo-idiomas`)
      }
      if (!Number.isInteger(item.fatia) || item.fatia < 1) {
        erros.push(`${p}: item ${item.classificacao} exige fatia inteira >= 1`)
      }
    }
    if (typeof item.esforco === 'string' && Object.hasOwn(contagemEsf, item.esforco)) contagemEsf[item.esforco]++
    if (typeof item.observacoes !== 'string' || !item.observacoes.trim()) {
      erros.push(`${p}: observacoes obrigatório`)
    }
  }

  if (!manifesto.resumo || typeof manifesto.resumo !== 'object') {
    erros.push('resumo ausente ou inválido')
  } else {
    if (manifesto.resumo.totalItens !== manifesto.itens.length) {
      erros.push(`resumo.totalItens (${manifesto.resumo.totalItens}) difere de itens.length (${manifesto.itens.length})`)
    }
    for (const k of ['aproveitar', 'converter', 'largar']) {
      if (manifesto.resumo.porClassificacao?.[k] !== contagemClass[k]) {
        erros.push(`resumo.porClassificacao.${k} (${manifesto.resumo.porClassificacao?.[k]}) difere de ${contagemClass[k]}`)
      }
    }
    for (const k of ['pequeno', 'medio', 'grande', 'nenhum']) {
      if (manifesto.resumo.porEsforco?.[k] !== contagemEsf[k]) {
        erros.push(`resumo.porEsforco.${k} (${manifesto.resumo.porEsforco?.[k]}) difere de ${contagemEsf[k]}`)
      }
    }
  }

  const porId = new Map(manifesto.itens.filter(i => i && typeof i === 'object').map(i => [i.id, i]))
  const campos = {
    audiosMp3ElevenLabs: ['audios-elevenlabs-pagos', 'totalMp3'],
    audiosMp3Humanos: ['audios-humanos-tatoeba', 'totalMp3'],
    modelos3dGlb: ['modelos-3d-kit-cc0', 'modelosGlb'],
    idiomasVocabulario: ['vocabulario-lexico-packs', 'idiomasTotal'],
    historiasJson: ['textos-dialogo-historias-json', 'historias'],
    arcosJson: ['textos-dialogo-historias-json', 'arcos'],
    nosHistoriasJson: ['textos-dialogo-historias-json', 'nos'],
    saidasHistoriasJson: ['textos-dialogo-historias-json', 'saidasEscolhas'],
    falasHistoriasJson: ['textos-dialogo-historias-json', 'totalFalas'],
    reencontrosPerfisJson: ['revisao-espacada-enredo', 'perfisReencontro'],
    falasRevisaoJson: ['revisao-espacada-enredo', 'totalFalas'],
    pacotesHistoriasTsPorMigrar: ['pacotes-historias-rpg-ts', 'totalPorMigrar'],
    moradoresFreiburg: ['moradores-elenco-memoria', 'moradoresFreiburg'],
    fichasCultura: ['cultura-biblioteca-narrativa', 'fichasCultura'],
    entradasBibliotecaNarrativa: ['cultura-biblioteca-narrativa', 'entradasBiblioteca'],
    skillsPipeline: ['skills-pipeline-conteudo', 'skills'],
    migrationsBanco: ['sincronizacao-progresso-auth', 'migrationsSql'],
  }
  const totais = manifesto.resumo?.totaisVerificados
  for (const [k, [id, detalhe]] of Object.entries(campos)) {
    const v = porId.get(id)?.detalhes?.[detalhe]
    const n = Array.isArray(v) ? v.length : v
    if (!Number.isSafeInteger(n) || n < 0 || totais?.[k] !== n) erros.push(`resumo.totaisVerificados.${k} incoerente`)
  }
  if (!Array.isArray(totais?.audiosMp3SemClassificacao) || totais.audiosMp3Repo !==
      totais.audiosMp3ElevenLabs + totais.audiosMp3Humanos + totais.audiosMp3SemClassificacao.length) erros.push('resumo.totaisVerificados.audiosMp3Repo incoerente')
  const quantidades = {
    'audios-elevenlabs-pagos': 'totalMp3',
    'audios-humanos-tatoeba': 'totalMp3',
    'modelos-3d-kit-cc0': 'modelosGlb',
    'vocabulario-lexico-packs': 'idiomasTotal',
    'textos-dialogo-historias-json': 'totalFalas',
    'revisao-espacada-enredo': 'perfisReencontro',
    'pacotes-historias-rpg-ts': 'totalPorMigrar',
    'moradores-elenco-memoria': 'moradoresFreiburg',
    'skills-pipeline-conteudo': 'skills',
    'sincronizacao-progresso-auth': 'migrationsSql',
    'flashcards-fsrs-pedagogia': 'modulosProducao',
    'compilador-pipeline-historia': 'modulosProducao',
    'nucleo-rpg-legado': 'modulosProducao',
    'cidades-regioes-mundo': 'regioesDefinidas',
    'rotas-backend-legado': 'modulosServidorMjs',
  }
  for (const [id, campo] of Object.entries(quantidades)) {
    const item = porId.get(id)
    const v = item?.detalhes?.[campo]
    if (!item || item.quantidade !== (Array.isArray(v) ? v.length : v)) erros.push(`${id}: quantidade incoerente com detalhes.${campo}`)
  }
  for (const [chave, campo] of [['arquivosLargar', 'totalArquivos'], ['bytesLargar', 'totalBytes']]) {
    const n = manifesto.itens.filter(i => i?.classificacao === 'largar').reduce((acc, i) => acc + i.detalhes?.[campo], 0)
    if (!Number.isSafeInteger(n) || n < 0 || totais?.[chave] !== n) erros.push(`resumo.totaisVerificados.${chave} incoerente`)
  }
  const cobertura = manifesto.resumo?.coberturaCaminhos
  if (!cobertura || !Number.isSafeInteger(cobertura.arquivosCobertos) || cobertura.arquivosCobertos < 0 || !Number.isSafeInteger(cobertura.arquivosSemClassificacao) || cobertura.arquivosSemClassificacao < 0 ||
    cobertura.arquivosCobertos + cobertura.arquivosSemClassificacao !== manifesto.fonte?.totalArquivosRepo) erros.push('resumo.coberturaCaminhos incoerente')

  return { valido: erros.length === 0, erros }
}

export function serializarManifesto(manifesto) {
  return JSON.stringify(manifesto, null, 2) + '\n'
}

function parseArgs(argv) {
  const opts = {
    origem: process.env.IDIOMAS_REPO_DIR || null,
    origemExplicita: false,
    clone: false,
    cloneUrl: DEFAULT_CLONE_URL,
    out: DEFAULT_OUT_REL,
    check: false,
    help: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--help' || arg === '-h') {
      opts.help = true
    } else if (arg === '--check') {
      opts.check = true
    } else if (arg === '--origem') {
      const next = argv[++i]
      if (!next || next.startsWith('-')) throw new Error('--origem exige um diretório')
      opts.origem = next
      opts.origemExplicita = true
    } else if (arg === '--out') {
      const next = argv[++i]
      if (!next || next.startsWith('-')) throw new Error('--out exige um caminho de arquivo')
      opts.out = next
    } else if (arg === '--clone') {
      opts.clone = true
      const maybeUrl = argv[i + 1]
      if (maybeUrl && !maybeUrl.startsWith('--')) {
        opts.cloneUrl = maybeUrl
        i++
      }
    } else {
      throw new Error(`Argumento desconhecido: ${arg}`)
    }
  }
  if (opts.origemExplicita && opts.clone) throw new Error('Escolha --origem ou --clone, não ambos')
  return opts
}

function imprimirAjuda() {
  console.log(`Uso: node scripts/inventario-legado.mjs [opções]

Opções:
  --origem <dir>   Lê checkout local do repo idiomas (ou env IDIOMAS_REPO_DIR)
  --clone [url]    Clona raso (--depth 1) em diretório temporário fora do repo e limpa ao final
                   (padrão: ${DEFAULT_CLONE_URL})
  --out <arquivo>  Caminho do manifesto JSON de saída (padrão: ${DEFAULT_OUT_REL})
  --check          Compara saída gerada em memória com o arquivo --out (exit 0 = idêntico, 1 = divergente)
  --help, -h       Mostra esta ajuda`)
}

function executarCli(argv) {
  const opts = parseArgs(argv)
  if (opts.help) {
    imprimirAjuda()
    return 0
  }
  if (!opts.clone && !opts.origem) {
    console.error('Erro: informe --origem <dir>, a variável IDIOMAS_REPO_DIR ou --clone [url].')
    imprimirAjuda()
    return 1
  }

  let tempDir = null
  try {
    let origemEfetiva = opts.origem
    if (opts.clone) {
      tempDir = mkdtempSync(join(tmpdir(), 'inventario-idiomas-'))
      const relTemp = relative(resolve(dirname(fileURLToPath(import.meta.url)), '..'), tempDir)
      if (relTemp === '' || !relTemp.startsWith('..' + sep)) throw new Error('TMPDIR deve ficar fora do repositório')
      const cloneDir = join(tempDir, 'idiomas')
      execFileSync('git', ['clone', '--depth', '1', '--quiet', '--', opts.cloneUrl, cloneDir], {
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      origemEfetiva = cloneDir
    }

    const manifesto = gerarInventario(origemEfetiva)
    if (!manifesto.fonte.totalArquivosRepo) console.error('Aviso: origem vazia, todas as contagens são zero.')
    const json = serializarManifesto(manifesto)
    const outPath = resolve(opts.out)
    const relOut = relative(resolve(origemEfetiva), outPath)
    if (!opts.check && (relOut === '' || (!relOut.startsWith('..' + sep) && relOut !== '..'))) {
      throw new Error('A saída não pode sobrescrever arquivos da origem')
    }

    if (opts.check) {
      if (!existsSync(outPath)) {
        console.error(`DIVERGÊNCIA: arquivo ausente em ${relative(process.cwd(), outPath) || outPath}`)
        return 1
      }
      const atual = readFileSync(outPath, 'utf8')
      if (atual === json) {
        console.log(
          `OK: ${relative(process.cwd(), outPath) || outPath} idêntico (${manifesto.resumo.totalItens} itens, commit ${manifesto.fonte.commitCurto || 'sem-git'}).`,
        )
        return 0
      }
      console.error(`DIVERGÊNCIA: ${relative(process.cwd(), outPath) || outPath} está desatualizado em relação à origem.`)
      return 1
    }

    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, json, 'utf8')
    console.log(
      `Gerado ${relative(process.cwd(), outPath) || outPath} (${manifesto.resumo.totalItens} itens · aproveitar ${manifesto.resumo.porClassificacao.aproveitar}, converter ${manifesto.resumo.porClassificacao.converter}, largar ${manifesto.resumo.porClassificacao.largar} · commit ${manifesto.fonte.commitCurto || 'sem-git'}).`,
    )
    return 0
  } finally {
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true })
    }
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  try {
    process.exit(executarCli(process.argv.slice(2)))
  } catch (err) {
    console.error(`Erro: ${err instanceof Error ? err.message : String(err)}`)
    process.exit(1)
  }
}
