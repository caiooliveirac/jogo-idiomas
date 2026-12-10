// Sessão lógica do cliente 2D (Dublin · cena da mala perdida): inicializa um `Game` real
// de `src/core/game.ts`, a `Partida` do motor de conversa (`src/core/conversa/turno.ts`),
// a persistência leve em `localStorage` sob chave isolada, a inspeção da mala verde na
// plataforma 2 e a telemetria (`turnos`, API vs local, `custoUsdTotal` e `custoUsdPorCena`).
// Sem DOM obrigatório e sem import de `three` ou `src/render/`.
import { dublin } from '../content/dublin.ts'
import { MALA } from '../content/dublin-arco-mala.ts'
import { itensDublin } from '../content/dublin-itens.ts'
import { PAUTA_MALA } from '../content/dublin-pauta-mala.ts'
import { FICHAS_DUBLIN } from '../content/conversa/dublin.ts'
import { curriculoEn } from '../content/curriculo/en.ts'
import { fichasDaCidade } from '../core/conversa/ficha-derivada.ts'
import { normalizarPartida, partidaVazia, type Partida } from '../core/conversa/turno.ts'
import type { Fala, Ficha, ItemCadernoAula, PautaAula } from '../core/conversa/tipos.ts'
import { addDiaryEntry, normalizeDiary, resolveDiaryEntry, type DiaryStore } from '../core/diario.ts'
import { CANONICAL_KNOWLEDGE, has, newGame, type Game, type Memory } from '../core/game.ts'
import type { MapData } from '../core/map.ts'
import { normalizeProfiles, type Evidence, type ProfileByLang } from '../core/pedagogia.ts'
import { normalizeHero, type Hero, type RpgCatalog } from '../core/rpg.ts'
import { cloneNpcMemoryMap, type NpcMemory } from '../core/storylets.ts'
import { LEVELS, type CityContent, type Level } from '../core/types.ts'
import { normalizeVocabStore, saveWord, type VocabStore } from '../core/vocab.ts'

export const CHAVE_STORAGE_2D = 'jogo-idiomas-2d-dublin-v1'
export const PAUTA_MALA_ID = 'dublin-mala-ciaran'
export const FLAG_MALA_INSPECIONADA = 'mala:inspecionada'
export const ID_OBJETO_MALA_VERDE = 'mala-verde'

