// Integração das encomendas (#71 / #47) com o mundo não linear (#21 / PR #46).
import { expect, it } from 'vitest'
import { ORDERS } from '../content/encomendas/index.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { choose, newGame, setNpcFocus, step, visibleChoices, type Game } from './game.ts'
import { chooseOption, confirmReturn, inspectOption, startOrder } from './encomendas.ts'
import { resolveNpcNode } from './storylets.ts'
import { travel } from './world.ts'
import { captureMemory, loadSavedMemory, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'
import type { SavedState } from './pedagogia.ts'

const order = ORDERS.find(o => o.id === 'weber-alsacia')!
const hugOrder = ORDERS.find(o => o.id === 'hug-padaria')!

function game(cityId: string, mem: SavedState): Game {
  const city = world.cities[cityId]
  return newGame(city.content, city.map, 'B1', { ...mem, freeExplore: true, now: 1000 }, rpg)
}

function hop(g: Game, mem: SavedState, to: string) {
  expect(travel(g.state.hero, world, to).ok).toBe(true)
  captureMemory(mem, g)
  return game(to, loadSavedMemory(serializeSavedMemory(mem)))
}

function focus(g: Game, npcId: string) {
  setNpcFocus(g, npcId)
  for (let i = 0; i < 1800 && g.state.phase === 'explorar'; i++) step(g, 0.05)
  expect(g.state.phase).toBe('dialogo')
  expect(g.state.talking).toBe(npcId)
}

function chooseWhere(g: Game, pred: (c: ReturnType<typeof visibleChoices>[number]) => boolean) {
  const c = visibleChoices(g).find(pred)
  expect(c).toBeDefined()
  choose(g, c!)
}

it('catálogo integrado preserva IDs únicos, NPCs e consequências reais de Weber, Henri e Hug', () => {
  for (const [cityId, npcId, challengeId] of [
    ['freiburg', 'weber', 'freiburg-weber-livro'],
    ['strasbourg', 'henri', 'strasbourg-henri-livro'],
  ]) {
    const c = world.cities[cityId].content
    expect(c.npcs.filter(n => n.id === npcId)).toHaveLength(1)
    expect(c.challenges?.filter(ch => ch.id === challengeId)).toHaveLength(1)
    expect(new Set(c.npcs.map(n => n.id)).size).toBe(c.npcs.length)
    expect(new Set(c.challenges?.map(ch => ch.id)).size).toBe(c.challenges?.length)
  }
  for (const id of ['carta-weber', 'recado-henri', 'livro-alsacia', 'bestellzettel-hug', 'stempelkarte-hug']) {
    expect(rpg.items.filter(i => i.id === id)).toHaveLength(1)
  }
  expect(new Set(rpg.items.map(i => i.id)).size).toBe(rpg.items.length)

  const mem = loadSavedMemory(null)
  let g = game('freiburg', mem)
  expect(startOrder(g, order, { variantId: 'pedido-catedral' }).rewardGranted).toBe(true)
  expect(g.state.completedStorylets).toContain('weber-encomenda')
  expect(g.state.npcMemory.weber.affinity).toBe(1)
  expect(g.state.diary.entries.some(e => e.id === 'pista:strasbourg-livro' && !e.resolved)).toBe(true)

  g = hop(g, mem, 'strasbourg')
  expect(g.state.orders[order.id].variantId).toBe('pedido-catedral')
  expect(g.state.flags).toContain('pista:strasbourg-livro')
  inspectOption(g, order, order.options[1].id)
  expect(chooseOption(g, order, order.options[1].id).rewardGranted).toBe(true)
  expect(g.state.completedStorylets).toContain('henri-encontro')
  expect(g.state.npcMemory.henri.affinity).toBe(1)
  expect(g.state.flags).toContain('henri')
  expect(g.state.diary.entries.some(e => e.id === 'pista:freiburg-recado-henri' && !e.resolved)).toBe(true)
  expect(g.state.hero.collection.filter(id => id === 'recado-henri')).toHaveLength(1)
  expect(resolveNpcNode(g.state, g.city, 'henri')).toBe('henri_retorno')

  g = hop(g, mem, 'freiburg')
  expect(g.state.npcMemory.weber.affinity).toBe(1)
  expect(g.state.flags).toContain('pista:freiburg-recado-henri')
  expect(confirmReturn(g, order).rewardGranted).toBe(true)
  expect(g.state.npcMemory.weber.affinity).toBe(3)
  expect(g.state.flags).toContain('weber:entregue')
  expect(g.state.flags).toContain('pista:weber-entregue')
  expect(resolveNpcNode(g.state, g.city, 'weber')).toBeNull()
  expect(g.state.diary.entries.find(e => e.id === 'pista:strasbourg-livro')?.resolved).toBe(true)
  expect(g.state.diary.entries.find(e => e.id === 'pista:freiburg-recado-henri')?.resolved).toBe(true)
  expect(g.state.hero.items['carta-weber']).toBe(1)
  expect(g.state.hero.items['livro-alsacia']).toBe(1)
  expect(g.state.hero.itemProvenance?.['livro-alsacia']?.some(p => p.npc === 'weber')).toBe(true)

  // Encomenda da Bäckerei Hug grava procedência e não interfere com a padaria clássica.
  expect(startOrder(g, hugOrder, { variantId: 'pedido-levar' }).rewardGranted).toBe(true)
  expect(g.state.hero.items['bestellzettel-hug']).toBe(1)
  expect(g.state.hero.itemProvenance?.['bestellzettel-hug']?.[0]?.city).toBe('freiburg')
  expect(g.state.flags).not.toContain('padaria')

  captureMemory(mem, g)
  const restored = loadSavedMemory(serializeSavedMemory(mem))
  expect(restored.orders).toEqual(mem.orders)
  expect(restored.world).toEqual(mem.world)
  expect(restored.diary).toEqual(mem.diary)

  g = game('freiburg', restored)
  const hero = structuredClone(g.state.hero)
  expect(confirmReturn(g, order).rewardGranted).toBe(false)
  expect(chooseOption(g, order, order.options[0].id).rewardGranted).toBe(false)
  expect(g.state.hero).toEqual(hero)
})

it('save legado do PR46: diálogo real antes da encomenda não paga os mesmos efeitos duas vezes', () => {
  const mem = loadSavedMemory(null)
  let g = game('freiburg', mem)
  focus(g, 'weber')
  chooseWhere(g, c => c.ok && c.next === 'weber_carta')
  chooseWhere(g, c => c.ok && Boolean(c.consequences?.setFlags?.includes('weber:feito')))
  expect(g.state.hero.items['carta-weber']).toBe(1)
  expect(startOrder(g, order).rewardGranted).toBe(false)

  g = hop(g, mem, 'strasbourg')
  focus(g, 'henri')
  chooseWhere(g, c => c.ok && c.next === 'henri_livro')
  chooseWhere(g, c => c.ok && Boolean(c.set?.includes('pista:freiburg-recado-henri')))
  const before = structuredClone(g.state.hero)
  inspectOption(g, order, order.options[0].id)
  expect(chooseOption(g, order, order.options[0].id).rewardGranted).toBe(false)
  // main: o elo soma pela evidência da encomenda (não é recompensa); o resto do herói não pode mudar.
  const { elo: _elo, ...semElo } = g.state.hero
  expect(semElo).toEqual(before)

  g = hop(g, mem, 'freiburg')
  focus(g, 'weber')
  chooseWhere(g, c => c.ok && Boolean(c.set?.includes('weber:entregue')))
  const beforeReturn = structuredClone(g.state.hero)
  expect(confirmReturn(g, order).rewardGranted).toBe(false)
  expect(g.state.hero).toEqual(beforeReturn)
  expect(g.state.hero.items['livro-alsacia']).toBe(1)
  expect(g.state.hero.items['carta-weber']).toBe(1)
  expect(g.state.hero.collection.filter(id => id === 'recado-henri')).toHaveLength(1)
})
