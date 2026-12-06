// Máquina da aventura (T-03, T-09). Estado puro + passo de simulação + ações do jogador.
// Sequência reaproveitável: perder algo → pedir ajuda → esclarecer → devolver → reencontrar.
import type { BarkKey, Choice, CityContent, DialogNode, Level, Line, Vec, Word } from './types.ts'
import { dist, distToPath, moveToward, pathLength, pointAt, type MapData } from './map.ts'
import { noteChoice, noteHeard, noteSaid, type Lex } from './lexicon.ts'
import { applyReward, gainStat, gainXp, normalizeHero, recordItemProvenance, type Hero, type Reward, type RpgCatalog, type RpgEvent, type StatId } from './rpg.ts'
import { clipId } from './clip.ts'
import {
  cloneVocabStore, emptyVocabStore, lexToVocab, lookup, normalizeVocabStore, vocabKey,
  review, saveWord, type VocabAudioRef, type VocabSource, type VocabStore,
} from './vocab.ts'
import {
  applyEvidenceByLang, emptyLangProfile, normalizeProfiles, scoreEvidence,
  type Assist, type ChallengeDef, type Evidence, type ProfileByLang,
} from './pedagogia.ts'
import { addDiaryEntry, cloneDiary, emptyDiary, normalizeDiary, type DiaryStore } from './diario.ts'
import {
  cloneWorldProgress, emptyCityProgress, emptyWorldProgress, normalizeWorldProgress,
  noteNpcInteraction, type NpcMemoryEntry, type WorldProgress,
} from './storylets.ts'
import { askNpc, type NpcAskResult } from './conhecimento.ts'
import { executeProfessionAction, type ProfessionActionResult } from './profissoes.ts'

export type Phase = 'explorar' | 'dialogo' | 'regata' | 'fim'
export type BoatEvent = 'antes' | 'fugindo' | 'pego' | 'devolvido'

export const PLAYER_SPEED = 4.5
export const TALK_RADIUS = 2.6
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
  lena: Vec
  hugWork: number
  boat: BoatEvent
  node: string | null
  shown: Line[]
  usedInfo: string[]
  nodeMistakes: number
  /** Enunciados exibidos neste turno, inclusive antes de esclarecimentos. */
  nodeText: string[]
  boats: Boat[]
  carrying: boolean
  race: Race | null
  flags: string[]
  /** Diálogo fechado perto deste NPC: não reabre até o jogador se afastar. */
  closedNear: string | null
  /** Com quem é o diálogo aberto. */
  talking: string | null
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
  /** Pista de identificação efetivamente apresentada, não só a conclusão do resgate. */
  boatCue: boolean
  /** Mudanças persistíveis, inclusive quando não há eventos de XP. */
  memoryRevision: number
  /** Palavras explicitamente salvas por desafio nesta sessão. */
  savedByChallenge: Record<string, string[]>
  /** Diário persistente de pistas, encaminhamentos, ações de profissão e motivos de viagem. */
  diary: DiaryStore
  /** Memória e progresso por NPC na cidade atual. */
  npcMemory: Record<string, NpcMemoryEntry>
  /** Progresso persistente por cidade no mundo inteiro. */
  worldProgress: WorldProgress
  /** NPC explicitamente selecionado no Quadro da Cidade ou Diário/Guia. */
  focusedNpc: string | null
  /** Modo exploração livre (sessão humana): concluir uma interação não força a tela #fim. */
  freeExplore: boolean
  /** Última resposta fora de missão exibida no diálogo. */
  lastAskResult: NpcAskResult | null
  /** Último feedback de ação de profissão no diálogo. */
  lastProfessionResult: ProfessionActionResult | null
}

export interface Game { city: CityContent; map: MapData; rpg: RpgCatalog; state: State; path: Vec[]; racePath: Vec[] }

export interface Memory {
  lenaAmiga?: boolean
  hero?: Hero
  /** Perfil pedagógico por idioma salvo entre sessões. */
  profile?: ProfileByLang
  /** Vocabulário unificado salvo entre sessões. */
  vocab?: VocabStore
  /** Save legado de Lex (migrado para vocab quando vocab não for passado). */
  lex?: Lex
  /** Diário salvo entre sessões. */
  diary?: DiaryStore
  /** Progresso não linear por cidade/NPC salvo entre sessões (#18). */
  world?: WorldProgress
  /** Quando true, concluir uma interação não encerra a sessão na tela #fim. */
  freeExplore?: boolean
  /** Timestamp base em ms para determinismo em testes. */
  now?: number
}

const EMPTY_RPG: RpgCatalog = { jobs: [{ id: 'viajante', name: 'Reisende', pt: 'Viajante' }], skills: [], items: [] }

