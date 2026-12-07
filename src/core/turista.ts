// Simulador determinístico do turista do primeiro botão (issue #49 / #50).
// Módulo puro: sem DOM, three.js, áudio, rede, filesystem ou IA.
import {
  LEVELS,
  type CityContent,
  type Dialog,
  type Level,
  type Line,
  type Speaker,
  type Vec,
} from './types.ts'
import {
  TALK_RADIUS,
  boatVisible,
  catchable,
  choose,
  grab,
  has,
  newGame,
  npcPos,
  sayFree,
  setTarget,
  step,
  visibleChoices,
  type Game,
  type Phase,
} from './game.ts'
import { dist, isBlocked, type MapData } from './map.ts'
import {
  migrate,
  pedagogicalReward,
  sanitizeCityProgress,
  saveV,
  scoreEvidence,
  type CityProgress,
  type Skill,
} from './pedagogia.ts'
import type { RpgCatalog } from './rpg.ts'
import { cloneNpcMemoryMap, npcIsInteractive } from './storylets.ts'
import type { WorldDef } from './world.ts'

export type Estrategia = 'primeiro-botao' | 'segue-pista'

export type ResultadoMundo =
  | 'terminou-conversa'
  | 'iniciou-objetivo'
  | 'cumpriu-objetivo'
  | 'errou-sem-concluir'

export type Classificacao = 'ok' | 'observacao-editorial' | 'regressao'

export type NivelEvidenciaResumo = 'nenhuma' | 'exposicao-assistida' | 'demonstrada'

/** Propriedades internas de gabarito que NUNCA podem aparecer na visão do jogador. */
export const PROPRIEDADES_GABARITO = [
  'ok',
  'effect',
  'next',
  'set',
  'producoes',
  'decoy',
  'owner',
  'pista',
  'info',
  'reply',
  'reward',
  'cost',
] as const

export interface FalaVisivel {
  readonly quem: string
  readonly texto: string
  readonly traducao?: string
}

export interface OpcaoVisivel {
  readonly indice: number
  readonly texto: string
  readonly traducao?: string
}

export interface NpcVisivel {
  readonly id: string
  readonly nome: string
  readonly posicao: Readonly<Vec>
}

export interface PlacaVisivel {
  readonly texto: string
  readonly posicao: Readonly<Vec>
}

export interface BarcoVisivel {
  readonly posicao: Readonly<Vec>
  readonly direcao: Readonly<Vec>
  readonly movendo: boolean
  readonly alcancavel: boolean
}

/**
 * Contrato de visão estrita do jogador: expõe exclusivamente o que aparece na tela/praça,
 * sem nenhum campo interno de gabarito das escolhas ou dos barcos.
 */
export interface VisaoJogador {
  readonly cidade: string
  readonly idioma: string
  readonly nivel: Level
  readonly fase: Phase
  readonly tempo: number
  readonly posicaoJogador: Readonly<Vec>
  readonly carregando: boolean
  readonly conversandoCom: string | null
  readonly falas: readonly FalaVisivel[]
  readonly historicoFalas: readonly FalaVisivel[]
  readonly balao: FalaVisivel | null
  readonly opcoes: readonly OpcaoVisivel[]
  readonly npcsVisiveis: readonly NpcVisivel[]
  readonly placas: readonly PlacaVisivel[]
  readonly barcos: readonly BarcoVisivel[]
}

export type AcaoJogador =
  | { tipo: 'escolher'; indice: number }
  | { tipo: 'dizer'; texto: string; entrada?: 'escrita' | 'fala' }
  | { tipo: 'ir-para'; destino: Vec }
  | { tipo: 'pegar' }
  | { tipo: 'parar'; motivo?: string }

export type DecisorJogador = (visao: VisaoJogador) => AcaoJogador

export interface ResumoEvidencia {
  categoria: NivelEvidenciaResumo
  demonstradoTotal: number
  exposicaoTotal: number
  demonstradoPorSkill: Partial<Record<Skill, number>>
  exposicaoPorSkill: Partial<Record<Skill, number>>
  totalEvidencias: number
  recuperacoesPlenas: number
  reconhecimentosAssistidos: number
  texto: string
}

export interface ResultadoEncontro {
  id: string
  cidade: string
  nivel: Level
  npc: string
  estrategia: Estrategia
  resultado: ResultadoMundo
  evidencia: ResumoEvidencia
  erros: number
  classificacao: Classificacao
  motivoClassificacao: string
  persistiuNoSave: boolean
  objetivoDeclarado: boolean
  flagsFinais: string[]
  flagsPersistidas: string[]
  interrompidoPorGuarda: boolean
  motivoParada?: string
  dependeDePista: boolean
  grupoContrastante?: string
  descricao?: string
}

export interface EncontroAlvo {
  id?: string
  npcId: string
  nome: string
  flagsConclusao: string[]
  flagsInicio?: string[]
  dependeDePista?: boolean
  grupoContrastante?: string
  descricao?: string
}

export interface OpcoesSimulacao {
  now?: number
  dt?: number
  maxTempo?: number
  maxTurnosDialogo?: number
  rpg?: RpgCatalog
  aoObservarVisao?: (visao: VisaoJogador) => void
}

export interface RegraRoteiroHumano {
  /** Todas estas substrings (case-insensitive) devem aparecer nas falas visíveis do turno. */
  quandoFalaContem?: readonly string[]
  /** Nenhuma destas substrings pode aparecer nas falas visíveis do turno. */
  quandoFalaNaoContem?: readonly string[]
  /** Escolhe a primeira opção visível cujo texto contenha esta substring. */
  escolherTextoContem?: string
  /** Responde com produção própria via `sayFree`. */
  dizerTexto?: string
  entrada?: 'escrita' | 'fala'
}

export interface AcaoExploracaoBarco {
  readonly tipo: 'resgatar-barco-em-movimento'
  /** Texto da placa de direção lida no mapa (ex.: 'Martinstor'). */
  readonly placaDestino: string
  /** Palavras de pista que confirmam direção nas falas visíveis. */
  readonly pistasDirecao?: readonly string[]
}

export interface CenarioCuradoDados {
  readonly id: string
  readonly titulo: string
  readonly cidade: string
  readonly npc: string
  readonly nomeNpc: string
  readonly flagsConclusao: readonly string[]
  readonly flagsInicio?: readonly string[]
  readonly dependeDePista?: boolean
  readonly grupoContrastante?: string
  readonly descricao: string
  /** Regras de diálogo avaliadas exclusivamente sobre `VisaoJogador` (sem gabarito). */
  readonly regrasDialogo: readonly RegraRoteiroHumano[]
  /** Ação opcional de exploração pós-diálogo (ex.: resgatar barco em movimento). */
  readonly exploracao?: AcaoExploracaoBarco
}

export interface CenaDados {
  id: string
  cidade: string
  idioma: string
  npc: string
  nomeNpc?: string
  niveis?: Level[]
  dialog: Partial<Record<Level, Dialog>>
  noInicial: string
  flagConclusao?: string
  dependeDePista: boolean
  grupoContrastante?: string
  descricao?: string
  roteiroHumano?: RegraRoteiroHumano[]
}

