import { afterEach, expect, it, vi } from 'vitest'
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

const somMock = vi.hoisted(() => ({
  campainha: vi.fn(),
  somBicicleta: vi.fn(),
}))
vi.mock('./som-bicicleta.ts', () => somMock)

afterEach(() => {
  vi.unstubAllGlobals()
  somMock.campainha.mockReset()
  somMock.somBicicleta.mockReset()
})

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

function makeHarness() {
  const body = new ElementStub()
  vi.stubGlobal('document', { body, createElement: () => new ElementStub() })
  const keys = new Set<string>()
  const view = {
    acaoHeroi: { estado: novaAcao(), quadro: { altura: 0, avanco: 0, progresso: 0 } },
    duracaoGesto: () => 1, frente: () => ({ x: 0, z: 1 }),
  } as unknown as View
  const controller = acoesHeroi(view, keys, () => true)
  const caixa = body.children.find(e => e.id === 'acoesHeroi')!
  const bikeBtn = caixa.children.find(e => e.attrs['aria-label'] === 'bicicleta (B)')!
  const bellBtn = caixa.children.find(e => e.attrs['aria-label'] === 'campainha (Espaço)')!
  return { body, keys, view, controller, ac: view.acaoHeroi.estado, caixa, bikeBtn, bellBtn }
}

it('ações da main #137/#142 funcionam na praça, mas entrada cancela bicicleta/rolagem/corrida e bloqueia teclas e toque', () => {
  const { body, keys, view, controller, ac, caixa, bikeBtn, bellBtn } = makeHarness()
  const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
  expect(controller.tecla('t', g)).toBe(true)
  expect(ac.estiloAndar).toBe(1)
  expect(controller.tecla('b', g)).toBe(true)
  controller.quadro(g, false)
  expect(ac.bicicleta).toBe(true)
  expect(controller.pilotando()).toBe(true)
  expect(bellBtn.hidden).toBe(false)
  expect(g.state.ritmo).toBe(acoes.bicicleta)
  expect(body.dataset.bicicleta).toBe('true')
  expect(caixa.hidden).toBe(false)

  g.state.player = { ...padariaHugInterior.portal.at }
  enterInterior(g, padariaHugInterior.id)
  // Antes do quadro de troca: pilotando() já devolve false; nem pedal nem avanço velho de rolagem rodam.
  expect(controller.pilotando()).toBe(false)
  view.acaoHeroi.quadro.avanco = 20
  const insideStart = { ...g.state.player }
  controller.passo(g, 0.1)
  expect(g.state.player).toEqual(insideStart)
  keys.add('shift')
  controller.quadro(g, false)
  expect(ac.bicicleta).toBe(false)
  expect(ac.pedal).toBeNull()
  expect(ac.correndo).toBe(false)
  expect(ac.atual).toBeNull()
  expect(ac.estiloAndar).toBe(1)
  expect(ac.estacionada?.pos).toEqual(padariaHugInterior.portal.returnAt)
  expect(g.state.ritmo).toBe(1)
  expect(view.acaoHeroi.quadro.avanco).toBe(0)
  expect(body.dataset.bicicleta).toBe('false')
  expect(caixa.hidden).toBe(true)
  expect(bellBtn.hidden).toBe(true)
  expect(somMock.somBicicleta).toHaveBeenLastCalledWith(null, 0)
  for (const key of ['b', 'r', ' ', '1', 't']) expect(controller.tecla(key, g)).toBe(false)
  bikeBtn.click({ stopPropagation() {} })
  bellBtn.click({ stopPropagation() {} })
  expect(ac.bicicleta).toBe(false)
  expect(somMock.campainha).not.toHaveBeenCalled()
  // Nem um ritmo residual do núcleo permite correr dentro do cômodo.
  g.state.ritmo = acoes.bicicleta
  nudge(g, { x: 1, z: 0 }, 0.1)
  expect(dist(insideStart, g.state.player)).toBeCloseTo(escala.movimento.caminhada * 0.1)
  expect(isInteriorBlocked(padariaHugInterior, g.state.player)).toBe(false)

  keys.clear()
  exitInterior(g)
  controller.quadro(g, false)
  expect(caixa.hidden).toBe(false)
  expect(ac.estacionada?.pos).toEqual(padariaHugInterior.portal.returnAt)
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
  expect(ac.estacionada).toBeNull()
  expect(view.acaoHeroi.quadro).toEqual({ altura: 0, avanco: 0, progresso: 0 })
  expect(ac.estiloAndar).toBe(1)
})

