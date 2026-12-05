// Entrada da página: liga núcleo, render, interface e áudio.
// ?nivel=A1|A2|B1 pula a tela inicial; ?bot=1 joga sozinho (vídeo e smoke).
import { world } from './content/world.ts'
import { stationPanel } from './ui/trem.ts'
import { newGame, nudge, setTarget, step, grab, type Game } from './core/game.ts'
import { botTick } from './core/bot.ts'
import { LEVELS, type Level } from './core/types.ts'
import { createView } from './render/scene.ts'
import { createHud, startScreen } from './ui/hud.ts'
import { mergeLex, type Lex } from './core/lexicon.ts'
import { rpg } from './content/rpg.ts'
import { normalizeHero, type Hero } from './core/rpg.ts'
import { renderSheet, toasts } from './ui/ficha.ts'
import { createMinimap } from './ui/minimapa.ts'
import { isSpeaking, loadVoices, setMuted, muted } from './audio.ts'

const params = new URLSearchParams(location.search)
const bot = params.get('bot') === '1'
const canvas = document.querySelector('#cena') as HTMLCanvasElement
const ref: { current: Game | null } = { current: null }
const KEY = 'freiburg-memoria-v1'
interface Saved { visitas: number; lenaAmiga: boolean; lex: Lex; hero?: Hero }
const saved: Saved = (() => { try { return { visitas: 0, lenaAmiga: false, lex: {}, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { visitas: 0, lenaAmiga: false, lex: {} } } })()
const saveHero = (g: Game) => { if (bot) return; saved.hero = g.state.hero; localStorage.setItem(KEY, JSON.stringify(saved)) }
const persist = (g: Game) => {
  const next: Saved = { visitas: saved.visitas + 1, lenaAmiga: saved.lenaAmiga || g.state.flags.includes('devolvido'), lex: mergeLex(saved.lex, g.state.lex), hero: g.state.hero }
  if (!bot) localStorage.setItem(KEY, JSON.stringify(next))
  return next.lex
}
const cityId = (() => { const q = params.get('cidade'); if (q && world.cities[q]) return q; const c = saved.hero?.city; return !bot && c && world.cities[c] ? c : 'freiburg' })()
const { content: city, map: cityMap } = world.cities[cityId]
const view = createView(canvas, cityMap, city)
const idle = newGame(city, cityMap, 'A1')
const hud = createHud(ref, persist)
const minimap = createMinimap(document.querySelector('#minimapa') as HTMLCanvasElement, () => ref.current)
const keys = new Set<string>()
let dialogSince = 0

declare global { interface Window { __fb: { game: () => Game | null; frames: number } } }
window.__fb = { game: () => ref.current, frames: 0 }

function start(level: Level) {
  const hero = bot ? undefined : normalizeHero(saved.hero)
  if (hero) hero.city = cityId
  ref.current = newGame(city, cityMap, level, { lenaAmiga: !bot && saved.lenaAmiga, hero }, rpg)
  document.body.dataset.nivel = level
  ;(document.querySelector('#fichaBtn') as HTMLElement).hidden = false
  document.body.dataset.fase = 'explorar'
}

void loadVoices()
const pre = params.get('nivel') as Level | null
if (pre && LEVELS.includes(pre)) { (document.querySelector('#inicio') as HTMLElement).hidden = true; start(pre) }
else startScreen(start, saved.visitas, saved.lenaAmiga)

canvas.addEventListener('pointerdown', e => {
  const g = ref.current
  if (!g) return
  const p = view.pick(e.clientX, e.clientY)
  if (p) setTarget(g, p)
})
addEventListener('keydown', e => {
  keys.add(e.key.toLowerCase())
  if ((e.key === ' ' || e.key.toLowerCase() === 'e') && ref.current) grab(ref.current)
})
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()))
addEventListener('resize', () => view.resize())
;(document.querySelector('#fichaBtn') as HTMLButtonElement).onclick = () => { if (ref.current) renderSheet(ref.current, () => saveHero(ref.current!)) }
const som = document.querySelector('#som') as HTMLButtonElement
som.onclick = () => { setMuted(!muted); som.textContent = muted ? '🔇' : '🔊' }

let last = performance.now()
let lastEv = 0
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  const g = ref.current
  if (g) {
    const k = (a: string, b: string) => keys.has(a) || keys.has(b) ? 1 : 0
    const dx = k('d', 'arrowright') - k('a', 'arrowleft'), dz = k('s', 'arrowdown') - k('w', 'arrowup')
    // câmera ao nordeste: "cima" na tela = sudoeste do mundo
    if (dx || dz) nudge(g, { x: -dx + dz, z: -dx - dz }, dt)
    if (bot) {
      // no diálogo, o robô espera a fala tocar (ou 2,5 s) para o vídeo ser legível
      if (g.state.phase === 'dialogo') {
        dialogSince += dt
        if (dialogSince > 2.5 && !isSpeaking()) { botTick(g); dialogSince = 0 }
      } else { dialogSince = 0; botTick(g) }
    }
    step(g, dt)
    document.body.dataset.fase = g.state.phase
    view.draw(g, dt)
    hud.update(g, view)
    stationPanel(g, world, to => { saveHero(g); const u = new URL(location.href); u.searchParams.set('cidade', to); u.searchParams.set('nivel', g.state.level); location.href = u.toString() })
    const nEv = g.state.events.length
    toasts(g)
    if (window.__fb.frames % 3 === 0) minimap(g)
    if (nEv !== lastEv) { lastEv = nEv; saveHero(g) }
  } else view.draw(idle, dt)
  window.__fb.frames++
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
