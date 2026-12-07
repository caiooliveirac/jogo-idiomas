// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FENETRES } from '../content/strasbourg-fenetres.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { LEVELS } from './types.ts'

describe('missão fenetres', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/strasbourg-fenetres.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(FENETRES.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(FENETRES[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(strasbourg.dialog[n][id]).toBeDefined()
        expect(FENETRES[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = strasbourg.npcs.find(x => x.id === 'henri')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('henri_fenetres')
  })
})