it('bicicleta holandesa (#142): física, campainha, som e estacionamento sobrevivem à transição rua ↔ interior', () => {
  const { keys, controller, ac, bellBtn } = makeHarness()
  const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })

  // Monta na praça, toca campainha com Espaço (sem pular) e pedala com física
  expect(controller.tecla('b', g)).toBe(true)
  expect(ac.bicicleta).toBe(true)
  expect(ac.pedal).not.toBeNull()
  expect(controller.pilotando()).toBe(true)
  expect(bellBtn.hidden).toBe(false)

  expect(controller.tecla(' ', g)).toBe(true)
  expect(somMock.campainha).toHaveBeenCalledTimes(1)
  expect(ac.atual).toBeNull()

  const startPos = { ...g.state.player }
  keys.add('w')
  for (let i = 0; i < 15; i++) controller.passo(g, 1 / 30)
  expect(ac.pedal!.v).toBeGreaterThan(0.5)
  expect(dist(startPos, g.state.player)).toBeGreaterThan(0.1)
  controller.quadro(g, true)
  expect(somMock.somBicicleta).toHaveBeenLastCalledWith(ac.pedal, 0)

  // Para e estaciona a bicicleta na praça antes de entrar no interior
  keys.clear()
  ac.pedal!.v = 0
  const parkedAt = { ...g.state.player }
  expect(controller.tecla('b', g)).toBe(true)
  expect(ac.bicicleta).toBe(false)
  expect(ac.pedal).toBeNull()
  expect(controller.pilotando()).toBe(false)
  expect(bellBtn.hidden).toBe(true)
  expect(ac.estacionada?.pos).toEqual(parkedAt)

  // Entra na padaria a pé: bicicleta estacionada fora é preservada e som silenciado
  g.state.player = { ...padariaHugInterior.portal.at }
  enterInterior(g, padariaHugInterior.id)
  somMock.somBicicleta.mockClear()
  controller.quadro(g, false)
  expect(ac.estacionada?.pos).toEqual(parkedAt)
  expect(controller.pilotando()).toBe(false)
  expect(bellBtn.hidden).toBe(true)
  expect(somMock.somBicicleta).toHaveBeenCalledWith(null, 0)

  // Sai da padaria: bicicleta continua esperando no ponto onde foi estacionada
  exitInterior(g)
  controller.quadro(g, false)
  expect(ac.estacionada?.pos).toEqual(parkedAt)
  expect(ac.bicicleta).toBe(false)

  // Monta pedalando até o portal e entra montado: estaciona automaticamente em returnAt e limpa alvo/freio
  g.state.player = { ...parkedAt }
  expect(controller.tecla('b', g)).toBe(true)
  ac.pedal!.rumo = 0.75
  ac.pedal!.v = 3.2
  g.state.target = { x: 10, z: 10 }
  controller.passo(g, 1 / 30) // grava alvo interno e ajusta rumo pela física do pedal
  const rumoAntes = ac.pedal!.rumo
  g.state.player = { ...padariaHugInterior.portal.at }
  enterInterior(g, padariaHugInterior.id)
  const insidePos = { ...g.state.player }
  g.state.target = { x: 0, z: 0 }
  // Antes do quadro, passo() retorna imediatamente sem consumir g.state.target nem mover com colisão da rua
  controller.passo(g, 1 / 30)
  expect(g.state.player).toEqual(insidePos)
  expect(g.state.target).toEqual({ x: 0, z: 0 })

  controller.quadro(g, false)
  expect(ac.bicicleta).toBe(false)
  expect(ac.pedal).toBeNull()
  expect(ac.estacionada).toEqual({ pos: padariaHugInterior.portal.returnAt, rumo: rumoAntes })
  expect(controller.pilotando()).toBe(false)

  // Ao sair em returnAt, remonta imediatamente na bicicleta que ficou esperando fora
  exitInterior(g)
  controller.quadro(g, false)
  expect(controller.tecla('b', g)).toBe(true)
  expect(ac.bicicleta).toBe(true)
  expect(ac.estacionada).toBeNull()
  expect(ac.pedal?.rumo).toBeCloseTo(rumoAntes)
})
