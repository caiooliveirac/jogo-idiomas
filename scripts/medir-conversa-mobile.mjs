// Auditoria numérica da UX de conversa (#759 / missão #737) em 390×844 e 1440×900.
// Sobe dist/ localmente e executa em Playwright headless EXCLUSIVAMENTE para medições numéricas
// de DOM/CSS/console — ZERO capturas de tela e ZERO análise de imagem por IA (regra do Caio, 05/12/2026).
//
// Mede em cada viewport:
//  1. 0 painéis abertos na entrada da cidade;
//  2. 0 painéis abertos ao andar perto de um morador (sem gesto do jogador);
//  3. Cena (#dialogo): menor fontSize de leitura (>= 14 px), menor fala do morador (>= 16 px),
//     menor alvo tocável (>= 44 px), campo de resposta dentro do viewport visível e cena/morador visível;
//  4. Conversa livre (#conversaLivre / .cl): menor fontSize (>= 14 px / >= 16 px fala), menor alvo (>= 44 px),
//     <= 1 sub-painel aberto ao alternar ajuda/cidade/caderno, campo no viewport e cena/morador visível;
//  5. Escala de letra em 3 passos (data-letra="padrao" | "grande" | "maior");
//  6. 0 erros de console / página.
//
// Uso:
//   node scripts/medir-conversa-mobile.mjs [--dist dist] [--cidade freiburg] [--nivel A1] [--json saida.json]

