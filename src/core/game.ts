// Máquina da aventura (T-03, T-09). Estado puro + passo de simulação + ações do jogador.
// Sequência reaproveitável: perder algo → pedir ajuda → esclarecer → devolver → reencontrar.
import { grafiaAr } from './conversa/escrita.ts'
import { segmentar, semEspaco } from './segmentar.ts'
import { diaDe, ehRelogio, relogio } from './relogio.ts'
import { agoraJogo } from './tempo.ts'
import { proximoObjetivo } from './caderno.ts'
import { ehContagem, flagDeContagem } from './contagem.ts'
import { ELO_NOME, ELOS, eloConfirmado, eloDe, ehFlagDeElo, flagDeElo, pontosDemonstrados, pontosDoElo, provaPendente, somarAoElo, trofeu } from './elos.ts'
import { ehRev, sortearRev } from './rev.ts'
import { escala } from './escala.ts'
import type { BarkKey, Choice, CityContent, DialogNode, FlagCond, Level, LevelTuning, Line, MotifCue, Vec, Word } from './types.ts'
import { dist, distToPath, moveToward, pathLength, pointAt, walkingRoute, type MapData } from './map.ts'
import { misturar, rotinaRonda, type EstadoRotina } from './ronda.ts'
import { trabalhoRotina } from './trabalho.ts'
import { sementeDe } from './comportamento.ts'
import { noteChoice, noteHeard, noteSaid, type Lex } from './lexicon.ts'
import { applyReward, fmtMoney, gainStat, gainXp, normalizeHero, recordItemProvenance, type Hero, type Reward, type RpgCatalog, type RpgEvent, type StatId } from './rpg.ts'
import { clipId } from './clip.ts'
import {
  cloneVocabStore, emptyVocabStore, lexToVocab, lookup, normalizeVocabStore, vocabKey,
  review, saveWord, type VocabAudioRef, type VocabSource, type VocabStore,
} from './vocab.ts'
import {
  applyEvidenceByLang, applyExposureByLang, emptyLangProfile, normalizeDiscoveriesMap, normalizeOrdersMap, normalizeProfiles, sanitizeCityProgress, sanitizeTheoFlags, scoreEvidence, RACE_DONE_FLAGS,
  type Assist, type ChallengeDef, type CityProgress, type DiscoveryProgress, type Evidence, type OrderProgress, type ProfileByLang,
} from './pedagogia.ts'
import {
  applyStoryletConsequences, cloneNpcMemoryMap, effectiveChoiceCost, emptyNpcMemory, expandClueAliases,
  normalizeCityProgress, capituloAtual, resolveNpcNode, resolveNpcStorylet, type CityProgress as StoryletCityProgress, type NpcMemory,
} from './storylets.ts'
import { addDiaryEntry, normalizeDiary, resolveDiaryEntry, type DiaryStore } from './diario.ts'
import { askNpc, CANONICAL_KNOWLEDGE, type GuideHighlight, type KnowledgeBase, type NpcAnswer } from './conhecimento.ts'
import type { OrderDef } from './encomendas.ts'
import type { DiscoveryDef } from './descobertas.ts'
import { executeProfessionAction, type ProfessionActionResult } from './profissoes.ts'
import {
  activeInterior, interiorMapData, interiorNavigationTarget, interiorNpcPosition, restoreInteriorSession,
  type InteriorHistory, type InteriorSession, type SavedCityInteriors,
} from './interiores.ts'
export { CANONICAL_KNOWLEDGE } from './conhecimento.ts'

export type Phase = 'explorar' | 'dialogo' | 'regata' | 'fim'
export type BoatEvent = 'antes' | 'fugindo' | 'pego' | 'devolvido'

export const PLAYER_SPEED = escala.movimento.caminhada
const RUN_SPEED = escala.movimento.corrida
export const TALK_RADIUS = 2.6
/** Falas soltas (`aoPassar`): raio em que se ouve e intervalo mínimo entre duas. */
export const AMBIENT_RADIUS = 7
export const AMBIENT_GAP = 35
export const CATCH_RADIUS = 2.0
const ESCAPE_RADIUS = 13
const REUNION_AWAY = 14

export interface Boat { id: number; s: number; pos: Vec; dir: Vec; moving: boolean; decoy: boolean; checked?: boolean; owner?: 'lena' | 'jonas' | 'mia' | 'eu' }
export interface Bubble { line: Line; until: number; at: Vec }

export interface Race { mine: Boat; hers: Boat; herWait: number; stuck: boolean; cleared: number[]; herCleared: number[]; start: number }

export interface Stats { mistakes: number; info: number; glossUsed: number; helpers: number; freeText: number; raceTime: number; wrongBoat: number; wrongBranch: boolean }

export interface State {
  level: Level
  phase: Phase
  t: number
  player: Vec
  target: Vec | null
  /** Trechos caminháveis até um destino explícito. */
  route: Vec[]
  lena: Vec
  hugWork: number
  /** Fase da rotina dos moradores nesta entrada (derivada de `clockBase`/`jogoBase`; não vai para o save). */
  rotinaFase?: number
  /** Segundos que cada morador passou parado conversando (o relógio da rotina dele não corre nesse tempo). */
  npcPausa?: Record<string, number>
  /** Morador na conversa livre aberta agora (main.ts): para, olha para o jogador e retoma depois do mesmo ponto. */
  conversaCom?: string | null
  boat: BoatEvent
  node: string | null
  shown: Line[]
  usedInfo: string[]
  nodeMistakes: number
  /** Voltar/recarregar uma cena já respondida não reinicia a primeira tentativa pedagógica. */
  nodePriorAttempt: boolean
  attemptedNodes: string[]
  /** Enunciados exibidos neste turno, inclusive antes de esclarecimentos. */
  nodeText: string[]
  boats: Boat[]
  carrying: boolean
  race: Race | null
  flags: string[]
  /** Diálogo fechado perto deste NPC: não reabre até o jogador se afastar. */
  closedNear: string | null
  /** Morador ou ponto perto, com conversa disponível, esperando o jogador aceitar (modo convite). */
  convite?: Convite | null
  modoConvite?: boolean
  /** Flags marcadas ao aceitar o convite; desfeitas se o jogador sair sem responder nada. */
  conviteFlags?: string[]
  /** Com quem é o diálogo aberto. */
  talking: string | null
  /** Multiplicador da caminhada vindo das ações do herói (correr, bicicleta: src/core/acao.ts); ausente = 1. */
  ritmo?: number
  /** A bicicleta aplica a física no sub-passo da UI; o núcleo não caminha em duplicidade. */
  pilotando?: boolean
  /** Estação em que o jogador está parado (abre o painel de viagem). */
  atStation: string | null
  bubble: Bubble | null
  stats: Stats
  lex: Lex
  /** O que o nível mudou nesta partida, para o resumo. */
  log: string[]
  hero: Hero
  /** Avisos de RPG (XP, nível, item…) para a UI mostrar. */
  events: (RpgEvent & { t: number })[]
  /** Evidências pedagógicas observáveis registradas nesta partida. */
  evidence: Evidence[]
  /** Proficiência demonstrada por idioma (separada do XP RPG). */
  profile: ProfileByLang
  /** Serviço universal de vocabulário por idioma (unificado com Lex). */
  vocab: VocabStore
  /** Assistências usadas no nó de diálogo atual. */
  nodeAssists: Assist[]
  /** Assistências acumuladas por desafio ativo (ex.: ajuda em lena_oi carregada até pegar o barco). */
  challengeAssists: Record<string, Assist[]>
  /** Relógio base (ms) para timestamps determinísticos de evidência e vocabulário. */
  clockBase: number
  /** Instante do mundo no início da sessão (ms de calendário); o mundo anda 12× (core/tempo.ts). */
  jogoBase: number
  /** Dias reais desde a sessão anterior (boas-vindas `ausente:N`); 0 na primeira. */
  ausenciaDias: number
  /** Pista de identificação efetivamente apresentada, não só a conclusão do resgate. */
  boatCue: boolean
  /** Mudanças persistíveis, inclusive quando não há eventos de XP. */
  memoryRevision: number
  /** Respostas dadas em cenas desde a última coleta (não persiste): o Caderno as lê contra o currículo. */
  cenas?: CenaRegistrada[]
  /** Palavras explicitamente salvas por desafio nesta sessão. */
  savedByChallenge: Record<string, string[]>
  /** Memória persistível por NPC (afinidade, tags, desconto/preço, pistas, concluídos). */
  npcMemory: Record<string, NpcMemory>
  /** IDs de storylets concluídos nesta cidade. */
  completedStorylets: string[]
  /** NPC selecionado no quadro de escolha livre (guia `objectivePos` e `hint` sem forçar Lena). */
  activeNpcFocus: string | null
  /** Diário persistível de pistas, encaminhamentos, moradores e motivos de viagem. */
  diary: DiaryStore
  /** Modo exploração livre (sessão humana): concluir uma interação não força #fim. */
  freeExplore: boolean
  /** Última resposta de "Perguntar fora de missão" no diálogo ativo. */
  lastNpcAsk: NpcAnswer | null
  /** Último feedback de ação real de profissão no diálogo ativo. */
  lastProfessionResult: ProfessionActionResult | null
  purchaseError: string | null
  /** Progresso persistível das encomendas orientadas a dados (cross-cidade ou mesma cidade). */
  orders: Record<string, OrderProgress>
  /** Progresso persistível das descobertas de informação orientadas a dados. */
  discoveries: Record<string, DiscoveryProgress>
  /** Sessão ativa de interior (null quando o jogador está na rua). */
  interior: InteriorSession | null
  /** Histórico persistível de interiores visitados e fixtures inspecionadas nesta cidade. */
  interiorHistory: InteriorHistory
  /** Diálogo fechado perto deste alvo interno: não reabre até o jogador se afastar. */
  interiorClosedNear: string | null
  /** Destaque pedido pelo Guia (mapa, quest, objeto ou HUD). Transitório: não vai ao save. */
  guideHighlight: GuideHighlightState | null
  /** Palavras que voltam hoje na boca dos moradores (`rev:<palavra>`); sorteadas na 1ª conversa do dia, não vão ao save. */
  rev?: { dia: string; flags: string[] }
}

/** Destaque ativo do Guia já resolvido contra o mundo real da cidade. */
export interface GuideHighlightState {
  highlight: GuideHighlight
  /** Posição no mundo (null em destaque de HUD ou alvo noutra cidade sem estação). */
  at: Vec | null
  label: string
  city: string
  /** Instante (s.t) em que o destaque começou. */
  since: number
  /** Morador ou ponto que, ao abrir conversa, cumpre o destaque. */
  targetId?: string
}

/** Catálogos opcionais para resolver destaques de encomenda e descoberta (o núcleo não importa conteúdo). */
export interface HighlightCatalog {
  orders?: readonly OrderDef[]
  discoveries?: readonly DiscoveryDef[]
}

/** Raio (m) em que chegar perto do destaque o cumpre. */
export const HIGHLIGHT_ARRIVE_RADIUS = 2.5
/** Destaque de HUD some sozinho depois deste tempo de jogo (s). */
export const HIGHLIGHT_UI_TTL = 20

/** Conversa oferecida: o jogador aceita (E, botão, tocar) ou segue andando. */
export interface Convite { quem: string; node: string; flags: string[] }

export interface Game { city: CityContent; map: MapData; rpg: RpgCatalog; state: State; path: Vec[]; racePath: Vec[] }

export interface Memory {
  /** true = chegar perto só convida; a conversa abre quando o jogador aceita (jogo real). Sem isso, abre sozinha (testes e robô). */
  convite?: boolean
  lenaAmiga?: boolean
  hero?: Hero
  /** Perfil pedagógico por idioma salvo entre sessões. */
  profile?: ProfileByLang
  /** Vocabulário unificado salvo entre sessões. */
  vocab?: VocabStore
  /** Save legado de Lex (migrado para vocab quando vocab não for passado). */
  lex?: Lex
  /** Progresso persistido desta cidade (flags duráveis, barco, evidências e palavras salvas). */
  progress?: CityProgress
  /** Mapa de progresso por cidade (compatível ao espalhar SavedState). */
  progresso?: Record<string, CityProgress>
  /** Progresso salvo de storylets e memória por NPC por cidade. */
  world?: Record<string, StoryletCityProgress>
  /** Diário persistido entre sessões e cidades. */
  diary?: DiaryStore
  /** Em sessão humana, impede encerramento forçado em #fim após uma interação. */
  freeExplore?: boolean
  /** Progresso persistido das encomendas entre cidades e sessões. */
  orders?: Record<string, OrderProgress>
  /** Progresso persistido das descobertas de informação entre sessões. */
  discoveries?: Record<string, DiscoveryProgress>
  /** Estado persistido de interiores desta cidade ou mapa por cidade (compatível com `{ ...saved }`). */
  interiors?: SavedCityInteriors | Record<string, SavedCityInteriors>
  /** Timestamp base em ms para determinismo em testes. */
  now?: number
  /** Relógio do mundo salvo (ms de calendário do jogo); sem ele, começa em `now`. */
  relogio?: number
  /** Instante real da sessão anterior (para as boas-vindas de quem sumiu). */
  ultimaSessao?: number
}

const EMPTY_RPG: RpgCatalog = { jobs: [{ id: 'viajante', name: 'Reisende', pt: 'Viajante' }], skills: [], items: [] }

