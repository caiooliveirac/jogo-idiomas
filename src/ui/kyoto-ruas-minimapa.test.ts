// Kyoto · Sannenzaka (#434), Ninenzaka (#448) e Yasaka-dōri (#460) no mapa: faixas desenhadas, cada nome uma única vez no mapa grande e legível em qualquer
// giro, os 4 rótulos antigos de labels preservados; minimapa circular sem texto da rua. Canvas 2D de mentira.
import { describe, expect, it } from 'vitest'
import { kyoto } from '../content/kyoto.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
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

const ruas = kyotoMapa.ruas!
const rua = ruas[0]
const nomesRuas = ruas.map(r => r.nome)

describe('Kyoto · Sannenzaka, Ninenzaka e Yasaka-dōri no mapa', () => {
  it('labels antigos intactos: 4 rótulos, nenhum com o nome da rua', () => {
    expect(kyotoMapa.labels.map(l => l.text)).toEqual(['お寺 · templo', 'はるとの こうぼう · oficina do Haruto', 'たなかの おちゃや · casa de chá', '京都駅 · estação'])
  })

  it('mapa grande: as 3 faixas desenhadas e cada nome escrito exatamente 1 vez, legível em 16 giros', () => {
    expect(nomesRuas).toEqual(['Sannenzaka', 'Ninenzaka', 'Yasaka-dōri'])
    const g = newGame(kyoto, kyotoMapa, 'A1', { now: 1000 })
    for (let a = 0; a < Math.PI * 2 - 1e-9; a += Math.PI / 8) {
      const f = { x: Math.sin(a), z: -Math.cos(a) }
      const c = contexto()
      const canvas = { width: 0, height: 0, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }), getContext: () => c.proxy } as unknown as HTMLCanvasElement
      desenharMapaGrande(canvas, g, f, { rumo: f, bicicleta: null, pontosEncomenda: [] })
      const t = transformacaoInteira(f, kyotoMapa.bounds, 800, 600)
      for (const r of ruas) {
        expect(c.caminhos.some(p => casa(p, cantosRua(r).map(q => paraTela(t, q)))), `faixa ${r.nome} em ${a.toFixed(2)}`).toBe(true)
        const nomes = c.textos.filter(x => x.texto === r.nome)
        expect(nomes, `${r.nome} único em ${a.toFixed(2)}`).toHaveLength(1)
        expect(Math.abs(nomes[0].rot)).toBeLessThanOrEqual(Math.PI / 2 + 1e-9)
      }
      // os 4 rótulos de labels (templo, oficina, casa de chá, estação) continuam no mapa grande, uma vez cada
      for (const l of kyotoMapa.labels) expect(c.textos.filter(x => x.texto === l.text), l.text).toHaveLength(1)
    }
  })

  it('minimapa circular: faixa desenhada, sem texto da rua', () => {
    const g = newGame(kyoto, kyotoMapa, 'A1', { now: 1000 })
    g.state.player = { x: -6, z: 3 }
    const f = { x: 1, z: 0 }
    const c = contexto()
    const canvas = { width: 240, height: 240, addEventListener: () => {}, getContext: () => c.proxy } as unknown as HTMLCanvasElement
    createMinimap(canvas, () => g, () => f)(g)
    const t = transformacaoMini(f, g.state.player, 240)
    expect(c.caminhos.some(p => casa(p, cantosRua(rua).map(q => paraTela(t, q))))).toBe(true)
    expect(c.textos.map(x => x.texto)).not.toContain('Sannenzaka')
  })

  it('minimapa circular: com o jogador na Yasaka-dōri, a faixa dela é desenhada e nenhum nome de rua aparece', () => {
    const g = newGame(kyoto, kyotoMapa, 'A1', { now: 1000 })
    g.state.player = { x: -5, z: 34 }
    const f = { x: 0, z: 1 }
    const c = contexto()
    const canvas = { width: 240, height: 240, addEventListener: () => {}, getContext: () => c.proxy } as unknown as HTMLCanvasElement
    createMinimap(canvas, () => g, () => f)(g)
    const t = transformacaoMini(f, g.state.player, 240)
    expect(c.caminhos.some(p => casa(p, cantosRua(ruas[2]).map(q => paraTela(t, q))))).toBe(true)
    for (const n of nomesRuas) expect(c.textos.map(x => x.texto)).not.toContain(n)
  })

  it('minimapa circular: com o jogador na Ninenzaka, a faixa dela é desenhada e nenhum nome de rua aparece', () => {
    const g = newGame(kyoto, kyotoMapa, 'A1', { now: 1000 })
    g.state.player = { x: 15, z: -14 }
    const f = { x: 0, z: -1 }
    const c = contexto()
    const canvas = { width: 240, height: 240, addEventListener: () => {}, getContext: () => c.proxy } as unknown as HTMLCanvasElement
    createMinimap(canvas, () => g, () => f)(g)
    const t = transformacaoMini(f, g.state.player, 240)
    expect(c.caminhos.some(p => casa(p, cantosRua(ruas[1]).map(q => paraTela(t, q))))).toBe(true)
    for (const n of nomesRuas) expect(c.textos.map(x => x.texto)).not.toContain(n)
  })
})
