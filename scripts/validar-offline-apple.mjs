// Validação E2E offline dos bundles Apple (macOS desktop e iPhone 13 leve) com Playwright.
// Regra do Caio (05/12/2026): UMA página headless ativa por vez, ZERO capturas de tela e ZERO análise visual.
// Simula fielmente o GameSchemeHandler.swift (/jogo/ local + Range 206 para .mp3 + 503 offline em /jogo/api/*),
// bloqueia 100% da rede externa e valida persistência em Application Support (dados-locais-v1.json) entre sessões e atualizações.
// Uso: node scripts/validar-offline-apple.mjs [--json docs/evidencias/issue-654/validacao-offline.json] [--perfil macos|ios] [--exigir-t1]
import { createServer } from 'node:http'
import {
  createReadStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, devices } from 'playwright'
import { CHAVES_DADOS_LOCAIS, PREFIXO_LIVRO_LOCAL, ehChaveDadoLocal, valorValido } from '../src/ui/dados-locais.ts'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
}

// Mesma resolução de executável Chromium usada em scripts/medir-viagem.mjs e scripts/smoke.mjs.
function resolveExecutable() {
  try {
    const def = chromium.executablePath()
    if (def && existsSync(def)) return undefined
  } catch { /* tenta fallback em PLAYWRIGHT_BROWSERS_PATH */ }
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

/** Detecta se o bundle JS já contém o runtime offline da parte t1 (#657: dados-locais.ts + appInfo). */
function bundleTemRuntimeT1(bundleDir) {
  const assetsDir = join(bundleDir, 'assets')
  if (!existsSync(assetsDir)) return false
  for (const name of readdirSync(assetsDir)) {
    if (!name.endsWith('.js')) continue
    const txt = readFileSync(join(assetsDir, name), 'utf8')
    if (txt.includes('jogoDadosLocais') && txt.includes('__JOGO_DADOS_INICIAIS__')) return true
  }
  return false
}

/** Contrato HTTP de range único: null = resposta integral; false = 416. */
export function interpretarRange(header, size) {
  if (header === undefined) return null
  const m = /^bytes=\s*(\d*)\s*-\s*(\d*)\s*$/i.exec(header.trim())
  if (!m || !(size > 0) || (!m[1] && !m[2])) return false
  const n = Number(m[1]), end = Number(m[2])
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(end)) return false
  if (!m[1]) return end > 0 ? { start: Math.max(0, size - end), end: size - 1 } : false
  const last = m[2] ? Math.min(size - 1, end) : size - 1
  return n < size && n <= last ? { start: n, end: last } : false
}

const CABECALHOS_REQ_IGNORADOS = new Set([
  'host',
  'origin',
  'referer',
  'connection',
  'content-length',
  'cookie',
  'accept-encoding',
  'transfer-encoding',
  'keep-alive',
  'proxy-connection',
  'cf-access-client-id',
  'cf-access-client-secret',
  'cf-access-jwt-assertion',
])

const CABECALHOS_RESP_IGNORADOS = new Set([
  'content-encoding',
  'transfer-encoding',
  'connection',
  'keep-alive',
  'set-cookie',
  'content-length',
])

function normalizarCredencialAccess(valor) {
  if (typeof valor !== 'string') return null
  const limpo = valor.trim()
  if (!limpo || limpo.includes('\r') || limpo.includes('\n') || limpo.includes('$(') || limpo.includes('${')) {
    return null
  }
  return limpo
}

function lerCorpoLimitado(req, limiteBytes = 1024 * 1024) {
  return new Promise((resolveBody, rejectBody) => {
    const pedacos = []
    let total = 0
    req.on('data', chunk => {
      total += chunk.length
      if (total > limiteBytes) {
        rejectBody(Object.assign(new Error('Corpo muito grande'), { statusCode: 413 }))
        req.destroy()
        return
      }
      pedacos.push(chunk)
    })
    req.on('end', () => resolveBody(Buffer.concat(pedacos)))
    req.on('error', rejectBody)
  })
}

function guardarSetCookies(jar, setCookies) {
  for (const linha of setCookies) {
    const partes = linha.split(';').map(p => p.trim()).filter(Boolean)
    if (!partes.length) continue
    const eq = partes[0].indexOf('=')
    if (eq <= 0) continue
    const nome = partes[0].slice(0, eq).trim()
    if (nome !== 'jogo_sessao') continue
    const valor = partes[0].slice(eq + 1).trim()
    let path = '/'
    for (const atr of partes.slice(1)) {
      const m = /^path=(.+)$/i.exec(atr)
      if (m) path = m[1].trim() || '/'
    }
    jar.set(nome, { valor, path })
  }
}

function montarCabecalhoCookie(jar, pathname) {
  const pares = []
  for (const [nome, info] of jar) {
    if (pathname === info.path || pathname.startsWith(info.path.endsWith('/') ? info.path : info.path + '/') || info.path === '/') {
      pares.push(`${nome}=${info.valor}`)
    }
  }
  return pares.join('; ')
}

/**
 * Servidor HTTP local fiel ao GameSchemeHandler.swift:
 * - serve apenas arquivos do bundle empacotado sob /jogo/;
 * - suporta Range: bytes=start-end -> 206 Partial Content (essencial para .mp3 em WKWebView/AVFoundation);
 * - devolve 503 {"erro":"offline"} imediato para /jogo/api/* sem nuvem configurada, ou repassa para
 *   `opcoes.cloudApiBase` anexando Service Token, preservando cookies de sessão e bloqueando 3xx -> 503.
 */
