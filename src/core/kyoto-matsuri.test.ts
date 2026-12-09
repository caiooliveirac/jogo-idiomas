// Issue #520: fio `matsuri` (O festival do templo) em Kyoto · rua do templo. Aceites: percurso completo nos 3
// níveis, caderno (lerCaderno/proximoObjetivo/objectivePos), errada que reformula com a forma certa, curiosidade,
// produção própria via sayFree, convivência com o fio `kara` em qualquer ordem, ecos cruzados (flags próprias),
// persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar XP), romaji Hepburn
// com mácron no A1 (sem « em A2/B1), norte do currículo (marcar-encontro / wa-dou-desu-ka / demo-ii-desu-ka /
// comentar-o-tempo / perguntar-lugares-recomendados / falar-do-trabalho / te-imasu-estado ditas pelo jogador)
// e metas missoes = 2 sem regredir os 18 moradores. O fio passa por Sora → Daiki → Kenji (sem ficha de conversa livre).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { MATSURI } from '../content/kyoto-matsuri.ts'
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
const BASE = ['sora:l12', 'daiki:l06', 'kenji:konbini']
const KARA_BASE = ['sakura:l02', 'yuki:l04', 'kyoto:l13-praticada']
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
const fio = (g: Game) => lerCaderno(kyoto.fios!, c => has(g.state, c)).find(f => f.id === 'matsuri')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, NPC('sora').at)
  expect(g.state.node).toBe('sora_matsuri')
  dizer(g, 'どこですか')
  expect(g.state.node).toBe('sora_matsuri')
  expect(falas(g)).toMatch(/はどうですか/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('matsuri:sora')
  expect(fio(g)?.atual?.objetivo).toMatch(/Daiki/)

  chegar(g, NPC('daiki').at)
  expect(g.state.node).toBe('daiki_matsuri')
  dizer(g, 'おすすめは、魚')
  expect(g.state.node).toBe('daiki_matsuri')
  expect(falas(g)).toMatch(/おすすめは/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('matsuri:daiki')
  expect(fio(g)?.atual?.objetivo).toMatch(/Kenji/)

  chegar(g, NPC('kenji').at)
  expect(g.state.node).toBe('kenji_matsuri')
  dizer(g, 'ここで働いていますか')
  expect(g.state.node).toBe('kenji_matsuri')
  expect(falas(g)).toMatch(/で働いています/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('matsuri:kenji')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão matsuri: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/kyoto-matsuri.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa e norte', () => {
    const ids = Object.keys(MATSURI.A1).sort()
    expect(ids).toEqual(['daiki_matsuri', 'kenji_matsuri', 'sora_matsuri'])
    for (const n of LEVELS) {
      expect(Object.keys(MATSURI[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(kyoto.dialog[n][id], `${n} ${id}`).toBe(MATSURI[n][id])
        expect(MATSURI[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(MATSURI[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })
  it('os capítulos estão nos moradores existentes (sem ficha), sem mudar node/done/posição; os 6 da conversa livre seguem de nó único', () => {
    const caps: [string, string, string, string][] = [
      ['sora', 'sora_matsuri', 'sora:l12', 'matsuri:sora'],
      ['daiki', 'daiki_matsuri', 'matsuri:sora', 'matsuri:daiki'],
      ['kenji', 'kenji_matsuri', 'matsuri:daiki', 'matsuri:kenji'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      expect(m.capitulos?.some(c => c.node === node && c.if === iff && c.done === done), id).toBe(true)
    }
    expect(NPC('sora').node).toBe('sora_aviso')
    expect(NPC('daiki').node).toBe('daiki_menu')
    expect(NPC('kenji').node).toBe('kenji_konbini')
    expect(NPC('sora').at).toEqual({ x: 11.5, z: -4.5 })
    expect(NPC('daiki').at).toEqual({ x: 4, z: 10 })
    expect(NPC('kenji').at).toEqual({ x: 18.5, z: -9.5 })
    for (const id of LIVRES) expect(NPC(id).capitulos ?? [], id).toEqual([])
    expect(kyoto.npcs.length).toBe(18)
  })
  it('norte: conferirNorte limpo e as lacunas do ja passam a ser ditas pelo jogador', () => {
    expect(conferirNorte(kyoto, CURRICULOS.ja)).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.ja, trechosDaCidade(kyoto)).map(c => [c.item, c]))
    for (const id of ['ja.can.marcar-encontro', 'ja.gram.wa-dou-desu-ka', 'ja.gram.demo-ii-desu-ka', 'ja.can.comentar-o-tempo', 'ja.can.perguntar-lugares-recomendados', 'ja.can.falar-do-trabalho', 'ja.gram.te-imasu-estado']) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('matsuri')), id).toBe(true)
    }
  })
  it('errada no índice 0 reformula com a forma certa na boca do morador; curiosidade; saída fechar com producoes e rewardOnce', () => {
    for (const n of LEVELS) for (const id of Object.keys(MATSURI[n])) {
      const no = MATSURI[n][id]
      expect(no.choices[0].ok, `${n} ${id}`).toBe(false)
      const c = no.choices.find(x => x.ok && !x.info)!
      expect(no.choices.some(x => x.ok && x.info), `${n} ${id}`).toBe(true)
      expect(c.effect).toBe('fechar')
      expect(c.producoes?.length).toBeGreaterThanOrEqual(2)
      expect(c.rewardOnce).toBeTruthy()
      const who = id.split('_')[0]
      const boca = (no.choices[0].reply ?? []).filter(l => l.who === who).map(l => l.de).join(' ')
      const forma = id === 'sora_matsuri' ? 'はどうですか' : id === 'daiki_matsuri' ? 'おすすめは' : 'で働いています'
      expect(boca.includes(forma), `${n} ${id}: ${boca}`).toBe(true)
      expect(no.choices.some(x => x.effect === 'fim')).toBe(false)
      const saida = (c.reply ?? []).filter(l => !l.if)
      expect(saida.length, `${n} ${id}`).toBeLessThanOrEqual(1)
    }
  })
  it('nenhuma Line.if usa flags antigas: só flags próprias dos 2 fios', () => {
    const PROPRIAS = ['kara:sakura', 'kara:yuki', 'kara:sota', 'matsuri:sora', 'matsuri:daiki', 'matsuri:kenji']
    for (const n of LEVELS) for (const [id, no] of Object.entries(MATSURI[n])) {
      for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
        for (const f of ([] as string[]).concat(l.if ?? [])) {
          expect(PROPRIAS, `${n} ${id} → ${f}`).toContain(f.replace(/^!/, ''))
        }
      }
    }
  })
})

describe.each(LEVELS)('fio matsuri jogado (%s)', level => {
  it('percurso completo: Sora → Daiki → Kenji, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Sora/)
    expect(proximoObjetivo(kyoto.fios!.filter(f => f.id === 'matsuri'), c => has(g.state, c))).toMatch(/festival do templo/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })
  it('produção própria de verdade: ao menos uma producoes rende producaoPropria via sayFree', () => {
    const abrir: Record<string, string[]> = {
      sora_matsuri: ['sora:l12'],
      daiki_matsuri: ['daiki:l06', 'matsuri:sora'],
      kenji_matsuri: ['kenji:konbini', 'matsuri:daiki'],
    }
    const npcDe: Record<string, string> = { sora_matsuri: 'sora', daiki_matsuri: 'daiki', kenji_matsuri: 'kenji' }
    for (const id of Object.keys(MATSURI[level])) {
      const c = MATSURI[level][id].choices.find(x => x.ok && !x.info)!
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
    for (const id of ['sora', 'daiki', 'kenji']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/matsuri/)
  })
  it('convive com o kara em qualquer ordem e os ecos cruzados aparecem', () => {
    const ALL = [...BASE, ...KARA_BASE]
    const g = jogo(level, ALL)
    percurso(g)
    chegar(g, NPC('sakura').at); expect(g.state.node).toBe('sakura_kara'); certa(g)
    chegar(g, NPC('yuki').at); expect(g.state.node).toBe('yuki_kara'); certa(g)
    chegar(g, NPC('sota').at); expect(g.state.node).toBe('sota_kara'); certa(g)
    const cad = lerCaderno(kyoto.fios!, c => has(g.state, c))
    expect(cad.find(f => f.id === 'matsuri')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'kara')?.fechado).toBe(true)
    // kara primeiro, depois matsuri
    const h = jogo(level, ALL)
    chegar(h, NPC('sakura').at); certa(h)
    chegar(h, NPC('yuki').at); certa(h)
    chegar(h, NPC('sota').at); certa(h)
    percurso(h)
    expect(lerCaderno(kyoto.fios!.filter(f => f.id === 'kara' || f.id === 'matsuri'), c => has(h.state, c)).every(f => f.fechado)).toBe(true)
    // eco: daiki lembra do Yūki (kara:yuki); sota lembra do festival (matsuri:sora)
    const e = jogo(level, ['daiki:l06', 'matsuri:sora', 'kara:yuki'])
    chegar(e, NPC('daiki').at)
    expect(falas(e)).toMatch(/ユウキ/)
    const f = jogo(level, ['kyoto:l13-praticada', 'kara:yuki', 'matsuri:sora'])
    chegar(f, NPC('sota').at)
    expect(falas(f)).toMatch(/祭り/)
  })
  it('persistência no fim: salvar + visita nova não reabre cenas nem duplica XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['matsuri:sora', 'matsuri:daiki', 'matsuri:kenji']))
    for (const id of ['sora', 'daiki', 'kenji']) expect(capituloAtual(g2.state, NPC(id))?.node ?? '').not.toMatch(/matsuri/)
    chegar(g2, NPC('sora').at); expect(g2.state.node).toBeNull()
    chegar(g2, NPC('kenji').at); expect(g2.state.node).toBeNull()
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })
  it('persistência no meio: o encontro guardado leva direto ao Daiki, sem pedir de novo nem ganhar outro XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('sora').at)
    certa(g1)
    expect(g1.state.flags).toContain('matsuri:sora')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'kyoto')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('sora'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('daiki'))?.node).toBe('daiki_matsuri')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Daiki/)
    chegar(g2, NPC('daiki').at)
    expect(g2.state.node).toBe('daiki_matsuri')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
  it('preserva a rota do robô (runBot) em todos os níveis', () => {
    const hero = newHero('kyoto'); hero.level = 2
    const s = runBot(newGame(kyoto, kyotoMapa, level, { hero }, rpg), step)
    expect(s.phase, level).toBe('fim')
    expect(s.hero.items.dango, level).toBe(1)
    expect(s.flags, level).not.toContain('matsuri:sora')
    expect(s.flags, level).not.toContain('aoi:l11')
  })
})

describe('matsuri: romaji Hepburn do A1 e ausência de « em A2/B1', () => {
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  it('A1 traz romaji entre «» com mácron (ā ē ī ō ū), sem ou/uu/oo de vogal longa; A2 e B1 não têm «', () => {
    for (const [de, pt] of pares(MATSURI.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `${de} → ${pt}`).not.toBeNull()
      expect(g![1], de).not.toMatch(/ou|uu|oo/)
    }
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(MATSURI[n])) expect(pt, de).not.toContain('«')
  })
  it('A1, A2 e B1 têm progressão real de texto (não são cópia)', () => {
    for (const id of Object.keys(MATSURI.A1)) {
      const a1 = MATSURI.A1[id].lines.map(l => l.de).join('|')
      const a2 = MATSURI.A2[id].lines.map(l => l.de).join('|')
      const b1 = MATSURI.B1[id].lines.map(l => l.de).join('|')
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
  it('memória da cidade guarda matsuri:, kara: e os gatilhos de abertura', () => {
    expect(kyoto.memoria).toEqual(expect.arrayContaining(['kara:', 'matsuri:', 'sakura:', 'sora:', 'yuki:', 'daiki:', 'kenji:', 'kyoto:']))
  })
})
