// Issue #831: fio `omiyage` (A lembrança de Kyoto) em Kyoto · rua do templo.
// Aceites: percurso completo nos 3 níveis (Sato-san → Sota → Aoi), prioridade dos capítulos anteriores preservada,
// caderno (lerCaderno/proximoObjetivo/objectivePos), erro que reformula, curiosidade, produção própria em kana
// puro via sayFree (antes e depois da errada; errada digitada não passa), convivência dos 6 fios em ordem livre
// + ecos cruzados com `aji`, persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem
// duplicar XP), romaji Hepburn com mácron no A1 (sem « em A2/B1), norte do currículo A2 (Lições 17–18) dito pelo
// jogador em todos os níveis, resolveNpcNode, pureza de conteúdo, runBot intacto e metas missoes >= 6.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../content/conversa/index.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { FIO_OMIYAGE, OMIYAGE } from '../content/kyoto-omiyage.ts'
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
const BASE = ['sato:loja', 'kyoto:l13-praticada', 'aoi:l11', 'shiki:aoi']
const AJI_BASE = ['daiki:l06', 'kenji:konbini', 'yuki:l04']
const LIVRES = ['haruto', 'tanaka', 'mei', 'fumiko', 'kazuo', 'kosei']
const KANA_PURO = /^[\p{Script=Hiragana}\p{Script=Katakana}ー、。！？\s]+$/u
const NOS: [no: string, npc: string, abre: string[]][] = [
  ['sato_omiyage', 'sato', ['sato:loja']],
  ['sota_omiyage', 'sota', ['kyoto:l13-praticada', 'omiyage:sato']],
  ['aoi_omiyage', 'aoi', ['aoi:l11', 'shiki:aoi', 'omiyage:sota']],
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
const fio = (g: Game) => lerCaderno(kyoto.fios!, c => has(g.state, c)).find(f => f.id === 'omiyage')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }
const falasDe = (d: DialogNode): Line[] => [...d.lines, ...d.choices.flatMap(c => c.reply ?? [])]
const doJogador = (d: DialogNode) => d.choices.flatMap(c => [c.de, ...(c.producoes ?? [])])

