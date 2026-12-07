// Kyoto · 10º morador com corpo do elenco (issue #398, missão #389): Daiki, barraca de comida rápida no largo sul,
// lição 6 do Irodori Starter A1 (cardápio, escolher o prato, comer aqui ou levar, quantidade, pedir prato/chá).
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { elenco } from '../content/elenco.ts'
import { chayaInterior } from '../content/interiores.ts'
import { kyoto } from '../content/kyoto.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { renderTrilhaHtml } from '../ui/trilha.ts'
import { cobertura, conferirNorte, servidoPor, trechosDaCidade } from './curriculo.ts'
import { choose, newGame, sayFree, step, visibleChoices, type Game } from './game.ts'
import { dist, isBlocked } from './map.ts'
import { medir } from './metas.ts'
import { newHero } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'

const ANTIGOS = ['haruto', 'tanaka', 'mei', 'sakura', 'yuki', 'fumiko', 'kazuo', 'sato', 'kenji'] as const
const NOS = ['daiki_menu', 'daiki_tennai', 'daiki_sara'] as const
/** O que o jogador diz em cada nó (a 1ª sem pontuação, para provar a tolerância do sayFree). */
const FALAS = ['魚にします', '店内で、ひとつおねがいします。', 'おさら、ください。'] as const

const ITENS_L06 = [
  'ja.can.ler-cardapio-fast-food', 'ja.can.pedir-em-lanchonete', 'ja.can.escolher-prato', 'ja.can.pedir-comida',
  'ja.can.ler-letreiros-de-restaurante', 'ja.gram.onegaishimasu-kudasai', 'ja.gram.ni-shimasu',
  'ja.gram.contar-no-pedido', 'ja.gram.arimasu-ka', 'ja.esc.kanji-a1-l06',
]
/** Objetivos de leitura sem forma escrita: servidos pelo morador, mas fora da cobertura por forma. */
const SEM_FORMA = new Set(['ja.can.ler-cardapio-fast-food', 'ja.can.ler-letreiros-de-restaurante'])

/** Moradores das branches ainda pendentes (lições 13–14); Kōsei/Ren/Aoi/Sora/Yamada/Mika já estão na rua e entram na checagem ao vivo. */
const PENDENTES: Record<string, { x: number; z: number }> = {
  sota: { x: -21, z: -3.5 },
  naoko: { x: 18, z: -4 },
}

const npc = (id: string) => kyoto.npcs.find(n => n.id === id)!