export function newGame(city: CityContent, map: MapData, level: Level, memory: Memory = {}, rpg: RpgCatalog = EMPTY_RPG): Game {
  const channel = map.water[0]
  const clockBase = memory.now ?? 0
  const profile = normalizeProfiles(memory.profile)
  const lang = city.lang.trim().toLowerCase()
  profile[lang] ??= emptyLangProfile()
  const vocab = memory.vocab
    ? cloneVocabStore(normalizeVocabStore(memory.vocab))
    : memory.lex
      ? lexToVocab(memory.lex, lang, city.lexicon, clockBase)
      : emptyVocabStore()
  const cityKey = city.id.trim().toLowerCase()
  const progress = memory.progress
    ? sanitizeCityProgress(memory.progress)
    : memory.progresso?.[cityKey]
      ? sanitizeCityProgress(memory.progresso[cityKey])
      : null
  const savedCity = memory.world?.[city.id]
    ? normalizeCityProgress(memory.world[city.id])
    : memory.world?.[cityKey]
      ? normalizeCityProgress(memory.world[cityKey])
      : null
  const flags: string[] = sanitizeTheoFlags([
    ...(savedCity ? savedCity.flags : []),
    ...(progress ? progress.flags : []),
  ])
  const addFlag = (f: string) => { if (!flags.includes(f)) flags.push(f) }
  const diary = normalizeDiary(memory.diary)
  // Propaga pistas narrativas intermunicipais (ex.: pista:strasbourg-livro vinda de Freiburg para Strasbourg)
  if (memory.world) {
    for (const [otherId, prog] of Object.entries(memory.world)) {
      if (otherId.trim().toLowerCase() === cityKey) continue
      for (const f of normalizeCityProgress(prog).flags) {
        if (f.startsWith('pista:')) addFlag(f)
      }
    }
  }
  if (memory.progresso) {
    for (const [otherId, prog] of Object.entries(memory.progresso)) {
      if (otherId.trim().toLowerCase() === cityKey) continue
      for (const f of sanitizeCityProgress(prog).flags) {
        if (f.startsWith('pista:')) addFlag(f)
      }
    }
  }
  for (const e of diary.entries) {
    if ((e.city === city.id || e.targetCity === city.id) && e.id.startsWith('pista:')) addFlag(e.id)
  }
  expandClueAliases(city, flags)
  if (city.lostItem && memory.lenaAmiga) addFlag('amiga')
  const completedStorylets = savedCity ? [...savedCity.completedStorylets] : []
  const npcMemory = savedCity ? cloneNpcMemoryMap(savedCity.npcMemory) : {}
  const boatDone = Boolean(
    city.lostItem && (
      progress?.boat === 'devolvido' ||
      flags.includes('devolvido') ||
      completedStorylets.includes('lena-barco')
    ),
  )
  const boatCaught = Boolean(city.lostItem && !boatDone && (flags.includes('pego') || flags.includes('preso')))
  const boatStarted = Boolean(city.lostItem && !boatDone && ['barco_iniciado', 'falou_lena', 'ajudando', 'ignorou'].some(f => flags.includes(f)))
  // Evita softlock de pedido parcial na padaria ou corrida interrompida ao recarregar.
  if (!flags.includes('padaria')) {
    for (let i = flags.length - 1; i >= 0; i--) {
      if (flags[i].startsWith('item:') || flags[i].startsWith('tuete:')) flags.splice(i, 1)
    }
  }
  const raceDone = RACE_DONE_FLAGS.some(f => flags.includes(f))
  if (!raceDone) {
    const i = flags.indexOf('rennen_aberto')
    if (i >= 0) flags.splice(i, 1)
  }
  let lena: Vec = { ...map.anchors.lena }
  if (boatDone) {
    addFlag('devolvido')
    addFlag('amiga')
    if (flags.includes('padaria') && !raceDone) {
      addFlag('reencontro')
      lena = { ...map.anchors.lena }
    } else if (!raceDone) {
      lena = { ...map.anchors.lenaWait }
    } else {
      lena = { ...map.anchors.lena }
    }
  }
  const boat: BoatEvent = boatDone ? 'devolvido' : boatCaught ? 'pego' : boatStarted ? 'fugindo' : 'antes'
  const evidence: Evidence[] = progress ? progress.evidence.map(e => ({ ...e, assists: [...e.assists] })) : []
  const savedByChallenge: Record<string, string[]> = progress
    ? Object.fromEntries(Object.entries(progress.savedByChallenge).map(([k, v]) => [k, [...v]]))
    : {}
  const orders = normalizeOrdersMap(memory.orders)
  const challengeAssists: Record<string, Assist[]> = {}
  for (const src of [savedCity?.challengeAssists, progress?.challengeAssists]) {
    if (!src) continue
    for (const [id, list] of Object.entries(src)) {
      challengeAssists[id] = [...new Set([...(challengeAssists[id] ?? []), ...list])]
    }
  }
  const discoveries = normalizeDiscoveriesMap(memory.discoveries)
  const rawCityInteriors = memory.interiors && typeof memory.interiors === 'object'
    ? ('visited' in memory.interiors || 'inspected' in memory.interiors || 'active' in memory.interiors)
      ? memory.interiors as SavedCityInteriors
      : (memory.interiors as Record<string, SavedCityInteriors>)[city.id]
        ?? (memory.interiors as Record<string, SavedCityInteriors>)[city.id.trim().toLowerCase()]
    : undefined
  const restoredInterior = restoreInteriorSession(map, rawCityInteriors)
  const g: Game = {
    city, map, rpg,
    path: city.lostItem && channel ? [{ x: map.anchors.lena.x, z: channel.z }, ...map.water.slice(1), ...map.branchOk.slice(1)] : [],
    racePath: city.lostItem && channel ? [{ x: map.anchors.lena.x + 4, z: channel.z }, ...map.water.slice(1)] : [],
    state: {
      level, phase: 'explorar', t: 0,
      player: restoredInterior.player ?? { ...map.anchors.start }, target: null, route: [], lena, hugWork: 0,
      rotinaFase: faseDeEntrada(clockBase, memory.relogio ?? clockBase), npcPausa: {}, conversaCom: null,
      boat, node: null, shown: [], usedInfo: [], nodeMistakes: 0, nodePriorAttempt: false, attemptedNodes: [...(savedCity?.attemptedNodes ?? [])], nodeText: [],
      boats: [], carrying: boatCaught, race: null, flags, closedNear: null, convite: null, modoConvite: Boolean(memory.convite), talking: null, atStation: null, bubble: null,
      stats: { mistakes: 0, info: 0, glossUsed: 0, helpers: 0, freeText: 0, raceTime: 0, wrongBoat: 0, wrongBranch: false },
      lex: {}, log: [], hero: normalizeHero(memory.hero, city.id), events: [],
      evidence, profile, vocab, nodeAssists: [], challengeAssists, clockBase,
      jogoBase: memory.relogio ?? clockBase,
      ausenciaDias: memory.ultimaSessao && clockBase > memory.ultimaSessao ? Math.floor((clockBase - memory.ultimaSessao) / 86_400_000) : 0,
      boatCue: false, memoryRevision: 0, savedByChallenge, orders,
      npcMemory, completedStorylets, activeNpcFocus: null,
      diary, freeExplore: memory.freeExplore ?? Boolean(savedCity), lastNpcAsk: null, lastProfessionResult: null, purchaseError: null, discoveries,
      interior: restoredInterior.interior, interiorHistory: restoredInterior.history, interiorClosedNear: null,
      guideHighlight: null,
    },
  }
  if (boat === 'fugindo') {
    // O tempo fora da sessão não pune: o barco fica recuperável na grade.
    g.state.boats = [boatAt(g, g.path, pathLength(g.path), 0, 'lena', false, false)]
  }
  return g
}

const temFlag = (s: State, f: string) => s.flags.includes(f) || (ehRelogio(f) && relogio(mundo(s)).includes(f)) || (ehRev(f) && Boolean(s.rev?.flags.includes(f))) || (ehFlagDeElo(f) && Boolean(flagDeElo(s, f))) || (ehContagem(f) && Boolean(flagDeContagem(s.flags, s.hero, s.ausenciaDias, f)))
const hasOne = (s: State, f: string) => (f.startsWith('!') ? !temFlag(s, f.slice(1)) : temFlag(s, f))
export { capituloAtual } from './storylets.ts'
export const has = (s: State, f?: FlagCond): boolean =>
  !f ? true : typeof f === 'string' ? hasOne(s, f) : f.every(x => hasOne(s, x))
const flag = (s: State, f: string) => { if (!s.flags.includes(f)) { s.flags.push(f); s.memoryRevision++ } }
/** Marca que hoje já houve conversa encerrada com o morador (guarda só o dia mais recente). */
function marcarVisto(s: State, id: string) {
  const chave = `${id}:visto@${diaDe(mundo(s))}`
  if (s.flags.includes(chave)) return
  s.flags = s.flags.filter(f => !f.startsWith(`${id}:visto@`))
  flag(s, chave)
}
const isRaceDone = (s: State) => RACE_DONE_FLAGS.some(f => s.flags.includes(f))
const tune = (g: Game) => g.city.tuning[g.state.level]
/** Regime de tradução da conversa aberta: cena `semGlosa` esconde a tradução também no A1 (vale como A2). */
export function glossAgora(g: Game): LevelTuning['gloss'] {
  const base = tune(g).gloss
  return base === 'sempre' && g.state.node && g.city.dialog[g.state.level]?.[g.state.node]?.semGlosa ? 'toque' : base
}
const logOnce = (s: State, msg: string) => { if (!s.log.includes(msg)) s.log.push(msg) }
const push = (g: Game, ev: RpgEvent[]) => { for (const e of ev) g.state.events.push({ ...e, t: g.state.t }) }
export function award(g: Game, r?: Reward) { if (r) { push(g, applyReward(g.state.hero, r, g.rpg)); g.state.memoryRevision++ } }
const stat = (g: Game, id: StatId, n: number) => push(g, gainStat(g.state.hero, id, n))
const clock = (s: State) => s.clockBase + Math.round(s.t * 1000)
/** Relógio do mundo (12× o real, só jogando): cidade, capítulos diários, luz e multidão. */
const mundo = (s: State) => agoraJogo(s)

const wordRxCache = new Map<string, RegExp>()
const wordRe = (w: Word) => { let r = wordRxCache.get(w.re); if (!r) { r = new RegExp(w.re, 'iu'); wordRxCache.set(w.re, r) } return r }

function addAssist(list: Assist[], a: Assist) {
  if (!list.includes(a)) list.push(a)
}

export function challengeForNode(g: Game, nodeId: string | null): ChallengeDef | undefined {
  if (!nodeId || !g.city.challenges?.length) return undefined
  return g.city.challenges.find(c => c.contexto.no === nodeId || c.contexto.nos?.includes(nodeId))
}

function challengeForEvent(g: Game, event: string): ChallengeDef | undefined {
  return g.city.challenges?.find(c => c.contexto.evento === event)
}

/** Desafio da interação em curso, inclusive a exploração entre conversa e captura. */
export function activeChallenge(g: Game): ChallengeDef | undefined {
  return challengeForNode(g, g.state.node)
    ?? (!g.state.interior && g.state.boat === 'fugindo' ? challengeForEvent(g, 'barco_pego') : undefined)
}

function recordAssist(g: Game, assist: Assist, challengeId = activeChallenge(g)?.id) {
  if (g.state.node && challengeForNode(g, g.state.node)?.id === challengeId) addAssist(g.state.nodeAssists, assist)
  if (challengeId) addAssist(g.state.challengeAssists[challengeId] ??= [], assist)
}

/** Uma resposta do jogador numa cena: o texto, como entrou (toque, teclado, voz) e com que ajuda. */
export interface CenaRegistrada {
  t: number
  cena: string
  npc: string
  texto: string
  entrada: 'escolha' | 'escrita' | 'fala'
  /** Variante autoral não exibida, escrita ou dita pelo jogador (produção própria). */
  producao: boolean
  ok: boolean
  assists: string[]
}

export interface RecordEvidenceMeta {
  /** O que o jogador escolheu ou produziu, e por onde entrou; com isso a resposta vai para `state.cenas`. */
  texto?: string
  entrada?: CenaRegistrada['entrada']
  /** Palavra-alvo (`vocab:de:tüte`), nó (`freiburg:hug_dia`) ou desafio (`ev.challengeId`). */
  alvo?: string
  /** Cena/nó associado para o controle de intervalo por cena (`historico`); omitido em vocabulário e desafios fora de diálogo. */
  cena?: string
  /** Frase produzida pelo jogador (`fala`/`escrita`); omitida para vocabulário ou desafios sem frase. */
  frase?: string
  /** Palavras-alvo do léxico presentes na produção (`vocabKey`), para a exceção de novidade de cena. */
  palavras?: readonly string[]
}

function nomeIdioma(lang: string): string {
  const l = lang.trim().toLowerCase()
  return l === 'fr' ? 'francês' : l === 'de' ? 'alemão' : l === 'ja' ? 'japonês' : l === 'zh' ? 'mandarim' : l === 'arz' ? 'árabe egípcio' : l === 'ar' ? 'árabe' : l
}

/**
 * Registra evidência pedagógica e atualiza perfil + elo com regra anti-repetição:
 * - Se `scoreEvidence(ev).demonstrado > 0`, tenta somar ao elo (`somarAoElo`).
 * - Se aceita: soma ao elo, aplica demonstração + exposição no `profile` e avisa quando cruza um marco de elo.
 * - Se bloqueada (teto diário por par ou intervalo crescente): não soma ao elo e registra apenas exposição no `profile`.
 */
export function recordEvidence(g: Game, ev: Evidence, meta?: RecordEvidenceMeta): boolean {
  const s = g.state
  s.evidence.push(ev)
  if (meta?.texto) {
    if ((s.cenas ??= []).length >= 50) s.cenas.shift()
    s.cenas.push({
      t: ev.t, cena: meta.cena ?? s.node ?? '', npc: s.talking ?? '', texto: meta.texto, entrada: meta.entrada ?? 'escolha',
      producao: Boolean(ev.producaoPropria), ok: ev.ok, assists: ev.assists.filter(a => a !== 'nenhuma'),
    })
  }
  const sc = scoreEvidence(ev)
  const lang = ev.lang.trim().toLowerCase()
  let contouElo = false
  if (sc.demonstrado > 0) {
    const eloAntes = eloDe(pontosDoElo(s, lang))
    const base = pontosDemonstrados(s.profile, lang)
    const alvo = meta?.alvo ?? ev.challengeId
    contouElo = somarAoElo(s.hero, {
      lang,
      alvo,
      skill: ev.skill,
      cena: meta?.cena,
      frase: meta?.frase,
      palavras: meta?.palavras,
      delta: sc.demonstrado,
      diaReal: diaDe(clock(s)),
      base,
    })
    if (contouElo) {
      s.profile = applyEvidenceByLang(s.profile, ev)
      const eloAgora = eloDe(pontosDoElo(s, lang))
      if (eloAgora !== eloAntes && ELOS.indexOf(eloAgora) > ELOS.indexOf(eloConfirmado(s.hero.collection, lang))) {
        const quem = lang === g.city.lang.trim().toLowerCase() ? g.city.provaElo : undefined
        push(g, [{ kind: 'level', text: `Seu ${nomeIdioma(lang)} chegou a ${ELO_NOME[eloAgora]}${quem ? `: prova com ${quem.npc}, ${quem.onde}` : ''}.` }])
      }
    } else {
      s.profile = applyExposureByLang(s.profile, ev)
    }
  } else {
    s.profile = applyEvidenceByLang(s.profile, ev)
  }
  s.memoryRevision++
  return contouElo
}

