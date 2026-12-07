// Missão "O primeiro trabalho do Henri" (src/content/strasbourg-aprendiz.ts): continua o capítulo 5
// (carta do Joris, strasbourg-henri.ts) com o ofício por aprendiz de mestre (vault roteiro/premissa.md).
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { capituloAtual, choose, has, newGame, step, visibleChoices, type Game } from './game.ts'
import { lerCaderno } from './caderno.ts'
import { getItemProvenance } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'

const HENRI = strasbourg.npcs.find(n => n.id === 'henri')!
const ROUX = strasbourg.npcs.find(n => n.id === 'roux')!
const CARTA = ['pista:strassburg', 'henri:lettre', 'pista:henri', 'henri:c1', 'henri:rdv', 'henri:c2']
const jogo = (level: Level, flags: string[]) => {
  const g = newGame(strasbourg, strasbourgMapa, level, { now: 1000 }, rpg)
  for (const f of flags) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }) {
  g.state.player = { x: p.x + 9, z: p.z - 9 }
  step(g, 0.1)
  g.state.player = { x: p.x + 1.2, z: p.z }
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
function dizer(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `"${trecho}" em ${g.state.level}/${g.state.node}: ${visibleChoices(g).map(x => x.de).join(' | ')}`).toBeDefined()
  choose(g, c!)
  for (let i = 0; i < 5; i++) step(g, 1 / 30)
}
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const fio = (g: Game, id: string) => lerCaderno(strasbourg.fios!, c => has(g.state, c)).find(f => f.id === id)

describe.each(LEVELS)('o primeiro trabalho do Henri (%s)', level => {
  it('antes do recado do Joris a proposta não aparece (o capítulo 5 vem primeiro)', () => {
    const g = jogo(level, ['pista:strassburg', 'henri:lettre', 'pista:henri', 'henri:c1'])
    expect(capituloAtual(g.state, HENRI)?.node).toBe('henri_c2')
    expect(fio(g, 'metier')).toBeUndefined()
  })

  it('depois do recado: ele propõe o ofício, e ler o título decide onde o livro fica', () => {
    const g = jogo(level, CARTA)
    expect(fio(g, 'metier')?.atual?.objetivo).toMatch(/Henri quer propor/)
    chegar(g, HENRI.at)
    expect(g.state.node).toBe('henri_metier')
    dizer(g, 'Je suis charpentier') // erro vira cena: o carpinteiro é o Joris
    expect(g.state.node).toBe('henri_metier')
    expect(falas(g)).toContain('Joris')
    dizer(g, 'apprendre')
    expect(g.state.node).toBe('henri_essai')
    dizer(g, 'voyages') // "Alsace" engana: ele manda reler o título
    expect(g.state.node).toBe('henri_essai')
    expect(g.state.flags).not.toContain('henri:apprenti')
    dizer(g, 'musique')
    expect(g.state.node).toBeNull()
    expect(g.state.flags).toContain('henri:apprenti')
    expect(g.state.hero.items['wanderbuch-dedicace-henri']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'wanderbuch-dedicace-henri')[0]?.npc).toBe('Henri')
    expect(fio(g, 'metier')?.fechado).toBe(true)
    // a praça fica sabendo: a Roux comenta no balcão
    chegar(g, ROUX.at)
    expect(g.state.node).toBe('roux_oi')
    expect(falas(g)).toContain('Henri')
  })

  it('"agora não" não tranca nada: a proposta continua de pé na volta', () => {
    const g = jogo(level, CARTA)
    chegar(g, HENRI.at)
    dizer(g, 'Pas maintenant')
    expect(g.state.node).toBeNull()
    expect(g.state.flags).not.toContain('henri:apprenti')
    chegar(g, HENRI.at)
    expect(g.state.node).toBe('henri_metier')
  })

  it('quem já levou a dedicatória à Roux ouve o Henri ligar o livro às valsas do Théo', () => {
    const g = jogo(level, [...CARTA, 'theo:roux:recu'])
    chegar(g, HENRI.at)
    dizer(g, 'apprendre')
    expect(falas(g)).toMatch(/adore les valses de Théo/)
  })

  it('o aprendizado atravessa visita nova: a dedicatória não repete e o Henri não propõe de novo', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, CARTA)
    chegar(g1, HENRI.at)
    dizer(g1, 'apprendre'); dizer(g1, 'musique')
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = newGame(strasbourg, strasbourgMapa, level, { hero: { ...mem.hero!, city: 'strasbourg' }, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.strasbourg, progresso: mem.progresso, now: 30_000 }, rpg)
    expect(g2.state.flags).toContain('henri:apprenti')
    expect(capituloAtual(g2.state, HENRI)).toBeNull()
    expect(g2.state.hero.items['wanderbuch-dedicace-henri']).toBe(1)
  })
})
