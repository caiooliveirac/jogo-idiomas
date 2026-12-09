// Base do Guia em partes por cidade (motor portável, 09/12): cada parte só fala da própria cidade e a junção é estrita.
import { describe, expect, it } from 'vitest'
import { PARTES_CONHECIMENTO, chavePerfil, juntarConhecimento } from './conhecimento-partes.ts'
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
  it('o mesmo morador em cidades diferentes soma um perfil por cidade, sem erro', () => {
    // Joris tem perfil em Freiburg (parte 1) e em Strasbourg (parte 2): ambos sobrevivem,
    // um na chave simples e outro na chave composta `cidade:id`.
    const parte = (cidade: string, place: string) => ({
      v: 1, schemaVersion: '1.2.0', cities: { [cidade]: { id: cidade } },
      npcs: { joris: { id: 'joris', city: cidade, place } }, intents: [],
    })
    const junto = juntarConhecimento({
      freiburg: parte('freiburg', 'Münsterplatz') as never,
      strasbourg: parte('strasbourg', 'Cathédrale') as never,
    })
    expect((junto.npcs.joris as { place: string }).place).toBe('Münsterplatz')
    expect((junto.npcs[chavePerfil('strasbourg', 'joris')] as { place: string }).place).toBe('Cathédrale')
    // Mas repetir o mesmo morador na MESMA cidade continua erro.
    expect(() => juntarConhecimento({
      a: parte('freiburg', 'Münsterplatz') as never,
      b: parte('freiburg', 'Münsterplatz') as never,
    })).toThrow(/repetid/)
  })
})
