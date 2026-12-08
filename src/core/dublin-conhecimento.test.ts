// Base canônica do Guia de Dublin (#683): src/content/data/dublin-conhecimento.json mesclada à base comum (como t5 fará
// em conhecimento.json), consultas em inglês e português nos três níveis, encaminhamento honesto gravado no diário,
// não-invenção, recusa de interface por morador, preços iguais às fichas da conversa livre, lugares que existem no
// mapa de Dublin e as 12 dicas CEFR de Connolly Station. Sem navegador.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import rawDublin from '../content/data/dublin-conhecimento.json' with { type: 'json' }
import { FICHAS_DUBLIN } from '../content/conversa/dublin.ts'
import { DICAS_VIAGEM_DUBLIN } from '../content/dublin-dicas.ts'
import {
  CANONICAL_KNOWLEDGE, GUIDE_HIGHLIGHT_KINDS, GUIDE_HIGHLIGHT_OBJECT_KINDS, KNOWLEDGE_TOPICS, askGuide, askNpc, cityLangOf,
  normalizeText, parseKnowledgeBase, type KnowledgeBase,
} from './conhecimento.ts'
import { addDiaryEntry, emptyDiary } from './diario.ts'
import { dicasPara, validarDicasViagem } from './dicas-viagem.ts'
import { LEVELS } from './types.ts'

const dublin = parseKnowledgeBase(rawDublin)
/** A base comum + Dublin (sem duplicar se Dublin já tiver sido mesclada em conhecimento.json). */
const base: KnowledgeBase = parseKnowledgeBase({
  ...CANONICAL_KNOWLEDGE,
  cities: { ...CANONICAL_KNOWLEDGE.cities, ...dublin.cities },
  npcs: { ...CANONICAL_KNOWLEDGE.npcs, ...dublin.npcs },
  intents: [...CANONICAL_KNOWLEDGE.intents.filter(i => i.city !== 'dublin'), ...dublin.intents],
})
const fact = (slug: string) => dublin.intents.find(i => i.intentId === `dublin:${slug}`)!.fact.data!

