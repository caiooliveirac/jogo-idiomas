// Base do Guia em partes por cidade (motor portável, 09/12): cada parte só fala da própria cidade e a junção é estrita.
import { describe, expect, it } from 'vitest'
import { PARTES_CONHECIMENTO, juntarConhecimento } from './conhecimento-partes.ts'
import { world } from '../content/world.ts'

describe('conhecimento em partes por cidade', () => {
  it('toda cidade do mundo tem a sua parte, e cada parte só traz a própria cidade', () => {
    for (const id of Object.keys(world.cities)) expect(PARTES_CONHECIMENTO[id], id).toBeTruthy()
    for (const [nome, p] of Object.entries(PARTES_CONHECIMENTO)) {
      const esperado = nome === 'global' ? [] : [nome]
      expect(Object.keys(p.cities)).toEqual(esperado)
      for (const n of Object.values(p.npcs) as { city: string }[]) expect(n.city).toBe(nome)
      for (const i of p.intents as { city: string; intentId: string }[]) expect(i.city, i.intentId).toBe(nome)
    }
  })
  it('id repetido entre partes é erro', () => {
    const d = PARTES_CONHECIMENTO.dublin
    expect(() => juntarConhecimento({ a: d, b: d })).toThrow(/repetid/)
  })
})
