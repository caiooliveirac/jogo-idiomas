// Xi'an · 北院门 · Beiyuanmen no mapa (#439): faixa desenhada, nome uma única vez no mapa grande (o rótulo antigo
// de labels não se repete) e legível em qualquer giro; minimapa circular sem texto da rua. Canvas 2D de mentira.
import { describe, expect, it } from 'vitest'
import { xian } from '../content/xian.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { newGame } from '../core/game.ts'
import { cantosRua } from '../core/ruas.ts'
import { createMinimap, desenharMapaGrande, paraTela, transformacaoInteira, transformacaoMini } from './minimapa.ts'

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

const NOME = '北院门 · Beiyuanmen'
const rua = xianMapa.ruas![0]

describe('Xi\'an · 北院门 · Beiyuanmen no mapa', () => {
  it('mapa grande: faixa desenhada e "北院门 · Beiyuanmen" escrito exatamente 1 vez, legível em 16 giros', () => {
    const g = newGame(xian, xianMapa, 'A1', { now: 1000 })
    for (let a = 0; a < Math.PI * 2 - 1e-9; a += Math.PI / 8) {
      const f = { x: Math.sin(a), z: -Math.cos(a) }
      const c = contexto()
      const canvas = { width: 0, height: 0, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }), getContext: () => c.proxy } as unknown as HTMLCanvasElement
      desenharMapaGrande(canvas, g, f, { rumo: f, bicicleta: null, pontosEncomenda: [] })
      const t = transformacaoInteira(f, xianMapa.bounds, 800, 600)
      expect(c.caminhos.some(p => casa(p, cantosRua(rua).map(q => paraTela(t, q)))), `faixa em ${a.toFixed(2)}`).toBe(true)
      const nomes = c.textos.filter(x => x.texto === NOME)
      expect(nomes, `nome único em ${a.toFixed(2)}`).toHaveLength(1)
      expect(Math.abs(nomes[0].rot)).toBeLessThanOrEqual(Math.PI / 2 + 1e-9)
      // os outros rótulos de labels continuam no mapa grande
      for (const l of xianMapa.labels.filter(l => l.text !== NOME)) expect(c.textos.map(x => x.texto)).toContain(l.text)
    }
  })

  it('minimapa circular: faixa desenhada, sem texto da rua', () => {
    const g = newGame(xian, xianMapa, 'A1', { now: 1000 })
    g.state.player = { x: 0, z: 10 }
    const f = { x: 0, z: -1 }
    const c = contexto()
    const canvas = { width: 240, height: 240, addEventListener: () => {}, getContext: () => c.proxy } as unknown as HTMLCanvasElement
    createMinimap(canvas, () => g, () => f)(g)
    const t = transformacaoMini(f, g.state.player, 240)
    expect(c.caminhos.some(p => casa(p, cantosRua(rua).map(q => paraTela(t, q))))).toBe(true)
    expect(c.textos.map(x => x.texto)).not.toContain(NOME)
  })
})
