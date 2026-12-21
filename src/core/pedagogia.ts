// Núcleo pedagógico (sem DOM, three.js ou áudio). Constituição e decisões: docs/pedagogia.md.
// Duas progressões separadas: XP/nível do Hero (RPG) continua em rpg.ts;
// proficiência demonstrada por idioma vive aqui e só sobe com evidência observável.
import { inferLegacyProgressRaw, RACE_DONE_FLAGS, TRANSIENT_BOAT_FLAGS } from './save-legado.ts'
import { LEVELS, type Level, type Word } from './types.ts'
import { normalizeHero, type Hero } from './rpg.ts'
import type { Lex } from './lexicon.ts'
import { normalizeWorldProgress, type CityProgress as StoryletCityProgress } from './storylets.ts'
import { normalizeDiary, type DiaryStore } from './diario.ts'
import { normalizeInteriorsMap, type SavedCityInteriors } from './interiores.ts'
import { normalizeContasPalavraMap, type ContasPalavraMapa } from './conta-palavra-estado.ts'
import { normalizarProgressoTarefas, temProgressoTarefas, type ProgressoTarefas } from './conversa/tarefa-estado.ts'
import {
  cloneVocabStore, DAY_MS, dueWords, emptyVocabStore, lexToVocab, mergeVocab,
  normalizeVocabStore, normalizeTerm, vocabToLex, type ReviewOutcome, type VocabEntry, type VocabStore,
} from './vocab.ts'

export const CHALLENGE_SCHEMA = 1 as const
export const SAVE_VERSION = 3 as const

/** Habilidades linguísticas acompanhadas no perfil por idioma (`vocabulario` = recuperação ativa). */
export type Skill = 'leitura' | 'escuta' | 'fala' | 'escrita' | 'gramatica' | 'vocabulario'
export const SKILLS: Skill[] = ['leitura', 'escuta', 'fala', 'escrita', 'gramatica', 'vocabulario']

export type Modalidade =
  | 'escolha-dialogo'
  | 'cloze'
  | 'escuta-identificar'
  | 'leitura-identificar'
  | 'leitura-placa'
  | 'fala-livre'
  | 'escrita-curta'
export const MODALIDADES: Modalidade[] = [
  'escolha-dialogo',
  'cloze',
  'escuta-identificar',
  'leitura-identificar',
  'leitura-placa',
  'fala-livre',
  'escrita-curta',
]

export type Assist = 'nenhuma' | 'glosa' | 'repetir' | 'devagar' | 'seta' | 'escolha-guiada' | 'painel'
export const ASSISTS: Assist[] = ['nenhuma', 'glosa', 'repetir', 'devagar', 'seta', 'escolha-guiada', 'painel']

export interface ChallengeLevelSpec {
  /** Apoio oferecido neste nível (ex.: seta, glosa, opções). */
  suporte: string
  /** O que o jogador precisa compreender ou produzir neste nível. */
  complexidade: string
  /** Assistências presentes por padrão na configuração do nível. */
  assistPadrao?: Assist[]
}

export interface ChallengeContext {
  quest: string
  /** Nó principal de diálogo/cena onde o desafio se ancora. */
  no: string
  /** Nós adicionais que compõem o mesmo desafio (ex.: continuidade de pedido). */
  nos?: string[]
  /** Evento do mundo que conclui o desafio (ex.: 'barco_pego', 'padaria'). */
  evento?: string
  /** Resumo narrativo curto para exibição antes/depois. */
  cena?: string
  npc?: string
  fimFlags?: string[]
}

export interface ChallengeEvidenceSpec {
  /** O que conta como demonstração observável da habilidade. */
  demonstrado: string
  /** O que conta apenas como exposição/reconhecimento assistido. */
  exposicao?: string
  /** Se verdadeiro, produção própria sem escolha guiada é o padrão de crédito pleno. */
  exigeProducao?: boolean
}

export interface ChallengeDef {
  id: string
  v: number
  lang: string
  titulo: string
  modalidade: Modalidade
  skill: Skill
  skillsSecundarias?: Skill[]
  mecanismo: string
  contexto: ChallengeContext
  porNivel: Record<Level, ChallengeLevelSpec>
  evidencia: ChallengeEvidenceSpec
  assistPermitida: Assist[]
  /** Termos-chave esperados neste desafio (formas canônicas do lexicon). */
  vocabAlvo?: string[]
  oportunidades?: Partial<Record<Skill, number>>
  interesse?: { id: string; titulo: string; detalhe: string }
  /** Espera declarativa (#620): o desafio só começa quando a flag existir; `texto` é o aviso curto no cartão. */
  aguardando?: { flag: string; texto: string }
}

export interface QuestDef {
  id: string
  v: number
  city: string
  lang: string
  titulo: string
  resumo: string
  interesses: string[]
  desafios: ChallengeDef[]
  /** Previsão declarada de oportunidades de aprendizagem por habilidade. */
  oportunidades: Partial<Record<Skill, number>>
  /** Apenas informativo: nunca bloqueia a entrada na aventura. */
  nivelSugerido?: Level
  bloqueadaPorNivel: false
}

export interface SkillOpportunity {
  skill: Skill
  oportunidades: number
  proporcao: number
  desafios: string[]
}

export interface QuestForecast {
  questId: string
  titulo: string
  lang: string
  level: Level
  totalOportunidades: number
  porSkill: Record<Skill, number>
  distribuicao: SkillOpportunity[]
  principais: Skill[]
  interesses: string[]
  desafios: Array<{
    id: string
    titulo: string
    modalidade: Modalidade
    skill: Skill
    suporte: string
    complexidade: string
    assistPermitida: Assist[]
  }>
  /** Invariante pedagógico: nenhuma aventura fica bloqueada por nível CEFR. */
  bloqueada: false
}

export interface Evidence {
  challengeId: string
  lang: string
  skill: Skill
  ok: boolean
  firstTry: boolean
  assists: Assist[]
  t: number
  modalidade?: Modalidade
  producaoPropria?: boolean
  /** Confiança opcional [0, 1] reportada pelo reconhecedor de fala (metadado de diagnóstico; não fabrica domínio). */
  confiancaFala?: number
  /** Descrição factual para o cartão; não é usada para pontuar. */
  detalhe?: string
  /** Marca eventos de mera conclusão narrativa sem evidência observável. */
  apenasConclusao?: boolean
}

export type EvidenceTier =
  | 'sem-evidencia'
  | 'exposicao'
  | 'reconhecimento-assistido'
  | 'recuperacao-plena'

export interface EvidenceScore {
  /** Ganho em proficiência demonstrada (0..1). */
  demonstrado: number
  /** Ganho em exposição/contato com o idioma (0..1). */
  exposicao: number
  /** Classificação pedagógica da evidência. */
  nivel: EvidenceTier
  /** 1 sem assistência, 0 com assistência (não é crédito de proficiência). */
  fatorAssistencia: number
  /** Assistências efetivas (sem 'nenhuma' e sem duplicatas). */
  assistsUsadas: Assist[]
}

export interface SkillProgress {
  demonstrado: number
  exposicao: number
  ultimo: number
}

export type LangProfile = Record<Skill, SkillProgress>
export type ProfileByLang = Record<string, LangProfile>

export interface PedagogicalReward {
  lang: string
  demonstradoPorSkill: Partial<Record<Skill, number>>
  exposicaoPorSkill: Partial<Record<Skill, number>>
  totalEvidencias: number
  recuperacoesPlenas: number
  reconhecimentosAssistidos: number
  resumo: string
  /** Recompensa pedagógica nunca concede XP de RPG (progressões separadas). */
  rpgXp: 0
}

export interface SkillWeakness {
  skill: Skill
  demonstrado: number
  exposicao: number
  ultimo: number
  motivo: string
}

export interface Priorities {
  fraquezas: SkillWeakness[]
  interesses: string[]
  revisoes: VocabEntry[]
}

/** Limiar padrão (em dias) para considerar uma habilidade já demonstrada como estagnada. */
export const ESTAGNACAO_DIAS_PADRAO = 14
export const SKILLS_COMPREENSAO: readonly Skill[] = ['leitura', 'escuta']
export const SKILLS_PRODUCAO: readonly Skill[] = ['fala', 'escrita', 'gramatica']

export type EquilibrioPerfil =
  | 'sem-dados'
  | 'equilibrado'
  | 'so-compreensao'
  | 'so-producao'
  | 'predominio-compreensao'
  | 'predominio-producao'

export interface SkillEstagnada {
  skill: Skill
  diasSemPratica: number
  ultimo: number
  demonstrado: number
}

export interface DiagnosticoPerfil {
  totalDemonstrado: number
  compreensao: number
  producao: number
  vocabulario: number
  /** Fração de produção sobre (compreensão + produção), em [0, 1] (0 se ambos forem 0). */
  proporcaoProducao: number
  equilibrio: EquilibrioPerfil
  /** Habilidades sem nenhuma demonstração autônoma (`demonstrado === 0`). */
  zeradas: Skill[]
  /** Habilidades com `demonstrado > 0` porém sem prática há >= limiar em relação a `now`. */
  estagnadas: SkillEstagnada[]
}

