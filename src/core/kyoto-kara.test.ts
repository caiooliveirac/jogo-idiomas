// Issue #520: fio `kara` (De onde viemos?) em Kyoto · rua do templo. Aceites: percurso completo nos 3 níveis,
// caderno (lerCaderno/proximoObjetivo/objectivePos), errada que reformula com a forma certa, curiosidade,
// produção própria via sayFree, convivência com o fio `matsuri` em qualquer ordem, ecos cruzados (flags próprias),
// persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar XP), romaji Hepburn
// com mácron no A1 (sem « em A2/B1), norte do currículo (perguntar-origem / kara-kimashita / kanji-a1-l03 /
// perguntar-onde-objeto-esta / imasen ditas pelo jogador) e metas missoes = 2 sem regredir os 18 moradores.
// O fio passa por Sakura → Yūki → Sota (moradores sem ficha de conversa livre, que ficam de nó único).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { KARA } from '../content/kyoto-kara.ts'
import { kyoto } from '../content/kyoto.ts'
import { rpg } from '../content/rpg.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { runBot } from './bot.ts'
import { lerCaderno, proximoObjetivo } from './caderno.ts'
import { conferirNorte, cobertura, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, walkTo, type Game } from './game.ts'
import { dist } from './map.ts'
import { medir } from './metas.ts'
import { newHero } from './rpg.ts'
import { LEVELS, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => kyoto.npcs.find(n => n.id === id)!
const BASE = ['sakura:l02', 'yuki:l04', 'kyoto:l13-praticada']
const MATSURI_BASE = ['sora:l12', 'daiki:l06', 'kenji:konbini']
const LIVRES = ['haruto', 'tanaka', 'mei', 'fumiko', 'kazuo', 'kosei']

const jogo = (level: Level, flags: string[], mem?: SavedState): Game => {
  const g = newGame(kyoto, kyotoMapa, level, mem
    ? { hero: mem.hero ? { ...mem.hero, city: 'kyoto' } : undefined, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.kyoto, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }) {
  // O largo tem 18 moradores: contornar os que não são o alvo (como em kyoto-licoes-13-14.test.ts).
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
const fio = (g: Game) => lerCaderno(kyoto.fios!, c => has(g.state, c)).find(f => f.id === 'kara')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, NPC('sakura').at)
  expect(g.state.node).toBe('sakura_kara')
  dizer(g, '日本から来ました')
  expect(g.state.node).toBe('sakura_kara')
  expect(falas(g)).toMatch(/から来ました/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('kara:sakura')
  expect(fio(g)?.atual?.objetivo).toMatch(/Yūki/)

  chegar(g, NPC('yuki').at)
  expect(g.state.node).toBe('yuki_kara')
  dizer(g, '京都から来ました')
  expect(g.state.node).toBe('yuki_kara')
  expect(falas(g)).toMatch(/から来ました/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('kara:yuki')
  expect(fio(g)?.atual?.objetivo).toMatch(/Sota/)

  chegar(g, NPC('sota').at)
  expect(g.state.node).toBe('sota_kara')
  dizer(g, 'ありません')
  expect(g.state.node).toBe('sota_kara')
  expect(falas(g)).toMatch(/あそこです/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('kara:sota')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão kara: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/kyoto-kara.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa e norte', () => {
    const ids = Object.keys(KARA.A1).sort()
    expect(ids).toEqual(['sakura_kara', 'sota_kara', 'yuki_kara'])
    for (const n of LEVELS) {
      expect(Object.keys(KARA[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(kyoto.dialog[n][id], `${n} ${id}`).toBe(KARA[n][id])
        expect(KARA[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(KARA[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })
  it('os capítulos estão nos moradores existentes (sem ficha), sem mudar node/done/posição; os 6 da conversa livre seguem de nó único', () => {
    const caps: [string, string, string, string][] = [
      ['sakura', 'sakura_kara', 'sakura:l02', 'kara:sakura'],
      ['yuki', 'yuki_kara', 'kara:sakura', 'kara:yuki'],
      ['sota', 'sota_kara', 'kara:yuki', 'kara:sota'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      expect(m.capitulos?.some(c => c.node === node && c.if === iff && c.done === done), id).toBe(true)
    }
    expect(NPC('sakura').node).toBe('sakura_oi')
    expect(NPC('yuki').node).toBe('yuki_foto')
    expect(NPC('sota').node).toBe('kyoto_l13_trem')
    expect(NPC('sakura').at).toEqual({ x: -10, z: -2 })
    expect(NPC('yuki').at).toEqual({ x: 19.5, z: 6.5 })
    expect(NPC('sota').at).toEqual({ x: -21, z: -3.5 })
    for (const id of LIVRES) expect(NPC(id).capitulos ?? [], id).toEqual([])
    expect(kyoto.npcs.length).toBe(18)
  })
  it('norte: conferirNorte limpo e as lacunas do ja passam a ser ditas pelo jogador', () => {
    expect(conferirNorte(kyoto, CURRICULOS.ja)).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.ja, trechosDaCidade(kyoto)).map(c => [c.item, c]))
    for (const id of ['ja.can.perguntar-origem', 'ja.gram.kara-kimashita', 'ja.esc.kanji-a1-l03', 'ja.can.perguntar-onde-objeto-esta', 'ja.gram.imasen']) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('kara')), id).toBe(true)
    }
  })
  it('errada no índice 0 reformula com a forma certa na boca do morador; curiosidade; saída fechar com producoes e rewardOnce', () => {
    for (const n of LEVELS) for (const id of Object.keys(KARA[n])) {
      const no = KARA[n][id]
      expect(no.choices[0].ok, `${n} ${id}`).toBe(false)
      const c = no.choices.find(x => x.ok && !x.info)!
      expect(no.choices.some(x => x.ok && x.info), `${n} ${id}`).toBe(true)
      expect(c.effect).toBe('fechar')
      expect(c.producoes?.length).toBeGreaterThanOrEqual(2)
      expect(c.rewardOnce).toBeTruthy()
      const who = id.split('_')[0]
      const boca = (no.choices[0].reply ?? []).filter(l => l.who === who).map(l => l.de).join(' ')
      const forma = id === 'sota_kara' ? 'あそこです' : 'から来ました'
      expect(boca.includes(forma), `${n} ${id}: ${boca}`).toBe(true)
      expect(no.choices.some(x => x.effect === 'fim')).toBe(false)
      // a saída tem no máximo 1 linha incondicional
      const saida = (c.reply ?? []).filter(l => !l.if)
      expect(saida.length, `${n} ${id}`).toBeLessThanOrEqual(1)
    }
  })
  it('nenhuma Line.if usa flags antigas: só flags próprias dos 2 fios', () => {
    const PROPRIAS = ['kara:sakura', 'kara:yuki', 'kara:sota', 'matsuri:sora', 'matsuri:daiki', 'matsuri:kenji']
    for (const n of LEVELS) for (const [id, no] of Object.entries(KARA[n])) {
      for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
        for (const f of ([] as string[]).concat(l.if ?? [])) {
          expect(PROPRIAS, `${n} ${id} → ${f}`).toContain(f.replace(/^!/, ''))
        }
      }
    }
  })
})

describe.each(LEVELS)('fio kara jogado (%s)', level => {
  it('percurso completo: Sakura → Yūki → Sota, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Sakura/)
    expect(proximoObjetivo(kyoto.fios!, c => has(g.state, c))).toMatch(/De onde viemos/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })
  it('produção própria de verdade: ao menos uma producoes rende producaoPropria via sayFree', () => {
    const abrir: Record<string, string[]> = {
      sakura_kara: ['sakura:l02'],
      yuki_kara: ['yuki:l04', 'kara:sakura'],
      sota_kara: ['kyoto:l13-praticada', 'kara:yuki'],
    }
    const npcDe: Record<string, string> = { sakura_kara: 'sakura', yuki_kara: 'yuki', sota_kara: 'sota' }
    for (const id of Object.keys(KARA[level])) {
      const c = KARA[level][id].choices.find(x => x.ok && !x.info)!
      const livres: string[] = []
      for (const p of c.producoes ?? []) {
        const g = jogo(level, abrir[id])
        chegar(g, NPC(npcDe[id]).at)
        expect(g.state.node, `${level} ${id}`).toBe(id)
        const escolha = sayFree(g, p)
        expect(escolha, `${level} ${id} "${p}"`).toBe(c)
        const ev = g.state.evidence[g.state.evidence.length - 1]
        if (ev.producaoPropria) livres.push(p)
      }
      expect(livres.length, `${level} ${id}`).toBeGreaterThan(0)
      for (const p of livres) expect(c.de.includes(p.replace(/[。！？]$/u, '')), `${level} ${id} "${p}"`).toBe(false)
    }
  })
  it('não disputa o começo: com flags vazias o objetivo é o Haruto e nenhum capítulo novo abre', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('haruto').at)
    for (const id of ['sakura', 'yuki', 'sota']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/kara/)
  })
  it('convive com o matsuri em qualquer ordem e os ecos cruzados aparecem', () => {
    const ALL = [...BASE, ...MATSURI_BASE]
    const g = jogo(level, ALL)
    percurso(g)
    chegar(g, NPC('sora').at); expect(g.state.node).toBe('sora_matsuri'); certa(g)
    chegar(g, NPC('daiki').at); expect(g.state.node).toBe('daiki_matsuri'); certa(g)
    chegar(g, NPC('kenji').at); expect(g.state.node).toBe('kenji_matsuri'); certa(g)
    const cad = lerCaderno(kyoto.fios!, c => has(g.state, c))
    expect(cad.find(f => f.id === 'kara')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'matsuri')?.fechado).toBe(true)
    // matsuri primeiro, depois kara
    const h = jogo(level, ALL)
    chegar(h, NPC('sora').at); certa(h)
    chegar(h, NPC('daiki').at); certa(h)
    chegar(h, NPC('kenji').at); certa(h)
    percurso(h)
    expect(lerCaderno(kyoto.fios!.filter(f => f.id === 'kara' || f.id === 'matsuri'), c => has(h.state, c)).every(f => f.fechado)).toBe(true)
    // eco: kenji lembra da catraca (kara:sota); sakura lembra do chá (matsuri:kenji)
    const e = jogo(level, ['kenji:konbini', 'matsuri:daiki', 'kara:sota'])
    chegar(e, NPC('kenji').at)
    expect(falas(e)).toMatch(/改札/)
    const f = jogo(level, ['sakura:l02', 'matsuri:kenji'])
    chegar(f, NPC('sakura').at)
    expect(falas(f)).toMatch(/おちゃ/)
  })
  it('persistência no fim: salvar + visita nova não reabre cenas nem duplica XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['kara:sakura', 'kara:yuki', 'kara:sota']))
    for (const id of ['sakura', 'yuki', 'sota']) expect(capituloAtual(g2.state, NPC(id))?.node ?? '').not.toMatch(/kara/)
    chegar(g2, NPC('sota').at); expect(g2.state.node).toBeNull()
    chegar(g2, NPC('sakura').at); expect(g2.state.node ?? '').not.toMatch(/kara/)
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })
  it('persistência no meio: a origem guardada leva direto ao Yūki, sem pedir de novo nem ganhar outro XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('sakura').at)
    certa(g1)
    expect(g1.state.flags).toContain('kara:sakura')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('sakura'))?.node ?? '').not.toMatch(/kara/)
    expect(capituloAtual(g2.state, NPC('yuki'))?.node).toBe('yuki_kara')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Yūki/)
    chegar(g2, NPC('yuki').at)
    expect(g2.state.node).toBe('yuki_kara')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
  it('preserva a rota do robô (runBot) em todos os níveis', () => {
    const hero = newHero('kyoto'); hero.level = 2
    const s = runBot(newGame(kyoto, kyotoMapa, level, { hero }, rpg), step)
    expect(s.phase, level).toBe('fim')
    expect(s.hero.items.dango, level).toBe(1)
    expect(s.flags, level).not.toContain('kara:sakura')
    expect(s.flags, level).not.toContain('sora:l12')
  })
})

