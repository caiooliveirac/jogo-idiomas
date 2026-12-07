import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { newGame } from '../core/game.ts'
import { cantosRua } from '../core/ruas.ts'
import { anguloLegivel, createMinimap, desenharMapaGrande, paraTela, transformacaoInteira, transformacaoMini } from './minimapa.ts'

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
