// Entrada da página: liga núcleo, render, interface, pedagogia e áudio.
// ?nivel=A1|A2|B1 pula a tela inicial; ?bot=1 joga sozinho (vídeo e smoke).
import { world } from './content/world.ts'
import { stationPanel } from './ui/trem.ts'
import { newGame, npcPos, nudge, setTarget, step, grab, useGloss, type Game } from './core/game.ts'
import { botTick } from './core/bot.ts'
import { LEVELS, type Level } from './core/types.ts'
import { createView } from './render/scene.ts'
import { createHud, startScreen } from './ui/hud.ts'
import { mergeLex } from './core/lexicon.ts'
import { rpg } from './content/rpg.ts'
import { normalizeHero } from './core/rpg.ts'
import { renderSheet, toasts } from './ui/ficha.ts'
import { createMinimap } from './ui/minimapa.ts'
import { isSpeaking, loadVoices, playLine, setMuted, muted } from './audio.ts'
import {
  addQuestSavedWord,
  challengeById,
  challengeForNode,
  cityChallenges,
  createQuestEvidence,
  highlightedChallengeIds,
  loadSavedMemory,
  nextPendingChallenge,
  priorities,
  serializeSavedMemory,
  syncLexToVocab,
  type ChoiceReason,
  type ProfileStore,
  type QuestEvidence,
  type VocabStore,
} from './ui/pedagogia-bridge.ts'
import { createVocabController } from './ui/vocab.ts'
import { renderEvidenceCard, renderForecastCard } from './ui/missao.ts'

const params = new URLSearchParams(location.search)
const bot = params.get('bot') === '1'
const canvas = document.querySelector('#cena') as HTMLCanvasElement
const ref: { current: Game | null } = { current: null }
const KEY = 'freiburg-memoria-v1'

const saved = loadSavedMemory(localStorage.getItem(KEY))

const saveState = (g?: Game | null) => {
  if (bot) return
  if (g) saved.hero = g.state.hero
  localStorage.setItem(KEY, serializeSavedMemory(saved))
}

const saveHero = (g: Game) => saveState(g)

const persist = (g: Game) => {
  saved.visitas = saved.visitas + 1
  saved.lenaAmiga = saved.lenaAmiga || g.state.flags.includes('devolvido')
  saved.lex = mergeLex(saved.lex, g.state.lex)
  saved.hero = g.state.hero
  syncLexToVocab(saved.vocab, g.city.lang, saved.lex, g.city.lexicon)
  if (!bot) localStorage.setItem(KEY, serializeSavedMemory(saved))
  return saved.lex
}

const cityId = (() => {
  const q = params.get('cidade')
  if (q && world.cities[q]) return q
  const c = saved.hero?.city
  return !bot && c && world.cities[c] ? c : 'freiburg'
})()
const { content: city, map: cityMap } = world.cities[cityId]
syncLexToVocab(saved.vocab, city.lang, saved.lex, city.lexicon)

const view = createView(canvas, cityMap, city)
const idle = newGame(city, cityMap, 'A1')

const evidences = new Map<string, QuestEvidence>()
const choiceReasons = new Map<string, ChoiceReason>()

function currentChallengeId(g: Game): string | undefined {
  const byNode = challengeForNode(g.city.id, g.state.node)
  if (byNode) return byNode.id
  return nextPendingChallenge(g.city.id, g.state.flags)?.id ?? cityChallenges(g.city.id)[0]?.id
}

function getOrCreateEvidence(g: Game, challengeId: string): QuestEvidence {
  let ev = evidences.get(challengeId)
  if (!ev) {
    ev = createQuestEvidence(challengeId, g.city.lang, choiceReasons.get(challengeId) ?? 'interesse')
    evidences.set(challengeId, ev)
  }
  return ev
}

