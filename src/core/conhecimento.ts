// Base canônica de conhecimento (regra 5, issue #7): determinística, sem IA paga no runtime.
// O Guia/FAQ flutuante e todos os NPCs consultam a MESMA fonte (`src/content/data/conhecimento.json`).
import rawBase from '../content/data/conhecimento.json' with { type: 'json' }
import type { DiaryEntryKind } from './diario.ts'

export type KnowledgeCategory = 'cidade' | 'npcs' | 'viagem' | 'mecanica' | 'idioma'

export interface KnowledgeDiaryClue {
  id: string
  kind: DiaryEntryKind
  city: string
  title: string
  summary: string
  npcId?: string
  travelTo?: string
}

export interface CanonicalIntent {
  id: string
  city: string
  category: KnowledgeCategory
  question: string
  targetPhrase?: string
  keywords: string[]
  guideAnswer: string
  ownerNpcId: string
  suggestedTargetCity?: string
  diaryClue?: KnowledgeDiaryClue
}

export interface NpcReferral {
  toNpcId: string
  target: string
  pt: string
}

export interface NpcKnowledgeEntry {
  name: string
  city: string
  knows: string[]
  replies: Record<string, { target: string; pt: string }>
  refers: Record<string, NpcReferral>
  unknownReply: { target: string; pt: string }
  suggestedQuestions: string[]
}

export interface KnowledgeBase {
  version: number
  intents: CanonicalIntent[]
  npcKnowledge: Record<string, NpcKnowledgeEntry>
}

export interface GuideAnswer {
  matched: boolean
  intent?: CanonicalIntent
  answer: string
  ownerNpcId?: string
  ownerNpcName?: string
  ownerCity?: string
  diaryClue?: KnowledgeDiaryClue
  suggestions: CanonicalIntent[]
}

export interface NpcAskResult {
  kind: 'answer' | 'referral' | 'unknown'
  npcId: string
  npcName: string
  query: string
  intentId?: string
  target: string
  pt: string
  referToNpcId?: string
  referToName?: string
  diaryClue?: KnowledgeDiaryClue
  travelTo?: string
}

const base = rawBase as KnowledgeBase

export function getKnowledgeBase(): KnowledgeBase {
  return base
}

export function canonicalIntents(cityId?: string): CanonicalIntent[] {
  if (!cityId) return base.intents
  return base.intents.filter(i => i.city === cityId || i.city === 'global')
}

