// Guia de Freiburg · Münsterplatz (#847 + #882): Meier, Joris, Mia e, no lote #882, Herr Hoffmann, Selin e Herr Vogt
// com perfil completo (3 intenções canônicas novas, preço/turno iguais às cenas, encaminhamento honesto e
// destaque no mapa). Sem navegador.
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

describe('Freiburg · perfis novos do Guia (hoffmann, selin, vogt) — #882', () => {
  const NOVOS882 = ['hoffmann', 'selin', 'vogt']
  it('presença, profissão, limites, lugar, conhecidos e voz nos 3 níveis', () => {
    for (const id of NOVOS882) {
      const n = freiburgKb.npcs[id]
      expect(n, id).toBeDefined()
      expect(n.city).toBe('freiburg')
      expect(n.profession?.length, id).toBeGreaterThan(10)
      expect(Array.isArray(n.limits) && n.limits.length >= 3, id).toBe(true)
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
    expect(freiburgKb.npcs.hoffmann.name).toBe('Herr Hoffmann')
    expect(freiburgKb.npcs.hoffmann.place).toBe('Marktstand')
    expect(freiburgKb.npcs.selin.name).toBe('Selin')
    expect(freiburgKb.npcs.selin.place).toBe('Münster')
    expect(freiburgKb.npcs.vogt.name).toBe('Herr Vogt')
    expect(freiburgKb.npcs.vogt.place).toBe('Weinstube am Bächle')
  })

  it('tratamento Sie/du respeitado nos 3 níveis', () => {
    // Hoffmann (Sie): usa Ihnen/Sie, nunca du isolado no alvo
    for (const l of LEVELS) {
      const t = freiburgKb.npcs.hoffmann.intro[l].target
      expect(t, `hoffmann.intro.${l}`).toMatch(/Sie|Ihnen/)
    }
    // Selin (du): usa du/dir, nunca Sie
    for (const l of LEVELS) {
      const t = freiburgKb.npcs.selin.intro[l].target
      expect(t.toLowerCase(), `selin.intro.${l}`).toMatch(/\bdu\b|\bdir\b|\bdich\b/)
      expect(t, `selin.intro.${l} não deve usar Sie`).not.toMatch(/\bSie\b/)
    }
    // Vogt (Sie): usa Ihnen/Sie ou abertura formal, nunca du isolado
    for (const l of LEVELS) {
      const t = freiburgKb.npcs.vogt.intro[l].target
      // A1 é apresentação formal sem verbo dirigido; A2/B1 usam Ihnen/Sie
      if (l !== 'A1') expect(t, `vogt.intro.${l}`).toMatch(/Ihnen|Sie|sich/)
    }
  })

  it('preserva os perfis do lote anterior e os legados', () => {
    expect(freiburgKb.npcs.meier.place).toBe('Marktstand')
    expect(freiburgKb.npcs.joris.place).toBe('Münsterplatz')
    expect(freiburgKb.npcs.mia.place).toBe('Bächle')
    expect(freiburgKb.npcs.opa.place).toBe('Werkstatt')
  })

  it('owners coerentes bidirecionalmente com knownIntents (novos)', () => {
    const novos: [string, string][] = [
      ['freiburg:brezel-hoffmann', 'hoffmann'],
      ['freiburg:cafe-selin', 'selin'],
      ['freiburg:herr-vogt', 'vogt'],
    ]
    for (const [intentId, npcId] of novos) {
      const intent = freiburgKb.intents.find(i => i.intentId === intentId)!
      expect(intent, intentId).toBeDefined()
      expect(intent.owners).toContain(npcId)
      expect(freiburgKb.npcs[npcId].knownIntents).toContain(intentId)
      expect(intent.referral).toMatchObject({ npcId, place: freiburgKb.npcs[npcId].place })
    }
    // partilha opcional com intenções existentes (sem tocar noutros campos)
    expect(freiburgKb.intents.find(i => i.intentId === 'freiburg:corrida-mia')!.owners).toContain('hoffmann')
    expect(freiburgKb.npcs.hoffmann.knownIntents).toContain('freiburg:corrida-mia')
    expect(freiburgKb.intents.find(i => i.intentId === 'freiburg:orientacao-muenster-fischbrunnen')!.owners).toContain('selin')
    expect(freiburgKb.npcs.selin.knownIntents).toContain('freiburg:orientacao-muenster-fischbrunnen')
    expect(freiburgKb.intents.find(i => i.intentId === 'freiburg:oficina-opa')!.owners).toContain('vogt')
    expect(freiburgKb.npcs.vogt.knownIntents).toContain('freiburg:oficina-opa')
  })
})

describe('Freiburg · valores iguais às cenas (hoffmann_dia, selin_dia) — #882', () => {
  it('100 centavos no Guia e na cena hoffmann_dia (kleine Brezel)', () => {
    const intent = freiburgKb.intents.find(i => i.intentId === 'freiburg:brezel-hoffmann')!
    expect(intent.fact.data).toMatchObject({ kleineBrezelCents: 100, place: 'Marktstand', npcId: 'hoffmann' })
    const city = world.cities.freiburg.content
    const costs = LEVELS.flatMap(l => (city.dialog[l].hoffmann_dia?.choices ?? []).filter(c => c.cost !== undefined).map(c => c.cost!))
    expect(costs.length).toBeGreaterThan(0)
    expect(costs).toContain(100)
  })

  it('400 centavos no Guia e na cena selin_dia (turno do café)', () => {
    const intent = freiburgKb.intents.find(i => i.intentId === 'freiburg:cafe-selin')!
    expect(intent.fact.data).toMatchObject({ turnoPayCents: 400, place: 'Münster', npcId: 'selin' })
    const city = world.cities.freiburg.content
    const pays = LEVELS.flatMap(l => (city.dialog[l].selin_dia?.choices ?? []).flatMap(c => (c.reward?.money !== undefined ? [c.reward.money] : [])))
    expect(pays.length).toBeGreaterThan(0)
    expect(pays).toContain(400)
  })
})

describe('Freiburg · Guia e askNpc sem contradição — novos (3 níveis, pt+de) — #882', () => {
  const casos: [string, string][] = [
    ['Quanto custa o pretzel pequeno do Herr Hoffmann?', 'freiburg:brezel-hoffmann'],
    ['Was kostet die kleine Brezel bei Herr Hoffmann?', 'freiburg:brezel-hoffmann'],
    ['O que tem no café da Selin e quanto custa o turno lá?', 'freiburg:cafe-selin'],
    ['Was gibt es im Café von Selin und was kostet die Hilfe dort?', 'freiburg:cafe-selin'],
    ['Quem é o Herr Vogt e o que ele fez?', 'freiburg:herr-vogt'],
    ['Wer ist Herr Vogt und was hat er gemacht?', 'freiburg:herr-vogt'],
  ]
  it.each(casos)('"%s" → %s', (query, esperado) => {
    for (const level of LEVELS) {
      const g = askGuide(base, 'freiburg', query, level)
      expect(g.matched, `${query}/${level}`).toBe(true)
      expect(g.intentId, `${query}/${level}`).toBe(esperado)
      expect(g.reply).toEqual(base.intents.find(i => i.intentId === esperado)!.fact.text[level])
    }
  })

  it('aliases livres de pt e de resolvem sem depender só da pergunta sugerida', () => {
    for (const level of LEVELS) {
      expect(askGuide(base, 'freiburg', 'banca de pretzel do herr hoffmann', level).intentId).toBe('freiburg:brezel-hoffmann')
      expect(askGuide(base, 'freiburg', 'wo steht herr hoffmann am markt', level).intentId).toBe('freiburg:brezel-hoffmann')
      expect(askGuide(base, 'freiburg', 'turno no cafe da selin', level).intentId).toBe('freiburg:cafe-selin')
      expect(askGuide(base, 'freiburg', 'hilfe im cafe von selin', level).intentId).toBe('freiburg:cafe-selin')
      expect(askGuide(base, 'freiburg', 'forma 1317 do herr vogt', level).intentId).toBe('freiburg:herr-vogt')
      expect(askGuide(base, 'freiburg', 'form mit 1317 von herr vogt', level).intentId).toBe('freiburg:herr-vogt')
    }
  })

  it('sem regressão nas intenções anteriores', () => {
    for (const level of LEVELS) {
      expect(askGuide(base, 'freiburg', 'Quanto custa um pretzel na Bäckerei Hug?', level).intentId).toBe('freiburg:padaria-precos')
      expect(askGuide(base, 'freiburg', 'Quem é o Jonas e qual barco é dele?', level).intentId).toBe('freiburg:jonas-barcos')
      expect(askGuide(base, 'freiburg', 'Onde fica a oficina do Opa?', level).intentId).toBe('freiburg:oficina-opa')
      expect(askGuide(base, 'freiburg', 'Quem é o Joris e o que é a Walz?', level).intentId).toBe('freiburg:joris-walz')
      expect(askGuide(base, 'freiburg', 'Quanto custa o Bergkäse do Herr Meier?', level).intentId).toBe('freiburg:queijo-meier')
    }
  })

  it('quem sabe responde o fato canônico do Guia, em pt e de', () => {
    for (const level of LEVELS) {
      const h = askNpc(base, 'freiburg', 'hoffmann', 'Quanto custa o pretzel pequeno do Herr Hoffmann?', level)
      expect(h).toMatchObject({ matched: true, known: true, intentId: 'freiburg:brezel-hoffmann' })
      expect(h.canonicalFact).toEqual(askGuide(base, 'freiburg', 'Quanto custa o pretzel pequeno do Herr Hoffmann?', level).canonicalFact)
      const s = askNpc(base, 'freiburg', 'selin', 'Was gibt es im Café von Selin und was kostet die Hilfe dort?', level)
      expect(s).toMatchObject({ known: true, intentId: 'freiburg:cafe-selin' })
      const v = askNpc(base, 'freiburg', 'vogt', 'Quem é o Herr Vogt e o que ele fez?', level)
      expect(v).toMatchObject({ known: true, intentId: 'freiburg:herr-vogt' })
      // partilha: hoffmann sabe a corrida, selin a orientação, vogt a oficina
      expect(askNpc(base, 'freiburg', 'hoffmann', 'O que é a corrida de barquinhos do Bächle e quem faz o Freitag?', level).known).toBe(true)
      expect(askNpc(base, 'freiburg', 'selin', 'Como me orientar na Münsterplatz e perto da Fischbrunnen?', level).known).toBe(true)
      expect(askNpc(base, 'freiburg', 'vogt', 'Onde fica a oficina do Opa?', level).known).toBe(true)
    }
  })
})

describe('Freiburg · encaminhamento honesto dos 3 moradores novos — #882', () => {
  it('hoffmann → selin e vogt; selin → hoffmann e vogt; vogt → hoffmann e selin; novos ↔ existentes', () => {
    for (const level of LEVELS) {
      // hoffmann não sabe o café da Selin → encaminha para Selin no Münster
      const a = askNpc(base, 'freiburg', 'hoffmann', 'O que tem no café da Selin e quanto custa o turno lá?', level)
      expect(a).toMatchObject({ matched: true, known: false, intentId: 'freiburg:cafe-selin' })
      expect(a.referral).toMatchObject({ npcId: 'selin', npcName: 'Selin', place: 'Münster' })
      expect(a.canonicalFact).toBeUndefined()
      expect(a.reply.target).toContain(freiburgKb.npcs.hoffmann.dontKnowLine[level].target)
      expect(a.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'freiburg', npcId: 'selin', place: 'Münster' })

      // selin não sabe o pretzel pequeno → encaminha para Herr Hoffmann no Marktstand
      const b = askNpc(base, 'freiburg', 'selin', 'Quanto custa o pretzel pequeno do Herr Hoffmann?', level)
      expect(b).toMatchObject({ known: false, intentId: 'freiburg:brezel-hoffmann' })
      expect(b.referral).toMatchObject({ npcId: 'hoffmann', npcName: 'Herr Hoffmann', place: 'Marktstand' })
      expect(b.diaryEntry).toMatchObject({ kind: 'encaminhamento', npcId: 'hoffmann', place: 'Marktstand' })

      // vogt não sabe o turno pago → encaminha para Selin
      const c = askNpc(base, 'freiburg', 'vogt', 'Was gibt es im Café von Selin und was kostet die Hilfe dort?', level)
      expect(c).toMatchObject({ known: false, intentId: 'freiburg:cafe-selin' })
      expect(c.referral).toMatchObject({ npcId: 'selin', place: 'Münster' })

      // novos ↔ existentes: mia não sabe o pretzel pequeno; hoffmann não sabe a Walz
      const d = askNpc(base, 'freiburg', 'mia', 'Quanto custa o pretzel pequeno do Herr Hoffmann?', level)
      expect(d).toMatchObject({ known: false, intentId: 'freiburg:brezel-hoffmann' })
      expect(d.referral).toMatchObject({ npcId: 'hoffmann', place: 'Marktstand' })
      const e = askNpc(base, 'freiburg', 'hoffmann', 'Quem é o Joris e o que é a Walz?', level)
      expect(e).toMatchObject({ known: false, intentId: 'freiburg:joris-walz' })
      expect(e.referral).toMatchObject({ npcId: 'joris', place: 'Münsterplatz' })
    }
    const diario = addDiaryEntry(emptyDiary(), askNpc(base, 'freiburg', 'hoffmann', 'O que tem no café da Selin e quanto custa o turno lá?', 'A2').diaryEntry!, 1_800_000_000_000)
    expect(diario.entries.some(x => x.kind === 'encaminhamento' && x.place === 'Münster')).toBe(true)
  })
})

