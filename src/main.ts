// Entrada da página: liga núcleo, render, interface, pedagogia, guia/diário, quadro da cidade e áudio.
// ?nivel=A1|A2|B1 pula a tela inicial; ?bot=1 joga sozinho (vídeo e smoke).
import { world } from './content/world.ts'
import { stationPanel } from './ui/trem.ts'
import {
  consultWord, focusNpc, grab, newGame, nudge, saveWordInGame, setTarget, step, useGloss,
  type Game,
} from './core/game.ts'
import { botTick } from './core/bot.ts'
import { LEVELS, type Level } from './core/types.ts'
import { createView, type SceneStats } from './render/scene.ts'
import { createHud, startScreen } from './ui/hud.ts'
import { lookup, vocabKey, vocabToLex, type VocabStore } from './core/vocab.ts'
import type { ProfileByLang } from './core/pedagogia.ts'
import { addDiaryEntry, type DiaryStore } from './core/diario.ts'
import type { WorldProgress } from './core/storylets.ts'
import { rpg } from './content/rpg.ts'
import { normalizeHero } from './core/rpg.ts'
import { renderSheet, toasts } from './ui/ficha.ts'
import { createMinimap } from './ui/minimapa.ts'
import { hasAudio, availableVoiceIds, isSpeaking, loadVoices, playLine, setMuted, muted } from './audio.ts'
import {
  captureMemory, challengeById, cityChallenges, highlightedChallengeIds, loadSavedMemory, nextPendingChallenge,
  priorities, questEvidence, serializeSavedMemory, suggestedReason, type ChoiceReason,
} from './ui/pedagogia-bridge.ts'
import { createVocabController, type OpenVocabRequest } from './ui/vocab.ts'
import { createGuideController, type GuideTab } from './ui/guia.ts'
import {
  renderCityBoardHtml, renderEvidenceCard, renderForecastCard,
  type CityBoardFilterMode,
} from './ui/missao.ts'

const params = new URLSearchParams(location.search)
const bot = params.get('bot') === '1'
const canvas = document.querySelector('#cena') as HTMLCanvasElement
const ref: { current: Game | null } = { current: null }
const KEY = 'freiburg-memoria-v1'

const saved = loadSavedMemory(localStorage.getItem(KEY))

const saveState = (g?: Game | null) => {
  if (bot) return
  if (g) captureMemory(saved, g)
  localStorage.setItem(KEY, serializeSavedMemory(saved))
}
let finished = false
const saveHero = (g: Game) => saveState(g)
const persist = (g: Game) => {
  if (!bot && !finished) {
    captureMemory(saved, g, true)
    finished = true
  }
  saveState(g)
  return vocabToLex(g.state.vocab, g.city.lang)
}

const cityId = (() => {
  const q = params.get('cidade')
  if (q && world.cities[q]) return q
  const c = saved.hero?.city
  return !bot && c && world.cities[c] ? c : 'freiburg'
})()
const { content: city, map: cityMap } = world.cities[cityId]
document.title = city.name

const view = createView(canvas, cityMap, city)
const idle = newGame(city, cityMap, 'A1')

const choiceReasons = new Map<string, ChoiceReason>()
let boardFilterMode: CityBoardFilterMode = 'todos'
let boardFilterValue = ''

function updateGuideBadge() {
  const btn = document.querySelector<HTMLButtonElement>('#guiaBtn')
  const g = ref.current
  if (!btn || !g) return
  const count = g.state.diary.entries.length
  btn.textContent = count > 0 ? `📘 Guia · Diário (${count})` : '📘 Guia · Diário'
}

const guideCtrl = createGuideController({
  container: document.querySelector('#guia') as HTMLElement,
  getGame: () => ref.current,
  onGotoNpc: npcId => {
    const g = ref.current
    if (!g) return
    ;(document.querySelector('#missao') as HTMLElement).hidden = true
    ;(document.querySelector('#ficha') as HTMLElement).hidden = true
    if (g.state.phase === 'explorar') focusNpc(g, npcId)
  },
  onRecordClue: clue => {
    const g = ref.current
    if (!g) return
    addDiaryEntry(g.state.diary, { ...clue, createdAt: g.state.clockBase + Math.round(g.state.t * 1000) })
    g.state.memoryRevision++
    saveState(g)
    updateGuideBadge()
  },
})

