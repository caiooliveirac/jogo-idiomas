import { describe, expect, it } from 'vitest'
import { BASE_CONHECIMENTO as rawBase } from './conhecimento-partes.ts'
import { LEVELS } from './types.ts'
import {
  askGuide,
  askNpc,
  matchIntent,
  normalizeText,
  npcKnowsIntent,
  npcProfileFor,
  parseKnowledgeBase,
  suggestedQuestions,
} from './conhecimento.ts'
import { addDiaryEntry, emptyDiary, travelCluesFromDiary } from './diario.ts'

const base = parseKnowledgeBase(rawBase)

describe('integridade da base canônica (src/content/data/conhecimento/<cidade>.json)', () => {
  it('cobre ao menos 12 intenções em Freiburg, 6 em Strasbourg e todos os NPCs canônicos', () => {
    const freiburgIntents = base.intents.filter(i => i.city === 'freiburg')
    const strasbourgIntents = base.intents.filter(i => i.city === 'strasbourg')
    expect(freiburgIntents.length).toBeGreaterThanOrEqual(12)
    expect(strasbourgIntents.length).toBeGreaterThanOrEqual(6)

    const expectedFreiburgNpcs = ['lena', 'hug', 'jonas', 'passant', 'hanna', 'opa', 'klara', 'lukas', 'weber']
    const expectedStrasbourgNpcs = ['roux', 'henri', 'camille', 'theo']
    for (const id of expectedFreiburgNpcs) {
      expect(base.npcs[id]?.city).toBe('freiburg')
    }
    for (const id of expectedStrasbourgNpcs) {
      expect(base.npcs[id]?.city).toBe('strasbourg')
    }
  })

  it('mantém consistência entre owners, knownIntents, referrals e os 3 níveis CEFR', () => {
    const ids = new Set<string>()
    for (const intent of base.intents) {
      expect(ids.has(intent.intentId)).toBe(false)
      ids.add(intent.intentId)

      if (intent.scope === 'interface') {
        // FAQ global: sem cidade do mundo, sem donos, sem referral; com destaque real.
        expect(intent.city).toBe('global')
        expect(intent.topic).toBe('interface')
        expect(intent.owners).toEqual([])
        expect(intent.referral).toBeUndefined()
        expect(intent.highlight).toBeDefined()
      } else {
        expect(base.cities[intent.city]).toBeDefined()
        expect(intent.owners.length).toBeGreaterThan(0)
        for (const owner of intent.owners) {
          expect(npcProfileFor(base, intent.city, owner)).toBeDefined()
          expect(npcProfileFor(base, intent.city, owner)!.city).toBe(intent.city)
          expect(npcProfileFor(base, intent.city, owner)!.knownIntents).toContain(intent.intentId)
        }
        expect(intent.referral).toBeDefined()
        if (intent.referral!.npcId) {
          expect(npcProfileFor(base, intent.referral!.city ?? intent.city, intent.referral!.npcId)).toBeDefined()
          expect(intent.owners).toContain(intent.referral!.npcId)
        }
      }

      for (const lv of LEVELS) {
        expect(intent.fact.text[lv].target.trim().length).toBeGreaterThan(5)
        expect(intent.fact.text[lv].pt.trim().length).toBeGreaterThan(5)
      }
    }

    for (const npc of Object.values(base.npcs)) {
      expect(npc.profession?.trim().length ?? 0).toBeGreaterThan(0)
      const limits = Array.isArray(npc.limits) ? npc.limits : npc.limits ? [npc.limits] : []
      expect(limits.length).toBeGreaterThan(0)
      for (const intentId of npc.knownIntents) {
        const intent = base.intents.find(i => i.intentId === intentId)
        expect(intent).toBeDefined()
        expect(intent!.owners).toContain(npc.id)
      }
      for (const lv of LEVELS) {
        expect(npc.intro[lv].target.trim().length).toBeGreaterThan(0)
        expect(npc.dontKnowLine[lv].target.trim().length).toBeGreaterThan(0)
      }
    }
  })

  it('toda pergunta sugerida casa deterministicamente com a própria intenção canônica', () => {
    for (const intent of base.intents) {
      const flags = intent.ifFlag && !intent.ifFlag.startsWith('!') ? [intent.ifFlag] : []
      // Intenções de interface valem em qualquer cidade; usa-se Freiburg como cidade anfitriã.
      const city = intent.scope === 'interface' ? 'freiburg' : intent.city
      const byTarget = askGuide(base, city, intent.suggestedQuestion.target, 'A2', flags)
      expect(byTarget.matched).toBe(true)
      expect(byTarget.intentId).toBe(intent.intentId)

      const byPt = askGuide(base, city, intent.suggestedQuestion.pt, 'A2', flags)
      expect(byPt.matched).toBe(true)
      expect(byPt.intentId).toBe(intent.intentId)
    }
  })
})

