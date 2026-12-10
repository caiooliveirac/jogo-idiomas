// Issue #888: fio `genki` (Cuidar da saúde) em Kyoto · rua do templo.
// Aceites: percurso completo nos 3 níveis (Sakura → Naoko → Mika), prioridade dos capítulos anteriores preservada,
// caderno (lerCaderno/proximoObjetivo/objectivePos), erro que reformula, curiosidade, produção própria em kana
// puro via sayFree (antes e depois da errada; errada digitada não passa), convivência dos 8 fios em ordem livre
// + ecos cruzados com `shigoto`, persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem
// duplicar XP), romaji Hepburn com mácron no A1 (sem « em A2/B1), norte do currículo A2 (Lições 15–16) dito pelo
// jogador em todos os níveis, resolveNpcNode, pureza de conteúdo, runBot intacto e metas missoes === 8.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../content/conversa/index.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FIO_GENKI, GENKI } from '../content/kyoto-genki.ts'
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
const BASE = ['sakura:l02', 'kara:sakura', 'mika:c1']
const SHIGOTO_BASE = ['ren:kanna', 'michi:ren', 'sora:l12', 'matsuri:sora', 'yamada:c1']
const LIVRES = ['haruto', 'tanaka', 'mei', 'fumiko', 'kazuo', 'kosei']
const KANA_PURO = /^[\p{Script=Hiragana}\p{Script=Katakana}ー、。！？\s]+$/u
const NOS: [no: string, npc: string, abre: string[]][] = [
  ['sakura_genki', 'sakura', ['sakura:l02', 'kara:sakura']],
  ['naoko_genki', 'naoko', ['genki:sakura']],
  ['mika_genki', 'mika', ['mika:c1', 'genki:naoko']],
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
const fio = (g: Game) => lerCaderno(kyoto.fios!, c => has(g.state, c)).find(f => f.id === 'genki')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }
const falasDe = (d: DialogNode): Line[] => [...d.lines, ...d.choices.flatMap(c => c.reply ?? [])]
const doJogador = (d: DialogNode) => d.choices.flatMap(c => [c.de, ...(c.producoes ?? [])])

