// Smoke headless da build (T-04). Serve dist/ em /jogo/, abre em desktop e celular,
// deixa o robô jogar (?bot=1) e confere: sem erro de console, fase "fim", quadro não vazio.
//   node scripts/smoke.mjs            só verifica (A1, A2, B1 no desktop; B1 no celular)
//   node scripts/smoke.mjs --video    grava videos/desktop.webm e videos/celular.webm
//   node scripts/smoke.mjs --url https://idiomas.mnrs.com.br/jogo/   roda contra o site publicado
import { createServer } from 'node:http'
import { createReadStream, existsSync, mkdirSync, readdirSync, renameSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, devices } from 'playwright'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
const args = process.argv.slice(2)
const video = args.includes('--video')
const remote = args.includes('--url') ? args[args.indexOf('--url') + 1] : null
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.css': 'text/css' }

let server, base = remote
if (!remote) {
  if (!existsSync(join(dist, 'index.html'))) { console.error('sem build: rode npm run build'); process.exit(1) }
  server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    if (!url.pathname.startsWith('/jogo/')) { res.writeHead(404); return res.end() }
    let rel = normalize(decodeURIComponent(url.pathname.slice('/jogo/'.length)) || 'index.html')
    if (rel.startsWith('..')) { res.writeHead(400); return res.end() }
    const file = join(dist, rel)
    if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end() }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(res)
  }).listen(0, '127.0.0.1')
  await new Promise(r => server.once('listening', r))
  base = `http://127.0.0.1:${server.address().port}/jogo/`
}

const runs = video
  ? [{ name: 'desktop', level: 'B1', ctx: { viewport: { width: 1280, height: 720 } } },
     { name: 'celular', level: 'A2', mobile: true, ctx: { ...devices['iPhone 13'] } }]
  : [{ name: 'desktop-A1', level: 'A1', checkVocab: true, ctx: { viewport: { width: 1280, height: 720 } } },
     { name: 'desktop-A2', level: 'A2', checkVocab: true, ctx: { viewport: { width: 1280, height: 720 } } },
     { name: 'desktop-B1', level: 'B1', checkVocab: true, ctx: { viewport: { width: 1280, height: 720 } } },
     { name: 'celular-B1', level: 'B1', mobile: true, checkVocab: true, ctx: { ...devices['iPhone 13'] } },
     { name: 'strasbourg-A2', level: 'A2', city: 'strasbourg', ctx: { viewport: { width: 1280, height: 720 } } },
     { name: 'kyoto-A1', level: 'A1', city: 'kyoto', ctx: { viewport: { width: 1280, height: 720 } } },
     { name: 'cairo-A1', level: 'A1', city: 'cairo', ctx: { viewport: { width: 1280, height: 720 } } },
     { name: 'xian-A1', level: 'A1', city: 'xian', ctx: { viewport: { width: 1280, height: 720 } } }]

function resolveExecutable() {
  try {
    const def = chromium.executablePath()
    if (def && existsSync(def)) return undefined
  } catch { /* tenta fallback no PLAYWRIGHT_BROWSERS_PATH */ }
  const dir = process.env.PLAYWRIGHT_BROWSERS_PATH
  if (!dir || !existsSync(dir)) return undefined
  const entries = readdirSync(dir).sort().reverse()
  for (const name of entries) {
    if (name.startsWith('chromium_headless_shell-')) {
      for (const sub of ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell']) {
        const p = join(dir, name, sub)
        if (existsSync(p)) return p
      }
    }
    if (name.startsWith('chromium-')) {
      for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
        const p = join(dir, name, sub)
        if (existsSync(p)) return p
      }
    }
  }
  return undefined
}

