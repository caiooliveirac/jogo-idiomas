// Revisão adversarial #533 (missão #518, t2) dos 2 fios de Kyoto · rua do templo (kara, matsuri). Regressões e bordas:
// - cânone: o Sota não chama de errado o "ここ" que ele mesmo ensinou na Lição 13 (ここは改札です; 改札は出口の前);
//   o Yūki segue a Lição 4 (mora em Osaka perto da faculdade, pai e mãe em Kyoto; sem "いまも"); a Sakura,
//   que é daqui, não diz que "veio do Japão"; a produção do Sora é 1時に (não o agramatical 1時で);
// - currículo: todo item can/gram/esc declarado nos 6 nós é dito pelo jogador em CADA nível; lex aparece em cada nível;
// - romaji Hepburn no A1 (mácron, sem ou/uu/oo de vogal longa, sem kana/kanji em «», pontuação final igual) e
//   nada de « em A2/B1; A1/A2/B1 realmente diferentes;
// - produção própria (sayFree → producaoPropria) em todo nó × nível, antes e depois da errada, com variante em kana
//   puro; errada digitada (também em kana) não passa como certa;
// - os 2 fios intercalados (kara 1 → matsuri 1 → kara 2 → matsuri 2 → matsuri 3 → kara 3) com capituloAtual,
//   lerCaderno, proximoObjetivo e objectivePos; resetCityVisit no meio e no fim; rewardOnce;
// - integridade: 18 moradores, 6 da conversa livre sem capítulos, interior chaya-tanaka, runBot e metas missoes = 2.
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { chayaInterior } from '../content/interiores.ts'
import { KARA } from '../content/kyoto-kara.ts'
import { LICOES_KYOTO } from '../content/kyoto-licoes/index.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { MATSURI } from '../content/kyoto-matsuri.ts'
import { kyoto } from '../content/kyoto.ts'
import { rpg } from '../content/rpg.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { runBot } from './bot.ts'
import { lerCaderno, proximoObjetivo } from './caderno.ts'
import { conferirNorte, contemFragmento } from './curriculo.ts'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { medir } from './metas.ts'
import { newHero } from './rpg.ts'
import { LEVELS, type Choice, type DialogNode, type Level, type Line } from './types.ts'

const NPC = (id: string) => kyoto.npcs.find(n => n.id === id)!
const LIVRES = ['haruto', 'tanaka', 'mei', 'fumiko', 'kazuo', 'kosei']
const FIOS = ['sakura', 'yuki', 'sota', 'sora', 'daiki', 'kenji']
const FIOS_KM = kyoto.fios!.filter(f => f.id === 'kara' || f.id === 'matsuri')
const ehKM = (node: string) => /_(kara|matsuri)$/.test(node)
/** Tudo o que não é de kara/matsuri já resolvido: assim objectivePos só pode apontar para os capítulos desses dois fios. */
const RESOLVIDO = kyoto.npcs.flatMap(n => [
  ...(n.done ? [String(n.done)] : []),
  ...(n.capitulos ?? []).filter(c => !ehKM(c.node)).map(c => String(c.done)),
])
/** O começo dos outros moradores e capítulos fora de kara/matsuri (mantém o teste isolado nos 2 fios após reset). */
const OUTROS = kyoto.npcs.flatMap(n => [
  ...(FIOS.includes(n.id) ? [] : (n.done ? [String(n.done)] : [])),
  ...(n.capitulos ?? []).filter(c => !ehKM(c.node)).map(c => String(c.done)),
])
const NOS: [no: string, npc: string, abre: string[]][] = [
  ['sakura_kara', 'sakura', []],
  ['yuki_kara', 'yuki', ['kara:sakura']],
  ['sota_kara', 'sota', ['kara:yuki']],
  ['sora_matsuri', 'sora', []],
  ['daiki_matsuri', 'daiki', ['matsuri:sora']],
  ['kenji_matsuri', 'kenji', ['matsuri:daiki']],
]
const no = (n: Level, id: string): DialogNode => ({ ...KARA[n], ...MATSURI[n] })[id]