export interface QuestRecommendation {
  quest: QuestDef
  forecast: QuestForecast
  scoreInteresse: number
  scoreFraqueza: number
  motivos: string[]
  bloqueada: false
}

export type ChoiceReason = 'interesse' | 'habilidade'
export type SavedBoatState = 'antes' | 'devolvido'
export type OrderStage = 'nao-iniciada' | 'pista-lida' | 'entregue' | 'concluida'
export const ORDER_STAGES: readonly OrderStage[] = ['nao-iniciada', 'pista-lida', 'entregue', 'concluida']

export type DiscoveryStage = 'nao-iniciada' | 'fonte-aberta' | 'destino-descoberto' | 'concluida'
export const DISCOVERY_STAGES: readonly DiscoveryStage[] = [
  'nao-iniciada',
  'fonte-aberta',
  'destino-descoberto',
  'concluida',
]

export type DiscoveryResolvedMode = 'leitura' | 'escuta' | 'escrita' | 'fala'
const DISCOVERY_RESOLVED_MODES: readonly DiscoveryResolvedMode[] = ['leitura', 'escuta', 'escrita', 'fala']

export interface DiscoveryProgress {
  discoveryId: string
  variantId: string
  stage: DiscoveryStage
  inspectedSource: boolean
  inspectedTargets: string[]
  hintUsed: boolean
  wrongAttempts: number
  wrongArrivals: number
  firstTry: boolean
  resolvedFirstTry: boolean
  chosenTargetId?: string
  lastWrongTargetId?: string
  assists: Assist[]
  audioVerified?: string
  /** Texto apresentado antes/depois do clipe invalida a modalidade somente-áudio. */
  writtenSeen?: boolean
  resolvedMode?: DiscoveryResolvedMode
  rewarded: { discover?: boolean; arrival?: boolean }
  completedVariants: string[]
  updatedAt: number
}

export interface OrderProgress {
  orderId: string
  variantId: string
  stage: OrderStage
  inspectedOptions: string[]
  clueConsultCount: number
  wrongAttempts: number
  mistakes: number
  firstTry: boolean
  deliveredFirstTry: boolean
  chosenOptionId?: string
  clueAssists: Assist[]
  counterAssists: Assist[]
  audioVerified: { clue?: string; counter?: string }
  /** Texto apresentado antes/depois do clipe invalida a modalidade somente-áudio. */
  writtenSeen?: { clue?: boolean; counter?: boolean }
  rewarded: { clue?: boolean; counter?: boolean; return?: boolean }
  completedVariants: string[]
  lastWrongOptionId?: string
  updatedAt: number
}

export interface CityProgress {
  flags: string[]
  boat: SavedBoatState
  evidence: Evidence[]
  savedByChallenge: Record<string, string[]>
  choiceReasons: Record<string, ChoiceReason>
  challengeAssists?: Record<string, Assist[]>
}

export type SavedWorldCity = StoryletCityProgress

export interface PosicaoSalva { cidade: string; x: number; z: number }

/** Coordenada externa; o mapa atual valida limites e colisão ao retomar. Ausente nos saves antigos. */
export function normalizarPosicaoSalva(raw: unknown): PosicaoSalva | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const { cidade, x, z } = raw as Partial<PosicaoSalva>
  if (typeof cidade !== 'string' || !/^[a-z0-9-]{1,60}$/.test(cidade) ||
      typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) return undefined
  return { cidade, x, z }
}

export interface SavedState {
  v: typeof SAVE_VERSION
  visitas: number
  lenaAmiga: boolean
  lex: Lex
  hero?: Hero
  level?: Level
  profile: ProfileByLang
  vocab: VocabStore
  interesses: string[]
  progresso: Record<string, CityProgress>
  /** Progresso persistido de storylets e memória por NPC por cidade. */
  world?: Record<string, StoryletCityProgress>
  /** Diário persistido de pistas, encaminhamentos e motivos de viagem. */
  diary?: DiaryStore
  /** Progresso cross-cidade de encomendas por dados (compatível com save v3 e PR #46). */
  orders?: Record<string, OrderProgress>
  /** Progresso de desafios declarativos de descoberta de informação (save v3). */
  discoveries?: Record<string, DiscoveryProgress>
  /** Estado persistido das lousas de fiado ("Conta da palavra", protótipo #1070). */
  contas?: ContasPalavraMapa
  /** Estado persistido de interiores por cidade (sessão ativa, visitados e fixtures inspecionadas). */
  interiors?: Record<string, SavedCityInteriors>
  /** Progresso persistido das tarefas comunicativas (5 fases + reencontros). */
  tarefas?: ProgressoTarefas
  /** Relógio do mundo (ms de calendário do jogo), que anda 12× só jogando (core/tempo.ts). */
  relogio?: number
  posicao?: PosicaoSalva
  /** Instante real em que a última sessão foi salva (boas-vindas depois de sumir). */
  ultimaSessao?: number
}

export interface SaveInput {
  visitas?: number
  lenaAmiga?: boolean
  lex?: Lex
  hero?: Hero
  level?: Level
  profile?: ProfileByLang
  vocab?: VocabStore
  interesses?: string[]
  progresso?: Record<string, CityProgress>
  world?: Record<string, StoryletCityProgress>
  diary?: DiaryStore
  orders?: Record<string, OrderProgress>
  discoveries?: Record<string, DiscoveryProgress>
  contas?: ContasPalavraMapa
  interiors?: Record<string, SavedCityInteriors>
  tarefas?: ProgressoTarefas
  /** Relógio do mundo (ms de calendário do jogo), que anda 12× só jogando (core/tempo.ts). */
  relogio?: number
  posicao?: PosicaoSalva
  /** Instante real em que a última sessão foi salva (boas-vindas depois de sumir). */
  ultimaSessao?: number
}

