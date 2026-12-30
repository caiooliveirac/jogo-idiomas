// Entrada da página: liga núcleo, render, interface, pedagogia e áudio.
// ?nivel=A1|A2|B1 pula a tela inicial; ?bot=1 joga sozinho (vídeo e smoke).
import { baseDoRelogio } from './core/tempo.ts'
import { world } from './content/world.ts'
import { DISCOVERIES } from './content/descobertas/index.ts'
import { ORDERS } from './content/encomendas/index.ts'
import { PROTOTIPOS_PEDAGOGIA } from './content/freiburg-prototipo-pedagogia.ts'
import { contaDaRota, contaProxima, contasAtivas } from './core/prototipo-pedagogia.ts'
import { createContaPalavraController, renderContaMargemHtml } from './ui/conta-palavra.ts'
import { resetStationPanel, stationPanel } from './ui/trem.ts'
import {
  CANONICAL_KNOWLEDGE, aceitarConvite, encerrarConversa, consultWord, useGloss, saveWordInGame, navigateToReference,
  newGame, npcPos, nudge, setNpcFocus, setTarget, walkTo, step, grab, TALK_RADIUS, type Game,
} from './core/game.ts'
import { emptyDiary } from './core/diario.ts'
import { dist, distToPath } from './core/map.ts'
import {
  activeDiscoveryDestination, activeDiscoveryPointInCity, discoveryPointPosition, discoveryTargetPosition,
  discoveryRewardFlags, nearbyDiscoveryArrival, nearbyDiscoveryPoint,
  type DiscoveryDef,
  walkToDiscovery,
} from './core/descobertas.ts'
import {
  activeOrderPointInCity, cityOrderProps, consultClue, consultOrderWord, nearbyOrderPoint,
  revealOrderGloss, saveOrderWord, orderPointPosition, orderRewardFlags, type OrderDef,
} from './core/encomendas.ts'
import {
  activeInterior, enterInterior, executeInteriorAction, exitInterior,
  nearbyInteriorAction, nearbyPortal, type InteriorSession,
} from './core/interiores.ts'
import { botTick } from './core/bot.ts'
import { LEVELS, type Level } from './core/types.ts'
import { bindStreetPointer } from './render/input.ts'
import { criarRenderer, createView, type View } from './render/scene.ts'
import { estatisticasReducaoTexturas, evictarModelos } from './render/modelo.ts'
import { selecionarPerfilAssets } from './render/perfis-bridge.ts'
import { createMedicaoMobile, type RelatorioPerfMobile } from './ui/medicao-bridge.ts'
import { novaAcao } from './core/acao.ts'
import { createViagem, type CenaMontada } from './ui/viagem.ts'
import { createTransicao } from './ui/transicao.ts'
import { dicasPara, dicaSalva, proximaDica, salvarPalavraDaDica } from './core/dicas-estacao.ts'
import { DICAS_ESTACAO, ESTACOES } from './content/dicas-estacao.ts'
import type { Vec } from './core/types.ts'
import { acoesHeroi } from './ui/acoes-heroi.ts'
import { estilosAndar } from './content/elenco.ts'
import { createHud, startScreen } from './ui/hud.ts'
import { subtituloDaCidade } from './core/pacote-cidade.ts'
import { dueWords, lookup, mergeVocab, vocabKey, vocabToLex, type VocabStore } from './core/vocab.ts'
import type { ProfileByLang } from './core/pedagogia.ts'
import { rpg } from './content/rpg.ts'
import { normalizeHero } from './core/rpg.ts'
import { toasts } from './ui/ficha.ts'
import { createMinimap } from './ui/minimapa.ts'
import { createPainel } from './ui/painel.ts'
import './ui/fontes.css' // Nunito e Fraunces (tema da interface); o cartão de chegada usa o fallback até o motor baixar
import './ui/painel.css'
import { ic } from './ui/icones.ts'
import './ui/conversa-livre.css'
import { FICHAS, PERCURSOS } from './content/conversa/index.ts'
import { CURRICULOS, curriculoDe } from './content/curriculo/index.ts'
import { ROTEIROS } from './content/roteiro.ts'
import { flagsPorCidadeDoRoteiro, roteiroDaCidade } from './core/roteiro.ts'
import { renderTrilhaHtml } from './ui/trilha.ts'
import { langDe } from './core/conversa/livro.ts'
import { niveisPorItem } from './core/conversa/motor.ts'
import { conversaLivreAutoral, conversaLivreDerivada, pautaAtivaParaCena, pautaConcluida, substituiCena, voltarParaArvoreDeAula } from './core/conversa/gatilho.ts'
import { fichasDaCidade } from './core/conversa/ficha-derivada.ts'
import { criarConversaLivre, rotaConversaDaUrl } from './ui/conversa-livre.ts'
import { renderTarefasPracaHtml } from './ui/conversa-tarefa.ts'
import { aplicarSaveNoJogo, criarConta, ehSaveVazio, mesclarSaveConta, type Conta, type SaveConta } from './ui/conta.ts'
import { instanteDaEdicao } from './core/save-conta.ts'
import { criarVozNpc } from './ui/voz-npc.ts'
import { criarProgresso } from './ui/progresso.ts'
import './ui/progresso.css'
import { langDisplayName } from './ui/direcao-texto.ts'
import { evidenciaDeMissao, evidenciaDePalavra, evidenciasDeCena } from './core/conversa/fontes.ts'
import { enredoDoMorador } from './core/conversa/enredo.ts'
import { beatsDaPauta, cenaPendente, estadoBeatDaPauta, fecharCenaPelaConversa } from './core/conversa/cena.ts'
import { aplicarConclusaoTarefa, aplicarErroDePratica, aplicarErros, aplicarEvidencias, aplicarRecapitulacaoAula, aplicarVenda, revisarHoje } from './core/conversa/ponte.ts'
import { progressoTarefasVazio, reencontroPendenteParaNpc, tarefaParaNpc, tarefasDaCidade } from './core/conversa/tarefa-estado.ts'
import { agoraJogo } from './core/tempo.ts'
import { hasAudio, availableVoiceIds, isSpeaking, loadVoices, onAudioMute, playLine, setMuted, muted, stop as stopAudio, bindAudioLifecycle } from './audio.ts'
import './audio-motivos.ts'
import {
  captureMemory, challengeById, cityChallenges, cityDestinations, cityNpcStatuses, cityProgressSummary,
  highlightedChallengeIds, memoriaCidade, nextPendingChallenge,
  priorities, questEvidence, resetCityVisit, suggestedReason, type ChoiceReason,
} from './ui/pedagogia-bridge.ts'
import { createVocabController, type OpenVocabRequest } from './ui/vocab.ts'
import { createPratica, renderResumoListaHtml } from './ui/pratica.ts'
import { filaPratica, progressoLista, registrarPratica, type ListaAlvo } from './core/lista-alvo.ts'
import { carregarLista, temLista } from './ui/lista-alvo-carregar.ts'
import { CITY_BOARD_PAGE_SIZE, missionBadgeText, renderCityBoardHtml, renderEvidenceCard, renderForecastCard, type CityBoardFilterMode } from './ui/missao.ts'
import { createGuideController, fabBadgeText, npcLimitsOf, npcProfessionOf, type GuideTab } from './ui/guia.ts'
import { type GuideHighlight, type GuideHighlightOpts } from './ui/guia-destaque.ts'
import { applyGuideHighlight as applyCoreGuideHighlight, askNpcOutOfQuest } from './core/game.ts'
import { GUIDE_HIGHLIGHT_OBJECT_KINDS, npcProfileFor, suggestedQuestions as sugestoesDoMorador, type GuideHighlight as CoreGuideHighlight, type GuideHighlightObjectKind } from './core/conhecimento.ts'
import { createOrderController, renderOrdersListHtml } from './ui/encomendas.ts'
import { createDiscoveryController, discoveryVocabCallbacks, renderDiscoveriesListHtml } from './ui/descobertas.ts'
import { createInteriorController, createInteriorHost } from './ui/interior.ts'
import { memoryStorage } from './ui/memoria.ts'
import { CHAVES_DADOS_LOCAIS, gravarPreferenciasLocais, lerPreferenciasLocais, observarPreferenciasLocais } from './ui/dados-locais.ts'
import { lerAmbienteApp, type AmbienteApp } from './ui/app-ambiente.ts'
import { perfilLeve } from './render/gpu.ts'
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
const pre = params.get('nivel') as Level | null
const canvas = document.querySelector('#cena') as HTMLCanvasElement
const ref: { current: Game | null } = { current: null }
// App Apple (#657): antes de qualquer leitura, devolve ao armazenamento do navegador o que o espelho nativo guardou
// (o WebKit pode limpar o armazenamento entre atualizações). Na web, `__JOGO_DADOS_INICIAIS__` não existe.
const storage = memoryStorage(bot, () => localStorage)
storage.hidratar((window as { __JOGO_DADOS_INICIAIS__?: unknown }).__JOGO_DADOS_INICIAIS__ ?? null)
let saved = storage.load()
const stPrefs = storage.armazenamento()
let contaRef: Conta | null = null
let aplicandoDaConta = false
let haviaSaveInicial = !bot && !ehSaveVazio({ v: 1, atualizadoEm: 0, memoria: saved, preferencias: lerPreferenciasLocais(stPrefs) })
let saveAlteradoEm = bot ? 0 : (saved.ultimaSessao ?? (haviaSaveInicial ? Date.now() : 0))
let jogadorInteragiu = false
let cidadeAlvoDaConta: string | null = null
let manterTelaInicial = false
let saveRemotoPendente: SaveConta | null = null

const choiceReasons = new Map<string, ChoiceReason>()

