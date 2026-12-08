// Telemetria de conteúdo de Cairo (zona da cidade, 07/12/2026). Antes morava em validar-conteudo.test.ts junto
// das outras cidades e toda missão de cidade editava o mesmo bloco. Os números são desta cidade e só ela os muda.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { validateWorldContent } from './validar-conteudo.ts'

const mp3 = (): string[] => readdirSync(join(process.cwd(), 'public/voz')).filter(f => f.endsWith('.mp3'))

describe('Cairo: telemetria do validador de conteúdo', () => {
  const res = validateWorldContent(world, QUESTS, rpg, { availableAudioFiles: mp3() })
  const c = res.cities.find(x => x.cityId === 'cairo')

  it('aparece no validador sem erro', () => {
    expect(res.errors.filter(e => JSON.stringify(e).includes('cairo'))).toEqual([])
    expect(c).toBeDefined()
  })

  // Cairo (#309): Ḥasan e ʿAmm Sayyid; (#483) + Salma, Nadia e Karim; (#544) + Dr. Tarek; (#561) + Zeinab e Hoda; (#628) + Omar e Amira = 10 moradores, sem figurante parado e ainda sem voz gravada
  it('moradores, figurantes e clipes', () => {
    expect(c!.npcsUteis).toBe(10)
    expect(c!.figurantes).toBe(0)
    expect(c!.clipesTotais).toBeGreaterThan(0)
    expect(c!.clipesComMp3).toBe(0)
  })
})