import { createReadStream, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, isAbsolute, join, normalize, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

export const VIEWPORTS_CONVERSA = Object.freeze([
  Object.freeze({ id: 'mobile', largura: 390, altura: 844, mobile: true, hasTouch: true, deviceScaleFactor: 2 }),
  Object.freeze({ id: 'desktop', largura: 1440, altura: 900, mobile: false, hasTouch: false, deviceScaleFactor: 1 }),
])

export const LIMIARES_UX = Object.freeze({
  leituraMinPx: 14,
  falaMinPx: 16,
  alvoMinPx: 44,
  maxSubpaineis: 1,
  margemCenaMinPx: 80,
})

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

const NIVEIS_VALIDOS = new Set(['A1', 'A2', 'B1'])

const arred1 = n => Math.round(n * 10) / 10

export function parseArgs(argv = process.argv.slice(2)) {
  const opts = {
    dist: 'dist',
    cidade: 'freiburg',
    nivel: 'A1',
    json: null,
    timeoutMs: 120_000,
    viewports: ['mobile', 'desktop'],
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--dist' && argv[i + 1]) { opts.dist = argv[++i]; continue }
    if (a.startsWith('--dist=')) { opts.dist = a.slice('--dist='.length); continue }
    if (a === '--cidade' && argv[i + 1]) { opts.cidade = argv[++i]; continue }
    if (a.startsWith('--cidade=')) { opts.cidade = a.slice('--cidade='.length); continue }
    if (a === '--nivel' && argv[i + 1]) { opts.nivel = argv[++i]; continue }
    if (a.startsWith('--nivel=')) { opts.nivel = a.slice('--nivel='.length); continue }
    if (a === '--json' && argv[i + 1]) { opts.json = argv[++i]; continue }
    if (a.startsWith('--json=')) { opts.json = a.slice('--json='.length); continue }
    if (a === '--timeout' && argv[i + 1]) { opts.timeoutMs = Number(argv[++i]) || opts.timeoutMs; continue }
    if (a === '--so-mobile') { opts.viewports = ['mobile']; continue }
    if (a === '--so-desktop') { opts.viewports = ['desktop']; continue }
  }
  if (!NIVEIS_VALIDOS.has(opts.nivel)) {
    throw new Error(`--nivel inválido: "${opts.nivel}" (use A1, A2 ou B1)`)
  }
  return opts
}

/** Verifica se um retângulo (DOMRect) está integralmente dentro do viewport visível. */
export function retanguloNoViewport(rect, viewport, toleranciaPx = 1) {
  if (!rect || !viewport) return false
  if (!(rect.width > 0 && rect.height > 0)) return false
  return rect.left >= -toleranciaPx
    && rect.top >= -toleranciaPx
    && rect.right <= viewport.largura + toleranciaPx
    && rect.bottom <= viewport.altura + toleranciaPx
}

/** Verifica se o painel deixa a cena/morador visível (folha de baixo no celular, lateral/compacto no desktop). */
export function cenaVisivelComPainel(painelRect, viewport, limiares = LIMIARES_UX) {
  if (!painelRect || !viewport) return false
  if (viewport.mobile) {
    return painelRect.top >= limiares.margemCenaMinPx
  }
  const margemTopo = painelRect.top
  const margemEsquerda = painelRect.left
  const margemDireita = viewport.largura - painelRect.right
  return margemTopo >= limiares.margemCenaMinPx
    || margemEsquerda >= limiares.margemCenaMinPx
    || margemDireita >= limiares.margemCenaMinPx
}

/** Resume a medição numérica de um painel (#dialogo ou #conversaLivre) sem depender do DOM. */
export function resumirMedicaoPainel(amostra, viewport, limiares = LIMIARES_UX) {
  const textos = (amostra?.textos ?? []).filter(t => Number.isFinite(t.fontSize) && t.fontSize > 0)
  const falas = textos.filter(t => t.fala)
  const alvos = (amostra?.alvos ?? []).filter(a => Number.isFinite(a.width) && Number.isFinite(a.height))

  const menorLeituraPx = textos.length ? arred1(Math.min(...textos.map(t => t.fontSize))) : 0
  const menorFalaPx = falas.length ? arred1(Math.min(...falas.map(t => t.fontSize))) : 0

  const textosAbaixoPiso = textos
    .filter(t => t.fontSize < limiares.leituraMinPx - 0.05)
    .map(t => ({ seletor: t.seletor, fontSize: arred1(t.fontSize), texto: t.texto ?? '' }))

  const falasAbaixoPiso = falas
    .filter(t => t.fontSize < limiares.falaMinPx - 0.05)
    .map(t => ({ seletor: t.seletor, fontSize: arred1(t.fontSize), texto: t.texto ?? '' }))

  const alvosAbaixoPiso = []
  let menorAlvoLarguraPx = Infinity
  let menorAlvoAlturaPx = Infinity
  for (const a of alvos) {
    if (a.height < menorAlvoAlturaPx) menorAlvoAlturaPx = a.height
    if (a.width < menorAlvoLarguraPx) menorAlvoLarguraPx = a.width
    const falhaAltura = a.height < limiares.alvoMinPx - 0.05
    const falhaLargura = a.width < limiares.alvoMinPx - 0.05
    if (falhaAltura || falhaLargura) {
      alvosAbaixoPiso.push({
        seletor: a.seletor,
        tag: a.tag,
        width: arred1(a.width),
        height: arred1(a.height),
      })
    }
  }

  const menorLargura = Number.isFinite(menorAlvoLarguraPx) ? arred1(menorAlvoLarguraPx) : 0
  const menorAltura = Number.isFinite(menorAlvoAlturaPx) ? arred1(menorAlvoAlturaPx) : 0
  const menorAlvoPx = alvos.length ? Math.min(menorLargura || menorAltura, menorAltura) : 0

  return {
    aberto: Boolean(amostra?.aberto),
    totalTextos: textos.length,
    totalFalas: falas.length,
    totalAlvos: alvos.length,
    menorLeituraPx,
    menorFalaPx,
    menorAlvoLarguraPx: menorLargura,
    menorAlvoAlturaPx: menorAltura,
    menorAlvoPx,
    textosAbaixoPiso,
    falasAbaixoPiso,
    alvosAbaixoPiso,
    subpaineisAbertos: amostra?.subpaineisAbertos ?? 0,
    maxSubpaineisObservados: amostra?.maxSubpaineisObservados ?? (amostra?.subpaineisAbertos ?? 0),
    maxCamposObservados: amostra?.maxCamposObservados ?? amostra?.campos ?? 0,
    maxMicsObservados: amostra?.maxMicsObservados ?? amostra?.mics ?? 0,
    campoDentroViewport: retanguloNoViewport(amostra?.campoRect, viewport) && amostra?.campoVisivel !== false,
    falaVisivel: amostra?.falaVisivel ?? false,
    respostasVisiveis: amostra?.respostasVisiveis ?? 0,
    respostasTotal: amostra?.respostasTotal ?? 0,
    focoAutomatico: amostra?.focoAutomatico ?? false,
    cenaVisivel: cenaVisivelComPainel(amostra?.painelRect, viewport, limiares),
    painelRect: amostra?.painelRect ?? null,
    campoRect: amostra?.campoRect ?? null,
  }
}

/** Avalia todos os critérios objetivos da régua UX nos viewports medidos. */
export function avaliarInvariantesConversa(relatorio, limiares = LIMIARES_UX) {
  const detalhes = []
  const add = (viewportId, id, ok, detalhe) => {
    detalhes.push({ viewport: viewportId, id, ok: Boolean(ok), detalhe })
  }

  for (const vp of relatorio?.viewports ?? []) {
    const id = vp.viewport?.id ?? 'desconhecido'
    if (vp.erro) add(id, 'percursoCompleto', false, vp.erro)
    add(id, 'zeroPaineisNaEntrada', (vp.entrada?.paineisAbertos ?? -1) === 0, `paineisAbertos=${vp.entrada?.paineisAbertos ?? 'n/a'}`)
    add(id, 'zeroPaineisAoAndarPerto', (vp.pertoMorador?.paineisAbertos ?? -1) === 0, `paineisAbertos=${vp.pertoMorador?.paineisAbertos ?? 'n/a'}`)

    if (vp.cena) {
      add(id, 'cenaAberta', vp.cena.aberto === true, `aberto=${vp.cena.aberto}`)
      add(id, 'cenaPisoLeitura14px', vp.cena.menorLeituraPx >= limiares.leituraMinPx && vp.cena.textosAbaixoPiso.length === 0, `menor=${vp.cena.menorLeituraPx}px, violacoes=${vp.cena.textosAbaixoPiso.length}`)
      add(id, 'cenaPisoFala16px', vp.cena.menorFalaPx >= limiares.falaMinPx && vp.cena.falasAbaixoPiso.length === 0, `menor=${vp.cena.menorFalaPx}px, violacoes=${vp.cena.falasAbaixoPiso.length}`)
      add(id, 'cenaAlvos44px', vp.cena.totalAlvos > 0 && vp.cena.alvosAbaixoPiso.length === 0, `menor=${vp.cena.menorAlvoPx}px, violacoes=${vp.cena.alvosAbaixoPiso.length}`)
      add(id, 'cenaCampoNoViewport', vp.cena.campoDentroViewport === true, `campoRect=${JSON.stringify(vp.cena.campoRect)}`)
      add(id, 'cenaMoradorVisivel', vp.cena.cenaVisivel === true, `painelRect=${JSON.stringify(vp.cena.painelRect)}`)
      add(id, 'cenaMaxUmSubpainel', vp.cena.maxSubpaineisObservados <= limiares.maxSubpaineis, `maxSubpaineis=${vp.cena.maxSubpaineisObservados}`)
    } else {
      add(id, 'cenaAberta', false, 'medição da cena ausente')
    }

    if (vp.conversaLivre) {
      add(id, 'livreAberta', vp.conversaLivre.aberto === true, `aberto=${vp.conversaLivre.aberto}`)
      add(id, 'livrePisoLeitura14px', vp.conversaLivre.menorLeituraPx >= limiares.leituraMinPx && vp.conversaLivre.textosAbaixoPiso.length === 0, `menor=${vp.conversaLivre.menorLeituraPx}px, violacoes=${vp.conversaLivre.textosAbaixoPiso.length}`)
      add(id, 'livrePisoFala16px', vp.conversaLivre.menorFalaPx >= limiares.falaMinPx && vp.conversaLivre.falasAbaixoPiso.length === 0, `menor=${vp.conversaLivre.menorFalaPx}px, violacoes=${vp.conversaLivre.falasAbaixoPiso.length}`)
      add(id, 'livreAlvos44px', vp.conversaLivre.totalAlvos > 0 && vp.conversaLivre.alvosAbaixoPiso.length === 0, `menor=${vp.conversaLivre.menorAlvoPx}px, violacoes=${vp.conversaLivre.alvosAbaixoPiso.length}`)
      add(id, 'livreMaxUmSubpainel', vp.conversaLivre.maxSubpaineisObservados <= limiares.maxSubpaineis, `maxSubpaineis=${vp.conversaLivre.maxSubpaineisObservados}`)
      add(id, 'livreCampoNoViewport', vp.conversaLivre.campoDentroViewport === true, `campoRect=${JSON.stringify(vp.conversaLivre.campoRect)}`)
      add(id, 'livreMoradorVisivel', vp.conversaLivre.cenaVisivel === true, `painelRect=${JSON.stringify(vp.conversaLivre.painelRect)}`)
    } else {
      add(id, 'livreAberta', false, 'medição da conversa livre ausente')
    }

    if (vp.escalaLetra) {
      const { padrao, grande, maior } = vp.escalaLetra
      add(
        id,
        'escalaLetra3Passos',
        padrao >= limiares.falaMinPx && grande > padrao && maior > grande,
        `padrao=${padrao}px, grande=${grande}px, maior=${maior}px`,
      )
    }

    for (const [nome, painel] of [['cena', vp.cena], ['livre', vp.conversaLivre]]) {
      if (!painel) continue
      add(id, nome + 'BarraUnica', painel.maxCamposObservados === 1 && painel.maxMicsObservados <= 1, `campos=${painel.maxCamposObservados}, mics=${painel.maxMicsObservados}`)
      add(id, nome + 'SemFocoAutomatico', !painel.focoAutomatico, `foco=${painel.focoAutomatico}`)
      add(id, nome + 'FalaVisivel', painel.falaVisivel, `falaVisivel=${painel.falaVisivel}`)
    }
    if (relatorio.nivel === 'A1' && vp.conversaLivre) {
      const { respostasTotal, respostasVisiveis } = vp.conversaLivre
      add(id, 'livreRespostasA1Visiveis', respostasTotal >= 2 && respostasTotal <= 3 && respostasVisiveis === respostasTotal, `visíveis=${respostasVisiveis}/${respostasTotal}`)
    }
    add(id, 'zeroErrosConsole', (vp.errosConsole?.length ?? 0) === 0, `${vp.errosConsole?.length ?? 0} erro(s)`)
  }

  const falhas = detalhes.filter(d => !d.ok).map(d => `[${d.viewport}] ${d.id}: ${d.detalhe}`)
  return {
    aprovado: detalhes.length > 0 && falhas.length === 0,
    totalInvariantes: detalhes.length,
    falhas,
    detalhes,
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
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    if (url.pathname === '/favicon.ico') {
      res.writeHead(204)
      res.end()
      return
    }
    // Endpoints de API não rodam no servidor estático local: devolve 200 {} para o cliente cair no motor local sem erro de console.
    if (url.pathname.startsWith('/jogo/api/')) {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
      res.end('{}')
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
    res.writeHead(200, {
      'content-type': MIME_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': String(stat.size),
      'cache-control': 'max-age=3600',
    })
    createReadStream(file).pipe(res)
  })

  return {
    iniciar: () => new Promise((ok, err) => {
      server.once('error', err)
      server.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${server.address().port}/jogo/`))
    }),
    fechar: () => new Promise(ok => server.close(() => ok())),
  }
}

async function esperarFrames(page, n = 6) {
  await page.evaluate(qtd => new Promise(res => {
    let i = 0
    const passo = () => { if (++i >= qtd) res(); else requestAnimationFrame(passo) }
    requestAnimationFrame(passo)
  }), n)
}

async function contarPaineisAbertos(page) {
  return page.evaluate(() => {
    const sels = ['#inicio', '#fim', '#missao', '#dialogo', '#conversaLivre', '#ficha', '#guia', '#menu', '#encomenda', '#descoberta', '#vocab-painel', '#pratica-painel', '#interior-painel']
    const abertos = []
    for (const sel of sels) {
      const el = document.querySelector(sel)
      if (!el || el.hidden) continue
      const cs = getComputedStyle(el)
      if (cs.display !== 'none' && cs.visibility !== 'hidden') abertos.push(sel)
    }
    return { paineisAbertos: abertos.length, abertos }
  })
}

async function coletarAmostraPainel(page, raizSel, falaSel, campoSel) {
  return page.evaluate(({ rSel, fSel, cSel }) => {
    const raiz = document.querySelector(rSel)
    const visivel = el => {
      if (!el || el.hidden) return false
      if (el.closest('[hidden], [aria-hidden="true"], .sr-only')) return false
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden') return false
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    }
    if (!raiz || !visivel(raiz)) return { aberto: false, textos: [], alvos: [], subpaineisAbertos: 0, painelRect: null, campoRect: null }

    const desc = el => {
      const id = el.id ? `#${el.id}` : ''
      const cls = typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''
      return `${el.tagName.toLowerCase()}${id}${cls}`
    }

    const textos = []
    const vistos = new Set()
    const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
    let node
    while ((node = walker.nextNode())) {
      const txt = (node.nodeValue || '').trim()
      if (!txt || !/[\p{L}\p{N}]/u.test(txt)) continue
      const el = node.parentElement
      if (!el || vistos.has(el) || !visivel(el)) continue
      vistos.add(el)
      const fs = parseFloat(getComputedStyle(el).fontSize)
      textos.push({
        seletor: desc(el),
        fontSize: fs,
        fala: Boolean(el.matches(fSel) || el.closest(fSel)),
        texto: txt.slice(0, 40),
      })
    }

    const alvos = []
    for (const el of raiz.querySelectorAll('button:not([disabled]), summary, a[href], input:not([type="hidden"])')) {
      if (!visivel(el)) continue
      const r = el.getBoundingClientRect()
      alvos.push({ seletor: desc(el), tag: el.tagName.toLowerCase(), width: r.width, height: r.height })
    }

    const subpaineis = [...raiz.querySelectorAll('[data-subpainel]')].filter(el => el !== raiz && visivel(el)).length
    const pRect = raiz.getBoundingClientRect()
    const campo = raiz.querySelector(cSel)
    const cRect = campo && visivel(campo) ? campo.getBoundingClientRect() : null
    // Um retângulo no viewport ainda pode estar recortado por um ancestral com overflow.
    const visivelIntegral = el => {
      if (!visivel(el)) return false
      const r = el.getBoundingClientRect()
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) return false
      for (let pai = el.parentElement; pai && pai !== document.body; pai = pai.parentElement) {
        const cs = getComputedStyle(pai)
        const p = pai.getBoundingClientRect()
        if (cs.overflowX !== 'visible' && (r.left < p.left - 1 || r.right > p.right + 1)) return false
        if (cs.overflowY !== 'visible' && (r.top < p.top - 1 || r.bottom > p.bottom + 1)) return false
      }
      return true
    }
    const respostas = [...raiz.querySelectorAll('.escolha[data-c], .cl-chips [data-s]')].filter(visivel)
    const toObj = r => (r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } : null)

    return {
      aberto: true,
      textos,
      alvos,
      subpaineisAbertos: subpaineis,
      campos: [...raiz.querySelectorAll('input:not([type="hidden"]), textarea')].filter(visivel).length,
      mics: [...raiz.querySelectorAll('.mic, .cl-mic, .npc-ask-mic')].filter(visivel).length,
      campoVisivel: visivelIntegral(campo),
      falaVisivel: [...raiz.querySelectorAll(fSel)].some(visivelIntegral),
      respostasTotal: respostas.length,
      respostasVisiveis: respostas.filter(visivelIntegral).length,
      focoAutomatico: Boolean(campo && document.activeElement === campo),
      painelRect: toObj(pRect),
      campoRect: toObj(cRect),
    }
  }, { rSel: raizSel, fSel: falaSel, cSel: campoSel })
}