const saveState = (g?: Game | null) => {
  if (bot) return
  if (g) {
    captureMemory(saved, g, false, choiceReasons)
    // captureMemory aproveita referências do Game; o snapshot para a conta não pode
    // mudar a cada frame (relógio andando) sem uma gravação real.
    saved = structuredClone(saved)
  }
  storage.save(saved)
  if (!aplicandoDaConta) {
    haviaSaveInicial = true
    saveAlteradoEm = Date.now()
    contaRef?.saveMudou()
  }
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

// Cidade viva agora. Troca em página (#595): `viajarPara` descarta a cena, monta a do destino e religa tudo.
const cidadeDaUrl = (busca: URLSearchParams) => {
  const q = busca.get('cidade')
  return q && world.cities[q] ? q : null
}
let cityId = cidadeDaUrl(params) ?? (() => {
  const c = saved.hero?.city
  return !bot && c && world.cities[c] ? c : 'freiburg'
})()
let { content: city, map: cityMap } = world.cities[cityId]
// Rota jogável direta (#678/#924): ?cidade=freiburg&nivel=A1&conversa=lena&voz=1&teste=1 ou ?cidade=strasbourg&tarefa=strasbourg-padaria-troco-a1.
const rotaConversa = bot ? null : rotaConversaDaUrl(params, fichasDaCidade(city, FICHAS[cityId], CANONICAL_KNOWLEDGE.npcs), tarefasDaCidade(city))
document.title = city.name

const cityNames = Object.fromEntries(Object.entries(world.cities).map(([id, c]) => [id, c.content.name]))
let currentOrderProps = cityOrderProps(ORDERS, city, cityMap)
// Pontos das encomendas: o mesmo array (minimapa e painel guardam a referência) é refeito a cada cidade.
const orderPoints: Vec[] = currentOrderProps.map(p => p.renderAt)
// Uma View por cidade, um único WebGLRenderer para todas; `view` é a fachada estável que o resto do main usa.
let activeView: View | null = null
let cenaViva = false
const acaoHeroiCompartilhada: View['acaoHeroi'] = { estado: novaAcao(), quadro: { altura: 0, avanco: 0, progresso: 0 }, campainhaEm: -99 }
const view = new Proxy({} as View, {
  get(_, k) {
    if (k === 'acaoHeroi') return acaoHeroiCompartilhada
    const v = activeView as unknown as Record<string | symbol, unknown> | null
    if (!v) return () => undefined
    const x = v[k]
    return typeof x === 'function' ? (x as (...a: unknown[]) => unknown).bind(v) : x
  },
  set(_, k, value) {
    if (activeView) (activeView as unknown as Record<string | symbol, unknown>)[k] = value
    return true
  },
})
let idle = newGame(city, cityMap, 'A1')
let rendererUnico: View['renderer'] | null = null

// Tela de transição (#595): dica da estação no idioma do destino; salvar palavra é só revisão (sem evidência).
const dicasVistas: string[] = []
const nivelAtual = (): Level => ref.current?.state.level ?? (saved.level as Level | undefined) ?? (pre && LEVELS.includes(pre) ? pre : 'A1')
const vocabAtual = (): VocabStore => {
  if (ref.current) return ref.current.state.vocab
  saved.vocab ??= { v: 1, entries: {} }
  return saved.vocab as VocabStore
}
const transicao = createTransicao({
  container: document.querySelector('#transicao') as HTMLElement,
  dica: lang => proximaDica(DICAS_ESTACAO, lang, nivelAtual(), dicasVistas),
  temOutra: lang => dicasPara(DICAS_ESTACAO, lang, nivelAtual()).length > 1,
  hasAudio: d => Boolean(d.audioLine && hasAudio(d.audioLine)),
  ouvir: d => { if (d.audioLine) playLine(d.audioLine) },
  salva: d => dicaSalva(vocabAtual(), d),
  salvar: d => {
    const store = vocabAtual()
    const r = salvarPalavraDaDica(store, d)
    if (r.duplicate || !r.entry) return
    // persiste só o vocabulário (o jogo pode não existir no meio da troca); sem Evidence, sem profile
    saved.vocab = store
    if (!bot) {
      storage.save(saved)
      contaRef?.vocabMudou()
      if (!aplicandoDaConta) { saveAlteradoEm = Date.now(); contaRef?.saveMudou() }
    }
  },
  tentar: () => { void viagem.tentarDeNovo() },
  voltar: () => { void viagem.voltar() },
  nomeCidade: id => world.cities[id]?.content.name.split('·')[0].trim() ?? id,
  destino: id => {
    const c = world.cities[id]
    return { cityId: id, cidade: c.content.name, lang: c.content.lang, estacao: ESTACOES[id]?.local, estacaoPt: ESTACOES[id]?.pt }
  },
})

let activeOrderVocab: { order: OrderDef; stage: 'clue' | 'counter' } | null = null
let activeDiscoveryVocab: ReturnType<typeof discoveryVocabCallbacks> | null = null

const vocabCtrl = createVocabController({
  container: document.querySelector('#vocab-painel') as HTMLElement,
  onPlayAudio: line => { playLine(line) },
  onRevealTranslation: req => {
    const g = ref.current!
    if (activeDiscoveryVocab) {
      activeDiscoveryVocab.onRevealTranslation?.(req)
      return
    } else if (activeOrderVocab && !req.retrospectivo) {
      revealOrderGloss(g, activeOrderVocab.order, activeOrderVocab.stage)
    } else {
      useGloss(g, req.challengeId, !req.retrospectivo)
    }
    saveState(g)
  },
  onLookup: req => {
    const g = ref.current!
    if (activeDiscoveryVocab) return activeDiscoveryVocab.onLookup(req)
    const e = activeOrderVocab
      ? consultOrderWord(g, activeOrderVocab.order, req.lang, req.word, req.context, activeOrderVocab.stage, req.gloss !== 'ajuda', Boolean(req.retrospectivo))
      : consultWord(g, req.word.de, req.fonte, req.context, req.challengeId, !req.retrospectivo, req.word.pt)
    saveState(g)
    return e
  },
  onSave: req => {
    const g = ref.current!
    if (activeDiscoveryVocab) return activeDiscoveryVocab.onSave(req)
    if (activeOrderVocab) {
      const res = saveOrderWord(g, activeOrderVocab.order, req.lang, req.word, req.context, activeOrderVocab.stage)
      saveState(g)
      return res
    }
    const duplicate = Boolean(g.state.vocab.entries[vocabKey(req.lang, req.word.de)]?.saved)
    const entry = saveWordInGame(g, req.word.de, req.fonte, req.context, req.challengeId, req.word.pt)
    saveState(g)
    return { entry, duplicate }
  },
})

function openVocab(req: OpenVocabRequest & { order?: OrderDef; orderStage?: 'clue' | 'counter'; discovery?: DiscoveryDef }) {
  const g = ref.current
  if (!g) return
  activeOrderVocab = req.order ? { order: req.order, stage: req.orderStage ?? 'clue' } : null
  activeDiscoveryVocab = req.discovery ? discoveryVocabCallbacks(g, req.discovery, () => saveState(g)) : null
  // Se a fala atual não foi gravada, procura somente entre clipes reais existentes.
  const audio = req.line && hasAudio(req.line) ? req.line
    : (!req.order && !req.discovery ? lookup(g.city, req.word.de, { level: g.state.level, manifestIds: availableVoiceIds() }).audio?.line : undefined)
  // Palpite antes da tradução (P-41): só com palavras da própria cidade; encomendas e descobertas seguem como antes.
  const palpiteEntre = !req.order && !req.discovery && req.lang === g.city.lang ? g.city.lexicon : undefined
  vocabCtrl.open({ ...req, line: audio, hasAudio: Boolean(audio && hasAudio(audio)), palpiteEntre })
}

function collectAllEvidences() {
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
}

function routeToStreetPoint(g: Game | null, point: { x: number; z: number }, direct = false) {
  if (!g || g.state.phase !== 'explorar') return
  if (activeInterior(g)) {
    interiorCtrl.close()
    if (exitInterior(g)) saveState(g)
  }
  if (direct) setTarget(g, point)
  else walkTo(g, point)
}

function routeToDiscoveryPoint(g: Game | null, point: { x: number; z: number }) {
  if (!g || g.state.phase !== 'explorar') return
  if (activeInterior(g)) {
    interiorCtrl.close()
    if (exitInterior(g)) saveState(g)
  }
  walkToDiscovery(g, point)
}

const interiorCtrl = createInteriorController({
  container: document.querySelector('#interior-painel') as HTMLElement,
  onOpenVocab: openVocab,
  onPersist: () => saveState(ref.current),
  onRevealGloss: () => {
    const g = ref.current
    if (g) useGloss(g, undefined, g.city.tuning[g.state.level].gloss === 'ajuda')
  },
})
const orderCtrl = createOrderController({
  container: document.querySelector('#encomenda') as HTMLElement,
  orders: ORDERS,
  getGame: () => ref.current,
  cityNames,
  isMuted: () => muted,
  availableAudioIds: availableVoiceIds,
  getAllEvidences: collectAllEvidences,
  onPersist: () => saveState(ref.current),
  onWalkTo: point => routeToStreetPoint(ref.current, point),
  onWalkToStation: () => {
    const g = ref.current
    const st = g?.map.stations?.[0]
    if (st) routeToStreetPoint(g, st.at)
  },
  onOpenVocab: openVocab,
  onOpen: () => stopAudio(),
})

const discoveryCtrl = createDiscoveryController({
  container: document.querySelector('#descoberta') as HTMLElement,
  discoveries: DISCOVERIES,
  getGame: () => ref.current,
  cityNames,
  isMuted: () => muted,
  availableAudioIds: availableVoiceIds,
  getAllEvidences: collectAllEvidences,
  onPersist: () => saveState(ref.current),
  onWalkTo: point => routeToDiscoveryPoint(ref.current, point),
  onWalkToStation: () => {
    const g = ref.current
    const st = g?.map.stations?.[0]
    if (st) routeToStreetPoint(g, st.at)
  },
  onOpenVocab: openVocab,
  onOpen: () => stopAudio(),
})

// Fatia da missão #1070: só as lousas dos manifestos ligados (`ativo`) entram no jogo.
const CONTAS_PALAVRA = contasAtivas(PROTOTIPOS_PEDAGOGIA)
const contaPalavraCtrl = createContaPalavraController({
  container: document.querySelector('#conta-palavra') as HTMLElement,
  getGame: () => ref.current,
  onPersist: () => saveState(ref.current),
  onOpen: () => stopAudio(),
})

const interiorHost = createInteriorHost({
  getGame: () => ref.current,
  orders: ORDERS,
  interiorCtrl,
  openOrder: (order, point, mode) => orderCtrl.openOrder(order, point, mode),
  onPersist: () => saveState(ref.current),
  onBeforeOpen: () => stopAudio(),
})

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

const guideCtrl = createGuideController({
  container: document.querySelector('#guia') as HTMLElement,
  base: CANONICAL_KNOWLEDGE,
  getCityId: () => ref.current?.city.id ?? cityId,
  getLevel: () => ref.current?.state.level ?? saved.level ?? 'A1',
  getFlags: () => ref.current?.state.flags ?? [],
  getDiary: () => ref.current?.state.diary ?? saved.diary ?? emptyDiary(),
  onDiaryChange: next => {
    const g = ref.current
    if (g) { g.state.diary = next; g.state.memoryRevision++ }
    else saved.diary = next
    saveState(g)
  },
  onNavigate: target => {
    const g = ref.current
    if (!g) return
    guideCtrl.close()
    if (activeInterior(g)) {
      interiorCtrl.close()
      if (exitInterior(g)) saveState(g)
    }
    navigateToReference(g, target)
  },
  onOpen: () => stopAudio(),
  onHighlight: (h, o) => applyGuideHighlight(h, o),
})

// ---------------------------------------------------------------------------------------------------------------
// Destaques do Guia (#612): fonte única em `g.state.guideHighlight` (minimapa + mapa grande + anel 3D + seta + dica)
// ---------------------------------------------------------------------------------------------------------------
function toCoreHighlight(h: GuideHighlight): CoreGuideHighlight | null {
  const label = h.label ?? h.place ?? h.challengeId ?? h.objectId ?? 'Destaque'
  if (h.kind === 'mapa') return { kind: 'mapa', label, ...(h.place ? { place: h.place } : {}), ...(h.npcId ? { npcId: h.npcId } : {}), ...(h.city ? { city: h.city } : {}) }
  if (h.kind === 'quest') return { kind: 'quest', label, ...(h.challengeId ? { challengeId: h.challengeId } : {}), ...(h.npcId ? { npcId: h.npcId } : {}) }
  if (h.kind === 'objeto') {
    const objectKind = GUIDE_HIGHLIGHT_OBJECT_KINDS.includes(h.objectKind as GuideHighlightObjectKind)
      ? (h.objectKind as GuideHighlightObjectKind)
      : undefined
    if (!objectKind || !h.objectId) return null
    return { kind: 'objeto', label, objectKind, objectId: h.objectId, ...(h.place ? { place: h.place } : {}) }
  }
  return h.selector ? { kind: 'ui', label, selector: h.selector, ...(h.panel ? { panel: h.panel } : {}) } : null
}

/** Pulsa um controle do HUD; se ele não está à vista (ou pede aba do Guia/Diário), abre o painel indicado. */
function pulsarControle(h: GuideHighlight) {
  let selector = h.selector
  if (h.panel === 'diario') {
    guideCtrl.open('diario')
    selector = '[data-guia-tab="diario"]'
  } else if (h.panel === 'guia') {
    guideCtrl.open('guia')
    selector = '.guia-mic'
  } else {
    const el = selector ? document.querySelector<HTMLElement>(selector) : null
    const visivel = !!el && !el.hidden && el.getClientRects().length > 0 && !el.closest('[hidden]')
    const dentroDoGuia = !!el && !!el.closest('#guia')
    if (!dentroDoGuia) guideCtrl.close()
    if (!visivel) {
      if (h.panel === 'mapa') painel.abrirMapa()
      else if (h.panel === 'atalhos') painel.abrirAtalhos()
      else if (h.panel === 'missoes') showForecast()
      else if (h.panel === 'menu' || h.panel === 'caderno') painel.abrirMenu()
    }
  }
  const alvo = (selector ? document.querySelector<HTMLElement>(selector) : null)
    ?? (h.selector ? document.querySelector<HTMLElement>(h.selector) : null)
  if (!alvo || alvo.getClientRects().length === 0) return
  alvo.classList.remove('guia-destaque-ui')
  void alvo.offsetWidth
  alvo.classList.add('guia-destaque-ui')
  alvo.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  setTimeout(() => alvo.classList.remove('guia-destaque-ui'), 4200)
}

function applyGuideHighlight(h: GuideHighlight, o: GuideHighlightOpts = {}) {
  const g = ref.current
  const coreH = toCoreHighlight(h)
  if (h.kind === 'ui') {
    if (g && coreH) applyCoreGuideHighlight(g, coreH)
    pulsarControle(h)
    return
  }
  if (!g) return
  guideCtrl.close()
  if (conversa?.aberta()) document.querySelector<HTMLButtonElement>('#conversaLivre .cl-fechar')?.click()
  if (activeInterior(g) && h.kind !== 'quest') {
    interiorCtrl.close()
    if (exitInterior(g)) saveState(g)
  }
  const st = coreH ? applyCoreGuideHighlight(g, coreH, { walk: Boolean(o.andar), orders: ORDERS, discoveries: DISCOVERIES }) : null
  view.destaqueGuia = st?.at ?? null
  if (h.kind === 'quest') {
    if (h.challengeId) showForecast(h.challengeId)
    else showCityBoard()
    return
  }
  if (!st?.at) {
    // sem ponto resolvido pelo destaque: ao menos leva até a referência
    navigateToReference(g, { npcId: h.npcId, place: h.place, city: h.city })
    return
  }
  if (h.kind === 'mapa' && o.abrirMapa) painel.abrirMapa()
  if (h.kind === 'objeto' && o.andar) routeToStreetPoint(g, st.at)
}

/** Badge do botão flutuante: pistas e encaminhamentos pendentes no Diário da cidade. */
const guiaFab = document.querySelector('#guiaFab') as HTMLButtonElement
const guiaFabBadge = guiaFab.querySelector('.guiaFab-badge') as HTMLElement
let ultimoBadge = '-'
function atualizarBadgeGuia() {
  const t = fabBadgeText(guideCtrl.pendingCount())
  if (t === ultimoBadge) return
  ultimoBadge = t
  guiaFabBadge.textContent = t
  guiaFabBadge.hidden = !t
  guiaFab.setAttribute('aria-label', `Guia de ajuda (G): perguntas sobre a cidade e o jogo${t ? ` · ${t} pista${t === '1' ? '' : 's'} pendente${t === '1' ? '' : 's'} no Diário` : ''}`)
}

function focusStreetNpc(g: Game | null, npcId: string) {
  if (!g) return
  if (activeInterior(g)) {
    interiorCtrl.close()
    if (exitInterior(g)) saveState(g)
  }
  setNpcFocus(g, npcId, true)
}

function wireOrderButtons(el: HTMLElement, g: Game) {
  el.querySelectorAll<HTMLButtonElement>('[data-discovery-list-action="station"]').forEach(b => {
    b.onclick = () => {
      el.hidden = true
      const st = g.map.stations?.[0]
      if (st) routeToStreetPoint(g, st.at)
    }
  })
  el.querySelectorAll<HTMLButtonElement>('[data-discovery-list-action="walk"]').forEach(b => {
    b.onclick = () => {
      const def = DISCOVERIES.find(d => d.id === b.dataset.discovery)
      if (!def) return
      const pt = activeDiscoveryPointInCity(def, g.state.discoveries[def.id], g.city.id)
      el.hidden = true
      if (pt) {
        routeToDiscoveryPoint(g, pt.target ? discoveryTargetPosition(pt.target, g.map) : discoveryPointPosition(pt.point, g.city, g.map))
      }
    }
  })
  el.querySelectorAll<HTMLButtonElement>('[data-discovery-list-action="open"]').forEach(b => {
    b.onclick = () => {
      const def = DISCOVERIES.find(d => d.id === b.dataset.discovery)
      if (!def) return
      const pt = activeDiscoveryPointInCity(def, g.state.discoveries[def.id], g.city.id)
      el.hidden = true
      if (pt?.mode === 'arrival' && pt.target) {
        if (!activeInterior(g) && dist(g.state.player, discoveryTargetPosition(pt.target, g.map)) <= TALK_RADIUS) discoveryCtrl.openArrival(def, pt.target)
        else discoveryCtrl.openDiscovery(def, def.sourcePoint, 'discovered-wait-arrival')
      } else {
        discoveryCtrl.openDiscovery(def, pt?.point, pt?.mode)
      }
    }
  })
  el.querySelectorAll<HTMLButtonElement>('[data-order-list-action="station"]').forEach(b => {
    b.onclick = () => {
      el.hidden = true
      const st = g.map.stations?.[0]
      if (st) routeToStreetPoint(g, st.at)
    }
  })
  el.querySelectorAll<HTMLButtonElement>('[data-order-list-action="walk"]').forEach(b => {
    b.onclick = () => {
      const order = ORDERS.find(o => o.id === b.dataset.order)
      if (!order) return
      const pt = activeOrderPointInCity(order, g.state.orders[order.id], g.city.id)
      el.hidden = true
      if (pt) routeToStreetPoint(g, orderPointPosition(pt.point, g.city, g.map))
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

let boardMode: CityBoardFilterMode = 'todos'
let boardValue = ''
let boardVisibleCount = CITY_BOARD_PAGE_SIZE
let novidadesMissao: string[] = []

const missaoBtn = document.querySelector('#missaoBtn') as HTMLButtonElement
const missaoHud = document.querySelector('#missaoHud') as HTMLButtonElement
function atualizarBadgeMissao() {
  const texto = missionBadgeText(novidadesMissao.length)
  const label = `Missões (J)${texto ? ` · ${novidadesMissao.length} ${novidadesMissao.length === 1 ? 'novidade' : 'novidades'}` : ''}`
  for (const btn of [missaoBtn, missaoHud]) {
    const badge = btn.querySelector<HTMLElement>('.missao-badge')
    if (badge) { badge.textContent = texto; badge.hidden = !texto }
    btn.setAttribute('aria-label', label)
    btn.classList.toggle('tem-novidade', Boolean(texto))
  }
}
function registrarNovidadeMissao(challengeId: string) {
  if (!challengeId || novidadesMissao.includes(challengeId)) return
  novidadesMissao = [...novidadesMissao, challengeId]
  atualizarBadgeMissao()
}
function limparNovidadeMissao() {
  if (!novidadesMissao.length) return
  novidadesMissao = []
  atualizarBadgeMissao()
}

function showCityBoard() {
  const g = ref.current
  if (!g) return
  limparNovidadeMissao()
  const prioItems = priorities(g, saved.interesses)
  const hiIds = highlightedChallengeIds(prioItems)
  const ordersHtml = renderOrdersListHtml({
    orders: ORDERS,
    progressMap: g.state.orders,
    currentCityId: g.city.id,
    cityNames,
  })
  const discoveriesHtml = renderDiscoveriesListHtml({
    discoveries: DISCOVERIES,
    progressMap: g.state.discoveries,
    currentCityId: g.city.id,
    cityNames,
  })
  const el = document.querySelector('#missao') as HTMLElement
  const tarefasPracaHtml = renderTarefasPracaHtml({
    instancias: tarefasDaCidade(g.city),
    progresso: g.state.tarefas,
    nomeNpc: id => fichasCompletasDaCidade(g.city.id)?.[id]?.nome ?? g.city.speakers[id as keyof typeof g.city.speakers] ?? id,
  })
  el.innerHTML = renderCityBoardHtml({
    game: g,
    filterMode: boardMode,
    filterValue: boardValue,
    highlightedChallengeIds: hiIds,
    visibleCount: boardVisibleCount,
    ordersHtml,
    discoveriesHtml: `${tarefasPracaHtml}${discoveriesHtml}`,
  })
  el.hidden = false
  wireOrderButtons(el, g)
  el.querySelectorAll<HTMLButtonElement>('[data-tarefa-praca-abrir]').forEach(b => b.onclick = () => {
    const npcId = b.dataset.npc
    el.hidden = true
    if (npcId && conversa?.temFicha(npcId)) {
      stopAudio()
      conversaQuem = npcId
      void conversa.abrir(npcId)
    }
  })
  el.querySelectorAll<HTMLButtonElement>('[data-tarefa-praca-ir]').forEach(b => b.onclick = () => {
    const npcId = b.dataset.tarefaPracaIr
    el.hidden = true
    if (npcId) focusStreetNpc(g, npcId)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => { el.hidden = true })
  el.querySelectorAll<HTMLButtonElement>('[data-board-mode]').forEach(b => b.onclick = () => {
    boardMode = (b.dataset.boardMode as CityBoardFilterMode) || 'todos'
    boardValue = ''
    boardVisibleCount = CITY_BOARD_PAGE_SIZE
    showCityBoard()
  })
  el.querySelectorAll<HTMLButtonElement>('[data-board-value]').forEach(b => b.onclick = () => {
    const val = b.dataset.boardValue ?? ''
    boardValue = boardValue === val ? '' : val
    boardVisibleCount = CITY_BOARD_PAGE_SIZE
    showCityBoard()
  })
  el.querySelectorAll<HTMLButtonElement>('[data-board-more]').forEach(b => b.onclick = () => {
    const nextCount = Number(b.dataset.boardMore)
    boardVisibleCount = Number.isFinite(nextCount) && nextCount > 0 ? nextCount : CITY_BOARD_PAGE_SIZE
    showCityBoard()
  })
  el.querySelectorAll<HTMLButtonElement>('[data-board-goto]').forEach(b => b.onclick = () => {
    const npcId = b.dataset.boardGoto
    el.hidden = true
    if (npcId) focusStreetNpc(g, npcId)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-board-preview]').forEach(b => b.onclick = () => {
    showForecast(b.dataset.boardPreview)
  })
}

function showForecast(challengeId?: string) {
  const g = ref.current
  if (!g) return
  limparNovidadeMissao()
  if (!challengeId) {
    showCityBoard()
    return
  }
  const all = cityChallenges(g.city.id)
  if (!all.length) { discoveryCtrl.openList(); return }
  const next = nextPendingChallenge(g.city.id, g.state.flags)
  const ch = all.find(c => c.id === challengeId)
    ?? next
    ?? all[all.length - 1]
  const prioItems = priorities(g, saved.interesses)
  const hiIds = highlightedChallengeIds(prioItems)
  const priorityLabels = prioItems.filter(p => p.active && p.matchingChallengeIds.includes(ch.id)).map(p => p.label)
  const reason = choiceReasons.get(ch.id) ?? suggestedReason(prioItems, ch.id)

  const ordersHtml = renderOrdersListHtml({
    orders: ORDERS,
    progressMap: g.state.orders,
    currentCityId: g.city.id,
    cityNames,
  })
  const discoveriesHtml = renderDiscoveriesListHtml({
    discoveries: DISCOVERIES,
    progressMap: g.state.discoveries,
    currentCityId: g.city.id,
    cityNames,
  })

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
    npcStatuses: cityNpcStatuses(g),
    activeNpcFocus: g.state.activeNpcFocus,
    cityName: g.city.name,
    destinations: cityDestinations(g.city.id),
    ordersHtml,
    discoveriesHtml,
  })
  el.hidden = false

  wireVocabTargetsIn(el, g, ch.id, Boolean(ch.contexto.fimFlags?.some(f => g.state.flags.includes(f))))
  wireOrderButtons(el, g)
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="close"]').forEach(b => b.onclick = () => { el.hidden = true })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="select"]').forEach(b => b.onclick = () => showForecast(b.dataset.challenge))
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="focus-npc"]').forEach(b => b.onclick = () => {
    const npcId = b.dataset.npc
    el.hidden = true
    if (npcId) focusStreetNpc(g, npcId)
  })
  el.querySelectorAll<HTMLButtonElement>('[data-missao-action="reason"]').forEach(b => b.onclick = () => {
    const nextReason = (b.dataset.reason as ChoiceReason) || 'interesse'
    choiceReasons.set(ch.id, nextReason)
    saveState(g)
    showForecast(ch.id)
  })
  el.querySelector<HTMLButtonElement>('[data-missao-action="start"]')?.addEventListener('click', () => {
    choiceReasons.set(ch.id, reason)
    saveState(g)
    el.hidden = true
    if (g.state.phase === 'explorar') {
      if (ch.contexto.npc) focusStreetNpc(g, ch.contexto.npc)
      else routeToStreetPoint(g, npcPos(g, ''), true)
    }
  })
  el.querySelector<HTMLButtonElement>('[data-missao-action="evidence"]')?.addEventListener('click', b => {
    const cid = (b.currentTarget as HTMLButtonElement).dataset.challenge || ch.id
    showEvidence(cid)
  })
  el.querySelector<HTMLButtonElement>('[data-missao-action="station"]')?.addEventListener('click', () => {
    el.hidden = true
    const st = g.map.stations?.[0]
    if (st) routeToStreetPoint(g, st.at)
  })
  el.querySelector<HTMLButtonElement>('[data-missao-action="new-visit"]')?.addEventListener('click', () => {
    startNewVisit(g.state.level)
  })
}