export interface EncomendaDados {
  v: 1
  nome: string
  descricao?: string
  cenas: CenaDados[]
}

const DEFAULT_NOW = 1000
const DEFAULT_DT = 1 / 30
const DEFAULT_MAX_TEMPO = 120
const DEFAULT_MAX_TURNOS_DIALOGO = 30
const GABARITO_SET = new Set<string>(PROPRIEDADES_GABARITO)

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj)
    for (const v of Object.values(obj as Record<string, unknown>)) {
      deepFreeze(v)
    }
  }
  return obj
}

/** Audita recursivamente um objeto para garantir ausência total de propriedades de gabarito. */
export function auditarIsolamentoVisao(valor: unknown, caminho = 'visao'): string[] {
  const violacoes: string[] = []
  if (!valor || typeof valor !== 'object') return violacoes
  if (Array.isArray(valor)) {
    valor.forEach((item, i) => {
      violacoes.push(...auditarIsolamentoVisao(item, `${caminho}[${i}]`))
    })
    return violacoes
  }
  for (const [chave, sub] of Object.entries(valor as Record<string, unknown>)) {
    const subPath = `${caminho}.${chave}`
    if (GABARITO_SET.has(chave)) violacoes.push(subPath)
    violacoes.push(...auditarIsolamentoVisao(sub, subPath))
  }
  return violacoes
}

function nomeFalante(g: Game, who: Speaker): string {
  return g.city.speakers[who] ?? who
}

function toFalaVisivel(g: Game, l: Line, comTraducao: boolean): FalaVisivel {
  return comTraducao
    ? { quem: nomeFalante(g, l.who), texto: l.de, traducao: l.pt }
    : { quem: nomeFalante(g, l.who), texto: l.de }
}

/** Constrói snapshot imutável e isolado com apenas o que o jogador vê/tem disponível. */
export function construirVisaoJogador(g: Game, historico: readonly FalaVisivel[]): VisaoJogador {
  const s = g.state
  const comTraducao = g.city.tuning[s.level].gloss === 'sempre'

  const falas: FalaVisivel[] = s.shown.map(l => toFalaVisivel(g, l, comTraducao))
  const balao: FalaVisivel | null = s.bubble ? toFalaVisivel(g, s.bubble.line, comTraducao) : null

  const opcoes: OpcaoVisivel[] = visibleChoices(g).map((c, indice) => (
    comTraducao
      ? { indice, texto: c.de, traducao: c.pt }
      : { indice, texto: c.de }
  ))

  const npcsVisiveis: NpcVisivel[] = []
  if (g.city.lostItem) {
    const pos = npcPos(g, 'lena')
    npcsVisiveis.push({ id: 'lena', nome: g.city.speakers.lena ?? 'Lena', posicao: { x: pos.x, z: pos.z } })
  }
  for (const n of g.city.npcs) {
    if (!has(s, n.if)) continue
    npcsVisiveis.push({
      id: n.id,
      nome: g.city.speakers[n.who] ?? n.id,
      posicao: npcPos(g, n.id),
    })
  }

  const placas: PlacaVisivel[] = g.map.labels.map(lb => ({
    texto: lb.text,
    posicao: { x: lb.at.x, z: lb.at.z },
  }))

  const pegavel = catchable(g)
  const barcos: BarcoVisivel[] = s.boats
    .filter(b => !b.checked && boatVisible(g, b))
    .map(b => ({
      posicao: { x: b.pos.x, z: b.pos.z },
      direcao: { x: b.dir.x, z: b.dir.z },
      movendo: b.moving,
      alcancavel: pegavel?.id === b.id,
    }))

  return deepFreeze({
    cidade: g.city.id,
    idioma: g.city.lang,
    nivel: s.level,
    fase: s.phase,
    tempo: Math.round(s.t * 1000) / 1000,
    posicaoJogador: { x: s.player.x, z: s.player.z },
    carregando: s.carrying,
    conversandoCom: s.talking,
    falas,
    historicoFalas: historico.map(h => (h.traducao !== undefined ? { quem: h.quem, texto: h.texto, traducao: h.traducao } : { quem: h.quem, texto: h.texto })),
    balao,
    opcoes,
    npcsVisiveis,
    placas,
    barcos,
  })
}

function linhaLivre(map: MapData, a: Vec, b: Vec, evitar: Vec[]): boolean {
  const d = dist(a, b)
  const passos = Math.max(1, Math.ceil(d / 0.5))
  for (let i = 1; i < passos; i++) {
    const t = i / passos
    const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
    if (isBlocked(map, p)) return false
    if (evitar.some(e => dist(p, e) < TALK_RADIUS + 0.35)) return false
  }
  return true
}

/**
 * Planejador simples em grade (1m) sobre `isBlocked` para gerar waypoints caminháveis
 * que são percorridos integralmente por `setTarget` + `step` (sem teleporte).
 */
export function calcularCaminho(map: MapData, origem: Vec, destino: Vec, evitar: Vec[] = []): Vec[] {
  if (dist(origem, destino) < 0.25) return [{ x: destino.x, z: destino.z }]
  if (!isBlocked(map, destino) && linhaLivre(map, origem, destino, evitar)) {
    return [{ x: destino.x, z: destino.z }]
  }

  const buscar = (comEvitar: Vec[]): Vec[] | null => {
    const minX = Math.ceil(map.bounds.minX + 1)
    const maxX = Math.floor(map.bounds.maxX - 1)
    const minZ = Math.ceil(map.bounds.minZ + 1)
    const maxZ = Math.floor(map.bounds.maxZ - 1)
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)))
    const sx = clamp(origem.x, minX, maxX)
    const sz = clamp(origem.z, minZ, maxZ)
    const gx = clamp(destino.x, minX, maxX)
    const gz = clamp(destino.z, minZ, maxZ)
    const key = (x: number, z: number) => `${x},${z}`

    const livreCelula = (x: number, z: number) => {
      if (x < minX || x > maxX || z < minZ || z > maxZ) return false
      const p = { x, z }
      if (isBlocked(map, p)) return false
      if (dist(p, destino) <= TALK_RADIUS) return true
      return !comEvitar.some(e => dist(p, e) < TALK_RADIUS + 0.35)
    }

    const startKey = key(sx, sz)
    const visited = new Set<string>([startKey])
    const parent = new Map<string, string>()
    const fila: Array<{ x: number; z: number }> = [{ x: sx, z: sz }]
    let achou: { x: number; z: number } | null = null
    let melhorDist = Infinity
    let melhorCelula: { x: number; z: number } | null = null

    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [1, -1], [-1, 1], [-1, -1],
    ]

    let head = 0
    while (head < fila.length) {
      const cur = fila[head++]
      const d = dist(cur, destino)
      if (d < melhorDist) {
        melhorDist = d
        melhorCelula = cur
      }
      if ((cur.x === gx && cur.z === gz) || d < 1.2) {
        achou = cur
        break
      }
      for (const [dx, dz] of dirs) {
        const nx = cur.x + dx
        const nz = cur.z + dz
        const nk = key(nx, nz)
        if (visited.has(nk) || !livreCelula(nx, nz)) continue
        if (dx !== 0 && dz !== 0 && (!livreCelula(cur.x + dx, cur.z) || !livreCelula(cur.x, cur.z + dz))) continue
        visited.add(nk)
        parent.set(nk, key(cur.x, cur.z))
        fila.push({ x: nx, z: nz })
      }
    }

    const fim = achou ?? melhorCelula
    if (!fim) return null
    const rev: Vec[] = []
    let k: string | undefined = key(fim.x, fim.z)
    while (k && k !== startKey) {
      const [xs, zs] = k.split(',')
      rev.push({ x: Number(xs), z: Number(zs) })
      k = parent.get(k)
    }
    rev.reverse()
    if (!isBlocked(map, destino)) rev.push({ x: destino.x, z: destino.z })
    return rev.length ? rev : [{ x: destino.x, z: destino.z }]
  }

  return buscar(evitar) ?? buscar([]) ?? [{ x: destino.x, z: destino.z }]
}

