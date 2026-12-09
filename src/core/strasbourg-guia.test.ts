// Strasbourg · Place de la Cathédrale: moradores no Guia, de 7 para 10 (#850).
// Adiciona os perfis dos 3 moradores com corpo que faltavam (joris, mathis, marguerite)
// e 3 intenções âncora (telhado-joris, tarte-flambee, cinema-mamcs) ao Guia,
// sem refeitas os 9 perfis já existentes (roux, henri, camille, theo, lucie, bastien, odile, colette, etienne).
// Fatos 100% das cenas (strasbourg-joris.ts, strasbourg-henri.ts, strasbourg-winstub.ts,
// strasbourg-fournee.ts, strasbourg-marguerite.ts); nada inventado, sem preço novo.
// Sem alterar src/core/conhecimento.test.ts nem outros testes compartilhados. Sem navegador.
import { describe, expect, it } from 'vitest'
import { CANONICAL_KNOWLEDGE, askGuide, askNpc, npcProfileFor } from './conhecimento.ts'
import { addDiaryEntry, emptyDiary } from './diario.ts'
import { LEVELS } from './types.ts'
import { world } from '../content/world.ts'
import { placeExists } from './validar-storylets.ts'

const base = CANONICAL_KNOWLEDGE
// Um perfil por (cidade, morador): joris também mora em Freiburg, sempre com o perfil de Strasbourg aqui.
const perfil = (id: string) => npcProfileFor(base, 'strasbourg', id)!

const CORPO = ['roux', 'henri', 'joris', 'mathis', 'lucie', 'bastien', 'odile', 'colette', 'etienne', 'marguerite'] as const
const NOVOS = ['joris', 'mathis', 'marguerite'] as const

const NOVAS_INTENCOES = [
  {
    intentId: 'strasbourg:telhado-joris',
    npcId: 'joris',
    fr: 'Joris est charpentier : que fait-il sur le toit le samedi ?',
    pt: 'Joris é carpinteiro: o que ele faz no telhado no sábado?',
    referralNpc: 'joris',
    referralPlace: 'Cathédrale',
  },
  {
    intentId: 'strasbourg:tarte-flambee',
    npcId: 'mathis',
    fr: 'Qu’est-ce que la tarte flambée de Mathis à la winstub ?',
    pt: 'O que é a tarte flambée do Mathis na winstub?',
    referralNpc: 'mathis',
    referralPlace: 'Place de la Cathédrale',
  },
  {
    intentId: 'strasbourg:cinema-mamcs',
    npcId: 'marguerite',
    fr: 'Marguerite a passé des films : que sait-elle du musée de 1998 ?',
    pt: 'A Marguerite passou filmes: o que ela sabe sobre o museu de 1998?',
    referralNpc: 'marguerite',
    referralPlace: 'Cathédrale',
  },
] as const

