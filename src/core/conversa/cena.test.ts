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
  return g.city.npcs.filter(n => FICHAS[cidade]?.[n.id] && substituiCena(g, n.id)).map(n => ({ npc: n, p: cenaPendente(g, n.id) })).filter(x => x.p)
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