/** Resume a evidência concedida segundo `scoreEvidence` e `pedagogicalReward` (regra pedagógica 3). */
export function resumirEvidencia(g: Game): ResumoEvidencia {
  const reward = pedagogicalReward(g.state.evidence, g.city.lang)
  const demonstradoPorSkill = { ...reward.demonstradoPorSkill }
  const exposicaoPorSkill = { ...reward.exposicaoPorSkill }
  const demonstradoTotal = Math.round(
    Object.values(demonstradoPorSkill).reduce((acc, v) => acc + (v ?? 0), 0) * 100,
  ) / 100
  const exposicaoTotal = Math.round(
    Object.values(exposicaoPorSkill).reduce((acc, v) => acc + (v ?? 0), 0) * 100,
  ) / 100

  let categoria: NivelEvidenciaResumo
  let texto: string
  if (demonstradoTotal > 0) {
    categoria = 'demonstrada'
    const partes = Object.entries(demonstradoPorSkill)
      .filter(([, v]) => (v ?? 0) > 0)
      .map(([k, v]) => `${k}:${v}`)
    texto = `demonstrada (${partes.join(', ')})`
  } else if (reward.totalEvidencias > 0 || exposicaoTotal > 0) {
    categoria = 'exposicao-assistida'
    // Verifica diretamente via scoreEvidence se houve só exposição/assistência.
    const assistidas = g.state.evidence.filter(e => scoreEvidence(e).nivel === 'reconhecimento-assistido').length
    const exp = g.state.evidence.filter(e => scoreEvidence(e).nivel === 'exposicao').length
    texto = assistidas > 0
      ? `exposicao-assistida (0 dem, ${assistidas} assist)`
      : `exposicao-assistida (0 dem, ${exp} exp)`
  } else {
    categoria = 'nenhuma'
    texto = 'nenhuma (0 dem)'
  }

  return {
    categoria,
    demonstradoTotal,
    exposicaoTotal,
    demonstradoPorSkill,
    exposicaoPorSkill,
    totalEvidencias: reward.totalEvidencias,
    recuperacoesPlenas: reward.recuperacoesPlenas,
    reconhecimentosAssistidos: reward.reconhecimentosAssistidos,
    texto,
  }
}

/** Persiste o estado da visita com `saveV` + `migrate` + `sanitizeCityProgress` para conferir o que sobrevive no save v3 (`progresso` + `world`). */
export function verificarPersistenciaNoSave(g: Game, now = DEFAULT_NOW): {
  progressoSalvo: CityProgress
  flagsPersistidas: string[]
  storyletsPersistidos: string[]
} {
  const s = g.state
  const rawProgress: CityProgress = {
    flags: [...s.flags],
    boat: s.boat === 'devolvido' ? 'devolvido' : 'antes',
    evidence: s.evidence.map(e => ({ ...e, assists: [...e.assists] })),
    savedByChallenge: Object.fromEntries(
      Object.entries(s.savedByChallenge).map(([k, v]) => [k, [...v]]),
    ),
    choiceReasons: {},
    challengeAssists: Object.fromEntries(
      Object.entries(s.challengeAssists).map(([k, v]) => [k, [...v]]),
    ),
  }
  const hasWorldData = s.flags.length > 0 || s.completedStorylets.length > 0 || Object.keys(s.npcMemory).length > 0
  const serialized = saveV({
    visitas: 1,
    lenaAmiga: s.flags.includes('devolvido') || s.flags.includes('amiga'),
    lex: s.lex,
    hero: s.hero,
    level: s.level,
    profile: s.profile,
    vocab: s.vocab,
    progresso: { [g.city.id]: rawProgress },
    ...(hasWorldData ? {
      world: {
        [g.city.id]: {
          flags: [...s.flags],
          completedStorylets: [...s.completedStorylets],
          npcMemory: cloneNpcMemoryMap(s.npcMemory),
          ...(s.attemptedNodes.length ? { attemptedNodes: [...s.attemptedNodes] } : {}),
          ...(Object.keys(s.challengeAssists).length ? {
            challengeAssists: Object.fromEntries(Object.entries(s.challengeAssists).map(([k, v]) => [k, [...v]])),
          } : {}),
        },
      },
    } : {}),
    ...(s.diary.entries.length > 0 ? { diary: s.diary } : {}),
    ...(Object.keys(s.orders).length > 0 ? { orders: s.orders } : {}),
  })
  const restored = migrate(serialized, { defaultLang: g.city.lang, now })
  const progressoSalvo = sanitizeCityProgress(restored.progresso[g.city.id])
  const storyletsPersistidos = [...(restored.world?.[g.city.id]?.completedStorylets ?? [])]
  return { progressoSalvo, flagsPersistidas: [...progressoSalvo.flags], storyletsPersistidos }
}

function classificarResultadoMundo(
  g: Game,
  alvo: EncontroAlvo,
  flagsPersistidas: string[],
  interrompidoPorGuarda: boolean,
): { resultado: ResultadoMundo; persistiuNoSave: boolean } {
  const s = g.state
  const flagsConclusao = alvo.flagsConclusao
  const flagsInicio = alvo.flagsInicio ?? []

  const cumpriuNoEstado = flagsConclusao.length > 0 && flagsConclusao.some(f => s.flags.includes(f))
  const persistiuObjetivo = flagsConclusao.length > 0 && flagsConclusao.some(f => s.flags.includes(f) && flagsPersistidas.includes(f))

  if (interrompidoPorGuarda || s.phase === 'dialogo') return { resultado: 'errou-sem-concluir', persistiuNoSave: false }
  if (cumpriuNoEstado && persistiuObjetivo) {
    return { resultado: 'cumpriu-objetivo', persistiuNoSave: true }
  }
  if (s.stats.mistakes > 0 || interrompidoPorGuarda) {
    return { resultado: 'errou-sem-concluir', persistiuNoSave: false }
  }
  if (cumpriuNoEstado) return { resultado: 'errou-sem-concluir', persistiuNoSave: false }
  const iniciouBarco = g.city.lostItem && alvo.npcId === 'lena' && (s.boat === 'pego' || s.flags.includes('ajudando'))
  const iniciouPorFlag = flagsInicio.some(f => s.flags.includes(f))
  if (iniciouBarco || iniciouPorFlag || s.phase === 'regata') {
    return { resultado: 'iniciou-objetivo', persistiuNoSave: false }
  }
  return { resultado: 'terminou-conversa', persistiuNoSave: false }
}

