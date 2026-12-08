// Issue #597: viagem gratuita, instantânea e todos-para-todos + dicas CEFR de estação.
// Prova por código (sem navegador): 20 pares × 3 níveis com money = 0, relógio do jogo intacto,
// circuito ida/volta preservando progresso, catálogo de dicas validado, anti-repetição,
// zero evidência por exposição, salvamento deduplicado no VocabStore e honestidade de áudio.
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { DICAS_VIAGEM } from '../content/dicas-viagem.ts'
import { rpg } from '../content/rpg.ts'
import { LEVELS } from './types.ts'
import { emptyLangProfile } from './pedagogia.ts'
import { normalizeOrdersMap } from './encomendas.ts'
import { normalizeDiscoveriesMap } from './descobertas.ts'
import { newHero, addItem } from './rpg.ts'
import { destinations, travel, travelMotives, type WorldDef } from './world.ts'
import { newGame } from './game.ts'
import { agoraJogo } from './tempo.ts'
import { addDiaryEntry } from './diario.ts'
import { CANONICAL_KNOWLEDGE } from './conhecimento.ts'
import { emptyVocabStore, normalizeVocabStore, vocabKey } from './vocab.ts'
import { clipId } from './clip.ts'
import {
  audioDaDica, dicasPara, proximaDica, salvarPalavraDaDica, validarDicasViagem,
  type DicaViagem, type HistoricoDicas,
} from './dicas-viagem.ts'

const CIDADES = Object.keys(world.cities) // freiburg, strasbourg, kyoto, cairo, xian
const PARES = CIDADES.flatMap(a => CIDADES.filter(b => b !== a).map(b => [a, b] as const))

const CIDADES_DICAS = [
  { cityId: 'freiburg', lang: 'de' },
  { cityId: 'strasbourg', lang: 'fr' },
  { cityId: 'kyoto', lang: 'ja' },
  { cityId: 'cairo', lang: 'arz' },
  { cityId: 'xian', lang: 'zh' },
  { cityId: 'dublin', lang: 'en' },
]