export function newGame(city: CityContent, map: MapData, level: Level, memory: Memory = {}, rpg: RpgCatalog = EMPTY_RPG): Game {
  const start = { x: map.anchors.lena.x, z: map.water[0].z }
  const clockBase = memory.now ?? 0
  const profile = normalizeProfiles(memory.profile)
  const lang = city.lang.trim().toLowerCase()
  profile[lang] ??= emptyLangProfile()
  const vocab = memory.vocab
    ? cloneVocabStore(normalizeVocabStore(memory.vocab))
    : memory.lex
      ? lexToVocab(memory.lex, lang, city.lexicon, clockBase)
      : emptyVocabStore()
  const diary = memory.diary ? cloneDiary(normalizeDiary(memory.diary)) : emptyDiary()
  const worldProgress = memory.world ? cloneWorldProgress(normalizeWorldProgress(memory.world)) : emptyWorldProgress()
  const cityProg = worldProgress.cities[city.id]
  const flags: string[] = [...(cityProg?.flags ?? [])]
  if (memory.lenaAmiga && !flags.includes('amiga')) flags.push('amiga')
  // Pistas narrativas entre cidades (ex.: carta do Herr Weber em Freiburg → Monsieur Henri em Strasbourg).
  for (const [cid, cp] of Object.entries(worldProgress.cities)) {
    if (cid === city.id) continue
    for (const f of cp.flags) {
      if (f.startsWith('pista:') && !flags.includes(f)) flags.push(f)
    }
  }
  const npcMemory: Record<string, NpcMemoryEntry> = {}
  for (const [id, entry] of Object.entries(cityProg?.npcMemory ?? {})) {
    npcMemory[id] = { ...entry, choices: [...entry.choices], notes: [...entry.notes] }
  }
  const boatAlreadyReturned = Boolean(city.lostItem && flags.includes('devolvido'))
  const lenaStart = boatAlreadyReturned ? { ...map.anchors.lenaWait } : { ...map.anchors.lena }
  return {
    city, map, rpg,
    path: [start, ...map.water.slice(1), ...map.branchOk.slice(1)],
    racePath: [{ x: map.anchors.lena.x + 4, z: map.water[0].z }, ...map.water.slice(1)],
    state: {
      level, phase: 'explorar', t: 0,
      player: { ...map.anchors.start }, target: null, lena: lenaStart, hugWork: 0,
      boat: boatAlreadyReturned ? 'devolvido' : 'antes', node: null, shown: [], usedInfo: [], nodeMistakes: 0, nodeText: [],
      boats: [], carrying: false, race: null, flags, closedNear: null, talking: null, atStation: null, bubble: null,
      stats: { mistakes: 0, info: 0, glossUsed: 0, helpers: 0, freeText: 0, raceTime: 0, wrongBoat: 0, wrongBranch: false },
      lex: {}, log: [], hero: normalizeHero(memory.hero, city.id), events: [],
      evidence: [], profile, vocab, nodeAssists: [], challengeAssists: {}, clockBase, boatCue: false, memoryRevision: 0, savedByChallenge: {},
      diary, npcMemory, worldProgress, focusedNpc: null, freeExplore: Boolean(memory.freeExplore),
      lastAskResult: null, lastProfessionResult: null,
    },
  }
}

export const has = (s: State, f?: string) => !f || (f.startsWith('!') ? !s.flags.includes(f.slice(1)) : s.flags.includes(f))
const flag = (s: State, f: string) => { if (!s.flags.includes(f)) s.flags.push(f) }
const tune = (g: Game) => g.city.tuning[g.state.level]
const logOnce = (s: State, msg: string) => { if (!s.log.includes(msg)) s.log.push(msg) }
const push = (g: Game, ev: RpgEvent[]) => { for (const e of ev) g.state.events.push({ ...e, t: g.state.t }) }
export function award(g: Game, r?: Reward) { if (r) { push(g, applyReward(g.state.hero, r, g.rpg)); g.state.memoryRevision++ } }
const stat = (g: Game, id: StatId, n: number) => push(g, gainStat(g.state.hero, id, n))
const clock = (s: State) => s.clockBase + Math.round(s.t * 1000)

const wordRxCache = new Map<string, RegExp>()
const wordRe = (w: Word) => { let r = wordRxCache.get(w.re); if (!r) { r = new RegExp(w.re, 'i'); wordRxCache.set(w.re, r) } return r }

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
    ?? (g.state.boat === 'fugindo' ? challengeForEvent(g, 'barco_pego') : undefined)
}

function recordAssist(g: Game, assist: Assist, challengeId = activeChallenge(g)?.id) {
  if (g.state.node && challengeForNode(g, g.state.node)?.id === challengeId) addAssist(g.state.nodeAssists, assist)
  if (challengeId) addAssist(g.state.challengeAssists[challengeId] ??= [], assist)
}

function recordEvidence(g: Game, ev: Evidence) {
  g.state.evidence.push(ev)
  g.state.profile = applyEvidenceByLang(g.state.profile, ev)
  g.state.memoryRevision++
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
      })
    } else {
      e.said++
      if (ok) review(s.vocab, e.key, 'reconheceu-assistido', { now })
    }
  }
  s.memoryRevision++
}