describe('motor determinístico de conhecimento (src/core/conhecimento.ts)', () => {
  it('(a) Guia e NPC que domina o tema retornam exatamente o mesmo fato canônico (zero contradição)', () => {
    for (const level of LEVELS) {
      const guideHug = askGuide(base, 'freiburg', 'Quanto custa a Brezel na padaria?', level)
      const npcHug = askNpc(base, 'freiburg', 'hug', 'Quanto custa a Brezel na padaria?', level)

      expect(guideHug.matched).toBe(true)
      expect(npcHug.matched).toBe(true)
      expect(npcHug.known).toBe(true)
      expect(npcHug.intentId).toBe('freiburg:padaria-precos')
      expect(npcHug.factId).toBe(guideHug.factId)
      expect(npcHug.canonicalFact).toEqual(guideHug.canonicalFact)
      expect(npcHug.reply.target).toContain(guideHug.canonicalFact!.target)
      expect(npcHug.reply.pt).toContain(guideHug.canonicalFact!.pt)

      const guideRoux = askGuide(base, 'strasbourg', 'Combien coûte un croissant ?', level)
      const npcRoux = askNpc(base, 'strasbourg', 'roux', 'Combien coûte un croissant ?', level)
      expect(npcRoux.known).toBe(true)
      expect(npcRoux.factId).toBe(guideRoux.factId)
      expect(npcRoux.canonicalFact).toEqual(guideRoux.canonicalFact)
      expect(npcRoux.reply.target).toContain(guideRoux.canonicalFact!.target)
    }
  })

  it('(b) NPC fora do recorte admite honestamente que não sabe e encaminha para quem sabe + gera entrada no diário', () => {
    // Jonas não sabe sobre o livro raro do Herr Weber em Strasbourg -> encaminha para Weber.
    const ansFreiburg = askNpc(base, 'freiburg', 'jonas', 'Qual livro o Herr Weber procura em Strasbourg?', 'A2')
    expect(ansFreiburg.matched).toBe(true)
    expect(ansFreiburg.known).toBe(false)
    expect(ansFreiburg.canonicalFact).toBeUndefined()
    expect(ansFreiburg.referral).toMatchObject({
      npcId: 'weber',
      npcName: 'Herr Weber',
      place: 'Buchhandlung Weber',
    })
    expect(ansFreiburg.reply.target).toContain(base.npcs.jonas.dontKnowLine.A2.target)
    expect(ansFreiburg.reply.target).toContain('Herr Weber')
    expect(ansFreiburg.diaryEntry).toMatchObject({
      kind: 'encaminhamento',
      city: 'freiburg',
      npcId: 'weber',
      place: 'Buchhandlung Weber',
    })

    // Théo não sabe o preço do croissant na Boulangerie Roux -> encaminha para Madame Roux.
    const ansStrasbourg = askNpc(base, 'strasbourg', 'theo', 'Quanto custa o croissant?', 'B1')
    expect(ansStrasbourg.matched).toBe(true)
    expect(ansStrasbourg.known).toBe(false)
    expect(ansStrasbourg.referral).toMatchObject({
      npcId: 'roux',
      npcName: 'Madame Roux',
      place: 'Boulangerie Roux',
    })
    expect(ansStrasbourg.reply.target).toContain(base.npcs.theo.dontKnowLine.B1.target)
    expect(ansStrasbourg.diaryEntry?.kind).toBe('encaminhamento')

    // Ao perguntar para Herr Weber (que domina), revela o fato e a pista de viagem para o diário.
    const ansWeber = askNpc(base, 'freiburg', 'weber', 'Qual livro o Herr Weber procura em Strasbourg?', 'A2')
    expect(ansWeber.known).toBe(true)
    expect(ansWeber.clue).toMatchObject({
      id: 'pista:weber-strasbourg',
      kind: 'viagem',
      targetCity: 'strasbourg',
      npcId: 'henri',
    })

    const diary = addDiaryEntry(emptyDiary(), ansWeber.clue!, 100)
    expect(travelCluesFromDiary(diary, 'freiburg')).toHaveLength(1)
  })

  it('(c) pergunta desconhecida nunca inventa fato (matched: false) e devolve 3 sugestões da cidade', () => {
    const unknownQueries = [
      'asdfghjkl zxcvbnm',
      'Qual o preço de uma nave espacial?',
      'Onde tem um aeroporto em Freiburg?',
      'Quem ganhou a copa de 1998?',
    ]
    for (const q of unknownQueries) {
      const g = askGuide(base, 'freiburg', q, 'A2')
      expect(g.matched).toBe(false)
      expect(g.canonicalFact).toBeUndefined()
      expect(g.factId).toBeUndefined()
      expect(g.clue).toBeUndefined()
      expect(g.suggestions).toHaveLength(3)

      const n = askNpc(base, 'freiburg', 'hug', q, 'A2')
      expect(n.matched).toBe(false)
      expect(n.known).toBe(false)
      expect(n.canonicalFact).toBeUndefined()
      expect(n.referral).toBeUndefined()
      expect(n.diaryEntry).toBeUndefined()
      expect(n.suggestions).toHaveLength(3)
    }
  })

  it('(d) normaliza acentos/caixa/pontuação/ß->ss, funciona em pt/de/fr e respeita flags de estado do mundo', () => {
    expect(normalizeText('  Zug nach STRAßBURG?!  ')).toBe('zug nach strassburg')
    expect(normalizeText('L’Ill — Cathédrale!')).toBe('l ill cathedrale')

    // Português, alemão (com ß e umlaut/digrafo) e francês
    expect(askGuide(base, 'freiburg', 'Onde fica o trem para Straßburg?', 'A1').intentId).toBe(
      'freiburg:hauptbahnhof-trem',
    )
    expect(askGuide(base, 'freiburg', 'Wo ist die Baeckerei Hug?', 'A1').intentId).toBe(
      'freiburg:padaria-precos',
    )
    expect(askGuide(base, 'freiburg', 'Où est le Kornhaus ?', 'A2').intentId).toBe('freiburg:kornhaus')
    expect(askGuide(base, 'strasbourg', 'Onde fica o rio l’Ill?', 'A1').intentId).toBe(
      'strasbourg:rio-ill-musica',
    )
    expect(askGuide(base, 'strasbourg', 'Zug nach Freiburg?', 'A2').intentId).toBe(
      'strasbourg:gare-trem-freiburg',
    )
    expect(askGuide(base, 'strasbourg', 'Où trouver Henri près de la Maison Kammerzell ?', 'B1').intentId).toBe(
      'strasbourg:henri-kammerzell',
    )

    // Flags de estado do mundo: sem 'devolvido', 'aufs haus' não dispara a cortesia; com 'devolvido', dispara.
    const withoutFlag = askNpc(base, 'freiburg', 'hug', 'Bekomme ich etwas aufs Haus?', 'A2', [])
    expect(withoutFlag.intentId).not.toBe('freiburg:padaria-cortesia')

    const withFlag = askNpc(base, 'freiburg', 'hug', 'Bekomme ich etwas aufs Haus?', 'A2', ['devolvido'])
    expect(withFlag.matched).toBe(true)
    expect(withFlag.known).toBe(true)
    expect(withFlag.intentId).toBe('freiburg:padaria-cortesia')

    // Flag 'pista:weber' em Strasbourg desbloqueia confirmação do pacote com Henri
    const beforeWeber = askNpc(base, 'strasbourg', 'henri', 'Le paquet du livre pour Herr Weber est-il prêt ?', 'A2', [])
    expect(beforeWeber.intentId).not.toBe('strasbourg:encomenda-confirmada')

    const afterWeber = askNpc(
      base,
      'strasbourg',
      'henri',
      'Le paquet du livre pour Herr Weber est-il prêt ?',
      'A2',
      ['pista:weber'],
    )
    expect(afterWeber.matched).toBe(true)
    expect(afterWeber.known).toBe(true)
    expect(afterWeber.intentId).toBe('strasbourg:encomenda-confirmada')
    expect(afterWeber.clue?.targetCity).toBe('freiburg')
  })

  it('suggestedQuestions prioriza temas que o NPC domina e filtra intenções por flags', () => {
    const hugSuggestionsNoFlags = suggestedQuestions(base, 'freiburg', 'hug', [], 8)
    expect(hugSuggestionsNoFlags.length).toBeGreaterThanOrEqual(4)
    expect(hugSuggestionsNoFlags[0].npcKnown).toBe(true)
    expect(hugSuggestionsNoFlags.some(s => s.intentId === 'freiburg:padaria-cortesia')).toBe(false)

    const hugSuggestionsWithFlag = suggestedQuestions(base, 'freiburg', 'hug', ['devolvido'], 8)
    expect(hugSuggestionsWithFlag.some(s => s.intentId === 'freiburg:padaria-cortesia')).toBe(true)

    const firstUnknownIdx = hugSuggestionsWithFlag.findIndex(s => s.npcKnown === false)
    const lastKnownIdx = hugSuggestionsWithFlag.map(s => s.npcKnown).lastIndexOf(true)
    if (firstUnknownIdx !== -1) {
      expect(lastKnownIdx).toBeLessThan(firstUnknownIdx)
    }

    // Garante que npcKnowsIntent reflete o recorte de cada morador
    const weberIntent = base.intents.find(i => i.intentId === 'freiburg:livraria-weber-strasbourg')!
    expect(npcKnowsIntent(base, 'weber', weberIntent)).toBe(true)
    expect(npcKnowsIntent(base, 'jonas', weberIntent)).toBe(false)
  })

  it('suporta condição ifFlag negada (!flag) e rejeita perguntas fora do escopo em Strasbourg', () => {
    const customBase = parseKnowledgeBase({
      ...base,
      intents: [
        ...base.intents,
        {
          ...base.intents[0],
          intentId: 'freiburg:antes-da-padaria',
          ifFlag: '!padaria',
          suggestedQuestion: { target: 'War ich schon in der Bäckerei?', pt: 'Já visitei a padaria hoje?' },
          aliases: { pt: ['ja visitei a padaria', 'primeira visita padaria'], de: ['erster besuch bäckerei'] },
        },
      ],
    })

    const beforeVisit = askGuide(customBase, 'freiburg', 'Já visitei a padaria hoje?', 'A1', [])
    expect(beforeVisit.intentId).toBe('freiburg:antes-da-padaria')

    const afterVisit = askGuide(customBase, 'freiburg', 'Já visitei a padaria hoje?', 'A1', ['padaria'])
    expect(afterVisit.intentId).not.toBe('freiburg:antes-da-padaria')

    const strasbourgUnknown = askNpc(base, 'strasbourg', 'camille', 'Où acheter un vaisseau spatial ?', 'A2')
    expect(strasbourgUnknown.matched).toBe(false)
    expect(strasbourgUnknown.known).toBe(false)
    expect(strasbourgUnknown.suggestions).toHaveLength(3)
  })

  it('morador viajante com um perfil por cidade (Joris: Freiburg em alemão, Strasbourg em francês)', () => {
    const jorisFreiburg = npcProfileFor(base, 'freiburg', 'joris')!
    const jorisStrasbourg = npcProfileFor(base, 'strasbourg', 'joris')!
    expect(jorisFreiburg.city).toBe('freiburg')
    expect(jorisFreiburg.place).toBe('Münsterplatz')
    expect(jorisStrasbourg.city).toBe('strasbourg')
    expect(jorisStrasbourg.place).toBe('Cathédrale')
    // cada um responde sem sair do seu idioma
    const freiburg = askNpc(base, 'freiburg', 'joris', 'Was machst du als Zimmermann hier?', 'A2')
    expect(freiburg.known).toBe(true)
    expect(freiburg.npcName).toBe('Joris')
    const strasbourg = askNpc(base, 'strasbourg', 'joris', 'Joris est charpentier : que fait-il sur le toit le samedi ?', 'A2')
    expect(strasbourg.matched).toBe(true)
    expect(strasbourg.known).toBe(true)
    expect(strasbourg.reply.target).toContain('bois')
  })

  it('isola o cache entre bases clonadas/customizadas sem vazamento de aliases ou contexto', () => {
    const padariaOrig = base.intents.find(i => i.intentId === 'freiburg:padaria-precos')!
    const exactQuery = padariaOrig.suggestedQuestion.pt

    // Aquece o cache na base canônica (caminho exato e caminho fuzzy) antes de clonar/customizar.
    const origExact = matchIntent(base, 'freiburg', exactQuery)
    expect(origExact?.intent.intentId).toBe('freiburg:padaria-precos')
    expect(origExact?.score).toBe(100)
    const origFuzzy = matchIntent(base, 'freiburg', 'Quanto custa a Brezel na padaria?')
    expect(origFuzzy?.intent.intentId).toBe('freiburg:padaria-precos')

    const cloned = structuredClone(base)
    const padariaClone = cloned.intents.find(i => i.intentId === 'freiburg:padaria-precos')!
    padariaClone.aliases.pt = ['alias exclusivo do clone']
    padariaClone.aliases.de = ['exklusiver klon alias']
    padariaClone.suggestedQuestion = { pt: 'Pergunta exclusiva do clone?', target: 'Exklusive Klonfrage?' }

    // Consulta no clone resolve o novo alias e não herda os aliases antigos da base canônica.
    const clonedNew = matchIntent(cloned, 'freiburg', 'alias exclusivo do clone')
    expect(clonedNew?.intent.intentId).toBe('freiburg:padaria-precos')
    expect(clonedNew?.score).toBe(100)

    const clonedOldExact = matchIntent(cloned, 'freiburg', exactQuery)
    expect(clonedOldExact?.intent.intentId).not.toBe('freiburg:padaria-precos')

    const origNew = matchIntent(base, 'freiburg', 'alias exclusivo do clone')
    expect(origNew).toBeNull()

    // Base canônica continua resolvendo normalmente o alias original.
    const origAgain = matchIntent(base, 'freiburg', exactQuery)
    expect(origAgain?.intent.intentId).toBe('freiburg:padaria-precos')
    expect(origAgain?.score).toBe(100)
  })

  it('preserva desempates determinísticos em score 100 (ifFlag, mundo vs interface e scriptExact)', () => {
    const sampleWorld = base.intents.find(i => i.city === 'freiburg' && i.scope !== 'interface')!
    const sampleIface = base.intents.find(i => i.scope === 'interface')!
    const sampleKyoto = base.intents.find(i => i.city === 'kyoto' && i.scope !== 'interface')!

    const custom = structuredClone(base)
    custom.intents.push(
      {
        ...structuredClone(sampleWorld),
        intentId: 'freiburg:empate-a-base',
        ifFlag: undefined,
        suggestedQuestion: { pt: 'Pergunta empatada especial?', target: 'Spezielle Gleichstandsfrage?' },
        aliases: { pt: ['pergunta empatada especial'] },
      },
      {
        ...structuredClone(sampleWorld),
        intentId: 'freiburg:empate-z-flag',
        ifFlag: 'flag_desempate',
        suggestedQuestion: { pt: 'Pergunta empatada especial?', target: 'Spezielle Gleichstandsfrage?' },
        aliases: { pt: ['pergunta empatada especial'] },
      },
      {
        ...structuredClone(sampleWorld),
        intentId: 'freiburg:empate-mundo-iface',
        ifFlag: undefined,
        suggestedQuestion: { pt: 'Comando ambíguo de teste?', target: 'Testbefehl mehrdeutig?' },
        aliases: { pt: ['comando ambiguo de teste'] },
      },
      {
        ...structuredClone(sampleIface),
        intentId: 'interface:empate-mundo-iface',
        ifFlag: undefined,
        suggestedQuestion: { pt: 'Comando ambíguo de teste?', target: 'Comando ambíguo de teste?' },
        aliases: { pt: ['comando ambiguo de teste'] },
      },
      {
        ...structuredClone(sampleKyoto),
        intentId: 'kyoto:ponte-script-a',
        ifFlag: undefined,
        suggestedQuestion: { pt: 'Ponte secreta de teste?', target: '秘密の橋テスト' },
        aliases: { pt: ['ponte secreta de teste'], ja: ['ひみつのはしてすと'], rom: ['himitsu no hashi tesuto'] },
      },
    )

    // Sem flag: só a intenção base está ativa.
    const semFlag = matchIntent(custom, 'freiburg', 'pergunta empatada especial', [])
    expect(semFlag?.intent.intentId).toBe('freiburg:empate-a-base')
    expect(semFlag?.score).toBe(100)

    // Com flag (Array e Set equivalentes): a intenção com ifFlag vence o empate em score 100.
    const comFlagArr = matchIntent(custom, 'freiburg', 'pergunta empatada especial', ['flag_desempate'])
    const comFlagSet = matchIntent(custom, 'freiburg', 'pergunta empatada especial', new Set(['flag_desempate']))
    expect(comFlagArr?.intent.intentId).toBe('freiburg:empate-z-flag')
    expect(comFlagArr?.score).toBe(100)
    expect(comFlagSet?.intent.intentId).toBe(comFlagArr?.intent.intentId)
    expect(comFlagSet?.score).toBe(comFlagArr?.score)
    expect(comFlagSet?.matchedTokens).toBe(comFlagArr?.matchedTokens)

    // Empate em score 100 entre mundo e interface: mundo vence no escopo 'all'; interface responde no escopo 'interface'.
    const empateAll = matchIntent(custom, 'freiburg', 'comando ambiguo de teste')
    expect(empateAll?.intent.intentId).toBe('freiburg:empate-mundo-iface')
    expect(empateAll?.score).toBe(100)
    const empateIface = matchIntent(custom, 'freiburg', 'comando ambiguo de teste', undefined, { scope: 'interface' })
    expect(empateIface?.intent.intentId).toBe('interface:empate-mundo-iface')
    expect(empateIface?.score).toBe(100)

    // Interface exata (score 100) vence mundo fuzzy (score <= 99).
    const ifaceExact = matchIntent(base, 'freiburg', 'Como abro o mapa?')
    expect(ifaceExact?.intent.scope).toBe('interface')
    expect(ifaceExact?.score).toBe(100)

    // Escrita japonesa via katakana/romaji resolve score 100 via chave de script mesmo fora de exactSet.
    const katakanaMatch = matchIntent(custom, 'kyoto', 'ヒミツノハシテスト')
    expect(katakanaMatch?.intent.intentId).toBe('kyoto:ponte-script-a')
    expect(katakanaMatch?.score).toBe(100)
  })

  it('mantém consistência idêntica entre cache frio e aquecido em consultas exatas, fuzzy, ja/zh/arz e absurdas', () => {
    const fresh = structuredClone(base)
    const casos: [string, string, string[] | undefined][] = [
      ['freiburg', 'Quanto custa a Brezel na padaria?', undefined],
      ['freiburg', 'preço do pretzel na backerei hug', undefined],
      ['freiburg', 'Bekomme ich etwas aufs Haus?', ['devolvido']],
      ['strasbourg', 'croissant preço boulangerie', undefined],
      ['dublin', 'Where can I get tea or Irish stew?', undefined],
      ['kyoto', 'だんごはいくらですか', undefined],
      ['kyoto', 'ダンゴはいくら？', undefined],
      ['kyoto', 'dango wa ikura desu ka', undefined],
      ['kyoto', 'otera souji nanji', undefined],
      ['xian', '羊肉泡馍多少钱', undefined],
      ['xian', 'yángròu pàomó duōshao qián?', undefined],
      ['xian', 'gǔlóu torre do tambor', undefined],
      ['cairo', 'بِكَامِ الشَّايِ؟', undefined],
      ['cairo', 'شاي عم سيد', undefined],
      ['cairo', 'bikam il shay', undefined],
      ['kyoto', 'Como abro o mapa?', undefined],
      ['cairo', 'افتح الخريطة', undefined],
      ['freiburg', 'quanto custa um dragão?', undefined],
      ['kyoto', 'ドラゴンはいくらですか', undefined],
      ['xian', '恐龙多少钱', undefined],
      ['cairo', 'بكام التنين', undefined],
    ]

    const snap = (m: ReturnType<typeof matchIntent>) =>
      m ? { intentId: m.intent.intentId, score: m.score, matchedTokens: m.matchedTokens } : null

    for (const [cityId, query, flags] of casos) {
      const cold = snap(matchIntent(fresh, cityId, query, flags))
      const warm = snap(matchIntent(fresh, cityId, query, flags))
      const withSet = snap(matchIntent(fresh, cityId, query, flags ? new Set(flags) : undefined))
      const canonical = snap(matchIntent(base, cityId, query, flags))

      expect(warm, `warm ${cityId}/${query}`).toEqual(cold)
      expect(withSet, `set ${cityId}/${query}`).toEqual(cold)
      expect(canonical, `canonical ${cityId}/${query}`).toEqual(cold)
    }
  })
})
