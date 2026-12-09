// Guia do Cairo · Shari' al-Muizz (#865, cairo-guia-9): Zeinab, Hoda e Omar com perfil canônico
// (6 → 9 de 10 moradores no Guia; `amira` fica para o lote cairo-guia-10).
import { describe, expect, it } from 'vitest'
import { CANONICAL_KNOWLEDGE, askGuide, askNpc } from './conhecimento.ts'
import { LEVELS } from './types.ts'
import { world } from '../content/world.ts'
import { placeExists, worldNpcExists } from './validar-storylets.ts'

const base = CANONICAL_KNOWLEDGE
const intent = (id: string) => base.intents.find(i => i.intentId === id)!
const TODOS = ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek', 'zeinab', 'hoda', 'omar']
const NOVOS = ['zeinab', 'hoda', 'omar']
const ANTIGOS = ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek']

describe('Guia do Cairo: 9 moradores com perfil canônico (6 preservados + Zeinab, Hoda e Omar)', () => {
  it('precisa ter exatamente os 9 (sem amira)', () => {
    const cairo = Object.values(base.npcs).filter(n => n.city === 'cairo')
    expect(cairo.map(n => n.id).sort()).toEqual([...TODOS].sort())
    expect(base.npcs.amira).toBeUndefined()
  })

  it('perfis dos 9 estão completos: profissão, limites, intro/dontKnowLine nos 3 níveis e lugar real no mapa', () => {
    for (const id of TODOS) {
      const npc = base.npcs[id]
      expect(npc.profession?.trim().length, `${id} profession`).toBeGreaterThan(0)
      const limits = Array.isArray(npc.limits) ? npc.limits : npc.limits ? [npc.limits] : []
      expect(limits.length, `${id} limits`).toBeGreaterThan(0)
      expect(placeExists(world, 'cairo', npc.place), `${id} place=${npc.place}`).toBe(true)
      expect(worldNpcExists(world, 'cairo', id), id).toBe(true)
      for (const lv of LEVELS) {
        expect(npc.intro[lv].target.trim().length, `${id}/${lv}/intro.target`).toBeGreaterThan(0)
        expect(npc.intro[lv].pt.trim().length, `${id}/${lv}/intro.pt`).toBeGreaterThan(0)
        expect(npc.dontKnowLine[lv].target.trim().length, `${id}/${lv}/dontKnowLine.target`).toBeGreaterThan(0)
        expect(npc.dontKnowLine[lv].pt.trim().length, `${id}/${lv}/dontKnowLine.pt`).toBeGreaterThan(0)
      }
    }
  })

  it('os 3 novos têm lugar, tons e recorte da cena canônica', () => {
    expect(base.npcs.zeinab.place).toBe('Sabil-Kuttab de Katkhuda')
    expect(base.npcs.hoda.place).toBe("Shari' al-Muizz")
    expect(base.npcs.omar.place).toBe('Suq al-Sagha')
    // Zeinab e Hoda falam no feminino nas linhas da cena (يا حبيبي)
    expect(base.npcs.zeinab.dontKnowLine.A1.target).toContain('آسفة')
    expect(base.npcs.hoda.dontKnowLine.A1.target).toContain('آسفة')
    expect(base.npcs.zeinab.intro.A1.target).toContain('يا حبيبي')
    expect(base.npcs.hoda.intro.A1.target).toContain('يا حبيبي')
    // Omar é o taxista que chama de يا باشا
    expect(base.npcs.omar.intro.A1.target).toContain('يا باشا')
    // Os 6 antigos não perderam nada
    for (const id of ANTIGOS) expect(base.npcs[id].knownIntents.length, id).toBeGreaterThan(0)
  })
})