export async function criarServidorBundle(bundleDir, opcoes = {}) {
  const stats = {
    totalRequisicoes: 0,
    apiOffline503: 0,
    apiRepassadas: 0,
    apiRotas: [],
    vozManifestStatus: null,
    audiosServidos: [],
    status404: [],
  }

  const cloudBase = opcoes.cloudApiBase ? new URL(opcoes.cloudApiBase) : null
  const cloudBasePath = cloudBase ? cloudBase.pathname.replace(/\/$/, '') : ''
  const accessClientId = normalizarCredencialAccess(opcoes.accessClientId)
  const accessClientSecret = normalizarCredencialAccess(opcoes.accessClientSecret)
  const cookiesSessao = new Map()

  const responderApiOffline = res => {
    stats.apiOffline503++
    res.writeHead(503, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    })
    res.end('{"erro":"offline"}')
  }

  const server = createServer(async (req, res) => {
    stats.totalRequisicoes++
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    const pathname = url.pathname

    if (pathname === '/jogo') {
      res.writeHead(301, { location: '/jogo/' })
      return res.end()
    }
    if (pathname === '/jogo/api' || pathname.startsWith('/jogo/api/')) {
      stats.apiRotas.push(`${req.method ?? 'GET'} ${pathname}`)
      if (!cloudBase) return responderApiOffline(res)

      const sufixo = pathname.slice('/jogo/api'.length)
      const destino = new URL(cloudBase.origin + cloudBasePath + sufixo + url.search)
      const mesmoDestino = destino.origin === cloudBase.origin
        && (cloudBasePath === '' || destino.pathname === cloudBasePath || destino.pathname.startsWith(cloudBasePath + '/'))
      if (!mesmoDestino) return responderApiOffline(res)

      const metodo = (req.method ?? 'GET').toUpperCase()
      const headers = {}
      for (const [k, v] of Object.entries(req.headers)) {
        if (v === undefined || CABECALHOS_REQ_IGNORADOS.has(k.toLowerCase())) continue
        headers[k] = Array.isArray(v) ? v.join(', ') : v
      }
      const cookieHeader = montarCabecalhoCookie(cookiesSessao, destino.pathname)
      if (cookieHeader) headers.cookie = cookieHeader
      if (accessClientId && accessClientSecret) {
        headers['CF-Access-Client-Id'] = accessClientId
        headers['CF-Access-Client-Secret'] = accessClientSecret
      }

      let body
      if (metodo !== 'GET' && metodo !== 'HEAD') {
        try {
          const raw = await lerCorpoLimitado(req)
          if (raw.length > 0) body = raw
        } catch (err) {
          res.writeHead(err?.statusCode === 413 ? 413 : 400, { 'content-type': 'text/plain; charset=utf-8' })
          return res.end('Corpo invalido')
        }
      }

      try {
        const upstream = await fetch(destino, { method: metodo, headers, body, redirect: 'manual' })
        if (upstream.status >= 300 && upstream.status < 400) {
          return responderApiOffline(res)
        }
        const setCookies = typeof upstream.headers.getSetCookie === 'function'
          ? upstream.headers.getSetCookie()
          : (upstream.headers.get('set-cookie') ? [upstream.headers.get('set-cookie')] : [])
        guardarSetCookies(cookiesSessao, setCookies)

        const respBuf = Buffer.from(await upstream.arrayBuffer())
        const respHeaders = {}
        upstream.headers.forEach((value, key) => {
          if (!CABECALHOS_RESP_IGNORADOS.has(key.toLowerCase()) && !key.toLowerCase().startsWith('cf-access-')) respHeaders[key] = value
        })
        respHeaders['content-length'] = String(respBuf.length)
        if (!respHeaders['cache-control']) respHeaders['cache-control'] = 'no-store'

        stats.apiRepassadas++
        res.writeHead(upstream.status, respHeaders)
        return res.end(respBuf)
      } catch {
        return responderApiOffline(res)
      }
    }
    if (!pathname.startsWith('/jogo/')) {
      res.writeHead(404)
      return res.end()
    }

    const rel = normalize(decodeURIComponent(pathname.slice('/jogo/'.length)) || 'index.html')
    if (rel.startsWith('..') || rel.includes('/../')) {
      res.writeHead(400)
      return res.end()
    }
    const file = join(bundleDir, rel)
    if (!existsSync(file) || statSync(file).isDirectory()) {
      stats.status404.push(pathname)
      res.writeHead(404)
      return res.end()
    }

    const size = statSync(file).size
    const contentType = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream'
    const rangeHeader = req.headers.range

    if (pathname === '/jogo/voz/manifest.json') {
      stats.vozManifestStatus = 200
    }

    const range = interpretarRange(rangeHeader, size)
    if (range === false) {
      res.writeHead(416, { 'content-range': 'bytes */' + size, 'accept-ranges': 'bytes', 'content-length': '0' })
      return res.end()
    }
    if (range) {
      const { start, end } = range
      const chunkLen = end - start + 1
      if (pathname.endsWith('.mp3')) {
        stats.audiosServidos.push({ pathname, status: 206, range: rangeHeader, bytes: chunkLen, totalBytes: size })
      }
      res.writeHead(206, {
        'content-type': contentType,
        'accept-ranges': 'bytes',
        'content-range': `bytes ${start}-${end}/${size}`,
        'content-length': String(chunkLen),
        'cache-control': 'max-age=3600',
      })
      return req.method === 'HEAD' ? res.end() : createReadStream(file, { start, end }).pipe(res)
    }

    if (pathname.endsWith('.mp3')) {
      stats.audiosServidos.push({ pathname, status: 200, range: null, bytes: size, totalBytes: size })
    }
    const cacheCtrl = (pathname.endsWith('.html') || pathname.endsWith('manifest.json')) ? 'no-cache' : 'max-age=3600'
    res.writeHead(200, {
      'content-type': contentType,
      'accept-ranges': 'bytes',
      'content-length': String(size),
      'cache-control': cacheCtrl,
    })
    return req.method === 'HEAD' ? res.end() : createReadStream(file).pipe(res)
  }).listen(0, '127.0.0.1')

  await new Promise(r => server.once('listening', r))
  const port = server.address().port
  return {
    server,
    origin: `http://127.0.0.1:${port}`,
    base: `http://127.0.0.1:${port}/jogo/`,
    stats,
  }
}

export function audioReproduzido(log, nomeArquivo) {
  return log.erros.length === 0
    && log.tentativas.some(a => a.src.endsWith('/' + nomeArquivo) && a.loaded && a.played && !a.error)
}