function criarJogoNovo(city: CityContent, map: MapData, level: Level, opts: OpcoesSimulacao): Game {
  const now = opts.now ?? DEFAULT_NOW
  const save = migrate(null, { defaultLang: city.lang, now })
  return newGame(
    city,
    map,
    level,
    {
      lenaAmiga: save.lenaAmiga,
      hero: save.hero,
      profile: save.profile,
      vocab: save.vocab,
      progress: save.progresso[city.id],
      now,
    },
    opts.rpg,
  )
}

function outrosNpcsParaEvitar(g: Game, npcAlvoId: string): Vec[] {
  const lista: Vec[] = []
  if (g.city.lostItem && npcAlvoId !== 'lena') lista.push(npcPos(g, 'lena'))
  for (const n of g.city.npcs) {
    if (n.id !== npcAlvoId && npcIsInteractive(g.city, n)) lista.push(npcPos(g, n.id))
  }
  return lista
}

function registrarFalasHistorico(g: Game, historico: FalaVisivel[], vistos: Set<string>) {
  const comTraducao = g.city.tuning[g.state.level].gloss === 'sempre'
  const add = (l: Line) => {
    const chave = `${l.who}:${l.de}`
    if (vistos.has(chave)) return
    vistos.add(chave)
    historico.push(toFalaVisivel(g, l, comTraducao))
  }
  for (const l of g.state.shown) add(l)
  if (g.state.bubble) add(g.state.bubble.line)
}

/**
 * Simula uma primeira visita clicando sempre na primeira opção visível (`visibleChoices(g)[0]`).
 * Caminha até o NPC por transições reais (`setTarget` + `step`) e aplica guarda determinística
 * contra loop infinito caso o primeiro botão dispare erro sem avançar o nó.
 */
export function simularPrimeiroBotao(
  city: CityContent,
  map: MapData,
  level: Level,
  alvo: EncontroAlvo,
  opts: OpcoesSimulacao = {},
): ResultadoEncontro {
  const dt = opts.dt ?? DEFAULT_DT
  const maxTempo = opts.maxTempo ?? DEFAULT_MAX_TEMPO
  const maxTurnos = opts.maxTurnosDialogo ?? DEFAULT_MAX_TURNOS_DIALOGO
  const now = opts.now ?? DEFAULT_NOW

  const g = criarJogoNovo(city, map, level, opts)
  const evitar = outrosNpcsParaEvitar(g, alvo.npcId)
  let interrompidoPorGuarda = false
  let motivoParada: string | undefined

  // 1) Caminha até o NPC alvo usando apenas transições reais (setTarget + step).
  let waypoints: Vec[] = []
  let ultimoAlvoPos: Vec | null = null
  let entrouEmDialogo = false
  let semProgressoPassos = 0

  const lerFase = (): Phase => g.state.phase
  while (g.state.t < maxTempo && lerFase() !== 'dialogo') {
    const alvoPos = npcPos(g, alvo.npcId)
    if (!ultimoAlvoPos || dist(ultimoAlvoPos, alvoPos) > 1.0 || waypoints.length === 0) {
      waypoints = calcularCaminho(map, g.state.player, alvoPos, evitar)
      ultimoAlvoPos = { x: alvoPos.x, z: alvoPos.z }
    }
    while (waypoints.length > 1 && dist(g.state.player, waypoints[0]) < 0.7) {
      waypoints.shift()
    }
    const posAntes = { x: g.state.player.x, z: g.state.player.z }
    setTarget(g, waypoints[0] ?? alvoPos)
    step(g, dt)
    if (lerFase() === 'dialogo') {
      entrouEmDialogo = true
      break
    }
    if (dist(posAntes, g.state.player) < 1e-4) {
      semProgressoPassos++
      if (semProgressoPassos > 45) {
        interrompidoPorGuarda = true
        motivoParada = `caminho obstruído até ${alvo.npcId}`
        break
      }
    } else {
      semProgressoPassos = 0
    }
  }
  if (lerFase() === 'dialogo') entrouEmDialogo = true

  if (!entrouEmDialogo && !interrompidoPorGuarda) {
    interrompidoPorGuarda = true
    motivoParada = `não alcançou ${alvo.npcId} dentro do tempo limite`
  }

  if (entrouEmDialogo && g.state.talking !== alvo.npcId) {
    interrompidoPorGuarda = true
    motivoParada = 'abriu diálogo de outro NPC'
  }

  // 2) No diálogo, toca sempre visibleChoices(g)[0] com guarda determinística.
  const estadosVistos = new Set<string>()
  let turnos = 0
  while (!interrompidoPorGuarda && g.state.phase === 'dialogo' && turnos < maxTurnos) {
    const cs = visibleChoices(g)
    if (cs.length === 0) {
      interrompidoPorGuarda = true
      motivoParada = 'nó sem escolhas visíveis'
      break
    }
    const assinatura = `${g.state.node}|${g.state.usedInfo.join(',')}|${cs.map(c => c.de).join('|')}`
    if (estadosVistos.has(assinatura)) {
      interrompidoPorGuarda = true
      motivoParada = `ciclo detectado no nó ${g.state.node}`
      break
    }
    estadosVistos.add(assinatura)

    const nodeAntes = g.state.node
    const mistakesAntes = g.state.stats.mistakes
    const opcoesAntes = cs.map(c => c.de).join('|')
    choose(g, cs[0])
    turnos++

    if (g.state.stats.mistakes > mistakesAntes) {
      const opcoesDepois = visibleChoices(g).map(c => c.de).join('|')
      if (g.state.phase === 'dialogo' && g.state.node === nodeAntes && opcoesDepois === opcoesAntes) {
        interrompidoPorGuarda = true
        motivoParada = `1º botão disparou erro sem avançar no nó ${nodeAntes}`
        break
      }
    }
  }
  if (g.state.phase === 'dialogo' && turnos >= maxTurnos) {
    interrompidoPorGuarda = true
    motivoParada = 'limite de turnos de diálogo atingido'
  }

  const { flagsPersistidas } = verificarPersistenciaNoSave(g, now)
  const { resultado, persistiuNoSave } = classificarResultadoMundo(g, alvo, flagsPersistidas, interrompidoPorGuarda)
  const evidencia = resumirEvidencia(g)

  return {
    id: alvo.id ?? `${city.id}:${alvo.npcId}:${level}`,
    cidade: city.id,
    nivel: level,
    npc: alvo.npcId,
    estrategia: 'primeiro-botao',
    resultado,
    evidencia,
    erros: g.state.stats.mistakes,
    classificacao: 'ok',
    motivoClassificacao: '',
    persistiuNoSave,
    objetivoDeclarado: alvo.flagsConclusao.length > 0,
    flagsFinais: [...g.state.flags],
    flagsPersistidas,
    interrompidoPorGuarda,
    motivoParada,
    dependeDePista: Boolean(alvo.dependeDePista),
    grupoContrastante: alvo.grupoContrastante,
    descricao: alvo.descricao,
  }
}

