// Motor determinístico de base canônica de conhecimento, Guia/FAQ e perguntas a NPCs (regras 5 e 12 — issue #26).
// Módulo 100% puro: zero DOM, three.js, áudio ou chamadas de rede/IA paga em runtime.
import rawKnowledge from '../content/data/conhecimento.json' with { type: 'json' }
import type { Level } from './types.ts'
import type { DiaryEntryInput, DiaryKind } from './diario.ts'

export const KNOWLEDGE_TOPICS = [
  'lugar',
  'preco',
  'pessoa',
  'profissao',
  'pista',
  'viagem',
  'costume',
] as const
export type KnowledgeTopic = (typeof KNOWLEDGE_TOPICS)[number]

export interface BilingualText {
  target: string
  pt: string
}

export type LeveledText = Record<Level, BilingualText>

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
  aliases: {
    pt: string[]
    de?: string[]
    fr?: string[]
  }
  fact: {
    id: string
    data?: Record<string, string | number | boolean>
    text: LeveledText
  }
  owners: string[]
  referral: KnowledgeReferral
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
}

export interface CityKnowledgeMeta {
  id: string
  name: string
  lang: string
  notUnderstood: LeveledText
  referralTemplate: LeveledText
}

export interface KnowledgeBase {
  v: 1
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
  factId?: string
  canonicalFact?: BilingualText
  factData?: Record<string, string | number | boolean>
  reply: BilingualText
  referral?: KnowledgeReferral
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
  'saber', 'dizer', 'falar', 'voce', 'vc',
  // DE
  'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer',
  'ist', 'sind', 'war', 'hat', 'haben', 'wo', 'wie', 'was', 'wer', 'wann', 'welche',
  'welcher', 'welches', 'in', 'im', 'am', 'an', 'auf', 'bei', 'zu', 'zum', 'zur',
  'von', 'vom', 'mit', 'und', 'oder', 'ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr',
  'man', 'es', 'gibt', 'kann', 'hier', 'da', 'fuer', 'fur', 'uber', 'ueber', 'aus',
  'nach', 'noch', 'mal', 'bitte', 'mir', 'dir', 'ihm', 'ihnen',
  // FR
  'le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd', 'au', 'aux', 'en',
  'dans', 'sur', 'sous', 'pour', 'par', 'avec', 'sans', 'et', 'ou', 'est', 'sont',
  'qui', 'que', 'quoi', 'quel', 'quelle', 'quels', 'quelles', 'comment', 'combien',
  'je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'ce', 'cet',
  'cette', 'ces', 'ici', 'y', 'a', 's', 'il', 'faut', 'savoir', 'trouver', 'dire',
])

const MIN_MATCH_SCORE = 42

const CITY_SELF_TOKENS: Record<string, ReadonlySet<string>> = {
  freiburg: new Set(['freiburg', 'fribourg']),
  strasbourg: new Set(['strasbourg', 'strassburg']),
}

/**
 * Normalização determinística multilíngue (`pt`, `de`, `fr`):
 * - caixa baixa
 * - `ß -> ss`, ligaduras `œ -> oe`, `æ -> ae`
 * - remoção de acentos/diacríticos (NFD)
 * - pontuação/apóstrofos/hífens convertidos em espaço simples
 */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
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

function extractContentTokens(tokens: readonly string[]): string[] {
  const out: string[] = []
  for (const t of tokens) {
    if (t.length >= 2 && !STOPWORDS.has(t)) out.push(t)
  }
  return out
}