/** Salvar no painel é explícito; exibição/consulta da palavra não coloca na fila. */
export function saveWordInGame(g: Game, termo: string, fonte: VocabSource = 'dialogo', contexto?: string, challengeId = activeChallenge(g)?.id) {
  const s = g.state
  const info = lookup(g.city, termo, { level: s.level })
  const e = saveWord(s.vocab, {
    lang: g.city.lang, termo: info.termo || termo, pt: info.pt ?? '',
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
export function consultWord(g: Game, termo: string, fonte: VocabSource, contexto: string, challengeId = activeChallenge(g)?.id, apoio = true) {
  const s = g.state
  const info = lookup(g.city, termo, { level: s.level })
  const e = saveWord(s.vocab, {
    lang: g.city.lang, termo: info.termo || termo, pt: info.pt ?? '', contexto,
    fonte, audio: info.audio, now: clock(s), saved: false, heard: false,
  })
  review(s.vocab, e.key, 'reconheceu-assistido', { now: clock(s) })
  const assists: Assist[] = ['painel']
  if (tune(g).gloss !== 'ajuda') assists.push('glosa')
  if (apoio) for (const a of assists) recordAssist(g, a, challengeId)
  recordEvidence(g, {
    challengeId: challengeId ?? `vocab:${e.key}`, lang: g.city.lang, skill: 'vocabulario',
    ok: true, firstTry: true, assists, t: clock(s), producaoPropria: false,
    detalhe: `Consultou ${e.termo} no painel.`,
  })
  return e
}

/** Onde está um morador agora (Lena anda; os outros ficam na âncora). */
export function npcPos(g: Game, id: string): Vec {
  if (id === 'lena') return g.state.lena
  return g.city.npcs.find(n => n.id === id)?.at ?? g.state.player
}

export function currentNode(g: Game): DialogNode | null {
  const s = g.state
  return s.node ? g.city.dialog[s.level][s.node] : null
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
  g.state.shown = lines
  g.state.nodeText.push(...lines.map(l => l.de), ...visibleChoices(g).map(c => c.de))
  noteHeard(g.state.lex, g.city.lexicon, lines, g.state.t)
  const ch = challengeForNode(g, g.state.node)
  recordWordsFromLines(g, lines, ch ? 'desafio' : 'dialogo', `${g.state.level} ${g.state.node ?? 'dialogo'}`)
  if (ch?.contexto.evento === 'barco_pego' && lines.some(l => l.pista)) g.state.boatCue = true
  if (lines.length) stat(g, 'escuta', 1)
}

function openNode(g: Game, id: string, prefix: Line[] = [], who?: string) {
  const s = g.state
  if (who) s.talking = who
  const node = g.city.dialog[s.level][id]
  if (!node) throw new Error(`nó ausente: ${s.level}/${id}`)
  s.phase = 'dialogo'
  s.node = id
  s.usedInfo = []
  s.nodeText = []
  s.nodeMistakes = 0
  s.nodeAssists = []
  s.lastAskResult = null
  s.lastProfessionResult = null
  if (who) {
    noteNpcInteraction(s.npcMemory, who, { nodeId: id, countVisit: true, now: clock(s) })
    if (s.focusedNpc === who) s.focusedNpc = null
    syncWorldProgress(g)
  }
  if (tune(g).gloss === 'sempre') {
    recordAssist(g, 'glosa')
  }
  s.target = null
  show(g, [...prefix, ...node.lines.filter(l => has(s, l.if))])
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
  s.closedNear = near
}

export function choose(g: Game, choice: Choice, ownWords?: string, input: 'escrita' | 'fala' = 'escrita') {
  const s = g.state
  if (s.phase !== 'dialogo' || !visibleChoices(g).includes(choice)) return
  s.memoryRevision++
  s.nodeText.push(...visibleChoices(g).map(c => c.de))
  const nodeId = s.node
  const ch = challengeForNode(g, nodeId)
  const assists: Assist[] = [...s.nodeAssists, ...(ch ? s.challengeAssists[ch.id] ?? [] : [])]
  if (tune(g).gloss === 'sempre' || s.nodeMistakes >= 2) addAssist(assists, 'glosa')
  // Fuzzy match mantém o jogo fluido, mas não prova produção. Só variantes autorais
  // não exibidas podem confirmar a habilidade; copiar uma opção é reconhecimento.
  const production = Boolean(ownWords && choice.producoes?.some(t => answerKey(t) === answerKey(ownWords)) &&
    !visibleChoices(g).some(c => answerKey(c.de) === answerKey(ownWords)) &&
    !s.nodeText.some(t => answerKey(t).includes(answerKey(ownWords))))
  if (!production) addAssist(assists, 'escolha-guiada')
  const finalAssists: Assist[] = assists.length ? [...new Set(assists)] : ['nenhuma']
  const skill = production || ownWords ? input : 'leitura'
  const firstTry = s.nodeMistakes === 0
  const ev: Evidence = {
    challengeId: ch?.id ?? `${g.city.id}:${nodeId}`, lang: g.city.lang, skill,
    ok: choice.ok, firstTry, assists: finalAssists, t: clock(s),
    modalidade: ownWords ? (input === 'fala' ? 'fala-livre' : 'escrita-curta') : 'escolha-dialogo',
    producaoPropria: production,
    detalhe: ownWords ? `Resposta: "${ownWords}"` : `Escolheu "${choice.de}"`,
  }

  noteSaid(s.lex, g.city.lexicon, ownWords ?? choice.de, s.t)
  stat(g, 'fala', ownWords ? 3 : 1)
  for (const f of choice.set ?? []) flag(s, f)
  if (!choice.ok) {
    s.stats.mistakes++
    s.nodeMistakes++
    recordWordsFromText(g, ownWords ?? choice.de, false, false, ch)
    recordEvidence(g, ev)
    if (ch?.contexto.evento === 'barco_pego') recordAssist(g, 'escolha-guiada', ch.id)
    show(g, [...(choice.reply ?? [])])
    return
  }
  if (choice.cost) award(g, { money: -choice.cost })
  award(g, choice.reward)
  if (choice.set?.includes('pista:strasbourg-weber')) {
    addDiaryEntry(s.diary, {
      id: 'clue:viagem-weber',
      kind: 'viagem',
      city: g.city.id,
      title: 'Pista do Herr Weber rumo a Strasbourg',
      summary: 'Herr Weber entregou uma carta para procurar Monsieur Henri junto à Maison Kammerzell em Strasbourg.',
      npcId: 'weber',
      travelTo: 'strasbourg',
      createdAt: clock(s),
    })
  }
  if (choice.set?.includes('pista:freiburg-henri')) {
    addDiaryEntry(s.diary, {
      id: 'clue:retorno-henri',
      kind: 'viagem',
      city: g.city.id,
      title: 'Caderno alsaciano de volta a Freiburg',
      summary: 'Monsieur Henri confiou o Cahier d’Alsace para levar ao Herr Weber diante do Kornhaus em Freiburg.',
      npcId: 'henri',
      travelTo: 'freiburg',
      createdAt: clock(s),
    })
  }
  if (s.talking) {
    noteNpcInteraction(s.npcMemory, s.talking, {
      nodeId: nodeId ?? undefined,
      choice: choice.de,
      affinityDelta: choice.reward?.friend ? 1 : 0,
      now: clock(s),
    })
  }
  if (choice.info) {
    stat(g, 'cultura', 1)
    s.stats.info++
    s.usedInfo.push(choice.de)
    recordWordsFromText(g, ownWords ?? choice.de, false, true, ch)
    recordEvidence(g, ev)
    // A resposta do NPC esclarece o turno; não reclassificar a próxima tentativa como autônoma.
    recordAssist(g, 'escolha-guiada', ch?.id)
    show(g, [...(choice.reply ?? [])])
    if (s.level === 'B1') logOnce(s, `Perguntou por curiosidade: "${choice.de}"`)
    if (s.level === 'A1') logOnce(s, `Esclareceu com uma frase curta: "${choice.de}"`)
    return
  }
  const nonEvidenceExit = choice.effect === 'ignorar' || choice.effect === 'fechar' || Boolean(choice.set?.includes('rennen:nein'))
  if (!nonEvidenceExit) {
    recordWordsFromText(g, ownWords ?? choice.de, scoreEvidence(ev).demonstrado > 0, true, ch)
    recordEvidence(g, ev)
  }
  // Contadores históricos de atividade continuam separados de demonstrações.
  if (firstTry) for (const w of g.city.lexicon) {
    if (s.shown.some(l => wordRe(w).test(l.de))) {
      const entry = s.vocab.entries[vocabKey(g.city.lang, w.de)]
      if (entry) entry.understood++
    }
  }
  if (s.nodeMistakes === 0) { noteChoice(s.lex, g.city.lexicon, s.shown, s.t); stat(g, 'escuta', 2); push(g, gainXp(s.hero, 3)) }
  if (choice.set?.includes('item:Nusszopf')) logOnce(s, 'Entendeu que a Brezel tinha acabado e pediu algo doce: levou Nusszopf.')
  if (choice.set?.includes('item:Laugenstange')) logOnce(s, 'Entendeu que a Brezel tinha acabado e levou Laugenstange.')
  if (choice.next) return openNode(g, choice.next, choice.reply ?? [])
  const near = s.talking ?? 'lena'
  closeDialog(g, near)
  if (choice.reply?.length) {
    s.bubble = { line: choice.reply[0], until: s.t + 4, at: npcPos(g, near) }
    noteHeard(s.lex, g.city.lexicon, [choice.reply[0]], s.t)
    recordWordsFromLines(g, [choice.reply[0]], ch ? 'desafio' : 'dialogo', `${s.level} ${nodeId ?? 'dialogo'}`)
  }
  switch (choice.effect) {
    case 'ajudar': flag(s, 'ajudando'); break
    case 'ignorar': flag(s, 'ignorou'); logOnce(s, 'Escolheu seguir o passeio em vez de ajudar a Lena.'); break
    case 'devolvido':
      award(g, { xp: 40, friend: 'Lena' })
      s.boat = 'devolvido'
      flag(s, 'devolvido')
      flag(s, 'amiga_nova')
      noteNpcInteraction(s.npcMemory, 'lena', { status: 'concluido', affinityDelta: 1, note: 'Devolveu o barquinho vermelho no Bächle.', now: clock(s) })
      break
    case 'padaria': {
      flag(s, 'padaria')
      const item = s.flags.find(f => f.startsWith('item:'))?.slice(5)
      if (item) {
        const price = g.city.shop?.[s.level]?.[item] ?? 0
        const gratis = s.flags.includes('devolvido')
        if (price && !gratis) award(g, { money: -price })
        const itemId = item.toLowerCase()
        award(g, {
          item: itemId,
          jobXp: 5,
          provenance: {
            source: gratis ? 'Presente da Frau Hug por ajudar a Lena' : 'Bäckerei Hug (Münsterplatz)',
            cityId: g.city.id,
            npcId: 'hug',
            method: gratis ? 'recompensa' : 'compra',
            utility: g.rpg.items.find(i => i.id === itemId)?.utility ?? 'Lanche da padaria da Frau Hug.',
            obtainedAt: clock(s),
          },
        })
      }
      if (s.flags.includes('tuete:ja')) {
        award(g, {
          item: 'tuete',
          provenance: {
            source: 'Bäckerei Hug (Münsterplatz)',
            cityId: g.city.id,
            npcId: 'hug',
            method: 'recompensa',
            utility: 'Carrega pães frescos sem amassar durante o passeio.',
            obtainedAt: clock(s),
          },
        })
      }
      noteNpcInteraction(s.npcMemory, 'hug', { status: 'concluido', note: item ? `Comprou ${item} no balcão da Frau Hug.` : 'Visitou a Bäckerei Hug.', now: clock(s) })
      break
    }
    case 'regata': startRace(g); break
    case 'fim':
      if (!s.freeExplore) s.phase = 'fim'
      else logOnce(s, 'Concluiu uma história e seguiu explorando a cidade livremente.')
      break
    case 'fechar': break
  }
  const npc = g.city.npcs.find(n => n.id === near)
  if (npc?.done && choice.effect) {
    flag(s, npc.done)
    noteNpcInteraction(s.npcMemory, near, { status: 'concluido', now: clock(s) })
  }
  syncWorldProgress(g)
}

/** Atualiza o retrato persistente de progresso por cidade/NPC em `g.state.worldProgress`. */
export function syncWorldProgress(g: Game): WorldProgress {
  const s = g.state
  const completedStorylets = (g.city.storylets ?? [])
    .filter(st => st.doneFlags?.some(f => s.flags.includes(f)))
    .map(st => st.id)
  const prev = s.worldProgress.cities[g.city.id] ?? emptyCityProgress()
  const npcMemory: Record<string, NpcMemoryEntry> = {}
  for (const [id, entry] of Object.entries(s.npcMemory)) {
    npcMemory[id] = { ...entry, choices: [...entry.choices], notes: [...entry.notes] }
  }
  s.worldProgress.cities[g.city.id] = {
    flags: [...new Set([...prev.flags, ...s.flags])],
    completedStorylets: [...new Set([...prev.completedStorylets, ...completedStorylets])],
    npcMemory,
  }
  return s.worldProgress
}

/**
 * Pergunta fora de missão para qualquer NPC usando a mesma base canônica do Guia/FAQ (#7).
 * Grava pista/encaminhamento no Diário, registra memória do NPC e nunca inventa fatos.
 */
export function askNpcOutOfQuest(g: Game, npcId: string, query: string): NpcAskResult {
  const s = g.state
  const res = askNpc(npcId, query, g.city.id)
  if (res.diaryClue) {
    addDiaryEntry(s.diary, {
      ...res.diaryClue,
      ...(res.referToNpcId ? { referToNpcId: res.referToNpcId } : {}),
      ...(res.travelTo ? { travelTo: res.travelTo } : {}),
      ...(res.intentId ? { intentId: res.intentId } : {}),
      createdAt: clock(s),
    })
  }
  if (res.intentId === 'encomenda_weber' && res.kind === 'answer') {
    flag(s, 'pista:strasbourg-weber')
  }
  if (res.intentId === 'livraria_henri' && res.kind === 'answer') {
    flag(s, 'pista:freiburg-henri')
  }
  noteNpcInteraction(s.npcMemory, npcId, {
    note: res.kind === 'referral' && res.referToName
      ? `Encaminhou você para ${res.referToName}.`
      : res.kind === 'answer'
        ? `Respondeu sua pergunta sobre "${res.query.trim()}".`
        : `Admitiu honestamente não saber sobre "${res.query.trim()}".`,
    now: clock(s),
  })
  s.lastAskResult = res
  syncWorldProgress(g)
  s.memoryRevision++
  return res
}

/**
 * Executa uma ação real de profissão (#4) com um NPC: aplica preço justo, desconto,
 * item com procedência, pista no Diário e memória do NPC.
 */
export function triggerProfessionAction(g: Game, actionId: string, npcId: string): ProfessionActionResult {
  const s = g.state
  const res = executeProfessionAction(s.hero, g.rpg, actionId, npcId, s.flags, {
    cityId: g.city.id,
    now: clock(s),
  })
  if (res.events.length) push(g, res.events)
  if (res.ok && res.diaryClue) {
    addDiaryEntry(s.diary, {
      ...res.diaryClue,
      city: g.city.id,
      npcId,
      createdAt: clock(s),
    })
  }
  if (res.ok && res.npcNote) {
    noteNpcInteraction(s.npcMemory, npcId, {
      note: res.npcNote,
      affinityDelta: res.alreadyDone ? 0 : 1,
      now: clock(s),
    })
  }
  s.lastProfessionResult = res
  syncWorldProgress(g)
  s.memoryRevision++
  return res
}

/** Define foco em um NPC da cidade atual e move o jogador até ele (usado pelo Quadro e pelo Guia/Diário). */
export function focusNpc(g: Game, npcId: string): Vec | null {
  const s = g.state
  const exists = (npcId === 'lena' && g.city.lostItem) || g.city.npcs.some(n => n.id === npcId)
  if (!exists) return null
  s.focusedNpc = npcId
  if (s.closedNear === npcId) s.closedNear = null
  const pos = npcPos(g, npcId)
  setTarget(g, pos)
  return pos
}

/** Resposta com as próprias palavras: casa com a escolha mais parecida (sem IA, custo zero). */
export function sayFree(g: Game, text: string, input: 'escrita' | 'fala' = 'escrita'): Choice | null {
  const s = g.state
  if (s.phase !== 'dialogo') return null
  s.stats.freeText++
  const cs = visibleChoices(g)
  const best = cs.find(c => c.producoes?.some(p => answerKey(p) === answerKey(text))) ?? matchChoice(text, cs)
  if (!best) {
    noteSaid(s.lex, g.city.lexicon, text, s.t)
    const ch = challengeForNode(g, s.node)
    recordWordsFromText(g, text, false, false, ch)
    recordEvidence(g, {
      challengeId: ch?.id ?? `${g.city.id}:${s.node}`, lang: g.city.lang, skill: input,
      ok: false, firstTry: s.nodeMistakes === 0, assists: [...s.nodeAssists], t: clock(s),
      modalidade: input === 'fala' ? 'fala-livre' : 'escrita-curta', producaoPropria: true,
      detalhe: `Resposta não reconhecida: "${text}"`,
    })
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

const answerKey = (text: string) => text.normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
const fold = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]/g, ' ')
const STOP = new Set(['ich', 'du', 'es', 'ist', 'das', 'der', 'die', 'ein', 'eine', 'und', 'bitte', 'ja', 'mal', 'doch', 'denn', 'sie', 'dein', 'mein'])
const toks = (t: string) => fold(t).split(/\s+/).filter(w => w.length > 1 && !STOP.has(w))

export function matchChoice(text: string, choices: Choice[]): Choice | null {
  const said = new Set(toks(text))
  if (!said.size) return null
  let best: Choice | null = null, score = 0
  for (const c of choices) {
    const ct = toks(c.de)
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
      })
    }
    logOnce(s, 'Pegou o barco errado; a reação da Lena ajudou a entender qual era.')
    return false
  }
  flag(s, b.moving ? 'pego' : 'preso')
  stat(g, 'folego', 3)
  award(g, g.city.eventRewards?.barco_pego)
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
    })
    delete s.challengeAssists[ch.id]
  }
  s.stats.raceTime = s.t
  s.boats = s.boats.filter(x => !x.decoy && x !== b)
  s.carrying = true
  s.boat = 'pego'
  return true
}

