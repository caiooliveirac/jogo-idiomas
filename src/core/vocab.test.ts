// Testes determinísticos do serviço universal de vocabulário e integração com lexicon.ts.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { freiburg } from '../content/freiburg.ts'
import { strasbourg } from '../content/strasbourg.ts'
import {
  DAY_MS, emptyVocabStore, lexToVocab, lookup, mergeVocab,
  normalizeTerm, normalizeVocabStore, paraReencontrar, retencaoEstimada, review, saveWord, vocabKey, vocabToLex, dueWords,
} from './vocab.ts'
import { mergeLex, noteChoice, noteHeard, noteSaid, toReview, type Lex } from './lexicon.ts'

describe('vocabulário universal: deduplicação e histórico', () => {
  it('deduplica caixa, artigo e espaços mantendo histórico de encontros por idioma', () => {
    const store = emptyVocabStore()
    const t0 = 1_700_000_000_000

    expect(normalizeTerm('  das Boot! ', 'de')).toBe('boot')
    expect(normalizeTerm('EIN BOOT', 'de')).toBe('boot')
    expect(normalizeTerm('die   Tüte', 'de')).toBe('tüte')
    expect(normalizeTerm('l’allemand', 'fr')).toBe('allemand')
    expect(normalizeTerm('le croissant', 'fr')).toBe('croissant')

    saveWord(store, { lang: 'de', termo: 'Boot', pt: 'o barco', contexto: 'A1 grito', fonte: 'dialogo', now: t0 })
    saveWord(store, { lang: 'de', termo: '  das   BOOT! ', pt: 'o barco', contexto: 'A1 lena_oi', fonte: 'desafio', now: t0 + 1000 })
    saveWord(store, { lang: 'de', termo: 'ein Boot', contexto: 'quest freiburg', fonte: 'quest', now: t0 + 2000 })
    // Mesmo termo em inglês não colide com alemão
    saveWord(store, { lang: 'en', termo: 'the boot', pt: 'a bota', contexto: 'en quest', fonte: 'quest', now: t0 })

    expect(Object.keys(store.entries)).toEqual(['de:boot', 'en:boot'])
    const deBoot = store.entries[vocabKey('de', 'Boot')]
    // Prefere forma com artigo canônico
    expect(deBoot.termo).toBe('das BOOT')
    expect(deBoot.encontros).toHaveLength(3)
    expect(deBoot.encontros.map(e => e.fonte)).toEqual(['dialogo', 'desafio', 'quest'])
  })

  it('preserva trema/acentos distintos na chave para não colidir palavras diferentes em alemão', () => {
    expect(normalizeTerm('schon', 'de')).not.toBe(normalizeTerm('schön', 'de'))
    expect(vocabKey('de', 'die Tüte')).toBe('de:tüte')
  })
})

describe('agendamento espaçado: só recuperação genuína avança o intervalo', () => {
  it('reconheceu-assistido não avança intervalo nem due; recuperou avança; errou reseta', () => {
    const store = emptyVocabStore()
    const t0 = 1_700_000_000_000
    saveWord(store, { lang: 'de', termo: 'die Tüte', pt: 'o saquinho', contexto: 'A1 hug_tuete', fonte: 'desafio', now: t0 })

    const e0 = store.entries['de:tüte']
    expect(e0.intervaloDias).toBe(0)
    expect(e0.due).toBe(t0)

    // Reconhecimento assistido (múltiplas vezes) NÃO avança intervalo nem empurra due
    review(store, 'Tüte', 'reconheceu-assistido', { lang: 'de', now: t0 + 1000 })
    review(store, 'die Tüte', 'reconheceu-assistido', { lang: 'de', now: t0 + 2000 })
    expect(e0.reconhecimentos).toBe(2)
    expect(e0.recuperacoes).toBe(0)
    expect(e0.intervaloDias).toBe(0)
    expect(e0.due).toBe(t0)
    expect(dueWords(store, { lang: 'de', now: t0 + 2000 }).map(x => x.key)).toContain('de:tüte')

    // Primeira recuperação genuína avança para 1 dia
    const t1 = t0 + 3000
    review(store, 'die Tüte', 'recuperou', { lang: 'de', now: t1 })
    expect(e0.recuperacoes).toBe(1)
    expect(e0.intervaloDias).toBe(1)
    expect(e0.due).toBe(t1 + 1 * DAY_MS)
    expect(dueWords(store, { lang: 'de', now: t1 + 1000 })).toHaveLength(0)

    // Segunda recuperação genuína avança ainda mais (>= 2 dias)
    const t2 = t1 + 1 * DAY_MS
    review(store, 'Tüte', 'recuperou', { lang: 'de', now: t2 })
    expect(e0.intervaloDias).toBeGreaterThanOrEqual(2)
    expect(e0.due).toBe(t2 + e0.intervaloDias * DAY_MS)

    // Erro reseta intervalo para 0 e vence imediatamente
    const t3 = t2 + 1000
    review(store, 'die Tüte', 'errou', { lang: 'de', now: t3 })
    expect(e0.erros).toBe(1)
    expect(e0.intervaloDias).toBe(0)
    expect(e0.due).toBe(t3)
    expect(dueWords(store, { lang: 'de', now: t3 })).toHaveLength(1)
  })
})

