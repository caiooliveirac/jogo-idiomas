// O envelope persistido e o núcleo puro são a mesma regra de mescla.
import { describe, expect, it } from 'vitest'
import { migrate } from '../src/core/pedagogia.ts'
import { newHero } from '../src/core/rpg.ts'
import { mesclarSaveConta, normalizarSaveConta, type SaveConta } from '../src/core/save-conta.ts'
import { mesclarSaves } from './save-conta.ts'

const T0 = Date.UTC(2026, 11, 8)
function save(t: number, money: number, collection: string[]): SaveConta {
  return {
    v: 1, atualizadoEm: t, preferencias: { estiloAndar: money % 3 },
    memoria: { ...migrate(null), hero: { ...newHero('freiburg'), money, collection }, posicao: { cidade: 'freiburg', x: money, z: 2 } },
  }
}

describe('envelope de save da conta (compatibilidade e relógio)', () => {
  it('conserva o envelope memória legado e aceita o formato jogo do núcleo', () => {
    const a = save(T0, 200, ['schiffle'])
    expect(normalizarSaveConta(a)?.memoria.hero).toMatchObject(a.memoria.hero!)
    expect(normalizarSaveConta({ v: 1, atualizadoEm: T0, jogo: a.memoria, preferencias: a.preferencias })).toEqual(normalizarSaveConta(a))
  })

  it('uma edição antiga que chega por último une conquistas sem ganhar o relógio das próximas mesclas', () => {
    const nova = mesclarSaves(null, save(T0 + 2000, 300, ['schiffle']), T0 + 10_000)
    // O carimbo de recebimento é mais novo, mas a edição é anterior.
    const atrasada = mesclarSaves(nova, save(T0 + 1000, 100, ['omamori']), T0 + 20_000)
    expect(atrasada.atualizadoEm).toBe(T0 + 20_000)
    expect(atrasada.alteradoEm).toBe(T0 + 2000)
    expect(atrasada.memoria.posicao?.x).toBe(300)
    expect(atrasada.memoria.hero).toMatchObject({ money: 300, collection: ['omamori', 'schiffle'] })
    const intermediaria = save(T0 + 3000, 567, ['postal'])
    const final = mesclarSaves(atrasada, intermediaria, T0 + 30_000)
    expect(final.memoria.hero).toMatchObject({ money: 567, collection: ['omamori', 'postal', 'schiffle'] })
    expect(mesclarSaveConta(atrasada, intermediaria).memoria).toEqual(final.memoria)
    expect(final.preferencias).toEqual(intermediaria.preferencias)
    expect(final.memoria.posicao?.x).toBe(567)
  })
})