/**
 * Simula um visitante `segue-pista` que decide exclusivamente sobre `VisaoJogador`
 * (sem jamais receber `Game`, `Choice`, `Boat` ou gabarito interno).
 */
export function simularSeguePista(
  city: CityContent,
  map: MapData,
  level: Level,
  alvo: EncontroAlvo,
  decisor: DecisorJogador,
  opts: OpcoesSimulacao = {},
): ResultadoEncontro {
  const dt = opts.dt ?? DEFAULT_DT
  const maxTempo = opts.maxTempo ?? DEFAULT_MAX_TEMPO
  const maxTurnos = opts.maxTurnosDialogo ?? DEFAULT_MAX_TURNOS_DIALOGO
  const now = opts.now ?? DEFAULT_NOW

  const g = criarJogoNovo(city, map, level, opts)
  const historico: FalaVisivel[] = []
  const falasVistas = new Set<string>()
  const evitar = outrosNpcsParaEvitar(g, alvo.npcId)

  let interrompidoPorGuarda = false
  let motivoParada: string | undefined
  let turnosDialogo = 0
  let abriuDialogo = false
  let waypoints: Vec[] = []
  let ultimoDestino: Vec | null = null
  const estadosDialogo = new Set<string>()

  while (g.state.t < maxTempo && turnosDialogo < maxTurnos) {
    if (g.state.phase === 'dialogo') {
      if (g.state.talking !== alvo.npcId) {
        interrompidoPorGuarda = true
        motivoParada = 'abriu diálogo de outro NPC'
        break
      }
      abriuDialogo = true
    }
    registrarFalasHistorico(g, historico, falasVistas)

    // Encerra naturalmente ao cumprir objetivo fora de diálogo, chegar em 'fim' ou fechar conversa sem objetivo.
    if (g.state.phase === 'fim') break
    if (g.state.phase !== 'dialogo' && alvo.flagsConclusao.length > 0 && alvo.flagsConclusao.some(f => g.state.flags.includes(f))) {
      break
    }
    if (g.state.phase !== 'dialogo' && abriuDialogo && alvo.flagsConclusao.length === 0) {
      break
    }

    const visao = construirVisaoJogador(g, historico)
    if (opts.aoObservarVisao) opts.aoObservarVisao(visao)

    const acao = decisor(visao)
    if (acao.tipo === 'parar') {
      interrompidoPorGuarda = true
      motivoParada = acao.motivo ?? 'roteiro interrompido antes de terminar'
      break
    }

    if (g.state.phase === 'dialogo') {
      const cs = visibleChoices(g)
      const assinatura = `${g.state.node}|${g.state.usedInfo.join(',')}|${cs.map(c => c.de).join('|')}|${acao.tipo}`
      if (estadosDialogo.has(assinatura)) {
        interrompidoPorGuarda = true
        motivoParada = `ciclo de decisão no nó ${g.state.node}`
        break
      }
      estadosDialogo.add(assinatura)

      const mistakesAntes = g.state.stats.mistakes
      if (acao.tipo === 'escolher') {
        const c = cs[acao.indice]
        if (!c) {
          interrompidoPorGuarda = true
          motivoParada = `índice de escolha inválido: ${acao.indice}`
          break
        }
        choose(g, c)
      } else if (acao.tipo === 'dizer') {
        const casou = sayFree(g, acao.texto, acao.entrada ?? 'escrita')
        if (!casou) {
          interrompidoPorGuarda = true
          motivoParada = `fala livre não reconhecida: "${acao.texto}"`
          break
        }
      } else {
        interrompidoPorGuarda = true
        motivoParada = `ação "${acao.tipo}" inválida durante diálogo`
        break
      }
      turnosDialogo++
      if (g.state.stats.mistakes > mistakesAntes) {
        interrompidoPorGuarda = true
        motivoParada = `decisor segue-pista errou no nó ${g.state.node}`
        break
      }
      continue
    }

    // Fase explorar / regata
    if (acao.tipo === 'pegar') {
      const ok = grab(g)
      if (!ok && g.state.stats.mistakes > 0) {
        interrompidoPorGuarda = true
        motivoParada = 'tentou pegar barco errado'
        break
      }
      step(g, dt)
      continue
    }
    if (acao.tipo === 'ir-para') {
      const dest = acao.destino
      if (!ultimoDestino || dist(ultimoDestino, dest) > 0.8 || waypoints.length === 0) {
        waypoints = calcularCaminho(map, g.state.player, dest, evitar)
        ultimoDestino = { x: dest.x, z: dest.z }
      }
      while (waypoints.length > 1 && dist(g.state.player, waypoints[0]) < 0.7) {
        waypoints.shift()
      }
      setTarget(g, waypoints[0] ?? dest)
      step(g, dt)
      continue
    }

    // Ação de diálogo recebida fora de diálogo -> avança um passo com guarda.
    step(g, dt)
  }

  if (!abriuDialogo || (g.state.phase === 'dialogo' && turnosDialogo >= maxTurnos)) {
    interrompidoPorGuarda = true
    motivoParada ??= 'limite de turnos ou encontro não alcançado'
  }
  if (g.state.t >= maxTempo && g.state.phase !== 'fim' && !(alvo.flagsConclusao.some(f => g.state.flags.includes(f)))) {
    interrompidoPorGuarda = true
    motivoParada = 'tempo limite da simulação atingido'
  }

  const { flagsPersistidas } = verificarPersistenciaNoSave(g, now)
  const { resultado, persistiuNoSave } = classificarResultadoMundo(g, alvo, flagsPersistidas, interrompidoPorGuarda)
  const evidencia = resumirEvidencia(g)

  return {
    id: alvo.id ?? `${city.id}:${alvo.npcId}:${level}`,
    cidade: city.id,
    nivel: level,
    npc: alvo.npcId,
    estrategia: 'segue-pista',
    resultado,
    evidencia,
    erros: g.state.stats.mistakes,
    classificacao: 'ok',
    motivoClassificacao: '',
    persistiuNoSave,
    objetivoDeclarado: alvo.flagsConclusao.length > 0,
    flagsFinais: [...g.state.flags],
    flagsPersistidas,
    interrompidoPorGuarda,
    motivoParada,
    dependeDePista: Boolean(alvo.dependeDePista),
    grupoContrastante: alvo.grupoContrastante,
    descricao: alvo.descricao,
  }
}

/** Lista todos os encontros jogáveis em primeira visita de uma cidade. */
export function listarEncontrosCidade(city: CityContent): EncontroAlvo[] {
  const alvos: EncontroAlvo[] = []
  if (city.lostItem) {
    alvos.push({
      npcId: 'lena',
      nome: city.speakers.lena ?? 'Lena',
      flagsConclusao: ['devolvido'],
      flagsInicio: ['ajudando'],
      dependeDePista: false,
    })
  }
  for (const n of city.npcs) {
    if (!npcIsInteractive(city, n)) continue
    const fimFlags = (city.challenges ?? [])
      .filter(ch => ch.contexto.npc === n.id)
      .flatMap(ch => ch.contexto.fimFlags ?? [])
    const flagsConclusao = [...new Set([...(n.done ? [n.done] : []), ...fimFlags])]
    alvos.push({
      npcId: n.id,
      nome: city.speakers[n.who] ?? n.id,
      flagsConclusao,
      flagsInicio: [],
      dependeDePista: false,
    })
  }
  return alvos
}