export interface MigrateOptions {
  defaultLang?: string
  lexicon?: Word[]
  /** Lex legado era global; repartir entradas reconhecíveis sem usar a cidade do herói. */
  legacyLexicons?: Record<string, Word[]>
  now?: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Valida se uma definição de desafio respeita o contrato versionado (`CHALLENGE_SCHEMA`). */
export function validateChallenge(def: ChallengeDef): { ok: boolean; erros: string[] } {
  const erros: string[] = []
  if (def.v !== CHALLENGE_SCHEMA) erros.push(`versão inválida: ${def.v} (esperado ${CHALLENGE_SCHEMA})`)
  if (!def.id?.trim()) erros.push('id ausente')
  if (!def.lang?.trim()) erros.push('lang ausente')
  if (!def.titulo?.trim()) erros.push('titulo ausente')
  if (!MODALIDADES.includes(def.modalidade)) erros.push(`modalidade inválida: ${String(def.modalidade)}`)
  if (!SKILLS.includes(def.skill)) erros.push(`skill inválida: ${String(def.skill)}`)
  if (!def.mecanismo?.trim()) erros.push('mecanismo ausente')
  if (!def.contexto?.quest?.trim() || !def.contexto?.no?.trim()) erros.push('contexto incompleto (quest/no)')
  if (!def.evidencia?.demonstrado?.trim()) erros.push('evidencia.demonstrado ausente')
  if (!Array.isArray(def.assistPermitida) || def.assistPermitida.length === 0) {
    erros.push('assistPermitida vazia')
  } else if (def.assistPermitida.some(a => !ASSISTS.includes(a))) {
    erros.push('assistPermitida contém valor inválido')
  }
  for (const level of LEVELS) {
    const spec = def.porNivel?.[level]
    if (!spec || !spec.suporte?.trim() || !spec.complexidade?.trim()) {
      erros.push(`porNivel.${level} incompleto`)
    }
  }
  return { ok: erros.length === 0, erros }
}

/** Nunca bloqueia uma aventura por nível CEFR nem por perfil. */
export function canPlayQuest(_quest: QuestDef, _profile?: LangProfile | ProfileByLang, _level?: Level): { allowed: true } {
  return { allowed: true }
}

/** Calcula a previsão de oportunidades por habilidade antes de começar a quest. */
export function forecast(quest: QuestDef, level: Level): QuestForecast {
  const porSkill: Record<Skill, number> = {
    leitura: 0, escuta: 0, fala: 0, escrita: 0, gramatica: 0, vocabulario: 0,
  }
  for (const s of SKILLS) {
    const declared = quest.oportunidades[s]
    if (typeof declared === 'number' && declared >= 0) porSkill[s] = declared
    else porSkill[s] = quest.desafios.reduce((sum, d) => sum + (d.oportunidades?.[s] ?? 0), 0)
  }
  const bySkillChallenges: Record<Skill, string[]> = {
    leitura: [], escuta: [], fala: [], escrita: [], gramatica: [], vocabulario: [],
  }
  for (const d of quest.desafios) {
    bySkillChallenges[d.skill].push(d.id)
    if (porSkill[d.skill] === 0) porSkill[d.skill] = 1
    for (const sec of d.skillsSecundarias ?? []) {
      if (!bySkillChallenges[sec].includes(d.id)) bySkillChallenges[sec].push(d.id)
    }
  }
  const totalOportunidades = SKILLS.reduce((sum, s) => sum + porSkill[s], 0)
  const distribuicao: SkillOpportunity[] = SKILLS
    .map(skill => ({
      skill,
      oportunidades: porSkill[skill],
      proporcao: totalOportunidades > 0 ? round2(porSkill[skill] / totalOportunidades) : 0,
      desafios: bySkillChallenges[skill],
    }))
    .sort((a, b) => b.oportunidades - a.oportunidades || SKILLS.indexOf(a.skill) - SKILLS.indexOf(b.skill))

  const principais = distribuicao.filter(x => x.oportunidades > 0).map(x => x.skill)

  return {
    questId: quest.id,
    titulo: quest.titulo,
    lang: quest.lang,
    level,
    totalOportunidades,
    porSkill,
    distribuicao,
    principais,
    interesses: [...quest.interesses],
    desafios: quest.desafios.map(d => ({
      id: d.id,
      titulo: d.titulo,
      modalidade: d.modalidade,
      skill: d.skill,
      suporte: d.porNivel[level].suporte,
      complexidade: d.porNivel[level].complexidade,
      assistPermitida: [...d.assistPermitida],
    })),
    bloqueada: false,
  }
}

/**
 * Pontua uma evidência observável:
 * - Conclusão sem evidência (`apenasConclusao`): 0 demonstrado, 0 exposição.
 * - Tentativa incorreta (`!ok`): 0 demonstrado, 0.3 exposição (contato com feedback).
 * - Recuperação genuína sem assistência na 1ª tentativa: crédito pleno (1.0 demonstrado).
 * - Ajuda ou nova tentativa conta só como exposição, nunca como demonstração autônoma.
 */
/**
 * Confiança do reconhecedor de fala em [0, 1], ou `undefined` quando ausente/inválida.
 * Única régua de saneamento de `Evidence.confiancaFala` (save e motores puros como o cloze).
 * É metadado de diagnóstico: não entra em `scoreEvidence` enquanto a decisão 3 da auditoria estiver aberta.
 */
export function sanitizarConfiancaFala(valor: unknown): number | undefined {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return undefined
  return Math.min(1, Math.max(0, valor))
}

/**
 * Abaixo deste `confidence` o reconhecedor de fala hesitou na transcrição. Régua única do aviso de fala
 * (diálogo em src/ui/hud.ts e conversa livre em src/ui/conversa-livre.ts).
 */
export const CONFIANCA_FALA_BAIXA = 0.6

/**
 * Aviso honesto quando o microfone transcreveu com pouca certeza, ou `null` quando não há o que avisar.
 * O jogo não mede pronúncia: o `confidence` do reconhecedor mistura pronúncia, ruído e microfone, então o texto
 * não dá nota nem diz que a pronúncia está errada; só convida a conferir com o modelo. Não muda crédito.
 * `0` exato é tratado como "não informado": há navegadores que mandam 0 em todo resultado final.
 */
export function avisoConfiancaFala(valor: unknown): string | null {
  const c = sanitizarConfiancaFala(valor)
  if (c === undefined || c <= 0 || c >= CONFIANCA_FALA_BAIXA) return null
  return 'O microfone entendeu, mas com pouca certeza. O jogo não mede pronúncia: ouça o modelo e confira se soou igual.'
}

export function scoreEvidence(ev: Evidence): EvidenceScore {
  const assistsUsadas = [...new Set(ev.assists.filter((a): a is Exclude<Assist, 'nenhuma'> => a !== 'nenhuma'))]

  if (ev.apenasConclusao) {
    return { demonstrado: 0, exposicao: 0, nivel: 'sem-evidencia', fatorAssistencia: 0, assistsUsadas }
  }
  if (!ev.ok) {
    return { demonstrado: 0, exposicao: 0.3, nivel: 'exposicao', fatorAssistencia: 0, assistsUsadas }
  }

  const exigeProducaoPropria = ev.modalidade === 'fala-livre'
    || ev.modalidade === 'escrita-curta'
    || ev.modalidade === 'cloze'
  const assistido = assistsUsadas.length > 0 || ev.producaoPropria === false ||
    ev.modalidade === 'escolha-dialogo' ||
    (exigeProducaoPropria && ev.producaoPropria !== true)
  const pleno = !assistido && ev.firstTry
  return {
    demonstrado: pleno ? 1 : 0,
    exposicao: 1,
    nivel: pleno ? 'recuperacao-plena' : assistido ? 'reconhecimento-assistido' : 'exposicao',
    fatorAssistencia: assistido ? 0 : 1,
    assistsUsadas,
  }
}

export function emptyLangProfile(): LangProfile {
  return {
    leitura: { demonstrado: 0, exposicao: 0, ultimo: 0 },
    escuta: { demonstrado: 0, exposicao: 0, ultimo: 0 },
    fala: { demonstrado: 0, exposicao: 0, ultimo: 0 },
    escrita: { demonstrado: 0, exposicao: 0, ultimo: 0 },
    gramatica: { demonstrado: 0, exposicao: 0, ultimo: 0 },
    vocabulario: { demonstrado: 0, exposicao: 0, ultimo: 0 },
  }
}

export function normalizeLangProfile(raw: unknown): LangProfile {
  const base = emptyLangProfile()
  if (!raw || typeof raw !== 'object') return base
  const obj = raw as Partial<Record<Skill, Partial<SkillProgress>>>
  for (const s of SKILLS) {
    const p = obj[s]
    if (!p || typeof p !== 'object') continue
    base[s] = {
      demonstrado: Math.max(0, round2(Number(p.demonstrado) || 0)),
      exposicao: Math.max(0, round2(Number(p.exposicao) || 0)),
      ultimo: Math.max(0, Number(p.ultimo) || 0),
    }
  }
  return base
}

export function normalizeProfiles(raw: unknown): ProfileByLang {
  const out: ProfileByLang = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [lang, prof] of Object.entries(raw as Record<string, unknown>)) {
    const normLang = lang.trim().toLowerCase()
    if (!normLang) continue
    out[normLang] = normalizeLangProfile(prof)
  }
  return out
}

export function getLangProfile(profiles: ProfileByLang, lang: string): LangProfile {
  const normLang = lang.trim().toLowerCase()
  return profiles[normLang] ? normalizeLangProfile(profiles[normLang]) : emptyLangProfile()
}

/** Aplica uma evidência ao perfil de um idioma (função pura). */
export function applyEvidence(profile: LangProfile, ev: Evidence): LangProfile {
  const score = scoreEvidence(ev)
  const next = normalizeLangProfile(profile)
  if (score.nivel === 'sem-evidencia') return next
  const cur = next[ev.skill]
  next[ev.skill] = {
    demonstrado: round2(cur.demonstrado + score.demonstrado),
    exposicao: round2(cur.exposicao + score.exposicao),
    ultimo: Math.max(cur.ultimo, ev.t),
  }
  return next
}

/** Aplica uma evidência no mapa de perfis por idioma, isolando cada língua. */
export function applyEvidenceByLang(profiles: ProfileByLang, ev: Evidence): ProfileByLang {
  const lang = ev.lang.trim().toLowerCase()
  const out = normalizeProfiles(profiles)
  out[lang] = applyEvidence(out[lang] ?? emptyLangProfile(), ev)
  return out
}

/** Aplica apenas a exposição de uma evidência (mantém `demonstrado` inalterado; usado em repetições fora da janela do elo). */
export function applyExposure(profile: LangProfile, ev: Evidence): LangProfile {
  const score = scoreEvidence(ev)
  const next = normalizeLangProfile(profile)
  if (score.nivel === 'sem-evidencia') return next
  const cur = next[ev.skill]
  next[ev.skill] = {
    demonstrado: cur.demonstrado,
    exposicao: round2(cur.exposicao + score.exposicao),
    ultimo: Math.max(cur.ultimo, ev.t),
  }
  return next
}

/** Aplica apenas exposição no mapa de perfis por idioma, isolando cada língua. */
export function applyExposureByLang(profiles: ProfileByLang, ev: Evidence): ProfileByLang {
  const lang = ev.lang.trim().toLowerCase()
  const out = normalizeProfiles(profiles)
  out[lang] = applyExposure(out[lang] ?? emptyLangProfile(), ev)
  return out
}