function percurso(g: Game) {
  chegar(g, NPC('sato').at)
  expect(g.state.node).toBe('sato_omiyage')
  dizer(g, 'ゲーム')
  expect(g.state.node).toBe('sato_omiyage')
  expect(falas(g)).toMatch(/と思います/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('omiyage:sato')
  expect(fio(g)?.atual?.objetivo).toMatch(/Sota/)

  chegar(g, NPC('sota').at)
  expect(g.state.node).toBe('sota_omiyage')
  dizer(g, '嵐山')
  expect(g.state.node).toBe('sota_omiyage')
  expect(falas(g)).toMatch(/これ、お土産です/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('omiyage:sota')
  expect(fio(g)?.atual?.objetivo).toMatch(/Aoi/)

  chegar(g, NPC('aoi').at)
  expect(g.state.node).toBe('aoi_omiyage')
  dizer(g, 'さようなら')
  expect(g.state.node).toBe('aoi_omiyage')
  expect(falas(g)).toMatch(/おめでとうございます/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('omiyage:aoi')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão omiyage: estrutura, pureza e norte do currículo', () => {
  it('não tem PREENCHER sobrando e passa na pureza de conteúdo (T-06)', () => {
    const src = readFileSync(new URL('../content/kyoto-omiyage.ts', import.meta.url), 'utf8')
    expect(src).not.toContain('PREENCHER')
    expect(validateContentPurity('kyoto-omiyage.ts', src)).toEqual([])
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade, com errada no índice 0, curiosidade, effect fechar e rewardOnce', () => {
    const ids = Object.keys(OMIYAGE.A1).sort()
    expect(ids).toEqual(['aoi_omiyage', 'sato_omiyage', 'sota_omiyage'])
    expect(FIO_OMIYAGE.id).toBe('omiyage')
    for (const n of LEVELS) {
      expect(Object.keys(OMIYAGE[n]).sort()).toEqual(ids)
      for (const id of ids) {
        const d = OMIYAGE[n][id]
        expect(kyoto.dialog[n][id], `${n} ${id}`).toBe(d)
        expect(d.curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
        expect(d.choices[0].ok, `${n} ${id} idx0`).toBe(false)
        expect(d.choices.some(c => c.ok && c.info), `${n} ${id} info`).toBe(true)
        const ok = d.choices.find(c => c.ok && !c.info)!
        expect(ok.effect, `${n} ${id}`).toBe('fechar')
        expect(ok.rewardOnce, `${n} ${id}`).toMatch(/^omiyage:.*:xp$/)
        expect((ok.reply ?? []).filter(l => !l.if).length, `${n} ${id} reply`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('capítulos ligam Sato → Sota → Aoi depois dos fios anteriores e moradores livres seguem sem capítulos', () => {
    expect(NPC('sato').capitulos).toContainEqual({ node: 'sato_omiyage', if: 'sato:loja', done: 'omiyage:sato' })
    expect(NPC('sota').capitulos).toContainEqual({ node: 'sota_omiyage', if: 'omiyage:sato', done: 'omiyage:sota' })
    expect(NPC('aoi').capitulos).toContainEqual({ node: 'aoi_omiyage', if: 'omiyage:sota', done: 'omiyage:aoi' })
    const idx = (npc: string, node: string) => NPC(npc).capitulos!.findIndex(c => c.node === node)
    expect(idx('sato', 'sato_michi')).toBeLessThan(idx('sato', 'sato_omiyage'))
    expect(idx('sota', 'sota_kara')).toBeLessThan(idx('sota', 'sota_omiyage'))
    expect(idx('aoi', 'aoi_shiki')).toBeLessThan(idx('aoi', 'aoi_omiyage'))
    for (const id of LIVRES) expect(NPC(id).capitulos ?? [], id).toEqual([])
  })

  it('norte do currículo: conferirNorte limpo; can/gram/esc ditos pelo jogador e lex no texto nos 3 níveis', () => {
    const ja = CURRICULOS.ja
    expect(conferirNorte(kyoto, ja)).toEqual([])
    const formas = (id: string) => (ja.itens.find(i => i.id === id)?.formas ?? []).flatMap(f => f.split(/[〜~…]+/u)).filter(f => normalizar(f)).map(f => /\p{Script=Latin}/u.test(f) ? normalizarPalavras(f) : normalizar(f))
    for (const [id] of NOS) for (const n of LEVELS) {
      const d = OMIYAGE[n][id]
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

  it('Line.if de omiyage usa somente ecos de aji ou a condição canônica do cartão', () => {
    const validas = new Set(kyoto.fios!.flatMap(f => f.etapas.map(e => String(e.feito))))
    for (const n of LEVELS) for (const [id] of NOS) for (const l of falasDe(OMIYAGE[n][id])) {
      for (const c of ([] as unknown[]).concat(l.if ?? [])) {
        if (id === 'sota_omiyage' && ['haruto:meishi', '!haruto:meishi'].includes(String(c))) continue
        expect(validas.has(String(c)), `${n} ${id} ${String(c)}`).toBe(true)
        expect(String(c), `${n} ${id}`).toMatch(/^aji:/)
      }
    }
  })
})

describe('omiyage: romaji Hepburn do A1, ausência de « em A2/B1 e progressão real', () => {
  const pares = (n: Level) => Object.values(OMIYAGE[n]).flatMap(d => [
    ...falasDe(d).map(l => [l.de, l.pt] as const),
    ...d.choices.map(c => [c.de, c.pt] as const),
  ])
  const ESPERADO: [RegExp, RegExp][] = [
    [/今日/u, /Kyō/i], [/京都/u, /Kyōto/], [/さとう/u, /Satō/], [/そうた/u, /Sōta/],
    [/誕生日/u, /tanjōbi/i], [/ありがとう/u, /arigatō/i], [/どうぞ/u, /dōzo/i],
    [/もう/u, /mō/i], [/さようなら/u, /Sayōnara/i], [/来週/u, /raishū/i],
    [/おめでとう/u, /omedetō/i], [/ユウキ/u, /Yūki/],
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
        const t = LEVELS.map(n => OMIYAGE[n][id].choices.find(pick)!.de)
        expect(new Set(t).size, `${id}: ${t.join(' / ')}`).toBe(3)
      }
      const a1 = OMIYAGE.A1[id].lines.map(l => l.de).join('|')
      const a2 = OMIYAGE.A2[id].lines.map(l => l.de).join('|')
      const b1 = OMIYAGE.B1[id].lines.map(l => l.de).join('|')
      expect(a1, id).not.toBe(a2)
      expect(a2, id).not.toBe(b1)
    }
  })
})

describe.each(LEVELS)('fio omiyage jogado (%s)', level => {
  const ERRADAS: Record<string, string[]> = {
    sato_omiyage: ['ゲームをあげます', 'げーむをあげます'],
    sota_omiyage: ['この電車は嵐山に行きますか', 'このでんしゃはあらしやまにいきますか'],
    aoi_omiyage: ['さようなら、また来週', 'さようならまたらいしゅう'],
  }

  it('percurso completo: Sato-san → Sota → Aoi, caderno evolui, resolveNpcNode prioriza e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Sato-san/)
    expect(proximoObjetivo([FIO_OMIYAGE], c => has(g.state, c))).toMatch(/A lembrança de Kyoto/)
    expect(resolveNpcNode(g.state, kyoto, 'sato')).toBe('sato_omiyage')
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
    expect(proximoObjetivo([FIO_OMIYAGE], c => has(g.state, c))).toBeNull()
  })

  it('produção própria em kana puro via sayFree (antes e depois da errada) e errada digitada não passa', () => {
    for (const [id, npc, abre] of NOS) {
      const c = OMIYAGE[level][id].choices.find(x => x.ok && !x.info)!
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

  it('não disputa o começo: com flags vazias o objetivo é o Haruto e nenhum capítulo de omiyage abre', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('haruto').at)
    for (const id of ['sato', 'sota', 'aoi']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/omiyage/)
  })

  it('convive com aji em ordem livre e mostra ecos cruzados de aji', () => {
    const g = jogo(level, [...BASE, ...AJI_BASE])
    // aji inteiro primeiro, depois omiyage inteiro (todos os 3 ecos de aji aparecem em omiyage)
    chegar(g, NPC('daiki').at); expect(g.state.node).toBe('daiki_aji'); certa(g)
    chegar(g, NPC('kenji').at); expect(g.state.node).toBe('kenji_aji'); certa(g)
    chegar(g, NPC('yuki').at); expect(g.state.node).toBe('yuki_aji'); certa(g)
    chegar(g, NPC('sato').at); expect(g.state.node).toBe('sato_omiyage'); expect(falas(g)).toMatch(/だいき/); certa(g)
    chegar(g, NPC('sota').at); expect(g.state.node).toBe('sota_omiyage'); expect(falas(g)).toMatch(/けんじ/); certa(g)
    chegar(g, NPC('aoi').at); expect(g.state.node).toBe('aoi_omiyage'); expect(falas(g)).toMatch(/ユウキ/); certa(g)
    const cad = lerCaderno(kyoto.fios!, c => has(g.state, c))
    expect(cad.find(f => f.id === 'aji')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'omiyage')?.fechado).toBe(true)
  })

  it('persistência no meio e no fim: captureMemory + resetCityVisit preserva progresso sem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('sato').at); expect(g1.state.node).toBe('sato_omiyage'); certa(g1)
    const xpMeio = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['sato:loja', 'kyoto:l13-praticada', 'aoi:l11', 'shiki:aoi', 'omiyage:sato']))
    expect(g2.state.hero.xp).toBe(xpMeio)
    expect(capituloAtual(g2.state, NPC('sato'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('sota'))?.node).toBe('sota_omiyage')
    chegar(g2, NPC('sota').at); expect(g2.state.node).toBe('sota_omiyage'); certa(g2)
    expect(capituloAtual(g2.state, NPC('aoi'))?.node).toBe('aoi_omiyage')
    chegar(g2, NPC('aoi').at); expect(g2.state.node).toBe('aoi_omiyage'); certa(g2)
    const xpFim = g2.state.hero.xp
    captureMemory(mem, g2, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 40_000), 'kyoto')
    const g3 = jogo(level, [], mem)
    expect(g3.state.hero.xp).toBe(xpFim)
    expect(fio(g3)?.fechado).toBe(true)
    expect(capituloAtual(g3.state, NPC('aoi'))).toBeNull()
    // rewardOnce: mesmo removendo a flag de conclusão da etapa, repetir não duplica XP
    g3.state.flags = g3.state.flags.filter(f => f !== 'omiyage:aoi')
    chegar(g3, NPC('aoi').at); expect(g3.state.node).toBe('aoi_omiyage'); certa(g3)
    expect(g3.state.hero.xp).toBe(xpFim)
  })

  it('preserva a rota do robô (runBot) sem abrir nem gravar nada de omiyage', () => {
    const hero = newHero('kyoto'); hero.level = 2
    const s = runBot(newGame(kyoto, kyotoMapa, level, { hero }, rpg), step)
    expect(s.phase, level).toBe('fim')
    expect(s.flags.some(f => f.startsWith('omiyage:'))).toBe(false)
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

  it('memória da cidade preserva flags, gatilhos e dones de omiyage', () => {
    expect(kyoto.memoria).toEqual(expect.arrayContaining(['omiyage:', 'sato:', 'aoi:', 'kyoto:']))
  })
})