/** Varre todas as cidades e níveis do mundo com o visitante `primeiro-botao`. */
export function varrerMundoPrimeiroBotao(
  world: WorldDef,
  niveis: readonly Level[] = LEVELS,
  opts: OpcoesSimulacao = {},
): ResultadoEncontro[] {
  const resultados: ResultadoEncontro[] = []
  for (const { content, map } of Object.values(world.cities)) {
    const encontros = listarEncontrosCidade(content)
    for (const nivel of niveis) {
      for (const alvo of encontros) {
        resultados.push(simularPrimeiroBotao(content, map, nivel, alvo, opts))
      }
    }
  }
  return classificarResultados(resultados)
}

/** Avalia regras de diálogo puramente sobre as falas e opções visíveis em `VisaoJogador`. */
function avaliarRegrasDialogo(visao: VisaoJogador, regras: readonly RegraRoteiroHumano[]): AcaoJogador | null {
  const textoFalas = visao.falas.map(f => f.texto).join(' ').toLowerCase()
  for (const regra of regras) {
    const temTodos = (regra.quandoFalaContem ?? []).every(s => textoFalas.includes(s.toLowerCase()))
    const temProibido = (regra.quandoFalaNaoContem ?? []).some(s => textoFalas.includes(s.toLowerCase()))
    if (!temTodos || temProibido) continue

    if (regra.dizerTexto) {
      return { tipo: 'dizer', texto: regra.dizerTexto, entrada: regra.entrada ?? 'escrita' }
    }
    if (regra.escolherTextoContem) {
      const agulha = regra.escolherTextoContem.toLowerCase()
      const op = visao.opcoes.find(o => o.texto.toLowerCase().includes(agulha))
      if (op) return { tipo: 'escolher', indice: op.indice }
    }
  }
  return null
}

/** Cria decisor humano puramente baseado em regras sobre o texto visível em `VisaoJogador`. */
export function criarDecisorPorRegras(regras: readonly RegraRoteiroHumano[], npcAlvo?: string): DecisorJogador {
  return (visao: VisaoJogador): AcaoJogador => {
    if (visao.fase === 'explorar') {
      const alvo = (npcAlvo ? visao.npcsVisiveis.find(n => n.id === npcAlvo) : undefined) ?? visao.npcsVisiveis[0]
      if (!alvo) return { tipo: 'parar', motivo: 'nenhum NPC visível' }
      return { tipo: 'ir-para', destino: { x: alvo.posicao.x, z: alvo.posicao.z } }
    }
    if (visao.fase !== 'dialogo') return { tipo: 'parar' }

    return avaliarRegrasDialogo(visao, regras)
      ?? { tipo: 'parar', motivo: 'nenhuma regra de roteiro humano casou com as falas visíveis' }
  }
}

/**
 * Cria decisor humano para um cenário curado descrito em dados (`CenarioCuradoDados`),
 * operando exclusivamente sobre `VisaoJogador` (sem acessar `Game`, `ok`, `producoes`, `decoy` ou `owner`).
 */
export function criarDecisorCenarioCurado(cenario: CenarioCuradoDados): DecisorJogador {
  if (!cenario.exploracao) {
    return criarDecisorPorRegras(cenario.regrasDialogo, cenario.npc)
  }
  const { exploracao: exp, regrasDialogo, npc: npcId } = cenario
  let conversouPrimeiro = false
  let passouCurva = false

  return (visao: VisaoJogador): AcaoJogador => {
    if (visao.fase === 'dialogo') {
      const acao = avaliarRegrasDialogo(visao, regrasDialogo)
      if (!acao) return { tipo: 'parar', motivo: `nenhuma regra casou no diálogo de ${npcId}` }
      conversouPrimeiro = true
      return acao
    }
    if (visao.fase !== 'explorar') return { tipo: 'parar' }

    const npc = visao.npcsVisiveis.find(n => n.id === npcId)
    if (!conversouPrimeiro) {
      if (!npc) return { tipo: 'parar', motivo: `NPC ${npcId} não visível na praça` }
      return { tipo: 'ir-para', destino: { x: npc.posicao.x, z: npc.posicao.z } }
    }
    if (visao.carregando) {
      if (!npc) return { tipo: 'parar', motivo: `NPC ${npcId} não visível para devolução` }
      return { tipo: 'ir-para', destino: { x: npc.posicao.x, z: npc.posicao.z } }
    }

    // Resgate de barco em movimento sem ler decoy/owner: usa apenas movimento visível e placa da pista.
    const ouvido = visao.historicoFalas.map(f => f.texto).join(' ').toLowerCase()
    const leuDirecao = ouvido.includes(exp.placaDestino.toLowerCase()) &&
      (exp.pistasDirecao ?? []).every(p => ouvido.includes(p.toLowerCase()))
    const placaAlvo = leuDirecao
      ? visao.placas.find(p => p.texto.toLowerCase().includes(exp.placaDestino.toLowerCase()))
      : undefined
    if (visao.nivel === 'B1' && !placaAlvo) {
      return { tipo: 'parar', motivo: 'direção da pista não foi lida' }
    }
    const movendoAlcancavel = visao.barcos.find(b => b.alcancavel && b.movendo)
    if (movendoAlcancavel) return { tipo: 'pegar' }

    const movendo = visao.barcos.find(b => b.movendo)
    if (movendo) {
      return {
        tipo: 'ir-para',
        destino: {
          x: movendo.posicao.x + movendo.direcao.x * 1.1,
          z: movendo.posicao.z + movendo.direcao.z * 1.1 - (movendo.direcao.x !== 0 ? 0.8 : 0),
        },
      }
    }

    if (placaAlvo) {
      const alcancavelNaPlaca = visao.barcos.find(b => b.alcancavel && dist(b.posicao, placaAlvo.posicao) < 4)
      if (alcancavelNaPlaca) return { tipo: 'pegar' }
      const esquina: Vec = { x: placaAlvo.posicao.x, z: 10.5 }
      if (!passouCurva && dist(visao.posicaoJogador, esquina) > 1.5) {
        return { tipo: 'ir-para', destino: esquina }
      }
      passouCurva = true
      return { tipo: 'ir-para', destino: { x: placaAlvo.posicao.x, z: placaAlvo.posicao.z - 1.4 } }
    }

    return { tipo: 'parar', motivo: 'sem pista visual nem placa de direção visível' }
  }
}

