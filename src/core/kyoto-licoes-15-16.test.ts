// Lições 15 e 16 de Kyoto (loja de ferramentas do Sato-san e konbini do Kenji): norte, cobertura,
// percurso nos três níveis (erro recuperável, produção própria, saída sem `fim`) e a trilha com os nomes novos.
// Arquivo dedicado para não conflitar com missões paralelas que criam outras licao-NN.
import { describe, expect, it } from 'vitest'
import { kyoto } from '../content/kyoto.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { cobertura, conferirNorte, fragmentosDoItem, licoesDe, servidoPor, trechosDaCidade } from './curriculo.ts'
import { newGame, step, choose, visibleChoices, sayFree, type Game } from './game.ts'
import { LEVELS, type Level } from './types.ts'
import { renderTrilhaHtml } from '../ui/trilha.ts'

const L15 = 'ja.licao.irodori-a1-15'
const L16 = 'ja.licao.irodori-a1-16'
const itensDaLicao = (id: string) => licoesDe(CURRICULOS.ja).find(l => l.id === id)!.itens

/** Leva o jogador até o morador e abre a conversa (modo convite desligado, como nos testes). */
function irAte(g: Game, npcId: string) {
  const npc = kyoto.npcs.find(n => n.id === npcId)!
  g.state.player = { ...npc.at }
  g.state.target = null
  for (let i = 0; i < 10 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
}
const okChoice = (g: Game, trecho: string) => visibleChoices(g).find(c => c.ok && !c.info && c.de.includes(trecho))!
const wrongChoice = (g: Game) => visibleChoices(g).find(c => !c.ok)!

describe('Kyoto · lições 15 e 16: norte e cobertura', () => {
  it('conferirNorte devolve vazio (toda cena declara itens reais e usa as formas)', () => {
    expect(conferirNorte(kyoto, CURRICULOS.ja)).toEqual([])
  })
  it('todos os itens das lições 15 e 16 são servidos por cenas ou moradores de Kyoto', () => {
    const serve = servidoPor(kyoto)
    for (const id of [...itensDaLicao(L15), ...itensDaLicao(L16)]) {
      expect(serve.get(id), id).toBeTruthy()
      expect(serve.get(id)!.length, id).toBeGreaterThan(0)
    }
  })
  it('todo item com forma escrita das lições 15 e 16 aparece no texto do jogo (cobertura)', () => {
    const cob = cobertura(CURRICULOS.ja, trechosDaCidade(kyoto))
    const porItem = new Map(cob.map(c => [c.item, c]))
    const comForma = [...itensDaLicao(L15), ...itensDaLicao(L16)]
      .map(id => CURRICULOS.ja.itens.find(i => i.id === id)!)
      .filter(i => fragmentosDoItem(i).length > 0)
    // Lição 15: 7 itens com forma (guia de andares e exclamação não têm forma normalizada). Lição 16: 10.
    expect(comForma.filter(i => itensDaLicao(L15).includes(i.id)).length).toBe(7)
    expect(comForma.filter(i => itensDaLicao(L16).includes(i.id)).length).toBe(10)
    for (const i of comForma) {
      const c = porItem.get(i.id)!
      expect(c.onde.length, `${i.id} sem ocorrência`).toBeGreaterThan(0)
    }
  })
  it('o jogador diz as formas das lições 15 e 16 (producoes/choices), não só ouve', () => {
    const cob = cobertura(CURRICULOS.ja, trechosDaCidade(kyoto))
    const porItem = new Map(cob.map(c => [c.item, c]))
    for (const id of ['ja.can.perguntar-onde-comprar', 'ja.gram.ga-hoshii', 'ja.can.perguntar-andar-do-produto',
      'ja.can.comentar-produtos', 'ja.can.perguntar-preco', 'ja.can.pedir-quantidade', 'ja.can.responder-no-caixa',
      'ja.gram.kore-ikura', 'ja.gram.kono-sono-ano', 'ja.gram.zutsu']) {
      expect(porItem.get(id)!.jogadorDiz, id).toBe(true)
    }
  })
})

describe('Kyoto · lições 15 e 16: percurso nos três níveis', () => {
  for (const level of LEVELS) {
    it(`${level}: Sato-san — erro recuperável, produção própria e saída em explorar (sem fim)`, () => {
      const g = newGame(kyoto, kyotoMapa, level, {}, rpg)
      irAte(g, 'sato')
      expect(g.state.node).toBe('sato_loja')
      expect(g.state.phase).toBe('dialogo')

      // Erro recuperável: a escolha errada reformula e mantém o nó aberto.
      const antes = g.state.nodeMistakes
      choose(g, wrongChoice(g))
      expect(g.state.node).toBe('sato_loja')
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.nodeMistakes).toBe(antes + 1)
      expect(g.state.shown.map(l => l.de).join(' ')).toContain('のみがほしいんですが')

      // Produção própria: variante autoral não exibida, dita com sayFree.
      const livre = sayFree(g, 'のみがほしいんですが、どこで買えますか？')
      expect(livre).not.toBeNull()
      expect(livre!.ok).toBe(true)
      expect(g.state.node).toBe('sato_andares')
      expect(g.state.evidence.some(e => e.producaoPropria)).toBe(true)

      // Guia de andares → comentar produtos → placas → saída.
      choose(g, okChoice(g, '何階ですか'))
      expect(g.state.node).toBe('sato_kaimono')
      expect(g.state.shown.map(l => l.de).join(' ')).not.toContain('かわいいですね')
      choose(g, okChoice(g, 'かわいいですね'))
      expect(g.state.node).toBe('sato_placas')
      // A placa da porta aparece como texto a ler; o Sato não diz a resposta antes da escolha.
      expect(g.state.shown.some(l => l.who === 'sato_placa' && l.de === '引く')).toBe(true)
      expect(g.state.shown.filter(l => l.who === 'sato').map(l => l.de).join(' ')).not.toContain('引く')
      choose(g, wrongChoice(g))
      expect(g.state.node).toBe('sato_placas')
      expect(g.state.shown.map(l => l.de).join(' ')).toContain('引く')
      choose(g, okChoice(g, '引く'))
      expect(g.state.phase).toBe('explorar')
      expect(g.state.node).toBeNull()
      expect(g.state.flags).toContain('sato:loja')
    })

    it(`${level}: Kenji — erro recuperável, produção própria, caixa e saída em explorar (sem fim)`, () => {
      const g = newGame(kyoto, kyotoMapa, level, {}, rpg)
      // Primeiro o Sato, para o Kenji reagir à compra da rua (flag sato:loja).
      irAte(g, 'sato')
      choose(g, okChoice(g, 'どこで買えますか'))
      choose(g, okChoice(g, '何階ですか'))
      choose(g, okChoice(g, '安い'))
      choose(g, okChoice(g, '引く'))
      expect(g.state.flags).toContain('sato:loja')
      expect(g.state.flags).toContain('sato:comprou')

      irAte(g, 'kenji')
      expect(g.state.node).toBe('kenji_konbini')
      const chegada = g.state.shown.map(l => l.de).join(' ')
      expect(chegada).toContain('のみを')
      expect(chegada).toContain('ましたね')

      const antes = g.state.nodeMistakes
      choose(g, wrongChoice(g))
      expect(g.state.node).toBe('kenji_konbini')
      expect(g.state.nodeMistakes).toBe(antes + 1)
      expect(g.state.shown.map(l => l.de).join(' ')).toContain('これ、いくらですか')

      const livre = sayFree(g, 'これは、いくらですか？')
      expect(livre).not.toBeNull()
      expect(g.state.node).toBe('kenji_preco')
      expect(g.state.evidence.some(e => e.producaoPropria)).toBe(true)

      // O desconto decide o preço: quem não entende はんがく (escolhe 二百円) é corrigido e continua no nó.
      choose(g, visibleChoices(g).find(c => !c.ok && c.de.includes('二百円'))!)
      expect(g.state.node).toBe('kenji_preco')
      expect(g.state.shown.map(l => l.de).join(' ')).toMatch(/はんがく|半額/)
      choose(g, okChoice(g, '半額'))
      expect(g.state.node).toBe('kenji_kazu')
      // Contador errado (ひとり) reformula com ひとつずつ.
      choose(g, wrongChoice(g))
      expect(g.state.node).toBe('kenji_kazu')
      expect(g.state.shown.map(l => l.de).join(' ')).toContain('ひとつずつ')
      expect(sayFree(g, 'ひとつずつください')?.ok).toBe(true)
      expect(g.state.node).toBe('kenji_caixa')
      // Cada pergunta do caixa é uma cena: sacola → esquentar → hashi.
      expect(g.state.shown.map(l => l.de).join(' ')).toContain('ふくろは、いりますか')
      choose(g, okChoice(g, 'はい、おねがいします'))
      expect(g.state.node).toBe('kenji_atatame')
      expect(g.state.shown.map(l => l.de).join(' ')).toContain('あたためますか')
      // Erro típico: responder com o verbo dele (あたためます = eu esquento).
      choose(g, wrongChoice(g))
      expect(g.state.node).toBe('kenji_atatame')
      expect(g.state.shown.map(l => l.de).join(' ')).toContain('はい、おねがいします')
      choose(g, okChoice(g, '大丈夫'))
      expect(g.state.node).toBe('kenji_hashi')
      expect(g.state.shown.map(l => l.de).join(' ')).toContain('おはし')
      const dinheiro = g.state.hero.money
      choose(g, okChoice(g, 'はい、おねがいします'))
      expect(g.state.phase).toBe('explorar')
      expect(g.state.node).toBeNull()
      expect(g.state.flags).toContain('kenji:konbini')
      expect(g.state.hero.items.dango).toBe(1)
      // Cobra o total que o Kenji disse (ぜんぶで、ろっぴゃく円 → 600).
      expect(dinheiro - g.state.hero.money).toBe(600)
    })

    it(`${level}: Kenji só fala do formão se o jogador comprou; se só passou na loja, lembra da loja`, () => {
      const g = newGame(kyoto, kyotoMapa, level, {}, rpg)
      irAte(g, 'sato')
      choose(g, okChoice(g, 'どこで買えますか'))
      choose(g, okChoice(g, '何階ですか'))
      choose(g, okChoice(g, 'かわいいですね'))
      choose(g, okChoice(g, '引く'))
      expect(g.state.flags).toContain('sato:loja')
      expect(g.state.flags).not.toContain('sato:comprou')
      irAte(g, 'kenji')
      const chegada = g.state.shown.map(l => l.de).join(' ')
      expect(chegada).not.toContain('のみを')
      expect(chegada).toContain('のみの店')
    })

    it(`${level}: recusar no caixa com 大丈夫 também encerra em explorar`, () => {
      const g = newGame(kyoto, kyotoMapa, level, {}, rpg)
      irAte(g, 'kenji')
      choose(g, okChoice(g, 'これ、いくらですか'))
      choose(g, okChoice(g, '半額'))
      choose(g, okChoice(g, 'ひとつずつ'))
      expect(g.state.node).toBe('kenji_caixa')
      choose(g, okChoice(g, '大丈夫'))
      expect(g.state.node).toBe('kenji_atatame')
      choose(g, okChoice(g, '大丈夫'))
      expect(g.state.node).toBe('kenji_hashi')
      choose(g, okChoice(g, '大丈夫'))
      expect(g.state.phase).toBe('explorar')
      expect(g.state.flags).toContain('kenji:konbini')
    })
  }
})

