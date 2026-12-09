// Guia do Cairo · Shari' al-Muizz (#884, cairo-guia-10): Amira com perfil canônico
// (9 → 10 de 10 moradores no Guia; os 9 anteriores preservados).
import { describe, expect, it } from 'vitest'
import { CANONICAL_KNOWLEDGE, askGuide, askNpc } from './conhecimento.ts'
import { LEVELS } from './types.ts'
import { world } from '../content/world.ts'
import { placeExists, worldNpcExists } from './validar-storylets.ts'

const base = CANONICAL_KNOWLEDGE
const intent = (id: string) => base.intents.find(i => i.intentId === id)!
const TODOS = ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek', 'zeinab', 'hoda', 'omar', 'amira']
const NOVOS = ['zeinab', 'hoda', 'omar', 'amira']
const ANTIGOS = ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek']
const ANTERIORES9 = ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek', 'zeinab', 'hoda', 'omar']

describe('Guia do Cairo: 10 moradores com perfil canônico (9 preservados + Amira)', () => {
  it('precisa ter exatamente os 10 (com amira)', () => {
    const cairo = Object.values(base.npcs).filter(n => n.city === 'cairo')
    expect(cairo.map(n => n.id).sort()).toEqual([...TODOS].sort())
    expect(base.npcs.amira).toBeDefined()
    for (const id of ANTERIORES9) expect(base.npcs[id], id).toBeDefined()
  })

  it('perfis dos 10 estão completos: profissão, limites, intro/dontKnowLine nos 3 níveis e lugar real no mapa', () => {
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

  it('os novos têm lugar, tons e recorte da cena canônica, e os 9 anteriores estão preservados', () => {
    expect(base.npcs.zeinab.place).toBe('Sabil-Kuttab de Katkhuda')
    expect(base.npcs.hoda.place).toBe("Shari' al-Muizz")
    expect(base.npcs.omar.place).toBe('Suq al-Sagha')
    expect(base.npcs.amira.place).toBe('Largo do Khan')
    expect(placeExists(world, 'cairo', base.npcs.amira.place)).toBe(true)
    // Zeinab, Hoda e Amira falam no feminino nas linhas da cena (يا حبيبي)
    expect(base.npcs.zeinab.dontKnowLine.A1.target).toContain('آسفة')
    expect(base.npcs.hoda.dontKnowLine.A1.target).toContain('آسفة')
    expect(base.npcs.amira.dontKnowLine.A1.target).toContain('آسفة')
    expect(base.npcs.zeinab.intro.A1.target).toContain('يا حبيبي')
    expect(base.npcs.hoda.intro.A1.target).toContain('يا حبيبي')
    expect(base.npcs.amira.intro.A1.target).toContain('يا حبيبي')
    // Omar é o taxista que chama de يا باشا
    expect(base.npcs.omar.intro.A1.target).toContain('يا باشا')
    // Amira: carinhosa hospitaleira da cena (cairo-oda.ts), feminino estrito
    expect(base.npcs.amira.tone).toContain('ya habibi')
    expect(base.npcs.amira.profession).toContain('lanternas de cobre')
    expect(base.npcs.amira.profession).toContain('Largo do Khan')
    expect(base.npcs.amira.knownTopics).toEqual(expect.arrayContaining(['profissao', 'lugar', 'costume']))
    expect(base.npcs.amira.knownIntents).toContain('cairo:lanternas-amira')
    expect(base.npcs.amira.knownIntents).toContain('cairo:ajuda-costumes')
    const limits = Array.isArray(base.npcs.amira.limits) ? base.npcs.amira.limits : [base.npcs.amira.limits!]
    expect(limits.join(' ')).toMatch(/português/i)
    expect(limits.join(' ')).toMatch(/Brasil/i)
    expect(limits.join(' ')).toMatch(/café|cafe/i)
    expect(limits.join(' ')).toMatch(/celular/i)
    expect(base.npcs.amira.intro.B1.target).toContain('أوضة')
    // Os 9 anteriores não perderam nada: perfis, profissão/limites e intenções
    for (const id of ANTERIORES9) {
      expect(base.npcs[id].knownIntents.length, id).toBeGreaterThan(0)
      const l = Array.isArray(base.npcs[id].limits) ? base.npcs[id].limits : [base.npcs[id].limits!]
      expect(l.length, id).toBeGreaterThan(0)
    }
    expect(intent('cairo:ajuda-costumes').owners).toEqual(expect.arrayContaining([...ANTERIORES9, 'amira']))
  })
})

describe('Guia do Cairo: consultas reais em árabe egípcio, romanização e português', () => {
  it('as novas intenções casam nos 3 idiomas (Zeinab, Hoda, Omar e Amira)', () => {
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
      // cairo:lanternas-amira — lanternas de cobre no Largo do Khan (cairo-oda.ts)
      ['الفانوس ده بتاعك؟', 'cairo:lanternas-amira'],
      ['فوانيس نحاس في ساحة الخان', 'cairo:lanternas-amira'],
      ['أميرة بتعمل فوانيس نحاس في ساحة الخان؟', 'cairo:lanternas-amira'],
      ['ساحة الخان', 'cairo:lanternas-amira'],
      ['فوانيس نحاس ملونة', 'cairo:lanternas-amira'],
      ['fanoos amira', 'cairo:lanternas-amira'],
      ['sahet el khan', 'cairo:lanternas-amira'],
      ['el fanoos', 'cairo:lanternas-amira'],
      ['As lanternas da Amira ficam no Largo do Khan?', 'cairo:lanternas-amira'],
      ['A Amira faz lanternas de cobre no Largo do Khan?', 'cairo:lanternas-amira'],
      ['atelie da amira', 'cairo:lanternas-amira'],
      ['sala da amira', 'cairo:lanternas-amira'],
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

  it('zero contradição entre Guia e todos os donos nas novas intenções, nos 3 níveis', () => {
    for (const id of ['cairo:caminho-zeinab', 'cairo:kushari-hoda', 'cairo:taksi-omar', 'cairo:lanternas-amira']) {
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

  it('preços e fatos alinhados às cenas (cairo-sabil.ts, cairo-kushari.ts, cairo-taksi.ts, cairo-oda.ts)', () => {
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
    // Amira (cairo-oda.ts): lanternas de cobre no Largo do Khan, salinha, Largo tranquilo de manhã — sem preço
    expect(intent('cairo:lanternas-amira').fact.data).toMatchObject({ place: 'Largo do Khan', npcId: 'amira' })
    expect(intent('cairo:lanternas-amira').fact.data).not.toHaveProperty('preco')
    expect(intent('cairo:lanternas-amira').fact.data).not.toHaveProperty('priceCents')
    for (const level of LEVELS) {
      expect(intent('cairo:lanternas-amira').fact.text[level].target).toContain('فوانيس')
      expect(intent('cairo:lanternas-amira').fact.text[level].target).toContain('ساحة الخان')
      expect(intent('cairo:lanternas-amira').fact.text[level].pt).toContain('Largo do Khan')
    }
    expect(intent('cairo:lanternas-amira').fact.text.A2.target).toContain('نحاس')
    expect(intent('cairo:lanternas-amira').fact.text.B1.target).toContain('ملونة')
    expect(intent('cairo:lanternas-amira').fact.text.B1.target).toContain('أوضة صغيرة')
    expect(intent('cairo:lanternas-amira').fact.text.B1.target).toContain('الصبح')
    expect(intent('cairo:lanternas-amira').fact.text.B1.target).toContain('بالليل')
    // Nada de preço/fato inventado: sem جنيه/€/cent nas lanternas
    for (const level of LEVELS) {
      expect(intent('cairo:lanternas-amira').fact.text[level].target).not.toContain('جنيه')
      expect(intent('cairo:lanternas-amira').fact.text[level].pt).not.toContain('€')
    }
    // Amira referencia o próprio fato sem roubar ahwa/farmácia/estação/táxi
    expect(intent('cairo:lanternas-amira').referral).toMatchObject({ npcId: 'amira', npcName: 'Amira', place: 'Largo do Khan' })
    expect(intent('cairo:lanternas-amira').highlight).toMatchObject({ kind: 'mapa', place: 'Largo do Khan', label: 'Largo do Khan' })
    expect(intent('cairo:lanternas-amira').owners).toEqual(['amira'])
  })
})

describe('Guia do Cairo: encaminhamento honesto entre moradores', () => {
  it('morador fora do recorte admite que não sabe, encaminha e gera entrada no diário', () => {
    const casos: [string, string, string][] = [
      ['hoda', 'كريم يصلح تليفونات فين؟', 'karim'], // Hoda → Karim (celular)
      ['omar', 'الكيلو موز بكام', 'nadia'], // Omar → Nadia (frutas)
      ['zeinab', 'كريم يصلح تليفونات فين؟', 'karim'], // Zeinab → Karim (celular)
      ['amira', 'بكام الشاي', 'sayyid'], // Amira → Sayyid (café/ahwa, ela não serve café)
      ['amira', 'كريم يصلح تليفونات فين؟', 'karim'], // Amira → Karim (celular)
      ['amira', 'التذكرة بكام', 'omar'], // Amira → Omar (passagem/táxi)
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

  it('encaminhamento bidirecional para a Amira: lanternas/ateliê no Largo do Khan', () => {
    const casos: [string, string][] = [
      ['omar', 'الفانوس ده بتاعك؟'],
      ['omar', 'فوانيس نحاس في ساحة الخان'],
      ['karim', 'lanternas da amira'],
      ['sayyid', 'أميرة بتعمل فوانيس نحاس في ساحة الخان؟'],
    ]
    for (const [npcId, query] of casos) {
      const ans = askNpc(base, 'cairo', npcId, query, 'A1')
      expect(ans.matched, `${npcId}/${query}`).toBe(true)
      expect(ans.intentId, `${npcId}/${query}`).toBe('cairo:lanternas-amira')
      expect(ans.known, `${npcId}/${query}`).toBe(false)
      expect(ans.canonicalFact, `${npcId}/${query}`).toBeUndefined()
      expect(ans.referral?.npcId, `${npcId}/${query}`).toBe('amira')
      expect(ans.diaryEntry?.kind, `${npcId}/${query}`).toBe('encaminhamento')
      expect(ans.reply.target, `${npcId}/${query}`).toContain(base.npcs[npcId].dontKnowLine.A1.target)
    }
  })
})

describe('Guia do Cairo: não-invenção e recusa de interface para os novos (Zeinab, Hoda, Omar e Amira)', () => {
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

  it('perguntas de interface são recusadas em personagem pelos novos (sem referral, sem diário)', () => {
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