/** Executa uma lista de cenários curados declarados em dados sobre o mundo real. */
export function executarCenariosCurados(
  world: WorldDef,
  cenarios: readonly CenarioCuradoDados[],
  niveis: readonly Level[] = LEVELS,
  opts: OpcoesSimulacao = {},
): ResultadoEncontro[] {
  const resultados: ResultadoEncontro[] = []
  for (const cenario of cenarios) {
    const cidade = world.cities[cenario.cidade]
    if (!cidade) throw new Error(`cenário curado "${cenario.id}": cidade "${cenario.cidade}" não encontrada`)
    const alvo: EncontroAlvo = {
      id: cenario.id,
      npcId: cenario.npc,
      nome: cenario.nomeNpc,
      flagsConclusao: [...cenario.flagsConclusao],
      flagsInicio: cenario.flagsInicio ? [...cenario.flagsInicio] : [],
      dependeDePista: cenario.dependeDePista ?? false,
      grupoContrastante: cenario.grupoContrastante,
      descricao: cenario.descricao,
    }
    for (const nivel of niveis) {
      resultados.push(
        simularSeguePista(
          cidade.content,
          cidade.map,
          nivel,
          alvo,
          criarDecisorCenarioCurado(cenario),
          opts,
        ),
      )
    }
  }
  return classificarResultados(resultados)
}

/** Valida em runtime uma encomenda externa em dados JSON (`EncomendaDados`). */
export function validarEncomendaDados(raw: unknown): EncomendaDados {
  if (!raw || typeof raw !== 'object') throw new Error('encomenda de dados inválida: esperado objeto JSON')
  const obj = raw as Record<string, unknown>
  if (obj.v !== 1) throw new Error(`encomenda de dados: versão inválida (${String(obj.v)}, esperado 1)`)
  if (typeof obj.nome !== 'string' || !obj.nome.trim()) throw new Error('encomenda de dados: campo "nome" obrigatório')
  if (!Array.isArray(obj.cenas) || obj.cenas.length === 0) {
    throw new Error('encomenda de dados: campo "cenas" deve ser array não vazio')
  }
  const ids = new Set<string>()
  const cenas: CenaDados[] = obj.cenas.map((item, idx) => {
    if (!item || typeof item !== 'object') throw new Error(`cena[${idx}] inválida`)
    const c = item as Record<string, unknown>
    for (const campo of ['id', 'cidade', 'idioma', 'npc', 'noInicial'] as const) {
      if (typeof c[campo] !== 'string' || !(c[campo] as string).trim()) {
        throw new Error(`cena[${idx}]: campo "${campo}" obrigatório`)
      }
    }
    const id = (c.id as string).trim()
    if (ids.has(id)) throw new Error(`cena[${idx}]: id duplicado "${id}"`)
    ids.add(id)
    if (typeof c.dependeDePista !== 'boolean') {
      throw new Error(`cena[${idx}]: campo "dependeDePista" deve ser booleano`)
    }
    if (!c.dialog || typeof c.dialog !== 'object') {
      throw new Error(`cena[${idx}]: campo "dialog" obrigatório`)
    }
    const niveis = Array.isArray(c.niveis) && c.niveis.length > 0
      ? c.niveis.filter((l): l is Level => typeof l === 'string' && LEVELS.includes(l as Level))
      : (Object.keys(c.dialog as Record<string, unknown>).filter((l): l is Level => LEVELS.includes(l as Level)))
    if (niveis.length === 0) throw new Error(`cena[${idx}]: nenhum nível válido (A1/A2/B1) definido em dialog`)
    for (const lv of niveis) {
      const d = (c.dialog as Record<string, Dialog | undefined>)[lv]
      if (!d || !d[c.noInicial as string]) {
        throw new Error(`cena[${idx}]: nó inicial "${String(c.noInicial)}" ausente no nível ${lv}`)
      }
    }
    return {
      id: (c.id as string).trim(),
      cidade: (c.cidade as string).trim(),
      idioma: (c.idioma as string).trim(),
      npc: (c.npc as string).trim(),
      nomeNpc: typeof c.nomeNpc === 'string' ? c.nomeNpc.trim() : undefined,
      niveis: [...new Set(niveis)],
      dialog: c.dialog as Partial<Record<Level, Dialog>>,
      noInicial: (c.noInicial as string).trim(),
      flagConclusao: typeof c.flagConclusao === 'string' && c.flagConclusao.trim() ? c.flagConclusao.trim() : undefined,
      dependeDePista: c.dependeDePista,
      grupoContrastante: typeof c.grupoContrastante === 'string' && c.grupoContrastante.trim()
        ? c.grupoContrastante.trim()
        : undefined,
      descricao: typeof c.descricao === 'string' ? c.descricao : undefined,
      roteiroHumano: Array.isArray(c.roteiroHumano) ? (c.roteiroHumano as RegraRoteiroHumano[]) : undefined,
    }
  })
  return {
    v: 1,
    nome: obj.nome.trim(),
    descricao: typeof obj.descricao === 'string' ? obj.descricao : undefined,
    cenas,
  }
}

function montarCidadeParaCenaDados(cena: CenaDados): { city: CityContent; map: MapData } {
  const nivelBase = (cena.niveis?.[0] ?? 'B1') as Level
  const dialogBase = cena.dialog[nivelBase]!
  const dialog: Record<Level, Dialog> = {
    A1: cena.dialog.A1 ?? dialogBase,
    A2: cena.dialog.A2 ?? dialogBase,
    B1: cena.dialog.B1 ?? dialogBase,
  }
  const speaker: Speaker = 'hug'
  const wieBitte: Line = { who: speaker, de: 'Wie bitte?', pt: 'Como?' }
  const city: CityContent = {
    id: cena.cidade,
    name: cena.cidade,
    lang: cena.idioma,
    speakers: { [speaker]: cena.nomeNpc ?? cena.npc },
    npcs: [
      {
        id: cena.npc,
        who: speaker,
        at: { x: 4, z: 0 },
        node: cena.noInicial,
        done: cena.flagConclusao,
        color: '#6b7a8c',
      },
    ],
    intro: cena.descricao ?? cena.id,
    dialog,
    barks: {
      A1: { wie_bitte: wieBitte },
      A2: { wie_bitte: wieBitte },
      B1: { wie_bitte: wieBitte },
    },
    tuning: {
      A1: { boatSpeed: 1.3, headStart: 3, boatVisible: Infinity, marker: true, lenaWait: 3, gloss: 'sempre' },
      A2: { boatSpeed: 1.7, headStart: 6, boatVisible: Infinity, marker: false, lenaWait: 2.6, gloss: 'toque' },
      B1: { boatSpeed: 2.3, headStart: 16, boatVisible: 7, marker: false, lenaWait: 2, gloss: 'ajuda' },
    },
    lexicon: [],
    helpers: { repeat: 'Noch einmal, bitte.', slow: 'Langsamer, bitte.' },
  }
  const map: MapData = {
    bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
    ground: '#cdbb9c',
    boxes: [],
    props: [],
    water: [{ x: 9, z: 8 }, { x: -9, z: 8 }],
    branchOk: [],
    branchWrong: [],
    anchors: {
      start: { x: 0, z: 0 },
      hug: { x: 4, z: 0 },
      lena: { x: 0, z: 6 },
      lenaWait: { x: 0, z: 6 },
      decoys: [],
      clumps: [],
    },
    labels: [{ text: cena.nomeNpc ?? cena.npc, at: { x: 4, z: 0 } }],
  }
  return { city, map }
}

/**
 * Carrega e executa qualquer encomenda externa em dados JSON sobre o motor real
 * (`newGame`, `step`, `visibleChoices`, `choose`, `sayFree`, `saveV`).
 */
