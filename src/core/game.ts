// Máquina da aventura (T-03, T-09). Estado puro + passo de simulação + ações do jogador.
// Sequência reaproveitável: perder algo → pedir ajuda → esclarecer → devolver → reencontrar.
import type { BarkKey, Choice, CityContent, DialogNode, Level, Line, Vec, Word } from './types.ts'
import { dist, distToPath, moveToward, pathLength, pointAt, type MapData } from './map.ts'
import { noteChoice, noteHeard, noteSaid, type Lex } from './lexicon.ts'
import { applyReward, gainStat, gainXp, normalizeHero, type Hero, type Reward, type RpgCatalog, type RpgEvent, type StatId } from './rpg.ts'
import { clipId } from './clip.ts'
import {
  cloneVocabStore, emptyVocabStore, lexToVocab, lookup, normalizeVocabStore,
  review, saveWord, type VocabAudioRef, type VocabSource, type VocabStore,
} from './vocab.ts'
import {
  applyEvidenceByLang, emptyLangProfile, normalizeProfiles,
  type Assist, type ChallengeDef, type Evidence, type ProfileByLang,
} from './pedagogia.ts'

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
  return {
    city, map, rpg,
    path: [start, ...map.water.slice(1), ...map.branchOk.slice(1)],
    racePath: [{ x: map.anchors.lena.x + 4, z: map.water[0].z }, ...map.water.slice(1)],
    state: {
      level, phase: 'explorar', t: 0,
      player: { ...map.anchors.start }, target: null, lena: { ...map.anchors.lena }, hugWork: 0,
      boat: 'antes', node: null, shown: [], usedInfo: [], nodeMistakes: 0,
      boats: [], carrying: false, race: null, flags: memory.lenaAmiga ? ['amiga'] : [], closedNear: null, talking: null, atStation: null, bubble: null,
      stats: { mistakes: 0, info: 0, glossUsed: 0, helpers: 0, freeText: 0, raceTime: 0, wrongBoat: 0, wrongBranch: false },
      lex: {}, log: [], hero: normalizeHero(memory.hero, city.id), events: [],
      evidence: [], profile, vocab, nodeAssists: [], challengeAssists: {}, clockBase,
    },
  }
}

export const has = (s: State, f?: string) => !f || (f.startsWith('!') ? !s.flags.includes(f.slice(1)) : s.flags.includes(f))
const flag = (s: State, f: string) => { if (!s.flags.includes(f)) s.flags.push(f) }
const tune = (g: Game) => g.city.tuning[g.state.level]
const logOnce = (s: State, msg: string) => { if (!s.log.includes(msg)) s.log.push(msg) }
const push = (g: Game, ev: RpgEvent[]) => { for (const e of ev) g.state.events.push({ ...e, t: g.state.t }) }
export function award(g: Game, r?: Reward) { if (r) push(g, applyReward(g.state.hero, r, g.rpg)) }
const stat = (g: Game, id: StatId, n: number) => push(g, gainStat(g.state.hero, id, n))
const clock = (s: State) => s.clockBase + Math.round(s.t * 1000)

const wordRxCache = new Map<string, RegExp>()
const wordRe = (w: Word) => { let r = wordRxCache.get(w.re); if (!r) { r = new RegExp(w.re, 'i'); wordRxCache.set(w.re, r) } return r }

function addAssist(list: Assist[], a: Assist) {
  if (!list.includes(a)) list.push(a)
}

function challengeForNode(g: Game, nodeId: string | null): ChallengeDef | undefined {
  if (!nodeId || !g.city.challenges?.length) return undefined
  return g.city.challenges.find(c => c.contexto.no === nodeId || c.contexto.nos?.includes(nodeId))
}

function challengeForEvent(g: Game, event: string): ChallengeDef | undefined {
  return g.city.challenges?.find(c => c.contexto.evento === event)
}

function recordEvidence(g: Game, ev: Evidence) {
  g.state.evidence.push(ev)
  g.state.profile = applyEvidenceByLang(g.state.profile, ev)
}

function recordWordsFromLines(g: Game, lines: Line[], fonte: VocabSource, scene: string) {
  const s = g.state
  const now = clock(s)
  for (const w of g.city.lexicon) {
    const line = lines.find(l => wordRe(w).test(l.de))
    if (!line) continue
    const id = clipId(line)
    const audio: VocabAudioRef = { clipId: id, file: `${id}.mp3`, line, scene }
    saveWord(s.vocab, { lang: g.city.lang, termo: w.de, pt: w.pt, contexto: `${scene}: ${line.de}`, fonte, audio, now })
  }
}

