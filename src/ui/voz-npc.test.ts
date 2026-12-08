// Voz dos moradores no aparelho (08/12): o áudio vem do servidor (voz de nativo); a voz do navegador saiu.
// Falas do turno pedidas juntas e tocadas em ordem, corte imediato quando o jogador age, medição do que de
// fato tocou (não só dos bytes) e conversa em texto quando o servidor não tem voz.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { avisoSemVoz, criarVozNpc, type ElementoAudio, type MedidaVoz } from './voz-npc.ts'

/** Elemento de áudio de mentira: o teste decide quando "começa a tocar" e quando "acaba". */
function audioFalso() {
  const tocados: string[] = []
  let pausas = 0
  const a: ElementoAudio & { tocar(): void; acabar(): void } = {
    src: '', playbackRate: 1, onended: null, onerror: null, onplaying: null,
    play() { tocados.push(a.src); return Promise.resolve() },
    pause() { pausas++ },
    tocar() { a.onplaying?.() },
    acabar() { a.onended?.() },
  }
  return { a, tocados, pausas: () => pausas }
}
function servidor(respostas: Record<string, { status: number; erro?: string; ms?: number; origem?: string }> = {}) {
  const pedidos: string[] = []
  const f = (async (url: string) => {
    pedidos.push(String(url))
    const r = respostas[String(url)] ?? { status: 200 }
    if (r.status === 200) return new Response(new Blob(['mp3']), { status: 200, headers: { 'x-voz-ms': String(r.ms ?? 180), 'x-voz-origem': r.origem ?? 'api' } })
    if (r.status === 204) return new Response(null, { status: 204 })
    return new Response(JSON.stringify({ erro: r.erro }), { status: r.status })
  }) as unknown as typeof fetch
  return { f, pedidos }
}
const esperar = () => new Promise<void>(r => setTimeout(r, 0))

function montar(respostas?: Parameters<typeof servidor>[0], mudo = false) {
  const au = audioFalso(), s = servidor(respostas)
  let relogio = 1000
  const voz = criarVozNpc({ fetch: s.f, novoAudio: () => au.a, enderecoDe: () => `blob:${s.pedidos.at(-1) ?? 'silencio'}`, soltar: () => undefined, mudo: () => mudo, agora: () => (relogio += 5) })
  return { voz, au, s }
}