function recordWordsFromLines(g: Game, lines: Line[], fonte: VocabSource, scene: string) {
  const s = g.state
  const now = clock(s)
  for (const w of g.city.lexicon) {
    const line = lines.find(l => wordRe(w).test(l.de))
    if (!line) continue
    const id = clipId(line)
    const audio: VocabAudioRef = { clipId: id, file: `${id}.mp3`, line, scene }
    saveWord(s.vocab, { lang: g.city.lang, termo: w.de, pt: w.pt, contexto: `${scene}: ${line.de}`, fonte, audio, now, saved: false })
  }
  s.memoryRevision++
}

function recordWordsFromText(g: Game, text: string, autonomous: boolean, ok: boolean, ch?: ChallengeDef) {
  const s = g.state
  const now = clock(s)
  const visible = s.nodeText.join(' ')
  for (const w of g.city.lexicon) {
    if (!wordRe(w).test(text)) continue
    const info = lookup(g.city, w.de, { level: s.level })
    const e = saveWord(s.vocab, {
      lang: g.city.lang, termo: w.de, pt: w.pt, contexto: `${s.level} ${s.node}: ${text}`,
      fonte: ch ? 'desafio' : 'dialogo', audio: info.audio, now, heard: false, saved: false,
    })
    // 'said' legado registra uso (inclusive clique); recuperação é outro contador.
    if (ok && autonomous && !wordRe(w).test(visible)) {
      review(s.vocab, e.key, 'recuperou', { now })
      recordEvidence(g, {
        challengeId: ch?.id ?? `vocab:${e.key}`, lang: g.city.lang, skill: 'vocabulario',
        ok: true, firstTry: true, assists: ['nenhuma'], t: now, producaoPropria: true,
        detalhe: `Recuperou ${w.de} sem a palavra na fala ou nas opções.`,
      }, { alvo: `vocab:${e.key}` })
    } else {
      e.said++
      if (ok) review(s.vocab, e.key, 'reconheceu-assistido', { now })
    }
  }
  s.memoryRevision++
}

/** Salvar no painel é explícito; exibição/consulta da palavra não coloca na fila. */
export function saveWordInGame(g: Game, termo: string, fonte: VocabSource = 'dialogo', contexto?: string, challengeId = activeChallenge(g)?.id, ptFallback?: string) {
  const s = g.state
  const info = lookup(g.city, termo, { level: s.level })
  const e = saveWord(s.vocab, {
    lang: g.city.lang, termo: info.termo || termo, pt: info.pt || ptFallback || '',
    contexto: contexto ?? info.contexto ?? `${s.level} ${s.node ?? s.phase}`,
    fonte, audio: info.audio, now: clock(s), heard: false,
  })
  if (challengeId) {
    const keys = s.savedByChallenge[challengeId] ??= []
    if (!keys.includes(e.key)) keys.push(e.key)
  }
  s.memoryRevision++
  return e
}

/** Um único gancho para qualquer abertura do painel (incluindo B1 antes de traduzir). */
export function consultWord(g: Game, termo: string, fonte: VocabSource, contexto: string, challengeId = activeChallenge(g)?.id, apoio = true, ptFallback?: string) {
  const s = g.state
  const info = lookup(g.city, termo, { level: s.level })
  const e = saveWord(s.vocab, {
    lang: g.city.lang, termo: info.termo || termo, pt: info.pt || ptFallback || '', contexto,
    fonte, audio: info.audio, now: clock(s), saved: false, heard: false,
  })
  review(s.vocab, e.key, 'reconheceu-assistido', { now: clock(s) })
  const assists: Assist[] = ['painel']
  if (glossAgora(g) !== 'ajuda') assists.push('glosa')
  if (apoio) for (const a of assists) recordAssist(g, a, challengeId)
  recordEvidence(g, {
    challengeId: challengeId ?? `vocab:${e.key}`, lang: g.city.lang, skill: 'vocabulario',
    ok: true, firstTry: true, assists, t: clock(s), producaoPropria: false,
    detalhe: `Consultou ${e.termo} no painel.`,
  })
  return e
}

/** Fase (s) da rotina numa entrada: relógios diferentes põem os moradores em pontos e fases diferentes. */
export function faseDeEntrada(clockBase: number, jogoBase: number): number {
  return 1 + misturar(Math.floor(clockBase / 1000), Math.floor(jogoBase / 1000), clockBase % 1000) % 86_400
}

/** Relógio da rotina de um morador: tempo de jogo, menos o tempo conversando, mais a fase da entrada. */
export function relogioRotina(s: Pick<State, 't' | 'rotinaFase' | 'npcPausa'>, id: string): number {
  const semente = sementeDe(id)
  const fase = s.rotinaFase ? misturar(s.rotinaFase, semente) % 3_600 : 0
  return s.t - (s.npcPausa?.[id] ?? 0) + semente % 97 + fase
}

/**
 * Rotina viva de um morador (fonte única: `npcPos`, painel, HUD, descobertas e cena leem daqui).
 * null = morador plantado (sem `ronda` nem circulação de trabalho) ou fora da cidade/interior atual.
 */
export function npcRotina(g: Game, id: string): EstadoRotina | null {
  const s = g.state
  const interior = activeInterior(g)
  if (interior) {
    const inpc = interior.npcs.find(n => n.id === id)
    if (!inpc?.work) return null
    const p = interiorNpcPosition(inpc, s.hugWork)
    const olhar = { x: Math.sin(p.facing), z: Math.cos(p.facing) }
    const andando = p.velocidade > 0.12
    return {
      pos: p.pos, velocidade: p.velocidade, dir: andando ? olhar : { x: 0, z: 0 }, olhar, lugar: p.place,
      parado: andando ? 0 : 1, resta: 0, andando, ponto: 0, destino: 0, fase: 0,
    }
  }
  const n = g.city.npcs.find(x => x.id === id)
  if (!n) return null
  if (n.ronda) return rotinaRonda(n.ronda, relogioRotina(s, id), sementeDe(id))
  if (n.work && n.rotinaTrabalho) return trabalhoRotina(n.rotinaTrabalho, relogioRotina(s, id), sementeDe(id))
  return null
}

/** Quem está conversando com o jogador agora (diálogo de cena ou conversa livre aberta em main.ts). */
export function interlocutor(s: State): string | null {
  return s.phase === 'dialogo' && s.talking ? s.talking : s.conversaCom ?? null
}

/** Onde está um morador ou ponto de exploração agora (no interior devolve o NPC/alvo interno; na rua, Lena/âncoras). */
export function npcPos(g: Game, id: string): Vec {
  const interior = activeInterior(g)
  if (interior) {
    const inpc = interior.npcs.find(n => n.id === id)
    if (inpc) return interiorNpcPosition(inpc, g.state.hugWork).pos
    const fix = interior.fixtures.find(f => f.id === id)
    if (fix) return fix.interactAt ?? { x: fix.x, z: fix.z }
    return g.state.player
  }
  if (g.city.lostItem && id === 'lena') return g.state.lena
  const viva = npcRotina(g, id)
  if (viva) return viva.pos
  return g.city.npcs.find(n => n.id === id)?.at
    ?? g.city.spots?.find(sp => sp.id === id)?.at
    ?? g.state.player
}

export function currentNode(g: Game): DialogNode | null {
  const s = g.state
  return s.node ? g.city.dialog[s.level][s.node] : null
}

/** Motivos musicais declarados no nó atual filtrados pelas condições de flags. */
export function visibleMotifs(g: Game): MotifCue[] {
  const n = currentNode(g)
  if (!n?.motifs?.length) return []
  return n.motifs.filter(m => has(g.state, m.if))
}

export function visibleChoices(g: Game): Choice[] {
  const n = currentNode(g)
  if (!n) return []
  return n.choices.filter(c => has(g.state, c.if) && !(c.info && g.state.usedInfo.includes(c.de)) && (!c.skill || g.state.hero.skills.includes(c.skill)))
}

/** Escolhas que existem mas pedem uma skill que o herói ainda não tem (a UI mostra trancadas). */
export function lockedChoices(g: Game): Choice[] {
  const n = currentNode(g)
  if (!n) return []
  return n.choices.filter(c => c.skill && has(g.state, c.if) && !g.state.hero.skills.includes(c.skill))
}

function show(g: Game, lines: Line[]) {
  lines = lines.filter(l => has(g.state, l.if))
  g.state.shown = lines
  g.state.nodeText.push(...lines.map(l => l.de), ...visibleChoices(g).map(c => c.de))
  noteHeard(g.state.lex, g.city.lexicon, lines, g.state.t)
  const ch = challengeForNode(g, g.state.node)
  recordWordsFromLines(g, lines, ch ? 'desafio' : 'dialogo', `${g.state.level} ${g.state.node ?? 'dialogo'}`)
  if (ch?.contexto.evento === 'barco_pego' && lines.some(l => l.pista)) g.state.boatCue = true
  if (lines.length && !currentNode(g)?.rewardOnly) stat(g, 'escuta', 1)
}

function openNode(g: Game, id: string, prefix: Line[] = [], who?: string) {
  const s = g.state
  if (who && who !== s.talking) {
    s.lastNpcAsk = null
    s.lastProfessionResult = null
  }
  if (who) s.talking = who
  const node = g.city.dialog[s.level][id]
  if (!node) throw new Error(`nó ausente: ${s.level}/${id}`)
  s.phase = 'dialogo'
  s.node = id
  s.usedInfo = []
  s.nodeText = []
  s.nodeMistakes = 0
  s.nodePriorAttempt = priorAttempt(s, id)
  s.purchaseError = null
  s.nodeAssists = []
  if (glossAgora(g) === 'sempre') {
    recordAssist(g, 'glosa')
  }
  s.target = null
  s.route = []
  // Fica igual o dia inteiro: a fala que traz a palavra e a resposta que a pede valem juntas.
  const hoje = diaDe(clock(s))
  if (s.rev?.dia !== hoje) s.rev = { dia: hoje, flags: sortearRev(s.vocab, g.city, clock(s)) }
  show(g, [...prefix, ...node.lines.filter(l => has(s, l.if))])
}

/** Abre um nó de diálogo explicitamente por interface (ex.: NPC dentro de um interior). */
export function openDialogNode(g: Game, nodeId: string, speakerId?: string): boolean {
  if (g.state.phase !== 'explorar') return false
  if (!g.city.dialog[g.state.level]?.[nodeId]) return false
  openNode(g, nodeId, [], speakerId)
  return true
}

function bark(g: Game, key: BarkKey, at: Vec, seconds = 5) {
  const line = g.city.barks[g.state.level][key]
  if (!line) return
  g.state.bubble = { line, until: g.state.t + seconds, at: { ...at } }
  noteHeard(g.state.lex, g.city.lexicon, [line], g.state.t)
  const boatBark = key === 'grito' || key === 'barco_errado' || key === 'barco_preso' || key === 'braco_errado'
  recordWordsFromLines(g, [line], boatBark ? 'desafio' : 'dialogo', `${g.state.level} ${key}`)
}

function closeDialog(g: Game, near: string) {
  const s = g.state
  s.node = null
  s.shown = []
  s.nodeAssists = []
  s.phase = 'explorar'
  s.conviteFlags = undefined
  if (s.interior) s.interiorClosedNear = near
  else s.closedNear = near
  s.talking = null
  s.lastNpcAsk = null
  s.lastProfessionResult = null
  s.purchaseError = null
  if (s.activeNpcFocus === near && !(near === 'lena' && s.boat === 'fugindo' && s.flags.includes('ajudando'))) {
    s.activeNpcFocus = null
  }
}

/** Sai voluntariamente de uma conversa sem marcar missão concluída. */
export function leaveConversation(g: Game) {
  if (g.state.phase === 'dialogo' && g.state.talking) closeDialog(g, g.state.talking)
}

function recordClue(g: Game, id: string, npcId: string | null, detail: string) {
  const s = g.state
  const lead = g.city.travelLeads?.find(l => l.id === id)
  const note = g.city.clueNotes?.[id]
  const npcName = npcId ? (g.city.speakers[g.city.npcs.find(n => n.id === npcId)?.who ?? npcId] ?? npcId) : g.city.name
  s.diary = addDiaryEntry(s.diary, {
    id, city: g.city.id,
    ...(lead ? {
      kind: 'viagem' as const, title: lead.title, detail: lead.summary,
      npcId: lead.targetNpcId, place: lead.targetPlace, targetCity: lead.toCity,
    } : note ?? { kind: 'pista' as const, title: `Pista com ${npcName}`, detail, npcId: npcId ?? undefined }),
  }, clock(s))
}

export function recordDialogCluesInDiary(g: Game, choice: Choice, npcId: string | null) {
  const clues = new Set<string>()
  for (const f of [...(choice.set ?? []), ...(choice.consequences?.setFlags ?? [])]) if (f.startsWith('pista:')) clues.add(f)
  for (const c of choice.consequences?.clues ?? []) clues.add(c.startsWith('pista:') ? c : `pista:${c}`)
  for (const id of clues) recordClue(g, id, npcId, choice.reply?.[0]?.pt ?? choice.pt)
  expandClueAliases(g.city, g.state.flags)
}

/**
 * Tentativa anterior do mesmo nó vale por dia real: no dia seguinte o ritual volta a contar
 * (elos da main: teto diário e intervalo 1/3/7/14 d). Chave simples `nível:nó` continua gravada
 * (saves antigos e Théo); `nível:nó@dia` marca o dia. Sem marca de dia, vale a chave simples.
 */