function showEvidence(challengeId: string) {
  const g = ref.current
  if (!g) return
  limparNovidadeMissao()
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
  el.querySelector<HTMLButtonElement>('[data-missao-action="board"]')?.addEventListener('click', () => {
    boardVisibleCount = CITY_BOARD_PAGE_SIZE
    showCityBoard()
  })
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
  onMissionNotice: cid => registrarNovidadeMissao(cid),
  onDiaryChanged: () => { if (guideCtrl.isOpen()) guideCtrl.render(); ultimoBadge = '-' },
  onNewVisit: g => startNewVisit(g.state.level),
  onOpenGuide: q => {
    const g = ref.current
    if (g) encerrarConversa(g)
    painel.fechar()
    if (q.trim()) guideCtrl.openWithQuery(q)
    else guideCtrl.open('guia')
  },
  onHighlight: (h, o) => applyGuideHighlight(h, o),
  orders: ORDERS,
  onOpenOrder: match => orderCtrl.openOrder(match.order, match.point, match.mode),
  discoveries: DISCOVERIES,
  onOpenDiscovery: match => {
    if ('target' in match) discoveryCtrl.openArrival(match.discovery, match.target)
    else discoveryCtrl.openDiscovery(match.discovery, match.point, match.mode)
  },
  contas: CONTAS_PALAVRA,
  onOpenConta: match => contaPalavraCtrl.open(match.def, { npcId: match.npcId }),
  onEnterInterior: portal => {
    const g = ref.current
    if (!g) return
    if (enterInterior(g, portal.interior.id)) {
      stopAudio()
      saveState(g)
    }
  },
  onInteriorAction: action => {
    if (ref.current) executeInteriorAction(ref.current, action, interiorHost)
  },
  onExitInterior: () => {
    const g = ref.current
    const inside = g ? activeInterior(g) : null
    if (inside) interiorHost.exit({ interior: inside })
  },
})

