// Guia de Freiburg · Münsterplatz (#847): Herr Meier, Joris e Mia com perfil completo (3 intenções canônicas,
// preço do Bergkäse igual à cena, encaminhamento honesto e destaque no mapa). Sem navegador.
import { describe, expect, it } from 'vitest'
import rawFreiburg from '../content/data/conhecimento/freiburg.json' with { type: 'json' }
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { CANONICAL_KNOWLEDGE, KNOWLEDGE_TOPICS, askGuide, askNpc, parseKnowledgeBase } from './conhecimento.ts'
import { newGame, resolveHighlightPosition } from './game.ts'
import { addDiaryEntry, emptyDiary } from './diario.ts'
import { placeExists } from './validar-storylets.ts'
import { LEVELS } from './types.ts'

const freiburgKb = parseKnowledgeBase(rawFreiburg)
const base = CANONICAL_KNOWLEDGE

const NOVOS = ['meier', 'joris', 'mia']
const ANTERIORES = ['lena', 'hug', 'yilmaz', 'sommer', 'lenz', 'seidel', 'nico']

describe('Freiburg · perfis novos do Guia (meier, joris, mia)', () => {
  it('presença, profissão, limites, lugar, conhecidos e voz nos 3 níveis', () => {
    for (const id of NOVOS) {
      const n = freiburgKb.npcs[id]
      expect(n, id).toBeDefined()
      expect(n.city).toBe('freiburg')
      expect(n.profession?.length, id).toBeGreaterThan(10)
      expect(Array.isArray(n.limits) && n.limits.length >= 2, id).toBe(true)
      expect(n.tone.trim(), id).not.toBe('')
      expect(placeExists(world, 'freiburg', n.place), `${id}: ${n.place}`).toBe(true)
      expect(n.knownIntents.length, id).toBeGreaterThan(0)
      for (const t of n.knownTopics) expect(KNOWLEDGE_TOPICS, id).toContain(t)
      for (const l of LEVELS) {
        expect(n.intro[l].target.trim(), `${id}.${l}`).not.toBe('')
        expect(n.intro[l].pt.trim(), `${id}.${l}`).not.toBe('')
        expect(n.dontKnowLine[l].target.trim(), `${id}.${l}`).not.toBe('')
        expect(n.dontKnowLine[l].pt.trim(), `${id}.${l}`).not.toBe('')
      }
    }
    expect(freiburgKb.npcs.meier.name).toBe('Herr Meier')
    expect(freiburgKb.npcs.meier.place).toBe('Marktstand')
    expect(freiburgKb.npcs.joris.place).toBe('Münsterplatz')
    expect(freiburgKb.npcs.mia.place).toBe('Bächle')
  })

  it('preserva os 7 perfis anteriores com os mesmos lugares', () => {
    for (const id of ANTERIORES) {
      expect(freiburgKb.npcs[id]?.city, id).toBe('freiburg')
    }
    expect(freiburgKb.npcs.lena.place).toBe('Fischbrunnen')
    expect(freiburgKb.npcs.hug.place).toBe('Bäckerei Hug')
    expect(freiburgKb.npcs.yilmaz.place).toBe('Marktstand')
    expect(freiburgKb.npcs.sommer.place).toBe('Uhrmacherwerkstatt Sommer')
    expect(freiburgKb.npcs.lenz.place).toBe('Stadtarchiv')
    expect(freiburgKb.npcs.seidel.place).toBe('Weinstube am Bächle')
    expect(freiburgKb.npcs.nico.place).toBe('Münsterplatz')
  })
})