function priorAttempt(s: State, node: string): boolean {
  const plain = `${s.level}:${node}`
  if (s.attemptedNodes.includes(`${plain}@${diaDe(clock(s))}`)) return true
  return s.attemptedNodes.includes(plain) && !s.attemptedNodes.some(k => k.startsWith(`${plain}@`))
}
function rememberAttempt(s: State) {
  if (!s.node) return
  const plain = `${s.level}:${s.node}`
  for (const key of [plain, `${plain}@${diaDe(clock(s))}`]) if (!s.attemptedNodes.includes(key)) s.attemptedNodes.push(key)
}

/**
 * Chegou perto de quem tem conversa: abre direto se o jogador ia até ele (toque, rota) ou se o modo
 * convite está desligado (testes, robô); senão só convida, e quem decide é o jogador. true = abriu.
 */
function conversar(g: Game, node: string, quem: string, flags: string[] = []): boolean {
  const s = g.state
  const destino = s.route.at(-1) ?? s.target // destino final da rota, não o próximo ponto do caminho
  // Quem anda (ronda) cruza destinos alheios: só conta como "indo até ele" o foco ou o toque em cima dele.
  const anda = s.activeNpcFocus !== quem && Boolean(g.city.npcs.find(n => n.id === quem)?.ronda) && !activeInterior(g)
  const indo = Boolean(destino) && dist(destino!, npcPos(g, quem)) < (anda ? 1.6 : TALK_RADIUS)
  if (destino && !indo) return false // passando a caminho de outro lugar: não para ninguém
  if (!s.modoConvite || indo) {
    for (const f of flags) flag(s, f)
    openNode(g, node, [], quem)
    s.conviteFlags = s.modoConvite ? flags : undefined
    return true
  }
  s.convite ??= { quem, node, flags }
  return false
}

/** O jogador aceitou a conversa oferecida (E, Espaço, botão "Falar"). */
export function aceitarConvite(g: Game): boolean {
  const s = g.state, c = s.convite
  if (!c || s.phase !== 'explorar') return false
  for (const f of c.flags) flag(s, f)
  s.convite = null
  openNode(g, c.node, [], c.quem)
  s.conviteFlags = c.flags
  return true
}

/**
 * Sair da conversa a qualquer momento (✕, Esc, despedida, andar ou tocar no chão). O capítulo fica
 * aberto para outra hora; o que só marcava "já conversou" é desfeito, para o convite voltar.
 * O morador se despede no idioma da cidade (`helpers.bye`). true = havia conversa.
 */
export function encerrarConversa(g: Game): boolean {
  const s = g.state
  if (s.phase !== 'dialogo') return false
  const quem = s.talking ?? ''
  const desfazer = s.conviteFlags ?? []
  if (desfazer.length) { s.flags = s.flags.filter(f => !desfazer.includes(f)); s.memoryRevision++ }
  closeDialog(g, quem)
  const bye = g.city.helpers.bye
  if (bye && quem) s.bubble = { line: { who: quem, de: bye, pt: g.city.helpers.byePt ?? '' }, until: s.t + 3, at: { ...npcPos(g, quem) } }
  return true
}

export function choose(g: Game, choice: Choice, ownWords?: string, input: 'escrita' | 'fala' = 'escrita') {
  const s = g.state
  if (s.phase !== 'dialogo' || !visibleChoices(g).includes(choice)) return
  // Uma escolha paga não pode criar saldo negativo, nem conceder a recompensa antes de pagar.
  const purchase = choice.effect === 'padaria' && !s.flags.includes('devolvido')
    ? Math.max(0, (g.city.shop?.[s.level]?.[s.flags.find(f => f.startsWith('item:'))?.slice(5) ?? ''] ?? 0) + (s.npcMemory.hug?.priceDelta ?? 0))
    : effectiveChoiceCost(s, choice, s.talking)
  if (choice.ok && purchase > s.hero.money) {
    s.purchaseError = `Faltam ${fmtMoney(purchase - s.hero.money)} para este pedido. Você pode escolher outra opção ou voltar depois.`
    return
  }
  s.purchaseError = null
  try { escolher(g, choice, ownWords, input) } finally {
    conferirElosEMedalhas(g)
  }
}

/** Palavras do léxico da cidade presentes no texto demonstrado (chaves `vocabKey`), para o elo saber se há novidade. */
function palavrasAlvo(g: Game, texto: string): string[] {
  const vistas = new Set<string>()
  for (const w of g.city.lexicon) if (wordRe(w).test(texto)) vistas.add(vocabKey(g.city.lang, w.de))
  return [...vistas]
}

/** Depois de cada escolha: confirma prova de elo concluída e medalhas que passaram a valer, de surpresa. */
function conferirElosEMedalhas(g: Game) {
  const s = g.state
  const lang = g.city.lang
  const idioma = nomeIdioma(lang)
  // Prova passou: confirma um tier por vez (troféu na coleção do herói).
  if (s.flags.includes('elo:prova-ok')) {
    s.flags = s.flags.filter(f => f !== 'elo:prova-ok')
    const prox = provaPendente(s, lang)
    if (prox) {
      s.hero.collection.push(trofeu(lang, prox))
      push(g, [{ kind: 'level', text: `Elo de ${idioma}: ${ELO_NOME[prox]}!` }])
    }
  }
  for (const m of g.rpg.medalhas ?? []) {
    const item = `medalha-${m.id}`
    if (!s.hero.collection.includes(item) && has(s, m.quando)) award(g, { collect: item })
  }
}

function escolher(g: Game, choice: Choice, ownWords?: string, input: 'escrita' | 'fala' = 'escrita') {
  const s = g.state
  s.memoryRevision++
  s.nodeText.push(...visibleChoices(g).map(c => c.de))
  const nodeId = s.node
  const ch = challengeForNode(g, nodeId)
  const assists: Assist[] = [...s.nodeAssists, ...(ch ? s.challengeAssists[ch.id] ?? [] : [])]
  if (glossAgora(g) === 'sempre' || s.nodeMistakes >= 2) addAssist(assists, 'glosa')
  // Fuzzy match mantém o jogo fluido, mas não prova produção. Só variantes autorais
  // não exibidas podem confirmar a habilidade; copiar uma opção é reconhecimento.
  const production = Boolean(ownWords && choice.producoes?.some(t => answerKey(t) === answerKey(ownWords)) &&
    !visibleChoices(g).some(c => answerKey(c.de) === answerKey(ownWords)) &&
    !s.nodeText.some(t => answerKey(t).includes(answerKey(ownWords))))
  if (!production) addAssist(assists, 'escolha-guiada')
  const finalAssists: Assist[] = assists.length ? [...new Set(assists)] : ['nenhuma']
  const skill = production || ownWords ? input : 'leitura'
  const firstTry = s.nodeMistakes === 0 && !s.nodePriorAttempt
  rememberAttempt(s)
  const ev: Evidence = {
    challengeId: ch?.id ?? `${g.city.id}:${nodeId}`, lang: g.city.lang, skill,
    ok: choice.ok, firstTry, assists: finalAssists, t: clock(s),
    modalidade: ownWords ? (input === 'fala' ? 'fala-livre' : 'escrita-curta') : 'escolha-dialogo',
    producaoPropria: production,
    detalhe: ownWords ? `Resposta: "${ownWords}"` : `Escolheu "${choice.de}"`,
  }

  // Captura o capítulo antes de set/reward: a nova flag pode tornar o seguinte elegível.
  const morador = g.city.npcs.find(n => n.id === s.talking)
  // No interior, só o capítulo aberto por ele mesmo conta (o 1º capítulo segue com o doneFlag do interior).
  const npc = !s.interior || (morador && morador.node !== nodeId && mesmoCapitulo(g, capituloAtual(s, morador)?.node, nodeId)) ? morador : undefined
  // A compra clássica da padaria tem seu próprio fechamento de missão (abaixo).
  const cap = npc && choice.effect && choice.effect !== 'padaria' ? capituloAtual(s, npc) : null
  const rewardOnly = currentNode(g)?.rewardOnly === true
  const alreadyRewarded = Boolean(choice.rewardOnce && s.flags.includes(choice.rewardOnce))
  noteSaid(s.lex, g.city.lexicon, ownWords ?? choice.de, s.t)
  if (!rewardOnly && !alreadyRewarded) stat(g, 'fala', ownWords ? 3 : 1)
  for (const f of choice.set ?? []) {
    if (choice.setIfDemonstrated?.includes(f) && scoreEvidence(ev).demonstrado <= 0) continue
    if (f.startsWith('item:')) s.flags = s.flags.filter(old => !old.startsWith('item:'))
    flag(s, f)
  }
  const eloMeta: RecordEvidenceMeta = {
    alvo: `${g.city.id}:${nodeId ?? '?'}`,
    cena: nodeId ?? '?',
    frase: ownWords,
    palavras: ownWords ? palavrasAlvo(g, ownWords) : undefined,
    texto: ownWords ?? choice.de,
    entrada: ownWords ? input : 'escolha',
  }
  if (!choice.ok) {
    s.stats.mistakes++
    s.nodeMistakes++
    recordWordsFromText(g, ownWords ?? choice.de, false, false, ch)
    recordEvidence(g, ev, eloMeta)
    if (ch?.contexto.evento === 'barco_pego') recordAssist(g, 'escolha-guiada', ch.id)
    show(g, [...(choice.reply ?? [])])
    return
  }
  const effectiveCost = effectiveChoiceCost(s, choice, s.talking)
  if (effectiveCost && !alreadyRewarded) award(g, { money: -effectiveCost })
  // Entrega de um item do herói (presente lembrado): sai do inventário.
  if (choice.entrega && (s.hero.items[choice.entrega] ?? 0) > 0) {
    s.hero.items[choice.entrega] -= 1
    push(g, [{ kind: 'item', text: `Entregou: ${g.rpg.items.find(i => i.id === choice.entrega)?.name ?? choice.entrega}` }])
  }
  const ensureProvenance = (r?: Reward): Reward | undefined => {
    if ((!r?.item && !r?.collect) || r.provenance) return r
    const talkingId = s.talking ?? undefined
    const npc = talkingId ? g.city.npcs.find(n => n.id === talkingId) : undefined
    const spot = !npc && talkingId ? g.city.spots?.find(sp => sp.id === talkingId) : undefined
    const npcId = npc?.id ?? spot?.speaker ?? talkingId
    const npcName = npc
      ? (g.city.speakers[npc.who] ?? npc.id)
      : spot
        ? (spot.speaker ? (g.city.speakers[spot.speaker] ?? spot.label) : spot.label)
        : (talkingId ? (g.city.speakers[talkingId] ?? talkingId) : g.city.name)
    const itemDef = g.rpg.items.find(i => i.id === (r.item ?? r.collect))
    return {
      ...r,
      provenance: {
        city: g.city.id,
        ...(npcId ? { npc: npcId } : {}),
        story: effectiveCost > 0 ? `Compra com ${npcName}` : `Recebido de ${npcName}`,
        ...(itemDef?.utility ? { note: itemDef.utility } : {}),
      },
    }
  }
  if (choice.reward && !alreadyRewarded) {
    award(g, ensureProvenance(choice.reward))
    if (choice.rewardOnce) flag(s, choice.rewardOnce)
  }
  if (choice.consequences && !alreadyRewarded) {
    const consChoice = (choice.consequences.reward?.item || choice.consequences.reward?.collect) && !choice.consequences.reward.provenance
      ? { ...choice, consequences: { ...choice.consequences, reward: ensureProvenance(choice.consequences.reward) } }
      : choice
    const consEv = applyStoryletConsequences(s, s.hero, g.rpg, consChoice, s.talking)
    if (consEv.length) push(g, consEv)
    s.memoryRevision++
  }
  recordDialogCluesInDiary(g, choice, choice.consequences?.npcId ?? s.talking)
  for (const clue of choice.consequences?.resolveClues ?? []) s.diary = resolveDiaryEntry(s.diary, clue)
  if (choice.info) {
    if (!rewardOnly) stat(g, 'cultura', 1)
    s.stats.info++
    s.usedInfo.push(choice.de)
    recordWordsFromText(g, ownWords ?? choice.de, false, true, ch)
    recordEvidence(g, ev, eloMeta)
    // A resposta do NPC esclarece o turno; não reclassificar a próxima tentativa como autônoma.
    recordAssist(g, 'escolha-guiada', ch?.id)
    show(g, [...(choice.reply ?? [])])
    if (s.level === 'B1') logOnce(s, `Perguntou por curiosidade: "${choice.de}"`)
    if (s.level === 'A1') logOnce(s, `Esclareceu com uma frase curta: "${choice.de}"`)
    return
  }
  // 'fechar' é o encerramento normal de muitos storylets JSON, não apenas
  // um botão de desistir. Uma produção própria válida deve sobreviver ao término.
  const meaningfulClose = Boolean(choice.reward || choice.consequences?.reward || choice.consequences?.completeStorylet || choice.producoes?.length)
  const nonEvidenceExit = choice.effect === 'ignorar' || (choice.effect === 'fechar' && !meaningfulClose) || Boolean(choice.set?.includes('rennen:nein'))
  if (!nonEvidenceExit) {
    recordWordsFromText(g, ownWords ?? choice.de, scoreEvidence(ev).demonstrado > 0, true, ch)
    recordEvidence(g, ev, eloMeta)
  }
  // Contadores históricos de atividade continuam separados de demonstrações.
  if (firstTry) for (const w of g.city.lexicon) {
    if (s.shown.some(l => wordRe(w).test(l.de))) {
      const entry = s.vocab.entries[vocabKey(g.city.lang, w.de)]
      if (entry) entry.understood++
    }
  }
  if (!rewardOnly && !nonEvidenceExit && !alreadyRewarded && s.nodeMistakes === 0) { noteChoice(s.lex, g.city.lexicon, s.shown, s.t); stat(g, 'escuta', 2); push(g, gainXp(s.hero, 3)) }
  if (choice.set?.includes('item:Nusszopf')) logOnce(s, 'Entendeu que a Brezel tinha acabado e pediu algo doce: levou Nusszopf.')
  if (choice.set?.includes('item:Laugenstange')) logOnce(s, 'Entendeu que a Brezel tinha acabado e levou Laugenstange.')
  if (choice.next) return openNode(g, choice.next, choice.reply ?? [])
  const near = s.talking ?? 'lena'
  const focused = s.activeNpcFocus === near
  closeDialog(g, near)
  if (choice.reply?.length) {
    s.bubble = { line: choice.reply[0], until: s.t + 4, at: npcPos(g, near) }
    noteHeard(s.lex, g.city.lexicon, [choice.reply[0]], s.t)
    recordWordsFromLines(g, [choice.reply[0]], ch ? 'desafio' : 'dialogo', `${s.level} ${nodeId ?? 'dialogo'}`)
  }
  switch (choice.effect) {
    case 'ajudar':
      flag(s, 'ajudando')
      if (focused) s.activeNpcFocus = near
      break
    case 'ignorar': flag(s, 'ignorou'); logOnce(s, 'Escolheu seguir o passeio em vez de ajudar a Lena.'); break
    case 'devolvido': {
      award(g, { xp: 40, friend: 'Lena' })
      s.boat = 'devolvido'
      s.carrying = false
      flag(s, 'devolvido')
      flag(s, 'amiga_nova')
      if (!s.completedStorylets.includes('lena-barco')) s.completedStorylets.push('lena-barco')
      const lenaMem = s.npcMemory.lena ??= emptyNpcMemory()
      lenaMem.interactions++
      lenaMem.affinity = Math.max(lenaMem.affinity + 1, 1)
      if (!lenaMem.completed.includes('lena-barco')) lenaMem.completed.push('lena-barco')
      break
    }
    case 'padaria': {
      flag(s, 'padaria')
      const item = s.flags.find(f => f.startsWith('item:'))?.slice(5)
      if (item) {
        const basePrice = g.city.shop?.[s.level]?.[item] ?? 0
        const delta = s.npcMemory.hug?.priceDelta ?? 0
        const price = Math.max(0, basePrice + delta)
        const free = s.flags.includes('devolvido')
        if (price && !free) award(g, { money: -price })
        const itemId = item.toLowerCase()
        award(g, {
          item: itemId,
          jobXp: 5,
          provenance: {
            city: g.city.id,
            npc: 'hug',
            story: free ? 'Cortesia da Frau Hug por ajudar a Lena' : 'Compra na Bäckerei Hug',
            note: g.rpg.items.find(i => i.id === itemId)?.utility ?? 'Pão fresco da Bäckerei Hug.',
          },
        })
      }
      if (s.flags.includes('tuete:ja')) {
        award(g, {
          item: 'tuete',
          provenance: {
            city: g.city.id,
            npc: 'hug',
            story: 'Pedido de saquinho na Bäckerei Hug',
            note: g.rpg.items.find(i => i.id === 'tuete')?.utility ?? 'Embalagem prática para pães frescos.',
          },
        })
      }
      if (!s.completedStorylets.includes('hug-padaria')) s.completedStorylets.push('hug-padaria')
      const hugMem = s.npcMemory.hug ??= emptyNpcMemory()
      hugMem.interactions++
      hugMem.affinity = Math.max(hugMem.affinity + 1, 1)
      if (!hugMem.completed.includes('hug-padaria')) hugMem.completed.push('hug-padaria')
      break
    }
    case 'regata': startRace(g); break
    case 'fim': if (!s.freeExplore) s.phase = 'fim'; break
    case 'fechar': break
  }
  if (cap?.done) flag(s, cap.done)
  if (cap && npc?.capitulos?.length) marcarVisto(s, npc.id)
  const inpc = activeInterior(g)?.npcs.find(n => n.id === near)
  if (inpc?.interaction?.kind === 'dialog' && inpc.interaction.doneFlag && choice.effect) {
    flag(s, inpc.interaction.doneFlag)
    if (morador?.capitulos?.length) marcarVisto(s, morador.id)
  }
}