/** Converte um resultado de revisão de vocabulário em `Evidence` para a skill `'vocabulario'`. */
export function vocabReviewEvidence(entry: Pick<VocabEntry, 'key' | 'lang'>, outcome: ReviewOutcome, t: number): Evidence {
  if (outcome === 'recuperou') {
    return {
      challengeId: `vocab:${entry.key}`,
      lang: entry.lang,
      skill: 'vocabulario',
      ok: true,
      firstTry: true,
      assists: ['nenhuma'],
      t,
      producaoPropria: true,
    }
  }
  if (outcome === 'reconheceu-assistido') {
    return {
      challengeId: `vocab:${entry.key}`,
      lang: entry.lang,
      skill: 'vocabulario',
      ok: true,
      firstTry: true,
      assists: ['glosa'],
      t,
      producaoPropria: false,
    }
  }
  return {
    challengeId: `vocab:${entry.key}`,
    lang: entry.lang,
    skill: 'vocabulario',
    ok: false,
    firstTry: false,
    assists: ['nenhuma'],
    t,
  }
}

/** Calcula a recompensa pedagógica pós-execução exclusivamente a partir das evidências reais. */
export function pedagogicalReward(evidences: Evidence[], lang?: string): PedagogicalReward {
  const normLang = lang?.trim().toLowerCase()
  const list = normLang ? evidences.filter(e => e.lang.trim().toLowerCase() === normLang) : evidences
  const demonstradoPorSkill: Partial<Record<Skill, number>> = {}
  const exposicaoPorSkill: Partial<Record<Skill, number>> = {}
  let totalEvidencias = 0
  let recuperacoesPlenas = 0
  let reconhecimentosAssistidos = 0

  for (const ev of list) {
    const sc = scoreEvidence(ev)
    if (sc.nivel === 'sem-evidencia') continue
    totalEvidencias++
    if (sc.nivel === 'recuperacao-plena') recuperacoesPlenas++
    if (sc.nivel === 'reconhecimento-assistido') reconhecimentosAssistidos++
    if (sc.demonstrado > 0) {
      demonstradoPorSkill[ev.skill] = round2((demonstradoPorSkill[ev.skill] ?? 0) + sc.demonstrado)
    }
    if (sc.exposicao > 0) {
      exposicaoPorSkill[ev.skill] = round2((exposicaoPorSkill[ev.skill] ?? 0) + sc.exposicao)
    }
  }

  const resolvedLang = normLang ?? list[0]?.lang ?? ''
  let resumo: string
  if (totalEvidencias === 0) {
    resumo = 'Nenhuma evidência observável registrada ainda.'
  } else if (recuperacoesPlenas > 0) {
    resumo = `${recuperacoesPlenas} recuperação(ões) sem assistência registrada(s) em ${totalEvidencias} evidência(s).`
  } else if (reconhecimentosAssistidos > 0) {
    resumo = `${reconhecimentosAssistidos} reconhecimento(s) assistido(s): boa exposição; tente sem ajuda para demonstrar.`
  } else {
    resumo = `${totalEvidencias} evidência(s) de exposição registrada(s).`
  }

  return {
    lang: resolvedLang,
    demonstradoPorSkill,
    exposicaoPorSkill,
    totalEvidencias,
    recuperacoesPlenas,
    reconhecimentosAssistidos,
    resumo,
    rpgXp: 0,
  }
}

/**
 * Diagnóstico puro do perfil linguístico (nunca diminui `demonstrado`):
 * reporta equilíbrio compreensão vs produção, habilidades ainda zeradas e habilidades estagnadas em relação a `now`.
 */
export function diagnosticoPerfil(
  profile: LangProfile,
  now?: number,
  opts: { estagnacaoDias?: number } = {},
): DiagnosticoPerfil {
  const norm = normalizeLangProfile(profile)
  const compreensao = round2(SKILLS_COMPREENSAO.reduce((sum, s) => sum + norm[s].demonstrado, 0))
  const producao = round2(SKILLS_PRODUCAO.reduce((sum, s) => sum + norm[s].demonstrado, 0))
  const vocabulario = round2(norm.vocabulario.demonstrado)
  const totalDemonstrado = round2(SKILLS.reduce((sum, s) => sum + norm[s].demonstrado, 0))
  const base = compreensao + producao
  const proporcaoProducao = base > 0 ? round2(producao / base) : 0

  let equilibrio: EquilibrioPerfil
  if (compreensao === 0 && producao === 0) equilibrio = 'sem-dados'
  else if (compreensao > 0 && producao === 0) equilibrio = 'so-compreensao'
  else if (producao > 0 && compreensao === 0) equilibrio = 'so-producao'
  else if (proporcaoProducao < 0.35) equilibrio = 'predominio-compreensao'
  else if (proporcaoProducao > 0.65) equilibrio = 'predominio-producao'
  else equilibrio = 'equilibrado'

  const zeradas = SKILLS.filter(s => norm[s].demonstrado === 0)

  const estagnadas: SkillEstagnada[] = []
  const hasNow = typeof now === 'number' && Number.isFinite(now)
  const limiarDias = Math.max(
    1,
    typeof opts.estagnacaoDias === 'number' && Number.isFinite(opts.estagnacaoDias)
      ? opts.estagnacaoDias
      : ESTAGNACAO_DIAS_PADRAO,
  )
  if (hasNow) {
    const limiarMs = limiarDias * DAY_MS
    for (const skill of SKILLS) {
      const p = norm[skill]
      if (p.demonstrado <= 0 || p.ultimo <= 0) continue
      const decorridosMs = now - p.ultimo
      if (decorridosMs >= limiarMs) {
        estagnadas.push({
          skill,
          diasSemPratica: Math.floor(decorridosMs / DAY_MS),
          ultimo: p.ultimo,
          demonstrado: p.demonstrado,
        })
      }
    }
    estagnadas.sort((a, b) => b.diasSemPratica - a.diasSemPratica || SKILLS.indexOf(a.skill) - SKILLS.indexOf(b.skill))
  }

  return {
    totalDemonstrado,
    compreensao,
    producao,
    vocabulario,
    proporcaoProducao,
    equilibrio,
    zeradas,
    estagnadas,
  }
}

/**
 * Calcula prioridades pedagógicas para orientar a escolha de aventuras:
 * - fraquezas: habilidades com menor proficiência demonstrada (priorizando onde há exposição sem demonstração),
 * - interesses: temas escolhidos pelo jogador,
 * - revisoes: palavras vencidas (`due <= now`) para recuperação ativa.
 */
export function priorities(
  profile: LangProfile,
  vocab: VocabStore,
  interesses: string[] = [],
  opts: { lang?: string; now?: number; reviewLimit?: number; estagnacaoDias?: number } = {},
): Priorities {
  const norm = normalizeLangProfile(profile)
  const hasNow = typeof opts.now === 'number' && Number.isFinite(opts.now)
  const limiarDias = Math.max(
    1,
    typeof opts.estagnacaoDias === 'number' && Number.isFinite(opts.estagnacaoDias)
      ? opts.estagnacaoDias
      : ESTAGNACAO_DIAS_PADRAO,
  )
  const limiarMs = limiarDias * DAY_MS
  const fraquezas: SkillWeakness[] = SKILLS
    .map(skill => {
      const p = norm[skill]
      const estagnada = hasNow && p.demonstrado > 0 && p.ultimo > 0 && (opts.now! - p.ultimo) >= limiarMs
      const diasParado = estagnada ? Math.floor((opts.now! - p.ultimo) / DAY_MS) : 0
      let motivo: string
      if (p.demonstrado === 0 && p.exposicao === 0) motivo = 'Ainda não praticada'
      else if (p.demonstrado === 0 && p.exposicao > 0) motivo = 'Só exposição assistida; falta demonstração própria'
      else if (estagnada && p.exposicao > p.demonstrado * 2) motivo = `Muita exposição assistida e sem prática há ${diasParado} dias`
      else if (estagnada) motivo = `Sem prática recente (há ${diasParado} dias)`
      else if (p.exposicao > p.demonstrado * 2) motivo = 'Muita exposição assistida em relação ao demonstrado'
      else motivo = 'Menor proficiência demonstrada no perfil'
      return { skill, demonstrado: p.demonstrado, exposicao: p.exposicao, ultimo: p.ultimo, motivo }
    })
    .sort((a, b) => {
      if (a.demonstrado !== b.demonstrado) return a.demonstrado - b.demonstrado
      // Empate em demonstrado: quem já teve exposição sem demonstrar vem antes; depois quem tem mais tempo parado.
      if (b.exposicao !== a.exposicao) return b.exposicao - a.exposicao
      if (a.ultimo !== b.ultimo) return a.ultimo - b.ultimo
      return SKILLS.indexOf(a.skill) - SKILLS.indexOf(b.skill)
    })

  const interessesNorm = [...new Set(interesses.map(i => i.trim().toLowerCase()).filter(Boolean))]
  const revisoes = dueWords(vocab, { lang: opts.lang, now: opts.now, limit: opts.reviewLimit })

  return { fraquezas, interesses: interessesNorm, revisoes }
}

