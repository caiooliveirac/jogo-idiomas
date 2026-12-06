import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { has, newGame, openDialogNode } from './game.ts'
import { revEscritas, revSemPalavra, sortearRev } from './rev.ts'
import { DAY_MS, emptyVocabStore, review, saveWord } from './vocab.ts'

const t0 = new Date(2026, 11, 7, 9, 0).getTime()
const ouvir = (store: ReturnType<typeof emptyVocabStore>, termo: string, now: number) =>
  saveWord(store, { lang: 'de', termo, pt: '', contexto: 'A1 cena', fonte: 'dialogo', now, saved: false })

describe('palavra que volta (flags rev:)', () => {
  it('o conteúdo real só usa rev: com palavra do lexicon', () => {
    expect(revEscritas(freiburg)).toContain('rev:tüte')
    expect(revSemPalavra(freiburg)).toEqual([])
    expect(revSemPalavra({ ...freiburg, lexicon: freiburg.lexicon.filter(w => w.de !== 'die Tüte') })).toEqual(['rev:tüte'])
  })
  it('sorteia só palavra vista em outro dia, ainda não lembrada, e que tem fala escrita', () => {
    const v = emptyVocabStore()
    ouvir(v, 'die Tüte', t0)
    ouvir(v, 'der Bahnhof', t0) // palavra sem fala `rev:` em Freiburg (das Gitter passou a ter `rev:gitter`)
    expect(sortearRev(v, freiburg, t0 + 3_600_000)).toEqual([])
    expect(sortearRev(v, freiburg, t0 + DAY_MS)).toEqual(['rev:tüte'])
    review(v, 'die Tüte', 'recuperou', { lang: 'de', now: t0 + DAY_MS })
    review(v, 'die Tüte', 'recuperou', { lang: 'de', now: t0 + 3 * DAY_MS })
    expect(sortearRev(v, freiburg, t0 + 9 * DAY_MS)).toEqual([])
  })
  it('no dia seguinte a Frau Hug traz a Tüte de volta e a resposta que a pede aparece junto', () => {
    const v = emptyVocabStore()
    ouvir(v, 'die Tüte', t0)
    const g = newGame(freiburg, freiburgMapa, 'A1', { vocab: v, now: t0 + DAY_MS })
    expect(has(g.state, 'rev:tüte')).toBe(false)
    expect(openDialogNode(g, 'hug_dia', 'hug')).toBe(true)
    expect(g.state.shown.map(l => l.de)).toContain('Heute mit Tüte?')
    // Ouvir a fala registra novo encontro, mas a palavra segue valendo até o fim do dia.
    expect(has(g.state, 'rev:tüte')).toBe(true)
    expect(has(g.state, 'rev:brot')).toBe(false)
  })
  it('sem nada pendente o ritual fica como era', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: t0 })
    openDialogNode(g, 'hug_dia', 'hug')
    expect(g.state.shown.some(l => /Tüte|Brot/.test(l.de))).toBe(false)
  })
})