/** Leva o jogador até o morador e abre a conversa. */
function irAte(g: Game, id: string) {
  g.state.player = { ...npc(id).at }
  g.state.target = null
  for (let i = 0; i < 10 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
}
function novo(lv: Level, flags: string[] = []) {
  const g = newGame(kyoto, kyotoMapa, lv, { hero: newHero('kyoto') }, rpg)
  g.state.flags.push(...flags)
  irAte(g, 'daiki')
  return g
}
/** Caminha até o nó de índice `ate` dizendo as falas certas anteriores. */
function chegar(ate: number, lv: Level) {
  const g = novo(lv)
  for (let i = 0; i < ate; i++) sayFree(g, FALAS[i])
  return g
}
const textoDoNo = (lv: Level, no: string) => {
  const n = kyoto.dialog[lv][no]
  return [...n.lines.map(l => l.de), ...n.choices.flatMap(c => [c.de, ...(c.producoes ?? []), ...(c.reply ?? []).map(r => r.de)])]
}

describe('Kyoto · Daiki (lição 6): 10º morador, lugar e corpo do elenco', () => {
  it('a meta de moradores com corpo do elenco chega a pelo menos 10: os 9 antigos seguem e Daiki entra', () => {
    const m = medir(kyotoMapa, kyoto)
    const comModelo = kyoto.npcs.filter(n => n.modelo).map(n => n.id)
    expect(m.npcs).toBeGreaterThanOrEqual(10)
    expect(m.npcs).toBe(comModelo.length)
    expect([...(m.nomes.npcs ?? [])]).toEqual(expect.arrayContaining([...ANTIGOS, 'daiki']))
  })

  it('tem papel próprio no elenco, adulto, com o corpo declarado no morador e silhueta inédita frente aos 9 antigos', () => {
    expect(elenco.daiki.modelo).toBe('fig_estudante')
    expect(npc('daiki').modelo).toBe('fig_estudante')
    expect(elenco.daiki.altura).toBeGreaterThanOrEqual(1.55)
    expect(elenco.daiki.altura).toBeLessThanOrEqual(1.85)
    expect(elenco.daiki.clipes).toEqual(['anim/heroi', 'anim/homem', 'anim/variacoes', 'anim/acoes'])
    for (const id of ANTIGOS) expect(npc(id).modelo, id).not.toBe('fig_estudante')
    // nenhum outro papel de Kyoto no elenco usa esse corpo (o elenco liga o papel pelo id do morador;
    // outras cidades como Xi'an compartilham o acervo de figurantes)
    const idsKyoto = new Set(kyoto.npcs.map(n => n.id))
    const outrosEmKyoto = Object.entries(elenco).filter(([id, p]) => id !== 'daiki' && idsKyoto.has(id) && p.modelo === 'fig_estudante')
    expect(outrosEmKyoto).toEqual([])
  })

  it('fica em chão caminhável, a mais de 4 m dos outros moradores, da chegada, da casa de chá e das branches pendentes', () => {
    const at = npc('daiki').at
    expect(at).toEqual({ x: 4, z: 10 })
    expect(isBlocked(kyotoMapa, at)).toBe(false)
    const outros: [string, { x: number; z: number }][] = [
      ...kyoto.npcs.filter(n => n.id !== 'daiki').map(n => [n.id, n.at] as [string, { x: number; z: number }]),
      ['start', kyotoMapa.anchors.start],
      ['chaya', chayaInterior.portal.at],
      ...Object.entries(PENDENTES),
    ]
    for (const [nome, o] of outros) expect(dist(at, o), `daiki × ${nome} (${o.x}, ${o.z})`).toBeGreaterThan(4)
  })
})

describe('Kyoto · Daiki: percurso nos três níveis', () => {
  for (const level of LEVELS) {
    it(`${level}: info, erro recuperável, fala livre e saída em explorar`, () => {
      const g = novo(level)
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.talking).toBe('daiki')
      expect(g.state.node).toBe(NOS[0])
      // 1ª escolha do nó inicial é o erro plausível (o turista testa isso na cidade toda).
      expect(kyoto.dialog[level][NOS[0]].choices[0].ok).toBe(false)

      for (let i = 0; i < NOS.length; i++) {
        expect(g.state.node).toBe(NOS[i])
        const info = visibleChoices(g).find(c => c.info)!
        expect(info, `${NOS[i]} info`).toBeDefined()
        choose(g, info)
        expect(g.state.node, `${NOS[i]} info`).toBe(NOS[i])

        const err = visibleChoices(g).find(c => !c.ok)!
        const antes = g.state.nodeMistakes
        choose(g, err)
        expect(g.state.phase).toBe('dialogo')
        expect(g.state.node).toBe(NOS[i])
        expect(g.state.nodeMistakes).toBe(antes + 1)
        expect(g.state.shown.map(l => l.de)).toContain(err.reply![0].de)

        const r = sayFree(g, FALAS[i])
        expect(r?.ok, `${NOS[i]}: ${FALAS[i]}`).toBe(true)
      }
      expect(g.state.phase).toBe('explorar')
      expect(g.state.flags).toContain('daiki:l06')
      expect(g.state.hero.friends.Daiki).toBeGreaterThanOrEqual(1)
      expect(g.state.hero.xp).toBeGreaterThanOrEqual(15)
    })
  }

  it('a escolha final dá prêmio uma vez só (rewardOnce) e fecha sem `fim`; mesmos nós nos três níveis', () => {
    for (const lv of LEVELS) {
      const certa = kyoto.dialog[lv].daiki_sara.choices.find(c => c.ok && !c.info)!
      expect(certa.effect).toBe('fechar')
      expect(certa.set).toEqual(['daiki:l06'])
      expect(certa.rewardOnce).toBe('daiki:l06:premio')
      for (const no of NOS) {
        const n = kyoto.dialog[lv][no]
        expect(n, `${lv}/${no}`).toBeDefined()
        expect(n.choices.filter(c => !c.ok).length, `${lv}/${no}: erro`).toBeGreaterThanOrEqual(1)
        expect(n.choices.some(c => c.info), `${lv}/${no}: info`).toBe(true)
        for (const c of n.choices) expect(c.effect, `${lv}/${no}`).not.toBe('fim')
        for (const c of n.choices.filter(c => !c.ok)) expect(c.reply?.length, `${lv}/${no}: ${c.de}`).toBeGreaterThan(0)
        expect(n.choices.some(c => c.ok && !c.info && (c.producoes?.length ?? 0) >= 3), `${lv}/${no}: producoes`).toBe(true)
      }
    }
  })

  it('o prêmio não se repete ao conversar de novo', () => {
    const g = novo('A1')
    for (const f of FALAS) sayFree(g, f)
    const xp = g.state.hero.xp
    expect(g.state.flags).toContain('daiki:l06:premio')
    const certa = kyoto.dialog.A1.daiki_sara.choices.find(c => c.ok && !c.info)!
    g.state.phase = 'dialogo'
    g.state.node = 'daiki_sara'
    choose(g, certa)
    expect(g.state.hero.xp).toBe(xp)
  })

  it('sayFree aceita kanji e hiragana, com e sem pontuação, e avança o nó certo', () => {
    const casos: [number, string, string | null][] = [
      [0, '魚にします', 'daiki_tennai'],
      [0, '魚にします。', 'daiki_tennai'],
      [0, 'さかなにします', 'daiki_tennai'],
      [0, '肉にします', 'daiki_tennai'],
      [0, 'にくにします。', 'daiki_tennai'],
      [0, 'だんごにします！', 'daiki_tennai'],
      [1, '店内で、ひとつおねがいします', 'daiki_sara'],
      [1, 'てんないで、ひとつおねがいします。', 'daiki_sara'],
      [1, '持ち帰りで、ふたつおねがいします', 'daiki_sara'],
      [1, 'もちかえりで、ふたつおねがいします！', 'daiki_sara'],
      [1, '持ち帰りで、みっつください。', 'daiki_sara'],
      [1, 'もちかえりで、みっつください', 'daiki_sara'],
      [2, 'おさら、ください', null],
      [2, 'おさらをください。', null],
      [2, 'おさら、おねがいします', null],
      [2, 'おちゃをください', null],
      [2, 'おちゃ、おねがいします。', null],
    ]
    for (const lv of LEVELS) for (const [no, fala, prox] of casos) {
      const g = chegar(no, lv)
      expect(g.state.node).toBe(NOS[no])
      const r = sayFree(g, fala)
      expect(r?.ok, `${lv} ${fala}`).toBe(true)
      expect(r?.info, `${lv} ${fala}`).toBeFalsy()
      expect(g.state.node, `${lv} ${fala}`).toBe(prox)
    }
  })

  it('as respostas das escolhas certas são neutras: não nomeiam peixe, carne, quantidade nem lugar', () => {
    for (const lv of LEVELS) for (const no of NOS) {
      const certa = kyoto.dialog[lv][no].choices.find(c => c.ok && !c.info)!
      const fala = certa.reply!.map(r => r.de).join(' ')
      for (const p of ['魚', '肉', 'だんご', 'ひとつ', 'ふたつ', 'みっつ', '店内', '持ち帰り', 'おさら', 'おちゃ']) expect(fala, `${lv}/${no}`).not.toContain(p)
    }
  })
})

