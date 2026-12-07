// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MINEN } from '../content/cairo-minen.ts'
import { cairo } from '../content/cairo.ts'
import { LEVELS } from './types.ts'

describe('missão minen', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-minen.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(MINEN.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(MINEN[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id]).toBeDefined()
        expect(MINEN[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = cairo.npcs.find(x => x.id === 'hasan')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('hasan_minen')
  })
  it('grava hasan:minen e o ʿAmm Sayyid lembra disso na ahwa (consequência entre os dois moradores)', () => {
    for (const n of LEVELS) {
      expect(MINEN[n].hasan_minen_abuya.choices.find(c => c.ok)!.set).toContain('hasan:minen')
      expect(cairo.dialog[n].sayyid_ahwa_shai.lines.some(l => l.if === 'hasan:minen')).toBe(true)
    }
    expect(cairo.memoria).toContain('hasan:')
  })
})
