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
  expect(g.state.node?.startsWith(`${id}_`)).toBe(true)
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

describe('capítulo 2 e relógio da cidade', () => {
  const quinta20h = new Date(2026, 11, 10, 20, 0).getTime() // quinta-feira, 20h (hora do aparelho)
  const segunda9h = new Date(2026, 11, 7, 9, 0).getTime()

  it('relógio: dia da semana, período e feira viram condições', async () => {
    const { relogio } = await import('./relogio.ts')
    expect(relogio(quinta20h)).toEqual(['dia:qui', 'periodo:noite'])
    expect(relogio(segunda9h)).toEqual(['dia:seg', 'periodo:manha', 'feira'])
  })

  it('o morador volta a falar: Joris abre o capítulo 2 quando a Frau Sommer tem lugar', () => {
    const g = novo()
    conversar(g, 'joris', de => de.startsWith('Ja, ich bin hier'))
    chegar(g, 'joris')
    expect(g.state.node).toBeNull() // capítulo 1 encerrado e o 2 ainda sem condição
    conversar(g, 'sommer', de => de.startsWith('Joris, der Zimmermann'))
    expect(g.state.flags).toContain('sommer:platz')
    conversar(g, 'joris', de => de.startsWith('Frau Sommer hat Platz'))
    expect(g.state.flags).toEqual(expect.arrayContaining(['joris:werkstatt', 'pista:strassburg', 'joris:c2']))
    chegar(g, 'mia')
    expect(g.state.node).toBe('mia_oi') // a Mia ainda está no capítulo 1
  })

  it('o Stammtisch só acontece na quinta; nos outros dias a Seidel diz quando é', () => {
    for (const [now, abre] of [[quinta20h, true], [segunda9h, false]] as const) {
      const g = newGame(freiburg, freiburgMapa, 'A2', { now }, rpg)
      g.state.flags.push('stammtisch:convite')
      chegar(g, 'seidel')
      expect(g.state.node).toBe('seidel_oi')
      expect(visibleChoices(g).some(c => c.set?.includes('stammtisch:dabei'))).toBe(abre)
      expect(falas(g)).toContain(abre ? 'Heute ist Donnerstag' : 'immer am Donnerstag')
    }
  })

  it('o pão medido no Münster destrava a confissão da kleine Brezel no Hoffmann', () => {
    const g = novo()
    g.state.flags.push('pao:boato', 'hoffmann:c1')
    conversar(g, 'lenz', de => de.startsWith('Können wir eine Brezel'))
    expect(g.state.flags).toContain('pao:gemessen')
    conversar(g, 'hoffmann', de => de.startsWith('Die Brezel von Frau Hug'))
    expect(g.state.flags).toContain('pao:aufgeklaert')
  })
})

it('integra capítulos, quadro livre e save durável sem gravar o relógio virtual', async () => {
  const { captureMemory, cityNpcStatuses, loadSavedMemory, serializeSavedMemory } = await import('../ui/pedagogia-bridge.ts')
  const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000, freeExplore: true }, rpg)
  conversar(g, 'joris', de => de.startsWith('Ja, ich bin hier'))
  expect(cityNpcStatuses(g).find(n => n.npcId === 'joris')?.available).toBe(false)
  conversar(g, 'sommer', de => de.startsWith('Joris, der Zimmermann'))
  expect(cityNpcStatuses(g).find(n => n.npcId === 'joris')?.available).toBe(true)
  const mem = loadSavedMemory(null, 1000)
  captureMemory(mem, g)
  const loaded = loadSavedMemory(serializeSavedMemory(mem), 1000)
  const resumed = newGame(freiburg, freiburgMapa, 'A2', { ...loaded, now: 1000, freeExplore: true }, rpg)
  conversar(resumed, 'joris', de => de.startsWith('Frau Sommer hat Platz'))
  expect(resumed.state.flags).toEqual(expect.arrayContaining(['joris:c1', 'joris:c2', 'sommer:c1']))
  expect(resumed.state.flags.some(f => f.startsWith('dia:') || f.startsWith('periodo:'))).toBe(false)
  expect(resumed.state.boat).toBe('antes')
  expect(cityNpcStatuses(resumed).find(n => n.npcId === 'hanna')?.available).toBe(true)
})

it('o sub-passo do núcleo não caminha por cima da física da bicicleta nem consome a rota do quadro', () => {
  const g = novo()
  g.state.target = { x: g.state.player.x + 10, z: g.state.player.z }
  g.state.route = [{ x: g.state.player.x + 20, z: g.state.player.z }]
  const before = { ...g.state.player }
  g.state.pilotando = true
  step(g, 0.1)
  expect(g.state.player).toEqual(before)
  expect(g.state.route).toHaveLength(1)
  expect(g.state.target).not.toBeNull()
})
