// Kyoto · moradores 7 e 8 (missão #345): Fumiko (lição 5 do Irodori A1) e Kazuo-san (lição 7), com corpo do elenco.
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

const ANTIGOS = ['haruto', 'tanaka', 'mei', 'yuki', 'sato', 'kenji'] as const
const NOVOS = ['fumiko', 'kazuo'] as const
const NOS = {
  fumiko: ['fumiko_gostos', 'fumiko_nomimono', 'fumiko_asagohan'],
  kazuo: ['kazuo_casa', 'kazuo_heya', 'kazuo_sumai'],
} as const

/** O que o jogador diz em cada nó (1ª sem pontuação, para provar a tolerância do sayFree). */
const FALAS = {
  fumiko: ['わさびはちょっと', 'おちゃを飲みます。', '朝ご飯はあまり食べません。'],
  kazuo: ['古いですね', 'トイレはありますか？', 'ちょっとせまいです'],
} as const

const ITENS_L05 = [
  'ja.can.falar-de-gostos', 'ja.can.gostos-comida-japonesa', 'ja.can.falar-do-cafe-da-manha', 'ja.can.aceitar-bebida',
  'ja.gram.ga-suki', 'ja.gram.wa-chotto', 'ja.gram.masu', 'ja.gram.wo-objeto', 'ja.gram.masen', 'ja.gram.frequencia-basica',
  'ja.esc.kanji-a1-l05',
]
const ITENS_L07 = [
  'ja.can.entender-tour-pela-casa', 'ja.can.perguntar-o-que-a-casa-tem', 'ja.can.descrever-casa', 'ja.can.falar-tipo-de-moradia',
  'ja.gram.koko-wa', 'ja.gram.ni-ga-arimasu', 'ja.gram.arimasen', 'ja.gram.adjetivos-na-i', 'ja.gram.adjetivos-negativo',
  'ja.esc.kanji-a1-l07',
]
/** `entender-tour-pela-casa` não tem forma escrita (é escuta): servido, mas fora da cobertura por forma. */
const SEM_FORMA = new Set(['ja.can.entender-tour-pela-casa'])

const npc = (id: string) => kyoto.npcs.find(n => n.id === id)!