const vocabCtrl = createVocabController({
  container: document.querySelector('#vocab-painel') as HTMLElement,
  store: saved.vocab,
  profile: saved.pedagogia,
  onPlayAudio: line => { playLine(line) },
  onRevealTranslation: word => {
    const g = ref.current
    if (!g) return
    if (g.city.tuning[g.state.level].gloss === 'ajuda') useGloss(g)
    hud.markTurnAssisted(g, 'painel', `Consultou tradução de "${word.de}" no painel`, 'vocabulario')
    saveState(g)
  },
  onSave: (word, res) => {
    const g = ref.current
    if (g && res.added) {
      const cid = currentChallengeId(g)
      if (cid) addQuestSavedWord(getOrCreateEvidence(g, cid), { term: word.de, pt: word.pt })
    }
    saveState(g)
  },
  onLookup: () => saveState(ref.current),
})

function wireVocabTargetsIn(container: HTMLElement, g: Game) {
  const gloss = g.city.tuning[g.state.level].gloss
  container.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => {
    b.onclick = () => {
      const word = g.city.lexicon.find(w => w.de === b.dataset.vocab)
      if (!word) return
      vocabCtrl.open({
        word,
        lang: g.city.lang,
        gloss,
        context: b.dataset.ctx || b.textContent || word.de,
        contextPt: b.dataset.ctxPt,
        hasAudio: false,
      })
    }
  })
}

function showForecast(challengeId?: string) {
  const g = ref.current
  if (!g) return
  const all = cityChallenges(g.city.id)
  if (!all.length) return
  const ch = (challengeId ? challengeById(challengeId) : undefined)
    ?? nextPendingChallenge(g.city.id, g.state.flags)
    ?? all[0]
  const prioItems = priorities(saved.pedagogia, saved.vocab, g.city.lang, all)
  const hiIds = highlightedChallengeIds(prioItems)
  const priorityLabels = prioItems.filter(p => p.active && p.matchingChallengeIds.includes(ch.id)).map(p => p.label)
  const reason = choiceReasons.get(ch.id) ?? (hiIds.has(ch.id) ? 'habilidade' : 'interesse')

  const el = document.querySelector('#missao') as HTMLElement
  el.innerHTML = renderForecastCard({
    challenge: ch,
    level: g.state.level,
    lexicon: g.city.lexicon,
    reason,
    highlighted: hiIds.has(ch.id),
    priorityLabels,
    allChallenges: all,
    doneFlags: g.state.flags,
  })
  el.hidden = false

  wireVocabTargetsIn(el, g)
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => { el.hidden = true })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="select"]').forEach(b => b.onclick = () => showForecast(b.dataset.challenge))
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="reason"]').forEach(b => b.onclick = () => {
    const nextReason = (b.dataset.reason as ChoiceReason) || 'interesse'
    choiceReasons.set(ch.id, nextReason)
    const ev = evidences.get(ch.id)
    if (ev) ev.reason = nextReason
    showForecast(ch.id)
  })
  el.querySelector<HTMLButtonElement>('[data-missao-action="start"]')?.addEventListener('click', () => {
    choiceReasons.set(ch.id, reason)
    getOrCreateEvidence(g, ch.id).reason = reason
    el.hidden = true
    if (g.state.phase === 'explorar') setTarget(g, npcPos(g, ch.npcId))
  })
}

function showEvidence(challengeId: string) {
  const g = ref.current
  if (!g) return
  const ch = challengeById(challengeId)
  if (!ch) return
  const ev = getOrCreateEvidence(g, ch.id)
  const next = nextPendingChallenge(g.city.id, g.state.flags)

  const el = document.querySelector('#missao') as HTMLElement
  el.innerHTML = renderEvidenceCard({
    challenge: ch,
    evidence: ev,
    lexicon: g.city.lexicon,
    nextChallenge: next && next.id !== ch.id ? next : undefined,
    standalone: true,
  })
  el.hidden = false

  wireVocabTargetsIn(el, g)
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => { el.hidden = true })
  el.querySelector<HTMLButtonElement>('[data-missao-action="preview"]')?.addEventListener('click', b => {
    const cid = (b.currentTarget as HTMLButtonElement).dataset.challenge
    showForecast(cid)
  })
}

const hud = createHud(ref, persist, {
  profile: saved.pedagogia,
  vocab: saved.vocab,
  evidences,
  choiceReasons,
  bot,
  onPersist: () => saveState(ref.current),
  onOpenVocab: req => vocabCtrl.open(req),
  onShowEvidence: cid => showEvidence(cid),
})

