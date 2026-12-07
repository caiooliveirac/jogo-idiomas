// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CHUZUCHE } from '../content/xian-chuzuche.ts'
import { xian } from '../content/xian.ts'
import { LEVELS } from './types.ts'

describe('missão chuzuche', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/xian-chuzuche.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(CHUZUCHE.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(CHUZUCHE[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(xian.dialog[n][id]).toBeDefined()
        expect(CHUZUCHE[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = xian.npcs.find(x => x.id === 'liushifu')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('liushifu_chuzuche')
  })
})
