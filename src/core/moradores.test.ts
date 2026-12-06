// Enredo de Freiburg, capítulo 1 (vault roteiro/enredo-freiburg.md): moradores que se lembram uns dos outros.
import { describe, expect, it } from 'vitest'
import { choose, newGame, setTarget, step, visibleChoices, type Game } from './game.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import type { Vec } from './types.ts'

const novo = () => newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
const at = (id: string) => freiburg.npcs.find(n => n.id === id)!.at
function irAte(g: Game, p: Vec) {
  setTarget(g, p)
  for (let i = 0; i < 3000 && g.state.target && !g.state.node; i++) step(g, 1 / 30)
}
/** Chega ao lado do morador (sem cruzar a Lena do barquinho, que tem prioridade no motor). */
function chegar(g: Game, id: string) {
  const p = at(id)
  g.state.player = { x: p.x + 1.2, z: p.z }
  g.state.target = null
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
function conversar(g: Game, id: string, escolha: (de: string) => boolean) {
  chegar(g, id)
  expect(g.state.node).toBe(`${id}_oi`)
  choose(g, visibleChoices(g).find(c => escolha(c.de))!)
  for (let i = 0; i < 300 && g.state.node; i++) step(g, 1 / 30)
}
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')

describe('moradores do capítulo 1', () => {
  it('quem só passa pela feira não é parado; quem vai até o morador conversa', () => {
    const g = novo()
    g.state.player = { x: 36, z: -6 }
    irAte(g, { x: -14, z: 11.5 }) // atravessa a feira entre Yilmaz e Meier
    expect(g.state.node).toBeNull()
    irAte(g, at('meier'))
    expect(g.state.node).toBe('meier_oi')
  })

  it('o Wanderbuch do Joris aparece na fala do Meier e o boato da Yilmaz abre pergunta no Meier', () => {
    const g = novo()
    conversar(g, 'joris', de => de.startsWith('Ja, ich bin hier'))
    expect(g.state.flags).toEqual(expect.arrayContaining(['wanderbuch', 'joris:sucht', 'joris:c1']))
    expect(g.state.hero.items.wanderbuch).toBe(1)

    conversar(g, 'yilmaz', de => de.startsWith('Ich nehme zwei'))
    expect(g.state.flags).toContain('pao:boato')

    chegar(g, 'meier')
    expect(falas(g)).toContain('Wanderbuch')
    expect(visibleChoices(g).some(c => c.de.includes('Brezeln kleiner'))).toBe(true)
  })

  it('a Lena falou em Jonas: o Herr Hoffmann confessa o Schieber', () => {
    const g = novo()
    g.state.flags.push('pista:jonas')
    chegar(g, 'hoffmann')
    expect(g.state.node).toBe('hoffmann_oi')
    choose(g, visibleChoices(g).find(c => c.de.includes('geschubst'))!)
    expect(g.state.flags).toContain('pista:schieber')
  })
})
