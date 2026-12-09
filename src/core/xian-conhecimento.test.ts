// Issue #881: Xi'an · Beiyuanmen, moradores no Guia de 6 para 9 (Liú Shīfu, Ā Qiáng, Fāng Lì),
// com 3 intenções canônicas novas (xian:chuzuche-liushifu, xian:dagu-aqiang, xian:shouji-fangli).
// Fatos e preços iguais às cenas (nada inventado), lugares reais do mapa de Xi'an, consultas em
// chinês, pinyin e português nos três níveis, encaminhamento honesto gravado no diário e
// não-invenção. Sem navegador.
import { describe, expect, it } from 'vitest'
import rawXian from '../content/data/conhecimento/xian.json' with { type: 'json' }
import { xian } from '../content/xian.ts'
import {
  CANONICAL_KNOWLEDGE, GUIDE_HIGHLIGHT_KINDS, KNOWLEDGE_TOPICS, askGuide, askNpc, parseKnowledgeBase,
  type KnowledgeBase,
} from './conhecimento.ts'
import { addDiaryEntry, emptyDiary } from './diario.ts'
import { placeExists } from './validar-storylets.ts'
import { world } from '../content/world.ts'
import { LEVELS } from './types.ts'

const xianBase = parseKnowledgeBase(rawXian)
/** A base comum + Xi'an (sem duplicar se Xi'an já estiver mesclada na base canônica). */
const base: KnowledgeBase = parseKnowledgeBase({
  ...CANONICAL_KNOWLEDGE,
  cities: { ...CANONICAL_KNOWLEDGE.cities, ...xianBase.cities },
  npcs: { ...CANONICAL_KNOWLEDGE.npcs, ...xianBase.npcs },
  intents: [...CANONICAL_KNOWLEDGE.intents.filter(i => i.city !== 'xian'), ...xianBase.intents],
})
const fact = (id: string) => xianBase.intents.find(i => i.intentId === id)!.fact.data!
const dialogHasLine = (needle: string): boolean =>
  LEVELS.some(l => Object.values(xian.dialog[l]).some(n =>
    [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])].some(line => line.de.includes(needle))))

const NOVOS = ['liushifu', 'aqiang', 'fangli', 'sujing'] as const
const INTENCOES_NOVAS = ['xian:chuzuche-liushifu', 'xian:dagu-aqiang', 'xian:shouji-fangli', 'xian:kuaidi-sujing'] as const

