// Máquina da aventura (T-03, T-09). Estado puro + passo de simulação + ações do jogador.
// Sequência reaproveitável: perder algo → pedir ajuda → esclarecer → devolver → reencontrar.
import { answerKey, matchChoice, matchExactChoice } from './casamento.ts'
import { diagnosticarRespostaLivre, type TipoDesvio } from './feedback-corretivo.ts'
export { matchChoice } from './casamento.ts'
import { fracaoNativa, parecePortuguesBr } from './conversa/escrita.ts'
import { diaDe, ehRelogio, relogio } from './relogio.ts'
import { agoraJogo } from './tempo.ts'
import { proximoObjetivo } from './caderno.ts'
import { ehContagem, flagDeContagem } from './contagem.ts'
import { ELO_NOME, ELOS, eloConfirmado, eloDe, ehFlagDeElo, flagDeElo, pontosDemonstrados, pontosDoElo, provaPendente, somarAoElo, trofeu } from './elos.ts'
import { ehRev, sortearRev } from './rev.ts'
import { escala } from './escala.ts'
import type { BarkKey, Choice, CityContent, DialogNode, FlagCond, Level, LevelTuning, Line, MotifCue, Vec, Word } from './types.ts'
import { dist, distToPath, isBlocked, moveToward, trilhaDoMapa, walkingRoute, type MapData } from './map.ts'
import { misturar, rotinaRonda, type EstadoRotina } from './ronda.ts'
import { trabalhoRotina } from './trabalho.ts'
import { sementeDe } from './comportamento.ts'
import { atividadesDe, FASES_ATIVIDADE, type AtividadeDef, type AtividadeRuntime, type BarraAtividade, type HostAtividade, type InteracaoAtividade, type PoseAtividadeNpc, type ProgressoAtividade, type StatusNpcAtividade, type VisualAtividade } from './atividades/index.ts'
import { dicaGuiada } from './atividades/correnteza.ts'
import { comercioDoEfeito, concluirCompra, limparPedidoParcial, logDoItem, precoComercio } from './comercio.ts'
import { nomeIdioma as nomeIdiomaPacote } from './pacote-cidade.ts'
import { noteChoice, noteHeard, noteSaid, type Lex } from './lexicon.ts'
import { applyReward, fmtMoney, gainStat, gainXp, normalizeHero, type Hero, type Reward, type RpgCatalog, type RpgEvent, type StatId } from './rpg.ts'
import { clipId } from './clip.ts'
import {
  cloneVocabStore, emptyVocabStore, lexToVocab, lookup, normalizeVocabStore, vocabKey,
  review, saveWord, type VocabAudioRef, type VocabSource, type VocabStore,
} from './vocab.ts'
import {
  applyEvidenceByLang, applyExposureByLang, emptyLangProfile, normalizeDiscoveriesMap, normalizeOrdersMap, normalizeProfiles, avisoConfiancaFala, sanitizarConfiancaFala, sanitizeCityProgress, sanitizeTheoFlags, scoreEvidence,
  normalizarPosicaoSalva, type PosicaoSalva, type Assist, type ChallengeDef, type CityProgress, type DiscoveryProgress, type Evidence, type OrderProgress, type ProfileByLang,
} from './pedagogia.ts'
import {
  applyStoryletConsequences, cloneNpcMemoryMap, effectiveChoiceCost, emptyNpcMemory, expandClueAliases,
  normalizeCityProgress, capituloAtual, resolveNpcNode, resolveNpcStorylet, type CityProgress as StoryletCityProgress, type NpcMemory,
} from './storylets.ts'
import { addDiaryEntry, normalizeDiary, resolveDiaryEntry, type DiaryStore } from './diario.ts'
import { askNpc, CANONICAL_KNOWLEDGE, npcProfileFor, type GuideHighlight, type KnowledgeBase, type NpcAnswer } from './conhecimento.ts'
import type { OrderDef } from './encomendas.ts'
import type { DiscoveryDef } from './descobertas.ts'
import { executeProfessionAction, type ProfessionActionResult } from './profissoes.ts'
import {
  activeInterior, interiorMapData, interiorNavigationTarget, interiorNpcPosition, restoreInteriorSession,
  type InteriorHistory, type InteriorSession, type SavedCityInteriors,
} from './interiores.ts'
import { normalizeContasPalavraMap, type ContasPalavraMapa } from './conta-palavra-estado.ts'
import {
  avancarJanelaReencontros, normalizarProgressoTarefas, temProgressoTarefas, type ProgressoTarefas,
} from './conversa/tarefa-estado.ts'
export type { ProgressoTarefas } from './conversa/tarefa-estado.ts'
export { CANONICAL_KNOWLEDGE } from './conhecimento.ts'

/** Fases do jogo. `regata` é a fase de movimento das atividades (nome mantido pelo save e pelo render). */
export type Phase = 'explorar' | 'dialogo' | 'regata' | 'fim'
export type BoatEvent = 'antes' | 'fugindo' | 'pego' | 'devolvido'

export const PLAYER_SPEED = escala.movimento.caminhada
const RUN_SPEED = escala.movimento.corrida
export const TALK_RADIUS = 2.6
/** Falas soltas (`aoPassar`): raio em que se ouve e intervalo mínimo entre duas. */
export const AMBIENT_RADIUS = 7
export const AMBIENT_GAP = 35
export const CATCH_RADIUS = 2.0

export interface Boat { id: number; s: number; pos: Vec; dir: Vec; moving: boolean; decoy: boolean; checked?: boolean; owner?: string }
export interface Bubble { line: Line; lines?: Line[]; until: number; at: Vec }

/** Falas exibidas em um balão (compatível com balões simples que só preenchem `line`). */
export function bubbleLines(b: Bubble | null | undefined): Line[] {
  if (!b) return []
  return b.lines?.length ? b.lines : [b.line]
}