export function setTarget(g: Game, p: Vec | null) {
  const s = g.state
  if (s.phase === 'explorar' || s.phase === 'regata') s.target = p
}

export function nudge(g: Game, dir: Vec, dt: number) {
  const s = g.state
  if (s.phase !== 'explorar' && s.phase !== 'regata') return
  const L = Math.hypot(dir.x, dir.z)
  if (!L) return
  s.target = null
  s.player = moveToward(g.map, s.player, { x: s.player.x + dir.x / L * 10, z: s.player.z + dir.z / L * 10 }, PLAYER_SPEED * dt)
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
  s.t += dt
  if (s.phase !== 'dialogo') s.hugWork += dt
  if (s.bubble && s.t > s.bubble.until) s.bubble = null
  if (s.target && s.phase !== 'dialogo' && s.phase !== 'fim') {
    s.player = moveToward(m, s.player, s.target, PLAYER_SPEED * dt)
    if (dist(s.player, s.target) < 0.15) s.target = null
  }
  if (s.closedNear && dist(s.player, npcPos(g, s.closedNear)) > TALK_RADIUS + 1.5) s.closedNear = null
  if (!s.flags.includes('lenda') && s.phase === 'explorar' &&
      [m.water, m.branchOk, m.branchWrong].some(p => distToPath(s.player, p) < 0.45)) {
    flag(s, 'lenda')
    bark(g, 'lenda', s.player, 6)
    award(g, g.city.eventRewards?.lenda)
  }

  if (s.phase === 'explorar') exploreStep(g, dt)
  if (s.phase === 'regata') raceStep(g, dt)
  void t
}

