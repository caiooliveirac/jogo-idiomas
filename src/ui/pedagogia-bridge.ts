// Ponte pedagógica da UI para a fatia t2 (#3).
// NOTA PARA INTEGRAÇÃO (t4): como a t1 (#2) rodou em paralelo na base fd9c15c, os arquivos
// src/core/pedagogia.ts, src/core/vocab.ts e src/content/desafios.ts ainda não estavam nesta branch.
// Isolar o contrato/estado versionado aqui evita conflito de merge com a t1 em mission/1 e permite
// trocar apenas este adaptador na revisão t4 sem reescrever a UI.
import type { Lex } from '../core/lexicon.ts'
import type { Hero } from '../core/rpg.ts'
import type { Level, Speaker, Word } from '../core/types.ts'

export const PEDAGOGIA_VERSION = 1 as const
export const VOCAB_VERSION = 1 as const
export const CHALLENGE_SCHEMA_VERSION = 1 as const

export type LangSkill = 'leitura' | 'escuta' | 'fala' | 'escrita' | 'gramatica' | 'vocabulario'

export const LANG_SKILLS: readonly LangSkill[] = [
  'leitura',
  'escuta',
  'fala',
  'escrita',
  'gramatica',
  'vocabulario',
]

export const SKILL_LABEL: Record<LangSkill, string> = {
  leitura: 'Leitura',
  escuta: 'Escuta',
  fala: 'Fala',
  escrita: 'Escrita',
  gramatica: 'Gramática',
  vocabulario: 'Recuperação de vocabulário',
}

export const SKILL_SHORT: Record<LangSkill, string> = {
  leitura: 'Leitura',
  escuta: 'Escuta',
  fala: 'Fala',
  escrita: 'Escrita',
  gramatica: 'Gramática',
  vocabulario: 'Vocabulário',
}

export function langDisplayName(lang: string): string {
  switch (lang) {
    case 'de': return 'alemão'
    case 'fr': return 'francês'
    case 'en': return 'inglês'
    case 'es': return 'espanhol'
    default: return lang
  }
}

export function langProfileHeading(lang: string): string {
  switch (lang) {
    case 'de': return 'Seu alemão'
    case 'fr': return 'Seu francês'
    case 'en': return 'Seu inglês'
    case 'es': return 'Seu espanhol'
    default: return `Seu idioma (${lang})`
  }
}

export interface SkillMeter {
  /** Evidências demonstradas sem assistência. */
  demonstrado: number
  /** Total de oportunidades / exposições (autônomas + assistidas). */
  exposicao: number
  /** Ocorrências concluídas com assistência (glosa, repetir, lento, painel, retry). */
  assistido: number
}

export interface LangProfile {
  lang: string
  skills: Record<LangSkill, SkillMeter>
}

export interface ProfileStore {
  v: typeof PEDAGOGIA_VERSION
  byLang: Record<string, LangProfile>
  /** IDs de prioridades escolhidas pelo jogador (destacam missões sem trancar nenhuma). */
  activePriorities: string[]
}

export function emptyLangProfile(lang: string): LangProfile {
  return {
    lang,
    skills: {
      leitura: { demonstrado: 0, exposicao: 0, assistido: 0 },
      escuta: { demonstrado: 0, exposicao: 0, assistido: 0 },
      fala: { demonstrado: 0, exposicao: 0, assistido: 0 },
      escrita: { demonstrado: 0, exposicao: 0, assistido: 0 },
      gramatica: { demonstrado: 0, exposicao: 0, assistido: 0 },
      vocabulario: { demonstrado: 0, exposicao: 0, assistido: 0 },
    },
  }
}

export function createProfileStore(): ProfileStore {
  return { v: PEDAGOGIA_VERSION, byLang: {}, activePriorities: [] }
}

export function ensureLangProfile(store: ProfileStore, lang: string): LangProfile {
  return (store.byLang[lang] ??= emptyLangProfile(lang))
}