describe('viagem gratuita, instantânea e todos-para-todos (#597)', () => {
  it('são exatamente 30 pares direcionados entre as 6 cidades; toda cidade alcança todas as outras', () => {
    expect(PARES).toHaveLength(30)
    for (const from of CIDADES) {
      const ds = destinations(world, from)
      expect(ds.map(d => d.to).sort()).toEqual(CIDADES.filter(c => c !== from).sort())
      expect(ds.every(d => d.price === 0 && d.minutes === 0)).toBe(true)
    }
  })

  for (const level of LEVELS) {
    it(`${level}: os 20 pares viajam com money = 0, sem débito e sem avanço do relógio do jogo`, () => {
      for (const [from, to] of PARES) {
        const { content, map } = world.cities[from]
        const hero = newHero(from)
        hero.money = 0
        const g = newGame(content, map, level, { hero, now: 1_700_000_000_000 }, rpg)
        const relogioAntes = agoraJogo(g.state)
        const tAntes = g.state.t
        const r = travel(g.state.hero, world, to)
        expect(r.ok, `${from} → ${to} em ${level}`).toBe(true)
        expect(g.state.hero.city).toBe(to)
        expect(g.state.hero.money).toBe(0)
        expect(agoraJogo(g.state)).toBe(relogioAntes)
        expect(g.state.t).toBe(tAntes)
        expect(r.events.every(e => !e.text.includes('−'))).toBe(true)
        const d = destinations(world, from).find(x => x.to === to)!
        expect(d).toMatchObject({ price: 0, minutes: 0 })
      }
    })
  }

  it('destinos e motivos listam todas as cidades (inclusive sem trilho declarado) e reutilizam os motives narrativos', () => {
    const motives = travelMotives(world, 'freiburg', ['pista:strasbourg-livro'])
    expect(motives.map(m => m.to).sort()).toEqual(['cairo', 'dublin', 'kyoto', 'strasbourg', 'xian'])
    expect(motives.every(m => m.price === 0 && m.minutes === 0 && !m.bloqueadaPorNivel)).toBe(true)
    expect(motives[0]).toMatchObject({ to: 'strasbourg', temPista: true })
    expect(motives[0].motivo).toContain('Herr Weber')
    // De Kyoto todas as cidades estão disponíveis (sem pista narrativa própria desta rota)
    const deKyoto = travelMotives(world, 'kyoto', [])
    expect(deKyoto.map(m => m.to).sort()).toEqual(['cairo', 'dublin', 'freiburg', 'strasbourg', 'xian'])
    expect(deKyoto.every(m => !m.temPista && m.price === 0 && m.minutes === 0)).toBe(true)
    // O motivo de volta pertence à rota Strasbourg → Freiburg e segue ativo lá
    const volta = travelMotives(world, 'strasbourg', ['pista:freiburg-recado-henri'])
    expect(volta.find(m => m.to === 'freiburg')?.temPista).toBe(true)
  })

  it('cidade futura entra automaticamente na malha todos-para-todos, sem trilho novo', () => {
    const w: WorldDef = { ...world, cities: { ...world.cities, 'nova-cidade': world.cities.freiburg } }
    expect(destinations(w, 'freiburg').map(d => d.to)).toContain('nova-cidade')
    expect(destinations(w, 'nova-cidade').map(d => d.to).sort()).toEqual([...CIDADES].sort())
    const h = newHero('kyoto'); h.money = 0
    expect(travel(h, w, 'nova-cidade').ok).toBe(true)
    expect(h.money).toBe(0)
  })

  it('recusa apenas destino inexistente ou a própria cidade; nunca por saldo, nível ou passagem', () => {
    const h = newHero('freiburg'); h.money = 0
    expect(travel(h, world, 'atlantida').ok).toBe(false)
    expect(travel(h, world, 'freiburg').ok).toBe(false)
    expect(h.city).toBe('freiburg')
    expect(h.money).toBe(0)
    // practiceFare legado não tem mais efeito algum
    expect(travel(h, world, 'xian', false).ok).toBe(true)
    expect(h.money).toBe(0)
  })

  it('circuito completo ida/volta preserva diário, inventário, encomendas, descobertas e progresso por idioma', () => {
    const { content, map } = world.cities.freiburg
    const hero = newHero('freiburg')
    hero.money = 0
    addItem(hero, 'brezel', 2)
    hero.friends.Henri = 1
    hero.collection.push('cancao-alsacia')
    const g = newGame(content, map, 'A2', {
      hero,
      now: 1_700_000_000_000,
      orders: normalizeOrdersMap({ 'weber-alsacia': { variantId: 'livro-raro', stage: 'pista-lida' } }),
      discoveries: normalizeDiscoveriesMap({ 'desco-teste': { stage: 'nao-iniciada' } }),
    }, rpg)
    g.state.profile.de.escrita.demonstrado = 2
    g.state.profile.fr = emptyLangProfile()
    g.state.profile.fr.fala.demonstrado = 1
    g.state.diary = addDiaryEntry(g.state.diary, {
      id: 'pista:strasbourg-livro', city: 'freiburg', targetCity: 'strasbourg', kind: 'viagem',
      title: 'Livro raro', detail: 'Henri espera o livro na Maison Kammerzell.', resolved: false,
    }, 1_700_000_000_000)

    const diarioAntes = structuredClone(g.state.diary)
    const ordersAntes = structuredClone(g.state.orders)
    const discoveriesAntes = structuredClone(g.state.discoveries)
    const profileAntes = structuredClone(g.state.profile)
    const evidenceAntes = structuredClone(g.state.evidence)
    const vocabAntes = structuredClone(g.state.vocab)
    const itensAntes = { ...g.state.hero.items }
    const friendsAntes = { ...g.state.hero.friends }
    const collectionAntes = [...g.state.hero.collection]
    const relogioAntes = agoraJogo(g.state)

    const circuito = ['strasbourg', 'kyoto', 'cairo', 'xian', 'freiburg']
    for (const to of circuito) {
      expect(travel(g.state.hero, world, to).ok, `perna até ${to}`).toBe(true)
    }
    expect(g.state.hero.city).toBe('freiburg')
    expect(g.state.hero.money).toBe(0)
    expect(agoraJogo(g.state)).toBe(relogioAntes)
    expect(g.state.diary).toEqual(diarioAntes)
    expect(g.state.orders).toEqual(ordersAntes)
    expect(g.state.discoveries).toEqual(discoveriesAntes)
    expect(g.state.profile).toEqual(profileAntes)
    expect(g.state.evidence).toEqual(evidenceAntes)
    expect(g.state.vocab).toEqual(vocabAntes)
    expect(g.state.hero.items).toEqual(itensAntes)
    expect(g.state.hero.friends).toEqual(friendsAntes)
    expect(g.state.hero.collection).toEqual(collectionAntes)
    // Procedência limpa: só o registro da viagem, sem cortesia/passagem de prática
    const prov = g.state.hero.itemProvenance?.['bilhete-trem'] ?? []
    expect(prov.length).toBe(circuito.length)
    expect(prov.every(p => p.story.startsWith('Viagem de trem para'))).toBe(true)
  })

  it('fatos canônicos do trem refletem viagem gratuita e instantânea (minutes 0, priceCents 0)', () => {
    for (const id of ['freiburg:hauptbahnhof-trem', 'strasbourg:gare-trem-freiburg']) {
      const intent = CANONICAL_KNOWLEDGE.intents.find(i => i.intentId === id)!
      expect(intent.fact.data).toMatchObject({ minutes: 0, priceCents: 0 })
      for (const level of LEVELS) {
        const texto = intent.fact.text[level]!
        expect(texto.target.length).toBeGreaterThan(0)
        expect(texto.pt.length).toBeGreaterThan(0)
        expect(texto.pt).toMatch(/gratuit|de graça/i)
        expect(texto.pt).toMatch(/instantâne|na hora/i)
        expect(texto.pt).not.toMatch(/19,90|80 minutos/)
        expect(texto.target).not.toMatch(/19,90|80 Minuten|80 minutes/)
      }
    }
    const bilhete = rpg.items.find(i => i.id === 'bilhete-trem')!
    expect(bilhete.utility).toMatch(/gratuit/i)
    expect(bilhete.utility).not.toMatch(/compra/i)
  })
})

