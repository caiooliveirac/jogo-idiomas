// Entrada da página: liga núcleo, render, interface, pedagogia, guia/diário, quadro da cidade e áudio.
// ?nivel=A1|A2|B1 pula a tela inicial; ?bot=1 joga sozinho (vídeo e smoke).
import { world } from './content/world.ts'
import { stationPanel } from './ui/trem.ts'
import { travelMotives } from './core/world.ts'
import {
  CANONICAL_KNOWLEDGE, consultWord, grab, newGame, npcPos, nudge, saveWordInGame,
  setNpcFocus, setTarget, step, useGloss, type Game,
} from './core/game.ts'
import { botTick } from './core/bot.ts'
import { LEVELS, type Level } from './core/types.ts'
import { createView, type SceneStats } from './render/scene.ts'
import { createHud, startScreen } from './ui/hud.ts'
import { lookup, vocabKey, vocabToLex, type VocabStore } from './core/vocab.ts'
import type { ProfileByLang } from './core/pedagogia.ts'
import { emptyDiary, type DiaryStore } from './core/diario.ts'
import { rpg } from './content/rpg.ts'
import { normalizeHero } from './core/rpg.ts'
import { renderSheet, toasts } from './ui/ficha.ts'
import { createMinimap } from './ui/minimapa.ts'
import { hasAudio, availableVoiceIds, isSpeaking, loadVoices, playLine, setMuted, muted } from './audio.ts'
import {
  captureMemory, challengeById, cityChallenges, cityNpcStatuses, highlightedChallengeIds,
  loadSavedMemory, nextPendingChallenge, priorities, questEvidence, serializeSavedMemory,
  suggestedReason, type ChoiceReason,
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
  base: CANONICAL_KNOWLEDGE,
  getCityId: () => ref.current?.city.id ?? cityId,
  getLevel: () => ref.current?.state.level ?? 'A1',
  getFlags: () => ref.current?.state.flags ?? [],
  getDiary: () => ref.current?.state.diary ?? saved.diary ?? emptyDiary(),
  onDiaryChange: next => {
    const g = ref.current
    if (!g) return
    g.state.diary = next
    g.state.memoryRevision++
    saveState(g)
    updateGuideBadge()
  },
  onNavigate: target => {
    const g = ref.current
    if (!g) return
    guideCtrl.close()
    ;(document.querySelector('#missao') as HTMLElement).hidden = true
    ;(document.querySelector('#ficha') as HTMLElement).hidden = true
    if (g.state.phase !== 'explorar') return

    if (target.city && target.city !== g.city.id) {
      const station = g.map.stations?.[0]
      if (station) {
        setNpcFocus(g, null, false)
        setTarget(g, { ...station.at })
      }
      return
    }
    if (target.npcId) {
      setNpcFocus(g, target.npcId, true)
      return
    }
    if (target.place) {
      const lower = target.place.toLowerCase()
      const station = g.map.stations?.find(st => lower.includes(st.label.toLowerCase()) || lower.includes('bahnhof') || lower.includes('gare'))
      if (station) {
        setNpcFocus(g, null, false)
        setTarget(g, { ...station.at })
        return
      }
      const lbl = g.map.labels.find(l => l.text.toLowerCase().includes(lower) || lower.includes(l.text.toLowerCase()))
      if (lbl) {
        setNpcFocus(g, null, false)
        setTarget(g, { ...lbl.at })
      }
    }
  },
  now: () => {
    const g = ref.current
    return g ? g.state.clockBase + Math.round(g.state.t * 1000) : Date.now()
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
  const audio = req.line && hasAudio(req.line) ? req.line
    : lookup(g.city, req.word.de, { level: g.state.level, manifestIds: availableVoiceIds() }).audio?.line
  vocabCtrl.open({ ...req, line: audio, hasAudio: Boolean(audio && hasAudio(audio)) })
}

function overlayOpen() {
  return !(document.querySelector('#inicio') as HTMLElement).hidden ||
    !(document.querySelector('#fim') as HTMLElement).hidden ||
    !(document.querySelector('#ficha') as HTMLElement).hidden ||
    !(document.querySelector('#missao') as HTMLElement).hidden ||
    guideCtrl.isOpen() ||
    vocabCtrl.isOpen()
}

function bindCardVocab(container: HTMLElement, g: Game, fonte: 'quest' | 'desafio', challengeId: string, retrospectivo = false) {
  const gloss = g.city.tuning[g.state.level].gloss
  container.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => b.onclick = () => {
    const word = g.city.lexicon.find(w => w.de === b.dataset.vocab)
    if (!word) return
    openVocab({
      word, lang: g.city.lang, gloss, context: b.dataset.ctx ?? word.de,
      hasAudio: false, fonte, challengeId, retrospectivo,
    })
  })
}

