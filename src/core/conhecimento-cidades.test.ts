// Base canônica das 5 cidades (#617): consultas reais em escrita nativa, romanização e português,
// consistência de preços/lugares com world.cities e FICHAS, perfis completos e não-invenção.
import { describe, expect, it } from 'vitest'
import { CANONICAL_KNOWLEDGE, askGuide, askNpc } from './conhecimento.ts'
import { LEVELS, type Level } from './types.ts'
import { world } from '../content/world.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { placeExists, worldNpcExists } from './validar-storylets.ts'

const base = CANONICAL_KNOWLEDGE
const fact = (id: string) => base.intents.find(i => i.intentId === id)!.fact.data!
const intent = (id: string) => base.intents.find(i => i.intentId === id)!

/** Custo real de uma cena que entrega o item (o mesmo preço da ficha de conversa livre). */
function sceneCost(cityId: string, item: string): number {
  const city = world.cities[cityId].content
  const costs = LEVELS.flatMap(l => Object.values(city.dialog[l]).flatMap(n =>
    n.choices.filter(c => c.reward?.item === item && c.cost !== undefined).map(c => c.cost!)))
  expect(costs.length, `${cityId}/${item}`).toBeGreaterThan(0)
  return costs[0]
}
function dialogHasLine(cityId: string, needle: string): boolean {
  const city = world.cities[cityId].content
  return LEVELS.some(l => Object.values(city.dialog[l]).some(n =>
    [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])].some(line => line.de.includes(needle))))
}

