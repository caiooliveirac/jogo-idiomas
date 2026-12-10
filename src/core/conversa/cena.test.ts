// Enredo como contrato (07/12): a conversa livre fecha a cena que ela substitui. Antes, morador de cena única com
// ficha tinha a cena roteirizada trocada pela conversa e a consequência dela (flag, prêmio, carimbo) nunca vinha.
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../../content/conversa/index.ts'
import { rpg } from '../../content/rpg.ts'
import { world } from '../../content/world.ts'
import { choose, encerrarConversa, newGame, openDialogNode, type Game } from '../game.ts'
import { dueWords } from '../vocab.ts'
import { beatsDaPauta, cenaPendente, estadoBeatDaPauta, fecharCenaPelaConversa } from './cena.ts'
import { enredoDoMorador } from './enredo.ts'
import {
  arvoreSegurancaAtiva, conversaLivreAutoral, forcarArvoreSeguranca, limparArvoreSeguranca,
  pautaAtivaParaCena, pautaParaCena, substituiCena, voltarParaArvoreDeAula,
} from './gatilho.ts'
import { aplicarRecapitulacaoAula } from './ponte.ts'
import type { PautaAula } from './tipos.ts'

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

describe('cena-aula (#846/#912): gatilho com pauta, avanço de beats e árvore de segurança', () => {
  const pautaMala: PautaAula = {
    id: 'dublin-mala-ciaran',
    npc: 'ciaran',
    node: 'ciaran_mala',
    beats: ['ciaran_mala', 'ciaran_etiqueta', 'ciaran_achados'],
    done: 'ciaran:mala',
    funcao: 'oferecer ajuda, ler etiqueta e decidir destino da mala',
    itensCaderno: [
      { orig: 'Can I help?', pt: 'Posso ajudar?', nota: 'oferta direta de ajuda' },
      { orig: 'a green bag', pt: 'uma mala verde', nota: 'adjetivo antes do substantivo' },
      { orig: 'Lost and Found', pt: 'Achados e Perdidos', nota: 'balcão de objetos perdidos' },
    ],
  }

  const dublinComPauta = (): Game => {
    const base = world.cities.dublin.content
    const content = { ...base, pautas: [pautaMala] }
    return newGame(content, world.cities.dublin.map, 'A1', { now: T0, freeExplore: true }, rpg)
  }

  it('sem pauta, substituiCena e conversaLivreAutoral preservam 100% o comportamento atual', () => {
    const g = jogo('dublin')
    expect(pautaParaCena(g.city, 'ciaran', 'ciaran_mala')).toBeNull()
    expect(openDialogNode(g, 'ciaran_mala', 'ciaran')).toBe(true)
    // Ciarán tem `capitulos`: sem pauta, abre sempre pela árvore roteirizada
    expect(substituiCena(g, 'ciaran', false)).toBe(false)
    encerrarConversa(g)
    // Perto do Ciarán com capítulo pendente na rua: conversaLivreAutoral continua retornando null
    const ciaran = g.city.npcs.find(n => n.id === 'ciaran')!
    g.state.player = { ...ciaran.at }
    g.state.closedNear = null
    g.state.modoConvite = false
    expect(conversaLivreAutoral(g, npc => Boolean(FICHAS.dublin[npc]))).toBeNull()
  })

  it('com pauta ativa, substituiCena retorna true para ficha autoral (mesmo com capitulos) e respeita árvore de segurança', () => {
    const g = dublinComPauta()
    expect(pautaParaCena(g.city, 'ciaran', 'ciaran_mala')?.id).toBe('dublin-mala-ciaran')
    expect(openDialogNode(g, 'ciaran_mala', 'ciaran')).toBe(true)
    expect(pautaAtivaParaCena(g, 'ciaran', 'ciaran_mala')?.id).toBe('dublin-mala-ciaran')
    expect(substituiCena(g, 'ciaran', false)).toBe(true)
    // Ficha derivada nunca entra pela pauta autoral
    expect(substituiCena(g, 'ciaran', true)).toBe(false)

    // Modo árvore de segurança forçado bloqueia a substituição em todo o capítulo da pauta
    forcarArvoreSeguranca(g, 'ciaran', 'ciaran_mala', 'sem-rede')
    expect(arvoreSegurancaAtiva(g, 'ciaran', 'ciaran_mala')).toBe(true)
    expect(arvoreSegurancaAtiva(g, 'ciaran', 'ciaran_etiqueta')).toBe(true)
    expect(substituiCena(g, 'ciaran', false)).toBe(false)

    // Limpar ou fechar o diálogo libera novamente
    limparArvoreSeguranca(g, 'ciaran')
    expect(substituiCena(g, 'ciaran', false)).toBe(true)

    // Quando a pauta já foi concluída, substituiCena volta ao padrão (false para NPC com capitulos)
    g.state.flags.push('ciaran:mala')
    expect(pautaAtivaParaCena(g, 'ciaran', 'ciaran_mala')).toBeNull()
    expect(substituiCena(g, 'ciaran', false)).toBe(false)
  })

  it('voltarParaArvoreDeAula reabre exatamente no beatAtual e mantém árvore até fechar o diálogo', () => {
    const g = dublinComPauta()
    expect(voltarParaArvoreDeAula(g, 'ciaran', 'ciaran_etiqueta', 'teto-diario')).toBe(true)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.talking).toBe('ciaran')
    expect(g.state.node).toBe('ciaran_etiqueta')
    expect(substituiCena(g, 'ciaran', false)).toBe(false)

    // Avançando na árvore para ciaran_achados, a rede de segurança continua segurando a cena na árvore
    const rotaB = g.city.dialog.A1.ciaran_etiqueta.choices.find(c => c.next === 'ciaran_achados')!
    choose(g, rotaB)
    expect(g.state.node).toBe('ciaran_achados')
    expect(substituiCena(g, 'ciaran', false)).toBe(false)

    // Ao encerrar o diálogo, a trava temporária é limpa
    encerrarConversa(g)
    expect(arvoreSegurancaAtiva(g, 'ciaran', 'ciaran_achados')).toBe(false)
  })

  it('avança beats da mala pela Rota A (ciaran_mala → ciaran_etiqueta) sem fechar a aula nem vazar para ciaran_busca', () => {
    const g = dublinComPauta()
    const beats = beatsDaPauta(g, pautaMala)
    expect(beats).toEqual(['ciaran_mala', 'ciaran_etiqueta', 'ciaran_achados'])
    expect(estadoBeatDaPauta(g, 'ciaran', pautaMala)).toEqual({
      pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_mala', beatResolvido: false,
    })

    const p1 = fecharCenaPelaConversa(g, 'ciaran', { texto: 'Can I help?', entrada: 'escrita', somenteNos: beats })
    expect(p1).toMatchObject({ node: 'ciaran_mala', terminou: false, beatAtual: 'ciaran_etiqueta', beatResolvido: false })
    expect(g.state.flags).toContain('mala:aberta')
    expect(g.state.flags).not.toContain('ciaran:mala')
    expect(estadoBeatDaPauta(g, 'ciaran', pautaMala)).toEqual({
      pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_etiqueta', beatResolvido: false,
    })

    const p2 = fecharCenaPelaConversa(g, 'ciaran', { texto: 'I can find the owner.', entrada: 'escrita', somenteNos: beats })
    expect(p2).toMatchObject({ node: 'ciaran_etiqueta', terminou: true, beatAtual: 'ciaran_etiqueta', beatResolvido: true })
    expect(g.state.flags).toEqual(expect.arrayContaining(['mala:aberta', 'mala:investigar', 'mala:decidiu', 'ciaran:mala']))
    expect(g.state.hero.items['dublin-luggage-tag']).toBe(1)

    // Na fase 4 (variação), mesmo dizendo "Lost and Found, please.", a cena-aula NÃO vaza para `ciaran_busca`
    expect(fecharCenaPelaConversa(g, 'ciaran', { texto: 'Lost and Found, please.', entrada: 'escrita', somenteNos: beats })).toBeNull()
    expect(g.state.flags).not.toContain('mala:achados')
    expect(estadoBeatDaPauta(g, 'ciaran', pautaMala, { beatAtual: p2!.beatAtual, beatResolvido: p2!.beatResolvido })).toEqual({
      pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_etiqueta', beatResolvido: true,
    })
  })

  it('avança beats da mala pela Rota B (ciaran_mala → ciaran_etiqueta → ciaran_achados) e salva recapitulação no caderno', () => {
    const g = dublinComPauta()
    const beats = beatsDaPauta(g, pautaMala)
    const p1 = fecharCenaPelaConversa(g, 'ciaran', { texto: 'Can I help?', entrada: 'escrita', somenteNos: beats })
    expect(p1).toMatchObject({ node: 'ciaran_mala', beatAtual: 'ciaran_etiqueta', beatResolvido: false })

    const p2 = fecharCenaPelaConversa(g, 'ciaran', { texto: 'Lost and Found, please.', entrada: 'escrita', somenteNos: beats })
    expect(p2).toMatchObject({ node: 'ciaran_etiqueta', terminou: false, beatAtual: 'ciaran_achados', beatResolvido: false })

    const p3 = fecharCenaPelaConversa(g, 'ciaran', { texto: 'My name is Caio. Thank you!', entrada: 'escrita', somenteNos: beats })
    expect(p3).toMatchObject({ node: 'ciaran_achados', terminou: true, beatAtual: 'ciaran_achados', beatResolvido: true })
    expect(g.state.flags).toEqual(expect.arrayContaining(['mala:aberta', 'mala:achados', 'mala:decidiu', 'mala:resolvida', 'ciaran:mala']))
    expect(g.state.hero.items['dublin-lost-found-receipt']).toBe(1)

    // Recapitulação da fase 5 entra no vocab.ts e na fila de revisão espaçada (saveWord normaliza pontuação final)
    const salvos = aplicarRecapitulacaoAula(g, pautaMala.itensCaderno!, { lang: 'en', npc: 'ciaran', pautaId: pautaMala.id, agora: T0 })
    expect(salvos).toBe(3)
    const vencidas = dueWords(g.state.vocab, { lang: 'en', now: T0, limit: 10 }).map(e => e.termo)
    expect(vencidas).toEqual(expect.arrayContaining(['Can I help', 'a green bag', 'Lost and Found']))
  })
})