/** O nó é o do capítulo ou um desdobramento dele por `next` (ex.: a cena sem tradução que o ritual oferece). */
function mesmoCapitulo(g: Game, capNode: string | undefined, nodeId: string | null): boolean {
  if (!capNode || !nodeId) return false
  const dialogo = g.city.dialog[g.state.level]
  const vistos = new Set<string>(), fila = [capNode]
  while (fila.length) {
    const id = fila.pop()!
    if (id === nodeId) return true
    if (vistos.has(id)) continue
    vistos.add(id)
    for (const ch of dialogo[id]?.choices ?? []) if (ch.next) fila.push(ch.next)
  }
  return false
}

/** Resposta com as próprias palavras: casa com a escolha mais parecida (sem IA, custo zero). */
export function sayFree(g: Game, text: string, input: 'escrita' | 'fala' = 'escrita'): Choice | null {
  const s = g.state
  if (s.phase !== 'dialogo') return null
  s.stats.freeText++
  const cs = visibleChoices(g)
  const best = cs.find(c => c.producoes?.some(p => answerKey(p) === answerKey(text)))
    ?? cs.find(c => c.producoes?.some(p => mesmaProducaoAr(p, text)))
    ?? cs.find(c => answerKey(c.de) === answerKey(text))
    ?? matchChoice(text, cs, g.city.lang)
  if (!best) {
    noteSaid(s.lex, g.city.lexicon, text, s.t)
    const ch = challengeForNode(g, s.node)
    recordWordsFromText(g, text, false, false, ch)
    recordEvidence(g, {
      challengeId: ch?.id ?? `${g.city.id}:${s.node}`, lang: g.city.lang, skill: input,
      ok: false, firstTry: s.nodeMistakes === 0 && !s.nodePriorAttempt, assists: [...s.nodeAssists], t: clock(s),
      modalidade: input === 'fala' ? 'fala-livre' : 'escrita-curta', producaoPropria: true,
      detalhe: `Resposta não reconhecida: "${text}"`,
    }, { texto: text, entrada: input, cena: s.node ?? undefined })
    rememberAttempt(s)
    s.nodeMistakes++
    s.stats.mistakes++
    if (ch?.contexto.evento === 'barco_pego') recordAssist(g, 'escolha-guiada', ch.id)
    show(g, [g.city.barks[s.level].wie_bitte])
    return null
  }
  logOnce(s, 'Respondeu com as próprias palavras (texto ou voz).')
  choose(g, best, text, input)
  return best
}

// Árabe: a produção autoral confere sem harakat, tatweel e com ا/أ/إ/آ iguais (quem digita "اسف" disse "آسف").
const answerKey = (text: string) => (/\p{Script=Arabic}/u.test(text) ? grafiaAr(text) : text).normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
const fold = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]/g, ' ')
const STOP = new Set(['ich', 'du', 'es', 'ist', 'das', 'der', 'die', 'ein', 'eine', 'und', 'bitte', 'ja', 'mal', 'doch', 'denn', 'sie', 'dein', 'mein'])
// Partículas por idioma: hanzi como 了/的 também aparecem em japonês e não podem sumir da resposta de lá.
const PARTICULAS_JA = /^[はをがにでのもねよかへとさん]$/u
const PARTICULAS_ZH = /^[的了吗呢吧啊呀哦]$/u
const STOP_AR = new Set(['يا', 'لو', 'سمحت'])
// (#500) O vocativo inteiro (يا سلمى, يا حبيبي, يا عم سيد) não diz nada da resposta: o nome só inflava o denominador
// e virava "ايوه بتاعي يا سلمى" (é meu) para a certa "مش بتاعي". Some só a palavra logo depois de يا ("يا عم، شاي" fica شاي).
const tirarVocativo = (ws: string[]) => ws.filter((_, i) => ws[i - 1] !== 'يا')
// #552: título + nome colados também são vocativo ("يا دكتور طارق", "يا أستاذ حسن"): sem isso o nome sobrava, inflava
// o denominador e "يا دكتور طارق، فيه دوا هنا؟" empatava com a errada "فيه موز هنا؟". Só com espaço entre eles:
// "يا عم، شاي" continua شاي.
const VOCATIVO_TITULO_AR = /(^|[^\p{L}])يا\s+(?:عم|دكتور|دكتوره|استاذ|استاذه|حاج|حاجه|ست|اسطى)\s+\p{L}+/gu
const toks = (t: string, lang?: string) => semEspaco(t)
  ? segmentar(t.replace(/[、。，！？!?]/g, ' '), lang).filter(w => !(lang === 'zh' ? PARTICULAS_ZH : PARTICULAS_JA).test(w)) // partículas = STOP do idioma
  : /\p{Script=Arabic}/u.test(t)
    ? tirarVocativo(grafiaAr(t).replace(VOCATIVO_TITULO_AR, '$1').match(/[\p{L}\p{N}]+/gu) ?? []).filter(w => !STOP_AR.has(w)) // يا / لو سمحت = vocativo e "bitte"
    : fold(t).split(/\s+/).filter(w => w.length > 1 && !STOP.has(w))

/** (#500) Árabe: a produção confere também sem يا / لو سمحت ("بتاع سيد لو سمحت" = "بتاع سيد"), antes do casamento
 * aproximado, cujo prefixo de 4 letras confunde بتاع (de alguém) com بتاعي (meu). */
function mesmaProducaoAr(producao: string, text: string): boolean {
  if (!/\p{Script=Arabic}/u.test(text)) return false
  const a = toks(producao).join(' '), b = toks(text).join(' ')
  return a.length > 0 && a === b
}

export function matchChoice(text: string, choices: Choice[], lang?: string): Choice | null {
  const said = new Set(toks(text, lang))
  if (!said.size) return null
  let best: Choice | null = null, score = 0
  for (const c of choices) {
    const ct = toks(c.de, lang)
    if (!ct.length) continue
    const hit = ct.filter(w => said.has(w) || [...said].some(x => x.length > 3 && (x.startsWith(w.slice(0, 4)) || w.startsWith(x.slice(0, 4))))).length
    const sc = hit / Math.max(ct.length, Math.min(said.size, 4))
    if (sc > score) { score = sc; best = c }
  }
  return score >= 0.34 ? best : null
}

/** "Noch einmal, bitte" / "Langsamer, bitte": o jogador diz a frase; a UI repete o áudio. */
export function askHelp(g: Game, kind: 'repeat' | 'slow') {
  const s = g.state
  s.stats.helpers++
  const assist: Assist = kind === 'repeat' ? 'repetir' : 'devagar'
  recordAssist(g, assist)
  if (kind === 'slow' && s.level !== 'B1') recordAssist(g, 'glosa')
  noteSaid(s.lex, g.city.lexicon, g.city.helpers[kind], s.t)
  recordWordsFromText(g, g.city.helpers[kind], false, true, activeChallenge(g))
  noteHeard(s.lex, g.city.lexicon, s.shown, s.t)
  recordWordsFromLines(g, s.shown, 'dialogo', s.node ?? 'repetição')
  logOnce(s, kind === 'slow' ? 'Pediu para falarem mais devagar.' : 'Pediu para repetirem.')
}

function boatAt(g: Game, path: Vec[], s: number, id: number, owner: Boat['owner'], moving: boolean, decoy: boolean): Boat {
  const p = pointAt(path, s)
  return { id, s, pos: { x: p.x, z: p.z }, dir: { x: p.dx, z: p.dz }, moving, decoy, owner }
}

function startEscape(g: Game) {
  const s = g.state, t = tune(g)
  s.boat = 'fugindo'
  flag(s, 'barco_iniciado')
  s.memoryRevision++
  const [d1, d2] = g.map.anchors.decoys
  s.boats = [boatAt(g, g.path, t.headStart, 0, 'lena', true, false), boatAt(g, g.path, d1, 1, 'jonas', false, true), boatAt(g, g.path, d2, 2, 'mia', false, true)]
  bark(g, 'grito', s.lena, 4)
  if (t.marker) recordAssist(g, 'seta', challengeForEvent(g, 'barco_pego')?.id)
  if (t.gloss === 'sempre') recordAssist(g, 'glosa', challengeForEvent(g, 'barco_pego')?.id)
  if (t.marker) logOnce(s, 'A Lena apontou o barco: gesto, movimento e duas palavras bastaram.')
  if (t.boatVisible !== Infinity) logOnce(s, 'O barco sumiu de vista: só a direção dita pela Lena levava até ele.')
  else if (!t.marker) logOnce(s, 'Sem seta: o barco certo só se reconhecia pela descrição (vermelho, vela branca).')
}

function startRace(g: Game) {
  const s = g.state
  const mine = boatAt(g, g.racePath, 0, 3, 'eu', true, false)
  const hers = boatAt(g, g.racePath, 0.6, 4, 'lena', true, false)
  s.race = { mine, hers, herWait: 0, stuck: false, cleared: [], herCleared: [], start: s.t }
  s.boats = [mine, hers]
  s.phase = 'regata'
  s.lena = { x: hers.pos.x, z: hers.pos.z - 1.2 }
  s.player = moveToward(g.map, s.player, { x: mine.pos.x, z: mine.pos.z - 1.6 }, 50)
  if (s.level === 'B1') logOnce(s, 'Na corrida, só a fala da Lena explicava que era preciso empurrar o barco preso nas folhas.')
}

export function catchable(g: Game): Boat | null {
  const s = g.state
  if (s.interior) return null
  if (s.phase === 'regata') return s.race?.stuck && dist(s.player, s.race.mine.pos) <= CATCH_RADIUS ? s.race.mine : null
  if (s.phase !== 'explorar' || s.boat !== 'fugindo' || s.carrying) return null
  let best: Boat | null = null
  for (const b of s.boats) {
    if (b.checked) continue
    const d = dist(s.player, b.pos)
    if (d <= CATCH_RADIUS && (!best || d < dist(s.player, best.pos))) best = b
  }
  return best
}

export function boatVisible(g: Game, b: Boat) {
  return g.state.phase === 'regata' || dist(g.state.player, b.pos) <= tune(g).boatVisible
}