export function recordSkillExposure(store: ProfileStore, lang: string, skill: LangSkill, n = 1) {
  const m = ensureLangProfile(store, lang).skills[skill]
  m.exposicao += Math.max(0, n)
}

export function recordSkillEvidence(
  store: ProfileStore,
  lang: string,
  skill: LangSkill,
  assisted: boolean,
) {
  const m = ensureLangProfile(store, lang).skills[skill]
  m.exposicao += 1
  if (assisted) m.assistido += 1
  else m.demonstrado += 1
}

export function togglePriority(store: ProfileStore, id: string): boolean {
  const idx = store.activePriorities.indexOf(id)
  if (idx >= 0) {
    store.activePriorities.splice(idx, 1)
    return false
  }
  store.activePriorities.push(id)
  return true
}

export function serializeProfile(store: ProfileStore): ProfileStore {
  return {
    v: PEDAGOGIA_VERSION,
    byLang: JSON.parse(JSON.stringify(store.byLang)) as Record<string, LangProfile>,
    activePriorities: [...store.activePriorities],
  }
}

export function deserializeProfile(raw: unknown): ProfileStore {
  const base = createProfileStore()
  if (!raw || typeof raw !== 'object') return base
  const obj = raw as Partial<ProfileStore>
  if (obj.byLang && typeof obj.byLang === 'object') {
    for (const [lang, lp] of Object.entries(obj.byLang)) {
      if (!lp || typeof lp !== 'object') continue
      const clean = emptyLangProfile(lang)
      const skills = (lp as Partial<LangProfile>).skills
      if (skills && typeof skills === 'object') {
        for (const sk of LANG_SKILLS) {
          const m = skills[sk]
          if (m && typeof m === 'object') {
            clean.skills[sk] = {
              demonstrado: Number.isFinite(m.demonstrado) ? Math.max(0, m.demonstrado) : 0,
              exposicao: Number.isFinite(m.exposicao) ? Math.max(0, m.exposicao) : 0,
              assistido: Number.isFinite(m.assistido) ? Math.max(0, m.assistido) : 0,
            }
          }
        }
      }
      base.byLang[lang] = clean
    }
  }
  if (Array.isArray(obj.activePriorities)) {
    base.activePriorities = obj.activePriorities.filter((x): x is string => typeof x === 'string')
  }
  return base
}

// ---------------------------------------------------------------------------
// Serviço unificado de vocabulário com revisão espaçada e deduplicação por idioma
// ---------------------------------------------------------------------------

export interface VocabEntry {
  id: string
  lang: string
  term: string
  pt: string
  context: string
  contextPt?: string
  speaker?: Speaker
  saved: boolean
  savedAt?: number
  /** Consultas ao painel: conta como reconhecimento assistido, nunca recuperação. */
  assistedLookups: number
  /** Recuperações genuínas sem ajuda. */
  retrievals: number
  /** Exposições em diálogo/texto. */
  exposures: number
  /** Próxima revisão (timestamp ms). */
  due: number
  intervalDays: number
  reps: number
}

export interface VocabStore {
  v: typeof VOCAB_VERSION
  byLang: Record<string, Record<string, VocabEntry>>
}

export interface VocabContext {
  context: string
  contextPt?: string
  speaker?: Speaker
}

export function normalizeTerm(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ')
}

export function createVocabStore(): VocabStore {
  return { v: VOCAB_VERSION, byLang: {} }
}

function ensureVocabLang(store: VocabStore, lang: string): Record<string, VocabEntry> {
  return (store.byLang[lang] ??= {})
}

export function getVocabEntry(store: VocabStore, lang: string, term: string): VocabEntry | undefined {
  return store.byLang[lang]?.[normalizeTerm(term)]
}

/**
 * Abrir o painel de vocabulário registra reconhecimento assistido (assistedLookups),
 * e NUNCA registra recuperação genuína (retrievals).
 */
