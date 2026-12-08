// Auditoria e medição reproduzível de entrada mobile (#665 / missão #653).
// Serve <dist> em /jogo/ com cache HTTP real (max-age=3600) e executa em Playwright (sem capturas de tela — regra do Caio, 05/12/2026):
//  1. Abertura fria em iPhone 13 (?cidade=freiburg&nivel=A1&medir=1): cartão HTML, revelação, rede/bytes (onda inicial e total),
//     exclusivosDesktop=0, duplicações=0, texturas ≤ 1024 px e bonecos provisórios=0;
//  2. Tempo até andar (1º passo real) e percurso Início (-37.5, 4.5) → Bäckerei Hug (-6, 20.4) → Bächle / Fischbrunnen / Lena (27..30, 14..16.5),
//     coletando todos os deltas de requestAnimationFrame (p50, p95, máx, pausas >50 ms e >100 ms) e ondas;
//  3. Abertura repetida (quente) no mesmo contexto com cache HTTP aquecido;
//  4. Vozes online bloqueadas (**/voz/** abortado) comprovando entrada sem depender de áudio online;
//  5. Regressão desktop (1280×720) comprovando 0 pedidos a /mobile/ e arte de alta mantida.
//
// Uso:
//   node scripts/medir-entrada-mobile.mjs [--dist dist] [--modo atual|baseline] [--json saida.json] [--desktop] [--sem-desktop]

import { execFileSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import os from 'node:os'
import { dirname, extname, isAbsolute, join, normalize, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium, devices } from 'playwright'
import { inspecionarCabecalhoGlbArquivo, lerDimensoesArquivoImagem } from './assets-mobile.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const LIMITE_TEXTURA_MOBILE_PX = 1024

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
}

export const PERCURSO_FREIBURG = {
  inicio: { x: -37.5, z: 4.5 },
  frauHug: { x: -6, z: 20.4 },
  baechle: { x: 28.5, z: 16.5 },
  // Pontos caminháveis livres de prédios/barracas e fora do TALK_RADIUS (2,6 m) de Jonas (27,14) e Lena (30,14.1)
  trechoHug: [
    { x: -24, z: 11.5 },
    { x: -12, z: 16.5 },
    { x: -6, z: 19.0 },
  ],
  trechoBaechle: [
    { x: 4, z: 17.6 },
    { x: 13.5, z: 16.5 },
    { x: 22, z: 16.8 },
    { x: 28.5, z: 16.5 },
  ],
}

export const MODELOS_PERSONAGENS_INICIO_FREIBURG = ['heroi_ele', 'frau_hug', 'lena']

export function parseArgs(argv = process.argv.slice(2)) {
  const opts = {
    dist: 'dist',
    modo: 'atual',
    json: null,
    desktop: true,
    timeoutMs: 180_000,
    timeoutPercursoMs: 360_000,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--dist' && argv[i + 1]) { opts.dist = argv[++i]; continue }
    if (a.startsWith('--dist=')) { opts.dist = a.slice('--dist='.length); continue }
    if (a === '--modo' && argv[i + 1]) { opts.modo = argv[++i]; continue }
    if (a.startsWith('--modo=')) { opts.modo = a.slice('--modo='.length); continue }
    if (a === '--json' && argv[i + 1]) { opts.json = argv[++i]; continue }
    if (a.startsWith('--json=')) { opts.json = a.slice('--json='.length); continue }
    if (a === '--desktop') { opts.desktop = true; continue }
    if (a === '--sem-desktop') { opts.desktop = false; continue }
    if (a === '--timeout' && argv[i + 1]) { opts.timeoutMs = Number(argv[++i]) || opts.timeoutMs; continue }
    if (a === '--timeout-percurso' && argv[i + 1]) { opts.timeoutPercursoMs = Number(argv[++i]) || opts.timeoutPercursoMs; continue }
  }
  if (opts.modo !== 'atual' && opts.modo !== 'baseline') {
    throw new Error(`--modo inválido: "${opts.modo}" (use "atual" ou "baseline")`)
  }
  return opts
}

const arred1 = n => Math.round(n * 10) / 10
const arred2 = n => Math.round(n * 100) / 100

/** Percentil pelo posto mais próximo (mesmo critério de src/ui/medicao-mobile.ts). */
function percentil(ordenado, p) {
  if (!ordenado.length) return 0
  const idx = Math.min(ordenado.length - 1, Math.max(0, Math.ceil((p / 100) * ordenado.length) - 1))
  return ordenado[idx]
}

export function resumirQuadros(deltasMs) {
  const validos = deltasMs.filter(x => Number.isFinite(x) && x >= 0)
  if (!validos.length) {
    return {
      quadros: 0,
      duracaoMs: 0,
      fpsMedio: 0,
      p50Ms: 0,
      p95Ms: 0,
      maxQuadroMs: 0,
      pausas50ms: 0,
      pausas100ms: 0,
    }
  }
  const ord = [...validos].sort((a, b) => a - b)
  const soma = validos.reduce((s, x) => s + x, 0)
  return {
    quadros: validos.length,
    duracaoMs: Math.round(soma),
    fpsMedio: soma > 0 ? arred1((1000 * validos.length) / soma) : 0,
    p50Ms: arred1(percentil(ord, 50)),
    p95Ms: arred1(percentil(ord, 95)),
    maxQuadroMs: arred1(ord[ord.length - 1]),
    pausas50ms: validos.filter(x => x > 50).length,
    pausas100ms: validos.filter(x => x > 100).length,
  }
}

