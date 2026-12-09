// Issue #763: fio `michi` (O caminho da ferramenta) em Kyoto · rua do templo.
// Aceites: percurso completo nos 3 níveis (Ren → Sato-san → Naoko), capítulo `antes: true` na Naoko (sem done),
// caderno (lerCaderno/proximoObjetivo/objectivePos), erro que reformula, curiosidade, produção própria em kana
// puro via sayFree (antes e depois da errada; errada digitada não passa), convivência dos 4 fios em ordem livre
// + ecos cruzados com `shiki`, persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem
// duplicar XP), romaji Hepburn com mácron no A1 (sem « em A2/B1), norte do currículo A2 dito pelo jogador em
// todos os níveis, resolveNpcNode, pureza de conteúdo, runBot intacto e metas missoes = 4.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../content/conversa/index.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { FIO_MICHI, MICHI } from '../content/kyoto-michi.ts'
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
const BASE = ['ren:kanna', 'sato:loja']
const SHIKI_BASE = ['aoi:l11', 'yamada:c1', 'mika:c1']
const LIVRES = ['haruto', 'tanaka', 'mei', 'fumiko', 'kazuo', 'kosei']
const KANA_PURO = /^[\p{Script=Hiragana}\p{Script=Katakana}ー、。！？\s]+$/u
const NOS: [no: string, npc: string, abre: string[]][] = [
  ['ren_michi', 'ren', ['ren:kanna']],
  ['sato_michi', 'sato', ['sato:loja', 'michi:ren']],
  ['naoko_michi', 'naoko', ['michi:sato']],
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
const fio = (g: Game) => lerCaderno(kyoto.fios!, c => has(g.state, c)).find(f => f.id === 'michi')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }
const falasDe = (d: DialogNode): Line[] => [...d.lines, ...d.choices.flatMap(c => c.reply ?? [])]
const doJogador = (d: DialogNode) => d.choices.flatMap(c => [c.de, ...(c.producoes ?? [])])