export function recordLookup(
  store: VocabStore,
  lang: string,
  word: Pick<Word, 'de' | 'pt'>,
  ctx: VocabContext,
  profile?: ProfileStore,
): VocabEntry {
  const bag = ensureVocabLang(store, lang)
  const id = normalizeTerm(word.de)
  let e = bag[id]
  if (!e) {
    e = {
      id,
      lang,
      term: word.de,
      pt: word.pt,
      context: ctx.context,
      contextPt: ctx.contextPt,
      speaker: ctx.speaker,
      saved: false,
      assistedLookups: 0,
      retrievals: 0,
      exposures: 1,
      due: 0,
      intervalDays: 0,
      reps: 0,
    }
    bag[id] = e
  } else {
    if (ctx.context) e.context = ctx.context
    if (ctx.contextPt) e.contextPt = ctx.contextPt
    if (ctx.speaker) e.speaker = ctx.speaker
  }
  e.assistedLookups += 1
  if (profile) recordSkillEvidence(profile, lang, 'vocabulario', true)
  return e
}

/**
 * Salva uma palavra/expressão para revisão espaçada com deduplicação por idioma.
 * Salvar duas vezes não cria duplicata e devolve `duplicate: true`.
 */
export function saveWord(
  store: VocabStore,
  lang: string,
  word: Pick<Word, 'de' | 'pt'>,
  ctx: VocabContext,
  now = Date.now(),
): { added: boolean; duplicate: boolean; entry: VocabEntry } {
  const bag = ensureVocabLang(store, lang)
  const id = normalizeTerm(word.de)
  let e = bag[id]
  if (e?.saved) {
    if (!e.context && ctx.context) e.context = ctx.context
    return { added: false, duplicate: true, entry: e }
  }
  if (!e) {
    e = {
      id,
      lang,
      term: word.de,
      pt: word.pt,
      context: ctx.context,
      contextPt: ctx.contextPt,
      speaker: ctx.speaker,
      saved: true,
      savedAt: now,
      assistedLookups: 0,
      retrievals: 0,
      exposures: 1,
      due: now,
      intervalDays: 0,
      reps: 0,
    }
    bag[id] = e
  } else {
    e.saved = true
    e.savedAt = now
    if (!e.due) e.due = now
    if (ctx.context) e.context = ctx.context
    if (ctx.contextPt) e.contextPt = ctx.contextPt
  }
  return { added: true, duplicate: false, entry: e }
}

/** Registra recuperação genuína (uso sem assistência) e avança o intervalo espaçado. */
export function recordRetrieval(
  store: VocabStore,
  lang: string,
  word: Pick<Word, 'de' | 'pt'>,
  now = Date.now(),
  profile?: ProfileStore,
): VocabEntry {
  const bag = ensureVocabLang(store, lang)
  const id = normalizeTerm(word.de)
  let e = bag[id]
  if (!e) {
    e = {
      id,
      lang,
      term: word.de,
      pt: word.pt,
      context: '',
      saved: false,
      assistedLookups: 0,
      retrievals: 0,
      exposures: 0,
      due: now,
      intervalDays: 0,
      reps: 0,
    }
    bag[id] = e
  }
  e.retrievals += 1
  e.exposures += 1
  e.reps += 1
  e.intervalDays = e.reps === 1 ? 1 : e.reps === 2 ? 3 : Math.round(e.intervalDays * 2.1)
  e.due = now + e.intervalDays * 86_400_000
  if (profile) recordSkillEvidence(profile, lang, 'vocabulario', false)
  return e
}

/** Integra exposições do lexicon legado sem criar SRS paralelo nem duplicar entradas salvas. */
export function syncLexToVocab(store: VocabStore, lang: string, lex: Lex, lexicon: Word[]) {
  const bag = ensureVocabLang(store, lang)
  for (const w of lexicon) {
    const log = lex[w.de]
    if (!log) continue
    const id = normalizeTerm(w.de)
    const exp = log.heard + log.understood + log.said
    if (exp <= 0) continue
    if (!bag[id]) {
      bag[id] = {
        id,
        lang,
        term: w.de,
        pt: w.pt,
        context: '',
        saved: false,
        assistedLookups: 0,
        retrievals: log.said,
        exposures: exp,
        due: 0,
        intervalDays: 0,
        reps: log.said,
      }
    } else {
      bag[id].exposures = Math.max(bag[id].exposures, exp)
    }
  }
}

