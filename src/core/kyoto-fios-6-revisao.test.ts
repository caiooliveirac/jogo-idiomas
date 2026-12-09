// Issue #856: produção realmente autoral e os seis fios na mesma visita.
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
const fios = kyoto.fios!.filter(f => ['kara', 'matsuri', 'michi', 'shiki', 'aji', 'omiyage'].includes(f.id))
const todosFios = kyoto.fios!
const ids = fios.map(f => f.id)
const etapas = fios.flatMap(f => f.etapas.map(e => String(e.feito)))
const todasEtapas = todosFios.flatMap(f => f.etapas.map(e => String(e.feito)))
const bases = kyoto.npcs.flatMap(n => n.done ? [String(n.done)] : [])
const novos = [
  ['daiki_aji', 'daiki', [], 'うどんにします'],
  ['kenji_aji', 'kenji', ['aji:daiki'], 'これはさかなですか'],
  ['yuki_aji', 'yuki', ['aji:daiki', 'aji:kenji'], 'だんごをのみます'],
  ['sato_omiyage', 'sato', [], 'ゲームをあげます'],
  ['sota_omiyage', 'sota', ['omiyage:sato'], 'このでんしゃはあらしやまにいきますか'],
  ['aoi_omiyage', 'aoi', ['omiyage:sato', 'omiyage:sota'], 'さようならまたらいしゅう'],
] as const
const distratoresKana: Record<string, readonly string[]> = {
  daiki_aji: ['うどんにします', 'うどんをひとつください', 'きょうはうどんをかっていきます'],
  kenji_aji: ['これはさかなですか', 'このぱんはさかなですか', 'げんざいりょうはさかなとにくですか'],
  yuki_aji: ['だんごをのみます', 'このだんごをおちゃみたいにのみます', 'おちゃをたべてだんごをのみます'],
  sato_omiyage: ['ゲームをあげます', 'あおいさんにゲームをあげます', 'ゲームがいいとおもいますゲームをあげます'],
  sota_omiyage: ['このでんしゃはあらしやまにいきますか', 'すみませんこのでんしゃはあらしやまにいきますか', 'にばんせんのでんしゃはあらしやまにいきますか'],
  aoi_omiyage: ['さようならまたらいしゅう', 'すみませんさようならまたらいしゅう', 'もうかえりますさようならまたらいしゅう'],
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

describe('Kyoto: seis fios, invariantes', () => {
  it('preserva gatilhos, etapas e recompensas; currículo e os seis moradores autorais', () => {
    expect(todosFios.map(f => f.id)).toEqual(expect.arrayContaining(['kara', 'matsuri', 'michi', 'shiki', 'aji', 'omiyage']))
    expect(conferirNorte(kyoto, CURRICULOS.ja)).toEqual([])
    expect(kyoto.npcs).toHaveLength(18)
    expect(Object.keys(FICHAS.kyoto!)).toHaveLength(18)
    const originais6 = Object.values(FICHAS.kyoto!).filter(f => !f.cenaPrimeiro).map(f => f.id).sort()
    expect(originais6).toEqual(['fumiko', 'haruto', 'kazuo', 'kosei', 'mei', 'tanaka'])
    for (const id of originais6) expect(NPC(id).capitulos ?? []).toEqual([])
    expect(kyotoMapa.interiors?.map(i => i.id)).toEqual(['chaya-tanaka'])
    for (const flag of [...todasEtapas, ...todasEtapas.map(e => e + ':xp'), ...todosFios.map(f => String(f.abre)), ...kyoto.npcs.filter(n => todasEtapas.some(e => e.endsWith(':' + n.id))).flatMap(n => n.done ? [String(n.done)] : [])]) {
      expect(kyoto.memoria?.some(p => flag.startsWith(p)), flag).toBe(true)
    }
  })
  it('glosas novas sincronizadas e com leitura kana no currículo', () => {
    for (const [de, kana, rom] of [['原材料', 'げんざいりょう', 'genzairyō'], ['卵', 'たまご', 'tamago'], ['小麦', 'こむぎ', 'komugi'], ['お土産', 'おみやげ', 'omiyage']]) {
      const lex = kyoto.lexicon.find(x => x.de === de)!
      const item = CURRICULOS.ja.itens.find(x => x.id === 'ja.lex.' + de)!
      expect(lex.pt).toBe(item.pt + ' (' + rom + ')')
      expect(item.formas).toEqual(expect.arrayContaining([de, kana]))
      expect(item.romanizacao).toContain(rom)
    }
  })
  it('cânone: livro no terceiro andar, visita simulada no templo e cartão opcional', () => {
    for (const level of LEVELS) {
      const d = kyoto.dialog[level]
      expect(d.sato_omiyage.lines.some(l => l.de.includes('好きだと'))).toBe(true)
      expect(d.sato_omiyage.choices[1].reply!.some(l => l.de.includes('2階'))).toBe(false)
      expect(d.aoi_omiyage.lines.some(l => l.de.includes('家') && l.de.includes('れんしゅう'))).toBe(true)
      const trigo = d.kenji_aji.choices.find(c => c.info)!
      expect(trigo.de).toContain('小麦')
      expect(trigo.reply!.some(l => /小麦(?:なし|は入っていません|が入っていません)/.test(l.de))).toBe(true)
      expect(d.kenji_aji.choices.find(c => c.ok && !c.info)!.de).toContain('だんごは卵を使っていますか')
      const base = [...bases, 'kara:sakura', 'kara:yuki', 'kara:sota', 'omiyage:sato']
      for (const temCartao of [false, true]) {
        const g = jogo(level, temCartao ? [...base, 'haruto:meishi'] : base)
        chegar(g, 'sota')
        expect(g.state.node).toBe('sota_omiyage')
        expect(g.state.shown.some(l => l.if === 'haruto:meishi')).toBe(temCartao)
        expect(g.state.shown.some(l => l.if === '!haruto:meishi')).toBe(!temCartao)
      }
    }
  })
  it('progressão e Hepburn, e todo can/gram/esc na boca do jogador (não só NPC)', () => {
    for (const [node] of novos) {
      const certas = LEVELS.map(l => kyoto.dialog[l][node].choices.find(c => c.ok && !c.info)!.de)
      expect(new Set(certas).size).toBe(3)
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
      for (const p of c.producoes!) for (const entrada of [p, p.replace(/[。！？]$/u, '')]) {
        const g = jogo(level, [...bases, ...etapas.filter(e => /^(kara|matsuri|michi|shiki):/.test(e)), ...flags])
        chegar(g, npc)
        expect(g.state.node).toBe(node)
        if (erro) { choose(g, d.choices[0]); passos(g) }
        expect(sayFree(g, entrada), entrada).toBe(c)
        expect(g.state.evidence.at(-1)?.producaoPropria, entrada).toBe(true)
        expect(g.state.evidence.at(-1)?.ok).toBe(true)
        expect(g.state.flags).toEqual(expect.arrayContaining(c.set!))
      }
      for (const entrada of [errada, distratoresKana[node][LEVELS.indexOf(level)], d.choices[0].de, d.choices[0].de.replace(/[。！？]$/u, '')]) {
        const g = jogo(level, [...bases, ...etapas.filter(e => /^(kara|matsuri|michi|shiki):/.test(e)), ...flags])
        chegar(g, npc)
        if (erro) { choose(g, d.choices[0]); passos(g) }
        expect(sayFree(g, entrada)?.ok ?? false, entrada).toBe(false)
        expect(g.state.flags.some(f => c.set!.includes(f))).toBe(false)
      }
    }
  })
  it('intercala os seis fios, reinicia no meio e no fim, e não duplica XP nos dezoito nós', () => {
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
    const ordem = ['sakura_kara', 'ren_michi', 'sora_matsuri', 'aoi_shiki', 'daiki_matsuri', 'daiki_aji', 'sato_michi', 'sato_omiyage', 'yuki_kara', 'yamada_shiki', 'kenji_matsuri', 'kenji_aji', 'sota_kara', 'sota_omiyage', 'naoko_michi', 'yuki_aji', 'mika_shiki', 'aoi_omiyage']
    expect(resolveNpcNode(g.state, kyoto, 'naoko')).toBe(NPC('naoko').node)
    for (const [i, node] of ordem.entries()) {
      const npc = node.split('_')[0]
      expect(resolveNpcNode(g.state, kyoto, npc)).toBe(node)
      fazer(g, npc, node)
      const xp = g.state.hero.xp
      const flag = etapas.find(f => f === node.split('_').reverse().join(':'))!
      g.state.flags = g.state.flags.filter(f => f !== flag)
      fazer(g, npc, node)
      expect(g.state.hero.xp).toBe(xp)
      expect(resolveNpcNode(g.state, kyoto, npc)).not.toBe(node)
      if (i === 7) {
        reset()
        expect(cad(g).every(f => !f.fechado && f.etapas.some(e => e.feita))).toBe(true)
      }
    }
    reset()
    expect(cad(g).every(f => f.fechado)).toBe(true)
    expect(proximoObjetivo(fios, c => has(g.state, c))).toBeNull()
    for (const node of ordem) expect(resolveNpcNode(g.state, kyoto, node.split('_')[0])).not.toBe(node)
    const fs = fichasDaCidade(kyoto, FICHAS.kyoto)
    const moradores = kyoto.npcs.filter(n => fs[n.id]?.cenaPrimeiro || fs[n.id]?.derivada)
    expect(moradores).toHaveLength(12)
    // Depois de fechar os seis fios, nenhuma ficha derivada pode reabrir um deles.
    for (const n of moradores) {
      g.state.closedNear = null
      g.state.player = { ...n.at }
      const derivada = (id: string) => id === n.id
      const atual = resolveNpcNode(g.state, kyoto, n.id)
      expect(ordem).not.toContain(atual)
      if (!atual) expect(conversaLivreDerivada(g, derivada)?.npc).toBe(n.id)
      else expect(conversaLivreDerivada(g, derivada)).toBeNull()
    }
    expect(resolveNpcNode(g.state, kyoto, 'naoko')).toBe(NPC('naoko').node)
    g.state.jogoBase += 86400000
    expect(resolveNpcNode(g.state, kyoto, 'yamada')).toBe('yamada_volta')
    expect(resolveNpcNode(g.state, kyoto, 'mika')).toBe('mika_volta')
  })
  it('robô fecha visita sem os fios', () => {
    const hero = newHero('kyoto'); hero.level = 2
    const s = runBot(newGame(kyoto, kyotoMapa, level, { hero }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.flags.some(f => ids.some(id => f.startsWith(id + ':')))).toBe(false)
  })
})


it('pacote portável preserva os seis fios e suas recompensas', () => {
  expect(validarPacoteCidade('kyoto', world.cities.kyoto, world, rpg)).toEqual([])
  expect(pacoteDe(kyoto, kyotoMapa).quests.fios).toEqual(todosFios)
  const { flags } = preservarEmNovaVisita(kyoto)
  for (const flag of [...todasEtapas, ...todasEtapas.map(e => e + ':xp'), ...todosFios.map(f => String(f.abre))]) {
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
      const g = jogo(level, [...bases, ...etapas.filter(e => /^(kara|matsuri|michi|shiki):/.test(e)), ...flags])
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