// ── Lugares: o mapa real de Dublin (t2) quando existe; senão, a tabela canônica da missão #674 ──────────────────
const CAMINHO_MAPA = fileURLToPath(new URL('../content/dublin-mapa.ts', import.meta.url))
const TEM_MAPA = existsSync(CAMINHO_MAPA)
const caminhoMapa = '../content/dublin-mapa.ts'
type MapaMin = { labels?: { text: string }[]; boxes?: { name?: string }[]; stations?: { label: string }[]; interiors?: { name?: string; id?: string }[] }
const modMapa = TEM_MAPA ? await import(/* @vite-ignore */ caminhoMapa) as Record<string, unknown> : undefined
const dublinMapa = modMapa ? (modMapa.dublinMapa ?? Object.values(modMapa).find(v => v && typeof v === 'object' && 'boxes' in (v as object))) as MapaMin : undefined
/** Lugares da tabela canônica da missão (nomes exatos combinados com t2/t3). */
const LUGARES_CANONICOS = [
  'Connolly Station', 'The Liffey Lantern', 'Moore Street Market', 'Trinity College', 'Temple Bar', 'Grafton Street',
  "George's Street Arcade", 'Merrion Square', 'Merrion Bookshop & Tea Room', "St Stephen's Green", "Ha'penny Bridge", 'Liffey Quays',
]
const chaveLugar = (s: string) => normalizeText(s.replace(/[’']/g, ''))
const NOMES_MAPA = dublinMapa
  ? ['Dublin', ...(dublinMapa.labels ?? []).flatMap(l => [l.text, ...l.text.split('·')]), ...(dublinMapa.boxes ?? []).flatMap(b => b.name ? [b.name] : []),
    ...(dublinMapa.stations ?? []).map(s => s.label), ...(dublinMapa.interiors ?? []).flatMap(i => i.name ? [i.name] : [])]
  : LUGARES_CANONICOS
const lugarExiste = (place: string) => NOMES_MAPA.some(n => chaveLugar(n) === chaveLugar(place))

describe('Dublin · base canônica do Guia (schema)', () => {
  it('cities.dublin em inglês, com não-entendi, encaminhamento e recusa de interface em A1/A2/B1', () => {
    const c = dublin.cities.dublin
    expect(c).toMatchObject({ id: 'dublin', lang: 'en' })
    expect(Object.keys(dublin.cities)).toEqual(['dublin'])
    for (const l of LEVELS) for (const campo of ['notUnderstood', 'referralTemplate', 'interfaceRefusal'] as const) {
      expect(c[campo]![l].target.trim(), `${campo}.${l}`).not.toBe('')
      expect(c[campo]![l].pt.trim(), `${campo}.${l}`).not.toBe('')
    }
    for (const l of LEVELS) expect(c.referralTemplate[l].target).toMatch(/\{npc\}.*\{place\}/)
    expect(cityLangOf(base, 'dublin')).toBe('en')
    // sem metadados, o idioma de Dublin ainda é inglês (nunca alemão por engano)
    expect(cityLangOf(CANONICAL_KNOWLEDGE, 'dublin')).toBe('en')
  })

  it('≥ 12 perfis (os 14 da tabela) com profissão, limites, lugar, intenções conhecidas, voz e "não sei" A1/A2/B1', () => {
    const ids = Object.keys(dublin.npcs).sort()
    expect(ids).toEqual(['aisling', 'aoife', 'ciaran', 'colin', 'declan', 'eoin', 'fiona', 'maeve', 'niamh', 'orla', 'padraig', 'ronan', 'seamus', 'siobhan'])
    const intentIds = new Set(dublin.intents.map(i => i.intentId))
    for (const n of Object.values(dublin.npcs)) {
      expect(n.city, n.id).toBe('dublin')
      expect(n.profession?.length, n.id).toBeGreaterThan(10)
      expect(Array.isArray(n.limits) && n.limits.length >= 2, n.id).toBe(true)
      expect(n.tone.trim(), n.id).not.toBe('')
      expect(((n as unknown as { voiceStyle?: string }).voiceStyle ?? '').trim(), n.id).not.toBe('')
      expect(lugarExiste(n.place), `${n.id}: ${n.place}`).toBe(true)
      expect(n.knownIntents.length, n.id).toBeGreaterThan(0)
      for (const k of n.knownIntents) expect(intentIds.has(k), `${n.id} → ${k}`).toBe(true)
      for (const t of n.knownTopics) expect(KNOWLEDGE_TOPICS, n.id).toContain(t)
      for (const l of LEVELS) {
        expect(n.dontKnowLine[l].target.trim(), `${n.id}.${l}`).not.toBe('')
        expect(n.intro[l].target.trim(), `${n.id}.${l}`).not.toBe('')
      }
    }
    // os 6 da conversa livre têm o mesmo nome nas duas fontes
    for (const f of Object.values(FICHAS_DUBLIN)) expect(dublin.npcs[f.id]?.name.replace(/’/g, "'"), f.id).toBe(f.nome.replace(/’/g, "'"))
  })

  it('≥ 12 intenções com aliases en+pt, fato A1/A2/B1, encaminhamento a morador + lugar real e destaque válido', () => {
    expect(dublin.intents.length).toBeGreaterThanOrEqual(12)
    const ids = new Set<string>()
    for (const i of dublin.intents) {
      expect(ids.has(i.intentId), i.intentId).toBe(false)
      ids.add(i.intentId)
      expect(i.intentId.startsWith('dublin:'), i.intentId).toBe(true)
      expect(i.city).toBe('dublin')
      expect(KNOWLEDGE_TOPICS).toContain(i.topic)
      expect(i.aliases.en?.length ?? 0, i.intentId).toBeGreaterThanOrEqual(5)
      expect(i.aliases.pt.length, i.intentId).toBeGreaterThanOrEqual(5)
      expect(i.suggestedQuestion.target.trim()).not.toBe('')
      for (const l of LEVELS) {
        expect(i.fact.text[l].target.trim(), `${i.intentId}.${l}`).not.toBe('')
        expect(i.fact.text[l].pt.trim(), `${i.intentId}.${l}`).not.toBe('')
      }
      expect(i.owners.length, i.intentId).toBeGreaterThan(0)
      for (const o of i.owners) expect(dublin.npcs[o], `${i.intentId} dono ${o}`).toBeDefined()
      expect(i.referral?.npcId && dublin.npcs[i.referral.npcId], i.intentId).toBeTruthy()
      expect(i.referral!.npcName).toBe(dublin.npcs[i.referral!.npcId!].name)
      expect(lugarExiste(i.referral!.place), `${i.intentId}: ${i.referral!.place}`).toBe(true)
      const h = i.highlight!
      expect(GUIDE_HIGHLIGHT_KINDS, i.intentId).toContain(h.kind)
      if (h.kind === 'mapa') expect(lugarExiste(h.place!), `${i.intentId}: ${h.place}`).toBe(true)
      if (h.kind === 'quest') expect(dublin.npcs[h.npcId!]).toBeDefined()
      if (h.kind === 'objeto') expect(GUIDE_HIGHLIGHT_OBJECT_KINDS).toContain(h.objectKind)
      if (typeof i.fact.data?.place === 'string') expect(lugarExiste(i.fact.data.place), `${i.intentId}: ${i.fact.data.place}`).toBe(true)
      if (i.unlocksClue?.place) expect(lugarExiste(i.unlocksClue.place)).toBe(true)
    }
    // os 8 locais funcionais + a estação aparecem como destaque de mapa
    const lugares = new Set(dublin.intents.flatMap(i => i.highlight?.kind === 'mapa' ? [i.highlight.place] : []))
    for (const l of ['Connolly Station', 'The Liffey Lantern', 'Temple Bar', 'Moore Street Market', 'Trinity College', "George's Street Arcade", 'Merrion Square', "St Stephen's Green", "Ha'penny Bridge", 'Grafton Street']) {
      expect(lugares.has(l), l).toBe(true)
    }
  })

  it.runIf(TEM_MAPA)('com o mapa real (t2): todo lugar citado existe em dublinMapa', () => {
    expect(dublinMapa).toBeDefined()
    for (const l of LUGARES_CANONICOS) expect(lugarExiste(l), l).toBe(true)
  })
})

describe('Dublin · preços e viagem batem com as fichas da conversa livre (no centavo)', () => {
  const preco = (npc: string, item: string) => FICHAS_DUBLIN[npc].oferece!.find(o => o.item === item)!.preco
  it('chá, Irish stew, soda bread, legumes, cartão, mapa e guia', () => {
    expect(fact('lantern-precos')).toMatchObject({ teaCents: preco('aoife', 'dublin-tea'), stewCents: preco('aoife', 'dublin-irish-stew') })
    expect(fact('lantern-precos')).toMatchObject({ teaCents: 250, stewCents: 850 })
    expect(fact('moore-street')).toMatchObject({ sodaBreadCents: preco('niamh', 'dublin-soda-bread'), stewVegCents: preco('niamh', 'dublin-stew-veg') })
    expect(fact('moore-street')).toMatchObject({ sodaBreadCents: 300, stewVegCents: 450 })
    expect(fact('arcade-objetos')).toMatchObject({ postcardCents: preco('orla', 'dublin-postcard'), vintageMapCents: preco('orla', 'dublin-vintage-map') })
    expect(fact('arcade-objetos')).toMatchObject({ postcardCents: 200, vintageMapCents: 500 })
    expect(fact('merrion-tea-room')).toMatchObject({ teaCents: preco('seamus', 'dublin-tea'), pocketGuideCents: preco('seamus', 'dublin-pocket-guide') })
    expect(fact('merrion-tea-room')).toMatchObject({ teaCents: 250, pocketGuideCents: 400 })
    // o texto do fato diz o mesmo valor em euro
    expect(dublin.intents.find(i => i.intentId === 'dublin:lantern-precos')!.fact.text.A2.target).toMatch(/2\.50 euro.*8\.50 euro/)
    expect(dublin.intents.find(i => i.intentId === 'dublin:arcade-objetos')!.fact.text.A1.target).toMatch(/2 euro.*5 euro/)
  })
  it('viagem em Connolly Station: gratuita e instantânea (0 min, 0 centavo)', () => {
    expect(fact('connolly-viagem')).toMatchObject({ place: 'Connolly Station', minutes: 0, priceCents: 0 })
  })
})

describe('Dublin · Guia responde em inglês e português, nos três níveis', () => {
  const casos: [string, string][] = [
    ['Is the trip free?', 'dublin:connolly-viagem'],
    ['A viagem por Connolly Station é gratuita?', 'dublin:connolly-viagem'],
    ['I lost my suitcase', 'dublin:mala-esquecida'],
    ['Alguém achou uma mala azul?', 'dublin:mala-esquecida'],
    ['What time is the DART to Howth?', 'dublin:connolly-horarios'],
    ['How much is a cup of tea at The Liffey Lantern?', 'dublin:lantern-precos'],
    ['Quanto custa o Irish stew?', 'dublin:lantern-precos'],
    ['Where can I hear traditional music?', 'dublin:temple-bar-musica'],
    ['How much is soda bread?', 'dublin:moore-street'],
    ['Onde fica a feira da Moore Street?', 'dublin:moore-street'],
    ['Where is the Book of Kells?', 'dublin:trinity-book-of-kells'],
    ['Onde fica a biblioteca do Trinity?', 'dublin:trinity-book-of-kells'],
    ['How much is an old map?', 'dublin:arcade-objetos'],
    ['Quanto custa um cartão-postal?', 'dublin:arcade-objetos'],
    ['Where can I buy a guidebook?', 'dublin:merrion-tea-room'],
    ['Who lived in Merrion Square?', 'dublin:merrion-tea-room'],
    ["Are there ducks in St Stephen's Green?", 'dublin:stephens-green'],
    ["Why is it called the Ha'penny Bridge?", 'dublin:hapenny-bridge'],
    ['Are there buskers on Grafton Street?', 'dublin:grafton-street'],
    ['What happens on the Liffey Quays?', 'dublin:liffey-quays'],
    ['What can I visit in Dublin?', 'dublin:marcos-experiencias'],
    ['O que visitar em Dublin?', 'dublin:marcos-experiencias'],
  ]
  it.each(casos)('"%s" → %s', (query, esperado) => {
    for (const level of LEVELS) {
      const g = askGuide(base, 'dublin', query, level)
      expect(g.matched, `${query}/${level}`).toBe(true)
      expect(g.intentId, `${query}/${level}`).toBe(esperado)
      expect(g.lang).toBe('en')
      expect(g.reply).toEqual(base.intents.find(i => i.intentId === esperado)!.fact.text[level])
      expect(g.diaryEntry, query).toBeDefined()
    }
  })
  it('a viagem e a mala gravam entrada de viagem e pista no diário', () => {
    const v = askGuide(base, 'dublin', 'Is the trip free?', 'A1')
    expect(v.clue).toMatchObject({ kind: 'viagem', place: 'Connolly Station' })
    const m = askGuide(base, 'dublin', 'I lost my suitcase', 'A2')
    expect(m.clue).toMatchObject({ kind: 'pista', npcId: 'ciaran', place: 'Connolly Station' })
    expect(m.highlight).toMatchObject({ kind: 'quest', npcId: 'ciaran' })
  })
  it('não inventa: pergunta absurda → matched false, resposta honesta e 3 sugestões de Dublin', () => {
    for (const level of LEVELS) {
      for (const q of ['How many dragons live in the frozen volcano?', 'Quantos dragões moram no castelo de gelo?']) {
        const g = askGuide(base, 'dublin', q, level)
        expect(g.matched, q).toBe(false)
        expect(g.reply).toEqual(dublin.cities.dublin.notUnderstood[level])
        expect(g.suggestions).toHaveLength(3)
        expect(g.suggestions.every(s => s.intentId.startsWith('dublin:'))).toBe(true)
        expect(g.diaryEntry).toBeUndefined()
      }
    }
  })
})

describe('Dublin · perguntar a um morador (askNpc)', () => {
  it('quem sabe responde o fato canônico no tom dele, sem contradizer o Guia', () => {
    for (const level of LEVELS) {
      const r = askNpc(base, 'dublin', 'ciaran', 'Did someone lose a suitcase?', level)
      expect(r).toMatchObject({ matched: true, known: true, intentId: 'dublin:mala-esquecida', npcName: 'Ciarán Byrne' })
      expect(r.canonicalFact).toEqual(askGuide(base, 'dublin', 'Did someone lose a suitcase?', level).canonicalFact)
      expect(r.reply.target.startsWith(dublin.npcs.ciaran.intro[level].target)).toBe(true)
      const a = askNpc(base, 'dublin', 'aoife', 'Quanto custa o chá?', level)
      expect(a).toMatchObject({ known: true, intentId: 'dublin:lantern-precos' })
    }
  })
  it('quem não sabe admite, encaminha para quem sabe (morador + lugar real) e grava "encaminhamento" no diário', () => {
    for (const level of LEVELS) {
      const r = askNpc(base, 'dublin', 'niamh', 'Where is the Book of Kells?', level)
      expect(r).toMatchObject({ matched: true, known: false, intentId: 'dublin:trinity-book-of-kells' })
      expect(r.referral).toMatchObject({ npcId: 'maeve', npcName: "Maeve O'Sullivan", place: 'Trinity College' })
      expect(r.reply.target.startsWith(dublin.npcs.niamh.dontKnowLine[level].target)).toBe(true)
      expect(r.reply.target).toContain("Maeve O'Sullivan")
      expect(r.reply.target).toContain('Trinity College')
      expect(r.canonicalFact).toBeUndefined()
      expect(r.referralEntry).toMatchObject({ kind: 'encaminhamento', city: 'dublin', npcId: 'maeve', place: 'Trinity College' })
      expect(r.diaryEntry).toEqual(r.referralEntry)
      const diario = addDiaryEntry(emptyDiary(), r.diaryEntry!, 1_800_000_000_000)
      expect(diario.entries.some(e => e.kind === 'encaminhamento' && e.id === 'encaminhamento:dublin:dublin:trinity-book-of-kells' && e.place === 'Trinity College')).toBe(true)
    }
    // Maeve não vende e não sabe da feira: encaminha para a Niamh
    const m = askNpc(base, 'dublin', 'maeve', 'How much is soda bread?', 'A1')
    expect(m).toMatchObject({ known: false, referral: { npcId: 'niamh', place: 'Moore Street Market' } })
    // Ciarán não sabe de música: encaminha para o Declan em Temple Bar
    const c = askNpc(base, 'dublin', 'ciaran', 'Where can I hear traditional music?', 'B1')
    expect(c).toMatchObject({ known: false, referral: { npcId: 'declan', place: 'Temple Bar' } })
  })
  it('pergunta absurda a um morador: matched false, 3 sugestões, sem diário', () => {
    const r = askNpc(base, 'dublin', 'seamus', 'How many dragons live in the frozen volcano?', 'A2')
    expect(r).toMatchObject({ matched: false, known: false })
    expect(r.suggestions).toHaveLength(3)
    expect(r.diaryEntry).toBeUndefined()
  })
  it('pergunta sobre a interface: o morador recusa dentro do universo; o Guia responde a ajuda', () => {
    for (const level of LEVELS) {
      const r = askNpc(base, 'dublin', 'aoife', 'Quais são os controles do teclado?', level)
      expect(r).toMatchObject({ matched: true, known: false, outOfUniverse: true })
      expect(r.reply.target).toContain(dublin.cities.dublin.interfaceRefusal![level].target)
      expect(r.diaryEntry).toBeUndefined()
      expect(r.referral).toBeUndefined()
      expect(askGuide(base, 'dublin', 'Quais são os controles do teclado?', level).scope).toBe('interface')
    }
  })
  it('stopwords inglesas só valem em Dublin: as 5 cidades seguem com a mesma resposta', () => {
    const casos: [string, string, string][] = [
      ['freiburg', 'Wo ist die Bäckerei Hug?', 'freiburg:padaria-precos'],
      ['strasbourg', 'Combien coûte un croissant ?', 'strasbourg:boulangerie-roux'],
      ['kyoto', 'dango wa ikura desu ka', 'kyoto:chaya-tanaka'],
      ['xian', 'yangrou paomo duoshao qian', 'xian:paomo-laoma'],
      ['cairo', 'bikam il shay', 'cairo:ahwa-sayyid'],
    ]
    for (const [cityId, q, esperado] of casos) for (const level of LEVELS) {
      const antes = askGuide(CANONICAL_KNOWLEDGE, cityId, q, level)
      const depois = askGuide(base, cityId, q, level)
      expect(depois.intentId, `${cityId}: ${q}`).toBe(esperado)
      expect({ ...depois, suggestions: [] }).toEqual({ ...antes, suggestions: [] })
    }
  })
})

describe('Dublin · dicas CEFR de Connolly Station', () => {
  it('12 dicas (A1/A2/B1 × 4) válidas, em inglês, sem áudio declarado', () => {
    expect(validarDicasViagem(DICAS_VIAGEM_DUBLIN, [{ cityId: 'dublin', lang: 'en' }])).toEqual([])
    expect(DICAS_VIAGEM_DUBLIN).toHaveLength(12)
    for (const l of LEVELS) expect(dicasPara(DICAS_VIAGEM_DUBLIN, 'dublin', l), l).toHaveLength(4)
    for (const d of DICAS_VIAGEM_DUBLIN) {
      expect(d).toMatchObject({ cityId: 'dublin', lang: 'en' })
      expect(d.audioLine, d.id).toBeUndefined()
      expect(d.reading, d.id).toBeUndefined()
    }
    expect(DICAS_VIAGEM_DUBLIN.filter(d => d.vocab).length).toBeGreaterThanOrEqual(9)
    const frases = DICAS_VIAGEM_DUBLIN.map(d => d.phrase).join(' ')
    for (const termo of ['Connolly Station', 'platform', 'free', 'DART', 'suitcase', 'departures board', 'change']) expect(frases, termo).toContain(termo)
  })
})