/** Leva o jogador até o morador e abre a conversa. */
function irAte(g: Game, id: string) {
  g.state.player = { ...npc(id).at }
  g.state.target = null
  for (let i = 0; i < 10 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
}
const textoDoNo = (lv: Level, no: string) => {
  const n = kyoto.dialog[lv][no]
  return [...n.lines.map(l => l.de), ...n.choices.flatMap(c => [c.de, ...(c.producoes ?? []), ...(c.reply ?? []).map(r => r.de)])]
}

describe('Kyoto · Fumiko e Kazuo-san: lugar na rua e corpo do elenco', () => {
  it('a meta de moradores com corpo do elenco passa de 8: os 6 antigos e Fumiko e Kazuo-san seguem, mais a Sakura (lição 2) e Aoi e Sora (lições 11 e 12)', () => {
    const m = medir(kyotoMapa, kyoto)
    const esperados = [...ANTIGOS, ...NOVOS, 'sakura', 'aoi', 'sora']
    const extras = kyoto.npcs.filter(n => n.modelo && !esperados.includes(n.id)).map(n => n.id)
    expect(m.npcs).toBe(esperados.length + extras.length)
    expect(m.npcs).toBeGreaterThanOrEqual(11)
    expect([...(m.nomes.npcs ?? [])].sort()).toEqual([...esperados, ...extras].sort())
  })

  it('os dois têm papel próprio no elenco com o corpo declarado no morador', () => {
    expect(elenco.fumiko.modelo).toBe('player_f')
    expect(npc('fumiko').modelo).toBe('player_f')
    expect(elenco.fumiko.clipes).toEqual(['anim/mulher'])
    expect(elenco.kazuo.modelo).toBe('base_old')
    expect(npc('kazuo').modelo).toBe('base_old')
    expect(elenco.kazuo.jeito).toBe('idoso')
    expect(elenco.kazuo.altura).toBeGreaterThan(elenco.fumiko.altura)
    // Silhuetas inéditas na rua: nenhum outro morador de Kyoto usa esses corpos.
    for (const id of ANTIGOS) expect(['player_f', 'base_old']).not.toContain(npc(id).modelo)
  })

  it('ficam em chão caminhável, longe dos outros moradores, da chegada e da porta da casa de chá', () => {
    const outros = [
      ...kyoto.npcs.filter(n => !NOVOS.includes(n.id as typeof NOVOS[number])).map(n => n.at),
      kyotoMapa.anchors.start,
      chayaInterior.portal.at,
    ]
    for (const id of NOVOS) {
      const at = npc(id).at
      expect(isBlocked(kyotoMapa, at), id).toBe(false)
      for (const o of outros) expect(dist(at, o), `${id} × (${o.x}, ${o.z})`).toBeGreaterThan(4)
    }
    expect(dist(npc('fumiko').at, npc('kazuo').at)).toBeGreaterThan(4)
  })
})

describe('Kyoto · Fumiko e Kazuo-san: percurso nos três níveis', () => {
  for (const level of LEVELS) {
    for (const id of NOVOS) {
      it(`${level}: ${id} — info, erro recuperável, fala livre e saída em explorar`, () => {
        const hero = newHero('kyoto')
        const g = newGame(kyoto, kyotoMapa, level, { hero }, rpg)
        irAte(g, id)
        expect(g.state.phase).toBe('dialogo')
        expect(g.state.talking).toBe(id)
        const nos = NOS[id]
        expect(g.state.node).toBe(nos[0])
        // 1ª escolha do nó inicial é o erro plausível (o turista testa isso na cidade toda).
        expect(kyoto.dialog[level][nos[0]].choices[0].ok).toBe(false)

        for (let i = 0; i < nos.length; i++) {
          expect(g.state.node).toBe(nos[i])
          const info = visibleChoices(g).find(c => c.info)!
          choose(g, info)
          expect(g.state.node, `${nos[i]} info`).toBe(nos[i])

          const err = visibleChoices(g).find(c => !c.ok)!
          const antes = g.state.nodeMistakes
          choose(g, err)
          expect(g.state.phase).toBe('dialogo')
          expect(g.state.node).toBe(nos[i])
          expect(g.state.nodeMistakes).toBe(antes + 1)
          // O erro reformula: a resposta do morador está na tela.
          const reformula = err.reply![0].de
          expect(g.state.shown.map(l => l.de)).toContain(reformula)

          const r = sayFree(g, FALAS[id][i])
          expect(r?.ok, `${nos[i]}: ${FALAS[id][i]}`).toBe(true)
        }
        expect(g.state.phase).toBe('explorar')
        const done = npc(id).done!
        expect(g.state.flags).toContain(done)
        const nome = id === 'fumiko' ? 'Fumiko' : 'Kazuo'
        expect(g.state.hero.friends[nome]).toBeGreaterThanOrEqual(1)
        expect(g.state.hero.xp).toBeGreaterThanOrEqual(15)
      })
    }
  }

  it('as falas certas finais dão prêmio uma vez só (rewardOnce) e fecham sem `fim`', () => {
    for (const lv of LEVELS) for (const id of NOVOS) {
      const ultimo = kyoto.dialog[lv][NOS[id][2]]
      const certa = ultimo.choices.find(c => c.ok && !c.info)!
      expect(certa.effect).toBe('fechar')
      expect(certa.rewardOnce).toBe(`${npc(id).done}:premio`)
      for (const no of NOS[id]) for (const c of kyoto.dialog[lv][no].choices) expect(c.effect).not.toBe('fim')
    }
  })

  it('aceita a fala com e sem pontuação final', () => {
    for (const fala of ['魚が好きです', '魚が好きです。', '魚が好きです！']) {
      const g = newGame(kyoto, kyotoMapa, 'A1', { hero: newHero('kyoto') }, rpg)
      irAte(g, 'fumiko')
      expect(sayFree(g, fala)?.ok, fala).toBe(true)
      expect(g.state.node).toBe('fumiko_nomimono')
    }
    for (const fala of ['アパートです', 'アパートです。']) {
      const g = newGame(kyoto, kyotoMapa, 'A2', { hero: newHero('kyoto') }, rpg)
      irAte(g, 'kazuo')
      sayFree(g, '古いですね')
      sayFree(g, 'トイレはありますか')
      expect(g.state.node).toBe('kazuo_sumai')
      expect(sayFree(g, fala)?.ok, fala).toBe(true)
      expect(g.state.phase).toBe('explorar')
    }
  })
})

describe('Kyoto · Fumiko e Kazuo-san: suporte e consequências', () => {
  it('A1 traz romaji «...» nas falas e respostas; A2/B1 não', () => {
    for (const id of NOVOS) for (const no of NOS[id]) {
      const nA1 = kyoto.dialog.A1[no]
      for (const l of [...nA1.lines, ...nA1.choices.flatMap(c => c.reply ?? [])]) expect(l.pt, `A1/${no}: ${l.de}`).toMatch(/^«[^»]+»\s+\S/)
      for (const lv of ['A2', 'B1'] as const) {
        const n = kyoto.dialog[lv][no]
        for (const l of [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])]) expect(l.pt, `${lv}/${no}: ${l.de}`).not.toMatch(/[«»]/)
      }
    }
  })

  it('mesmos nós nos três níveis, e toda escolha errada reformula', () => {
    for (const id of NOVOS) for (const no of NOS[id]) for (const lv of LEVELS) {
      const n = kyoto.dialog[lv][no]
      expect(n, `${lv}/${no}`).toBeDefined()
      for (const c of n.choices.filter(c => !c.ok)) expect(c.reply?.length, `${lv}/${no}: ${c.de}`).toBeGreaterThan(0)
      expect(n.choices.some(c => c.ok && (c.producoes?.length ?? 0) >= 3), `${lv}/${no}: producoes`).toBe(true)
    }
  })

  /** Linhas mostradas ao abrir a conversa e avançar até o nó `ate`, com as flags dadas. */
  function mostradas(id: 'fumiko' | 'kazuo', flags: string[], ate: string, lv: Level = 'A1') {
    const g = newGame(kyoto, kyotoMapa, lv, { hero: newHero('kyoto') }, rpg)
    g.state.flags.push(...flags)
    irAte(g, id)
    const vistas: string[] = []
    for (let i = 0; i < 3; i++) {
      vistas.push(...g.state.shown.map(l => l.de))
      if (g.state.node === ate) break
      sayFree(g, FALAS[id][i])
    }
    return vistas.join(' ')
  }

  it('Fumiko lembra da Mei (mei:oi), do Yūki (yuki:l04) e do Kazuo-san (kazuo:l07)', () => {
    for (const lv of LEVELS) {
      const sem = mostradas('fumiko', [], 'fumiko_asagohan', lv)
      const com = mostradas('fumiko', ['mei:oi', 'yuki:l04', 'kazuo:l07'], 'fumiko_asagohan', lv)
      for (const [flag, no] of [['mei:oi', 'fumiko_gostos'], ['yuki:l04', 'fumiko_asagohan'], ['kazuo:l07', 'fumiko_gostos']] as const) {
        const linha = kyoto.dialog[lv][no].lines.find(l => l.if === flag)!
        expect(linha, `${lv} ${flag}`).toBeDefined()
        expect(com, `${lv} ${flag}`).toContain(linha.de)
        expect(sem, `${lv} ${flag}`).not.toContain(linha.de)
      }
    }
  })

  it('Kazuo-san lembra do Haruto (haruto:oi, haruto:meishi) e da Fumiko (fumiko:l05)', () => {
    for (const lv of LEVELS) {
      const sem = mostradas('kazuo', [], 'kazuo_sumai', lv)
      const com = mostradas('kazuo', ['haruto:oi', 'haruto:meishi', 'fumiko:l05'], 'kazuo_sumai', lv)
      for (const [flag, no] of [['haruto:oi', 'kazuo_casa'], ['haruto:meishi', 'kazuo_casa'], ['fumiko:l05', 'kazuo_sumai']] as const) {
        const linha = kyoto.dialog[lv][no].lines.find(l => l.if === flag)!
        expect(linha, `${lv} ${flag}`).toBeDefined()
        expect(com, `${lv} ${flag}`).toContain(linha.de)
        expect(sem, `${lv} ${flag}`).not.toContain(linha.de)
      }
    }
  })
})