export function savedWords(store: VocabStore, lang: string): VocabEntry[] {
  return Object.values(store.byLang[lang] ?? {})
    .filter(e => e.saved)
    .sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0))
}

export function dueReviews(store: VocabStore, lang: string, now = Date.now()): VocabEntry[] {
  return savedWords(store, lang)
    .filter(e => e.due <= now)
    .sort((a, b) => a.due - b.due)
}

export function serializeVocab(store: VocabStore): VocabStore {
  return {
    v: VOCAB_VERSION,
    byLang: JSON.parse(JSON.stringify(store.byLang)) as Record<string, Record<string, VocabEntry>>,
  }
}

export function deserializeVocab(raw: unknown): VocabStore {
  const base = createVocabStore()
  if (!raw || typeof raw !== 'object') return base
  const obj = raw as Partial<VocabStore>
  if (obj.byLang && typeof obj.byLang === 'object') {
    for (const [lang, bag] of Object.entries(obj.byLang)) {
      if (!bag || typeof bag !== 'object') continue
      const cleanBag: Record<string, VocabEntry> = {}
      for (const [rawKey, entry] of Object.entries(bag)) {
        if (!entry || typeof entry !== 'object') continue
        const e = entry as Partial<VocabEntry>
        const term = typeof e.term === 'string' && e.term ? e.term : rawKey
        const id = normalizeTerm(term)
        // Deduplica caso um save antigo tenha chaves não normalizadas.
        const existing = cleanBag[id]
        cleanBag[id] = {
          id,
          lang,
          term,
          pt: typeof e.pt === 'string' ? e.pt : existing?.pt ?? '',
          context: typeof e.context === 'string' ? e.context : existing?.context ?? '',
          contextPt: typeof e.contextPt === 'string' ? e.contextPt : existing?.contextPt,
          speaker: e.speaker ?? existing?.speaker,
          saved: Boolean(e.saved || existing?.saved),
          savedAt: typeof e.savedAt === 'number' ? e.savedAt : existing?.savedAt,
          assistedLookups: Math.max(0, Number(e.assistedLookups ?? 0)) + (existing?.assistedLookups ?? 0),
          retrievals: Math.max(0, Number(e.retrievals ?? 0)) + (existing?.retrievals ?? 0),
          exposures: Math.max(0, Number(e.exposures ?? 0)) + (existing?.exposures ?? 0),
          due: typeof e.due === 'number' ? e.due : existing?.due ?? 0,
          intervalDays: Math.max(0, Number(e.intervalDays ?? existing?.intervalDays ?? 0)),
          reps: Math.max(0, Number(e.reps ?? existing?.reps ?? 0)),
        }
      }
      base.byLang[lang] = cleanBag
    }
  }
  return base
}

// ---------------------------------------------------------------------------
// Contrato de desafio / missão versionado (barco, padaria, corrida, Strasbourg)
// ---------------------------------------------------------------------------

export type ChoiceReason = 'interesse' | 'habilidade'

export interface ChallengeDef {
  schemaVersion: typeof CHALLENGE_SCHEMA_VERSION
  id: string
  cityId: string
  lang: string
  title: string
  npcId: string
  startNodes: string[]
  endFlags: string[]
  modality: string
  modalityLabel: string
  mechanism: string
  /** Texto narrativo com termos do lexicon tocáveis direto no cartão da missão. */
  narrative: string
  interestId: string
  interestLabel: string
  interestDetail: string
  skillDetail: string
  /** Previsão de oportunidades por habilidade (1 = ●○○, 2 = ●●○, 3 = ●●●). */
  forecast: Partial<Record<LangSkill, 1 | 2 | 3>>
  levelNote: Record<Level, string>
}