describe('Freiburg · Bergkäse: preço igual à cena', () => {
  it('300 centavos no Guia e na cena meier_dia', () => {
    const intent = freiburgKb.intents.find(i => i.intentId === 'freiburg:queijo-meier')!
    expect(intent.fact.data).toMatchObject({ bergkaeseCents: 300, place: 'Marktstand', npcId: 'meier' })
    const city = world.cities.freiburg.content
    const costs = LEVELS.flatMap(l => (city.dialog[l].meier_dia?.choices ?? []).filter(c => c.reward?.item === 'bergkaese' && c.cost !== undefined).map(c => c.cost!))
    expect(costs.length).toBeGreaterThan(0)
    expect(costs[0]).toBe(300)
  })
})

describe('Freiburg · Guia e askNpc sem contradição (3 níveis, pt+de)', () => {
  const casos: [string, string][] = [
    ['Quanto custa o Bergkäse do Herr Meier?', 'freiburg:queijo-meier'],
    ['Was kostet der Bergkäse bei Herr Meier?', 'freiburg:queijo-meier'],
    ['Quem é o Joris e o que é a Walz?', 'freiburg:joris-walz'],
    ['Wer ist Joris und was ist die Walz?', 'freiburg:joris-walz'],
    ['O que é a corrida de barquinhos do Bächle e quem faz o Freitag?', 'freiburg:corrida-mia'],
    ['Was ist das Bächleboot-Rennen und wer baut Freitag?', 'freiburg:corrida-mia'],
  ]
  it.each(casos)('"%s" → %s', (query, esperado) => {
    for (const level of LEVELS) {
      const g = askGuide(base, 'freiburg', query, level)
      expect(g.matched, `${query}/${level}`).toBe(true)
      expect(g.intentId, `${query}/${level}`).toBe(esperado)
      expect(g.reply).toEqual(base.intents.find(i => i.intentId === esperado)!.fact.text[level])
    }
  })

  it('aliases de pt e de resolvem sem depender só da pergunta sugerida', () => {
    for (const level of LEVELS) {
      expect(askGuide(base, 'freiburg', 'quanto custa o bergkaese do herr meier', level).intentId).toBe('freiburg:queijo-meier')
      expect(askGuide(base, 'freiburg', 'wo steht herr meier mit dem käse', level).intentId).toBe('freiburg:queijo-meier')
      expect(askGuide(base, 'freiburg', 'caderno de viagem do joris', level).intentId).toBe('freiburg:joris-walz')
      expect(askGuide(base, 'freiburg', 'barco da mia no baechle', level).intentId).toBe('freiburg:corrida-mia')
    }
  })

  it('preserva intenções anteriores', () => {
    for (const level of LEVELS) {
      expect(askGuide(base, 'freiburg', 'Quem é o Jonas e qual barco é dele?', level).intentId).toBe('freiburg:jonas-barcos')
      expect(askGuide(base, 'freiburg', 'Qual é a lenda do Bächle?', level).intentId).toBe('freiburg:baechle-lenda')
      expect(askGuide(base, 'freiburg', 'O que a Hanna vende na feira?', level).intentId).toBe('freiburg:mercado-hanna')
      expect(askGuide(base, 'freiburg', 'Quanto custa um pretzel na Bäckerei Hug?', level).intentId).toBe('freiburg:padaria-precos')
    }
  })

  it('quem sabe responde o fato canônico do Guia, em pt e de', () => {
    for (const level of LEVELS) {
      const r = askNpc(base, 'freiburg', 'meier', 'Quanto custa o Bergkäse do Herr Meier?', level)
      expect(r).toMatchObject({ matched: true, known: true, intentId: 'freiburg:queijo-meier' })
      expect(r.canonicalFact).toEqual(askGuide(base, 'freiburg', 'Quanto custa o Bergkäse do Herr Meier?', level).canonicalFact)
      const j = askNpc(base, 'freiburg', 'joris', 'Wer ist Joris und was ist die Walz?', level)
      expect(j).toMatchObject({ known: true, intentId: 'freiburg:joris-walz' })
      const m = askNpc(base, 'freiburg', 'mia', 'O que é a corrida de barquinhos do Bächle e quem faz o Freitag?', level)
      expect(m).toMatchObject({ known: true, intentId: 'freiburg:corrida-mia' })
      const m2 = askNpc(base, 'freiburg', 'joris', 'O que é a corrida de barquinhos do Bächle e quem faz o Freitag?', level)
      expect(m2.known).toBe(true)
    }
  })
})

