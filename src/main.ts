// Entrada da página: liga núcleo, render, interface, pedagogia, guia/diário, quadro da cidade e áudio.
// ?nivel=A1|A2|B1 pula a tela inicial; ?bot=1 joga sozinho (vídeo e smoke).
import { world } from './content/world.ts'
import { ORDERS } from './content/encomendas/index.ts'
import { expandClueAliases } from './core/storylets.ts'
import { stationPanel } from './ui/trem.ts'
import {
  CANONICAL_KNOWLEDGE, activeChallenge, consultWord, grab, newGame, leaveConversation, navigateToReference, npcPos, nudge, saveWordInGame,
  setNpcFocus, setTarget, step, useGloss, walkTo, type Game,
} from './core/game.ts'
import {
  activeOrderPointInCity, cityOrderProps, consultClue, consultOrderWord, nearbyOrderPoint,
  revealOrderGloss, saveOrderWord, orderPointPosition, orderRewardFlags, type OrderDef,
} from './core/encomendas.ts'
import { botTick } from './core/bot.ts'
import { LEVELS, type Level } from './core/types.ts'
import { bindStreetPointer } from './render/input.ts'
import { createView, type SceneStats } from './render/scene.ts'
import { acoesHeroi } from './ui/acoes-heroi.ts'
import { createHud, startScreen } from './ui/hud.ts'
import { lookup, vocabKey, vocabToLex, type VocabStore } from './core/vocab.ts'
import type { ProfileByLang } from './core/pedagogia.ts'
import { emptyDiary, type DiaryStore } from './core/diario.ts'
import { rpg } from './content/rpg.ts'
import { normalizeHero } from './core/rpg.ts'
import { renderSheet, toasts } from './ui/ficha.ts'
import { createMinimap } from './ui/minimapa.ts'
import { hasAudio, availableVoiceIds, isSpeaking, loadVoices, playLine, setMuted, muted, stop as stopAudio, bindAudioLifecycle } from './audio.ts'
import './audio-motivos.ts'
import {
  captureMemory, challengeById, cityChallenges, cityDestinations, cityNpcStatuses, cityProgressSummary,
  highlightedChallengeIds, nextPendingChallenge, priorities, questEvidence, resetCityVisit,
  suggestedReason, type ChoiceReason,
} from './ui/pedagogia-bridge.ts'
import { createVocabController, type OpenVocabRequest } from './ui/vocab.ts'
import { createGuideController, type GuideTab } from './ui/guia.ts'
import {
  renderCityBoardHtml, renderEvidenceCard, renderForecastCard,
  type CityBoardFilterMode,
} from './ui/missao.ts'
import { createOrderController, renderOrdersListHtml } from './ui/encomendas.ts'
import { memoryStorage } from './ui/memoria.ts'
import { isGameWorkerScope } from './ui/cache.ts'

// Guarda contra eventual Service Worker residual sob /jogo/ (nunca toca em SW da raiz /).
if ('serviceWorker' in navigator && typeof navigator.serviceWorker.getRegistrations === 'function') {
  void navigator.serviceWorker.getRegistrations().then(regs => {
    for (const reg of regs) {
      if (isGameWorkerScope(reg.scope)) void reg.unregister().catch(() => {})
    }
  }).catch(() => {})
}

const params = new URLSearchParams(location.search)
const bot = params.get('bot') === '1'
const canvas = document.querySelector('#cena') as HTMLCanvasElement
const ref: { current: Game | null } = { current: null }
const storage = memoryStorage(bot, () => localStorage)
let saved = storage.load()

const choiceReasons = new Map<string, ChoiceReason>()