describe('lookup com significado no lexicon e áudio existente no manifesto', () => {
  const manifest = JSON.parse(readFileSync(join(process.cwd(), 'public/voz/manifest.json'), 'utf8')) as {
    clips: Array<{ id: string; file: string; de: string }>
  }
  const manifestIds = new Set(manifest.clips.map(c => c.id))

  it('encontra significado e clipe de áudio já presente em public/voz/manifest.json', () => {
    const termos = ['die Brezel', 'Tüte', 'Boot', 'Schiffle', 'rote', 'links', 'Laugenstange', 'Nusszopf']
    for (const termo of termos) {
      const res = lookup(freiburg, termo, { manifestIds })
      expect(res.pt, `significado de ${termo}`).toBeTruthy()
      expect(res.audio, `áudio de ${termo}`).not.toBeNull()
      expect(manifestIds.has(res.audio!.clipId), `clipId ${res.audio!.clipId} no manifesto`).toBe(true)
      expect(res.audio!.file).toBe(`${res.audio!.clipId}.mp3`)
    }
  })

  it('funciona em outra cidade (Strasbourg em francês) e respeita manifestIds', () => {
    const fr = lookup(strasbourg, 'croissant')
    expect(fr.lang).toBe('fr')
    expect(fr.pt).toBe('o croissant')
    expect(fr.audio?.line.de).toMatch(/croissant/i)

    // Se o conjunto de clipes do manifesto estiver vazio, retorna audio null (sem inventar áudio)
    const semAudio = lookup(freiburg, 'die Brezel', { manifestIds: new Set() })
    expect(semAudio.pt).toBe('o pretzel')
    expect(semAudio.audio).toBeNull()
  })
})

describe('integração unificada com lexicon.ts (sem SRS paralelo)', () => {
  it('noteHeard/noteChoice/noteSaid, mergeLex, lexToVocab, vocabToLex e toReview permanecem coerentes', () => {
    const lex: Lex = {}
    noteHeard(lex, freiburg.lexicon, [{ who: 'hug', de: 'Hier, in der Tüte.', pt: 'Aqui, no saquinho.' }], 10)
    noteChoice(lex, freiburg.lexicon, [{ who: 'hug', de: 'Hier, in der Tüte.', pt: 'Aqui, no saquinho.' }], 12)
    noteSaid(lex, freiburg.lexicon, 'Das rote!', 15)

    expect(lex['die Tüte'].due).toBe(0)
    expect(lex['die Tüte'].interval).toBe(0)
    expect(toReview(lex)).toContain('die Tüte')

    const store = lexToVocab(lex, 'de', freiburg.lexicon, 1000)
    expect(store.entries['de:tüte'].pt).toBe('o saquinho')
    expect(toReview(store, 5, 1000)).toContain('die Tüte')

    // Ao recuperar 'die Tüte', sai de toReview antes do vencimento em ambos formatos
    review(store, 'die Tüte', 'recuperou', { lang: 'de', now: 1000 })
    expect(toReview(store, 5, 2000)).not.toContain('die Tüte')
    const projected = vocabToLex(store, 'de')
    expect(projected['die Tüte'].due).toBe(1000 + DAY_MS)
    expect(toReview(projected, 5, 2000)).not.toContain('die Tüte')

    // Depois do vencimento volta para toReview (inclusive após múltiplas recuperações)
    expect(toReview(store, 5, 1000 + DAY_MS)).toContain('die Tüte')
    review(store, 'die Tüte', 'recuperou', { lang: 'de', now: 1000 + DAY_MS })
    const projected2 = vocabToLex(store, 'de')
    expect(projected2['die Tüte'].said).toBeGreaterThanOrEqual(2)
    expect(toReview(projected2, 5, 1000 + DAY_MS + 1000)).not.toContain('die Tüte')
    expect(toReview(projected2, 5, projected2['die Tüte'].due!)).toContain('die Tüte')

    // mergeLex e mergeVocab preservam dados sem duplicar
    const mergedLex = mergeLex(lex, { 'die Brezel': { heard: 1, understood: 1, said: 0, last: 20, due: 0, interval: 0 } })
    expect(mergedLex['die Brezel'].heard).toBe(1)
    const store2 = emptyVocabStore()
    saveWord(store2, { lang: 'de', termo: 'die Brezel', pt: 'o pretzel', contexto: 'A1 hug_oi', fonte: 'desafio', now: 2000 })
    const mergedStore = mergeVocab(store, store2)
    expect(Object.keys(mergedStore.entries)).toEqual(expect.arrayContaining(['de:tüte', 'de:brezel']))
  })
})