describe('base canônica das 5 cidades (#617)', () => {
  it('cobre as 5 cidades jogáveis com o idioma real do mundo e moradores com corpo', () => {
    const cityIds = Object.keys(world.cities)
    expect(cityIds.sort()).toEqual(['cairo', 'dublin', 'freiburg', 'kyoto', 'strasbourg', 'xian'])
    for (const id of cityIds) {
      expect(base.cities[id], id).toBeDefined()
      expect(base.cities[id].lang).toBe(world.cities[id].content.lang)
      expect(base.cities[id].interfaceRefusal!.A1.target.length).toBeGreaterThan(0)
      const npcs = Object.values(base.npcs).filter(n => n.city === id)
      expect(npcs.length, id).toBeGreaterThanOrEqual(6)
      for (const npc of npcs) expect(worldNpcExists(world, id, npc.id), `${id}/${npc.id}`).toBe(true)
    }
    // 27+ moradores de conversa livre/canônicos, todos com profissão e limites.
    expect(Object.keys(base.npcs).length).toBeGreaterThanOrEqual(27)
  })

  it('consultas reais em escrita nativa, romanização e português resolvem a intenção certa', () => {
    const casos: [string, string, string][] = [
      // Freiburg (de) e Strasbourg (fr)
      ['freiburg', 'Wo ist die Bäckerei Hug?', 'freiburg:padaria-precos'],
      ['freiburg', 'Quanto custa a Brezel na padaria?', 'freiburg:padaria-precos'],
      ['strasbourg', 'Combien coûte un croissant ?', 'strasbourg:boulangerie-roux'],
      ['strasbourg', 'Onde encontrar o livreiro Henri na Maison Kammerzell?', 'strasbourg:henri-kammerzell'],
      // Kyoto (ja): nativo, romaji e português
      ['kyoto', 'だんごはいくらですか', 'kyoto:chaya-tanaka'],
      ['kyoto', 'dango wa ikura desu ka', 'kyoto:chaya-tanaka'],
      ['kyoto', 'Quanto custa o dango na casa de chá da Tanaka-san?', 'kyoto:chaya-tanaka'],
      ['kyoto', 'はるとさんはどこですか', 'kyoto:oficina-haruto'],
      ['kyoto', 'お寺のそうじはなんじですか', 'kyoto:templo-kosei'],
      // Xi'an (zh): nativo, pinyin e português
      ['xian', '羊肉泡馍多少钱', 'xian:paomo-laoma'],
      ['xian', 'yangrou paomo duoshao qian', 'xian:paomo-laoma'],
      ['xian', 'Quanto custa o paomo de carneiro?', 'xian:paomo-laoma'],
      ['xian', '鼓楼几点打鼓', 'xian:gulou-laozhou'],
      ['xian', '大皮院有药店吗', 'xian:yaodian-hejie'],
      // Cairo (arz): nativo, transliteração cairotina e português
      ['cairo', 'بكام الشاي', 'cairo:ahwa-sayyid'],
      ['cairo', 'bikam il shay', 'cairo:ahwa-sayyid'],
      ['cairo', 'Quanto custa o chá na ahwa do Sayyid?', 'cairo:ahwa-sayyid'],
      ['cairo', 'الكيلو موز بكام', 'cairo:frutas-nadia'],
    ]
    for (const [cityId, query, expected] of casos) {
      for (const level of LEVELS) {
        const g = askGuide(base, cityId, query, level)
        expect(g.matched, `${cityId}/${query}/${level}`).toBe(true)
        expect(g.intentId, `${cityId}/${query}/${level}`).toBe(expected)
      }
    }
  })

  it('preços e lugares de Kyoto, Xi\'an e Cairo batem com world.cities e FICHAS', () => {
    // Kyoto: dango da Tanaka = custo da cena = preço da ficha (200).
    expect(fact('kyoto:chaya-tanaka').dangoCents).toBe(FICHAS.kyoto.tanaka.oferece![0].preco)
    expect(fact('kyoto:chaya-tanaka').dangoCents).toBe(sceneCost('kyoto', 'dango'))
    expect(fact('kyoto:chaya-tanaka').place).toBe('たなかの おちゃや')
    expect(placeExists(world, 'kyoto', 'たなかの おちゃや')).toBe(true)
    // Xi'an: paomo falado 20 yuan (二十块), carteira 300 = custo da cena = preço da ficha.
    expect(fact('xian:paomo-laoma').paomoYuan).toBe(20)
    expect(dialogHasLine('xian', '二十块')).toBe(true)
    expect(fact('xian:paomo-laoma').paomoCents).toBe(FICHAS.xian.laoma.oferece![0].preco)
    expect(fact('xian:paomo-laoma').paomoCents).toBe(sceneCost('xian', 'paomo'))
    expect(fact('xian:yaodian-hejie').remedioYuan).toBe(20)
    // Cairo: chá da ahwa = custo da cena = preço da ficha (150); banana da Nadia a 20 libras.
    expect(fact('cairo:ahwa-sayyid').shaiCents).toBe(FICHAS.cairo.sayyid.oferece![0].preco)
    expect(fact('cairo:ahwa-sayyid').shaiCents).toBe(sceneCost('cairo', 'shai'))
    expect(fact('cairo:frutas-nadia').bananaKiloLibras).toBe(20)
    expect(dialogHasLine('cairo', 'عشرين جنيه')).toBe(true)
    // Viagens: gratuitas e instantâneas nas 5 cidades (#597) e no FAQ de interface (zero contradição com world.rails).
    for (const [cityId, id] of [
      ['freiburg', 'freiburg:hauptbahnhof-trem'],
      ['strasbourg', 'strasbourg:gare-trem-freiburg'],
      ['kyoto', 'kyoto:estacao-viagem'],
      ['xian', 'xian:estacao-viagem'],
      ['cairo', 'cairo:estacao-viagem'],
    ] as const) {
      const other = cityId === 'freiburg' ? 'strasbourg' : 'freiburg'
      const rail = world.rails.find(r => (r.a === cityId && r.b === other) || (r.b === cityId && r.a === other))!
      expect(rail).toMatchObject({ minutes: 0, price: 0 })
      expect(fact(id), id).toMatchObject({ minutes: rail.minutes, priceCents: rail.price })
      for (const level of LEVELS) {
        const txt = intent(id).fact.text[level]
        expect(`${txt.target} ${txt.pt}`, `${id}/${level}`).not.toMatch(/19,90|840|900|360|80 minut/i)
        expect(txt.pt, `${id}/${level}`).toMatch(/gratuit|de graça/i)
        expect(txt.pt, `${id}/${level}`).toMatch(/instantâne|na hora/i)
      }
    }
    for (const level of LEVELS) {
      const txt = intent('interface:viagem').fact.text[level]
      expect(txt.pt, `interface:viagem/${level}`).toMatch(/gratuit/i)
      expect(txt.pt, `interface:viagem/${level}`).not.toMatch(/cobra o bilhete|pague o bilhete|volta assistida/i)
    }
  })

  it('todos os NPCs têm profissão e limites; lugares e encaminhamentos existem no mundo', () => {
    for (const npc of Object.values(base.npcs)) {
      expect(npc.profession?.trim().length ?? 0, npc.id).toBeGreaterThan(0)
      const limits = Array.isArray(npc.limits) ? npc.limits : npc.limits ? [npc.limits] : []
      expect(limits.length, npc.id).toBeGreaterThan(0)
      expect(limits.every(l => l.trim().length > 0), npc.id).toBe(true)
      expect(placeExists(world, npc.city, npc.place), `${npc.city}/${npc.place}`).toBe(true)
    }
    for (const i of base.intents) {
      if (i.scope === 'interface') continue
      expect(i.referral, i.intentId).toBeDefined()
      expect(placeExists(world, i.referral!.city ?? i.city, i.referral!.place), `${i.intentId}/${i.referral!.place}`).toBe(true)
      if (i.referral!.npcId) {
        expect(worldNpcExists(world, i.referral!.city ?? i.city, i.referral!.npcId), i.intentId).toBe(true)
        expect(i.owners).toContain(i.referral!.npcId)
      }
      for (const owner of i.owners) expect(worldNpcExists(world, i.city, owner), `${i.intentId}/${owner}`).toBe(true)
      if (i.highlight?.kind === 'mapa') expect(placeExists(world, i.city, i.highlight.place!), i.intentId).toBe(true)
    }
  })

  it('morador fora do recorte admite que não sabe e encaminha para quem sabe, em cada cidade', () => {
    const casos: [string, string, string, string][] = [
      ['freiburg', 'jonas', 'Quanto custa a Brezel na padaria?', 'hug'],
      ['strasbourg', 'theo', 'Combien coûte un croissant ?', 'roux'],
      ['kyoto', 'kosei', 'だんごはいくらですか', 'tanaka'],
      ['xian', 'hejie', '羊肉泡馍多少钱', 'laoma'],
      ['cairo', 'karim', 'بكام الشاي', 'sayyid'],
    ]
    for (const [cityId, npcId, query, referralNpc] of casos) {
      const ans = askNpc(base, cityId, npcId, query, 'A2')
      expect(ans.matched, `${cityId}/${npcId}`).toBe(true)
      expect(ans.known).toBe(false)
      expect(ans.outOfUniverse).toBeUndefined()
      expect(ans.canonicalFact).toBeUndefined()
      expect(ans.referral?.npcId).toBe(referralNpc)
      expect(ans.diaryEntry?.kind).toBe('encaminhamento')
      expect(ans.reply.target).toContain(base.npcs[npcId].dontKnowLine.A2.target)
    }
  })

  it('perguntas absurdas não inventam fato em nenhum idioma (matched: false, 3 sugestões)', () => {
    const absurdas: [string, string][] = [
      ['freiburg', 'Wo kaufe ich ein Raumschiff?'],
      ['strasbourg', 'Combien coûte un vaisseau spatial ?'],
      ['kyoto', 'うちゅうせんはいくらですか'],
      ['xian', '宇宙飞船多少钱'],
      ['cairo', 'بكام سفينة الفضاء'],
      ['freiburg', 'Qual o preço de uma nave espacial?'],
      ['kyoto', 'Quanto custa uma nave espacial?'],
      ['cairo', 'Quanto custa uma nave espacial?'],
    ]
    for (const [cityId, query] of absurdas) {
      const npcId = Object.values(base.npcs).find(n => n.city === cityId)!.id
      for (const level of LEVELS as readonly Level[]) {
        const g = askGuide(base, cityId, query, level)
        expect(g.matched, `${cityId}/${query}`).toBe(false)
        expect(g.canonicalFact).toBeUndefined()
        expect(g.factId).toBeUndefined()
        expect(g.suggestions).toHaveLength(3)
        const n = askNpc(base, cityId, npcId, query, level)
        expect(n.matched, `${cityId}/${query}`).toBe(false)
        expect(n.known).toBe(false)
        expect(n.canonicalFact).toBeUndefined()
        expect(n.referral).toBeUndefined()
        expect(n.suggestions).toHaveLength(3)
      }
    }
  })

  it('o Guia responde o FAQ de interface em qualquer cidade; o morador recusa sem inventar', () => {
    const interfaceIntents = base.intents.filter(i => i.scope === 'interface')
    expect(interfaceIntents.length).toBeGreaterThanOrEqual(8)
    for (const cityId of Object.keys(world.cities)) {
      const npcId = Object.values(base.npcs).find(n => n.city === cityId)!.id
      for (const i of interfaceIntents) {
        const g = askGuide(base, cityId, i.suggestedQuestion.pt, 'A1')
        expect(g.intentId, `${cityId}/${i.intentId}`).toBe(i.intentId)
        expect(g.highlight).toEqual(i.highlight)
        const n = askNpc(base, cityId, npcId, i.suggestedQuestion.pt, 'A1')
        expect(n.known).toBe(false)
        expect(n.outOfUniverse).toBe(true)
        expect(n.canonicalFact).toBeUndefined()
      }
    }
  })
})
