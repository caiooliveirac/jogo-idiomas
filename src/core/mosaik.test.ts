// Missão "Ich sehe was" (src/content/freiburg-mosaik.ts): as adivinhas do Jonas levam aos mosaicos de seixos do chão.
import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { capituloAtual, choose, has, newGame, step, visibleChoices, type Game } from './game.ts'
import { dist, isBlocked } from './map.ts'
import { lerCaderno } from './caderno.ts'
import { getItemProvenance } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'

const JONAS = freiburg.npcs.find(n => n.id === 'jonas')!
const SPOT = (id: string) => freiburg.spots!.find(sp => sp.id === `mosaik-${id}`)!
const FIGURAS = ['schluessel', 'buch', 'traube'] as const
const DEPOIS_DO_CROCODILO = ['kroko:wette', 'kroko:gesehen', 'kroko:c1', 'kroko:c2']

const jogo = (level: Level, flags: string[] = DEPOIS_DO_CROCODILO) => {
  const g = newGame(freiburg, freiburgMapa, level, { now: 1000 }, rpg)
  g.state.boat = 'devolvido'
  for (const f of ['devolvido', 'padaria', 'rennen:nein', ...flags]) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }, dx = 1.2) {
  g.state.node = null; g.state.phase = 'explorar'; g.state.interior = null
  g.state.closedNear = null // como quem se afastou e voltou
  g.state.player = { x: p.x + dx, z: p.z }
  g.state.target = null
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
function dizer(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `"${trecho}" em ${g.state.level}/${g.state.node}: ${visibleChoices(g).map(x => x.de).join(' | ')}`).toBeDefined()
  choose(g, c!)
  for (let i = 0; i < 5; i++) step(g, 1 / 30)
}
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); for (let i = 0; i < 5; i++) step(g, 1 / 30) }
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const fio = (g: Game) => lerCaderno(freiburg.fios!, c => has(g.state, c)).find(f => f.id === 'mosaik')

describe('os mosaicos do mapa', () => {
  it('cada figura da brincadeira está sobre um mosaico do mapa, em chão livre', () => {
    for (const id of FIGURAS) {
      const sp = SPOT(id)
      expect(isBlocked(freiburgMapa, sp.at), id).toBe(false)
      expect(freiburgMapa.mosaicos!.some(m => dist(m.at, sp.at) < 0.1), id).toBe(true)
    }
  })
})

describe.each(LEVELS)('Ich sehe was (%s)', level => {
  it('só depois do crocodilo; sem a brincadeira os mosaicos não puxam conversa', () => {
    const g = jogo(level, ['kroko:wette'])
    expect(capituloAtual(g.state, JONAS)?.node).not.toBe('jonas_mosaik')
    chegar(g, SPOT('buch').at, 0)
    expect(g.state.node).toBeNull()
  })

  it('o Jonas propõe, as três figuras no chão em qualquer ordem, e o seixo do Reno no fim', () => {
    const g = jogo(level)
    chegar(g, JONAS.at)
    expect(g.state.node).toBe('jonas_mosaik')
    expect(falas(g)).toContain('Ich sehe was')
    dizer(g, 'keine Zeit') // erro vira cena: ele insiste
    expect(g.state.node).toBe('jonas_mosaik')
    certa(g)
    expect(g.state.flags).toContain('mosaik:suche')
    expect(fio(g)?.etapas.filter(e => !e.feita).length).toBe(3)

    for (const id of ['traube', 'schluessel', 'buch'] as const) {
      chegar(g, SPOT(id).at, 0)
      expect(g.state.node).toBe(`mosaik_${id}`)
      choose(g, visibleChoices(g).find(c => !c.ok)!) // nome errado não fecha
      expect(g.state.node).toBe(`mosaik_${id}`)
      certa(g)
      expect(g.state.flags).toContain(`mosaik:${id}`)
      chegar(g, SPOT(id).at, 0)
      expect(g.state.node).toBeNull() // achada, não abre de novo
    }
    expect(fio(g)?.fechado).toBe(true)

    chegar(g, JONAS.at)
    expect(g.state.node).toBe('jonas_mosaik2')
    expect(falas(g)).toContain('Rhein')
    dizer(g, 'Bächle') // o Bächle é pequeno demais
    expect(g.state.node).toBe('jonas_mosaik2')
    certa(g)
    expect(g.state.hero.items['kiesel-rhein']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'kiesel-rhein')[0]?.npc).toBe('Jonas')
    expect(capituloAtual(g.state, JONAS)).toBeNull()
  })

  it('a brincadeira atravessa visita nova: as figuras achadas continuam achadas', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level)
    chegar(g1, JONAS.at); certa(g1)
    chegar(g1, SPOT('buch').at, 0); certa(g1)
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'freiburg')
    const g2 = newGame(freiburg, freiburgMapa, level, { hero: mem.hero!, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.freiburg, progresso: mem.progresso, now: 30_000 }, rpg)
    g2.state.boat = 'devolvido'
    expect(g2.state.flags).toEqual(expect.arrayContaining(['mosaik:suche', 'mosaik:buch']))
    chegar(g2, SPOT('buch').at, 0)
    expect(g2.state.node).toBeNull()
    chegar(g2, SPOT('traube').at, 0)
    expect(g2.state.node).toBe('mosaik_traube')
  })
})

describe('opções de fala nas cenas do Jonas (pedido do Caio: mais de um jeito de responder)', () => {
  const nos = ['jonas_kroko2', 'jonas_mosaik2', 'mosaik_schluessel', 'mosaik_buch', 'mosaik_traube']
  it.each(LEVELS)('%s: cada nó tem erro, curiosidade e duas respostas certas com intenções diferentes', level => {
    for (const id of nos) {
      const no = freiburg.dialog[level][id]
      expect(no.choices.filter(c => !c.ok).length, id).toBeGreaterThanOrEqual(1)
      expect(no.choices.filter(c => c.ok && c.info).length, id).toBeGreaterThanOrEqual(1)
      const validas = no.choices.filter(c => c.ok && !c.info)
      expect(validas.length, id).toBeGreaterThanOrEqual(2)
      expect(validas.every(c => c.producoes?.length), id).toBe(true)
    }
  })

  it.each(LEVELS)('%s: a resposta brincalhona no chão também conta a figura', level => {
    const g = jogo(level)
    chegar(g, JONAS.at); certa(g)
    chegar(g, SPOT('traube').at, 0)
    const brincadeira = visibleChoices(g).filter(c => c.ok && !c.info)[1]
    choose(g, brincadeira)
    expect(g.state.flags).toContain('mosaik:traube')
  })
})
