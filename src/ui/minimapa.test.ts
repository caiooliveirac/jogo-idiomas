import { expect, it, vi } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { cityOrderProps } from '../core/encomendas.ts'
import { newGame } from '../core/game.ts'
import { createMinimap } from './minimapa.ts'
import type { Vec } from '../core/types.ts'

it('marca todos os moradores e encomendas, acompanha a rotação e respeita overlay', () => {
  const { content, map } = world.cities.freiburg
  const g = newGame(content, map, 'B1', { freeExplore: true }, rpg)
  const orders = cityOrderProps(ORDERS, content, map).map(p => p.renderAt)
  let forward: Vec = { x: 0, z: 1 }, overlay = false
  let pointer!: (e: Pick<PointerEvent, 'clientX' | 'clientY' | 'stopPropagation'>) => void
  const ctx = {
    clearRect: vi.fn(), beginPath: vi.fn(), lineTo: vi.fn(), moveTo: vi.fn(),
    closePath: vi.fn(), fill: vi.fn(), stroke: vi.fn(), fillText: vi.fn(), arc: vi.fn(),
  }
  const canvas = {
    width: 200, height: 200, getContext: () => ctx,
    addEventListener: (_: string, cb: typeof pointer) => { pointer = cb },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
  } as unknown as HTMLCanvasElement
  const draw = createMinimap(canvas, () => g, () => forward, () => overlay, orders)
  draw(g)
  const dots = ctx.arc.mock.calls.filter(c => c[2] === 3.2 || c[2] === 3.4)
  expect(dots).toHaveLength(content.npcs.length + 1 + orders.length + 1) // Lena + jogador
  const old = [...ctx.arc.mock.calls]
  ctx.arc.mockClear()
  forward = { x: 1, z: 0 }
  draw(g)
  expect(ctx.arc.mock.calls).not.toEqual(old)
  const player = ctx.arc.mock.calls.at(-1)!
  const click = { clientX: player[0], clientY: player[1], stopPropagation: vi.fn() }
  overlay = true
  pointer(click)
  expect(g.state.target).toBeNull()
  overlay = false
  pointer(click)
  expect(g.state.target?.x).toBeCloseTo(g.state.player.x)
  expect(g.state.target?.z).toBeCloseTo(g.state.player.z)
})