// Regressão da revisão adversarial #403: o `sayFree` casa por igualdade exata com `producoes`
// antes do fuzzy (`matchChoice`), que filtra partículas は/を/に/で e empata com o erro `choices[0]`.
// Sem a variante em `producoes`, uma fala certa caía no erro (reply contraditório) ou não era
// reconhecida. Estes testes travam o roteamento de toda a tabela de reconhecimento e dos erros.
describe('Kyoto · Daiki (#403): roteamento do sayFree — toda variante certa avança, erro e info se distinguem', () => {
  const PROX: (string | null)[] = ['daiki_tennai', 'daiki_sara', null]
  const certaDe = (lv: Level, no: string) => kyoto.dialog[lv][no].choices.find(c => c.ok && !c.info)!

  it('cada string de `producoes` da escolha certa avança para o nó correto nos 3 níveis', () => {
    for (const lv of LEVELS) for (let i = 0; i < NOS.length; i++) {
      for (const p of certaDe(lv, NOS[i]).producoes ?? []) {
        const g = chegar(i, lv)
        const r = sayFree(g, p)
        expect(r?.ok, `${lv}/${NOS[i]}: "${p}"`).toBe(true)
        expect(r?.info, `${lv}/${NOS[i]}: "${p}"`).toBeFalsy()
        expect(g.state.node, `${lv}/${NOS[i]}: "${p}"`).toBe(PROX[i])
      }
    }
  })

  it('as formas erradas continuam caindo no erro (não foram engolidas pelas producoes), com e sem pontuação', () => {
    const erros = ['魚をします', 'いち、店内で。', 'おさらがください'] as const
    for (const lv of LEVELS) for (let i = 0; i < NOS.length; i++) for (const forma of [erros[i], erros[i] + '。']) {
      const g = chegar(i, lv)
      const r = sayFree(g, forma)
      expect(r, `${lv}/${NOS[i]}: "${forma}"`).not.toBeNull()
      expect(r!.ok, `${lv}/${NOS[i]}: "${forma}"`).toBe(false)
      expect(g.state.node, `${lv}/${NOS[i]}: "${forma}"`).toBe(NOS[i])
    }
  })

  it('as perguntas de informação continuam indo para info, sem avançar o nó', () => {
    const infos = ['うどんはありますか', 'いすはありますか', 'おちゃはありますか'] as const
    for (const lv of LEVELS) for (let i = 0; i < NOS.length; i++) {
      const g = chegar(i, lv)
      const r = sayFree(g, infos[i])
      expect(r?.info, `${lv}/${NOS[i]}: "${infos[i]}"`).toBe(true)
      expect(g.state.node, `${lv}/${NOS[i]}: "${infos[i]}"`).toBe(NOS[i])
    }
  })

  it('variantes naturais que antes caíam no erro ou sumiam agora avançam (âncora da #403)', () => {
    // [nó, fala] — todas eram ERRO! ou NULL! na sonda da revisão antes da correção.
    const antesFalhas: [number, string][] = [
      [0, '魚にします、おねがいします。'], [0, 'さかなにします、おねがいします'], [0, 'にくにします、おねがいします'],
      [1, '店内で。'], [1, '店内で、ふたつ。'], [1, 'てんないで、ひとつ。'], [1, '店内で、みっつください。'],
      [1, 'もちかえりで、ひとつください'], [1, '持ち帰りで、ひとつ。'], [1, 'ふたつください'], [1, 'みっつください'],
      [1, 'てんないで'], [1, '持ち帰りで。'], [1, 'もちかえりで'], [1, '持ち帰りで、みっつ。'],
      [1, 'もちかえりで、ふたつください'], [1, 'ひとつください'], [1, 'てんないで、みっつ。'], [1, 'もちかえりで、みっつ。'],
      [2, 'おさらください'], [2, 'おはしをください'], [2, 'おちゃ、ください'], [2, 'おちゃください'],
      [2, 'おさらとおちゃをください'], [2, 'おさらとおちゃ、ください'], [2, 'おはしください'], [2, 'おはし、おねがいします'],
    ]
    for (const lv of LEVELS) for (const [i, fala] of antesFalhas) {
      const g = chegar(i, lv)
      const r = sayFree(g, fala)
      expect(r?.ok, `${lv}/${NOS[i]}: "${fala}"`).toBe(true)
      expect(r?.info, `${lv}/${NOS[i]}: "${fala}"`).toBeFalsy()
      expect(g.state.node, `${lv}/${NOS[i]}: "${fala}"`).toBe(PROX[i])
    }
  })

  it('o reply do erro não contradiz a fala certa: pedir chá/hashi/prato com を não recebe correção de が', () => {
    // A fala certa roteada para a escolha certa recebe o reply neutro (não nomeia o item),
    // nunca o reply do erro que falaria de「おさら」para quem pediu chá ou hashi.
    for (const lv of LEVELS) for (const fala of ['おはしをください', 'おちゃ、ください', 'おさらください']) {
      const g = chegar(2, lv)
      sayFree(g, fala)
      const mostrado = g.state.shown.map(l => l.de).join(' ')
      expect(mostrado, `${lv}: "${fala}"`).not.toContain('「おさら、ください」ですね')
      expect(mostrado, `${lv}: "${fala}"`).not.toContain('「が」は使いません')
    }
  })
})