export const CHALLENGES: readonly ChallengeDef[] = [
  {
    schemaVersion: CHALLENGE_SCHEMA_VERSION,
    id: 'barco-lena',
    cityId: 'freiburg',
    lang: 'de',
    title: 'O barquinho da Lena',
    npcId: 'lena',
    startNodes: ['lena_oi', 'lena_volta'],
    endFlags: ['devolvido'],
    modality: 'escuta-acao',
    modalityLabel: 'Escuta ativa + ação na praça',
    mechanism: 'Ouvir o pedido da Lena, identificar a direção e recuperar o barco certo no Bächle.',
    narrative: 'Perto da Fischbrunnen, a Lena pede Hilfe: das Boot (rot) escapou na água e corre em direção a das Gitter, virando links.',
    interestId: 'interesse:historia-baechle',
    interestLabel: 'História da praça e Bächle',
    interestDetail: 'Ajudar a Lena, ouvir a lenda do Bächle e fazer amizade na cidade.',
    skillDetail: 'Fortalecer Escuta, Vocabulário e compreensão de direção sob movimento.',
    forecast: { escuta: 3, vocabulario: 2, fala: 2, leitura: 1 },
    levelNote: {
      A1: 'A1: tradução sempre visível e seta de apoio para reconhecer o barco.',
      A2: 'A2: tradução só ao tocar; a descrição da Lena identifica o barco.',
      B1: 'B1: sem seta e tradução só como ajuda; escutar a direção (links / Martinstor) guia você.',
    },
  },
  {
    schemaVersion: CHALLENGE_SCHEMA_VERSION,
    id: 'padaria-hug',
    cityId: 'freiburg',
    lang: 'de',
    title: 'Padaria da Frau Hug',
    npcId: 'hug',
    startNodes: ['hug_oi', 'hug_tuete'],
    endFlags: ['padaria'],
    modality: 'dialogo-transacional',
    modalityLabel: 'Leitura e interação no balcão',
    mechanism: 'Entender a oferta, preço e embalagem na padaria e responder escolhendo ou escrevendo.',
    narrative: 'No lado sul da praça, a Frau Hug vende die Brezel e oferece die Tüte enquanto fala da neta (die Enkelin).',
    interestId: 'interesse:gastronomia-local',
    interestLabel: 'Gastronomia e cotidiano',
    interestDetail: 'Conversar com a padeira, descobrir pães locais e negociar no balcão.',
    skillDetail: 'Fortalecer Leitura, Vocabulário de compras, Fala e Gramática de pedido.',
    forecast: { vocabulario: 3, leitura: 2, fala: 2, escuta: 2, gramatica: 2, escrita: 1 },
    levelNote: {
      A1: 'A1: pedido direto com tradução visível de apoio.',
      A2: 'A2: preço e oferta de Tüte com tradução sob toque.',
      B1: 'B1: a Brezel acabou — precisa entender a substituição (Laugenstange ou doce) sem tradução automática.',
    },
  },
  {
    schemaVersion: CHALLENGE_SCHEMA_VERSION,
    id: 'corrida-baechle',
    cityId: 'freiburg',
    lang: 'de',
    title: 'Corrida de barquinhos',
    npcId: 'lena',
    startNodes: ['lena_rennen', 'lena_ende'],
    endFlags: ['venceu', 'perdeu', 'rennen:nein'],
    modality: 'escuta-rapida',
    modalityLabel: 'Escuta rápida + reação',
    mechanism: 'Combinar regras curtas com a Lena e reagir aos avisos durante a corrida.',
    narrative: 'Depois do passeio, a Lena convida para das Rennen até o Kaufhaus: quem vai gewinnen antes de morgen?',
    interestId: 'interesse:amizade-jogos',
    interestLabel: 'Brincadeiras e reencontro',
    interestDetail: 'Aceitar o desafio amigável da Lena e descobrir planos para o mercado de amanhã.',
    skillDetail: 'Fortalecer Escuta rápida e Vocabulário de ação.',
    forecast: { escuta: 2, vocabulario: 2, fala: 1, leitura: 1 },
    levelNote: {
      A1: 'A1: frases curtas com tradução visível.',
      A2: 'A2: combinados curtos com tradução sob toque.',
      B1: 'B1: a regra das folhas só aparece na fala da Lena.',
    },
  },
  {
    schemaVersion: CHALLENGE_SCHEMA_VERSION,
    id: 'banca-roux',
    cityId: 'strasbourg',
    lang: 'fr',
    title: 'Banca da Madame Roux',
    npcId: 'roux',
    startNodes: ['roux_oi', 'roux_pago'],
    endFlags: ['roux'],
    modality: 'dialogo-transacional',
    modalityLabel: 'Pedido em francês no balcão',
    mechanism: 'Cumprimentar, entender o que há disponível e fechar o pagamento em francês.',
    narrative: 'Na praça da catedral, diga bonjour, peça le croissant com s’il vous plaît e feche com merci perto de la gare.',
    interestId: 'interesse:viagem-frances',
    interestLabel: 'Viagem de trem e padaria francesa',
    interestDetail: 'Estrear o francês na banca da Madame Roux em Strasbourg.',
    skillDetail: 'Fortalecer Escuta, Fala e Vocabulário básico em francês.',
    forecast: { escuta: 2, fala: 2, vocabulario: 2, leitura: 1 },
    levelNote: {
      A1: 'A1: saudação e pedido simples com tradução visível.',
      A2: 'A2: diálogo de balcão com tradução sob toque.',
      B1: 'B1: entender que o pain au chocolat acabou e ajustar o pedido.',
    },
  },
]

