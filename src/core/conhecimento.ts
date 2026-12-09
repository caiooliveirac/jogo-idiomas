// Motor determinístico de base canônica de conhecimento, Guia/FAQ e perguntas a NPCs (regras 5 e 12 — issue #26).
// Módulo 100% puro: zero DOM, three.js, áudio ou chamadas de rede/IA paga em runtime.
import { BASE_CONHECIMENTO as rawKnowledge, chavePerfil } from './conhecimento-partes.ts'
import type { Level } from './types.ts'
import type { DiaryEntryInput, DiaryKind } from './diario.ts'
import { ehFormaAr, grafiaAr, hiragana, normalizarJa, normalizarZh, romajiParaKana } from './conversa/escrita.ts'

export const KNOWLEDGE_TOPICS = [
  'lugar',
  'preco',
  'pessoa',
  'profissao',
  'pista',
  'viagem',
  'costume',
  'interface',
] as const
export type KnowledgeTopic = (typeof KNOWLEDGE_TOPICS)[number]

export interface BilingualText {
  target: string
  pt: string
}

export type LeveledText = Record<Level, BilingualText>

/** `world` = fato do universo (Guia e moradores); `interface` = ajuda do jogo (só o Guia responde). */
export type KnowledgeScope = 'world' | 'interface'
/** Cidade das intenções de interface: valem em qualquer cidade. */
export const INTERFACE_CITY = 'global'

export type GuideHighlightObjectKind = 'spot' | 'interior' | 'station' | 'order' | 'discovery' | 'atividade'
export type GuideHighlightPanel = 'mapa' | 'missoes' | 'caderno' | 'atalhos' | 'diario' | 'menu' | 'guia'

/** Destaque estruturado que o Guia pede ao núcleo (mapa, quest, objeto do mundo ou elemento da HUD). */
export type GuideHighlight =
  | { kind: 'mapa'; label: string; place?: string; npcId?: string; city?: string }
  | { kind: 'quest'; label: string; challengeId?: string; npcId?: string }
  | { kind: 'objeto'; label: string; objectId: string; objectKind: GuideHighlightObjectKind; place?: string }
  | { kind: 'ui'; label: string; selector: string; panel?: GuideHighlightPanel }

export const GUIDE_HIGHLIGHT_KINDS = ['mapa', 'quest', 'objeto', 'ui'] as const
export const GUIDE_HIGHLIGHT_OBJECT_KINDS: readonly GuideHighlightObjectKind[] = ['spot', 'interior', 'station', 'order', 'discovery', 'atividade']
export const GUIDE_HIGHLIGHT_PANELS: readonly GuideHighlightPanel[] = ['mapa', 'missoes', 'caderno', 'atalhos', 'diario', 'menu', 'guia']

export interface KnowledgeReferral {
  npcId?: string
  npcName?: string
  place: string
  city?: string
}

export interface KnowledgeClueDef {
  id: string
  kind: DiaryKind
  title: string
  detail: string
  npcId?: string
  place?: string
  targetCity?: string
  /** A pista pode se tornar histórica depois da entrega, sem apagar o fato. */
  ifFlag?: string
}

export interface KnowledgeIntent {
  intentId: string
  city: string
  topic: KnowledgeTopic
  suggestedQuestion: BilingualText
  /** Padrão `'world'`. Intenção `'interface'` exige `city: 'global'`, `owners: []` e `topic: 'interface'`. */
  scope?: KnowledgeScope
  aliases: {
    pt: string[]
    de?: string[]
    fr?: string[]
    /** Inglês (Dublin). */
    en?: string[]
    ja?: string[]
    zh?: string[]
    arz?: string[]
    /** Romanização (romaji, pinyin sem tom ou árabe "franco"). */
    rom?: string[]
  }
  fact: {
    id: string
    data?: Record<string, string | number | boolean>
    text: LeveledText
  }
  owners: string[]
  /** Obrigatório no mundo; opcional (e ignorado pelos moradores) em intenções de interface. */
  referral?: KnowledgeReferral
  highlight?: GuideHighlight
  unlocksClue?: KnowledgeClueDef
  ifFlag?: string
}

export interface NpcKnowledgeProfile {
  id: string
  name: string
  city: string
  place: string
  tone: string
  knownTopics: KnowledgeTopic[]
  knownIntents: string[]
  intro: LeveledText
  dontKnowLine: LeveledText
  /** Profissão no universo (padeira, barqueiro…). */
  profession?: string
  /** O que este morador não sabe ou não diz (limites próprios, dentro do universo): texto ou lista de recortes. */
  limits?: string | string[]
}

export interface CityKnowledgeMeta {
  id: string
  name: string
  lang: string
  notUnderstood: LeveledText
  referralTemplate: LeveledText
  /** Recusa em personagem quando perguntam a um morador sobre a interface do jogo. */
  interfaceRefusal?: LeveledText
}

export interface KnowledgeBase {
  v: 1
  schemaVersion?: string
  cities: Record<string, CityKnowledgeMeta>
  npcs: Record<string, NpcKnowledgeProfile>
  intents: KnowledgeIntent[]
}

export type WorldFlags = readonly string[] | ReadonlySet<string> | undefined

export interface SuggestedQuestion {
  intentId: string
  topic: KnowledgeTopic
  target: string
  pt: string
  npcKnown?: boolean
}

export interface GuideAnswer {
  mode: 'guide'
  cityId: string
  lang: string
  level: Level
  query: string
  matched: boolean
  intentId?: string
  topic?: KnowledgeTopic
  scope?: KnowledgeScope
  factId?: string
  canonicalFact?: BilingualText
  factData?: Record<string, string | number | boolean>
  reply: BilingualText
  referral?: KnowledgeReferral
  highlight?: GuideHighlight
  clue?: DiaryEntryInput
  diaryEntry?: DiaryEntryInput
  suggestions: SuggestedQuestion[]
  score: number
}

export interface NpcAnswer {
  mode: 'npc'
  cityId: string
  lang: string
  level: Level
  npcId: string
  npcName: string
  npcTone: string
  npcProfession?: string
  npcLimits?: string | string[]
  query: string
  matched: boolean
  known: boolean
  intentId?: string
  topic?: KnowledgeTopic
  factId?: string
  canonicalFact?: BilingualText
  factData?: Record<string, string | number | boolean>
  reply: BilingualText
  referral?: KnowledgeReferral
  clue?: DiaryEntryInput
  referralEntry?: DiaryEntryInput
  diaryEntry?: DiaryEntryInput
  /** Pergunta sobre a interface do jogo feita a um morador: recusa dentro do universo. */
  outOfUniverse?: boolean
  suggestions: SuggestedQuestion[]
  score: number
}

