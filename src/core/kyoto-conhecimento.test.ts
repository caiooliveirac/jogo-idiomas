// Guia de Kyoto · rua do templo (#971, lote kyoto-guia-18): os 15 perfis preservados (haruto, tanaka, mei,
// fumiko, kazuo, kosei, sakura, yuki, daiki, ren, aoi, sora, sota, naoko, sato) mais Kenji, Yamada e Mika
// (18 de 18), 3 intenções novas fiéis às cenas (licao-16/17/18, matsuri, aji, shiki, shigoto, genki),
// consultas em japonês/romaji/português nos três níveis, encaminhamento honesto, não-invenção e
// não-regressão das consultas antigas. Sem navegador.
import { describe, expect, it } from 'vitest'
import rawKyoto from '../content/data/conhecimento/kyoto.json' with { type: 'json' }
import {
  CANONICAL_KNOWLEDGE, GUIDE_HIGHLIGHT_KINDS, KNOWLEDGE_TOPICS, askGuide, askNpc, cityLangOf,
  parseKnowledgeBase, type KnowledgeBase,
} from './conhecimento.ts'
import { addDiaryEntry, emptyDiary } from './diario.ts'
import { placeExists, worldNpcExists } from './validar-storylets.ts'
import { LEVELS } from './types.ts'
import { world } from '../content/world.ts'

const kyoto = parseKnowledgeBase(rawKyoto)
/** A base canônica mesclada (inclui Kyoto) — é o que o jogo e `conhecimento.test.ts` veem. */
const base: KnowledgeBase = CANONICAL_KNOWLEDGE
const intent = (id: string) => kyoto.intents.find(i => i.intentId === id)!
const TODOS = ['aoi', 'daiki', 'fumiko', 'haruto', 'kazuo', 'kenji', 'kosei', 'mei', 'mika', 'naoko', 'ren', 'sakura', 'sato', 'sora', 'sota', 'tanaka', 'yamada', 'yuki']

