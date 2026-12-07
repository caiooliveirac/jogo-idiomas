// Telemetria de conteúdo de Freiburg (zona da cidade, 07/12/2026). Antes morava em validar-conteudo.test.ts junto
// das outras cidades e toda missão de cidade editava o mesmo bloco. Os números são desta cidade e só ela os muda.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { validateWorldContent } from './validar-conteudo.ts'

const mp3 = (): string[] => readdirSync(join(process.cwd(), 'public/voz')).filter(f => f.endsWith('.mp3'))

describe('Freiburg: telemetria do validador de conteúdo', () => {
  const res = validateWorldContent(world, QUESTS, rpg, { availableAudioFiles: mp3() })
  const c = res.cities.find(x => x.cityId === 'freiburg')

  it('aparece no validador sem erro', () => {
    expect(res.errors.filter(e => JSON.stringify(e).includes('freiburg'))).toEqual([])
    expect(c).toBeDefined()
  })

  it('moradores, figurantes e clipes', () => {
    expect(c!.npcsUteis).toBe(22) // 17 da main (Frau Hug, Lena, 12 moradores, Jonas, o turista e Haruto) + Hanna, Opa, Klara, Lukas e Weber (#21)
    expect(c!.figurantes).toBe(1) // Flanierer (#21); a multidão (multidao-freiburg.ts) faz o resto do papel de figurante
    expect(c!.clipesTotais).toBeGreaterThanOrEqual(100)
    expect(c!.clipesComMp3).toBe(1) // hug-zjgggl.mp3
  })
})