export interface MatchCandidate {
  intent: KnowledgeIntent
  score: number
  matchedTokens: number
}

const STOPWORDS = new Set([
  // PT
  'o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas', 'de', 'da', 'do', 'das', 'dos',
  'em', 'na', 'no', 'nas', 'nos', 'por', 'para', 'pra', 'com', 'sem', 'e', 'ou',
  'que', 'qual', 'quais', 'onde', 'como', 'quem', 'quando', 'quanto', 'quanta',
  'tem', 'fica', 'e', 'eh', 'sao', 'aqui', 'ali', 'la', 'me', 'meu', 'minha',
  'seu', 'sua', 'esse', 'essa', 'este', 'esta', 'isso', 'sobre', 'posso', 'quero',
  'saber', 'dizer', 'falar', 'voce', 'vc', 'nao', 'sim', 'custa', 'custam', 'preco',
  'precos', 'fazer', 'ver', 'abrir', 'usar',
  // DE
  'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer',
  'ist', 'sind', 'war', 'hat', 'haben', 'wo', 'wie', 'was', 'wer', 'wann', 'welche',
  'welcher', 'welches', 'in', 'im', 'am', 'an', 'auf', 'bei', 'zu', 'zum', 'zur',
  'von', 'vom', 'mit', 'und', 'oder', 'ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr',
  'man', 'es', 'gibt', 'kann', 'hier', 'da', 'fuer', 'fur', 'uber', 'ueber', 'aus',
  'nach', 'noch', 'mal', 'bitte', 'mir', 'dir', 'ihm', 'ihnen', 'viel', 'kostet',
  'kosten', 'nicht', 'nein', 'ja', 'machen', 'preis', 'preise',
  // FR
  'le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd', 'au', 'aux', 'en',
  'dans', 'sur', 'sous', 'pour', 'par', 'avec', 'sans', 'et', 'ou', 'est', 'sont',
  'qui', 'que', 'quoi', 'quel', 'quelle', 'quels', 'quelles', 'comment', 'combien',
  'je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'ce', 'cet',
  'cette', 'ces', 'ici', 'y', 'a', 's', 'il', 'faut', 'savoir', 'trouver', 'dire',
  'coute', 'coutent', 'pas', 'non', 'oui', 'faire', 'prix',
])

const MIN_MATCH_SCORE = 42

/** Palavras vazias por idioma de cidade (só valem na cidade daquele idioma; o latim original não muda). */
const LANG_STOPWORDS: Record<string, ReadonlySet<string>> = {
  // #683: inglês (Dublin). Só vale na cidade em inglês: em Freiburg/Strasbourg "in", "an", "do" seguem como antes.
  en: new Set(['the', 'a', 'an', 'is', 'are', 'was', 'be', 'where', 'what', 'whats', 'when', 'who', 'which', 'how', 'much',
    'many', 'does', 'do', 'did', 'can', 'could', 'would', 'to', 'in', 'at', 'on', 'of', 'for', 'from', 'with', 'and', 'or',
    'this', 'that', 'there', 'here', 'it', 'its', 'i', 'im', 'me', 'my', 'you', 'your', 'we', 'they', 'he', 'she', 'his', 'her',
    'please', 'cost', 'costs', 'price', 'get', 'find', 'go', 'have', 'has', 'any', 'some', 'about', 'tell', 'know', 'like',
    'want', 'need', 'excuse', 'sorry', 'hi', 'hello', 'one', 'by']),
  ja: new Set(['wa', 'ga', 'wo', 'ni', 'de', 'desu', 'ka', 'doko', 'nani', 'nan', 'dare', 'itsu', 'ikura', 'arimasu',
    'kudasai', 'sumimasen', 'ano', 'kore', 'sore', 'are', 'koko', 'soko', 'asoko', 'masu', 'mo', 'to']),
  zh: new Set(['zai', 'nar', 'nali', 'shi', 'de', 'ma', 'ne', 'wo', 'ni', 'ta', 'zenme', 'shenme', 'na', 'zhe',
    'you', 'qing', 'wen', 'duoshao', 'ji', 'le', 'ge', 'hen', 'yao', 'qu']),
  arz: new Set([
    'فين', 'ايه', 'في', 'هو', 'هي', 'انا', 'انت', 'انتي', 'ده', 'دي', 'دا', 'عايز', 'عايزه', 'ممكن', 'لو', 'من',
    'على', 'علي', 'مين', 'امتي', 'ازاي', 'كام', 'فيه', 'يا', 'و', 'ال', 'هنا', 'هناك', 'بتاع', 'بتاعه', 'مع',
    'fein', 'fen', 'feen', 'eh', 'eih', 'fe', 'fi', 'ana', 'enta', 'enti', 'da', 'di', '3ayez', '3ayza', 'momken',
    'men', 'meen', 'emta', 'ezzay', 'ezay', 'kam', 'el', 'il', 'ya', 'w', 'hena', 'ma3', 'beta3',
  ]),
}

const CITY_SELF_TOKENS: Record<string, ReadonlySet<string>> = {
  freiburg: new Set(['freiburg', 'fribourg']),
  strasbourg: new Set(['strasbourg', 'strassburg']),
  kyoto: new Set(['kyoto', 'kyouto', 'quioto', '京都', 'きょうと']),
  xian: new Set(['xian', '西安']),
  cairo: new Set(['cairo', 'qahira', 'alqahira', 'القاهره', 'masr', 'مصر']),
  dublin: new Set(['dublin', 'baile', 'atha', 'cliath']),
}

/** Idioma das cidades conhecidas quando a base ainda não tem metadados delas (nunca cair em alemão por engano). */
const CITY_LANG_FALLBACK: Record<string, string> = {
  freiburg: 'de', strasbourg: 'fr', kyoto: 'ja', xian: 'zh', cairo: 'arz', dublin: 'en',
}

/** Idioma de uma cidade na base (ou pelo id conhecido); `'pt'` quando não há como saber. */
export function cityLangOf(base: KnowledgeBase, cityId: string): string {
  return base.cities[cityId]?.lang ?? CITY_LANG_FALLBACK[cityId] ?? 'pt'
}

