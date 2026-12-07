// Gerado por `npm run novo`: falha enquanto o conteúdo tiver PREENCHER. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PAOMO } from '../content/xian-paomo.ts'
import { xian } from '../content/xian.ts'
import { LEVELS } from './types.ts'

describe('missão paomo', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/xian-paomo.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(PAOMO.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(PAOMO[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(xian.dialog[n][id]).toBeDefined()
        expect(PAOMO[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = xian.npcs.find(x => x.id === 'laoma')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('laoma_paomo')
  })
  it('pinyin do A1 bate com o hanzi: 二十块 é èrshí kuài (20), nunca èrshíwǔ (二十五, 25)', () => {
    const pares: Array<[de: string, pt: string]> = []
    for (const id of Object.keys(PAOMO.A1)) {
      const n = PAOMO.A1[id]
      pares.push(...n.lines.map(l => [l.de, l.pt] as [string, string]))
      for (const c of n.choices) pares.push([c.de, c.pt], ...(c.reply ?? []).map(l => [l.de, l.pt] as [string, string]))
    }
    const vinte = pares.filter(([de]) => de.includes('二十块'))
    expect(vinte.length).toBeGreaterThan(0)
    for (const [de, pt] of vinte) {
      expect(pt, de).toMatch(/èrshí kuài/i)
      expect(pt, de).not.toMatch(/èrshíwǔ/i)
    }
  })
})