export interface Storage2D {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const MALA_VERDE_OBJETO = {
  id: ID_OBJETO_MALA_VERDE,
  local: 'Connolly Station · Plataforma 2',
  etiqueta: 'E. D. · Belfast 10:15 · recibo Moore Street',
  cor: 'green',
  iniciais: 'E. D.',
  trem: '10:15 de Belfast',
  recibo: 'Moore Street',
  descricaoEn: 'A green suitcase on platform two. Tag: E. D., 10:15 train from Belfast, receipt from Moore Street.',
  descricaoPt: 'Uma mala verde na plataforma 2. Etiqueta: E. D., trem das 10:15 de Belfast e recibo da Moore Street.',
  itensVocabInicial: [
    'en.lex.green-bag',
    'en.lex.luggage-tag',
    'en.lex.receipt',
    'en.lex.platform',
    'en.lex.train',
  ] as const,
} as const

export type EtapaMala2D =
  | 'chegada'
  | 'inspecionada'
  | 'aberta'
  | 'investigando'
  | 'pista-dono'
  | 'resolvida'
  | 'pos-mala'

export interface EstadoCenaMala2D {
  etapa: EtapaMala2D
  inspecionada: boolean
  aberta: boolean
  investigando: boolean
  decidiu: boolean
  pistaDono: boolean
  devolvida: boolean
  achados: boolean
  resolvida: boolean
  rota: 'devolver-eoin' | 'achados-perdidos' | null
  posMalaDisponivel: boolean
  posMalaRealizada: boolean
  objetivoAtual: string
  etiqueta: typeof MALA_VERDE_OBJETO
}

export interface BeatPauta2D {
  pautaId: string
  beatAtual: string
  beatResolvido: boolean
}

export interface NotaEnsino2D {
  tipo: 'ensino' | 'reformulacao' | 'correcao'
  orig: string
  rom: string
  pt: string
  nota: string
  npc: string
  t: number
}

export interface MensagemConversa2D {
  quem: 'jogador' | 'npc'
  npc: string
  texto: string
  falas: Fala[]
  t: number
  origem?: 'api' | 'local'
  custoUsd?: number
}

export interface ConversaPosMala2D {
  realizada: boolean
  turnos: number
  npcs: string[]
  ultimoAssunto: string
}

export interface CustoCena2D {
  cena: string
  turnos: number
  turnosApi: number
  turnosLocal: number
  custoUsd: number
}

export interface TelemetriaSessao2D {
  turnosTotais: number
  turnosApi: number
  turnosLocal: number
  custoUsdTotal: number
  /** Custo acumulado em USD por cena (ex.: `dublin-mala-ciaran`, `dublin-mala`, `pos-mala`). */
  custoUsdPorCena: Record<string, number>
  /** Detalhamento completo por cena (turnos API/local e custo). */
  porCena: Record<string, CustoCena2D>
  /** Soma do custo USD gasto até concluir a cena principal da mala. */
  custoUsdCenaMala: number
}

export interface Sessao2D {
  cidade: 'dublin'
  lang: 'en'
  nivel: Level
  game: Game
  partida: Partida
  pauta: PautaAula
  fichas: Record<string, Ficha>
  chaveStorage: string
  storage: Storage2D | null
  malaInspecionada: boolean
  beatPauta: BeatPauta2D | null
  aulaConcluida: boolean
  conversaPosMala: ConversaPosMala2D
  notasEnsino: NotaEnsino2D[]
  historicoPorNpc: Record<string, MensagemConversa2D[]>
  telemetria: TelemetriaSessao2D
  sequenciaTurno: number
  atualizadoEm: number
}

export interface OpcoesSessao2D {
  nivel?: Level
  chaveStorage?: string
  storage?: Storage2D | null
  agora?: number
  /** Ignora dados prévios do storage ao criar a sessão. */
  ignorarStorage?: boolean
}

export interface ResultadoInspecaoMala2D {
  primeiraVez: boolean
  etiqueta: typeof MALA_VERDE_OBJETO
  termosSalvos: { termo: string; pt: string; itemId: string }[]
  estado: EstadoCenaMala2D
}

interface SnapshotSessao2D {
  v: 1
  nivel: Level
  flags: string[]
  cenaLivre: Record<string, string>
  hero: Hero
  vocab: VocabStore
  evidence: Evidence[]
  profile: ProfileByLang
  npcMemory: Record<string, NpcMemory>
  completedStorylets: string[]
  diary: DiaryStore
  partida: Partida
  malaInspecionada: boolean
  beatPauta: BeatPauta2D | null
  aulaConcluida: boolean
  conversaPosMala: ConversaPosMala2D
  notasEnsino: NotaEnsino2D[]
  historicoPorNpc: Record<string, MensagemConversa2D[]>
  telemetria: TelemetriaSessao2D
  sequenciaTurno: number
  atualizadoEm: number
}

/** Mapa lógico enxuto de Dublin para `newGame` no cliente 2D (sem geometria 3D nem `three`). */
const MAPA_DUBLIN_2D_LOGICO: MapData = {
  estilo: 'europa',
  bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 65 },
  ground: '#8f9396',
  boxes: [],
  props: [],
  anchors: { start: { x: 28, z: -43 } },
  labels: [],
}

/** Catálogo RPG enxuto só com itens de Dublin (mantém o pacote 2D isolado de outras cidades). */
const RPG_DUBLIN_2D: RpgCatalog = {
  jobs: [{ id: 'viajante', name: 'Traveller', pt: 'Viajante' }],
  skills: [],
  items: [...itensDublin],
}

export const arred8 = (n: number): number => Math.round(n * 1e8) / 1e8

const nivelValido = (raw: unknown, padrao: Level = 'A1'): Level =>
  typeof raw === 'string' && (LEVELS as readonly string[]).includes(raw) ? (raw as Level) : padrao

function storagePadrao(): Storage2D | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage
    }
  } catch {
    // Ambiente sem acesso a localStorage (SSR / modo privado restrito).
  }
  return null
}