const executablePath = resolveExecutable()
const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), args: ['--autoplay-policy=no-user-gesture-required'] })
let failed = 0
for (const r of runs) {
  const dir = join(root, 'videos')
  if (video) mkdirSync(dir, { recursive: true })
  const ctx = await browser.newContext({ ...r.ctx, ...(video ? { recordVideo: { dir, size: r.ctx.viewport ? { width: 960, height: 540 } : { width: 390, height: 664 } } } : {}) })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()) })
  page.on('pageerror', e => errors.push(String(e)))
  page.on('response', r => { if (r.status() >= 400 && r.url().includes('/voz/')) errors.push(`áudio/manifesto HTTP ${r.status()} ${r.url()}`) })
  const t0 = Date.now()
  await page.goto(`${base}?nivel=${r.level}&bot=1${r.city ? `&cidade=${r.city}` : ''}`)
  let vocabOk = !r.checkVocab
  if (r.checkVocab) {
    try {
      const target = page.locator('#dialogo:not([hidden]) .vocab-alvo').first()
      await target.waitFor({ state: 'visible', timeout: 60_000 })
      if (r.mobile) {
        const box = await target.boundingBox()
        if (!box || box.width < 44 || box.height < 44) errors.push(`alvo tocável menor que 44px no celular (${box?.width?.toFixed(1)}x${box?.height?.toFixed(1)})`)
      }
      await target.click()
      const panel = page.locator('#vocab-painel:not([hidden])')
      await panel.waitFor({ state: 'visible', timeout: 10_000 })
      const lookup = await page.evaluate(() => {
        const s = window.__fb.game().state
        return { panel: Object.values(s.challengeAssists).some(a => a.includes('painel')),
          profile: s.profile.de.vocabulario, sameStore: window.__fb.vocab() === s.vocab }
      })
      if (!lookup.panel || !lookup.sameStore || lookup.profile.demonstrado !== 0 || lookup.profile.exposicao < 1) {
        errors.push('consulta do painel não usou evidência assistida do núcleo')
      }
      // Palpite antes da tradução (P-41): A2 escolhe um sentido; B1 pula pelo botão de revelar, como antes.
      if (r.level !== 'A1') {
        const palpites = panel.locator('[data-vocab-action="guess"]')
        if (await palpites.count() !== 3) errors.push(`${r.level} deveria oferecer três palpites antes da tradução`)
        else if (await panel.locator('.vocab-pt').count() !== 0) errors.push('tradução visível antes do palpite')
        else if (r.level === 'A2') {
          await palpites.first().click()
          if (await panel.locator('.vocab-palpite-certo, .vocab-palpite-quase').count() !== 1) errors.push('palpite sem veredito')
        }
      }
      if (r.level === 'B1') {
        const reveal = panel.locator('[data-vocab-action="reveal"]')
        if (await reveal.count() !== 1) errors.push('B1 deveria exigir toque extra para ver tradução no painel')
        else {
          await reveal.click()
          if (!await page.evaluate(() => Object.values(window.__fb.game().state.challengeAssists).some(a => a.includes('glosa')))) errors.push('revelar glosa no painel B1 não marcou assistência')
        }
      }
      if (await panel.locator('.vocab-pt').count() !== 1) errors.push('tradução ausente no painel de vocabulário')
      const saveBtn = panel.locator('[data-vocab-action="save"]')
      await saveBtn.click()
      const count1 = await page.evaluate(() => Object.values(window.__fb.vocab().entries).filter(e => e.lang === 'de' && e.saved).length)
      await saveBtn.click()
      const count2 = await page.evaluate(() => Object.values(window.__fb.vocab().entries).filter(e => e.lang === 'de' && e.saved).length)
      const statusTxt = await panel.locator('.vocab-status').textContent()
      if (count1 < 1) errors.push('salvar palavra não gravou no vocab store')
      if (count2 !== count1) errors.push(`duplicou palavra ao salvar duas vezes (${count1} -> ${count2})`)
      if (!statusTxt?.includes('Já está na sua lista')) errors.push(`aviso de duplicata ausente: ${statusTxt}`)
      await panel.locator('[data-vocab-action="close"]').click()
      await panel.waitFor({ state: 'hidden', timeout: 5_000 })
      vocabOk = true
    } catch (e) {
      errors.push(`falha no fluxo de vocabulário: ${String(e)}`)
    }
  }
  try {
    await page.waitForFunction(() => window.__fb?.game()?.state.phase === 'fim', null, { timeout: 240_000, polling: 500 })
  } catch { errors.push('não chegou ao fim em 240 s') }
  if (video) await page.waitForTimeout(3500) // segura o resumo final no vídeo
  const info = await page.evaluate(() => {
    const s = window.__fb.game()?.state
    const c = document.querySelector('#cena')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    const colors = new Set()
    const px = new Uint8Array(4)
    for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) {
      gl.readPixels(Math.floor(gl.drawingBufferWidth * i / 16), Math.floor(gl.drawingBufferHeight * j / 16), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
      colors.add(`${px[0] >> 4},${px[1] >> 4},${px[2] >> 4}`)
    }
    const lang = window.__fb.game()?.city.lang ?? 'de'
    const savedVocab = Object.values(window.__fb.vocab().entries).filter(e => e.lang === lang && e.saved).length
    const prof = window.__fb.profile()[lang]
    return { savedInBot: localStorage.getItem('freiburg-memoria-v1') !== null, guidedCredit: (prof?.fala.demonstrado ?? 0) + (prof?.escrita.demonstrado ?? 0) + (prof?.vocabulario.demonstrado ?? 0) + (prof?.gramatica.demonstrado ?? 0), phase: s?.phase, flags: s?.flags, mistakes: s?.stats.mistakes, frames: window.__fb.frames, colors: colors.size, end: !document.querySelector('#fim').hidden, savedVocab }
  })
  if (info.colors < 6) errors.push('quadro parece vazio')
  if (info.savedInBot) errors.push('bot alterou o save real')
  if (info.guidedCredit) errors.push('robô de escolhas guiadas recebeu crédito autônomo de produção/gramática/vocabulário')
  if (!info.end) errors.push('resumo final não apareceu')
  if (r.checkVocab && !vocabOk) errors.push('fluxo de vocabulário não completou')
  const ok = errors.length === 0
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FALHA'} ${r.name} ${((Date.now() - t0) / 1000).toFixed(0)}s fase=${info.phase} flags=${info.flags?.join(',')} quadros=${info.frames} cores=${info.colors}${r.checkVocab ? ` vocab=${info.savedVocab}` : ''}`)
  for (const e of errors) console.log('   ', e.slice(0, 300))
  const v = page.video()
  await ctx.close()
  if (v) renameSync(await v.path(), join(dir, `${r.name}.webm`))
}
await browser.close()
server?.close()
process.exit(failed ? 1 : 0)
