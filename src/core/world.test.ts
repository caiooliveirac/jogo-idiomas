import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { destinations, travel } from './world.ts'
import { newHero } from './rpg.ts'
import { newGame, step } from './game.ts'
import { runBot } from './bot.ts'
import { LEVELS } from './types.ts'

describe('mundo e trem', () => {
  it('Freiburg tem trem para Strasbourg e vice-versa', () => {
    expect(destinations(world, 'freiburg').map(d => d.to)).toContain('strasbourg')
    expect(destinations(world, 'strasbourg').map(d => d.to)).toContain('freiburg')
  })

  it('viajar paga o bilhete e muda a cidade do herói; sem dinheiro, não viaja', () => {
    const h = newHero()
    const r = travel(h, world, 'strasbourg')
    expect(r.ok).toBe(true)
    expect(h.city).toBe('strasbourg')
    expect(h.money).toBe(3000 - 1990)
  })

  it('sem dinheiro suficiente, o trem recusa e diz quanto falta', () => {
    const h = newHero(); h.money = 500
    const r = travel(h, world, 'strasbourg')
    expect(r.ok).toBe(false)
    expect(r.why).toMatch(/faltam/)
    expect(h.city).toBe('freiburg')
  })

  for (const level of LEVELS) it(`${level}: Strasbourg (esboço) roda na mesma engine com o mesmo herói`, () => {
    const hero = newHero('strasbourg'); hero.level = 3
    const { content, map } = world.cities.strasbourg
    const s = runBot(newGame(content, map, level, { hero }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.hero.items.croissant).toBe(1)
    expect(s.hero.level).toBe(3)
    expect(s.hero.money).toBe(3000 - 120)
  })

  for (const level of LEVELS) it(`${level}: Kyoto (japonês) roda na mesma engine com o mesmo herói`, () => {
    expect(destinations(world, 'freiburg').map(d => d.to)).toContain('kyoto')
    const hero = newHero('kyoto'); hero.level = 2
    const { content, map } = world.cities.kyoto
    const s = runBot(newGame(content, map, level, { hero }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.hero.items.dango).toBe(1)
    expect(s.hero.level).toBe(2)
  })

  it('Freiburg ↔ Cairo: trem nos dois sentidos, bilhete pago e volta garantida (returnIfBroke)', () => {
    expect(destinations(world, 'freiburg').map(d => d.to)).toContain('cairo')
    expect(destinations(world, 'cairo').map(d => d.to)).toContain('freiburg')
    const h = newHero()
    const ida = travel(h, world, 'cairo')
    expect(ida.ok).toBe(true)
    expect(h.city).toBe('cairo')
    const pago = 3000 - h.money
    expect(pago).toBeGreaterThan(0)
    expect(travel(h, world, 'freiburg').ok).toBe(true)
    expect(h.city).toBe('freiburg')
    expect(world.rails.find(r => r.b === 'cairo')?.returnIfBroke).toBe(true)
  })

  for (const level of LEVELS) it(`${level}: Cairo (árabe egípcio) roda na mesma engine com o mesmo herói`, () => {
    const hero = newHero('cairo'); hero.level = 2
    const { content, map } = world.cities.cairo
    const s = runBot(newGame(content, map, level, { hero }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.hero.items.shai).toBe(1)
    expect(s.hero.level).toBe(2)
  })

  it("Freiburg tem trem para Xi'an e vice-versa; a viagem leva o herói à estação 西安站", () => {
    expect(destinations(world, 'freiburg').map(d => d.to)).toContain('xian')
    expect(destinations(world, 'xian').map(d => d.to)).toContain('freiburg')
    const h = newHero()
    expect(travel(h, world, 'xian').ok).toBe(true)
    expect(h.city).toBe('xian')
    expect(world.cities.xian.country).toBe('China')
    expect(world.cities.xian.content.lang).toBe('zh')
  })

  for (const level of LEVELS) it(`${level}: Xi'an (mandarim) roda na mesma engine: Xiǎo Yún fecha, Lǎo Mǎ lembra e encerra`, () => {
    const hero = newHero('xian'); hero.level = 2
    const { content, map } = world.cities.xian
    const s = runBot(newGame(content, map, level, { hero }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.flags).toEqual(expect.arrayContaining(['xiaoyun:oi', 'xiaoyun:beiyuanmen', 'laoma:pediu', 'laoma:paomo']))
    expect(s.hero.items.paomo).toBe(1)
    expect(s.hero.money).toBe(3000 - 300)
  })

  it('toda cidade tem estação no mapa e moradores com nós existentes', () => {
    for (const { content, map } of Object.values(world.cities)) {
      expect(map.stations?.length).toBeGreaterThan(0)
      for (const n of content.npcs) if (n.node) for (const l of LEVELS) expect(content.dialog[l][n.node]).toBeDefined()
    }
  })
})