function exploreStep(g: Game, dt: number) {
  const s = g.state, m = g.map
  const near = (p: Vec) => dist(s.player, p) < TALK_RADIUS
  s.atStation = (m.stations ?? []).find(st => near(st.at))?.id ?? null
  if (g.city.lostItem && lostItemStep(g, dt)) return
  // Se o jogador clicou em "Ir até <NPC>", permite abrir a conversa mesmo após concluída (para perguntas/profissões).
  if (s.focusedNpc && s.closedNear !== s.focusedNpc) {
    if (s.focusedNpc === 'lena' && g.city.lostItem && near(s.lena)) {
      const node = s.flags.includes('reencontro') ? 'lena_rennen' : s.boat === 'devolvido' ? 'lena_volta' : 'lena_oi'
      openNode(g, node, [], 'lena')
      return
    }
    const targetNpc = g.city.npcs.find(n => n.id === s.focusedNpc && n.node && has(s, n.if))
    if (targetNpc && targetNpc.node && near(targetNpc.at)) {
      openNode(g, targetNpc.node, [], targetNpc.id)
      return
    }
  }
  const chasingBoat = s.boat === 'fugindo' && s.flags.includes('ajudando')
  // Moradores genéricos: chegar perto abre a conversa até a flag `done` existir.
  for (const n of g.city.npcs) {
    if (!n.node || (n.done && s.flags.includes(n.done)) || !has(s, n.if) || s.closedNear === n.id || !near(n.at)) continue
    if (chasingBoat && s.focusedNpc !== n.id) continue
    openNode(g, n.node, [], n.id)
    return
  }
  if (g.city.lostItem) reunionStep(g, dt)
}

