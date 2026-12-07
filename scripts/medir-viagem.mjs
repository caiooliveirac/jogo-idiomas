// Medição mobile da viagem em página (#595/#599). Serve dist/ em /jogo/, abre UMA página em perfil
// iPhone 13 e mede, só com números (sem captura de tela — regra do Caio, 05/12/2026):
//  - tempo até a 1ª interação (frio e quente) e se o #transicao só sumiu depois de pronta + 1º quadro;
//  - memória (renderer.info.memory, cache de modelos, heap JS) numa sequência de viagens com ida e volta;
//  - FPS de chegada (rAF nos primeiros segundos depois da revelação; WebGL por software se não há GPU);
//  - falha de rede (page.route abortando .glb do destino): estado de erro, Voltar e retry depois.
// Uso: npm run build && node scripts/medir-viagem.mjs [--json saida.json]
import { createServer } from 'node:http'
import { createReadStream, existsSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, devices } from 'playwright'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
const args = process.argv.slice(2)
const saidaJson = args.includes('--json') ? args[args.indexOf('--json') + 1] : null
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.css': 'text/css' }
if (!existsSync(join(dist, 'index.html'))) { console.error('sem build: rode npm run build'); process.exit(1) }

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (!url.pathname.startsWith('/jogo/')) { res.writeHead(404); return res.end() }
  const rel = normalize(decodeURIComponent(url.pathname.slice('/jogo/'.length)) || 'index.html')
  if (rel.startsWith('..')) { res.writeHead(400); return res.end() }
  const file = join(dist, rel)
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end() }
  // cache HTTP como no servidor real: a revisita (quente) não refaz o download
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'max-age=3600' })
  createReadStream(file).pipe(res)
}).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const base = `http://127.0.0.1:${server.address().port}/jogo/`

// mesma resolução de Chromium do smoke.mjs
function resolveExecutable() {
  try { const def = chromium.executablePath(); if (def && existsSync(def)) return undefined } catch { /* fallback */ }
  const dir = process.env.PLAYWRIGHT_BROWSERS_PATH
  if (!dir || !existsSync(dir)) return undefined
  for (const name of readdirSync(dir).sort().reverse()) {
    const subs = name.startsWith('chromium_headless_shell-') ? ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell']
      : name.startsWith('chromium-') ? ['chrome-linux64/chrome', 'chrome-linux/chrome'] : []
    for (const sub of subs) { const p = join(dir, name, sub); if (existsSync(p)) return p }
  }
  return undefined
}
const executablePath = resolveExecutable()
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), args: ['--enable-precise-memory-info'] })
const ctx = await browser.newContext({ ...devices['iPhone 13'] })
const page = await ctx.newPage()
const erros = []
page.on('pageerror', e => erros.push(`pageerror: ${e.message}`))
page.on('console', m => { if (m.type() === 'error') erros.push(`console: ${m.text()}`) })

const estado = () => page.evaluate(() => window.__fb?.transitionState?.() ?? null)
const memoria = () => page.evaluate(() => window.__fb?.memory?.() ?? null)
const esperarPronto = async (timeout = 120_000) => {
  await page.waitForFunction(() => { const s = window.__fb?.transitionState?.(); return s && (s.estado === 'pronto' || s.estado === 'erro') }, null, { timeout, polling: 50 })
  return estado()
}
/** FPS de chegada: rAF por `ms` logo depois da revelação. */
const fps = (ms = 3000) => page.evaluate(ms => new Promise(ok => {
  const t0 = performance.now(); let n = 0; const dts = []; let ant = t0
  const f = t => { n++; dts.push(t - ant); ant = t; if (t - t0 < ms) requestAnimationFrame(f); else { dts.sort((a, b) => a - b); ok({ fps: +(n / ((t - t0) / 1000)).toFixed(1), p95QuadroMs: +dts[Math.floor(dts.length * 0.95)].toFixed(1), quadros: n }) } }
  requestAnimationFrame(f)
}), ms)
const renderer = () => page.evaluate(() => {
  const c = document.createElement('canvas').getContext('webgl')
  const ext = c?.getExtension('WEBGL_debug_renderer_info')
  return ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (c ? c.getParameter(c.RENDERER) : 'sem webgl')
})
/** A tela sumiu só depois de pronta + 1º quadro? (a medição do fluxo registra prontaMs ≤ interacaoMs e a tela some depois) */
const coerente = s => { const m = s.medicoes.at(-1); return Boolean(m && m.ok && m.prontaMs >= 0 && m.interacaoMs >= m.prontaMs && !s.visivel) }