describe('Kyoto · lições 15 e 16: produção própria sem depender de pontuação', () => {
  const casos: [string, string, string, string][] = [
    ['sato', 'sato_loja', 'のみがほしいんですが', 'sato_andares'],
    ['sato', 'sato_loja', 'どこで買えますか', 'sato_andares'],
    ['kenji', 'kenji_konbini', 'これはいくらですか', 'kenji_preco'],
    ['kenji', 'kenji_konbini', 'このおべんとうはいくらですか', 'kenji_preco'],
  ]
  for (const [npc, no, fala, depois] of casos) {
    it(`${npc} · ${no}: 「${fala}」 sem pontuação avança`, () => {
      const g = newGame(kyoto, kyotoMapa, 'A2', {}, rpg)
      irAte(g, npc)
      expect(g.state.node).toBe(no)
      expect(sayFree(g, fala)?.ok).toBe(true)
      expect(g.state.node).toBe(depois)
    })
  }
})

describe('Kyoto · lições 15 e 16: trilha mostra onde praticar', () => {
  it('renderTrilhaHtml nomeia Sato-san e Kenji nas lições 15 e 16', () => {
    const h = renderTrilhaHtml(CURRICULOS.ja, {}, kyoto)
    expect(h).toContain('data-licao="ja.licao.irodori-a1-15"')
    expect(h).toContain('data-licao="ja.licao.irodori-a1-16"')
    expect(h).toContain('Sato-san (さとう)')
    expect(h).toContain('Kenji (けんじ)')
    expect(h).toContain('Onde praticar:')
  })
})