/** Encontro "perder algo → pedir ajuda → esclarecer → devolver" (barquinho de Freiburg). true = abriu diálogo. */
function lostItemStep(g: Game, dt: number): boolean {
  const s = g.state, m = g.map, t = tune(g)
  const near = (p: Vec) => dist(s.player, p) < TALK_RADIUS

  // Lena brinca correndo ao lado do Bächle até o barco escapar.
  if (s.boat === 'antes') {
    s.lena = { x: m.anchors.lena.x + Math.sin(s.t * 0.7) * 4, z: m.anchors.lena.z }
    if (s.flags.includes('amiga') && !s.flags.includes('saudou') && dist(s.player, s.lena) < 16) { flag(s, 'saudou'); bark(g, 'voltou', s.lena, 4) }
    if (dist(s.player, s.lena) < ESCAPE_RADIUS || s.flags.includes('padaria')) startEscape(g)
  }

  if (s.boat === 'fugindo') {
    for (const b of s.boats) {
      if (!b.moving) continue
      if (stepBoat(g.path, b, t.boatSpeed * dt)) { b.moving = false; recordAssist(g, 'escolha-guiada', challengeForEvent(g, 'barco_pego')?.id); bark(g, 'barco_preso', b.pos, 5) }
    }
    const wrongEnd = m.branchWrong[m.branchWrong.length - 1]
    if (!s.stats.wrongBranch && dist(s.player, wrongEnd) < 7) {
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
        })
      }
    }
    const talkable = !s.flags.includes('ajudando') || s.flags.includes('ignorou')
    if (near(s.lena) && s.closedNear !== 'lena' && talkable && !s.flags.includes('falou_lena')) { flag(s, 'falou_lena'); openNode(g, 'lena_oi', [], 'lena'); return true }
    if (near(s.lena) && s.closedNear !== 'lena' && s.flags.includes('ignorou') && !s.flags.includes('reabriu')) { flag(s, 'reabriu'); openNode(g, 'lena_oi', [], 'lena'); return true }
  }

  if (s.boat === 'pego' && s.carrying && near(s.lena)) { s.carrying = false; openNode(g, 'lena_volta', [], 'lena'); return true }

  // Depois de devolvido, Lena vai para a padaria da avó.
  if (s.boat === 'devolvido' && !s.flags.includes('reencontro')) s.lena = moveToward(m, s.lena, m.anchors.lenaWait, 3 * dt)
  return false
}

