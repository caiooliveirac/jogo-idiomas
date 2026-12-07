// Currículo × conteúdo de Freiburg (zona da cidade, 07/12/2026). Saiu de curriculo.test.ts, onde cada
// cidade acrescentava o seu bloco no fim do mesmo arquivo e as missões em paralelo colidiam ali.
import { describe, expect, it } from 'vitest'
import { CURRICULOS, itemCurriculo, NORTE_COBRADO } from '../content/curriculo/index.ts'
import { validarCurriculo } from './curriculo.ts'
import { FICHAS_FREIBURG, PERCURSO_DE } from '../content/conversa/freiburg.ts'

describe('alemão na conversa livre de Freiburg (#364)', () => {
  it('versão de-2026.12.4, objetos das fichas viram itens lex com fonte jogo-freiburg e o norte de Freiburg segue cobrado', () => {
    expect(CURRICULOS.de.versao).toBe('de-2026.12.4')
    for (const lema of ['Brezel', 'Nusszopf', 'Tüte', 'Kaffee', 'Fahrrad', 'Holz', 'Werkzeug', 'Boot', 'Uhr',
      // #420: Frau Yilmaz, Martina Seidel e Dr. Lenz
      'Apfel', 'Birne', 'Traube', 'Markt', 'Stammtisch', 'Saft', 'Rätsel', 'Kamm', 'Maß', 'Archiv', 'Buch', 'Schild']) {
      const it = itemCurriculo(`de.lex.${lema}`)
      expect(it?.fontes[0].fonte, lema).toBe('jogo-freiburg')
      expect(it?.formas, lema).toContain(lema)
    }
    expect(validarCurriculo(CURRICULOS.de)).toEqual([])
    expect(NORTE_COBRADO).toEqual(expect.arrayContaining(['kyoto', 'freiburg', 'xian']))
  })
  it('percurso e ofertas só citam ids do currículo de alemão', () => {
    const ids = new Set(CURRICULOS.de.itens.map(i => i.id))
    const citados = [...PERCURSO_DE.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos]), ...Object.values(FICHAS_FREIBURG).flatMap(f => (f.oferece ?? []).flatMap(o => o.exige))]
    expect(citados.filter(id => !ids.has(id))).toEqual([])
  })
  it('#420: todo objeto à vista de Yilmaz, Seidel e Lenz tem item de.lex com o substantivo (e o plural de Äpfel/Bücher)', () => {
    for (const f of ['yilmaz', 'seidel', 'lenz'].map(id => FICHAS_FREIBURG[id])) for (const o of f.objetos) {
      const lema = o.orig.split(' ').at(-1)!
      expect(itemCurriculo(`de.lex.${lema}`)?.formas, `${f.id}: ${lema}`).toContain(lema)
    }
    expect(itemCurriculo('de.lex.Apfel')?.formas).toEqual(['Apfel', 'Äpfel'])
    expect(itemCurriculo('de.lex.Buch')?.formas).toEqual(['Buch', 'Bücher'])
    expect(CURRICULOS.de.itens.filter(i => i.id.startsWith('de.lex.')).length).toBe(21)
  })
})