it('normaliza Unicode, caixa, artigo e código de idioma sem perder acentos', () => {
  expect(vocabKey(' DE ', '  DIE Tu\u0308te ')).toBe('de:tüte')
  expect(vocabKey('fr', ' L’ ALLEMAND ')).toBe('fr:allemand')
  expect(vocabKey('de', 'Tute')).not.toBe(vocabKey('de', 'Tüte'))
})

it('encontros não salvam automaticamente e consulta não muda vencimento', () => {
  const store = emptyVocabStore()
  saveWord(store, { lang: 'de', termo: 'Boot', contexto: 'grito', fonte: 'dialogo', now: 1, saved: false })
  expect(dueWords(store, { now: 10 })).toHaveLength(0)
  const e = saveWord(store, { lang: 'de', termo: 'das Boot', contexto: 'quest', fonte: 'quest', now: 10 })
  expect(dueWords(store, { now: 10 })).toEqual([e])
  review(store, e.key, 'recuperou', { now: 20 })
  const due = e.due
  saveWord(store, { lang: 'de', termo: 'BOOT', contexto: 'painel', fonte: 'quest', now: 30, saved: false })
  review(store, e.key, 'reconheceu-assistido', { now: 30 })
  expect(e.due).toBe(due)
})

it('migração preserva contagem de escolhas antigas sem inventar recuperação', () => {
  const e = lexToVocab({ 'das Boot': { heard: 4, understood: 3, said: 9, last: 70 } }, 'de', freiburg.lexicon, 1000).entries['de:boot']
  expect(e).toMatchObject({ heard: 4, understood: 3, said: 9, recuperacoes: 0, intervaloDias: 0, due: 1000 })
})

it('normalização de save com aliases conserva os dois históricos', () => {
  const store = emptyVocabStore()
  const e = saveWord(store, { lang: 'de', termo: 'das Boot', contexto: 'fala', fonte: 'dialogo', now: 1 })
  const alias = { ...e, termo: ' BOOT ', heard: 2, encontros: [{ t: 2, contexto: 'quest', fonte: 'quest' as const }] }
  const clean = normalizeVocabStore({ v: 1, entries: { a: e, b: alias } })
  expect(Object.keys(clean.entries)).toEqual(['de:boot'])
  expect(clean.entries['de:boot'].heard).toBe(3)
  expect(clean.entries['de:boot'].encontros).toHaveLength(2)
})

it('a projeção Lex não oferece termo não salvo nem exclui palavra vencida só por cliques anteriores', () => {
  const store = emptyVocabStore()
  saveWord(store, { lang: 'de', termo: 'die Tüte', contexto: 'fala', fonte: 'dialogo', saved: false, now: 1000 })
  const boot = saveWord(store, { lang: 'de', termo: 'das Boot', contexto: 'quest', fonte: 'quest', now: 1000 })
  boot.said = 8 // uso guiado no histórico, não recuperação
  expect(toReview(store, 10, 2000)).toEqual(['das Boot'])
  expect(toReview(vocabToLex(store), 10, 2000)).toEqual(['das Boot'])
})

