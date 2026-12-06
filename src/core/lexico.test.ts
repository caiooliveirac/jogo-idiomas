import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { lerFreq, palavras, regua, resumo, type Base, type Freq } from './lexico.ts'
import type { CityContent, Dialog } from './types.ts'

const freq: Freq = new Map([['das', 1], ['boot', 900], ['ist', 2], ['rot', 400], ['danke', 150], ['ja', 30], ['hier', 60], ['ich', 5], ['nehme', 300]])
const vazio: Base = { antigos: {}, nomes: {}, excecoes: [] }
const cidade = (dialogo: Dialog): CityContent => ({
  id: 't', name: 'Teste', lang: 'de', speakers: { ana: 'Ana' }, npcs: [], intro: '',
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
  })
})
