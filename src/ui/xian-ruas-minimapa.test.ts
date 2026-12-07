// Xi'an · 北院门 · Beiyuanmen (#439), 化觉巷 · Huajuexiang (#456) e 大皮院 · Dapiyuan (#471) no mapa: faixas desenhadas, cada nome uma única
// vez no mapa grande (rótulo solto do mesmo lugar não se repete) e legível em qualquer giro; minimapa circular sem
// texto das ruas. Canvas 2D de mentira.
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
const NOME2 = '化觉巷 · Huajuexiang'
const NOME3 = '大皮院 · Dapiyuan' // mesmo texto do rótulo solto de labels: só o nome da rua é escrito
const NORTE3 = '大皮院北口 · entrada norte de Dapiyuan' // rótulo distinto (chave 大皮院北口), continua
const SOLTO = '化觉巷 · viela da Mesquita' // rótulo antigo de labels, do mesmo lugar da viela
const ruas = xianMapa.ruas!
const nomes = [NOME, NOME2, NOME3]

describe('Xi\'an · 北院门 · Beiyuanmen, 化觉巷 · Huajuexiang e 大皮院 · Dapiyuan no mapa', () => {
  it('labels intactos: o rótulo solto da viela e o da Grande Mesquita seguem nos dados', () => {
    expect(ruas.map(r => r.nome)).toEqual(nomes)
    expect(xianMapa.labels.filter(l => l.text === SOLTO)).toHaveLength(1)
    expect(xianMapa.labels.filter(l => l.text === '省心楼 · Grande Mesquita')).toHaveLength(1)
    expect(xianMapa.labels.filter(l => l.text === NOME3)).toHaveLength(1)
    expect(xianMapa.labels.filter(l => l.text === NORTE3)).toHaveLength(1)
  })

  it('mapa grande: as 3 faixas desenhadas, cada nome escrito exatamente 1 vez e legível em 16 giros', () => {
    const g = newGame(xian, xianMapa, 'A1', { now: 1000 })
    for (let a = 0; a < Math.PI * 2 - 1e-9; a += Math.PI / 8) {
      const f = { x: Math.sin(a), z: -Math.cos(a) }
      const c = contexto()
      const canvas = { width: 0, height: 0, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }), getContext: () => c.proxy } as unknown as HTMLCanvasElement
      desenharMapaGrande(canvas, g, f, { rumo: f, bicicleta: null, pontosEncomenda: [] })
      const t = transformacaoInteira(f, xianMapa.bounds, 800, 600)
      for (const rua of ruas) {
        expect(c.caminhos.some(p => casa(p, cantosRua(rua).map(q => paraTela(t, q)))), `faixa ${rua.nome} em ${a.toFixed(2)}`).toBe(true)
        const n = c.textos.filter(x => x.texto === rua.nome)
        expect(n, `nome único ${rua.nome} em ${a.toFixed(2)}`).toHaveLength(1)
        expect(Math.abs(n[0].rot)).toBeLessThanOrEqual(Math.PI / 2 + 1e-9)
      }
      // o rótulo solto da viela não se sobrepõe ao nome da rua; os outros rótulos continuam, uma vez cada
      expect(c.textos.map(x => x.texto)).not.toContain(SOLTO)
      expect(c.textos.filter(x => x.texto === '省心楼 · Grande Mesquita')).toHaveLength(1)
      expect(c.textos.filter(x => x.texto === NORTE3)).toHaveLength(1)
      for (const l of xianMapa.labels.filter(l => !nomes.includes(l.text) && l.text !== SOLTO))
        expect(c.textos.filter(x => x.texto === l.text), l.text).toHaveLength(1)
    }
  })

  it('minimapa circular: jogador em cada rua vê a faixa, sem texto de rua', () => {
    for (const [rua, jogador] of [[ruas[0], { x: 0, z: 10 }], [ruas[1], { x: -10, z: -8 }], [ruas[2], { x: 45.75, z: 5 }]] as const) {
      const g = newGame(xian, xianMapa, 'A1', { now: 1000 })
      g.state.player = { ...jogador }
      const f = { x: 0, z: -1 }
      const c = contexto()
      const canvas = { width: 240, height: 240, addEventListener: () => {}, getContext: () => c.proxy } as unknown as HTMLCanvasElement
      createMinimap(canvas, () => g, () => f)(g)
      const t = transformacaoMini(f, g.state.player, 240)
      expect(c.caminhos.some(p => casa(p, cantosRua(rua).map(q => paraTela(t, q)))), rua.nome).toBe(true)
      for (const n of [...nomes, SOLTO]) expect(c.textos.map(x => x.texto)).not.toContain(n)
    }
  })
})