describe('Kyoto · Fumiko e Kazuo-san: norte e cobertura do currículo', () => {
  it('conferirNorte passa e todos os itens das lições 5 e 7 são servidos pelos dois', () => {
    expect(conferirNorte(kyoto, CURRICULOS.ja)).toEqual([])
    const serve = servidoPor(kyoto)
    for (const [id, itens] of [['fumiko', ITENS_L05], ['kazuo', ITENS_L07]] as const) {
      for (const item of itens) {
        const lugares = serve.get(item) ?? []
        expect(lugares.some(l => l.startsWith(`kyoto/${id}_`) || l === `kyoto/morador:${id}`), `${id} ${item}`).toBe(true)
      }
    }
  })

  it('o jogador diz as formas-alvo (jogadorDiz) das lições 5 e 7', () => {
    const cob = new Map(cobertura(CURRICULOS.ja, trechosDaCidade(kyoto)).map(c => [c.item, c]))
    for (const item of [...ITENS_L05, ...ITENS_L07].filter(i => !SEM_FORMA.has(i))) {
      expect(cob.get(item)?.jogadorDiz, item).toBe(true)
    }
  })

  it('os kanji das lições 5 (水 食べます 飲みます) e 7 (家 新しい 広い 古い) aparecem nas cenas', () => {
    for (const lv of LEVELS) {
      const t5 = NOS.fumiko.flatMap(no => textoDoNo(lv, no)).join(' ')
      for (const k of ['水', '食べます', '飲みます']) expect(t5, `${lv} ${k}`).toContain(k)
      const t7 = NOS.kazuo.flatMap(no => textoDoNo(lv, no)).join(' ')
      for (const k of ['家', '新しい', '広い', '古い']) expect(t7, `${lv} ${k}`).toContain(k)
    }
  })

  it('a trilha mostra Fumiko na lição 5 e Kazuo-san na lição 7', () => {
    const html = renderTrilhaHtml(CURRICULOS.ja, {}, kyoto)
    const l05 = html.match(/data-licao="ja\.licao\.irodori-a1-05"[\s\S]*?<\/li>/)?.[0]
    const l07 = html.match(/data-licao="ja\.licao\.irodori-a1-07"[\s\S]*?<\/li>/)?.[0]
    expect(l05).toContain('Fumiko (ふみこ)')
    expect(l07).toContain('Kazuo-san (かずお)')
  })
})