describe('Kyoto · Daiki: suporte e consequências', () => {
  it('A1 traz romaji «...» nas falas e respostas, com fala curta; A2/B1 não trazem «»', () => {
    for (const no of NOS) {
      const nA1 = kyoto.dialog.A1[no]
      for (const l of [...nA1.lines, ...nA1.choices.flatMap(c => c.reply ?? [])]) expect(l.pt, `A1/${no}: ${l.de}`).toMatch(/^«[^»]+»\s+\S/)
      for (const lv of ['A2', 'B1'] as const) {
        const n = kyoto.dialog[lv][no]
        for (const l of [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])]) expect(l.pt, `${lv}/${no}: ${l.de}`).not.toMatch(/[«»]/)
      }
    }
  })

  /** Linhas mostradas ao abrir a conversa e avançar até o nó `ate`, com as flags dadas. */
  function mostradas(flags: string[], ate: string, lv: Level) {
    const g = novo(lv, flags)
    const vistas: string[] = []
    for (let i = 0; i < NOS.length; i++) {
      vistas.push(...g.state.shown.map(l => l.de))
      if (g.state.node === ate) break
      sayFree(g, FALAS[i])
    }
    return vistas.join(' ')
  }

  it('Daiki lembra da Fumiko (fumiko:l05), do Kenji (kenji:konbini) e do Haruto (haruto:oi)', () => {
    const pares = [['fumiko:l05', 'daiki_menu'], ['kenji:konbini', 'daiki_tennai'], ['haruto:oi', 'daiki_sara']] as const
    for (const lv of LEVELS) {
      const sem = mostradas([], 'daiki_sara', lv)
      const com = mostradas(pares.map(p => p[0]), 'daiki_sara', lv)
      for (const [flag, no] of pares) {
        const linha = kyoto.dialog[lv][no].lines.find(l => l.if === flag)!
        expect(linha, `${lv} ${flag}`).toBeDefined()
        expect(com, `${lv} ${flag}`).toContain(linha.de)
        expect(sem, `${lv} ${flag}`).not.toContain(linha.de)
      }
    }
  })

  it('a conversa abre com ou sem as flags dos outros moradores e termina marcando daiki:l06', () => {
    for (const flags of [[], ['fumiko:l05', 'kenji:konbini', 'haruto:oi']]) {
      const g = novo('A2', flags)
      for (const f of FALAS) expect(sayFree(g, f)?.ok, f).toBe(true)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.flags).toContain('daiki:l06')
    }
  })
})