/** Ordena quests por aderência a interesses e/ou fraquezas, sem nunca bloquear nenhuma quest. */
export function rankQuests(quests: QuestDef[], prio: Priorities, level: Level): QuestRecommendation[] {
  const topWeak = new Set(prio.fraquezas.slice(0, 3).map(f => f.skill))
  const interestSet = new Set(prio.interesses)

  return quests
    .map(quest => {
      const fc = forecast(quest, level)
      const matchedInterests = quest.interesses.filter(i => interestSet.has(i.trim().toLowerCase()))
      const matchedWeak = fc.principais.filter(s => topWeak.has(s))
      const scoreInteresse = matchedInterests.length
      const scoreFraqueza = matchedWeak.reduce((sum, s) => sum + fc.porSkill[s], 0)
      const motivos: string[] = []
      if (matchedInterests.length) motivos.push(`Interesse: ${matchedInterests.join(', ')}`)
      if (matchedWeak.length) motivos.push(`Fortalece: ${matchedWeak.join(', ')}`)
      if (!motivos.length) motivos.push('Aventura livre para explorar')
      return { quest, forecast: fc, scoreInteresse, scoreFraqueza, motivos, bloqueada: false as const }
    })
    .sort((a, b) => (b.scoreInteresse + b.scoreFraqueza) - (a.scoreInteresse + a.scoreFraqueza))
}

const TRANSIENT_THEO_BIS_FLAGS = new Set([
  'theo:bis-repetir',
  'theo:bis-surpreender',
  'theo:bis-tocou-valsa',
  'theo:bis-tocou-alegre',
])
export { RACE_DONE_FLAGS }

/** Sanitiza flags da memória única de Théo (#48): descarta flags transitórias de bis sem conclusão e impede estilos duplicados. */
export function sanitizeTheoFlags(rawFlags: readonly string[]): string[] {
  const unique = [...new Set(rawFlags.filter((f): f is string => typeof f === 'string' && f.trim().length > 0).map(f => f.trim()))]
  // A conclusão e a guarda de pagamento são gravadas na mesma escolha.
  // Saves legados/repartidos podem ter somente uma delas; restaure a guarda,
  // nunca XP, amizade ou proficiência a partir de uma flag.
  const add = (f: string) => { if (!unique.includes(f)) unique.push(f) }
  const hasTheoBisConcluido = unique.includes('theo:bis-concluido') || unique.includes('theo:bis-recompensado')
  if (hasTheoBisConcluido) {
    add('theo:bis-concluido')
    add('theo:bis-recompensado')
  }
  if (hasTheoBisConcluido || unique.includes('theo:ouviu') || unique.includes('theo:estreia-recompensada')) {
    add('theo')
    add('theo:ouviu')
    add('theo:estreia-recompensada')
  }
  const hasValsa = unique.includes('theo:estilo-valsa')
  return unique.filter(f => {
    if (!hasTheoBisConcluido && (TRANSIENT_THEO_BIS_FLAGS.has(f) || f.startsWith('theo:dedicatoria:'))) return false
    if (f === 'theo:estilo-alegre' && hasValsa) return false
    return true
  })
}

export function emptyCityProgress(): CityProgress {
  return { flags: [], boat: 'antes', evidence: [], savedByChallenge: {}, choiceReasons: {} }
}

function normalizeEvidence(raw: unknown): Evidence | null {
  if (!raw || typeof raw !== 'object') return null
  const e = raw as Record<string, unknown>
  const challengeId = typeof e.challengeId === 'string' ? e.challengeId.trim() : ''
  const lang = typeof e.lang === 'string' ? e.lang.trim().toLowerCase() : ''
  if (!challengeId || !lang || !SKILLS.includes(e.skill as Skill)) return null
  const assists = Array.isArray(e.assists)
    ? [...new Set(e.assists.filter((a): a is Assist => typeof a === 'string' && ASSISTS.includes(a as Assist)))]
    : []
  const validAssists = Array.isArray(e.assists) && e.assists.every(a => ASSISTS.includes(a as Assist))
  const ev: Evidence = {
    challengeId,
    lang,
    skill: e.skill as Skill,
    ok: e.ok === true,
    firstTry: e.firstTry === true,
    assists: validAssists ? (assists.length ? assists : ['nenhuma']) : ['escolha-guiada'],
    t: Math.max(0, Number(e.t) || 0),
  }
  if (typeof e.modalidade === 'string' && MODALIDADES.includes(e.modalidade as Modalidade)) {
    ev.modalidade = e.modalidade as Modalidade
  }
  if (typeof e.producaoPropria === 'boolean') ev.producaoPropria = e.producaoPropria
  const confiancaFala = sanitizarConfiancaFala(e.confiancaFala)
  if (confiancaFala !== undefined) ev.confiancaFala = confiancaFala
  if (typeof e.detalhe === 'string') ev.detalhe = e.detalhe
  if (typeof e.apenasConclusao === 'boolean') ev.apenasConclusao = e.apenasConclusao
  return ev
}

/**
 * Sanitiza progresso de uma cidade para evitar softlocks ao persistir/restaurar:
 * - Nunca persiste estados transitórios incompletos (`boat: 'fugindo' | 'pego'` sem `'devolvido'`).
 * - Remove flags transitórias de perseguição (`falou_lena`, `reabriu`, `ajudando`, `ignorou`, `saudou`),
 *   `pego`/`preso`/`amiga_nova`/`amiga` sem `devolvido`, `item:*`/`tuete:*` sem `padaria`,
 *   `reencontro` sem `devolvido`+`padaria`, e `rennen_aberto` sem conclusão da corrida.
 */
export function sanitizeCityProgress(raw: unknown): CityProgress {
  if (!raw || typeof raw !== 'object') return emptyCityProgress()
  const obj = raw as Record<string, unknown>
  const rawFlags = sanitizeTheoFlags(Array.isArray(obj.flags) ? obj.flags : [])
  const hasDevolvido = rawFlags.includes('devolvido') || obj.boat === 'devolvido'
  const hasPadaria = rawFlags.includes('padaria')
  const hasRaceDone = RACE_DONE_FLAGS.some(f => rawFlags.includes(f))

  const flags: string[] = []
  for (const f of rawFlags) {
    if (TRANSIENT_BOAT_FLAGS.has(f)) continue
    if (!hasDevolvido && (f === 'pego' || f === 'preso' || f === 'amiga_nova' || f === 'amiga')) continue
    if (!hasPadaria && (f.startsWith('item:') || f.startsWith('tuete:'))) continue
    if ((!hasDevolvido || !hasPadaria) && RACE_DONE_FLAGS.includes(f)) continue
    if ((!hasRaceDone || !hasDevolvido || !hasPadaria) && f === 'rennen_aberto') continue
    if ((!hasDevolvido || !hasPadaria) && f === 'reencontro') continue
    flags.push(f)
  }
  if (hasDevolvido && !flags.includes('devolvido')) flags.unshift('devolvido')
  if (hasDevolvido && !flags.includes('amiga')) flags.push('amiga')

  const evidence: Evidence[] = []
  if (Array.isArray(obj.evidence)) {
    for (const item of obj.evidence) {
      const ev = normalizeEvidence(item)
      if (ev) evidence.push(ev)
    }
  }

  const savedByChallenge: Record<string, string[]> = {}
  if (obj.savedByChallenge && typeof obj.savedByChallenge === 'object') {
    for (const [cid, list] of Object.entries(obj.savedByChallenge as Record<string, unknown>)) {
      const k = cid.trim()
      if (!k || !Array.isArray(list)) continue
      const vals = [...new Set(list.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map(x => x.trim()))]
      if (vals.length) savedByChallenge[k] = vals
    }
  }

  const choiceReasons: Record<string, ChoiceReason> = {}
  if (obj.choiceReasons && typeof obj.choiceReasons === 'object') {
    for (const [cid, reason] of Object.entries(obj.choiceReasons as Record<string, unknown>)) {
      const k = cid.trim()
      if (!k) continue
      if (reason === 'interesse' || reason === 'habilidade') choiceReasons[k] = reason
    }
  }

  const challengeAssists: Record<string, Assist[]> = {}
  if (obj.challengeAssists && typeof obj.challengeAssists === 'object') {
    for (const [id, values] of Object.entries(obj.challengeAssists)) {
      if (!Array.isArray(values)) continue
      const assists = [...new Set(values.filter((a): a is Assist => ASSISTS.includes(a as Assist) && a !== 'nenhuma'))]
      if (assists.length) challengeAssists[id] = assists
    }
  }
  return {
    flags,
    ...(Object.keys(challengeAssists).length ? { challengeAssists } : {}),
    boat: hasDevolvido ? 'devolvido' : 'antes',
    evidence,
    savedByChallenge,
    choiceReasons,
  }
}

export function hasCityProgressData(progress: CityProgress): boolean {
  return progress.flags.length > 0
    || progress.boat === 'devolvido'
    || progress.evidence.length > 0
    || Object.keys(progress.savedByChallenge).length > 0
    || Object.keys(progress.choiceReasons).length > 0
    || Object.keys(progress.challengeAssists ?? {}).length > 0
}