it('referências de clipes reproduzíveis têm arquivo real; a busca não escolhe áudio ausente', () => {
  const root = join(process.cwd(), 'public/voz')
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')) as {
    clips: Array<{ id: string; file: string; bytes?: number; sha256?: string }>
  }
  const ready = manifest.clips.filter(c => (c.bytes ?? 0) > 0 && c.sha256)
  for (const c of ready) expect(readFileSync(join(root, c.file)).length).toBe(c.bytes)
  const manifestIds = new Set(ready.map(c => c.id))
  expect(lookup(freiburg, 'Brezel', { level: 'B1', manifestIds }).audio?.clipId).toBe('hug-zjgggl')
  expect(lookup(freiburg, 'Boot', { manifestIds }).audio).toBeNull()
})

it('migração não confunde termo legado desconhecido com uma substring do catálogo', () => {
  const store = lexToVocab({
    'das Boot': { heard: 2, understood: 1, said: 0, last: 3 },
    'das Bootshaus': { heard: 7, understood: 3, said: 1, last: 9 },
  }, 'de', freiburg.lexicon, 1000)
  expect(Object.keys(store.entries)).toEqual(['de:boot', 'de:bootshaus'])
  expect(store.entries['de:bootshaus']).toMatchObject({ termo: 'das Bootshaus', heard: 7, pt: '' })
})

describe('reencontro pelo mundo', () => {
  const t0 = 1_700_000_000_000
  const ouvir = (store: ReturnType<typeof emptyVocabStore>, termo: string, now: number, saved = false) =>
    saveWord(store, { lang: 'de', termo, pt: '', contexto: 'A1 cena', fonte: 'dialogo', now, saved })

  it('traz de volta palavra só ouvida depois de um dia, sem mexer na fila de revisão', () => {
    const store = emptyVocabStore()
    ouvir(store, 'das Boot', t0)
    ouvir(store, 'die Tüte', t0 + 2 * DAY_MS)
    expect(paraReencontrar(store, { lang: 'de', now: t0 + 2 * DAY_MS }).map(e => e.termo)).toEqual(['das Boot'])
    expect(paraReencontrar(store, { lang: 'de', now: t0 + 3 * DAY_MS }).map(e => e.termo)).toEqual(['das Boot', 'die Tüte'])
    expect(dueWords(store, { lang: 'de', now: t0 + 3 * DAY_MS })).toEqual([])
  })
  it('quem errou volta primeiro; quem já recuperou duas vezes sai da lista', () => {
    const store = emptyVocabStore()
    ouvir(store, 'das Boot', t0, true)
    ouvir(store, 'die Tüte', t0, true)
    ouvir(store, 'der Markt', t0)
    review(store, 'die Tüte', 'errou', { lang: 'de', now: t0 + DAY_MS })
    review(store, 'das Boot', 'recuperou', { lang: 'de', now: t0 + DAY_MS })
    review(store, 'das Boot', 'recuperou', { lang: 'de', now: t0 + 3 * DAY_MS })
    const lista = paraReencontrar(store, { lang: 'de', now: t0 + 9 * DAY_MS }).map(e => e.termo)
    expect(lista).toEqual(['die Tüte', 'der Markt'])
    expect(paraReencontrar(store, { lang: 'de', now: t0 + 9 * DAY_MS, limit: 1 }).map(e => e.termo)).toEqual(['die Tüte'])
    expect(paraReencontrar(store, { lang: 'fr', now: t0 + 9 * DAY_MS })).toEqual([])
  })
})

describe('mandarim (zh) no vocabulário', () => {
  it('limpa pontuação CJK nas bordas e deduplica a mesma palavra', () => {
    expect(vocabKey('zh', '谢谢！')).toBe('zh:谢谢')
    expect(vocabKey('zh', '「谢谢」。')).toBe('zh:谢谢')
    expect(vocabKey('zh', '《西安》，')).toBe('zh:西安')
    expect(vocabKey('zh', '、肉夹馍？')).toBe('zh:肉夹馍')
    expect(vocabKey('zh', '『鼓楼』')).toBe(vocabKey('zh', '鼓楼'))
    expect(normalizeTerm('你好吗？', 'zh')).toBe('你好吗')
  })
  it('pinyin não perde sílaba que parece artigo; de/fr/ja seguem iguais', () => {
    expect(vocabKey('zh', 'a yi')).toBe('zh:a yi')
    expect(vocabKey('de', 'die Tüte')).toBe('de:tüte')
    expect(vocabKey('fr', "l'eau")).toBe('fr:eau')
    expect(vocabKey('ja', 'ありがとう。')).toBe('ja:ありがとう')
  })
})

