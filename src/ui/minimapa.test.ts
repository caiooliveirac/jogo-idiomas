import { describe, expect, it, vi } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { newGame } from '../core/game.ts'
import { cantosRua, type Rua } from '../core/ruas.ts'
import { anguloLegivel, createMinimap, desenharMapaGrande, paraMundo, paraTela, transformacaoInteira, transformacaoMini } from './minimapa.ts'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { cityOrderProps } from '../core/encomendas.ts'
import type { Vec } from '../core/types.ts'

/** Contexto 2D de mentira: grava caminhos (moveTo/lineTo até fill) e textos escritos. */
function contexto() {
  const caminhos: { x: number; y: number }[][] = []
  const textos: { texto: string; rot: number }[] = []
  let atual: { x: number; y: number }[] = []
  let rot = 0
  const pilha: number[] = []
  const ctx: Record<string, unknown> = {
    beginPath: () => { atual = [] },
    moveTo: (x: number, y: number) => { atual.push({ x, y }) },
    lineTo: (x: number, y: number) => { atual.push({ x, y }) },
    fill: () => { if (atual.length) caminhos.push(atual) },
    save: () => { pilha.push(rot) },
    restore: () => { rot = pilha.pop() ?? 0 },
    rotate: (a: number) => { rot += a },
    fillText: (texto: string) => { textos.push({ texto, rot }) },
    strokeText: () => {},
  }
  const proxy = new Proxy(ctx, { get: (o, k) => (k in o ? o[k as string] : () => {}), set: () => true })
  return { proxy: proxy as unknown as CanvasRenderingContext2D, caminhos, textos }
}

const casa = (a: { x: number; y: number }[], b: { x: number; y: number }[]) =>
  a.length === b.length && a.every((p, i) => Math.hypot(p.x - b[i].x, p.y - b[i].y) < 1e-6)

const rua = freiburgMapa.ruas![0]
const f = { x: 0, z: -1 }

describe('ruas no mapa', () => {
  it('mapa grande desenha a faixa da Konviktstraße e escreve o nome legível', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
    const c = contexto()
    const canvas = { width: 0, height: 0, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }), getContext: () => c.proxy } as unknown as HTMLCanvasElement
    desenharMapaGrande(canvas, g, f, { rumo: f, bicicleta: null, pontosEncomenda: [] })
    const t = transformacaoInteira(f, freiburgMapa.bounds, 800, 600)
    const esperado = cantosRua(rua).map(p => paraTela(t, p))
    expect(c.caminhos.some(p => casa(p, esperado))).toBe(true)
    const nome = c.textos.find(x => x.texto === 'Konviktstraße')
    expect(nome).toBeTruthy()
    expect(Math.abs(nome!.rot)).toBeLessThanOrEqual(Math.PI / 2 + 1e-9)
  })

  it('minimapa circular desenha a faixa sem escrever o nome', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
    g.state.player = { x: 39.5, z: -4 }
    const c = contexto()
    const canvas = { width: 240, height: 240, addEventListener: () => {}, getContext: () => c.proxy } as unknown as HTMLCanvasElement
    createMinimap(canvas, () => g, () => f)(g)
    const t = transformacaoMini(f, g.state.player, 240)
    const esperado = cantosRua(rua).map(p => paraTela(t, p))
    expect(c.caminhos.some(p => casa(p, esperado))).toBe(true)
    expect(c.textos.map(x => x.texto)).not.toContain('Konviktstraße')
  })

  it('anguloLegivel nunca vira o texto de cabeça para baixo', () => {
    for (let a = -Math.PI; a <= Math.PI; a += Math.PI / 12) {
      const r = anguloLegivel(Math.cos(a), Math.sin(a))
      expect(Math.abs(r)).toBeLessThanOrEqual(Math.PI / 2 + 1e-9)
      expect(Math.abs(Math.sin(r - a))).toBeLessThan(1e-9) // mesma reta
    }
  })
})