/** Monta a `PautaAula` tipada da cena da mala de Connolly Station a partir de `PAUTA_MALA` e `curriculoEn`. */
export function montarPautaMala2D(): PautaAula {
  const porId = new Map(curriculoEn.itens.map(i => [i.id, i]))
  const palavras = PAUTA_MALA.palavras.map(id => {
    const it = porId.get(id)
    if (!it) return id
    return { orig: it.formas?.[0] ?? it.titulo, pt: it.pt ?? it.titulo, rom: '' }
  })
  const variacoes = PAUTA_MALA.registros.map(r => ({
    orig: r.frase,
    pt: r.quando,
    registro: r.quando,
  }))
  const itensCaderno: ItemCadernoAula[] = PAUTA_MALA.itensCaderno.map(id => {
    const it = porId.get(id)
    return {
      orig: it?.formas?.[0] ?? id,
      rom: '',
      pt: it?.pt ?? it?.titulo ?? id,
      nota: 'Vocabulário-chave da aula da mala em Connolly Station',
      item: id,
    }
  })
  return {
    id: PAUTA_MALA_ID,
    npc: 'ciaran',
    node: PAUTA_MALA.nos[0],
    noInicial: PAUTA_MALA.nos[0],
    beats: [...PAUTA_MALA.nos],
    done: 'ciaran:mala',
    concluidaQuando: [MALA.resolvida, 'ciaran:mala'],
    titulo: 'A mala esquecida em Connolly Station',
    funcao: PAUTA_MALA.funcao,
    palavras,
    gramatica: [...PAUTA_MALA.gramatica],
    variacoes,
    itensCaderno,
  }
}

let cacheCidadeDublin2D: CityContent | null = null
let cacheFichasDublin2D: Record<string, Ficha> | null = null

export function cidadeDublin2D(): CityContent {
  if (!cacheCidadeDublin2D) {
    cacheCidadeDublin2D = { ...dublin, pautas: [montarPautaMala2D()] }
  }
  return cacheCidadeDublin2D
}

export function fichasDublin2D(): Record<string, Ficha> {
  if (!cacheFichasDublin2D) {
    cacheFichasDublin2D = fichasDaCidade(cidadeDublin2D(), FICHAS_DUBLIN, CANONICAL_KNOWLEDGE.npcs)
  }
  return cacheFichasDublin2D
}

export function telemetriaVazia2D(): TelemetriaSessao2D {
  return {
    turnosTotais: 0,
    turnosApi: 0,
    turnosLocal: 0,
    custoUsdTotal: 0,
    custoUsdPorCena: {},
    porCena: {},
    custoUsdCenaMala: 0,
  }
}

function normalizarTelemetria(raw: unknown): TelemetriaSessao2D {
  const base = telemetriaVazia2D()
  if (!raw || typeof raw !== 'object') return base
  const o = raw as Partial<TelemetriaSessao2D>
  const numPos = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)
  const porCena: Record<string, CustoCena2D> = {}
  const custoUsdPorCena: Record<string, number> = {}
  if (o.porCena && typeof o.porCena === 'object') {
    for (const [k, v] of Object.entries(o.porCena)) {
      if (!v || typeof v !== 'object' || Object.hasOwn(Object.prototype, k)) continue
      const c = v as Partial<CustoCena2D>
      const usd = arred8(numPos(c.custoUsd))
      porCena[k] = {
        cena: typeof c.cena === 'string' && c.cena ? c.cena : k,
        turnos: Math.floor(numPos(c.turnos)),
        turnosApi: Math.floor(numPos(c.turnosApi)),
        turnosLocal: Math.floor(numPos(c.turnosLocal)),
        custoUsd: usd,
      }
      custoUsdPorCena[k] = usd
    }
  } else if (o.custoUsdPorCena && typeof o.custoUsdPorCena === 'object') {
    for (const [k, v] of Object.entries(o.custoUsdPorCena)) {
      if (Object.hasOwn(Object.prototype, k)) continue
      custoUsdPorCena[k] = arred8(numPos(v))
    }
  }
  return {
    turnosTotais: Math.floor(numPos(o.turnosTotais)),
    turnosApi: Math.floor(numPos(o.turnosApi)),
    turnosLocal: Math.floor(numPos(o.turnosLocal)),
    custoUsdTotal: arred8(numPos(o.custoUsdTotal)),
    custoUsdPorCena,
    porCena,
    custoUsdCenaMala: arred8(numPos(o.custoUsdCenaMala)),
  }
}

