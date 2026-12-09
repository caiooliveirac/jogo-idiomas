// Enredo como contrato (07/12): a conversa livre fecha a cena que ela substitui. Antes, morador de cena única com
// ficha tinha a cena roteirizada trocada pela conversa e a consequência dela (flag, prêmio, carimbo) nunca vinha.
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../../content/conversa/index.ts'
import { rpg } from '../../content/rpg.ts'
import { world } from '../../content/world.ts'
import { newGame, type Game } from '../game.ts'
import { cenaPendente, fecharCenaPelaConversa } from './cena.ts'
import { enredoDoMorador } from './enredo.ts'
import { substituiCena } from './gatilho.ts'

const T0 = Date.UTC(2026, 11, 7, 12)
// Como o jogo de verdade: exploração livre (uma cena que termina a aventura não encerra a partida).
const jogo = (cidade: string): Game => newGame(world.cities[cidade].content, world.cities[cidade].map, 'A1', { now: T0, freeExplore: true }, rpg)
/** Moradores com ficha cuja cena roteirizada a conversa livre substitui, e que têm cena pendente fechável. */
function substituidos(cidade: string) {
  const g = jogo(cidade)
  return g.city.npcs.filter(n => FICHAS[cidade]?.[n.id] && !FICHAS[cidade]?.[n.id]?.cenaPrimeiro && substituiCena(g, n.id)).map(n => ({ npc: n, p: cenaPendente(g, n.id) })).filter(x => x.p)
}

/** Diz, passo a passo, a primeira resposta certa de cada passo, como o jogador faria na conversa livre. */
function viver(g: Game, npcId: string, max = 8) {
  const passos: string[] = []
  for (let k = 0; k < max; k++) {
    const p = cenaPendente(g, npcId)
    if (!p) break
    const r = fecharCenaPelaConversa(g, npcId, { texto: p.certas[0].de, entrada: 'escrita' })
    if (!r) break
    passos.push(`${r.node}${r.terminou ? '.' : '→'}`)
    if (r.terminou) break
  }
  return passos
}

