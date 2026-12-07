// Telemetria de conteúdo de Xi'an (zona da cidade, 07/12/2026). Antes morava em validar-conteudo.test.ts junto
// das outras cidades e toda missão de cidade editava o mesmo bloco. Os números são desta cidade e só ela os muda.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { QUESTS } from '../content/desafios.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { validateWorldContent } from './validar-conteudo.ts'

const mp3 = (): string[] => readdirSync(join(process.cwd(), 'public/voz')).filter(f => f.endsWith('.mp3'))

describe("Xi'an: telemetria do validador de conteúdo", () => {
  const res = validateWorldContent(world, QUESTS, rpg, { availableAudioFiles: mp3() })
  const c = res.cities.find(x => x.cityId === 'xian')

  it('aparece no validador sem erro', () => {
    expect(res.errors.filter(e => JSON.stringify(e).includes('xian'))).toEqual([])
    expect(c).toBeDefined()
  })

  // Xi'an (mandarim): Xiǎo Yún, Lǎo Mǎ e (#349) Lǎo Bái, Yáng Āyí, Lǎo Zhōu; Torre do Tambor, Mesquita e loja de paomo nomeadas, estação 西安站
  it('moradores, locais nomeados, clipes e estação', () => {
    expect(c!.lang).toBe('zh')
    expect(c!.npcsUteis).toBe(10) // (#384) + Hé Jiě, Liú Shīfu, Ā Qiáng; (#437) + Fāng Lì, Sū Jìng
    expect(c!.locaisNomeados).toBeGreaterThanOrEqual(3)
    expect(c!.clipesTotais).toBeGreaterThan(0)
    const nomes = world.cities.xian!.map.boxes.flatMap(b => b.name ? [b.name] : [])
    for (const n of ['鼓楼', '省心楼', '泡馍']) expect(nomes.some(x => x.includes(n)), n).toBe(true)
    expect(world.cities.xian!.map.stations).toEqual([expect.objectContaining({ id: 'xian', label: '西安站' })])
  })
})