describe('Kyoto · base canônica do Guia (schema)', () => {
  it('cities.kyoto em japonês, com não-entendi, encaminhamento e recusa de interface em A1/A2/B1', () => {
    const c = kyoto.cities.kyoto
    expect(c).toMatchObject({ id: 'kyoto', lang: 'ja' })
    expect(Object.keys(kyoto.cities)).toEqual(['kyoto'])
    for (const l of LEVELS) for (const campo of ['notUnderstood', 'referralTemplate', 'interfaceRefusal'] as const) {
      expect(c[campo]![l].target.trim(), `${campo}.${l}`).not.toBe('')
      expect(c[campo]![l].pt.trim(), `${campo}.${l}`).not.toBe('')
    }
    // Kyoto escreve "{place}の{npc}" (ordem japonesa), Dublin "{npc} ... {place}": os dois valem
    for (const l of LEVELS) expect([c.referralTemplate[l].target, c.referralTemplate[l].pt]).toMatchObject(expect.arrayContaining([expect.stringContaining('{npc}'), expect.stringContaining('{place}')]))
    for (const l of LEVELS) for (const s of [c.referralTemplate[l].target, c.referralTemplate[l].pt]) {
      expect(s, l).toContain('{npc}')
      expect(s, l).toContain('{place}')
    }
    expect(cityLangOf(base, 'kyoto')).toBe('ja')
  })

  it('os 18 perfis (os 15 preservados + Kenji, Yamada e Mika) com profissão, limites, lugar e voz A1/A2/B1', () => {
    expect(Object.keys(kyoto.npcs).sort()).toEqual(TODOS)
    const intentIds = new Set(kyoto.intents.map(i => i.intentId))
    for (const n of Object.values(kyoto.npcs)) {
      expect(n.city, n.id).toBe('kyoto')
      expect(n.profession?.length, n.id).toBeGreaterThan(10)
      expect(Array.isArray(n.limits) && n.limits.length >= 3, n.id).toBe(true)
      expect(n.tone.trim(), n.id).not.toBe('')
      expect(placeExists(world, 'kyoto', n.place), `${n.id}: ${n.place}`).toBe(true)
      expect(worldNpcExists(world, 'kyoto', n.id), n.id).toBe(true)
      expect(n.knownIntents.length, n.id).toBeGreaterThan(0)
      for (const k of n.knownIntents) expect(intentIds.has(k), `${n.id} → ${k}`).toBe(true)
      for (const t of n.knownTopics) expect(KNOWLEDGE_TOPICS, n.id).toContain(t)
      for (const l of LEVELS) {
        expect(n.dontKnowLine[l].target.trim(), `${n.id}.${l}`).not.toBe('')
        expect(n.intro[l].target.trim(), `${n.id}.${l}`).not.toBe('')
      }
    }
    // os perfis adicionados nos lotes 9, 12, 15 e 18 têm voz própria e ao menos 2 intenções conhecidas
    const proprio: Record<string, string> = {
      sakura: 'kyoto:cafe-sakura',
      yuki: 'kyoto:familia-yuki',
      daiki: 'kyoto:barraca-daiki',
      ren: 'kyoto:ferramentas-ren',
      aoi: 'kyoto:hobbies-aoi',
      sora: 'kyoto:festival-sora',
      sota: 'kyoto:trens-sota',
      naoko: 'kyoto:placas-naoko',
      sato: 'kyoto:loja-sato',
      kenji: 'kyoto:konbini-kenji',
      yamada: 'kyoto:templo-yamada',
      mika: 'kyoto:viagens-mika',
    }
    for (const [id, ownIntent] of Object.entries(proprio)) {
      expect(kyoto.npcs[id].knownIntents.length, id).toBeGreaterThanOrEqual(2)
      expect(intentIds.has(ownIntent), id).toBe(true)
    }
    expect(Object.keys(kyoto.npcs)).toHaveLength(18)
  })

  it('knownIntents ↔ owners nas 19 intenções de Kyoto, com encaminhamento e destaque válidos', () => {
    expect(kyoto.intents.length).toEqual(19)
    const ids = new Set<string>()
    for (const i of kyoto.intents) {
      expect(ids.has(i.intentId), i.intentId).toBe(false)
      ids.add(i.intentId)
      expect(i.intentId.startsWith('kyoto:'), i.intentId).toBe(true)
      expect(i.city).toBe('kyoto')
      expect(KNOWLEDGE_TOPICS).toContain(i.topic)
      expect(i.aliases.pt.length, i.intentId).toBeGreaterThanOrEqual(5)
      expect(i.aliases.ja?.length ?? 0, i.intentId).toBeGreaterThanOrEqual(5)
      expect(i.aliases.rom?.length ?? 0, i.intentId).toBeGreaterThanOrEqual(5)
      expect(i.suggestedQuestion.target.trim()).not.toBe('')
      for (const l of LEVELS) {
        expect(i.fact.text[l].target.trim(), `${i.intentId}.${l}`).not.toBe('')
        expect(i.fact.text[l].pt.trim(), `${i.intentId}.${l}`).not.toBe('')
      }
      expect(i.owners.length, i.intentId).toBeGreaterThan(0)
      for (const o of i.owners) {
        expect(kyoto.npcs[o], `${i.intentId} dono ${o}`).toBeDefined()
        expect(kyoto.npcs[o].knownIntents, `${o} → ${i.intentId}`).toContain(i.intentId)
        expect(worldNpcExists(world, 'kyoto', o), `${i.intentId} dono ${o}`).toBe(true)
      }
      for (const n of Object.values(kyoto.npcs)) {
        if (n.knownIntents.includes(i.intentId)) expect(i.owners, `${n.id} → ${i.intentId}`).toContain(n.id)
      }
      expect(i.referral?.npcId && kyoto.npcs[i.referral.npcId], i.intentId).toBeTruthy()
      expect(i.referral!.npcName).toBe(kyoto.npcs[i.referral!.npcId!].name)
      expect(placeExists(world, 'kyoto', i.referral!.place), `${i.intentId}: ${i.referral!.place}`).toBe(true)
      expect(i.owners).toContain(i.referral!.npcId!)
      const h = i.highlight!
      expect(GUIDE_HIGHLIGHT_KINDS, i.intentId).toContain(h.kind)
      if (h.kind === 'mapa') expect(placeExists(world, 'kyoto', h.place!), `${i.intentId}: ${h.place}`).toBe(true)
      if (typeof i.fact.data?.place === 'string') expect(placeExists(world, 'kyoto', i.fact.data.place), i.intentId).toBe(true)
      if (typeof i.fact.data?.npcId === 'string') expect(worldNpcExists(world, 'kyoto', i.fact.data.npcId), i.intentId).toBe(true)
    }
  })

  it('as intenções sem preço nas cenas não inventam preço: fato sem campo de preço, fiel às cenas', () => {
    for (const id of [
      'kyoto:cafe-sakura',
      'kyoto:familia-yuki',
      'kyoto:barraca-daiki',
      'kyoto:ferramentas-ren',
      'kyoto:hobbies-aoi',
      'kyoto:festival-sora',
      'kyoto:trens-sota',
      'kyoto:placas-naoko',
      'kyoto:viagens-mika',
    ]) {
      const i = intent(id)
      expect(Object.keys(i.fact.data ?? {}).sort()).toEqual(['npcId', 'place'])
      const texto = LEVELS.map(l => `${i.fact.text[l].target} ${i.fact.text[l].pt}`).join(' ')
      expect(texto, id).not.toMatch(/\d+\s*(円|yen|centavo|i\es)/i)
    }
    expect(intent('kyoto:cafe-sakura').owners).toEqual(['sakura'])
    expect(intent('kyoto:familia-yuki').owners).toEqual(['yuki'])
    expect(intent('kyoto:barraca-daiki').owners).toEqual(['daiki'])
    expect(intent('kyoto:ferramentas-ren').owners).toEqual(['ren'])
    expect(intent('kyoto:hobbies-aoi').owners).toEqual(['aoi'])
    expect(intent('kyoto:festival-sora').owners).toEqual(['sora'])
    expect(intent('kyoto:trens-sota').owners).toEqual(['sota'])
    expect(intent('kyoto:placas-naoko').owners).toEqual(['naoko'])
    expect(intent('kyoto:loja-sato').owners).toEqual(['sato'])
    expect(intent('kyoto:konbini-kenji').owners).toEqual(['kenji'])
    expect(intent('kyoto:templo-yamada').owners).toEqual(['yamada'])
    expect(intent('kyoto:viagens-mika').owners).toEqual(['mika'])
    // os novos dominam também uma intenção existente compatível (sem tocar no restante dela)
    expect(intent('kyoto:ajuda-costumes').owners).toContain('sakura')
    expect(intent('kyoto:chaya-tanaka').owners).toContain('yuki')
    expect(intent('kyoto:fumiko-cafe').owners).toContain('daiki')
    expect(intent('kyoto:oficina-haruto').owners).toContain('ren')
    expect(intent('kyoto:ajuda-costumes').owners).toContain('aoi')
    expect(intent('kyoto:templo-kosei').owners).toContain('sora')
    expect(intent('kyoto:estacao-viagem').owners).toContain('sota')
    expect(intent('kyoto:ajuda-costumes').owners).toContain('naoko')
    expect(intent('kyoto:oficina-haruto').owners).toContain('sato')
    expect(intent('kyoto:ajuda-costumes').owners).toContain('kenji')
    expect(intent('kyoto:templo-kosei').owners).toContain('yamada')
    expect(intent('kyoto:estacao-viagem').owners).toContain('mika')
  })

  it('o Sato vende o formão por 600 ienes, igual à cena sato_kaimono (nunca outro valor)', () => {
    const i = intent('kyoto:loja-sato')
    expect(Object.keys(i.fact.data ?? {}).sort()).toEqual(['nomiCents', 'npcId', 'place'])
    expect(i.fact.data).toMatchObject({ nomiCents: 600, place: 'rua do templo', npcId: 'sato' })
    for (const l of LEVELS) {
      const texto = `${i.fact.text[l].target} ${i.fact.text[l].pt}`
      expect(texto, l).toMatch(/600\s*(円|ienes)/)
      const semPreco = texto.replace(/600\s*(円|ienes)/g, '')
      expect(semPreco, l).not.toMatch(/\d+\s*(円|ienes)/)
    }
  })

  it('o Kenji vende no konbini: marmita 500, água 100, dango 200/meio 100, total 600 (nunca outro valor)', () => {
    const i = intent('kyoto:konbini-kenji')
    expect(Object.keys(i.fact.data ?? {}).sort()).toEqual(['dangoCents', 'dangoMeioCents', 'mizuCents', 'npcId', 'obentoCents', 'place', 'totalCents'])
    expect(i.fact.data).toMatchObject({ obentoCents: 500, mizuCents: 100, dangoCents: 200, dangoMeioCents: 100, totalCents: 600, place: 'rua do templo', npcId: 'kenji' })
    for (const l of LEVELS) {
      const texto = `${i.fact.text[l].target} ${i.fact.text[l].pt}`
      for (const v of [500, 200, 600]) expect(texto, `${l}/${v}`).toMatch(new RegExp(`${v}\\s*(円|ienes)`))
      expect(texto, `${l}/100`).toMatch(/100\s*(円|ienes)/)
      const semPreco = texto.replace(/(500|200|600|100)\s*(円|ienes)/g, '')
      expect(semPreco, l).not.toMatch(/\d+\s*(円|ienes)/)
    }
  })

  it('a entrada do templo com o Yamada: adulto 100 ienes, criança grátis (nunca outro valor)', () => {
    const i = intent('kyoto:templo-yamada')
    expect(Object.keys(i.fact.data ?? {}).sort()).toEqual(['kodomoCents', 'npcId', 'otonaCents', 'place'])
    expect(i.fact.data).toMatchObject({ otonaCents: 100, kodomoCents: 0, place: 'お寺', npcId: 'yamada' })
    for (const l of LEVELS) {
      const texto = `${i.fact.text[l].target} ${i.fact.text[l].pt}`
      expect(texto, l).toMatch(/100\s*(円|ienes)/)
      expect(texto, l).toMatch(/無料|grátis|gratis/)
      const semPreco = texto.replace(/100\s*(円|ienes)/g, '')
      expect(semPreco, l).not.toMatch(/\d+\s*(円|ienes)/)
    }
  })
})