function normalizarPosMala(raw: unknown): ConversaPosMala2D {
  if (!raw || typeof raw !== 'object') return { realizada: false, turnos: 0, npcs: [], ultimoAssunto: '' }
  const o = raw as Partial<ConversaPosMala2D>
  return {
    realizada: Boolean(o.realizada),
    turnos: typeof o.turnos === 'number' && Number.isFinite(o.turnos) && o.turnos >= 0 ? Math.floor(o.turnos) : 0,
    npcs: Array.isArray(o.npcs) ? [...new Set(o.npcs.filter((x): x is string => typeof x === 'string' && x.length > 0))] : [],
    ultimoAssunto: typeof o.ultimoAssunto === 'string' ? o.ultimoAssunto : '',
  }
}

function lerSnapshot(storage: Storage2D | null, chave: string): SnapshotSessao2D | null {
  if (!storage) return null
  try {
    const bruto = storage.getItem(chave)
    if (!bruto) return null
    const parsed = JSON.parse(bruto) as Partial<SnapshotSessao2D> | null
    if (!parsed || parsed.v !== 1) return null
    return parsed as SnapshotSessao2D
  } catch {
    return null
  }
}

function criarGameDublin2D(nivel: Level, agora: number, snap?: SnapshotSessao2D | null): Game {
  const memory: Memory = {
    now: agora,
    freeExplore: true,
    ...(snap ? {
      hero: normalizeHero(snap.hero, 'dublin'),
      vocab: normalizeVocabStore(snap.vocab),
      profile: normalizeProfiles(snap.profile),
      diary: normalizeDiary(snap.diary),
      progress: {
        flags: Array.isArray(snap.flags) ? snap.flags.filter((f): f is string => typeof f === 'string') : [],
        boat: 'antes',
        evidence: Array.isArray(snap.evidence) ? snap.evidence : [],
        savedByChallenge: {},
        choiceReasons: {},
      },
      world: {
        dublin: {
          flags: Array.isArray(snap.flags) ? snap.flags.filter((f): f is string => typeof f === 'string') : [],
          npcMemory: snap.npcMemory ? cloneNpcMemoryMap(snap.npcMemory) : {},
          completedStorylets: Array.isArray(snap.completedStorylets) ? [...snap.completedStorylets] : [],
          attemptedNodes: [],
          challengeAssists: {},
        },
      },
    } : {}),
  }
  const g = newGame(cidadeDublin2D(), MAPA_DUBLIN_2D_LOGICO, nivel, memory, RPG_DUBLIN_2D)
  if (snap?.cenaLivre && typeof snap.cenaLivre === 'object') {
    const cenaLivre: Record<string, string> = {}
    for (const [npc, node] of Object.entries(snap.cenaLivre)) {
      if (typeof node === 'string' && node && !Object.hasOwn(Object.prototype, npc)) cenaLivre[npc] = node
    }
    if (Object.keys(cenaLivre).length) g.state.cenaLivre = cenaLivre
  }
  return g
}