export function cityChallenges(cityId: string): ChallengeDef[] {
  return CHALLENGES.filter(c => c.cityId === cityId)
}

export function challengeById(id: string): ChallengeDef | undefined {
  return CHALLENGES.find(c => c.id === id)
}

export function challengeForNode(cityId: string, nodeId: string | null): ChallengeDef | undefined {
  if (!nodeId) return undefined
  return CHALLENGES.find(c => c.cityId === cityId && c.startNodes.includes(nodeId))
}

export function isChallengeDone(ch: ChallengeDef, flags: readonly string[]): boolean {
  return ch.endFlags.some(f => flags.includes(f))
}

export function nextPendingChallenge(cityId: string, flags: readonly string[]): ChallengeDef | undefined {
  return cityChallenges(cityId).find(c => !isChallengeDone(c, flags))
}

// ---------------------------------------------------------------------------
// Registro de evidências por missão (autônoma × assistida + palavras salvas)
// ---------------------------------------------------------------------------

export type AssistKind = 'glosa' | 'lento' | 'repetir' | 'painel' | 'erro'

export interface EvidenceItem {
  skill: LangSkill
  detail: string
  assisted: boolean
  assistKind?: AssistKind
  term?: string
}

export interface SavedWordNote {
  term: string
  pt: string
}

export interface QuestEvidence {
  challengeId: string
  lang: string
  reason: ChoiceReason
  unassisted: EvidenceItem[]
  assisted: EvidenceItem[]
  savedWords: SavedWordNote[]
  completed: boolean
}

export function createQuestEvidence(challengeId: string, lang: string, reason: ChoiceReason = 'interesse'): QuestEvidence {
  return { challengeId, lang, reason, unassisted: [], assisted: [], savedWords: [], completed: false }
}

export function addQuestEvidence(
  ev: QuestEvidence,
  item: EvidenceItem,
  profile?: ProfileStore,
) {
  if (item.assisted) ev.assisted.push(item)
  else ev.unassisted.push(item)
  if (profile) recordSkillEvidence(profile, ev.lang, item.skill, item.assisted)
}