describe('Kyoto · Guia responde em japonês, romaji e português, nos três níveis', () => {
  const casos: [string, string][] = [
    // Sakura: café em frente ao templo, placa em katakana, cartão de visita
    ['さくらさんのコーヒーはどこですか？', 'kyoto:cafe-sakura'],
    ['O que a Sakura mostra no café dela?', 'kyoto:cafe-sakura'],
    ['コーヒー', 'kyoto:cafe-sakura'],
    ['cafe da sakura', 'kyoto:cafe-sakura'],
    ['placa de cafe', 'kyoto:cafe-sakura'],
    ['katakana', 'kyoto:cafe-sakura'],
    ['cartao de visita da sakura', 'kyoto:cafe-sakura'],
    ['sakura wa doko desu ka', 'kyoto:cafe-sakura'],
    // Yūki: neto da Tanaka, Osaka, foto da família
    ['ユウキさんはどこに住んでいますか？', 'kyoto:familia-yuki'],
    ['Onde o Yuki mora e quantos anos ele tem?', 'kyoto:familia-yuki'],
    ['yuki', 'kyoto:familia-yuki'],
    ['neto da tanaka', 'kyoto:familia-yuki'],
    ['foto da familia', 'kyoto:familia-yuki'],
    ['大阪', 'kyoto:familia-yuki'],
    ['家族の写真はどこですか', 'kyoto:familia-yuki'],
    ['yuki wa doko ni sunde imasu ka', 'kyoto:familia-yuki'],
    // Daiki: barraca no largo, sem udon, comer ali ou levar
    ['だいきさんの店はどこですか？', 'kyoto:barraca-daiki'],
    ['Onde fica a barraca do Daiki e o que tem para comer aqui ou levar?', 'kyoto:barraca-daiki'],
    ['daiki', 'kyoto:barraca-daiki'],
    ['barraca do daiki', 'kyoto:barraca-daiki'],
    ['comer aqui ou levar', 'kyoto:barraca-daiki'],
    ['tem udon', 'kyoto:barraca-daiki'],
    ['うどん', 'kyoto:barraca-daiki'],
    ['店内で', 'kyoto:barraca-daiki'],
    ['持ち帰り', 'kyoto:barraca-daiki'],
    ['daiki no mise', 'kyoto:barraca-daiki'],
    // Ren: loja de ferramentas, duas plainas, lista (3 folhas), devolução às 9h, ventilador
    ['れんさんの道具屋では何をかりますか？', 'kyoto:ferramentas-ren'],
    ['O que se pega emprestado na loja de ferramentas do Ren e quando devolver?', 'kyoto:ferramentas-ren'],
    ['loja de ferramentas', 'kyoto:ferramentas-ren'],
    ['ferramentas do ren', 'kyoto:ferramentas-ren'],
    ['道具屋', 'kyoto:ferramentas-ren'],
    ['リスト', 'kyoto:ferramentas-ren'],
    ['douguya', 'kyoto:ferramentas-ren'],
    ['ren', 'kyoto:ferramentas-ren'],
    // Aoi: banco do templo, leitura (livros sobre Kyoto), música, não gosta de jogos
    ['あおいさんの趣味は何ですか？', 'kyoto:hobbies-aoi'],
    ['Quais são os hobbies da Aoi perto do templo?', 'kyoto:hobbies-aoi'],
    ['hobbies da aoi', 'kyoto:hobbies-aoi'],
    ['livros sobre kyoto', 'kyoto:hobbies-aoi'],
    ['趣味', 'kyoto:hobbies-aoi'],
    ['音楽', 'kyoto:hobbies-aoi'],
    ['shumi', 'kyoto:hobbies-aoi'],
    ['aoi', 'kyoto:hobbies-aoi'],
    // Sora: festival do templo em 8 de maio às 3h, gratuito, aviso na parede
    ['お寺の祭りはいつですか？', 'kyoto:festival-sora'],
    ['Quando é o festival do templo do Sora?', 'kyoto:festival-sora'],
    ['festival do templo', 'kyoto:festival-sora'],
    ['8 de maio', 'kyoto:festival-sora'],
    ['5月8日', 'kyoto:festival-sora'],
    ['祭り', 'kyoto:festival-sora'],
    ['matsuri', 'kyoto:festival-sora'],
    ['gogatsu youka', 'kyoto:festival-sora'],
    // Sota: plataformas na estação, anúncio, baldeação, catraca e saídas leste/oeste
    ['そうたさん、嵐山まで何番線ですか？', 'kyoto:trens-sota'],
    ['そうたさん、何番線ですか？', 'kyoto:trens-sota'],
    ['改札は出口の前ですか', 'kyoto:trens-sota'],
    ['乗り換えはあそこですか', 'kyoto:trens-sota'],
    ['西の出口はどこですか', 'kyoto:trens-sota'],
    ['Qual é a plataforma do trem para Arashiyama, segundo o Sota?', 'kyoto:trens-sota'],
    ['Onde fica a catraca da estacao, segundo o Sota?', 'kyoto:trens-sota'],
    ['Como funciona a baldeacao na estacao?', 'kyoto:trens-sota'],
    ['O que o Sota ensina sobre a saida leste ou oeste?', 'kyoto:trens-sota'],
    ['sota nanbansen', 'kyoto:trens-sota'],
    ['sota norikae', 'kyoto:trens-sota'],
    ['sota kaisatsu deguchi', 'kyoto:trens-sota'],
    // Naoko: banheiro dentro da estação, ATM ao lado, placas de aberto/fechado, cidade animada
    ['なおこさん、営業中はどういう意味ですか？', 'kyoto:placas-naoko'],
    ['なおこさん、トイレは駅の中にありますか？', 'kyoto:placas-naoko'],
    ['なおこさん、ATMは駅の横にありますか？', 'kyoto:placas-naoko'],
    ['なおこさん、準備中は入れますか？', 'kyoto:placas-naoko'],
    ['なおこさん、定休日は休みですか？', 'kyoto:placas-naoko'],
    ['なおこさん、にぎやかな町ですね', 'kyoto:placas-naoko'],
    ['O que significa a placa 営業中, segundo a Naoko?', 'kyoto:placas-naoko'],
    ['Onde fica o banheiro dentro da estacao, segundo a Naoko?', 'kyoto:placas-naoko'],
    ['O que a Naoko diz sobre a placa em preparacao?', 'kyoto:placas-naoko'],
    ['O que significa folga regular da loja, segundo a Naoko?', 'kyoto:placas-naoko'],
    ['naoko toire wa eki no naka ni arimasu', 'kyoto:placas-naoko'],
    ['naoko atm wa eki no yoko ni arimasu', 'kyoto:placas-naoko'],
    ['eigyouchu', 'kyoto:placas-naoko'],
    ['moshi moshi naoko', 'kyoto:placas-naoko'],
    // Sato: loja de ferramentas, andares, formão de 600 ienes, placas 押す/引く
    ['さとうさんの店で、のみはいくらですか？', 'kyoto:loja-sato'],
    ['さとうさん、1階は何ですか？', 'kyoto:loja-sato'],
    ['さとうさん、ドアの「押す」は入口ですか？', 'kyoto:loja-sato'],
    ['さとうさん、のみは600円ですか？', 'kyoto:loja-sato'],
    ['Quanto custa o formão na loja do Sato-san?', 'kyoto:loja-sato'],
    ['Onde fica o formao do Sato?', 'kyoto:loja-sato'],
    ['Em que andar ficam as ferramentas, segundo o Sato?', 'kyoto:loja-sato'],
    ['nomi wa ikura', 'kyoto:loja-sato'],
    ['sato no mise', 'kyoto:loja-sato'],
    ['nomi 600 en', 'kyoto:loja-sato'],
    ['ikkai nikai sangai', 'kyoto:loja-sato'],
    // Kenji: konbini da Ninenzaka, marmita/água/dango com desconto, caixa (sacola, esquentar, hashi)
    ['けんじさんのコンビニで、おべんとうはいくらですか？', 'kyoto:konbini-kenji'],
    ['Quanto custa a marmita no konbini do Kenji?', 'kyoto:konbini-kenji'],
    ['konbini do kenji', 'kyoto:konbini-kenji'],
    ['marmita no konbini do kenji', 'kyoto:konbini-kenji'],
    ['obento no konbini do kenji', 'kyoto:konbini-kenji'],
    ['dango com desconto no konbini do kenji', 'kyoto:konbini-kenji'],
    ['meio preco no konbini do kenji', 'kyoto:konbini-kenji'],
    ['けんじ', 'kyoto:konbini-kenji'],
    ['コンビニ', 'kyoto:konbini-kenji'],
    ['おべんとう', 'kyoto:konbini-kenji'],
    ['わりびき', 'kyoto:konbini-kenji'],
    ['はんがく', 'kyoto:konbini-kenji'],
    ['けんじのコンビニ', 'kyoto:konbini-kenji'],
    ['obento wa ikura', 'kyoto:konbini-kenji'],
    ['waribiki', 'kyoto:konbini-kenji'],
    ['kenji no kombini', 'kyoto:konbini-kenji'],
    // Yamada: zelador do templo, adulto 100 / criança grátis, folga de ontem e foto
    ['やまださんの料金は、大人何円ですか？', 'kyoto:templo-yamada'],
    ['Quanto paga um adulto para entrar no templo, segundo o Yamada-san?', 'kyoto:templo-yamada'],
    ['yamada', 'kyoto:templo-yamada'],
    ['zelador do templo yamada', 'kyoto:templo-yamada'],
    ['entrada do templo com o yamada', 'kyoto:templo-yamada'],
    ['ingresso do templo', 'kyoto:templo-yamada'],
    ['crianca gratis no templo', 'kyoto:templo-yamada'],
    ['やまだ', 'kyoto:templo-yamada'],
    ['料金', 'kyoto:templo-yamada'],
    ['お寺のやまだ', 'kyoto:templo-yamada'],
    ['yamada no ryokin', 'kyoto:templo-yamada'],
    ['otona hyaku en', 'kyoto:templo-yamada'],
    ['kodomo muryo', 'kyoto:templo-yamada'],
    // Mika: viagens,温泉, relato e planos de folga (sem preço)
    ['みかさんの温泉への旅行はいつですか？', 'kyoto:viagens-mika'],
    ['Quando a Mika vai viajar de novo para uma fonte termal?', 'kyoto:viagens-mika'],
    ['mika', 'kyoto:viagens-mika'],
    ['viagens da mika', 'kyoto:viagens-mika'],
    ['fonte termal com a mika', 'kyoto:viagens-mika'],
    ['onsen com a mika', 'kyoto:viagens-mika'],
    ['relato de viagem da mika', 'kyoto:viagens-mika'],
    ['planos de folga da mika', 'kyoto:viagens-mika'],
    ['みか', 'kyoto:viagens-mika'],
    ['温泉', 'kyoto:viagens-mika'],
    ['みかの温泉', 'kyoto:viagens-mika'],
    ['mika no onsen', 'kyoto:viagens-mika'],
    ['mata onsen e ikitai desu', 'kyoto:viagens-mika'],
  ]
  it.each(casos)('"%s" → %s', (query, esperado) => {
    for (const level of LEVELS) {
      const g = askGuide(base, 'kyoto', query, level)
      expect(g.matched, `${query}/${level}`).toBe(true)
      expect(g.intentId, `${query}/${level}`).toBe(esperado)
      expect(g.lang).toBe('ja')
      expect(g.reply).toEqual(intent(esperado).fact.text[level])
      expect(g.diaryEntry, query).toBeDefined()
    }
  })

  it('as consultas antigas de Kyoto não sofreram regressão', () => {
    const antigos: [string, string][] = [
      ['だんごはいくらですか', 'kyoto:chaya-tanaka'],
      ['dango wa ikura desu ka', 'kyoto:chaya-tanaka'],
      ['Quanto custa o dango na casa de chá da Tanaka-san?', 'kyoto:chaya-tanaka'],
      ['ダンゴはいくら？', 'kyoto:chaya-tanaka'],
      ['団子はいくらですか', 'kyoto:chaya-tanaka'],
      ['café da fumiko', 'kyoto:fumiko-cafe'],
      ['はるとさんはどこですか', 'kyoto:oficina-haruto'],
      ['お寺のそうじはなんじですか', 'kyoto:templo-kosei'],
      ['machiya kazuo', 'kyoto:machiya-kazuo'],
      ['かずおさんの まちやは どんな いえですか？', 'kyoto:machiya-kazuo'],
      ['京都駅は どこですか？ Freiburgへ どう いきますか？', 'kyoto:estacao-viagem'],
      ['O que a Fumiko come no café da manhã?', 'kyoto:fumiko-cafe'],
    ]
    for (const [query, esperado] of antigos) for (const level of LEVELS) {
      const g = askGuide(base, 'kyoto', query, level)
      expect(g.matched, `${query}/${level}`).toBe(true)
      expect(g.intentId, `${query}/${level}`).toBe(esperado)
    }
    // cada pergunta sugerida existente casa com a própria intenção (centro já cobre, aqui por nome)
    for (const i of kyoto.intents) {
      expect(askGuide(base, 'kyoto', i.suggestedQuestion.target, 'A2').intentId, i.intentId).toBe(i.intentId)
      expect(askGuide(base, 'kyoto', i.suggestedQuestion.pt, 'A2').intentId, i.intentId).toBe(i.intentId)
    }
  })

  it('não inventa: pergunta absurda → matched false, resposta honesta e 3 sugestões de Kyoto', () => {
    for (const level of LEVELS) {
      for (const q of ['うちゅうせんはいくらですか', 'Quanto custa um dragão?']) {
        const g = askGuide(base, 'kyoto', q, level)
        expect(g.matched, q).toBe(false)
        expect(g.reply).toEqual(kyoto.cities.kyoto.notUnderstood[level])
        expect(g.suggestions).toHaveLength(3)
        expect(g.suggestions.every(s => s.intentId.startsWith('kyoto:'))).toBe(true)
        expect(g.diaryEntry).toBeUndefined()
      }
    }
  })
})