describe('Guia do Cairo: consultas reais em árabe egípcio, romanização e português', () => {
  it('as 3 intenções novas casam nos 3 idiomas', () => {
    const casos: [string, string][] = [
      // cairo:caminho-zeinab — Sabil-Kuttab, direções imshi ala tol
      ['أروح المحطة إزاي', 'cairo:caminho-zeinab'],
      ['اروح المحطة ازاي يا ست زينب', 'cairo:caminho-zeinab'],
      ['امشي على طول', 'cairo:caminho-zeinab'],
      ['arouh il mahatta ezzay', 'cairo:caminho-zeinab'],
      ['Como vou a pé até a estação?', 'cairo:caminho-zeinab'],
      ['Como chegar a estação?', 'cairo:caminho-zeinab'],
      // cairo:kushari-hoda — vinte libras, picante leve, chá com o ʿAmm Sayyid
      ['الكشري عند هدى بكام', 'cairo:kushari-hoda'],
      ['عايز طبق كشري', 'cairo:kushari-hoda'],
      ['kushari hoda', 'cairo:kushari-hoda'],
      ['Quanto custa o prato de kushari?', 'cairo:kushari-hoda'],
      // cairo:taksi-omar — passagem de 50 libras, Alexandria/Luxor/Assuã, Suq al-Sagha
      ['التذكرة بكام', 'cairo:taksi-omar'],
      ['عايز تاكسي', 'cairo:taksi-omar'],
      ['تذكرة القطر لإسكندرية', 'cairo:taksi-omar'],
      ['el tazkara bekam omar', 'cairo:taksi-omar'],
      ['trem para alexandria', 'cairo:taksi-omar'],
      ['Quanto custa a passagem de trem para Alexandria?', 'cairo:taksi-omar'],
    ]
    for (const [query, expected] of casos) {
      for (const level of LEVELS) {
        const g = askGuide(base, 'cairo', query, level)
        expect(g.matched, `${query}/${level}`).toBe(true)
        expect(g.intentId, `${query}/${level}`).toBe(expected)
      }
    }
  })

  it('regressão: a estação gratuita e instantânea continua com a intenção de viagem', () => {
    const g = askGuide(base, 'cairo', 'محطة مصر القطر', 'A1')
    expect(g.matched).toBe(true)
    expect(g.intentId).toBe('cairo:estacao-viagem')
  })

  it('zero contradição entre Guia e todos os donos nas 3 novas intenções, nos 3 níveis', () => {
    for (const id of ['cairo:caminho-zeinab', 'cairo:kushari-hoda', 'cairo:taksi-omar']) {
      const it = intent(id)
      for (const level of LEVELS) {
        const g = askGuide(base, 'cairo', it.suggestedQuestion.pt, level)
        expect(g.intentId, `${id}/${level}`).toBe(id)
        for (const owner of it.owners) {
          const n = askNpc(base, 'cairo', owner, it.suggestedQuestion.pt, level)
          expect(n.matched && n.known, `${id}/${owner}/${level}`).toBe(true)
          expect(n.factId, `${id}/${owner}/${level}`).toBe(g.factId)
          expect(n.canonicalFact, `${id}/${owner}/${level}`).toEqual(g.canonicalFact)
        }
        // Aliás as respostas em árabe usam os fatos e preços da cena
        const fact = intent(id).fact.text[level]
        expect(fact.target.length, `${id}/${level}`).toBeGreaterThan(5)
        expect(fact.pt.length, `${id}/${level}`).toBeGreaterThan(5)
      }
    }
  })

  it('preços e fatos alinhados às cenas (cairo-sabil.ts, cairo-kushari.ts, cairo-taksi.ts)', () => {
    expect(intent('cairo:kushari-hoda').fact.data).toMatchObject({ kushariLibras: 20, npcId: 'hoda' })
    expect(intent('cairo:taksi-omar').fact.data).toMatchObject({ ticketLibras: 50, npcId: 'omar' })
    for (const level of LEVELS) {
      expect(intent('cairo:kushari-hoda').fact.text[level].target).toContain('عشرين جنيه')
    }
    expect(intent('cairo:taksi-omar').fact.text.A1.target).toContain('خمسين جنيه')
    expect(intent('cairo:taksi-omar').fact.text.A2.target).toContain('خمسين جنيه')
    // Zeinab: andando reto até o fim da rua e sabil de graça (ببلاش)
    expect(intent('cairo:caminho-zeinab').fact.text.A2.target).toContain('امشي على طول')
    expect(intent('cairo:caminho-zeinab').fact.text.A1.target).toContain('ببلاش')
    // Hoda: um pouco picante, chá com o ʿAmm Sayyid em frente
    expect(intent('cairo:kushari-hoda').fact.text.B1.target).toContain('حار')
    expect(intent('cairo:kushari-hoda').fact.text.A2.target).toContain('عم سيد')
    // Omar: rotinas das 6h e trens para Alexandria/Luxor/Assuã
    expect(intent('cairo:taksi-omar').fact.text.B1.target).toContain('الساعة ستة')
    expect(intent('cairo:taksi-omar').fact.text.B1.target).toContain('إسكندرية')
  })
})

