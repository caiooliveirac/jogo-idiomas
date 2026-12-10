// Issue #779: produção realmente autoral e os quatro fios na mesma visita.
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { kyoto } from '../content/kyoto.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { runBot } from './bot.ts'
import { lerCaderno, proximoObjetivo } from './caderno.ts'
import { conferirNorte, contemFragmento } from './curriculo.ts'
import { choose, has, newGame, sayFree, step, visibleChoices, type Game } from './game.ts'
import { resolveNpcNode } from './storylets.ts'
import { newHero } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'

const NPC = (id: string) => kyoto.npcs.find(n => n.id === id)!
const fios = kyoto.fios!.filter(f => ['kara', 'matsuri', 'michi', 'shiki'].includes(f.id))
const todosFios = kyoto.fios!
const ids = todosFios.map(f => f.id)
const etapas = fios.flatMap(f => f.etapas.map(e => String(e.feito)))
const todasEtapas = todosFios.flatMap(f => f.etapas.map(e => String(e.feito)))
const bases = kyoto.npcs.flatMap(n => n.done ? [String(n.done)] : [])
const novos = [
  ['ren_michi', 'ren', [], 'くぎをください'],
  ['sato_michi', 'sato', ['michi:ren'], 'ばすていはにかいです'],
  ['naoko_michi', 'naoko', ['michi:ren', 'michi:sato'], 'さようならまたあした'],
  ['aoi_shiki', 'aoi', [], 'きのうおちゃをのみました'],
  ['yamada_shiki', 'yamada', ['shiki:aoi'], 'あしたはゆきです'],
  ['mika_shiki', 'mika', ['shiki:aoi', 'shiki:yamada'], 'きのうおんせんをたべました'],
] as const
// Transcrição completa da escolha errada de cada nível, sem kanji/dígitos.
const distratoresKana: Record<string, readonly string[]> = {
  ren_michi: ['くぎをください', 'くぎをひとつください', 'かんなじゃなくてくぎをください'],
  sato_michi: ['ばすていはにかいです', 'ばすていはにかいにありますよ', 'ばすていとえーてぃーえむはこのみせのにかいです'],
  naoko_michi: ['さようならまたあした', 'すみませんさようならまたあした', 'もうかえりますさようならまたあした'],
  aoi_shiki: ['きのうおちゃをのみました', 'きのうたなかさんのみせでおちゃをのみました', 'きのうたなかさんのみせでだんごをたべておちゃをのみました'],
  yamada_shiki: ['あしたはゆきです', 'あしたはあさからゆきがふりますよ', 'てんきはわかりませんがあしたはきっとゆきです'],
  mika_shiki: ['きのうおんせんをたべました', 'きのうきょうとのおんせんをたべましたよ', 'きのうおてらのまえでおんせんをたべました'],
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

describe('Kyoto: quatro fios, invariantes', () => {
  it('preserva gatilhos, etapas e recompensas; currículo e os seis moradores autorais', () => {
    expect(ids).toEqual(expect.arrayContaining(['kara', 'matsuri', 'michi', 'shiki']))
    expect(conferirNorte(kyoto, CURRICULOS.ja)).toEqual([])
    expect(kyoto.npcs).toHaveLength(18)
    expect(Object.keys(FICHAS.kyoto!)).toHaveLength(18)
    const noUnico = Object.values(FICHAS.kyoto!).filter(f => !f.cenaPrimeiro).map(f => f.id).sort()
    expect(noUnico).toEqual(['fumiko', 'haruto', 'kazuo', 'kosei', 'mei', 'tanaka'])
    for (const id of noUnico) expect(NPC(id).capitulos ?? []).toEqual([])
    expect(kyotoMapa.interiors?.map(i => i.id)).toEqual(['chaya-tanaka'])
    for (const flag of [...todasEtapas, ...todasEtapas.map(e => e + ':xp'), ...todosFios.map(f => String(f.abre)), ...kyoto.npcs.filter(n => todasEtapas.some(e => e.endsWith(':' + n.id))).flatMap(n => n.done ? [String(n.done)] : [])]) {
      expect(kyoto.memoria?.some(p => flag.startsWith(p)), flag).toBe(true)
    }
  })
  it('dango se come, a estação tem ATM ao lado e a previsão exclui neve com sol', () => {
    for (const level of LEVELS) {
      const sato = kyoto.dialog[level].sato_michi
      const naoko = kyoto.dialog[level].naoko_michi
      expect(sato.choices[0].reply?.some(l => l.de.includes('2階') && l.de.includes('かばん'))).toBe(true)
      expect(naoko.lines.some(l => l.de.includes('ATM') && l.de.includes('駅の横'))).toBe(true)
      expect(kyoto.dialog[level].yamada_shiki.choices[0].reply?.[0].de).toMatch(/晴れ|いい天気/)
    }
    expect(kyoto.dialog.B1.aoi_shiki.choices[0].de).toContain('だんごを食べて、おちゃを飲みました')
    expect(kyoto.dialog.B1.mika_shiki.lines[0].de).not.toContain('いちばん好き')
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
          const fs = CURRICULOS.ja.itens.find(i => i.id === id)!.formas!.flatMap(f => f.split(/[〜~…]+/u)).filter(Boolean)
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
        const g = jogo(level, [...bases, ...flags])
        chegar(g, npc)
        expect(g.state.node).toBe(node)
        if (erro) { choose(g, d.choices[0]); passos(g) }
        expect(sayFree(g, entrada), entrada).toBe(c)
        expect(g.state.evidence.at(-1)?.producaoPropria, entrada).toBe(true)
        expect(g.state.evidence.at(-1)?.ok).toBe(true)
        expect(g.state.flags).toEqual(expect.arrayContaining(c.set!))
      }
      for (const entrada of [errada, distratoresKana[node][LEVELS.indexOf(level)], d.choices[0].de, d.choices[0].de.replace(/[。！？]$/u, '')]) {
        const g = jogo(level, [...bases, ...flags])
        chegar(g, npc)
        if (erro) { choose(g, d.choices[0]); passos(g) }
        expect(sayFree(g, entrada)?.ok ?? false, entrada).toBe(false)
        expect(g.state.flags.some(f => c.set!.includes(f))).toBe(false)
      }
    }
  })
  it('intercala os quatro fios, reinicia no meio e no fim, e não duplica XP nos doze nós', () => {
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
    const ordem = ['sakura_kara', 'ren_michi', 'sora_matsuri', 'aoi_shiki', 'yuki_kara', 'yamada_shiki', 'daiki_matsuri', 'sato_michi', 'mika_shiki', 'sota_kara', 'naoko_michi', 'kenji_matsuri']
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
      if (i === 3) {
        reset()
        expect(cad(g).map(f => f.etapas.filter(e => e.feita).length)).toEqual([1, 1, 1, 1])
      }
    }
    reset()
    expect(cad(g).every(f => f.fechado)).toBe(true)
    expect(proximoObjetivo(fios, c => has(g.state, c))).toBeNull()
    for (const node of ordem) expect(resolveNpcNode(g.state, kyoto, node.split('_')[0])).not.toBe(node)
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

// A branch de integração #636 precede os módulos #620/ficha derivada.
// O mesmo teste roda automaticamente quando eles estão presentes, sem copiar motor para a zona.
type PacoteApi = {
  validarPacoteCidade: (id: string, entry: { content: typeof kyoto; map: typeof kyotoMapa }, world: unknown, catalog: typeof rpg) => string[]
  pacoteDe: (city: typeof kyoto, map: typeof kyotoMapa) => { quests: { fios: typeof fios } }
  preservarEmNovaVisita: (city: typeof kyoto) => { flags: string[] }
}
type FichaApi = {
  fichasDaCidade: (city: typeof kyoto, autorais: typeof FICHAS.kyoto) => Record<string, { derivada?: boolean; cenaPrimeiro?: boolean }>
}
type GatilhoApi = {
  substituiCena: (g: Game, npc: string, derivada?: boolean) => boolean
  conversaLivreDerivada?: (g: Game, derivada: (id: string) => boolean) => { npc: string; abrir: boolean } | null
}
const pacote = import.meta.glob<PacoteApi>('./pacote-cidade.ts', { eager: true })['./pacote-cidade.ts']
const ficha = import.meta.glob<FichaApi>('./conversa/ficha-derivada.ts', { eager: true })['./conversa/ficha-derivada.ts']
const gatilho = import.meta.glob<GatilhoApi>('./conversa/gatilho.ts', { eager: true })['./conversa/gatilho.ts']

it.skipIf(!pacote)('pacote portável: quatro fios e memória completa na definição consumida pelo reset', async () => {
  const { world } = await import('../content/world.ts')
  expect(pacote.validarPacoteCidade('kyoto', world.cities.kyoto, world, rpg)).toEqual([])
  expect(pacote.pacoteDe(kyoto, kyotoMapa).quests.fios).toEqual(todosFios)
  const { flags } = pacote.preservarEmNovaVisita(kyoto)
  for (const flag of [...todasEtapas, ...todasEtapas.map(e => e + ':xp'), ...todosFios.map(f => String(f.abre)), 'sato:loja', 'yamada:c1', 'mika:c1']) {
    expect(flags.some(p => flag.startsWith(p)), flag).toBe(true)
  }
})

describe.each(LEVELS)('fichas cenaPrimeiro de Kyoto %s', level => {
  it.skipIf(!ficha || !gatilho?.conversaLivreDerivada)('12 promovidas (0 derivadas) não engolem capítulos e a conversa retorna depois do fio', () => {
    const fs = ficha.fichasDaCidade(kyoto, FICHAS.kyoto)
    expect(Object.values(fs).filter(f => f.derivada)).toHaveLength(0)
    expect(Object.values(fs).filter(f => f.cenaPrimeiro)).toHaveLength(12)
    for (const id of Object.keys(FICHAS.kyoto!)) expect(fs[id]).toBe(FICHAS.kyoto![id])
    for (const [node, npc, flags] of novos) {
      const g = jogo(level, [...bases, ...flags])
      g.state.player = { ...NPC(npc).at }
      const derivada = (id: string) => id === npc && Boolean(fs[id]?.cenaPrimeiro || fs[id]?.derivada)
      expect(resolveNpcNode(g.state, kyoto, npc)).toBe(node)
      expect(gatilho.conversaLivreDerivada!(g, derivada)).toBeNull()
      fazer(g, npc, node)
      g.state.closedNear = null
      g.state.player = { ...NPC(npc).at }
      // Naoko tem cena base sem done; Yamada/Mika podem ter retorno de outro dia.
      if (!resolveNpcNode(g.state, kyoto, npc)) {
        expect(gatilho.conversaLivreDerivada!(g, derivada)?.npc).toBe(npc)
      } else {
        expect(gatilho.conversaLivreDerivada!(g, derivada)).toBeNull()
      }
    }
  })
})

// A Naoko perdeu a possibilidade de conversar livremente após responder a cena base hoje:
// o gatilho compartilhado recusa qualquer NPC com capítulos, mesmo que o capítulo já esteja
// encerrado. O comportamento desejado fica executável na integração, como falha conhecida.
const testeNaoko = ficha && gatilho?.conversaLivreDerivada ? it.fails : it.skip
testeNaoko('Naoko: cena base respondida hoje deve dar lugar à ficha derivada após o fio', () => {
  const g = jogo('A1', [...bases, 'michi:ren', 'michi:sato'])
  fazer(g, 'naoko', 'naoko_michi')
  chegar(g, 'naoko')
  expect(g.state.node).toBe('kyoto_l14_banheiro')
  for (const node of ['kyoto_l14_banheiro', 'kyoto_l14_telefone', 'kyoto_l14_cidade', 'kyoto_l14_loja']) {
    expect(g.state.node).toBe(node)
    choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
    passos(g)
  }
  expect(g.state.node).toBeNull()
  chegar(g, 'naoko')
  expect(g.state.node).toBe('kyoto_l14_banheiro')
  expect(gatilho.substituiCena(g, 'naoko', true)).toBe(true)
})