const discoveryPointsDe = (id: string) => DISCOVERIES
  .filter(d => d.sourcePoint.cityId === id)
  .map(d => discoveryPointPosition(d.sourcePoint, world.cities[id].content, world.cities[id].map))
let currentDiscoveryPoints = discoveryPointsDe(cityId)

const extraMapa = (g: Game | null = ref.current) => {
  const vivos = view.moradores()
  return {
    rumo: view.frente(),
    bicicleta: view.acaoHeroi.estado.estacionada?.pos ?? null,
    onde: (id: string) => vivos.find(m => m.id === id)?.pos,
    pontosDescoberta: currentDiscoveryPoints,
    destaque: g?.state.guideHighlight?.at ? { at: g.state.guideHighlight.at, rotulo: g.state.guideHighlight.label } : null,
    destinosDescoberta: g
      ? DISCOVERIES.flatMap(d => {
          const dest = activeDiscoveryDestination(d, g.state.discoveries[d.id])
          return dest && dest.cityId === g.city.id ? [discoveryTargetPosition(dest.target, g.map)] : []
        })
      : [],
  }
}

const minimap = createMinimap(
  document.querySelector('#minimapa') as HTMLCanvasElement,
  () => overlayOpen() ? null : ref.current,
  () => view.movement(0, 1),
  orderPoints,
  g => extraMapa(g),
)
// A conta no aparelho (07/12): tudo que o jogador faz com o idioma (turno, cena, prática do Caderno, revisão)
// entra aqui e sincroniza ao abrir o jogo, ao voltar a rede e ao sair, sem depender de abrir um morador.
// Voz de nativo dos moradores na conversa livre (o áudio vem do servidor). O primeiro toque ou tecla do jogador
// destrava o áudio (iPhone); desligar o som do jogo cala o morador na hora.
const vozNpc = bot ? null : criarVozNpc({ mudo: () => muted })
if (vozNpc) {
  for (const gesto of ['pointerdown', 'keydown'] as const) addEventListener(gesto, () => vozNpc.destravar(), { capture: true, passive: true })
  onAudioMute(mudo => { if (mudo) vozNpc.parar() })
}
const nomeAparelhoConta = navigator.userAgent.slice(0, 40)
const lerSaveLocal = (): SaveConta => {
  const memoria = structuredClone(saved)
  return {
    v: 1,
    atualizadoEm: saveAlteradoEm,
    aparelho: nomeAparelhoConta,
    memoria,
    preferencias: lerPreferenciasLocais(stPrefs),
  }
}
const aplicarSaveDaConta = (saveRemoto: SaveConta, info: { mudou: boolean; origem?: string }) => {
  if (bot || !info.mudou) return
  const g = ref.current
  if (g && (g.state.phase === 'dialogo' || g.state.node !== null || g.state.phase === 'regata' ||
      overlayOpen())) {
    // Não mudar condições, bolsa, recompensa, nível ou relógio de uma atividade em andamento.
    saveRemotoPendente = saveRemoto
    return
  }
  saveRemotoPendente = null
  aplicandoDaConta = true
  try {
    saved = structuredClone(saveRemoto.memoria)
    // Vocab é sincronizado em trilha própria, inclusive enquanto uma cena está aberta.
    if (g) saved.vocab = mergeVocab(g.state.vocab, saved.vocab)
    saved.lex = vocabToLex(saved.vocab)
    haviaSaveInicial = true
    saveAlteradoEm = instanteDaEdicao(saveRemoto)
    storage.save(saved)
    gravarPreferenciasLocais(stPrefs, saveRemoto.preferencias)
    if (saveRemoto.preferencias.estiloAndar !== undefined) {
      view.acaoHeroi.estado.estiloAndar = saveRemoto.preferencias.estiloAndar % estilosAndar.length
    }
  } finally {
    aplicandoDaConta = false
  }
  const cidadeConta = saved.hero?.city && world.cities[saved.hero.city] ? saved.hero.city : null
  const forcouUrl = Boolean(cidadeDaUrl(params))
  if (!g) {
    if (!forcouUrl && cidadeConta && cidadeConta !== cityId) {
      if (viagem.estado() === 'carregando') {
        cidadeAlvoDaConta = cidadeConta
      } else {
        manterTelaInicial = true
        void viajarPara(cidadeConta, { push: false, daConta: true })
      }
    } else if (cenaViva && !(document.querySelector('#inicio') as HTMLElement).hidden) {
      telaInicialOuJogo()
    }
    return
  }
  const emConversa = Boolean(conversa?.aberta())
  if (!jogadorInteragiu && !forcouUrl && cidadeConta && cidadeConta !== cityId && g.state.phase === 'explorar' && !emConversa) {
    nivelDaViagem = (saved.level as Level | undefined) ?? g.state.level
    void viajarPara(cidadeConta, { push: false, daConta: true })
    return
  }
  aplicarSaveNoJogo(g, saved, { emConversa, orders: ORDERS, discoveries: DISCOVERIES })
  choiceReasons.clear()
  for (const [id, reason] of Object.entries(saved.progresso[g.city.id]?.choiceReasons ?? {})) choiceReasons.set(id, reason)
  document.body.dataset.nivel = g.state.level
  hud.syncInitialChallenges(g)
  lastEv = g.state.events.length
  lastMemoryRevision = g.state.memoryRevision
  ultimoBadge = '-'
  atualizarBadgeGuia()
  painel.redesenhar()
  if (guideCtrl.isOpen()) guideCtrl.render()
  progresso?.atualizar()
}
const aplicarPendenteDaConta = () => {
  const pendente = saveRemotoPendente
  const g = ref.current
  if (!pendente || !g || g.state.phase === 'dialogo' || g.state.node !== null || g.state.phase === 'regata' ||
      overlayOpen()) return
  // O jogador pôde concluir a atividade enquanto o save esperava. Une esse resultado antes de aplicar.
  aplicarSaveDaConta(mesclarSaveConta(lerSaveLocal(), pendente), { mudou: true })
  contaRef?.saveAplicado()
}
const conta = bot ? null : criarConta({
  vocabLocal: () => ref.current?.state.vocab ?? (saved.vocab as VocabStore) ?? { v: 1, entries: {} },
  aoVocabDaConta: v => {
    aplicandoDaConta = true
    try {
      saved.vocab = structuredClone(v)
      saved.lex = vocabToLex(saved.vocab)
      if (ref.current) {
        ref.current.state.vocab = v
        ref.current.state.lex = vocabToLex(v, ref.current.city.lang)
      }
      // Um pull de vocabulário não captura a cena, nem cria o herói de um aparelho virgem.
      storage.save(saved)
    } finally {
      aplicandoDaConta = false
    }
  },
  saveLocal: lerSaveLocal,
  aoSaveDaConta: aplicarSaveDaConta,
  aparelho: nomeAparelhoConta,
  aoMudar: () => progresso?.atualizar(),
})
contaRef = conta
if (!bot && conta) {
  observarPreferenciasLocais(() => {
    if (aplicandoDaConta) return
    haviaSaveInicial = true
    saveAlteradoEm = Date.now()
    conta.saveMudou()
  })
}
conta?.ligar(window, document)
// Conversa livre (07/12): moradores com ficha conversam pelo servidor (Haiku 5.5); o robô segue o roteiro.
// Uma por cidade visitada nesta aba (cada uma tem seu painel no body); a da cidade atual fica em `conversa`.
let conversaQuem: string | null = null
let aulaAtiva: { npc: string; pautaId: string; beatAtual: string; beatResolvido: boolean; beats: string[] } | null = null
const conversas = new Map<string, ReturnType<typeof criarConversaLivre> | null>()
const conversaDe = (id: string) => {
  if (!conversas.has(id)) conversas.set(id, novaConversa(id))
  return conversas.get(id) ?? null
}
const fichasCache = new Map<string, ReturnType<typeof fichasDaCidade>>()
const fichasCompletasDaCidade = (cid: string) => {
  if (!world.cities[cid]) return undefined
  let cached = fichasCache.get(cid)
  if (!cached) {
    cached = fichasDaCidade(world.cities[cid].content, FICHAS[cid], CANONICAL_KNOWLEDGE.npcs)
    fichasCache.set(cid, cached)
  }
  return cached
}
const cidadeIdParaLang = (l: string, cidadePreferida?: string): string | undefined => {
  if (cidadePreferida && world.cities[cidadePreferida]) return cidadePreferida
  return Object.entries(world.cities).find(([, c]) => c.content.lang === l)?.[0]
}
const idiomasSuportadosProgresso = [
  ...new Set([
    ...Object.values(world.cities).map(c => c.content.lang),
    ...Object.keys(CURRICULOS).filter(l => l !== 'ar'),
  ]),
]

