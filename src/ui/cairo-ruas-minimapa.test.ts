// Cairo · شارع المعز · Shari' al-Muizz (#575), سوق الصاغة · Suq al-Sagha (#907) e حارة الدرب الأصفر · Harat al-Darb al-Asfar (#969) no mapa: faixas desenhadas, cada
// nome uma única vez no mapa grande (os rótulos soltos de labels[0], labels[5] e labels[6] não se repetem) e legível em qualquer
// giro; minimapa circular sem texto das ruas. Canvas 2D de mentira.
import { describe, expect, it } from 'vitest'
import { cairo } from '../content/cairo.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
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

const NOME = "شارع المعز · Shari' al-Muizz" // mesmo texto do rótulo solto labels[0]: só o nome da rua é escrito
const NOME2 = 'سوق الصاغة · Suq al-Sagha' // mesmo texto do rótulo solto labels[5]: só o nome da rua é escrito
const NOME3 = 'حارة الدرب الأصفر · Harat al-Darb al-Asfar' // mesmo texto do rótulo solto labels[6]: só o nome da rua é escrito
const ruas = cairoMapa.ruas!
const nomes = [NOME, NOME2, NOME3]

describe("Cairo · شارع المعز · Shari' al-Muizz, سوق الصاغة · Suq al-Sagha e حارة الدرب الأصفر · Harat al-Darb al-Asfar no mapa", () => {
  it('labels intactos: os rótulos soltos das 3 ruas e os 9 originais seguem nos dados', () => {
    expect(ruas.map(r => r.nome)).toEqual(nomes)
    expect(cairoMapa.labels.filter(l => l.text === NOME)).toHaveLength(1)
    expect(cairoMapa.labels.filter(l => l.text === NOME2)).toHaveLength(1)
    expect(cairoMapa.labels.filter(l => l.text === NOME3)).toHaveLength(1)
    expect(cairoMapa.labels.length).toBeGreaterThanOrEqual(9)
    expect(cairoMapa.labels.slice(0, 9).map(l => l.text)).toEqual([
      NOME, 'قهوة · ahwa do ʿAmm Sayyid', 'مجموعة قلاوون · Complexo de Qalawun',
      'سبيل كتخدا · Sabil-Kuttab de Katkhuda', 'محطة مصر · estação',
      NOME2, 'حارة الدرب الأصفر · Harat al-Darb al-Asfar',
      'خان الخليلي · Khan el-Khalili', 'ساحة الخان · Largo do Khan',
    ])
  })

  it('mapa grande: as 3 faixas desenhadas, cada nome escrito exatamente 1 vez e legível em 16 giros', () => {
    const g = newGame(cairo, cairoMapa, 'A1', { now: 1000 })
    for (let a = 0; a < Math.PI * 2 - 1e-9; a += Math.PI / 8) {
      const f = { x: Math.sin(a), z: -Math.cos(a) }
      const c = contexto()
      const canvas = { width: 0, height: 0, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }), getContext: () => c.proxy } as unknown as HTMLCanvasElement
      desenharMapaGrande(canvas, g, f, { rumo: f, bicicleta: null, pontosEncomenda: [] })
      const t = transformacaoInteira(f, cairoMapa.bounds, 800, 600)
      for (const rua of ruas) {
        expect(c.caminhos.some(p => casa(p, cantosRua(rua).map(q => paraTela(t, q)))), `faixa ${rua.nome} em ${a.toFixed(2)}`).toBe(true)
        const n = c.textos.filter(x => x.texto === rua.nome)
        expect(n, `nome único ${rua.nome} em ${a.toFixed(2)}`).toHaveLength(1)
        expect(Math.abs(n[0].rot)).toBeLessThanOrEqual(Math.PI / 2 + 1e-9)
      }
      // os rótulos soltos labels[0], labels[5] e labels[6] não se sobrepõem aos nomes das ruas; os demais continuam, uma vez cada
      for (const l of cairoMapa.labels.filter(l => !nomes.includes(l.text)))
        expect(c.textos.filter(x => x.texto === l.text), l.text).toHaveLength(1)
    }
  })

  it('minimapa circular: jogador em cada rua vê a faixa, sem texto de rua', () => {
    for (const [rua, jogador] of [[ruas[0], { x: 0, z: 10 }], [ruas[1], { x: 22, z: 10 }], [ruas[2], { x: 42, z: 10 }]] as const) {
      const g = newGame(cairo, cairoMapa, 'A1', { now: 1000 })
      g.state.player = { ...jogador }
      const f = { x: 0, z: -1 }
      const c = contexto()
      const canvas = { width: 240, height: 240, addEventListener: () => {}, getContext: () => c.proxy } as unknown as HTMLCanvasElement
      createMinimap(canvas, () => g, () => f)(g)
      const t = transformacaoMini(f, g.state.player, 240)
      expect(c.caminhos.some(p => casa(p, cantosRua(rua).map(q => paraTela(t, q)))), rua.nome).toBe(true)
      for (const n of nomes) expect(c.textos.map(x => x.texto)).not.toContain(n)
    }
  })
})