/** Host simulado, não implementação nativa. Usa o envelope v1 real e grava atomicamente. */
export function aplicarMensagemBridge(msg, arquivoDisco) {
  if (!msg || msg.v !== 1 || !Number.isSafeInteger(msg.atualizadoEm) || msg.atualizadoEm < 0
    || !msg.chaves || typeof msg.chaves !== 'object' || Array.isArray(msg.chaves)) return false
  const entradas = Object.entries(msg.chaves)
  if (!entradas.length || entradas.some(([k, v]) => !ehChaveDadoLocal(k)
    || !valorValido(k, v) || Buffer.byteLength(v) > 2 * 1024 * 1024)) return false
  if (Buffer.byteLength(JSON.stringify(msg)) > 4 * 1024 * 1024) return false
  let anterior = null
  if (existsSync(arquivoDisco)) {
    try { anterior = JSON.parse(readFileSync(arquivoDisco, 'utf8')) } catch { return false }
    if (anterior?.v !== 1 || !Number.isSafeInteger(anterior.atualizadoEm) || anterior.atualizadoEm < 0
      || !anterior.chaves || typeof anterior.chaves !== 'object' || Array.isArray(anterior.chaves)) return false
    anterior.chaves = Object.fromEntries(Object.entries(anterior.chaves).filter(([k, v]) =>
      ehChaveDadoLocal(k) && valorValido(k, v) && Buffer.byteLength(v) <= 2 * 1024 * 1024))
  }
  if (anterior && msg.atualizadoEm < anterior.atualizadoEm) return false
  const estado = { v: 1, atualizadoEm: msg.atualizadoEm, chaves: { ...anterior?.chaves, ...msg.chaves } }
  const data = JSON.stringify(estado)
  if (Buffer.byteLength(data) > 4 * 1024 * 1024) return false
  mkdirSync(dirname(arquivoDisco), { recursive: true })
  writeFileSync(arquivoDisco + '.tmp', data)
  renameSync(arquivoDisco + '.tmp', arquivoDisco)
  return true
}

async function instalarContextoApple(ctx, {
  origin,
  plataforma,
  perfil,
  dadosIniciais,
  aoMensagemBridge,
  requisicoesExternas,
}) {
  // Bloqueia e falha qualquer requisição fora do loopback local sem adicionar overhead às cargas locais.
  await ctx.route(
    url => url.origin !== origin && !['data:', 'blob:', 'about:'].includes(url.protocol),
    route => {
      requisicoesExternas.push(route.request().url())
      return route.abort('internetdisconnected')
    },
  )

  await ctx.exposeFunction('__appleBridgeEnviar', payload => {
    aoMensagemBridge(payload)
  })

  await ctx.addInitScript(({ plataforma, perfil, dadosIniciais }) => {
    window.__JOGO_APP__ = {
      plataforma,
      platform: plataforma,
      perfil,
      profile: perfil,
      nativo: true,
      native: true,
      versao: '1.0.0',
      bundleId: 'br.com.mnrs.idiomas.jogo.' + plataforma,
      esquema: 'jogo-idiomas',
      apiBase: '/jogo/api',
    }
    window.webkit = window.webkit || {}
    window.webkit.messageHandlers = window.webkit.messageHandlers || {}
    window.webkit.messageHandlers.jogoDadosLocais = {
      postMessage(payload) {
        try { window.__appleBridgeEnviar(payload) } catch { /* ok */ }
      },
    }
    if (dadosIniciais && typeof dadosIniciais === 'object') {
      window.__JOGO_DADOS_INICIAIS__ = dadosIniciais
    }

    // Monitoramento passivo de HTMLAudioElement para comprovar carga/reprodução offline sem erros.
    window.__appleAudioLog = { tentativas: [], erros: [] }
    const AudioOrig = window.Audio
    window.Audio = function AudioMonitorado(src) {
      const a = new AudioOrig(src)
      const registro = { src: String(src ?? ''), loaded: false, played: false, error: null }
      window.__appleAudioLog.tentativas.push(registro)
      a.addEventListener('loadeddata', () => { registro.loaded = true })
      a.addEventListener('canplay', () => { registro.loaded = true })
      a.addEventListener('playing', () => { registro.played = true })
      a.addEventListener('error', () => {
        const err = a.error ? `code=${a.error.code}` : 'erro-audio'
        registro.error = err
        window.__appleAudioLog.erros.push({ src: registro.src, error: err })
      })
      return a
    }
    window.Audio.prototype = AudioOrig.prototype

  }, { plataforma, perfil, dadosIniciais })
}

async function esperarTransicaoPronta(page, timeout = 180_000) {
  await page.waitForFunction(() => {
    const s = window.__fb?.transitionState?.()
    return s && (s.estado === 'pronto' || s.estado === 'erro')
  }, null, { timeout, polling: 250 })
  return page.evaluate(() => window.__fb.transitionState())
}

async function esperarSeletorVisivel(page, selector, timeout = 90_000) {
  await page.waitForFunction(sel => {
    const el = document.querySelector(sel)
    if (!el) return false
    if (el.hidden || el.closest('[hidden]')) return false
    const st = getComputedStyle(el)
    return st.display !== 'none' && st.visibility !== 'hidden'
  }, selector, { timeout, polling: 250 })
}

async function clicarSeletor(page, selector, { usarDomEmSoftware = false, timeout = 90_000 } = {}) {
  if (!usarDomEmSoftware) {
    await esperarSeletorVisivel(page, selector, timeout)
    await page.locator(selector).first().click({ timeout: Math.min(timeout, 15_000) })
    return
  }
  // Num único round-trip: aguarda visível + habilitado e dispara o clique DOM real sem esperar 2 frames extras do SwiftShader.
  await page.waitForFunction(sel => {
    const el = document.querySelector(sel)
    if (!el || el.disabled || el.hidden || el.closest('[hidden]')) return false
    const st = getComputedStyle(el)
    if (st.display === 'none' || st.visibility === 'hidden') return false
    el.click()
    return true
  }, selector, { timeout, polling: 250 })
}

async function preencherSeletor(page, selector, texto, { usarDomEmSoftware = false, timeout = 90_000 } = {}) {
  if (!usarDomEmSoftware) {
    await esperarSeletorVisivel(page, selector, timeout)
    await page.locator(selector).first().fill(texto, { timeout: Math.min(timeout, 15_000) })
    return
  }
  await page.waitForFunction(({ sel, val }) => {
    const el = document.querySelector(sel)
    if (!el || el.hidden || el.closest('[hidden]')) return false
    el.focus()
    el.value = val
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
    return true
  }, { sel: selector, val: texto }, { timeout, polling: 250 })
}

async function fecharPainelMissaoSeAberto(page, clickOpts) {
  await page.evaluate(() => {
    const el = document.querySelector('#missao')
    if (!el || el.hidden) return
    const btn = el.querySelector('[data-missao-action="close"]')
    if (btn) btn.click()
  })
}

