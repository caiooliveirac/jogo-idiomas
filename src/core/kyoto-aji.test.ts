// Issue #831: fio `aji` (Os sabores da rua) em Kyoto · rua do templo.
// Aceites: percurso completo nos 3 níveis (Daiki → Kenji → Yūki), prioridade dos capítulos anteriores preservada,
// caderno (lerCaderno/proximoObjetivo/objectivePos), erro que reformula, curiosidade, produção própria em kana
// puro via sayFree (antes e depois da errada; errada digitada não passa), convivência dos 6 fios em ordem livre
// + ecos cruzados com `omiyage`, persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem
// duplicar XP), romaji Hepburn com mácron no A1 (sem « em A2/B1), norte do currículo A2 (Lições 11–12) dito pelo
// jogador em todos os níveis, resolveNpcNode, pureza de conteúdo, runBot intacto e metas missoes >= 6.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../content/conversa/index.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { AJI, FIO_AJI } from '../content/kyoto-aji.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { kyoto } from '../content/kyoto.ts'
import { rpg } from '../content/rpg.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { runBot } from './bot.ts'
import { lerCaderno, proximoObjetivo } from './caderno.ts'
import { conferirNorte, contemFragmento, normalizar, normalizarPalavras } from './curriculo.ts'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, walkTo, type Game } from './game.ts'
import { dist } from './map.ts'
import { medir } from './metas.ts'
import { newHero } from './rpg.ts'
import { resolveNpcNode } from './storylets.ts'
import { LEVELS, type Choice, type DialogNode, type Level, type Line } from './types.ts'
import { validateContentPurity } from './validar-conteudo.ts'

const NPC = (id: string) => kyoto.npcs.find(n => n.id === id)!
const BASE = ['daiki:l06', 'kenji:konbini', 'yuki:l04']
const OMIYAGE_BASE = ['sato:loja', 'kyoto:l13-praticada', 'aoi:l11']
const LIVRES = ['haruto', 'tanaka', 'mei', 'fumiko', 'kazuo', 'kosei']
const KANA_PURO = /^[\p{Script=Hiragana}\p{Script=Katakana}ー、。！？\s]+$/u
const NOS: [no: string, npc: string, abre: string[]][] = [
  ['daiki_aji', 'daiki', ['daiki:l06']],
  ['kenji_aji', 'kenji', ['kenji:konbini', 'aji:daiki']],
  ['yuki_aji', 'yuki', ['yuki:l04', 'aji:kenji']],
]

const jogo = (level: Level, flags: string[], mem?: SavedState): Game => {
  const g = newGame(kyoto, kyotoMapa, level, mem
    ? { hero: mem.hero ? { ...mem.hero, city: 'kyoto' } : undefined, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.kyoto, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }) {
  walkTo(g, p, v => kyoto.npcs.some(n => dist(n.at, p) > 4 && capituloAtual(g.state, n) && dist(n.at, g.state.player) > 3 && dist(n.at, v) < 3))
  for (let t = 0; t < 4000 && g.state.phase === 'explorar'; t++) step(g, 1 / 30)
}
const passos = (g: Game) => { for (let i = 0; i < 5; i++) step(g, 1 / 30) }
function dizer(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `"${trecho}" em ${g.state.level}/${g.state.node}`).toBeDefined()
  choose(g, c!)
  passos(g)
}
const fio = (g: Game) => lerCaderno(kyoto.fios!, c => has(g.state, c)).find(f => f.id === 'aji')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }
const falasDe = (d: DialogNode): Line[] => [...d.lines, ...d.choices.flatMap(c => c.reply ?? [])]
const doJogador = (d: DialogNode) => d.choices.flatMap(c => [c.de, ...(c.producoes ?? [])])

