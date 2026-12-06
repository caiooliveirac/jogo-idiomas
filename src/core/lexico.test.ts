import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { duplicadas, estreiasCurtas, lacunas, lerFreq, lerLemas, mapa, parecida, palavras, postoDe, regua, resumo, type Base, type Freq } from './lexico.ts'
import type { CityContent, Dialog } from './types.ts'
import { revSemPalavra } from './rev.ts'

const freq: Freq = new Map([['das', 1], ['boot', 900], ['ist', 2], ['rot', 400], ['danke', 150], ['ja', 30], ['hier', 60], ['ich', 5], ['nehme', 300]])
const vazio: Base = { antigos: {}, nomes: {}, excecoes: [] }
const cidade = (dialogo: Dialog): CityContent => ({
  id: 't', name: 'Teste', lang: 'de', speakers: { ana: 'Ana', eva: 'Eva' }, npcs: [], intro: '',
  dialog: { A1: dialogo, A2: {}, B1: {} },
  barks: { A1: { wie_bitte: { who: 'ana', de: 'Wie bitte?', pt: '' } } } as CityContent['barks'], tuning: {} as CityContent['tuning'],
  lexicon: [{ de: 'das Boot', pt: 'o barco', re: 'Boot' }, { de: 'der Zimt', pt: 'a canela', re: 'Zimt' }],
  helpers: { repeat: '', slow: '' },
})
const boa: Dialog = {
  a: { lines: [{ who: 'ana', de: 'Das Boot ist rot.', pt: '' }], choices: [{ de: 'Ja!', pt: '', ok: true, producoes: ['Das Boot ist rot.'] }] },
  b: { lines: [{ who: 'ana', de: 'Hier ist das Boot. Zimt?', pt: '' }], choices: [{ de: 'Danke!', pt: '', ok: true, producoes: ['Ich nehme das Boot.'] }] },
}
const regras = (d: Dialog, base = vazio) => regua([cidade(d)], { de: freq }, base).map(a => `${a.no}:${a.regra}`)

