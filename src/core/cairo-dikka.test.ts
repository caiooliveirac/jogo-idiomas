// Issue #934: fio `dikka` (A bolsa no banco) em Cairo · Shari' al-Muizz. Aceites: percurso completo nos 3 níveis
// (Hoda → Omar → Amira), caderno (lerCaderno), errada plausível no índice 0 que reformula com a forma certa
// (contraste بنك × دكة), curiosidade (info), produção própria real via sayFree nos 3 nós × 3 níveis, convivência
// paralela com `fanus` em qualquer ordem + ecos cruzados (só flags próprias), persistência em captureMemory +
// resetCityVisit no meio e no fim (sem reabrir nem duplicar rewardOnce), romanização cairotina exata no A1
// (ج = g, ق = ʾ, sem « nem diacríticos em A2/B1), zero fuṣḥā, feminino estrito na Hoda e na Amira, progressão
// A1→A2→B1, norte do currículo (lacunas arz.lex.شنطة, arz.lex.دكة, arz.gram.preposicoes-de-lugar e
// arz.can.cumprimentar virando `ouve e diz`) e metas missoes = 2.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { rpg } from '../content/rpg.ts'
import { DIKKA } from '../content/cairo-dikka.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { lerCaderno } from './caderno.ts'
import { cobertura, conferirNorte, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { medir } from './metas.ts'
import { LEVELS, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => cairo.npcs.find(n => n.id === id)!
const BASE = ['hoda:kushari', 'omar:taksi', 'amira:oda']
const FANUS_BASE = ['amira:oda', 'hoda:kushari', 'omar:taksi']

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
const fio = (g: Game) => lerCaderno(cairo.fios!, c => has(g.state, c)).find(f => f.id === 'dikka')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, NPC('hoda').at)
  expect(g.state.node).toBe('hoda_dikka')
  dizer(g, 'الشنطة في البنك')
  expect(g.state.node).toBe('hoda_dikka')
  expect(falas(g)).toMatch(/الشنطة على الدكة، جنب الكشري/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('dikka:hoda')
  expect(fio(g)?.atual?.objetivo).toMatch(/Omar/)

  chegar(g, NPC('omar').at)
  expect(g.state.node).toBe('omar_dikka')
  dizer(g, 'عايز تذكرة')
  expect(g.state.node).toBe('omar_dikka')
  expect(falas(g)).toMatch(/صباح الخير! عندي الشنطة من على الدكة/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('dikka:omar')
  expect(fio(g)?.atual?.objetivo).toMatch(/Amira/)

  chegar(g, NPC('amira').at)
  expect(g.state.node).toBe('amira_dikka')
  dizer(g, 'على الدكة في الشارع')
  expect(g.state.node).toBe('amira_dikka')
  expect(falas(g)).toMatch(/مفيش مشكلة! الشنطة على الترابيزة في الأوضة/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('dikka:amira')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão dikka: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-dikka.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa e currículo', () => {
    const ids = Object.keys(DIKKA.A1).sort()
    expect(ids).toEqual(['amira_dikka', 'hoda_dikka', 'omar_dikka'])
    for (const n of LEVELS) {
      expect(Object.keys(DIKKA[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id], `${n} ${id}`).toBe(DIKKA[n][id])
        expect(DIKKA[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(DIKKA[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })

  it('capítulos nos moradores sem ficha (hoda, omar, amira); os 6 com ficha seguem de nó único', () => {
    const caps: [string, string, string, string][] = [
      ['hoda', 'hoda_dikka', 'hoda:kushari', 'dikka:hoda'],
      ['omar', 'omar_dikka', 'dikka:hoda', 'dikka:omar'],
      ['amira', 'amira_dikka', 'dikka:omar', 'dikka:amira'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      expect(m.capitulos?.some(c => c.node === node && c.if === iff && c.done === done), id).toBe(true)
    }
    expect(NPC('hoda').node).toBe('hoda_kushari')
    expect(NPC('omar').node).toBe('omar_taksi')
    expect(NPC('amira').node).toBe('amira_oda')
    for (const id of ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek']) expect(NPC(id).capitulos, id).toBeUndefined()
  })

  it('norte: conferirNorte limpo e lacunas do arz (شنطة, دكة, preposicoes-de-lugar, cumprimentar) viram ouve e diz', () => {
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
    for (const id of ['arz.lex.شنطة', 'arz.lex.دكة', 'arz.gram.preposicoes-de-lugar', 'arz.can.cumprimentar']) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('dikka')), id).toBe(true)
    }
  })

  it('errada no índice 0 reformula com forma certa na boca do morador; curiosidade; saída fechar com producoes e rewardOnce', () => {
    for (const n of LEVELS) for (const id of Object.keys(DIKKA[n])) {
      const no = DIKKA[n][id]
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
    for (const n of LEVELS) for (const [id, no] of Object.entries(DIKKA[n])) {
      const conds = [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].flatMap(l => ([] as string[]).concat(l.if ?? []))
      for (const f of ANTIGAS) expect(conds, `${n} ${id}`).not.toContain(f)
    }
  })
})

describe.each(LEVELS)('fio dikka jogado (%s)', level => {
  it('percurso completo: Hoda → Omar → Amira, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Hoda/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })

  it('produção própria de verdade: ao menos uma producoes não exibida rende producaoPropria via sayFree', () => {
    const abrir: Record<string, string[]> = {
      hoda_dikka: ['hoda:kushari'],
      omar_dikka: ['omar:taksi', 'dikka:hoda'],
      amira_dikka: ['amira:oda', 'dikka:omar'],
    }
    const npcDe: Record<string, string> = { hoda_dikka: 'hoda', omar_dikka: 'omar', amira_dikka: 'amira' }
    for (const id of Object.keys(DIKKA[level])) {
      const c = DIKKA[level][id].choices.find(x => x.ok && !x.info)!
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
    for (const id of ['hoda', 'omar', 'amira']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/dikka|fanus/)
  })

  it('convive com o fio fanus e os ecos cruzados aparecem', () => {
    const ALL = [...new Set([...BASE, ...FANUS_BASE])]
    const g = jogo(level, ALL)
    percurso(g)
    chegar(g, NPC('amira').at); expect(g.state.node).toBe('amira_fanus'); certa(g)
    chegar(g, NPC('hoda').at); expect(g.state.node).toBe('hoda_fanus'); certa(g)
    chegar(g, NPC('omar').at); expect(g.state.node).toBe('omar_fanus'); certa(g)
    expect(lerCaderno(cairo.fios!, c => has(g.state, c)).filter(f => f.id === 'fanus' || f.id === 'dikka').every(f => f.fechado)).toBe(true)

    // ecos cruzados: hoda e omar lembram fanus:amira; amira lembra fanus:omar
    const e1 = jogo(level, ['hoda:kushari', 'fanus:amira', 'fanus:hoda'])
    chegar(e1, NPC('hoda').at)
    expect(e1.state.node).toBe('hoda_dikka')
    expect(falas(e1)).toMatch(/فانوس.*جامع/)
    const e2 = jogo(level, ['omar:taksi', 'dikka:hoda', 'fanus:amira'])
    chegar(e2, NPC('omar').at)
    expect(e2.state.node).toBe('omar_dikka')
    expect(falas(e2)).toMatch(/أميرة.*جامع قلاوون/)
    const e3 = jogo(level, ['amira:oda', 'dikka:omar', 'fanus:omar'])
    chegar(e3, NPC('amira').at)
    expect(falas(e3)).toMatch(/عمر.*الفانوس/)
  })

  it('persistência no fim: salvar + resetCityVisit não reabre dikka nem duplica XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['dikka:hoda', 'dikka:omar', 'dikka:amira']))
    expect(capituloAtual(g2.state, NPC('hoda'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('omar'))?.node).not.toMatch(/fanus|dikka/)
    // na Amira, `dikka` já fechou; só o fio `fanus` (etapa 1, amira:oda) fica disponível
    expect(capituloAtual(g2.state, NPC('amira'))?.node).toBe('amira_fanus')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })

  it('persistência no meio: etapa 1 guardada leva direto ao Omar sem reabrir Hoda nem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('hoda').at)
    certa(g1)
    expect(g1.state.flags).toContain('dikka:hoda')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('hoda'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('omar'))?.node).toBe('omar_dikka')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Omar/)
    chegar(g2, NPC('omar').at)
    expect(g2.state.node).toBe('omar_dikka')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
})

describe('dikka: língua cairotina, gênero feminino e progressão A1→A2→B1', () => {
  const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
  const FUSHA = /(?:^|[\s،.!؟])(ماذا|لماذا|هذا|هذه|أريد|ليس|الآن|جدا|أين|كيف)(?=$|[\s،.!؟])/u
  const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length

  it('A1 traz romanização cairotina entre «» (ج = g, ق = ʾ); A2/B1 sem « nem diacríticos; zero fuṣḥā; feminino estrito', () => {
    for (const [de, pt] of pares(DIKKA.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
      const gl = g![1].toLowerCase()
      if (/ج/u.test(de)) expect(gl, `${de}: ج = g`).not.toMatch(/j/)
      if (/ق/u.test(de)) expect(gl, `${de}: ق = ʾ`).not.toMatch(/q/)
      expect(frases(g![1]), `${de} ↔ ${g![1]}`).toBe(frases(de))
    }
    for (const n of LEVELS) for (const [de] of pares(DIKKA[n])) expect(de, `${n}: fuṣḥā`).not.toMatch(FUSHA)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(DIKKA[n])) {
      expect(pt, `${n} ${de}`).not.toContain('«')
      expect(semNomes(pt), `${n} ${de}: diacrítico vazou`).not.toMatch(ROM)
    }
    for (const n of LEVELS) {
      for (const id of ['hoda_dikka', 'amira_dikka']) {
        const no = DIKKA[n][id]
        for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
          expect(l.pt, `${n} ${id}: ${l.de}`).not.toMatch(/\bobrigado\b/i)
          if (l.de.includes('شكرا')) expect(l.pt, `${n} ${id}`).toMatch(/\bobrigada\b/i)
        }
      }
      expect(DIKKA[n].amira_dikka.lines.some(l => l.de.includes('آسفة')), `${n} أميرة: آسفة`).toBe(true)
    }
  })

  it('progressão A1 → A2 → B1: toda fala de cena e resposta muda entre níveis (exceto modelo قول:/اسأل:)', () => {
    const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u
    for (const id of Object.keys(DIKKA.A1)) {
      const falasNivel = (n: Level) => {
        const no = DIKKA[n][id]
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

  it('metas: ao menos 2 missões no Cairo, sem alterar os demais eixos', () => {
    const md = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    expect(md.missoes).toBeGreaterThanOrEqual(2)
    expect(md.npcs).toBe(10)
    expect(md.conversa).toBe(10)
    expect(md.desafios).toBe(cairo.challenges?.length ?? 0)
  })
})