function percurso(g: Game) {
  chegar(g, NPC('daiki').at)
  expect(g.state.node).toBe('daiki_aji')
  dizer(g, 'うどん')
  expect(g.state.node).toBe('daiki_aji')
  expect(falas(g)).toMatch(/ほうがいいです/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('aji:daiki')
  expect(fio(g)?.atual?.objetivo).toMatch(/Kenji/)

  chegar(g, NPC('kenji').at)
  expect(g.state.node).toBe('kenji_aji')
  dizer(g, '魚')
  expect(g.state.node).toBe('kenji_aji')
  expect(falas(g)).toMatch(/卵を使っていますか/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('aji:kenji')
  expect(fio(g)?.atual?.objetivo).toMatch(/Yūki/)

  chegar(g, NPC('yuki').at)
  expect(g.state.node).toBe('yuki_aji')
  dizer(g, '飲みます')
  expect(g.state.node).toBe('yuki_aji')
  expect(falas(g)).toMatch(/甘くておいしいです/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('aji:yuki')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão aji: estrutura, pureza e norte do currículo', () => {
  it('não tem PREENCHER sobrando e passa na pureza de conteúdo (T-06)', () => {
    const src = readFileSync(new URL('../content/kyoto-aji.ts', import.meta.url), 'utf8')
    expect(src).not.toContain('PREENCHER')
    expect(validateContentPurity('kyoto-aji.ts', src)).toEqual([])
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade, com errada no índice 0, curiosidade, effect fechar e rewardOnce', () => {
    const ids = Object.keys(AJI.A1).sort()
    expect(ids).toEqual(['daiki_aji', 'kenji_aji', 'yuki_aji'])
    expect(FIO_AJI.id).toBe('aji')
    for (const n of LEVELS) {
      expect(Object.keys(AJI[n]).sort()).toEqual(ids)
      for (const id of ids) {
        const d = AJI[n][id]
        expect(kyoto.dialog[n][id], `${n} ${id}`).toBe(d)
        expect(d.curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
        expect(d.choices[0].ok, `${n} ${id} idx0`).toBe(false)
        expect(d.choices.some(c => c.ok && c.info), `${n} ${id} info`).toBe(true)
        const ok = d.choices.find(c => c.ok && !c.info)!
        expect(ok.effect, `${n} ${id}`).toBe('fechar')
        expect(ok.rewardOnce, `${n} ${id}`).toMatch(/^aji:.*:xp$/)
        expect((ok.reply ?? []).filter(l => !l.if).length, `${n} ${id} reply`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('capítulos ligam Daiki → Kenji → Yūki depois dos fios anteriores e moradores livres seguem sem capítulos', () => {
    expect(NPC('daiki').capitulos).toContainEqual({ node: 'daiki_aji', if: 'daiki:l06', done: 'aji:daiki' })
    expect(NPC('kenji').capitulos).toContainEqual({ node: 'kenji_aji', if: 'aji:daiki', done: 'aji:kenji' })
    expect(NPC('yuki').capitulos).toContainEqual({ node: 'yuki_aji', if: 'aji:kenji', done: 'aji:yuki' })
    const idx = (npc: string, node: string) => NPC(npc).capitulos!.findIndex(c => c.node === node)
    expect(idx('daiki', 'daiki_matsuri')).toBeLessThan(idx('daiki', 'daiki_aji'))
    expect(idx('kenji', 'kenji_matsuri')).toBeLessThan(idx('kenji', 'kenji_aji'))
    expect(idx('yuki', 'yuki_kara')).toBeLessThan(idx('yuki', 'yuki_aji'))
    for (const id of LIVRES) expect(NPC(id).capitulos ?? [], id).toEqual([])
  })

  it('norte do currículo: conferirNorte limpo; can/gram/esc ditos pelo jogador e lex no texto nos 3 níveis', () => {
    const ja = CURRICULOS.ja
    expect(conferirNorte(kyoto, ja)).toEqual([])
    const formas = (id: string) => (ja.itens.find(i => i.id === id)?.formas ?? []).flatMap(f => f.split(/[〜~…]+/u)).filter(f => normalizar(f)).map(f => /\p{Script=Latin}/u.test(f) ? normalizarPalavras(f) : normalizar(f))
    for (const [id] of NOS) for (const n of LEVELS) {
      const d = AJI[n][id]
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

  it('todo Line.if de aji é flag própria de omiyage (eco cruzado sem mexer nos 4 fios anteriores)', () => {
    const validas = new Set(kyoto.fios!.flatMap(f => f.etapas.map(e => String(e.feito))))
    for (const n of LEVELS) for (const [id] of NOS) for (const l of falasDe(AJI[n][id])) {
      for (const c of ([] as unknown[]).concat(l.if ?? [])) {
        expect(validas.has(String(c)), `${n} ${id} ${String(c)}`).toBe(true)
        expect(String(c), `${n} ${id}`).toMatch(/^omiyage:/)
      }
    }
  })
})

describe('aji: romaji Hepburn do A1, ausência de « em A2/B1 e progressão real', () => {
  const pares = (n: Level) => Object.values(AJI[n]).flatMap(d => [
    ...falasDe(d).map(l => [l.de, l.pt] as const),
    ...d.choices.map(c => [c.de, c.pt] as const),
  ])
  const ESPERADO: [RegExp, RegExp][] = [
    [/今日/u, /Kyō/i], [/ほう/u, /hō/i], [/原材料/u, /Genzairyō/i], [/ユウキ/u, /Yūki/],
    [/そうた/u, /Sōta/], [/さとう/u, /Satō/], [/どうぞ/u, /dōzo/i], [/おいしそう/u, /oishisō/i],
    [/辛そう/u, /karasō/i], [/ましょう/u, /mashō/],
  ]

  it('A1: toda glosa abre com «romaji» Hepburn sem ou/uu/oo e com a mesma pontuação final; A2/B1 sem «', () => {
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
    for (const n of ['A2', 'B1'] as Level[]) for (const [de, pt] of pares(n)) expect(pt, `${n} ${de}`).not.toMatch(/[«»]/)
  })

  it('A1, A2 e B1 têm progressão real em lines, escolha certa e curiosidade', () => {
    for (const [id] of NOS) {
      for (const pick of [(c: Choice) => c.ok && !c.info, (c: Choice) => Boolean(c.info)]) {
        const t = LEVELS.map(n => AJI[n][id].choices.find(pick)!.de)
        expect(new Set(t).size, `${id}: ${t.join(' / ')}`).toBe(3)
      }
      const a1 = AJI.A1[id].lines.map(l => l.de).join('|')
      const a2 = AJI.A2[id].lines.map(l => l.de).join('|')
      const b1 = AJI.B1[id].lines.map(l => l.de).join('|')
      expect(a1, id).not.toBe(a2)
      expect(a2, id).not.toBe(b1)
    }
  })
})

describe.each(LEVELS)('fio aji jogado (%s)', level => {
  const ERRADAS: Record<string, string[]> = {
    daiki_aji: ['うどんにします', 'うどんをひとつください'],
    kenji_aji: ['これは魚ですか', 'これはさかなですか'],
    yuki_aji: ['だんごを飲みます', 'だんごをのみます'],
  }

  it('percurso completo: Daiki → Kenji → Yūki, caderno evolui, resolveNpcNode prioriza e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Daiki/)
    expect(proximoObjetivo([FIO_AJI], c => has(g.state, c))).toMatch(/Os sabores da rua/)
    expect(resolveNpcNode(g.state, kyoto, 'daiki')).toBe('daiki_aji')
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
    expect(proximoObjetivo([FIO_AJI], c => has(g.state, c))).toBeNull()
  })

  it('produção própria em kana puro via sayFree (antes e depois da errada) e errada digitada não passa', () => {
    for (const [id, npc, abre] of NOS) {
      const c = AJI[level][id].choices.find(x => x.ok && !x.info)!
      expect(c.producoes?.some(p => KANA_PURO.test(p)), `${level} ${id}: sem kana puro`).toBe(true)
      for (const errarAntes of [false, true]) {
        let proprias = 0, kana = 0
        for (const p of c.producoes ?? []) {
          const g = jogo(level, abre)
          chegar(g, NPC(npc).at)
          expect(g.state.node, `${level} ${id}`).toBe(id)
          if (errarAntes) { choose(g, visibleChoices(g).find(x => !x.ok)!); passos(g); expect(g.state.node).toBe(id) }
          expect(sayFree(g, p), `${level} ${id} "${p}"`).toBe(c)
          if (g.state.evidence.at(-1)!.producaoPropria) { proprias++; if (KANA_PURO.test(p)) kana++ }
        }
        expect(proprias, `${level} ${id} errarAntes=${errarAntes}`).toBeGreaterThan(0)
        expect(kana, `${level} ${id} errarAntes=${errarAntes}`).toBeGreaterThan(0)
      }
      for (const errada of ERRADAS[id]) {
        const g = jogo(level, abre)
        chegar(g, NPC(npc).at)
        expect(sayFree(g, errada) === c, `${level} ${id} "${errada}"`).toBe(false)
        expect(g.state.flags.some(f => c.set?.includes(f)), `${level} ${id} "${errada}"`).toBe(false)
      }
    }
  })

  it('não disputa o começo: com flags vazias o objetivo é o Haruto e nenhum capítulo de aji abre', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('haruto').at)
    for (const id of ['daiki', 'kenji', 'yuki']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/aji/)
  })

  it('convive com os outros fios em ordem livre e mostra ecos cruzados com omiyage', () => {
    const ALL = ['sakura:l02', 'sora:l12', 'ren:kanna', 'shiki:aoi', ...BASE, ...OMIYAGE_BASE]
    const g = jogo(level, ALL)
    // omiyage 1 → aji 1 (eco omiyage:sato no Daiki) → omiyage 2 → aji 2 (eco omiyage:sota no Kenji) → omiyage 3 → aji 3 (eco omiyage:aoi no Yūki)
    chegar(g, NPC('sato').at); expect(g.state.node).toBe('sato_omiyage'); certa(g)
    chegar(g, NPC('daiki').at); expect(g.state.node).toBe('daiki_aji'); expect(falas(g)).toMatch(/さとう/); certa(g)
    chegar(g, NPC('sota').at); expect(g.state.node).toBe('sota_omiyage'); certa(g)
    chegar(g, NPC('kenji').at); expect(g.state.node).toBe('kenji_aji'); expect(falas(g)).toMatch(/そうた/); certa(g)
    chegar(g, NPC('aoi').at); expect(g.state.node).toBe('aoi_omiyage'); certa(g)
    chegar(g, NPC('yuki').at); expect(g.state.node).toBe('yuki_aji'); expect(falas(g)).toMatch(/あおい/); certa(g)
    const cad = lerCaderno(kyoto.fios!, c => has(g.state, c))
    expect(cad.map(f => f.id)).toEqual(expect.arrayContaining(['kara', 'matsuri', 'michi', 'shiki', 'aji', 'omiyage']))
    expect(cad.find(f => f.id === 'aji')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'omiyage')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'kara')?.fechado).toBe(false)
    expect(cad.find(f => f.id === 'matsuri')?.fechado).toBe(false)
  })

  it('persistência no meio e no fim: captureMemory + resetCityVisit preserva progresso sem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('daiki').at); expect(g1.state.node).toBe('daiki_aji'); certa(g1)
    chegar(g1, NPC('kenji').at); expect(g1.state.node).toBe('kenji_aji'); certa(g1)
    const xpMeio = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['daiki:l06', 'kenji:konbini', 'yuki:l04', 'aji:daiki', 'aji:kenji']))
    expect(g2.state.hero.xp).toBe(xpMeio)
    expect(capituloAtual(g2.state, NPC('daiki'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('kenji'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('yuki'))?.node).toBe('yuki_aji')
    chegar(g2, NPC('yuki').at); expect(g2.state.node).toBe('yuki_aji'); certa(g2)
    const xpFim = g2.state.hero.xp
    captureMemory(mem, g2, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 40_000), 'kyoto')
    const g3 = jogo(level, [], mem)
    expect(g3.state.hero.xp).toBe(xpFim)
    expect(fio(g3)?.fechado).toBe(true)
    expect(capituloAtual(g3.state, NPC('yuki'))).toBeNull()
    // rewardOnce: mesmo removendo a flag de conclusão da etapa, repetir não duplica XP
    g3.state.flags = g3.state.flags.filter(f => f !== 'aji:yuki')
    chegar(g3, NPC('yuki').at); expect(g3.state.node).toBe('yuki_aji'); certa(g3)
    expect(g3.state.hero.xp).toBe(xpFim)
  })

  it('preserva a rota do robô (runBot) sem abrir nem gravar nada de aji', () => {
    const hero = newHero('kyoto'); hero.level = 2
    const s = runBot(newGame(kyoto, kyotoMapa, level, { hero }, rpg), step)
    expect(s.phase, level).toBe('fim')
    expect(s.flags.some(f => f.startsWith('aji:'))).toBe(false)
  })
})

describe('Kyoto: 6 fios no caderno e memória completa (#831)', () => {
  it('medir reporta missoes >= 6 sem regredir nenhum outro eixo', () => {
    expect(kyoto.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['kara', 'matsuri', 'michi', 'shiki', 'aji', 'omiyage']))
    const m = medir(kyotoMapa, kyoto, Object.keys(FICHAS.kyoto ?? {}).length)
    expect(m.missoes).toBeGreaterThanOrEqual(6)
    expect(m.npcs).toBe(18)
    expect(m.conversa).toBe(18)
    expect(m.ruas).toBe(3)
    expect(m.area).toBe(15125)
    expect(m.ambiente).toBe(3)
    expect(m.interiores).toBe(1)
  })

  it('memória da cidade preserva flags, gatilhos e dones de aji', () => {
    expect(kyoto.memoria).toEqual(expect.arrayContaining(['aji:', 'daiki:', 'kenji:', 'yuki:']))
  })
})