async function lerEstadoJogo(page) {
  return page.evaluate(() => {
    const g = window.__fb?.game?.()
    const v = window.__fb?.vocab?.()
    const savedWords = Object.values(v?.entries ?? {}).filter(e => e.saved)
    const rawMem = localStorage.getItem('freiburg-memoria-v1')
    const mem = rawMem ? JSON.parse(rawMem) : null
    return {
      cityId: g?.city.id ?? null,
      level: g?.state.level ?? null,
      phase: g?.state.phase ?? null,
      player: g ? { x: +g.state.player.x.toFixed(3), z: +g.state.player.z.toFixed(3) } : null,
      flags: [...(g?.state.flags ?? [])],
      savedVocabCount: savedWords.length,
      savedVocabTerms: savedWords.map(e => `${e.lang}:${e.termo}`),
      memCity: mem?.hero?.city ?? null,
      memLevel: mem?.level ?? null,
      hasConversaStorage: localStorage.getItem('jogo-idiomas:conversa') !== null,
      appInfo: typeof window.__fb?.appInfo === 'function' ? window.__fb.appInfo() : null,
      ehCelularDetectado: (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
        || Math.min(window.innerWidth, window.innerHeight) < 700,
      jogoApp: window.__JOGO_APP__ ?? null,
    }
  })
}

async function descarregarBridge(page, arquivo) {
  const esperado = await page.evaluate(({ chaves, prefixoLivro }) => {
    window.dispatchEvent(new CustomEvent('jogo:flush-dados'))
    const todas = [...chaves, ...Object.keys(localStorage).filter(k => k.startsWith(prefixoLivro))]
    return Object.fromEntries(todas.map(k => [k, localStorage.getItem(k)]).filter(([, v]) => v !== null))
  }, { chaves: CHAVES_DADOS_LOCAIS, prefixoLivro: PREFIXO_LIVRO_LOCAL })
  const limite = Date.now() + 15_000
  do {
    if (existsSync(arquivo)) {
      const salvo = JSON.parse(readFileSync(arquivo, 'utf8'))
      if (salvo.v === 1 && Object.entries(esperado).every(([k, v]) => salvo.chaves[k] === v)) return
    }
    await new Promise(r => setTimeout(r, 100))
  } while (Date.now() < limite)
  throw new Error('Host simulado não recebeu o snapshot v1 do runtime após flush')
}

async function validarPerfil(browser, spec) {
  const t0 = Date.now()
  if (!existsSync(join(spec.bundleDir, 'index.html'))) {
    throw new Error(`Bundle ausente para ${spec.nome}: ${spec.bundleDir}. Rode npm run apple:pacote.`)
  }
  const runtimeT1Integrado = bundleTemRuntimeT1(spec.bundleDir)
  if (!runtimeT1Integrado) {
    throw new Error(`O bundle de ${spec.nome} não contém o runtime de t1 (jogoDadosLocais/__JOGO_DADOS_INICIAIS__).`)
  }

  const appSupportDir = mkdtempSync(join(tmpdir(), `jogo-apple-support-${spec.nome}-`))
  const arquivoDadosLocais = join(appSupportDir, 'dados-locais-v1.json')
  const srv = await criarServidorBundle(spec.bundleDir)

  const pageErrors = []
  const consoleErrors = []
  let console503ApiEsperados = 0
  const requisicoesExternas = []
  const falhas = []
  const passos = {}

  const anexarListeners = page => {
    page.on('pageerror', e => pageErrors.push(String(e)))
    page.on('console', m => {
      if (m.type() !== 'error') return
      const txt = m.text()
      if (/503\s*\(Service Unavailable\)|status of 503/.test(txt)) {
        console503ApiEsperados++
        return
      }
      if (/favicon\.ico/.test(txt)) return
      consoleErrors.push(txt)
    })
  }

  let ctx = null
  try {
    ctx = await browser.newContext(spec.contextOptions)
    await instalarContextoApple(ctx, {
      origin: srv.origin,
      plataforma: spec.plataforma,
      perfil: spec.perfil,
      dadosIniciais: null,
      aoMensagemBridge: msg => aplicarMensagemBridge(msg, arquivoDadosLocais),
      requisicoesExternas,
    })

    // 1) Primeira abertura limpa em Freiburg (rede desligada)
    const page = await ctx.newPage()
    anexarListeners(page)
    await page.goto(srv.base)
    const tr0 = await esperarTransicaoPronta(page)
    console.log(`[${spec.nome}] 1/6 boot tr0=${tr0.estado} cidade=${tr0.cidade} em ${((Date.now() - t0) / 1000).toFixed(1)}s`)
    if (tr0.estado !== 'pronto') {
      throw new Error(`Boot inicial de ${spec.nome} terminou em estado=${tr0.estado}`)
    }
    await page.waitForFunction(() => document.querySelector('#transicao')?.hidden === true, null, { timeout: 20_000, polling: 200 }).catch(() => {})
    const gpuRenderer = await page.evaluate(() => {
      const c = document.createElement('canvas').getContext('webgl')
      const ext = c?.getExtension('WEBGL_debug_renderer_info')
      return ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (c ? c.getParameter(c.RENDERER) : 'sem-webgl')
    })
    // Em WebGL por software (SwiftShader CPU no Linux), cada quadro leva 3-10s e comandos de input do
    // compositor do Playwright podem bloquear indefinidamente; eventos DOM/Keyboard/Pointer exercitam
    // exatamente os mesmos handlers do jogo sem travar o IPC do compositor.
    const usarDomEmSoftware = /swiftshader|software|llvmpipe/i.test(String(gpuRenderer))
    const clickOpts = { usarDomEmSoftware, timeout: 60_000 }
    const inicioVisivel = await page.evaluate(() => {
      const el = document.querySelector('#inicio')
      return Boolean(el && !el.hidden)
    })
    const stBoot = await lerEstadoJogo(page)
    const perfilLeveEfetivo = stBoot.appInfo?.perfilLeve

    passos.aberturaLimpa = {
      ok: tr0.estado === 'pronto' && tr0.cidade === 'freiburg' && inicioVisivel && stBoot.appInfo?.nativo === true && stBoot.appInfo?.plataforma === spec.plataforma && perfilLeveEfetivo === spec.esperadoPerfilLeve,
      estadoTransicao: tr0.estado,
      cidade: tr0.cidade,
      telaInicialVisivel: inicioVisivel,
      perfilLeveEfetivo,
      esperadoPerfilLeve: spec.esperadoPerfilLeve,
      appInfoDisponivel: stBoot.appInfo !== null,
      gpuRenderer,
    }
    if (!passos.aberturaLimpa.ok) falhas.push(`aberturaLimpa falhou: ${JSON.stringify(passos.aberturaLimpa)}`)

    // 2) Entrar no jogo (tela inicial -> A1) e andar em Freiburg
    await clicarSeletor(page, '#inicio .levels button[data-l="A1"]', clickOpts)
    await page.waitForFunction(() => window.__fb?.game?.()?.state.phase === 'explorar', null, { timeout: 60_000, polling: 200 })
    await fecharPainelMissaoSeAberto(page, clickOpts)
    const antesAndar = await lerEstadoJogo(page)

    if (spec.mobile) {
      // Toque no chão do canvas no iPhone 13 -> aciona bindStreetPointer (src/render/input.ts -> view.pick -> setTarget)
      const vp = page.viewportSize()
      const candidatos = [
        [0.5, 0.72],
        [0.35, 0.66],
        [0.65, 0.66],
        [0.5, 0.58],
        [0.45, 0.80],
      ]
      for (const [fx, fy] of candidatos) {
        const cx = Math.round(vp.width * fx)
        const cy = Math.round(vp.height * fy)
        if (usarDomEmSoftware) {
          await page.evaluate(({ x, y }) => {
            const canvas = document.querySelector('#cena')
            if (!canvas) return
            const origCap = canvas.setPointerCapture
            canvas.setPointerCapture = () => {}
            try {
              canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, button: 0, clientX: x, clientY: y, pointerType: 'touch', bubbles: true }))
              canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, button: 0, clientX: x, clientY: y, pointerType: 'touch', bubbles: true }))
            } finally {
              canvas.setPointerCapture = origCap
            }
          }, { x: cx, y: cy })
        } else {
          await page.touchscreen.tap(cx, cy)
        }
        const temAlvo = await page.evaluate(() => Boolean(window.__fb?.game?.()?.state.target))
        if (temAlvo) break
      }
      await page.waitForFunction(({ x0, z0 }) => {
        const g = window.__fb?.game?.()
        return Boolean(g && Math.hypot(g.state.player.x - x0, g.state.player.z - z0) > 0.4)
      }, { x0: antesAndar.player.x, z0: antesAndar.player.z }, { timeout: 60_000, polling: 250 }).catch(() => {})
    } else {
      // Teclado WASD no desktop -> passa pelo listener addEventListener('keydown'/'keyup') de src/main.ts
      for (const tecla of ['w', 'd', 's']) {
        const f0 = await page.evaluate(() => window.__fb.frames)
        if (usarDomEmSoftware) {
          await page.evaluate(k => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: `Key${k.toUpperCase()}`, bubbles: true })), tecla)
        } else {
          await page.keyboard.down(tecla)
        }
        await page.waitForFunction(({ f0, x0, z0 }) => {
          const g = window.__fb?.game?.()
          if (!g) return false
          return Math.hypot(g.state.player.x - x0, g.state.player.z - z0) > 0.4 || window.__fb.frames >= f0 + 5
        }, { f0, x0: antesAndar.player.x, z0: antesAndar.player.z }, { timeout: 60_000, polling: 250 }).catch(() => {})
        if (usarDomEmSoftware) {
          await page.evaluate(k => window.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: `Key${k.toUpperCase()}`, bubbles: true })), tecla)
        } else {
          await page.keyboard.up(tecla)
        }
        const agora = await lerEstadoJogo(page)
        if (Math.hypot(agora.player.x - antesAndar.player.x, agora.player.z - antesAndar.player.z) > 0.35) break
      }
    }
    const depoisAndar = await lerEstadoJogo(page)
    const deslocamentoM = +Math.hypot(depoisAndar.player.x - antesAndar.player.x, depoisAndar.player.z - antesAndar.player.z).toFixed(2)
    passos.entrarEAndar = {
      ok: depoisAndar.level === 'A1' && deslocamentoM > 0.3,
      nivel: depoisAndar.level,
      metodo: spec.mobile ? 'toque-no-chao' : 'teclado-wasd',
      posicaoAntes: antesAndar.player,
      posicaoDepois: depoisAndar.player,
      deslocamentoM,
    }
    console.log(`[${spec.nome}] 2/6 andar: ok=${passos.entrarEAndar.ok} deslocamento=${deslocamentoM}m em ${((Date.now() - t0) / 1000).toFixed(1)}s`)
    if (!passos.entrarEAndar.ok) falhas.push(`entrarEAndar falhou: ${JSON.stringify(passos.entrarEAndar)}`)

    // 3) Voz pré-gravada real offline (voz/manifest.json + hug-zjgggl.mp3 via diálogo da Frau Hug)
    await page.evaluate(() => {
      const g = window.__fb.game()
      const hug = g.city.npcs.find(n => n.id === 'hug')
      g.state.target = null
      g.state.route = []
      g.state.closedNear = null
      g.state.player.x = hug.at.x
      g.state.player.z = hug.at.z - 1.1
    })
    await page.waitForFunction(() => {
      const g = window.__fb?.game?.()
      if (!g) return false
      if (g.state.phase === 'dialogo') return true
      const acao = document.querySelector('#acao')
      if (g.state.convite?.quem === 'hug' && acao && !acao.hidden) {
        acao.click()
        return true
      }
      return false
    }, null, { timeout: 90_000, polling: 250 })
    await esperarSeletorVisivel(page, '#dialogo:not([hidden])', 90_000)
    await page.waitForFunction(() => window.__appleAudioLog?.tentativas.some(a => a.src.endsWith('/hug-zjgggl.mp3') && a.loaded && a.played), null, { timeout: 60_000, polling: 200 })
    const { textoDialogo, rangeProbe, audioLog } = await page.evaluate(async () => {
      const r = await fetch('/jogo/voz/hug-zjgggl.mp3', { headers: { Range: 'bytes=0-1023' } })
      const buf = await r.arrayBuffer()
      return {
        textoDialogo: document.querySelector('#dialogo')?.textContent ?? '',
        rangeProbe: { status: r.status, contentRange: r.headers.get('content-range'), bytes: buf.byteLength },
        audioLog: window.__appleAudioLog,
      }
    })
    const hugServido = srv.stats.audiosServidos.filter(a => a.pathname.endsWith('/hug-zjgggl.mp3'))
    const hugComBytes = hugServido.some(a => (a.status === 200 || a.status === 206) && a.bytes > 0)
    const range206Ok = rangeProbe.status === 206 && rangeProbe.bytes === 1024

    passos.falaPreGravada = {
      ok: srv.stats.vozManifestStatus === 200
        && Boolean(textoDialogo?.includes('Frau Hug'))
        && hugComBytes
        && range206Ok
        && audioReproduzido(audioLog, 'hug-zjgggl.mp3'),
      manifestoVozStatus: srv.stats.vozManifestStatus,
      dialogoFrauHugAberto: Boolean(textoDialogo?.includes('Frau Hug')),
      requisicoesMp3Hug: hugServido,
      testeRange206: rangeProbe,
      audioTentativas: audioLog.tentativas,
      audioErros: audioLog.erros,
    }
    console.log(`[${spec.nome}] 3/6 voz: ok=${passos.falaPreGravada.ok} mp3Reqs=${hugServido.length} range206=${range206Ok} em ${((Date.now() - t0) / 1000).toFixed(1)}s`)
    if (!passos.falaPreGravada.ok) falhas.push(`falaPreGravada falhou: ${JSON.stringify(passos.falaPreGravada)}`)

    // 4) Salvar palavra no vocabulário, progredir no diálogo e testar conversa livre offline (fallback local)
    await clicarSeletor(page, '#dialogo:not([hidden]) .vocab-alvo', clickOpts)
    await clicarSeletor(page, '#vocab-painel:not([hidden]) [data-vocab-action="save"]', clickOpts)
    await clicarSeletor(page, '#vocab-painel:not([hidden]) [data-vocab-action="close"]', clickOpts)

    // Escolhe a 1ª resposta da Frau Hug ("Ja, bitte!") -> grava flag `item:Brezel` e persiste memória.
    await clicarSeletor(page, '#dialogo:not([hidden]) .escolha', clickOpts)
    await page.waitForFunction(() => window.__fb?.game?.()?.state.flags.includes('item:Brezel'), null, { timeout: 60_000, polling: 250 })

    // Sai do diálogo (Escape aciona o handler real de src/main.ts -> encerrarConversa) e abre conversa livre offline.
    const abriuConversa = await page.evaluate(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      return (await window.conversaLivre?.abrir('hug')) ?? false
    })
    await page.waitForFunction(() => document.querySelectorAll('#conversaLivre .cl-npc').length >= 1, null, { timeout: 60_000, polling: 250 })
    await preencherSeletor(page, '#conversaLivre form.cl-form input[name="t"]', 'Hallo, eine Brezel bitte', clickOpts)
    await clicarSeletor(page, '#conversaLivre form.cl-form button[type="submit"]', clickOpts)
    await page.waitForFunction(() => document.querySelectorAll('#conversaLivre .cl-npc').length >= 2, null, { timeout: 60_000, polling: 250 })
    await clicarSeletor(page, '#conversaLivre [data-cam="pt"]', clickOpts)
    const statusConversa = await page.evaluate(() => {
      const st = document.querySelector('#conversaLivre .cl-status')?.textContent?.trim() ?? ''
      document.querySelector('#conversaLivre .cl-fechar')?.click()
      return st
    })

    // Aciona donos reais das preferências; sem escrever diretamente em localStorage.
    await page.evaluate(() => {
      const tecla = key => window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      // Esc sem overlay abriria o painel e bloquearia a tecla T.
      if (!document.querySelector('#menu')?.hidden || window.__fb.game()?.state.phase === 'dialogo') tecla('Escape')
      tecla('t'); tecla('u')
    })
    await page.waitForFunction(() => localStorage.getItem('jogo-idiomas:estiloAndar') !== null
      && localStorage.getItem('jogo-idiomas:carimbosVistos') !== null, null, { timeout: 60_000, polling: 200 })
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })))
    await descarregarBridge(page, arquivoDadosLocais)
    const stDepoisProgresso = await lerEstadoJogo(page)
    const dadosDiscoAgora = existsSync(arquivoDadosLocais) ? JSON.parse(readFileSync(arquivoDadosLocais, 'utf8')) : null
    const temMemoriaEmDisco = Boolean(dadosDiscoAgora && typeof dadosDiscoAgora.chaves?.['freiburg-memoria-v1'] === 'string')

    const chavesEsperadasFluxo = [
      'freiburg-memoria-v1',
      'jogo-idiomas:conversa',
      'jogo-idiomas:camadas',
      'jogo-idiomas:carimbosVistos',
      'jogo-idiomas:estiloAndar',
      'jogo-idiomas:fila',
      'jogo-idiomas:conta',
      'jogo-idiomas:livro:de',
    ]
    passos.progressoESaveOffline = {
      ok: stDepoisProgresso.savedVocabCount >= 1
        && stDepoisProgresso.flags.includes('item:Brezel')
        && abriuConversa === true
        && srv.stats.apiOffline503 >= 1
        && /sem conexão|local|offline/i.test(statusConversa)
        && stDepoisProgresso.hasConversaStorage
        && temMemoriaEmDisco
        && chavesEsperadasFluxo.every(k => valorValido(k, dadosDiscoAgora.chaves[k]))
        && Object.entries(dadosDiscoAgora.chaves).every(([k, v]) => ehChaveDadoLocal(k) && valorValido(k, v)),
      savedVocabCount: stDepoisProgresso.savedVocabCount,
      savedVocabTerms: stDepoisProgresso.savedVocabTerms,
      flags: stDepoisProgresso.flags,
      conversaLivreOffline: {
        abriu: abriuConversa,
        api503Recebidos: srv.stats.apiOffline503,
        status: statusConversa,
      },
      chavesEmDadosLocaisJson: dadosDiscoAgora ? Object.keys(dadosDiscoAgora.chaves).sort() : [],
    }
    console.log(`[${spec.nome}] 4/6 save/conversa: ok=${passos.progressoESaveOffline.ok} vocab=${stDepoisProgresso.savedVocabCount} api503=${srv.stats.apiOffline503} em ${((Date.now() - t0) / 1000).toFixed(1)}s`)
    if (!passos.progressoESaveOffline.ok) falhas.push(`progressoESaveOffline falhou: ${JSON.stringify(passos.progressoESaveOffline)}`)

    // 5) Troca de cidade offline (Freiburg -> Strasbourg)
    const viajou = await page.evaluate(() => window.__fb.travelTo('strasbourg'))
    const trStras = await esperarTransicaoPronta(page)
    await page.waitForFunction(() => document.querySelector('#transicao')?.hidden === true, null, { timeout: 20_000, polling: 200 }).catch(() => {})
    await fecharPainelMissaoSeAberto(page, clickOpts)
    const stStras = await lerEstadoJogo(page)
    await descarregarBridge(page, arquivoDadosLocais)
    const dadosDiscoPosViagem = existsSync(arquivoDadosLocais) ? JSON.parse(readFileSync(arquivoDadosLocais, 'utf8')) : null
    const memDiscoPosViagem = dadosDiscoPosViagem?.chaves?.['freiburg-memoria-v1'] ? JSON.parse(dadosDiscoPosViagem.chaves['freiburg-memoria-v1']) : null

    passos.trocaCidadeOffline = {
      ok: viajou === true
        && trStras.estado === 'pronto'
        && stStras.cityId === 'strasbourg'
        && stStras.memCity === 'strasbourg'
        && memDiscoPosViagem?.hero?.city === 'strasbourg',
      viajou,
      estadoTransicao: trStras.estado,
      cityId: stStras.cityId,
      memCityLocalStorage: stStras.memCity,
      memCityDisco: memDiscoPosViagem?.hero?.city ?? null,
    }
    console.log(`[${spec.nome}] 5/6 viagem strasbourg: ok=${passos.trocaCidadeOffline.ok} em ${((Date.now() - t0) / 1000).toFixed(1)}s`)
    if (!passos.trocaCidadeOffline.ok) falhas.push(`trocaCidadeOffline falhou: ${JSON.stringify(passos.trocaCidadeOffline)}`)

    // 6A) Reabertura normal de sessão (fecha página, abre nova no mesmo BrowserContext sem ?cidade=)
    await page.close()
    const pageReabrirA = await ctx.newPage()
    anexarListeners(pageReabrirA)
    await pageReabrirA.goto(srv.base)
    const trA = await esperarTransicaoPronta(pageReabrirA)
    await pageReabrirA.waitForFunction(() => document.querySelector('#transicao')?.hidden === true, null, { timeout: 20_000, polling: 200 }).catch(() => {})
    const inicioVisA = await pageReabrirA.evaluate(() => Boolean(document.querySelector('#inicio') && !document.querySelector('#inicio').hidden))
    if (inicioVisA) {
      await clicarSeletor(pageReabrirA, '#inicio [data-start-action="continue"], #inicio .levels button[data-l="A1"]', clickOpts)
    }
    await pageReabrirA.waitForFunction(() => window.__fb?.game?.()?.city.id === 'strasbourg', null, { timeout: 60_000, polling: 200 })
    await fecharPainelMissaoSeAberto(pageReabrirA, clickOpts)
    const stA = await lerEstadoJogo(pageReabrirA)
    passos.reaberturaSessaoA = {
      ok: trA.estado === 'pronto'
        && stA.cityId === 'strasbourg'
        && stA.level === 'A1'
        && stA.savedVocabCount >= stDepoisProgresso.savedVocabCount,
      cityId: stA.cityId,
      level: stA.level,
      savedVocabCount: stA.savedVocabCount,
      savedVocabTerms: stA.savedVocabTerms,
    }
    console.log(`[${spec.nome}] 6A/6 reabertura sessao: ok=${passos.reaberturaSessaoA.ok} cidade=${stA.cityId} vocab=${stA.savedVocabCount} em ${((Date.now() - t0) / 1000).toFixed(1)}s`)
    if (!passos.reaberturaSessaoA.ok) falhas.push(`reaberturaSessaoA falhou: ${JSON.stringify(passos.reaberturaSessaoA)}`)

    await descarregarBridge(pageReabrirA, arquivoDadosLocais)
    await pageReabrirA.close()
    await ctx.close()
    ctx = null

    // 6B) Simulação de atualização do app (WebKit limpa localStorage, Application Support/dados-locais-v1.json permanece!)
    const dadosDoDisco = JSON.parse(readFileSync(arquivoDadosLocais, 'utf8'))
    const ctxB = await browser.newContext(spec.contextOptions)
    ctx = ctxB
    await instalarContextoApple(ctxB, {
      origin: srv.origin,
      plataforma: spec.plataforma,
      perfil: spec.perfil,
      dadosIniciais: dadosDoDisco,
      aoMensagemBridge: msg => aplicarMensagemBridge(msg, arquivoDadosLocais),
      requisicoesExternas,
    })
    const pageReabrirB = await ctxB.newPage()
    anexarListeners(pageReabrirB)
    await pageReabrirB.goto(srv.base)
    const trB = await esperarTransicaoPronta(pageReabrirB)
    await pageReabrirB.waitForFunction(() => document.querySelector('#transicao')?.hidden === true, null, { timeout: 20_000, polling: 200 }).catch(() => {})
    const inicioVisB = await pageReabrirB.evaluate(() => Boolean(document.querySelector('#inicio') && !document.querySelector('#inicio').hidden))
    if (inicioVisB) {
      await clicarSeletor(pageReabrirB, '#inicio [data-start-action="continue"], #inicio .levels button[data-l="A1"]', clickOpts)
    }
    await pageReabrirB.waitForFunction(() => window.__fb?.game?.()?.city.id === 'strasbourg', null, { timeout: 60_000, polling: 200 })
    await fecharPainelMissaoSeAberto(pageReabrirB, clickOpts)
    const stB = await lerEstadoJogo(pageReabrirB)
    const freiburgProgressoPreservado = await pageReabrirB.evaluate(() => {
      const mem = JSON.parse(localStorage.getItem('freiburg-memoria-v1') ?? '{}')
      const worldFlags = mem?.world?.freiburg?.flags ?? []
      const progFlags = mem?.progresso?.freiburg?.flags ?? []
      return worldFlags.includes('item:Brezel') || progFlags.includes('item:Brezel')
    })

    const chavesRecuperadas = await pageReabrirB.evaluate(chaves =>
      Object.fromEntries(Object.keys(chaves).map(k => [k, localStorage.getItem(k) === chaves[k]])), dadosDoDisco.chaves)
    const preferenciasEConversa = Object.keys(dadosDoDisco.chaves).filter(k => k !== 'freiburg-memoria-v1').sort()
    passos.reaberturaPosAtualizacaoB = {
      ok: trB.estado === 'pronto'
        && stB.cityId === 'strasbourg'
        && stB.level === 'A1'
        && stB.savedVocabCount >= stDepoisProgresso.savedVocabCount
        && stB.hasConversaStorage
        && freiburgProgressoPreservado && preferenciasEConversa.every(k => chavesRecuperadas[k]),
      chavesHidratadasDoDisco: Object.keys(dadosDoDisco.chaves).sort(),
      chavesRecuperadasIdenticas: preferenciasEConversa.filter(k => chavesRecuperadas[k]),
      cityId: stB.cityId,
      level: stB.level,
      savedVocabCount: stB.savedVocabCount,
      hasConversaStorage: stB.hasConversaStorage,
      freiburgProgressoPreservado,
    }
    console.log(`[${spec.nome}] 6B/6 pos-atualizacao: ok=${passos.reaberturaPosAtualizacaoB.ok} cidade=${stB.cityId} vocab=${stB.savedVocabCount} em ${((Date.now() - t0) / 1000).toFixed(1)}s`)
    if (!passos.reaberturaPosAtualizacaoB.ok) falhas.push(`reaberturaPosAtualizacaoB falhou: ${JSON.stringify(passos.reaberturaPosAtualizacaoB)}`)

    await pageReabrirB.close()
  } catch (err) {
    falhas.push(err instanceof Error ? err.message : String(err))
  } finally {
    if (ctx) await ctx.close().catch(() => {})
    srv.server.close()
    rmSync(appSupportDir, { recursive: true, force: true })
  }

  if (pageErrors.length > 0) falhas.push(`pageErrors (${pageErrors.length}): ${pageErrors.join(' | ')}`)
  if (consoleErrors.length > 0) falhas.push(`consoleErrors (${consoleErrors.length}): ${consoleErrors.join(' | ')}`)
  if (requisicoesExternas.length > 0) falhas.push(`requisicoesExternas (${requisicoesExternas.length}): ${requisicoesExternas.join(', ')}`)
  if (srv.stats.status404.length > 0) falhas.push(`assets404 (${srv.stats.status404.length}): ${srv.stats.status404.join(', ')}`)

  return {
    nome: spec.nome,
    plataforma: spec.plataforma,
    perfil: spec.perfil,
    bundleDir: spec.bundleRel,
    bundleSha256: JSON.parse(readFileSync(join(spec.bundleDir, 'apple-bundle-manifest.json'), 'utf8')).totais.sha256,
    modoCompatibilidadePreMergeT1: false,
    runtimeT1Integrado,
    duracaoMs: Date.now() - t0,
    ok: falhas.length === 0,
    falhas,
    rede: {
      requisicoesLocais: srv.stats.totalRequisicoes,
      requisicoesExternas,
      apiOffline503: srv.stats.apiOffline503,
      console503ApiEsperados,
      assets404: srv.stats.status404,
    },
    erros: {
      pageErrors,
      consoleErrors,
    },
    passos,
  }
}