const vocabCtrl = createVocabController({
  container: document.querySelector('#vocab-painel') as HTMLElement,
  onPlayAudio: line => { playLine(line) },
  onRevealTranslation: req => {
    const g = ref.current!
    useGloss(g, req.challengeId, !req.retrospectivo)
    saveState(g)
  },
  onLookup: req => {
    const g = ref.current!
    const e = consultWord(g, req.word.de, req.fonte, req.context, req.challengeId, !req.retrospectivo)
    saveState(g)
    return e
  },
  onSave: req => {
    const g = ref.current!
    const duplicate = Boolean(g.state.vocab.entries[vocabKey(req.lang, req.word.de)]?.saved)
    const entry = saveWordInGame(g, req.word.de, req.fonte, req.context, req.challengeId)
    saveState(g)
    return { entry, duplicate }
  },
})

function openVocab(req: OpenVocabRequest) {
  const g = ref.current
  if (!g) return
  // Se a fala atual não foi gravada, procura somente entre clipes reais existentes.
  const audio = req.line && hasAudio(req.line) ? req.line
    : lookup(g.city, req.word.de, { level: g.state.level, manifestIds: availableVoiceIds() }).audio?.line
  vocabCtrl.open({ ...req, line: audio, hasAudio: Boolean(audio && hasAudio(audio)) })
}

function wireVocabTargetsIn(container: HTMLElement, g: Game, challengeId: string, retrospectivo = false) {
  const gloss = g.city.tuning[g.state.level].gloss
  container.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => {
    b.onclick = () => {
      const word = g.city.lexicon.find(w => w.de === b.dataset.vocab)
      if (!word) return
      openVocab({ word, lang: g.city.lang, gloss, context: b.dataset.ctx || b.textContent || word.de,
        contextPt: b.dataset.ctxPt, hasAudio: false, fonte: retrospectivo ? 'desafio' : 'quest', challengeId, retrospectivo })
    }
  })
}

function showCityBoard(mode: CityBoardFilterMode = boardFilterMode, value = boardFilterValue) {
  const g = ref.current
  if (!g) return
  boardFilterMode = mode
  boardFilterValue = value
  const prioItems = priorities(g, saved.interesses)
  const hiIds = highlightedChallengeIds(prioItems)
  const el = document.querySelector('#missao') as HTMLElement
  el.innerHTML = renderCityBoardHtml({
    game: g,
    filterMode: boardFilterMode,
    filterValue: boardFilterValue,
    highlightedChallengeIds: hiIds,
  })
  el.hidden = false

  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => { el.hidden = true })
  el.querySelectorAll<HTMLButtonElement>('[data-board-filter]').forEach(b => b.onclick = () => {
    const nextMode = (b.dataset.boardFilter as CityBoardFilterMode) || 'todos'
    showCityBoard(nextMode, '')
  })
  el.querySelectorAll<HTMLButtonElement>('[data-board-value]').forEach(b => b.onclick = () => {
    const nextVal = b.dataset.boardValue ?? ''
    showCityBoard(boardFilterMode, boardFilterValue === nextVal ? '' : nextVal)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="select"]').forEach(b => b.onclick = () => {
    showForecast(b.dataset.challenge)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="goto-npc"]').forEach(b => b.onclick = () => {
    const npcId = b.dataset.npc
    const cid = b.dataset.challenge
    if (cid) choiceReasons.set(cid, suggestedReason(prioItems, cid))
    el.hidden = true
    if (npcId && g.state.phase === 'explorar') focusNpc(g, npcId)
  })
}