export function foldQuery(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const STOPWORDS = new Set([
  'o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'para', 'por', 'com',
  'que', 'qual', 'quais', 'quem', 'onde', 'como', 'tem', 'fica', 'e', 'eh', 'se', 'me', 'seu', 'sua',
  'der', 'die', 'das', 'ein', 'eine', 'ist', 'sind', 'wo', 'was', 'wer', 'wie', 'und', 'ich', 'du',
  'le', 'la', 'les', 'un', 'une', 'est', 'ou', 'qui', 'que', 'et', 'je', 'vous',
])

function tokens(text: string): string[] {
  return foldQuery(text).split(' ').filter(t => t.length >= 2 && !STOPWORDS.has(t))
}

/** Casa pergunta livre na base canônica sem inventar fatos nem chamar APIs externas. */
export function matchIntent(query: string, cityId?: string): CanonicalIntent | null {
  const folded = foldQuery(query)
  if (!folded) return null
  const qTokens = tokens(query)
  if (!qTokens.length) return null
  const qSet = new Set(qTokens)

  let best: CanonicalIntent | null = null
  let bestScore = 0

  for (const intent of base.intents) {
    if (intent.id === folded || foldQuery(intent.question) === folded) return intent
    let score = 0
    for (const kw of intent.keywords) {
      const fkw = foldQuery(kw)
      if (!fkw) continue
      if (fkw.includes(' ')) {
        if (` ${folded} `.includes(` ${fkw} `)) score += 4
      } else if (qSet.has(fkw)) {
        score += 3
      } else if (
        fkw.length >= 5 &&
        qTokens.some(t => t.length >= 5 && (t.startsWith(fkw) || fkw.startsWith(t) || t.slice(0, 5) === fkw.slice(0, 5)))
      ) {
        score += 2
      }
    }
    const qWords = new Set(tokens(intent.question))
    for (const t of qTokens) {
      if (qWords.has(t)) score += 1.2
    }
    if (score > 0 && cityId && intent.city === cityId) score += 0.6
    if (score > bestScore) {
      bestScore = score
      best = intent
    }
  }

  return bestScore >= 3 ? best : null
}

/** Consulta do Guia/FAQ flutuante sobre a mesma base canônica usada pelos NPCs. */
export function askGuide(query: string, cityId?: string): GuideAnswer {
  const suggestions = canonicalIntents(cityId).slice(0, 5)
  const intent = matchIntent(query, cityId)
  if (!intent) {
    return {
      matched: false,
      answer: 'Não encontrei esse assunto na base canônica do Guia (não invento respostas). Escolha uma das perguntas abaixo ou converse com um morador da praça.',
      suggestions,
    }
  }
  const owner = base.npcKnowledge[intent.ownerNpcId]
  return {
    matched: true,
    intent,
    answer: intent.guideAnswer,
    ownerNpcId: intent.ownerNpcId,
    ownerNpcName: owner?.name ?? intent.ownerNpcId,
    ownerCity: owner?.city ?? intent.city,
    diaryClue: intent.diaryClue,
    suggestions,
  }
}

/** Pergunta fora de missão a qualquer NPC: responde se sabe, encaminha se outro sabe, ou admite que não sabe. */
export function askNpc(npcId: string, query: string, cityId?: string): NpcAskResult {
  const npc = base.npcKnowledge[npcId]
  const npcName = npc?.name ?? npcId
  const activeCity = cityId ?? npc?.city ?? 'freiburg'
  const intent = matchIntent(query, activeCity)

  if (!npc || !intent) {
    const unk = npc?.unknownReply ?? { target: '...', pt: 'Não sei responder a isso no momento.' }
    return {
      kind: 'unknown',
      npcId,
      npcName,
      query,
      target: unk.target,
      pt: unk.pt,
    }
  }

  if (npc.knows.includes(intent.id)) {
    const rep = npc.replies[intent.id]
    return {
      kind: 'answer',
      npcId,
      npcName,
      query,
      intentId: intent.id,
      target: rep?.target ?? intent.targetPhrase ?? intent.guideAnswer,
      pt: rep?.pt ?? intent.guideAnswer,
      diaryClue: intent.diaryClue,
      travelTo: intent.diaryClue?.travelTo ?? intent.suggestedTargetCity,
    }
  }

  const ref = npc.refers[intent.id]
  if (ref && base.npcKnowledge[ref.toNpcId]) {
    const targetNpc = base.npcKnowledge[ref.toNpcId]
    return {
      kind: 'referral',
      npcId,
      npcName,
      query,
      intentId: intent.id,
      target: ref.target,
      pt: ref.pt,
      referToNpcId: ref.toNpcId,
      referToName: targetNpc.name,
      travelTo: intent.diaryClue?.travelTo ?? (targetNpc.city !== activeCity ? targetNpc.city : undefined),
      diaryClue: {
        id: `ref:${npcId}:${ref.toNpcId}:${intent.id}`,
        kind: 'encaminhamento',
        city: activeCity,
        title: `${npcName} indicou ${targetNpc.name}`,
        summary: `Sobre "${intent.question}": ${ref.pt}`,
        npcId,
        travelTo: intent.diaryClue?.travelTo ?? (targetNpc.city !== activeCity ? targetNpc.city : undefined),
      },
    }
  }

  // Se o dono canônico está na mesma cidade e não é o próprio NPC, encaminha honestamente sem inventar.
  const owner = base.npcKnowledge[intent.ownerNpcId]
  if (owner && intent.ownerNpcId !== npcId && owner.city === activeCity) {
    return {
      kind: 'referral',
      npcId,
      npcName,
      query,
      intentId: intent.id,
      target: npc.unknownReply.target,
      pt: `Isso eu não sei em detalhe, mas vale perguntar para ${owner.name} na praça.`,
      referToNpcId: intent.ownerNpcId,
      referToName: owner.name,
      travelTo: intent.diaryClue?.travelTo,
      diaryClue: {
        id: `ref:${npcId}:${intent.ownerNpcId}:${intent.id}`,
        kind: 'encaminhamento',
        city: activeCity,
        title: `${npcName} sugeriu falar com ${owner.name}`,
        summary: `Para saber "${intent.question}", procure ${owner.name}.`,
        npcId,
        travelTo: intent.diaryClue?.travelTo,
      },
    }
  }

  return {
    kind: 'unknown',
    npcId,
    npcName,
    query,
    intentId: intent.id,
    target: npc.unknownReply.target,
    pt: npc.unknownReply.pt,
  }
}

export function suggestedQuestionsForNpc(npcId: string, cityId?: string): string[] {
  const npc = base.npcKnowledge[npcId]
  if (npc?.suggestedQuestions.length) return npc.suggestedQuestions
  return canonicalIntents(cityId).slice(0, 3).map(i => i.question)
}