describe('régua de autoria', () => {
  it('cena que cabe no nível, recicla palavra-alvo e pede fala própria passa', () => {
    expect(regras(boa)).toEqual([])
  })
  it('acusa fala longa, palavra rara sem glosa, falta de reencontro e falta de fala própria', () => {
    const ruim: Dialog = {
      ...boa,
      c: { lines: [{ who: 'ana', de: 'Das ist das ist das ist das ist das Hefeteig.', pt: '' }], choices: [{ de: 'Ja!', pt: '', ok: true }] },
    }
    expect(regras(ruim)).toEqual(['c:fala-longa', 'c:rara-sem-glosa', 'c:sem-reencontro', 'c:sem-fala-propria'])
  })
  it('palavra do lexicon e nome próprio não contam como raros', () => {
    const d: Dialog = { ...boa, c: { lines: [{ who: 'ana', de: 'Ana! Zimt! Das Boot!', pt: '' }], choices: [] } }
    expect(regras(d)).toEqual([])
  })
  it('nó antigo e exceção com motivo não reprovam', () => {
    const ruim: Dialog = { ...boa, c: { lines: [{ who: 'ana', de: 'Hefeteig!', pt: '' }], choices: [] } }
    expect(regras(ruim, { ...vazio, antigos: { t: ['c'] } })).toEqual([])
    expect(regras(ruim, { ...vazio, excecoes: [{ cidade: 't', no: 'c', regra: 'rara-sem-glosa', motivo: 'x' }, { cidade: 't', no: 'c', regra: 'sem-reencontro', motivo: 'x' }] })).toEqual([])
  })
  it('resumo conta em quantas cenas e vozes cada palavra-alvo aparece e se o jogador a diz', () => {
    const r = resumo(cidade(boa), 'A1', freq)
    expect(r.alvos).toEqual([{ palavra: 'das Boot', cenas: 2, vozes: 1, dita: true }, { palavra: 'der Zimt', cenas: 1, vozes: 1, dita: false }])
    expect(r.cobertura).toBe(100)
  })
  it('separa palavras com elisão e hífen', () => {
    expect(palavras('L’eau, dis-moi !')).toEqual(['l', 'eau', 'dis-moi'])
  })
  it('conteúdo real: todo nó novo de toda cidade respeita a régua', () => {
    const ler = (f: string) => readFileSync(new URL(`../../scripts/dados/${f}`, import.meta.url), 'utf8')
    const base = JSON.parse(ler('regua-base.json')) as Base
    const cidades = Object.values(world.cities).map(c => c.content)
    const freqs = Object.fromEntries([...new Set(cidades.map(c => c.lang))].map(l => [l, lerFreq(ler(`freq-${l}.txt`))]))
    const achados = regua(cidades, freqs, base).map(a => `${a.cidade} ${a.nivel} ${a.no} · ${a.regra}: ${a.detalhe}`)
    expect(achados, 'rode `npm run lexico` para ver a regra e como resolver').toEqual([])
    for (const e of base.excecoes) expect(e.motivo.length, `exceção sem motivo: ${e.no}`).toBeGreaterThan(10)
    expect(cidades.flatMap(c => duplicadas(c).map(d => `${c.id}: ${d}`)), 'junte as entradas repetidas do lexicon numa só').toEqual([])
    expect(cidades.flatMap(c => revSemPalavra(c).map(f => `${c.id}: ${f}`)), 'flag rev: precisa de uma palavra do lexicon').toEqual([])
    expect(estreiasCurtas(cidades, base).map(e => `${e.cidade} ${e.nivel} · ${e.palavra}: ${e.aparicoes} aparição(ões)`), 'palavra nova estreia com 3 aparições no nível: rode `npm run lexico`').toEqual([])
    for (const s of base.sementesAceitas ?? []) expect(s.motivo.length, `semente aceita sem motivo: ${s.palavra}`).toBeGreaterThan(10)
  })
})

describe('mapa de vocabulário', () => {
  const tres: Dialog = {
    ...boa,
    c: { lines: [{ who: 'eva', de: 'Das Boot! Das Boot ist hier.', pt: '' }, { who: 'eva', de: 'Ja, das Boot.', pt: '' }], choices: [] },
  }
  it('conta encontros, vozes e dose por palavra-alvo e sabe se o jogador a diz', () => {
    const m = mapa(cidade(tres), 'A1', freq)
    expect(m.map(p => p.palavra)).toEqual(['der Zimt', 'das Boot'])
    expect(m[1]).toMatchObject({ encontros: 4, vozes: 2, dita: true, pedida: true, volta: false, dose: 'broto', posto: 900, cenas: ['a', 'b', 'c'] })
    expect(m[0]).toMatchObject({ encontros: 1, escolhas: 0, dita: false, pedida: false, dose: 'semente', posto: undefined })
  })
  it('palavra nova precisa estrear com 3 aparições no nível; antiga e exceção com motivo ficam de fora', () => {
    const c = cidade(tres)
    expect(estreiasCurtas([c], vazio)).toEqual([])
    const base: Base = { ...vazio, palavrasAntigas: { t: ['das Boot'] } }
    expect(estreiasCurtas([c], base)).toEqual([{ cidade: 't', nivel: 'A1', palavra: 'der Zimt', aparicoes: 1 }])
    expect(estreiasCurtas([c], { ...base, sementesAceitas: [{ cidade: 't', palavra: 'der Zimt', motivo: 'só no cardápio' }] })).toEqual([])
    expect(estreiasCurtas([c], { ...vazio, palavrasAntigas: { t: ['der Zimt'] } })).toEqual([])
  })
  it('reconhece palavra parecida com o português sem confundir artigo com começo de palavra', () => {
    expect(parecida('la musique', 'a música')).toBe(true)
    expect(parecida('der Doktor', 'o doutor')).toBe(true)
    expect(parecida('langsamer', 'mais devagar')).toBe(false)
    expect(parecida('die Tüte', 'o saquinho')).toBe(false)
  })
  it('acha o posto de palavra com ß, que a lista grafa com ss', () => {
    expect(postoDe(new Map([['heissen', 165]]), 'heißen')).toBe(165)
  })
  it('lacunas: conta lemas diferentes e lista só palavras de conteúdo que faltam do núcleo', () => {
    const lemas = lerLemas('das F\nist F\ngehen V\nboot N\nZeit N\n')
    const f: Freq = new Map([['das', 1], ['ist', 2], ['gehen', 3], ['geht', 3], ['boot', 4], ['zeit', 5]])
    const l = lacunas(cidade(boa), 'A1', f, lemas, 5)
    expect(l).toMatchObject({ presentes: 3, n: 5, faltam: ['gehen', 'Zeit'] })
    expect(l.distintos).toBeGreaterThan(3)
  })
  it('acusa entrada repetida ou que disputa a mesma palavra no lexicon', () => {
    const c = cidade(boa)
    c.lexicon = [...c.lexicon, { de: 'das Boot', pt: 'o barco', re: 'Boot' }, { de: 'der Opa', pt: 'o vovô', re: 'Opa' }, { de: 'der Papa / der Opa', pt: '', re: 'Papa|Opa' }]
    expect(duplicadas(c)).toEqual(['"das Boot" aparece duas vezes', '"der Opa" e "der Papa / der Opa" casam a mesma palavra'])
  })
})