function showForecast(challengeId?: string) {
  const g = ref.current
  if (!g) return
  const all = cityChallenges(g.city.id)
  if (!all.length) return
  const ch = (challengeId ? all.find(c => c.id === challengeId) : undefined)
    ?? nextPendingChallenge(g.city.id, g.state.flags)
    ?? all[0]
  const prioItems = priorities(g, saved.interesses)
  const hiIds = highlightedChallengeIds(prioItems)
  const priorityLabels = prioItems.filter(p => p.active && p.matchingChallengeIds.includes(ch.id)).map(p => p.label)
  const reason = choiceReasons.get(ch.id) ?? suggestedReason(prioItems, ch.id)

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
    showBackToBoard: Boolean(g.city.storylets?.length),
  })
  el.hidden = false

  wireVocabTargetsIn(el, g, ch.id)
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => { el.hidden = true })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="board"]').forEach(b => b.onclick = () => showCityBoard())
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="select"]').forEach(b => b.onclick = () => showForecast(b.dataset.challenge))
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="reason"]').forEach(b => b.onclick = () => {
    const nextReason = (b.dataset.reason as ChoiceReason) || 'interesse'
    choiceReasons.set(ch.id, nextReason)
    showForecast(ch.id)
  })
  el.querySelector<HTMLButtonElement>('[data-missao-action="start"]')?.addEventListener('click', () => {
    choiceReasons.set(ch.id, reason)
    el.hidden = true
    if (g.state.phase === 'explorar' && ch.contexto.npc) focusNpc(g, ch.contexto.npc)
  })
}

function showEvidence(challengeId: string) {
  const g = ref.current
  if (!g) return
  const ch = challengeById(challengeId)
  if (!ch || ch.lang !== g.city.lang || !cityChallenges(g.city.id).includes(ch)) return
  const ev = questEvidence(g, ch, choiceReasons.get(ch.id))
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

  wireVocabTargetsIn(el, g, ch.id, true)
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => { el.hidden = true })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="board"]').forEach(b => b.onclick = () => showCityBoard())
  el.querySelector<HTMLButtonElement>('[data-missao-action="preview"]')?.addEventListener('click', b => {
    const cid = (b.currentTarget as HTMLButtonElement).dataset.challenge
    showForecast(cid)
  })
}

const hud = createHud(ref, persist, {
  choiceReasons,
  bot,
  isBlocked: () => overlayOpen(),
  onPersist: () => saveState(ref.current),
  onOpenVocab: openVocab,
  onShowEvidence: cid => showEvidence(cid),
  onDiaryChanged: () => { updateGuideBadge(); guideCtrl.refresh() },
})

const minimap = createMinimap(document.querySelector('#minimapa') as HTMLCanvasElement, () => overlayOpen() ? null : ref.current)
const keys = new Set<string>()
const overlayOpen = () =>
  vocabCtrl.isOpen() ||
  guideCtrl.isOpen() ||
  ['#missao', '#ficha', '#fim'].some(sel => !(document.querySelector(sel) as HTMLElement).hidden)
addEventListener('pagehide', () => saveState(ref.current))
let dialogSince = 0

declare global {
  interface Window {
    __fb: {
      game: () => Game | null
      frames: number
      vocab: () => VocabStore
      profile: () => ProfileByLang
      diary: () => DiaryStore
      world: () => WorldProgress
      viewStats: () => SceneStats
      showCityBoard: (mode?: CityBoardFilterMode, value?: string) => void
      showForecast: (challengeId?: string) => void
      showEvidence: (challengeId: string) => void
      openGuide: (tab?: GuideTab) => void
    }
  }
}
window.__fb = {
  game: () => ref.current,
  frames: 0,
  vocab: () => ref.current?.state.vocab ?? saved.vocab,
  profile: () => ref.current?.state.profile ?? saved.profile,
  diary: () => ref.current?.state.diary ?? saved.diary,
  world: () => ref.current?.state.worldProgress ?? saved.world,
  viewStats: () => view.stats(),
  showCityBoard,
  showForecast,
  showEvidence,
  openGuide: tab => guideCtrl.open(tab),
}