const saveState = (g?: Game | null) => {
  if (bot) return
  if (g) captureMemory(saved, g, false, choiceReasons)
  storage.save(saved)
}
let finished = false
let lastEv = 0
let lastMemoryRevision = -1
const saveHero = (g: Game) => saveState(g)
const persist = (g: Game) => {
  if (!bot && !finished) {
    captureMemory(saved, g, true, choiceReasons)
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

const cityNames = Object.fromEntries(Object.entries(world.cities).map(([id, c]) => [id, c.content.name]))
const currentOrderProps = cityOrderProps(ORDERS, city, cityMap)
const view = createView(canvas, cityMap, city, currentOrderProps)
const idle = newGame(city, cityMap, 'A1')

let activeOrderVocab: { order: OrderDef; stage: 'clue' | 'counter' } | null = null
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
  onOpen: () => stopAudio(),
  base: CANONICAL_KNOWLEDGE,
  getCityId: () => ref.current?.city.id ?? cityId,
  getLevel: () => ref.current?.state.level ?? 'A1',
  getFlags: () => ref.current?.state.flags ?? [],
  getDiary: () => ref.current?.state.diary ?? saved.diary ?? emptyDiary(),
  onDiaryChange: (next, added) => {
    const g = ref.current
    if (!g) return
    g.state.diary = next
    if (added?.id.startsWith('pista:') && !g.state.flags.includes(added.id)) g.state.flags.push(added.id)
    expandClueAliases(g.city, g.state.flags)
    g.state.memoryRevision++
    saveState(g)
    updateGuideBadge()
  },
  onAskResult: () => {
    const g = ref.current
    if (g && activeChallenge(g)) useGloss(g)
  },
  onNavigate: target => {
    const g = ref.current
    if (!g || !navigateToReference(g, target)) return
    guideCtrl.close()
    orderCtrl.close()
    ;(document.querySelector('#missao') as HTMLElement).hidden = true
    ;(document.querySelector('#ficha') as HTMLElement).hidden = true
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
    if (activeOrderVocab && !req.retrospectivo) {
      revealOrderGloss(g, activeOrderVocab.order, activeOrderVocab.stage)
    } else {
      useGloss(g, req.challengeId, !req.retrospectivo)
    }
    saveState(g)
  },
  onLookup: req => {
    const g = ref.current!
    const e = activeOrderVocab
      ? consultOrderWord(g, activeOrderVocab.order, req.lang, req.word, req.context, activeOrderVocab.stage, req.gloss !== 'ajuda', Boolean(req.retrospectivo))
      : consultWord(g, req.word.de, req.fonte, req.context, req.challengeId, !req.retrospectivo)
    saveState(g)
    return e
  },
  onSave: req => {
    const g = ref.current!
    if (activeOrderVocab) {
      const res = saveOrderWord(g, activeOrderVocab.order, req.lang, req.word, req.context, activeOrderVocab.stage)
      saveState(g)
      return res
    }
    const duplicate = Boolean(g.state.vocab.entries[vocabKey(req.lang, req.word.de)]?.saved)
    const entry = saveWordInGame(g, req.word.de, req.fonte, req.context, req.challengeId)
    saveState(g)
    return { entry, duplicate }
  },
})

function openVocab(req: OpenVocabRequest & { order?: OrderDef; orderStage?: 'clue' | 'counter' }) {
  const g = ref.current
  if (!g) return
  activeOrderVocab = req.order ? { order: req.order, stage: req.orderStage ?? 'clue' } : null
  // Se a fala atual não foi gravada, procura somente entre clipes reais existentes.
  const audio = req.line && hasAudio(req.line) ? req.line
    : (!req.order ? lookup(g.city, req.word.de, { level: g.state.level, manifestIds: availableVoiceIds() }).audio?.line : undefined)
  vocabCtrl.open({ ...req, line: audio, hasAudio: Boolean(audio && hasAudio(audio)) })
}