function reunionStep(g: Game, dt: number) {
  const s = g.state, m = g.map
  const near = (p: Vec) => dist(s.player, p) < TALK_RADIUS

  // Reencontro: os dois feitos, e o jogador longe da Fischbrunnen → Lena volta lá com dois barcos.
  if (s.boat === 'devolvido' && s.flags.includes('padaria') && !s.flags.includes('reencontro') && dist(s.player, m.anchors.lena) > REUNION_AWAY) {
    flag(s, 'reencontro')
    bark(g, 'reencontro', m.anchors.lena, 5)
  }
  if (s.flags.includes('reencontro')) {
    s.lena = moveToward(m, s.lena, m.anchors.lena, 3.2 * dt)
    if (near(s.lena) && dist(s.lena, m.anchors.lena) < 1 && !s.flags.includes('rennen_aberto')) { flag(s, 'rennen_aberto'); openNode(g, 'lena_rennen', [], 'lena') }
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
      recordItemProvenance(s.hero, {
        itemId: 'schiffle',
        source: won ? 'Prêmio da corrida no Bächle com a Lena' : 'Lembrança da corrida no Bächle com a Lena',
        cityId: g.city.id,
        npcId: 'lena',
        method: 'recompensa',
        utility: 'Barquinho de madeira entalhado pelo Opa Heinrich.',
        obtainedAt: clock(s),
      })
    }
    syncWorldProgress(g)
    s.stats.raceTime = s.t - r.start
    s.boats = []
    s.race = null
    s.talking = 'lena'
    openNode(g, 'lena_ende')
  }
}