describe('voz dos moradores no aparelho', () => {
  it('pede as falas do turno de uma vez, toca em ordem e mede quando o som começou de fato', async () => {
    const { voz, au, s } = montar()
    const medidas: MedidaVoz[] = []
    let fim: boolean | null = null
    void voz.falar(['/voz?i=0', '/voz?i=1'], { ritmo: 0.9, aoComecar: m => medidas.push(m), aoAcabar: inteira => { fim = inteira } })
    await esperar()
    expect(s.pedidos).toEqual(['/voz?i=0', '/voz?i=1']) // as duas juntas, antes de a primeira tocar
    await esperar()
    expect(au.tocados).toHaveLength(1)
    expect(au.a.playbackRate).toBe(0.9)
    expect(voz.falando()).toBe(true)
    expect(medidas).toEqual([]) // bytes no aparelho ainda não são som
    au.a.tocar()
    expect(medidas).toHaveLength(1)
    expect(medidas[0]).toMatchObject({ servidorMs: 180, origem: 'api' })
    expect(medidas[0].tocandoMs).toBeGreaterThanOrEqual(medidas[0].recebidoMs)
    au.a.acabar(); await esperar(); await esperar()
    expect(au.tocados).toHaveLength(2)
    au.a.tocar() // a segunda fala não gera outra medida de início
    expect(medidas).toHaveLength(1)
    au.a.acabar(); await esperar(); await esperar()
    expect(fim).toBe(true)
    expect(voz.falando()).toBe(false)
  })

  it('o jogador age: a fala em curso e a fila param na hora, e a parte cortada não toca depois', async () => {
    const { voz, au } = montar()
    let acabou = false
    void voz.falar(['/voz?i=0', '/voz?i=1'], { aoAcabar: () => { acabou = true } })
    await esperar(); await esperar()
    au.a.tocar()
    const corte = voz.parar()
    expect(corte).not.toBeNull()
    expect(corte!).toBeLessThan(50)
    expect(au.pausas()).toBe(1)
    expect(voz.falando()).toBe(false)
    au.a.acabar(); await esperar(); await esperar()
    expect(au.tocados).toHaveLength(1) // a segunda fala nunca começou
    expect(acabou).toBe(false)
    expect(voz.parar()).toBeNull() // nada tocando: nada a cortar
  })

  it('🔊 repetir usa o áudio já baixado; som desligado não pede nem toca', async () => {
    const { voz, au, s } = montar()
    void voz.falar(['/voz?i=0']); await esperar(); await esperar(); au.a.acabar(); await esperar(); await esperar()
    void voz.falar(['/voz?i=0']); await esperar(); await esperar()
    expect(s.pedidos).toEqual(['/voz?i=0'])
    expect(au.tocados).toHaveLength(2)
    const calado = montar(undefined, true)
    let fim: boolean | null = null
    await calado.voz.falar(['/voz?i=0'], { aoAcabar: i => { fim = i } })
    expect(calado.s.pedidos).toEqual([])
    expect(calado.au.tocados).toEqual([])
    expect(fim).toBe(false)
  })

  it('servidor sem voz (sem crédito, teto, desligada): nada toca, o motivo fica dito e a conversa segue em texto', async () => {
    const { voz, au } = montar({ '/voz?i=0': { status: 503, erro: 'voz-sem-credito' } })
    let fim: boolean | null = null
    await voz.falar(['/voz?i=0'], { aoAcabar: i => { fim = i } })
    expect(au.tocados).toEqual([])
    expect(fim).toBe(false)
    expect(voz.indisponivel()).toBe('voz-sem-credito')
    expect(avisoSemVoz(voz.indisponivel())).toContain('sem crédito')
    expect(avisoSemVoz('voz-teto')).toContain('teto diário')
    expect(avisoSemVoz('')).toBe('')
    // fala que é só ação de cena (204): não é erro
    const so = montar({ '/voz?i=0': { status: 204 } })
    await so.voz.falar(['/voz?i=0'])
    expect(so.voz.indisponivel()).toBe('')
  })

  it('o primeiro gesto do jogador destrava o elemento de áudio uma vez (iPhone)', async () => {
    const { voz, au } = montar()
    voz.destravar(); voz.destravar()
    await esperar()
    expect(au.tocados).toEqual(['blob:silencio'])
    expect(au.pausas()).toBe(1)
  })

  it('a conversa livre não usa mais a voz do navegador', () => {
    for (const arquivo of ['conversa-livre.ts', 'voz-npc.ts']) {
      const fonte = readFileSync(new URL(`./${arquivo}`, import.meta.url), 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '')
      expect(fonte.includes('speechSynthesis') || fonte.includes('SpeechSynthesisUtterance'), arquivo).toBe(false)
    }
  })

  it('sem rede (navigator.onLine === false) com o fetch do navegador: nenhuma chamada sai e segue em texto', async () => {
    const chamadas: string[] = []
    const original = globalThis.fetch
    globalThis.fetch = (async (u: string) => { chamadas.push(String(u)); return new Promise(() => {}) }) as typeof fetch
    const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true })
    try {
      const au = audioFalso()
      const voz = criarVozNpc({ novoAudio: () => au.a, mudo: () => false })
      let fim: boolean | null = null
      await voz.falar(['/jogo/api/conversa/voz?i=0'], { aoAcabar: i => { fim = i } })
      expect(chamadas).toEqual([])
      expect(au.tocados).toEqual([])
      expect(fim).toBe(false)
    } finally {
      globalThis.fetch = original
      if (nav) Object.defineProperty(globalThis, 'navigator', nav)
      else delete (globalThis as { navigator?: unknown }).navigator
    }
  })
})