const orderCtrl = createOrderController({
  container: document.querySelector('#encomenda') as HTMLElement,
  orders: ORDERS,
  getGame: () => ref.current,
  cityNames,
  isMuted: () => muted,
  availableAudioIds: availableVoiceIds,
  getAllEvidences: () => {
    const g = ref.current
    const seen = new Set<string>()
    const out = []
    for (const ev of [...(g?.state.evidence ?? []), ...Object.values(saved.progresso).flatMap(p => p.evidence)]) {
      const k = `${ev.challengeId}|${ev.lang}|${ev.skill}|${ev.t}|${ev.detalhe ?? ''}`
      if (seen.has(k)) continue
      seen.add(k)
      out.push(ev)
    }
    return out
  },
  onPersist: () => { saveState(ref.current); updateGuideBadge() },
  onWalkTo: point => {
    const g = ref.current
    if (g && g.state.phase === 'explorar') { setNpcFocus(g, null, false); walkTo(g, point) }
  },
  onWalkToStation: () => {
    const g = ref.current
    const st = g?.map.stations?.[0]
    if (g && st && g.state.phase === 'explorar') { setNpcFocus(g, null, false); walkTo(g, st.at) }
  },
  onOpenVocab: openVocab,
  onOpen: () => stopAudio(),
})

function overlayOpen() {
  return !(document.querySelector('#inicio') as HTMLElement).hidden ||
    !(document.querySelector('#fim') as HTMLElement).hidden ||
    !(document.querySelector('#ficha') as HTMLElement).hidden ||
    !(document.querySelector('#missao') as HTMLElement).hidden ||
    !(document.querySelector('#encomenda') as HTMLElement).hidden ||
    guideCtrl.isOpen() ||
    vocabCtrl.isOpen() ||
    orderCtrl.isOpen()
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
  orderCtrl.close()
  setNpcFocus(g, npcId, true)
}

function bindOrderList(el: HTMLElement, g: Game) {
  el.querySelectorAll<HTMLButtonElement>('[data-order-list-action="station"]').forEach(b => {
    b.onclick = () => {
      el.hidden = true
      const st = g.map.stations?.[0]
      if (st && g.state.phase === 'explorar') { setNpcFocus(g, null, false); walkTo(g, st.at) }
    }
  })
  el.querySelectorAll<HTMLButtonElement>('[data-order-list-action="walk"]').forEach(b => {
    b.onclick = () => {
      const order = ORDERS.find(o => o.id === b.dataset.order)
      if (!order) return
      const pt = activeOrderPointInCity(order, g.state.orders[order.id], g.city.id)
      el.hidden = true
      if (pt && g.state.phase === 'explorar') { setNpcFocus(g, null, false); walkTo(g, orderPointPosition(pt.point, g.city, g.map)) }
    }
  })
  el.querySelectorAll<HTMLButtonElement>('[data-order-list-action="open"]').forEach(b => {
    b.onclick = () => {
      const order = ORDERS.find(o => o.id === b.dataset.order)
      if (!order) return
      const pt = activeOrderPointInCity(order, g.state.orders[order.id], g.city.id)
      el.hidden = true
      orderCtrl.openOrder(order, pt?.point, pt?.mode)
    }
  })
  el.querySelectorAll<HTMLButtonElement>('[data-order-list-action="consult"]').forEach(b => {
    b.onclick = () => {
      const order = ORDERS.find(o => o.id === b.dataset.order)
      if (!order) return
      consultClue(g, order)
      saveState(g)
      el.hidden = true
      orderCtrl.openOrder(order, order.cluePoint, 'clue')
    }
  })
}

function showBoard() {
  const g = ref.current
  if (!g) return
  guideCtrl.close()
  orderCtrl.close()
  ;(document.querySelector('#ficha') as HTMLElement).hidden = true
  const prioItems = priorities(g, saved.interesses)
  const highlighted = highlightedChallengeIds(prioItems)
  const el = document.querySelector('#missao') as HTMLElement
  el.innerHTML = renderCityBoardHtml({
    game: g,
    filterMode: boardFilterMode,
    filterValue: boardFilterValue,
    highlightedChallengeIds: highlighted,
    ordersHtml: renderOrdersListHtml({ orders: ORDERS, progressMap: g.state.orders, currentCityId: g.city.id, cityNames }),
  })
  bindOrderList(el, g)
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
    if (npcId) {
      const cid = cityNpcStatuses(g).find(st => st.npcId === npcId)?.challengeId
        ?? g.city.challenges?.find(ch => ch.contexto.npc === npcId)?.id
      if (cid) choiceReasons.set(cid, boardFilterMode === 'habilidade' ? 'habilidade' : 'interesse')
      focusAndWalk(g, npcId)
    }
  })
  el.querySelectorAll<HTMLButtonElement>('[data-board-preview]').forEach(b => b.onclick = () => {
    const cid = b.dataset.boardPreview
    if (cid) {
      choiceReasons.set(cid, boardFilterMode === 'habilidade' ? 'habilidade' : 'interesse')
      showForecast(cid)
    }
  })
}

