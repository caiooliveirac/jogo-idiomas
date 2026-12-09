// #615: base versionada mundo × interface, destaques do Guia no núcleo e casamento nas 5 línguas do jogo.
import { describe, expect, it } from 'vitest'
import { BASE_CONHECIMENTO as rawBase } from './conhecimento-partes.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { QUESTS } from '../content/desafios.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { DISCOVERIES } from '../content/descobertas/index.ts'
import {
  askGuide, askNpc, fallbackNotUnderstood, matchIntent, normalizeText, parseKnowledgeBase,
  suggestedInterfaceQuestions, suggestedQuestions,
  type CityKnowledgeMeta, type GuideHighlight, type KnowledgeBase, type KnowledgeIntent, type LeveledText, type NpcKnowledgeProfile,
} from './conhecimento.ts'
import {
  applyGuideHighlight, askNpcOutOfQuest, clearGuideHighlight, hint, HIGHLIGHT_UI_TTL, navigateToReference, newGame,
  npcPos, objectivePos, resolveHighlightPosition, setNpcFocus, step,
} from './game.ts'
import { marcasDoMapa } from './painel.ts'
import { LEVELS } from './types.ts'
import { validateStoryletWorld } from './validar-storylets.ts'

const lv = (target: string, pt: string): LeveledText => ({ A1: { target, pt }, A2: { target, pt }, B1: { target, pt } })

function cityMeta(id: string, name: string, lang: string, notUnderstood: string, refusal?: string): CityKnowledgeMeta {
  return {
    id, name, lang,
    notUnderstood: lv(notUnderstood, 'Não entendi.'),
    referralTemplate: lv('{npc} — {place}', 'Pergunte para {npc} em {place}.'),
    ...(refusal ? { interfaceRefusal: lv(refusal, 'Disso eu não entendo; pergunte sobre a cidade.') } : {}),
  }
}

function npc(id: string, city: string, place: string, knownIntents: string[], profession: string, limits: string): NpcKnowledgeProfile {
  return {
    id, name: id[0].toUpperCase() + id.slice(1), city, place, tone: 'calmo', knownTopics: ['lugar', 'costume'], knownIntents,
    intro: lv('…', '…'), dontKnowLine: lv(`(${id}) não sei.`, `(${id}) não sei.`), profession, limits,
  }
}

function worldIntent(
  intentId: string, city: string, aliases: KnowledgeIntent['aliases'], q: [string, string],
  owners: string[], place: string, extra: Partial<KnowledgeIntent> = {},
): KnowledgeIntent {
  return {
    intentId, city, topic: 'lugar', suggestedQuestion: { target: q[0], pt: q[1] }, aliases,
    fact: { id: `fact:${intentId}`, text: lv(`fato ${intentId}`, `fato ${intentId}`) },
    owners, referral: { place, ...(owners[0] ? { npcId: owners[0] } : {}) }, ...extra,
  }
}

function ifaceIntent(intentId: string, aliases: KnowledgeIntent['aliases'], q: [string, string], highlight?: GuideHighlight): KnowledgeIntent {
  return {
    intentId, city: 'global', scope: 'interface', topic: 'interface', suggestedQuestion: { target: q[0], pt: q[1] }, aliases,
    fact: { id: `fact:${intentId}`, text: lv(`Toque no botão (${intentId}).`, `Toque no botão (${intentId}).`) },
    owners: [], ...(highlight ? { highlight } : {}),
  }
}

const INTERFACE: KnowledgeIntent[] = [
  ifaceIntent('interface:mapa', {
    pt: ['abrir o mapa', 'como abro o mapa', 'mapa grande', 'minimapa'],
    de: ['karte öffnen', 'wo ist die karte'], fr: ['ouvrir la carte', 'comment ouvrir la carte'],
    ja: ['地図', 'ちず', '地図を開く'], zh: ['地图', '打开地图'], arz: ['الخريطة', 'افتح الخريطة'], rom: ['chizu'],
  }, ['Como abro o mapa?', 'Como abro o mapa?'], { kind: 'ui', label: 'Mapa', selector: '#mapaMini', panel: 'mapa' }),
  ifaceIntent('interface:missoes', {
    pt: ['botao de missoes', 'onde vejo as missoes', 'abrir missoes'], de: ['aufträge öffnen'], ja: ['ミッション'], zh: ['任务'], arz: ['المهمات'],
  }, ['Onde vejo as missões?', 'Onde vejo as missões?'], { kind: 'ui', label: 'Missões', selector: '#missaoBtn', panel: 'missoes' }),
  ifaceIntent('interface:controles', {
    pt: ['como andar', 'controles do jogo', 'teclas do teclado', 'como correr'], de: ['steuerung', 'tastatur'],
  }, ['Quais são os controles?', 'Quais são os controles?'], { kind: 'ui', label: 'Atalhos', selector: '#atalhos', panel: 'atalhos' }),
]

