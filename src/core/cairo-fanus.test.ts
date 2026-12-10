// Issue #934: fio `fanus` (A lanterna da mesquita) em Cairo · Shari' al-Muizz. Aceites: percurso completo nos 3
// níveis (Amira → Hoda → Omar), caderno (lerCaderno), errada plausível no índice 0 que reformula com a forma certa,
// curiosidade (info), produção própria real via sayFree nos 3 nós × 3 níveis, convivência paralela com `dikka` em
// qualquer ordem + ecos cruzados (só flags próprias), persistência em captureMemory + resetCityVisit no meio e no fim
// (sem reabrir nem duplicar rewardOnce), romanização cairotina exata no A1 (ج = g, ق = ʾ, sem « nem diacríticos em
// A2/B1), zero fuṣḥā, feminino estrito na Amira e na Hoda, progressão A1→A2→B1, norte do currículo (lacunas
// arz.lex.جامع, arz.lex.جنيه, arz.gram.preposicoes-de-lugar e arz.can.cumprimentar virando `ouve e diz`) e metas
// missoes = 2. Moradores com ficha autoral (hasan, sayyid, salma, nadia, karim, tarek) seguem de nó único.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { rpg } from '../content/rpg.ts'
import { FANUS } from '../content/cairo-fanus.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { lerCaderno } from './caderno.ts'
import { cobertura, conferirNorte, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { medir } from './metas.ts'
import { LEVELS, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => cairo.npcs.find(n => n.id === id)!
const BASE = ['amira:oda', 'hoda:kushari', 'omar:taksi']
const DIKKA_BASE = ['hoda:kushari', 'omar:taksi', 'amira:oda']

const jogo = (level: Level, flags: string[], mem?: SavedState): Game => {
  const g = newGame(cairo, cairoMapa, level, mem
    ? { hero: mem.hero ? { ...mem.hero, city: 'cairo' } : undefined, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.cairo, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }) {
  g.state.player = { x: p.x + 8, z: p.z + 8 }
  step(g, 0.1)
  g.state.player = { ...p }
  g.state.target = null
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
}
const passos = (g: Game) => { for (let i = 0; i < 5; i++) step(g, 1 / 30) }
function dizer(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `"${trecho}" em ${g.state.level}/${g.state.node}`).toBeDefined()
  choose(g, c!)
  passos(g)
}
const fio = (g: Game) => lerCaderno(cairo.fios!, c => has(g.state, c)).find(f => f.id === 'fanus')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, NPC('amira').at)
  expect(g.state.node).toBe('amira_fanus')
  dizer(g, 'ميتين دولار')
  expect(g.state.node).toBe('amira_fanus')
  expect(falas(g)).toMatch(/غالي أوي! آخر كلام مية جنيه/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('fanus:amira')
  expect(fio(g)?.atual?.objetivo).toMatch(/Hoda/)

  chegar(g, NPC('hoda').at)
  expect(g.state.node).toBe('hoda_fanus')
  dizer(g, 'الجامع في المحطة')
  expect(g.state.node).toBe('hoda_fanus')
  expect(falas(g)).toMatch(/الجامع فين؟ جنب القهوة؟/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('fanus:hoda')
  expect(fio(g)?.atual?.objetivo).toMatch(/Omar/)

  chegar(g, NPC('omar').at)
  expect(g.state.node).toBe('omar_fanus')
  dizer(g, 'مع السلامة')
  expect(g.state.node).toBe('omar_fanus')
  expect(falas(g)).toMatch(/السلام عليكم! عايز أروح الجامع/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('fanus:omar')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão fanus: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-fanus.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa e currículo', () => {
    const ids = Object.keys(FANUS.A1).sort()
    expect(ids).toEqual(['amira_fanus', 'hoda_fanus', 'omar_fanus'])
    for (const n of LEVELS) {
      expect(Object.keys(FANUS[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id], `${n} ${id}`).toBe(FANUS[n][id])
        expect(FANUS[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(FANUS[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })

  it('capítulos nos moradores sem ficha (amira, hoda, omar); os 6 com ficha e a zeinab seguem de nó único', () => {
    expect(cairo.npcs.map(n => n.id)).toEqual(['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek', 'zeinab', 'hoda', 'omar', 'amira'])
    const caps: [string, string, string, string][] = [
      ['amira', 'amira_fanus', 'amira:oda', 'fanus:amira'],
      ['hoda', 'hoda_fanus', 'fanus:amira', 'fanus:hoda'],
      ['omar', 'omar_fanus', 'fanus:hoda', 'fanus:omar'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      expect(m.capitulos?.some(c => c.node === node && c.if === iff && c.done === done), id).toBe(true)
    }
    expect(NPC('amira').node).toBe('amira_oda')
    expect(NPC('hoda').node).toBe('hoda_kushari')
    expect(NPC('omar').node).toBe('omar_taksi')
    for (const id of ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek']) expect(NPC(id).capitulos, id).toBeUndefined()
  })

  it('norte: conferirNorte limpo e lacunas do arz passam a ser ditas pelo jogador (ouve e diz)', () => {
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
    for (const id of ['arz.lex.جامع', 'arz.lex.جنيه', 'arz.gram.preposicoes-de-lugar', 'arz.can.cumprimentar', 'arz.can.negociar-no-khan']) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('fanus')), id).toBe(true)
    }
  })

  it('errada no índice 0 reformula com forma certa na boca do morador; curiosidade; saída fechar com producoes e rewardOnce', () => {
    for (const n of LEVELS) for (const id of Object.keys(FANUS[n])) {
      const no = FANUS[n][id]
      expect(no.choices[0].ok, `${n} ${id}`).toBe(false)
      const c = no.choices.find(x => x.ok && !x.info)!
      expect(no.choices.some(x => x.ok && x.info), `${n} ${id}`).toBe(true)
      expect(c.effect).toBe('fechar')
      expect(c.producoes?.length).toBeGreaterThanOrEqual(2)
      expect(c.rewardOnce).toBeTruthy()
      expect(c.reward?.item).toBeUndefined()
      const formas = [...(c.producoes ?? []), c.de]
      const who = id.split('_')[0]
      const boca = (no.choices[0].reply ?? []).filter(l => l.who === who).map(l => l.de).join(' ')
      expect(formas.some(f => boca.includes(f)), `${n} ${id}: ${boca}`).toBe(true)
      expect(no.choices.some(x => x.effect === 'fim')).toBe(false)
    }
  })

  it('nenhuma Line.if usa as flags antigas protegidas (só flags próprias dos fios novos)', () => {
    const ANTIGAS = ['hasan:minen', 'sayyid:ahwa', 'salma:shanta', 'nadia:souk', 'karim:raqam', 'tarek:saydaliyya', 'zeinab:sabil', 'hoda:kushari', 'omar:taksi', 'amira:oda']
    for (const n of LEVELS) for (const [id, no] of Object.entries(FANUS[n])) {
      const conds = [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].flatMap(l => ([] as string[]).concat(l.if ?? []))
      for (const f of ANTIGAS) expect(conds, `${n} ${id}`).not.toContain(f)
    }
  })
})

describe.each(LEVELS)('fio fanus jogado (%s)', level => {
  it('percurso completo: Amira → Hoda → Omar, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Amira/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })

  it('produção própria de verdade: ao menos uma producoes não exibida rende producaoPropria via sayFree', () => {
    const abrir: Record<string, string[]> = {
      amira_fanus: ['amira:oda'],
      hoda_fanus: ['hoda:kushari', 'fanus:amira'],
      omar_fanus: ['omar:taksi', 'fanus:hoda'],
    }
    const npcDe: Record<string, string> = { amira_fanus: 'amira', hoda_fanus: 'hoda', omar_fanus: 'omar' }
    for (const id of Object.keys(FANUS[level])) {
      const c = FANUS[level][id].choices.find(x => x.ok && !x.info)!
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
      expect(livres.some(p => !c.de.includes(p.replace(/[،.!؟]$/u, ''))), `${level} ${id}`).toBe(true)
    }
  })

  it('não disputa o começo: com flags vazias o objetivo é o Ḥasan e nenhum capítulo novo abre', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('hasan').at)
    for (const id of ['amira', 'zeinab', 'omar', 'hoda']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/fanus|dikka/)
  })

  it('convive com o fio dikka em qualquer ordem e os ecos cruzados aparecem', () => {
    const ALL = [...new Set([...BASE, ...DIKKA_BASE])]
    // fanus primeiro, depois dikka
    const g = jogo(level, ALL)
    percurso(g)
    chegar(g, NPC('hoda').at); expect(g.state.node).toBe('hoda_dikka'); certa(g)
    chegar(g, NPC('omar').at); expect(g.state.node).toBe('omar_dikka'); certa(g)
    chegar(g, NPC('amira').at); expect(g.state.node).toBe('amira_dikka'); certa(g)
    const cad = lerCaderno(cairo.fios!, c => has(g.state, c))
    expect(cad.find(f => f.id === 'fanus')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'dikka')?.fechado).toBe(true)

    // dikka primeiro, depois fanus
    const h = jogo(level, ALL)
    chegar(h, NPC('hoda').at); expect(h.state.node).toBe('hoda_dikka'); certa(h)
    chegar(h, NPC('omar').at); expect(h.state.node).toBe('omar_dikka'); certa(h)
    chegar(h, NPC('amira').at); expect(h.state.node).toBe('amira_dikka'); certa(h)
    percurso(h)
    expect(lerCaderno(cairo.fios!, c => has(h.state, c)).filter(f => f.id === 'fanus' || f.id === 'dikka').every(f => f.fechado)).toBe(true)

    // ecos cruzados: amira e hoda lembram dikka:hoda; omar lembra dikka:amira
    const e1 = jogo(level, ['amira:oda', 'dikka:hoda'])
    chegar(e1, NPC('amira').at)
    expect(falas(e1)).toMatch(/هدى.*شنطة/)
    const e2 = jogo(level, ['hoda:kushari', 'fanus:amira', 'dikka:hoda'])
    chegar(e2, NPC('hoda').at)
    expect(falas(e2)).toMatch(/الشنطة.*الدكة/)
    const e3 = jogo(level, ['omar:taksi', 'fanus:hoda', 'dikka:amira'])
    chegar(e3, NPC('omar').at)
    expect(falas(e3)).toMatch(/أميرة.*الشنطة/)
  })

  it('persistência no fim: salvar + resetCityVisit não reabre cenas nem duplica XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['fanus:amira', 'fanus:hoda', 'fanus:omar']))
    expect(capituloAtual(g2.state, NPC('amira'))).toBeNull()
    // na Hoda, `fanus` já fechou; só o fio `dikka` (etapa 1, hoda:kushari) fica disponível
    expect(capituloAtual(g2.state, NPC('hoda'))?.node).toBe('hoda_dikka')
    expect(capituloAtual(g2.state, NPC('omar'))?.node).not.toMatch(/fanus|dikka/)
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })

  it('persistência no meio: etapa 1 guardada leva direto à Hoda sem reabrir Amira nem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('amira').at)
    certa(g1)
    expect(g1.state.flags).toContain('fanus:amira')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('amira'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('hoda'))?.node).toBe('hoda_fanus')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Hoda/)
    chegar(g2, NPC('hoda').at)
    expect(g2.state.node).toBe('hoda_fanus')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
})

describe('fanus: língua cairotina, gênero feminino e progressão A1→A2→B1', () => {
  const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
  const FUSHA = /(?:^|[\s،.!؟])(ماذا|لماذا|هذا|هذه|أريد|ليس|الآن|جدا|أين|كيف)(?=$|[\s،.!؟])/u
  const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length

  it('A1 traz romanização cairotina entre «» (ج = g, ق = ʾ); A2/B1 sem « nem diacríticos; zero fuṣḥā; feminino estrito', () => {
    for (const [de, pt] of pares(FANUS.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
      const gl = g![1].toLowerCase()
      if (/ج/u.test(de)) expect(gl, `${de}: ج = g`).not.toMatch(/j/)
      if (/ق/u.test(de)) expect(gl, `${de}: ق = ʾ`).not.toMatch(/q/)
      expect(frases(g![1]), `${de} ↔ ${g![1]}`).toBe(frases(de))
    }
    for (const n of LEVELS) for (const [de] of pares(FANUS[n])) expect(de, `${n}: fuṣḥā`).not.toMatch(FUSHA)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(FANUS[n])) {
      expect(pt, `${n} ${de}`).not.toContain('«')
      expect(semNomes(pt), `${n} ${de}: diacrítico vazou`).not.toMatch(ROM)
    }
    for (const n of LEVELS) {
      for (const id of ['amira_fanus', 'hoda_fanus']) {
        const no = FANUS[n][id]
        for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
          expect(l.pt, `${n} ${id}: ${l.de}`).not.toMatch(/\bobrigado\b/i)
          if (l.de.includes('شكرا')) expect(l.pt, `${n} ${id}`).toMatch(/\bobrigada\b/i)
        }
      }
    }
  })

  it('progressão A1 → A2 → B1: toda fala de cena e resposta muda entre níveis (exceto modelo قول:/اسأل:)', () => {
    const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u
    for (const id of Object.keys(FANUS.A1)) {
      const falasNivel = (n: Level) => {
        const no = FANUS[n][id]
        return [...no.lines.map(l => l.de), ...no.choices.flatMap(c => (c.reply ?? []).map(l => l.de))]
      }
      const [a1, a2, b1] = LEVELS.map(falasNivel)
      expect(a2.length, id).toBe(a1.length)
      expect(b1.length, id).toBe(a1.length)
      a1.forEach((t, i) => {
        if (MODELO.test(t) && MODELO.test(a2[i]) && MODELO.test(b1[i])) return
        expect(a2[i], `${id} #${i}: A2 copia A1`).not.toBe(t)
        expect(b1[i], `${id} #${i}: B1 copia A2`).not.toBe(a2[i])
      })
    }
  })

  it('metas: ao menos 2 missões no Cairo, 10 moradores, 10 conversa livre, memória guarda fanus: e dikka:', () => {
    const md = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    expect(md.missoes).toBeGreaterThanOrEqual(2)
    expect(md.npcs).toBe(10)
    expect(md.conversa).toBe(10)
    expect(cairo.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['fanus', 'dikka']))
    expect(cairo.memoria).toEqual(expect.arrayContaining(['fanus:', 'dikka:']))
  })
})