const novaConversa = (id: string) => {
  // Registro único de quem conversa: fichas autorais mais as derivadas pelo motor (o servidor monta as mesmas).
  const fichas = fichasCompletasDaCidade(id) ?? {}
  const langConversa = world.cities[id]?.content.lang ?? ''
  const instanciasTarefas = tarefasDaCidade(world.cities[id]?.content)
  return Object.keys(fichas).length && conta ? criarConversaLivre({
    conta,
    fichas, percurso: PERCURSOS[langConversa], itens: curriculoDe(langConversa)?.itens ?? [],
    nivel: () => ref.current?.state.level ?? 'A1',
    hora: () => { const d = new Date(ref.current ? agoraJogo(ref.current.state) : Date.now()); return d.getHours() + d.getMinutes() / 60 },
    tJogo: () => ref.current ? agoraJogo(ref.current.state) : Date.now(),
    dinheiro: () => ref.current?.state.hero.money ?? 0,
    missao: npc => {
      const g = ref.current
      if (!g) return ''
      const pend = cenaPendente(g, npc)
      if (pend) return pend.node
      const ch = cityChallenges(g.city.id).find(c => c.contexto.npc === npc && !c.contexto.fimFlags?.some(f => g.state.flags.includes(f)))
      if (ch) return ch.titulo
      if (g.state.phase === 'dialogo' && g.state.talking === npc && g.state.node) return g.state.node
      return ''
    },
    // O morador sabe o que já viveu com o jogador e quais objetivos a cidade declara para ele.
    enredo: npc => (ref.current ? enredoDoMorador(ref.current, npc) : ''),
    assuntos: npc => ref.current?.city.npcs.find(n => n.id === npc)?.curriculo?.filter(id => id.includes('.can.')) ?? [],
    revisar: lang => ref.current ? revisarHoje(ref.current, lang, Date.now()) : [],
    pautaPara: npc => {
      if (!aulaAtiva || aulaAtiva.npc !== npc) return null
      const g = ref.current
      if (g && !aulaAtiva.beatResolvido) {
        const pauta = g.city.pautas?.find(p => p.id === aulaAtiva!.pautaId)
        if (pauta) {
          const st = estadoBeatDaPauta(g, npc, pauta, aulaAtiva)
          aulaAtiva.beatAtual = st.beatAtual
          aulaAtiva.beatResolvido = st.beatResolvido
        }
      }
      return { pautaId: aulaAtiva.pautaId, beatAtual: aulaAtiva.beatAtual, beatResolvido: aulaAtiva.beatResolvido }
    },
    voltarParaArvore: (npc, beatAtual, motivo) => {
      const g = ref.current
      if (!g) return
      const pauta = g.city.pautas?.find(p => p.npc === npc && (p.node === beatAtual || p.noInicial === beatAtual || p.beats?.includes(beatAtual)))
      if (pauta && pautaConcluida(g, pauta)) return
      voltarParaArvoreDeAula(g, npc, beatAtual, motivo)
    },
    aoResultado: (r, ficha, turno) => {
      const g = ref.current
      if (!g) return
      const agora = Date.now()
      // A confiança do 🎤 segue como metadado da evidência de fala (core/pedagogia.ts), sem mudar o crédito.
      aplicarEvidencias(g, r.evidencias, curriculoDe(ficha.lang)?.itens ?? [], agora, { confiancaFala: turno.confiancaFala })
      // Enredo como contrato: a frase (ou a intenção que o morador reconheceu) fecha a cena pendente dele pelo
      // próprio jogo, com as consequências de sempre. Uma compra, uma cobrança: se a conversa vendeu neste turno,
      // o passo pago da cena acontece sem cobrar nem entregar de novo.
      const emTarefa = r.tarefa?.modo === 'execucao' || r.tarefa?.modo === 'fechamento'
        || tarefaParaNpc(instanciasTarefas, g.state.tarefas ?? progressoTarefasVazio(), ficha.id)?.papel === 'obstaculo'
      const vendeu = !emTarefa && aplicarVenda(g, r, ficha.nome)
      const aulaDoNpc = aulaAtiva && aulaAtiva.npc === ficha.id ? aulaAtiva : null
      const podeFecharCena = !emTarefa && turno.entrada && (!r.repetido || vendeu) && (r.resposta.acao !== 'oferecer_item' || vendeu)
        && (!aulaDoNpc || !aulaDoNpc.beatResolvido)
      const cena = podeFecharCena
        ? fecharCenaPelaConversa(g, ficha.id, {
            texto: turno.entrada, entrada: turno.canal, objetivosResolvidos: r.resposta.resolveu,
            itemVendido: vendeu ? r.venda?.item : undefined, assistida: turno.porSugestao,
            ...(aulaDoNpc ? { somenteNos: aulaDoNpc.beats } : {}),
          })
        : null
      if (cena && aulaDoNpc) {
        aulaDoNpc.beatAtual = cena.beatAtual
        aulaDoNpc.beatResolvido = cena.beatResolvido
      }
      if (r.aula?.itensCaderno?.length) {
        aplicarRecapitulacaoAula(g, r.aula.itensCaderno, {
          lang: ficha.lang, npc: ficha.id, pautaId: r.aula.pautaId ?? aulaDoNpc?.pautaId, agora,
        })
      }
      aplicarErros(g, r, agora)
      saveState(g)
      if (cena?.faltou) return `✗ a história não andou: ${cena.faltou}`
      return cena ? `✓ ${cena.terminou ? 'aconteceu' : 'a história andou'}: ${cena.choice.pt}` : undefined
    },
    aoFechar: () => {
      vocabCtrl.close()
      conversaQuem = null
      aulaAtiva = null
      saveState(ref.current)
      aplicarPendenteDaConta()
    },
    lexicon: world.cities[id]?.content.lexicon ?? [],
    gloss: () => (ref.current ? ref.current.city.tuning[ref.current.state.level].gloss : 'sempre'),
    onOpenVocab: openVocab,
    onCloseVocab: () => vocabCtrl.close(),
    pararAudio: () => stopAudio(),
    voz: vozNpc ?? undefined,
    medir: params.get('medir') === '1',
    ...(instanciasTarefas.length ? {
      tarefas: {
        instancias: () => instanciasTarefas,
        progresso: () => ref.current?.state.tarefas ?? saved.tarefas ?? progressoTarefasVazio(),
        atualizar: fn => {
          const g = ref.current
          if (!g) return
          g.state.tarefas ??= progressoTarefasVazio()
          fn(g.state.tarefas)
          g.state.memoryRevision++
          saveState(g)
        },
        concluir: c => {
          const g = ref.current
          if (!g) return { aplicada: false, eventos: [], evidenciasRegistradas: 0, termosSalvos: [], autonoma: false }
          const missoesAntes = g.state.tarefas?.missoesConcluidas ?? 0
          if (!g.state.tarefas?.porId[c.tarefaId]?.premioAplicado) fecharCenaPelaConversa(g, c.npcObstaculo, {
            texto: c.fechamento.voceDisse,
            entrada: c.canal ?? 'escrita',
            objetivosResolvidos: c.can,
            assistida: c.assistida,
          })
          const res = aplicarConclusaoTarefa(g, c, Date.now(), { contarMissao: (g.state.tarefas?.missoesConcluidas ?? 0) === missoesAntes })
          saveState(g)
          return res
        },
        temAudio: (npcId, orig) => hasAudio({ who: npcId, de: orig }),
        tocarAudio: (npcId, orig, pt = '') => playLine({ who: npcId, de: orig, pt }),
        abrirNpc: alvo => {
          const conv = conversaDe(id)
          if (conv?.temFicha(alvo)) {
            conversaQuem = alvo
            void conv.abrir(alvo)
          }
        },
        vocab: () => ref.current?.state.vocab ?? saved.vocab,
      },
    } : {}),
    // 💬 Perguntar sobre a cidade: só em cidade que já tem base canônica (as outras ganham sozinhas quando tiverem)
    conhecimento: npc => {
      const g = ref.current
      if (!g || !CANONICAL_KNOWLEDGE.cities[g.city.id]) return null
      const perfil = npcProfileFor(CANONICAL_KNOWLEDGE, g.city.id, npc)
      const ficha = fichas[npc]
      return {
        perfil: {
          npcName: perfil?.name ?? ficha?.nome ?? npc,
          npcTone: perfil?.tone ?? 'morador local',
          npcProfession: npcProfessionOf(perfil),
          npcLimits: npcLimitsOf(perfil) ?? 'o dia a dia do lugar dele. Fora disso, encaminha para quem sabe.',
        },
        sugestoes: () => sugestoesDoMorador(CANONICAL_KNOWLEDGE, g.city.id, npc, g.state.flags, 4),
        perguntar: q => {
          const ans = askNpcOutOfQuest(g, npc, q)
          saveState(g)
          if (guideCtrl.isOpen()) guideCtrl.render()
          ultimoBadge = '-'
          return ans
        },
        irPara: alvo => { navigateToReference(g, alvo) },
        abrirGuia: q => { if (q.trim()) guideCtrl.openWithQuery(q); else guideCtrl.open('guia') },
        destacar: (h, o) => applyGuideHighlight(h, o),
      }
    },
  }) : null
}
let conversa = conversaDe(cityId)
// 📒 Meu progresso: o Caderno do idioma da cidade em que o herói está (entrada pelo menu principal).
const progresso = conta ? criarProgresso({
  raiz: document.querySelector('#progresso') as HTMLElement,
  conta,
  lang: () => city.lang,
  nomeIdioma: () => langDisplayName(city.lang),
  curriculo: () => curriculoDe(city.lang),
  city: () => city,
  fichas: () => FICHAS[cityId],
  nivel: () => ref.current?.state.level ?? saved.level ?? 'A1',
  vencidas: () => ref.current ? dueWords(ref.current.state.vocab, { lang: city.lang, now: Date.now(), limit: 30 }) : [],
  agora: Date.now,
  aoPraticar: (evs, r, sit) => {
    const g = ref.current
    if (!g) return
    const pratLang = evs[0] ? langDe(evs[0]) : city.lang
    // A prática alimenta a mesma revisão espaçada e o mesmo perfil do jogo (ponte.ts): nada paralelo.
    aplicarEvidencias(g, evs, curriculoDe(pratLang)?.itens ?? [], Date.now())
    if (r.veredito === 'nao-reconheci' && sit.aceitas[0]) aplicarErroDePratica(g, { lang: pratLang, termo: sit.aceitas[0].orig, pt: sit.aceitas[0].pt, item: sit.alvo }, Date.now())
    saveState(g)
  },
  idiomasSuportados: () => idiomasSuportadosProgresso,
  nomeIdiomaPorLang: l => langDisplayName(l),
  curriculoPorLang: l => curriculoDe(l),
  cityPorLang: (l, cidadePreferida) => {
    const cid = cidadeIdParaLang(l, cidadePreferida)
    return cid ? world.cities[cid]?.content : undefined
  },
  fichasPorLang: (l, cidadePreferida) => {
    const cid = cidadeIdParaLang(l, cidadePreferida)
    return cid ? fichasCompletasDaCidade(cid) : undefined
  },
  temAudio: l => hasAudio(l),
  tocar: l => { playLine(l) },
  irAteMorador: npcId => { if (!ref.current || !city.npcs.some(n => n.id === npcId)) return false; focusStreetNpc(ref.current, npcId); return true },
  roteiro: () => {
    // O roteiro que passa por esta cidade (o do alemão continua em Strasbourg), senão o do idioma dela.
    const roteiro = roteiroDaCidade(ROTEIROS, cityId, city.lang)
    if (!roteiro) return undefined
    // Em jogo: o estado vivo. Na tela inicial: o que está salvo (o Caderno abre antes do herói andar).
    // Cada semana lê as flags da cidade dela: as de Freiburg ficam no progresso salvo quando você está em Strasbourg.
    const st = ref.current?.state
    const flags = st ? st.flags : saved.progresso?.[cityId]?.flags ?? []
    const flagsPorCidade = flagsPorCidadeDoRoteiro(roteiro, cityId, flags, saved.progresso)
    const estado = st
      ? { flags, flagsPorCidade, items: st.hero.items, profile: st.profile, vocab: st.vocab, nivel: st.level, agora: Date.now() }
      : { flags, flagsPorCidade, items: saved.hero?.items, profile: saved.profile, vocab: saved.vocab, nivel: saved.level, agora: Date.now() }
    return {
      roteiro,
      estado,
      cidades: Object.fromEntries(Object.entries(world.cities).map(([id, c]) => [id, c.content])),
      cidadeAtual: cityId,
    }
  },
}) : null
;(window as unknown as { progresso?: typeof progresso }).progresso = progresso
;(document.querySelector('#progressoBtn') as HTMLButtonElement).onclick = () => { painel.fechar(); progresso?.abrir() }
;(window as unknown as { conversaLivre?: typeof conversa }).conversaLivre = conversa
const keys = new Set<string>()
// Lista-alvo do nível (core/lista-alvo.ts): carregada sob demanda na 1ª vez que o caderno abre.
const listas: Record<string, ListaAlvo | null | 'carregando'> = {}
function listaDe(lang: string): ListaAlvo | null {
  if (!temLista(lang)) return null
  const l = listas[lang]
  if (l === undefined) { listas[lang] = 'carregando'; void carregarLista(lang).then(x => { listas[lang] = x; painel.redesenhar() }) }
  return l && l !== 'carregando' ? l : null
}
const praticaEl = document.querySelector('#pratica-painel') as HTMLElement
const praticas: Record<string, ReturnType<typeof createPratica>> = {}
let pratica: ReturnType<typeof createPratica> | null = null
function abrirPratica(g: Game) {
  const lista = listaDe(g.city.lang)
  if (!lista) return
  // viagem em página (#595): um controlador por idioma, reutilizando o container sem acumular listeners
  pratica?.fechar()
  pratica = praticas[g.city.lang] ??= createPratica(lista, {
    container: praticaEl,
    fila: () => (ref.current ? filaPratica(lista, ref.current.state.vocab, Date.now()) : []),
    progresso: () => progressoLista(lista, ref.current?.state.vocab ?? { v: 1, entries: {} }),
    registrar: (item, ok) => {
      const jogo = ref.current
      if (!jogo) return
      const agora = Date.now()
      const e = registrarPratica(jogo.state.vocab, lista, item.palavra, item.tipo, ok, agora)
      // A prática de palavras também entra no perfil da conta ("já sei" sozinho não prova nada: não registra).
      if (e && conta && !(item.tipo === 'conhecer' && ok)) {
        conta.registrar(evidenciaDePalavra(conta.partida().registro, { lang: lista.lang, chave: e.key, termo: e.termo, pt: e.pt, tipo: item.tipo, acertou: ok, t: agora, tentativa: `r-${agora.toString(36)}-${Math.random().toString(36).slice(2, 8)}` }))
        conta.vocabMudou()
      }
      saveState(jogo)
    },
  })
  pratica.abrir()
}
const outroAberto = () => vocabCtrl.isOpen()
  || Boolean(pratica?.aberta())
  || Boolean(progresso?.aberta())
  || Boolean(conversa?.aberta())
  || orderCtrl.isOpen()
  || discoveryCtrl.isOpen()
  || contaPalavraCtrl.isOpen()
  || interiorCtrl.isOpen()
  || guideCtrl.isOpen()
  || ['#missao', '#ficha', '#guia', '#fim', '#encomenda', '#descoberta', '#conta-palavra', '#interior-painel'].some(sel => !(document.querySelector(sel) as HTMLElement).hidden)