async function medirViewport(browser, baseUrl, opts, vp) {
  const context = await browser.newContext({
    viewport: { width: vp.largura, height: vp.altura },
    isMobile: vp.mobile,
    hasTouch: vp.hasTouch,
    deviceScaleFactor: vp.deviceScaleFactor,
  })
  const page = await context.newPage()
  const errosConsole = []
  const parcial = { viewport: vp, errosConsole }
  page.on('pageerror', err => errosConsole.push(`pageerror: ${err.message}`))
  page.on('console', msg => { if (msg.type() === 'error') errosConsole.push(`console: ${msg.text()}`) })

  try {
    const url = `${baseUrl}?cidade=${encodeURIComponent(opts.cidade)}&nivel=${encodeURIComponent(opts.nivel)}&semente=0&leve=1`
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: opts.timeoutMs })
    await page.waitForFunction(() => window.__fb?.transitionState?.()?.estado === 'pronto' && window.__fb.game()?.state.phase === 'explorar', null, { timeout: opts.timeoutMs, polling: 50 })
    await esperarFrames(page, 3)

    // 1. Entrada limpa (0 painéis abertos)
    const entrada = await contarPaineisAbertos(page)
    parcial.entrada = entrada

    // 2. Andar perto de um morador (sem gesto do jogador -> 0 painéis abertos)
    const npcAlvo = await page.evaluate(() => {
      const g = window.__fb?.game?.()
      if (!g) return null
      const npc = g.city.npcs.find(n => n.node && g.city.dialog?.[g.state.level]?.[n.node]) ?? g.city.npcs[0]
      if (!npc) return null
      g.state.player.x = npc.at.x
      g.state.player.z = npc.at.z + 0.4
      g.state.target = null
      g.state.route = []
      g.state.activeNpcFocus = null
      return npc.id
    })
    await esperarFrames(page, 3)
    const pertoMorador = await contarPaineisAbertos(page)
    parcial.pertoMorador = pertoMorador

    // 3. Abrir cena (#dialogo) pelo botão de convite (#acao)
    // Convite e botão são atualizados no frame do jogo; aguardar os dois evita
    // perder o clique em WebGL por software ou aceitar um convite livre.
    await page.waitForFunction(() => {
      const btn = document.querySelector('#acao')
      const convite = window.__fb?.game?.()?.state.convite
      if (!(btn instanceof HTMLElement) || btn.hidden || !convite || convite.livre) return false
      btn.click()
      return true
    }, null, { timeout: 60_000, polling: 50 })
    await page.waitForFunction(() => {
      const d = document.querySelector('#dialogo')
      return Boolean(d && !d.hidden)
    }, null, { timeout: 60_000, polling: 50 })
    await esperarFrames(page, 4)

    const amostraCena = await coletarAmostraPainel(page, '#dialogo', '.fala .de', 'form.livre input')
    // Clicamos no DOM visível, sem exigir frames consecutivos de estabilidade
    // do renderer 3D (a régua mede layout, não latência de interação).
    const clicar = async sel => {
      await page.evaluate(seletor => {
        const el = document.querySelector(seletor)
        if (!(el instanceof HTMLElement) || el.closest('[hidden]') || el.matches(':disabled') ||
            getComputedStyle(el).visibility === 'hidden' || !el.getClientRects().length) {
          throw new Error(`Controle não visível: ${seletor}`)
        }
        el.click()
      }, sel)
    }
    const checarSub = async (sel, amostra, raizSel, falaSel, campoSel, esperado = 1) => {
      await clicar(sel)
      const nova = await coletarAmostraPainel(page, raizSel, falaSel, campoSel)
      if (nova.subpaineisAbertos !== esperado) throw new Error(`${sel}: ${nova.subpaineisAbertos} sub-painéis, esperado ${esperado}`)
      amostra.maxSubpaineisObservados = Math.max(amostra.maxSubpaineisObservados ?? amostra.subpaineisAbertos, nova.subpaineisAbertos)
      amostra.maxCamposObservados = Math.max(amostra.maxCamposObservados ?? amostra.campos, nova.campos)
      amostra.maxMicsObservados = Math.max(amostra.maxMicsObservados ?? amostra.mics, nova.mics)
    }
    parcial.cena = resumirMedicaoPainel(amostraCena, vp)
    const checarCena = (sel, esperado) => checarSub(sel, amostraCena, '#dialogo', '.fala .de', 'form.livre input, .npc-ask-input', esperado)
    await checarCena('#dialogo [data-dialogo-mais]')
    await checarCena('#dialogo [data-abrir-subpainel="perguntar"]')
    await checarCena('#dialogo [data-fechar-subpainel]', 0)
    const cena = resumirMedicaoPainel(amostraCena, vp)
    parcial.cena = cena

    // Medir as 3 escalas de letra na fala da cena (padrao / grande / maior)
    const escalaLetra = await page.evaluate(() => {
      const medir = tam => {
        document.documentElement.setAttribute('data-letra', tam)
        const el = document.querySelector('#dialogo .fala .de')
        return el ? Math.round(parseFloat(getComputedStyle(el).fontSize) * 100) / 100 : 0
      }
      const res = { padrao: medir('padrao'), grande: medir('grande'), maior: medir('maior') }
      document.documentElement.setAttribute('data-letra', 'padrao')
      return res
    })
    parcial.escalaLetra = escalaLetra

    // Fecha a cena
    await clicar('#dialogo .dialogo-fechar')
    await esperarFrames(page, 4)

    // 4. Abrir conversa livre (.cl) via convite livre aceito (mesmo caminho do botão 💬)
    await page.evaluate(idNpc => {
      const g = window.__fb?.game?.()
      if (!g) return
      g.state.conviteLivreAceito = idNpc || 'hug'
    }, npcAlvo)
    await page.waitForFunction(() => Boolean(document.querySelector('#conversaLivre .cl-falas .cl-orig')), null, { timeout: 60_000, polling: 50 })
    await esperarFrames(page, 4)

    const amostraLivre = await coletarAmostraPainel(page, '#conversaLivre', '.cl-balao .cl-orig', 'form.cl-form input')
    parcial.conversaLivre = resumirMedicaoPainel(amostraLivre, vp)

    // Alterna sub-painéis (ajuda -> cidade -> caderno -> fecha) garantindo <= 1 aberto
    const checarLivre = sel => checarSub(sel, amostraLivre, '#conversaLivre', '.cl-balao .cl-orig', 'form.cl-form input, .npc-ask-input, .cl-ap-form input')
    await checarLivre('#conversaLivre .cl-ajuda-btn')
    await checarLivre('#conversaLivre .cl-abrir-cidade')
    await checarLivre('#conversaLivre .cl-caderno-btn')

    const conversaLivre = resumirMedicaoPainel(amostraLivre, vp)
    parcial.conversaLivre = conversaLivre

    await clicar('#conversaLivre .cl-fechar')
    await esperarFrames(page, 2)

    return { viewport: vp, entrada, pertoMorador, cena, conversaLivre, escalaLetra, errosConsole }
  } catch (err) {
    return { ...parcial, erro: String(err?.message ?? err) }
  } finally {
    await context.close()
  }
}

