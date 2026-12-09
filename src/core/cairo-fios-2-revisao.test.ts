// #958 — blindagem independente dos seis capítulos, sem navegador.
import { describe, expect, it } from 'vitest'
import { cairo } from '../content/cairo.ts'
import { cairoMapa, CAIRO_NOMES } from '../content/cairo-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { capituloAtual, choose, has, matchChoice, newGame, objectivePos, openDialogNode, sayFree, step, visibleChoices, type Game } from './game.ts'
import { answerKey } from './casamento.ts'
import { lerCaderno, proximoObjetivo } from './caderno.ts'
import { conferirNorte } from './curriculo.ts'
import { substituiCena } from './conversa/gatilho.ts'
import { runBot } from './bot.ts'
import { gainXp } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'

const npcs = cairo.npcs
const npc = (id: string) => npcs.find(n => n.id === id)!
const base = npcs.flatMap(n => n.done ? [n.done] : [])
const fios = cairo.fios!
const casos = [
  ['amira_fanus', 'amira', [], 'dikka:hoda'],
  ['hoda_fanus', 'hoda', ['fanus:amira'], 'dikka:hoda'],
  ['omar_fanus', 'omar', ['fanus:amira', 'fanus:hoda'], 'dikka:amira'],
  ['hoda_dikka', 'hoda', ['fanus:hoda'], 'fanus:amira'],
  ['omar_dikka', 'omar', ['dikka:hoda'], 'fanus:amira'],
  ['amira_dikka', 'amira', ['dikka:hoda', 'dikka:omar'], 'fanus:omar'],
] as const
function jogo(level: Level, flags: readonly string[] = base, mem?: SavedState) {
  const g = newGame(cairo, cairoMapa, level, mem
    ? { hero: mem.hero, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.cairo, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, id: string, node: string) {
  g.state.player = { x: npc(id).at.x + 8, z: npc(id).at.z + 8 }
  step(g, .1)
  g.state.player = { ...npc(id).at }
  g.state.target = null
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, .1)
  expect(g.state.node).toBe(node)
}
const cad = (g: Game) => lerCaderno(fios, c => has(g.state, c))
const ganhos = (g: Game) => ({ level: g.state.hero.level, xp: g.state.hero.xp, cultura: g.state.hero.stats.cultura, friends: { ...g.state.hero.friends } })
const certa = (g: Game) => visibleChoices(g).find(c => c.ok && !c.info)!
function visita(g: Game) {
  const mem = loadSavedMemory(null, 10_000)
  captureMemory(mem, g, true)
  return jogo(g.state.level, [], resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo'))
}
describe.each(LEVELS)('Cairo revisão %s', level => {
  it.each(casos)('%s: variantes autorais antes e depois de errar, cópia não conta', (node, id, flags, eco) => {
    const d = cairo.dialog[level][node]
    const c = d.choices.find(x => x.ok && !x.info)!
    const errada = d.choices.find(x => !x.ok)!
    const info = d.choices.find(x => x.info)!
    expect(c.producoes!.filter(p => /\p{Script=Arabic}/u.test(p)).length).toBeGreaterThanOrEqual(2)
    for (const p of errada.producoes ?? []) expect(matchChoice(p, d.choices, 'arz'), p).toBe(errada)
    for (const p of info.producoes ?? []) expect(matchChoice(p, d.choices, 'arz'), p).toBe(info)
    const curiosidade = jogo(level, [...base, ...flags, eco])
    chegar(curiosidade, id, node)
    const antesInfo = curiosidade.state.flags.slice()
    expect(sayFree(curiosidade, info.de)).toBe(info)
    expect(curiosidade.state.node).toBe(node)
    expect(curiosidade.state.flags).toEqual(antesInfo)
    for (const depois of [false, true]) {
      for (const p of c.producoes ?? []) {
        const g = jogo(level, [...base, ...flags, eco])
        chegar(g, id, node)
        if (depois) {
          const antes = ganhos(g)
          expect(matchChoice(errada.de, visibleChoices(g), 'arz')).toBe(errada)
          expect(sayFree(g, errada.de)).toBe(errada)
          expect(g.state.evidence.at(-1)?.ok).toBe(false)
          expect(g.state.node).toBe(node)
          expect(ganhos(g)).toEqual(antes)
          expect(g.state.shown.some(l => l.de.includes(c.de))).toBe(true)
        }
        expect(matchChoice(p, visibleChoices(g), 'arz'), p).toBe(c)
        expect(sayFree(g, p), p).toBe(c)
        expect(g.state.evidence.at(-1), p).toMatchObject({ ok: true, producaoPropria: true, firstTry: !depois })
      }
    }
    const g = jogo(level)
    expect(openDialogNode(g, node, id)).toBe(true)
    expect(sayFree(g, c.de)).toBe(c)
    expect(g.state.evidence.at(-1)?.producaoPropria).toBe(false)
    const texto = [...d.lines, ...d.choices, ...errada.reply ?? []]
    // Acrescentar apenas o vocativo ou a cortesia ao trecho mostrado não basta.
    const semCortesia = (t: string) => answerKey(t, 'arz')
      .replace(/(?:^| )يا (?:اميره|هدى|عمر|باشا)(?= |$)/gu, ' ')
      .replace(/(?:^| )لو سمحت(?:ي)?(?= |$)/gu, ' ').replace(/ +/g, ' ').trim()
    for (const p of c.producoes ?? []) {
      expect(texto.some(t => answerKey(t.de, 'arz').includes(answerKey(p, 'arz'))), p).toBe(false)
      if (/\p{Script=Arabic}/u.test(p)) {
        const frase = semCortesia(p)
        expect([c, ...errada.reply ?? []].some(t => semCortesia(t.de).includes(frase)), p).toBe(false)
      }
    }
  })
  it.each(casos)('%s: eco exclusivo e glosas', (node, id, _flags, eco) => {
    const d = cairo.dialog[level][node]
    const linha = d.lines.find(l => l.if === eco)!
    expect(d.lines.filter(l => l.if)).toEqual([linha])
    for (const ligada of [false, true]) {
      const outras = fios.flatMap(f => f.etapas.map(e => String(e.feito))).filter(f => f !== eco)
      const g = jogo(level, [...base, ...outras, ...(ligada ? [eco] : [])])
      expect(openDialogNode(g, node, id)).toBe(true)
      expect(g.state.shown.includes(linha)).toBe(ligada)
    }
    for (const l of [...d.lines, ...d.choices, ...d.choices.flatMap(c => c.reply ?? [])]) {
      if ('who' in l) {
        if (id === 'omar') expect(l.pt).not.toMatch(/\bobrigada\b/i)
        else expect(l.pt).not.toMatch(/\bobrigado\b/i)
      }
      if (level !== 'A1') { expect(l.pt).not.toMatch(/[«»]/); continue }
      const rom = l.pt.match(/^«([^»]+)» .+/)?.[1]
      expect(rom, l.de).toBeTruthy()
      expect(rom).not.toMatch(/[jq]/i)
      for (const [ar, lat] of Object.entries({ ج: 'g', ق: 'ʾ', ع: 'ʿ', ح: 'ḥ', ش: 'š', خ: 'x', ص: 'ṣ', ط: 'ṭ', ض: 'ḍ' })) {
        if (l.de.includes(ar)) expect(rom!.toLowerCase(), l.de).toContain(lat)
      }
    }
  })
  it.each([[[3, 0, 1, 2, 4, 5]], [[0, 1, 3, 2, 4, 5]], [[3, 0, 4, 5, 1, 2]]])('percurso %j: salva no meio e fim e impede recompensa repetida', (ordem) => {
    let g = jogo(level)
    expect(cad(g).map(f => f.id)).toEqual(['fanus', 'dikka'])
    const feitas = new Set<string>()
    for (const i of ordem) {
      const [node, id] = casos[i]
      expect(capituloAtual(g.state, npc(id))?.node).toBe(node)
      const pendentes = fios.map(f => f.etapas.find(e => !feitas.has(String(e.feito))))
      const primeiro = pendentes.findIndex(Boolean)
      const atual = pendentes[primeiro]!
      expect(proximoObjetivo(fios, c => has(g.state, c))).toBe(`${fios[primeiro].titulo}: ${atual.objetivo} (${atual.onde})`)
      expect(cad(g).map(f => f.atual?.objetivo)).toEqual(pendentes.map(e => e?.objetivo))
      const pos = objectivePos(g)
      expect(pos).toEqual(npcs.find(n => capituloAtual(g.state, n))?.at)
      chegar(g, id, node)
      const c = certa(g)
      const antesEscolha = ganhos(g)
      const esperado = structuredClone(g.state.hero)
      gainXp(esperado, c.reward!.xp! + 3)
      choose(g, c)
      expect(g.state.node).toBeNull()
      expect(g.state.hero.xp).toBe(esperado.xp)
      expect(g.state.hero.level).toBe(esperado.level)
      expect(g.state.hero.stats.cultura).toBe(antesEscolha.cultura + 1)
      expect(g.state.hero.friends[c.reward!.friend!]).toBe((antesEscolha.friends[c.reward!.friend!] ?? 0) + 1)
      const flag = c.set![0]
      feitas.add(flag)
      expect(g.state.flags).toContain(flag)
      expect(g.state.flags).toContain(c.rewardOnce)
      const antes = ganhos(g)
      g = visita(g)
      expect(ganhos(g)).toEqual(antes)
      expect(g.state.flags).toContain(flag)
      expect(g.state.flags).toContain(c.rewardOnce)
      expect(capituloAtual(g.state, npc(id))?.node).not.toBe(node)
      // Força a reabertura pelo API de nós para testar rewardOnce, não apenas a ocultação do capítulo.
      const flagsAntes = [...g.state.flags]
      expect(openDialogNode(g, node)).toBe(true)
      choose(g, c)
      expect(ganhos(g)).toEqual(antes)
      expect(g.state.flags.filter(f => /^(fanus|dikka):/.test(f))).toEqual(flagsAntes.filter(f => /^(fanus|dikka):/.test(f)))
      expect(cad(g).map(f => f.fechado)).toEqual(fios.map(f => f.etapas.every(e => feitas.has(String(e.feito)))))
    }
    expect(cad(g).map(f => f.fechado)).toEqual([true, true])
    expect(proximoObjetivo(fios, c => has(g.state, c))).toBeNull()
    expect(cad(g).every(f => f.etapas.length === 3 && f.etapas.every(e => e.feita))).toBe(true)
  })
  it('conversa livre e bot preservados', () => {
    const g = jogo(level, [])
    const originais6 = ['hasan', 'karim', 'nadia', 'salma', 'sayyid', 'tarek']
    const promovidos4 = ['amira', 'hoda', 'omar', 'zeinab']
    expect(Object.keys(FICHAS.cairo).sort()).toEqual([...originais6, ...promovidos4].sort())
    for (const id of originais6) {
      expect(npc(id).capitulos ?? []).toEqual([])
      expect(substituiCena(g, id)).toBe(true)
    }
    for (const id of promovidos4) {
      expect(FICHAS.cairo[id].cenaPrimeiro, id).toBe(true)
      expect(substituiCena(g, id, true), id).toBe(false)
    }
    expect(npc('zeinab').capitulos ?? []).toEqual([])
    for (const textoLivre of [false, true]) expect(runBot(jogo(level, []), step, { textoLivre, erros: 1 }).phase).toBe('fim')
  })
})
it('norte do currículo e dois fios sem duplicação', () => {
  expect(conferirNorte(cairo, CURRICULOS.arz)).toEqual([])
  expect(fios.map(f => f.id)).toEqual(['fanus', 'dikka'])
  expect(new Set(fios.flatMap(f => f.etapas.map(e => e.feito))).size).toBe(6)
})

it('a geografia dos recados corresponde ao mapa, não ao sabil nem à estação', () => {
  const qalawun = cairoMapa.boxes.find(b => b.name === CAIRO_NOMES.qalawun)!
  const ahwa = cairoMapa.boxes.find(b => b.name === CAIRO_NOMES.ahwa)!
  const hoda = npc('hoda').at
  expect(hoda.x).toBeGreaterThan(0)
  expect(qalawun.x).toBeLessThan(0)
  expect(ahwa.x).toBeLessThan(0)
  expect(qalawun.z).toBeLessThan(ahwa.z)
  expect(cairoMapa.stations![0].at.z).toBeGreaterThan(ahwa.z)
  const banco = cairoMapa.props.find(p => p.kind === 'banco' && p.x > 0 && p.z < hoda.z && Math.hypot(p.x - hoda.x, p.z - hoda.z) < 6)
  expect(banco).toBeDefined()
  expect(cairo.dialog.A1.hoda_fanus.choices[1].reply![0].pt).toContain('depois da ahwa, do outro lado')
  expect(cairo.dialog.B1.hoda_fanus.choices[1].reply![0].pt).toContain('mesma calçada oeste')
})