const overlayOpen = () => outroAberto() || transicao.cobrindo() || ['#menu', '#mapaGrande', '#atalhos'].some(sel => !(document.querySelector(sel) as HTMLElement).hidden)
bindAudioLifecycle(window, document, () => { if (jogadorInteragiu) saveState(ref.current) })
/** Salva e manda o espelho nativo já (o app Apple dispara `jogo:flush-dados` antes de suspender/fechar). */
const descarregarDados = () => {
  if (bot) return
  if (jogadorInteragiu) saveState(ref.current)
  storage.espelhar()
  conta?.despachar()
}
window.addEventListener('jogo:flush-dados', descarregarDados)
const descarregarEspelhoJa = () => storage.espelhar()
// Depois do save do ciclo de vida do áudio (registrado antes): o espelho sai antes de o WebKit congelar os timers.
window.addEventListener('pagehide', descarregarEspelhoJa)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') descarregarEspelhoJa() })
let dialogSince = 0
/** Com quem a cena estava aberta no quadro anterior (para saber quando uma cena acabou de abrir). */
let cenaAnterior: string | null = null
/** Respostas dadas em cenas e capítulos concluídos viram evidência da conta (core/conversa/fontes.ts). */
let capitulosVistos = 0
let jogoColetado: Game | null = null
function coletarAprendizado(g: Game) {
  const feitos = g.state.completedStorylets
  // A viagem troca de cidade sem recarregar a página: a base dos capítulos é a do jogo em curso.
  if (g !== jogoColetado) { jogoColetado = g; capitulosVistos = feitos.length }
  if (!conta) { if (g.state.cenas?.length) g.state.cenas = []; return }
  const itens = curriculoDe(g.city.lang)?.itens ?? []
  for (const c of g.state.cenas?.splice(0) ?? []) {
    conta.registrar(evidenciasDeCena(conta.partida().registro, c, {
      lang: g.city.lang, itens, cidade: g.city.id, objetivos: g.city.dialog[g.state.level]?.[c.cena]?.curriculo ?? [], tentativa: `c-${g.city.id}-${c.cena}-${c.t}`,
    }))
  }
  for (const id of feitos.slice(capitulosVistos)) conta.registrar(evidenciaDeMissao({ lang: g.city.lang, cidade: g.city.id, missao: id, titulo: id, t: Date.now() }))
  capitulosVistos = feitos.length
}

declare global {
  interface Window {
    __fb: {
      game: () => Game | null
      interior: () => InteriorSession | null
      frames: number
      vocab: () => VocabStore
      profile: () => ProfileByLang
      showForecast: (challengeId?: string) => void
      showEvidence: (challengeId: string) => void
      openGuide: (tab?: GuideTab) => void
      /** Medição (#595): memória da GPU/cache e heap JS (quando o navegador expõe). */
      memory: () => { geometries: number; textures: number; programs: number; cacheModelos: number; heap: number | null; cenasVivas: number } | null
      /** Telemetria mobile (#653/#664): ambiente, perfil de ativos, marcas, recursos/bytes, pausas, memória e ondas. */
      perf: () => RelatorioPerfMobile
      /** Estado da tela de transição e da viagem (medição e testes automatizados). */
      transitionState: () => { estado: string; cidade: string | null; destino: string | null; visivel: boolean; medicoes: ReturnType<ReturnType<typeof createViagem>['medicoes']> }
      /** Viaja pelo fluxo real (mesmo caminho do painel da estação). */
      travelTo: (cityId: string) => Promise<boolean>
      /** Ambiente do app Apple (#657): plataforma, perfil efetivo e inventário dos dados locais. */
      appInfo: () => AmbienteApp & { perfilLeve: boolean; chavesLocais: string[] }
    }
  }
}
const lerMemoria = () => {
  if (!activeView || !cenaViva) return null
  const heap = (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? null
  return { ...activeView.metricasMemoria(), heap, cenasVivas: viagem.cenasVivas() }
}
const medicao = createMedicaoMobile({
  obterPerfilAssets: () => selecionarPerfilAssets(),
  obterMemoria: lerMemoria,
  obterOndas: () => (activeView && cenaViva ? activeView.estadoOndas() : null),
  obterFallbackTexturas: () => estatisticasReducaoTexturas().total,
})
window.__fb = {
  game: () => ref.current,
  interior: () => ref.current?.state.interior ?? null,
  frames: 0,
  vocab: () => ref.current?.state.vocab ?? saved.vocab,
  profile: () => ref.current?.state.profile ?? saved.profile,
  showForecast,
  showEvidence,
  openGuide: tab => guideCtrl.open(tab),
  memory: lerMemoria,
  perf: () => medicao.relatorio(),
  transitionState: () => ({
    estado: viagem.estado(), cidade: viagem.cidade(), destino: viagem.destino(),
    visivel: transicao.cobrindo(), medicoes: viagem.medicoes(),
  }),
  travelTo: to => viajarPara(to),
  appInfo: () => ({ ...lerAmbienteApp(), perfilLeve: perfilLeve(), chavesLocais: [...CHAVES_DADOS_LOCAIS] }),
}

function startNewVisit(level: Level) {
  stopAudio()
  jogadorInteragiu = true
  if (!bot) {
    saveState(ref.current)
    saved = resetCityVisit(saved, cityId)
    saved.level = level
    storage.save(saved)
    saveAlteradoEm = Date.now()
    conta?.saveMudou()
  }
  choiceReasons.clear()
  vocabCtrl.close()
  pratica?.fechar()
  orderCtrl.close()
  discoveryCtrl.close()
  interiorCtrl.close()
  guideCtrl.close()
  keys.clear()
  ;(document.querySelector('#missao') as HTMLElement).hidden = true
  ;(document.querySelector('#fim') as HTMLElement).hidden = true
  ;(document.querySelector('#ficha') as HTMLElement).hidden = true
  ;(document.querySelector('#inicio') as HTMLElement).hidden = true
  finished = false
  start(level)
}

function start(level: Level) {
  const hero = bot ? undefined : normalizeHero(saved.hero)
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
      discoveries: bot ? undefined : saved.discoveries,
      contas: bot ? undefined : saved.contas,
      interiors: bot ? undefined : saved.interiors?.[cityId],
      relogio: bot ? undefined : baseDoRelogio(saved.relogio, Date.now(), location.search),
      posicao: bot ? undefined : saved.posicao,
      ultimaSessao: bot ? undefined : saved.ultimaSessao,
      now: Date.now(),
      convite: !bot,
    },
    rpg,
  )
  // cada entrada encontra os moradores noutra fase da rotina (newGame → faseDeEntrada); o robô (?bot=1) usa a
  // fase canônica (0) e `?semente=N` fixa a fase para reproduzir uma entrada
  const sementeUrl = Number(new URLSearchParams(location.search).get('semente'))
  if (bot) ref.current.state.rotinaFase = 0
  else if (new URLSearchParams(location.search).has('semente') && Number.isFinite(sementeUrl)) ref.current.state.rotinaFase = sementeUrl >>> 0
  const flags = ref.current.state.flags
  for (const flag of orderRewardFlags(ORDERS, ref.current.state.orders, cityId)) {
    if (!flags.includes(flag)) flags.push(flag)
  }
  for (const flag of discoveryRewardFlags(DISCOVERIES, ref.current.state.discoveries, cityId)) {
    if (!flags.includes(flag)) flags.push(flag)
  }
  hud.syncInitialChallenges(ref.current)
  lastEv = ref.current.state.events.length
  lastMemoryRevision = ref.current.state.memoryRevision
  if (!bot && jogadorInteragiu) {
    saved.level = level
    saveState(ref.current)
  }
  document.body.dataset.nivel = level
  ;(document.querySelector('#fichaBtn') as HTMLElement).hidden = false
  missaoBtn.hidden = false
  missaoHud.hidden = bot
  ;(document.querySelector('#encomendasBtn') as HTMLElement).hidden = false
  ;(document.querySelector('#guiaBtn') as HTMLElement).hidden = false
  guiaFab.hidden = bot
  boardMode = 'todos'
  boardValue = ''
  boardVisibleCount = CITY_BOARD_PAGE_SIZE
  novidadesMissao = []
  atualizarBadgeMissao()
  ;(document.querySelector('#missao') as HTMLElement).hidden = true
  ultimoBadge = '-'
  atualizarBadgeGuia()
  document.body.dataset.fase = 'explorar'
}