export async function executarAuditoriaConversa(opts = parseArgs()) {
  const distDir = isAbsolute(opts.dist) ? opts.dist : resolve(ROOT, opts.dist)
  if (!existsSync(join(distDir, 'index.html'))) {
    throw new Error(`dist ausente em ${distDir}: rode npm run build antes`)
  }
  const servidor = criarServidorDist(distDir)
  const baseUrl = await servidor.iniciar()
  const browser = await chromium.launch({
    executablePath: resolveExecutable(),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })

  try {
    const viewports = []
    for (const vp of VIEWPORTS_CONVERSA) {
      if (!opts.viewports.includes(vp.id)) continue
      viewports.push(await medirViewport(browser, baseUrl, opts, vp))
    }
    const relatorio = {
      geradoEm: new Date().toISOString(),
      cidade: opts.cidade,
      nivel: opts.nivel,
      perfilGrafico: 'leve (WebGL por software; dimensões CSS inalteradas)',
      limiares: LIMIARES_UX,
      viewports,
    }
    relatorio.invariantes = avaliarInvariantesConversa(relatorio)
    if (opts.json) {
      const dest = isAbsolute(opts.json) ? opts.json : resolve(ROOT, opts.json)
      mkdirSync(dirname(dest), { recursive: true })
      writeFileSync(dest, JSON.stringify(relatorio, null, 2) + '\n')
    }
    return relatorio
  } finally {
    await browser.close()
    await servidor.fechar()
  }
}

