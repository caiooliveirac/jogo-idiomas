// Issue #975: fio `roshitta` (A receita da Sitt Zeinab) em Cairo · Shari' al-Muizz. Aceites: percurso completo nos 3
// níveis (Zeinab → Hoda → Amira), caderno (lerCaderno), errada plausível no índice 0 que reformula com a forma certa,
// curiosidade (info), produção própria real via sayFree nos 3 nós × 3 níveis (antes e depois de errar, sem cópia),
// convivência paralela com `fanus`, `dikka` e `kora` em ordens distintas + ecos cruzados (só flags próprias),
// persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar rewardOnce), romanização
// cairotina exata no A1 (ج = g, ق = ʾ, sem « nem diacríticos em A2/B1), zero fuṣḥā, feminino estrito na Zeinab, na
// Hoda e na Amira, progressão A1→A2→B1, norte do currículo (arz.lex.روشتة e arz.lex.كورة em `ouve e diz`, 0 `só ouve`
// e 0 `falta` em curriculoArz) e metas missoes >= 4 sem `cairo-missoes-4` em faltas().
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { rpg } from '../content/rpg.ts'
import { ROSHITTA } from '../content/cairo-roshitta.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { lerCaderno } from './caderno.ts'
import { answerKey } from './casamento.ts'
import { cobertura, conferirNorte, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, has, matchChoice, newGame, objectivePos, openDialogNode, sayFree, step, visibleChoices, type Game } from './game.ts'
import { faltas, medir } from './metas.ts'
import { LEVELS, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => cairo.npcs.find(n => n.id === id)!
const BASE = ['zeinab:sabil', 'hoda:kushari', 'amira:oda']
const ALL_BASE = ['zeinab:sabil', 'hoda:kushari', 'omar:taksi', 'amira:oda']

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
const fio = (g: Game) => lerCaderno(cairo.fios!, c => has(g.state, c)).find(f => f.id === 'roshitta')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, NPC('zeinab').at)
  expect(g.state.node).toBe('zeinab_roshitta')
  dizer(g, 'عايز دوا من البنك')
  expect(g.state.node).toBe('zeinab_roshitta')
  expect(falas(g)).toMatch(/آسف! حجيب الروشتة من عند هدى/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('roshitta:zeinab')
  expect(fio(g)?.atual?.objetivo).toMatch(/Hoda/)

  chegar(g, NPC('hoda').at)
  expect(g.state.node).toBe('hoda_roshitta')
  dizer(g, 'طبق كشري بس')
  expect(g.state.node).toBe('hoda_roshitta')
  expect(falas(g)).toMatch(/فين الروشتة؟ وأروح لأميرة إزاي؟/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('roshitta:hoda')
  expect(fio(g)?.atual?.objetivo).toMatch(/Amira/)

  chegar(g, NPC('amira').at)
  expect(g.state.node).toBe('amira_roshitta')
  dizer(g, 'عايز قهوة')
  expect(g.state.node).toBe('amira_roshitta')
  expect(falas(g)).toMatch(/اتفضلي الروشتة! ومفيش مشكلة، عايز مية/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('roshitta:amira')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão roshitta: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-roshitta.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa e currículo', () => {
    const ids = Object.keys(ROSHITTA.A1).sort()
    expect(ids).toEqual(['amira_roshitta', 'hoda_roshitta', 'zeinab_roshitta'])
    for (const n of LEVELS) {
      expect(Object.keys(ROSHITTA[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id], `${n} ${id}`).toBe(ROSHITTA[n][id])
        expect(ROSHITTA[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(ROSHITTA[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })

  it('capítulos nos moradores derivados (zeinab, hoda, amira) com continuações antes de inícios; os 6 com ficha seguem de nó único', () => {
    expect(cairo.npcs.map(n => n.id)).toEqual(['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek', 'zeinab', 'hoda', 'omar', 'amira'])
    const caps: [string, string, string, string][] = [
      ['zeinab', 'zeinab_roshitta', 'zeinab:sabil', 'roshitta:zeinab'],
      ['hoda', 'hoda_roshitta', 'roshitta:zeinab', 'roshitta:hoda'],
      ['amira', 'amira_roshitta', 'roshitta:hoda', 'roshitta:amira'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      expect(m.capitulos?.some(c => c.node === node && c.if === iff && c.done === done), id).toBe(true)
    }
    expect(NPC('zeinab').node).toBe('zeinab_sabil')
    expect(NPC('hoda').node).toBe('hoda_kushari')
    expect(NPC('amira').node).toBe('amira_oda')
    for (const id of ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek']) expect(NPC(id).capitulos, id).toBeUndefined()
    // continuações dos fios 1–4 vêm antes do início base nos 4 moradores derivados (lotes posteriores seguem depois)
    const FIOS_1_4 = /^(fanus|dikka|roshitta|kora):/
    for (const id of ['zeinab', 'hoda', 'omar', 'amira']) {
      const m = NPC(id)
      const baseFlag = m.done
      const idxBase = m.capitulos!.findIndex(c => c.if === baseFlag)
      expect(idxBase, id).toBeGreaterThanOrEqual(0)
      m.capitulos!.forEach((c, idx) => {
        if (FIOS_1_4.test(String(c.if))) expect(idx, `${id} ${c.node}`).toBeLessThan(idxBase)
        if (idx > idxBase) {
          // Lotes seguintes têm sua própria flag de conclusão; não podem esconder um capítulo antigo.
          expect(c.done, `${id} ${c.node}`).not.toMatch(FIOS_1_4)
        }
      })
    }
  })

  it('norte: conferirNorte limpo, arz.lex.روشتة e arz.lex.كورة viram ouve e diz e curriculoArz fica com 0 falta e 0 só ouve', () => {
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    const list = cobertura(CURRICULOS.arz, trechosDaCidade(cairo))
    const cob = new Map(list.map(c => [c.item, c]))
    expect(cob.get('arz.lex.روشتة')?.jogadorDiz).toBe(true)
    expect(cob.get('arz.lex.روشتة')?.onde.some(o => o.includes('roshitta'))).toBe(true)
    expect(cob.get('arz.lex.كورة')?.jogadorDiz).toBe(true)
    for (const id of ['arz.lex.صيدلية', 'arz.lex.دوا', 'arz.lex.مية', 'arz.can.perguntar-por-servicos', 'arz.gram.fih', 'arz.can.perguntar-caminho', 'arz.gram.imperativo', 'arz.can.visitar-e-convidar', 'arz.can.oferecer-e-aceitar', 'arz.can.cumprimentar']) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
    }
    const mensuraveis = list.filter(c => !c.semForma)
    expect(mensuraveis.filter(c => c.onde.length === 0)).toEqual([])
    expect(mensuraveis.filter(c => c.onde.length > 0 && !c.jogadorDiz)).toEqual([])
  })

  it('errada no índice 0 reformula com forma certa na boca do morador; curiosidade; saída fechar com producoes e rewardOnce', () => {
    for (const n of LEVELS) for (const id of Object.keys(ROSHITTA[n])) {
      const no = ROSHITTA[n][id]
      expect(no.choices[0].ok, `${n} ${id}`).toBe(false)
      const c = no.choices.find(x => x.ok && !x.info)!
      expect(no.choices.some(x => x.ok && x.info), `${n} ${id}`).toBe(true)
      expect(c.effect).toBe('fechar')
      expect(c.producoes?.length).toBeGreaterThanOrEqual(2)
      expect(c.producoes!.filter(p => /\p{Script=Arabic}/u.test(p)).length).toBeGreaterThanOrEqual(2)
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
    for (const n of LEVELS) for (const [id, no] of Object.entries(ROSHITTA[n])) {
      const conds = [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].flatMap(l => ([] as string[]).concat(l.if ?? []))
      for (const f of ANTIGAS) expect(conds, `${n} ${id}`).not.toContain(f)
    }
  })
})

describe.each(LEVELS)('fio roshitta jogado (%s)', level => {
  it('percurso completo: Zeinab → Hoda → Amira, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Zeinab/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })

  it('produção própria de verdade: todas as producoes rendem producaoPropria antes e depois de errar, sem cópia', () => {
    const abrir: Record<string, string[]> = {
      zeinab_roshitta: ['zeinab:sabil'],
      hoda_roshitta: ['hoda:kushari', 'roshitta:zeinab'],
      amira_roshitta: ['amira:oda', 'roshitta:hoda'],
    }
    const npcDe: Record<string, string> = { zeinab_roshitta: 'zeinab', hoda_roshitta: 'hoda', amira_roshitta: 'amira' }
    const semCortesia = (t: string) => answerKey(t, 'arz')
      .replace(/(?:^| )يا (?:ست )?(?:زينب|اميره|هدى|عمر|باشا)(?= |$)/gu, ' ')
      .replace(/(?:^| )لو سمحت(?:ي)?(?= |$)/gu, ' ').replace(/ +/g, ' ').trim()
    for (const id of Object.keys(ROSHITTA[level])) {
      const d = ROSHITTA[level][id]
      const c = d.choices.find(x => x.ok && !x.info)!
      const errada = d.choices[0]
      const infoChoice = d.choices.find(x => x.info)!
      for (const p of errada.producoes ?? []) expect(matchChoice(p, d.choices, 'arz'), p).toBe(errada)
      for (const p of infoChoice.producoes ?? []) expect(matchChoice(p, d.choices, 'arz'), p).toBe(infoChoice)
      const texto = [...d.lines, ...d.choices, ...errada.reply ?? []]
      for (const p of c.producoes ?? []) {
        expect(texto.some(t => answerKey(t.de, 'arz').includes(answerKey(p, 'arz'))), p).toBe(false)
        if (/\p{Script=Arabic}/u.test(p)) {
          const frase = semCortesia(p)
          expect([c, ...errada.reply ?? []].some(t => semCortesia(t.de).includes(frase)), p).toBe(false)
        }
        for (const depois of [false, true]) {
          const g = jogo(level, abrir[id])
          chegar(g, NPC(npcDe[id]).at)
          expect(g.state.node, `${level} ${id}`).toBe(id)
          if (depois) expect(sayFree(g, errada.de)).toBe(errada)
          expect(sayFree(g, p), `${level} ${id} "${p}" depois=${depois}`).toBe(c)
          expect(g.state.evidence.at(-1), `${level} ${id} "${p}"`).toMatchObject({ ok: true, producaoPropria: true, firstTry: !depois })
        }
      }
    }
  })

  it('não disputa o começo: com flags vazias o objetivo é o Ḥasan e nenhum capítulo de fio abre', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('hasan').at)
    for (const id of ['zeinab', 'hoda', 'omar', 'amira']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/fanus|dikka|roshitta|kora/)
  })

  it('convive em paralelo com fanus, dikka e kora em ordens distintas e ecos cruzados aparecem', () => {
    // Ordem A: roshitta → kora → fanus → dikka
    const g = jogo(level, ALL_BASE)
    percurso(g)
    chegar(g, NPC('omar').at); expect(g.state.node).toBe('omar_kora'); certa(g)
    chegar(g, NPC('zeinab').at); expect(g.state.node).toBe('zeinab_kora'); certa(g)
    chegar(g, NPC('hoda').at); expect(g.state.node).toBe('hoda_kora'); certa(g)
    chegar(g, NPC('amira').at); expect(g.state.node).toBe('amira_fanus'); certa(g)
    chegar(g, NPC('hoda').at); expect(g.state.node).toBe('hoda_fanus'); certa(g)
    chegar(g, NPC('omar').at); expect(g.state.node).toBe('omar_fanus'); certa(g)
    chegar(g, NPC('hoda').at); expect(g.state.node).toBe('hoda_dikka'); certa(g)
    chegar(g, NPC('omar').at); expect(g.state.node).toBe('omar_dikka'); certa(g)
    chegar(g, NPC('amira').at); expect(g.state.node).toBe('amira_dikka'); certa(g)
    const cadG = lerCaderno(cairo.fios!, c => has(g.state, c)).filter(f => ['fanus', 'dikka', 'roshitta', 'kora'].includes(f.id))
    expect(cadG.every(f => f.fechado)).toBe(true)

    // Ordem B: intercalado kora + roshitta
    const h = jogo(level, ALL_BASE)
    chegar(h, NPC('omar').at); expect(h.state.node).toBe('omar_kora'); certa(h)
    chegar(h, NPC('zeinab').at); expect(h.state.node).toBe('zeinab_kora'); certa(h) // continuação vence início roshitta
    chegar(h, NPC('zeinab').at); expect(h.state.node).toBe('zeinab_roshitta'); certa(h)
    chegar(h, NPC('hoda').at); expect(h.state.node).toBe('hoda_roshitta'); certa(h)
    chegar(h, NPC('hoda').at); expect(h.state.node).toBe('hoda_kora'); certa(h)
    chegar(h, NPC('amira').at); expect(h.state.node).toBe('amira_roshitta'); certa(h)
    const cadH = lerCaderno(cairo.fios!, c => has(h.state, c))
    expect(cadH.find(f => f.id === 'roshitta')?.fechado).toBe(true)
    expect(cadH.find(f => f.id === 'kora')?.fechado).toBe(true)

    // Ecos cruzados exclusivos de kora dentro de roshitta
    const e1 = jogo(level, ['zeinab:sabil', 'kora:omar', 'kora:zeinab'])
    chegar(e1, NPC('zeinab').at)
    expect(e1.state.node).toBe('zeinab_roshitta')
    expect(falas(e1)).toMatch(/عمر.*كورة/)
    const e2 = jogo(level, ['hoda:kushari', 'roshitta:zeinab', 'kora:zeinab'])
    chegar(e2, NPC('hoda').at)
    expect(e2.state.node).toBe('hoda_roshitta')
    expect(falas(e2)).toMatch(/زينب.*كورة|الولاد/)
    const e3 = jogo(level, ['amira:oda', 'roshitta:hoda', 'kora:hoda'])
    chegar(e3, NPC('amira').at)
    expect(e3.state.node).toBe('amira_roshitta')
    expect(falas(e3)).toMatch(/كورة.*هدى|الكورة.*هدى/)
  })

  it('persistência no fim: salvar + resetCityVisit não reabre roshitta nem duplica XP mesmo forçando nó', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['roshitta:zeinab', 'roshitta:hoda', 'roshitta:amira']))
    expect(capituloAtual(g2.state, NPC('zeinab'))?.node).not.toBe('zeinab_roshitta')
    expect(capituloAtual(g2.state, NPC('hoda'))?.node).not.toBe('hoda_roshitta')
    expect(capituloAtual(g2.state, NPC('amira'))?.node).not.toBe('amira_roshitta')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
    // Reabertura forçada não duplica XP (rewardOnce)
    expect(openDialogNode(g2, 'amira_roshitta', 'amira')).toBe(true)
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp)
  })

  it('persistência no meio: etapa 1 guardada leva direto à Hoda sem reabrir Zeinab nem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('zeinab').at)
    certa(g1)
    expect(g1.state.flags).toContain('roshitta:zeinab')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('zeinab'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('hoda'))?.node).toBe('hoda_roshitta')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Hoda/)
    chegar(g2, NPC('hoda').at)
    expect(g2.state.node).toBe('hoda_roshitta')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
})

describe('roshitta: língua cairotina, gênero feminino e progressão A1→A2→B1', () => {
  const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
  const FUSHA = /(?:^|[\s،.!؟])(ماذا|لماذا|هذا|هذه|أريد|ليس|الآن|جدا|أين|كيف)(?=$|[\s،.!؟])/u
  const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length

  it('A1 traz romanização cairotina entre «» (ج = g, ق = ʾ, ع/ح/ش/خ/ص/ط/ض/غ); A2/B1 sem « nem diacríticos; zero fuṣḥā; feminino estrito', () => {
    for (const [de, pt] of pares(ROSHITTA.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
      const gl = g![1].toLowerCase()
      expect(gl, `${de}: j/q proibido`).not.toMatch(/[jq]/)
      for (const [ar, lat] of Object.entries({ ج: 'g', ق: 'ʾ', ع: 'ʿ', ح: 'ḥ', ش: 'š', خ: 'x', ص: 'ṣ', ط: 'ṭ', ض: 'ḍ', غ: 'ġ' })) {
        if (de.includes(ar)) expect(gl, `${de} → ${g![1]} (${ar}→${lat})`).toContain(lat)
      }
      expect(frases(g![1]), `${de} ↔ ${g![1]}`).toBe(frases(de))
    }
    for (const n of LEVELS) for (const [de] of pares(ROSHITTA[n])) expect(de, `${n}: fuṣḥā`).not.toMatch(FUSHA)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(ROSHITTA[n])) {
      expect(pt, `${n} ${de}`).not.toContain('«')
      expect(semNomes(pt), `${n} ${de}: diacrítico vazou`).not.toMatch(ROM)
    }
    for (const n of LEVELS) {
      for (const id of ['zeinab_roshitta', 'hoda_roshitta', 'amira_roshitta']) {
        const no = ROSHITTA[n][id]
        for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
          expect(l.pt, `${n} ${id}: ${l.de}`).not.toMatch(/\bobrigado\b/i)
          if (l.de.includes('شكرا')) expect(l.pt, `${n} ${id}`).toMatch(/\bobrigada\b/i)
        }
      }
    }
  })

  it('progressão A1 → A2 → B1: toda fala de cena e resposta muda entre níveis (exceto modelo قول:/اسأل:)', () => {
    const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u
    for (const id of Object.keys(ROSHITTA.A1)) {
      const falasNivel = (n: Level) => {
        const no = ROSHITTA[n][id]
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

  it('metas: Cairo chega a >= 4 missões sem cairo-missoes-4 em faltas(), preservando os demais eixos', () => {
    const md = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    expect(md.missoes).toBeGreaterThanOrEqual(4)
    expect(md.npcs).toBe(10)
    expect(md.conversa).toBe(10) // #819: amira, hoda, omar e zeinab ganharam ficha autoral (cenaPrimeiro)
    expect(cairo.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['fanus', 'dikka', 'roshitta', 'kora']))
    expect(cairo.memoria).toEqual(expect.arrayContaining(['roshitta:', 'kora:']))
    const fila = faltas('cairo', cairo.name, md)
    expect(fila.some(f => f.id === 'cairo-missoes-4')).toBe(false)
  })
})