function duracaoBalao(lines: readonly Line[]): number {
  return 4 + Math.max(0, lines.length - 1) * 3
}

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
  /** Posição viva dos moradores conduzidos por atividades (id → ponto). */
  posAtividade: Record<string, Vec>
  /** Relógio de trabalho (não corre durante o diálogo nem na conversa livre): rotinas `work` e interiores (core/trabalho.ts). */
  workClock: number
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
  /** Morador cujo convite de conversa livre o jogador acabou de aceitar (a interface consome e limpa). */
  conviteLivreAceito?: string | null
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
  /** Assistências acumuladas por desafio ativo (ex.: ajuda no pedido carregada até concluir a atividade). */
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
  /** Passo em que está a cena que a conversa livre vem fechando, por morador (conversa/cena.ts; não persiste). */
  cenaLivre?: Record<string, string>
  /** Fallback temporário da cena-aula para a árvore roteirizada, por NPC (não persiste; limpo ao encerrar o diálogo). */
  arvoreSeguranca?: Record<string, { beat: string; pautaId?: string; motivo?: string }>
  /** Palavras explicitamente salvas por desafio nesta sessão. */
  savedByChallenge: Record<string, string[]>
  /** Memória persistível por NPC (afinidade, tags, desconto/preço, pistas, concluídos). */
  npcMemory: Record<string, NpcMemory>
  /** IDs de storylets concluídos nesta cidade. */
  completedStorylets: string[]
  /** NPC selecionado no quadro de escolha livre (guia `objectivePos` e `hint` sem forçar a atividade). */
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
  /** A fala atual é uma ponte em português (reformulação acolhedora sem punir como erro). Transitório. */
  pontePt?: boolean
  /** Diagnóstico da última resposta livre não reconhecida neste nó (src/core/feedback-corretivo.ts). Transitório. */
  feedbackLivre?: FeedbackLivre | null
  /** Aviso honesto da última fala transcrita com pouca certeza (pedagogia.ts › avisoConfiancaFala). Transitório. */
  avisoFala?: string | null
  /** Progresso persistível das encomendas orientadas a dados (cross-cidade ou mesma cidade). */
  orders: Record<string, OrderProgress>
  /** Progresso persistível das descobertas de informação orientadas a dados. */
  discoveries: Record<string, DiscoveryProgress>
  /** Estado persistível das lousas de fiado ("Conta da palavra"). */
  contas: ContasPalavraMapa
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
  /** Progresso persistível das tarefas comunicativas (5 fases + reencontros nas próximas 3 missões). */
  tarefas?: ProgressoTarefas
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
/** `livre`: convite para a conversa livre (sem nó de cena): aceito, vira `conviteLivreAceito` e a interface abre a conversa. */
export interface Convite { quem: string; node: string; flags: string[]; livre?: boolean }

export interface Game { city: CityContent; map: MapData; rpg: RpgCatalog; state: State; path: Vec[]; racePath: Vec[] }

export interface Memory {
  /** true = chegar perto só convida; a conversa abre quando o jogador aceita (jogo real). Sem isso, abre sozinha (testes e robô). */
  convite?: boolean
  /** Save legado (v1/v2): amizade da atividade já concluída; repassado às atividades como `amiga`. */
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
  /** Estado persistido das lousas de fiado ("Conta da palavra"). */
  contas?: ContasPalavraMapa
  /** Estado persistido de interiores desta cidade ou mapa por cidade (compatível com `{ ...saved }`). */
  interiors?: SavedCityInteriors | Record<string, SavedCityInteriors>
  /** Timestamp base em ms para determinismo em testes. */
  now?: number
  /** Relógio do mundo salvo (ms de calendário do jogo); sem ele, começa em `now`. */
  relogio?: number
  posicao?: PosicaoSalva
  /** Instante real da sessão anterior (para as boas-vindas de quem sumiu). */
  ultimaSessao?: number
  /** Progresso persistido das tarefas comunicativas de 5 fases. */
  tarefas?: ProgressoTarefas
}

const EMPTY_RPG: RpgCatalog = { jobs: [{ id: 'viajante', name: 'Reisende', pt: 'Viajante' }], skills: [], items: [] }