export function normalizeProgressMap(raw: unknown): Record<string, CityProgress> {
  const out: Record<string, CityProgress> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [cityId, prog] of Object.entries(raw as Record<string, unknown>)) {
    const key = cityId.trim().toLowerCase()
    if (!key) continue
    const clean = sanitizeCityProgress(prog)
    if (hasCityProgressData(clean)) out[key] = clean
  }
  return out
}

function cleanStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return [...new Set(raw.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map(x => x.trim()))]
}

function cleanAssistList(raw: unknown): Assist[] {
  if (!Array.isArray(raw)) return []
  return [...new Set(raw.filter((a): a is Assist => typeof a === 'string' && ASSISTS.includes(a as Assist) && a !== 'nenhuma'))]
}

// Perder metadados de uma tentativa não pode transformá-la em demonstração
// nem pagar uma etapa outra vez.
export function normalizeOrderProgress(raw: unknown, fallbackId?: string): OrderProgress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  const orderId = fallbackId?.trim() || (typeof o.orderId === 'string' ? o.orderId.trim() : '')
  if (!orderId || ['__proto__', 'constructor', 'prototype'].includes(orderId)) return null
  const variantId = typeof o.variantId === 'string' ? o.variantId.trim() : ''
  const chosenOptionId = typeof o.chosenOptionId === 'string' ? o.chosenOptionId.trim() : ''
  const completedVariants = cleanStringList(o.completedVariants)
  const rawRewarded = o.rewarded && typeof o.rewarded === 'object' ? o.rewarded as Record<string, unknown> : {}
  const validStage = typeof o.stage === 'string' && ORDER_STAGES.includes(o.stage as OrderStage)
  const stage: OrderStage = validStage
    ? o.stage as OrderStage
    : chosenOptionId
      ? completedVariants.includes(variantId) ? 'concluida' : 'entregue'
      : variantId ? 'pista-lida' : 'nao-iniciada'
  const audioVerified: OrderProgress['audioVerified'] = {}
  const rawAudio = o.audioVerified && typeof o.audioVerified === 'object' ? o.audioVerified as Record<string, unknown> : {}
  // Booleanos de saves antigos não identificam o clipe efetivamente ouvido.
  for (const side of ['clue', 'counter'] as const) {
    const id = rawAudio[side]
    if (typeof id === 'string' && id.trim()) audioVerified[side] = id.trim()
  }
  const writtenSeen: NonNullable<OrderProgress['writtenSeen']> = {}
  const rawWritten = o.writtenSeen && typeof o.writtenSeen === 'object' ? o.writtenSeen as Record<string, unknown> : null
  // Versões antigas desta fatia sempre exibiam texto; não se presume escuta.
  for (const side of ['clue', 'counter'] as const) {
    if (rawWritten?.[side] === true || (!rawWritten && stage !== 'nao-iniciada')) writtenSeen[side] = true
    if (writtenSeen[side]) delete audioVerified[side]
  }
  const rewarded: OrderProgress['rewarded'] = {}
  for (const [i, side] of (['clue', 'counter', 'return'] as const).entries()) {
    if (rawRewarded[side] === true || ORDER_STAGES.indexOf(stage) > i || completedVariants.length) rewarded[side] = true
  }
  const count = (v: unknown) => {
    const n = typeof v === 'number' || typeof v === 'string' ? Number(v) : 0
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0
  }
  const lastWrongOptionId = typeof o.lastWrongOptionId === 'string' ? o.lastWrongOptionId.trim() : ''
  const wrongAttempts = Math.max(count(o.wrongAttempts), count(o.mistakes), lastWrongOptionId ? 1 : 0)
  const assists = (value: unknown): Assist[] => {
    const list = cleanAssistList(value)
    if (stage === 'pista-lida' && (!validStage || !Array.isArray(value) || value.some(a => !ASSISTS.includes(a as Assist)))) {
      if (!list.includes('escolha-guiada')) list.push('escolha-guiada')
    }
    return list
  }
  return {
    orderId, variantId, stage, inspectedOptions: cleanStringList(o.inspectedOptions),
    clueConsultCount: count(o.clueConsultCount), wrongAttempts, mistakes: wrongAttempts,
    firstTry: validStage && o.firstTry === true && wrongAttempts === 0,
    deliveredFirstTry: o.deliveredFirstTry === true && wrongAttempts === 0,
    clueAssists: assists(o.clueAssists), counterAssists: assists(o.counterAssists),
    audioVerified, writtenSeen, rewarded, completedVariants, updatedAt: count(o.updatedAt),
    ...(chosenOptionId ? { chosenOptionId } : {}),
    ...(lastWrongOptionId ? { lastWrongOptionId } : {}),
  }
}

export function normalizeOrdersMap(raw: unknown): Record<string, OrderProgress> {
  const out: Record<string, OrderProgress> = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [id, entry] of Object.entries(raw)) {
    const clean = normalizeOrderProgress(entry, id)
    if (clean) out[clean.orderId] = clean
  }
  return out
}

// Normalização conservadora: save parcial/corrompido nunca converte tentativa incompleta
// em demonstração autônoma nem repaga recompensa.
export function normalizeDiscoveryProgress(raw: unknown, fallbackId?: string): DiscoveryProgress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  const discoveryId = fallbackId?.trim() || (typeof o.discoveryId === 'string' ? o.discoveryId.trim() : '')
  if (!discoveryId || ['__proto__', 'constructor', 'prototype'].includes(discoveryId)) return null
  const variantId = typeof o.variantId === 'string' ? o.variantId.trim() : ''
  const chosenTargetId = typeof o.chosenTargetId === 'string' ? o.chosenTargetId.trim() : ''
  const lastWrongTargetId = typeof o.lastWrongTargetId === 'string' ? o.lastWrongTargetId.trim() : ''
  const completedVariants = cleanStringList(o.completedVariants)
  const inspectedTargets = cleanStringList(o.inspectedTargets)
  const validStage = typeof o.stage === 'string' && DISCOVERY_STAGES.includes(o.stage as DiscoveryStage)
  const stage: DiscoveryStage = validStage
    ? o.stage as DiscoveryStage
    : chosenTargetId
      ? (variantId && completedVariants.includes(variantId) ? 'concluida' : 'destino-descoberto')
      : variantId ? 'fonte-aberta' : 'nao-iniciada'

  const count = (v: unknown) => {
    const n = typeof v === 'number' || typeof v === 'string' ? Number(v) : 0
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0
  }

  const wrongAttempts = Math.max(count(o.wrongAttempts), lastWrongTargetId ? 1 : 0)
  const wrongArrivals = count(o.wrongArrivals)
  const hintUsed = o.hintUsed === true
  const inspectedSource = o.inspectedSource === true

  const assists = cleanAssistList(o.assists)
  if (hintUsed && !assists.includes('seta')) assists.push('seta')
  // Campos ausentes ou de tipo inesperado numa tentativa em andamento não
  // constituem prova de que nunca houve ajuda/erro. Um reset limpo é o único
  // estado "não iniciada" elegível a uma nova primeira tentativa.
  const validCount = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 0
  const completeAttempt = validStage &&
    Boolean(variantId) &&
    typeof o.inspectedSource === 'boolean' &&
    Array.isArray(o.inspectedTargets) && o.inspectedTargets.every(t => typeof t === 'string') &&
    typeof o.hintUsed === 'boolean' &&
    validCount(o.wrongAttempts) && validCount(o.wrongArrivals) &&
    typeof o.writtenSeen === 'boolean' &&
    Array.isArray(o.completedVariants) && o.completedVariants.every(v => typeof v === 'string') &&
    Boolean(o.rewarded && typeof o.rewarded === 'object' && !Array.isArray(o.rewarded)) &&
    Array.isArray(o.assists) && o.assists.every(a => ASSISTS.includes(a as Assist))
  if (
    (stage === 'fonte-aberta' || stage === 'nao-iniciada') &&
    (!completeAttempt || Boolean(chosenTargetId) || (stage === 'nao-iniciada' && inspectedSource))
  ) {
    if (!assists.includes('escolha-guiada')) assists.push('escolha-guiada')
  }

  const hasTextHelp = hintUsed || assists.includes('glosa') || assists.includes('painel')
  let writtenSeen: boolean | undefined
  if (stage === 'nao-iniciada') {
    writtenSeen = false
  } else if (hasTextHelp || inspectedSource || inspectedTargets.length > 0 || o.writtenSeen === true) {
    writtenSeen = true
  } else if (o.writtenSeen === false) {
    writtenSeen = false
  } else {
    // Save parcial sem metadado de texto escrito: não presumir escuta pura.
    writtenSeen = true
  }

  const rawAudioId = typeof o.audioVerified === 'string' ? o.audioVerified.trim() : ''
  const audioVerified = stage !== 'nao-iniciada' && !writtenSeen && !hasTextHelp && rawAudioId
    ? rawAudioId
    : undefined

  const rawRewarded = o.rewarded && typeof o.rewarded === 'object' ? o.rewarded as Record<string, unknown> : {}
  const rewarded: DiscoveryProgress['rewarded'] = {}
  const stageIdx = DISCOVERY_STAGES.indexOf(stage)
  if (rawRewarded.discover === true || stageIdx >= 2 || chosenTargetId || completedVariants.length > 0) rewarded.discover = true
  if (rawRewarded.arrival === true || stageIdx >= 3 || completedVariants.length > 0) rewarded.arrival = true

  const resolved = stage === 'destino-descoberto' || stage === 'concluida'
  const resolvedMode = resolved && typeof o.resolvedMode === 'string' &&
    DISCOVERY_RESOLVED_MODES.includes(o.resolvedMode as DiscoveryResolvedMode)
    ? o.resolvedMode as DiscoveryResolvedMode
    : undefined

  return {
    discoveryId,
    variantId,
    stage,
    inspectedSource,
    inspectedTargets,
    hintUsed,
    wrongAttempts,
    wrongArrivals,
    firstTry: completeAttempt && o.firstTry === true && wrongAttempts === 0,
    resolvedFirstTry: completeAttempt && resolved && o.resolvedFirstTry === true && wrongAttempts === 0,
    assists,
    ...(audioVerified ? { audioVerified } : {}),
    writtenSeen,
    ...(resolvedMode ? { resolvedMode } : {}),
    rewarded,
    completedVariants,
    updatedAt: count(o.updatedAt),
    ...(chosenTargetId && resolved ? { chosenTargetId } : {}),
    ...(lastWrongTargetId && !resolved ? { lastWrongTargetId } : {}),
  }
}

