// Telemetria de conteúdo de Strasbourg (zona da cidade, 07/12/2026). Antes morava em validar-conteudo.test.ts junto
// das outras cidades e toda missão de cidade editava o mesmo bloco. Os números são desta cidade e só ela os muda.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { validateWorldContent } from './validar-conteudo.ts'

const mp3 = (): string[] => readdirSync(join(process.cwd(), 'public/voz')).filter(f => f.endsWith('.mp3'))

describe('Strasbourg: telemetria do validador de conteúdo', () => {
  const res = validateWorldContent(world, QUESTS, rpg, { availableAudioFiles: mp3() })
  const c = res.cities.find(x => x.cityId === 'strasbourg')

  it('aparece no validador sem erro', () => {
    expect(res.errors.filter(e => JSON.stringify(e).includes('strasbourg'))).toEqual([])
    expect(c).toBeDefined()
  })

  it('moradores e clipes', () => {
    expect(c!.npcsUteis).toBe(12) // 10 com corpo (Madame Roux, Henri, Joris, Mathis, Lucie, Bastien, Odile, Colette, Étienne e #540 Marguerite) + (#21) Camille e Théo
    expect(c!.clipesTotais).toBeGreaterThan(0)
    expect(c!.clipesComMp3).toBe(0)
  })
})