function showForecast(challengeId?: string) {
  const g = ref.current
  if (!g) return
  guideCtrl.close()
  orderCtrl.close()
  ;(document.querySelector('#ficha') as HTMLElement).hidden = true
  const chs = cityChallenges(g.city.id)
  if (!chs.length) { showBoard(); return }
  const next = nextPendingChallenge(g.city.id, g.state.flags)
  const ch = (challengeId ? chs.find(c => c.id === challengeId) ?? challengeById(challengeId) : undefined)
    ?? next
    ?? chs[chs.length - 1]
  if (!ch) { showBoard(); return }
  const prioItems = priorities(g, saved.interesses)
  const highlighted = highlightedChallengeIds(prioItems)
  const reason = choiceReasons.get(ch.id) ?? suggestedReason(prioItems, ch.id)
  choiceReasons.set(ch.id, reason)
  const priorityLabels = prioItems
    .filter(p => p.active && p.matchingChallengeIds.includes(ch.id))
    .map(p => p.label)

  const ordersHtml = renderOrdersListHtml({
    orders: ORDERS,
    progressMap: g.state.orders,
    currentCityId: g.city.id,
    cityNames,
  })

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
    cityName: g.city.name,
    destinations: cityDestinations(g.city.id),
    ordersHtml,
  })
  el.hidden = false

  bindCardVocab(el, g, 'quest', ch.id, Boolean(ch.contexto.fimFlags?.some(f => g.state.flags.includes(f))))
  bindOrderList(el, g)
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => { el.hidden = true })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="select"]').forEach(b => b.onclick = () => showForecast(b.dataset.challenge))
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="reason"]').forEach(b => b.onclick = () => {
    const nextReason = (b.dataset.reason as ChoiceReason) || 'interesse'
    choiceReasons.set(ch.id, nextReason)
    saveState(g)
    showForecast(ch.id)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="start"]').forEach(b => b.onclick = () => {
    choiceReasons.set(ch.id, reason)
    saveState(g)
    el.hidden = true
    const npcId = b.dataset.npc ?? ch.contexto.npc
    if (npcId) setNpcFocus(g, npcId, true)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="focus-npc"]').forEach(b => b.onclick = () => {
    const npcId = b.dataset.npc
    if (npcId) focusAndWalk(g, npcId)
  })
  el.querySelector<HTMLButtonElement>('[data-missao-action="evidence"]')?.addEventListener('click', b => {
    const cid = (b.currentTarget as HTMLButtonElement).dataset.challenge || ch.id
    showEvidence(cid)
  })
  el.querySelector<HTMLButtonElement>('[data-missao-action="station"]')?.addEventListener('click', () => {
    el.hidden = true
    const st = g.map.stations?.[0]
    if (st && g.state.phase === 'explorar') walkTo(g, st.at)
  })
  el.querySelector<HTMLButtonElement>('[data-missao-action="new-visit"]')?.addEventListener('click', () => {
    startNewVisit(g.state.level)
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
  isBlocked: overlayOpen,
  onPersist: () => { saveState(ref.current); updateGuideBadge() },
  onOpenVocab: openVocab,
  onShowEvidence: showEvidence,
  onDiaryChanged: () => {
    updateGuideBadge()
    if (guideCtrl.isOpen()) guideCtrl.render()
  },
  onNewVisit: g => startNewVisit(g.state.level),
  orders: ORDERS,
  onOpenOrder: match => orderCtrl.openOrder(match.order, match.point, match.mode),
})

