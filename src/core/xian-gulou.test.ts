// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GULOU } from '../content/xian-gulou.ts'
import { xian } from '../content/xian.ts'
import { LEVELS } from './types.ts'

describe('missão gulou', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/xian-gulou.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(GULOU.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(GULOU[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(xian.dialog[n][id]).toBeDefined()
        expect(GULOU[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = xian.npcs.find(x => x.id === 'laozhou')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('laozhou_gulou')
  })
})