export function normalizeDiscoveriesMap(raw: unknown): Record<string, DiscoveryProgress> {
  const out: Record<string, DiscoveryProgress> = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [id, entry] of Object.entries(raw)) {
    const clean = normalizeDiscoveryProgress(entry, id)
    if (clean) out[clean.discoveryId] = clean
  }
  return out
}

/** Saves v1/v2: a dedução vive em save-legado.ts; aqui só se sanitiza no formato v3. */
function inferLegacyProgress(lenaAmiga: boolean, hero?: Hero): Record<string, CityProgress> {
  return Object.fromEntries(Object.entries(inferLegacyProgressRaw(lenaAmiga, hero)).map(([id, p]) =>
    [id, sanitizeCityProgress({ ...p, evidence: [], savedByChallenge: {}, choiceReasons: {} })]))
}

function syncWorldToProgress(
  progresso: Record<string, CityProgress>,
  world: Record<string, StoryletCityProgress>,
) {
  for (const [cityKey, wCity] of Object.entries(world)) {
    const existing = progresso[cityKey] ?? emptyCityProgress()
    const merged = sanitizeCityProgress({
      ...existing,
      flags: [...existing.flags, ...wCity.flags],
      challengeAssists: Object.fromEntries([...new Set([
        ...Object.keys(existing.challengeAssists ?? {}), ...Object.keys(wCity.challengeAssists ?? {}),
      ])].map(id => [id, [...(existing.challengeAssists?.[id] ?? []), ...(wCity.challengeAssists?.[id] ?? [])]])),
    })
    if (hasCityProgressData(merged)) progresso[cityKey] = merged
  }
}

/** Reconciliar antes de descartar flags transitórias: a conclusão pode estar
 * em um dos formatos e a dedicatória correspondente no outro. Não cria
 * evidência ou recompensa, só conserva memória narrativa já persistida. */
function reconcileTheoProgress(
  progresso: Record<string, CityProgress>,
  world: Record<string, StoryletCityProgress>,
  ...rawMaps: unknown[]
) {
  const isTheo = (f: string) => f === 'theo' || f.startsWith('theo:')
  const rawFlags: Record<string, string[]> = {}
  for (const raw of rawMaps) {
    if (!raw || typeof raw !== 'object') continue
    for (const [city, entry] of Object.entries(raw)) {
      if (!entry || typeof entry !== 'object') continue
      const key = city.trim().toLowerCase()
      const flags = (entry as { flags?: unknown }).flags
      if (!key || !Array.isArray(flags)) continue
      ;(rawFlags[key] ??= []).push(...flags.filter((f): f is string => typeof f === 'string').map(f => f.trim()).filter(isTheo))
    }
  }
  for (const key of new Set([...Object.keys(progresso), ...Object.keys(world), ...Object.keys(rawFlags)])) {
    const p = progresso[key], w = world[key]
    const theo = sanitizeTheoFlags([
      ...(p?.flags.filter(isTheo) ?? []), ...(w?.flags.filter(isTheo) ?? []), ...(rawFlags[key] ?? []),
    ])
    if (p) p.flags = [...p.flags.filter(f => !isTheo(f)), ...theo]
    else if (theo.length) progresso[key] = sanitizeCityProgress({ flags: theo })
    if (w) w.flags = [...w.flags.filter(f => !isTheo(f)), ...theo]
  }
}

/** Serializa estado versionado (perfil, vocab, progresso das cidades e metadados) para string JSON sem depender de localStorage. */
export function saveV(input: SaveInput): string {
  const vocab = input.vocab ? normalizeVocabStore(input.vocab) : lexToVocab(input.lex ?? {}, 'de')
  const profile = normalizeProfiles(input.profile)
  const lex = input.lex ? { ...input.lex } : vocabToLex(vocab)
  const level = typeof input.level === 'string' && LEVELS.includes(input.level) ? input.level : undefined
  const progresso = normalizeProgressMap(input.progresso)
  const world = input.world ? normalizeWorldProgress(input.world) : {}
  syncWorldToProgress(progresso, world)
  reconcileTheoProgress(progresso, world, input.progresso, input.world)
  const diary = input.diary ? normalizeDiary(input.diary) : null
  const orders = input.orders ? normalizeOrdersMap(input.orders) : {}
  const discoveries = input.discoveries ? normalizeDiscoveriesMap(input.discoveries) : {}
  const contas = input.contas ? normalizeContasPalavraMap(input.contas) : {}
  const tarefas = input.tarefas ? normalizarProgressoTarefas(input.tarefas) : undefined
  const payload: SavedState = {
    v: SAVE_VERSION,
    visitas: Math.max(0, Math.floor(Number(input.visitas) || 0)),
    lenaAmiga: Boolean(input.lenaAmiga),
    lex,
    ...(input.hero ? { hero: normalizeHero(input.hero, input.hero.city) } : {}),
    ...(level ? { level } : {}),
    profile,
    vocab,
    interesses: [...new Set((input.interesses ?? []).map(i => i.trim().toLowerCase()).filter(Boolean))],
    progresso,
    ...(Object.keys(world).length > 0 ? { world } : {}),
    ...(diary && diary.entries.length > 0 ? { diary } : {}),
    ...(Object.keys(orders).length > 0 ? { orders } : {}),
    ...(Object.keys(discoveries).length > 0 ? { discoveries } : {}),
    ...(Object.keys(contas).length > 0 ? { contas } : {}),
    ...(tarefas && temProgressoTarefas(tarefas) ? { tarefas } : {}),
    ...interiorsField(input.interiors),
    ...relogioField(input.relogio),
    ...posicaoField(input.posicao),
    ...(Number.isFinite(Number(input.ultimaSessao)) && Number(input.ultimaSessao) > 0 ? { ultimaSessao: Math.round(Number(input.ultimaSessao)) } : {}),
  }
  return JSON.stringify(payload)
}

function posicaoField(raw: unknown): Pick<SavedState, 'posicao'> {
  const posicao = normalizarPosicaoSalva(raw)
  return posicao ? { posicao } : {}
}

function relogioField(raw: unknown): Pick<SavedState, 'relogio'> {
  const n = Number(raw)
  return raw !== undefined && Number.isFinite(n) && n > 0 ? { relogio: Math.round(n) } : {}
}

function interiorsField(raw: unknown): Pick<SavedState, 'interiors'> {
  const interiors = normalizeInteriorsMap(raw)
  return Object.keys(interiors).length > 0 ? { interiors } : {}
}
/**
 * Desserializa e migra saves de qualquer versão (inclusive save legado `{ lex }` / `v1` sem campo `v` e `v2` sem `progresso`)
 * para `SavedState` (`v = SAVE_VERSION`), sem tocar em `localStorage`.
 * Regra invariável: XP, stats do `Hero` e flags inferidas nunca são convertidos em proficiência demonstrada.
 */
/**
 * Correção de atribuição (07/12): a conversa livre só tinha teclado, mas gravava a recuperação escrita como
 * `fala`. O histórico prova a modalidade (`conversa:*` + `escrita-curta`): essas evidências passam a `escrita`
 * e o crédito delas sai de Fala e vai para Escrita, nunca mais do que Fala tinha. Idempotente.
 */