// Missão #200: a meta de dose de Freiburg (8+ encontros escritos) não pode regredir em nenhum nível.
describe('dose de encontros de Freiburg (missão #200)', () => {
  const freqDe = lerFreq(readFileSync(new URL('../../scripts/dados/freq-de.txt', import.meta.url), 'utf8'))
  const freiburg = world.cities.freiburg.content
  const META = { A1: 25, A2: 28, B1: 30 } as const
  for (const nivel of ['A1', 'A2', 'B1'] as const) {
    it(`${nivel}: semente <= 12, firme >= ${META[nivel]}, nada preso numa voz só e tudo volta com rev:`, () => {
      const m = mapa(freiburg, nivel, freqDe)
      const dose = (d: string) => m.filter(p => p.dose === d).length
      expect(dose('semente')).toBeLessThanOrEqual(12)
      expect(dose('firme')).toBeGreaterThanOrEqual(META[nivel])
      // Palavra vista uma vez só neste nível (ex.: vazada de outro nível sem reencontro): não pode.
      expect(m.filter(p => p.encontros === 1).map(p => p.palavra)).toEqual([])
      expect(m.filter(p => p.encontros >= 2 && p.vozes < 2).map(p => p.palavra)).toEqual([])
      expect(m.filter(p => !p.volta).map(p => p.palavra)).toEqual([])
    })
  }
})

describe('Wanderbuch e mural do quarto (missão #200)', () => {
  it('textDe base e de toda variante casam com 2+ palavras-alvo de freiburg.lexicon', () => {
    const freiburg = world.cities.freiburg.content
    const quarto = world.cities.freiburg.map.interiors?.find(i => i.id === 'quarto-heroi')
    expect(quarto).toBeDefined()
    for (const id of ['quarto-wanderbuch', 'quarto-mural']) {
      const f = quarto!.fixtures.find(x => x.interaction?.kind === 'inspect' && x.interaction.id === id)
      const p = (f?.interaction as { payload?: { textDe?: string; variants?: { textDe?: string }[] } } | undefined)?.payload
      expect(p?.textDe, id).toBeTruthy()
      for (const texto of [p!.textDe!, ...(p!.variants ?? []).map(v => v.textDe ?? '')]) {
        const achadas = freiburg.lexicon.filter(w => new RegExp(w.re, 'i').test(texto))
        expect(achadas.length, `${id}: ${texto}`).toBeGreaterThanOrEqual(2)
      }
    }
  })
})