export function executarEncomendaDados(raw: unknown, opts: OpcoesSimulacao = {}): ResultadoEncontro[] {
  const encomenda = validarEncomendaDados(raw)
  const resultados: ResultadoEncontro[] = []

  for (const cena of encomenda.cenas) {
    const { city, map } = montarCidadeParaCenaDados(cena)
    const niveis = cena.niveis ?? (['B1'] as Level[])
    const alvo: EncontroAlvo = {
      id: cena.id,
      npcId: cena.npc,
      nome: cena.nomeNpc ?? cena.npc,
      flagsConclusao: cena.flagConclusao ? [cena.flagConclusao] : [],
      flagsInicio: [],
      dependeDePista: cena.dependeDePista,
      grupoContrastante: cena.grupoContrastante,
      descricao: cena.descricao,
    }

    for (const nivel of niveis) {
      resultados.push(simularPrimeiroBotao(city, map, nivel, { ...alvo, id: `${cena.id}` }, opts))
      if (cena.roteiroHumano && cena.roteiroHumano.length > 0) {
        const decisor = criarDecisorPorRegras(cena.roteiroHumano)
        resultados.push(simularSeguePista(city, map, nivel, { ...alvo, id: `${cena.id}` }, decisor, opts))
      }
    }
  }

  return classificarResultados(resultados)
}

/**
 * Regra estrita de regressão automática vs observação editorial:
 * - `regressao`: SOMENTE quando `dependeDePista === true` E o encontro integra um
 *   `grupoContrastante` com >= 2 variantes contrastantes no mesmo nível, e o contrato falha
 *   (`primeiro-botao` cumpre todas as variantes sem erro OU `segue-pista` não resolve todas).
 * - `observacao-editorial`: demais cenas sem contrato contrastante onde `primeiro-botao`
 *   cumpre o objetivo com 0 erros.
 * - `ok`: grupos contrastantes protegidos, objetivos apenas iniciados (Lena), despedidas livres
 *   ou execuções `segue-pista` bem-sucedidas.
 */
export function classificarResultados(lista: readonly ResultadoEncontro[]): ResultadoEncontro[] {
  const saida = lista.map(r => ({ ...r }))

  // Agrupa entradas com pista declarada por (grupoContrastante, nivel).
  const grupos = new Map<string, ResultadoEncontro[]>()
  for (const r of saida) {
    if (r.dependeDePista && r.grupoContrastante) {
      const chave = `${r.grupoContrastante}::${r.nivel}`
      const arr = grupos.get(chave) ?? []
      arr.push(r)
      grupos.set(chave, arr)
    }
  }

  const tratados = new Set<ResultadoEncontro>()

  for (const [chave, itens] of grupos) {
    const variantes = new Set(itens.map(i => i.id))
    if (variantes.size < 2) continue

    const primeiros = itens.filter(i => i.estrategia === 'primeiro-botao')
    const pistas = itens.filter(i => i.estrategia === 'segue-pista')
    const coberturaCompleta = (rs: ResultadoEncontro[]) =>
      rs.length === variantes.size && [...variantes].every(id => rs.some(r => r.id === id))
    const resolveu = (r: ResultadoEncontro) =>
      !r.interrompidoPorGuarda && r.erros === 0 &&
      (r.resultado === 'cumpriu-objetivo' || (!r.objetivoDeclarado && r.resultado === 'terminou-conversa'))

    const primeiroCumpriuTodasSemErro = coberturaCompleta(primeiros) && primeiros.every(resolveu)
    // Uma guarda técnica, sozinha, não comprova que o jogador errou a pista.
    const primeiroErrouAlguma = primeiros.some(i => i.erros > 0)
    const pistaResolveuTodas = coberturaCompleta(pistas) && pistas.every(resolveu)

    const passouContrato = coberturaCompleta(primeiros) &&
      !primeiroCumpriuTodasSemErro && primeiroErrouAlguma && pistaResolveuTodas &&
      primeiros.every(r => !r.interrompidoPorGuarda || r.erros > 0)
    const motivoFalha = primeiroCumpriuTodasSemErro
      ? `regressão (${chave}): primeiro-botao cumpriu todas as variantes contrastantes sem erro`
      : !pistaResolveuTodas
        ? `regressão (${chave}): segue-pista não resolveu todas as variantes contrastantes com 0 erros`
        : `regressão (${chave}): primeiro-botao sem cobertura completa ou sem erro real em nenhuma variante contrastante`

    for (const item of itens) {
      tratados.add(item)
      if (passouContrato) {
        item.classificacao = 'ok'
        item.motivoClassificacao = `grupo contrastante protegido (${chave})`
      } else {
        item.classificacao = 'regressao'
        item.motivoClassificacao = motivoFalha
      }
    }
  }

  for (const item of saida) {
    if (tratados.has(item)) continue
    if (item.estrategia === 'primeiro-botao' && item.resultado === 'cumpriu-objetivo' && item.erros === 0) {
      item.classificacao = 'observacao-editorial'
      item.motivoClassificacao = '1º botão concluiu o objetivo com 0 erros (sem contrato contrastante)'
    } else {
      item.classificacao = 'ok'
      item.motivoClassificacao = item.resultado === 'terminou-conversa'
        ? item.objetivoDeclarado ? 'conversa encerrada sem cumprir objetivo declarado' : 'conversa livre/despedida concluída normalmente'
        : item.resultado === 'iniciou-objetivo'
          ? 'apenas iniciou objetivo pendente (não cumpriu sem agir)'
          : item.resultado === 'errou-sem-concluir'
            ? 'encontro não concluído (sem contrato contrastante)'
            : 'encontro verificado sem regressão'
    }
  }

  return saida
}

export function temRegressao(resultados: readonly ResultadoEncontro[]): boolean {
  return resultados.some(r => r.classificacao === 'regressao')
}

export function formatarLinhaResultado(r: ResultadoEncontro): string {
  return [
    r.cidade,
    r.nivel,
    r.npc,
    r.estrategia,
    r.resultado,
    r.evidencia.texto,
    String(r.erros),
    r.classificacao,
  ].join(' | ')
}

export function formatarRelatorio(
  resultados: readonly ResultadoEncontro[],
  titulo = 'Turista do primeiro botão — diagnóstico determinístico (núcleo real, sem rede/IA)',
): string {
  const ok = resultados.filter(r => r.classificacao === 'ok').length
  const obs = resultados.filter(r => r.classificacao === 'observacao-editorial').length
  const reg = resultados.filter(r => r.classificacao === 'regressao').length

  const linhas = [
    titulo,
    'Mede: o que acontece ao clicar sempre no 1º botão visível vs seguir pistas sem gabarito, e qual evidência pedagógica é concedida (regra 3).',
    '',
    'cidade | nivel | npc | estrategia | resultado | evidencia | erros | classificacao',
    ...resultados.map(formatarLinhaResultado),
    '',
    `Resumo: ${resultados.length} execuções · ${ok} ok · ${obs} observacao-editorial · ${reg} regressao`,
    'Fronteira: esta ferramenta mede vulnerabilidade a clique cego e evidência demonstrada; o julgamento sobre ritmo, graça e diversão pertence ao playtest humano.',
  ]
  return linhas.join('\n')
}
