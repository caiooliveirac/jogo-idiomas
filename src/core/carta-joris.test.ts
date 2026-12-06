// Missão "A carta do Joris chega ao Henri" (src/content/strasbourg-henri.ts): paga `pista:strassburg`,
// a carta que o Joris deixa no capítulo 3 de Freiburg para "um mestre em Estrasburgo".
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { freiburg } from '../content/freiburg.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { rpg } from '../content/rpg.ts'
import { capituloAtual, choose, has, newGame, step, visibleChoices, type Game } from './game.ts'
import { dist, isBlocked } from './map.ts'
import { getItemProvenance } from './rpg.ts'
import { lerCaderno } from './caderno.ts'
import { LEVELS, type Level } from './types.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'

const HENRI = strasbourg.npcs.find(n => n.id === 'henri')!
const ESTOJO = strasbourg.spots!.find(sp => sp.id === 'estojo-ill')!
const jogo = (level: Level, flags: string[]) => {
  const g = newGame(strasbourg, strasbourgMapa, level, { now: 1000 }, rpg)
  for (const f of flags) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }, dx = 1.2) {
  g.state.player = { x: p.x + 9, z: p.z - 9 }
  step(g, 0.1)
  g.state.player = { x: p.x + dx, z: p.z }
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
function dizer(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `"${trecho}" em ${g.state.level}/${g.state.node}: ${visibleChoices(g).map(x => x.de).join(' | ')}`).toBeDefined()
  choose(g, c!)
  for (let i = 0; i < 5; i++) step(g, 1 / 30)
}
const fio = (g: Game, id: string) => lerCaderno(strasbourg.fios!, c => has(g.state, c)).find(f => f.id === id)
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')

describe('o Henri na praça', () => {
  it('fica em chão livre, longe o bastante do balcão das encomendas e do estojo do Théo', () => {
    const balcao = ORDERS.find(o => o.id === 'weber-alsacia')!.counterPoint.at
    expect(isBlocked(strasbourgMapa, HENRI.at)).toBe(false)
    expect(dist(HENRI.at, balcao)).toBeGreaterThan(4.1)
    expect(dist(HENRI.at, ESTOJO.at)).toBeGreaterThan(10)
  })

  it('a carta nasce em Freiburg: o capítulo 3 do Joris grava a pista que atravessa a viagem', () => {
    for (const n of LEVELS) expect(freiburg.dialog[n].joris_c3.choices.some(c => c.set?.includes('pista:strassburg'))).toBe(true)
  })
})

describe.each(LEVELS)('a carta do Joris chega ao Henri (%s)', level => {
  it('sem a carta, o Henri só conversa sobre livros (e manda o croissant para a Roux)', () => {
    const g = jogo(level, [])
    chegar(g, HENRI.at)
    expect(g.state.node).toBe('henri_oi')
    dizer(g, 'croissant')
    expect(g.state.node).toBe('henri_oi')
    expect(falas(g)).toContain('Madame Roux')
    expect(fio(g, 'lettre')).toBeUndefined()
  })

  it('com a carta: ele lê, propõe o ofício, e ler o título decide onde o livro fica', () => {
    const g = jogo(level, ['pista:strassburg'])
    expect(fio(g, 'lettre')?.atual?.objetivo).toMatch(/carta do Joris/)
    chegar(g, HENRI.at)
    expect(g.state.node).toBe('henri_lettre')
    dizer(g, 'lettre')
    expect(g.state.node).toBe('henri_lit')
    expect(g.state.flags).toContain('pista:henri:lettre')
    expect(falas(g)).toContain('charpentier')
    dizer(g, 'Je suis charpentier') // erro vira cena: o carpinteiro é o Joris
    expect(g.state.node).toBe('henri_lit')
    dizer(g, 'apprendre')
    expect(g.state.node).toBe('henri_essai')
    dizer(g, 'voyages') // "Alsace" engana: ele manda reler o título
    expect(g.state.node).toBe('henri_essai')
    expect(g.state.flags).not.toContain('pista:henri:apprenti')
    dizer(g, 'musique')
    expect(g.state.node).toBeNull()
    expect(g.state.flags).toContain('pista:henri:apprenti')
    expect(g.state.hero.items['wanderbuch-tampon-henri']).toBe(1)
    expect(getItemProvenance(g.state.hero, 'wanderbuch-tampon-henri')[0]?.npc).toBe('Henri')
    expect(fio(g, 'lettre')?.fechado).toBe(true)
    // a praça fica sabendo: a Roux e o Théo comentam
    chegar(g, strasbourg.npcs.find(n => n.id === 'roux')!.at)
    expect(g.state.node).toBe('roux_oi')
    expect(falas(g)).toContain('Henri')
  })

  it('"agora não" não tranca nada: a carta fica com ele, o Théo lembra, e a volta pula a entrega', () => {
    const g = jogo(level, ['pista:strassburg', 'theo', 'theo:ouviu', 'theo:estilo-valsa', 'theo:bis-concluido', 'theo:bis-tocou-valsa', 'theo:bis-repetir', 'theo:dedicatoria:viajantes', 'theo:roux:curieuse'])
    chegar(g, HENRI.at)
    dizer(g, 'lettre')
    dizer(g, 'Pas maintenant')
    expect(g.state.node).toBeNull()
    expect(g.state.flags).toContain('pista:henri:lettre')
    expect(g.state.flags).not.toContain('pista:henri:apprenti')
    chegar(g, ESTOJO.at, 0)
    expect(g.state.node).toBe('theo_pos_bis')
    expect(falas(g)).toMatch(/Henri .*lettre/)
    g.state.node = null; g.state.phase = 'explorar'
    chegar(g, HENRI.at)
    expect(g.state.node).toBe('henri_lettre')
    expect(falas(g)).toContain('ami de Joris')
    expect(visibleChoices(g).some(c => c.de.includes('lettre'))).toBe(false)
    dizer(g, 'apprendre')
    expect(g.state.node).toBe('henri_essai')
  })

  it('a missão atravessa visita nova: carimbo não repete e o Henri volta à conversa de todo dia', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, ['pista:strassburg'])
    chegar(g1, HENRI.at)
    dizer(g1, 'lettre'); dizer(g1, 'apprendre'); dizer(g1, 'musique')
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'strasbourg')
    const g2 = newGame(strasbourg, strasbourgMapa, level, { hero: { ...mem.hero!, city: 'strasbourg' }, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.strasbourg, progresso: mem.progresso, now: 30_000 }, rpg)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['pista:henri:lettre', 'pista:henri:apprenti']))
    expect(capituloAtual(g2.state, HENRI)?.node).toBe('henri_oi')
    expect(g2.state.hero.items['wanderbuch-tampon-henri']).toBe(1)
  })
})
