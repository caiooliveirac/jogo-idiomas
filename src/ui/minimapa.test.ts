import { expect, it, vi } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { cityOrderProps } from '../core/encomendas.ts'
import { newGame } from '../core/game.ts'
import { createMinimap } from './minimapa.ts'
import type { Vec } from '../core/types.ts'

it('marca moradores e encomendas, acompanha a rotação e respeita overlay', () => {
  const { content, map } = world.cities.freiburg
  const g = newGame(content, map, 'B1', { freeExplore: true }, rpg)
  const orders = cityOrderProps(ORDERS, content, map).map(p => p.renderAt)
  let forward: Vec = { x: 0, z: 1 }, overlay = false
  let pointer!: (e: Pick<PointerEvent, 'clientX' | 'clientY' | 'stopPropagation'>) => void
  const ctx = {
    save: vi.fn(), restore: vi.fn(), clip: vi.fn(), fillRect: vi.fn(),
    translate: vi.fn(), rotate: vi.fn(), strokeText: vi.fn(),
    clearRect: vi.fn(), beginPath: vi.fn(), lineTo: vi.fn(), moveTo: vi.fn(),
    closePath: vi.fn(), fill: vi.fn(), stroke: vi.fn(), fillText: vi.fn(), arc: vi.fn(),
  }
  const canvas = {
    width: 200, height: 200, getContext: () => ctx,
    addEventListener: (_: string, cb: typeof pointer) => { pointer = cb },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
  } as unknown as HTMLCanvasElement
  const draw = createMinimap(canvas, () => overlay ? null : g, () => forward, orders)
  draw(g)
  expect(ctx.arc.mock.calls.length).toBeGreaterThan(orders.length)
  const old = [...ctx.arc.mock.calls]
  ctx.arc.mockClear()
  forward = { x: 1, z: 0 }
  draw(g)
  expect(ctx.arc.mock.calls).not.toEqual(old)
  // No minimapa centrado no herói, o centro do canvas (100, 100) corresponde à posição atual do jogador.
  const click = { clientX: 100, clientY: 100, stopPropagation: vi.fn() }
  overlay = true
  pointer(click)
  expect(g.state.target).toBeNull()
  overlay = false
  pointer(click)
  expect(g.state.target?.x).toBeCloseTo(g.state.player.x)
  expect(g.state.target?.z).toBeCloseTo(g.state.player.z)
})