const jogo = (level: Level, flags: string[], mem?: SavedState): Game => {
  const g = newGame(kyoto, kyotoMapa, level, mem
    ? { hero: mem.hero ? { ...mem.hero, city: 'kyoto' } : undefined, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.kyoto, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }) {
  g.state.player = { x: p.x + 9, z: p.z - 9 }
  step(g, 0.1)
  g.state.player = { x: p.x + 1.2, z: p.z }
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
const passos = (g: Game) => { for (let i = 0; i < 5; i++) step(g, 1 / 30) }
const certaDe = (d: DialogNode) => d.choices.find(c => c.ok && !c.info)!
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const tem = (g: Game) => (c?: Parameters<typeof has>[1]) => has(g.state, c)
const caderno = (g: Game) => new Map(lerCaderno(kyoto.fios!.filter(f => f.id === 'kara' || f.id === 'matsuri'), tem(g)).map(f => [f.id, f]))
const cap = (g: Game, id: string) => capituloAtual(g.state, NPC(id))?.node ?? null
function fazer(g: Game, npc: string, node: string) {
  chegar(g, NPC(npc).at)
  expect(g.state.node, `${g.state.level} ${npc}`).toBe(node)
  certa(g)
  expect(g.state.node).toBeNull()
}
const falasDe = (d: DialogNode): Line[] => [...d.lines, ...d.choices.flatMap(c => c.reply ?? [])]
const doJogador = (d: DialogNode) => d.choices.flatMap(c => [c.de, ...(c.producoes ?? [])])
const KANA_PURO = /^[\p{Script=Hiragana}\p{Script=Katakana}ー、。！？\s]+$/u

describe('revisão #533: cânone das lições nos fios', () => {
  it('Sota (Lição 13 ensina "ここは改札です"): a errada não é "ここ"; o lugar segue "改札は出口の前"', () => {
    const l13 = LICOES_KYOTO.find(l => l.licao === 'ja.licao.irodori-a1-13')!
    expect(Object.values(l13.dialog.A1).flatMap(d => d.lines.map(l => l.de))).toContain('ここは改札です。')
    for (const n of LEVELS) {
      const d = no(n, 'sota_kara')
      for (const c of d.choices.filter(c => !c.ok)) expect(c.de, n).not.toMatch(/ここ/)
      const tudo = [...falasDe(d).map(l => l.de), ...doJogador(d)].join(' ')
      expect(tudo, n).not.toMatch(/となり/)
      if (n !== 'A1') expect(tudo, n).toMatch(/出口の前/)
    }
  })

  it('Yūki (Lição 4): mora em Osaka, pai e mãe em Kyoto; nunca "いまも" (sempre morou em Osaka)', () => {
    for (const n of LEVELS) {
      const d = no(n, 'yuki_kara')
      const dele = falasDe(d).filter(l => l.who === 'yuki').map(l => l.de).join(' ')
      expect(dele, n).not.toMatch(/いまも/)
      expect(dele, n).toMatch(/大阪に住んでいます/)
      if (n !== 'A1') expect(dele, n).toMatch(/父と母は京都/)
    }
  })

  it('a Sakura é daqui: não diz que "veio do Japão"; a reformulação pergunta de onde o herói veio', () => {
    for (const n of LEVELS) {
      const d = no(n, 'sakura_kara')
      const dela = falasDe(d).filter(l => l.who === 'sakura').map(l => l.de)
      expect(dela.join(' '), n).not.toMatch(/日本から来ました/)
      const reformula = (d.choices.find(c => !c.ok)!.reply ?? []).map(l => l.de).join(' ')
      expect(reformula, n).toMatch(/から来ましたか|から来ましたね/)
    }
  })

  it('Sora: produção gramatical (1時に…, nunca 1時で…); festival 5月8日 às 3 (Lição 12)', () => {
    for (const n of LEVELS) {
      const d = no(n, 'sora_matsuri')
      for (const p of doJogador(d)) expect(p, n).not.toMatch(/時で/)
      expect(d.lines.map(l => l.de).join(' '), n).toMatch(/5月8日、(午後)?3時/)
    }
  })
})

describe('revisão #533: currículo dito pelo jogador em cada nível', () => {
  const ja = CURRICULOS.ja
  const formas = (id: string) => (ja.itens.find(i => i.id === id)?.formas ?? []).flatMap(f => f.split(/[〜~…]+/u)).map(f => f.replace(/[、。！？]/gu, '')).filter(Boolean)

  it('o norte de Kyoto confere (nenhuma forma declarada ausente)', () => {
    expect(conferirNorte(kyoto, ja)).toEqual([])
  })

  for (const [id] of NOS) it(`${id}: can/gram/esc na boca do jogador e lex no texto, nos 3 níveis`, () => {
    for (const n of LEVELS) {
      const d = no(n, id)
      for (const item of d.curriculo ?? []) {
        const fs = formas(item)
        expect(fs.length, item).toBeGreaterThan(0)
        if (item.startsWith('ja.lex.')) {
          const texto = [...falasDe(d).map(l => l.de), ...doJogador(d)]
          expect(texto.some(t => fs.some(f => contemFragmento(t, f))), `${n} ${id} ${item}`).toBe(true)
        } else {
          expect(doJogador(d).some(t => fs.some(f => contemFragmento(t, f))), `${n} ${id} ${item} (só ouvido)`).toBe(true)
        }
      }
    }
  })
})

describe('revisão #533: romaji Hepburn do A1 e níveis diferentes', () => {
  const pares = (n: Level) => Object.values({ ...KARA[n], ...MATSURI[n] }).flatMap(d => [
    ...falasDe(d).map(l => [l.de, l.pt] as const),
    ...d.choices.map(c => [c.de, c.pt] as const),
  ])
  const ESPERADO: [RegExp, RegExp][] = [
    [/京都/u, /Kyōto/], [/大阪/u, /Ōsaka/], [/ユウキ/u, /Yūki/], [/どうぞ/u, /dōzo/i], [/そうた/u, /Sōta/],
    [/こうぼう/u, /kōbō/i], [/営業中/u, /eigyōchū/i], [/ようこそ/u, /yōkoso/i], [/ましょう/u, /mashō/], [/どう(です|ぞ)/u, /dō/i], [/今日/u, /Kyō/i],
  ]

  it('A1: toda glosa abre com «romaji» latino, com mácron, sem ou/uu/oo de vogal longa e mesma pontuação final', () => {
    for (const [de, pt] of pares('A1')) {
      const m = pt.match(/^«([^»]+)» \S/u)
      expect(m, `${de} → ${pt}`).not.toBeNull()
      const r = m![1]
      expect(r, de).not.toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u)
      expect(r.toLowerCase(), de).not.toMatch(/ou|uu|oo/)
      for (const [jp, ro] of ESPERADO) if (jp.test(de)) expect(r, `${de} → ${r}`).toMatch(ro)
      const fim = (s: string) => ({ '。': '.', '！': '!', '？': '?' } as Record<string, string>)[s.at(-1)!] ?? s.at(-1)
      expect(r.at(-1), `${de} → ${r}`).toBe(fim(de))
    }
  })

  it('A2/B1: sem « nem romaji', () => {
    for (const n of ['A2', 'B1'] as Level[]) for (const [de, pt] of pares(n)) expect(pt, `${n} ${de}`).not.toMatch(/[«»]/)
  })

  it('escolha certa e curiosidade mudam de texto entre A1, A2 e B1; no máximo 1 fala igual nos 3 níveis por nó', () => {
    for (const [id] of NOS) {
      for (const pick of [(c: Choice) => c.ok && !c.info, (c: Choice) => Boolean(c.info)]) {
        const t = LEVELS.map(n => no(n, id).choices.find(pick)!.de)
        expect(new Set(t).size, `${id}: ${t.join(' / ')}`).toBe(3)
      }
      const linhas = (n: Level) => no(n, id).lines.filter(l => !l.if).map(l => l.de)
      const iguais = linhas('A1').filter((l, i) => l === linhas('A2')[i] && l === linhas('B1')[i])
      expect(iguais.length, `${id}: ${iguais.join(' / ')}`).toBeLessThanOrEqual(1)
    }
  })
})

describe('revisão #533: produção própria (sayFree) nos 6 nós, nos 3 níveis, antes e depois da errada', () => {
  const ERRADAS: Record<string, string[]> = {
    sakura_kara: ['日本から来ました', 'にほんからきました', 'わたしは日本から来ました。'],
    yuki_kara: ['京都から来ましたか', 'きょうとからきましたか'],
    sota_kara: ['改札は、ありません', 'かいさつは、ありません', 'ここです'],
    sora_matsuri: ['だいきさんは、どこですか', 'どこですか'],
    daiki_matsuri: ['おすすめは、魚ですか', 'さかなですか'],
    kenji_matsuri: ['はるとさんは、ここで働いていますか', 'ここではたらいていますか'],
  }
  const abrir = (level: Level, npc: string, abre: string[]) => {
    const g = jogo(level, [...RESOLVIDO, ...abre])
    chegar(g, NPC(npc).at)
    return g
  }

  for (const level of LEVELS) it(level, () => {
    for (const [id, npc, abre] of NOS) {
      const c = certaDe(no(level, id))
      expect(c.producoes?.some(p => KANA_PURO.test(p)), `${level} ${id}: sem variante em kana puro`).toBe(true)
      for (const errarAntes of [false, true]) {
        let proprias = 0, kana = 0
        for (const p of c.producoes ?? []) {
          const g = abrir(level, npc, abre)
          expect(g.state.node, `${level} ${id}`).toBe(id)
          if (errarAntes) { choose(g, visibleChoices(g).find(x => !x.ok)!); passos(g); expect(g.state.node).toBe(id) }
          expect(sayFree(g, p), `${level} ${id} "${p}"`).toBe(c)
          if (g.state.evidence.at(-1)!.producaoPropria) { proprias++; if (KANA_PURO.test(p)) kana++ }
        }
        expect(proprias, `${level} ${id} errarAntes=${errarAntes}`).toBeGreaterThan(0)
        expect(kana, `${level} ${id} errarAntes=${errarAntes}: kana puro não conta`).toBeGreaterThan(0)
      }
      for (const errada of ERRADAS[id]) {
        const g = abrir(level, npc, abre)
        const r = sayFree(g, errada)
        expect(r === c, `${level} ${id}: "${errada}" passou como certa`).toBe(false)
        expect(g.state.flags.some(f => c.set?.includes(f)), `${level} ${id}: "${errada}" gravou a flag`).toBe(false)
      }
    }
  })
})

describe.each(LEVELS)('revisão #533: os 2 fios intercalados (%s)', level => {
  const ABRE = ['sakura:l02', 'sora:l12']

  it('kara 1 → matsuri 1 → kara 2 → matsuri 2 → matsuri 3 → kara 3: capítulo, caderno, próximo objetivo e seta', () => {
    const g = jogo(level, RESOLVIDO.filter(f => !ABRE.includes(f)))
    expect(caderno(g).size).toBe(0)
    for (const f of ABRE) g.state.flags.push(f)

    let cad = caderno(g)
    expect(cad.get('kara')?.atual?.objetivo).toMatch(/Sakura/)
    expect(cad.get('matsuri')?.atual?.objetivo).toMatch(/Sora/)
    expect(proximoObjetivo(FIOS_KM, tem(g))).toMatch(/^De onde viemos\?: .*Sakura/)
    expect(cap(g, 'sakura')).toBe('sakura_kara')
    expect(cap(g, 'sora')).toBe('sora_matsuri')
    for (const id of ['yuki', 'sota', 'daiki', 'kenji']) expect(cap(g, id), id).toBeNull()
    expect(objectivePos(g)).toEqual(NPC('sakura').at)

    fazer(g, 'sakura', 'sakura_kara') // A1
    expect(cap(g, 'yuki')).toBe('yuki_kara')
    expect(objectivePos(g)).toEqual(NPC('yuki').at)
    expect(caderno(g).get('matsuri')?.atual?.objetivo).toMatch(/Sora/)

    fazer(g, 'sora', 'sora_matsuri') // B1
    expect(cap(g, 'daiki')).toBe('daiki_matsuri')
    expect([NPC('yuki').at, NPC('daiki').at]).toContainEqual(objectivePos(g))

    fazer(g, 'yuki', 'yuki_kara') // A2
    expect(cap(g, 'sota')).toBe('sota_kara')
    cad = caderno(g)
    expect(cad.get('kara')?.atual?.objetivo).toMatch(/Sota/)
    expect(cad.get('matsuri')?.atual?.objetivo).toMatch(/Daiki/)

    chegar(g, NPC('daiki').at) // B2: eco do Yūki (kara:yuki)
    expect(g.state.node).toBe('daiki_matsuri')
    expect(g.state.shown.map(l => l.de).join('')).toMatch(/ユウキ/)
    certa(g)

    chegar(g, NPC('kenji').at) // B3: sem eco da catraca (kara:sota ainda não)
    expect(g.state.node).toBe('kenji_matsuri')
    expect(g.state.shown.map(l => l.de).join('')).not.toMatch(/改札/)
    certa(g)
    cad = caderno(g)
    expect(cad.get('matsuri')?.fechado).toBe(true)
    expect(cad.get('kara')?.fechado).toBe(false)
    expect(proximoObjetivo(FIOS_KM, tem(g))).toMatch(/^De onde viemos\?: .*Sota/)
    expect(objectivePos(g)).toEqual(NPC('sota').at)

    chegar(g, NPC('sota').at) // A3: eco do festival (matsuri:sora)
    expect(g.state.node).toBe('sota_kara')
    expect(g.state.shown.map(l => l.de).join('')).toMatch(/祭り/)
    certa(g)
    cad = caderno(g)
    expect(cad.get('kara')?.fechado && cad.get('matsuri')?.fechado).toBe(true)
    expect(proximoObjetivo(FIOS_KM, tem(g))).toBeNull()
    // a Naoko (Lição 14) não tem `done` e fica sempre disponível: a seta só não pode apontar para os fios
    for (const id of FIOS) expect(objectivePos(g), id).not.toEqual(NPC(id).at)
    for (const id of FIOS) expect(cap(g, id), id).toBeNull()
  })

  it('resetCityVisit no meio (um passo de cada) e no fim: nada some, nada reabre e o XP não duplica', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, RESOLVIDO, mem)
    fazer(g1, 'sakura', 'sakura_kara')
    fazer(g1, 'sora', 'sora_matsuri')
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
    const g2 = jogo(level, OUTROS, mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['kara:sakura', 'matsuri:sora', 'kara:sakura:xp', 'matsuri:sora:xp',
      'sakura:l02', 'yuki:l04', 'kyoto:l13-praticada', 'sora:l12', 'daiki:l06', 'kenji:konbini']))
    expect(g2.state.hero.xp).toBe(g1.state.hero.xp)
    let cad = caderno(g2)
    expect(cad.get('kara')?.atual?.objetivo).toMatch(/Yūki/)
    expect(cad.get('matsuri')?.atual?.objetivo).toMatch(/Daiki/)
    expect(cap(g2, 'sakura')).toBeNull()
    expect(cap(g2, 'sora')).toBeNull()
    expect(cap(g2, 'yuki')).toBe('yuki_kara')
    expect(cap(g2, 'daiki')).toBe('daiki_matsuri')

    fazer(g2, 'daiki', 'daiki_matsuri')
    fazer(g2, 'yuki', 'yuki_kara')
    fazer(g2, 'kenji', 'kenji_matsuri')
    fazer(g2, 'sota', 'sota_kara')
    const xpFim = g2.state.hero.xp
    const amigos = { ...g2.state.hero.friends }
    captureMemory(mem, g2, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 40_000), 'kyoto')
    const g3 = jogo(level, OUTROS, mem)
    expect(g3.state.hero.xp).toBe(xpFim)
    expect(g3.state.hero.friends).toEqual(amigos)
    cad = caderno(g3)
    expect(cad.size).toBe(2)
    expect([...cad.values()].every(f => f.fechado)).toBe(true)
    expect(proximoObjetivo(FIOS_KM, tem(g3))).toBeNull()
    for (const id of FIOS) {
      expect(cap(g3, id), id).toBeNull()
      chegar(g3, NPC(id).at)
      expect(g3.state.node, id).toBeNull()
    }
  })

  it('rewardOnce: refazer a saída certa de um nó já premiado não dá XP de novo (nos 6 nós)', () => {
    const g = jogo(level, RESOLVIDO.concat('sakura:l02', 'sora:l12'))
    for (const [id, npc] of NOS) {
      fazer(g, npc, id)
      const xp = g.state.hero.xp
      const feito = String(NPC(npc).capitulos!.find(c => c.node === id)!.done)
      g.state.flags = g.state.flags.filter(f => f !== feito)
      fazer(g, npc, id)
      expect(g.state.hero.xp, `${level} ${id}`).toBe(xp)
    }
  })
})

