// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { HORLOGE } from '../content/strasbourg-horloge.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { LEVELS } from './types.ts'

describe('missão horloge', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/strasbourg-horloge.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(HORLOGE.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(HORLOGE[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(strasbourg.dialog[n][id]).toBeDefined()
        expect(HORLOGE[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = strasbourg.npcs.find(x => x.id === 'roux')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('roux_horloge')
  })
})