const minimap = createMinimap(
  document.querySelector('#minimapa') as HTMLCanvasElement,
  () => ref.current,
  () => view.movement(0, 1),
  overlayOpen,
  currentOrderProps.map(p => p.renderAt),
)
const keys = new Set<string>()
bindAudioLifecycle(window, document, () => saveState(ref.current))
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

function startNewVisit(level: Level) {
  stopAudio()
  if (!bot) {
    saveState(ref.current)
    saved = resetCityVisit(saved, cityId)
    saved.level = level
    storage.save(saved)
  }
  choiceReasons.clear()
  guideCtrl.close()
  vocabCtrl.close()
  orderCtrl.close()
  keys.clear()
  ;(document.querySelector('#missao') as HTMLElement).hidden = true
  ;(document.querySelector('#fim') as HTMLElement).hidden = true
  ;(document.querySelector('#ficha') as HTMLElement).hidden = true
  ;(document.querySelector('#inicio') as HTMLElement).hidden = true
  finished = false
  start(level)
}

function start(level: Level) {
  const hero = bot ? undefined : normalizeHero(saved.hero, cityId)
  if (hero) hero.city = cityId
  const progress = bot ? undefined : saved.progresso[cityId]
  choiceReasons.clear()
  if (progress) {
    for (const [cid, reason] of Object.entries(progress.choiceReasons)) choiceReasons.set(cid, reason)
  }
  ref.current = newGame(
    city,
    cityMap,
    level,
    {
      lenaAmiga: !bot && saved.lenaAmiga,
      hero,
      profile: bot ? undefined : saved.profile,
      vocab: bot ? undefined : saved.vocab,
      progress,
      progresso: bot ? undefined : saved.progresso,
      world: bot ? undefined : saved.world,
      diary: bot ? undefined : saved.diary,
      freeExplore: !bot,
      orders: bot ? undefined : saved.orders,
      now: Date.now(),
    },
    rpg,
  )
  const flags = ref.current.state.flags
  for (const flag of orderRewardFlags(ORDERS, ref.current.state.orders, cityId)) {
    if (!flags.includes(flag)) flags.push(flag)
  }
  expandClueAliases(city, flags)
  hud.syncInitialChallenges(ref.current)
  lastEv = ref.current.state.events.length
  lastMemoryRevision = ref.current.state.memoryRevision
  if (!bot) {
    saved.level = level
    saveState(ref.current)
  }
  document.body.dataset.nivel = level
  ;(document.querySelector('#fichaBtn') as HTMLElement).hidden = false
  ;(document.querySelector('#missaoBtn') as HTMLElement).hidden = false
  ;(document.querySelector('#guiaBtn') as HTMLElement).hidden = false
  updateGuideBadge()
  ;(document.querySelector('#encomendasBtn') as HTMLElement).hidden = false
  document.body.dataset.fase = 'explorar'
  if (!bot) showBoard()
}

void loadVoices()
const pre = params.get('nivel') as Level | null
if (bot || (pre && LEVELS.includes(pre))) {
  ;(document.querySelector('#inicio') as HTMLElement).hidden = true
  start(pre && LEVELS.includes(pre) ? pre : 'A1')
} else {
  const summary = cityProgressSummary(cityId, saved.progresso[cityId], saved.world?.[cityId])
  startScreen({
    cityName: city.name,
    lang: city.lang,
    visits: saved.visitas,
    friend: saved.lenaAmiga,
    savedLevel: saved.level,
    completedTitles: summary.completedChallenges.map(c => c.titulo),
    nextTitle: summary.nextChallenge?.titulo,
    allDone: summary.allDone,
    hasProgress: summary.hasProgress,
    nextDestinationName: summary.destinations[0]?.name.split('·')[0].trim(),
    onStart: start,
    onNewVisit: level => startNewVisit(level),
  })
}