/** Base canônica real + 3 cidades sem espaço/latim + FAQ de interface (fixture: os dados reais ficam com a t2). */
function fixtureBase(): KnowledgeBase {
  const base = structuredClone(parseKnowledgeBase(rawBase)) as KnowledgeBase
  base.schemaVersion = '2026-12-07'
  // A t2 (#617) povoou a base real com as 5 cidades e o FAQ. Este teste de motor usa dados controlados
  // próprios para as 3 cidades sem espaço/latim e para a interface: remove os reais antes de injetar a fixture.
  const fixtureCities = new Set(['kyoto', 'xian', 'cairo'])
  for (const id of fixtureCities) delete base.cities[id]
  base.npcs = Object.fromEntries(Object.entries(base.npcs).filter(([, n]) => !fixtureCities.has(n.city)))
  base.intents = base.intents.filter(i => !fixtureCities.has(i.city) && i.scope !== 'interface')
  base.cities.kyoto = cityMeta('kyoto', '京都', 'ja', 'すみません、わかりません。', 'それは知りません。町のことを聞いてください。')
  base.cities.xian = cityMeta('xian', '西安', 'zh', '对不起，我不明白。')
  base.cities.cairo = cityMeta('cairo', 'القاهرة', 'arz', 'معلش، مش فاهم.')
  base.npcs.tanaka = npc('tanaka', 'kyoto', 'たなかの おちゃや', ['kyoto:ocha'], 'dona da casa de chá', 'não sabe de trens nem de horários')
  base.npcs.laoma = npc('laoma', 'xian', '鼓楼', ['xian:paomo'], 'cozinheira de paomo', 'não fala da mesquita por dentro')
  base.npcs.sayyid = npc('sayyid', 'cairo', 'قهوة', ['cairo:ahwa'], 'dono da ahwa', 'não conta fofoca de cliente')
  base.intents.push(
    worldIntent('kyoto:eki', 'kyoto', { pt: ['estacao de kyoto'], ja: ['駅', 'えき', '駅はどこ', '京都駅'], rom: ['eki', 'kyoto eki'] },
      ['駅はどこですか。', 'Onde fica a estação?'], [], '京都駅',
      { highlight: { kind: 'objeto', label: '京都駅', objectId: 'kyoto', objectKind: 'station' } }),
    worldIntent('kyoto:ocha', 'kyoto', { pt: ['casa de cha', 'cha verde'], ja: ['お茶', 'おちゃ', 'お茶屋', 'おちゃや'], rom: ['ocha', 'ochaya'] },
      ['お茶はどこで飲めますか。', 'Onde tomo chá?'], ['tanaka'], 'たなかの おちゃや'),
    worldIntent('xian:chezhan', 'xian', { pt: ['estacao de trem'], zh: ['火车站', '西安站', '车站'], rom: ['huoche zhan', 'chezhan'] },
      ['火车站在哪儿？', 'Onde fica a estação de trem?'], [], '西安站'),
    worldIntent('xian:paomo', 'xian', { pt: ['sopa de pao', 'paomo'], zh: ['泡馍', '羊肉泡馍'], rom: ['paomo', 'yangrou paomo'] },
      ['哪里有泡馍？', 'Onde tem paomo?'], ['laoma'], '鼓楼'),
    worldIntent('cairo:mahatta', 'cairo', { pt: ['estacao do cairo'], arz: ['محطة', 'محطة مصر', 'المحطة فين'], rom: ['ma7atta', 'mahatta'] },
      ['المحطة فين؟', 'Onde fica a estação?'], [], 'محطة مصر'),
    worldIntent('cairo:ahwa', 'cairo', { pt: ['cafe', 'casa de cha'], arz: ['قهوة', 'شاي'], rom: ['ahwa', '2ahwa', 'shay'] },
      ['القهوة فين؟', 'Onde fica o café?'], ['sayyid'], 'قهوة'),
    ...structuredClone(INTERFACE),
  )
  return base
}