const minimap = createMinimap(document.querySelector('#minimapa') as HTMLCanvasElement, () => ref.current)
const keys = new Set<string>()
let dialogSince = 0

declare global {
  interface Window {
    __fb: {
      game: () => Game | null
      frames: number
      vocab: () => VocabStore
      profile: () => ProfileStore
      showForecast: (challengeId?: string) => void
      showEvidence: (challengeId: string) => void
    }
  }
}
window.__fb = {
  game: () => ref.current,
  frames: 0,
  vocab: () => saved.vocab,
  profile: () => saved.pedagogia,
  showForecast,
  showEvidence,
}

function start(level: Level) {
  const hero = bot ? undefined : normalizeHero(saved.hero)
  if (hero) hero.city = cityId
  ref.current = newGame(city, cityMap, level, { lenaAmiga: !bot && saved.lenaAmiga, hero }, rpg)
  document.body.dataset.nivel = level
  ;(document.querySelector('#fichaBtn') as HTMLElement).hidden = false
  ;(document.querySelector('#missaoBtn') as HTMLElement).hidden = false
  document.body.dataset.fase = 'explorar'
  if (!bot) showForecast()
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
  if (e.key === 'Escape') {
    vocabCtrl.close()
    ;(document.querySelector('#missao') as HTMLElement).hidden = true
    ;(document.querySelector('#ficha') as HTMLElement).hidden = true
  }
})
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()))
addEventListener('resize', () => view.resize())

;(document.querySelector('#missaoBtn') as HTMLButtonElement).onclick = () => showForecast()
;(document.querySelector('#fichaBtn') as HTMLButtonElement).onclick = () => {
  if (ref.current) {
    renderSheet(
      ref.current,
      () => saveHero(ref.current!),
      { profile: saved.pedagogia, vocab: saved.vocab },
      cid => showForecast(cid),
    )
  }
}
const som = document.querySelector('#som') as HTMLButtonElement
som.onclick = () => { setMuted(!muted); som.textContent = muted ? '🔇' : '🔊' }

let last = performance.now()
let lastEv = 0
function frame(now: number) {
  const frameDt = Math.min(0.25, Math.max(0, (now - last) / 1000))
  last = now
  const g = ref.current
  if (g) {
    const k = (a: string, b: string) => keys.has(a) || keys.has(b) ? 1 : 0
    const dx = k('d', 'arrowright') - k('a', 'arrowleft'), dz = k('s', 'arrowdown') - k('w', 'arrowup')
    // Sub-passos de até 50 ms evitam câmera lenta em telas de baixo FPS (ex.: WebGL por software) sem perder precisão.
    let rem = frameDt
    while (rem > 0) {
      const dt = Math.min(0.05, rem)
      rem -= dt
      const prevPhase = g.state.phase
      // câmera ao nordeste: "cima" na tela = sudoeste do mundo
      if (dx || dz) nudge(g, { x: -dx + dz, z: -dx - dz }, dt)
      if (bot && !vocabCtrl.isOpen()) {
        // no diálogo, o robô espera a fala tocar (ou 2,5 s) para o vídeo ser legível
        if (g.state.phase === 'dialogo') {
          dialogSince += dt
          if (dialogSince > 2.5 && !isSpeaking()) { botTick(g); dialogSince = 0 }
        } else { dialogSince = 0; botTick(g) }
      }
      step(g, dt)
      if (g.state.phase !== prevPhase && (g.state.phase === 'dialogo' || g.state.phase === 'fim')) break
    }
    document.body.dataset.fase = g.state.phase
    view.draw(g, Math.min(0.05, frameDt))
    hud.update(g, view)
    stationPanel(g, world, to => { saveHero(g); const u = new URL(location.href); u.searchParams.set('cidade', to); u.searchParams.set('nivel', g.state.level); location.href = u.toString() })
    const nEv = g.state.events.length
    toasts(g)
    if (window.__fb.frames % 3 === 0) minimap(g)
    if (nEv !== lastEv) { lastEv = nEv; saveHero(g) }
  } else view.draw(idle, Math.min(0.05, frameDt))
  window.__fb.frames++
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