describe('Kyoto · Daiki: norte e cobertura do currículo', () => {
  it('conferirNorte passa e todos os itens da lição 6 são servidos pelo Daiki', () => {
    expect(conferirNorte(kyoto, CURRICULOS.ja)).toEqual([])
    const serve = servidoPor(kyoto)
    for (const item of ITENS_L06) {
      const lugares = serve.get(item) ?? []
      expect(lugares.some(l => l.startsWith('kyoto/daiki_') || l === 'kyoto/morador:daiki'), item).toBe(true)
    }
  })

  it('o jogador diz as formas-alvo (jogadorDiz) da lição 6, incluindo 店内で/持ち帰りで e 〜にします', () => {
    const cob = new Map(cobertura(CURRICULOS.ja, trechosDaCidade(kyoto)).map(c => [c.item, c]))
    for (const item of ITENS_L06.filter(i => !SEM_FORMA.has(i))) expect(cob.get(item)?.jogadorDiz, item).toBe(true)
  })

  it('os kanji da lição 6 (魚 肉 好き) aparecem nas cenas do Daiki nos três níveis', () => {
    for (const lv of LEVELS) {
      const t = NOS.flatMap(no => textoDoNo(lv, no)).join(' ')
      for (const k of ['魚', '肉', '好き']) expect(t, `${lv} ${k}`).toContain(k)
    }
  })

  it('a trilha mostra o Daiki na lição 6', () => {
    const html = renderTrilhaHtml(CURRICULOS.ja, {}, kyoto)
    const l06 = html.match(/data-licao="ja\.licao\.irodori-a1-06"[\s\S]*?<\/li>/)?.[0]
    expect(l06).toContain('Daiki (だいき)')
  })
})