/** Ação do botão: pegar um barco (resgate) ou empurrar o seu (corrida). */
export function grab(g: Game) {
  const s = g.state, b = catchable(g)
  if (!b) return false
  if (s.phase === 'regata' && s.race) {
    s.race.stuck = false
    s.race.cleared.push(s.race.mine.s)
    s.race.mine.moving = true
    return true
  }
  const ch = challengeForEvent(g, 'barco_pego')
  const boatAssists: Assist[] = ch ? [...(s.challengeAssists[ch.id] ?? [])] : []
  if (tune(g).marker) addAssist(boatAssists, 'seta')
  if (tune(g).gloss === 'sempre') addAssist(boatAssists, 'glosa')
  // Ao prender na grade, o HUD informa em português exatamente onde buscar.
  if (!b.moving) addAssist(boatAssists, 'escolha-guiada')
  const finalBoatAssists: Assist[] = boatAssists.length ? boatAssists : ['nenhuma']
  if (b.decoy) {
    b.checked = true
    s.stats.mistakes++
    s.stats.wrongBoat++
    bark(g, 'barco_errado', s.lena, 6)
    if (ch) {
      recordEvidence(g, {
        challengeId: ch.id,
        lang: g.city.lang,
        skill: 'leitura',
        ok: false,
        firstTry: s.stats.wrongBoat === 1 && !s.stats.wrongBranch,
        assists: finalBoatAssists,
        t: clock(s),
        modalidade: ch.modalidade,
      }, { alvo: ch.id })
    }
    logOnce(s, 'Pegou o barco errado; a reação da Lena ajudou a entender qual era.')
    return false
  }
  flag(s, b.moving ? 'pego' : 'preso')
  stat(g, 'folego', 3)
  // O resgate pode precisar ser refeito após fechar antes de devolver, mas o prêmio não.
  if (!s.flags.includes('resgate_recompensado')) {
    award(g, g.city.eventRewards?.barco_pego)
    flag(s, 'resgate_recompensado')
  }
  if (ch) {
    const firstTry = s.stats.wrongBoat === 0 && !s.stats.wrongBranch
    const hasCue = s.boatCue && s.flags.includes('ajudando')
    recordEvidence(g, {
      challengeId: ch.id, lang: g.city.lang, skill: 'leitura', ok: true, firstTry,
      assists: finalBoatAssists, t: clock(s), modalidade: ch.modalidade,
      apenasConclusao: !hasCue && !boatAssists.length,
      detalhe: hasCue
        ? 'Identificou o barco após a pista escrita (não mede escuta).'
        : 'Resgatou o barco sem pista linguística de identificação confirmada.',
    }, { alvo: ch.id })
    delete s.challengeAssists[ch.id]
  }
  s.stats.raceTime = s.t
  s.boats = s.boats.filter(x => !x.decoy && x !== b)
  s.carrying = true
  s.closedNear = null
  s.target = null
  s.route = []
  s.boat = 'pego'
  s.memoryRevision++
  return true
}

export function setTarget(g: Game, p: Vec | null) {
  const s = g.state
  if (s.phase !== 'explorar' && s.phase !== 'regata') return
  const interior = activeInterior(g)
  if (interior && p) {
    walkTo(g, interiorNavigationTarget(interior, p))
    return
  }
  s.target = p
  s.route = []
}

function activeCollisionMap(g: Game): MapData {
  const interior = activeInterior(g)
  return interior ? interiorMapData(interior) : g.map
}

/** Define o NPC em foco (a partir do quadro de escolhas); opcionalmente inicia caminhada até ele. */
export function setNpcFocus(g: Game, npcId: string | null, walk = true) {
  const s = g.state
  if (
    npcId &&
    !(g.city.lostItem && npcId === 'lena') &&
    !g.city.npcs.some(n => n.id === npcId) &&
    !g.city.spots?.some(sp => sp.id === npcId)
  ) return
  if (s.phase === 'dialogo' && s.freeExplore && walk) leaveConversation(g)
  if (npcId && s.guideHighlight && s.guideHighlight.targetId !== npcId) s.guideHighlight = null
  s.activeNpcFocus = npcId
  if (s.phase !== 'explorar') return
  if (!npcId) return setTarget(g, null)
  if (walk) {
    if (s.closedNear === npcId) s.closedNear = null
    walkTo(g, objectivePos(g) ?? npcPos(g, npcId))
  }
}

/** Caminhada até um destino indicado por um painel, contornando obstáculos. */
export function walkTo(g: Game, target: Vec, avoid?: (p: Vec) => boolean) {
  if (g.state.phase !== 'explorar') return
  const route = walkingRoute(activeCollisionMap(g), g.state.player, target, avoid)
  g.state.target = route.shift() ?? null
  g.state.route = route
}

/** Resolve referências do diário/FAQ contra NPCs e locais reais da cidade. */
export function navigateToReference(g: Game, target: { npcId?: string; place?: string; city?: string }): boolean {
  const s = g.state
  if (s.phase !== 'explorar' && s.phase !== 'dialogo') return false
  const otherCity = target.city && target.city !== g.city.id
  if (!otherCity && target.npcId && ((g.city.lostItem && target.npcId === 'lena') || g.city.npcs.some(n => n.id === target.npcId))) {
    setNpcFocus(g, target.npcId, true)
    return true
  }
  const point = otherCity ? g.map.stations?.[0]?.at : placePos(g, target.place ?? '')
  if (!point) return false
  leaveConversation(g)
  setNpcFocus(g, null)
  walkTo(g, point)
  const label = otherCity ? (g.map.stations?.[0]?.label ?? target.place ?? '') : (target.place ?? '')
  s.guideHighlight = {
    highlight: { kind: 'mapa', label, ...(target.place ? { place: target.place } : {}), ...(target.city ? { city: target.city } : {}) },
    at: { ...point }, label, city: g.city.id, since: s.t,
  }
  return true
}

const normPlace = (v: string) => v.toLowerCase().replace(/^[↓↑←→~\s]+|[↓↑←→~\s]+$/g, '').trim()

/** Posição real de um lugar nomeado: estação, placa do mapa, prédio nomeado ou a praça da cidade. */
function placePos(g: Game, raw: string): Vec | undefined {
  const place = normPlace(raw)
  if (!place) return undefined
  const station = g.map.stations?.find(st => normPlace(st.label) === place || st.id === raw)
  const label = g.map.labels.find(l => normPlace(l.text) === place || l.text.split('·').some(part => normPlace(part) === place))
  const box = g.map.boxes.find(b => b.name && normPlace(b.name) === place)
  const square = normPlace(g.city.name).split('·').some(x => x.trim() === place)
  const at = station?.at ?? label?.at ?? (box ? { x: box.x, z: box.z } : undefined) ?? (square ? g.map.anchors.start : undefined)
  return at ? { ...at } : undefined
}

const npcExists = (g: Game, id: string) =>
  (g.city.lostItem && id === 'lena') || g.city.npcs.some(n => n.id === id) || Boolean(g.city.spots?.some(sp => sp.id === id))

/** Morador ou ponto onde um desafio pedagógico acontece (pelo `contexto.npc` ou pelo nó da cena). */
function challengeTargetId(g: Game, challengeId: string): string | undefined {
  const ch = g.city.challenges?.find(c => c.id === challengeId)
  if (!ch) return undefined
  if (ch.contexto.npc && npcExists(g, ch.contexto.npc)) return ch.contexto.npc
  const nodes = new Set([ch.contexto.no, ...(ch.contexto.nos ?? [])])
  return g.city.npcs.find(n => (n.node && nodes.has(n.node)) || n.capitulos?.some(c => nodes.has(c.node)))?.id
    ?? g.city.spots?.find(sp => sp.entries.some(e => nodes.has(e.node)))?.id
}

/**
 * Coordenadas reais do que o Guia quer destacar nesta cidade (null = sem lugar no mundo: HUD, outra cidade sem
 * estação, id inexistente). Mapa: morador, lugar (placa, prédio, estação, praça) ou a estação quando o destino é
 * outra cidade. Quest: morador do desafio. Objeto: spot, portal de interior, estação, barquinho, encomenda, descoberta.
 */
export function resolveHighlightPosition(g: Game, highlight: GuideHighlight, extra: HighlightCatalog = {}): Vec | null {
  const s = g.state
  const npcAt = (id?: string) => (id && npcExists(g, id) ? { ...npcPos(g, id) } : null)
  switch (highlight.kind) {
    case 'mapa': {
      if (highlight.city && highlight.city !== g.city.id) return g.map.stations?.[0] ? { ...g.map.stations[0].at } : null
      return npcAt(highlight.npcId) ?? (highlight.place ? placePos(g, highlight.place) ?? null : null)
    }
    case 'quest': {
      const id = highlight.npcId ?? (highlight.challengeId ? challengeTargetId(g, highlight.challengeId) : undefined)
      return npcAt(id)
    }
    case 'objeto': {
      const id = highlight.objectId
      const fallback = () => (highlight.place ? placePos(g, highlight.place) ?? null : null)
      switch (highlight.objectKind) {
        case 'spot': {
          const sp = g.city.spots?.find(x => x.id === id)
          return sp ? { ...sp.at } : fallback()
        }
        case 'interior': {
          const it = g.map.interiors?.find(x => x.id === id)
          return it ? { ...it.portal.at } : fallback()
        }
        case 'station': {
          // 'station' é a estação genérica do FAQ global: a da cidade atual (toda cidade tem uma).
          const st = id === 'station' ? g.map.stations?.[0] : g.map.stations?.find(x => x.id === id || normPlace(x.label) === normPlace(id))
          return st ? { ...st.at } : fallback()
        }
        case 'lostItem': {
          if (!g.city.lostItem) return fallback()
          const boat = s.boats.find(b => !b.decoy)
          return { ...(boat && s.boat === 'fugindo' ? boat.pos : s.lena) }
        }
        case 'order': {
          const order = extra.orders?.find(o => o.id === id)
          if (!order) return fallback()
          const stage = s.orders[id]?.stage ?? 'nao-iniciada'
          const pts = stage === 'nao-iniciada' ? [order.cluePoint, order.counterPoint, order.returnPoint]
            : stage === 'pista-lida' ? [order.counterPoint, order.cluePoint, order.returnPoint]
              : [order.returnPoint, order.counterPoint, order.cluePoint]
          const pt = pts.find(p => p.cityId === g.city.id)
          return pt ? { ...pt.at } : fallback()
        }
        case 'discovery': {
          const d = extra.discoveries?.find(x => x.id === id)
          // Só a origem: destacar o destino certo entregaria a resposta da descoberta.
          return d && d.sourcePoint.cityId === g.city.id ? { ...d.sourcePoint.at } : fallback()
        }
      }
      return null
    }
    case 'ui':
      return null
  }
}

/**
 * Liga o destaque do Guia no núcleo: resolve a posição, grava `state.guideHighlight` (que a seta, a dica e o
 * mapa leem) e, se pedido, caminha até lá. Devolve null quando um destaque do mundo não existe nesta cidade.
 */
export function applyGuideHighlight(
  g: Game,
  highlight: GuideHighlight,
  opts: { walk?: boolean } & HighlightCatalog = {},
): GuideHighlightState | null {
  const s = g.state
  const at = resolveHighlightPosition(g, highlight, opts)
  if (highlight.kind !== 'ui' && !at) return null
  const targetId = highlight.kind === 'mapa' || highlight.kind === 'quest'
    ? highlight.npcId ?? (highlight.kind === 'quest' && highlight.challengeId ? challengeTargetId(g, highlight.challengeId) : undefined)
    : highlight.kind === 'objeto' && highlight.objectKind === 'spot' ? highlight.objectId : undefined
  const state: GuideHighlightState = {
    highlight: { ...highlight }, at, label: highlight.label, city: g.city.id, since: s.t,
    ...(targetId ? { targetId } : {}),
  }
  // Foco de outro morador perderia a seta para o destaque: o destaque é a escolha mais recente do jogador.
  if (s.activeNpcFocus && s.activeNpcFocus !== targetId && at) s.activeNpcFocus = null
  s.guideHighlight = state
  if (opts.walk && at && s.phase === 'explorar') walkTo(g, at)
  return state
}

/** Desliga o destaque do Guia. */
export function clearGuideHighlight(g: Game): void {
  g.state.guideHighlight = null
}

/** Cumpre o destaque: chegou perto, abriu conversa com o alvo ou o aviso de HUD já ficou tempo suficiente. */
function stepGuideHighlight(g: Game) {
  const s = g.state, h = s.guideHighlight
  if (!h) return
  if (h.city !== g.city.id) { s.guideHighlight = null; return }
  if (h.at && !s.interior && dist(s.player, h.at) <= HIGHLIGHT_ARRIVE_RADIUS) { s.guideHighlight = null; return }
  if (h.targetId && s.phase === 'dialogo' && s.talking === h.targetId) { s.guideHighlight = null; return }
  if (!h.at && s.t - h.since >= HIGHLIGHT_UI_TTL) s.guideHighlight = null
}

/** Alias conveniente para focar e caminhar até um NPC, retornando sua posição. */
export function focusNpc(g: Game, npcId: string | null): Vec | null {
  setNpcFocus(g, npcId, true)
  return npcId ? npcPos(g, npcId) : null
}

/**
 * Pergunta livre fora de missão para qualquer NPC usando a base canônica compartilhada com o Guia (#7).
 * Nunca inventa fatos; grava pista ou encaminhamento no Diário e atualiza memória do NPC.
 */
export function askNpcOutOfQuest(
  g: Game,
  npcId: string,
  query: string,
  base: KnowledgeBase = CANONICAL_KNOWLEDGE,
): NpcAnswer {
  const s = g.state
  const now = clock(s)
  const ans = askNpc(base, g.city.id, npcId, query, s.level, s.flags)
  if (s.phase === 'dialogo' && s.node) recordAssist(g, 'painel')
  if (ans.clue) {
    s.diary = addDiaryEntry(s.diary, ans.clue, now)
    if (ans.clue.id.startsWith('pista:')) flag(s, ans.clue.id)
    expandClueAliases(g.city, s.flags)
  }
  if (ans.diaryEntry) {
    s.diary = addDiaryEntry(s.diary, ans.diaryEntry, now)
  }
  const mem = s.npcMemory[npcId] ??= emptyNpcMemory()
  mem.interactions++
  if (ans.clue && !mem.clues.includes(ans.clue.id)) mem.clues.push(ans.clue.id)
  s.lastNpcAsk = ans
  s.memoryRevision++
  return ans
}

/**
 * Executa uma ação real de profissão/habilidade no diálogo com um NPC (#4).
 * Aplica efeitos concretos (preço justo, desconto no preço/memória, item com procedência, pista no Diário).
 */