describe('Guia do Cairo: encaminhamento honesto entre moradores', () => {
  it('morador novo fora do recorte admite que não sabe, encaminha e gera entrada no diário', () => {
    const casos: [string, string, string][] = [
      ['hoda', 'كريم يصلح تليفونات فين؟', 'karim'], // Hoda → Karim (celular)
      ['omar', 'الكيلو موز بكام', 'nadia'], // Omar → Nadia (frutas)
      ['zeinab', 'كريم يصلح تليفونات فين؟', 'karim'], // Zeinab → Karim (celular)
    ]
    for (const [npcId, query, referralNpc] of casos) {
      const ans = askNpc(base, 'cairo', npcId, query, 'A2')
      expect(ans.matched, npcId).toBe(true)
      expect(ans.known, npcId).toBe(false)
      expect(ans.canonicalFact, npcId).toBeUndefined()
      expect(ans.referral?.npcId, npcId).toBe(referralNpc)
      expect(ans.diaryEntry?.kind, npcId).toBe('encaminhamento')
      expect(ans.reply.target, npcId).toContain(base.npcs[npcId].dontKnowLine.A2.target)
    }
  })

  it('morador antigo fora do recorte novo também encaminha (Karim ↔ Hoda)', () => {
    const ans = askNpc(base, 'cairo', 'karim', 'الكشري عند هدى بكام', 'A2')
    expect(ans.matched).toBe(true)
    expect(ans.known).toBe(false)
    expect(ans.referral?.npcId).toBe('hoda')
    expect(ans.diaryEntry?.kind).toBe('encaminhamento')
  })
})

describe('Guia do Cairo: não-invenção e recusa de interface para Zeinab, Hoda e Omar', () => {
  it('perguntas absurdas não inventam fato (matched: false, 3 sugestões)', () => {
    const absurdas = [
      '',
      ' ',
      'a',
      '?',
      'oi',
      'sim',
      'não',
      'onde',
      'como',
      'quanto',
      'custa',
      'preço',
      'rua',
      'que kilo',
      'quanto custa um dragão?',
      'onde comprar foguete?',
      'بكام التنين',
      'como fazer bolo de cenoura',
      'posso perguntar sobre dragões?',
      'quero escrever uma carta para marte',
    ]
    for (const query of absurdas) {
      const g = askGuide(base, 'cairo', query, 'A1')
      expect(g.matched, `${query} -> ${g.intentId}`).toBe(false)
      expect(g.canonicalFact).toBeUndefined()
      for (const npcId of NOVOS) {
        const n = askNpc(base, 'cairo', npcId, query, 'A1')
        expect(n.matched, `${npcId}/${query}`).toBe(false)
        expect(n.known, `${npcId}/${query}`).toBe(false)
        expect(n.canonicalFact, `${npcId}/${query}`).toBeUndefined()
      }
    }
  })

  it('perguntas de interface são recusadas em personagem pelos 3 novos (sem referral, sem diário)', () => {
    const interfaceQueries = [
      'mapa',
      'como abro o mapa?',
      'missões',
      'vocabulário',
      'níveis A1 A2 B1',
      'microfone',
      'diário',
    ]
    for (const query of interfaceQueries) {
      const g = askGuide(base, 'cairo', query, 'A1')
      expect(g.matched, `Guia/${query}`).toBe(true)
      expect(g.scope, `Guia/${query}`).toBe('interface')
      for (const npcId of NOVOS) {
        const n = askNpc(base, 'cairo', npcId, query, 'A1')
        expect(n.outOfUniverse, `${npcId}/${query}`).toBe(true)
        expect(n.known, `${npcId}/${query}`).toBe(false)
        expect(n.canonicalFact, `${npcId}/${query}`).toBeUndefined()
        expect(n.referral, `${npcId}/${query}`).toBeUndefined()
        expect(n.diaryEntry, `${npcId}/${query}`).toBeUndefined()
        expect(`${n.reply.target} ${n.reply.pt}`, `${npcId}/${query}`).not.toMatch(/botão|bot[aã]o|#|tecla|HUD|menu|painel|interface/i)
      }
    }
  })
})