export function addQuestSavedWord(ev: QuestEvidence, word: SavedWordNote) {
  const key = normalizeTerm(word.term)
  if (!ev.savedWords.some(w => normalizeTerm(w.term) === key)) {
    ev.savedWords.push({ term: word.term, pt: word.pt })
  }
}

export interface PedagogicalRewardSummary {
  headline: string
  detail: string
  autonomousCount: number
  assistedCount: number
  skillsDemonstrated: LangSkill[]
}

/**
 * Recompensa pedagógica baseada ESTRITAMENTE na evidência real observada,
 * nunca em conclusão simples, seleção assistida ou XP de RPG.
 */
export function computePedagogicalReward(ev: QuestEvidence): PedagogicalRewardSummary {
  const autonomousCount = ev.unassisted.length
  const assistedCount = ev.assisted.length
  const skillsDemonstrated = [...new Set(ev.unassisted.map(x => x.skill))]
  const langName = langDisplayName(ev.lang)

  if (autonomousCount > 0 && assistedCount === 0) {
    return {
      headline: `Evidência autônoma confirmada em ${langName}`,
      detail: `${autonomousCount} demonstração(ões) sem ajuda registradas em ${skillsDemonstrated.map(s => SKILL_SHORT[s]).join(', ')}.`,
      autonomousCount,
      assistedCount,
      skillsDemonstrated,
    }
  }
  if (autonomousCount > 0) {
    return {
      headline: `Evidência parcial registrada em ${langName}`,
      detail: `${autonomousCount} sem ajuda (contam como demonstrado) e ${assistedCount} com ajuda (contam só como exposição).`,
      autonomousCount,
      assistedCount,
      skillsDemonstrated,
    }
  }
  if (assistedCount > 0) {
    return {
      headline: `Prática guiada em ${langName} (só exposição)`,
      detail: `${assistedCount} apoio(s) usado(s). Concluir com ajuda não gera evidência autônoma — tente repetir sem tradução na próxima.`,
      autonomousCount,
      assistedCount,
      skillsDemonstrated,
    }
  }
  return {
    headline: `Exposição inicial em ${langName}`,
    detail: 'Nenhuma evidência autônoma registrada ainda neste desafio.',
    autonomousCount,
    assistedCount,
    skillsDemonstrated,
  }
}

// ---------------------------------------------------------------------------
// Prioridades (fraquezas, revisões pendentes, interesses) — destaca sem trancar
// ---------------------------------------------------------------------------

export type PriorityKind = 'fraqueza' | 'revisao' | 'interesse'

export interface PriorityItem {
  id: string
  kind: PriorityKind
  label: string
  reason: string
  /** Missões que combinam com esta prioridade (só destaque; nunca tranca outras). */
  matchingChallengeIds: string[]
  skill?: LangSkill
  active: boolean
}