export function triggerProfessionAction(g: Game, actionId: string, npcId: string): ProfessionActionResult {
  const s = g.state
  const now = clock(s)
  const res = executeProfessionAction(actionId, {
    hero: s.hero,
    npcId,
    cityId: g.city.id,
    flags: s.flags,
    npcMemory: s.npcMemory,
    rpg: g.rpg,
  })
  if (res.events.length) push(g, res.events)
  if (res.ok) {
    if (res.verifiedClue) {
      recordClue(g, res.verifiedClue.clue, npcId, res.verifiedClue.finding)
      expandClueAliases(g.city, s.flags)
    }
    if (res.appraisal) {
      s.diary = addDiaryEntry(s.diary, {
        id: `prof:${actionId}`,
        city: g.city.id,
        kind: 'fato',
        title: `Avaliação de preço justo (${fmtMoney(res.appraisal.fairPrice)})`,
        detail: res.appraisal.verdict,
        npcId,
      }, now)
    }
  }
  s.lastProfessionResult = res
  s.memoryRevision++
  return res
}

/** Posição (e faixa de movimento inicial) do personagem de `lostItem`, para rotas guiadas não abrirem diálogo no caminho. */
export function lostItemPersonZone(g: Game): { pos: Vec; band?: [Vec, Vec] } | null {
  if (!g.city.lostItem) return null
  const a = g.map.anchors.lena
  return g.state.boat === 'antes'
    ? { pos: g.state.lena, band: [{ x: a.x - 4, z: a.z }, { x: a.x + 4, z: a.z }] }
    : { pos: g.state.lena }
}

// A perseguição e a regata mantêm o ritmo necessário para alcançar os barcos em todos os níveis.
function travelSpeed(g: Game) {
  const s = g.state
  if (s.interior) return PLAYER_SPEED
  const base = s.phase === 'regata' || s.boat === 'fugindo' ? RUN_SPEED : PLAYER_SPEED
  return Math.max(base, PLAYER_SPEED * (s.ritmo ?? 1))
}

export function nudge(g: Game, dir: Vec, dt: number) {
  const s = g.state
  if (s.phase !== 'explorar' && s.phase !== 'regata') return
  const L = Math.hypot(dir.x, dir.z)
  if (!L) return
  s.target = null
  s.route = []
  s.activeNpcFocus = null
  s.player = moveToward(activeCollisionMap(g), s.player, { x: s.player.x + dir.x / L * 10, z: s.player.z + dir.z / L * 10 }, travelSpeed(g) * dt)
}

export function useGloss(g: Game, challengeId = activeChallenge(g)?.id, apoio = true) {
  g.state.stats.glossUsed++
  if (apoio) recordAssist(g, 'glosa', challengeId)
  g.state.memoryRevision++
}

function stepBoat(path: Vec[], b: Boat, ds: number) {
  const L = pathLength(path)
  b.s = Math.min(L, b.s + ds)
  const p = pointAt(path, b.s)
  b.pos = { x: p.x, z: p.z }
  b.dir = { x: p.dx, z: p.dz }
  return b.s >= L
}

export function step(g: Game, dt: number) {
  const s = g.state, m = g.map, t = tune(g)
  const interior = activeInterior(g)
  const navMap = interior ? interiorMapData(interior) : m
  s.t += dt
  // relógio do trabalho (interior): não corre no diálogo de cena nem na conversa livre (sem salto ao retomar)
  if (s.phase !== 'dialogo' && !s.conversaCom) s.hugWork += dt
  // Quem conversa (diálogo de cena ou conversa livre) para com o jogador: só o relógio da rotina dele
  // fica parado (retoma do mesmo ponto).
  const pausado = interlocutor(s)
  if (pausado) { const p = s.npcPausa ??= {}; p[pausado] = (p[pausado] ?? 0) + dt }
  if (s.bubble && s.t > s.bubble.until) s.bubble = null
  if (s.target && !s.pilotando && s.phase !== 'dialogo' && s.phase !== 'fim') {
    s.player = moveToward(navMap, s.player, s.target, travelSpeed(g) * dt)
    if (dist(s.player, s.target) < 0.15) s.target = s.route.shift() ?? null
  }
  stepGuideHighlight(g)
  if (interior) {
    // Espaço interno isolado da rua: sem Bächle, Lena, NPCs da rua, estações nem regata.
    s.atStation = null
    if (s.interiorClosedNear && dist(s.player, npcPos(g, s.interiorClosedNear)) > TALK_RADIUS + 1.0) {
      s.interiorClosedNear = null
    }
    void t
    return
  }
  if (s.closedNear && dist(s.player, npcPos(g, s.closedNear)) > TALK_RADIUS + 1.5) s.closedNear = null
  if ((g.city.barks[s.level].lenda || g.city.eventRewards?.lenda) && !s.flags.includes('lenda') && s.phase === 'explorar' &&
      [m.water, m.branchOk, m.branchWrong].some(p => distToPath(s.player, p) < 0.45)) {
    flag(s, 'lenda')
    bark(g, 'lenda', s.player, 6)
    const reward = g.city.eventRewards?.lenda
    if (reward) award(g, { ...reward, provenance: { city: g.city.id, story: 'Descoberta cultural ao explorar a cidade' } })
  }

  if (s.phase === 'explorar') exploreStep(g, dt)
  if (s.phase === 'regata') raceStep(g, dt)
}

function wantsToTalk(s: State, at: Vec, npcId: string): boolean {
  if (dist(s.player, at) >= TALK_RADIUS) return false
  if (s.activeNpcFocus) return s.activeNpcFocus === npcId
  if (s.carrying || (s.boat === 'fugindo' && s.flags.includes('ajudando'))) return false
  const destination = s.route.at(-1) ?? s.target
  return !destination || dist(destination, at) < TALK_RADIUS
}

/** Morador com conhecimento continua conversável após a missão, incluindo o passante. */
export function npcHasKnowledge(g: Game, id: string): boolean {
  return CANONICAL_KNOWLEDGE.npcs[id]?.city === g.city.id
}

function openKnowledgeConversation(g: Game, npcId: string) {
  const s = g.state
  s.talking = npcId
  s.node = null
  s.shown = []
  s.nodeAssists = []
  s.lastNpcAsk = null
  s.lastProfessionResult = null
  s.target = null
  s.route = []
  s.phase = 'dialogo'
}

// Estado só de sessão das falas soltas (não vai para o save): próxima hora liberada e quantas já tocaram.
const ambient = new WeakMap<Game, { next: number; count: number }>()

/** Ouve-se de passagem uma fala de `aoPassar` de quem está perto (sem abrir diálogo). true = falou. */
export function ambientStep(g: Game): boolean {
  const s = g.state
  const lines = g.city.aoPassar
  if (!lines?.length || s.bubble || s.phase !== 'explorar') return false
  const a = ambient.get(g) ?? { next: 0, count: 0 }
  ambient.set(g, a)
  if (s.t < a.next) return false
  const perto = lines.filter(l => has(s, l.if) && dist(s.player, npcPos(g, l.npc)) < AMBIENT_RADIUS && dist(s.player, npcPos(g, l.npc)) >= TALK_RADIUS)
  if (!perto.length) return false
  const line = perto[a.count % perto.length]
  a.count++
  a.next = s.t + AMBIENT_GAP
  s.bubble = { line, until: s.t + 5, at: { ...npcPos(g, line.npc) } }
  noteHeard(s.lex, g.city.lexicon, [line], s.t)
  recordWordsFromLines(g, [line], 'dialogo', `aoPassar ${line.npc}`)
  return true
}

// Perseguição suave (só sessão): indo ao encontro de um morador que anda, a rota acompanha a posição viva dele.
const perseguicao = new WeakMap<Game, { id: string | null; destino: Vec | null; ate: number }>()
const PERSEGUIR_A_CADA = 0.8

/** Morador em movimento que o jogador está indo encontrar (foco ou destino tocado nele), ou null. */
export function npcPerseguido(g: Game): string | null {
  return perseguicao.get(g)?.id ?? null
}

function perseguirStep(g: Game) {
  const s = g.state
  if (s.pilotando) return
  const destino = s.route.at(-1) ?? s.target
  const p = perseguicao.get(g) ?? { id: null, destino: null, ate: 0 }
  perseguicao.set(g, p)
  const anda = (id: string) => Boolean(npcRotina(g, id))
  if (destino && destino !== p.destino) {
    // Destino novo: vale perseguir se é o morador em foco ou se o toque caiu em cima de quem anda.
    const foco = s.activeNpcFocus && anda(s.activeNpcFocus) && dist(destino, npcPos(g, s.activeNpcFocus)) < TALK_RADIUS ? s.activeNpcFocus : null
    // Sem foco, só quem anda de verdade (ronda) e só com o toque em cima dele (não um destino vizinho).
    p.id = foco ?? g.city.npcs.find(n => n.ronda && dist(destino, npcPos(g, n.id)) < 1.0)?.id ?? null
    p.destino = destino
  }
  if (!p.id) return
  // Já conversou, trocou de foco ou largou a rota (andando à mão): para de perseguir.
  if (s.closedNear === p.id || (s.activeNpcFocus && s.activeNpcFocus !== p.id) || (!destino && s.activeNpcFocus !== p.id)) { p.id = null; return }
  const alvo = npcPos(g, p.id)
  if (dist(s.player, alvo) < TALK_RADIUS * 0.8) return
  if (destino && dist(destino, alvo) < 1.5) return
  if (s.t < p.ate) return
  p.ate = s.t + PERSEGUIR_A_CADA
  walkTo(g, alvo)
  p.destino = s.route.at(-1) ?? s.target
}

function exploreStep(g: Game, dt: number) {
  const s = g.state, m = g.map
  const near = (p: Vec) => dist(s.player, p) < TALK_RADIUS
  s.atStation = (m.stations ?? []).find(st => near(st.at))?.id ?? null
  ambientStep(g)
  perseguirStep(g)
  s.convite = null
  if (g.city.lostItem && lostItemStep(g, dt)) return
  // Moradores genéricos (storylets declarativos ou `node`/`done` legados): chegar perto oferece a
  // conversa (convite); quem só passa a caminho de outro lugar não é parado.
  // Quem está mais perto do jogador tem a vez (com rondas, dois moradores podem cruzar o mesmo ponto).
  const pertos = g.city.npcs
    .map(n => ({ n, d: dist(s.player, npcPos(g, n.id)) }))
    .filter(x => x.d < TALK_RADIUS)
    .sort((a, b) => a.d - b.d)
    .map(x => x.n)
  for (const n of pertos) {
    if (s.convite) break
    if (s.closedNear === n.id) continue
    if (s.activeNpcFocus && s.activeNpcFocus !== n.id) continue
    // Perseguindo ou devolvendo o barquinho da Lena: ninguém mais interrompe (só quem o jogador escolheu).
    if (s.activeNpcFocus !== n.id && (s.carrying || (s.boat === 'fugindo' && s.flags.includes('ajudando')))) continue
    const nodeId = resolveNpcNode(s, g.city, n.id)
    if (nodeId) {
      // Quem também mora num interior (ex.: Frau Hug na padaria) vive os capítulos seguintes lá dentro.
      if (n.capitulos?.length && nodeId !== n.node && g.map.interiors?.some(i => i.npcs.some(x => x.id === n.id))) continue
      if (conversar(g, nodeId, n.id)) return
      // quem só passou perto (ronda) não tira a vez de quem o jogador ia encontrar
      continue
    }
    // Conversa sem missão (base de conhecimento) só quando o jogador escolheu ir até o morador.
    if (s.freeExplore && s.activeNpcFocus === n.id && npcHasKnowledge(g, n.id)) {
      openKnowledgeConversation(g, n.id)
      return
    }
  }
  // Pontos de exploração interativos: abre o primeiro nó elegível segundo as flags.
  for (const sp of g.city.spots ?? []) {
    if (s.convite) break
    if (s.closedNear === sp.id || !near(sp.at)) continue
    const entry = sp.entries.find(e => has(s, e.if))
    if (!entry) continue
    if (conversar(g, entry.node, sp.id)) return
    break
  }
  if (g.city.lostItem) {
    reunionStep(g, dt)
    if (s.phase === 'explorar' && s.activeNpcFocus === 'lena' && !s.target &&
        !(s.boat === 'fugindo' && s.flags.includes('ajudando')) && !near(s.lena)) walkTo(g, s.lena)
  }
}

/** Encontro "perder algo → pedir ajuda → esclarecer → devolver" (barquinho de Freiburg). true = abriu diálogo. */
function lostItemStep(g: Game, dt: number): boolean {
  const s = g.state, m = g.map, t = tune(g)
  const near = (p: Vec) => dist(s.player, p) < TALK_RADIUS

  // Lena brinca correndo ao lado do Bächle até o barco escapar.
  if (s.boat === 'antes') {
    s.lena = { x: m.anchors.lena.x + Math.sin(s.t * 0.7) * 4, z: m.anchors.lena.z }
    if (s.flags.includes('amiga') && !s.flags.includes('saudou') && dist(s.player, s.lena) < 16) { flag(s, 'saudou'); bark(g, 'voltou', s.lena, 4) }
    const destination = s.route.at(-1) ?? s.target
    const focusingOther = Boolean(s.activeNpcFocus && s.activeNpcFocus !== 'lena')
    const walkingToOtherNpc = Boolean(destination && g.city.npcs.some(n => dist(destination, npcPos(g, n.id)) <= TALK_RADIUS))
    const nearLena = dist(s.player, s.lena) < ESCAPE_RADIUS
    const explicit = s.activeNpcFocus === 'lena' || (!destination && near(s.lena))
    if (!focusingOther && !walkingToOtherNpc && (s.freeExplore ? explicit && nearLena : nearLena || s.flags.includes('padaria'))) startEscape(g)
  }

  if (s.boat === 'fugindo') {
    for (const b of s.boats) {
      if (!b.moving) continue
      if (stepBoat(g.path, b, t.boatSpeed * dt)) { b.moving = false; recordAssist(g, 'escolha-guiada', challengeForEvent(g, 'barco_pego')?.id); bark(g, 'barco_preso', b.pos, 5) }
    }
    const wrongEnd = m.branchWrong[m.branchWrong.length - 1]
    if ((!s.freeExplore || s.activeNpcFocus === 'lena') && !s.stats.wrongBranch && dist(s.player, wrongEnd) < 7) {
      s.stats.wrongBranch = true
      s.stats.mistakes++
      bark(g, 'braco_errado', s.player, 7)
      const ch = challengeForEvent(g, 'barco_pego')
      if (ch) {
        const assists: Assist[] = [...(s.challengeAssists[ch.id] ?? [])]
        if (tune(g).marker) addAssist(assists, 'seta')
        if (tune(g).gloss === 'sempre') addAssist(assists, 'glosa')
        recordEvidence(g, {
          challengeId: ch.id,
          lang: g.city.lang,
          skill: 'leitura',
          ok: false,
          firstTry: false,
          assists: assists.length ? assists : ['nenhuma'],
          t: clock(s),
          modalidade: ch.modalidade,
        }, { alvo: ch.id })
      }
    }
    const talkable = !s.flags.includes('ajudando') || s.flags.includes('ignorou')
    if (near(s.lena) && s.closedNear !== 'lena' && talkable && !s.flags.includes('falou_lena')) { if (conversar(g, 'lena_oi', 'lena', ['falou_lena'])) return true }
    else if (near(s.lena) && s.closedNear !== 'lena' && s.flags.includes('ignorou') && !s.flags.includes('reabriu')) { if (conversar(g, 'lena_oi', 'lena', ['reabriu'])) return true }
    // Mundo não linear (#21/#18): quem escolheu "Ir até Lena" no quadro reabre a conversa enquanto não ajuda.
    else if (s.activeNpcFocus === 'lena' && near(s.lena) && s.closedNear !== 'lena' && !s.flags.includes('ajudando')) { openNode(g, 'lena_oi', [], 'lena'); return true }
  }

  if (s.boat === 'pego' && s.carrying && near(s.lena) && (!s.activeNpcFocus || s.activeNpcFocus === 'lena') && s.closedNear !== 'lena') {
    openNode(g, 'lena_volta', [], 'lena')
    return true
  }

  // Depois de devolvido, Lena vai para a padaria da avó.
  if (s.boat === 'devolvido' && !s.flags.includes('reencontro')) s.lena = moveToward(m, s.lena, m.anchors.lenaWait, 3 * dt)
  return false
}