function focusAndWalk(g: Game, npcId: string) {
  ;(document.querySelector('#missao') as HTMLElement).hidden = true
  ;(document.querySelector('#ficha') as HTMLElement).hidden = true
  guideCtrl.close()
  if (g.state.phase === 'explorar') setNpcFocus(g, npcId, true)
}

function showBoard() {
  const g = ref.current
  if (!g) return
  const prioItems = priorities(g, saved.interesses)
  const highlighted = highlightedChallengeIds(prioItems)
  const el = document.querySelector('#missao') as HTMLElement
  el.innerHTML = renderCityBoardHtml({
    game: g,
    filterMode: boardFilterMode,
    filterValue: boardFilterValue,
    highlightedChallengeIds: highlighted,
  })
  el.hidden = false

  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => {
    el.hidden = true
  })
  el.querySelectorAll<HTMLButtonElement>('[data-board-mode]').forEach(b => b.onclick = () => {
    boardFilterMode = (b.dataset.boardMode as CityBoardFilterMode) ?? 'todos'
    boardFilterValue = ''
    showBoard()
  })
  el.querySelectorAll<HTMLButtonElement>('[data-board-value]').forEach(b => b.onclick = () => {
    const val = b.dataset.boardValue ?? ''
    boardFilterValue = boardFilterValue === val ? '' : val
    showBoard()
  })
  el.querySelectorAll<HTMLButtonElement>('[data-board-goto]').forEach(b => b.onclick = () => {
    const npcId = b.dataset.boardGoto
    if (npcId) focusAndWalk(g, npcId)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-board-preview]').forEach(b => b.onclick = () => {
    const cid = b.dataset.boardPreview
    if (cid) showForecast(cid)
  })
}

function showForecast(challengeId?: string) {
  const g = ref.current
  if (!g) return
  const chs = cityChallenges(g.city.id)
  if (!chs.length) { showBoard(); return }
  const ch = (challengeId ? challengeById(challengeId) : undefined)
    ?? nextPendingChallenge(g.city.id, g.state.flags)
    ?? chs[0]
  if (!ch) { showBoard(); return }

  const prioItems = priorities(g, saved.interesses)
  const highlighted = highlightedChallengeIds(prioItems)
  const reason = choiceReasons.get(ch.id) ?? suggestedReason(prioItems, ch.id)
  choiceReasons.set(ch.id, reason)
  const priorityLabels = prioItems
    .filter(p => p.active && p.matchingChallengeIds.includes(ch.id))
    .map(p => p.label)

  const el = document.querySelector('#missao') as HTMLElement
  el.innerHTML = renderForecastCard({
    challenge: ch,
    level: g.state.level,
    lexicon: g.city.lexicon,
    reason,
    highlighted: highlighted.has(ch.id),
    priorityLabels,
    allChallenges: chs,
    doneFlags: g.state.flags,
    npcStatuses: cityNpcStatuses(g),
    activeNpcFocus: g.state.activeNpcFocus,
  })
  el.hidden = false

  bindCardVocab(el, g, 'quest', ch.id)
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => { el.hidden = true })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="select"]').forEach(b => b.onclick = () => showForecast(b.dataset.challenge))
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="reason"]').forEach(b => b.onclick = () => {
    choiceReasons.set(ch.id, (b.dataset.reason as ChoiceReason) ?? 'interesse')
    showForecast(ch.id)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="start"]').forEach(b => b.onclick = () => {
    el.hidden = true
    const npcId = b.dataset.npc ?? ch.contexto.npc
    if (npcId && g.state.phase === 'explorar') setNpcFocus(g, npcId, true)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="focus-npc"]').forEach(b => b.onclick = () => {
    const npcId = b.dataset.npc
    if (npcId) focusAndWalk(g, npcId)
  })
}

function showEvidence(challengeId: string) {
  const g = ref.current
  const ch = challengeById(challengeId)
  if (!g || !ch) return
  const ev = questEvidence(g, ch, choiceReasons.get(ch.id) ?? 'interesse')
  const next = nextPendingChallenge(g.city.id, g.state.flags)
  const el = document.querySelector('#missao') as HTMLElement
  el.innerHTML = renderEvidenceCard({
    challenge: ch,
    evidence: ev,
    lexicon: g.city.lexicon,
    nextChallenge: next && next.id !== ch.id ? next : undefined,
  })
  el.hidden = false
  bindCardVocab(el, g, 'desafio', ch.id, true)
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => { el.hidden = true })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="preview"]').forEach(b => b.onclick = () => showForecast(b.dataset.challenge))
}

