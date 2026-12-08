// Empacotador Apple reproduzível (macOS perfil desktop + iPhone consumindo o pacote leve da #653).
// NÃO reimplementa pipeline de otimização de assets nem tela de loading: consome dist/ (macOS) e
// o build/lista de arquivos da #653 (iOS) com fallback explícito quando a #653 ainda não está presente.
// Uso CLI:
//   node scripts/empacotar-apple.mjs [--build] [--pacote-leve <dir-ou-manifesto>] [--compilar] [--team <TEAM_ID>] [--evidencias <dir>]
//   node scripts/empacotar-apple.mjs --xcodeproj
import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync,
} from 'node:fs'
import { dirname, extname, isAbsolute, join, normalize, posix, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { world } from '../src/content/world.ts'
import { corposFigurantes, elenco } from '../src/content/elenco.ts'
import { CHAVES_DADOS_LOCAIS, PREFIXO_LIVRO_LOCAL } from '../src/ui/dados-locais.ts'
export { CHAVES_DADOS_LOCAIS }

export const ORIGEM_FALLBACK_653 = 'fallback-dist-perfil-leve-aguardando-653'
export const CANDIDATOS_PACOTE_LEVE_653 = [
  'dist-leve/manifest.json',
  'dist-leve/arquivos.json',
  'dist-leve',
  'dist/pacote-leve.json',
  'dist/leve',
]

const ARQUIVOS_IGNORADOS = new Set(['.DS_Store', 'Thumbs.db', 'apple-bundle-manifest.json'])
const GERADORES_XCODEPROJ = [
  'scripts/apple-projeto.mjs',
  'scripts/gerar-xcodeproj.mjs',
  'scripts/gerar-projeto-apple.mjs',
  'scripts/apple-xcodeproj.mjs',
]

const ROOT_PADRAO = fileURLToPath(new URL('..', import.meta.url))

function paraPosix(p) {
  return p.replace(/\\/g, '/')
}

/** Normaliza caminho relativo dentro do bundle e rejeita traversal (`..`) ou caminho absoluto. */
export function normalizarCaminhoRelativo(raw) {
  const limpo = paraPosix(String(raw ?? '').trim())
    .replace(/^\/jogo\//, '')
    .replace(/^\.\//, '')
  if (limpo.startsWith('/') || limpo.split('/').includes('..') || /^[A-Za-z]:/.test(limpo)) throw new Error('Caminho fora do bundle')
  const norm = posix.normalize(limpo)
  if (!norm || norm === '.' || norm === '..' || norm.startsWith('../') || norm.includes('/../') || isAbsolute(norm)) {
    throw new Error(`Caminho relativo inválido no bundle: ${JSON.stringify(raw)}`)
  }
  return norm
}

function normalizarNomeModelo(nome) {
  const limpo = paraPosix(String(nome ?? '').trim()).replace(/^\/+/, '').replace(/\.glb$/i, '')
  const idx = limpo.indexOf('modelos/')
  return idx >= 0 ? limpo.slice(idx + 'modelos/'.length) : limpo
}

function normalizarNomeTextura(nome) {
  return paraPosix(String(nome ?? '').trim()).replace(/^\/+/, '').replace(/^texturas\//, '')
}

export function sha256Buffer(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

export function sha256Arquivo(caminhoAbs) {
  return sha256Buffer(readFileSync(caminhoAbs))
}

/** Lista todos os arquivos sob `dir` como caminhos relativos POSIX ordenados. */
export function listarArquivosRecursivo(dir, base = dir) {
  if (!existsSync(dir)) return []
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (ARQUIVOS_IGNORADOS.has(entry.name)) continue
    const abs = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...listarArquivosRecursivo(abs, base))
    } else if (entry.isFile()) {
      out.push(paraPosix(relative(base, abs)))
    }
  }
  return out.sort()
}

/** Classifica cada arquivo do bundle nas categorias de auditoria e manifesto. */
export function categorizarArquivo(caminhoRel) {
  const rel = paraPosix(caminhoRel)
  const ext = extname(rel).toLowerCase()
  if (rel.startsWith('modelos/anim/') && ext === '.glb') return 'animacoes'
  if (rel.startsWith('modelos/interior/') && ext === '.glb') return 'interiores'
  if (rel.startsWith('modelos/') && ext === '.glb') return 'modelos'
  if (rel.startsWith('texturas/') && ['.jpg', '.jpeg', '.png', '.webp', '.ktx2'].includes(ext)) return 'texturas'
  if (['.woff2', '.woff', '.ttf', '.otf'].includes(ext)) return 'fontes'
  if (rel === 'voz/manifest.json' || (rel.startsWith('voz/') && ext === '.mp3')) return 'audioPreGravado'
  if (rel.startsWith('voz/manifest/')) return 'outros'
  if (rel === 'index.html' || rel.startsWith('assets/') || ['.js', '.mjs', '.css', '.json'].includes(ext)) return 'dadosJs'
  return 'outros'
}

/**
 * Coleta dinamicamente todos os arquivos obrigatórios referenciados pelo jogo
 * (`world.cities`, `elenco`, `corposFigurantes`, `interiores`, `ambiente`, `mosaicos`, `modelos/anim/*.glb`).
 */
export function coletarReferenciasObrigatorias({
  rootDir = ROOT_PADRAO,
  worldObj = world,
  elencoObj = elenco,
  corposObj = corposFigurantes,
  animDir = join(rootDir, 'public/modelos/anim'),
} = {}) {
  const cidades = Object.keys(worldObj.cities)
  const modelos = new Set(['hug_brezel', 'baker_basket'])
  const texturas = new Set(['chao_paralelepipedo.jpg', 'agua_normal1.jpg', 'agua_normal2.jpg'])

  for (const c of Object.values(worldObj.cities)) {
    const map = c.map
    for (const box of map.boxes ?? []) {
      if (box.modelo?.nome) modelos.add(normalizarNomeModelo(box.modelo.nome))
      for (const k of box.kit ?? []) modelos.add(normalizarNomeModelo(k))
    }
    for (const k of map.kitCasas ?? []) modelos.add(normalizarNomeModelo(k))
    for (const prop of map.props ?? []) {
      if (prop.modelo?.nome) modelos.add(normalizarNomeModelo(prop.modelo.nome))
    }
    for (const enf of map.enfeites ?? []) {
      if (enf.nome) modelos.add(normalizarNomeModelo(enf.nome))
    }
    for (const npc of c.content.npcs ?? []) {
      if (npc.modelo) modelos.add(normalizarNomeModelo(npc.modelo))
    }
    for (const interior of map.interiors ?? []) {
      for (const fix of interior.fixtures ?? []) {
        if (fix.modelo) modelos.add(normalizarNomeModelo(fix.modelo))
      }
      for (const npc of interior.npcs ?? []) {
        if (npc.modelo) modelos.add(normalizarNomeModelo(npc.modelo))
      }
    }
    for (const mos of map.mosaicos ?? []) {
      if (mos.tipo) texturas.add(`mosaico_${mos.tipo}.jpg`)
    }
    if (map.ambiente?.chao) {
      texturas.add(normalizarNomeTextura(map.ambiente.chao))
    }
  }

  for (const papel of Object.values(elencoObj)) {
    if (papel.modelo) modelos.add(normalizarNomeModelo(papel.modelo))
    for (const clipe of papel.clipes ?? []) modelos.add(normalizarNomeModelo(clipe))
  }
  for (const corpo of Object.values(corposObj)) {
    for (const mo of corpo.modelos ?? []) modelos.add(normalizarNomeModelo(mo))
    for (const clipe of corpo.clipes ?? []) modelos.add(normalizarNomeModelo(clipe))
  }

  if (animDir && existsSync(animDir)) {
    for (const f of readdirSync(animDir)) {
      if (f.endsWith('.glb')) modelos.add(`anim/${f.replace(/\.glb$/i, '')}`)
    }
  }

  const modelosOrdenados = [...modelos].sort()
  const texturasOrdenadas = [...texturas].sort()
  const arquivosObrigatorios = [
    ...modelosOrdenados.map(m => `modelos/${m}.glb`),
    ...texturasOrdenadas.map(t => `texturas/${t}`),
  ]

  return {
    cidades,
    modelos: modelosOrdenados,
    texturas: texturasOrdenadas,
    arquivosObrigatorios,
  }
}

function extrairEntradasManifesto653(json, manifestDir) {
  const baseRel = typeof json === 'object' && json && !Array.isArray(json)
    ? (json.baseDir ?? json.dir ?? json.raiz ?? json.root ?? '.')
    : '.'
  const baseDir = resolve(manifestDir, String(baseRel))
  const entradas = []

  const adicionar = (destinoRaw, origemRaw) => {
    const caminho = normalizarCaminhoRelativo(destinoRaw)
    const origemAbs = origemRaw
      ? (isAbsolute(String(origemRaw)) ? normalize(String(origemRaw)) : resolve(baseDir, String(origemRaw)))
      : resolve(baseDir, caminho)
    entradas.push({ caminho, origemAbs })
  }

  const listaBruta = Array.isArray(json)
    ? json
    : (json?.arquivos ?? json?.files ?? json?.entries ?? json?.assets ?? json?.lista ?? json?.overrides ?? json?.sobrescritas ?? null)

  if (Array.isArray(listaBruta)) {
    for (const item of listaBruta) {
      if (typeof item === 'string') {
        adicionar(item, item)
      } else if (item && typeof item === 'object') {
        const dest = item.caminho ?? item.path ?? item.file ?? item.destino ?? item.rel ?? item.target
        const orig = item.origem ?? item.source ?? item.src ?? item.arquivo ?? dest
        if (!dest) throw new Error(`Entrada inválida no manifesto da #653: ${JSON.stringify(item)}`)
        adicionar(dest, orig)
      }
    }
  } else if (listaBruta && typeof listaBruta === 'object') {
    for (const [dest, orig] of Object.entries(listaBruta)) {
      adicionar(dest, typeof orig === 'string' ? orig : dest)
    }
  } else {
    throw new Error('Manifesto JSON da #653 sem lista de arquivos reconhecida (esperado array ou campo arquivos/files/entries/assets/overrides).')
  }

  if (entradas.length === 0) throw new Error('Manifesto #653 vazio')
  if (new Set(entradas.map(e => e.caminho)).size !== entradas.length) throw new Error('Manifesto #653 com destinos duplicados')
  const ausentes = entradas.filter(e => !existsSync(e.origemAbs) || !statSync(e.origemAbs).isFile())
  if (ausentes.length > 0) {
    throw new Error(`Arquivos declarados no pacote leve #653 ausentes em disco: ${ausentes.map(a => `${a.caminho} (${a.origemAbs})`).join(', ')}`)
  }
  return { baseDir, entradas }
}

/**
 * Resolve o pacote leve da #653 para o perfil iPhone (`ios`), aceitando diretório de build completo
 * ou manifesto/lista JSON de arquivos (inclusive sobreposições parciais). Não otimiza nem recria assets.
 */
export function resolverPacoteLeve653({
  rootDir = ROOT_PADRAO,
  pacoteLeveArg = null,
  env = process.env,
} = {}) {
  const explicito = pacoteLeveArg || env?.PACOTE_LEVE_653 || null
  let alvo = null

  if (explicito) {
    const resolvido = isAbsolute(explicito) ? normalize(explicito) : resolve(rootDir, explicito)
    if (!existsSync(resolvido)) {
      throw new Error(`Pacote leve #653 informado não encontrado: ${explicito} (${resolvido})`)
    }
    alvo = resolvido
  } else {
    for (const cand of CANDIDATOS_PACOTE_LEVE_653) {
      const p = resolve(rootDir, cand)
      if (existsSync(p)) {
        alvo = p
        break
      }
    }
  }

  if (!alvo) {
    return {
      encontrado: false,
      modo: 'fallback',
      origemPacoteLeve: ORIGEM_FALLBACK_653,
      fonte: null,
      fonteRelativa: null,
      parcial: false,
      arquivos: [],
      metadados: null,
    }
  }

  const st = statSync(alvo)
  if (st.isFile()) {
    const json = JSON.parse(readFileSync(alvo, 'utf8'))
    const { baseDir, entradas } = extrairEntradasManifesto653(json, dirname(alvo))
    const temIndex = entradas.some(e => e.caminho === 'index.html')
    const relFonte = paraPosix(relative(rootDir, alvo))
    const idOrigem = (typeof json === 'object' && json && !Array.isArray(json) && typeof json.id === 'string' && json.id.trim())
      ? json.id.trim()
      : `pacote-leve-653:manifesto:${relFonte}`
    return {
      encontrado: true,
      modo: 'manifesto-json',
      origemPacoteLeve: idOrigem,
      fonte: alvo,
      fonteRelativa: relFonte,
      baseDir,
      parcial: !temIndex || Boolean(json?.parcial ?? json?.partial ?? json?.overrides ?? json?.sobrescritas),
      arquivos: entradas.sort((a, b) => a.caminho.localeCompare(b.caminho)),
      metadados: typeof json === 'object' && json && !Array.isArray(json)
        ? { versao: json.versao ?? json.version ?? null, perfil: json.perfil ?? json.profile ?? 'leve' }
        : null,
    }
  }

  if (st.isDirectory()) {
    // Se o diretório contém manifest.json ou arquivos.json no formato de lista, respeita a lista exata da #653.
    for (const nomeMan of ['manifest.json', 'arquivos.json', 'pacote-leve.json']) {
      const manPath = join(alvo, nomeMan)
      if (existsSync(manPath) && statSync(manPath).isFile()) {
        {
          const json = JSON.parse(readFileSync(manPath, 'utf8'))
          const { baseDir, entradas } = extrairEntradasManifesto653(json, alvo)
          const temIndex = entradas.some(e => e.caminho === 'index.html')
          const relFonte = paraPosix(relative(rootDir, manPath))
          return {
            encontrado: true,
            modo: 'manifesto-json',
            origemPacoteLeve: `pacote-leve-653:manifesto:${relFonte}`,
            fonte: manPath,
            fonteRelativa: relFonte,
            baseDir,
            parcial: !temIndex || Boolean(json?.parcial ?? json?.partial ?? json?.overrides ?? json?.sobrescritas),
            arquivos: entradas.sort((a, b) => a.caminho.localeCompare(b.caminho)),
            metadados: typeof json === 'object' && json && !Array.isArray(json)
              ? { versao: json.versao ?? json.version ?? null, perfil: json.perfil ?? json.profile ?? 'leve' }
              : null,
          }
        }
      }
    }

    const lista = listarArquivosRecursivo(alvo)
    if (!lista.length) throw new Error('Pacote leve #653 vazio')
    const entradas = lista.map(rel => ({ caminho: normalizarCaminhoRelativo(rel), origemAbs: join(alvo, rel) }))
    const temIndex = entradas.some(e => e.caminho === 'index.html')
    const relFonte = paraPosix(relative(rootDir, alvo))
    return {
      encontrado: true,
      modo: 'diretorio',
      origemPacoteLeve: `pacote-leve-653:dir:${relFonte || '.'}`,
      fonte: alvo,
      fonteRelativa: relFonte,
      baseDir: alvo,
      parcial: !temIndex,
      arquivos: entradas,
      metadados: null,
    }
  }

  throw new Error(`Caminho inválido para pacote leve #653: ${alvo}`)
}

function ehUrlExterna(raw) {
  const v = String(raw ?? '').trim()
  return /^(?:https?:|\/\/)/i.test(v)
}

function limparComentariosCss(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function extrairFamiliasFonte(texto) {
  const familias = new Set()
  for (const m of texto.matchAll(/font-family\s*:\s*([^;}{]+)/gi)) {
    const val = m[1].trim()
    if (val) familias.add(val)
  }
  for (const m of texto.matchAll(/\bfont\s*:\s*[^;}{]*?(?:system-ui|-apple-system|sans-serif|serif|monospace)[^;}{]*/gi)) {
    const val = m[0].replace(/^font\s*:\s*/i, '').trim()
    if (val) familias.add(val)
  }
  return [...familias]
}

function checarCssSemExternos(cssTexto, origemLabel, referenciasExternas, checarLocal) {
  const limpo = limparComentariosCss(cssTexto)
  for (const m of limpo.matchAll(/@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)['"]?\s*\)?/gi)) {
    if (ehUrlExterna(m[1])) {
      referenciasExternas.push({ origem: origemLabel, tipo: '@import', url: m[1] })
    } else checarLocal(m[1])
  }
  for (const m of limpo.matchAll(/@font-face\s*\{([^}]*)\}/gi)) {
    const bloco = m[1]
    for (const u of bloco.matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/gi)) {
      if (ehUrlExterna(u[1])) {
        referenciasExternas.push({ origem: origemLabel, tipo: '@font-face', url: u[1] })
      }
    }
  }
  for (const u of limpo.matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/gi)) {
    if (ehUrlExterna(u[1]) && !referenciasExternas.some(r => r.origem === origemLabel && r.url === u[1])) {
      referenciasExternas.push({ origem: origemLabel, tipo: 'css-url', url: u[1] })
    } else if (!ehUrlExterna(u[1])) checarLocal(u[1])
  }
}

/**
 * Audita se um bundle web é 100% autocontido e offline:
 * - todos os arquivos locais referenciados pelo jogo existem e têm bytes > 0;
 * - todos os scripts/links do index.html (e chunks CSS/JS do entrypoint) existem no bundle;
 * - voz/manifest.json é válido e todos os .mp3 pré-gravados existem no bundle;
 * - zero fontes remotas, CDNs ou URLs externas obrigatórias no HTML/CSS.
 */
export function auditarBundleOffline(bundleDir, opts = {}) {
  const referencias = opts.referencias ?? coletarReferenciasObrigatorias({ rootDir: opts.rootDir ?? ROOT_PADRAO })
  const exigirAudioPreGravado = opts.exigirAudioPreGravado ?? true
  const falhas = []
  const ausentes = []
  const referenciasExternas = []
  const familiasFonte = new Set()
  const verificarLocalCss = origem => raw => {
    if (!raw || /^(?:data:|#)/i.test(raw)) return
    const recurso = raw.split(/[?#]/)[0]
    if (!recurso) return
    const rel = normalizarCaminhoRelativo(recurso.startsWith('/jogo/') ? recurso : posix.join(posix.dirname(origem), recurso))
    const abs = join(bundleDir, rel)
    if (!existsSync(abs) || !statSync(abs).isFile() || statSync(abs).size === 0) {
      ausentes.push(rel)
      falhas.push(`Recurso CSS local ausente em ${origem}: ${rel}`)
    }
  }

  // 1. index.html e referências HTML / CSS inline / entrada Vite
  const indexPath = join(bundleDir, 'index.html')
  let html = ''
  if (!existsSync(indexPath) || statSync(indexPath).size === 0) {
    falhas.push('index.html ausente ou vazio no bundle')
    ausentes.push('index.html')
  } else {
    html = readFileSync(indexPath, 'utf8')
    const tagsScriptLink = html.match(/<(?:script|link)\b[^>]*>/gi) ?? []
    for (const tag of tagsScriptLink) {
      const isScript = /^<script\b/i.test(tag)
      const attrMatch = isScript ? tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i) : tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)
      if (!attrMatch) continue
      const url = attrMatch[1].trim()
      if (!url || url.startsWith('data:') || url.startsWith('#')) continue
      if (ehUrlExterna(url)) {
        referenciasExternas.push({ origem: 'index.html', tipo: isScript ? '<script>' : '<link>', url })
        continue
      }
      const rel = normalizarCaminhoRelativo(url.split('?')[0].split('#')[0])
      const abs = join(bundleDir, rel)
      if (!existsSync(abs) || statSync(abs).size === 0) {
        ausentes.push(rel)
        falhas.push(`Recurso referenciado em index.html ausente: ${rel}`)
      } else if (isScript && rel.endsWith('.js')) {
        // Verifica também os deps pré-mapeados pelo Vite no chunk de entrada (ex.: main-*.js, main-*.css).
        const js = readFileSync(abs, 'utf8')
        const mapDeps = js.match(/__vite__mapDeps[\s\S]*?\[([^\]]+)\]/)
        if (mapDeps) {
          for (const depM of mapDeps[1].matchAll(/["']([^"']+)["']/g)) {
            const depRel = normalizarCaminhoRelativo(depM[1])
            const depAbs = join(bundleDir, depRel)
            if (!existsSync(depAbs) || statSync(depAbs).size === 0) {
              ausentes.push(depRel)
              falhas.push(`Dependência do bundle de entrada ausente: ${depRel}`)
            }
          }
        }
      }
    }

    for (const styleMatch of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      checarCssSemExternos(styleMatch[1], 'index.html:<style>', referenciasExternas, verificarLocalCss('index.html'))
      for (const fam of extrairFamiliasFonte(styleMatch[1])) familiasFonte.add(fam)
    }
  }

  // 2. Todos os arquivos CSS no bundle
  const todosArquivos = listarArquivosRecursivo(bundleDir)
  for (const rel of todosArquivos) {
    if (rel.endsWith('.css')) {
      const css = readFileSync(join(bundleDir, rel), 'utf8')
      checarCssSemExternos(css, rel, referenciasExternas, verificarLocalCss(rel))
      for (const fam of extrairFamiliasFonte(css)) familiasFonte.add(fam)
    }
  }

  for (const extRef of referenciasExternas) {
    falhas.push(`Referência externa obrigatória proibida (${extRef.tipo}) em ${extRef.origem}: ${extRef.url}`)
  }

  // 3. Todos os modelos, animações, interiores e texturas obrigatórios
  let obrigatoriosVerificados = 0
  for (const rel of referencias.arquivosObrigatorios ?? []) {
    obrigatoriosVerificados++
    const abs = join(bundleDir, rel)
    if (!existsSync(abs) || statSync(abs).size === 0) {
      ausentes.push(rel)
      falhas.push(`Asset obrigatório ausente no bundle: ${rel}`)
    }
  }

  // 4. Manifesto de voz e arquivos .mp3 pré-gravados reais
  const vozManifestPath = join(bundleDir, 'voz/manifest.json')
  let clipesTotais = 0
  let clipesVozPreGravados = 0
  const arquivosVozVerificados = []
  if (!existsSync(vozManifestPath) || statSync(vozManifestPath).size === 0) {
    ausentes.push('voz/manifest.json')
    falhas.push('voz/manifest.json ausente ou vazio no bundle')
  } else {
    obrigatoriosVerificados++
    try {
      const man = JSON.parse(readFileSync(vozManifestPath, 'utf8'))
      if (!Array.isArray(man?.clips)) {
        falhas.push('voz/manifest.json inválido: campo clips ausente')
      } else {
        clipesTotais = man.clips.length
        const gravados = man.clips.filter(c => (c.bytes ?? 0) > 0 && Boolean(c.sha256))
        clipesVozPreGravados = gravados.length
        if (exigirAudioPreGravado && gravados.length === 0) {
          falhas.push('voz/manifest.json não contém nenhum clipe pré-gravado com bytes > 0 e sha256')
        }
        for (const clip of gravados) {
          const nomeArq = clip.file || `${clip.id}.mp3`
          const rel = normalizarCaminhoRelativo(`voz/${nomeArq}`)
          obrigatoriosVerificados++
          const abs = join(bundleDir, rel)
          if (!existsSync(abs) || statSync(abs).size === 0) {
            ausentes.push(rel)
            falhas.push(`Áudio pré-gravado declarado no manifesto ausente no bundle: ${rel}`)
          } else if (statSync(abs).size !== clip.bytes || sha256Arquivo(abs) !== clip.sha256) {
            falhas.push(`Áudio pré-gravado diverge dos bytes/sha256 do manifesto: ${rel}`)
          } else {
            arquivosVozVerificados.push(rel)
          }
        }
      }
    } catch (err) {
      falhas.push(`voz/manifest.json inválido: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  const fontesLocais = todosArquivos.filter(f => categorizarArquivo(f) === 'fontes')

  return {
    ok: falhas.length === 0,
    falhas,
    obrigatoriosVerificados,
    ausentes: [...new Set(ausentes)].sort(),
    referenciasExternas,
    clipesTotais,
    clipesVozPreGravados,
    arquivosVozVerificados: arquivosVozVerificados.sort(),
    fontes: {
      modo: fontesLocais.length > 0 ? 'locais-empacotadas-e-sistema' : 'sistema-apple-nativo',
      fontesLocais,
      fontesRemotas: referenciasExternas.filter(r => /font|@import|link/i.test(r.tipo)).length,
      familiasDeclaradas: [...familiasFonte].sort(),
    },
  }
}

/**
 * Inspeciona o produto real: arquivo Mach-O, plataforma inscrita no binário,
 * manifesto embutido igual ao atual, assinatura válida. Nunca certifica instalação
 * no aparelho (provisionamento/UDID/validade só são confirmados com instalação).
 */
export function inspecionarApp(appPath, plataforma, bundleDir, executar = spawnSync) {
  const vazio = { compilado: false, assinaturaVerificada: false, provisionamentoPresente: false }
  if (!appPath?.endsWith('.app') || !existsSync(appPath)) return vazio
  const mac = plataforma === 'macos'
  const plist = join(appPath, mac ? 'Contents/Info.plist' : 'Info.plist')
  const lerPlist = key => {
    const r = executar('plutil', ['-extract', key, 'raw', '-o', '-', plist], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    return r.status === 0 ? String(r.stdout).trim() : ''
  }
  if (!existsSync(plist)) return vazio
  const nome = lerPlist('CFBundleExecutable')
  if (!nome || !/^[\w.-]+$/.test(nome) || nome === '.' || nome === '..') return vazio
  const bin = join(appPath, mac ? 'Contents/MacOS' : '', nome)
  if (!existsSync(bin) || !statSync(bin).isFile()) return vazio
  const magic = readFileSync(bin).subarray(0, 4).toString('hex')
  if (!['feedface', 'feedfacf', 'cefaedfe', 'cffaedfe', 'cafebabe', 'cafebabf', 'bebafeca', 'bfbafeca'].includes(magic)) return vazio
  const r = executar('xcrun', ['vtool', '-show-build', bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  const platforms = [...String(r.stdout ?? '').matchAll(/\bplatform\s+(\w+)/g)].map(m => m[1])
  if (r.status !== 0 || platforms.length === 0 || !platforms.every(x => x === (mac ? 'MACOS' : 'IOS'))) return vazio
  const embutido = join(appPath, mac ? 'Contents/Resources' : '', 'WebBundle/apple-bundle-manifest.json')
  const esperado = join(bundleDir, 'apple-bundle-manifest.json')
  if (!existsSync(embutido) || !existsSync(esperado) || sha256Arquivo(embutido) !== sha256Arquivo(esperado)) return vazio
  const assinaturaVerificada = executar('codesign', ['--verify', '--deep', '--strict', appPath], { stdio: 'ignore' }).status === 0
  return { compilado: true, assinaturaVerificada, provisionamentoPresente: !mac && existsSync(join(appPath, 'embedded.mobileprovision')) }
}

/** Não confunde codesign com autorização de instalação em um dispositivo. */
export function classificarBuildIOS({
  platform = process.platform, temXcodebuild = false, sdk = null,
  assinada = false, artefatoPath = null, inspecao = null, instalado = false,
} = {}) {
  const base = { buildAssinadaInstalavel: false, buildAssinadaVerificada: false, simuladorOuSemAssinatura: false }
  if (platform !== 'darwin') return { ...base, tipoBuild: 'nenhuma', motivo: `${platform === 'linux' ? 'ambiente Linux' : 'ambiente ' + platform} sem macOS/Xcode/identidade Apple` }
  if (!temXcodebuild) return { ...base, tipoBuild: 'nenhuma', motivo: 'macOS sem Xcode/xcodebuild instalado' }
  if (sdk === 'iphonesimulator') return { ...base, tipoBuild: 'simulador', simuladorOuSemAssinatura: true, motivo: 'build de simulador não é instalável em iPhone físico' }
  if (artefatoPath && (!assinada || !inspecao?.assinaturaVerificada)) return { ...base, tipoBuild: 'nao-assinada', simuladorOuSemAssinatura: true, motivo: 'build/IPA sem assinatura verificada não é instalável em iPhone físico' }
  if (sdk === 'iphoneos' && artefatoPath?.endsWith('.app') && inspecao?.compilado && inspecao.assinaturaVerificada && inspecao.provisionamentoPresente) {
    return { ...base, buildAssinadaVerificada: true, buildAssinadaInstalavel: instalado, tipoBuild: instalado ? 'dispositivo-instalacao-confirmada' : 'dispositivo-assinada', motivo: instalado ? 'instalação confirmada por devicectl' : 'build iphoneos assinada; instalação no aparelho ainda não confirmada' }
  }
  return { ...base, tipoBuild: 'pronto-para-compilar-no-mac', motivo: 'execute ./apple/instalar-mac-iphone.sh para compilar e instalar com assinatura pessoal' }
}

function sondarXcodePadrao(platform) {
  if (platform !== 'darwin') {
    return { temXcodebuild: false, versaoXcode: null, identidadesCodesign: [] }
  }
  let temXcodebuild = false
  let versaoXcode = null
  try {
    const out = execFileSync('xcodebuild', ['-version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    temXcodebuild = true
    versaoXcode = out.split('\n')[0]?.trim() || null
  } catch {
    temXcodebuild = false
  }
  const identidadesCodesign = []
  try {
    const out = execFileSync('security', ['find-identity', '-v', '-p', 'codesigning'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    for (const line of out.split('\n')) {
      const m = line.match(/^\s*\d+\)\s+[0-9A-F]{40}\s+"([^"]+)"/i)
      if (m) identidadesCodesign.push(m[1])
    }
  } catch { /* sem keychain acessível */ }
  return { temXcodebuild, versaoXcode, identidadesCodesign }
}

function lerTeamDeXcconfig(rootDir) {
  const localCfg = join(rootDir, 'apple/Local.xcconfig')
  if (!existsSync(localCfg)) return null
  const txt = readFileSync(localCfg, 'utf8')
  const m = txt.match(/^\s*DEVELOPMENT_TEAM\s*=\s*([A-Z0-9]+)\s*$/m)
  return m ? m[1] : null
}

/**
 * Detecta honestamente o ambiente atual e classifica os artefatos realmente gerados por plataforma.
 */
export function detectarAmbienteApple({
  rootDir = ROOT_PADRAO,
  outDir = join(rootDir, 'dist-apple'),
  platform = process.platform,
  env = process.env,
  teamId = null,
  probes = null,
  iosBuildInfo = null,
  instalado = false,
} = {}) {
  const sonda = probes ?? sondarXcodePadrao(platform)
  const teamEfetivo = teamId || env?.DEVELOPMENT_TEAM || lerTeamDeXcconfig(rootDir) || null

  const macWebDir = join(outDir, 'macos/web')
  const iosWebDir = join(outDir, 'ios/web')
  const macAppPath = join(outDir, 'macos/JogoIdiomas.app')
  const xcodeprojPath = join(rootDir, 'apple/JogoIdiomas.xcodeproj')
  const xcodeprojPbx = join(xcodeprojPath, 'project.pbxproj')
  const scriptInstalador = join(rootDir, 'apple/instalar-mac-iphone.sh')
  const readmeApple = join(rootDir, 'apple/README.md')
  const syncMacDir = join(rootDir, 'apple/WebBundles/macos')
  const syncIosDir = join(rootDir, 'apple/WebBundles/ios')

  const macInspecao = platform === 'darwin' && sonda.temXcodebuild ? inspecionarApp(macAppPath, 'macos', macWebDir) : null
  const macAppGerado = Boolean(macInspecao?.compilado)
  const iosAppPath = iosBuildInfo?.artefatoPath ?? join(outDir, 'ios/JogoIdiomas.app')
  const iosInspecao = platform === 'darwin' && sonda.temXcodebuild ? inspecionarApp(iosAppPath, 'ios', iosWebDir) : null
  const iosClassif = classificarBuildIOS({
    platform,
    temXcodebuild: sonda.temXcodebuild,
    teamId: teamEfetivo,
    identidadesCodesign: sonda.identidadesCodesign,
    sdk: iosBuildInfo?.sdk ?? (iosInspecao?.compilado ? 'iphoneos' : null),
    assinada: Boolean(iosInspecao?.assinaturaVerificada),
    artefatoPath: iosInspecao?.compilado ? iosAppPath : null,
    inspecao: iosInspecao,
    instalado,
  })

  const candidatosGerados = [
    macWebDir,
    iosWebDir,
    syncMacDir,
    syncIosDir,
    xcodeprojPbx ? (existsSync(xcodeprojPbx) ? xcodeprojPath : null) : null,
    scriptInstalador,
    readmeApple,
    macAppGerado ? macAppPath : null,
    iosClassif.buildAssinadaVerificada ? iosAppPath : null,
  ].filter(Boolean)

  const artefatosGerados = []
  for (const abs of candidatosGerados) {
    if (existsSync(abs)) {
      artefatosGerados.push(paraPosix(relative(rootDir, abs)))
    }
  }

  const motivoGeral = platform !== 'darwin'
    ? (platform === 'linux' ? 'ambiente Linux sem macOS/Xcode/identidade Apple' : `ambiente ${platform} sem macOS/Xcode/identidade Apple`)
    : (!sonda.temXcodebuild
      ? 'macOS sem Xcode/xcodebuild instalado'
      : (!iosClassif.buildAssinadaInstalavel ? iosClassif.motivo : 'instalação iOS confirmada'))

  return {
    versao: 1,
    geradoEm: new Date().toISOString(),
    ambiente: {
      sistemaOperacional: platform,
      xcodeDisponivel: Boolean(sonda.temXcodebuild),
      versaoXcode: sonda.versaoXcode ?? null,
      identidadesCodesigning: sonda.identidadesCodesign?.length ?? 0,
      developmentTeamConfigurado: Boolean(teamEfetivo),
    },
    motivo: motivoGeral,
    projetoXcode: {
      caminho: 'apple/JogoIdiomas.xcodeproj',
      presente: existsSync(xcodeprojPbx),
    },
    passoUnicoLocal: './apple/instalar-mac-iphone.sh',
    macos: {
      perfil: 'desktop',
      bundleWebGerado: existsSync(join(macWebDir, 'index.html')),
      bundleWebCaminho: existsSync(join(macWebDir, 'index.html')) ? paraPosix(relative(rootDir, macWebDir)) : null,
      appGerado: macAppGerado,
      caminhoApp: macAppGerado ? paraPosix(relative(rootDir, macAppPath)) : null,
      instalavelNoMac: macAppGerado && Boolean(macInspecao?.assinaturaVerificada),
      motivo: macAppGerado
        ? 'JogoIdiomas.app compilado em macOS com Xcode'
        : (platform !== 'darwin' ? motivoGeral : 'execute ./apple/instalar-mac-iphone.sh no MacBook para compilar JogoIdiomas.app'),
    },
    ios: {
      perfil: 'leve',
      bundleWebGerado: existsSync(join(iosWebDir, 'index.html')),
      bundleWebCaminho: existsSync(join(iosWebDir, 'index.html')) ? paraPosix(relative(rootDir, iosWebDir)) : null,
      buildAssinadaInstalavel: iosClassif.buildAssinadaInstalavel,
      buildAssinadaVerificada: iosClassif.buildAssinadaVerificada,
      tipoBuild: iosClassif.tipoBuild,
      simuladorOuSemAssinatura: iosClassif.simuladorOuSemAssinatura,
      caminhoArtefato: iosClassif.buildAssinadaVerificada
        ? paraPosix(relative(rootDir, iosAppPath))
        : null,
      motivo: iosClassif.motivo,
    },
    artefatosGerados: [...new Set(artefatosGerados)].sort(),
    dadosLocais: {
      chaves: [...CHAVES_DADOS_LOCAIS],
      prefixoLivro: PREFIXO_LIVRO_LOCAL,
      arquivoNativo: 'dados-locais-v1.json',
      macosApplicationSupport: '~/Library/Containers/br.com.mnrs.idiomas.jogo.macos/Data/Library/Application Support/br.com.mnrs.idiomas.jogo.macos/dados-locais-v1.json',
      iosApplicationSupport: '<Container do app>/Library/Application Support/br.com.mnrs.idiomas.jogo.ios/dados-locais-v1.json',
    },
  }
}

function copiarArquivoLimpo(origem, destino) {
  mkdirSync(dirname(destino), { recursive: true })
  copyFileSync(origem, destino)
}

function sincronizarDiretorio(origem, destino) {
  rmSync(destino, { recursive: true, force: true })
  mkdirSync(destino, { recursive: true })
  for (const rel of listarArquivosRecursivo(origem)) {
    copiarArquivoLimpo(join(origem, rel), join(destino, rel))
  }
  const manifestSrc = join(origem, 'apple-bundle-manifest.json')
  if (existsSync(manifestSrc)) {
    copiarArquivoLimpo(manifestSrc, join(destino, 'apple-bundle-manifest.json'))
  }
}

function construirManifestoBundle({
  bundleDir,
  plataforma,
  perfil,
  origemPacoteLeve,
  origensPorArquivo,
  cidades,
  auditoria,
}) {
  const lista = listarArquivosRecursivo(bundleDir)
  const categorias = {
    cidades: { quantidade: cidades.length, ids: cidades },
    modelos: { arquivos: 0, bytes: 0 },
    animacoes: { arquivos: 0, bytes: 0 },
    interiores: { arquivos: 0, bytes: 0 },
    texturas: { arquivos: 0, bytes: 0 },
    fontes: { arquivos: 0, bytes: 0, modo: auditoria.fontes.modo, fontesRemotas: auditoria.fontes.fontesRemotas },
    dadosJs: { arquivos: 0, bytes: 0 },
    audioPreGravado: { arquivos: 0, bytes: 0, clipesPreGravados: auditoria.clipesVozPreGravados },
    outros: { arquivos: 0, bytes: 0 },
  }

  let totalBytes = 0
  const hashGeral = createHash('sha256')
  const arquivos = []

  for (const rel of lista) {
    const abs = join(bundleDir, rel)
    const buf = readFileSync(abs)
    const bytes = buf.byteLength
    const sha256 = sha256Buffer(buf)
    const categoria = categorizarArquivo(rel)
    const origem = origensPorArquivo.get(rel) ?? 'desconhecida'

    totalBytes += bytes
    hashGeral.update(`${rel}\0${bytes}\0${sha256}\n`)
    categorias[categoria].arquivos++
    categorias[categoria].bytes += bytes
    arquivos.push({ caminho: rel, categoria, origem, bytes, sha256 })
  }

  return {
    versao: 1,
    geradoEm: new Date().toISOString(),
    plataforma,
    perfil,
    origemPacoteLeve,
    cidades,
    fontes: auditoria.fontes,
    auditoria: {
      ok: auditoria.ok,
      obrigatoriosVerificados: auditoria.obrigatoriosVerificados,
      ausentes: auditoria.ausentes,
      referenciasExternas: auditoria.referenciasExternas,
      clipesTotais: auditoria.clipesTotais,
      clipesVozPreGravados: auditoria.clipesVozPreGravados,
      arquivosVozVerificados: auditoria.arquivosVozVerificados,
    },
    totais: {
      arquivos: arquivos.length,
      bytes: totalBytes,
      sha256: hashGeral.digest('hex'),
    },
    categorias,
    arquivos,
  }
}

/** Cria uma versão enxuta do manifesto (sem listar cada arquivo individual) para commitar como evidência. */
export function resumirManifestoBundle(manifesto) {
  const origensContagem = {}
  for (const a of manifesto.arquivos ?? []) {
    origensContagem[a.origem] = (origensContagem[a.origem] ?? 0) + 1
  }
  return {
    versao: manifesto.versao,
    geradoEm: manifesto.geradoEm,
    plataforma: manifesto.plataforma,
    perfil: manifesto.perfil,
    origemPacoteLeve: manifesto.origemPacoteLeve,
    ...(manifesto.pacoteLeve653 ? { pacoteLeve653: manifesto.pacoteLeve653 } : {}),
    cidades: manifesto.cidades,
    fontes: manifesto.fontes,
    auditoria: manifesto.auditoria,
    totais: manifesto.totais,
    categorias: manifesto.categorias,
    origensArquivos: origensContagem,
  }
}

/**
 * Monta os bundles offline de macOS (perfil desktop) e iPhone (consumindo #653 ou fallback explícito),
 * audita 100% dos assets e URLs externas, sincroniza `apple/WebBundles/` e grava o relatório de artefatos.
 */
export function empacotarApple({
  rootDir = ROOT_PADRAO,
  distDir = join(rootDir, 'dist'),
  outDir = join(rootDir, 'dist-apple'),
  webBundlesDir = join(rootDir, 'apple/WebBundles'),
  pacoteLeveArg = null,
  env = process.env,
  build = false,
  compilar = false,
  teamId = null,
  referencias = null,
  exigirAudioPreGravado = true,
  sincronizarWebBundles = true,
  evidenciasDir = null,
  platform = process.platform,
  probes = null,
} = {}) {
  // 1. Garante build web (dist/) quando solicitado ou ausente
  if (build || !existsSync(join(distDir, 'index.html'))) {
    const res = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], {
      cwd: rootDir,
      stdio: 'inherit',
    })
    if (res.status !== 0) {
      throw new Error(`npm run build falhou com código ${res.status}`)
    }
  }
  if (!existsSync(join(distDir, 'index.html'))) {
    throw new Error(`Build web ausente em ${distDir}: rode npm run build ou passe --build`)
  }

  const refs = referencias ?? coletarReferenciasObrigatorias({ rootDir })
  const arquivosDist = listarArquivosRecursivo(distDir)

  // 2. Perfil macOS (desktop): cópia fiel de dist/
  const macWebDir = join(outDir, 'macos/web')
  rmSync(macWebDir, { recursive: true, force: true })
  mkdirSync(macWebDir, { recursive: true })
  const origensMac = new Map()
  for (const rel of arquivosDist) {
    copiarArquivoLimpo(join(distDir, rel), join(macWebDir, rel))
    origensMac.set(rel, 'desktop-dist')
  }

  // 3. Perfil iPhone (leve): consome build/lista da #653 sem reimplementar otimização de assets
  const pacote653 = resolverPacoteLeve653({ rootDir, pacoteLeveArg, env })
  const iosWebDir = join(outDir, 'ios/web')
  rmSync(iosWebDir, { recursive: true, force: true })
  mkdirSync(iosWebDir, { recursive: true })
  const origensIos = new Map()

  if (pacote653.encontrado) {
    if (pacote653.parcial) {
      // Sobreposição parcial: base de dist/ + arquivos da lista #653 por cima.
      for (const rel of arquivosDist) {
        copiarArquivoLimpo(join(distDir, rel), join(iosWebDir, rel))
        origensIos.set(rel, 'dist-complemento')
      }
      for (const item of pacote653.arquivos) {
        copiarArquivoLimpo(item.origemAbs, join(iosWebDir, item.caminho))
        origensIos.set(item.caminho, 'pacote-leve-653')
      }
    } else {
      // Build completo da #653: usa exatamente os arquivos do pacote leve e só completa obrigatórios faltantes.
      for (const item of pacote653.arquivos) {
        copiarArquivoLimpo(item.origemAbs, join(iosWebDir, item.caminho))
        origensIos.set(item.caminho, 'pacote-leve-653')
      }
      for (const rel of [...refs.arquivosObrigatorios, 'voz/manifest.json']) {
        if (!existsSync(join(iosWebDir, rel)) && existsSync(join(distDir, rel))) {
          copiarArquivoLimpo(join(distDir, rel), join(iosWebDir, rel))
          origensIos.set(rel, 'dist-complemento')
        }
      }
      // Completa áudios pré-gravados referenciados por voz/manifest.json caso ausentes no pacote leve.
      const vozManPath = join(iosWebDir, 'voz/manifest.json')
      if (existsSync(vozManPath)) {
        try {
          const man = JSON.parse(readFileSync(vozManPath, 'utf8'))
          for (const clip of man?.clips ?? []) {
            if ((clip.bytes ?? 0) > 0 && clip.sha256) {
              const rel = normalizarCaminhoRelativo(`voz/${clip.file || `${clip.id}.mp3`}`)
              if (!existsSync(join(iosWebDir, rel)) && existsSync(join(distDir, rel))) {
                copiarArquivoLimpo(join(distDir, rel), join(iosWebDir, rel))
                origensIos.set(rel, 'dist-complemento')
              }
            }
          }
        } catch { /* auditoria acusará se o JSON estiver inválido */ }
      }
    }
  } else {
    // Fallback limpo e explícito sobre dist/ mantendo perfil: 'leve' no target iOS.
    for (const rel of arquivosDist) {
      copiarArquivoLimpo(join(distDir, rel), join(iosWebDir, rel))
      origensIos.set(rel, ORIGEM_FALLBACK_653)
    }
  }

  // 4. Auditoria offline obrigatória nos dois bundles antes de concluir
  const auditMac = auditarBundleOffline(macWebDir, { rootDir, referencias: refs, exigirAudioPreGravado })
  if (!auditMac.ok) {
    throw new Error(`Auditoria offline macOS falhou (${auditMac.falhas.length} erro(s)):\n - ${auditMac.falhas.join('\n - ')}`)
  }
  const auditIos = auditarBundleOffline(iosWebDir, { rootDir, referencias: refs, exigirAudioPreGravado })
  if (!auditIos.ok) {
    throw new Error(`Auditoria offline iOS falhou (${auditIos.falhas.length} erro(s)):\n - ${auditIos.falhas.join('\n - ')}`)
  }

  // 5. Grava apple-bundle-manifest.json em cada bundle
  const manifestoMac = construirManifestoBundle({
    bundleDir: macWebDir,
    plataforma: 'macos',
    perfil: 'desktop',
    origemPacoteLeve: 'desktop-dist',
    origensPorArquivo: origensMac,
    cidades: refs.cidades,
    auditoria: auditMac,
  })
  const manifestoIos = construirManifestoBundle({
    bundleDir: iosWebDir,
    plataforma: 'ios',
    perfil: 'leve',
    origemPacoteLeve: pacote653.origemPacoteLeve,
    origensPorArquivo: origensIos,
    cidades: refs.cidades,
    auditoria: auditIos,
  })
  manifestoIos.pacoteLeve653 = {
    consumido: pacote653.encontrado,
    modo: pacote653.modo,
    parcial: pacote653.parcial,
    fonte: pacote653.fonteRelativa,
  }
  writeFileSync(join(macWebDir, 'apple-bundle-manifest.json'), JSON.stringify(manifestoMac, null, 2) + '\n')
  writeFileSync(join(iosWebDir, 'apple-bundle-manifest.json'), JSON.stringify(manifestoIos, null, 2) + '\n')

  // 6. Sincroniza apple/WebBundles/{macos,ios}
  if (sincronizarWebBundles && webBundlesDir) {
    sincronizarDiretorio(macWebDir, join(webBundlesDir, 'macos'))
    sincronizarDiretorio(iosWebDir, join(webBundlesDir, 'ios'))
  }

  // 7. Compilação nativa opcional em macOS com Xcode (somente se --compilar)
  let iosBuildInfo = null
  if (compilar && platform === 'darwin') {
    const sonda = probes ?? sondarXcodePadrao(platform)
    const xcodeprojPath = join(rootDir, 'apple/JogoIdiomas.xcodeproj')
    if (sonda.temXcodebuild && existsSync(join(xcodeprojPath, 'project.pbxproj'))) {
      const derived = join(rootDir, 'apple/build/DerivedData')
      const macBuild = spawnSync('xcodebuild', [
        '-project', xcodeprojPath,
        '-scheme', 'JogoIdiomasMac',
        '-sdk', 'macosx',
        'CODE_SIGN_STYLE=Manual', 'DEVELOPMENT_TEAM=', 'CODE_SIGN_IDENTITY=-', 'CODE_SIGNING_REQUIRED=NO',
        '-configuration', 'Release',
        '-derivedDataPath', derived,
        'build',
      ], { cwd: rootDir, stdio: 'inherit' })
      if (macBuild.status !== 0) throw new Error('xcodebuild macOS falhou')
      {
        const builtApp = join(derived, 'Build/Products/Release/JogoIdiomasMac.app')
        if (existsSync(builtApp)) {
          const destinoApp = join(outDir, 'macos/JogoIdiomas.app')
          rmSync(destinoApp, { recursive: true, force: true })
          if (spawnSync('cp', ['-R', builtApp, destinoApp], { stdio: 'inherit' }).status !== 0) throw new Error('Cópia macOS falhou')
        } else throw new Error('Produto macOS não encontrado')
      }
      const teamEfetivo = teamId || env?.DEVELOPMENT_TEAM || lerTeamDeXcconfig(rootDir) || null
      if (teamEfetivo && sonda.identidadesCodesign.length > 0) {
        const iosBuild = spawnSync('xcodebuild', [
          '-project', xcodeprojPath,
          '-scheme', 'JogoIdiomasIOS',
          '-sdk', 'iphoneos',
          '-configuration', 'Release',
          '-derivedDataPath', derived,
          `DEVELOPMENT_TEAM=${teamEfetivo}`,
          'CODE_SIGN_STYLE=Automatic',
          '-allowProvisioningUpdates',
          'build',
        ], { cwd: rootDir, stdio: 'inherit' })
        const builtIosApp = join(derived, 'Build/Products/Release-iphoneos/JogoIdiomasIOS.app')
        if (iosBuild.status !== 0 || !existsSync(builtIosApp)) throw new Error('xcodebuild iphoneos falhou ou produto ausente')
        {
          const destinoIosApp = join(outDir, 'ios/JogoIdiomas.app')
          rmSync(destinoIosApp, { recursive: true, force: true })
          if (spawnSync('cp', ['-R', builtIosApp, destinoIosApp], { stdio: 'inherit' }).status !== 0) throw new Error('Cópia iOS falhou')
          const verifySign = spawnSync('codesign', ['--verify', '--deep', '--strict', destinoIosApp], { stdio: 'ignore' })
          iosBuildInfo = {
            sdk: 'iphoneos',
            assinada: verifySign.status === 0,
            artefatoPath: destinoIosApp,
          }
        }
      }
    }
  }

  // 8. Relatório honesto de artefatos por plataforma
  const relatorio = detectarAmbienteApple({
    rootDir,
    outDir,
    platform,
    env,
    teamId,
    probes,
    iosBuildInfo,
  })
  relatorio.bundles = {
    macos: resumirManifestoBundle(manifestoMac),
    ios: resumirManifestoBundle(manifestoIos),
  }
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'relatorio-artefatos.json'), JSON.stringify(relatorio, null, 2) + '\n')

  if (evidenciasDir) {
    mkdirSync(evidenciasDir, { recursive: true })
    writeFileSync(join(evidenciasDir, 'relatorio-artefatos.json'), JSON.stringify(relatorio, null, 2) + '\n')
    writeFileSync(join(evidenciasDir, 'bundle-macos-resumo.json'), JSON.stringify(resumirManifestoBundle(manifestoMac), null, 2) + '\n')
    writeFileSync(join(evidenciasDir, 'bundle-ios-resumo.json'), JSON.stringify(resumirManifestoBundle(manifestoIos), null, 2) + '\n')
  }

  return {
    macos: { dir: macWebDir, manifesto: manifestoMac },
    ios: { dir: iosWebDir, manifesto: manifestoIos, pacote653 },
    relatorio,
  }
}

/** Localiza e executa o gerador de projeto Xcode criado na parte t2 (#658), quando presente. */
function executarGeradorXcodeproj(rootDir, extraArgs) {
  for (const rel of GERADORES_XCODEPROJ) {
    const abs = resolve(rootDir, rel)
    if (existsSync(abs)) {
      const res = spawnSync(process.execPath, [abs, ...extraArgs], { cwd: rootDir, stdio: 'inherit' })
      process.exit(res.status ?? 1)
    }
  }
  const pbx = resolve(rootDir, 'apple/JogoIdiomas.xcodeproj/project.pbxproj')
  if (existsSync(pbx)) {
    console.log('Projeto Xcode já existe em apple/JogoIdiomas.xcodeproj (nenhum script gerador adicional encontrado).')
    process.exit(0)
  }
  console.error('Gerador do projeto Xcode (parte t2/#658) ainda não está presente neste branch. Aguarde o merge da parte t2 em mission/654.')
  process.exit(1)
}

function parseCliArgs(argv) {
  const opts = {
    xcodeproj: false,
    build: false,
    compilar: false,
    pacoteLeveArg: null,
    teamId: null,
    evidenciasDir: null,
    extra: [],
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--xcodeproj') opts.xcodeproj = true
    else if (a === '--build') opts.build = true
    else if (a === '--compilar') opts.compilar = true
    else if (a === '--pacote-leve') opts.pacoteLeveArg = argv[++i] ?? null
    else if (a === '--team') opts.teamId = argv[++i] ?? null
    else if (a === '--evidencias') opts.evidenciasDir = argv[++i] ?? null
    else opts.extra.push(a)
  }
  return opts
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const cli = parseCliArgs(process.argv.slice(2))
  if (cli.extra.includes('--relatorio-local')) {
    const outDir = join(ROOT_PADRAO, 'dist-apple')
    const relatorio = detectarAmbienteApple({ instalado: cli.extra.includes('--instalado-ios') })
    relatorio.bundles = Object.fromEntries(['macos', 'ios'].map(p => [p, resumirManifestoBundle(JSON.parse(readFileSync(join(outDir, p, 'web/apple-bundle-manifest.json'), 'utf8')))]))
    writeFileSync(join(outDir, 'relatorio-artefatos.json'), JSON.stringify(relatorio, null, 2) + '\n')
    console.log(JSON.stringify({ macos: relatorio.macos, ios: relatorio.ios }, null, 2))
  } else if (cli.xcodeproj) {
    executarGeradorXcodeproj(ROOT_PADRAO, cli.extra)
  } else {
    try {
      const res = empacotarApple({
        rootDir: ROOT_PADRAO,
        build: cli.build,
        compilar: cli.compilar,
        pacoteLeveArg: cli.pacoteLeveArg,
        teamId: cli.teamId,
        evidenciasDir: cli.evidenciasDir ? resolve(ROOT_PADRAO, cli.evidenciasDir) : null,
      })
      const mb = b => (b / (1024 * 1024)).toFixed(2)
      console.log(`macOS (desktop): ${res.macos.manifesto.totais.arquivos} arquivos · ${mb(res.macos.manifesto.totais.bytes)} MB · auditoria OK`)
      console.log(`iOS   (leve):    ${res.ios.manifesto.totais.arquivos} arquivos · ${mb(res.ios.manifesto.totais.bytes)} MB · origem=${res.ios.manifesto.origemPacoteLeve} · auditoria OK`)
      console.log(`Artefatos:       macOS .app=${res.relatorio.macos.appGerado} · iOS assinada instalável=${res.relatorio.ios.buildAssinadaInstalavel} (${res.relatorio.motivo})`)
    } catch (err) {
      console.error(`ERRO empacotar-apple: ${err instanceof Error ? err.message : String(err)}`)
      process.exit(1)
    }
  }
}