describe('kara: romaji Hepburn do A1 e ausência de « em A2/B1', () => {
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  it('A1 traz romaji entre «» com mácron (ā ē ī ō ū), sem ou/uu/oo de vogal longa; A2 e B1 não têm «', () => {
    for (const [de, pt] of pares(KARA.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `${de} → ${pt}`).not.toBeNull()
      expect(g![1], de).not.toMatch(/ou|uu|oo/)
    }
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(KARA[n])) expect(pt, de).not.toContain('«')
  })
  it('A1, A2 e B1 têm progressão real de texto (não são cópia)', () => {
    for (const id of Object.keys(KARA.A1)) {
      const a1 = KARA.A1[id].lines.map(l => l.de).join('|')
      const a2 = KARA.A2[id].lines.map(l => l.de).join('|')
      const b1 = KARA.B1[id].lines.map(l => l.de).join('|')
      expect(a1, id).not.toBe(a2)
      expect(a2, id).not.toBe(b1)
    }
  })
})

describe('Kyoto: fios no caderno (#520/#763)', () => {
  it('preserva os 18 moradores e inclui kara, matsuri, michi e shiki; metas missoes >= 4 e demais eixos intactos', () => {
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
  it('memória da cidade guarda kara:, matsuri: e os gatilhos de abertura', () => {
    expect(kyoto.memoria).toEqual(expect.arrayContaining(['kara:', 'matsuri:', 'sakura:', 'sora:', 'yuki:', 'daiki:', 'kenji:', 'kyoto:']))
  })
})