describe('Strasbourg · Guia 10/10: os 10 moradores com corpo têm perfil completo', () => {
  it('10 moradores com corpo presentes na base canônica, com profession, limits, intro/dontKnowLine A1/A2/B1 e placeExists', () => {
    expect(base.cities.strasbourg).toBeDefined()
    for (const id of CORPO) {
      const npc = perfil(id)
      expect(npc, id).toBeDefined()
      expect(npc.city, id).toBe('strasbourg')
      expect(npc.profession?.trim().length ?? 0, id).toBeGreaterThan(10)
      const limits = Array.isArray(npc.limits) ? npc.limits : npc.limits ? [npc.limits] : []
      expect(limits.length, id).toBeGreaterThanOrEqual(2)
      expect(limits.every(l => l.trim().length > 0), id).toBe(true)
      expect(npc.knownIntents.length, id).toBeGreaterThan(0)
      for (const level of LEVELS) {
        expect(npc.intro[level].target.trim(), `${id}.${level}`).not.toBe('')
        expect(npc.intro[level].pt.trim(), `${id}.${level}`).not.toBe('')
        expect(npc.dontKnowLine[level].target.trim(), `${id}.${level}`).not.toBe('')
        expect(npc.dontKnowLine[level].pt.trim(), `${id}.${level}`).not.toBe('')
      }
      expect(placeExists(world, 'strasbourg', npc.place), `${id}: ${npc.place}`).toBe(true)
    }
    // os 3 novos têm o lugar canônico do cânone (validado por placeExists)
    expect(perfil('joris').place).toBe('Cathédrale')
    expect(perfil('mathis').place).toBe('Place de la Cathédrale')
    expect(perfil('marguerite').place).toBe('Cathédrale')
    // camille e theo já existiam no JSON e não são moradores com corpo: seguem intactos (não contam no eixo guia)
    expect(perfil('camille').city).toBe('strasbourg')
    expect(perfil('theo').city).toBe('strasbourg')
    // consistência bidirecional owners <-> knownIntents nos 3 novos
    for (const id of NOVOS) {
      const npc = perfil(id)
      for (const intentId of npc.knownIntents) {
        const intent = base.intents.find(i => i.intentId === intentId)
        expect(intent, `${id} → ${intentId}`).toBeDefined()
        expect(intent!.owners, `${id} → ${intentId}`).toContain(id)
      }
    }
  })

  it('tratamento: tu sem vous para joris/marguerite; vous para mathis (fr)', () => {
    for (const id of ['joris', 'marguerite'] as const) {
      const npc = perfil(id)
      const fr = LEVELS.map(l => `${npc.intro[l].target} ${npc.dontKnowLine[l].target}`).join(' ')
      expect(fr, id).not.toMatch(/\bvous\b/i)
      expect(fr, id).toMatch(/\btu\b/)
    }
    const mathis = perfil('mathis')
    const fr = LEVELS.map(l => `${mathis.intro[l].target} ${mathis.dontKnowLine[l].target}`).join(' ')
    expect(fr).toMatch(/\bvous\b/i)
    expect(fr).not.toMatch(/\btu\b/)
  })
})