export function reatribuirEscritaDaConversa(profile: ProfileByLang, progresso: Record<string, CityProgress>): ProfileByLang {
  const out = normalizeProfiles(profile)
  for (const prog of Object.values(progresso)) for (const ev of prog.evidence) {
    if (ev.skill !== 'fala' || ev.modalidade !== 'escrita-curta' || !ev.challengeId.startsWith('conversa:')) continue
    ev.skill = 'escrita'
    const p = out[ev.lang.trim().toLowerCase()]
    if (!p) continue
    const sc = scoreEvidence(ev)
    const dem = Math.min(p.fala.demonstrado, sc.demonstrado), exp = Math.min(p.fala.exposicao, sc.exposicao)
    p.fala = { ...p.fala, demonstrado: round2(p.fala.demonstrado - dem), exposicao: round2(p.fala.exposicao - exp) }
    p.escrita = { demonstrado: round2(p.escrita.demonstrado + dem), exposicao: round2(p.escrita.exposicao + exp), ultimo: Math.max(p.escrita.ultimo, ev.t) }
  }
  return out
}

export function migrate(raw: unknown, opts: MigrateOptions = {}): SavedState {
  const defaultLang = (opts.defaultLang ?? 'de').trim().toLowerCase()
  const empty: SavedState = {
    v: SAVE_VERSION,
    visitas: 0,
    lenaAmiga: false,
    lex: {},
    profile: {},
    vocab: emptyVocabStore(),
    interesses: [],
    progresso: {},
  }

  let parsed: unknown = raw
  if (typeof raw === 'string') {
    if (!raw.trim()) return empty
    try { parsed = JSON.parse(raw) } catch { return empty }
  }
  if (!parsed || typeof parsed !== 'object') return empty

  const obj = parsed as Record<string, unknown>
  const version = typeof obj.v === 'number' ? obj.v : 1
  const visitas = Math.max(0, Math.floor(Number(obj.visitas) || 0))
  const lenaAmiga = Boolean(obj.lenaAmiga)
  const rawHero = obj.hero && typeof obj.hero === 'object' ? obj.hero as Partial<Hero> : undefined
  const hero = rawHero ? normalizeHero(rawHero, rawHero.city ?? 'freiburg') : undefined
  const level = typeof obj.level === 'string' && LEVELS.includes(obj.level as Level) ? obj.level as Level : undefined
  const rawLex = obj.lex && typeof obj.lex === 'object' ? obj.lex as Lex : {}
  const interesses = Array.isArray(obj.interesses)
    ? [...new Set(obj.interesses.filter((x): x is string => typeof x === 'string').map(x => x.trim().toLowerCase()).filter(Boolean))]
    : []
  const world = normalizeWorldProgress(obj.world)
  const diary = normalizeDiary(obj.diary)
  const diaryPart = diary.entries.length > 0 ? { diary } : {}
  const progresso = obj.progresso && typeof obj.progresso === 'object'
    ? normalizeProgressMap(obj.progresso)
    : version < 3
      ? inferLegacyProgress(lenaAmiga, hero)
      : {}
  syncWorldToProgress(progresso, world)
  reconcileTheoProgress(progresso, world, obj.progresso, obj.world)
  const worldField = Object.keys(world).length > 0 ? { world } : {}
  const orders = normalizeOrdersMap(obj.orders)
  const ordersField = Object.keys(orders).length > 0 ? { orders } : {}
  const discoveries = normalizeDiscoveriesMap(obj.discoveries)
  const discoveriesField = Object.keys(discoveries).length > 0 ? { discoveries } : {}
  const contas = normalizeContasPalavraMap(obj.contas)
  const contasField = Object.keys(contas).length > 0 ? { contas } : {}
  const tarefas = obj.tarefas ? normalizarProgressoTarefas(obj.tarefas) : undefined
  const tarefasField = tarefas && temProgressoTarefas(tarefas) ? { tarefas } : {}
  const persistedInteriorsField = { ...interiorsField(obj.interiors), ...relogioField(obj.relogio), ...posicaoField(obj.posicao), ...(Number.isFinite(Number(obj.ultimaSessao)) && Number(obj.ultimaSessao) > 0 ? { ultimaSessao: Math.round(Number(obj.ultimaSessao)) } : {}) }

  if (version < 2) {
    // Lex v1 não separava idioma. Atribui termos conhecidos pelo acervo; desconhecidos
    // permanecem no idioma de origem (de por padrão), sem descartar contadores.
    const lexicons = opts.legacyLexicons ?? { [defaultLang]: opts.lexicon ?? [] }
    const byLang: Record<string, Lex> = {}
    for (const [term, log] of Object.entries(rawLex)) {
      const hits = Object.entries(lexicons).filter(([lang, words]) =>
        words.some(w => normalizeTerm(w.de, lang) === normalizeTerm(term, lang)))
      const lang = hits.length === 1 ? hits[0][0] : defaultLang
      ;(byLang[lang] ??= {})[term] = log
    }
    let vocab = emptyVocabStore()
    for (const [lang, lex] of Object.entries(byLang)) {
      vocab = mergeVocab(vocab, lexToVocab(lex, lang, lexicons[lang], opts.now ?? 0))
    }
    // A UI intermediária da integração (t2, não publicada) usou byLang. Preserva
    // palavras salvas/consultas, mas sua seleção assistida não prova recuperação.
    const old = obj.vocab as { byLang?: Record<string, Record<string, {
      term: string; pt: string; context?: string; contextPt?: string; saved?: boolean; savedAt?: number;
      assistedLookups?: number; retrievals?: number; exposures?: number;
    }>> } | undefined
    if (old?.byLang) {
      const explicitSaves = new Map<string, boolean>()
      for (const [lang, bag] of Object.entries(old.byLang)) for (const e of Object.values(bag ?? {})) {
        if (!e || typeof e.term !== 'string') continue
        const entry = Object.values(lexToVocab({
          [e.term]: { heard: 0, understood: 0, said: Number(e.retrievals) || 0, last: e.savedAt ?? opts.now ?? 0 },
        }, lang, lexicons[lang], opts.now ?? 0).entries)[0]
        if (!entry) continue
        const key = entry.key
        const legacy = vocab.entries[key]
        if (typeof e.saved === 'boolean') explicitSaves.set(key, e.saved || (explicitSaves.get(key) ?? false))
        entry.saved = explicitSaves.get(key) ?? legacy?.saved ?? false
        entry.pt = e.pt || entry.pt
        entry.reconhecimentos = Math.max(0, Number(e.assistedLookups) || 0)
        entry.encontros.push({ t: e.savedAt ?? opts.now ?? 0, contexto: `${e.context ?? ''}${e.contextPt ? ' · ' + e.contextPt : ''} (registro t2: ${Number(e.exposures) || 0} exposições)`, fonte: 'migracao' })
        // Mantém atividade histórica, jamais transforma "retrievals" da ponte em proficiência.
        vocab = mergeVocab(vocab, { v: vocab.v, entries: { [key]: entry } })
        // Um item explicitamente não salvo na UI t2 não vira salvo só porque
        // também existia nos contadores automáticos do Lex.
        vocab.entries[key].saved = explicitSaves.get(key) ?? vocab.entries[key].saved
      }
    } else if (obj.vocab) vocab = mergeVocab(vocab, normalizeVocabStore(obj.vocab))
    const profile = normalizeProfiles(obj.profile)
    const oldPed = obj.pedagogia as { byLang?: Record<string, { skills?: unknown }>; activePriorities?: unknown[] } | undefined
    if (oldPed?.byLang && !obj.profile) {
      for (const [lang, p] of Object.entries(oldPed.byLang)) {
        const lp = normalizeLangProfile(p?.skills)
        for (const sk of SKILLS) {
          lp[sk].exposicao = Math.max(lp[sk].exposicao, lp[sk].demonstrado)
          lp[sk].demonstrado = 0
        }
        profile[lang.trim().toLowerCase()] = lp
      }
    }
    const active = (Array.isArray(oldPed?.activePriorities) ? oldPed.activePriorities : []).filter((x): x is string => typeof x === 'string')
    const lex = Object.keys(rawLex).length > 0 ? { ...rawLex } : vocabToLex(vocab)
    return { v: SAVE_VERSION, visitas, lenaAmiga, lex, ...(hero ? { hero } : {}), ...(level ? { level } : {}), profile, vocab, interesses: [...new Set([...interesses, ...active].map(i => i.trim().toLowerCase()).filter(Boolean))], progresso, ...worldField, ...diaryPart, ...ordersField, ...discoveriesField, ...contasField, ...tarefasField, ...persistedInteriorsField }
  }

  const vocab = obj.vocab
    ? cloneVocabStore(normalizeVocabStore(obj.vocab))
    : lexToVocab(rawLex, defaultLang, opts.lexicon, opts.now ?? 0)
  const profile = reatribuirEscritaDaConversa(normalizeProfiles(obj.profile), progresso)
  const lex = Object.keys(rawLex).length > 0 ? { ...rawLex } : vocabToLex(vocab)

  return { v: SAVE_VERSION, visitas, lenaAmiga, lex, ...(hero ? { hero } : {}), ...(level ? { level } : {}), profile, vocab, interesses, progresso, ...worldField, ...diaryPart, ...ordersField, ...discoveriesField, ...contasField, ...tarefasField, ...persistedInteriorsField }
}