describe("Xi'an · Guia de 6 para 10 moradores (#881, #898)", () => {
  it('cobre todos os 10 moradores com corpo de Xi\'an com profissão, limites, lugar real e voz nos 3 níveis', () => {
    const ids = Object.keys(xianBase.npcs).sort()
    expect(ids).toEqual(['aqiang', 'fangli', 'hejie', 'laobai', 'laoma', 'laozhou', 'liushifu', 'sujing', 'xiaoyun', 'yangayi'])
    const intentIds = new Set(xianBase.intents.map(i => i.intentId))
    for (const id of NOVOS) {
      const n = xianBase.npcs[id]
      expect(n.city, id).toBe('xian')
      expect(n.profession?.length, id).toBeGreaterThan(10)
      expect(Array.isArray(n.limits) && n.limits.length >= 2, id).toBe(true)
      expect(n.tone.trim(), id).not.toBe('')
      expect(placeExists(world, 'xian', n.place), `${id}: ${n.place}`).toBe(true)
      expect(n.knownIntents.length, id).toBeGreaterThan(0)
      for (const k of n.knownIntents) expect(intentIds.has(k), `${id} → ${k}`).toBe(true)
      for (const t of n.knownTopics) expect(KNOWLEDGE_TOPICS, id).toContain(t)
      for (const l of LEVELS) {
        expect(n.dontKnowLine[l].target.trim(), `${id}.${l}`).not.toBe('')
        expect(n.intro[l].target.trim(), `${id}.${l}`).not.toBe('')
      }
    }
    // todos os 10 moradores seguem com o mesmo nome nas duas fontes
    for (const id of ids) {
      expect(xianBase.npcs[id]?.name, id).toBe(xian.speakers[id])
    }
  })

  it('4 intenções novas com aliases em pt + zh + rom, fato A1/A2/B1, encaminhamento a morador e lugar real', () => {
    expect(xianBase.intents.length).toBe(11)
    for (const id of INTENCOES_NOVAS) {
      const i = xianBase.intents.find(x => x.intentId === id)!
      expect(i.city, id).toBe('xian')
      expect(KNOWLEDGE_TOPICS, id).toContain(i.topic)
      expect(i.aliases.pt.length, id).toBeGreaterThanOrEqual(5)
      expect(i.aliases.zh?.length ?? 0, id).toBeGreaterThanOrEqual(5)
      expect(i.aliases.rom?.length ?? 0, id).toBeGreaterThanOrEqual(5)
      expect(i.suggestedQuestion.target.trim(), id).not.toBe('')
      for (const l of LEVELS) {
        expect(i.fact.text[l].target.trim(), `${id}.${l}`).not.toBe('')
        expect(i.fact.text[l].pt.trim(), `${id}.${l}`).not.toBe('')
      }
      expect(i.owners.length, id).toBeGreaterThan(0)
      for (const o of i.owners) expect(xianBase.npcs[o], `${id} dono ${o}`).toBeDefined()
      expect(i.referral?.npcId && xianBase.npcs[i.referral.npcId], id).toBeTruthy()
      expect(i.referral!.npcName, id).toBe(xianBase.npcs[i.referral!.npcId!].name)
      expect(placeExists(world, 'xian', i.referral!.place), `${id}: ${i.referral!.place}`).toBe(true)
      const h = i.highlight!
      expect(GUIDE_HIGHLIGHT_KINDS, id).toContain(h.kind)
      if (h.kind === 'mapa') expect(placeExists(world, 'xian', h.place!), `${id}: ${h.place}`).toBe(true)
    }
  })

  it('fatos das cenas (linha 4 e 20 min, tambor às 18h, 029 e dez anos), sem preço inventado', () => {
    expect(fact('xian:chuzuche-liushifu')).toMatchObject({ place: '站前街', linhaMetro: 4, minutes: 20 })
    expect(dialogHasLine('二十分钟')).toBe(true)
    expect(fact('xian:dagu-aqiang')).toMatchObject({ place: '鼓楼东广场', tamborHora: 18 })
    expect(dialogHasLine('六点')).toBe(true)
    expect(fact('xian:shouji-fangli')).toMatchObject({ place: '北广济街', quhao: '029', anosDeOficio: 10 })
    expect(dialogHasLine('零二九')).toBe(true)
    expect(dialogHasLine('十年')).toBe(true)
    expect(fact('xian:kuaidi-sujing')).toMatchObject({ place: '莲湖路', npcId: 'sujing', origemBairro: '北院', tempoEnvioBrasil: '一个月' })
    expect(dialogHasLine('送快递')).toBe(true)
    expect(dialogHasLine('请他给我打电话')).toBe(true)
    expect(dialogHasLine('你住在哪儿')).toBe(true)
    expect(dialogHasLine('我住在鼓楼附近')).toBe(true)
    expect(dialogHasLine('从巴西寄过来的，路上走了一个月')).toBe(true)
    expect(dialogHasLine('以前陕西最大的官住在这里，人们叫它北院')).toBe(true)
    // as cenas de conserto e entrega não dão preço: nenhum campo de preço nas 4 intenções novas
    for (const id of INTENCOES_NOVAS) {
      expect(Object.keys(fact(id)).filter(k => /yuan|cents|preco/i.test(k)), id).toEqual([])
    }
  })
})

