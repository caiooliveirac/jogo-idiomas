// Strasbourg · Rue Mercière (#397), Rue du Vieux-Marché-aux-Poissons (#432) e Rue des Moulins (#447) no mapa: faixa desenhada, nome uma única vez no mapa grande (o rótulo antigo
// de labels não se repete) e legível em qualquer giro; minimapa circular sem texto da rua. Canvas 2D de mentira.
import { describe, expect, it } from 'vitest'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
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

const ruas = strasbourgMapa.ruas!
const nomesRuas = ruas.map(r => r.nome)

describe('Strasbourg · ruas nomeadas no mapa (Rue Mercière + Rue du Vieux-Marché-aux-Poissons + Rue des Moulins)', () => {
  it('mapa grande: as 3 faixas desenhadas e cada nome escrito exatamente 1 vez, legível em 16 giros', () => {
    expect(nomesRuas).toEqual(['Rue Mercière', 'Rue du Vieux-Marché-aux-Poissons', 'Rue des Moulins'])
    const g = newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000 })
    for (let a = 0; a < Math.PI * 2 - 1e-9; a += Math.PI / 8) {
      const f = { x: Math.sin(a), z: -Math.cos(a) }
      const c = contexto()
      const canvas = { width: 0, height: 0, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }), getContext: () => c.proxy } as unknown as HTMLCanvasElement
      desenharMapaGrande(canvas, g, f, { rumo: f, bicicleta: null, pontosEncomenda: [] })
      const t = transformacaoInteira(f, strasbourgMapa.bounds, 800, 600)
      for (const rua of ruas) {
        expect(c.caminhos.some(p => casa(p, cantosRua(rua).map(q => paraTela(t, q)))), `faixa ${rua.nome} em ${a.toFixed(2)}`).toBe(true)
        const nomes = c.textos.filter(x => x.texto === rua.nome)
        expect(nomes, `${rua.nome} único em ${a.toFixed(2)}`).toHaveLength(1)
        expect(Math.abs(nomes[0].rot)).toBeLessThanOrEqual(Math.PI / 2 + 1e-9)
      }
      // os outros rótulos de labels continuam no mapa grande
      for (const l of strasbourgMapa.labels.filter(l => !nomesRuas.includes(l.text))) expect(c.textos.map(x => x.texto)).toContain(l.text)
    }
  })

  it('minimapa circular: com o jogador em cada rua, a faixa dela é desenhada e nenhum nome de rua aparece', () => {
    const g = newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000 })
    for (const [rua, pos] of [[ruas[0], { x: 0, z: -4 }], [ruas[1], { x: 4, z: 8.5 }], [ruas[2], { x: -36, z: 12 }]] as const) {
      g.state.player = { ...pos }
      const f = { x: 0, z: -1 }
      const c = contexto()
      const canvas = { width: 240, height: 240, addEventListener: () => {}, getContext: () => c.proxy } as unknown as HTMLCanvasElement
      createMinimap(canvas, () => g, () => f)(g)
      const t = transformacaoMini(f, g.state.player, 240)
      expect(c.caminhos.some(p => casa(p, cantosRua(rua).map(q => paraTela(t, q)))), rua.nome).toBe(true)
      for (const n of nomesRuas) expect(c.textos.map(x => x.texto)).not.toContain(n)
    }
  })
})