describe('revisão #533: integridade de Kyoto', () => {
  it('18 moradores; só os 6 dos fios ganharam 1 capítulo; os 6 da conversa livre (com ficha) sem capítulos', () => {
    expect(kyoto.npcs.length).toBe(18)
    expect(new Set(kyoto.npcs.map(n => n.id)).size).toBe(18)
    expect(Object.keys(FICHAS.kyoto ?? {})).toHaveLength(18)
    expect(Object.values(FICHAS.kyoto ?? {}).filter(f => !f.cenaPrimeiro).map(f => f.id).sort()).toEqual([...LIVRES].sort())
    for (const id of LIVRES) expect(NPC(id).capitulos ?? [], id).toEqual([])
    const ESPERADO: Record<string, [string, string, string]> = {
      sakura: ['sakura_oi', 'sakura_kara', 'sakura:l02'], yuki: ['yuki_foto', 'yuki_kara', 'kara:sakura'],
      sota: ['kyoto_l13_trem', 'sota_kara', 'kara:yuki'], sora: ['sora_aviso', 'sora_matsuri', 'sora:l12'],
      daiki: ['daiki_menu', 'daiki_matsuri', 'matsuri:sora'], kenji: ['kenji_konbini', 'kenji_matsuri', 'matsuri:daiki'],
    }
    for (const [id, [node, capNode, se]] of Object.entries(ESPERADO)) {
      expect(NPC(id).node, id).toBe(node)
      const novos = (NPC(id).capitulos ?? []).filter(c => /_(kara|matsuri)$/.test(c.node))
      expect(novos.map(c => [c.node, c.if]), id).toEqual([[capNode, se]])
    }
    for (const n of kyoto.npcs) if (!FIOS.includes(n.id)) expect((n.capitulos ?? []).some(c => /_(kara|matsuri)$/.test(c.node)), n.id).toBe(false)
    expect(kyoto.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['kara', 'matsuri', 'michi', 'shiki']))
  })

  it('interior chaya-tanaka intacto e nenhum morador dos fios mora num interior', () => {
    expect((kyotoMapa.interiors ?? []).map(i => i.id)).toEqual(['chaya-tanaka'])
    expect(chayaInterior.npcs).toEqual([])
    expect(chayaInterior.portal.at).toEqual({ x: 14, z: 9.6 })
    const doInterior = new Set((kyotoMapa.interiors ?? []).flatMap(i => i.npcs.map(n => n.id)))
    for (const id of FIOS) expect(doInterior.has(id), id).toBe(false)
  })

  it('toda flag dos fios (e os gatilhos de abertura) fica na memória; todo Line.if dos nós novos é flag dos fios', () => {
    const flags = kyoto.fios!.flatMap(f => f.etapas.map(e => String(e.feito)))
    const gatilhos = kyoto.fios!.map(f => String(f.abre))
    for (const f of [...flags, ...gatilhos, ...NOS.map(([id]) => `${id.split('_')[1]}:${id.split('_')[0]}:xp`)]) {
      expect(kyoto.memoria!.some(p => f.startsWith(p)), f).toBe(true)
    }
    for (const n of LEVELS) for (const [id] of NOS) for (const l of falasDe(no(n, id))) {
      for (const c of ([] as unknown[]).concat(l.if ?? [])) expect(flags, `${n} ${id} ${String(c)}`).toContain(c)
    }
  })

  it.each(LEVELS)('%s: o runBot fecha a visita sem abrir nem gravar nada dos fios', level => {
    const hero = newHero('kyoto'); hero.level = 2
    const s = runBot(newGame(kyoto, kyotoMapa, level, { hero }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.flags.some(f => f.startsWith('kara:') || f.startsWith('matsuri:'))).toBe(false)
  })

  it('metas: missoes >= 4 (e os outros eixos de moradores como antes)', () => {
    const m = medir(kyotoMapa, kyoto, Object.keys(FICHAS.kyoto ?? {}).length)
    expect(m.missoes).toBeGreaterThanOrEqual(4)
    expect(m.npcs).toBe(18)
    expect(m.conversa).toBe(18)
    expect(m.interiores).toBe(1)
  })
})