function percurso(g: Game) {
  chegar(g, NPC('ren').at)
  expect(g.state.node).toBe('ren_michi')
  dizer(g, 'くぎ')
  expect(g.state.node).toBe('ren_michi')
  expect(falas(g)).toMatch(/もらえませんか/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('michi:ren')
  expect(fio(g)?.atual?.objetivo).toMatch(/Sato-san/)

  chegar(g, NPC('sato').at)
  expect(g.state.node).toBe('sato_michi')
  dizer(g, '2階')
  expect(g.state.node).toBe('sato_michi')
  expect(falas(g)).toMatch(/かばん/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('michi:sato')
  expect(fio(g)?.atual?.objetivo).toMatch(/Naoko/)

  chegar(g, NPC('naoko').at)
  expect(g.state.node).toBe('naoko_michi')
  dizer(g, 'さようなら')
  expect(g.state.node).toBe('naoko_michi')
  expect(falas(g)).toMatch(/行きたいんですが/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('michi:naoko')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão michi: estrutura, pureza e norte do currículo', () => {
  it('não tem PREENCHER sobrando e passa na pureza de conteúdo (T-06)', () => {
    const src = readFileSync(new URL('../content/kyoto-michi.ts', import.meta.url), 'utf8')
    expect(src).not.toContain('PREENCHER')
    expect(validateContentPurity('kyoto-michi.ts', src)).toEqual([])
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade, com errada no índice 0, curiosidade, effect fechar e rewardOnce', () => {
    const ids = Object.keys(MICHI.A1).sort()
    expect(ids).toEqual(['naoko_michi', 'ren_michi', 'sato_michi'])
    expect(FIO_MICHI.id).toBe('michi')
    for (const n of LEVELS) {
      expect(Object.keys(MICHI[n]).sort()).toEqual(ids)
      for (const id of ids) {
        const d = MICHI[n][id]
        expect(kyoto.dialog[n][id], `${n} ${id}`).toBe(d)
        expect(d.curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
        expect(d.choices[0].ok, `${n} ${id} idx0`).toBe(false)
        expect(d.choices.some(c => c.ok && c.info), `${n} ${id} info`).toBe(true)
        const ok = d.choices.find(c => c.ok && !c.info)!
        expect(ok.effect, `${n} ${id}`).toBe('fechar')
        expect(ok.rewardOnce, `${n} ${id}`).toMatch(/^michi:.*:xp$/)
        expect((ok.reply ?? []).filter(l => !l.if).length, `${n} ${id} reply`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('capítulos ligam Ren → Sato → Naoko (com antes: true na Naoko) e moradores livres seguem sem capítulos', () => {
    expect(NPC('ren').capitulos).toContainEqual({ node: 'ren_michi', if: 'ren:kanna', done: 'michi:ren' })
    expect(NPC('sato').capitulos).toContainEqual({ node: 'sato_michi', if: 'michi:ren', done: 'michi:sato' })
    expect(NPC('naoko').capitulos).toContainEqual({ node: 'naoko_michi', if: 'michi:sato', done: 'michi:naoko', antes: true })
    for (const id of LIVRES) expect(NPC(id).capitulos ?? [], id).toEqual([])
  })

  it('norte do currículo: conferirNorte limpo; can/gram/esc ditos pelo jogador e lex no texto nos 3 níveis', () => {
    const ja = CURRICULOS.ja
    expect(conferirNorte(kyoto, ja)).toEqual([])
    const formas = (id: string) => (ja.itens.find(i => i.id === id)?.formas ?? []).flatMap(f => f.split(/[〜~…]+/u)).filter(f => normalizar(f)).map(f => /\p{Script=Latin}/u.test(f) ? normalizarPalavras(f) : normalizar(f))
    for (const [id] of NOS) for (const n of LEVELS) {
      const d = MICHI[n][id]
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

  it('todo Line.if de michi é flag própria de shiki (eco cruzado sem mexer em kara/matsuri)', () => {
    const validas = new Set(kyoto.fios!.flatMap(f => f.etapas.map(e => String(e.feito))))
    for (const n of LEVELS) for (const [id] of NOS) for (const l of falasDe(MICHI[n][id])) {
      for (const c of ([] as unknown[]).concat(l.if ?? [])) {
        expect(validas.has(String(c)), `${n} ${id} ${String(c)}`).toBe(true)
        expect(String(c), `${n} ${id}`).toMatch(/^shiki:/)
      }
    }
  })
})

describe('michi: romaji Hepburn do A1, ausência de « em A2/B1 e progressão real', () => {
  const pares = (n: Level) => Object.values(MICHI[n]).flatMap(d => [
    ...falasDe(d).map(l => [l.de, l.pt] as const),
    ...d.choices.map(c => [c.de, c.pt] as const),
  ])
  const ESPERADO: [RegExp, RegExp][] = [
    [/ありがとう/u, /arigatō/i], [/準備中/u, /junbichū/i], [/定休日/u, /teikyūbi/i], [/さとう/u, /Satō/],
    [/どう/u, /dō/i], [/もう/u, /mō/i], [/さようなら/u, /Sayōnara/i], [/ATM/u, /Ētīemu/],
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
        const t = LEVELS.map(n => MICHI[n][id].choices.find(pick)!.de)
        expect(new Set(t).size, `${id}: ${t.join(' / ')}`).toBe(3)
      }
      const a1 = MICHI.A1[id].lines.map(l => l.de).join('|')
      const a2 = MICHI.A2[id].lines.map(l => l.de).join('|')
      const b1 = MICHI.B1[id].lines.map(l => l.de).join('|')
      expect(a1, id).not.toBe(a2)
      expect(a2, id).not.toBe(b1)
    }
  })
})

describe.each(LEVELS)('fio michi jogado (%s)', level => {
  const ERRADAS: Record<string, string[]> = {
    ren_michi: ['くぎをください', 'くぎを、ひとつください'],
    sato_michi: ['バス停は2階です', 'バスていはにかいです'],
    naoko_michi: ['さようなら', 'またあした'],
  }

  it('percurso completo: Ren → Sato-san → Naoko, caderno evolui, resolveNpcNode prioriza e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Ren/)
    expect(proximoObjetivo(kyoto.fios!.filter(f => f.id === 'michi'), c => has(g.state, c))).toMatch(/O caminho da ferramenta/)
    expect(resolveNpcNode(g.state, kyoto, 'ren')).toBe('ren_michi')
    // Naoko (sem done) abre a lição 14 antes de michi:sato
    expect(resolveNpcNode(g.state, kyoto, 'naoko')).toBe('kyoto_l14_banheiro')
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
    // Após michi:naoko, a Naoko volta ao nó da lição 14 sem quebrar o bairro
    expect(resolveNpcNode(g.state, kyoto, 'naoko')).toBe('kyoto_l14_banheiro')
  })

  it('produção própria em kana puro via sayFree (antes e depois da errada) e errada digitada não passa', () => {
    for (const [id, npc, abre] of NOS) {
      const c = MICHI[level][id].choices.find(x => x.ok && !x.info)!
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

  it('não disputa o começo: com flags vazias o objetivo é o Haruto e nenhum capítulo de michi abre', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('haruto').at)
    for (const id of ['ren', 'sato', 'naoko']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/michi/)
  })

  it('convive com kara, matsuri e shiki em ordem livre e mostra ecos cruzados com shiki', () => {
    const ALL = ['sakura:l02', 'yuki:l04', 'kyoto:l13-praticada', 'sora:l12', 'daiki:l06', 'kenji:konbini', ...BASE, ...SHIKI_BASE]
    const g = jogo(level, ALL)
    // shiki 1 → michi 1 → shiki 2 → michi 2 (eco shiki:aoi no Sato) → shiki 3 → michi 3 (eco shiki:mika na Naoko)
    chegar(g, NPC('aoi').at); expect(g.state.node).toBe('aoi_shiki'); certa(g)
    chegar(g, NPC('ren').at); expect(g.state.node).toBe('ren_michi'); certa(g)
    chegar(g, NPC('yamada').at); expect(g.state.node).toBe('yamada_shiki'); expect(falas(g)).toMatch(/れん/); certa(g)
    chegar(g, NPC('sato').at); expect(g.state.node).toBe('sato_michi'); expect(falas(g)).toMatch(/あおい/); certa(g)
    chegar(g, NPC('mika').at); expect(g.state.node).toBe('mika_shiki'); certa(g)
    chegar(g, NPC('naoko').at); expect(g.state.node).toBe('naoko_michi'); expect(falas(g)).toMatch(/みか/); certa(g)
    const cad = lerCaderno(kyoto.fios!, c => has(g.state, c))
    expect(cad.map(f => f.id)).toEqual(expect.arrayContaining(['kara', 'matsuri', 'michi', 'shiki']))
    expect(cad.find(f => f.id === 'michi')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'shiki')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'kara')?.fechado).toBe(false)
    expect(cad.find(f => f.id === 'matsuri')?.fechado).toBe(false)
    // eco do Yamada no Ren (se shiki:yamada veio antes de ren_michi)
    const e = jogo(level, ['ren:kanna', 'shiki:yamada'])
    chegar(e, NPC('ren').at)
    expect(falas(e)).toMatch(/やまだ/)
  })

  it('persistência no meio e no fim: captureMemory + resetCityVisit preserva progresso sem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('ren').at); expect(g1.state.node).toBe('ren_michi'); certa(g1)
    chegar(g1, NPC('sato').at); expect(g1.state.node).toBe('sato_michi'); certa(g1)
    const xpMeio = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['ren:kanna', 'sato:loja', 'michi:ren', 'michi:sato']))
    expect(g2.state.hero.xp).toBe(xpMeio)
    expect(capituloAtual(g2.state, NPC('ren'))?.node).not.toBe('ren_michi')
    expect(capituloAtual(g2.state, NPC('sato'))?.node).not.toBe('sato_michi')
    expect(capituloAtual(g2.state, NPC('naoko'))?.node).toBe('naoko_michi')
    chegar(g2, NPC('naoko').at); expect(g2.state.node).toBe('naoko_michi'); certa(g2)
    const xpFim = g2.state.hero.xp
    captureMemory(mem, g2, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 40_000), 'kyoto')
    const g3 = jogo(level, [], mem)
    expect(g3.state.hero.xp).toBe(xpFim)
    expect(fio(g3)?.fechado).toBe(true)
    expect(capituloAtual(g3.state, NPC('naoko'))?.node).toBe('kyoto_l14_banheiro')
    // rewardOnce: mesmo removendo a flag de conclusão da etapa, repetir não duplica XP
    g3.state.flags = g3.state.flags.filter(f => f !== 'michi:naoko')
    chegar(g3, NPC('naoko').at); expect(g3.state.node).toBe('naoko_michi'); certa(g3)
    expect(g3.state.hero.xp).toBe(xpFim)
  })

  it('preserva a rota do robô (runBot) sem abrir nem gravar nada de michi', () => {
    const hero = newHero('kyoto'); hero.level = 2
    const s = runBot(newGame(kyoto, kyotoMapa, level, { hero }, rpg), step)
    expect(s.phase, level).toBe('fim')
    expect(s.flags.some(f => f.startsWith('michi:'))).toBe(false)
  })
})

describe('Kyoto: fios no caderno e memória completa (#763)', () => {
  it('medir reporta missoes >= 4 sem regredir nenhum outro eixo', () => {
    expect(kyoto.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['kara', 'matsuri', 'michi', 'shiki']))
    const m = medir(kyotoMapa, kyoto, Object.keys(FICHAS.kyoto ?? {}).length)
    expect(m.missoes).toBeGreaterThanOrEqual(4)
    expect(m.npcs).toBe(18)
    expect(m.conversa).toBe(18)
    expect(m.ruas).toBe(3)
    expect(m.area).toBe(15125)
    expect(m.ambiente).toBe(3)
    expect(m.interiores).toBe(1)
  })

  it('memória da cidade preserva flags, gatilhos e dones de michi', () => {
    expect(kyoto.memoria).toEqual(expect.arrayContaining(['michi:', 'ren:', 'sato:']))
  })
})