const base = fixtureBase()
const CITIES = ['freiburg', 'strasbourg', 'kyoto', 'xian', 'cairo'] as const
const jogo = () => newGame(freiburg, freiburgMapa, 'A1', { now: Date.UTC(2026, 11, 7, 10), freeExplore: true, convite: true }, rpg)

describe('normalização multi-escrita (#615)', () => {
  it('mantém a saída latina idêntica e preserva japonês, mandarim e árabe', () => {
    expect(normalizeText('  Zug nach STRAßBURG?!  ')).toBe('zug nach strassburg')
    expect(normalizeText('L’Ill — Cathédrale!')).toBe('l ill cathedrale')
    expect(normalizeText('Œuvre façade, Ação!')).toBe('oeuvre facade acao')
    expect(normalizeText('京都駅はどこ？')).toBe('京都駅はどこ')
    expect(normalizeText('ｴｷ')).toBe('エキ')
    expect(normalizeText('火车站在哪儿？')).toBe('火车站在哪儿')
    expect(normalizeText('المَحَطَّة فين؟')).toBe('المحطه فين')
    expect(normalizeText('إزاي أروح')).toBe('ازاي اروح')
  })

  const hits: [string, string, string][] = [
    ['kyoto', '駅はどこですか', 'kyoto:eki'],
    ['kyoto', 'えきはどこ？', 'kyoto:eki'],
    ['kyoto', 'エキ', 'kyoto:eki'],
    ['kyoto', 'eki wa doko desu ka', 'kyoto:eki'],
    ['kyoto', 'お茶を飲みたい', 'kyoto:ocha'],
    ['kyoto', 'ocha wa doko', 'kyoto:ocha'],
    ['xian', '火车站在哪儿？', 'xian:chezhan'],
    ['xian', 'huǒchē zhàn zài nǎr', 'xian:chezhan'],
    ['xian', 'huoche zhan', 'xian:chezhan'],
    ['xian', '我想吃羊肉泡馍', 'xian:paomo'],
    ['cairo', 'المحطة فين؟', 'cairo:mahatta'],
    ['cairo', 'المَحَطَّة فين', 'cairo:mahatta'],
    ['cairo', 'el ma7atta fein', 'cairo:mahatta'],
    ['cairo', 'عايز اشرب شاي', 'cairo:ahwa'],
    ['cairo', 'onde fica o cafe', 'cairo:ahwa'],
    ['freiburg', 'Was kostet eine Brezel?', 'freiburg:padaria-precos'],
    ['freiburg', 'quanto custa o pretzel', 'freiburg:padaria-precos'],
  ]
  it.each(hits)('%s: "%s" → %s', (city, query, intentId) => {
    expect(matchIntent(base, city, query)?.intent.intentId).toBe(intentId)
    expect(askGuide(base, city, query, 'A1').intentId).toBe(intentId)
  })

  it('francês e português continuam casando em Strasbourg', () => {
    for (const intent of base.intents.filter(i => i.city === 'strasbourg').slice(0, 4)) {
      expect(askGuide(base, 'strasbourg', intent.suggestedQuestion.target, 'A2').intentId).toBe(intent.intentId)
      expect(askGuide(base, 'strasbourg', intent.suggestedQuestion.pt, 'A2').intentId).toBe(intent.intentId)
    }
  })

  const absurd: [string, string][] = [
    ['freiburg', 'qual a cor do unicórnio de plutão'],
    ['freiburg', 'Wie programmiere ich einen Quantencomputer?'],
    ['strasbourg', 'Pourquoi les licornes volent-elles?'],
    ['kyoto', 'ピザの作り方を教えて'],
    ['kyoto', 'que kilo de banana'],
    ['kyoto', 'xyz'],
    ['xian', '量子计算机是什么'],
    ['xian', 'liangzi jisuanji'],
    ['cairo', 'ازاي اطبخ بيتزا بالجبنة'],
    ['cairo', 'qual a cor do unicórnio'],
  ]
  it.each(absurd)('%s: pergunta absurda "%s" não casa nada', (city, query) => {
    expect(matchIntent(base, city, query)).toBeNull()
    const g = askGuide(base, city, query, 'A1')
    expect(g.matched).toBe(false)
    expect(g.canonicalFact).toBeUndefined()
    expect(g.highlight).toBeUndefined()
  })

  it('"não entendi" sem metadados da cidade sai no idioma dela, nunca em alemão por engano', () => {
    const semMeta = structuredClone(base)
    delete semMeta.cities.kyoto
    delete semMeta.cities.cairo
    expect(askGuide(semMeta, 'kyoto', 'ピザの作り方', 'A1').reply).toEqual(fallbackNotUnderstood('A1', 'ja'))
    expect(askGuide(semMeta, 'kyoto', 'ピザの作り方', 'A1').lang).toBe('ja')
    expect(askGuide(semMeta, 'cairo', 'بيتزا', 'B1').reply.target).toMatch(/[؀-ۿ]/)
    expect(fallbackNotUnderstood('A1', 'fr').target).not.toMatch(/weiß|nicht/)
    expect(fallbackNotUnderstood('A2').target).toBe(fallbackNotUnderstood('A2').pt)
    expect(fallbackNotUnderstood('B1', 'de').target).toBe('Dazu liegen mir keine verlässlichen Informationen vor.')
  })
})