describe('endurecimento SRS: anti-cramming, intercalação e retenção estimada (#1074)', () => {
  const t0 = 1_700_000_000_000

  it('review("recuperou") antes de due não infla intervaloDias, ease nem due; após due avança normalmente', () => {
    const store = emptyVocabStore()
    const e = saveWord(store, { lang: 'de', termo: 'die Brezel', pt: 'o pretzel', contexto: 'A1 hug_oi', fonte: 'desafio', now: t0 })

    // 1ª recuperação (intervaloDias === 0): avança para 1 dia
    review(store, 'die Brezel', 'recuperou', { lang: 'de', now: t0 + 1000 })
    expect(e.intervaloDias).toBe(1)
    expect(e.ease).toBe(2.1)
    expect(e.due).toBe(t0 + 1000 + DAY_MS)
    expect(e.recuperacoes).toBe(1)
    expect(e.said).toBe(1)

    const dueAgendado = e.due
    // Cramming: 3 recuperações precoces no mesmo dia (antes de due)
    review(store, 'die Brezel', 'recuperou', { lang: 'de', now: t0 + 5_000 })
    review(store, 'die Brezel', 'recuperou', { lang: 'de', now: t0 + 60_000 })
    review(store, 'die Brezel', 'recuperou', { lang: 'de', now: dueAgendado - 1 })
    expect(e.recuperacoes).toBe(4)
    expect(e.said).toBe(4)
    expect(e.ultimo).toBe(dueAgendado - 1)
    expect(e.intervaloDias).toBe(1)
    expect(e.ease).toBe(2.1)
    expect(e.due).toBe(dueAgendado)

    // No vencimento exato (now === due): volta a avançar normalmente
    review(store, 'die Brezel', 'recuperou', { lang: 'de', now: dueAgendado })
    expect(e.intervaloDias).toBe(2)
    expect(e.ease).toBe(2.2)
    expect(e.due).toBe(dueAgendado + 2 * DAY_MS)

    // Após erro (intervaloDias volta a 0), próxima recuperação avança para 1 dia imediatamente
    const tErro = dueAgendado + 10_000
    review(store, 'die Brezel', 'errou', { lang: 'de', now: tErro })
    expect(e.intervaloDias).toBe(0)
    review(store, 'die Brezel', 'recuperou', { lang: 'de', now: tErro + 1000 })
    expect(e.intervaloDias).toBe(1)
    expect(e.due).toBe(tErro + 1000 + DAY_MS)
  })

  it('dueWords({ intercalar: true }) alterna por fonte/contexto primário mantendo prioridade interna e retrocompatibilidade', () => {
    const store = emptyVocabStore()
    // 3 palavras da mesma cena de padaria com prioridade mais alta (erros > 0)
    saveWord(store, { lang: 'de', termo: 'die Brezel', pt: 'o pretzel', contexto: 'A1 hug_oi: Eine Brezel', fonte: 'desafio', now: t0 })
    saveWord(store, { lang: 'de', termo: 'die Tüte', pt: 'o saquinho', contexto: 'A1 hug_oi: In der Tüte', fonte: 'desafio', now: t0 + 1 })
    saveWord(store, { lang: 'de', termo: 'der Nusszopf', pt: 'a trança de nozes', contexto: 'A1 hug_oi: Der Nusszopf', fonte: 'desafio', now: t0 + 2 })
    review(store, 'die Brezel', 'errou', { lang: 'de', now: t0 + 10 })
    review(store, 'die Tüte', 'errou', { lang: 'de', now: t0 + 11 })
    review(store, 'der Nusszopf', 'errou', { lang: 'de', now: t0 + 12 })

    // 2 palavras da cena do barco (sem erro)
    saveWord(store, { lang: 'de', termo: 'das Boot', pt: 'o barco', contexto: 'A1 lena_oi: Das Boot!', fonte: 'dialogo', now: t0 + 20 })
    saveWord(store, { lang: 'de', termo: 'links', pt: 'esquerda', contexto: 'A1 lena_oi: Nach links!', fonte: 'dialogo', now: t0 + 21 })

    // 1 palavra de quest do Lukas
    saveWord(store, { lang: 'de', termo: 'der Waldhonig', pt: 'o mel silvestre', contexto: 'lukas_oi', fonte: 'quest', now: t0 + 30 })

    // Sem intercalar (default): bloco homogêneo de 3 itens da padaria primeiro
    const padrao = dueWords(store, { lang: 'de', now: t0 + 100 }).map(e => e.key)
    expect(padrao.slice(0, 3)).toEqual(['de:brezel', 'de:tüte', 'de:nusszopf'])

    // Com intercalar: true -> alterna entre os 3 grupos preservando ordem de prioridade interna
    const intercalada = dueWords(store, { lang: 'de', now: t0 + 100, intercalar: true }).map(e => e.key)
    expect(intercalada).toEqual([
      'de:brezel', 'de:boot', 'de:waldhonig',
      'de:tüte', 'de:links',
      'de:nusszopf',
    ])
    // Determinismo e respeito a limit
    expect(dueWords(store, { lang: 'de', now: t0 + 100, intercalar: true, limit: 3 }).map(e => e.key))
      .toEqual(['de:brezel', 'de:boot', 'de:waldhonig'])
  })

  it('retencaoEstimada decai monotonicamente com o tempo, permanece em [0, 1] e reflete estabilidade', () => {
    const store = emptyVocabStore()
    const curta = saveWord(store, { lang: 'de', termo: 'das Boot', pt: 'o barco', contexto: 'lena_oi', fonte: 'desafio', now: t0 })
    const longa = saveWord(store, { lang: 'de', termo: 'die Brezel', pt: 'o pretzel', contexto: 'hug_oi', fonte: 'desafio', now: t0 })
    const errada = saveWord(store, { lang: 'de', termo: 'die Tüte', pt: 'o saquinho', contexto: 'hug_tuete', fonte: 'desafio', now: t0 })

    review(store, 'das Boot', 'recuperou', { lang: 'de', now: t0 }) // intervaloDias = 1
    review(store, 'die Brezel', 'recuperou', { lang: 'de', now: t0 }) // intervaloDias = 1
    review(store, 'die Brezel', 'recuperou', { lang: 'de', now: t0 + DAY_MS }) // intervaloDias = 2
    review(store, 'die Brezel', 'recuperou', { lang: 'de', now: t0 + 3 * DAY_MS }) // intervaloDias = 4
    review(store, 'die Tüte', 'errou', { lang: 'de', now: t0 }) // intervaloDias = 0, erros = 1

    const snapshot = structuredClone(curta)
    const r0 = retencaoEstimada(curta, t0)
    const r6h = retencaoEstimada(curta, t0 + 0.25 * DAY_MS)
    const r1d = retencaoEstimada(curta, t0 + DAY_MS)
    const r7d = retencaoEstimada(curta, t0 + 7 * DAY_MS)
    const r30d = retencaoEstimada(curta, t0 + 30 * DAY_MS)

    expect(curta).toEqual(snapshot) // função pura
    expect(r0).toBe(1)
    expect(r1d).toBeCloseTo(0.9, 5)
    expect(r0).toBeGreaterThan(r6h)
    expect(r6h).toBeGreaterThan(r1d)
    expect(r1d).toBeGreaterThan(r7d)
    expect(r7d).toBeGreaterThan(r30d)
    expect(r30d).toBeGreaterThan(0)
    expect(r30d).toBeLessThanOrEqual(1)

    // Maior estabilidade (intervaloDias = 4 vs 1) tem retenção mais alta após o mesmo delta de 2 dias
    expect(retencaoEstimada(longa, longa.ultimo + 2 * DAY_MS))
      .toBeGreaterThan(retencaoEstimada(curta, curta.ultimo + 2 * DAY_MS))
    // Entrada com erro decai mais rápido que entrada estabilizada
    expect(retencaoEstimada(errada, t0 + DAY_MS))
      .toBeLessThan(retencaoEstimada(curta, t0 + DAY_MS))
    // Entrada sem timestamp (legado zerado) retorna 0 para now > 0
    expect(retencaoEstimada({ intervaloDias: 0, ultimo: 0, due: 0, erros: 0 }, t0)).toBe(0)
    expect(retencaoEstimada(curta, Number.NaN)).toBe(0)
  })
})
