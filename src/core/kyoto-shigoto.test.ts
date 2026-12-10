// Issue #888: fio `shigoto` (Imprevisto no trabalho) em Kyoto · rua do templo.
// Aceites: percurso completo nos 3 níveis (Ren → Sora → Yamada-san), prioridade dos capítulos anteriores preservada,
// caderno (lerCaderno/proximoObjetivo/objectivePos), erro que reformula, curiosidade, produção própria em kana
// puro via sayFree (antes e depois da errada; errada digitada não passa), convivência dos 8 fios em ordem livre
// + ecos cruzados com `genki`, persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem
// duplicar XP), romaji Hepburn com mácron no A1 (sem « em A2/B1), norte do currículo A2 (Lições 13–14) dito pelo
// jogador em todos os níveis, resolveNpcNode, pureza de conteúdo, runBot intacto e metas missoes === 8.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../content/conversa/index.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { FIO_SHIGOTO, SHIGOTO } from '../content/kyoto-shigoto.ts'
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
const BASE = ['ren:kanna', 'michi:ren', 'sora:l12', 'matsuri:sora', 'yamada:c1']
const GENKI_BASE = ['sakura:l02', 'kara:sakura', 'mika:c1']
const LIVRES = ['haruto', 'tanaka', 'mei', 'fumiko', 'kazuo', 'kosei']
const KANA_PURO = /^[\p{Script=Hiragana}\p{Script=Katakana}ー、。！？\s]+$/u
const NOS: [no: string, npc: string, abre: string[]][] = [
  ['ren_shigoto', 'ren', ['ren:kanna', 'michi:ren']],
  ['sora_shigoto', 'sora', ['sora:l12', 'matsuri:sora', 'shigoto:ren']],
  ['yamada_shigoto', 'yamada', ['yamada:c1', 'shigoto:sora']],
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
const fio = (g: Game) => lerCaderno(kyoto.fios!, c => has(g.state, c)).find(f => f.id === 'shigoto')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }
const falasDe = (d: DialogNode): Line[] => [...d.lines, ...d.choices.flatMap(c => c.reply ?? [])]
const doJogador = (d: DialogNode) => d.choices.flatMap(c => [c.de, ...(c.producoes ?? [])])