describe("Xi'an · Guia responde em chinês, pinyin e português, nos três níveis", () => {
  const casos: [string, string][] = [
    ['师傅，去大雁塔怎么走？', 'xian:chuzuche-liushifu'],
    ['shifu qu dayanta zenme zou', 'xian:chuzuche-liushifu'],
    ['Como vou de táxi ou de metrô da estação para o Grande Pagode do Ganso Selvagem 大雁塔?', 'xian:chuzuche-liushifu'],
    ['西安鼓乐周末几点？阿强在哪儿？', 'xian:dagu-aqiang'],
    ['xian gule zhounian jidian a qiang', 'xian:dagu-aqiang'],
    ["A que horas toca a música de tambores de Xi'an no fim de semana e onde fica o Ā Qiáng?", 'xian:dagu-aqiang'],
    ['手机坏了，在哪儿修？方丽的店在哪儿？', 'xian:shouji-fangli'],
    ['shouji huai le zai nali xiu', 'xian:shouji-fangli'],
    ['Onde fica a banca da Fāng Lì para consertar o celular quebrado?', 'xian:shouji-fangli'],
    ['苏静在哪儿送快递？这里为什么叫北院门？', 'xian:kuaidi-sujing'],
    ['su jing lianhulu song kuaidi beiyuanmen', 'xian:kuaidi-sujing'],
    ['Onde fica a Sū Jìng entregadora de encomendas kuaidi e por que a rua se chama Beiyuanmen?', 'xian:kuaidi-sujing'],
    // fronteiras que não podem ser roubadas pelas intenções novas
    ['鼓楼几点打鼓', 'xian:gulou-laozhou'],
    ['羊肉泡馍多少钱', 'xian:paomo-laoma'],
    ['pagar celular qr code saoma', 'xian:saoma-pagamento'],
    ['皮影戏', 'xian:piying-yangayi'],
    ['西安站在哪儿？怎么去Freiburg？', 'xian:estacao-viagem'],
  ]
  it.each(casos)('"%s" → %s', (query, esperado) => {
    for (const level of LEVELS) {
      const g = askGuide(base, 'xian', query, level)
      expect(g.matched, `${query}/${level}`).toBe(true)
      expect(g.intentId, `${query}/${level}`).toBe(esperado)
      expect(g.reply).toEqual(base.intents.find(i => i.intentId === esperado)!.fact.text[level])
    }
  })

  it('quem sabe responde o fato canônico no tom dele; quem não sabe encaminha para o novo morador + diário', () => {
    for (const level of LEVELS) {
      const r = askNpc(base, 'xian', 'liushifu', '师傅，去大雁塔怎么走？', level)
      expect(r).toMatchObject({ matched: true, known: true, intentId: 'xian:chuzuche-liushifu', npcName: 'Liú Shīfu' })
      expect(r.canonicalFact).toEqual(askGuide(base, 'xian', '师傅，去大雁塔怎么走？', level).canonicalFact)

      // morador antigo fora do recorte: admite + encaminha para o Liú Shīfu (morador + lugar real)
      const h = askNpc(base, 'xian', 'hejie', '师傅，去大雁塔怎么走？', level)
      expect(h).toMatchObject({ matched: true, known: false, intentId: 'xian:chuzuche-liushifu' })
      expect(h.referral).toMatchObject({ npcId: 'liushifu', npcName: 'Liú Shīfu', place: '站前街' })
      expect(h.canonicalFact).toBeUndefined()
      expect(h.diaryEntry?.kind).toBe('encaminhamento')
      const diario = addDiaryEntry(emptyDiary(), h.diaryEntry!, 1_800_000_000_000)
      expect(diario.entries.some(e => e.kind === 'encaminhamento' && e.place === '站前街')).toBe(true)
    }
    // Ā Qiáng não sabe de celular: encaminha para a Fāng Lì; Fāng Lì não sabe de tambor: encaminha para o Ā Qiáng
    const a = askNpc(base, 'xian', 'aqiang', '手机坏了，在哪儿修？', 'A2')
    expect(a).toMatchObject({ known: false, referral: { npcId: 'fangli', place: '北广济街' } })
    const f = askNpc(base, 'xian', 'fangli', '西安鼓乐周末几点？', 'B1')
    expect(f).toMatchObject({ known: false, referral: { npcId: 'aqiang', place: '鼓楼东广场' } })

    // Sū Jìng responde sobre encomendas no tom dela e encaminha fora do recorte; quem não entrega encaminha para ela + diário
    for (const level of LEVELS) {
      const s = askNpc(base, 'xian', 'sujing', '苏静在哪儿送快递？', level)
      expect(s).toMatchObject({ matched: true, known: true, intentId: 'xian:kuaidi-sujing', npcName: 'Sū Jìng' })
      expect(s.canonicalFact).toEqual(askGuide(base, 'xian', '苏静在哪儿送快递？', level).canonicalFact)

      const enc = askNpc(base, 'xian', 'laozhou', '谁送快递？莲湖路的苏静在哪儿？', level)
      expect(enc).toMatchObject({ matched: true, known: false, intentId: 'xian:kuaidi-sujing' })
      expect(enc.referral).toMatchObject({ npcId: 'sujing', npcName: 'Sū Jìng', place: '莲湖路' })
      expect(enc.canonicalFact).toBeUndefined()
      expect(enc.diaryEntry?.kind).toBe('encaminhamento')
      const diario = addDiaryEntry(emptyDiary(), enc.diaryEntry!, 1_800_000_000_000)
      expect(diario.entries.some(e => e.kind === 'encaminhamento' && e.place === '莲湖路')).toBe(true)

      const fora = askNpc(base, 'xian', 'sujing', '手机坏了，在哪儿修？', level)
      expect(fora).toMatchObject({ matched: true, known: false, intentId: 'xian:shouji-fangli' })
      expect(fora.referral).toMatchObject({ npcId: 'fangli', npcName: 'Fāng Lì', place: '北广济街' })
      expect(fora.canonicalFact).toBeUndefined()
      expect(fora.diaryEntry?.kind).toBe('encaminhamento')
    }
  })

  it('pergunta absurda não inventa fato: matched false, 3 sugestões de Xi\'an, sem diário', () => {
    for (const level of LEVELS) {
      for (const q of ['宇宙飞船多少钱', 'Qual o preço de uma nave espacial?']) {
        const g = askGuide(base, 'xian', q, level)
        expect(g.matched, q).toBe(false)
        expect(g.canonicalFact).toBeUndefined()
        expect(g.diaryEntry).toBeUndefined()
        expect(g.suggestions).toHaveLength(3)
        expect(g.suggestions.every(s => s.intentId.startsWith('xian:'))).toBe(true)
      }
      for (const npcId of ['liushifu', 'sujing'] as const) {
        const n = askNpc(base, 'xian', npcId, '宇宙飞船多少钱', level)
        expect(n).toMatchObject({ matched: false, known: false })
        expect(n.suggestions).toHaveLength(3)
        expect(n.diaryEntry).toBeUndefined()
      }
    }
  })
})
