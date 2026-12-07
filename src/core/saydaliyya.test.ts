// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SAYDALIYYA } from '../content/cairo-saydaliyya.ts'
import { cairo } from '../content/cairo.ts'
import { LEVELS } from './types.ts'

describe('missão saydaliyya', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-saydaliyya.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(SAYDALIYYA.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(SAYDALIYYA[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id]).toBeDefined()
        expect(SAYDALIYYA[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = cairo.npcs.find(x => x.id === 'tarek')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('tarek_saydaliyya')
  })
})