describe('fronteira Guia × morador (#615)', () => {
  const perguntas: Record<(typeof CITIES)[number], string> = {
    freiburg: 'Wie öffne ich die Karte?',
    strasbourg: 'comment ouvrir la carte',
    kyoto: '地図を開きたい',
    xian: '怎么打开地图？',
    cairo: 'ازاي افتح الخريطة؟',
  }

  it.each(CITIES)('Guia responde a interface com destaque de HUD em %s', city => {
    for (const q of [perguntas[city], 'como abro o mapa?']) {
      const ans = askGuide(base, city, q, 'A1')
      expect(ans.matched, q).toBe(true)
      expect(ans.intentId).toBe('interface:mapa')
      expect(ans.scope).toBe('interface')
      expect(ans.highlight).toEqual({ kind: 'ui', label: 'Mapa', selector: '#mapaMini', panel: 'mapa' })
      expect(ans.referral).toBeUndefined()
      expect(ans.diaryEntry).toBeUndefined()
      expect(ans.clue).toBeUndefined()
      expect(ans.suggestions.every(s => s.topic !== 'interface')).toBe(true)
    }
  })

  it.each(CITIES)('morador de %s recusa a interface dentro do universo, sem vazar HUD nem inventar fato', city => {
    const npcs = Object.values(base.npcs).filter(n => n.city === city)
    expect(npcs.length).toBeGreaterThan(0)
    for (const n of npcs) for (const level of LEVELS) {
      const ans = askNpc(base, city, n.id, perguntas[city], level)
      expect(ans).toMatchObject({ matched: true, known: false, outOfUniverse: true, intentId: 'interface:mapa' })
      expect(ans.canonicalFact).toBeUndefined()
      expect(ans.factId).toBeUndefined()
      expect(ans.referral).toBeUndefined()
      expect(ans.diaryEntry).toBeUndefined()
      expect(ans.reply.target).toContain(n.dontKnowLine[level].target)
      const fala = `${ans.reply.target} ${ans.reply.pt}`
      expect(fala).not.toMatch(/botão|bot[aã]o|#|mapaMini|tecla|HUD|Toque no/i)
      expect(ans.suggestions).toHaveLength(Math.min(3, base.intents.filter(i => i.city === city).length))
      expect(ans.suggestions.every(s => s.topic !== 'interface' && !s.intentId.startsWith('interface:'))).toBe(true)
    }
  })

  it('usa a recusa própria da cidade quando existe e expõe profissão e limites do morador', () => {
    const ans = askNpc(base, 'kyoto', 'tanaka', 'ちずをひらく', 'A2')
    expect(ans.outOfUniverse).toBe(true)
    expect(ans.reply.target).toContain('それは知りません。町のことを聞いてください。')
    expect(ans.npcProfession).toBe('dona da casa de chá')
    expect(ans.npcLimits).toBe('não sabe de trens nem de horários')
    const sabe = askNpc(base, 'kyoto', 'tanaka', 'おちゃや', 'A1')
    expect(sabe).toMatchObject({ known: true, intentId: 'kyoto:ocha', npcProfession: 'dona da casa de chá' })
    const naoSabe = askNpc(base, 'kyoto', 'tanaka', '駅はどこ', 'A1')
    expect(naoSabe).toMatchObject({ known: false, intentId: 'kyoto:eki' })
    expect(naoSabe.outOfUniverse).toBeUndefined()
    expect(naoSabe.referral?.place).toBe('京都駅')
  })

  it('pergunta do mundo com palavra parecida continua no mundo (empate fica com o mundo)', () => {
    const klara = base.intents.find(i => i.intentId.startsWith('freiburg:') && i.aliases.pt.some(a => a.includes('mapa')))
    if (klara) expect(askGuide(base, 'freiburg', klara.suggestedQuestion.pt, 'A1').intentId).toBe(klara.intentId)
    // Sem destaque declarado, o motor deriva um destaque de mapa do encaminhamento (a t2 declarou quest em padaria-precos).
    const semDestaque = base.intents.find(i => i.city === 'freiburg' && i.scope !== 'interface' && !i.highlight && i.referral)!
    const preco = askGuide(base, 'freiburg', semDestaque.suggestedQuestion.target, 'A1')
    expect(preco.scope).toBe('world')
    expect(preco.intentId).toBe(semDestaque.intentId)
    expect(preco.highlight).toMatchObject({ kind: 'mapa', place: preco.referral?.place })
  })

  it('intenção de mundo com destaque declarado devolve esse destaque', () => {
    expect(askGuide(base, 'kyoto', 'eki', 'A1').highlight).toEqual({ kind: 'objeto', label: '京都駅', objectId: 'kyoto', objectKind: 'station' })
  })

  it('sugestões: moradores nunca recebem interface; o Guia tem atalhos próprios de interface', () => {
    for (const city of CITIES) for (const n of Object.values(base.npcs).filter(x => x.city === city)) {
      expect(suggestedQuestions(base, city, n.id, undefined, 50).some(s => s.topic === 'interface')).toBe(false)
    }
    const atalhos = suggestedInterfaceQuestions(base, 2)
    expect(atalhos.map(s => s.intentId)).toEqual(['interface:mapa', 'interface:missoes'])
    expect(suggestedInterfaceQuestions(base).every(s => s.topic === 'interface')).toBe(true)
    expect(suggestedInterfaceQuestions(base, 0)).toEqual([])
  })

  it('no jogo, perguntar a interface a um morador não grava nada no diário', () => {
    const g = jogo()
    const antes = JSON.stringify(g.state.diary)
    const ans = askNpcOutOfQuest(g, 'hug', 'como abro o mapa', base)
    expect(ans.outOfUniverse).toBe(true)
    expect(JSON.stringify(g.state.diary)).toBe(antes)
    expect(g.state.flags.some(f => f.startsWith('pista:'))).toBe(false)
  })
})

describe('destaque do Guia no núcleo (#615)', () => {
  it('sem destaque, seta, dica e mapa ficam idênticos', () => {
    const a = jogo(), b = jogo()
    expect(a.state.guideHighlight).toBeNull()
    applyGuideHighlight(b, { kind: 'mapa', label: 'Bäckerei Hug', place: 'Bäckerei Hug' })
    clearGuideHighlight(b)
    expect(b.state.guideHighlight).toBeNull()
    expect(objectivePos(b)).toEqual(objectivePos(a))
    expect(hint(b)).toBe(hint(a))
    expect(marcasDoMapa(b)).toEqual(marcasDoMapa(a))
    expect(marcasDoMapa(a).some(m => m.tipo === 'destaque')).toBe(false)
  })

  it('mapa: lugar real vira seta, dica e marca "destaque"; some ao chegar perto', () => {
    const g = jogo()
    const label = freiburgMapa.labels.find(l => l.text === 'Bäckerei Hug')!
    const st = applyGuideHighlight(g, { kind: 'mapa', label: 'Bäckerei Hug', place: 'Bäckerei Hug' }, { walk: true })
    expect(st?.at).toEqual(label.at)
    expect(g.state.guideHighlight?.at).toEqual(label.at)
    expect(objectivePos(g)).toEqual(label.at)
    expect(hint(g)).toBe('Guia: vá até Bäckerei Hug')
    expect(g.state.target).not.toBeNull()
    expect(marcasDoMapa(g).filter(m => m.tipo === 'destaque')).toEqual([expect.objectContaining({ at: label.at, nome: 'Bäckerei Hug' })])
    expect(marcasDoMapa(g).some(m => m.tipo === 'objetivo')).toBe(false)
    g.state.target = null
    g.state.route = []
    g.state.player = { x: label.at.x + 2, z: label.at.z }
    step(g, 0.016)
    expect(g.state.guideHighlight).toBeNull()
  })

  it('mapa: morador e outra cidade (estação)', () => {
    const g = jogo()
    expect(resolveHighlightPosition(g, { kind: 'mapa', label: 'Hug', npcId: 'hug' })).toEqual(npcPos(g, 'hug'))
    const trem = applyGuideHighlight(g, { kind: 'mapa', label: 'Strasbourg', city: 'strasbourg', place: 'Gare' })
    expect(trem?.at).toEqual(freiburgMapa.stations![0].at)
    expect(hint(g)).toContain('estação')
  })

  it('quest: desafio real aponta para o morador da cena', () => {
    const g = jogo()
    const st = applyGuideHighlight(g, { kind: 'quest', label: 'Pedido na padaria', challengeId: 'freiburg-padaria-pedido' })
    expect(st).toMatchObject({ at: npcPos(g, 'hug'), targetId: 'hug' })
    expect(objectivePos(g)).toEqual(npcPos(g, 'hug'))
    expect(hint(g)).toBe('Guia: missão · Pedido na padaria')
    expect(marcasDoMapa(g).some(m => m.tipo === 'destaque')).toBe(true)
    // Outro foco do jogador substitui o destaque; foco no próprio alvo o mantém.
    setNpcFocus(g, 'hug', false)
    expect(g.state.guideHighlight).not.toBeNull()
    setNpcFocus(g, 'jonas', false)
    expect(g.state.guideHighlight).toBeNull()
  })

  it('objeto: spot, interior, estação, encomenda, descoberta e barquinho', () => {
    const g = jogo()
    const spot = freiburg.spots![0]
    const interior = freiburgMapa.interiors!.find(i => i.id === 'padaria-hug')!
    const order = ORDERS.find(o => o.id === 'hug-padaria')!
    const disc = DISCOVERIES.find(d => d.id === 'klara-mapa-kaufhaus')!
    const casos: [GuideHighlight, unknown][] = [
      [{ kind: 'objeto', label: spot.label, objectId: spot.id, objectKind: 'spot' }, spot.at],
      [{ kind: 'objeto', label: 'Padaria', objectId: 'padaria-hug', objectKind: 'interior' }, interior.portal.at],
      [{ kind: 'objeto', label: 'Hauptbahnhof', objectId: 'freiburg', objectKind: 'station' }, freiburgMapa.stations![0].at],
      [{ kind: 'objeto', label: 'Encomenda', objectId: 'hug-padaria', objectKind: 'order' }, order.cluePoint.at],
      [{ kind: 'objeto', label: 'Mapa da Klara', objectId: 'klara-mapa-kaufhaus', objectKind: 'discovery' }, disc.sourcePoint.at],
      [{ kind: 'objeto', label: 'Barquinho', objectId: 'lena-barco', objectKind: 'atividade' }, npcPos(g, 'lena')],
    ]
    for (const [h, at] of casos) {
      const st = applyGuideHighlight(g, h, { orders: ORDERS, discoveries: DISCOVERIES })
      expect(st?.at, h.label).toEqual(at)
      expect(objectivePos(g)).toEqual(at)
      expect(hint(g)).toBe(`Guia: procure ${h.label}`)
      expect(marcasDoMapa(g).find(m => m.tipo === 'destaque')?.at).toEqual(at)
    }
    expect(applyGuideHighlight(g, { kind: 'objeto', label: 'x', objectId: 'hug-padaria', objectKind: 'order' })).toBeNull()
  })

  it('UI: destaque de HUD não mexe na seta nem no mapa e expira sozinho', () => {
    const g = jogo()
    const seta = objectivePos(g)
    const st = applyGuideHighlight(g, { kind: 'ui', label: 'Mapa', selector: '#mapaMini', panel: 'mapa' }, { walk: true })
    expect(st).toMatchObject({ at: null, label: 'Mapa' })
    expect(g.state.target).toBeNull()
    expect(objectivePos(g)).toEqual(seta)
    expect(hint(g)).toBe('Guia: veja Mapa')
    expect(marcasDoMapa(g).some(m => m.tipo === 'destaque')).toBe(false)
    for (let t = 0; t < HIGHLIGHT_UI_TTL + 1; t += 0.5) step(g, 0.5)
    expect(g.state.guideHighlight).toBeNull()
  })

  it('alvo inexistente não liga destaque', () => {
    const g = jogo()
    expect(applyGuideHighlight(g, { kind: 'mapa', label: '?', place: 'Lugar que não existe' })).toBeNull()
    expect(applyGuideHighlight(g, { kind: 'quest', label: '?', challengeId: 'desafio-fantasma' })).toBeNull()
    expect(applyGuideHighlight(g, { kind: 'objeto', label: '?', objectId: 'nada', objectKind: 'spot' })).toBeNull()
    expect(g.state.guideHighlight).toBeNull()
  })

  it('navigateToReference registra o destaque no lugar do encaminhamento', () => {
    const g = jogo()
    expect(navigateToReference(g, { place: 'Historisches Kaufhaus' })).toBe(true)
    const at = freiburgMapa.labels.find(l => l.text === 'Historisches Kaufhaus')!.at
    expect(g.state.guideHighlight).toMatchObject({ at, label: 'Historisches Kaufhaus', highlight: { kind: 'mapa', place: 'Historisches Kaufhaus' } })
    expect(objectivePos(g)).toEqual(at)
    expect(marcasDoMapa(g).some(m => m.tipo === 'destaque')).toBe(true)
  })

  it('a resposta do Guia liga o destaque de ponta a ponta', () => {
    const g = jogo()
    const ans = askGuide(base, 'freiburg', 'Was kostet eine Brezel?', 'A1')
    const st = applyGuideHighlight(g, ans.highlight!)
    expect(st?.at).not.toBeNull()
    expect(objectivePos(g)).toEqual(st!.at)
  })
})

describe('validador: interface e destaques contra o mundo real (#615)', () => {
  const real = parseKnowledgeBase(rawBase)
  const issues = (b: KnowledgeBase) => validateStoryletWorld(world, QUESTS, rpg, [], b, undefined, undefined, { orders: ORDERS, discoveries: DISCOVERIES })
  const baseline = new Set(issues(real).map(e => `${e.scope}|${e.code}|${e.message}`))
  const novos = (b: KnowledgeBase) => issues(b).filter(e => !baseline.has(`${e.scope}|${e.code}|${e.message}`))
  // A base real já tem o FAQ da t2; a fixture injeta o seu próprio, então remove o real para não duplicar intentId.
  const com = (...intents: KnowledgeIntent[]) => { const b = structuredClone(real) as KnowledgeBase; b.intents = b.intents.filter(i => i.scope !== 'interface'); b.intents.push(...intents); return b }
  const hug = real.intents.find(i => i.intentId === 'freiburg:padaria-precos')!
  const variant = (id: string, highlight: GuideHighlight): KnowledgeIntent => ({ ...structuredClone(hug), intentId: id, fact: { ...hug.fact, id: `fact:${id}` }, owners: [], referral: { place: 'Bäckerei Hug' }, unlocksClue: undefined, highlight })

  it('aceita FAQ de interface e destaques que existem no mundo', () => {
    expect(novos(com(
      ...structuredClone(INTERFACE),
      variant('freiburg:t-mapa', { kind: 'mapa', label: 'Hug', npcId: 'hug', place: 'Bäckerei Hug' }),
      variant('freiburg:t-quest', { kind: 'quest', label: 'Pedido', challengeId: 'freiburg-padaria-pedido', npcId: 'hug' }),
      variant('freiburg:t-spot', { kind: 'objeto', label: 'Krokodil', objectId: 'krokodil-schild', objectKind: 'spot' }),
      variant('freiburg:t-int', { kind: 'objeto', label: 'Padaria', objectId: 'padaria-hug', objectKind: 'interior' }),
      variant('freiburg:t-st', { kind: 'objeto', label: 'Bahnhof', objectId: 'freiburg', objectKind: 'station' }),
      variant('freiburg:t-order', { kind: 'objeto', label: 'Encomenda', objectId: 'hug-padaria', objectKind: 'order' }),
      variant('freiburg:t-disc', { kind: 'objeto', label: 'Klara', objectId: 'klara-mapa-kaufhaus', objectKind: 'discovery' }),
      variant('freiburg:t-boat', { kind: 'objeto', label: 'Barco', objectId: 'lena-barco', objectKind: 'atividade' }),
    ))).toEqual([])
  })

  const ruins: [string, KnowledgeIntent, string][] = [
    ['interface fora de global', { ...structuredClone(INTERFACE[0]), intentId: 'i:1', city: 'freiburg' }, 'knowledge-interface-city'],
    ['interface com dono', { ...structuredClone(INTERFACE[0]), intentId: 'i:2', owners: ['hug'] }, 'knowledge-interface-owner'],
    ['interface com tópico do mundo', { ...structuredClone(INTERFACE[0]), intentId: 'i:3', topic: 'lugar' }, 'knowledge-interface-topic'],
    ['interface apontando morador', { ...structuredClone(INTERFACE[0]), intentId: 'i:4', highlight: { kind: 'mapa', label: 'x', npcId: 'hug' } }, 'knowledge-interface-highlight'],
    ['interface sem seletor', { ...structuredClone(INTERFACE[0]), intentId: 'i:5', highlight: { kind: 'ui', label: 'x', selector: ' ' } }, 'knowledge-highlight'],
    ['mundo com tópico interface', { ...variant('freiburg:t-x', { kind: 'mapa', label: 'x', place: 'Bäckerei Hug' }), topic: 'interface' }, 'knowledge-interface-scope'],
    ['spot inexistente', variant('freiburg:t-a', { kind: 'objeto', label: 'x', objectId: 'nao-existe', objectKind: 'spot' }), 'unknown-object'],
    ['interior inexistente', variant('freiburg:t-b', { kind: 'objeto', label: 'x', objectId: 'nao-existe', objectKind: 'interior' }), 'unknown-object'],
    ['estação inexistente', variant('freiburg:t-c', { kind: 'objeto', label: 'x', objectId: 'nao-existe', objectKind: 'station' }), 'unknown-object'],
    ['encomenda inexistente', variant('freiburg:t-d', { kind: 'objeto', label: 'x', objectId: 'nao-existe', objectKind: 'order' }), 'unknown-object'],
    ['descoberta inexistente', variant('freiburg:t-e', { kind: 'objeto', label: 'x', objectId: 'nao-existe', objectKind: 'discovery' }), 'unknown-object'],
    ['desafio inexistente', variant('freiburg:t-f', { kind: 'quest', label: 'x', challengeId: 'nao-existe' }), 'unknown-challenge'],
    ['lugar inexistente', variant('freiburg:t-g', { kind: 'mapa', label: 'x', place: 'Lugar Nenhum' }), 'unknown-place'],
    ['morador inexistente', variant('freiburg:t-h', { kind: 'mapa', label: 'x', npcId: 'fantasma' }), 'unknown-npc'],
    ['atividade em cidade sem atividade', { ...variant('strasbourg:t-i', { kind: 'objeto', label: 'x', objectId: 'lena-barco', objectKind: 'atividade' }), city: 'strasbourg', referral: { place: 'Gare' } }, 'unknown-object'],
    ['mundo sem encaminhamento', { ...variant('freiburg:t-j', { kind: 'mapa', label: 'x', place: 'Bäckerei Hug' }), referral: undefined }, 'knowledge-referral'],
  ]
  it.each(ruins)('reprova: %s', (_, intent, code) => {
    expect(novos(com(intent)).map(e => e.code)).toContain(code)
  })
})