/** Cria (ou restaura do `localStorage` isolado) uma sessão lógica 2D em Dublin. */
export function criarSessao2D(opts: OpcoesSessao2D = {}): Sessao2D {
  const agora = opts.agora ?? Date.now()
  const chaveStorage = opts.chaveStorage ?? CHAVE_STORAGE_2D
  const storage = opts.storage === undefined ? storagePadrao() : opts.storage
  const snap = opts.ignorarStorage ? null : lerSnapshot(storage, chaveStorage)
  const nivel = opts.nivel ? nivelValido(opts.nivel) : nivelValido(snap?.nivel, 'A1')
  const game = criarGameDublin2D(nivel, agora, snap)
  const partida = snap ? normalizarPartida(snap.partida) : partidaVazia()
  const pauta = montarPautaMala2D()
  const fichas = fichasDublin2D()
  const malaInspecionada = Boolean(snap?.malaInspecionada || has(game.state, FLAG_MALA_INSPECIONADA))
  const beatPauta = snap?.beatPauta && typeof snap.beatPauta.beatAtual === 'string'
    ? {
        pautaId: snap.beatPauta.pautaId || pauta.id,
        beatAtual: snap.beatPauta.beatAtual,
        beatResolvido: Boolean(snap.beatPauta.beatResolvido),
      }
    : null
  const notasEnsino: NotaEnsino2D[] = Array.isArray(snap?.notasEnsino)
    ? snap.notasEnsino.slice(-40).filter(n => n && typeof n.orig === 'string' && typeof n.nota === 'string')
    : []
  const historicoPorNpc: Record<string, MensagemConversa2D[]> = {}
  if (snap?.historicoPorNpc && typeof snap.historicoPorNpc === 'object') {
    for (const [npc, msgs] of Object.entries(snap.historicoPorNpc)) {
      if (Array.isArray(msgs) && !Object.hasOwn(Object.prototype, npc)) {
        historicoPorNpc[npc] = msgs.slice(-30)
      }
    }
  }
  return {
    cidade: 'dublin',
    lang: 'en',
    nivel,
    game,
    partida,
    pauta,
    fichas,
    chaveStorage,
    storage,
    malaInspecionada,
    beatPauta,
    aulaConcluida: Boolean(snap?.aulaConcluida || has(game.state, MALA.resolvida)),
    conversaPosMala: normalizarPosMala(snap?.conversaPosMala),
    notasEnsino,
    historicoPorNpc,
    telemetria: normalizarTelemetria(snap?.telemetria),
    sequenciaTurno: typeof snap?.sequenciaTurno === 'number' && Number.isFinite(snap.sequenciaTurno) ? Math.max(0, Math.floor(snap.sequenciaTurno)) : 0,
    atualizadoEm: snap?.atualizadoEm ?? agora,
  }
}

/** Persiste snapshot leve da sessão 2D no `storage` isolado (`jogo-idiomas-2d-dublin-v1`). */
export function salvarSessao2D(sessao: Sessao2D, agora = Date.now()): boolean {
  sessao.atualizadoEm = agora
  if (!sessao.storage) return false
  const s = sessao.game.state
  const snap: SnapshotSessao2D = {
    v: 1,
    nivel: sessao.nivel,
    flags: [...s.flags],
    cenaLivre: { ...(s.cenaLivre ?? {}) },
    hero: s.hero,
    vocab: s.vocab,
    evidence: s.evidence.slice(-200),
    profile: s.profile,
    npcMemory: s.npcMemory,
    completedStorylets: [...s.completedStorylets],
    diary: s.diary,
    partida: sessao.partida,
    malaInspecionada: sessao.malaInspecionada,
    beatPauta: sessao.beatPauta ? { ...sessao.beatPauta } : null,
    aulaConcluida: sessao.aulaConcluida,
    conversaPosMala: {
      ...sessao.conversaPosMala,
      npcs: [...sessao.conversaPosMala.npcs],
    },
    notasEnsino: sessao.notasEnsino.slice(-40),
    historicoPorNpc: Object.fromEntries(
      Object.entries(sessao.historicoPorNpc).map(([k, v]) => [k, v.slice(-30)]),
    ),
    telemetria: {
      ...sessao.telemetria,
      custoUsdPorCena: { ...sessao.telemetria.custoUsdPorCena },
      porCena: Object.fromEntries(Object.entries(sessao.telemetria.porCena).map(([k, v]) => [k, { ...v }])),
    },
    sequenciaTurno: sessao.sequenciaTurno,
    atualizadoEm: agora,
  }
  try {
    sessao.storage.setItem(sessao.chaveStorage, JSON.stringify(snap))
    return true
  } catch {
    return false
  }
}

/** Altera o nível CEFR da sessão 2D (`A1`, `A2` ou `B1`), sincronizando com `Game` e storage. */
export function trocarNivel2D(sessao: Sessao2D, nivel: Level, agora = Date.now()): Level {
  const validado = nivelValido(nivel, sessao.nivel)
  sessao.nivel = validado
  sessao.game.state.level = validado
  sessao.game.state.memoryRevision++
  salvarSessao2D(sessao, agora)
  return validado
}