function percurso(g: Game) {
  chegar(g, NPC('sakura').at)
  expect(g.state.node).toBe('sakura_genki')
  dizer(g, 'コーヒー')
  expect(g.state.node).toBe('sakura_genki')
  expect(falas(g)).toMatch(/頭が痛いです/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('genki:sakura')
  expect(fio(g)?.atual?.objetivo).toMatch(/Naoko/)

  chegar(g, NPC('naoko').at)
  expect(g.state.node).toBe('naoko_genki')
  dizer(g, '食べる前に')
  expect(g.state.node).toBe('naoko_genki')
  expect(falas(g)).toMatch(/食後/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('genki:naoko')
  expect(fio(g)?.atual?.objetivo).toMatch(/Mika/)

  chegar(g, NPC('mika').at)
  expect(g.state.node).toBe('mika_genki')
  dizer(g, 'すぎます')
  expect(g.state.node).toBe('mika_genki')
  expect(falas(g)).toMatch(/といいですよ/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('genki:mika')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão genki: estrutura, pureza e norte do currículo', () => {
  it('não tem PREENCHER sobrando e passa na pureza de conteúdo (T-06)', () => {
    const src = readFileSync(new URL('../content/kyoto-genki.ts', import.meta.url), 'utf8')
    expect(src).not.toContain('PREENCHER')
    expect(validateContentPurity('kyoto-genki.ts', src)).toEqual([])
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade, com errada no índice 0, curiosidade, effect fechar e rewardOnce', () => {
    const ids = Object.keys(GENKI.A1).sort()
    expect(ids).toEqual(['mika_genki', 'naoko_genki', 'sakura_genki'])
    expect(FIO_GENKI.id).toBe('genki')
    for (const n of LEVELS) {
      expect(Object.keys(GENKI[n]).sort()).toEqual(ids)
      for (const id of ids) {
        const d = GENKI[n][id]
        expect(kyoto.dialog[n][id], `${n} ${id}`).toBe(d)
        expect(d.curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
        expect(d.choices[0].ok, `${n} ${id} idx0`).toBe(false)
        expect(d.choices.some(c => c.ok && c.info), `${n} ${id} info`).toBe(true)
        const ok = d.choices.find(c => c.ok && !c.info)!
        expect(ok.effect, `${n} ${id}`).toBe('fechar')
        expect(ok.rewardOnce, `${n} ${id}`).toMatch(/^genki:.*:xp$/)
        expect((ok.reply ?? []).filter(l => !l.if).length, `${n} ${id} reply`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('capítulos ligam Sakura → Naoko → Mika depois dos fios anteriores e moradores livres seguem sem capítulos', () => {
    expect(NPC('sakura').capitulos).toContainEqual({ node: 'sakura_genki', if: 'sakura:l02', done: 'genki:sakura' })
    expect(NPC('naoko').capitulos).toContainEqual({ node: 'naoko_genki', if: 'genki:sakura', done: 'genki:naoko', antes: true })
    expect(NPC('mika').capitulos).toContainEqual({ node: 'mika_genki', if: ['mika:c1', 'genki:naoko'], done: 'genki:mika', antes: true })
    const idx = (npc: string, node: string) => NPC(npc).capitulos!.findIndex(c => c.node === node)
    expect(idx('sakura', 'sakura_kara')).toBeLessThan(idx('sakura', 'sakura_genki'))
    expect(idx('naoko', 'naoko_michi')).toBeLessThan(idx('naoko', 'naoko_genki'))
    expect(idx('mika', 'mika_shiki')).toBeLessThan(idx('mika', 'mika_genki'))
    for (const id of LIVRES) expect(NPC(id).capitulos ?? [], id).toEqual([])
  })

  it('norte do currículo: conferirNorte limpo; can/gram/esc de A2 L15–L16 ditos pelo jogador e lex no texto nos 3 níveis', () => {
    const ja = CURRICULOS.ja
    expect(conferirNorte(kyoto, ja)).toEqual([])
    const esperados = [
      'ja.can.explicar-sintomas', 'ja.can.ler-bula', 'ja.gram.n-desu-explicar',
      'ja.gram.naide-kudasai', 'ja.gram.mae-ni-ta-ato', 'ja.esc.kanji-a2-l15',
      'ja.can.dar-conselho-de-saude', 'ja.can.falar-de-habitos-de-saude',
      'ja.gram.to-ii', 'ja.gram.sugiru', 'ja.gram.tari-tari', 'ja.gram.you-ni-shite-iru', 'ja.esc.kanji-a2-l16',
    ]
    const declarados = new Set(NOS.flatMap(([id]) => GENKI.A1[id].curriculo ?? []))
    for (const id of esperados) expect(declarados.has(id), `faltou ${id}`).toBe(true)

    const formas = (id: string) => (ja.itens.find(i => i.id === id)?.formas ?? []).flatMap(f => f.split(/[〜~…]+/u)).filter(f => normalizar(f)).map(f => /\p{Script=Latin}/u.test(f) ? normalizarPalavras(f) : normalizar(f))
    for (const [id] of NOS) for (const n of LEVELS) {
      const d = GENKI[n][id]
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

  it('todo Line.if de genki é flag própria de shigoto (eco cruzado sem mexer nos 6 fios anteriores)', () => {
    const validas = new Set(kyoto.fios!.flatMap(f => f.etapas.map(e => String(e.feito))))
    for (const n of LEVELS) for (const [id] of NOS) for (const l of falasDe(GENKI[n][id])) {
      for (const c of ([] as unknown[]).concat(l.if ?? [])) {
        expect(validas.has(String(c)), `${n} ${id} ${String(c)}`).toBe(true)
        expect(String(c), `${n} ${id}`).toMatch(/^shigoto:/)
      }
    }
  })
})

describe('genki: romaji Hepburn do A1, ausência de « em A2/B1 e progressão real', () => {
  const pares = (n: Level) => Object.values(GENKI[n]).flatMap(d => [
    ...falasDe(d).map(l => [l.de, l.pt] as const),
    ...d.choices.map(c => [c.de, c.pt] as const),
  ])
  const ESPERADO: [RegExp, RegExp][] = [
    [/大丈夫/u, /daijōbu/i], [/どう/u, /dō/i], [/どうぞ/u, /dōzo/i], [/コーヒー/u, /kōhī/i],
    [/病院/u, /byōin/i], [/ようにしています/u, /yō ni shite imasu/i], [/ありがとう/u, /arigatō/i],
    [/ましょう/u, /mashō/i],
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
        const t = LEVELS.map(n => GENKI[n][id].choices.find(pick)!.de)
        expect(new Set(t).size, `${id}: ${t.join(' / ')}`).toBe(3)
      }
      const a1 = GENKI.A1[id].lines.map(l => l.de).join('|')
      const a2 = GENKI.A2[id].lines.map(l => l.de).join('|')
      const b1 = GENKI.B1[id].lines.map(l => l.de).join('|')
      expect(a1, id).not.toBe(a2)
      expect(a2, id).not.toBe(b1)
    }
  })
})

describe.each(LEVELS)('fio genki jogado (%s)', level => {
  const ERRADAS: Record<string, string[]> = {
    sakura_genki: ['コーヒーをみっつください', '元気ですあついコーヒーをみっつください'],
    naoko_genki: ['食べる前に一日一回飲みます', 'たべるまえにいちにちいっかいのみます'],
    mika_genki: ['夜まで働きすぎます', 'よるまではたらきすぎます'],
  }

  it('percurso completo: Sakura → Naoko → Mika, caderno evolui, resolveNpcNode prioriza e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Sakura/)
    expect(proximoObjetivo([FIO_GENKI], c => has(g.state, c))).toMatch(/Cuidar da saúde/)
    expect(resolveNpcNode(g.state, kyoto, 'sakura')).toBe('sakura_genki')
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
    expect(proximoObjetivo([FIO_GENKI], c => has(g.state, c))).toBeNull()
  })

  it('produção própria em kana puro via sayFree (antes e depois da errada) e errada digitada não passa', () => {
    for (const [id, npc, abre] of NOS) {
      const c = GENKI[level][id].choices.find(x => x.ok && !x.info)!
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

  it('não disputa o começo e preserva prioridade de kara/michi/shiki', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('haruto').at)
    for (const id of ['sakura', 'naoko', 'mika']) expect(capituloAtual(g.state, NPC(id))?.node ?? '').not.toMatch(/genki/)
    // sakura:l02 sem kara:sakura abre sakura_kara antes de sakura_genki
    const gKara = jogo(level, ['sakura:l02'])
    expect(capituloAtual(gKara.state, NPC('sakura'))?.node).toBe('sakura_kara')
    // naoko com michi:sato + genki:sakura abre naoko_michi antes de naoko_genki
    const gMichi = jogo(level, ['michi:sato', 'genki:sakura'])
    expect(capituloAtual(gMichi.state, NPC('naoko'))?.node).toBe('naoko_michi')
    // mika com mika:c1 + shiki:yamada + genki:naoko abre mika_shiki antes de mika_genki
    const gShiki = jogo(level, ['mika:c1', 'shiki:yamada', 'genki:naoko'])
    expect(capituloAtual(gShiki.state, NPC('mika'))?.node).toBe('mika_shiki')
  })

  it('convive com os outros 7 fios em ordem livre e mostra ecos cruzados com shigoto', () => {
    const ALL = ['daiki:l06', 'sato:loja', 'aoi:l11', ...BASE, ...SHIGOTO_BASE]
    const g = jogo(level, ALL)
    // shigoto 1 → genki 1 (eco shigoto:ren na Sakura) → shigoto 2 → genki 2 (eco shigoto:sora na Naoko) → shigoto 3 → genki 3 (eco shigoto:yamada na Mika)
    chegar(g, NPC('ren').at); expect(g.state.node).toBe('ren_shigoto'); certa(g)
    chegar(g, NPC('sakura').at); expect(g.state.node).toBe('sakura_genki'); expect(falas(g)).toMatch(/れん/); certa(g)
    chegar(g, NPC('sora').at); expect(g.state.node).toBe('sora_shigoto'); certa(g)
    chegar(g, NPC('naoko').at); expect(g.state.node).toBe('naoko_genki'); expect(falas(g)).toMatch(/そら/); certa(g)
    chegar(g, NPC('yamada').at); expect(g.state.node).toBe('yamada_shigoto'); certa(g)
    chegar(g, NPC('mika').at); expect(g.state.node).toBe('mika_genki'); expect(falas(g)).toMatch(/やまだ/); certa(g)
    const cad = lerCaderno(kyoto.fios!, c => has(g.state, c))
    expect(cad.map(f => f.id)).toEqual(expect.arrayContaining(['kara', 'matsuri', 'michi', 'shiki', 'aji', 'omiyage', 'shigoto', 'genki']))
    expect(cad.find(f => f.id === 'genki')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'shigoto')?.fechado).toBe(true)
  })

  it('persistência no meio e no fim: captureMemory + resetCityVisit preserva progresso sem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('sakura').at); expect(g1.state.node).toBe('sakura_genki'); certa(g1)
    chegar(g1, NPC('naoko').at); expect(g1.state.node).toBe('naoko_genki'); certa(g1)
    const xpMeio = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['sakura:l02', 'kara:sakura', 'mika:c1', 'genki:sakura', 'genki:naoko']))
    expect(g2.state.hero.xp).toBe(xpMeio)
    expect(capituloAtual(g2.state, NPC('sakura'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('naoko'))?.node).toBe('kyoto_l14_banheiro')
    expect(capituloAtual(g2.state, NPC('mika'))?.node).toBe('mika_genki')
    chegar(g2, NPC('mika').at); expect(g2.state.node).toBe('mika_genki'); certa(g2)
    const xpFim = g2.state.hero.xp
    captureMemory(mem, g2, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 40_000), 'kyoto')
    const g3 = jogo(level, [], mem)
    expect(g3.state.hero.xp).toBe(xpFim)
    expect(fio(g3)?.fechado).toBe(true)
    expect(capituloAtual(g3.state, NPC('mika'))?.node ?? '').not.toMatch(/genki/)
    // rewardOnce: mesmo removendo a flag de conclusão da etapa, repetir não duplica XP
    g3.state.flags = g3.state.flags.filter(f => f !== 'genki:mika')
    chegar(g3, NPC('mika').at); expect(g3.state.node).toBe('mika_genki'); certa(g3)
    expect(g3.state.hero.xp).toBe(xpFim)
  })

  it('preserva a rota do robô (runBot) sem abrir nem gravar nada de genki', () => {
    const hero = newHero('kyoto'); hero.level = 2
    const s = runBot(newGame(kyoto, kyotoMapa, level, { hero }, rpg), step)
    expect(s.phase, level).toBe('fim')
    expect(s.flags.some(f => f.startsWith('genki:'))).toBe(false)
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

  it('memória da cidade preserva flags, gatilhos e dones de genki', () => {
    expect(kyoto.memoria).toEqual(expect.arrayContaining(['genki:', 'sakura:', 'mika:']))
  })
})