export function newGame(city: CityContent, map: MapData, level: Level, memory: Memory = {}, rpg: RpgCatalog = EMPTY_RPG): Game {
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
  const completedStorylets = savedCity ? [...savedCity.completedStorylets] : []
  const npcMemory = savedCity ? cloneNpcMemoryMap(savedCity.npcMemory) : {}
  // Atividade concluída no save legado (`progress.boat`) conta como concluída.
  for (const a of city.atividades ?? []) {
    if (progress?.boat === 'devolvido' && !completedStorylets.includes(a.id)) completedStorylets.push(a.id)
  }
  // Evita softlock de pedido parcial num balcão ao recarregar.
  limparPedidoParcial(city, flags)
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
  const contas = normalizeContasPalavraMap(memory.contas)
  const tarefas = memory.tarefas ? normalizarProgressoTarefas(memory.tarefas) : undefined
  const rawCityInteriors = memory.interiors && typeof memory.interiors === 'object'
    ? ('visited' in memory.interiors || 'inspected' in memory.interiors || 'active' in memory.interiors)
      ? memory.interiors as SavedCityInteriors
      : (memory.interiors as Record<string, SavedCityInteriors>)[city.id]
        ?? (memory.interiors as Record<string, SavedCityInteriors>)[city.id.trim().toLowerCase()]
    : undefined
  const restoredInterior = restoreInteriorSession(map, rawCityInteriors)
  const posicao = normalizarPosicaoSalva(memory.posicao)
  const exterior = posicao?.cidade === cityKey && !isBlocked(map, posicao)
    ? { x: posicao.x, z: posicao.z } : { ...map.anchors.start }
  const g: Game = {
    city, map, rpg,
    path: [],
    racePath: [],
    state: {
      level, phase: 'explorar', t: 0,
      player: restoredInterior.player ?? exterior, target: null, route: [], posAtividade: {}, workClock: 0,
      rotinaFase: faseDeEntrada(clockBase, memory.relogio ?? clockBase), npcPausa: {}, conversaCom: null,
      boat: 'antes', node: null, shown: [], usedInfo: [], nodeMistakes: 0, nodePriorAttempt: false, attemptedNodes: [...(savedCity?.attemptedNodes ?? [])], nodeText: [],
      boats: [], carrying: false, race: null, flags, closedNear: null, convite: null, modoConvite: Boolean(memory.convite), talking: null, atStation: null, bubble: null,
      stats: { mistakes: 0, info: 0, glossUsed: 0, helpers: 0, freeText: 0, raceTime: 0, wrongBoat: 0, wrongBranch: false },
      lex: {}, log: [], hero: normalizeHero(memory.hero, city.id), events: [],
      evidence, profile, vocab, nodeAssists: [], challengeAssists, clockBase,
      jogoBase: memory.relogio ?? clockBase,
      ausenciaDias: memory.ultimaSessao && clockBase > memory.ultimaSessao ? Math.floor((clockBase - memory.ultimaSessao) / 86_400_000) : 0,
      boatCue: false, memoryRevision: 0, savedByChallenge, orders,
      npcMemory, completedStorylets, activeNpcFocus: null,
      diary, freeExplore: memory.freeExplore ?? Boolean(savedCity), lastNpcAsk: null, lastProfessionResult: null, purchaseError: null, discoveries, contas,
      interior: restoredInterior.interior, interiorHistory: restoredInterior.history, interiorClosedNear: null,
      guideHighlight: null,
      ...(tarefas && temProgressoTarefas(tarefas) ? { tarefas } : {}),
    },
  }
  const host = hostAtividade(g)
  for (const { def, rt } of atividadesDe(city)) rt.iniciar(host, def, { amiga: memory.lenaAmiga })
  return g
}

/** Ferramentas do núcleo emprestadas às atividades (core/atividades). */
function hostAtividade(g: Game): HostAtividade {
  return {
    g,
    flag: f => flag(g.state, f),
    bark: (key, at, seconds) => bark(g, key, at, seconds),
    conversar: (node, quem, flags) => conversar(g, node, quem, flags),
    abrirNo: (node, quem) => openNode(g, node, [], quem),
    abrirConhecimento: id => openKnowledgeConversation(g, id),
    recordAssist: (a, id) => recordAssist(g, a, id),
    recordEvidence: (ev, meta) => { recordEvidence(g, ev, meta) },
    award: r => award(g, r),
    stat: (id, n) => stat(g, id, n),
    logOnce: msg => logOnce(g.state, msg),
    walkTo: p => walkTo(g, p),
    clock: () => clock(g.state),
    desafio: id => id ? g.city.challenges?.find(c => c.id === id) : undefined,
    talkRadius: TALK_RADIUS,
  }
}

const ativs = (g: Game): { def: AtividadeDef; rt: AtividadeRuntime }[] => atividadesDe(g.city)
const atividadeDe = (g: Game, npcId: string | null | undefined) => npcId ? ativs(g).find(a => a.def.npcId === npcId) : undefined
/** Alguma atividade impede que outros moradores interrompam (perseguição ou devolução em curso). */
const atividadeOcupada = (g: Game) => ativs(g).some(({ def, rt }) => rt.ocupado(g, def))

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