function tokenMatchStrength(a: string, b: string): number {
  if (a === b) return 1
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

function activeCityIntents(base: KnowledgeBase, cityId: string, flags: WorldFlags): KnowledgeIntent[] {
  return base.intents.filter(i => i.city === cityId && matchesFlag(i.ifFlag, flags))
}

/** Verifica se o NPC domina a intenção canônica. */
export function npcKnowsIntent(
  base: KnowledgeBase,
  npcId: string,
  intent: KnowledgeIntent,
): boolean {
  if (intent.owners.includes(npcId)) return true
  const profile = base.npcs[npcId]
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
): MatchCandidate | null {
  const normQuery = normalizeText(query)
  if (normQuery.length < 2) return null

  const queryAllTokens = normQuery.split(' ')
  const queryContent = extractContentTokens(queryAllTokens)
  const candidates = activeCityIntents(base, cityId, flags)
  if (!candidates.length) return null

  // Calcula frequência documental (IDF) dos tokens de conteúdo nesta cidade.
  const prepared = candidates.map(intent => {
    const aliases = collectIntentAliases(intent)
    const bagSet = new Set<string>()
    for (const alias of aliases) {
      for (const tok of extractContentTokens(alias.split(' '))) bagSet.add(tok)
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
      const aliasContent = extractContentTokens(aliasTokens)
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
    detail: intent.fact.text[level].pt, npcId: intent.referral.npcId,
    place: intent.referral.place, targetCity: intent.referral.city,
  }
}

function resolveReferral(base: KnowledgeBase, referral: KnowledgeReferral): KnowledgeReferral {
  const npcName = referral.npcName ?? (referral.npcId ? base.npcs[referral.npcId]?.name : undefined)
  return {
    npcId: referral.npcId,
    npcName,
    place: referral.place,
    city: referral.city,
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

function fallbackNotUnderstood(level: Level): BilingualText {
  const map: Record<Level, BilingualText> = {
    A1: { target: 'Das weiß ich leider nicht.', pt: 'Infelizmente não entendi e não sei responder.' },
    A2: { target: 'Entschuldigung, dazu habe ich keine sichere Antwort.', pt: 'Desculpe, não tenho uma resposta segura para isso.' },
    B1: { target: 'Dazu liegen mir keine verlässlichen Informationen vor.', pt: 'Não tenho informações confiáveis sobre isso.' },
  }
  return map[level]
}

/**
 * Devolve perguntas clicáveis úteis fora de missão (para celular e desktop, evitando digitação obrigatória).
 * - Quando `npcId` é informado, prioriza intenções que o NPC domina (`npcKnown: true`) e inclui opções
 *   adicionais da cidade (`npcKnown: false`) para que o jogador também possa descobrir encaminhamentos.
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
      const item: SuggestedQuestion = {
        intentId: intent.intentId,
        topic: intent.topic,
        target: intent.suggestedQuestion.target,
        pt: intent.suggestedQuestion.pt,
        npcKnown: isKnown,
      }
      if (isKnown) known.push(item)
      else other.push(item)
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
    picked.push({
      intentId: intent.intentId,
      topic: intent.topic,
      target: intent.suggestedQuestion.target,
      pt: intent.suggestedQuestion.pt,
    })
  }

  for (const intent of active) {
    if (picked.length >= limit) break
    if (usedIds.has(intent.intentId)) continue
    usedIds.add(intent.intentId)
    picked.push({
      intentId: intent.intentId,
      topic: intent.topic,
      target: intent.suggestedQuestion.target,
      pt: intent.suggestedQuestion.pt,
    })
  }

  return picked
}

/**
 * Consulta a base canônica no modo Guia / FAQ flutuante.
 * Responde diretamente a partir do fato canônico (mesma fonte dos NPCs) e devolve sugestões rápidas da cidade.
 */
export function askGuide(
  base: KnowledgeBase,
  cityId: string,
  query: string,
  level: Level,
  flags?: WorldFlags,
): GuideAnswer {
  const cityMeta = base.cities[cityId]
  const lang = cityMeta?.lang ?? 'de'
  const match = matchIntent(base, cityId, query, flags)

  if (!match) {
    const reply = cityMeta ? cityMeta.notUnderstood[level] : fallbackNotUnderstood(level)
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
  const referral = resolveReferral(base, intent.referral)
  const clue = intent.unlocksClue && matchesFlag(intent.unlocksClue.ifFlag, flags) ? buildClueEntry(cityId, intent.unlocksClue) : undefined
  const suggestions = suggestedQuestions(base, cityId, undefined, flags, 5).filter(
    s => s.intentId !== intent.intentId,
  )

  return {
    mode: 'guide',
    cityId,
    lang,
    level,
    query,
    matched: true,
    intentId: intent.intentId,
    topic: intent.topic,
    factId: intent.fact.id,
    canonicalFact: { ...canonicalFact },
    factData: intent.fact.data ? { ...intent.fact.data } : undefined,
    reply: { ...canonicalFact },
    referral,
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
  const lang = cityMeta?.lang ?? 'de'
  const npc = base.npcs[npcId]?.city === cityId ? base.npcs[npcId] : undefined
  const npcName = npc?.name ?? npcId
  const npcTone = npc?.tone ?? 'local'
  const match = matchIntent(base, cityId, query, flags)

  if (!match) {
    const reply = cityMeta ? cityMeta.notUnderstood[level] : fallbackNotUnderstood(level)
    return {
      mode: 'npc',
      cityId,
      lang,
      level,
      npcId,
      npcName,
      npcTone,
      query,
      matched: false,
      known: false,
      reply,
      suggestions: suggestedQuestions(base, cityId, npcId, flags, 3),
      score: 0,
    }
  }

  const { intent, score } = match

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
  const referral = resolveReferral(base, intent.referral)
  const dontKnow = npc
    ? npc.dontKnowLine[level]
    : cityMeta
      ? cityMeta.notUnderstood[level]
      : fallbackNotUnderstood(level)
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