describe('Freiburg · não-invenção, recusa de interface e destaques dos novos — #882', () => {
  it('pergunta absurda → matched false, 3 sugestões de Freiburg', () => {
    for (const level of LEVELS) {
      const g = askGuide(base, 'freiburg', 'Quantos dragões moram no castelo de gelo?', level)
      expect(g.matched).toBe(false)
      expect(g.suggestions).toHaveLength(3)
      expect(g.suggestions.every(s => s.intentId.startsWith('freiburg:'))).toBe(true)
    }
  })

  it('pergunta de interface aos 3 novos: outOfUniverse true', () => {
    for (const npcId of ['hoffmann', 'selin', 'vogt']) {
      for (const level of LEVELS) {
        const r = askNpc(base, 'freiburg', npcId, 'Quais são os controles do teclado?', level)
        expect(r).toMatchObject({ matched: true, known: false, outOfUniverse: true })
      }
    }
  })

  it('não-invenção: fato da Selin não inventa preço individual (só o turno de 4,00 €)', () => {
    const intent = freiburgKb.intents.find(i => i.intentId === 'freiburg:cafe-selin')!
    // só o pagamento do turno existe em data (nada de preço de café/chá/bolo)
    expect(Object.keys(intent.fact.data!).sort()).toEqual(['npcId', 'place', 'turnoPayCents'])
    expect(intent.fact.data!.turnoPayCents).toBe(400)
    for (const level of LEVELS) {
      const txt = `${intent.fact.text[level].target} ${intent.fact.text[level].pt}`
      // o único número de dinheiro é 4 (€) do turno; nada de 1,50/2,00 inventados
      expect(txt).toMatch(/4/)
      expect(txt).not.toMatch(/1,50|1\.50|2,00|3,00/)
    }
    // a pergunta genérica sobre café resolve para o turno da Selin (sem inventar outro preço)
    const g = askGuide(base, 'freiburg', 'O que tem no café da Selin?', 'A2')
    expect(g.matched).toBe(true)
    expect(g.intentId).toBe('freiburg:cafe-selin')
  })

  it('os 3 destaques novos resolvem no mapa real (vogt sem npcId)', () => {
    const jogo = newGame(freiburg, freiburgMapa, 'A1', { now: Date.UTC(2026, 11, 9, 10), freeExplore: true, convite: true }, rpg)
    for (const id of ['freiburg:brezel-hoffmann', 'freiburg:cafe-selin', 'freiburg:herr-vogt']) {
      const intent = base.intents.find(i => i.intentId === id)!
      expect(intent.highlight, id).toBeDefined()
      expect(intent.highlight!.kind, id).toBe('mapa')
      expect(resolveHighlightPosition(jogo, intent.highlight!)).not.toBeNull()
    }
    // vogt sem flag segredo:vogt resolve só pelo lugar
    const vogtIntent = base.intents.find(i => i.intentId === 'freiburg:herr-vogt')!
    expect(vogtIntent.highlight).not.toHaveProperty('npcId')
    expect(vogtIntent.highlight!.kind).toBe('mapa')
    expect((vogtIntent.highlight as { place?: unknown }).place).toBe('Weinstube am Bächle')
  })
})