describe('ruas no mapa: qualquer giro de câmera (issue #381)', () => {
  const diagonal: Rua = { nome: 'Diagonal Teste', de: { x: -10, z: -5 }, ate: { x: 20, z: 12 }, largura: 4 }
  const mapaDiag = { ...freiburgMapa, ruas: [diagonal] }
  const canvasGrande = (c: ReturnType<typeof contexto>) => ({
    width: 0, height: 0, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }), getContext: () => c.proxy,
  } as unknown as HTMLCanvasElement)

  it('a faixa gira com a câmera e o nome fica legível em 16 ângulos (0..2π), no mapa grande e no mini', () => {
    const casos = [...freiburgMapa.ruas!.map(r => ({ m: freiburgMapa, r })), { m: mapaDiag, r: diagonal }]
    expect(casos.map(c => c.r.nome)).toEqual(['Konviktstraße', 'Fischerau', 'Salzstraße', 'Diagonal Teste'])
    for (const { m, r } of casos) {
      const g = newGame(freiburg, m, 'A1', { now: 1000 })
      // o jogador no meio da rua, para o mini (recortado em volta dele) ter a faixa à vista
      g.state.player = { x: (r.de.x + r.ate.x) / 2, z: (r.de.z + r.ate.z) / 2 }
      for (let a = 0; a < Math.PI * 2 - 1e-9; a += Math.PI / 8) {
        const f = { x: Math.sin(a), z: -Math.cos(a) }
        const grande = contexto()
        desenharMapaGrande(canvasGrande(grande), g, f, { rumo: f, bicicleta: null, pontosEncomenda: [] })
        const t = transformacaoInteira(f, m.bounds, 800, 600)
        // mapa grande: todas as ruas do mapa desenhadas e nomeadas, não só a do caso
        for (const q of m.ruas!) {
          const esperado = cantosRua(q).map(p => paraTela(t, p))
          expect(grande.caminhos.some(p => casa(p, esperado)), `polígono grande ${q.nome} em ${a.toFixed(2)}`).toBe(true)
          const nome = grande.textos.find(x => x.texto === q.nome)
          expect(nome, `nome ${q.nome} no mapa grande em ${a.toFixed(2)}`).toBeTruthy()
          expect(Math.abs(nome!.rot)).toBeLessThanOrEqual(Math.PI / 2 + 1e-9)
        }
        // mini: o polígono acompanha o giro, mas nenhum texto de rua vaza
        const mini = contexto()
        const canvasMini = { width: 240, height: 240, addEventListener: () => {}, getContext: () => mini.proxy } as unknown as HTMLCanvasElement
        createMinimap(canvasMini, () => g, () => f)(g)
        const tm = transformacaoMini(f, g.state.player, 240)
        expect(mini.caminhos.some(p => casa(p, cantosRua(r).map(q => paraTela(tm, q)))), `polígono mini ${r.nome} em ${a.toFixed(2)}`).toBe(true)
        for (const q of m.ruas!) expect(mini.textos.map(x => x.texto)).not.toContain(q.nome)
      }
    }
  })

  it('clique no mapa grande volta ao mundo exato (rect deslocado, 4 giros)', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
    const rect = { left: 17, top: 23, width: 800, height: 600 }
    for (const a of [0, 0.9, 2.4, 4.2]) {
      const f = { x: Math.sin(a), z: -Math.cos(a) }
      const c = contexto()
      const canvas = { width: 0, height: 0, getBoundingClientRect: () => rect, getContext: () => c.proxy } as unknown as HTMLCanvasElement
      const paraClique = desenharMapaGrande(canvas, g, f, { rumo: f, bicicleta: null, pontosEncomenda: [] })
      const t = transformacaoInteira(f, freiburgMapa.bounds, 800, 600)
      for (const p of [{ x: 39.5, z: -4 }, { x: -37.5, z: 4.5 }, { x: 0, z: 0 }, { x: 60, z: 50 }]) {
        const q = paraTela(t, p)
        const volta = paraClique(q.x + rect.left, q.y + rect.top)
        expect(Math.hypot(volta.x - p.x, volta.z - p.z)).toBeLessThan(1e-6)
      }
    }
  })

  it('paraTela ↔ paraMundo fecha em 1e-9 nos 16 ângulos', () => {
    for (let a = 0; a < Math.PI * 2 - 1e-9; a += Math.PI / 8) {
      const f = { x: Math.sin(a), z: -Math.cos(a) }
      const t = transformacaoInteira(f, freiburgMapa.bounds, 800, 600)
      for (const p of [{ x: 39.5, z: -4 }, { x: -50, z: 60 }, { x: 0, z: 0 }]) {
        const q = paraTela(t, p), v = paraMundo(t, q.x, q.y)
        expect(Math.hypot(v.x - p.x, v.z - p.z)).toBeLessThan(1e-9)
      }
    }
  })
})

// Mundo não linear (#21): moradores interativos, encomendas e overlay no minimapa.
describe('minimapa com moradores e encomendas (#21)', () => {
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
})