function reunionStep(g: Game, dt: number) {
  const s = g.state, m = g.map
  const near = (p: Vec) => dist(s.player, p) < TALK_RADIUS
  if (!isRaceDone(s)) {
    // Reencontro: os dois feitos, e o jogador longe da Fischbrunnen → Lena volta lá com dois barcos.
    if (s.boat === 'devolvido' && s.flags.includes('padaria') && !s.flags.includes('reencontro') && dist(s.player, m.anchors.lena) > REUNION_AWAY) {
      flag(s, 'reencontro')
      bark(g, 'reencontro', m.anchors.lena, 5)
    }
    if (s.flags.includes('reencontro')) {
      s.lena = moveToward(m, s.lena, m.anchors.lena, 3.2 * dt)
      if (near(s.lena) && dist(s.lena, m.anchors.lena) < 1 && !s.flags.includes('rennen_aberto') && !s.convite &&
        (!s.activeNpcFocus || s.activeNpcFocus === 'lena')) {
        if (conversar(g, 'lena_rennen', 'lena', ['rennen_aberto'])) return
      }
    }
  }
  // Mundo não linear (#21): quem escolheu "Ir até Lena" no quadro conversa com ela fora de missão.
  if (s.freeExplore && s.activeNpcFocus === 'lena' && s.closedNear !== 'lena' && near(s.lena) && s.boat === 'devolvido' && s.phase === 'explorar') {
    openKnowledgeConversation(g, 'lena')
  }
}

function raceStep(g: Game, dt: number) {
  const s = g.state, r = s.race!, t = tune(g), clumps = g.map.anchors.clumps
  const speed = 1.7
  if (r.mine.moving) {
    const hit = clumps.find(c => r.mine.s < c && r.mine.s + speed * dt >= c && !r.cleared.includes(c))
    if (hit !== undefined) { r.mine.s = hit; r.mine.moving = false; r.stuck = true; bark(g, 'folhas', s.lena, 3) }
    else stepBoat(g.racePath, r.mine, speed * dt)
  }
  if (r.herWait > 0) r.herWait -= dt
  else {
    const hit = clumps.find(c => r.hers.s < c && r.hers.s + speed * dt >= c && !r.herCleared.includes(c))
    if (hit !== undefined) { r.hers.s = hit; r.herCleared.push(hit); r.herWait = t.lenaWait }
    else stepBoat(g.racePath, r.hers, speed * dt)
  }
  s.lena = moveToward(g.map, s.lena, { x: r.hers.pos.x, z: r.hers.pos.z - 1.2 }, 5 * dt)
  const L = pathLength(g.racePath)
  if (r.mine.s >= L || r.hers.s >= L) {
    const won = r.mine.s >= L && r.hers.s < L
    flag(s, won ? 'venceu' : 'perdeu')
    stat(g, 'folego', 3)
    const reward = g.city.eventRewards?.[won ? 'regata_venceu' : 'regata_perdeu']
    award(g, reward)
    if (reward?.item === 'schiffle') {
      recordItemProvenance(s.hero, 'schiffle', {
        city: g.city.id,
        npc: 'lena',
        story: won ? 'Prêmio da corrida no Bächle com a Lena' : 'Lembrança da corrida no Bächle com a Lena',
        note: g.rpg.items.find(i => i.id === 'schiffle')?.utility ?? 'Barquinho artesanal feito pelo Opa Schreiner.',
      })
    }
    s.stats.raceTime = s.t - r.start
    s.boats = []
    s.race = null
    s.talking = 'lena'
    openNode(g, 'lena_ende')
  }
}

/** No roteiro do robô, revisitas de storylets já concluídos não substituem o próximo objetivo.
 * Um capítulo novo de morador, por outro lado, volta a ser um objetivo legítimo. */
const pendingNpcObjective = (g: Game, n: Game['city']['npcs'][number]) => {
  // Morador ainda não apareceu (ex.: Henri antes da carta, `if: 'pista:strassburg'`) não vira objetivo.
  if (n.if && !has(g.state, n.if)) return false
  const hasStories = Boolean(g.city.storylets?.some(st => st.npcId === n.id || n.storyletIds?.includes(st.id)))
  if (n.capitulos?.length || !hasStories) {
    const cap = capituloAtual(g.state, n)
    if (cap) {
      if (cap.node !== n.node && g.map.interiors?.some(i => i.npcs.some(x => x.id === n.id))) return false
      return Boolean(g.city.dialog[g.state.level][cap.node])
    }
  }
  if (n.done && g.state.flags.includes(n.done)) return false
  const st = resolveNpcStorylet(g.state, g.city, n.id)
  return Boolean(st && !st.conditions?.repeatable)
}

/**
 * Objetivo guiado das cidades sem `lostItem`: segue o enredo da main (capítulos → spots → estação).
 * Moradores só de storylets (#21, sem capítulos, ex.: Camille e Théo) ficam abertos pelo quadro e pelo foco,
 * mas não disputam a seta do começo (regra 1: escolha livre, nada empurrado).
 */
const guidedNpcObjective = (g: Game, n: Game['city']['npcs'][number]) => {
  if (n.opcional) return false
  const pureStorylet = !n.capitulos?.length && Boolean(g.city.storylets?.some(st => st.npcId === n.id || n.storyletIds?.includes(st.id)))
  return !pureStorylet && pendingNpcObjective(g, n)
}

const withNpcPos = (g: Game, n: { id: string } | undefined): Vec | undefined => (n ? npcPos(g, n.id) : undefined)

/** Onde está o que importa agora (seta de A1, câmera do robô, foco do quadro de escolhas). */
export function objectivePos(g: Game): Vec | null {
  const s = g.state, m = g.map
  const interior = activeInterior(g)
  if (interior) {
    const pendingNpc = interior.npcs.find(n =>
      n.interaction?.kind === 'dialog' && !(n.interaction.doneFlag && has(s, n.interaction.doneFlag)),
    )
    if (pendingNpc) return npcPos(g, pendingNpc.id)
    return { ...interior.exit.at }
  }
  if (s.phase === 'regata') return s.race?.stuck ? s.race.mine.pos : null
  if (s.activeNpcFocus) {
    if (s.activeNpcFocus === 'lena' && s.boat === 'fugindo' && s.flags.includes('ajudando')) {
      return s.boats.find(b => !b.decoy)?.pos ?? null
    }
    return npcPos(g, s.activeNpcFocus)
  }
  if (s.guideHighlight?.at) return { ...s.guideHighlight.at }
  if (s.freeExplore) return null
  if (!g.city.lostItem) {
    return withNpcPos(g, g.city.npcs.find(n => guidedNpcObjective(g, n)))
      ?? g.city.spots?.find(sp => !sp.opcional && !(sp.doneFlag && s.flags.includes(sp.doneFlag)) && sp.entries.some(e => has(s, e.if)))?.at
      ?? m.stations?.[0]?.at
      ?? null
  }
  if (s.boat === 'fugindo' && s.flags.includes('ajudando')) return s.boats.find(b => !b.decoy)?.pos ?? null
  if (s.boat === 'fugindo' || s.boat === 'pego' || s.boat === 'antes') return s.boat === 'antes' && s.flags.includes('padaria') ? null : s.lena
  if (!s.flags.includes('padaria')) return m.anchors.hug
  if (!isRaceDone(s) && s.flags.includes('reencontro')) return s.lena
  if (isRaceDone(s)) return m.stations?.[0]?.at ?? null
  return null
}

/** Dica de objetivo em português (UI). */
export function hint(g: Game): string {
  const s = g.state
  const interior = activeInterior(g)
  if (interior) {
    if (s.phase === 'fim') return 'Fim por hoje'
    const pendingNpc = interior.npcs.find(n =>
      n.interaction?.kind === 'dialog' && !(n.interaction.doneFlag && has(s, n.interaction.doneFlag)),
    )
    if (pendingNpc) return `Você está em ${interior.name}. Converse com ${pendingNpc.name} ou explore o local.`
    return `Você está em ${interior.name}. Explore o interior ou vá até a porta para sair.`
  }
  if (s.atStation) return 'Estação de trem: escolha o destino'
  if (s.phase === 'regata') return s.race?.stuck ? 'Seu barco (verde) prendeu nas folhas: corra e empurre!' : 'Corrida de barquinhos até o Kaufhaus!'
  if (s.phase === 'fim') return g.city.lostItem ? 'Fim da aventura de hoje' : 'Fim por hoje'
  if (s.activeNpcFocus) {
    if (s.activeNpcFocus === 'lena' && s.boat === 'fugindo' && s.flags.includes('ajudando')) {
      return s.level === 'A1' ? 'Pegue o barquinho vermelho da Lena' : 'Pegue o barquinho da Lena'
    }
    const npc = g.city.npcs.find(n => n.id === s.activeNpcFocus)
    const spot = !npc ? g.city.spots?.find(sp => sp.id === s.activeNpcFocus) : undefined
    if (spot) return `Indo explorar ${spot.label}`
    const who = npc?.who ?? s.activeNpcFocus
    const name = g.city.speakers[who] ?? s.activeNpcFocus
    const st = resolveNpcStorylet(s, g.city, s.activeNpcFocus)
    const detail = st?.title ?? npc?.summary
    return detail ? `Indo falar com ${name} · ${detail}` : `Indo falar com ${name}`
  }
  if (s.guideHighlight) return guideHighlightHint(s.guideHighlight)
  if (s.freeExplore) {
    if (s.boat === 'pego') return 'Você está com o barco da Lena. Devolva quando quiser, ou escolha outro morador.'
    if (s.boat === 'fugindo' && s.flags.includes('ajudando')) return 'O barco da Lena espera por você; retome pelo quadro quando quiser.'
    return 'Explore livremente: escolha um morador em Missões ou consulte o Guia.'
  }
  if (!g.city.lostItem) {
    const pendingNpc = g.city.npcs.some(n => guidedNpcObjective(g, n))
    if (pendingNpc) return objetivo(g) ?? g.city.intro
    const pendingSpot = g.city.spots?.find(sp => !sp.opcional && !(sp.doneFlag && s.flags.includes(sp.doneFlag)) && sp.entries.some(e => has(s, e.if)))
    if (pendingSpot) return `Explore: ${pendingSpot.label}`
    if (g.map.stations?.length) return 'Missões desta cidade concluídas! Passeie ou vá à estação de trem.'
    return g.city.intro
  }
  if (s.boat === 'antes') return s.flags.includes('padaria') ? objetivo(g) ?? 'Passeie pelo Bächle' : 'Explore a Münsterplatz: converse com moradores ou abra Missões.'
  if (s.boat === 'fugindo') {
    if (s.boats.find(b => !b.decoy && !b.moving)) return 'O barquinho parou na grade. Ainda dá para buscar.'
    if (s.flags.includes('ignorou')) return 'Continue o passeio, ou volte e ajude a Lena'
    if (s.flags.includes('ajudando')) return s.level === 'A1' ? 'Pegue o barquinho vermelho da Lena' : 'Pegue o barquinho da Lena'
    return 'Uma criança grita perto do Bächle'
  }
  if (s.boat === 'pego') return 'Leve o barquinho de volta para a Lena'
  if (!s.flags.includes('padaria')) return 'A padaria da Frau Hug fica no lado sul da praça — ou escolha outro morador em Missões.'
  if (!isRaceDone(s) && s.flags.includes('reencontro')) return 'A Lena voltou para a Fischbrunnen'
  if (isRaceDone(s)) return objetivo(g) ?? (g.map.stations?.length ? 'Missões desta cidade concluídas! Passeie, escolha outro morador ou vá à estação de trem.' : 'Passeie pela praça')
  return objetivo(g) ?? 'Explore a praça livremente ou escolha outro morador em Missões'
}

/** Dica do destaque do Guia, por tipo (mapa, quest, objeto do mundo ou elemento da HUD). */
export function guideHighlightHint(h: GuideHighlightState): string {
  switch (h.highlight.kind) {
    case 'mapa': return h.highlight.city && h.highlight.city !== h.city ? `Guia: vá à estação para ${h.label}` : `Guia: vá até ${h.label}`
    case 'quest': return `Guia: missão · ${h.label}`
    case 'objeto': return `Guia: procure ${h.label}`
    case 'ui': return `Guia: veja ${h.label}`
  }
}

/** Próximo passo do caderno de viagem (fios do enredo), ou null se não houver fio aberto. */
export function objetivo(g: Game): string | null {
  return g.city.fios ? proximoObjetivo(g.city.fios, c => has(g.state, c)) : null
}
