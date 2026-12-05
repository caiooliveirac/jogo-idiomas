// Smoke headless da build (T-04). Serve dist/ em /jogo/, abre em desktop e celular,
// deixa o robô jogar (?bot=1) e confere: sem erro de console, fase "fim", quadro não vazio.
//   node scripts/smoke.mjs            só verifica (A1, A2, B1 no desktop; B1 no celular)
//   node scripts/smoke.mjs --video    grava videos/desktop.webm e videos/celular.webm
//   node scripts/smoke.mjs --url https://idiomas.mnrs.com.br/jogo/   roda contra o site publicado
import { createServer } from 'node:http'
import { createReadStream, existsSync, mkdirSync, renameSync, statSync } from 'node:fs'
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
     { name: 'celular', level: 'A2', ctx: { ...devices['iPhone 13'] } }]
  : [{ name: 'desktop-A1', level: 'A1', ctx: { viewport: { width: 1280, height: 720 } } },
     { name: 'desktop-A2', level: 'A2', ctx: { viewport: { width: 1280, height: 720 } } },
     { name: 'desktop-B1', level: 'B1', ctx: { viewport: { width: 1280, height: 720 } } },
     { name: 'celular-B1', level: 'B1', ctx: { ...devices['iPhone 13'] } },
     { name: 'strasbourg-A2', level: 'A2', city: 'strasbourg', ctx: { viewport: { width: 1280, height: 720 } } }]

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
let failed = 0
for (const r of runs) {
  const dir = join(root, 'videos')
  if (video) mkdirSync(dir, { recursive: true })
  const ctx = await browser.newContext({ ...r.ctx, ...(video ? { recordVideo: { dir, size: r.ctx.viewport ? { width: 960, height: 540 } : { width: 390, height: 664 } } } : {}) })
  const page = await ctx.newPage()
  const errors = []
  page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()) })
  page.on('pageerror', e => errors.push(String(e)))
  const t0 = Date.now()
  await page.goto(`${base}?nivel=${r.level}&bot=1${r.city ? `&cidade=${r.city}` : ''}`)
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
    return { phase: s?.phase, flags: s?.flags, mistakes: s?.stats.mistakes, frames: window.__fb.frames, colors: colors.size, end: !document.querySelector('#fim').hidden }
  })
  if (info.colors < 6) errors.push('quadro parece vazio')
  if (!info.end) errors.push('resumo final não apareceu')
  const ok = errors.length === 0
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FALHA'} ${r.name} ${((Date.now() - t0) / 1000).toFixed(0)}s fase=${info.phase} flags=${info.flags?.join(',')} quadros=${info.frames} cores=${info.colors}`)
  for (const e of errors) console.log('   ', e.slice(0, 300))
  const v = page.video()
  await ctx.close()
  if (v) renameSync(await v.path(), join(dir, `${r.name}.webm`))
}
await browser.close()
server?.close()
process.exit(failed ? 1 : 0)
