// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SOUK } from '../content/cairo-souk.ts'
import { cairo } from '../content/cairo.ts'
import { LEVELS } from './types.ts'

describe('missão souk', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-souk.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(SOUK.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(SOUK[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id]).toBeDefined()
        expect(SOUK[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = cairo.npcs.find(x => x.id === 'nadia')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('nadia_souk')
  })
  it('a saída certa grava nadia:souk e fecha com xp + amiga + cultura (sem item, nunca fim)', () => {
    for (const n of LEVELS) {
      const escolhas = Object.values(SOUK[n]).flatMap(no => no.choices)
      const finais = escolhas.filter(c => c.ok && !c.info && !c.next)
      expect(finais.length).toBeGreaterThan(0)
      for (const c of finais) {
        expect(c.set).toContain('nadia:souk')
        expect(c.effect).toBe('fechar')
        expect(c.reward).toEqual({ xp: 10, friend: 'Nadia', stat: { cultura: 1 } })
        expect(c.producoes?.length).toBeGreaterThanOrEqual(2)
      }
      expect(escolhas.some(c => c.effect === 'fim')).toBe(false)
    }
  })
  it('toda errada reformula com a forma certa na boca da Nadia; toda cena tem curiosidade', () => {
    for (const n of LEVELS) for (const no of Object.values(SOUK[n])) {
      expect(no.choices[0].ok).toBe(false)
      expect(no.choices.some(c => c.ok && c.info)).toBe(true)
      const certa = no.choices.find(c => c.ok && !c.info)!
      const formas = [...(certa.producoes ?? []), certa.de]
      for (const c of no.choices.filter(c => !c.ok)) {
        const boca = (c.reply ?? []).filter(l => l.who === 'nadia').map(l => l.de).join(' ')
        expect(formas.some(f => boca.includes(f)), `${n} ${c.de}`).toBe(true)
      }
    }
  })
})