const r = { perfil: 'iPhone 13 (Playwright devices)', base, gpu: null, chegadas: [], memoria: [], falha: null, erros }
const viajar = async destino => {
  const t0 = Date.now()
  await page.evaluate(d => { void window.__fb.travelTo(d) }, destino)
  const s = await esperarPronto()
  const m = s.medicoes.at(-1)
  const f = s.estado === 'pronto' ? await fps(3000) : null
  const mem = await memoria()
  const item = { destino, estado: s.estado, interacaoMs: m?.interacaoMs != null ? Math.round(m.interacaoMs) : null, prontaMs: m?.prontaMs != null ? Math.round(m.prontaMs) : null, paredeMs: Date.now() - t0, transicaoSoDepoisDoQuadro: coerente(s), ...f, memoria: mem }
  r.chegadas.push(item)
  console.log(JSON.stringify(item))
  return item
}

try {
  // 1) boot frio (link direto)
  const t0 = Date.now()
  await page.goto(`${base}?cidade=freiburg&nivel=A1`)
  r.gpu = await renderer()
  const s0 = await esperarPronto()
  const m0 = s0.medicoes.at(-1)
  r.chegadas.push({ destino: 'freiburg (boot frio)', estado: s0.estado, interacaoMs: Math.round(m0.interacaoMs), prontaMs: Math.round(m0.prontaMs), paredeMs: Date.now() - t0, transicaoSoDepoisDoQuadro: coerente(s0), ...(await fps(3000)), memoria: await memoria() })
  console.log(JSON.stringify(r.chegadas.at(-1)))
  // 2) sequência: frio em cada cidade nova, depois volta (quente) e saldo zero em Freiburg
  for (const d of ['strasbourg', 'kyoto', 'freiburg', 'cairo', 'xian', 'strasbourg', 'freiburg']) await viajar(d)
  // 3) falha de rede: aborta .glb do Cairo (já visitado: o cache de modelos foi evictado; o HTTP é desligado pelo route)
  await page.route('**/*.glb', route => route.abort('internetdisconnected'))
  await ctx.setOffline(false)
  await page.evaluate(() => { void window.__fb.travelTo('kyoto') })
  const sErro = await esperarPronto()
  const htmlErro = await page.evaluate(() => {
    const el = document.querySelector('#transicao')
    return { visivel: !el.hidden, tentar: Boolean(el.querySelector('[data-transicao="tentar"]')), voltar: el.querySelector('[data-transicao="voltar"]')?.textContent ?? null }
  })
  const heroiAntes = await page.evaluate(() => JSON.stringify(window.__fb.vocab()).length)
  // Voltar (rede ainda fora para o destino, mas a origem estava no cache HTTP… também abortado: devolve a rede antes)
  await page.unroute('**/*.glb')
  await page.click('[data-transicao="voltar"]')
  const sVolta = await esperarPronto()
  // retry: derruba de novo, falha, restaura e "Tentar novamente"
  await page.route('**/*.glb', route => route.abort('internetdisconnected'))
  await page.evaluate(() => { void window.__fb.travelTo('xian') })
  await esperarPronto()
  await page.unroute('**/*.glb')
  await page.click('[data-transicao="tentar"]')
  const sRetry = await esperarPronto()
  r.falha = {
    estadoComRedeFora: sErro.estado, tela: htmlErro,
    voltar: { estado: sVolta.estado, cidade: sVolta.cidade },
    retry: { estado: sRetry.estado, cidade: sRetry.cidade },
    vocabPreservado: heroiAntes === await page.evaluate(() => JSON.stringify(window.__fb.vocab()).length),
    cenasVivas: (await memoria())?.cenasVivas ?? null,
  }
  console.log(JSON.stringify(r.falha))
} finally {
  // falhas .glb abortadas de propósito geram aviso (console.warn), não erro; erros reais ficam em r.erros
  r.erros = erros.filter(e => !/ERR_INTERNET_DISCONNECTED|net::ERR_FAILED/.test(e))
  console.log('RESUMO ' + JSON.stringify({ gpu: r.gpu, erros: r.erros.length }))
  if (saidaJson) writeFileSync(saidaJson, JSON.stringify(r, null, 2))
  await browser.close()
  server.close()
}