describe('Kyoto · perguntar a um morador (askNpc)', () => {
  it('Sakura, Yūki, Daiki, Ren, Aoi, Sora, Sota, Naoko, Sato, Kenji, Yamada e Mika respondem o fato canônico no tom deles, sem contradizer o Guia', () => {
    const casos: [string, string, string][] = [
      ['sakura', 'O que a Sakura mostra no café dela?', 'kyoto:cafe-sakura'],
      ['sakura', 'さくらさんのコーヒーはどこですか？', 'kyoto:cafe-sakura'],
      ['yuki', 'Onde o Yuki mora e quantos anos ele tem?', 'kyoto:familia-yuki'],
      ['yuki', 'ユウキさんはどこに住んでいますか？', 'kyoto:familia-yuki'],
      ['daiki', 'Onde fica a barraca do Daiki e o que tem para comer aqui ou levar?', 'kyoto:barraca-daiki'],
      ['daiki', 'だいきさんの店はどこですか？', 'kyoto:barraca-daiki'],
      ['ren', 'O que se pega emprestado na loja de ferramentas do Ren e quando devolver?', 'kyoto:ferramentas-ren'],
      ['ren', 'れんさんの道具屋では何をかりますか？', 'kyoto:ferramentas-ren'],
      ['aoi', 'Quais são os hobbies da Aoi perto do templo?', 'kyoto:hobbies-aoi'],
      ['aoi', 'あおいさんの趣味は何ですか？', 'kyoto:hobbies-aoi'],
      ['sora', 'Quando é o festival do templo do Sora?', 'kyoto:festival-sora'],
      ['sora', 'お寺の祭りはいつですか？', 'kyoto:festival-sora'],
      ['sota', 'Qual é a plataforma do trem para Arashiyama, segundo o Sota?', 'kyoto:trens-sota'],
      ['sota', 'そうたさん、嵐山まで何番線ですか？', 'kyoto:trens-sota'],
      ['naoko', 'O que significa a placa 営業中, segundo a Naoko?', 'kyoto:placas-naoko'],
      ['naoko', 'なおこさん、トイレは駅の中にありますか？', 'kyoto:placas-naoko'],
      ['sato', 'Quanto custa o formão na loja do Sato-san?', 'kyoto:loja-sato'],
      ['sato', 'さとうさんの店で、のみはいくらですか？', 'kyoto:loja-sato'],
      ['kenji', 'Quanto custa a marmita no konbini do Kenji?', 'kyoto:konbini-kenji'],
      ['kenji', 'けんじさんのコンビニで、おべんとうはいくらですか？', 'kyoto:konbini-kenji'],
      ['yamada', 'Quanto paga um adulto para entrar no templo, segundo o Yamada-san?', 'kyoto:templo-yamada'],
      ['yamada', 'やまださんの料金は、大人何円ですか？', 'kyoto:templo-yamada'],
      ['mika', 'Quando a Mika vai viajar de novo para uma fonte termal?', 'kyoto:viagens-mika'],
      ['mika', 'みかさんの温泉への旅行はいつですか？', 'kyoto:viagens-mika'],
    ]
    for (const [npcId, query, esperado] of casos) for (const level of LEVELS) {
      const r = askNpc(base, 'kyoto', npcId, query, level)
      expect(r).toMatchObject({ matched: true, known: true, intentId: esperado, npcName: kyoto.npcs[npcId].name })
      expect(r.canonicalFact).toEqual(askGuide(base, 'kyoto', query, level).canonicalFact)
      expect(r.reply.target.startsWith(kyoto.npcs[npcId].intro[level].target)).toBe(true)
    }
  })

  it('quem não sabe admite, encaminha para quem sabe (morador + lugar real) e grava "encaminhamento" no diário', () => {
    for (const level of LEVELS) {
      const r = askNpc(base, 'kyoto', 'sakura', 'だんごはいくらですか', level)
      expect(r).toMatchObject({ matched: true, known: false, intentId: 'kyoto:chaya-tanaka' })
      expect(r.referral).toMatchObject({ npcId: 'tanaka', npcName: 'Tanaka-san', place: 'たなかの おちゃや' })
      expect(r.reply.target.startsWith(kyoto.npcs.sakura.dontKnowLine[level].target)).toBe(true)
      expect(r.reply.target).toContain('Tanaka-san')
      expect(r.reply.target).toContain('たなかの おちゃや')
      expect(r.canonicalFact).toBeUndefined()
      expect(r.referralEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'tanaka', place: 'たなかの おちゃや' })
      expect(r.diaryEntry).toEqual(r.referralEntry)
      const diario = addDiaryEntry(emptyDiary(), r.diaryEntry!, 1_800_000_000_000)
      expect(diario.entries.some(e => e.kind === 'encaminhamento' && e.place === 'たなかの おちゃや')).toBe(true)
    }
    // Yūki não sabe da oficina: encaminha para o Haruto
    const y = askNpc(base, 'kyoto', 'yuki', 'はるとさんの こうぼうは どこですか？', 'A2')
    expect(y).toMatchObject({ known: false, referral: { npcId: 'haruto', place: 'はるとの こうぼう' } })
    // Daiki não sabe da limpeza do templo: encaminha para o Kōsei
    const d = askNpc(base, 'kyoto', 'daiki', 'お寺のそうじはなんじですか', 'B1')
    expect(d).toMatchObject({ known: false, referral: { npcId: 'kosei', place: 'お寺' } })
    // Ren não vende dango nem chá: encaminha para a Tanaka-san e grava encaminhamento
    const rRen = askNpc(base, 'kyoto', 'ren', 'だんごはいくらですか', 'A2')
    expect(rRen).toMatchObject({ matched: true, known: false, intentId: 'kyoto:chaya-tanaka', referral: { npcId: 'tanaka', place: 'たなかの おちゃや' } })
    expect(rRen.reply.target.startsWith(kyoto.npcs.ren.dontKnowLine.A2.target)).toBe(true)
    expect(rRen.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'tanaka', place: 'たなかの おちゃや' })
    // Aoi não cuida da escala de limpeza às 5h: encaminha para o Kōsei
    const rAoi = askNpc(base, 'kyoto', 'aoi', 'お寺のそうじはなんじですか', 'A2')
    expect(rAoi).toMatchObject({ matched: true, known: false, intentId: 'kyoto:templo-kosei', referral: { npcId: 'kosei', place: 'お寺' } })
    expect(rAoi.reply.target.startsWith(kyoto.npcs.aoi.dontKnowLine.A2.target)).toBe(true)
    expect(rAoi.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'kosei', place: 'お寺' })
    // Sora não cuida da oficina do Haruto: encaminha para o Haruto
    const rSora = askNpc(base, 'kyoto', 'sora', 'はるとさんの こうぼうは どこですか？', 'B1')
    expect(rSora).toMatchObject({ matched: true, known: false, intentId: 'kyoto:oficina-haruto', referral: { npcId: 'haruto', place: 'はるとの こうぼう' } })
    expect(rSora.reply.target.startsWith(kyoto.npcs.sora.dontKnowLine.B1.target)).toBe(true)
    expect(rSora.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'haruto', place: 'はるとの こうぼう' })
    // Sota não vende dango: encaminha para a Tanaka-san
    const rSotaDango = askNpc(base, 'kyoto', 'sota', 'だんごはいくらですか', 'A2')
    expect(rSotaDango).toMatchObject({ matched: true, known: false, intentId: 'kyoto:chaya-tanaka', referral: { npcId: 'tanaka', place: 'たなかの おちゃや' } })
    expect(rSotaDango.reply.target.startsWith(kyoto.npcs.sota.dontKnowLine.A2.target)).toBe(true)
    expect(rSotaDango.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'tanaka', place: 'たなかの おちゃや' })
    // Sota não conhece banheiro nem placas: encaminha para a Naoko
    const rSotaPlacas = askNpc(base, 'kyoto', 'sota', 'なおこさん、トイレは駅の中にありますか？', 'B1')
    expect(rSotaPlacas).toMatchObject({ matched: true, known: false, intentId: 'kyoto:placas-naoko', referral: { npcId: 'naoko', place: 'rua do templo' } })
    expect(rSotaPlacas.reply.target.startsWith(kyoto.npcs.sota.dontKnowLine.B1.target)).toBe(true)
    expect(rSotaPlacas.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'naoko', place: 'rua do templo' })
    // Naoko não conhece a oficina: encaminha para o Haruto
    const rNaoko = askNpc(base, 'kyoto', 'naoko', 'はるとさんの こうぼうは どこですか？', 'A2')
    expect(rNaoko).toMatchObject({ matched: true, known: false, intentId: 'kyoto:oficina-haruto', referral: { npcId: 'haruto', place: 'はるとの こうぼう' } })
    expect(rNaoko.reply.target.startsWith(kyoto.npcs.naoko.dontKnowLine.A2.target)).toBe(true)
    expect(rNaoko.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'haruto', place: 'はるとの こうぼう' })
    // Naoko não vende: encaminha para o Sato
    const rNaokoLoja = askNpc(base, 'kyoto', 'naoko', 'さとうさんの店で、のみはいくらですか？', 'A2')
    expect(rNaokoLoja).toMatchObject({ matched: true, known: false, intentId: 'kyoto:loja-sato', referral: { npcId: 'sato', place: 'rua do templo' } })
    expect(rNaokoLoja.reply.target.startsWith(kyoto.npcs.naoko.dontKnowLine.A2.target)).toBe(true)
    expect(rNaokoLoja.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'sato', place: 'rua do templo' })
    // Sato não cuida do festival: encaminha para o Sora
    const rSato = askNpc(base, 'kyoto', 'sato', 'お寺の祭りはいつですか？', 'B1')
    expect(rSato).toMatchObject({ matched: true, known: false, intentId: 'kyoto:festival-sora', referral: { npcId: 'sora', place: 'お寺' } })
    expect(rSato.reply.target.startsWith(kyoto.npcs.sato.dontKnowLine.B1.target)).toBe(true)
    expect(rSato.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'sora', place: 'お寺' })
    // Kenji não cuida da limpeza do templo: encaminha para o Kōsei
    const rKenji = askNpc(base, 'kyoto', 'kenji', 'お寺のそうじはなんじですか', 'A2')
    expect(rKenji).toMatchObject({ matched: true, known: false, intentId: 'kyoto:templo-kosei', referral: { npcId: 'kosei', place: 'お寺' } })
    expect(rKenji.reply.target.startsWith(kyoto.npcs.kenji.dontKnowLine.A2.target)).toBe(true)
    expect(rKenji.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'kosei', place: 'お寺' })
    // Yamada não vende dango: encaminha para a Tanaka-san
    const rYamada = askNpc(base, 'kyoto', 'yamada', 'だんごはいくらですか', 'B1')
    expect(rYamada).toMatchObject({ matched: true, known: false, intentId: 'kyoto:chaya-tanaka', referral: { npcId: 'tanaka', place: 'たなかの おちゃや' } })
    expect(rYamada.reply.target.startsWith(kyoto.npcs.yamada.dontKnowLine.B1.target)).toBe(true)
    expect(rYamada.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'tanaka', place: 'たなかの おちゃや' })
    // Mika não vende formão: encaminha para o Sato
    const rMika = askNpc(base, 'kyoto', 'mika', 'さとうさんの店で、のみはいくらですか？', 'A2')
    expect(rMika).toMatchObject({ matched: true, known: false, intentId: 'kyoto:loja-sato', referral: { npcId: 'sato', place: 'rua do templo' } })
    expect(rMika.reply.target.startsWith(kyoto.npcs.mika.dontKnowLine.A2.target)).toBe(true)
    expect(rMika.diaryEntry).toMatchObject({ kind: 'encaminhamento', city: 'kyoto', npcId: 'sato', place: 'rua do templo' })
    // Yamada sabe da limpeza do templo (dono secundário de kyoto:templo-kosei): responde o fato canônico
    const rYamadaLimpeza = askNpc(base, 'kyoto', 'yamada', 'お寺のそうじはなんじですか', 'A2')
    expect(rYamadaLimpeza).toMatchObject({ matched: true, known: true, intentId: 'kyoto:templo-kosei' })
    // Kenji sabe pedir ajuda repetindo (dono secundário de kyoto:ajuda-costumes)
    const rKenjiAjuda = askNpc(base, 'kyoto', 'kenji', '日本語で どうやって たすけを もとめますか？', 'A2')
    expect(rKenjiAjuda).toMatchObject({ matched: true, known: true, intentId: 'kyoto:ajuda-costumes' })
    // Mika sabe da estação e da viagem (dona secundária de kyoto:estacao-viagem)
    const rMikaEstacao = askNpc(base, 'kyoto', 'mika', '京都駅は どこですか？ Freiburgへ どう いきますか？', 'B1')
    expect(rMikaEstacao).toMatchObject({ matched: true, known: true, intentId: 'kyoto:estacao-viagem' })
  })

  it('pergunta absurda a um morador: matched false, 3 sugestões, sem diário', () => {
    for (const id of ['sakura', 'ren', 'aoi', 'sora', 'sota', 'naoko', 'sato', 'kenji', 'yamada', 'mika']) {
      const r = askNpc(base, 'kyoto', id, 'Quanto custa um dragão?', 'A2')
      expect(r, id).toMatchObject({ matched: false, known: false })
      expect(r.suggestions, id).toHaveLength(3)
      expect(r.diaryEntry, id).toBeUndefined()
    }
  })

  it('pergunta sobre a interface: o morador recusa dentro do universo; o Guia responde a ajuda', () => {
    for (const id of ['daiki', 'ren', 'aoi', 'sora', 'sota', 'naoko', 'sato', 'kenji', 'yamada', 'mika']) {
      for (const level of LEVELS) {
        const r = askNpc(base, 'kyoto', id, 'Quais são os controles do teclado?', level)
        expect(r, `${id}/${level}`).toMatchObject({ matched: true, known: false, outOfUniverse: true })
        expect(r.reply.target, `${id}/${level}`).toContain(kyoto.cities.kyoto.interfaceRefusal![level].target)
        expect(r.diaryEntry, `${id}/${level}`).toBeUndefined()
        expect(r.referral, `${id}/${level}`).toBeUndefined()
        expect(askGuide(base, 'kyoto', 'Quais são os controles do teclado?', level).scope).toBe('interface')
      }
    }
  })
})
