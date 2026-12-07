import { describe, expect, it } from 'vitest'
import {
  addItem, applyReward, gainJobXp, gainXp, getItemProvenance, jobLevel,
  newHero, normalizeHero, recordItemProvenance, setJob, xpToNext,
} from './rpg.ts'
import { rpg } from '../content/rpg.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { choose, lockedChoices, newGame, step, visibleChoices } from './game.ts'
import { runBot } from './bot.ts'

describe('herói', () => {
  it('sobe de nível e guarda o resto do XP', () => {
    const h = newHero()
    const ev = gainXp(h, xpToNext(1) + 5)
    expect(h.level).toBe(2)
    expect(h.xp).toBe(5)
    expect(ev.some(e => e.kind === 'level')).toBe(true)
  })

  it('escolher profissão destrava a skill de nível 1; XP de profissão destrava a de nível 2', () => {
    const h = newHero()
    setJob(h, 'mercador', rpg)
    expect(h.skills).toContain('pechinchar')
    expect(h.skills).not.toContain('avaliar')
    let n = 0
    while (jobLevel(h.jobs.mercador) < 2 && n++ < 100) gainJobXp(h, 5, rpg)
    expect(h.skills).toContain('avaliar')
  })

  it('recompensa dá dinheiro, item, coleção e amizade', () => {
    const h = newHero()
    applyReward(h, { money: -120, item: 'brezel', collect: 'lenda-baechle', friend: 'Lena' }, rpg)
    expect(h.money).toBe(3000 - 120)
    expect(h.items.brezel).toBe(1)
    expect(h.collection).toEqual(['lenda-baechle'])
    expect(h.friends.Lena).toBe(1)
  })

  it('herói salvo por versão antiga ganha campos novos', () => {
    const h = normalizeHero({ level: 3, xp: 2 } as never)
    expect(h.level).toBe(3)
    expect(h.stats.escuta).toBe(0)
    expect(h.job).toBe('viajante')
    expect(h.itemProvenance).toBeUndefined()
    expect(getItemProvenance(h, 'carta-weber')).toEqual([])
  })

  it('inventário autobiográfico registra e preserva procedência (city, npc, story, note) com retrocompatibilidade', () => {
    const h = newHero('freiburg')
    applyReward(h, {
      item: 'carta-weber',
      provenance: {
        city: 'freiburg',
        npc: 'weber',
        story: 'Encomenda da crônica rara da Alsácia na Buchhandlung Weber',
        note: 'Abre diálogo direto com Henri em Strasbourg.',
      },
    }, rpg)

    expect(h.items['carta-weber']).toBe(1)
    expect(getItemProvenance(h, 'carta-weber')).toEqual([
      {
        city: 'freiburg',
        npc: 'weber',
        story: 'Encomenda da crônica rara da Alsácia na Buchhandlung Weber',
        note: 'Abre diálogo direto com Henri em Strasbourg.',
      },
    ])

    // Deduplicação de entrada idêntica e preservação em `normalizeHero` (round-trip de save)
    recordItemProvenance(h, 'carta-weber', {
      city: 'freiburg',
      npc: 'weber',
      story: 'Encomenda da crônica rara da Alsácia na Buchhandlung Weber',
      note: 'Abre diálogo direto com Henri em Strasbourg.',
    })
    addItem(h, 'vela-madeira', 1, {
      city: 'freiburg',
      npc: 'opa',
      story: 'Oficina do Opa Schreiner atrás do Münster',
    })

    const roundTrip = normalizeHero(JSON.parse(JSON.stringify(h)))
    expect(getItemProvenance(roundTrip, 'carta-weber')).toHaveLength(1)
    expect(getItemProvenance(roundTrip, 'vela-madeira')).toEqual([
      { city: 'freiburg', npc: 'opa', story: 'Oficina do Opa Schreiner atrás do Münster' },
    ])

    // Catálogo de itens de Freiburg possui utilidade real e rotas alternativas sem grind
    for (const id of ['carta-weber', 'mel-floresta', 'vela-madeira', 'livro-alsacia', 'mapa-praca']) {
      const def = rpg.items.find(i => i.id === id)
      expect(def, id).toBeDefined()
      expect(def!.utility && def!.utility.length > 10, `${id}.utility`).toBe(true)
      expect(def!.routes && def!.routes.length >= 2, `${id}.routes`).toBe(true)
    }
  })
})

describe('RPG dentro da aventura', () => {
  it('a aventura em A2 dá XP, paga a Brezel, guarda o Schiffle e a amizade da Lena', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', {}, rpg)
    const s = runBot(g, step, { padariaPrimeiro: true })
    expect(s.phase).toBe('fim')
    expect(s.hero.level).toBeGreaterThanOrEqual(2)
    expect(s.hero.money).toBe(3000 - 120)
    expect(s.hero.items.brezel).toBe(1)
    expect(s.hero.items.schiffle).toBe(1)
    expect(s.hero.collection).toContain('lenda-baechle')
    expect(s.hero.friends.Lena).toBeGreaterThanOrEqual(2)
    expect(s.hero.stats.escuta).toBeGreaterThan(5)
    expect(s.events.length).toBeGreaterThan(5)
  })

  it('pechinchar só aparece para quem é mercador; para os outros fica trancado', () => {
    const open = (job?: string) => {
      const h = newHero(); if (job) setJob(h, job, rpg)
      const g = newGame(freiburg, freiburgMapa, 'A1', { hero: h }, rpg)
      g.state.player = { ...freiburgMapa.anchors.hug }
      step(g, 0.1)
      choose(g, visibleChoices(g).find(c => c.next === 'hug_tuete')!)
      return g
    }
    const plain = open()
    expect(plain.state.node).toBe('hug_tuete')
    expect(visibleChoices(plain).some(c => c.skill === 'pechinchar')).toBe(false)
    expect(lockedChoices(plain).some(c => c.skill === 'pechinchar')).toBe(true)
    const trader = open('mercador')
    expect(visibleChoices(trader).some(c => c.skill === 'pechinchar')).toBe(true)
  })
})