/** Reinicia completamente a cena da mala no cliente 2D e limpa o save isolado. */
export function reiniciarCena2D(
  sessao: Sessao2D,
  opts: { nivel?: Level; agora?: number } = {},
): Sessao2D {
  const agora = opts.agora ?? Date.now()
  const nivel = opts.nivel ? nivelValido(opts.nivel, sessao.nivel) : sessao.nivel
  if (sessao.storage) {
    try {
      sessao.storage.removeItem(sessao.chaveStorage)
    } catch {
      // Ignora erro de storage ao limpar.
    }
  }
  sessao.nivel = nivel
  sessao.game = criarGameDublin2D(nivel, agora, null)
  sessao.partida = partidaVazia()
  sessao.malaInspecionada = false
  sessao.beatPauta = null
  sessao.aulaConcluida = false
  sessao.conversaPosMala = { realizada: false, turnos: 0, npcs: [], ultimoAssunto: '' }
  sessao.notasEnsino = []
  sessao.historicoPorNpc = {}
  sessao.telemetria = telemetriaVazia2D()
  sessao.sequenciaTurno = 0
  sessao.atualizadoEm = agora
  salvarSessao2D(sessao, agora)
  return sessao
}

/**
 * Interação direta com o objeto `mala-verde` na plataforma 2 de Connolly Station:
 * inspeciona a etiqueta `E. D. · Belfast 10:15 · recibo Moore Street`, registra descoberta
 * no diário do `Game` e grava vocabulário inicial no `vocab.ts` (idempotente).
 */
export function inspecionarMalaVerde(sessao: Sessao2D, agora = Date.now()): ResultadoInspecaoMala2D {
  const s = sessao.game.state
  const primeiraVez = !sessao.malaInspecionada && !has(s, FLAG_MALA_INSPECIONADA)
  sessao.malaInspecionada = true
  if (!s.flags.includes(FLAG_MALA_INSPECIONADA)) {
    s.flags.push(FLAG_MALA_INSPECIONADA)
  }
  s.diary = addDiaryEntry(
    s.diary,
    {
      id: ID_OBJETO_MALA_VERDE,
      city: 'dublin',
      kind: 'pista',
      title: 'Mala verde na plataforma 2',
      detail: `Etiqueta lida: ${MALA_VERDE_OBJETO.etiqueta}.`,
      place: MALA_VERDE_OBJETO.local,
    },
    agora,
  )

  const porId = new Map(curriculoEn.itens.map(i => [i.id, i]))
  const termosSalvos: { termo: string; pt: string; itemId: string }[] = []
  for (const itemId of MALA_VERDE_OBJETO.itensVocabInicial) {
    const item = porId.get(itemId)
    const termo = item?.formas?.[0] ?? itemId
    const pt = item?.pt ?? item?.titulo ?? termo
    saveWord(s.vocab, {
      lang: 'en',
      termo,
      pt,
      contexto: `inspeção da mala verde (${MALA_VERDE_OBJETO.etiqueta})`,
      fonte: 'quest',
      now: agora,
      saved: true,
      heard: false,
    })
    termosSalvos.push({ termo, pt, itemId })
  }
  if (estadoCenaMala(sessao).resolvida) marcarMalaResolvidaNoDiario2D(sessao)
  s.memoryRevision++
  salvarSessao2D(sessao, agora)
  return {
    primeiraVez,
    etiqueta: MALA_VERDE_OBJETO,
    termosSalvos,
    estado: estadoCenaMala(sessao),
  }
}

/** Acumula a telemetria de um turno (API vs local, `custoUsdTotal` e `custoUsdPorCena`). */
export function registrarTelemetriaTurno2D(
  sessao: Sessao2D,
  info: { cena: string; origem: 'api' | 'local'; custoUsd: number; posMala: boolean },
): TelemetriaSessao2D {
  const t = sessao.telemetria
  const usd = Number.isFinite(info.custoUsd) && info.custoUsd > 0 ? info.custoUsd : 0
  t.turnosTotais++
  if (info.origem === 'api') t.turnosApi++
  else t.turnosLocal++
  t.custoUsdTotal = arred8(t.custoUsdTotal + usd)
  if (!info.posMala) {
    t.custoUsdCenaMala = arred8(t.custoUsdCenaMala + usd)
  }
  const atual = t.porCena[info.cena] ?? {
    cena: info.cena,
    turnos: 0,
    turnosApi: 0,
    turnosLocal: 0,
    custoUsd: 0,
  }
  atual.turnos++
  if (info.origem === 'api') atual.turnosApi++
  else atual.turnosLocal++
  atual.custoUsd = arred8(atual.custoUsd + usd)
  t.porCena[info.cena] = atual
  t.custoUsdPorCena[info.cena] = atual.custoUsd
  return t
}