function start(level: Level) {
  const hero = bot ? undefined : normalizeHero(saved.hero, cityId)
  if (hero) hero.city = cityId
  ref.current = newGame(
    city,
    cityMap,
    level,
    {
      lenaAmiga: !bot && saved.lenaAmiga,
      hero,
      profile: bot ? undefined : saved.profile,
      vocab: bot ? undefined : saved.vocab,
      diary: bot ? undefined : saved.diary,
      world: bot ? undefined : saved.world,
      freeExplore: !bot,
      now: Date.now(),
    },
    rpg,
  )
  document.body.dataset.nivel = level
  ;(document.querySelector('#fichaBtn') as HTMLElement).hidden = false
  ;(document.querySelector('#missaoBtn') as HTMLElement).hidden = false
  ;(document.querySelector('#guiaBtn') as HTMLElement).hidden = false
  document.body.dataset.fase = 'explorar'
  updateGuideBadge()
  if (!bot) showCityBoard()
}

void loadVoices()
const pre = params.get('nivel') as Level | null
if (pre && LEVELS.includes(pre)) { (document.querySelector('#inicio') as HTMLElement).hidden = true; start(pre) }
else startScreen(start, saved.visitas, saved.lenaAmiga, city.name, city.lang)

canvas.addEventListener('pointerdown', e => {
  const g = ref.current
  if (!g || overlayOpen()) return
  const p = view.pick(e.clientX, e.clientY)
  if (p) setTarget(g, p)
})
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    vocabCtrl.close()
    guideCtrl.close()
    ;(document.querySelector('#missao') as HTMLElement).hidden = true
    ;(document.querySelector('#ficha') as HTMLElement).hidden = true
    keys.clear()
    return
  }
  if (overlayOpen() || (e.target instanceof HTMLElement && e.target.closest('input, textarea, button, [contenteditable]'))) return
  keys.add(e.key.toLowerCase())
  if ((e.key === ' ' || e.key.toLowerCase() === 'e') && ref.current) grab(ref.current)
})
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()))
addEventListener('resize', () => view.resize())

;(document.querySelector('#missaoBtn') as HTMLButtonElement).onclick = () => showCityBoard()
;(document.querySelector('#guiaBtn') as HTMLButtonElement).onclick = () => guideCtrl.open()
;(document.querySelector('#fichaBtn') as HTMLButtonElement).onclick = () => {
  if (ref.current) {
    renderSheet(
      ref.current,
      () => saveHero(ref.current!),
      { activePriorities: saved.interesses },
      {
        onOpenChallenge: cid => showForecast(cid),
        onOpenDiary: () => guideCtrl.open('diario'),
        onGotoNpc: npcId => {
          const g = ref.current
          if (g && g.state.phase === 'explorar') focusNpc(g, npcId)
        },
      },
    )
  }
}
const som = document.querySelector('#som') as HTMLButtonElement
som.onclick = () => { setMuted(!muted); som.textContent = muted ? '🔇' : '🔊' }

let last = performance.now()
let lastEv = 0
let lastMemoryRevision = -1
function frame(now: number) {
  const frameDt = Math.min(0.25, Math.max(0, (now - last) / 1000))
  last = now
  const g = ref.current
  if (g) {
    const k = (a: string, b: string) => keys.has(a) || keys.has(b) ? 1 : 0
    const dx = k('d', 'arrowright') - k('a', 'arrowleft'), dz = k('s', 'arrowdown') - k('w', 'arrowup')
    // Sub-passos de até 50 ms evitam câmera lenta em telas de baixo FPS (ex.: WebGL por software) sem perder precisão.
    let rem = overlayOpen() ? 0 : frameDt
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
    if (nEv !== lastEv || g.state.memoryRevision !== lastMemoryRevision) {
      lastEv = nEv
      lastMemoryRevision = g.state.memoryRevision
      updateGuideBadge()
      saveHero(g)
    }
  } else view.draw(idle, Math.min(0.05, frameDt))
  window.__fb.frames++
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
