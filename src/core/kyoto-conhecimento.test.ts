// Guia de Kyoto · rua do templo (#869, lote kyoto-guia-9): os 6 perfis existentes (haruto, tanaka, mei,
// fumiko, kazuo, kosei) mais Sakura, Yūki e Daiki (9 de 18), 3 intenções novas fiéis às cenas
// (licao-02/04/06, kara, aji, matsuri), consultas em japonês/romaji/português nos três níveis,
// encaminhamento honesto, não-invenção e não-regressão das consultas antigas. Sem navegador.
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
const TODOS = ['daiki', 'fumiko', 'haruto', 'kazuo', 'kosei', 'mei', 'sakura', 'tanaka', 'yuki']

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

  it('os 9 perfis (os 6 originais preservados + Sakura, Yūki e Daiki) com profissão, limites, lugar e voz A1/A2/B1', () => {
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
    // os 3 novos têm voz própria e ao menos 2 intenções conhecidas (recorte menor que a cidade)
    for (const id of ['sakura', 'yuki', 'daiki']) {
      expect(kyoto.npcs[id].knownIntents.length, id).toBeGreaterThanOrEqual(2)
      expect(intentIds.has(`kyoto:${id === 'sakura' ? 'cafe-sakura' : id === 'yuki' ? 'familia-yuki' : 'barraca-daiki'}`), id).toBe(true)
    }
    // os falecidos da lição (Sakura/Yūki/Daiki) não têm ficha de conversa livre: não viram ficha aqui
    expect(Object.keys(kyoto.npcs)).toHaveLength(9)
  })

  it('knownIntents ↔ owners nas 10 intenções de Kyoto, com encaminhamento e destaque válidos', () => {
    expect(kyoto.intents.length).toEqual(10)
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

  it('as 3 intenções novas não inventam preço: fato sem campo de preço, fiel às cenas', () => {
    for (const id of ['kyoto:cafe-sakura', 'kyoto:familia-yuki', 'kyoto:barraca-daiki']) {
      const i = intent(id)
      expect(Object.keys(i.fact.data ?? {}).sort()).toEqual(['npcId', 'place'])
      const texto = LEVELS.map(l => `${i.fact.text[l].target} ${i.fact.text[l].pt}`).join(' ')
      expect(texto, id).not.toMatch(/\d+\s*(円|yen|centavo|i\es)/i)
    }
    expect(intent('kyoto:cafe-sakura').owners).toEqual(['sakura'])
    expect(intent('kyoto:familia-yuki').owners).toEqual(['yuki'])
    expect(intent('kyoto:barraca-daiki').owners).toEqual(['daiki'])
    // os 3 novos dominam também uma intenção existente (sem tocar no restante dela)
    expect(intent('kyoto:ajuda-costumes').owners).toContain('sakura')
    expect(intent('kyoto:chaya-tanaka').owners).toContain('yuki')
    expect(intent('kyoto:fumiko-cafe').owners).toContain('daiki')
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
  it('Sakura, Yūki e Daiki respondem o fato canônico no tom deles, sem contradizer o Guia', () => {
    const casos: [string, string, string][] = [
      ['sakura', 'O que a Sakura mostra no café dela?', 'kyoto:cafe-sakura'],
      ['sakura', 'さくらさんのコーヒーはどこですか？', 'kyoto:cafe-sakura'],
      ['yuki', 'Onde o Yuki mora e quantos anos ele tem?', 'kyoto:familia-yuki'],
      ['yuki', 'ユウキさんはどこに住んでいますか？', 'kyoto:familia-yuki'],
      ['daiki', 'Onde fica a barraca do Daiki e o que tem para comer aqui ou levar?', 'kyoto:barraca-daiki'],
      ['daiki', 'だいきさんの店はどこですか？', 'kyoto:barraca-daiki'],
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
  })

  it('pergunta absurda a um morador: matched false, 3 sugestões, sem diário', () => {
    const r = askNpc(base, 'kyoto', 'sakura', 'Quanto custa um dragão?', 'A2')
    expect(r).toMatchObject({ matched: false, known: false })
    expect(r.suggestions).toHaveLength(3)
    expect(r.diaryEntry).toBeUndefined()
  })

  it('pergunta sobre a interface: o morador recusa dentro do universo; o Guia responde a ajuda', () => {
    for (const level of LEVELS) {
      const r = askNpc(base, 'kyoto', 'daiki', 'Quais são os controles do teclado?', level)
      expect(r).toMatchObject({ matched: true, known: false, outOfUniverse: true })
      expect(r.reply.target).toContain(kyoto.cities.kyoto.interfaceRefusal![level].target)
      expect(r.diaryEntry).toBeUndefined()
      expect(r.referral).toBeUndefined()
      expect(askGuide(base, 'kyoto', 'Quais são os controles do teclado?', level).scope).toBe('interface')
    }
  })
})