/** Onde está o que importa agora (seta de A1, câmera do robô). */
export function objectivePos(g: Game): Vec | null {
  const s = g.state, m = g.map
  if (s.focusedNpc) return npcPos(g, s.focusedNpc)
  if (!g.city.lostItem) return g.city.npcs.find(n => n.node && !(n.done && s.flags.includes(n.done)))?.at ?? null
  if (s.phase === 'regata') return s.race?.stuck ? s.race.mine.pos : null
  if (s.boat === 'fugindo' && s.flags.includes('ajudando')) return s.boats.find(b => !b.decoy)?.pos ?? null
  if (s.boat === 'fugindo' || s.boat === 'pego' || s.boat === 'antes') return s.boat === 'antes' && s.flags.includes('padaria') ? null : s.lena
  if (!s.flags.includes('padaria')) return m.anchors.hug
  if (s.flags.includes('reencontro')) return s.lena
  return null
}

/** Dica de objetivo em português (UI). */
export function hint(g: Game): string {
  const s = g.state
  if (s.atStation) return 'Estação de trem: escolha o destino'
  if (s.focusedNpc && s.phase === 'explorar') {
    const npc = g.city.npcs.find(n => n.id === s.focusedNpc)
    const name = s.focusedNpc === 'lena' ? 'Lena' : (npc ? g.city.speakers[npc.who] ?? npc.id : s.focusedNpc)
    return `Indo até ${name} (escolha livre)`
  }
  if (!g.city.lostItem) return s.phase === 'fim' ? 'Fim por hoje' : g.city.intro
  if (s.phase === 'regata') return s.race?.stuck ? 'Seu barco (verde) prendeu nas folhas: corra e empurre!' : 'Corrida de barquinhos até o Kaufhaus!'
  if (s.phase === 'fim') return 'Fim da aventura de hoje'
  if (s.boat === 'antes') return s.flags.includes('padaria') ? 'Passeie pelo Bächle' : 'Explore a Münsterplatz. A torre do Münster ajuda a se orientar.'
  if (s.boat === 'fugindo') {
    if (s.boats.find(b => !b.decoy && !b.moving)) return 'O barquinho parou na grade. Ainda dá para buscar.'
    if (s.flags.includes('ignorou')) return 'Continue o passeio, ou volte e ajude a Lena'
    if (s.flags.includes('ajudando')) return s.level === 'A1' ? 'Pegue o barquinho vermelho da Lena' : 'Pegue o barquinho da Lena'
    return 'Uma criança grita perto do Bächle'
  }
  if (s.boat === 'pego') return 'Leve o barquinho de volta para a Lena'
  if (!s.flags.includes('padaria')) return 'A padaria da Frau Hug fica no lado sul da praça'
  if (s.flags.includes('reencontro')) return 'A Lena voltou para a Fischbrunnen'
  return 'Passeie pela praça'
}
