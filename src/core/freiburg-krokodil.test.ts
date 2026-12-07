// Missão "Bitte nicht füttern!" (src/content/freiburg-krokodil.ts): aposta do Jonas, placa no canal,
// turista que pede o caminho (inversão de papel) e o Jonas lembrando se você duvidou ou acreditou.
import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { capituloAtual, choose, newGame, step, visibleChoices, type Game } from './game.ts'
import { dist, isBlocked } from './map.ts'
import { getItemProvenance } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'

const JONAS = freiburg.npcs.find(n => n.id === 'jonas')!
const TURISTA = freiburg.npcs.find(n => n.id === 'passant')!
const PLACA = freiburg.spots!.find(sp => sp.id === 'krokodil-schild')!
const KROKO = freiburgMapa.enfeites!.find(e => e.nome === 'crocodilo')!

// Fora do barquinho da Lena (o motor dá prioridade a ela): o episódio de abertura já terminou.
const jogo = (level: Level, flags: string[] = []) => {
  const g = newGame(freiburg, freiburgMapa, level, { now: 1000 }, rpg)
  g.state.boat = 'devolvido'
  for (const f of ['devolvido', 'padaria', 'rennen:nein', ...flags]) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }, dx = 1.2) {
  g.state.node = null; g.state.phase = 'explorar'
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
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')

describe('a placa do crocodilo no mapa', () => {
  it('fica em chão livre, ao lado do crocodilo de pedra no canal', () => {
    expect(isBlocked(freiburgMapa, PLACA.at)).toBe(false)
    expect(dist(PLACA.at, KROKO.at)).toBeLessThan(2.5)
  })
})

describe.each(LEVELS)('Bitte nicht füttern! (%s)', level => {
  it('quem duvida: aposta, placa, pedra, turista e postal; o Jonas lembra da dúvida e do turista', () => {
    const g = jogo(level)
    chegar(g, PLACA.at, 0)
    expect(g.state.node).toBeNull() // sem a aposta, a placa não puxa conversa

    chegar(g, JONAS.at)
    expect(g.state.node).toBe('jonas_kroko')
    dizer(g, 'Brezel') // erro vira cena: ele insiste no crocodilo
    expect(g.state.node).toBe('jonas_kroko')
    dizer(g, 'Ein Krokodil')
    expect(g.state.flags).toEqual(expect.arrayContaining(['kroko:wette', 'kroko:zweifel']))
    expect(g.state.bubble?.line.de).toContain('Martinstor')
    // o turista só pergunta depois que você viu
    expect(capituloAtual(g.state, TURISTA)).toBeNull()

    chegar(g, PLACA.at, 0)
    expect(g.state.node).toBe('kroko_schild')
    expect(falas(g)).toContain('Bitte nicht füttern!')
    dizer(g, 'Hilfe') // medo não fecha: o Jonas manda olhar de novo
    expect(g.state.node).toBe('kroko_schild')
    dizer(g, 'Stein')
    expect(g.state.flags).toContain('kroko:gesehen')

    chegar(g, TURISTA.at)
    expect(g.state.node).toBe('passant_kroko')
    dizer(g, 'Bahnhof')
    expect(g.state.node).toBe('passant_kroko')
    dizer(g, 'Martinstor')
    expect(g.state.flags).toContain('kroko:weg')

    chegar(g, JONAS.at)
    expect(g.state.node).toBe('jonas_kroko2')
    expect(falas(g)).toMatch(/„Nein!“|glaube/)
    expect(falas(g)).toMatch(/Weg|gefunden/)
    dizer(g, 'echtes') // dizer que é de verdade não fecha
    expect(g.state.node).toBe('jonas_kroko2')
    dizer(g, 'recht')
    expect(g.state.hero.items['foto-krokodil']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'foto-krokodil')[0]?.npc).toBe('Jonas')
    expect(capituloAtual(g.state, JONAS)?.node).toBe('jonas_mosaik') // a brincadeira seguinte (freiburg-mosaik.ts)
  })

  it('quem acredita pergunta se morde, e o Jonas lembra disso, não da dúvida', () => {
    const g = jogo(level, [])
    chegar(g, JONAS.at)
    dizer(g, 'eißt')
    expect(g.state.flags).toEqual(expect.arrayContaining(['kroko:wette', 'kroko:glaubt']))
    chegar(g, PLACA.at, 0)
    dizer(g, 'Stein')
    chegar(g, JONAS.at)
    expect(g.state.node).toBe('jonas_kroko2')
    expect(falas(g)).toMatch(/[Bb]eißt/)
    expect(falas(g)).not.toMatch(/glaube|„Nein!“/)
  })

  it('a história atravessa visita nova: nada reabre e o postal não repete', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level)
    chegar(g1, JONAS.at); dizer(g1, 'eißt')
    chegar(g1, PLACA.at, 0); dizer(g1, 'Stein')
    chegar(g1, JONAS.at); dizer(g1, 'recht')
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'freiburg')
    const g2 = newGame(freiburg, freiburgMapa, level, { hero: mem.hero!, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.freiburg, progresso: mem.progresso, now: 30_000 }, rpg)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['kroko:gesehen', 'kroko:c2']))
    expect(capituloAtual(g2.state, JONAS)?.node).toBe('jonas_mosaik') // o crocodilo não reabre; vem a brincadeira seguinte
    expect(capituloAtual(g2.state, TURISTA)?.node).toBe('passant_kroko') // o turista ainda espera a resposta
    expect(g2.state.hero.items['foto-krokodil']).toBe(1)
  })
})