export function priorities(
  profile: ProfileStore,
  vocab: VocabStore,
  lang: string,
  challenges: readonly ChallengeDef[],
  now = Date.now(),
): PriorityItem[] {
  const lp = ensureLangProfile(profile, lang)
  const activeSet = new Set(profile.activePriorities)
  const items: PriorityItem[] = []

  // 1. Fraquezas: habilidades com menor demonstração (ou menor taxa demonstrado/exposição).
  const rankedSkills = [...LANG_SKILLS]
    .map(skill => {
      const m = lp.skills[skill]
      const ratio = m.exposicao > 0 ? m.demonstrado / m.exposicao : 0
      return { skill, m, ratio }
    })
    .sort((a, b) => a.m.demonstrado - b.m.demonstrado || a.ratio - b.ratio)
    .slice(0, 2)

  for (const { skill, m } of rankedSkills) {
    const id = `fraqueza:${lang}:${skill}`
    const matching = challenges.filter(c => (c.forecast[skill] ?? 0) >= 1).map(c => c.id)
    items.push({
      id,
      kind: 'fraqueza',
      label: `Fortalecer ${SKILL_SHORT[skill]}`,
      reason: m.exposicao === 0
        ? 'Ainda sem exposição registrada neste idioma.'
        : `${m.demonstrado} demonstrado × ${m.exposicao} exposição.`,
      matchingChallengeIds: matching,
      skill,
      active: activeSet.has(id),
    })
  }

  // 2. Revisões pendentes do vocabulário salvo neste idioma.
  const pending = dueReviews(vocab, lang, now)
  if (pending.length > 0) {
    const id = `revisao:${lang}`
    const sample = pending.slice(0, 3).map(e => e.term).join(', ')
    items.push({
      id,
      kind: 'revisao',
      label: `Revisar vocabulário (${pending.length} pendente${pending.length > 1 ? 's' : ''})`,
      reason: `Na fila: ${sample}${pending.length > 3 ? '…' : ''}.`,
      matchingChallengeIds: challenges.filter(c => (c.forecast.vocabulario ?? 0) >= 2).map(c => c.id),
      skill: 'vocabulario',
      active: activeSet.has(id),
    })
  }

  // 3. Interesses narrativos das missões da cidade atual.
  const seenInterests = new Set<string>()
  for (const ch of challenges) {
    if (seenInterests.has(ch.interestId)) continue
    seenInterests.add(ch.interestId)
    items.push({
      id: ch.interestId,
      kind: 'interesse',
      label: ch.interestLabel,
      reason: ch.interestDetail,
      matchingChallengeIds: challenges.filter(x => x.interestId === ch.interestId).map(x => x.id),
      active: activeSet.has(ch.interestId),
    })
  }

  return items
}

/** Devolve o conjunto de IDs de missões destacadas pelas prioridades ativas. */
export function highlightedChallengeIds(items: readonly PriorityItem[]): Set<string> {
  const out = new Set<string>()
  for (const it of items) {
    if (!it.active) continue
    for (const cid of it.matchingChallengeIds) out.add(cid)
  }
  return out
}

// ---------------------------------------------------------------------------
// Persistência retrocompatível (freiburg-memoria-v1)
// ---------------------------------------------------------------------------

export interface SavedPayload {
  visitas: number
  lenaAmiga: boolean
  lex: Lex
  hero?: Hero
  pedagogia?: ProfileStore
  vocab?: VocabStore
}

export interface LoadedMemory {
  visitas: number
  lenaAmiga: boolean
  lex: Lex
  hero?: Hero
  pedagogia: ProfileStore
  vocab: VocabStore
}

/**
 * Carrega o save de localStorage preservando saves antigos (`lex`, `hero`, `lenaAmiga`, `visitas`)
 * e inicializando `pedagogia` e `vocab` versionados sem perda de dados.
 */
export function loadSavedMemory(raw: string | null): LoadedMemory {
  let parsed: Partial<SavedPayload> = {}
  if (raw) {
    try {
      const v = JSON.parse(raw) as unknown
      if (v && typeof v === 'object') parsed = v as Partial<SavedPayload>
    } catch {
      parsed = {}
    }
  }
  return {
    visitas: typeof parsed.visitas === 'number' && Number.isFinite(parsed.visitas) ? parsed.visitas : 0,
    lenaAmiga: Boolean(parsed.lenaAmiga),
    lex: parsed.lex && typeof parsed.lex === 'object' ? parsed.lex : {},
    hero: parsed.hero,
    pedagogia: deserializeProfile(parsed.pedagogia),
    vocab: deserializeVocab(parsed.vocab),
  }
}

export function serializeSavedMemory(mem: LoadedMemory): string {
  const payload: SavedPayload = {
    visitas: mem.visitas,
    lenaAmiga: mem.lenaAmiga,
    lex: mem.lex,
    hero: mem.hero,
    pedagogia: serializeProfile(mem.pedagogia),
    vocab: serializeVocab(mem.vocab),
  }
  return JSON.stringify(payload)
}