describe('catálogo de dicas CEFR de estação (#597)', () => {
  it('catálogo validado: 5 cidades × 3 níveis, ≥ 4 dicas por conjunto (≥ 60), ids únicos e campos completos', () => {
    expect(validarDicasViagem(DICAS_VIAGEM, CIDADES_DICAS)).toEqual([])
    expect(DICAS_VIAGEM.length).toBeGreaterThanOrEqual(60)
    expect(new Set(DICAS_VIAGEM.map(d => d.id)).size).toBe(DICAS_VIAGEM.length)
    for (const c of CIDADES_DICAS) {
      for (const level of LEVELS) {
        expect(dicasPara(DICAS_VIAGEM, c.cityId, level).length).toBeGreaterThanOrEqual(4)
      }
    }
  })

  it('romanização obrigatória e válida: ja em kana, zh em pinyin com tons, arz em latim com frase RTL', () => {
    const KANA = /[぀-ヿ]/
    const TONS = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/
    const CJK = /[㐀-鿿]/
    const ARABE = /[؀-ۿ]/
    for (const d of DICAS_VIAGEM) {
      if (d.lang === 'ja') {
        expect(d.reading, d.id).toBeTruthy()
        expect(KANA.test(d.reading!), d.id).toBe(true)
        expect(CJK.test(d.reading!), `${d.id}: leitura sem kanji`).toBe(false)
      } else if (d.lang === 'zh') {
        expect(d.reading, d.id).toBeTruthy()
        expect(TONS.test(d.reading!), `${d.id}: pinyin marcado por tons`).toBe(true)
        expect(CJK.test(d.reading!), `${d.id}: leitura sem hanzi`).toBe(false)
      } else if (d.lang === 'arz') {
        expect(d.reading, d.id).toBeTruthy()
        expect(ARABE.test(d.reading!), `${d.id}: transliteração latina`).toBe(false)
        expect(/[A-Za-z]/.test(d.reading!), d.id).toBe(true)
        expect(ARABE.test(d.phrase), `${d.id}: frase em escrita árabe`).toBe(true)
      }
    }
  })

  it('validador pega problemas: cobertura faltante, leitura ausente, idioma trocado e id duplicado', () => {
    const base = DICAS_VIAGEM[0]
    const semJa = DICAS_VIAGEM.filter(d => !(d.cityId === 'kyoto' && d.level === 'A1'))
    expect(validarDicasViagem(semJa, CIDADES_DICAS).some(i => i.includes('kyoto/A1'))).toBe(true)
    const semLeitura: DicaViagem = { ...DICAS_VIAGEM.find(d => d.lang === 'ja')!, id: 'x-sem-leitura', reading: undefined }
    expect(validarDicasViagem([semLeitura], CIDADES_DICAS).some(i => i.includes('kana'))).toBe(true)
    const langErrada: DicaViagem = { ...base, id: 'x-lang', lang: 'fr' }
    expect(validarDicasViagem([langErrada], CIDADES_DICAS).some(i => i.includes('não bate'))).toBe(true)
    expect(validarDicasViagem([base, base], CIDADES_DICAS).some(i => i.includes('duplicado'))).toBe(true)
  })

  it('anti-repetição: não repete enquanto houver outra não exibida; ao reiniciar o ciclo nunca repete em sequência', () => {
    for (const c of CIDADES_DICAS) {
      for (const level of LEVELS) {
        const pool = dicasPara(DICAS_VIAGEM, c.cityId, level)
        let hist: HistoricoDicas = {}
        const vistas: string[] = []
        for (let i = 0; i < pool.length * 2; i++) {
          const r = proximaDica(DICAS_VIAGEM, c.cityId, level, hist)
          expect(r.dica, `${c.cityId}/${level} passo ${i}`).not.toBeNull()
          hist = r.historico
          vistas.push(r.dica!.id)
        }
        // Primeiro ciclo: todas as dicas distintas, cobrindo o conjunto inteiro
        expect(new Set(vistas.slice(0, pool.length)).size).toBe(pool.length)
        expect(vistas.slice(0, pool.length).sort()).toEqual(pool.map(d => d.id).sort())
        // Segundo ciclo: mesma cobertura, sem repetição em sequência na virada
        expect(vistas.slice(pool.length).sort()).toEqual(pool.map(d => d.id).sort())
        expect(vistas[pool.length]).not.toBe(vistas[pool.length - 1])
        for (let i = 1; i < vistas.length; i++) expect(vistas[i]).not.toBe(vistas[i - 1])
      }
    }
  })

  it('exibir/salvar dica nunca cria Evidence nem incrementa demonstrado; salvamento deduplicado no VocabStore', () => {
    const { content, map } = world.cities.kyoto
    const g = newGame(content, map, 'A1', { now: 1000 }, rpg)
    const evidenceAntes = structuredClone(g.state.evidence)
    const profileAntes = structuredClone(g.state.profile)
    let hist: HistoricoDicas = {}
    const store = g.state.vocab
    for (let i = 0; i < 8; i++) {
      const r = proximaDica(DICAS_VIAGEM, 'kyoto', 'A1', hist)
      hist = r.historico
      salvarPalavraDaDica(store, r.dica!, 1000 + i)
    }
    expect(g.state.evidence).toEqual(evidenceAntes)
    expect(g.state.profile).toEqual(profileAntes)
    for (const lang of Object.values(g.state.profile)) {
      for (const skill of Object.values(lang)) expect(skill.demonstrado).toBe(0)
    }
    // Uma entrada por palavra, fonte 'estacao', sem contadores de produção
    const comVocab = dicasPara(DICAS_VIAGEM, 'kyoto', 'A1').filter(d => d.vocab)
    expect(Object.keys(store.entries)).toHaveLength(comVocab.length)
    for (const d of comVocab) {
      const e = store.entries[vocabKey(d.lang, d.vocab!.term)]
      expect(e, d.id).toBeDefined()
      expect(e.saved).toBe(true)
      expect(e.heard).toBe(0)
      expect(e.said).toBe(0)
      expect(e.recuperacoes).toBe(0)
      expect(e.encontros.every(x => x.fonte === 'estacao')).toBe(true)
    }
    // Deduplicação: salvar de novo com o mesmo instante não duplica entrada nem encontro
    const d = comVocab[0]
    const antes = Object.keys(store.entries).length
    salvarPalavraDaDica(store, d, 1000)
    expect(Object.keys(store.entries)).toHaveLength(antes)
    // Persistência retrocompatível: normalizeVocabStore preserva a fonte 'estacao'
    const round = normalizeVocabStore(JSON.parse(JSON.stringify(store)))
    const e = round.entries[vocabKey(d.lang, d.vocab!.term)]
    expect(e.encontros[0].fonte).toBe('estacao')
    expect(e.saved).toBe(true)
  })

  it('honestidade de áudio: sem fala real declarada ou sem clipe no manifesto, nunca habilita áudio', () => {
    // Nenhuma dica do catálogo declara áudio sem fala real gravada correspondente.
    for (const d of DICAS_VIAGEM) {
      expect(audioDaDica(d, new Set())).toBeNull()
    }
    const fake: DicaViagem = {
      id: 'fake-audio', cityId: 'freiburg', lang: 'de', level: 'A1',
      phrase: 'Hallo!', pt: 'Olá!', context: 'Cumprimento na estação.',
      audioLine: { who: 'hug', de: 'Hallo!' },
    }
    const id = clipId(fake.audioLine!)
    expect(audioDaDica(fake, new Set())).toBeNull()
    expect(audioDaDica(fake, new Set(['outro-clipe']))).toBeNull()
    expect(audioDaDica(fake, new Set([id]))).toEqual({ clipId: id, who: 'hug', de: 'Hallo!' })
  })
})