// Vozes online só sobem após a revelação da 1ª cena (nunca competem com a onda inicial nem bloqueiam entrada/offline).
let vozesIniciadas = false
function iniciarVozesPosRevelacao() {
  if (vozesIniciadas) return
  vozesIniciadas = true
  setTimeout(() => { void loadVoices().catch(() => {}) }, 0)
}
function telaInicialOuJogo() {
  if (rotaConversa) {
    ;(document.querySelector('#inicio') as HTMLElement).hidden = true
    start(rotaConversa.nivel)
    void conversa?.abrir(rotaConversa.npc, { voz: rotaConversa.voz, modoTeste: rotaConversa.teste })
    return
  }
  const contaParam = params.get('conta')?.trim()
  if (contaParam) {
    const contaDef = contaDaRota(PROTOTIPOS_PEDAGOGIA, contaParam, cityId)
    if (contaDef) {
      ;(document.querySelector('#inicio') as HTMLElement).hidden = true
      start(pre && LEVELS.includes(pre) ? pre : 'A1')
      contaPalavraCtrl.open(contaDef)
      return
    }
  }
  if (bot || (pre && LEVELS.includes(pre))) { (document.querySelector('#inicio') as HTMLElement).hidden = true; start(pre && LEVELS.includes(pre) ? pre : 'A1'); return }
  const summary = cityProgressSummary(cityId, saved.progresso[cityId], saved.world?.[cityId])
  startScreen({
    cityName: city.name,
    lang: city.lang,
    visits: saved.visitas,
    subtituloInicio: subtituloDaCidade(city),
    hasMemory: memoriaCidade(city, saved),
    savedLevel: saved.level,
    completedTitles: summary.completedChallenges.map(c => c.titulo),
    nextTitle: summary.nextChallenge?.titulo,
    allDone: summary.allDone,
    hasProgress: summary.hasProgress,
    nextDestinationName: summary.destinations[0]?.name.split('·')[0].trim(),
    onStart: level => { jogadorInteragiu ||= !haviaSaveInicial || saved.level !== level; start(level) },
    onNewVisit: level => startNewVisit(level),
  })
}

// ---- Viagem em página (#595) ----
// Fluxo: parar áudio e fechar painéis → salvar → transição cobre → descartar a cidade anterior (e evictar
// seus modelos) → montar a do destino no mesmo renderer → pronta → religar jogo, minimapa, conversa e URL
// → 1º quadro → revelar. Falha de rede: descarta o parcial e oferece "Tentar novamente" e "Voltar".
let primeiraCena = true
let nivelDaViagem: Level = 'A1'
let empurrarUrl = true
type CenaCidade = CenaMontada & { view: View }

function fecharTudo() {
  stopAudio()
  vocabCtrl.close()
  pratica?.fechar()
  orderCtrl.close()
  discoveryCtrl.close()
  contaPalavraCtrl.close()
  interiorCtrl.close()
  guideCtrl.close()
  if (conversa?.aberta()) document.querySelector<HTMLButtonElement>('#conversaLivre .cl-fechar')?.click()
  painel.fechar()
  keys.clear()
  for (const sel of ['#missao', '#ficha', '#fim', '#encomenda', '#descoberta', '#conta-palavra', '#interior-painel']) (document.querySelector(sel) as HTMLElement).hidden = true
  resetStationPanel()
}

function montarCidade(id: string): CenaCidade {
  const { content, map } = world.cities[id]
  const props = cityOrderProps(ORDERS, content, map)
  rendererUnico ??= criarRenderer(canvas)
  const v = createView(canvas, map, content, props, { renderer: rendererUnico, acaoHeroi: acaoHeroiCompartilhada })
  activeView = v
  cityId = id
  city = content
  cityMap = map
  currentOrderProps = props
  return {
    view: v,
    pronta: v.ready.then(() => undefined),
    onProgress: cb => {
      v.onProgress(p => cb({
        carregados: p.loaded,
        total: p.total,
        fracao: p.ratio,
        etapa: p.stage,
      }))
    },
    prepararPrimeiroQuadro: () => v.prepararPrimeiroQuadro(ref.current ?? idle),
    descartar: () => {
      cenaViva = false
      if (activeView === v) activeView = null
      evictarModelos(v.dispose())
    },
  }
}

const viagem = createViagem<CenaCidade>({
  montar: montarCidade,
  aoSair: () => {
    cenaViva = false
    conversaQuem = null
    ref.current = null
  },
  aoChegar: (id, cena) => {
    orderPoints.splice(0, orderPoints.length, ...currentOrderProps.map(p => p.renderAt))
    currentDiscoveryPoints = discoveryPointsDe(id)
    conversa = conversaDe(id)
    ;(window as unknown as { conversaLivre?: typeof conversa }).conversaLivre = conversa
    document.title = city.name
    idle = newGame(city, cityMap, 'A1')
    resetStationPanel()
    if (primeiraCena || manterTelaInicial) {
      manterTelaInicial = false
      telaInicialOuJogo()
    } else {
      finished = false
      ;(document.querySelector('#inicio') as HTMLElement).hidden = true
      start(nivelDaViagem)
    }
    if (!primeiraCena && empurrarUrl) {
      const u = new URL(location.href)
      u.searchParams.set('cidade', id)
      u.searchParams.set('nivel', nivelDaViagem)
      // WebView com esquema próprio pode recusar pushState: a viagem segue sem mexer no endereço.
      try { history.pushState({ cidade: id }, '', u.toString()) } catch { /* sem histórico */ }
    }
    empurrarUrl = true
    primeiraCena = false
    cena.view.resize()
    cenaViva = true
  },
  tela: {
    mostrar: (d, o) => transicao.mostrar(d, o),
    progresso: p => transicao.progresso(p),
    erro: (m, o) => transicao.erro(m, o),
    esconder: () => {
      transicao.esconder()
      medicao.registrarRevelacao(cityId)
      iniciarVozesPosRevelacao()
    },
  },
  limiteMs: 45_000,
})

/** Viagem pelo fluxo real; o relógio do jogo segue do ponto salvo (nenhum minuto a mais). */
async function viajarPara(to: string, opts: { push?: boolean; daConta?: boolean } = {}): Promise<boolean> {
  if (!world.cities[to] || viagem.estado() === 'carregando') return false
  const g = ref.current
  if (g && to === g.city.id && cenaViva) return false
  if (g && !opts.daConta) {
    jogadorInteragiu = true
    nivelDaViagem = g.state.level
    saveState(g)
  }
  fecharTudo()
  empurrarUrl = opts.push !== false
  const ok = await viagem.ir(to)
  if (ok) {
    const m = viagem.medicoes().at(-1)
    if (m) medicao.atualizarMedicaoViagem(m.destino, m.prontaMs, m.interacaoMs)
  }
  return ok
}

// Sair da página ou ir para o fundo: microfone e geração da conversa por voz param (o iOS não deixa o mic aberto à toa).
addEventListener('pagehide', () => { conversa?.encerrarVoz(); conversa?.fechar() })
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') conversa?.encerrarVoz() })

addEventListener('popstate', () => {
  const alvo = cidadeDaUrl(new URLSearchParams(location.search))
  if (alvo && alvo !== cityId && cenaViva) void viajarPara(alvo, { push: false })
})

