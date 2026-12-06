// O enredo não volta a zero: "nova visita" refaz o episódio (barco, padaria), mas os moradores lembram.
import { describe, expect, it } from 'vitest'
import { choose, newGame, step, visibleChoices } from '../core/game.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { loadSavedMemory, resetCityVisit } from './pedagogia-bridge.ts'

describe('memória do enredo entre visitas e o capítulo 5', () => {
  it('nova visita em Freiburg guarda capítulos, fios e prêmios, mas refaz o episódio do barco', () => {
    const mem = loadSavedMemory(null, 10_000)
    mem.progresso.freiburg = {
      flags: ['devolvido', 'padaria', 'rennen:nein', 'joris:c1', 'wanderbuch', 'pao:gemessen', 'hug:stammkunde', 'apfel:ganho', 'pista:strassburg', 'temporada:anfitriao'],
      evidence: [], challengeAssists: {}, savedByChallenge: {}, choiceReasons: {},
    } as never
    const depois = resetCityVisit(mem, 'freiburg').progresso.freiburg!.flags
    expect(depois).toEqual(expect.arrayContaining(['joris:c1', 'wanderbuch', 'pao:gemessen', 'hug:stammkunde', 'apfel:ganho', 'pista:strassburg', 'temporada:anfitriao']))
    expect(depois).not.toContain('devolvido')
    expect(depois).not.toContain('padaria')
    expect(depois).not.toContain('rennen:nein')
  })

  it('em Strasbourg, o Henri só recebe quem traz a carta do Joris; no sábado o Joris mostra o telhado', () => {
    const sab = new Date(2026, 11, 12, 10, 0).getTime()
    const sem = newGame(strasbourg, strasbourgMapa, 'A2', { now: sab }, rpg)
    const henri = strasbourg.npcs.find(n => n.id === 'henri')!
    sem.state.player = { x: henri.at.x + 1, z: henri.at.z }
    step(sem, 1 / 30)
    expect(sem.state.node).toBeNull()

    const g = newGame(strasbourg, strasbourgMapa, 'A2', { now: sab, progresso: { freiburg: { flags: ['pista:strassburg'], evidence: [], savedByChallenge: {} } as never } }, rpg)
    const fala = (id: string, inicio: string) => {
      const n = strasbourg.npcs.find(x => x.id === id)!
      g.state.closedNear = null
      g.state.player = { x: n.at.x + 1, z: n.at.z }
      for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
      expect(g.state.node).not.toBeNull()
      choose(g, visibleChoices(g).find(c => c.de.startsWith(inicio))!)
      for (let i = 0; i < 300 && g.state.node; i++) step(g, 1 / 30)
    }
    fala('henri', 'J’ai une lettre')
    expect(g.state.hero.items['wanderbuch-stempel-henri']).toBe(1)
    fala('henri', 'Quand est-ce')
    fala('joris', 'C’est très beau')
    expect(g.state.flags).toEqual(expect.arrayContaining(['henri:lettre', 'pista:henri', 'henri:rdv', 'joris:strasbourg', 'pista:colmar']))
  })
})