describe('Strasbourg · novas intenções: askGuide e askNpc concordam nos 3 níveis (zero contradição)', () => {
  it.each(NOVAS_INTENCOES)('$intentId: francês e português nos 3 níveis', ({ intentId, npcId, fr, pt }) => {
    const intent = base.intents.find(i => i.intentId === intentId)!
    expect(intent).toBeDefined()
    expect(intent.city).toBe('strasbourg')
    expect(intent.owners).toContain(npcId)
    expect(perfil(npcId).knownIntents).toContain(intentId)
    expect(intent.aliases.pt.length).toBeGreaterThan(0)
    expect((intent.aliases.fr ?? []).length).toBeGreaterThan(0)
    for (const level of LEVELS) {
      expect(intent.fact.text[level].target.trim().length).toBeGreaterThan(5)
      expect(intent.fact.text[level].pt.trim().length).toBeGreaterThan(5)
    }
    expect(intent.referral?.npcId).toBe(npcId)
    expect(placeExists(world, 'strasbourg', intent.referral!.place)).toBe(true)
    if (intent.highlight?.kind === 'mapa') expect(placeExists(world, 'strasbourg', intent.highlight.place!)).toBe(true)

    for (const level of LEVELS) {
      for (const query of [fr, pt]) {
        const g = askGuide(base, 'strasbourg', query, level)
        expect(g.matched, `${intentId}/${query}/${level}`).toBe(true)
        expect(g.intentId, `${intentId}/${query}/${level}`).toBe(intentId)

        const n = askNpc(base, 'strasbourg', npcId, query, level)
        expect(n.matched, `${intentId}/${query}/${level}`).toBe(true)
        expect(n.known, `${intentId}/${query}/${level}`).toBe(true)
        expect(n.intentId, `${intentId}/${query}/${level}`).toBe(intentId)
        // mesmo fato canônico, zero contradição
        expect(n.factId).toBe(g.factId)
        expect(n.canonicalFact).toEqual(g.canonicalFact)
        expect(n.reply.target).toContain(g.canonicalFact!.target)
        expect(n.reply.pt).toContain(g.canonicalFact!.pt)
      }
    }
  })

  it('fatos canônicos: telhado 300 anos + Colmar; tarte forno a lenha antes do pão; cinema 30 anos + MAMCS 1998', () => {
    const telhado = base.intents.find(i => i.intentId === 'strasbourg:telhado-joris')!.fact.text
    expect(telhado.A1.target).toMatch(/presque trois cents ans/)
    expect(telhado.A1.target).toMatch(/bois/)
    expect(telhado.A2.target).toMatch(/pierre rouge/)
    expect(telhado.B1.target).toMatch(/trois personnes et lui/)
    expect(telhado.B1.target).toMatch(/bois mort/)
    expect(telhado.B1.target).toMatch(/Colmar/)
    expect(telhado.B1.target).toMatch(/deux ans de route/)
    expect(telhado.B1.pt).toMatch(/trezentos anos/)
    expect(telhado.B1.pt).toMatch(/Colmar/)

    const tarte = base.intents.find(i => i.intentId === 'strasbourg:tarte-flambee')!.fact.text
    expect(tarte.A1.target).toMatch(/depuis dix ans/)
    expect(tarte.A2.target).toMatch(/crème/)
    expect(tarte.A2.target).toMatch(/avant le pain/)
    expect(tarte.B1.target).toMatch(/feu de bois/)
    expect(tarte.B1.target).toMatch(/deux ou trois minutes/)
    expect(tarte.B1.target).toMatch(/flammes.*bord/)
    expect(tarte.B1.pt).toMatch(/forno a lenha/)
    expect(tarte.B1.pt).toMatch(/antes do pão/)
    // sem preço inventado da tarte do Mathis
    for (const level of LEVELS) {
      expect(tarte[level].target).not.toMatch(/9 euro|9,00|neuf euro/)
      expect(tarte[level].pt).not.toMatch(/9 euros|nove euros/)
    }

    const cinema = base.intents.find(i => i.intentId === 'strasbourg:cinema-mamcs')!.fact.text
    expect(cinema.A1.target).toMatch(/films comiques/)
    expect(cinema.A2.target).toMatch(/trente ans/)
    expect(cinema.B1.target).toMatch(/derrière la cathédrale/)
    expect(cinema.B1.target).toMatch(/1998/)
    expect(cinema.B1.target).toMatch(/bord de l’Ill/)
    expect(cinema.B1.pt).toMatch(/1998/)
    expect(cinema.B1.pt).toMatch(/beira do Ill/)
    expect(cinema.B1.pt).toMatch(/trinta anos/)
  })
})