function recordWordsFromText(
  g: Game,
  text: string,
  outcome: 'reconheceu-assistido' | 'recuperou',
  fonte: VocabSource,
  scene: string,
) {
  const s = g.state
  const now = clock(s)
  for (const w of g.city.lexicon) {
    if (!wordRe(w).test(text)) continue
    const info = lookup(g.city, w.de, { level: s.level })
    saveWord(s.vocab, {
      lang: g.city.lang,
      termo: w.de,
      pt: w.pt,
      contexto: `${scene}: ${text}`,
      fonte,
      audio: info.audio,
      now,
    })
    review(s.vocab, w.de, outcome, { lang: g.city.lang, now })
  }
}

/** Salva manualmente uma palavra/expressão tocada na UI no vocabulário unificado da sessão. */
export function saveWordInGame(g: Game, termo: string, fonte: VocabSource = 'dialogo', contexto?: string) {
  const s = g.state
  const info = lookup(g.city, termo, { level: s.level })
  return saveWord(s.vocab, {
    lang: g.city.lang,
    termo: info.termo || termo,
    pt: info.pt ?? '',
    contexto: contexto ?? info.contexto ?? `${s.level} ${s.node ?? s.phase}`,
    fonte,
    audio: info.audio,
    now: clock(s),
  })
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
  noteHeard(g.state.lex, g.city.lexicon, lines, g.state.t)
  const ch = challengeForNode(g, g.state.node)
  recordWordsFromLines(g, lines, ch ? 'desafio' : 'dialogo', `${g.state.level} ${g.state.node ?? 'dialogo'}`)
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
  s.nodeMistakes = 0
  s.nodeAssists = []
  if (tune(g).gloss === 'sempre') {
    addAssist(s.nodeAssists, 'glosa')
    const ch = challengeForNode(g, id)
    if (ch) addAssist(s.challengeAssists[ch.id] ??= [], 'glosa')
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

export function choose(g: Game, choice: Choice, ownWords?: string) {
  const s = g.state
  if (s.phase !== 'dialogo' || !visibleChoices(g).includes(choice)) return
  const nodeId = s.node
  const ch = challengeForNode(g, nodeId)
  const assists: Assist[] = [...s.nodeAssists]
  if (tune(g).gloss === 'sempre') addAssist(assists, 'glosa')
  if (s.nodeMistakes >= 2 && tune(g).gloss !== 'sempre') addAssist(assists, 'glosa')
  if (!ownWords) addAssist(assists, 'escolha-guiada')
  const finalAssists: Assist[] = assists.length ? assists : ['nenhuma']

  noteSaid(s.lex, g.city.lexicon, ownWords ?? choice.de, s.t)
  stat(g, 'fala', ownWords ? 3 : 1)
  for (const f of choice.set ?? []) flag(s, f)
  if (!choice.ok) {
    s.stats.mistakes++
    s.nodeMistakes++
    if (ch) {
      recordEvidence(g, {
        challengeId: ch.id,
        lang: g.city.lang,
        skill: ch.skill,
        ok: false,
        firstTry: s.nodeMistakes === 1,
        assists: finalAssists,
        t: clock(s),
        modalidade: ch.contexto.evento === 'barco_pego' ? ch.modalidade : (ownWords ? 'fala-livre' : 'escolha-dialogo'),
        producaoPropria: Boolean(ownWords),
      })
    }
    show(g, [...(choice.reply ?? [])])
    return
  }
  if (choice.cost) award(g, { money: -choice.cost })
  award(g, choice.reward)
  if (choice.info) {
    stat(g, 'cultura', 1)
    s.stats.info++
    s.usedInfo.push(choice.de)
    recordWordsFromText(
      g,
      ownWords ?? choice.de,
      ownWords && !assists.includes('glosa') ? 'recuperou' : 'reconheceu-assistido',
      ch ? 'desafio' : 'dialogo',
      `${s.level} ${nodeId ?? 'dialogo'}`,
    )
    show(g, [...(choice.reply ?? [])])
    if (s.level === 'B1') logOnce(s, `Perguntou por curiosidade: "${choice.de}"`)
    if (s.level === 'A1') logOnce(s, `Esclareceu com uma frase curta: "${choice.de}"`)
    return
  }
  const nonEvidenceExit = choice.effect === 'ignorar' || choice.effect === 'fechar' || Boolean(choice.set?.includes('rennen:nein'))
  if (!nonEvidenceExit) {
    recordWordsFromText(
      g,
      ownWords ?? choice.de,
      ownWords && !assists.includes('glosa') ? 'recuperou' : 'reconheceu-assistido',
      ch ? 'desafio' : 'dialogo',
      `${s.level} ${nodeId ?? 'dialogo'}`,
    )
    if (ch && ch.contexto.evento !== 'barco_pego') {
      recordEvidence(g, {
        challengeId: ch.id,
        lang: g.city.lang,
        skill: ch.skill,
        ok: true,
        firstTry: s.nodeMistakes === 0,
        assists: finalAssists,
        t: clock(s),
        modalidade: ownWords ? 'fala-livre' : 'escolha-dialogo',
        producaoPropria: Boolean(ownWords),
      })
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
  }
  switch (choice.effect) {
    case 'ajudar': flag(s, 'ajudando'); break
    case 'ignorar': flag(s, 'ignorou'); logOnce(s, 'Escolheu seguir o passeio em vez de ajudar a Lena.'); break
    case 'devolvido':
      award(g, { xp: 40, friend: 'Lena' })
      s.boat = 'devolvido'
      flag(s, 'devolvido')
      flag(s, 'amiga_nova')
      break
    case 'padaria': {
      flag(s, 'padaria')
      const item = s.flags.find(f => f.startsWith('item:'))?.slice(5)
      if (item) {
        const price = g.city.shop?.[s.level]?.[item] ?? 0
        if (price && !s.flags.includes('devolvido')) award(g, { money: -price })
        award(g, { item: item.toLowerCase(), jobXp: 5 })
      }
      if (s.flags.includes('tuete:ja')) award(g, { item: 'tuete' })
      break
    }
    case 'regata': startRace(g); break
    case 'fim': s.phase = 'fim'; break
    case 'fechar': break
  }
  const npc = g.city.npcs.find(n => n.id === near)
  if (npc?.done && choice.effect) flag(s, npc.done)
}

/** Resposta com as próprias palavras: casa com a escolha mais parecida (sem IA, custo zero). */
export function sayFree(g: Game, text: string): Choice | null {
  const s = g.state
  if (s.phase !== 'dialogo') return null
  s.stats.freeText++
  const best = matchChoice(text, visibleChoices(g))
  if (!best) {
    noteSaid(s.lex, g.city.lexicon, text, s.t)
    const ch = challengeForNode(g, s.node)
    if (ch && ch.contexto.evento !== 'barco_pego') {
      const assists: Assist[] = [...s.nodeAssists]
      if (tune(g).gloss === 'sempre') addAssist(assists, 'glosa')
      recordEvidence(g, {
        challengeId: ch.id,
        lang: g.city.lang,
        skill: ch.skill,
        ok: false,
        firstTry: s.nodeMistakes === 0,
        assists: assists.length ? assists : ['nenhuma'],
        t: clock(s),
        modalidade: 'fala-livre',
        producaoPropria: true,
      })
    }
    show(g, [g.city.barks[s.level].wie_bitte])
    return null
  }
  logOnce(s, 'Respondeu com as próprias palavras (texto ou voz).')
  choose(g, best, text)
  return best
}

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
  addAssist(s.nodeAssists, assist)
  const ch = challengeForNode(g, s.node)
  if (ch) addAssist(s.challengeAssists[ch.id] ??= [], assist)
  noteSaid(s.lex, g.city.lexicon, g.city.helpers[kind], s.t)
  noteHeard(s.lex, g.city.lexicon, s.shown, s.t)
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
        skill: ch.skill,
        ok: false,
        firstTry: false,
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
    recordEvidence(g, {
      challengeId: ch.id,
      lang: g.city.lang,
      skill: ch.skill,
      ok: true,
      firstTry,
      assists: finalBoatAssists,
      t: clock(s),
      modalidade: ch.modalidade,
    })
    delete s.challengeAssists[ch.id]
    saveWordInGame(g, 'das Boot', 'desafio', `${s.level} barco_pego: Resgate do barquinho no Bächle`)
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

export function useGloss(g: Game) {
  g.state.stats.glossUsed++
  addAssist(g.state.nodeAssists, 'glosa')
  const ch = challengeForNode(g, g.state.node)
  if (ch) addAssist(g.state.challengeAssists[ch.id] ??= [], 'glosa')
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
  // Moradores genéricos: chegar perto abre a conversa até a flag `done` existir.
  for (const n of g.city.npcs) {
    if (!n.node || (n.done && s.flags.includes(n.done)) || !has(s, n.if) || s.closedNear === n.id || !near(n.at)) continue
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
      if (stepBoat(g.path, b, t.boatSpeed * dt)) { b.moving = false; bark(g, 'barco_preso', b.pos, 5) }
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
          skill: ch.skill,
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
    award(g, g.city.eventRewards?.[won ? 'regata_venceu' : 'regata_perdeu'])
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