describe('a conversa livre fecha a cena que ela substitui', () => {
  it('existem cenas assim nas cidades de hoje (o problema é real)', () => {
    const total = ['kyoto', 'cairo', 'xian'].reduce((n, c) => n + substituidos(c).length, 0)
    expect(total).toBeGreaterThanOrEqual(10)
  })

  it('as respostas certas da cena, ditas na conversa, fazem a cena acontecer uma vez: flags, consequência e fim', () => {
    let comFim = 0, total = 0
    for (const cidade of ['kyoto', 'cairo', 'xian']) for (const { npc } of substituidos(cidade)) {
      total++
      const g = jogo(cidade)
      const antes = { flags: [...g.state.flags], vocab: Object.keys(g.state.vocab.entries).length }
      // conversa fiada não fecha cena nenhuma, nem mexe no jogo
      expect(fecharCenaPelaConversa(g, npc.id, { texto: 'zzz qqq', entrada: 'escrita' }), `${cidade}/${npc.id}`).toBeNull()
      expect(g.state.flags).toEqual(antes.flags)
      expect(Object.keys(g.state.vocab.entries).length).toBe(antes.vocab)
      expect(g.state.phase).toBe('explorar')

      const passos = viver(g, npc.id)
      expect(passos.length, `${cidade}/${npc.id}`).toBeGreaterThan(0)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.bubble).toBeNull()
      // a evidência das frases é dos turnos da conversa: a cena não deixa outra na fila do Caderno
      expect(g.state.cenas ?? []).toEqual([])
      if (npc.done && g.state.flags.includes(npc.done)) {
        comFim++
        // já aconteceu: nada pendente, e repetir a frase não repete a consequência
        const depois = { flags: [...g.state.flags], dinheiro: g.state.hero.money }
        expect(cenaPendente(g, npc.id)).toBeNull()
        expect(viver(g, npc.id)).toEqual([])
        expect(g.state.flags).toEqual(depois.flags)
        expect(g.state.hero.money).toBe(depois.dinheiro)
      }
    }
    // a grande maioria das cenas substituídas chega ao fim (flag `done`) só pela conversa
    expect(comFim).toBeGreaterThanOrEqual(Math.ceil(total * 0.8))
  })

  it('cena de vários passos continua de onde parou, e cada passo conta uma vez', () => {
    const longa = ['kyoto', 'cairo', 'xian'].flatMap(c => substituidos(c).map(x => ({ c, ...x }))).find(x => x.p!.certas[0].next)!
    expect(longa).toBeTruthy()
    const g = jogo(longa.c)
    const primeiro = cenaPendente(g, longa.npc.id)!
    const r1 = fecharCenaPelaConversa(g, longa.npc.id, { texto: primeiro.certas[0].de, entrada: 'escrita' })!
    expect(r1).toMatchObject({ node: primeiro.node, terminou: false })
    const segundo = cenaPendente(g, longa.npc.id)!
    expect(segundo.node).not.toBe(primeiro.node)
    expect(g.state.cenaLivre?.[longa.npc.id]).toBe(segundo.node)
    // a frase do passo anterior não serve para o passo seguinte (a não ser que também seja resposta certa dele)
    if (!segundo.certas.some(c => c.de === primeiro.certas[0].de)) expect(fecharCenaPelaConversa(g, longa.npc.id, { texto: primeiro.certas[0].de, entrada: 'escrita' })).toBeNull()
  })

  it('intenção reconhecida pelo morador fecha o passo só quando ele tem uma resposta certa e declara o objetivo', () => {
    const casos = ['kyoto', 'cairo', 'xian'].flatMap(c => substituidos(c).map(x => ({ c, ...x })))
    const unica = casos.find(x => x.p!.certas.length === 1 && x.p!.objetivos.length > 0)!
    expect(unica).toBeTruthy()
    const g = jogo(unica.c)
    // objetivo que o passo não declara: nada
    expect(fecharCenaPelaConversa(g, unica.npc.id, { texto: 'com outras palavras', entrada: 'escrita', objetivosResolvidos: ['xx.can.outro'] })).toBeNull()
    const r = fecharCenaPelaConversa(g, unica.npc.id, { texto: 'com outras palavras', entrada: 'fala', objetivosResolvidos: [unica.p!.objetivos[0]] })
    expect(r).toMatchObject({ porIntencao: true, node: unica.p!.node })
    // passo fechado por intenção não vira evidência de produção da frase-modelo
    const ev = g.state.evidence.at(-1)
    if (ev) { expect(ev.producaoPropria).toBe(false); expect(ev.assists).toContain('escolha-guiada') }
    // passo com mais de uma resposta certa não fecha por intenção (não dá para saber qual consequência aplicar)
    const varias = casos.find(x => x.p!.certas.length > 1)
    if (varias) {
      const g2 = jogo(varias.c)
      expect(fecharCenaPelaConversa(g2, varias.npc.id, { texto: 'com outras palavras', entrada: 'escrita', objetivosResolvidos: varias.p!.objetivos })).toBeNull()
    }
  })

  // Revisão do PR #693: a casa de chá da Tanaka-san tem dois passos (pedir; agradecer, que cobra e entrega).
  describe('cena que cobra: uma compra, uma cobrança', () => {
    const PEDIR_DANGO = 'だんごをください。', OBRIGADO = 'ありがとうございます！'
    const tanaka = (dinheiro: number) => {
      const g = jogo('kyoto')
      g.state.hero.money = dinheiro
      expect(cenaPendente(g, 'tanaka')?.node).toBe('tanaka_oi')
      return g
    }
    const feita = (g: Game) => g.state.flags.includes(g.city.npcs.find(n => n.id === 'tanaka')!.done!)

    it('a conversa vendeu no mesmo turno do pedido: a cena inteira acontece e ninguém cobra de novo', () => {
      const g = tanaka(1000)
      // o que a venda da conversa faz antes (ponte.aplicarVenda): cobra e entrega
      g.state.hero.money -= 200
      g.state.hero.items.dango = 1
      const eventos = g.state.events.length
      const r = fecharCenaPelaConversa(g, 'tanaka', { texto: PEDIR_DANGO, entrada: 'escrita', trocaFeita: true })
      expect(r).toMatchObject({ node: 'tanaka_oi', terminou: true })
      expect(g.state.hero.money).toBe(800)
      expect(g.state.hero.items.dango).toBe(1)
      expect(g.state.events.slice(eventos).some(e => e.kind === 'money' || e.kind === 'item')).toBe(false)
      expect(feita(g)).toBe(true)
      expect(cenaPendente(g, 'tanaka')).toBeNull()
      // agradecer depois é só conversa: nada mais é cobrado
      expect(fecharCenaPelaConversa(g, 'tanaka', { texto: OBRIGADO, entrada: 'escrita' })).toBeNull()
      expect(g.state.hero.money).toBe(800)
    })

    it('sem venda na conversa, quem cobra é a cena, uma vez, no passo do pagamento', () => {
      const g = tanaka(1000)
      expect(fecharCenaPelaConversa(g, 'tanaka', { texto: PEDIR_DANGO, entrada: 'escrita' })).toMatchObject({ terminou: false })
      expect(g.state.hero.money).toBe(1000)
      expect(fecharCenaPelaConversa(g, 'tanaka', { texto: OBRIGADO, entrada: 'escrita' })).toMatchObject({ node: 'tanaka_pago', terminou: true })
      expect(g.state.hero.money).toBe(800)
      expect(g.state.hero.items.dango).toBe(1)
      expect(feita(g)).toBe(true)
    })

    it('sem dinheiro, o passo do pagamento não acontece: fica pendente e o jogo diz o que faltou', () => {
      const g = tanaka(100)
      expect(fecharCenaPelaConversa(g, 'tanaka', { texto: PEDIR_DANGO, entrada: 'escrita' })).toMatchObject({ terminou: false })
      const r = fecharCenaPelaConversa(g, 'tanaka', { texto: OBRIGADO, entrada: 'escrita' })
      expect(r).toMatchObject({ node: 'tanaka_pago', terminou: false })
      expect(r!.faltou).toMatch(/Faltam/)
      expect(g.state.hero.money).toBe(100)
      expect(g.state.hero.items.dango ?? 0).toBe(0)
      expect(feita(g)).toBe(false)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.purchaseError).toBeNull()
      // o progresso não se perde: continua no passo do pagamento e fecha quando houver dinheiro
      expect(cenaPendente(g, 'tanaka')?.node).toBe('tanaka_pago')
      g.state.hero.money = 500
      expect(fecharCenaPelaConversa(g, 'tanaka', { texto: OBRIGADO, entrada: 'escrita' })).toMatchObject({ terminou: true })
      expect(g.state.hero.money).toBe(300)
      expect(feita(g)).toBe(true)
    })
  })

  it('o morador sabe da cena pendente pelo contexto (sem a frase pronta) e deixa de saber quando ela acontece', () => {
    const { c, npc, p } = ['kyoto', 'cairo', 'xian'].flatMap(c => substituidos(c).map(x => ({ c, ...x }))).find(x => x.npc.done)!
    const g = jogo(c)
    const antes = enredoDoMorador(g, npc.id)
    expect(antes).toContain('Cena que ainda não aconteceu entre vocês')
    expect(antes).toContain(`«${p!.certas[0].pt}»`)
    expect(antes).not.toContain(p!.certas[0].de)
    viver(g, npc.id)
    if (g.state.flags.includes(npc.done!)) expect(enredoDoMorador(g, npc.id)).not.toContain('Cena que ainda não aconteceu')
  })
})