describe('Strasbourg · encaminhamento honesto + diário fora do recorte', () => {
  it('preço do croissant encaminha para roux com entrada no diário (joris, mathis, marguerite)', () => {
    for (const id of NOVOS) {
      const ans = askNpc(base, 'strasbourg', id, 'Combien coûte un croissant ?', 'A2')
      expect(ans.matched, id).toBe(true)
      expect(ans.known, id).toBe(false)
      expect(ans.intentId, id).toBe('strasbourg:boulangerie-roux')
      expect(ans.canonicalFact, id).toBeUndefined()
      expect(ans.referral, id).toMatchObject({ npcId: 'roux', npcName: 'Madame Roux', place: 'Boulangerie Roux' })
      expect(ans.reply.target, id).toContain(perfil(id).dontKnowLine.A2.target)
      expect(ans.reply.target, id).toContain('Madame Roux')
      expect(ans.diaryEntry, id).toMatchObject({ kind: 'encaminhamento', city: 'strasbourg', npcId: 'roux', place: 'Boulangerie Roux' })
      const diary = addDiaryEntry(emptyDiary(), ans.diaryEntry!, 1_800_000_000_000)
      expect(diary.entries.some(e => e.kind === 'encaminhamento' && e.place === 'Boulangerie Roux'), id).toBe(true)
    }
    // mesmo em português e em outro nível
    const pt = askNpc(base, 'strasbourg', 'joris', 'Quanto custa o croissant?', 'B1')
    expect(pt.known).toBe(false)
    expect(pt.referral?.npcId).toBe('roux')
    expect(pt.diaryEntry?.kind).toBe('encaminhamento')
  })

  it('livro do Weber encaminha para henri (joris, mathis, marguerite)', () => {
    for (const id of NOVOS) {
      const ans = askNpc(base, 'strasbourg', id, 'Où est le livre commandé depuis Fribourg ?', 'A2')
      expect(ans.matched, id).toBe(true)
      expect(ans.known, id).toBe(false)
      // sem flag pista:weber, só a encomenda-livro-freiburg está ativa (encomenda-confirmada exige a flag)
      expect(ans.intentId).toBe('strasbourg:encomenda-livro-freiburg')
      expect(ans.referral?.npcId, id).toBe('henri')
      expect(ans.diaryEntry?.kind, id).toBe('encaminhamento')
    }
    // via Guia, a pergunta do livro também vai para Henri
    const g = askGuide(base, 'strasbourg', 'Où est le livre commandé depuis Fribourg ?', 'A2')
    expect(g.matched).toBe(true)
    expect(g.referral?.npcId).toBe('henri')
  })
})

describe('Strasbourg · recusa de interface e não-invenção', () => {
  it('pergunta de interface feita ao morador novo recusa dentro do universo, sem fato nem diário', () => {
    for (const id of NOVOS) {
      for (const level of LEVELS) {
        const n = askNpc(base, 'strasbourg', id, 'Como abro o mapa e o minimapa?', level)
        expect(n.matched, `${id}/${level}`).toBe(true)
        expect(n.known, `${id}/${level}`).toBe(false)
        expect(n.outOfUniverse, `${id}/${level}`).toBe(true)
        expect(n.canonicalFact, `${id}/${level}`).toBeUndefined()
        expect(n.referral, `${id}/${level}`).toBeUndefined()
        expect(n.diaryEntry, `${id}/${level}`).toBeUndefined()
        expect(n.reply.target, `${id}/${level}`).toContain(base.cities.strasbourg.interfaceRefusal![level].target)
      }
      // o Guia responde a ajuda de interface em francês e português
      const g = askGuide(base, 'strasbourg', 'Como abro o mapa e o minimapa?', 'A1')
      expect(g.matched).toBe(true)
      expect(g.scope).toBe('interface')
    }
  })

  it('pergunta absurda nunca inventa fato (matched: false, 3 sugestões)', () => {
    for (const id of NOVOS) {
      const g = askGuide(base, 'strasbourg', 'Combien coûte un vaisseau spatial ?', 'A2')
      expect(g.matched).toBe(false)
      expect(g.canonicalFact).toBeUndefined()
      expect(g.factId).toBeUndefined()
      expect(g.suggestions).toHaveLength(3)

      const n = askNpc(base, 'strasbourg', id, 'Combien coûte un vaisseau spatial ?', 'A2')
      expect(n.matched).toBe(false)
      expect(n.known).toBe(false)
      expect(n.canonicalFact).toBeUndefined()
      expect(n.referral).toBeUndefined()
      expect(n.diaryEntry).toBeUndefined()
      expect(n.suggestions).toHaveLength(3)
    }
    const pt = askGuide(base, 'strasbourg', 'Qual o preço de uma nave espacial?', 'A2')
    expect(pt.matched).toBe(false)
    expect(pt.suggestions).toHaveLength(3)
  })
})