// Regressões da revisão adversarial (#362). Cada teste cobre um defeito real encontrado e corrigido.
describe('Kyoto · Fumiko e Kazuo-san: regressões da revisão (#362)', () => {
  /** Caminha até o nó `ate` respondendo as falas certas anteriores. */
  function chegar(id: 'fumiko' | 'kazuo', ate: number, lv: Level) {
    const g = newGame(kyoto, kyotoMapa, lv, { hero: newHero('kyoto') }, rpg)
    irAte(g, id)
    for (let i = 0; i < ate; i++) sayFree(g, FALAS[id][i])
    return g
  }

  // Defeito 1: o reply empurrava peixe mesmo quando o jogador dizia gostar de carne ou dango.
  it('a resposta de fumiko_gostos não empurra peixe para quem disse carne ou dango', () => {
    for (const lv of LEVELS) for (const fala of ['肉が好きです', 'にくが好きです。', 'だんごが好きです！']) {
      const g = chegar('fumiko', 0, lv)
      const r = sayFree(g, fala)
      expect(r?.ok, `${lv} ${fala}`).toBe(true)
      expect(r!.reply![0].de, `${lv} ${fala}: ${r!.reply![0].de}`).not.toContain('魚')
    }
  })

  // Defeito 2: o reply A2/B1 servia chá mesmo quando o jogador pedia água.
  it('a resposta de fumiko_nomimono não empurra chá para quem pediu água', () => {
    for (const lv of LEVELS) for (const fala of ['水を飲みます。', 'みずをのみます。', '水、おねがいします。']) {
      const g = chegar('fumiko', 1, lv)
      const r = sayFree(g, fala)
      expect(r?.ok, `${lv} ${fala}`).toBe(true)
      expect(r!.reply![0].de, `${lv} ${fala}: ${r!.reply![0].de}`).not.toContain('おちゃ')
    }
  })

  // Defeito 3: variantes hiragana naturais falhavam ou caíam na escolha errada/info,
  // porque matchChoice compara só com choice.de; o match exato em producoes resolve.
  it('sayFree reconhece variantes hiragana naturais da lição 5 e avança o nó certo', () => {
    const casos: [number, string, string | null][] = [
      [1, 'おちゃをのみます', 'fumiko_asagohan'],
      [1, 'みずをのみます。', 'fumiko_asagohan'],
      [1, 'みず、おねがいします。', 'fumiko_asagohan'],
      [2, 'パンをたべます', null],
      [2, 'ごはんをたべます。', null],
      [2, 'いつもさかなをたべます', null],
      [2, 'よくパンをたべます。', null],
      [2, 'あさごはんはあまりたべません。', null],
      [2, 'あまりたべません', null],
    ]
    for (const lv of LEVELS) for (const [node, fala, prox] of casos) {
      const g = chegar('fumiko', node, lv)
      const r = sayFree(g, fala)
      expect(r?.ok, `${lv} ${fala}`).toBe(true)
      expect(g.state.node, `${lv} ${fala}`).toBe(prox)
    }
  })

  it('sayFree reconhece variantes hiragana naturais da lição 7 e avança o nó certo', () => {
    const casos: [number, string, string | null][] = [
      [0, 'ふるいですね', 'kazuo_heya'],
      [0, 'ひろいですね！', 'kazuo_heya'],
      [0, 'ふるくて、きれいです', 'kazuo_heya'],
      [0, 'あたらしくないです', 'kazuo_heya'],
      [0, 'きれいないえですね', 'kazuo_heya'],
      [1, 'へやにつくえはありますか。', 'kazuo_sumai'],
      [1, 'といれはありますか', 'kazuo_sumai'],
      [2, 'ひろいです。', null],
      [2, 'あたらしいアパートです', null],
      [2, 'ふるいいえです。ひろくないです', null],
    ]
    for (const lv of LEVELS) for (const [node, fala, prox] of casos) {
      const g = chegar('kazuo', node, lv)
      const r = sayFree(g, fala)
      expect(r?.ok, `${lv} ${fala}`).toBe(true)
      expect(g.state.node, `${lv} ${fala}`).toBe(prox)
    }
  })

  // Auditoria de lugar: os 2 novos não podem colidir com os moradores das branches pendentes
  // (lições 9–10 e 13–14), que ainda não entraram na main. Sakura (lição 2), Aoi (lição 11) e
  // Sora (lição 12) já estão na rua e entram na checagem ao vivo acima. Coordenadas conferidas
  // nas branches: kosei/ren (mission/254, L9/L10), sota/naoko (mission/256, L13/L14).
  it('ficam longe das coordenadas dos moradores pendentes (branches de lições 9–10 e 13–14)', () => {
    const pendentes: Record<string, { x: number; z: number }> = {
      kosei: { x: -7, z: -2.5 },
      ren: { x: 20, z: 4 },
      sota: { x: -21, z: -3.5 },
      naoko: { x: 18, z: -4 },
    }
    for (const id of NOVOS) for (const [nome, at] of Object.entries(pendentes)) {
      expect(dist(npc(id).at, at), `${id} × ${nome} (${at.x}, ${at.z})`).toBeGreaterThan(4)
    }
  })
})