/** Registra uma nota de ensino/reformulação/correção vista na conversa (sem duplicar). */
export function registrarNotaEnsino2D(sessao: Sessao2D, nota: NotaEnsino2D): void {
  const orig = nota.orig.trim()
  const textoNota = nota.nota.trim()
  if (!orig && !textoNota) return
  const ja = sessao.notasEnsino.some(
    n => n.tipo === nota.tipo && n.orig.toLowerCase() === orig.toLowerCase() && n.nota === textoNota,
  )
  if (ja) return
  sessao.notasEnsino.push({ ...nota, orig, nota: textoNota })
  if (sessao.notasEnsino.length > 40) sessao.notasEnsino.splice(0, sessao.notasEnsino.length - 40)
}

/** Marca a pista da mala verde como resolvida no diário do `Game`. */
export function marcarMalaResolvidaNoDiario2D(sessao: Sessao2D): void {
  sessao.game.state.diary = resolveDiaryEntry(sessao.game.state.diary, ID_OBJETO_MALA_VERDE)
}

/** Projeção do estado da cena da mala sincronizado 100% com as flags reais do `Game`. */
export function estadoCenaMala(sessao: Sessao2D): EstadoCenaMala2D {
  const s = sessao.game.state
  const inspecionada = Boolean(sessao.malaInspecionada || has(s, FLAG_MALA_INSPECIONADA))
  const aberta = has(s, MALA.aberta)
  const investigando = has(s, MALA.investigar)
  const decidiu = has(s, MALA.decidiu)
  const pistaDono = has(s, MALA.pista)
  const devolvida = has(s, MALA.devolvida)
  const achados = has(s, MALA.achados)
  const resolvida = has(s, MALA.resolvida) || devolvida || achados
  const rota: EstadoCenaMala2D['rota'] = devolvida
    ? 'devolver-eoin'
    : achados
      ? 'achados-perdidos'
      : null
  const posMalaRealizada = Boolean(resolvida && sessao.conversaPosMala.realizada)

  let etapa: EtapaMala2D
  let objetivoAtual: string
  if (posMalaRealizada) {
    etapa = 'pos-mala'
    objetivoAtual = 'Cena concluída! Abra o Caderno ou continue conversando sobre o DART para Howth e Dublin.'
  } else if (resolvida) {
    etapa = 'resolvida'
    objetivoAtual = rota === 'devolver-eoin'
      ? 'Mala devolvida ao Eoin! Continue conversando com Ciarán ou Eoin sobre a viagem a Howth.'
      : 'Mala registrada nos Achados e Perdidos! Fale com Eoin ou continue conversando com Ciarán sobre Howth.'
  } else if (pistaDono) {
    etapa = 'pista-dono'
    objetivoAtual = 'Você descobriu que E. D. é Eoin Duffy. Encontre o Eoin e descreva a mala verde das 10:15 de Belfast.'
  } else if (investigando) {
    etapa = 'investigando'
    objetivoAtual = 'Pergunte à Maeve ou à Aoife quem é E. D. (recibo da Moore Street), ou volte ao Ciarán para registrar.'
  } else if (aberta) {
    etapa = 'aberta'
    objetivoAtual = 'Decida com Ciarán: procurar o dono ("I can find the owner.") ou registrar ("Lost and Found, please.").'
  } else if (inspecionada) {
    etapa = 'inspecionada'
    objetivoAtual = 'Etiqueta lida (E. D. · Belfast 10:15). Fale com Ciarán no balcão de Connolly Station.'
  } else {
    etapa = 'chegada'
    objetivoAtual = 'Inspecione a mala verde na plataforma 2 ou fale com Ciarán no balcão de Connolly Station.'
  }

  return {
    etapa,
    inspecionada,
    aberta,
    investigando,
    decidiu,
    pistaDono,
    devolvida,
    achados,
    resolvida,
    rota,
    posMalaDisponivel: resolvida,
    posMalaRealizada,
    objetivoAtual,
    etiqueta: MALA_VERDE_OBJETO,
  }
}