bindStreetPointer(canvas, view, () => !!ref.current && !overlayOpen(), p => {
  const g = ref.current!
  if (g.state.activeNpcFocus) {
    const fp = npcPos(g, g.state.activeNpcFocus)
    if (Math.hypot(p.x - fp.x, p.z - fp.z) > 3) setNpcFocus(g, null, false)
  }
  if (g.state.phase === 'explorar') walkTo(g, p)
  else setTarget(g, p)
})
const acoesH = acoesHeroi(view, keys, () => !!ref.current && !overlayOpen())
addEventListener('blur', () => keys.clear())
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const wasOverlay = overlayOpen()
    stopAudio()
    guideCtrl.close()
    vocabCtrl.close()
    orderCtrl.close()
    ;(document.querySelector('#missao') as HTMLElement).hidden = true
    ;(document.querySelector('#ficha') as HTMLElement).hidden = true
    if (!wasOverlay && ref.current?.state.freeExplore) leaveConversation(ref.current)
    keys.clear()
    return
  }
  if (overlayOpen() || (e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable]'))) return
  if (e.key === ' ' && e.target instanceof HTMLElement && e.target.closest('button')) return
  if (e.key.startsWith('Arrow')) e.preventDefault()
  keys.add(e.key.toLowerCase())
  if ((e.key === ' ' || e.key.toLowerCase() === 'e') && ref.current) {
    const g0 = ref.current
    if (!grab(g0) && g0.state.phase === 'explorar') {
      const match = nearbyOrderPoint(g0, ORDERS)
      if (match) orderCtrl.openOrder(match.order, match.point, match.mode)
      // Espaço sem nada para pegar nem encomenda por perto: pula
      else if (e.key === ' ') acoesH.tecla(' ', g0)
    }
  } else if (ref.current) acoesH.tecla(e.key, ref.current)
})
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()))
addEventListener('resize', () => view.resize())

;(document.querySelector('#missaoBtn') as HTMLButtonElement).onclick = () => showBoard()
;(document.querySelector('#guiaBtn') as HTMLButtonElement).onclick = () => {
  orderCtrl.close()
  guideCtrl.toggle()
}
;(document.querySelector('#encomendasBtn') as HTMLButtonElement).onclick = () => {
  guideCtrl.close()
  vocabCtrl.close()
  ;(document.querySelector('#missao') as HTMLElement).hidden = true
  ;(document.querySelector('#ficha') as HTMLElement).hidden = true
  if (ref.current?.state.phase === 'dialogo') leaveConversation(ref.current)
  orderCtrl.openList()
}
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
const syncMuteButton = () => {
  som.textContent = muted ? '🔇' : '🔊'
  som.setAttribute('aria-pressed', String(muted))
  som.setAttribute('aria-label', muted ? 'Som desligado (modo mudo)' : 'Som ligado')
  som.classList.toggle('mudo', muted)
}
syncMuteButton()
som.onclick = () => {
  setMuted(!muted)
  syncMuteButton()
}

let last = performance.now()
function frame(now: number) {
  const frameDt = Math.min(0.25, Math.max(0, (now - last) / 1000))
  last = now
  const g = ref.current
  if (g) {
    const k = (a: string, b: string) => keys.has(a) || keys.has(b) ? 1 : 0
    const dx = k('d', 'arrowright') - k('a', 'arrowleft'), dz = k('s', 'arrowdown') - k('w', 'arrowup')
    // Sub-passos de até 50 ms evitam câmera lenta em telas de baixo FPS (ex.: WebGL por software) sem perder precisão.
    acoesH.quadro(g, !!(dx || dz || g.state.target))
    let rem = overlayOpen() || g.state.hero.city !== g.city.id ? 0 : frameDt
    while (rem > 0) {
      const dt = Math.min(0.05, rem)
      rem -= dt
      const prevPhase = g.state.phase
      if ((dx || dz) && !acoesH.pilotando()) nudge(g, view.movement(dx, -dz), dt)
      acoesH.passo(g, dt)
      if (bot && !vocabCtrl.isOpen() && !guideCtrl.isOpen() && !orderCtrl.isOpen()) {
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
    view.draw(g, frameDt)
    hud.update(g, view)
    stationPanel(g, world, to => { stopAudio(); saveHero(g); const u = new URL(location.href); u.searchParams.set('cidade', to); u.searchParams.set('nivel', g.state.level); location.href = u.toString() }, ORDERS, overlayOpen())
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