export function extrairCaminhoRelativo(url) {
  try {
    const u = new URL(url, 'http://127.0.0.1')
    const p = decodeURIComponent(u.pathname)
    if (p.startsWith('/jogo/')) return p.slice('/jogo/'.length) || 'index.html'
    return p.replace(/^\/+/, '') || 'index.html'
  } catch {
    return String(url).replace(/^https?:\/\/[^/]+/, '').replace(/^\/jogo\//, '').split(/[?#]/)[0]
  }
}

export function classificarCaminho(caminhoRel) {
  const p = String(caminhoRel || '').replace(/^\/+/, '')
  if (p.startsWith('mobile/modelos/')) return { categoria: 'mobile/modelos', lado: 'mobile', chaveAtivo: `modelos/${p.slice('mobile/modelos/'.length)}` }
  if (p.startsWith('mobile/texturas/')) return { categoria: 'mobile/texturas', lado: 'mobile', chaveAtivo: `texturas/${p.slice('mobile/texturas/'.length)}` }
  if (p.startsWith('modelos/')) return { categoria: 'modelos', lado: 'desktop', chaveAtivo: p }
  if (p.startsWith('texturas/')) return { categoria: 'texturas', lado: 'desktop', chaveAtivo: p }
  if (p.startsWith('voz/')) return { categoria: 'voz', lado: null, chaveAtivo: null }
  if (p.startsWith('assets/') || p === 'index.html' || /\.(js|mjs|css|html|wasm)$/i.test(p)) {
    return { categoria: 'codigo', lado: null, chaveAtivo: null }
  }
  return { categoria: 'outros', lado: null, chaveAtivo: null }
}

export const CATEGORIAS_REDE = ['mobile/modelos', 'mobile/texturas', 'modelos', 'texturas', 'voz', 'codigo', 'outros']

export function resumirRequisicoes(requisicoes) {
  const vazio = () => ({ requisicoes: 0, rede: 0, cache: 0, bytesTotal: 0, bytesRede: 0, bytesCache: 0 })
  const porCategoria = Object.fromEntries(CATEGORIAS_REDE.map(c => [c, vazio()]))
  const total = vazio()
  const ativos = vazio()
  const porCaminhoRede = new Map()
  const porCaminhoTotal = new Map()
  const variantesPorAtivo = new Map()
  const arquivosUnicos = new Set()

  for (const r of requisicoes) {
    const cat = r.categoria || classificarCaminho(r.caminho).categoria
    const info = classificarCaminho(r.caminho)
    const bytes = Number.isFinite(r.bytes) && r.bytes > 0 ? r.bytes : 0
    const ehCache = r.origem === 'cache'
    const bytesRede = ehCache ? 0 : bytes
    const bytesCache = ehCache ? bytes : 0

    const destinos = [total, porCategoria[cat] ?? porCategoria.outros]
    if (cat === 'mobile/modelos' || cat === 'mobile/texturas' || cat === 'modelos' || cat === 'texturas') {
      destinos.push(ativos)
    }
    for (const d of destinos) {
      d.requisicoes++
      if (ehCache) d.cache++
      else d.rede++
      d.bytesTotal += bytes
      d.bytesRede += bytesRede
      d.bytesCache += bytesCache
    }

    arquivosUnicos.add(r.caminho)
    porCaminhoTotal.set(r.caminho, (porCaminhoTotal.get(r.caminho) ?? 0) + 1)
    if (!ehCache) porCaminhoRede.set(r.caminho, (porCaminhoRede.get(r.caminho) ?? 0) + 1)

    if (info.chaveAtivo && info.lado) {
      if (!variantesPorAtivo.has(info.chaveAtivo)) variantesPorAtivo.set(info.chaveAtivo, new Set())
      variantesPorAtivo.get(info.chaveAtivo).add(info.lado)
    }
  }

  const duplicadosRede = [...porCaminhoRede.entries()].filter(([, n]) => n > 1).map(([c]) => c).sort()
  const duplicadosTotal = [...porCaminhoTotal.entries()].filter(([, n]) => n > 1).map(([c]) => c).sort()
  const duasVariantes = [...variantesPorAtivo.entries()].filter(([, s]) => s.size > 1).map(([c]) => c).sort()

  return {
    total,
    ativos,
    porCategoria,
    arquivosUnicos: arquivosUnicos.size,
    mbTotal: arred2(total.bytesTotal / (1024 * 1024)),
    mbRede: arred2(total.bytesRede / (1024 * 1024)),
    mbAtivosRede: arred2(ativos.bytesRede / (1024 * 1024)),
    duplicadosRede,
    duplicadosTotal,
    duasVariantes,
  }
}

export function inspecionarDimensaoAtivoNoDisco(distDir, caminhoRel) {
  const arq = join(distDir, caminhoRel)
  if (!existsSync(arq)) return { caminho: caminhoRel, existe: false, maxPx: 0, imagens: [] }
  const ext = extname(caminhoRel).toLowerCase()
  if (ext === '.glb') {
    const info = inspecionarCabecalhoGlbArquivo(arq)
    const imagens = info.imagens.map(im => ({
      indice: im.indice,
      mimeType: im.mimeType,
      largura: im.largura,
      altura: im.altura,
      maxPx: Math.max(im.largura || 0, im.altura || 0),
    }))
    return {
      caminho: caminhoRel,
      existe: true,
      maxPx: info.maxPx,
      imagens,
    }
  }
  if (['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
    const dim = lerDimensoesArquivoImagem(arq)
    const maxPx = Math.max(dim.largura || 0, dim.altura || 0)
    return {
      caminho: caminhoRel,
      existe: true,
      maxPx,
      imagens: [{ indice: 0, mimeType: ext.slice(1), largura: dim.largura, altura: dim.altura, maxPx }],
    }
  }
  return { caminho: caminhoRel, existe: true, maxPx: 0, imagens: [] }
}

export function analisarIntegridadeAtivos({ requisicoes, manifesto, distDir, limitePx = LIMITE_TEXTURA_MOBILE_PX }) {
  const exclusivosDesktopSet = new Set(manifesto?.particao?.exclusivosDesktop ?? [])
  const exclusivosMobileSet = new Set(manifesto?.particao?.exclusivosMobile ?? [])
  const ativosManifestoPorDesktop = new Map((manifesto?.ativos ?? []).map(a => [a.desktop, a]))

  const caminhosAtivos = [...new Set(
    requisicoes
      .filter(r => r.status >= 200 && r.status < 400)
      .map(r => r.caminho)
      .filter(c => /^(?:mobile\/)?(?:modelos|texturas)\//.test(c)),
  )].sort()

  const pedidosExclusivosDesktop = []
  const pedidosMobile = []
  const texturasAcimaLimiteDisco = []
  const modelosCarregados = []
  let economiaPotencialBytes = 0

  for (const c of caminhosAtivos) {
    if (c.startsWith('mobile/')) pedidosMobile.push(c)
    if (c.endsWith('.glb')) modelosCarregados.push(c)
    if (exclusivosDesktopSet.has(c)) {
      pedidosExclusivosDesktop.push(c)
      const entrada = ativosManifestoPorDesktop.get(c)
      if (entrada && entrada.bytesDesktop > entrada.bytesMobile) {
        economiaPotencialBytes += entrada.bytesDesktop - entrada.bytesMobile
      }
    }
    if (distDir) {
      try {
        const insp = inspecionarDimensaoAtivoNoDisco(distDir, c)
        if (insp.maxPx > limitePx) {
          texturasAcimaLimiteDisco.push({
            caminho: c,
            maxPx: insp.maxPx,
            imagensAcimaLimite: insp.imagens.filter(im => im.maxPx > limitePx).length,
          })
        }
      } catch (err) {
        texturasAcimaLimiteDisco.push({ caminho: c, maxPx: -1, erro: String(err) })
      }
    }
  }

  // No modo baseline (sem perfis-assets.json), GLBs/texturas em modelos/ com >1024 px contam como 2K desktop.
  const modelosDesktop2kNoDisco = texturasAcimaLimiteDisco.filter(t => t.caminho.startsWith('modelos/')).map(t => t.caminho)

  return {
    manifestoPresente: Boolean(manifesto),
    totalAtivosUnicos: caminhosAtivos.length,
    totalModelosUnicos: modelosCarregados.length,
    pedidosExclusivosDesktop,
    pedidosMobile,
    pedidosExclusivosMobilePresentes: caminhosAtivos.filter(c => exclusivosMobileSet.has(c)).length,
    texturasAcimaLimiteDisco,
    modelosDesktop2kNoDisco,
    economiaPotencialMbComVariantesMobile: arred2(economiaPotencialBytes / (1024 * 1024)),
  }
}

export function avaliarInvariantes({ modo, fria, repetida, vozesOffline, desktop, errosNaoTratados }) {
  const lista = []
  const add = (id, ok, detalhe, exigidoNoModo = true) => {
    lista.push({ id, ok: Boolean(ok), exigidoNoModo: Boolean(exigidoNoModo), detalhe })
  }

  const ehAtual = modo === 'atual'

  add(
    'aberturaFriaPronta',
    fria?.revelacao?.estado === 'pronto' && fria?.revelacao?.visivel === false,
    `estado=${fria?.revelacao?.estado ?? 'n/a'}, visivel=${fria?.revelacao?.visivel ?? 'n/a'}`,
    true,
  )

  add(
    'cartaoHtmlPresente',
    Boolean(fria?.cartaoHtml?.presenteNoHtml && fria?.cartaoHtml?.htmlCardMs != null),
    `presenteNoHtml=${Boolean(fria?.cartaoHtml?.presenteNoHtml)}, htmlCardMs=${fria?.cartaoHtml?.htmlCardMs ?? 'n/a'}`,
    ehAtual,
  )

  const nExcl = fria?.integridade?.pedidosExclusivosDesktop?.length ?? 0
  const n2kSemManifesto = !fria?.integridade?.manifestoPresente ? (fria?.integridade?.modelosDesktop2kNoDisco?.length ?? 0) : 0
  add(
    'zeroExclusivosDesktopNoMobile',
    fria?.integridade?.manifestoPresente ? nExcl === 0 : n2kSemManifesto === 0,
    fria?.integridade?.manifestoPresente
      ? `${nExcl} pedido(s) de exclusivosDesktop no mobile${nExcl ? ` (ex.: ${fria.integridade.pedidosExclusivosDesktop.slice(0, 5).join(', ')})` : ''}`
      : `sem perfis-assets.json; ${n2kSemManifesto} modelo(s) desktop >1024 px baixados`,
    ehAtual,
  )

  const nDupRede = fria?.redeTotal?.duplicadosRede?.length ?? 0
  const nDuasVar = fria?.redeTotal?.duasVariantes?.length ?? 0
  add(
    'zeroDuplicadosNoMobile',
    nDupRede === 0 && nDuasVar === 0,
    `duplicadosRede=${nDupRede}, duasVariantes=${nDuasVar}`,
    ehAtual,
  )

  const nTexDisco = fria?.integridade?.texturasAcimaLimiteDisco?.length ?? 0
  const nTexWebgl = fria?.webglTexturas?.uploadsImagemAcima1024?.length ?? 0
  add(
    'zeroTexturasAcima1024NoMobile',
    nTexDisco === 0 && nTexWebgl === 0,
    `ativosDisco>1024=${nTexDisco}, webglImagem>1024=${nTexWebgl}`,
    ehAtual,
  )

  const provisorios = fria?.bonecosProvisorios?.visiveis ?? 0
  const falhasPersonagem = fria?.bonecosProvisorios?.falhasModeloPersonagem?.length ?? 0
  const faltandoEssenciais = fria?.bonecosProvisorios?.personagensEssenciaisFaltando?.length ?? 0
  add(
    'zeroBonecosProvisorios',
    provisorios === 0 && falhasPersonagem === 0 && faltandoEssenciais === 0,
    `visiveis=${provisorios}, falhasModelo=${falhasPersonagem}, essenciaisFaltando=${faltandoEssenciais}`,
    ehAtual,
  )

  add(
    'percursoConcluido',
    Boolean(fria?.percurso?.concluido && fria?.percurso?.tempoAteAndar?.desdeNavegacaoMs != null),
    `concluido=${Boolean(fria?.percurso?.concluido)}, frauHug=${Boolean(fria?.percurso?.marcos?.['frau-hug'])}, baechle=${Boolean(fria?.percurso?.marcos?.baechle)}`,
    true,
  )

  add(
    'aberturaRepetidaPronta',
    repetida?.revelacao?.estado === 'pronto' && repetida?.revelacao?.visivel === false,
    `estado=${repetida?.revelacao?.estado ?? 'n/a'}, bytesRede=${repetida?.redeTotal?.total?.bytesRede ?? 'n/a'}`,
    true,
  )

  add(
    'vozesOfflineOk',
    vozesOffline?.revelacao?.estado === 'pronto' && vozesOffline?.revelacao?.visivel === false && (vozesOffline?.errosInesperados?.length ?? 0) === 0,
    `estado=${vozesOffline?.revelacao?.estado ?? 'n/a'}, abortadas=${vozesOffline?.requisicoesVozAbortadas ?? 0}, erros=${vozesOffline?.errosInesperados?.length ?? 0}`,
    true,
  )

  if (desktop) {
    const nMobileNoDesktop = desktop?.integridade?.pedidosMobile?.length ?? 0
    const nModelosDesktop = desktop?.redeTotal?.porCategoria?.modelos?.requisicoes ?? 0
    add(
      'desktopMantemArteAlta',
      desktop?.revelacao?.estado === 'pronto' && nMobileNoDesktop === 0 && nModelosDesktop > 0,
      `estado=${desktop?.revelacao?.estado ?? 'n/a'}, pedidosMobile=${nMobileNoDesktop}, modelosDesktop=${nModelosDesktop}`,
      ehAtual,
    )
  }

  const ondasHug = fria?.percurso?.marcos?.['frau-hug']?.ondas
  const ondasBaechle = fria?.percurso?.marcos?.baechle?.ondas
  const ondasInformadas = ondasHug ?? ondasBaechle ?? fria?.percurso?.ondasFinal ?? null
  if (ondasInformadas && typeof ondasInformadas === 'object') {
    const corredorEstado = ondasHug?.corredor ?? ondasBaechle?.corredor ?? ondasInformadas.corredor
    const corredorPronto = corredorEstado === true
      || corredorEstado === 'pronta'
      || corredorEstado === 'pronto'
      || corredorEstado === 'concluida'
      || (typeof corredorEstado === 'object' && corredorEstado !== null && (corredorEstado.pronta === true || corredorEstado.estado === 'pronta'))
    add(
      'ondaCorredorProntaAntesChegada',
      corredorPronto,
      `corredor=${JSON.stringify(corredorEstado)}`,
      ehAtual,
    )
  }

  add(
    'zeroErrosNaoTratados',
    (errosNaoTratados?.length ?? 0) === 0,
    `${errosNaoTratados?.length ?? 0} erro(s) de console/página não tratados`,
    true,
  )

  const falhasExigidas = lista.filter(i => i.exigidoNoModo && !i.ok)
  return {
    aprovado: falhasExigidas.length === 0,
    totalInvariantes: lista.length,
    totalExigidos: lista.filter(i => i.exigidoNoModo).length,
    falhasExigidas: falhasExigidas.map(i => `${i.id}: ${i.detalhe}`),
    detalhes: lista,
  }
}

function resolveExecutable() {
  try {
    const def = chromium.executablePath()
    if (def && existsSync(def)) return undefined
  } catch { /* fallback via PLAYWRIGHT_BROWSERS_PATH */ }
  const dir = process.env.PLAYWRIGHT_BROWSERS_PATH
  if (!dir || !existsSync(dir)) return undefined
  for (const name of readdirSync(dir).sort().reverse()) {
    const subs = name.startsWith('chromium_headless_shell-')
      ? ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell']
      : name.startsWith('chromium-')
        ? ['chrome-linux64/chrome', 'chrome-linux/chrome']
        : []
    for (const sub of subs) {
      const p = join(dir, name, sub)
      if (existsSync(p)) return p
    }
  }
  return undefined
}

function criarServidorDist(distDir) {
  const hitsPorCaminho = new Map()
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    if (url.pathname === '/favicon.ico') {
      res.writeHead(204)
      res.end()
      return
    }
    if (!url.pathname.startsWith('/jogo/')) {
      res.writeHead(404)
      res.end()
      return
    }
    const relBruto = decodeURIComponent(url.pathname.slice('/jogo/'.length)) || 'index.html'
    const rel = normalize(relBruto).replace(/^\/+/, '')
    if (rel.startsWith('..')) {
      res.writeHead(400)
      res.end()
      return
    }
    const file = join(distDir, rel)
    if (!existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404)
      res.end()
      return
    }
    const stat = statSync(file)
    hitsPorCaminho.set(rel, (hitsPorCaminho.get(rel) ?? 0) + 1)
    res.writeHead(200, {
      'content-type': MIME_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': String(stat.size),
      'cache-control': 'max-age=3600',
    })
    createReadStream(file).pipe(res)
  })

  return {
    server,
    zerarHits() { hitsPorCaminho.clear() },
    consumirHit(rel) {
      const n = hitsPorCaminho.get(rel) ?? 0
      if (n > 0) {
        hitsPorCaminho.set(rel, n - 1)
        return true
      }
      return false
    },
    iniciar() {
      return new Promise((ok, err) => {
        server.once('error', err)
        server.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${server.address().port}/jogo/`))
      })
    },
    fechar() {
      return new Promise(ok => server.close(() => ok()))
    },
  }
}

function scriptInicializacao() {
  // Executado antes de qualquer script da página (inclusive no baseline).
  try { performance.setResourceTimingBufferSize?.(2000) } catch { /* noop */ }

  const auditor = {
    cartao: {
      presenteNoHtml: false,
      conteudoNoDomContentLoaded: false,
      domContentLoadedMs: null,
      primeiraAparicaoMs: null,
      textoInicial: null,
    },
    webglTexturas: {
      totalUploads: 0,
      maxPxImagem: 0,
      maxPxCanvas: 0,
      uploadsImagemAcima1024: [],
      uploadsCanvasAcima1024: [],
    },
    raf: {
      ativo: false,
      ultimoTs: 0,
      deltas: [],
      marcos: {},
    },
  }
  window.__fbAuditoria = auditor

  const checarCartao = (emDcl = false) => {
    const el = document.getElementById('transicao')
    if (!el) return false
    const texto = (el.textContent || '').trim()
    const visivel = !el.hidden && texto.length > 0
    if (el.dataset?.pre === 'chegada' && texto.length > 0) auditor.cartao.presenteNoHtml = true
    if (emDcl && visivel) auditor.cartao.conteudoNoDomContentLoaded = true
    if (visivel && auditor.cartao.primeiraAparicaoMs == null) {
      auditor.cartao.primeiraAparicaoMs = Math.round(performance.now())
      auditor.cartao.textoInicial = texto.slice(0, 120)
    }
    return visivel
  }

  document.addEventListener('DOMContentLoaded', () => {
    auditor.cartao.domContentLoadedMs = Math.round(performance.now())
    checarCartao(true)
    if (auditor.cartao.primeiraAparicaoMs == null) {
      const obs = new MutationObserver(() => {
        if (checarCartao(false)) obs.disconnect()
      })
      obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true })
    }
  })

  // Instrumentação leve de texImage2D para detectar texturas > 1024 px enviadas à GPU
  const embrulharTexImage2D = Proto => {
    if (!Proto || !Proto.texImage2D || Proto.texImage2D.__fbWrap) return
    const orig = Proto.texImage2D
    const wrapped = function (...args) {
      try {
        auditor.webglTexturas.totalUploads++
        const ultimo = args[args.length - 1]
        let w = 0
        let h = 0
        let tipo = 'outro'
        if (ultimo && typeof ultimo === 'object') {
          if (typeof HTMLImageElement !== 'undefined' && ultimo instanceof HTMLImageElement) {
            w = ultimo.naturalWidth || ultimo.width || 0
            h = ultimo.naturalHeight || ultimo.height || 0
            tipo = 'imagem'
          } else if (typeof ImageBitmap !== 'undefined' && ultimo instanceof ImageBitmap) {
            w = ultimo.width || 0
            h = ultimo.height || 0
            tipo = 'imagem'
          } else if (typeof HTMLCanvasElement !== 'undefined' && ultimo instanceof HTMLCanvasElement) {
            w = ultimo.width || 0
            h = ultimo.height || 0
            tipo = 'canvas'
          } else if (typeof OffscreenCanvas !== 'undefined' && ultimo instanceof OffscreenCanvas) {
            w = ultimo.width || 0
            h = ultimo.height || 0
            tipo = 'canvas'
          }
        }
        const maxPx = Math.max(w, h)
        if (tipo === 'imagem') {
          if (maxPx > auditor.webglTexturas.maxPxImagem) auditor.webglTexturas.maxPxImagem = maxPx
          if (maxPx > 1024 && auditor.webglTexturas.uploadsImagemAcima1024.length < 64) {
            auditor.webglTexturas.uploadsImagemAcima1024.push({ w, h, maxPx })
          }
        } else if (tipo === 'canvas') {
          if (maxPx > auditor.webglTexturas.maxPxCanvas) auditor.webglTexturas.maxPxCanvas = maxPx
          if (maxPx > 1024 && auditor.webglTexturas.uploadsCanvasAcima1024.length < 32) {
            auditor.webglTexturas.uploadsCanvasAcima1024.push({ w, h, maxPx })
          }
        }
      } catch { /* nunca interfere no WebGL */ }
      return orig.apply(this, args)
    }
    wrapped.__fbWrap = true
    Proto.texImage2D = wrapped
  }
  if (typeof WebGLRenderingContext !== 'undefined') embrulharTexImage2D(WebGLRenderingContext.prototype)
  if (typeof WebGL2RenderingContext !== 'undefined') embrulharTexImage2D(WebGL2RenderingContext.prototype)

  const tick = ts => {
    if (auditor.raf.ativo) {
      if (auditor.raf.ultimoTs > 0) auditor.raf.deltas.push(ts - auditor.raf.ultimoTs)
      auditor.raf.ultimoTs = ts
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function rastrearRede(page, servidor, distDir) {
  const registros = []
  let faseAtual = 'antes-revelacao'
  let t0 = Date.now()
  const avisosModelo = []
  const errosPagina = []

  const onResponse = res => {
    const url = res.url()
    if (!url.startsWith('http://127.0.0.1:')) return
    if (!new URL(url).pathname.startsWith('/jogo/')) return
    const caminho = extrairCaminhoRelativo(url)
    const info = classificarCaminho(caminho)
    const veioDoServidor = servidor.consumirHit(normalize(caminho).replace(/^\/+/, ''))
    const headers = res.headers()
    let bytes = Number(headers['content-length'] || 0)
    if (!Number.isFinite(bytes) || bytes <= 0) {
      const arq = join(distDir, caminho)
      if (existsSync(arq) && !statSync(arq).isDirectory()) bytes = statSync(arq).size
    }
    registros.push({
      url,
      caminho,
      categoria: info.categoria,
      status: res.status(),
      bytes,
      origem: veioDoServidor ? 'rede' : 'cache',
      tsMs: Date.now() - t0,
      fase: faseAtual,
    })
  }
  const onPageError = err => errosPagina.push(`pageerror: ${err.message}`)
  const onConsole = msg => {
    const txt = msg.text()
    if (msg.type() === 'error') errosPagina.push(`console: ${txt}`)
    else if (msg.type() === 'warning' && /^modelo\b/.test(txt)) avisosModelo.push(txt)
  }

  page.on('response', onResponse)
  page.on('pageerror', onPageError)
  page.on('console', onConsole)

  return {
    reset(novoT0 = Date.now()) {
      registros.length = 0
      avisosModelo.length = 0
      errosPagina.length = 0
      faseAtual = 'antes-revelacao'
      t0 = novoT0
      servidor.zerarHits()
    },
    marcarPosRevelacao() { faseAtual = 'pos-revelacao' },
    antesRevelacao() { return registros.filter(r => r.fase === 'antes-revelacao') },
    todos() { return [...registros] },
    avisosModelo() { return [...avisosModelo] },
    erros() { return [...errosPagina] },
    desligar() {
      page.off('response', onResponse)
      page.off('pageerror', onPageError)
      page.off('console', onConsole)
    },
  }
}

async function esperarRevelacao(page, timeoutMs) {
  await page.waitForFunction(() => {
    const s = window.__fb?.transitionState?.()
    return Boolean(s && (s.estado === 'pronto' || s.estado === 'erro'))
  }, null, { timeout: timeoutMs, polling: 50 })
  return page.evaluate(() => {
    const s = window.__fb?.transitionState?.() ?? null
    const m = s?.medicoes?.at(-1) ?? null
    const mem = window.__fb?.memory?.() ?? null
    const boot = window.__fbBoot ?? null
    const fcp = performance.getEntriesByName?.('first-contentful-paint')?.[0]?.startTime ?? null
    const nav = performance.getEntriesByType?.('navigation')?.[0]
    const cartao = window.__fbAuditoria?.cartao ?? null
    return {
      estado: s?.estado ?? null,
      cidade: s?.cidade ?? null,
      visivel: s?.visivel ?? null,
      prontaMs: m?.prontaMs != null ? Math.round(m.prontaMs) : null,
      interacaoMs: m?.interacaoMs != null ? Math.round(m.interacaoMs) : null,
      transicaoSoDepoisDoQuadro: Boolean(m && m.ok && m.prontaMs >= 0 && m.interacaoMs >= m.prontaMs && !s?.visivel),
      memoria: mem,
      cartaoHtml: {
        presenteNoHtml: Boolean(cartao?.presenteNoHtml),
        conteudoNoDomContentLoaded: Boolean(cartao?.conteudoNoDomContentLoaded),
        domContentLoadedMs: cartao?.domContentLoadedMs ?? null,
        primeiraAparicaoMs: cartao?.primeiraAparicaoMs ?? null,
        htmlCardMs: boot?.htmlCardMs != null ? Math.round(boot.htmlCardMs) : null,
        entryMs: boot?.entryMs != null ? Math.round(boot.entryMs) : null,
        motorMs: boot?.motorMs != null ? Math.round(boot.motorMs) : null,
        fcpMs: fcp != null ? Math.round(fcp) : null,
      },
      navegacao: {
        tipo: nav?.type ?? null,
        documentoDoCache: nav ? nav.transferSize === 0 && nav.encodedBodySize > 0 : null,
      },
      perf: typeof window.__fb?.perf === 'function' ? window.__fb.perf() : null,
    }
  })
}

async function fecharOverlaysIniciais(page) {
  const precisaEsc = await page.evaluate(() => {
    const btn = document.querySelector('#missao:not([hidden]) [data-missao-action="close"], #missao:not([hidden]) button.fechar')
    if (btn instanceof HTMLElement) btn.click()
    const sels = ['#missao', '#inicio', '#ficha', '#guia', '#dialogo', '#conversaLivre']
    return sels.some(sel => {
      const el = document.querySelector(sel)
      return Boolean(el && !el.hidden)
    })
  })
  if (precisaEsc) await page.keyboard.press('Escape')
}

async function medirPrimeiroPasso(page, tRevelacaoPerfMs, timeoutMs = 45_000) {
  const antes = await page.evaluate(() => {
    const btn = document.querySelector('#missao:not([hidden]) [data-missao-action="close"], #missao:not([hidden]) button.fechar')
    if (btn instanceof HTMLElement) btn.click()
    const sels = ['#missao', '#inicio', '#ficha', '#guia', '#dialogo', '#conversaLivre']
    const aberto = sels.some(sel => {
      const el = document.querySelector(sel)
      return Boolean(el && !el.hidden)
    })
    const p = window.__fb?.game?.()?.state?.player
    return {
      aberto,
      pos: p ? { x: p.x, z: p.z } : null,
      tComandoMs: performance.now(),
    }
  })
  if (antes.aberto) await page.keyboard.press('Escape')
  if (!antes.pos) {
    return {
      ok: false,
      desdeNavegacaoMs: null,
      aposRevelacaoMs: null,
      aposComandoMs: null,
      deslocamentoM: 0,
      perfTempoAteAndarMs: null,
    }
  }

  await page.keyboard.down('KeyD')
  let resultado = null
  try {
    await page.waitForFunction(
      ({ x0, z0 }) => {
        const p = window.__fb?.game?.()?.state?.player
        if (!p) return false
        return Math.hypot(p.x - x0, p.z - z0) >= 0.04
      },
      { x0: antes.pos.x, z0: antes.pos.z },
      { timeout: timeoutMs, polling: 'raf' },
    )
    resultado = await page.evaluate(({ x0, z0, tCmd, tRev }) => {
      const now = performance.now()
      const p = window.__fb?.game?.()?.state?.player
      const perf = typeof window.__fb?.perf === 'function' ? window.__fb.perf() : null
      return {
        ok: true,
        desdeNavegacaoMs: Math.round(now),
        aposRevelacaoMs: tRev != null ? Math.round(Math.max(0, now - tRev)) : null,
        aposComandoMs: Math.round(Math.max(0, now - tCmd)),
        deslocamentoM: p ? Math.round(Math.hypot(p.x - x0, p.z - z0) * 100) / 100 : 0,
        posAposPasso: p ? { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 } : null,
        perfTempoAteAndarMs: perf?.marcas?.tempoAteAndarMs ?? null,
      }
    }, { x0: antes.pos.x, z0: antes.pos.z, tCmd: antes.tComandoMs, tRev: tRevelacaoPerfMs })
  } finally {
    await page.keyboard.up('KeyD')
  }
  return resultado
}

function extrairOndas(perf) {
  if (!perf || typeof perf !== 'object') return null
  return perf.ondas ?? perf.extras?.ondas ?? perf.extras?.waves ?? perf.waves ?? null
}

export function extrairProvisoriosDePerf(perf) {
  if (!perf || typeof perf !== 'object') return null
  const cand = [
    perf.bonecosProvisorios,
    perf.provisoriosVisiveis,
    perf.ondas?.provisoriosVisiveis, // campo real de window.__fb.perf() (scene.ts → estadoOndas(), #689)
    perf.extras?.bonecosProvisorios,
    perf.extras?.provisoriosVisiveis,
    perf.extras?.bonecosProvisoriosVisiveis,
  ].find(v => typeof v === 'number')
  return typeof cand === 'number' ? cand : null
}

async function percorrerCaminhoFreiburg(page, timeoutPercursoMs, logProgresso = () => {}) {
  // Mantém Shift pressionado (corrida real do herói em src/ui/acoes-heroi.ts) para atravessar os ~68 m
  // do percurso no loop real de renderização sem exceder vários minutos em WebGL por software (SwiftShader).
  await page.keyboard.down('Shift')

  await page.evaluate(() => {
    const r = window.__fbAuditoria.raf
    r.deltas.length = 0
    r.marcos = {}
    r.ultimoTs = 0
    r.ativo = true
  })

  const etapas = [
    { id: 'frau-hug', pontos: PERCURSO_FREIBURG.trechoHug, raioChegada: 1.5 },
    { id: 'baechle', pontos: PERCURSO_FREIBURG.trechoBaechle, raioChegada: 1.5 },
  ]

  const inicioMs = Date.now()
  const marcos = {}
  let concluido = true

  try {
    for (const etapa of etapas) {
      const alvoFinal = etapa.pontos[etapa.pontos.length - 1]
      await page.evaluate(pts => {
        const g = window.__fb?.game?.()
        if (!g) return
        g.state.target = { x: pts[0].x, z: pts[0].z }
        g.state.route = pts.slice(1).map(p => ({ x: p.x, z: p.z }))
      }, etapa.pontos)

      let ultimoProgressoTs = Date.now()
      let melhorDist = Infinity
      let ultimoLogTs = 0

      while (true) {
        if (Date.now() - inicioMs > timeoutPercursoMs) {
          concluido = false
          break
        }
        const estado = await page.evaluate(({ alvo, raio }) => {
          const g = window.__fb?.game?.()
          if (!g) return { pronto: false, dialogo: false, dist: Infinity, pos: null, temDestino: false }
          const p = g.state.player
          const d = Math.hypot(p.x - alvo.x, p.z - alvo.z)
          const dialogo = g.state.phase === 'dialogo'
          const conversaAberta = Boolean(document.querySelector('#conversaLivre:not([hidden])'))
          const overlay = Boolean(document.querySelector('#missao:not([hidden]), #guia:not([hidden]), #encomenda:not([hidden]), #descoberta:not([hidden])'))
          return {
            pronto: d <= raio,
            dialogo: dialogo || conversaAberta || overlay,
            dist: d,
            pos: { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 },
            temDestino: Boolean(g.state.target),
            quadrosColetados: window.__fbAuditoria.raf.deltas.length,
            nowMs: Math.round(performance.now()),
            perf: typeof window.__fb?.perf === 'function' ? window.__fb.perf() : null,
          }
        }, { alvo: alvoFinal, raio: etapa.raioChegada })

        if (Date.now() - ultimoLogTs > 10_000) {
          ultimoLogTs = Date.now()
          logProgresso(`  percurso→${etapa.id}: pos=(${estado.pos?.x},${estado.pos?.z}) dist=${estado.dist.toFixed(1)}m quadros=${estado.quadrosColetados}`)
        }

        if (estado.pronto) {
          marcos[etapa.id] = {
            ms: estado.nowMs,
            quadroIdx: estado.quadrosColetados,
            pos: estado.pos,
            ondas: extrairOndas(estado.perf),
            bonecosProvisoriosPerf: extrairProvisoriosDePerf(estado.perf),
          }
          logProgresso(`  marco ${etapa.id} atingido em ${((Date.now() - inicioMs) / 1000).toFixed(1)}s (pos=${estado.pos?.x},${estado.pos?.z}, quadros=${estado.quadrosColetados})`)
          break
        }

        if (estado.dialogo) {
          await page.keyboard.press('Escape')
          await page.keyboard.down('Shift')
          await page.waitForTimeout(100)
          await page.evaluate(alvo => {
            const g = window.__fb?.game?.()
            if (g && g.state.phase === 'explorar') {
              g.state.target = { x: alvo.x, z: alvo.z }
              g.state.route = []
            }
          }, alvoFinal)
        } else if (!estado.temDestino) {
          await page.evaluate(alvo => {
            const g = window.__fb?.game?.()
            if (g && g.state.phase === 'explorar') {
              g.state.target = { x: alvo.x, z: alvo.z }
              g.state.route = []
            }
          }, alvoFinal)
        }

        if (estado.dist < melhorDist - 0.15) {
          melhorDist = estado.dist
          ultimoProgressoTs = Date.now()
        } else if (Date.now() - ultimoProgressoTs > 25_000) {
          concluido = false
          marcos[etapa.id] = {
            ms: estado.nowMs,
            quadroIdx: estado.quadrosColetados,
            pos: estado.pos,
            incompleto: true,
            distRestanteM: arred2(estado.dist),
            ondas: extrairOndas(estado.perf),
          }
          break
        }

        await page.waitForTimeout(200)
      }

      if (!concluido) break
    }
  } finally {
    await page.keyboard.up('Shift')
  }

  const dadosRaf = await page.evaluate(() => {
    const r = window.__fbAuditoria.raf
    r.ativo = false
    const p = window.__fb?.game?.()?.state?.player
    const perf = typeof window.__fb?.perf === 'function' ? window.__fb.perf() : null
    return {
      deltas: [...r.deltas],
      posFinal: p ? { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 } : null,
      perf,
      memoria: window.__fb?.memory?.() ?? null,
    }
  })

  const idxHug = marcos['frau-hug']?.quadroIdx ?? dadosRaf.deltas.length
  const resumoGeral = resumirQuadros(dadosRaf.deltas)
  const resumoTrechos = {
    'inicio→frau-hug': resumirQuadros(dadosRaf.deltas.slice(0, idxHug)),
    'frau-hug→baechle': resumirQuadros(dadosRaf.deltas.slice(idxHug)),
  }

  return {
    concluido,
    paredeMs: Date.now() - inicioMs,
    posFinal: dadosRaf.posFinal,
    marcos,
    quadros: resumoGeral,
    trechos: resumoTrechos,
    ondasFinal: extrairOndas(dadosRaf.perf),
    perfFinal: dadosRaf.perf,
    memoriaFinal: dadosRaf.memoria,
  }
}

async function medirPausasIniciaisQuente(page, duracaoMs = 4000) {
  await page.evaluate(() => {
    const r = window.__fbAuditoria.raf
    r.deltas.length = 0
    r.ultimoTs = 0
    r.ativo = true
    const g = window.__fb?.game?.()
    if (g && g.state.phase === 'explorar') {
      g.state.target = { x: -24, z: 11.5 }
      g.state.route = []
    }
  })
  await page.waitForTimeout(duracaoMs)
  const deltas = await page.evaluate(() => {
    const r = window.__fbAuditoria.raf
    r.ativo = false
    return [...r.deltas]
  })
  return resumirQuadros(deltas)
}

function coletarBonecosProvisorios(requisicoes, avisosModelo, perfRevelacao, perfPercurso) {
  const perfCount = extrairProvisoriosDePerf(perfPercurso) ?? extrairProvisoriosDePerf(perfRevelacao)
  const modelosOk = new Set(
    requisicoes
      .filter(r => r.status >= 200 && r.status < 400 && r.caminho.endsWith('.glb'))
      .map(r => r.caminho.replace(/^mobile\//, '').replace(/^modelos\//, '').replace(/\.glb$/, '')),
  )
  const personagensEssenciaisFaltando = MODELOS_PERSONAGENS_INICIO_FREIBURG.filter(m => !modelosOk.has(m))
  const falhasModeloPersonagem = avisosModelo.filter(w =>
    MODELOS_PERSONAGENS_INICIO_FREIBURG.some(m => w.includes(m)) || /frau_hug|lena|heroi|jonas|joris|mia|yilmaz|meier/.test(w),
  )
  return {
    visiveis: perfCount ?? 0,
    fonteContagem: perfCount != null ? 'window.__fb.perf()' : 'rede+avisos (perf() indisponível ou sem campo)',
    personagensEssenciaisVerificados: MODELOS_PERSONAGENS_INICIO_FREIBURG,
    personagensEssenciaisFaltando,
    falhasModeloPersonagem,
  }
}

async function detectarGpuWebgl(page) {
  return page.evaluate(() => {
    try {
      const c = document.createElement('canvas')
      const gl = c.getContext('webgl2') || c.getContext('webgl')
      if (!gl) return 'sem webgl'
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      return String(renderer || 'desconhecida')
    } catch {
      return 'erro ao detectar webgl'
    }
  })
}

function obterGitSha(dir) {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim()
  } catch {
    return null
  }
}

export async function executarAuditoria(opcoes = {}) {
  const opts = { ...parseArgs([]), ...opcoes }
  const distDir = isAbsolute(opts.dist) ? opts.dist : resolve(ROOT, opts.dist)
  if (!existsSync(join(distDir, 'index.html'))) {
    throw new Error(`Build não encontrada em ${distDir} (rode npm run build antes)`)
  }

  const manifestoPath = join(distDir, 'perfis-assets.json')
  const manifesto = existsSync(manifestoPath) ? JSON.parse(readFileSync(manifestoPath, 'utf8')) : null

  const servidor = criarServidorDist(distDir)
  const baseUrl = await servidor.iniciar()
  const executablePath = resolveExecutable()
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    args: ['--enable-precise-memory-info'],
  })

  const errosGlobais = []
  let gpuWebgl = 'desconhecida'

  const relatorio = {
    versao: 1,
    issue: '#653',
    executadoEm: new Date().toISOString(),
    modo: opts.modo,
    distDir,
    gitSha: obterGitSha(dirname(distDir)) ?? obterGitSha(ROOT),
    manifestoPresente: Boolean(manifesto),
    ambiente: {
      tipo: 'emulacao-headless',
      dispositivoEmulado: 'iPhone 13 (Playwright)',
      gpuWebgl: 'desconhecida',
      os: `${os.type()} ${os.release()} (${os.arch()})`,
      cpuCount: os.cpus().length,
      nodeVersion: process.version,
      aviso: 'Emulação em Chromium headless (WebGL por software quando SwiftShader) — não substitui medição em iPhone físico.',
    },
    mobileFria: null,
    mobileRepetida: null,
    vozesOffline: null,
    desktop: null,
    errosNaoTratados: [],
    invariantes: null,
  }

  const log = msg => console.error(`[medir-entrada-mobile] ${msg}`)

  try {
    // ── 1 & 2 & 3: iPhone 13 — Abertura fria + percurso + Abertura repetida no mesmo contexto (cache HTTP real) ──
    log(`[1/5] Abertura fria mobile (${opts.modo}) em ${distDir}...`)
    const ctxMobile = await browser.newContext({ ...devices['iPhone 13'] })
    await ctxMobile.addInitScript(scriptInicializacao)
    const pageMobile = await ctxMobile.newPage()
    const redeMobile = rastrearRede(pageMobile, servidor, distDir)

    const urlMobile = `${baseUrl}?cidade=freiburg&nivel=A1&medir=1`
    const t0Fria = Date.now()
    redeMobile.reset(t0Fria)
    await pageMobile.goto(urlMobile, { waitUntil: 'domcontentloaded' })
    gpuWebgl = await detectarGpuWebgl(pageMobile)
    relatorio.ambiente.gpuWebgl = gpuWebgl

    const revFria = await esperarRevelacao(pageMobile, opts.timeoutMs)
    const paredeFriaMs = Date.now() - t0Fria
    const tRevPerfFria = await pageMobile.evaluate(() => performance.now())
    redeMobile.marcarPosRevelacao()
    log(`[1/5] Revelada em ${paredeFriaMs} ms (estado=${revFria.estado}, gpu=${gpuWebgl})`)

    const reqsOndaInicialFria = redeMobile.antesRevelacao()
    log('[2/5] Medindo 1º passo e percurso Início → Frau Hug → Bächle...')
    const primeiroPassoFria = await medirPrimeiroPasso(pageMobile, tRevPerfFria)
    log(`  1º passo: ${primeiroPassoFria.desdeNavegacaoMs} ms (+${primeiroPassoFria.aposRevelacaoMs} ms após revelar)`)
    const percursoFria = await percorrerCaminhoFreiburg(pageMobile, opts.timeoutPercursoMs, log)

    const reqsTotalFria = redeMobile.todos()
    const webglTexFria = await pageMobile.evaluate(() => window.__fbAuditoria?.webglTexturas ?? null)
    const integridadeFria = analisarIntegridadeAtivos({
      requisicoes: reqsTotalFria,
      manifesto,
      distDir,
      limitePx: LIMITE_TEXTURA_MOBILE_PX,
    })
    const bonecosFria = coletarBonecosProvisorios(
      reqsTotalFria,
      redeMobile.avisosModelo(),
      revFria.perf,
      percursoFria.perfFinal,
    )
    const errosFria = redeMobile.erros()
    errosGlobais.push(...errosFria.map(e => `[mobileFria] ${e}`))

    relatorio.mobileFria = {
      url: urlMobile,
      cartaoHtml: revFria.cartaoHtml,
      navegacao: revFria.navegacao,
      revelacao: {
        estado: revFria.estado,
        cidade: revFria.cidade,
        visivel: revFria.visivel,
        prontaMs: revFria.prontaMs,
        interacaoMs: revFria.interacaoMs,
        paredeMs: paredeFriaMs,
        transicaoSoDepoisDoQuadro: revFria.transicaoSoDepoisDoQuadro,
        memoria: revFria.memoria,
      },
      redeOndaInicial: resumirRequisicoes(reqsOndaInicialFria),
      redeTotal: resumirRequisicoes(reqsTotalFria),
      integridade: integridadeFria,
      webglTexturas: webglTexFria,
      bonecosProvisorios: bonecosFria,
      percurso: {
        tempoAteAndar: primeiroPassoFria,
        ...percursoFria,
      },
      erros: errosFria,
    }

    // ── 3. Abertura repetida (quente) no mesmo contexto com cache HTTP aquecido ──
    log('[3/5] Abertura repetida (cache HTTP aquecido)...')
    const t0Rep = Date.now()
    redeMobile.reset(t0Rep)
    await pageMobile.goto(urlMobile, { waitUntil: 'domcontentloaded' })
    const revRep = await esperarRevelacao(pageMobile, opts.timeoutMs)
    const paredeRepMs = Date.now() - t0Rep
    const tRevPerfRep = await pageMobile.evaluate(() => performance.now())
    redeMobile.marcarPosRevelacao()

    const reqsOndaInicialRep = redeMobile.antesRevelacao()
    const primeiroPassoRep = await medirPrimeiroPasso(pageMobile, tRevPerfRep)
    const pausasIniciaisRep = await medirPausasIniciaisQuente(pageMobile, 4000)
    const reqsTotalRep = redeMobile.todos()
    const errosRep = redeMobile.erros()
    errosGlobais.push(...errosRep.map(e => `[mobileRepetida] ${e}`))

    relatorio.mobileRepetida = {
      url: urlMobile,
      cartaoHtml: revRep.cartaoHtml,
      navegacao: revRep.navegacao,
      revelacao: {
        estado: revRep.estado,
        cidade: revRep.cidade,
        visivel: revRep.visivel,
        prontaMs: revRep.prontaMs,
        interacaoMs: revRep.interacaoMs,
        paredeMs: paredeRepMs,
        transicaoSoDepoisDoQuadro: revRep.transicaoSoDepoisDoQuadro,
        memoria: revRep.memoria,
      },
      tempoAteAndar: primeiroPassoRep,
      pausasIniciais: pausasIniciaisRep,
      redeOndaInicial: resumirRequisicoes(reqsOndaInicialRep),
      redeTotal: resumirRequisicoes(reqsTotalRep),
      erros: errosRep,
    }

    redeMobile.desligar()
    await ctxMobile.close()

    // ── 4. Vozes online bloqueadas (**/voz/** abortado) ──
    log('[4/5] Vozes online bloqueadas (**/voz/**)...')
    const ctxVoz = await browser.newContext({ ...devices['iPhone 13'] })
    await ctxVoz.addInitScript(scriptInicializacao)
    const pageVoz = await ctxVoz.newPage()
    const redeVoz = rastrearRede(pageVoz, servidor, distDir)
    let requisicoesVozAbortadas = 0
    await pageVoz.route('**/voz/**', route => {
      requisicoesVozAbortadas++
      return route.abort('internetdisconnected')
    })

    const t0Voz = Date.now()
    redeVoz.reset(t0Voz)
    await pageVoz.goto(urlMobile, { waitUntil: 'domcontentloaded' })
    const revVoz = await esperarRevelacao(pageVoz, opts.timeoutMs)
    const paredeVozMs = Date.now() - t0Voz
    const errosVozBrutos = redeVoz.erros()
    // Ignora apenas o erro sintético do próprio abortamento de /voz/
    const errosVozInesperados = errosVozBrutos.filter(e => !/ERR_INTERNET_DISCONNECTED|net::ERR_FAILED|\/voz\//i.test(e))
    errosGlobais.push(...errosVozInesperados.map(e => `[vozesOffline] ${e}`))

    relatorio.vozesOffline = {
      url: urlMobile,
      requisicoesVozAbortadas,
      revelacao: {
        estado: revVoz.estado,
        cidade: revVoz.cidade,
        visivel: revVoz.visivel,
        prontaMs: revVoz.prontaMs,
        interacaoMs: revVoz.interacaoMs,
        paredeMs: paredeVozMs,
        transicaoSoDepoisDoQuadro: revVoz.transicaoSoDepoisDoQuadro,
      },
      errosEsperadosAborto: errosVozBrutos.length - errosVozInesperados.length,
      errosInesperados: errosVozInesperados,
    }

    redeVoz.desligar()
    await ctxVoz.close()

    // ── 5. Regressão desktop (1280×720, ?cidade=freiburg&nivel=A1) ──
    if (opts.desktop) {
      log('[5/5] Regressão desktop (1280×720)...')
      const ctxDesk = await browser.newContext({ viewport: { width: 1280, height: 720 } })
      await ctxDesk.addInitScript(scriptInicializacao)
      const pageDesk = await ctxDesk.newPage()
      const redeDesk = rastrearRede(pageDesk, servidor, distDir)

      const urlDesk = `${baseUrl}?cidade=freiburg&nivel=A1`
      const t0Desk = Date.now()
      redeDesk.reset(t0Desk)
      await pageDesk.goto(urlDesk, { waitUntil: 'domcontentloaded' })
      const revDesk = await esperarRevelacao(pageDesk, opts.timeoutMs)
      const paredeDeskMs = Date.now() - t0Desk
      redeDesk.marcarPosRevelacao()

      const reqsDesk = redeDesk.todos()
      const integridadeDesk = analisarIntegridadeAtivos({
        requisicoes: reqsDesk,
        manifesto,
        distDir,
        limitePx: LIMITE_TEXTURA_MOBILE_PX,
      })
      const errosDesk = redeDesk.erros()
      errosGlobais.push(...errosDesk.map(e => `[desktop] ${e}`))

      relatorio.desktop = {
        url: urlDesk,
        viewport: { width: 1280, height: 720 },
        revelacao: {
          estado: revDesk.estado,
          cidade: revDesk.cidade,
          visivel: revDesk.visivel,
          prontaMs: revDesk.prontaMs,
          interacaoMs: revDesk.interacaoMs,
          paredeMs: paredeDeskMs,
          transicaoSoDepoisDoQuadro: revDesk.transicaoSoDepoisDoQuadro,
          memoria: revDesk.memoria,
        },
        redeTotal: resumirRequisicoes(reqsDesk),
        integridade: integridadeDesk,
        erros: errosDesk,
      }

      redeDesk.desligar()
      await ctxDesk.close()
    }
  } finally {
    relatorio.errosNaoTratados = errosGlobais
    relatorio.invariantes = avaliarInvariantes({
      modo: opts.modo,
      fria: relatorio.mobileFria,
      repetida: relatorio.mobileRepetida,
      vozesOffline: relatorio.vozesOffline,
      desktop: relatorio.desktop,
      errosNaoTratados: errosGlobais,
    })

    if (opts.json) {
      const dest = isAbsolute(opts.json) ? opts.json : resolve(ROOT, opts.json)
      mkdirSync(dirname(dest), { recursive: true })
      writeFileSync(dest, JSON.stringify(relatorio, null, 2) + '\n', 'utf8')
    }

    await browser.close()
    await servidor.fechar()
  }

  return relatorio
}

function imprimirResumo(r) {
  const f = r.mobileFria
  const q = r.mobileRepetida
  const d = r.desktop
  console.log(`\n=== Medição de Entrada Mobile (${r.modo}) · dist=${r.distDir} ===`)
  console.log(`Ambiente: ${r.ambiente.dispositivoEmulado} · GPU=${r.ambiente.gpuWebgl} · ${r.ambiente.os} · ${r.ambiente.cpuCount} CPUs`)
  console.log(`Aviso: ${r.ambiente.aviso}`)
  if (f) {
    console.log(
      `[Fria] cartãoHTML=${f.cartaoHtml.presenteNoHtml} (htmlCard=${f.cartaoHtml.htmlCardMs ?? 'n/a'} ms, FCP=${f.cartaoHtml.fcpMs ?? 'n/a'} ms) · ` +
      `revelação: pronta=${f.revelacao.prontaMs} ms, interação=${f.revelacao.interacaoMs} ms, parede=${f.revelacao.paredeMs} ms · ` +
      `andar=${f.percurso.tempoAteAndar.desdeNavegacaoMs} ms (+${f.percurso.tempoAteAndar.aposRevelacaoMs} ms após revelar)`,
    )
    console.log(
      `[Fria Rede] onda inicial: ${f.redeOndaInicial.total.requisicoes} req (${f.redeOndaInicial.mbRede} MB rede) · ` +
      `total: ${f.redeTotal.total.requisicoes} req (${f.redeTotal.mbRede} MB rede, ativos ${f.redeTotal.mbAtivosRede} MB) · ` +
      `exclusivosDesktop=${f.integridade.pedidosExclusivosDesktop.length} · disco>1024=${f.integridade.texturasAcimaLimiteDisco.length}`,
    )
    console.log(
      `[Percurso] concluido=${f.percurso.concluido} · quadros=${f.percurso.quadros.quadros} · ` +
      `p50=${f.percurso.quadros.p50Ms} ms · p95=${f.percurso.quadros.p95Ms} ms · máx=${f.percurso.quadros.maxQuadroMs} ms · ` +
      `pausas >50/>100ms=${f.percurso.quadros.pausas50ms}/${f.percurso.quadros.pausas100ms}`,
    )
  }
  if (q) {
    console.log(
      `[Repetida] revelação: pronta=${q.revelacao.prontaMs} ms, interação=${q.revelacao.interacaoMs} ms, parede=${q.revelacao.paredeMs} ms · ` +
      `rede=${q.redeTotal.mbRede} MB (${q.redeTotal.total.rede} rede / ${q.redeTotal.total.cache} cache) · ` +
      `andar=${q.tempoAteAndar.desdeNavegacaoMs} ms`,
    )
  }
  if (r.vozesOffline) {
    console.log(`[Vozes offline] estado=${r.vozesOffline.revelacao.estado} · abortadas=${r.vozesOffline.requisicoesVozAbortadas} · erros=${r.vozesOffline.errosInesperados.length}`)
  }
  if (d) {
    console.log(
      `[Desktop] estado=${d.revelacao.estado} · modelosDesktop=${d.redeTotal.porCategoria.modelos.requisicoes} · ` +
      `pedidosMobile=${d.integridade.pedidosMobile.length} · rede=${d.redeTotal.mbRede} MB`,
    )
  }
  console.log(`\nInvariantes (${r.invariantes.aprovado ? 'PASS' : 'FAIL'}):`)
  for (const inv of r.invariantes.detalhes) {
    const tag = inv.ok ? 'OK  ' : (inv.exigidoNoModo ? 'FAIL' : 'INFO')
    console.log(`  [${tag}] ${inv.id}: ${inv.detalhe}`)
  }
}

const ehCli = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href
if (ehCli) {
  try {
    const opts = parseArgs()
    const relatorio = await executarAuditoria(opts)
    imprimirResumo(relatorio)
    if (!relatorio.invariantes.aprovado) {
      process.exitCode = 1
    }
  } catch (err) {
    console.error('[medir-entrada-mobile] erro fatal:', err)
    process.exitCode = 1
  }
}