const hud = createHud(ref, persist, {
  choiceReasons,
  bot,
  isBlocked: () => vocabCtrl.isOpen() || guideCtrl.isOpen(),
  onPersist: () => saveState(ref.current),
  onOpenVocab: openVocab,
  onShowEvidence: showEvidence,
  onDiaryChanged: () => {
    updateGuideBadge()
    if (guideCtrl.isOpen()) guideCtrl.render()
  },
  onGotoNpc: npcId => {
    const g = ref.current
    if (g && g.state.phase === 'explorar') setNpcFocus(g, npcId, true)
  },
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
      profile: () => ProfileByLang
      diary: () => DiaryStore
      sceneStats: () => SceneStats
      showBoard: () => void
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
  diary: () => ref.current?.state.diary ?? saved.diary ?? emptyDiary(),
  sceneStats: () => view.stats(),
  showBoard,
  showForecast,
  showEvidence,
  openGuide: tab => guideCtrl.open(tab),
}

function start(level: Level) {
  const hero = bot ? undefined : normalizeHero(saved.hero, cityId)
  if (hero) hero.city = cityId
  const savedWorld = bot
    ? undefined
    : saved.world ?? (saved.lenaAmiga && cityId === 'freiburg'
      ? { freiburg: { flags: ['amiga', 'devolvido'], completedStorylets: ['lena-barco'], npcMemory: {} } }
      : undefined)
  ref.current = newGame(city, cityMap, level, {
    lenaAmiga: !bot && saved.lenaAmiga,
    hero,
    profile: bot ? undefined : saved.profile,
    vocab: bot ? undefined : saved.vocab,
    world: savedWorld,
    diary: bot ? undefined : saved.diary,
    freeExplore: !bot,
    now: Date.now(),
  }, rpg)
  document.body.dataset.nivel = level
  ;(document.querySelector('#fichaBtn') as HTMLElement).hidden = false
  ;(document.querySelector('#missaoBtn') as HTMLElement).hidden = false
  ;(document.querySelector('#guiaBtn') as HTMLElement).hidden = false
  updateGuideBadge()
  document.body.dataset.fase = 'explorar'
  if (!bot) showBoard()
}

void loadVoices()
const pre = params.get('nivel') as Level | null
if (pre && LEVELS.includes(pre)) { (document.querySelector('#inicio') as HTMLElement).hidden = true; start(pre) }
else startScreen(start, saved.visitas, saved.lenaAmiga, city.name, city.lang)

canvas.addEventListener('pointerdown', e => {
  const g = ref.current
  if (!g || overlayOpen()) return
  const p = view.pick(e.clientX, e.clientY)
  if (p) {
    if (g.state.activeNpcFocus) {
      const fp = npcPos(g, g.state.activeNpcFocus)
      if (Math.hypot(p.x - fp.x, p.z - fp.z) > 3) setNpcFocus(g, null, false)
    }
    setTarget(g, p)
  }
})
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    guideCtrl.close()
    vocabCtrl.close()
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

;(document.querySelector('#missaoBtn') as HTMLButtonElement).onclick = () => showBoard()
;(document.querySelector('#guiaBtn') as HTMLButtonElement).onclick = () => guideCtrl.toggle()
;(document.querySelector('#fichaBtn') as HTMLButtonElement).onclick = () => {
  if (ref.current) {
    renderSheet(
      ref.current,
      () => saveHero(ref.current!),
      { activePriorities: saved.interesses },
      {
        onOpenChallenge: cid => showForecast(cid),
        onOpenDiary: () => guideCtrl.open('diario'),
        onGotoNpc: npcId => focusAndWalk(ref.current!, npcId),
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
    let rem = overlayOpen() ? 0 : frameDt
    while (rem > 0) {
      const dt = Math.min(0.05, rem)
      rem -= dt
      const prevPhase = g.state.phase
      if (dx || dz) nudge(g, { x: -dx + dz, z: -dx - dz }, dt)
      if (bot && !vocabCtrl.isOpen() && !guideCtrl.isOpen()) {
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
    const motives = travelMotives(world, g.city.id, g.state.flags, g.state.diary)
    stationPanel(g, world, to => {
      saveHero(g)
      const u = new URL(location.href)
      u.searchParams.set('cidade', to)
      u.searchParams.set('nivel', g.state.level)
      location.href = u.toString()
    }, motives)
    const nEv = g.state.events.length
    toasts(g)
    if (window.__fb.frames % 3 === 0) minimap(g)
    if (nEv !== lastEv || g.state.memoryRevision !== lastMemoryRevision) {
      lastEv = nEv
      lastMemoryRevision = g.state.memoryRevision
      saveHero(g)
      updateGuideBadge()
    }
  } else view.draw(idle, Math.min(0.05, frameDt))
  window.__fb.frames++
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