function percurso(g: Game) {
  chegar(g, NPC('ren').at)
  expect(g.state.node).toBe('ren_shigoto')
  dizer(g, 'くぎ')
  expect(g.state.node).toBe('ren_shigoto')
  expect(falas(g)).toMatch(/動かないんですが/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('shigoto:ren')
  expect(fio(g)?.atual?.objetivo).toMatch(/Sora/)

  chegar(g, NPC('sora').at)
  expect(g.state.node).toBe('sora_shigoto')
  dizer(g, '帰ります')
  expect(g.state.node).toBe('sora_shigoto')
  expect(falas(g)).toMatch(/てもいいですか/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('shigoto:sora')
  expect(fio(g)?.atual?.objetivo).toMatch(/Yamada-san/)

  chegar(g, NPC('yamada').at)
  expect(g.state.node).toBe('yamada_shigoto')
  dizer(g, '帰ります')
  expect(g.state.node).toBe('yamada_shigoto')
  expect(falas(g)).toMatch(/早く帰ってもいいでしょうか/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('shigoto:yamada')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão shigoto: estrutura, pureza e norte do currículo', () => {
  it('não tem PREENCHER sobrando e passa na pureza de conteúdo (T-06)', () => {
    const src = readFileSync(new URL('../content/kyoto-shigoto.ts', import.meta.url), 'utf8')
    expect(src).not.toContain('PREENCHER')
    expect(validateContentPurity('kyoto-shigoto.ts', src)).toEqual([])
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade, com errada no índice 0, curiosidade, effect fechar e rewardOnce', () => {
    const ids = Object.keys(SHIGOTO.A1).sort()
    expect(ids).toEqual(['ren_shigoto', 'sora_shigoto', 'yamada_shigoto'])
    expect(FIO_SHIGOTO.id).toBe('shigoto')
    for (const n of LEVELS) {
      expect(Object.keys(SHIGOTO[n]).sort()).toEqual(ids)
      for (const id of ids) {
        const d = SHIGOTO[n][id]
        expect(kyoto.dialog[n][id], `${n} ${id}`).toBe(d)
        expect(d.curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
        expect(d.choices[0].ok, `${n} ${id} idx0`).toBe(false)
        expect(d.choices.some(c => c.ok && c.info), `${n} ${id} info`).toBe(true)
        const ok = d.choices.find(c => c.ok && !c.info)!
        expect(ok.effect, `${n} ${id}`).toBe('fechar')
        expect(ok.rewardOnce, `${n} ${id}`).toMatch(/^shigoto:.*:xp$/)
        expect((ok.reply ?? []).filter(l => !l.if).length, `${n} ${id} reply`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('capítulos ligam Ren → Sora → Yamada-san depois dos fios anteriores e moradores livres seguem sem capítulos', () => {
    expect(NPC('ren').capitulos).toContainEqual({ node: 'ren_shigoto', if: 'ren:kanna', done: 'shigoto:ren' })
    expect(NPC('sora').capitulos).toContainEqual({ node: 'sora_shigoto', if: 'shigoto:ren', done: 'shigoto:sora' })
    expect(NPC('yamada').capitulos).toContainEqual({ node: 'yamada_shigoto', if: ['yamada:c1', 'shigoto:sora'], done: 'shigoto:yamada', antes: true })
    const idx = (npc: string, node: string) => NPC(npc).capitulos!.findIndex(c => c.node === node)
    expect(idx('ren', 'ren_michi')).toBeLessThan(idx('ren', 'ren_shigoto'))
    expect(idx('sora', 'sora_matsuri')).toBeLessThan(idx('sora', 'sora_shigoto'))
    expect(idx('yamada', 'yamada_shiki')).toBeLessThan(idx('yamada', 'yamada_shigoto'))
    for (const id of LIVRES) expect(NPC(id).capitulos ?? [], id).toEqual([])
  })

  it('norte do currículo: conferirNorte limpo; can/gram/esc de A2 L13–L14 ditos pelo jogador e lex no texto nos 3 níveis', () => {
    const ja = CURRICULOS.ja
    expect(conferirNorte(kyoto, ja)).toEqual([])
    const esperados = [
      'ja.can.avisar-problema-no-trabalho', 'ja.can.perguntar-como-usar-maquina', 'ja.gram.n-desu-ga',
      'ja.gram.sou-previsao', 'ja.gram.to-condicional', 'ja.esc.kanji-a2-l13',
      'ja.can.pedir-licenca-rapida', 'ja.can.pedir-para-sair-mais-cedo', 'ja.gram.te-mo-ii',
      'ja.gram.nakereba-naranai', 'ja.gram.sorede', 'ja.esc.kanji-a2-l14',
    ]
    const declarados = new Set(NOS.flatMap(([id]) => SHIGOTO.A1[id].curriculo ?? []))
    for (const id of esperados) expect(declarados.has(id), `faltou ${id}`).toBe(true)

    const formas = (id: string) => (ja.itens.find(i => i.id === id)?.formas ?? []).flatMap(f => f.split(/[〜~…]+/u)).filter(f => normalizar(f)).map(f => /\p{Script=Latin}/u.test(f) ? normalizarPalavras(f) : normalizar(f))
    for (const [id] of NOS) for (const n of LEVELS) {
      const d = SHIGOTO[n][id]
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

  it('todo Line.if de shigoto é flag própria de genki (eco cruzado sem mexer nos 6 fios anteriores)', () => {
    const validas = new Set(kyoto.fios!.flatMap(f => f.etapas.map(e => String(e.feito))))
    for (const n of LEVELS) for (const [id] of NOS) for (const l of falasDe(SHIGOTO[n][id])) {
      for (const c of ([] as unknown[]).concat(l.if ?? [])) {
        expect(validas.has(String(c)), `${n} ${id} ${String(c)}`).toBe(true)
        expect(String(c), `${n} ${id}`).toMatch(/^genki:/)
      }
    }
  })
})

describe('shigoto: romaji Hepburn do A1, ausência de « em A2/B1 e progressão real', () => {
  const pares = (n: Level) => Object.values(SHIGOTO[n]).flatMap(d => [
    ...falasDe(d).map(l => [l.de, l.pt] as const),
    ...d.choices.map(c => [c.de, c.pt] as const),
  ])
  const ESPERADO: [RegExp, RegExp][] = [
    [/今日/u, /Kyō/i], [/どう/u, /dō/i], [/どうぞ/u, /dōzo/i], [/ありがとう/u, /arigatō/i],
    [/もう/u, /mō/i], [/用事/u, /yōji/i], [/でしょうか/u, /deshō ka/i], [/そうです/u, /sō desu/i],
    [/大丈夫/u, /daijōbu/i],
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
        const t = LEVELS.map(n => SHIGOTO[n][id].choices.find(pick)!.de)
        expect(new Set(t).size, `${id}: ${t.join(' / ')}`).toBe(3)
      }
      const a1 = SHIGOTO.A1[id].lines.map(l => l.de).join('|')
      const a2 = SHIGOTO.A2[id].lines.map(l => l.de).join('|')
      const b1 = SHIGOTO.B1[id].lines.map(l => l.de).join('|')
      expect(a1, id).not.toBe(a2)
      expect(a2, id).not.toBe(b1)
    }
  })
})

describe.each(LEVELS)('fio shigoto jogado (%s)', level => {
  const ERRADAS: Record<string, string[]> = {
    ren_shigoto: ['くぎをください', 'くぎをふたつください'],
    sora_shigoto: ['もう帰ります', 'いますぐ帰ります'],
    yamada_shigoto: ['じゃあ帰ります', 'すみませんもう帰ります'],
  }

  it('percurso completo: Ren → Sora → Yamada-san, caderno evolui, resolveNpcNode prioriza e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Ren/)
    expect(proximoObjetivo([FIO_SHIGOTO], c => has(g.state, c))).toMatch(/Imprevisto no trabalho/)
    expect(resolveNpcNode(g.state, kyoto, 'ren')).toBe('ren_shigoto')
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
    expect(proximoObjetivo([FIO_SHIGOTO], c => has(g.state, c))).toBeNull()
  })

  it('produção própria em kana puro via sayFree (antes e depois da errada) e errada digitada não passa', () => {
    for (const [id, npc, abre] of NOS) {
      const c = SHIGOTO[level][id].choices.find(x => x.ok && !x.info)!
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

  it('não disputa o começo e preserva prioridade de michi/matsuri/shiki', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('haruto').at)
    for (const id of ['ren', 'sora', 'yamada']) expect(capituloAtual(g.state, NPC(id))?.node ?? '').not.toMatch(/shigoto/)
    // ren:kanna sem michi:ren abre ren_michi antes de ren_shigoto
    const gMichi = jogo(level, ['ren:kanna'])
    expect(capituloAtual(gMichi.state, NPC('ren'))?.node).toBe('ren_michi')
    // yamada:c1 + shiki:aoi + shigoto:sora abre yamada_shiki antes de yamada_shigoto
    const gShiki = jogo(level, ['yamada:c1', 'shiki:aoi', 'shigoto:sora'])
    expect(capituloAtual(gShiki.state, NPC('yamada'))?.node).toBe('yamada_shiki')
  })

  it('convive com os outros 7 fios em ordem livre e mostra ecos cruzados com genki', () => {
    const ALL = ['daiki:l06', 'sato:loja', 'aoi:l11', ...BASE, ...GENKI_BASE]
    const g = jogo(level, ALL)
    // genki 1 → shigoto 1 (eco genki:sakura no Ren) → genki 2 → shigoto 2 (eco genki:naoko no Sora) → genki 3 → shigoto 3 (eco genki:mika no Yamada)
    chegar(g, NPC('sakura').at); expect(g.state.node).toBe('sakura_genki'); certa(g)
    chegar(g, NPC('ren').at); expect(g.state.node).toBe('ren_shigoto'); expect(falas(g)).toMatch(/さくら/); certa(g)
    chegar(g, NPC('naoko').at); expect(g.state.node).toBe('naoko_genki'); certa(g)
    chegar(g, NPC('sora').at); expect(g.state.node).toBe('sora_shigoto'); expect(falas(g)).toMatch(/なおこ/); certa(g)
    chegar(g, NPC('mika').at); expect(g.state.node).toBe('mika_genki'); certa(g)
    chegar(g, NPC('yamada').at); expect(g.state.node).toBe('yamada_shigoto'); expect(falas(g)).toMatch(/みか/); certa(g)
    const cad = lerCaderno(kyoto.fios!, c => has(g.state, c))
    expect(cad.map(f => f.id)).toEqual(expect.arrayContaining(['kara', 'matsuri', 'michi', 'shiki', 'aji', 'omiyage', 'shigoto', 'genki']))
    expect(cad.find(f => f.id === 'shigoto')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'genki')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'aji')?.fechado).toBe(false)
    expect(cad.find(f => f.id === 'omiyage')?.fechado).toBe(false)
  })

  it('persistência no meio e no fim: captureMemory + resetCityVisit preserva progresso sem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('ren').at); expect(g1.state.node).toBe('ren_shigoto'); certa(g1)
    chegar(g1, NPC('sora').at); expect(g1.state.node).toBe('sora_shigoto'); certa(g1)
    const xpMeio = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['ren:kanna', 'michi:ren', 'sora:l12', 'matsuri:sora', 'yamada:c1', 'shigoto:ren', 'shigoto:sora']))
    expect(g2.state.hero.xp).toBe(xpMeio)
    expect(capituloAtual(g2.state, NPC('ren'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('sora'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('yamada'))?.node).toBe('yamada_shigoto')
    chegar(g2, NPC('yamada').at); expect(g2.state.node).toBe('yamada_shigoto'); certa(g2)
    const xpFim = g2.state.hero.xp
    captureMemory(mem, g2, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 40_000), 'kyoto')
    const g3 = jogo(level, [], mem)
    expect(g3.state.hero.xp).toBe(xpFim)
    expect(fio(g3)?.fechado).toBe(true)
    expect(capituloAtual(g3.state, NPC('yamada'))?.node ?? '').not.toMatch(/shigoto/)
    // rewardOnce: mesmo removendo a flag de conclusão da etapa, repetir não duplica XP
    g3.state.flags = g3.state.flags.filter(f => f !== 'shigoto:yamada')
    chegar(g3, NPC('yamada').at); expect(g3.state.node).toBe('yamada_shigoto'); certa(g3)
    expect(g3.state.hero.xp).toBe(xpFim)
  })

  it('preserva a rota do robô (runBot) sem abrir nem gravar nada de shigoto', () => {
    const hero = newHero('kyoto'); hero.level = 2
    const s = runBot(newGame(kyoto, kyotoMapa, level, { hero }, rpg), step)
    expect(s.phase, level).toBe('fim')
    expect(s.flags.some(f => f.startsWith('shigoto:'))).toBe(false)
  })
})

describe('Kyoto: 8 fios no caderno e memória completa (#888)', () => {
  it('medir reporta missoes === 8 sem regredir nenhum outro eixo', () => {
    expect(kyoto.fios!.map(f => f.id)).toEqual(['kara', 'matsuri', 'michi', 'shiki', 'aji', 'omiyage', 'shigoto', 'genki'])
    const m = medir(kyotoMapa, kyoto, Object.keys(FICHAS.kyoto ?? {}).length)
    expect(m.missoes).toBe(8)
    expect(m.npcs).toBe(18)
    expect(m.conversa).toBe(18)
    expect(m.ruas).toBe(3)
    expect(m.area).toBe(15125)
    expect(m.ambiente).toBe(3)
    expect(m.interiores).toBe(1)
  })

  it('memória da cidade preserva flags, gatilhos e dones de shigoto', () => {
    expect(kyoto.memoria).toEqual(expect.arrayContaining(['shigoto:', 'ren:', 'sora:', 'yamada:']))
  })
})