async function main() {
  const args = process.argv.slice(2)
  const saidaJson = args.includes('--json') ? args[args.indexOf('--json') + 1] : null
  const filtroPerfil = args.includes('--perfil') ? args[args.indexOf('--perfil') + 1] : null
  const macBundle = join(ROOT, 'dist-apple/macos/web')
  const iosBundle = join(ROOT, 'dist-apple/ios/web')

  const todosPerfis = [
    {
      nome: 'macos-desktop',
      plataforma: 'macos',
      perfil: 'desktop',
      mobile: false,
      esperadoPerfilLeve: false,
      bundleDir: macBundle,
      bundleRel: 'dist-apple/macos/web',
      contextOptions: { viewport: { width: 800, height: 700 }, serviceWorkers: 'block' },
    },
    {
      nome: 'iphone-13-leve',
      plataforma: 'ios',
      perfil: 'leve',
      mobile: true,
      esperadoPerfilLeve: true,
      bundleDir: iosBundle,
      bundleRel: 'dist-apple/ios/web',
      contextOptions: { ...devices['iPhone 13'], serviceWorkers: 'block' },
    },
  ]
  const perfis = filtroPerfil
    ? todosPerfis.filter(p => p.plataforma === filtroPerfil || p.nome === filtroPerfil)
    : todosPerfis
  if (perfis.length === 0) throw new Error(`Perfil inválido para --perfil: ${filtroPerfil}`)

  const executablePath = resolveExecutable()
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    args: ['--autoplay-policy=no-user-gesture-required'],
  })

  const resultados = []
  try {
    for (const spec of perfis) {
      let r
      try { r = await validarPerfil(browser, spec) }
      catch (err) {
        r = { nome: spec.nome, plataforma: spec.plataforma, perfil: spec.perfil, ok: false,
          duracaoMs: 0, runtimeT1Integrado: bundleTemRuntimeT1(spec.bundleDir), falhas: [String(err)],
          rede: { requisicoesExternas: [], apiOffline503: 0 }, erros: { pageErrors: [] } }
      }
      resultados.push(r)
      console.log(
        `${r.ok ? 'OK   ' : 'FALHA'} ${r.nome} (${(r.duracaoMs / 1000).toFixed(1)}s) ` +
        `t1=${r.runtimeT1Integrado} ext=${r.rede.requisicoesExternas.length} ` +
        `pageErr=${r.erros.pageErrors.length} api503=${r.rede.apiOffline503}`,
      )
      for (const f of r.falhas) console.error(`  - ${f}`)
    }
  } finally {
    await browser.close()
  }

  const relatorio = {
    versao: 1,
    geradoEm: new Date().toISOString(),
    ambiente: {
      sistemaOperacional: process.platform,
      navegador: 'Chromium headless (Playwright; zero capturas de tela)',
      host: 'HTTP loopback + bridge v1 simulados; não WKWebView nem compilação/assinatura Apple',
    },
    ok: resultados.every(r => r.ok),
    perfis: resultados,
  }

  if (saidaJson) {
    const absOut = resolve(ROOT, saidaJson)
    mkdirSync(dirname(absOut), { recursive: true })
    writeFileSync(absOut, JSON.stringify(relatorio, null, 2) + '\n')
  }

  process.exit(relatorio.ok ? 0 : 1)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(err => {
  console.error(`ERRO validar-offline-apple: ${err instanceof Error ? err.stack || err.message : String(err)}`)
  process.exit(1)
})
