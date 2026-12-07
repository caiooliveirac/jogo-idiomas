// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AHWA } from '../content/cairo-ahwa.ts'
import { cairo } from '../content/cairo.ts'
import { LEVELS } from './types.ts'

describe('missão ahwa', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-ahwa.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(AHWA.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(AHWA[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id]).toBeDefined()
        expect(AHWA[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = cairo.npcs.find(x => x.id === 'sayyid')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('sayyid_ahwa')
  })
  it('fecha o dia na ahwa: grava sayyid:ahwa, dá o شاي e termina (effect fim) nos três níveis', () => {
    for (const n of LEVELS) {
      const fim = AHWA[n].sayyid_ahwa_shai.choices.find(c => c.ok)!
      expect(fim.set).toContain('sayyid:ahwa')
      expect(fim.effect).toBe('fim')
      expect(fim.reward?.item).toBe('shai')
    }
    expect(cairo.memoria).toContain('sayyid:')
  })
})