/** Desafio da interação em curso, inclusive a exploração entre conversa e captura (atividade). */
export function activeChallenge(g: Game): ChallengeDef | undefined {
  const no = challengeForNode(g, g.state.node)
  if (no) return no
  for (const { def, rt } of ativs(g)) { const ch = rt.desafioAtivo(g, def); if (ch) return ch }
  return undefined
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

const nomeIdioma = (lang: string, city?: CityContent) => nomeIdiomaPacote(lang, city)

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
    const p = interiorNpcPosition(inpc, s.workClock)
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

/** Onde está um morador ou ponto de exploração agora (no interior devolve o NPC/alvo interno; na rua, posição viva da atividade, rotina ou `at`). */
export function npcPos(g: Game, id: string): Vec {
  const interior = activeInterior(g)
  if (interior) {
    const inpc = interior.npcs.find(n => n.id === id)
    if (inpc) return interiorNpcPosition(inpc, g.state.workClock).pos
    const fix = interior.fixtures.find(f => f.id === id)
    if (fix) return fix.interactAt ?? { x: fix.x, z: fix.z }
    return g.state.player
  }
  const a = atividadeDe(g, id)
  const vivaAtiv = a?.rt.npcPos(g, a.def, id)
  if (vivaAtiv) return vivaAtiv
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
  s.pontePt = false
  s.feedbackLivre = null
  s.avisoFala = null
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
  // Balões das atividades que fazem parte do desafio (não o de reencontro/obstáculo) contam como desafio.
  const deDesafio = ativs(g).some(({ def }) => def.tipo === 'correnteza' && [def.barks.grito, def.barks.pecaErrada, def.barks.presa, def.barks.ramoErrado].includes(key))
  recordWordsFromLines(g, [line], deDesafio ? 'desafio' : 'dialogo', `${g.state.level} ${key}`)
}

function closeDialog(g: Game, near: string) {
  const s = g.state
  s.node = null
  s.shown = []
  s.nodeAssists = []
  s.pontePt = false
  s.feedbackLivre = null
  s.avisoFala = null
  s.phase = 'explorar'
  s.conviteFlags = undefined
  if (s.interior) s.interiorClosedNear = near
  else s.closedNear = near
  s.talking = null
  s.lastNpcAsk = null
  s.lastProfessionResult = null
  s.purchaseError = null
  if (s.arvoreSeguranca && near) delete s.arvoreSeguranca[near]
  if (s.activeNpcFocus === near && !ativs(g).some(({ def, rt }) => rt.mantemFoco(g, def, near))) {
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
  const replyPt = (choice.reply ?? []).filter(l => has(g.state, l.if)).map(l => l.pt).filter(Boolean).join(' ')
  const detail = replyPt || choice.pt
  for (const id of clues) recordClue(g, id, npcId, detail)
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
  if (c.livre) { s.convite = null; s.conviteLivreAceito = c.quem; return true }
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

export function choose(g: Game, choice: Choice, ownWords?: string, input: 'escrita' | 'fala' = 'escrita', opts: FalaOpts = {}) {
  const s = g.state
  if (s.phase !== 'dialogo' || !visibleChoices(g).includes(choice)) return
  // Uma escolha paga não pode criar saldo negativo, nem conceder a recompensa antes de pagar.
  const loja = comercioDoEfeito(g.city, choice.effect)
  const purchase = loja
    ? precoComercio(loja, s.level, s.flags, s.npcMemory)
    : effectiveChoiceCost(s, choice, s.talking)
  if (choice.ok && purchase > s.hero.money) {
    s.purchaseError = `Faltam ${fmtMoney(purchase - s.hero.money)} para este pedido. Você pode escolher outra opção ou voltar depois.`
    return
  }
  s.purchaseError = null
  const storyletsAntes = s.completedStorylets.length
  const flagsAntes = s.tarefas ? new Set(s.flags) : null
  const capitulo = flagsAntes && s.talking ? g.city.npcs.find(n => n.id === s.talking) : undefined
  const doneCapitulo = capitulo ? capituloAtual(s, capitulo)?.done : undefined
  const interacao = activeInterior(g)?.npcs.find(n => n.id === s.talking)?.interaction
  const doneInterior = interacao?.kind === 'dialog' ? interacao.doneFlag : undefined
  try { escolher(g, choice, ownWords, input, opts) } finally {
    if (s.tarefas && flagsAntes) {
      const concluiuFlag = [doneCapitulo, doneInterior, ...(g.city.spots ?? []).map(p => p.doneFlag)]
        .some(f => f && !flagsAntes.has(f) && s.flags.includes(f))
      const concluidas = Math.max(s.completedStorylets.length - storyletsAntes, concluiuFlag ? 1 : 0)
      if (concluidas > 0) {
        avancarJanelaReencontros(s.tarefas, s.clockBase + s.t * 1000, concluidas)
        s.memoryRevision++
      }
    }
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

function escolher(g: Game, choice: Choice, ownWords?: string, input: 'escrita' | 'fala' = 'escrita', opts: FalaOpts = {}) {
  const s = g.state
  s.pontePt = false
  s.feedbackLivre = null
  s.avisoFala = null
  s.memoryRevision++
  s.nodeText.push(...visibleChoices(g).map(c => c.de))
  const nodeId = s.node
  const ch = challengeForNode(g, nodeId)
  const assists: Assist[] = [...s.nodeAssists, ...(ch ? s.challengeAssists[ch.id] ?? [] : [])]
  if (glossAgora(g) === 'sempre' || s.nodeMistakes >= 2) addAssist(assists, 'glosa')
  // Fuzzy match mantém o jogo fluido, mas não prova produção. Só variantes autorais
  // não exibidas podem confirmar a habilidade; copiar uma opção é reconhecimento.
  const ownKey = ownWords ? answerKey(ownWords, g.city.lang) : ''
  const production = Boolean(ownKey && choice.producoes?.some(t => answerKey(t, g.city.lang) === ownKey) &&
    !visibleChoices(g).some(c => answerKey(c.de, g.city.lang) === ownKey) &&
    !s.nodeText.some(t => answerKey(t, g.city.lang).includes(ownKey)))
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
    ...confiancaDaFala(ownWords ? input : 'escrita', opts),
  }

  // Captura o capítulo antes de set/reward: a nova flag pode tornar o seguinte elegível.
  const morador = g.city.npcs.find(n => n.id === s.talking)
  // No interior, só o capítulo aberto por ele mesmo conta (o 1º capítulo segue com o doneFlag do interior).
  const npc = !s.interior || (morador && morador.node !== nodeId && mesmoCapitulo(g, capituloAtual(s, morador)?.node, nodeId)) ? morador : undefined
  // A compra num balcão declarativo tem seu próprio fechamento de missão (abaixo).
  const cap = npc && choice.effect && !comercioDoEfeito(g.city, choice.effect) ? capituloAtual(s, npc) : null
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
    if (ch && ativs(g).some(({ def }) => def.desafioResgateId === ch.id)) recordAssist(g, 'escolha-guiada', ch.id)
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
  const saidaDeAtividade = ativs(g).some(({ def }) => def.tipo === 'correnteza' && (choice.effect === def.acoes.ignorar || Boolean(choice.set?.includes(def.flags.recusou))))
  const nonEvidenceExit = saidaDeAtividade || (choice.effect === 'fechar' && !meaningfulClose)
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
  for (const msg of logDoItem(g.city, choice.set)) logOnce(s, msg)
  if (choice.next) return openNode(g, choice.next, choice.reply ?? [])
  const near = s.talking ?? ativs(g)[0]?.def.npcId ?? ''
  const focused = s.activeNpcFocus === near
  closeDialog(g, near)
  const reply = (choice.reply ?? []).filter(l => has(s, l.if))
  if (reply.length) {
    s.bubble = { line: reply[0], lines: reply, until: s.t + duracaoBalao(reply), at: npcPos(g, near) }
    noteHeard(s.lex, g.city.lexicon, reply, s.t)
    recordWordsFromLines(g, reply, ch ? 'desafio' : 'dialogo', `${s.level} ${nodeId ?? 'dialogo'}`)
  }
  const comercio = comercioDoEfeito(g.city, choice.effect)
  if (comercio) {
    concluirCompra({
      city: g.city, level: s.level, flags: s.flags, npcMemory: s.npcMemory, completedStorylets: s.completedStorylets,
      flag: f => flag(s, f), award: r => award(g, r), itemUtility: id => g.rpg.items.find(i => i.id === id)?.utility,
    }, comercio)
  } else if (choice.effect && choice.effect !== 'fim' && choice.effect !== 'fechar') {
    const host = hostAtividade(g)
    for (const { def, rt } of ativs(g)) if (rt.efeito(host, def, choice.effect, { focado: focused, near })) break
  }
  switch (choice.effect) {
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

/** Diagnóstico mostrado ao jogador depois de uma resposta livre não reconhecida. */
export interface FeedbackLivre {
  tipo: Exclude<TipoDesvio, 'vazia' | 'desconhecida'>
  /** Elicitação em português; nunca traz a resposta (1ª tentativa). */
  prompt: string
  /** Recast de uma resposta visível: na 2ª tentativa errada no nó ou quando o jogo entendeu uma forma desviante. */
  reformulacao?: string
  /** true = o casamento aproximado aceitou a resposta e a conversa seguiu; o texto é recast, não erro. */
  entendeu?: true
}

/** Metadado da entrada por voz (ex.: `confidence` do SpeechRecognition). */
export interface FalaOpts {
  confiancaFala?: number
}

/** Aviso de microfone hesitante só para entrada falada (régua única de pedagogia.ts). Não muda crédito. */
function avisoDaFala(input: 'escrita' | 'fala', opts: FalaOpts): string | null {
  return input === 'fala' ? avisoConfiancaFala(opts.confiancaFala) : null
}

/** `confiancaFala` só acompanha evidência de fala, saneada pela régua única de pedagogia.ts. */
function confiancaDaFala(input: 'escrita' | 'fala', opts: FalaOpts): { confiancaFala?: number } {
  const c = input === 'fala' ? sanitizarConfiancaFala(opts.confiancaFala) : undefined
  return c === undefined ? {} : { confiancaFala: c }
}

/**
 * Feedback corretivo determinístico (sem IA) para a resposta livre que não casou.
 * Compara só com as respostas visíveis que fazem sentido: nenhuma variante autoral escondida
 * (`producoes`) vaza no recast. Desvio desconhecido não gera texto: o `wie_bitte` basta.
 */
function feedbackDaTentativa(g: Game, text: string, cs: Choice[]): FeedbackLivre | null {
  const alvo = cs.filter(c => c.ok && !c.info)
  const esperadas = (alvo.length ? alvo : cs).map(c => c.de)
  const d = diagnosticarRespostaLivre(text, esperadas, g.city.lang, { tentativa: g.state.nodeMistakes + 1 })
  if (d.coincide || d.tipo === 'vazia' || d.tipo === 'desconhecida') return null
  return { tipo: d.tipo, prompt: d.prompt, ...(d.reformulacao ? { reformulacao: d.reformulacao } : {}) }
}

/**
 * Recast quando o casamento aproximado aceitou uma forma desviante (artigo, grafia, palavra, ordem):
 * a conversa segue fluida, sem crédito novo (escolher() já trata isso como reconhecimento), e o
 * jogador vê a forma da cena. Forma exata ou variante autoral não gera recast.
 */
function recastDaAceita(g: Game, text: string, best: Choice): FeedbackLivre | null {
  const lang = g.city.lang
  const chave = answerKey(text, lang)
  if (!chave || answerKey(best.de, lang) === chave || best.producoes?.some(p => answerKey(p, lang) === chave)) return null
  const d = diagnosticarRespostaLivre(text, [best.de], lang, { tentativa: 2 })
  if (d.coincide || d.tipo === 'vazia' || d.tipo === 'desconhecida' || !d.reformulacao) return null
  return { tipo: d.tipo, prompt: `Entendi. ${d.prompt}`, reformulacao: d.reformulacao, entendeu: true }
}

/** Resposta com as próprias palavras: casa com a escolha mais parecida (sem IA, custo zero). */
export function sayFree(g: Game, text: string, input: 'escrita' | 'fala' = 'escrita', opts: FalaOpts = {}): Choice | null {
  const s = g.state
  if (s.phase !== 'dialogo') return null
  s.stats.freeText++
  s.feedbackLivre = null
  s.avisoFala = null
  const confianca = confiancaDaFala(input, opts)
  const cs = visibleChoices(g)
  const emPortugues = fracaoNativa(g.city.lang, text) < 0.3 && parecePortuguesBr(text, g.city.lang)
  // Uma forma exata (opção visível ou produção autoral, inclusive romanizações) tem prioridade
  // pelo mesmo desempate seguro de casamento.ts; mas o casamento aproximado não roda sobre
  // português para não transformar metalinguagem/ponte em tentativa errada.
  const best = emPortugues
    ? matchExactChoice(text, cs, g.city.lang)
    : matchChoice(text, cs, g.city.lang)
  if (!best) {
    const ch = challengeForNode(g, s.node)
    if (emPortugues) {
      // Português na cena vira ponte acolhedora: reformula no idioma da cidade, sem punir como erro
      // nem contar como produção própria/domínio (docs/pedagogia.md:10,18,20).
      recordAssist(g, 'glosa', ch?.id)
      const assistsPonte: Assist[] = [...new Set([...s.nodeAssists, 'glosa' as Assist])]
      recordEvidence(g, {
        challengeId: ch?.id ?? `${g.city.id}:${s.node}`, lang: g.city.lang, skill: input,
        ok: false, firstTry: s.nodeMistakes === 0 && !s.nodePriorAttempt, assists: assistsPonte, t: clock(s),
        modalidade: input === 'fala' ? 'fala-livre' : 'escrita-curta', producaoPropria: false,
        detalhe: `Ponte em português: "${text}"`, ...confianca,
      }, { texto: text, entrada: input, cena: s.node ?? undefined })
      s.pontePt = true
      s.avisoFala = avisoDaFala(input, opts)
      show(g, [ponteEmPortugues(g, text, cs)])
      logOnce(s, 'Usou português como ponte para ver a forma no idioma da cidade.')
      return null
    }
    s.pontePt = false
    const feedback = feedbackDaTentativa(g, text, cs)
    noteSaid(s.lex, g.city.lexicon, text, s.t)
    recordWordsFromText(g, text, false, false, ch)
    recordEvidence(g, {
      challengeId: ch?.id ?? `${g.city.id}:${s.node}`, lang: g.city.lang, skill: input,
      ok: false, firstTry: s.nodeMistakes === 0 && !s.nodePriorAttempt, assists: [...s.nodeAssists], t: clock(s),
      modalidade: input === 'fala' ? 'fala-livre' : 'escrita-curta', producaoPropria: false,
      detalhe: feedback ? `Resposta não reconhecida: "${text}" (desvio: ${feedback.tipo})` : `Resposta não reconhecida: "${text}"`,
      ...confianca,
    }, { texto: text, entrada: input, cena: s.node ?? undefined })
    rememberAttempt(s)
    s.nodeMistakes++
    s.stats.mistakes++
    if (ch?.contexto.evento === 'barco_pego') recordAssist(g, 'escolha-guiada', ch.id)
    s.feedbackLivre = feedback
    s.avisoFala = avisoDaFala(input, opts)
    show(g, [g.city.barks[s.level].wie_bitte])
    return null
  }
  logOnce(s, 'Respondeu com as próprias palavras (texto ou voz).')
  const recast = recastDaAceita(g, text, best)
  choose(g, best, text, input, opts)
  if (recast && s.phase === 'dialogo') s.feedbackLivre = recast
  if (s.phase === 'dialogo') s.avisoFala = avisoDaFala(input, opts)
  return best
}

// Casamento aproximado e normalização por idioma vivem em src/core/casamento.ts (reexportado no topo).

const fold = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]/g, ' ')
const STOP_PT = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'para', 'por', 'com', 'que', 'se', 'eu', 'voce', 'me', 'te', 'e', 'ou', 'como', 'diz', 'quero', 'gostaria', 'posso', 'pode'])
const toksPt = (t: string) => {
  const raw = fold(t).split(/\s+/).filter(w => w.length > 1)
  const content = raw.filter(w => !STOP_PT.has(w))
  return content.length ? content : raw
}

function matchChoicePt(text: string, choices: Choice[]): Choice | null {
  const said = new Set(toksPt(text))
  if (!said.size) return null
  let best: Choice | null = null, score = 0
  for (const c of choices) {
    const ct = toksPt(c.pt)
    if (!ct.length) continue
    const hit = ct.filter(w => said.has(w) || [...said].some(x => x.length > 3 && (x.startsWith(w.slice(0, 4)) || w.startsWith(x.slice(0, 4))))).length
    const sc = hit / Math.max(ct.length, Math.min(said.size, 4))
    if (sc > score) { score = sc; best = c }
  }
  return score >= 0.34 ? best : null
}

function ponteEmPortugues(g: Game, text: string, cs: Choice[]): Line {
  const s = g.state
  const npc = g.city.npcs.find(n => n.id === s.talking)
  const who = npc?.who ?? s.shown[0]?.who ?? s.talking ?? Object.keys(g.city.speakers)[0] ?? 'npc'
  const idioma = nomeIdioma(g.city.lang, g.city)
  const casada = matchChoicePt(text, cs)
  const sugestao = casada ?? cs.find(c => c.ok && !c.info) ?? cs.find(c => !c.info) ?? cs[0]
  if (casada) {
    return {
      who,
      de: casada.de,
      pt: `Em ${idioma}, você pode dizer assim ("${casada.pt}"). Tente repetir ou toque numa resposta abaixo.`,
    }
  }
  if (sugestao) {
    return {
      who,
      de: sugestao.de,
      pt: `Sem problema! Em ${idioma}, experimente dizer isso ("${sugestao.pt}") ou veja a tradução das respostas abaixo.`,
    }
  }
  return {
    who,
    de: g.city.helpers.slow,
    pt: `Sem problema! Tente responder em ${idioma} ou abra a ajuda abaixo.`,
  }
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

/** Peça que o botão de ação alcança agora (pegar no resgate, empurrar na corrida). */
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

/** A peça está à vista (o nível pode escondê-la de longe). */
export function boatVisible(g: Game, b: Boat) {
  if (g.state.phase === 'regata') return true
  const v = atividadeVisual(g).find(a => a.pecas.some(p => p.id === b.id))
  return v ? v.pecas.find(p => p.id === b.id)!.visivel : true
}

/** Ação do botão: delegada à atividade em curso (pegar/empurrar). */
export function grab(g: Game) {
  const host = hostAtividade(g)
  for (const { def, rt } of ativs(g)) {
    if (!rt.interacao(g, def)) continue
    return rt.agarrar(host, def)
  }
  return false
}

/** Fase em que o jogador anda livremente (exploração ou fase de movimento de uma atividade). */
export function faseExploravel(phase: Phase | string): boolean {
  return phase === 'explorar' || FASES_ATIVIDADE.includes(phase)
}

/** O que cada atividade da cidade mostra agora (para o render, sem ler estado interno). */
export function atividadeVisual(g: Game): VisualAtividade[] {
  return ativs(g).map(({ def, rt }) => rt.visual(g, def))
}

/** Ação disponível no botão (pegar/empurrar), se houver. */
export function interacaoAtividade(g: Game): InteracaoAtividade | null {
  for (const { def, rt } of ativs(g)) { const i = rt.interacao(g, def); if (i) return i }
  return null
}

/** Progresso de todas as atividades (painel/HUD). */
export function progressoAtividade(g: Game): ProgressoAtividade[] {
  return ativs(g).flatMap(({ def, rt }) => rt.panelEntries(g, def))
}

/** Barra de progresso ao vivo para o HUD (null quando nenhuma atividade exibe barra). */
export function barraAtividade(g: Game): BarraAtividade | null {
  for (const { def, rt } of ativs(g)) {
    const b = rt.barra?.(g, def)
    if (b) return b
  }
  return null
}

/** Subtítulo da tela de fim de visita: resultado da atividade ou convite neutro. */
export function subtituloFim(g: Game): string {
  for (const { def, rt } of ativs(g)) {
    const sub = rt.subtituloFim?.(g, def)
    if (sub) return sub
  }
  return 'A praça ainda tem histórias abertas.'
}

/** Verdadeiro quando `challengeId` pertence a uma atividade atualmente em curso (assist de retomada). */
export function desafioDeAtividadeEmCurso(g: Game, challengeId: string): boolean {
  return ativs(g).some(({ def, rt }) => Boolean(rt.desafioEmCurso?.(g, def, challengeId)))
}

/** A atividade do morador está em curso (fuga, devolução ou fase própria). */
export function atividadeEmAndamento(g: Game, npcId: string): boolean {
  const a = atividadeDe(g, npcId)
  if (!a) return false
  const etapa = a.rt.status(g, a.def).etapa
  return a.rt.fases.includes(g.state.phase) || a.rt.ocupado(g, a.def) || etapa === 'fuga' || etapa === 'devolver'
}

/** Situação do morador conduzido por atividade (null se for morador comum). */
export function npcStatusAtividade(g: Game, npcId: string): StatusNpcAtividade | null {
  const a = atividadeDe(g, npcId)
  return a ? a.rt.status(g, a.def) : null
}

/** Pose (posição, para onde olha, gesto) do morador conduzido por atividade. */
export function poseAtividadeNpc(g: Game, npcId: string): PoseAtividadeNpc | null {
  const a = atividadeDe(g, npcId)
  return a ? a.rt.pose(g, a.def, npcId) : null
}

/** Resumo do fim da partida: subtítulo, o que mudou e as atividades. */
export function resumoFim(g: Game): { subtitulo: string; log: string[]; atividades: ProgressoAtividade[]; stats: Stats } {
  return { subtitulo: subtituloFim(g), log: [...g.state.log], atividades: progressoAtividade(g), stats: { ...g.state.stats } }
}

export function setTarget(g: Game, p: Vec | null) {
  const s = g.state
  if (!faseExploravel(s.phase)) return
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
  if (!otherCity && target.npcId && g.city.npcs.some(n => n.id === target.npcId)) {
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
  g.city.npcs.some(n => n.id === id) || Boolean(g.city.spots?.some(sp => sp.id === id))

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
        case 'atividade': {
          const atv = g.city.atividades?.find(a => a.id === id) ?? (id === 'atividade' ? g.city.atividades?.[0] : undefined)
          if (!atv) return fallback()
          const peca = atividadeVisual(g)
            .filter(v => v.atividadeId === atv.id)
            .flatMap(v => v.pecas)
            .find(p => p.principal)
          if (peca && s.boat === 'fugindo') return { ...peca.pos }
          return npcExists(g, atv.npcId) ? { ...npcPos(g, atv.npcId) } : fallback()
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

/** Zonas (posição e faixa onde brincam) dos moradores conduzidos por atividades, para rotas guiadas não abrirem diálogo no caminho. */
export function zonasDeAtividade(g: Game): { npcId: string; pos: Vec; band?: [Vec, Vec] }[] {
  return ativs(g).flatMap(({ def, rt }) => { const z = rt.npcZone(g, def); return z ? [{ npcId: def.npcId, ...z }] : [] })
}

// A perseguição e a regata mantêm o ritmo necessário para alcançar os barcos em todos os níveis.
function travelSpeed(g: Game) {
  const s = g.state
  if (s.interior) return PLAYER_SPEED
  const base = ativs(g).some(({ rt }) => rt.correndo(g)) ? RUN_SPEED : PLAYER_SPEED
  return Math.max(base, PLAYER_SPEED * (s.ritmo ?? 1))
}

export function nudge(g: Game, dir: Vec, dt: number) {
  const s = g.state
  if (!faseExploravel(s.phase)) return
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

export function step(g: Game, dt: number) {
  const s = g.state, m = g.map
  const interior = activeInterior(g)
  const navMap = interior ? interiorMapData(interior) : m
  s.t += dt
  // relógio do trabalho (interior): não corre no diálogo de cena nem na conversa livre (sem salto ao retomar)
  if (s.phase !== 'dialogo' && !s.conversaCom) s.workClock += dt
  // Quem conversa (diálogo de cena ou conversa livre) para com o jogador: só o relógio da rotina dele
  // fica parado (retoma do mesmo ponto).
  const pausado = interlocutor(s)
  if (pausado) { const p = s.npcPausa ??= {}; p[pausado] = (p[pausado] ?? 0) + dt }
  const storyletsAntes = s.completedStorylets.length
  const missoesAntes = s.tarefas?.missoesConcluidas ?? 0
  passo(g, dt, interior, navMap)
  const novas = s.completedStorylets.length - storyletsAntes
  if (s.tarefas && novas > 0 && s.tarefas.missoesConcluidas === missoesAntes) {
    avancarJanelaReencontros(s.tarefas, s.clockBase + s.t * 1000, novas)
    s.memoryRevision++
  }
}

function passo(g: Game, dt: number, interior: ReturnType<typeof activeInterior>, navMap: MapData) {
  const s = g.state, m = g.map
  if (s.bubble && s.t > s.bubble.until) s.bubble = null
  if (s.target && !s.pilotando && s.phase !== 'dialogo' && s.phase !== 'fim') {
    s.player = moveToward(navMap, s.player, s.target, travelSpeed(g) * dt)
    if (dist(s.player, s.target) < 0.15) s.target = s.route.shift() ?? null
  }
  stepGuideHighlight(g)
  if (interior) {
    // Espaço interno isolado da rua: sem trilhas, atividades, NPCs da rua nem estações.
    s.atStation = null
    if (s.interiorClosedNear && dist(s.player, npcPos(g, s.interiorClosedNear)) > TALK_RADIUS + 1.0) {
      s.interiorClosedNear = null
    }
    return
  }
  if (s.closedNear && dist(s.player, npcPos(g, s.closedNear)) > TALK_RADIUS + 1.5) s.closedNear = null
  // Gatilhos culturais declarados pela cidade (ex.: lenda ao pisar na água).
  for (const gt of g.city.gatilhosTrilha ?? []) {
    if (s.flags.includes(gt.flag) || s.phase !== 'explorar') continue
    if (!gt.trilhas.some(t => { const p = trilhaDoMapa(m, t); return p.length > 1 && distToPath(s.player, p) < gt.raio })) continue
    flag(s, gt.flag)
    bark(g, gt.bark, s.player, 6)
    const reward = gt.recompensa ? g.city.eventRewards?.[gt.recompensa] : undefined
    if (reward) award(g, { ...reward, provenance: { city: g.city.id, story: gt.historia } })
  }

  if (s.phase === 'explorar') exploreStep(g, dt)
  else if (FASES_ATIVIDADE.includes(s.phase)) {
    const host = hostAtividade(g)
    for (const { def, rt } of ativs(g)) if (rt.fases.includes(s.phase)) rt.passoFase(host, def, dt)
  }
}

function wantsToTalk(g: Game, at: Vec, npcId: string): boolean {
  const s = g.state
  if (dist(s.player, at) >= TALK_RADIUS) return false
  if (s.activeNpcFocus) return s.activeNpcFocus === npcId
  if (atividadeOcupada(g)) return false
  const destination = s.route.at(-1) ?? s.target
  return !destination || dist(destination, at) < TALK_RADIUS
}

/** Morador com conhecimento continua conversável após a missão, incluindo o passante. */
export function npcHasKnowledge(g: Game, id: string): boolean {
  return npcProfileFor(CANONICAL_KNOWLEDGE, g.city.id, id) !== undefined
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
  const host = hostAtividade(g)
  for (const { def, rt } of ativs(g)) if (rt.explorar(host, def, dt)) return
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
    // Morador conduzido por atividade: a atividade decide quando conversa.
    if (atividadeDe(g, n.id)) continue
    if (s.closedNear === n.id) continue
    if (s.activeNpcFocus && s.activeNpcFocus !== n.id) continue
    // Atividade em curso (perseguição, devolução): ninguém mais interrompe (só quem o jogador escolheu).
    if (s.activeNpcFocus !== n.id && atividadeOcupada(g)) continue
    const nodeId = resolveNpcNode(s, g.city, n.id)
    if (nodeId) {
      // Quem também mora num interior (ex.: o vendedor atrás do balcão) vive os capítulos seguintes lá dentro.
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
  for (const { def, rt } of ativs(g)) rt.depoisDosMoradores(host, def, dt)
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
 * Objetivo guiado das cidades sem atividade guiada: segue o enredo da main (capítulos → spots → estação).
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
  const lista = ativs(g)
  const emFase = lista.find(({ rt }) => rt.fases.includes(s.phase))
  if (emFase) return emFase.rt.objetivo(g, emFase.def) ?? null
  if (s.activeNpcFocus) {
    for (const { def, rt } of lista) { const o = rt.objetivoFoco(g, def); if (o !== undefined) return o }
    return npcPos(g, s.activeNpcFocus)
  }
  if (s.guideHighlight?.at) return { ...s.guideHighlight.at }
  if (s.freeExplore) return null
  // Cidade com atividade guiada: a atividade conduz o começo (ex.: o pedido de ajuda e a missão parceira).
  if (lista.length) return lista[0].rt.objetivo(g, lista[0].def) ?? null
  return withNpcPos(g, g.city.npcs.find(n => guidedNpcObjective(g, n)))
    ?? g.city.spots?.find(sp => !sp.opcional && !(sp.doneFlag && s.flags.includes(sp.doneFlag)) && sp.entries.some(e => has(s, e.if)))?.at
    ?? m.stations?.[0]?.at
    ?? null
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
  const lista = ativs(g)
  if (s.phase === 'regata' || s.phase === 'fim') {
    for (const { def, rt } of lista) { const d = rt.dica(g, def); if (d) return d }
    if (s.phase === 'fim') return 'Fim por hoje'
  }
  if (s.activeNpcFocus) {
    for (const { def, rt } of lista) { const d = rt.dicaFoco(g, def); if (d) return d }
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
    for (const { def, rt } of lista) { const d = rt.dicaLivre(g, def); if (d) return d }
    return 'Explore livremente: escolha um morador em Missões ou consulte o Guia.'
  }
  const guiada = lista.find(({ def }) => def.tipo === 'correnteza')
  if (guiada) return dicaGuiada(g, guiada.def, objetivo(g))
  const pendingNpc = g.city.npcs.some(n => guidedNpcObjective(g, n))
  if (pendingNpc) return objetivo(g) ?? g.city.intro
  const pendingSpot = g.city.spots?.find(sp => !sp.opcional && !(sp.doneFlag && s.flags.includes(sp.doneFlag)) && sp.entries.some(e => has(s, e.if)))
  if (pendingSpot) return `Explore: ${pendingSpot.label}`
  if (g.map.stations?.length) return 'Missões desta cidade concluídas! Passeie ou vá à estação de trem.'
  return g.city.intro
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
