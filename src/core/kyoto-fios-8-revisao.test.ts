// Issue #894: produção realmente autoral e os oito fios na mesma visita.
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { kyoto } from '../content/kyoto.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { runBot } from './bot.ts'
import { lerCaderno, proximoObjetivo } from './caderno.ts'
import { conferirNorte, contemFragmento, normalizar, normalizarPalavras } from './curriculo.ts'
import { choose, has, newGame, sayFree, step, visibleChoices, type Game } from './game.ts'
import { resolveNpcNode } from './storylets.ts'
import { newHero } from './rpg.ts'
import { pacoteDe, preservarEmNovaVisita, validarPacoteCidade } from './pacote-cidade.ts'
import { fichasDaCidade } from './conversa/ficha-derivada.ts'
import { conversaLivreDerivada } from './conversa/gatilho.ts'
import { world } from '../content/world.ts'
import { LEVELS, type Level } from './types.ts'

const NPC = (id: string) => kyoto.npcs.find(n => n.id === id)!
const fios = kyoto.fios!
const ids = fios.map(f => f.id)
const etapas = fios.flatMap(f => f.etapas.map(e => String(e.feito)))
const bases = kyoto.npcs.flatMap(n => n.done ? [String(n.done)] : [])
const novos = [
  ['ren_shigoto', 'ren', [], '扇風機はありません。'],
  ['sora_shigoto', 'sora', ['shigoto:ren'], '明日は休みです。'],
  ['yamada_shigoto', 'yamada', ['shigoto:ren', 'shigoto:sora'], '今日は帰りません。'],
  ['sakura_genki', 'sakura', [], '頭は痛くないです。'],
  ['naoko_genki', 'naoko', ['genki:sakura'], '食前に飲みます。'],
  ['mika_genki', 'mika', ['genki:sakura', 'genki:naoko'], '毎日寝ません。'],
] as const
const distratoresKana: Record<string, readonly string[]> = {
  ren_shigoto: ['くぎをください', 'くぎをふたつください', 'くぎでなおしますからくぎをください'],
  sora_shigoto: ['もうかえります', 'いますぐかえります', 'まだおわっていませんがいまかえります'],
  yamada_shigoto: ['じゃあかえります', 'すみませんもうかえります', 'ようじがあるのでいまかえりますね'],
  sakura_genki: ['コーヒーをみっつください', 'げんきですあついコーヒーをみっつください', 'ぜんぜんげんきですつよいコーヒーをみっつのみます'],
  naoko_genki: ['たべるまえにいちにちいっかいのみます', 'ごはんをたべるまえにいちにちいっかいだけのみます', 'あさごはんをたべるまえにいちにちいっかいだけくすりをのみます'],
  mika_genki: ['よるまではたらきすぎます', 'まいにちねないであるきすぎます', 'やすまないでよるおそくまでまいにちはたらきすぎます'],
}
// Troca de conteúdo com a mesma estrutura: não basta reconhecer a frase.
const paresMinimos: Record<string, string[]> = {
  ren_shigoto: ['扇風機が動くんですが。電気をつけると、音がしません。'],
  sora_shigoto: ['もうすぐ終わりそうですね。少し出ます。'],
  yamada_shigoto: ['用事があります。それで、早く帰ります。'],
  sakura_genki: ['頭が痛くないです。熱もないんです。'],
  naoko_genki: ['食後ですね。食べたあと、一日一回飲みます。', 'しょくぜんにいちにちさんかいのみます。'],
  mika_genki: ['歩いたり、休んだりしません。毎日歩かないようにしています。'],
}
const kana = /^[\p{Script=Hiragana}\p{Script=Katakana}ー、。！？\s]+$/u
function jogo(level: Level, flags: readonly string[] = [], mem?: SavedState): Game {
  const g = newGame(kyoto, kyotoMapa, level, mem
    ? { hero: mem.hero ? { ...mem.hero, city: 'kyoto' } : undefined, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.kyoto, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, npc: string) {
  const p = NPC(npc).at
  g.state.player = { x: p.x + 9, z: p.z - 9 }
  step(g, 0.1)
  g.state.player = { x: p.x + 0.1, z: p.z }
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
const passos = (g: Game) => { for (let i = 0; i < 5; i++) step(g, 1 / 30) }
function fazer(g: Game, npc: string, node: string) {
  chegar(g, npc)
  expect(g.state.node, npc).toBe(node)
  choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
  passos(g)
  expect(g.state.node).toBeNull()
}
const cad = (g: Game) => lerCaderno(fios, c => has(g.state, c))

describe('Kyoto: oito fios, invariantes', () => {
  it('preserva gatilhos, etapas e recompensas; currículo e os seis moradores autorais', () => {
    expect(fios.map(f => f.id).sort()).toEqual(['aji', 'genki', 'kara', 'matsuri', 'michi', 'omiyage', 'shigoto', 'shiki'])
    expect(etapas).toHaveLength(24)
    expect(new Set(etapas).size).toBe(24)
    expect(conferirNorte(kyoto, CURRICULOS.ja)).toEqual([])
    expect(kyoto.npcs).toHaveLength(18)
    expect(Object.keys(FICHAS.kyoto!)).toHaveLength(18)
    const originais6 = Object.values(FICHAS.kyoto!).filter(f => !f.cenaPrimeiro).map(f => f.id).sort()
    expect(originais6).toEqual(['fumiko', 'haruto', 'kazuo', 'kosei', 'mei', 'tanaka'])
    for (const id of originais6) expect(NPC(id).capitulos ?? []).toEqual([])
    expect(kyotoMapa.interiors?.map(i => i.id)).toEqual(['chaya-tanaka'])
    const caps = kyoto.npcs.flatMap(n => n.capitulos ?? []).filter(c => etapas.includes(String(c.done)))
    expect(caps).toHaveLength(24)
    for (const cap of caps) {
      for (const flag of [cap.if, cap.done].flat()) {
        expect(typeof flag === 'string' && kyoto.memoria?.some(p => flag.startsWith(p)), String(flag)).toBe(true)
      }
      for (const level of LEVELS) {
        const c = kyoto.dialog[level][cap.node].choices.find(c => c.ok && !c.info)!
        expect(c.set).toContain(cap.done)
        expect(c.rewardOnce).toBe(cap.done + ':xp')
      }
    }
    for (const flag of [...etapas, ...etapas.map(e => e + ':xp'), ...fios.map(f => String(f.abre)), ...kyoto.npcs.filter(n => etapas.some(e => e.endsWith(':' + n.id))).flatMap(n => n.done ? [String(n.done)] : [])]) {
      expect(kyoto.memoria?.some(p => flag.startsWith(p)), flag).toBe(true)
    }
  })
  it('glosas novas sincronizadas e com leitura kana no currículo', () => {
    for (const [de, kana, rom] of [['電気', 'でんき', 'denki'], ['扇風機', 'せんぷうき', 'senpūki'], ['用事', 'ようじ', 'yōji'], ['熱', 'ねつ', 'netsu'], ['薬', 'くすり', 'kusuri'], ['食後', 'しょくご', 'shokugo'], ['一日三回', 'いちにちさんかい', 'ichinichi sankai']]) {
      const lex = kyoto.lexicon.find(x => x.de === de)!
      const item = CURRICULOS.ja.itens.find(x => x.id === 'ja.lex.' + de)!
      expect(lex.pt).toBe(item.pt + ' (' + rom + ')')
      expect(item.formas).toEqual(expect.arrayContaining([de, kana]))
      expect(item.romanizacao).toContain(rom)
    }
  })
  it('cânone: Sakura no café, Ren empresta plainas e Naoko lê a embalagem', () => {
    expect(NPC('ren').summary).toContain('Empresta')
    expect(NPC('naoko').role).toBe('Vizinha do bairro')
    for (const level of LEVELS) {
      const d = kyoto.dialog[level]
      expect(d.ren_shigoto.lines.map(l => l.de).join('')).not.toContain('かんなを届けた')
      expect(d.naoko_genki.lines.map(l => l.de).join('')).toContain('はこ')
      expect(d.naoko_genki.lines.map(l => l.de).join('')).toContain('食後')
      if (level !== 'A1') expect(d.sakura_genki.lines[0].de).toContain('お寺の前のカフェ')
    }
  })
  it('progressão e Hepburn, e todo can/gram/esc na boca do jogador (não só NPC)', () => {
    for (const [node] of novos) {
      const certas = LEVELS.map(l => kyoto.dialog[l][node].choices.find(c => c.ok && !c.info)!.de)
      expect(new Set(certas).size).toBe(3)
      if (/^(yamada|mika)_/.test(node)) {
        const sizes = LEVELS.map(l => kyoto.dialog[l][node].lines.map(x => x.de).join('').length)
        expect(sizes[0]).toBeLessThan(sizes[1])
        expect(sizes[1]).toBeLessThan(sizes[2])
      }
      for (const level of LEVELS) {
        const d = kyoto.dialog[level][node]
        const pares = [...d.lines, ...d.choices, ...d.choices.flatMap(c => c.reply ?? [])]
        for (const { de, pt } of pares) {
          if (level !== 'A1') { expect(pt).not.toMatch(/[«»]/); continue }
          const r = pt.match(/^«([^»]+)» /)?.[1]
          expect(r, de).toBeDefined()
          expect(r).not.toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]|ou|uu|oo/u)
          expect(r!.at(-1)).toBe(({ '。': '.', '！': '!', '？': '?' } as Record<string, string>)[de.at(-1)!])
        }
        for (const id of d.curriculo!.filter(i => !i.startsWith('ja.lex.'))) {
          const fs = CURRICULOS.ja.itens.find(i => i.id === id)!.formas!.flatMap(f => f.split(/[〜~…]+/u)).filter(f => normalizar(f)).map(f => /\p{Script=Latin}/u.test(f) ? normalizarPalavras(f) : normalizar(f))
          expect(d.choices.filter(c => c.ok).some(c => [c.de, ...(c.producoes ?? [])].some(t => fs.some(f => contemFragmento(t, f)))), `${level} ${node} ${id}`).toBe(true)
        }
      }
    }
  })
})
describe.each(LEVELS)('revisão adversarial %s', level => {
  it.each(novos)('%s: TODAS as variantes produzem evidência antes/depois do erro; erradas não avançam', (node, npc, flags, errada) => {
    const d = kyoto.dialog[level][node]
    const c = d.choices.find(c => c.ok && !c.info)!
    expect(c.producoes!.some(p => kana.test(p))).toBe(true)
    for (const erro of [false, true]) {
      for (const p of c.producoes!) for (const entrada of [p.replace(/[。！？]$/u, ''), ...['。', '！', '？'].map(mark => p.replace(/[。！？]$/u, '') + mark)]) {
        const g = jogo(level, [...bases, ...etapas.filter(e => /^(kara|matsuri|michi|shiki|aji|omiyage):/.test(e)), ...flags])
        chegar(g, npc)
        expect(g.state.node).toBe(node)
        if (erro) { choose(g, d.choices[0]); passos(g) }
        expect(sayFree(g, entrada), entrada).toBe(c)
        expect(g.state.evidence.at(-1)?.producaoPropria, entrada).toBe(true)
        expect(g.state.evidence.at(-1)?.ok).toBe(true)
        expect(g.state.flags).toEqual(expect.arrayContaining(c.set!))
      }
      for (const entrada of [errada, ...paresMinimos[node], ...(d.choices[0].producoes ?? []), distratoresKana[node][LEVELS.indexOf(level)], d.choices[0].de, d.choices[0].de.replace(/[。！？]$/u, '')]) {
        const g = jogo(level, [...bases, ...etapas.filter(e => /^(kara|matsuri|michi|shiki|aji|omiyage):/.test(e)), ...flags])
        chegar(g, npc)
        expect(g.state.node).toBe(node)
        if (erro) { choose(g, d.choices[0]); passos(g) }
        expect(sayFree(g, entrada)?.ok ?? false, entrada).toBe(false)
        expect(g.state.flags.some(f => c.set!.includes(f))).toBe(false)
        expect(g.state.node).toBe(node)
      }
    }
  })
  it('intercala os oito fios, reinicia no meio e no fim, e não duplica XP nos vinte e quatro nós', () => {
    let mem = loadSavedMemory(null, 10_000)
    let g = jogo(level, bases, mem)
    const reset = () => {
      const xp = g.state.hero.xp
      const flags = g.state.flags.filter(f => etapas.includes(f) || etapas.some(e => f === e + ':xp'))
      captureMemory(mem, g, true)
      mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
      g = jogo(level, bases.filter(f => !kyoto.memoria?.some(p => f.startsWith(p))), mem)
      expect(g.state.hero.xp).toBe(xp)
      expect(g.state.flags).toEqual(expect.arrayContaining([...flags, ...bases.filter(f => kyoto.memoria?.some(p => f.startsWith(p)))]))
    }
    const ordem = ['sakura_kara', 'ren_michi', 'sora_matsuri', 'aoi_shiki', 'daiki_matsuri', 'daiki_aji', 'sato_michi', 'sato_omiyage', 'sakura_genki', 'ren_shigoto', 'yuki_kara', 'yamada_shiki', 'sora_shigoto', 'kenji_matsuri', 'kenji_aji', 'sota_kara', 'sota_omiyage', 'naoko_michi', 'naoko_genki', 'yuki_aji', 'mika_shiki', 'yamada_shigoto', 'mika_genki', 'aoi_omiyage']
    expect(resolveNpcNode(g.state, kyoto, 'naoko')).toBe('kyoto_l14_banheiro')
    for (const [i, node] of ordem.entries()) {
      const npc = node.split('_')[0]
      expect(resolveNpcNode(g.state, kyoto, npc)).toBe(node)
      g.state.player = { ...NPC(npc).at }
      expect(conversaLivreDerivada(g, id => id === npc)).toBeNull()
      fazer(g, npc, node)
      const xp = g.state.hero.xp
      const flag = etapas.find(f => f === node.split('_').reverse().join(':'))!
      expect(g.state.flags).toContain(flag + ':xp')
      expect(g.state.flags).toContain(flag)
      g.state.flags = g.state.flags.filter(f => f !== flag)
      fazer(g, npc, node)
      expect(g.state.hero.xp).toBe(xp)
      expect(resolveNpcNode(g.state, kyoto, npc)).not.toBe(node)
      if (i === 9) {
        reset()
        expect(cad(g)).toHaveLength(8)
        expect(cad(g).every(f => !f.fechado && f.etapas.some(e => e.feita))).toBe(true)
      }
    }
    reset()
    expect(cad(g)).toHaveLength(8)
    expect(cad(g).flatMap(f => f.etapas)).toHaveLength(24)
    expect(cad(g).every(f => f.fechado)).toBe(true)
    expect(proximoObjetivo(fios, c => has(g.state, c))).toBeNull()
    for (const node of ordem) expect(resolveNpcNode(g.state, kyoto, node.split('_')[0])).not.toBe(node)
    const fs = fichasDaCidade(kyoto, FICHAS.kyoto)
    const moradores = kyoto.npcs.filter(n => fs[n.id]?.cenaPrimeiro || fs[n.id]?.derivada)
    expect(moradores).toHaveLength(12)
    // Depois de fechar os oito fios, nenhuma ficha derivada pode reabrir um deles.
    for (const n of moradores) {
      g.state.closedNear = null
      g.state.player = { ...n.at }
      const derivada = (id: string) => id === n.id
      const atual = resolveNpcNode(g.state, kyoto, n.id)
      expect(ordem).not.toContain(atual)
      if (!atual) expect(conversaLivreDerivada(g, derivada)?.npc).toBe(n.id)
      else expect(conversaLivreDerivada(g, derivada)).toBeNull()
    }
    expect(resolveNpcNode(g.state, kyoto, 'naoko')).toBe('kyoto_l14_banheiro')
    g.state.jogoBase += 86400000
    expect(resolveNpcNode(g.state, kyoto, 'yamada')).toBe('yamada_volta')
    expect(resolveNpcNode(g.state, kyoto, 'mika')).toBe('mika_volta')
  })
  it('robô fecha visita sem os fios', () => {
    const hero = newHero('kyoto'); hero.level = 2
    const nodes = new Set(etapas.map(f => f.split(':').reverse().join('_')))
    const s = runBot(newGame(kyoto, kyotoMapa, level, { hero }, rpg), (g, dt) => {
      step(g, dt)
      expect(nodes.has(g.state.node ?? '')).toBe(false)
    })
    expect(s.phase).toBe('fim')
    expect(s.flags.some(f => ids.some(id => f.startsWith(id + ':')))).toBe(false)
  })
})


it('pacote portável preserva os oito fios e suas recompensas', () => {
  expect(validarPacoteCidade('kyoto', world.cities.kyoto, world, rpg)).toEqual([])
  expect(pacoteDe(kyoto, kyotoMapa).quests.fios).toEqual(fios)
  const { flags } = preservarEmNovaVisita(kyoto)
  for (const flag of [...etapas, ...etapas.map(e => e + ':xp'), ...fios.map(f => String(f.abre))]) {
    expect(flags.some(p => flag.startsWith(p)), flag).toBe(true)
  }
})
describe.each(LEVELS)('fichas derivadas %s', level => {
  it('mantém as 12 cenaPrimeiro e seis originais sem cenaPrimeiro; capítulos têm prioridade', () => {
    const fs = fichasDaCidade(kyoto, FICHAS.kyoto)
    expect(Object.values(fs).filter(f => f.cenaPrimeiro || f.derivada)).toHaveLength(12)
    expect(Object.values(fs).filter(f => f.derivada)).toEqual([])
    for (const id of Object.keys(FICHAS.kyoto!)) expect(fs[id]).toBe(FICHAS.kyoto![id])
    for (const [node, npc, flags] of novos) {
      const g = jogo(level, [...bases, ...etapas.filter(e => /^(kara|matsuri|michi|shiki|aji|omiyage):/.test(e)), ...flags])
      g.state.player = { ...NPC(npc).at }
      const derivada = (id: string) => id === npc && Boolean(fs[id]?.cenaPrimeiro || fs[id]?.derivada)
      expect(resolveNpcNode(g.state, kyoto, npc)).toBe(node)
      expect(conversaLivreDerivada(g, derivada)).toBeNull()
      fazer(g, npc, node)
      g.state.closedNear = null
      g.state.player = { ...NPC(npc).at }
      if (!resolveNpcNode(g.state, kyoto, npc)) expect(conversaLivreDerivada(g, derivada)?.npc).toBe(npc)
      else expect(conversaLivreDerivada(g, derivada)).toBeNull()
    }
  })
})