bindStreetPointer(canvas, view, () => !!ref.current && !overlayOpen(), p => {
  const g = ref.current!
  // tocar no chão no meio da conversa = sair dela e ir até lá
  if (!bot && encerrarConversa(g)) stopAudio()
  setTarget(g, p)
})
const acoesH = acoesHeroi(view, keys, () => !!ref.current && !overlayOpen(), bot)
const painel = createPainel({
  getGame: () => ref.current,
  frente: () => view.movement(0, 1),
  extraMapa,
  andarAte: p => routeToStreetPoint(ref.current, p),
  pontosEncomenda: orderPoints,
  outroAberto,
  bot,
  ficha: {
    ped: () => ({ activePriorities: saved.interesses }),
    onChange: () => { if (ref.current) saveHero(ref.current) },
    abrirMissao: cid => showForecast(cid),
    abrirDiario: () => guideCtrl.open('diario'),
    irAteMorador: npcId => focusStreetNpc(ref.current, npcId),
  },
  trilha: g => {
    const reg = conta?.partida().registro
    return renderTrilhaHtml(curriculoDe(g.city.lang), reg ? niveisPorItem(reg, g.city.lang) : {}, g.city)
  },
  listaAlvo: g => { const l = listaDe(g.city.lang); return l ? renderResumoListaHtml(l, progressoLista(l, g.state.vocab)) : '' },
  praticar: g => abrirPratica(g),
  contaMargem: g => renderContaMargemHtml(CONTAS_PALAVRA, g.state.contas, g.city.id, g.state.level),
  abrirConta: (_g, cid) => {
    const def = CONTAS_PALAVRA.find(c => c.id === cid)
    if (def) contaPalavraCtrl.open(def)
  },
})
addEventListener('blur', () => keys.clear())
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    // Meu progresso: Esc volta uma tela (e fecha no índice)
    if (progresso?.aberta()) { progresso.voltar(); keys.clear(); return }
    // Esc fecha o que estiver aberto (inclusive a conversa); sem nada aberto, abre o caderno (menu)
    if (!overlayOpen() && ref.current && encerrarConversa(ref.current)) { stopAudio(); keys.clear(); return }
    const havia = overlayOpen()
    painel.fechar()
    if (!havia && ref.current && ref.current.state.phase === 'explorar') painel.abrirMenu()
    stopAudio()
    vocabCtrl.close()
    pratica?.fechar()
    orderCtrl.close()
    discoveryCtrl.close()
    contaPalavraCtrl.close()
    interiorCtrl.close()
    guideCtrl.close()
    ;(document.querySelector('#missao') as HTMLElement).hidden = true
    ;(document.querySelector('#ficha') as HTMLElement).hidden = true
    keys.clear()
    return
  }
  const digitando = e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable]')
  // G com o Guia aberto fecha (o caderno não abre por cima: outroAberto() já é verdadeiro)
  if (!digitando && e.key.toLowerCase() === 'g' && !e.ctrlKey && !e.metaKey && !e.altKey && guideCtrl.isOpen()) { guideCtrl.close(); keys.clear(); return }
  if (!digitando && ref.current?.state.phase === 'explorar' && painel.tecla(e)) { keys.clear(); return }
  if (!digitando && !overlayOpen() && ref.current?.state.phase === 'dialogo' && !e.ctrlKey && !e.metaKey && !e.altKey && hud.teclaDialogo(e.key)) { e.preventDefault(); return }
  if (overlayOpen() || digitando) return
  if (e.key === ' ' && e.target instanceof HTMLElement && e.target.closest('button')) return
  if (e.key.startsWith('Arrow')) e.preventDefault()
  keys.add(e.key.toLowerCase())
  if ((e.key === ' ' || e.key.toLowerCase() === 'e') && ref.current) {
    if (e.repeat) return
    const g = ref.current
    if (!grab(g) && !aceitarConvite(g)) {
      if (e.key === ' ' && !activeInterior(g) && acoesH.pilotando()) {
        acoesH.tecla(' ', g)
      } else if (g.state.phase === 'explorar') {
        if (activeInterior(g)) {
          const act = nearbyInteriorAction(g)
          if (act) executeInteriorAction(g, act, interiorHost)
        } else {
          const portal = nearbyPortal(g)
          if (portal) {
            if (enterInterior(g, portal.interior.id)) {
              stopAudio()
              saveState(g)
            }
          } else {
            const match = nearbyOrderPoint(g, ORDERS)
            if (match) {
              orderCtrl.openOrder(match.order, match.point, match.mode)
            } else {
              const arrival = nearbyDiscoveryArrival(g, DISCOVERIES)
              if (arrival) {
                discoveryCtrl.openArrival(arrival.discovery, arrival.target)
              } else {
                const disc = nearbyDiscoveryPoint(g, DISCOVERIES)
                if (disc) discoveryCtrl.openDiscovery(disc.discovery, disc.point, disc.mode)
                else {
                  const contaMatch = contaProxima(g, CONTAS_PALAVRA)
                  if (contaMatch) contaPalavraCtrl.open(contaMatch.def, { npcId: contaMatch.npcId })
                  else if (e.key === ' ') acoesH.tecla(' ', g)
                }
              }
            }
          }
        }
      }
    }
  } else if (!e.repeat && ref.current) acoesH.tecla(e.key, ref.current)
})
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()))
addEventListener('resize', () => { if (cenaViva) view.resize() })

;(document.querySelector('#encomendasBtn') as HTMLButtonElement).onclick = () => orderCtrl.openList()
;(document.querySelector('#guiaBtn') as HTMLButtonElement).onclick = () => { painel.fechar(); guideCtrl.open('guia') }
// botão flutuante do Guia: 1 toque abre; com o Guia aberto, fecha
guiaFab.onclick = () => {
  if (guideCtrl.isOpen()) { guideCtrl.close(); return }
  painel.fechar()
  guideCtrl.open('guia')
}
function abrirMissoesPorToque() {
  painel.fechar()
  const recente = novidadesMissao.at(-1)
  if (recente) {
    limparNovidadeMissao()
    showEvidence(recente)
    return
  }
  boardVisibleCount = CITY_BOARD_PAGE_SIZE
  showForecast()
}
missaoBtn.onclick = abrirMissoesPorToque
missaoHud.onclick = abrirMissoesPorToque
// #fichaBtn é a guia Herói do caderno (src/ui/painel.ts liga o clique)
const som = document.querySelector('#som') as HTMLButtonElement
const syncMuteButton = () => {
  som.innerHTML = ic(muted ? 'mudo' : 'som')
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
  const rawFrameMs = Math.max(0, now - last)
  const frameDt = Math.min(0.25, rawFrameMs / 1000)
  last = now
  const g = ref.current
  // entre descartar uma cidade e o 1º quadro da outra não há cena: a transição cobre e o jogo espera
  if (!cenaViva) {
    window.__fb.frames++
    requestAnimationFrame(frame)
    return
  }
  medicao.registrarQuadro(rawFrameMs)
  if (g) {
    const posAntesX = g.state.player.x
    const posAntesZ = g.state.player.z
    const k = (a: string, b: string) => keys.has(a) || keys.has(b) ? 1 : 0
    const dx = k('d', 'arrowright') - k('a', 'arrowleft'), dz = k('s', 'arrowdown') - k('w', 'arrowup')
    // Sub-passos de até 50 ms evitam câmera lenta em telas de baixo FPS (ex.: WebGL por software) sem perder precisão.
    acoesH.quadro(g, !!(dx || dz || g.state.target))
    let rem = overlayOpen() ? 0 : frameDt
    while (rem > 0) {
      const dt = Math.min(0.05, rem)
      rem -= dt
      const prevPhase = g.state.phase
      if ((dx || dz) && !bot && g.state.phase === 'dialogo' && !overlayOpen() && encerrarConversa(g)) stopAudio()
      if ((dx || dz) && !acoesH.pilotando()) nudge(g, view.movement(dx, -dz), dt)
      acoesH.passo(g, dt)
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
    if (Math.hypot(g.state.player.x - posAntesX, g.state.player.z - posAntesZ) > 1e-4) {
      jogadorInteragiu = true
      medicao.registrarPrimeiroPasso(g.city.id)
    }
    const pontoHug = g.map.anchors.hug
    const pontoLena = g.map.anchors.lena
    if (pontoHug && dist(g.state.player, pontoHug) <= 6) medicao.registrarRegiao('frau-hug')
    if (pontoLena && g.map.water && g.map.water.length >= 2 && (distToPath(g.state.player, g.map.water) <= 3.5 || dist(g.state.player, pontoLena) <= 6)) {
      medicao.registrarRegiao('baechle')
    }
    // Ficha derivada decide só na abertura da cena (depois da primeira resposta ela já conta como respondida hoje).
    const emCena = g.state.phase === 'dialogo' ? g.state.talking : null
    const abriuAgora = emCena !== cenaAnterior
    cenaAnterior = emCena
    const tarefaAtivaNoNpc = Boolean(emCena && g.state.tarefas && (
      reencontroPendenteParaNpc(g.state.tarefas, g.city.id, emCena)
      || (() => {
        const tp = tarefaParaNpc(tarefasDaCidade(g.city), g.state.tarefas, emCena)
        return Boolean(tp?.estado && (tp.estado.fase === 'mentor' || tp.estado.fase === 'fazer'))
      })()
    ))
    if (conversa && emCena && conversa.temFicha(emCena) && (abriuAgora || !conversa.derivada(emCena)) && (substituiCena(g, emCena, conversa.derivada(emCena)) || tarefaAtivaNoNpc) && !conversa.aberta()) {
      const quem = emCena
      const noAbertura = g.state.node
      const pauta = !conversa.derivada(quem) ? pautaAtivaParaCena(g, quem, noAbertura) : null
      if (pauta && noAbertura) {
        const beats = beatsDaPauta(g, pauta)
        const beatInicial = g.state.cenaLivre?.[quem] && beats.includes(g.state.cenaLivre[quem]) ? g.state.cenaLivre[quem] : noAbertura
        aulaAtiva = { npc: quem, pautaId: pauta.id, beatAtual: beatInicial, beatResolvido: false, beats }
      } else {
        aulaAtiva = null
      }
      encerrarConversa(g)
      g.state.bubble = null
      stopAudio()
      conversaQuem = quem
      void conversa.abrir(quem)
    }
    // Morador com história (ficha autoral): conversa livre só quando nenhum capítulo dele está pendente na rua,
    // sempre por convite (💬) ou intenção explícita quando `modoConvite` está ativo.
    const autoral = conversa && !conversa.aberta() && !overlayOpen()
      ? conversaLivreAutoral(g, npc => Boolean(conversa?.temFicha(npc)) && !conversa?.derivada(npc))
      : null
    if (autoral && !autoral.abrir) g.state.convite ??= { quem: autoral.npc, node: '', flags: [], livre: true }
    // Ficha derivada: a cena vem primeiro; sem cena, a conversa livre convida (💬) como as cenas, ou abre se o jogador ia até ele.
    const derivado = conversa && !autoral && !conversa.aberta() && !overlayOpen()
      ? conversaLivreDerivada(g, conversa.derivada)
      : null
    if (derivado && !derivado.abrir) g.state.convite ??= { quem: derivado.npc, node: '', flags: [], livre: true }
    const aceito = g.state.conviteLivreAceito
    g.state.conviteLivreAceito = null
    const abrirCom = (autoral?.abrir ? autoral.npc : null)
      ?? (derivado?.abrir ? derivado.npc : null)
      ?? (aceito && conversa?.temFicha(aceito) ? aceito : null)
    if (conversa && abrirCom) {
      g.state.closedNear = abrirCom
      g.state.convite = null
      if (g.state.activeNpcFocus === abrirCom) g.state.activeNpcFocus = null
      g.state.target = null
      g.state.route = []
      stopAudio()
      conversaQuem = abrirCom
      void conversa.abrir(abrirCom)
    }
    // conversa livre aberta: o morador abordado para (relógio da rotina pausado) e fica de frente para o jogador;
    // ao fechar, retoma do mesmo ponto (npcPausa em game.ts)
    g.state.conversaCom = conversa?.aberta() ? conversaQuem : null
    document.body.dataset.fase = g.state.phase
    view.draw(g, frameDt)
    hud.update(g, view)
    stationPanel(g, world, to => { stopAudio(); saveHero(g); void viajarPara(to) }, ORDERS, overlayOpen() || Boolean(g.state.interior), DISCOVERIES)
    const nEv = g.state.events.length
    coletarAprendizado(g)
    toasts(g)
    view.destaqueGuia = g.state.guideHighlight?.at ?? null
    if (window.__fb.frames % 30 === 0) atualizarBadgeGuia()
    if (window.__fb.frames % 3 === 0) minimap(g)
    painel.update(g, window.__fb.frames)
    if (nEv !== lastEv || g.state.memoryRevision !== lastMemoryRevision) { jogadorInteragiu = true; lastEv = nEv; lastMemoryRevision = g.state.memoryRevision; saveHero(g) }
    aplicarPendenteDaConta()
  } else view.draw(idle, Math.min(0.05, frameDt))
  window.__fb.frames++
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
// 1ª cena também passa pelo preparo: nada aparece antes de pronta + 1º quadro
conta?.aoAbrir()
void viagem.ir(cityId, null).then(ok => {
  if (!ok) return
  const m = viagem.medicoes().at(-1)
  if (m) medicao.atualizarMedicaoViagem(m.destino, m.prontaMs, m.interacaoMs)
  if (cidadeAlvoDaConta && cidadeAlvoDaConta !== cityId && !ref.current && !cidadeDaUrl(params)) {
    const alvo = cidadeAlvoDaConta
    cidadeAlvoDaConta = null
    manterTelaInicial = true
    void viajarPara(alvo, { push: false, daConta: true })
  }
})
