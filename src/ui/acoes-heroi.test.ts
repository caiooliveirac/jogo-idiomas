import { expect, it, vi } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { padariaHugInterior } from '../content/interiores.ts'
import { escala } from '../content/escala.ts'
import { acoes, novaAcao } from '../core/acao.ts'
import { newGame, nudge } from '../core/game.ts'
import { enterInterior, exitInterior, isInteriorBlocked } from '../core/interiores.ts'
import { dist } from '../core/map.ts'
import type { View } from '../render/scene.ts'
import { acoesHeroi } from './acoes-heroi.ts'

it('ações da main #137 funcionam na praça, mas entrada cancela bicicleta/rolagem/corrida e bloqueia teclas e toque', () => {
  class ElementStub {
    id = ''
    hidden = false
    textContent = ''
    children: ElementStub[] = []
    dataset: Record<string, string> = {}
    attrs: Record<string, string> = {}
    click: (e: { stopPropagation(): void }) => void = () => {}
    append(...xs: ElementStub[]) { this.children.push(...xs) }
    addEventListener(_type: string, cb: typeof this.click) { this.click = cb }
    setAttribute(k: string, v: string) { this.attrs[k] = v }
  }
  const body = new ElementStub()
  vi.stubGlobal('document', { body, createElement: () => new ElementStub() })
  const keys = new Set<string>()
  const view = {
    acaoHeroi: { estado: novaAcao(), quadro: { altura: 0, avanco: 0, progresso: 0 } },
    duracaoGesto: () => 1, frente: () => ({ x: 0, z: 1 }),
  } as unknown as View
  try {
    const controller = acoesHeroi(view, keys, () => true)
    const ac = view.acaoHeroi.estado
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
    const caixa = body.children.find(e => e.id === 'acoesHeroi')!
    const bikeBtn = caixa.children.find(e => e.attrs['aria-label'] === 'bicicleta (B)')!
    expect(controller.tecla('t', g)).toBe(true)
    expect(ac.estiloAndar).toBe(1)
    expect(controller.tecla('b', g)).toBe(true)
    controller.quadro(g, false)
    expect(ac.bicicleta).toBe(true)
    expect(g.state.ritmo).toBe(acoes.bicicleta)
    expect(body.dataset.bicicleta).toBe('true')
    expect(caixa.hidden).toBe(false)

    g.state.player = { ...padariaHugInterior.portal.at }
    enterInterior(g, padariaHugInterior.id)
    // Antes do quadro de troca: nem avanço velho de rolagem, nem colisão da rua.
    view.acaoHeroi.quadro.avanco = 20
    const insideStart = { ...g.state.player }
    controller.passo(g, 0.1)
    expect(g.state.player).toEqual(insideStart)
    keys.add('shift')
    controller.quadro(g, false)
    expect(ac.bicicleta).toBe(false)
    expect(ac.correndo).toBe(false)
    expect(ac.atual).toBeNull()
    expect(ac.estiloAndar).toBe(1)
    expect(g.state.ritmo).toBe(1)
    expect(view.acaoHeroi.quadro.avanco).toBe(0)
    expect(body.dataset.bicicleta).toBe('false')
    expect(caixa.hidden).toBe(true)
    for (const key of ['b', 'r', ' ', '1', 't']) expect(controller.tecla(key, g)).toBe(false)
    bikeBtn.click({ stopPropagation() {} })
    expect(ac.bicicleta).toBe(false)
    // Nem um ritmo residual do núcleo permite correr dentro do cômodo.
    g.state.ritmo = acoes.bicicleta
    nudge(g, { x: 1, z: 0 }, 0.1)
    expect(dist(insideStart, g.state.player)).toBeCloseTo(escala.movimento.caminhada * 0.1)
    expect(isInteriorBlocked(padariaHugInterior, g.state.player)).toBe(false)

    keys.clear()
    exitInterior(g)
    controller.quadro(g, false)
    expect(caixa.hidden).toBe(false)
    expect(controller.tecla('r', g)).toBe(true)
    expect(ac.atual).toBe('rolar')
    g.state.t += 0.5
    controller.quadro(g, false)
    expect(view.acaoHeroi.quadro.avanco).toBeGreaterThan(0)
    const before = { ...g.state.player }
    controller.passo(g, 0.05)
    // Avanço, se permitido pelos colisores da rua, não altera o estado do interior.
    expect(g.state.interior).toBeNull()
    expect(dist(before, g.state.player)).toBeGreaterThan(0)

    const replay = newGame(freiburg, freiburgMapa, 'A1', { now: 2000 })
    controller.quadro(replay, false)
    expect(ac.atual).toBeNull()
    expect(view.acaoHeroi.quadro).toEqual({ altura: 0, avanco: 0, progresso: 0 })
    expect(ac.estiloAndar).toBe(1)
  } finally { vi.unstubAllGlobals() }
})