const NATIVE_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u
const ARABIC = /\p{Script=Arabic}/u

/**
 * Normalização determinística multilíngue (`pt`, `de`, `fr`, `en`, `ja`, `zh`, `arz`):
 * - latim: caixa baixa, `ß -> ss`, `œ -> oe`, `æ -> ae`, sem diacríticos (NFD), pontuação/apóstrofo/hífen = espaço
 *   (saída idêntica à versão só-latina: `'  Zug nach STRAßBURG?!  ' -> 'zug nach strassburg'`);
 * - japonês/mandarim: kana e hanzi preservados (largura normalizada por NFKC, dakuten recomposto);
 * - árabe: preservado sem harakat/tatweel e com hamza/ة/ى unificados (`grafiaAr` de `conversa/escrita.ts`).
 */
export function normalizeText(input: string): string {
  return grafiaAr(input.normalize('NFKC'))
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .replace(/['’`-]+/g, ' ')
    .replace(/[^a-z0-9\s\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Arabic}ー]/gu, ' ')
    .replace(/[\u060c\u061b\u061f\u06d4]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Quebra texto normalizado em tokens. */
export function tokenizeText(input: string): string[] {
  const norm = normalizeText(input)
  return norm ? norm.split(' ') : []
}

function foldGermanDigraphs(token: string): string {
  if (token.length < 4) return token
  return token.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
}

function extractContentTokens(tokens: readonly string[], extraStop?: ReadonlySet<string>): string[] {
  const out: string[] = []
  for (const t of tokens) {
    if (t.length >= 2 && !STOPWORDS.has(t) && !extraStop?.has(t)) out.push(t)
  }
  return out
}

function tokenMatchStrength(a: string, b: string): number {
  if (a === b) return 1
  if (ARABIC.test(a) || ARABIC.test(b)) {
    // Árabe: mesma palavra com clíticos do egípcio (ال، و، ب، posse, plural), nunca prefixo solto.
    if (!ARABIC.test(a) || !ARABIC.test(b)) return 0
    return ehFormaAr({ w: a, ta: false }, b) || ehFormaAr({ w: b, ta: false }, a) ? 0.9 : 0
  }
  if (a.length >= 4 && b.length >= 4) {
    const fa = foldGermanDigraphs(a)
    const fb = foldGermanDigraphs(b)
    if (fa === fb) return 0.95
    const minLen = Math.min(fa.length, fb.length)
    const maxLen = Math.max(fa.length, fb.length)
    if (minLen >= 4 && minLen / maxLen >= 0.72 && (fa.startsWith(fb) || fb.startsWith(fa))) {
      return 0.78
    }
  }
  return 0
}

function containsWholePhrase(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false
  if (haystack === needle) return true
  return ` ${haystack} `.includes(` ${needle} `)
}

function toFlagSet(flags: WorldFlags): Set<string> {
  if (!flags) return new Set()
  return flags instanceof Set ? new Set(flags) : new Set(flags)
}

/** Avalia condição `ifFlag` (`'flag'` exige presente; `'!flag'` exige ausente). */
export function matchesFlag(ifFlag: string | undefined, flags: WorldFlags): boolean {
  if (!ifFlag) return true
  const set = toFlagSet(flags)
  if (ifFlag.startsWith('!')) return !set.has(ifFlag.slice(1))
  return set.has(ifFlag)
}

/** Valida e tipa a base canônica carregada de JSON. */
export function parseKnowledgeBase(raw: unknown): KnowledgeBase {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Base de conhecimento inválida: esperado objeto JSON.')
  }
  const obj = raw as Record<string, unknown>
  if (obj.v !== 1 || !obj.cities || !obj.npcs || !Array.isArray(obj.intents)) {
    throw new Error('Base de conhecimento inválida: campos obrigatórios (v=1, cities, npcs, intents) ausentes.')
  }
  return obj as unknown as KnowledgeBase
}

export const CANONICAL_KNOWLEDGE = parseKnowledgeBase(rawKnowledge)

function collectIntentAliases(intent: KnowledgeIntent): string[] {
  const all = [
    ...intent.aliases.pt,
    ...(intent.aliases.de ?? []),
    ...(intent.aliases.fr ?? []),
    ...(intent.aliases.en ?? []),
    ...(intent.aliases.arz ?? []),
    ...(intent.aliases.ja ?? []),
    ...(intent.aliases.zh ?? []),
    ...(intent.aliases.rom ?? []),
    intent.suggestedQuestion.pt,
    intent.suggestedQuestion.target,
  ]
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of all) {
    const norm = normalizeText(raw)
    if (norm && !seen.has(norm)) {
      seen.add(norm)
      out.push(norm)
    }
  }
  return out
}

/** A intenção é ajuda da interface do jogo (só o Guia responde)? */
export function isInterfaceIntent(intent: KnowledgeIntent): boolean {
  return intent.scope === 'interface'
}

function activeCityIntents(base: KnowledgeBase, cityId: string, flags: WorldFlags): KnowledgeIntent[] {
  return base.intents.filter(i => i.city === cityId && !isInterfaceIntent(i) && matchesFlag(i.ifFlag, flags))
}

function activeInterfaceIntents(base: KnowledgeBase, flags: WorldFlags): KnowledgeIntent[] {
  return base.intents.filter(i => isInterfaceIntent(i) && matchesFlag(i.ifFlag, flags))
}

// ---------------------------------------------------------------------------------------------
// Escrita sem espaço (japonês e mandarim): comparação por chave compacta, reaproveitando
// `normalizarJa` (kana/kanji/romaji → hiragana) e `normalizarZh` (hanzi/pinyin sem tom).
// ---------------------------------------------------------------------------------------------

type ScriptLang = 'ja' | 'zh'

/** Peso de uma chave compacta: ideograma carrega mais informação que kana/letra. */
function keyWeight(key: string): number {
  let w = 0
  for (const ch of key) w += /\p{Script=Han}/u.test(ch) ? 2 : 1
  return w
}

function scriptKey(raw: string, lang: ScriptLang): string {
  return lang === 'ja' ? normalizarJa(raw) : normalizarZh(raw)
}

/** Aliases que viram chave compacta no idioma: nativos (`ja`/`zh`), romanização e a pergunta-alvo da cidade. */
function scriptAliasKeys(intent: KnowledgeIntent, lang: ScriptLang, cityLang: string): { key: string; native: boolean }[] {
  const raws = [
    ...((lang === 'ja' ? intent.aliases.ja : intent.aliases.zh) ?? []),
    ...(cityLang === lang ? intent.aliases.rom ?? [] : []),
    ...(cityLang === lang && !isInterfaceIntent(intent) ? [intent.suggestedQuestion.target] : []),
  ]
  const seen = new Set<string>()
  const out: { key: string; native: boolean }[] = []
  for (const raw of raws) {
    const native = NATIVE_SCRIPT.test(raw)
    // Alias latino só serve como romanização (romaji/pinyin) se não tiver nada além de letras e espaços.
    if (!native && !/^[\p{Script=Latin}\s'’0-9-]+$/u.test(raw)) continue
    const key = scriptKey(raw, lang)
    if (key && !seen.has(key)) {
      seen.add(key)
      out.push({ key, native })
    }
  }
  return out
}

/**
 * Pontuação na escrita nativa ou romanizada (0 = sem sinal). Nativa: alias contido na pergunta (ou o contrário),
 * ponderado pela cobertura. Romanizada: o alias tem de ser igual a uma sequência de palavras inteiras da pergunta
 * (nada de casar sílabas que atravessam palavras, ex.: "que kilo" ≠ "eki").
 */
function scriptScore(
  intent: KnowledgeIntent,
  query: string,
  normQuery: string,
  cityLang: string,
): number {
  const hasNative = NATIVE_SCRIPT.test(query)
  const lang: ScriptLang | null = hasNative
    ? (KANA.test(query) || cityLang === 'ja' ? 'ja' : 'zh')
    : cityLang === 'ja' || cityLang === 'zh' ? cityLang : null
  if (!lang) return 0
  const aliases = scriptAliasKeys(intent, lang, cityLang)
  if (!aliases.length) return 0
  let best = 0

  if (hasNative) {
    const qKey = scriptKey(query, lang)
    const qW = keyWeight(qKey)
    if (!qKey) return 0
    for (const { key, native } of aliases) {
      // Em mandarim, pinyin não casa com hanzi (não há tabela de leitura); em japonês o romaji já virou kana.
      if (!native && lang === 'zh') continue
      if (key === qKey) return 100
      const aW = keyWeight(key)
      if (aW >= 2 && qKey.includes(key)) best = Math.max(best, 50 + 46 * (aW / qW))
      else if (qW >= 2 && key.includes(qKey)) best = Math.max(best, 46 + 40 * (qW / aW))
    }
    return Math.min(96, best)
  }

  const tokens = normQuery.split(' ').filter(t => /^[a-z0-9]+$/.test(t))
  if (!tokens.length) return 0
  const join = (ts: readonly string[]) => scriptKey(ts.join(' '), lang)
  const total = join(tokens)
  if (!total) return 0
  for (const { key } of aliases) {
    if (key === total) return 100
  }
  for (let i = 0; i < tokens.length; i++) {
    for (let j = i + 1; j <= Math.min(tokens.length, i + 6); j++) {
      const run = tokens.slice(i, j)
      if (run.join('').length < 3) continue
      const runKey = join(run)
      for (const { key } of aliases) {
        if (key === runKey) best = Math.max(best, 52 + 40 * Math.min(1, key.length / total.length))
      }
    }
  }
  return Math.min(94, best)
}

/** Resolve o perfil de um morador NA CIDADE informada sobre o mapa `npcs` (o mesmo id pode se repetir entre cidades). */
export function npcProfileFromMap(npcs: Record<string, NpcKnowledgeProfile>, cityId: string, npcId: string): NpcKnowledgeProfile | undefined {
  const composto = npcs[chavePerfil(cityId, npcId)]
  if (composto?.city === cityId) return composto
  const simples = npcs[npcId]
  return simples?.city === cityId ? simples : undefined
}

/** Idem, sobre a base inteira. */
export function npcProfileFor(base: KnowledgeBase, cityId: string, npcId: string): NpcKnowledgeProfile | undefined {
  return npcProfileFromMap(base.npcs, cityId, npcId)
}

/** Verifica se o NPC domina a intenção canônica. */
export function npcKnowsIntent(
  base: KnowledgeBase,
  npcId: string,
  intent: KnowledgeIntent,
): boolean {
  if (intent.owners.includes(npcId)) return true
  const profile = npcProfileFor(base, intent.city, npcId)
  return Boolean(profile && profile.knownIntents.includes(intent.intentId))
}

/**
 * Motor determinístico de correspondência de intenção por aliases multilíngues e pontuação IDF por tokens.
 * Retorna `null` quando a consulta não atinge confiança mínima (evita inventar respostas).
 */
export function matchIntent(
  base: KnowledgeBase,
  cityId: string,
  query: string,
  flags?: WorldFlags,
  opts: { scope?: KnowledgeScope | 'all' } = {},
): MatchCandidate | null {
  const scope = opts.scope ?? 'all'
  const world = scope === 'interface' ? null : scorePool(base, activeCityIntents(base, cityId, flags), cityId, query)
  if (scope === 'world') return world
  const iface = scorePool(base, activeInterfaceIntents(base, flags), cityId, query)
  if (scope === 'interface') return iface
  // Empate fica com o mundo: a ajuda da interface só ganha com sinal estritamente mais forte.
  if (iface && (!world || iface.score > world.score)) return iface
  return world
}

/** Pontua um conjunto fechado de intenções (IDF calculado só dentro dele). */
function scorePool(
  base: KnowledgeBase,
  candidates: KnowledgeIntent[],
  cityId: string,
  query: string,
): MatchCandidate | null {
  const normQuery = normalizeText(query)
  if (normQuery.length < 2 && !NATIVE_SCRIPT.test(normQuery)) return null
  if (!candidates.length) return null

  const cityLang = cityLangOf(base, cityId)
  const extraStop = LANG_STOPWORDS[cityLang]
  const queryAllTokens = normQuery.split(' ')
  const queryContent = extractContentTokens(queryAllTokens, extraStop)

  // Calcula frequência documental (IDF) dos tokens de conteúdo nesta cidade.
  const prepared = candidates.map(intent => {
    const aliases = collectIntentAliases(intent)
    const bagSet = new Set<string>()
    for (const alias of aliases) {
      for (const tok of extractContentTokens(alias.split(' '), extraStop)) bagSet.add(tok)
    }
    return { intent, aliases, bag: [...bagSet] }
  })

  const docFreq = new Map<string, number>()
  for (const item of prepared) {
    const seenFolded = new Set<string>()
    for (const tok of item.bag) {
      const key = foldGermanDigraphs(tok)
      if (seenFolded.has(key)) continue
      seenFolded.add(key)
      docFreq.set(key, (docFreq.get(key) ?? 0) + 1)
    }
  }

  const totalDocs = prepared.length
  const selfTokens = CITY_SELF_TOKENS[cityId]
  const tokenIdf = (tok: string): number => {
    if (selfTokens?.has(tok)) return 0.25
    const df = docFreq.get(foldGermanDigraphs(tok)) ?? 0
    return Math.log((totalDocs + 1) / (df + 0.5)) + 1
  }

  let best: MatchCandidate | null = null

  for (const { intent, aliases, bag } of prepared) {
    let bestScore = 0
    let bestMatchedTokens = 0

    for (const alias of aliases) {
      if (normQuery === alias) {
        bestScore = 100
        bestMatchedTokens = Math.max(bestMatchedTokens, queryContent.length || 1)
        break
      }

      const aliasTokens = alias.split(' ')
      const aliasContent = extractContentTokens(aliasTokens, extraStop)
      if (!aliasContent.length) continue

      const aliasHasSubstantive = aliasContent.some(t => t.length >= 3 && !selfTokens?.has(t))
      const queryHasSubstantive = queryContent.some(t => t.length >= 3 && !selfTokens?.has(t))

      // Frase canônica contida por palavra inteira na pergunta do jogador.
      if (aliasHasSubstantive && containsWholePhrase(normQuery, alias)) {
        const aliasRarity = aliasContent.reduce((acc, t) => acc + tokenIdf(t), 0) / aliasContent.length
        const score = Math.min(96, 68 + aliasContent.length * 7 + Math.round(aliasRarity * 4))
        if (score > bestScore) {
          bestScore = score
          bestMatchedTokens = Math.max(bestMatchedTokens, aliasContent.length)
        }
      } else if (queryHasSubstantive && queryContent.length >= 1 && containsWholePhrase(alias, normQuery)) {
        const queryRarity = queryContent.reduce((acc, t) => acc + tokenIdf(t), 0) / queryContent.length
        const score = Math.min(90, 60 + queryContent.length * 6 + Math.round(queryRarity * 4))
        if (score > bestScore) {
          bestScore = score
          bestMatchedTokens = Math.max(bestMatchedTokens, queryContent.length)
        }
      }

      // Sobreposição ponderada por IDF entre consulta e este alias específico.
      if (queryContent.length > 0) {
        let matchedAliasW = 0
        let totalAliasW = 0
        for (const at of aliasContent) {
          const w = tokenIdf(at)
          totalAliasW += w
          let m = 0
          for (const qt of queryContent) m = Math.max(m, tokenMatchStrength(qt, at))
          if (m > 0) matchedAliasW += m * w
        }
        let matchedQueryW = 0
        let totalQueryW = 0
        let strongCount = 0
        let substantiveStrong = 0
        for (const qt of queryContent) {
          const w = tokenIdf(qt)
          totalQueryW += w
          let m = 0
          for (const at of aliasContent) m = Math.max(m, tokenMatchStrength(qt, at))
          if (m > 0) {
            matchedQueryW += m * w
            if (m >= 0.78) {
              strongCount++
              if (!selfTokens?.has(qt)) substantiveStrong++
            }
          }
        }
        if (substantiveStrong > 0 && totalAliasW > 0 && totalQueryW > 0) {
          const aCov = matchedAliasW / totalAliasW
          const qCov = matchedQueryW / totalQueryW
          // Evita falso positivo quando apenas 1 palavra genérica coincide em consulta e alias multi-palavra.
          const weakSingleCollision =
            strongCount === 1 && queryContent.length >= 2 && aliasContent.length >= 2 && qCov < 0.55
          if (!weakSingleCollision) {
            const score = (0.55 * aCov + 0.45 * qCov) * 76
            if (score > bestScore) {
              bestScore = score
              bestMatchedTokens = Math.max(bestMatchedTokens, strongCount)
            }
          }
        }
      }
    }

    // Pontuação IDF contra o conjunto completo de palavras-chave multilíngues da intenção
    // (permite perguntas misturando PT + DE/FR, ex.: "quanto custa a brezel").
    if (queryContent.length > 0 && bag.length > 0) {
      let matchedWeight = 0
      let totalWeight = 0
      let strongMatches = 0
      let substantiveStrong = 0
      let maxStrength = 0
      for (const qt of queryContent) {
        const w = tokenIdf(qt)
        totalWeight += w
        let m = 0
        for (const bt of bag) m = Math.max(m, tokenMatchStrength(qt, bt))
        if (m > 0) {
          matchedWeight += m * w
          maxStrength = Math.max(maxStrength, m)
          if (m >= 0.78) {
            strongMatches++
            if (!selfTokens?.has(qt)) substantiveStrong++
          }
        }
      }

      if (substantiveStrong > 0 && totalWeight > 0) {
        const qCov = matchedWeight / totalWeight
        const hasEnoughSignal =
          (queryContent.length === 1 && maxStrength >= 0.78) ||
          substantiveStrong >= 2 ||
          qCov >= 0.62
        if (hasEnoughSignal) {
          const bagScore = qCov * 74 + Math.min(12, (substantiveStrong - 1) * 5)
          if (bagScore > bestScore) {
            bestScore = bagScore
            bestMatchedTokens = Math.max(bestMatchedTokens, strongMatches)
          }
        }
      }
    }

    // Japonês e mandarim: escrita nativa (kana/kanji/hanzi) ou romanização por palavras inteiras.
    const script = scriptScore(intent, query, normQuery, cityLang)
    if (script > bestScore) {
      bestScore = script
      bestMatchedTokens = Math.max(bestMatchedTokens, 1)
    }

    if (bestScore < MIN_MATCH_SCORE) continue

    // Intenções específicas de estado do mundo (`ifFlag` ativo) ganham pequeno desempate quando relevantes.
    const adjustedScore = intent.ifFlag ? Math.min(100, bestScore + 3) : bestScore
    const candidate: MatchCandidate = {
      intent,
      score: Math.round(adjustedScore * 10) / 10,
      matchedTokens: bestMatchedTokens,
    }

    if (
      !best ||
      candidate.score > best.score ||
      (candidate.score === best.score && Boolean(candidate.intent.ifFlag) && !best.intent.ifFlag) ||
      (candidate.score === best.score && candidate.matchedTokens > best.matchedTokens) ||
      (candidate.score === best.score &&
        candidate.matchedTokens === best.matchedTokens &&
        candidate.intent.intentId < best.intent.intentId)
    ) {
      best = candidate
    }
  }

  return best
}

function buildClueEntry(cityId: string, clue: KnowledgeClueDef): DiaryEntryInput {
  return {
    id: clue.id,
    city: cityId,
    kind: clue.kind,
    title: clue.title,
    detail: clue.detail,
    npcId: clue.npcId,
    place: clue.place,
    targetCity: clue.targetCity,
  }
}

function buildFactEntry(intent: KnowledgeIntent, query: string, level: Level): DiaryEntryInput {
  return {
    id: intent.fact.id, city: intent.city, kind: 'fato', title: `Pergunta: ${query}`,
    detail: intent.fact.text[level].pt, npcId: intent.referral?.npcId,
    place: intent.referral?.place, targetCity: intent.referral?.city,
  }
}

function resolveReferral(base: KnowledgeBase, referral: KnowledgeReferral, cityId: string): KnowledgeReferral {
  const npcName = referral.npcName ?? (referral.npcId ? npcProfileFor(base, referral.city ?? cityId, referral.npcId)?.name : undefined)
  return {
    npcId: referral.npcId,
    npcName,
    place: referral.place,
    city: referral.city,
  }
}

/** Destaque do Guia: o declarado na intenção ou, no mundo, um destaque de mapa derivado do encaminhamento. */
export function intentHighlight(base: KnowledgeBase, intent: KnowledgeIntent): GuideHighlight | undefined {
  if (intent.highlight) return { ...intent.highlight }
  if (isInterfaceIntent(intent) || !intent.referral) return undefined
  const r = resolveReferral(base, intent.referral, intent.city)
  return {
    kind: 'mapa',
    label: r.npcName ? `${r.npcName} · ${r.place}` : r.place,
    place: r.place,
    ...(r.npcId ? { npcId: r.npcId } : {}),
    ...(r.city ? { city: r.city } : {}),
  }
}

function formatReferralLine(
  cityMeta: CityKnowledgeMeta,
  level: Level,
  referral: KnowledgeReferral,
): BilingualText {
  const tpl = cityMeta.referralTemplate[level]
  const who = referral.npcName ?? referral.place
  const replace = (s: string) => s.replace(/\{npc\}/g, who).replace(/\{place\}/g, referral.place)
  return {
    target: replace(tpl.target),
    pt: replace(tpl.pt),
  }
}

function combineSentences(a: BilingualText, b: BilingualText): BilingualText {
  return {
    target: a.target ? `${a.target} ${b.target}` : b.target,
    pt: a.pt ? `${a.pt} ${b.pt}` : b.pt,
  }
}

const NOT_UNDERSTOOD_PT: Record<Level, string> = {
  A1: 'Infelizmente não entendi e não sei responder.',
  A2: 'Desculpe, não tenho uma resposta segura para isso.',
  B1: 'Não tenho informações confiáveis sobre isso.',
}

const NOT_UNDERSTOOD_TARGET: Record<string, Record<Level, string>> = {
  de: { A1: 'Das weiß ich leider nicht.', A2: 'Entschuldigung, dazu habe ich keine sichere Antwort.', B1: 'Dazu liegen mir keine verlässlichen Informationen vor.' },
  fr: { A1: 'Je ne sais pas, désolé.', A2: 'Pardon, je n’ai pas de réponse sûre.', B1: 'Je n’ai pas d’information fiable à ce sujet.' },
  ja: { A1: 'すみません、わかりません。', A2: 'すみません、それはよくわかりません。', B1: '申し訳ありませんが、確かな情報がありません。' },
  zh: { A1: '对不起，我不知道。', A2: '不好意思，这个我不太清楚。', B1: '抱歉，关于这个我没有可靠的信息。' },
  arz: { A1: 'آسف، مش عارف.', A2: 'معلش، مش متأكد من الإجابة.', B1: 'للأسف معنديش معلومة أكيدة عن ده.' },  en: { A1: 'Sorry, I don’t know.', A2: 'Sorry, I don’t have a sure answer to that.', B1: 'I’m afraid I don’t have reliable information about that.' },
}

/** "Não entendi" honesto no idioma da cidade (`pt` quando o idioma é desconhecido; nunca alemão por padrão). */
export function fallbackNotUnderstood(level: Level, lang?: string): BilingualText {
  const target = lang ? (NOT_UNDERSTOOD_TARGET[lang] ?? (lang === 'ar' ? NOT_UNDERSTOOD_TARGET.arz : undefined))?.[level] : undefined
  return { target: target ?? NOT_UNDERSTOOD_PT[level], pt: NOT_UNDERSTOOD_PT[level] }
}

const REFUSAL_PT: Record<Level, string> = {
  A1: 'Disso eu não entendo. Pergunte sobre a cidade.',
  A2: 'Disso eu não sei nada. Me pergunte sobre a cidade ou sobre o meu trabalho.',
  B1: 'Isso foge do que eu conheço. Posso falar da cidade, das pessoas daqui e do meu ofício.',
}

const REFUSAL_TARGET: Record<string, Record<Level, string>> = {
  de: { A1: 'Davon verstehe ich nichts. Frag mich etwas über die Stadt.', A2: 'Davon weiß ich nichts. Frag mich lieber etwas über die Stadt oder meine Arbeit.', B1: 'Das liegt außerhalb dessen, was ich kenne. Über die Stadt, die Leute hier und mein Handwerk erzähle ich gern.' },
  fr: { A1: 'Je n’y connais rien. Demande-moi quelque chose sur la ville.', A2: 'Je n’en sais rien. Demande-moi plutôt quelque chose sur la ville ou mon métier.', B1: 'Ça dépasse ce que je connais. Je parle volontiers de la ville, des gens d’ici et de mon métier.' },
  ja: { A1: 'それはわかりません。町のことを聞いてください。', A2: 'それは知りません。町か私の仕事のことを聞いてください。', B1: 'それは私にはわかりません。町や人や私の仕事のことなら話せます。' },
  zh: { A1: '这个我不懂。问我城里的事吧。', A2: '这个我不知道。问我城里的事或者我的工作吧。', B1: '这超出了我知道的范围。城里的事、这里的人和我的手艺，我都可以聊。' },
  arz: { A1: 'مش فاهم في ده. اسألني عن البلد.', A2: 'معرفش حاجة عن ده. اسألني عن البلد أو عن شغلي.', B1: 'ده بعيد عن اللي أعرفه. أقدر أحكيلك عن البلد والناس وصنعتي.' },  en: { A1: 'I don’t know about that. Ask me about the city.', A2: 'I know nothing about that. Ask me about the city or my work instead.', B1: 'That’s beyond what I know. I’m happy to talk about the city, the people here and my work.' },
}

/** Recusa neutra em personagem (nunca cita botões, teclas, HUD nem o jogo). */
export function inUniverseRefusal(level: Level, lang?: string): BilingualText {
  const target = lang ? (REFUSAL_TARGET[lang] ?? (lang === 'ar' ? REFUSAL_TARGET.arz : undefined))?.[level] : undefined
  return { target: target ?? REFUSAL_PT[level], pt: REFUSAL_PT[level] }
}

function toSuggestion(intent: KnowledgeIntent, npcKnown?: boolean): SuggestedQuestion {
  return {
    intentId: intent.intentId,
    topic: intent.topic,
    target: intent.suggestedQuestion.target,
    pt: intent.suggestedQuestion.pt,
    ...(npcKnown === undefined ? {} : { npcKnown }),
  }
}

/**
 * Devolve perguntas clicáveis úteis fora de missão (para celular e desktop, evitando digitação obrigatória).
 * - Quando `npcId` é informado, prioriza intenções que o NPC domina (`npcKnown: true`) e inclui opções
 *   adicionais da cidade (`npcKnown: false`) para que o jogador também possa descobrir encaminhamentos.
 * - Nunca devolve intenções de interface (essas ficam em `suggestedInterfaceQuestions`).
 */
export function suggestedQuestions(
  base: KnowledgeBase,
  cityId: string,
  npcId?: string,
  flags?: WorldFlags,
  limit = 6,
): SuggestedQuestion[] {
  const active = activeCityIntents(base, cityId, flags)
  if (!active.length || limit <= 0) return []

  if (npcId) {
    const known: SuggestedQuestion[] = []
    const other: SuggestedQuestion[] = []
    for (const intent of active) {
      const isKnown = npcKnowsIntent(base, npcId, intent)
      if (isKnown) known.push(toSuggestion(intent, true))
      else other.push(toSuggestion(intent, false))
    }
    return [...known, ...other].slice(0, limit)
  }

  // Sem NPC específico: diversifica por tópico primeiro para o Guia/FAQ ficar variado.
  const picked: SuggestedQuestion[] = []
  const usedIds = new Set<string>()
  const seenTopics = new Set<KnowledgeTopic>()

  for (const intent of active) {
    if (picked.length >= limit) break
    if (seenTopics.has(intent.topic)) continue
    seenTopics.add(intent.topic)
    usedIds.add(intent.intentId)
    picked.push(toSuggestion(intent))
  }

  for (const intent of active) {
    if (picked.length >= limit) break
    if (usedIds.has(intent.intentId)) continue
    usedIds.add(intent.intentId)
    picked.push(toSuggestion(intent))
  }

  return picked
}

/** Atalhos de ajuda da interface para o Guia (mapa, missões, caderno, atalhos…), válidos em qualquer cidade. */
export function suggestedInterfaceQuestions(base: KnowledgeBase, limit = 6, flags?: WorldFlags): SuggestedQuestion[] {
  if (limit <= 0) return []
  return activeInterfaceIntents(base, flags).slice(0, limit).map(i => toSuggestion(i))
}

/**
 * Consulta a base canônica no modo Guia / FAQ flutuante.
 * Responde diretamente a partir do fato canônico (mesma fonte dos NPCs), inclusive sobre a interface do jogo
 * (intenções `scope: 'interface'`, válidas em qualquer cidade), devolve o destaque (mapa/quest/objeto/HUD)
 * e sugestões rápidas da cidade. Intenção de interface nunca grava encaminhamento nem pista no diário.
 */
export function askGuide(
  base: KnowledgeBase,
  cityId: string,
  query: string,
  level: Level,
  flags?: WorldFlags,
): GuideAnswer {
  const cityMeta = base.cities[cityId]
  const lang = cityLangOf(base, cityId)
  const match = matchIntent(base, cityId, query, flags)

  if (!match) {
    const reply = cityMeta ? cityMeta.notUnderstood[level] : fallbackNotUnderstood(level, lang)
    return {
      mode: 'guide',
      cityId,
      lang,
      level,
      query,
      matched: false,
      reply,
      suggestions: suggestedQuestions(base, cityId, undefined, flags, 3),
      score: 0,
    }
  }

  const { intent, score } = match
  const canonicalFact = intent.fact.text[level]
  const highlight = intentHighlight(base, intent)
  const suggestions = suggestedQuestions(base, cityId, undefined, flags, 5).filter(
    s => s.intentId !== intent.intentId,
  )

  if (isInterfaceIntent(intent)) {
    // Ajuda de interface em português não deve herdar o idioma da cidade (evita dir="rtl" em texto PT no Cairo).
    const replyLang = canonicalFact.target === canonicalFact.pt ? 'pt' : lang
    return {
      mode: 'guide',
      cityId,
      lang: replyLang,
      level,
      query,
      matched: true,
      intentId: intent.intentId,
      topic: intent.topic,
      scope: 'interface',
      factId: intent.fact.id,
      canonicalFact: { ...canonicalFact },
      factData: intent.fact.data ? { ...intent.fact.data } : undefined,
      reply: { ...canonicalFact },
      highlight,
      suggestions: suggestions.slice(0, 4),
      score,
    }
  }

  const referral = intent.referral ? resolveReferral(base, intent.referral, cityId) : undefined
  const clue = intent.unlocksClue && matchesFlag(intent.unlocksClue.ifFlag, flags) ? buildClueEntry(cityId, intent.unlocksClue) : undefined

  return {
    mode: 'guide',
    cityId,
    lang,
    level,
    query,
    matched: true,
    intentId: intent.intentId,
    topic: intent.topic,
    scope: 'world',
    factId: intent.fact.id,
    canonicalFact: { ...canonicalFact },
    factData: intent.fact.data ? { ...intent.fact.data } : undefined,
    reply: { ...canonicalFact },
    referral,
    highlight,
    clue,
    diaryEntry: clue ?? buildFactEntry(intent, query, level),
    suggestions: suggestions.slice(0, 4),
    score,
  }
}

/**
 * Consulta um morador específico fora de missão.
 * - Se domina a intenção: responde o fato canônico no tom e nível (A1/A2/B1) do NPC, sem contradizer o Guia,
 *   e retorna `clue` quando houver pista desbloqueada.
 * - Se NÃO domina: retorna `known: false`, admite honestamente que não sabe, encaminha para `referral` e
 *   gera entrada de `'encaminhamento'` pronta para o diário (nunca inventa informação).
 * - Se a pergunta é sobre a interface do jogo: recusa dentro do universo (`outOfUniverse: true`), sem fato,
 *   encaminhamento nem diário, e sugere 3 perguntas da cidade.
 * - Se a pergunta não casa com nenhuma intenção da base: retorna `matched: false`, resposta honesta de
 *   não entendimento e 3 perguntas sugeridas da cidade.
 */
export function askNpc(
  base: KnowledgeBase,
  cityId: string,
  npcId: string,
  query: string,
  level: Level,
  flags?: WorldFlags,
): NpcAnswer {
  const cityMeta = base.cities[cityId]
  const lang = cityLangOf(base, cityId)
  const npc = npcProfileFor(base, cityId, npcId)
  const npcName = npc?.name ?? npcId
  const npcTone = npc?.tone ?? 'local'
  const persona = {
    ...(npc?.profession ? { npcProfession: npc.profession } : {}),
    ...(npc?.limits ? { npcLimits: npc.limits } : {}),
  }
  const match = matchIntent(base, cityId, query, flags)

  if (!match) {
    const reply = cityMeta ? cityMeta.notUnderstood[level] : fallbackNotUnderstood(level, lang)
    return {
      mode: 'npc',
      cityId,
      lang,
      level,
      npcId,
      npcName,
      npcTone,
      ...persona,
      query,
      matched: false,
      known: false,
      reply,
      suggestions: suggestedQuestions(base, cityId, npcId, flags, 3),
      score: 0,
    }
  }

  const { intent, score } = match

  if (isInterfaceIntent(intent)) {
    // Fronteira estrita: moradores vivem no mundo e não sabem de botões, teclas nem painéis.
    const refusal = cityMeta?.interfaceRefusal?.[level] ?? inUniverseRefusal(level, lang)
    const reply = npc ? combineSentences(npc.dontKnowLine[level], refusal) : refusal
    return {
      mode: 'npc',
      cityId,
      lang,
      level,
      npcId,
      npcName,
      npcTone,
      ...persona,
      query,
      matched: true,
      known: false,
      outOfUniverse: true,
      intentId: intent.intentId,
      topic: intent.topic,
      reply,
      canonicalFact: undefined,
      referral: undefined,
      diaryEntry: undefined,
      suggestions: suggestedQuestions(base, cityId, npcId, flags, 3),
      score,
    }
  }

  if (npc && npc.city === cityId && npcKnowsIntent(base, npcId, intent)) {
    const canonicalFact = intent.fact.text[level]
    const reply = combineSentences(npc.intro[level], canonicalFact)
    const clue = intent.unlocksClue && matchesFlag(intent.unlocksClue.ifFlag, flags) ? buildClueEntry(cityId, intent.unlocksClue) : undefined
    const suggestions = suggestedQuestions(base, cityId, npcId, flags, 5).filter(
      s => s.intentId !== intent.intentId,
    )

    return {
      mode: 'npc',
      cityId,
      lang,
      level,
      npcId,
      npcName,
      npcTone,
      ...persona,
      query,
      matched: true,
      known: true,
      intentId: intent.intentId,
      topic: intent.topic,
      factId: intent.fact.id,
      canonicalFact: { ...canonicalFact },
      factData: intent.fact.data ? { ...intent.fact.data } : undefined,
      reply,
      clue,
      diaryEntry: clue ?? buildFactEntry(intent, query, level),
      suggestions: suggestions.slice(0, 3),
      score,
    }
  }

  // NPC fora do recorte: admite honestamente que não sabe e encaminha para quem sabe.
  const dontKnow = npc
    ? npc.dontKnowLine[level]
    : cityMeta
      ? cityMeta.notUnderstood[level]
      : fallbackNotUnderstood(level, lang)
  const referral = intent.referral ? resolveReferral(base, intent.referral, cityId) : undefined
  if (!referral) {
    // Intenção de mundo sem encaminhamento (dado incompleto): admite que não sabe, sem inventar destino.
    return {
      mode: 'npc', cityId, lang, level, npcId, npcName, npcTone, ...persona, query,
      matched: true, known: false, intentId: intent.intentId, topic: intent.topic, reply: { ...dontKnow },
      suggestions: suggestedQuestions(base, cityId, npcId, flags, 3), score,
    }
  }
  const referralLine = cityMeta
    ? formatReferralLine(cityMeta, level, referral)
    : {
        target: `${referral.npcName ?? referral.place} (${referral.place})`,
        pt: `Pergunte para ${referral.npcName ?? referral.place} em ${referral.place}.`,
      }
  const reply = combineSentences(dontKnow, referralLine)

  const targetLabel = referral.npcName
    ? `${referral.npcName} (${referral.place})`
    : referral.place
  const referralEntry: DiaryEntryInput = {
    id: `encaminhamento:${cityId}:${intent.intentId}`,
    city: cityId,
    kind: 'encaminhamento',
    title: `Perguntar sobre: ${intent.suggestedQuestion.pt}`,
    detail: `${npcName} não soube responder e encaminhou para ${targetLabel}.`,
    npcId: referral.npcId,
    place: referral.place,
    targetCity: referral.city,
  }

  return {
    mode: 'npc',
    cityId,
    lang,
    level,
    npcId,
    npcName,
    npcTone,
    ...persona,
    query,
    matched: true,
    known: false,
    intentId: intent.intentId,
    topic: intent.topic,
    reply,
    referral,
    referralEntry,
    diaryEntry: referralEntry,
    suggestions: suggestedQuestions(base, cityId, npcId, flags, 3),
    score,
  }
}