describe('Freiburg · encaminhamento honesto dos 3 moradores', () => {
  it('mia → meier sobre Bergkäse; meier → joris sobre a Walz; joris → hug sobre a Brezel', () => {
    for (const level of LEVELS) {
      const a = askNpc(base, 'freiburg', 'mia', 'Quanto custa o Bergkäse do Herr Meier?', level)
      expect(a).toMatchObject({ matched: true, known: false, intentId: 'freiburg:queijo-meier' })
      expect(a.referral).toMatchObject({ npcId: 'meier', npcName: 'Herr Meier', place: 'Marktstand' })
      expect(a.canonicalFact).toBeUndefined()
      expect(a.reply.target).toContain(freiburgKb.npcs.mia.dontKnowLine[level].target)
      expect(a.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'freiburg', npcId: 'meier', place: 'Marktstand' })
      expect(a.referralEntry).toMatchObject({ kind: 'encaminhamento', npcId: 'meier' })

      const b = askNpc(base, 'freiburg', 'meier', 'Quem é o Joris e o que é a Walz?', level)
      expect(b).toMatchObject({ known: false, intentId: 'freiburg:joris-walz' })
      expect(b.referral).toMatchObject({ npcId: 'joris', npcName: 'Joris', place: 'Münsterplatz' })
      expect(b.diaryEntry).toMatchObject({ kind: 'encaminhamento', npcId: 'joris', place: 'Münsterplatz' })

      const c = askNpc(base, 'freiburg', 'joris', 'Quanto custa um pretzel na Bäckerei Hug?', level)
      expect(c).toMatchObject({ known: false, intentId: 'freiburg:padaria-precos' })
      expect(c.referral).toMatchObject({ npcId: 'hug', place: 'Bäckerei Hug' })
    }
    const diario = addDiaryEntry(emptyDiary(), askNpc(base, 'freiburg', 'mia', 'Quanto custa o Bergkäse do Herr Meier?', 'A2').diaryEntry!, 1_800_000_000_000)
    expect(diario.entries.some(e => e.kind === 'encaminhamento' && e.place === 'Marktstand')).toBe(true)
  })
})

describe('Freiburg · não-invenção, recusa de interface e destaques', () => {
  it('pergunta absurda → matched false, 3 sugestões de Freiburg', () => {
    for (const level of LEVELS) {
      const g = askGuide(base, 'freiburg', 'Quantos dragões moram no castelo de gelo?', level)
      expect(g.matched).toBe(false)
      expect(g.suggestions).toHaveLength(3)
      expect(g.suggestions.every(s => s.intentId.startsWith('freiburg:'))).toBe(true)
    }
  })

  it('pergunta de interface ao morador: outOfUniverse true', () => {
    for (const level of LEVELS) {
      const r = askNpc(base, 'freiburg', 'meier', 'Quais são os controles do teclado?', level)
      expect(r).toMatchObject({ matched: true, known: false, outOfUniverse: true })
    }
  })

  it('os 3 destaques novos resolvem no mapa real', () => {
    const jogo = newGame(freiburg, freiburgMapa, 'A1', { now: Date.UTC(2026, 11, 9, 10), freeExplore: true, convite: true }, rpg)
    for (const id of ['freiburg:queijo-meier', 'freiburg:joris-walz', 'freiburg:corrida-mia']) {
      const intent = base.intents.find(i => i.intentId === id)!
      expect(intent.highlight, id).toBeDefined()
      expect(resolveHighlightPosition(jogo, intent.highlight!)).not.toBeNull()
    }
  })
})