const ehPrincipal = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href
if (ehPrincipal) {
  executarAuditoriaConversa()
    .then(rel => {
      for (const vp of rel.viewports) {
        console.log(`[${vp.viewport.id} ${vp.viewport.largura}×${vp.viewport.altura}] entrada=${vp.entrada?.paineisAbertos ?? 'n/a'} perto=${vp.pertoMorador?.paineisAbertos ?? 'n/a'} erros=${vp.errosConsole.length}`)
        for (const [nome, p] of [['cena', vp.cena], ['livre', vp.conversaLivre]]) {
          if (p) console.log(`  ${nome}: leitura=${p.menorLeituraPx}px fala=${p.menorFalaPx}px alvo=${p.menorAlvoPx}px sub=${p.maxSubpaineisObservados} campos=${p.maxCamposObservados} mics=${p.maxMicsObservados} campoVisível=${p.campoDentroViewport} falaVisível=${p.falaVisivel} respostas=${p.respostasVisiveis}/${p.respostasTotal} margemCena=${p.cenaVisivel}`)
        }
        if (vp.escalaLetra) console.log('  escalas:', vp.escalaLetra)
        if (vp.erro) console.error(vp.erro)
      }
      if (!rel.invariantes.aprovado) {
        console.error('Falhas na régua UX:\n- ' + rel.invariantes.falhas.join('\n- '))
        process.exit(1)
      }
      console.log(`OK: ${rel.invariantes.totalInvariantes} invariantes aprovados (sem capturas de tela).`)
    })
    .catch(err => {
      console.error(err?.stack || String(err))
      process.exit(1)
    })
}
