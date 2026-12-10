// Issue #975: fio `kora` (A bola da rua) em Cairo · Shari' al-Muizz. Aceites: percurso completo nos 3 níveis
// (Omar → Zeinab → Hoda), caderno (lerCaderno), errada plausível no índice 0 que reformula com a forma certa,
// curiosidade (info), produção própria real via sayFree nos 3 nós × 3 níveis (antes e depois de errar, sem cópia),
// convivência paralela com `fanus`, `dikka` e `roshitta` em ordens distintas + ecos cruzados (só flags próprias),
// persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar rewardOnce), romanização
// cairotina exata no A1 (ج = g, ق = ʾ, sem « nem diacríticos em A2/B1), zero fuṣḥā, masculino no Omar e feminino
// estrito na Zeinab e na Hoda, progressão A1→A2→B1, norte do currículo (arz.lex.كورة e arz.lex.روشتة em `ouve e diz`,
// 0 `só ouve` e 0 `falta` em curriculoArz) e metas missoes >= 4 sem `cairo-missoes-4` em faltas().
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { rpg } from '../content/rpg.ts'
import { KORA } from '../content/cairo-kora.ts'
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
const BASE = ['omar:taksi', 'zeinab:sabil', 'hoda:kushari']
const ALL_BASE = ['omar:taksi', 'zeinab:sabil', 'hoda:kushari', 'amira:oda']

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
const fio = (g: Game) => lerCaderno(cairo.fios!, c => has(g.state, c)).find(f => f.id === 'kora')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, NPC('omar').at)
  expect(g.state.node).toBe('omar_kora')
  dizer(g, 'عايز تذكرة')
  expect(g.state.node).toBe('omar_kora')
  expect(falas(g)).toMatch(/إزيك! الكورة دي للعب في الشارع؟/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('kora:omar')
  expect(fio(g)?.atual?.objetivo).toMatch(/Zeinab/)

  chegar(g, NPC('zeinab').at)
  expect(g.state.node).toBe('zeinab_kora')
  dizer(g, 'بكام الكورة')
  expect(g.state.node).toBe('zeinab_kora')
  expect(falas(g)).toMatch(/أروح لهدى بالكورة إزاي؟ أمشي على طول؟/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('kora:zeinab')
  expect(fio(g)?.atual?.objetivo).toMatch(/Hoda/)

  chegar(g, NPC('hoda').at)
  expect(g.state.node).toBe('hoda_kora')
  dizer(g, 'عايز شاي من هنا')
  expect(g.state.node).toBe('hoda_kora')
  expect(falas(g)).toMatch(/بحب الكورة والكشري، ومابحبش الشاي/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('kora:hoda')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão kora: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-kora.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa e currículo', () => {
    const ids = Object.keys(KORA.A1).sort()
    expect(ids).toEqual(['hoda_kora', 'omar_kora', 'zeinab_kora'])
    for (const n of LEVELS) {
      expect(Object.keys(KORA[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id], `${n} ${id}`).toBe(KORA[n][id])
        expect(KORA[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(KORA[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })

  it('capítulos nos moradores derivados (omar, zeinab, hoda); os 6 com ficha seguem de nó único', () => {
    const caps: [string, string, string, string][] = [
      ['omar', 'omar_kora', 'omar:taksi', 'kora:omar'],
      ['zeinab', 'zeinab_kora', 'kora:omar', 'kora:zeinab'],
      ['hoda', 'hoda_kora', 'kora:zeinab', 'kora:hoda'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      expect(m.capitulos?.some(c => c.node === node && c.if === iff && c.done === done), id).toBe(true)
    }
    expect(NPC('omar').node).toBe('omar_taksi')
    expect(NPC('zeinab').node).toBe('zeinab_sabil')
    expect(NPC('hoda').node).toBe('hoda_kushari')
    for (const id of ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek']) expect(NPC(id).capitulos, id).toBeUndefined()
  })

  it('norte: conferirNorte limpo, arz.lex.كورة vira ouve e diz e reforça os itens do percurso', () => {
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
    expect(cob.get('arz.lex.كورة')?.jogadorDiz).toBe(true)
    expect(cob.get('arz.lex.كورة')?.onde.some(o => o.includes('kora'))).toBe(true)
    for (const id of ['arz.lex.شارع', 'arz.lex.سبيل', 'arz.lex.محطة', 'arz.can.falar-de-gostos', 'arz.gram.negacao-ma-sh', 'arz.can.perguntar-caminho', 'arz.gram.imperativo', 'arz.can.cumprimentar']) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
    }
  })

  it('errada no índice 0 reformula com forma certa na boca do morador; curiosidade; saída fechar com producoes e rewardOnce', () => {
    for (const n of LEVELS) for (const id of Object.keys(KORA[n])) {
      const no = KORA[n][id]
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
    for (const n of LEVELS) for (const [id, no] of Object.entries(KORA[n])) {
      const conds = [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].flatMap(l => ([] as string[]).concat(l.if ?? []))
      for (const f of ANTIGAS) expect(conds, `${n} ${id}`).not.toContain(f)
    }
  })
})

describe.each(LEVELS)('fio kora jogado (%s)', level => {
  it('percurso completo: Omar → Zeinab → Hoda, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Omar/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })

  it('produção própria de verdade: todas as producoes rendem producaoPropria antes e depois de errar, sem cópia', () => {
    const abrir: Record<string, string[]> = {
      omar_kora: ['omar:taksi'],
      zeinab_kora: ['zeinab:sabil', 'kora:omar'],
      hoda_kora: ['hoda:kushari', 'kora:zeinab'],
    }
    const npcDe: Record<string, string> = { omar_kora: 'omar', zeinab_kora: 'zeinab', hoda_kora: 'hoda' }
    const semCortesia = (t: string) => answerKey(t, 'arz')
      .replace(/(?:^| )يا (?:ست )?(?:زينب|اميره|هدى|عمر|باشا)(?= |$)/gu, ' ')
      .replace(/(?:^| )لو سمحت(?:ي)?(?= |$)/gu, ' ').replace(/ +/g, ' ').trim()
    for (const id of Object.keys(KORA[level])) {
      const d = KORA[level][id]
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
    for (const id of ['omar', 'zeinab', 'hoda', 'amira']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/fanus|dikka|roshitta|kora/)
  })

  it('convive em paralelo com dikka, fanus e roshitta em ordem alternativa e ecos cruzados aparecem', () => {
    // Ordem: kora → dikka → roshitta → fanus
    const g = jogo(level, ALL_BASE)
    percurso(g)
    chegar(g, NPC('hoda').at); expect(g.state.node).toBe('hoda_dikka'); certa(g)
    chegar(g, NPC('omar').at); expect(g.state.node).toBe('omar_dikka'); certa(g)
    chegar(g, NPC('amira').at); expect(g.state.node).toBe('amira_dikka'); certa(g)
    chegar(g, NPC('zeinab').at); expect(g.state.node).toBe('zeinab_roshitta'); certa(g)
    chegar(g, NPC('hoda').at); expect(g.state.node).toBe('hoda_roshitta'); certa(g)
    chegar(g, NPC('amira').at); expect(g.state.node).toBe('amira_roshitta'); certa(g)
    chegar(g, NPC('amira').at); expect(g.state.node).toBe('amira_fanus'); certa(g)
    chegar(g, NPC('hoda').at); expect(g.state.node).toBe('hoda_fanus'); certa(g)
    chegar(g, NPC('omar').at); expect(g.state.node).toBe('omar_fanus'); certa(g)
    const cad = lerCaderno(cairo.fios!, c => has(g.state, c)).filter(f => ['fanus', 'dikka', 'roshitta', 'kora'].includes(f.id))
    expect(cad.every(f => f.fechado)).toBe(true)

    // Ecos cruzados exclusivos de roshitta dentro de kora
    const e1 = jogo(level, ['omar:taksi', 'roshitta:zeinab'])
    chegar(e1, NPC('omar').at)
    expect(e1.state.node).toBe('omar_kora')
    expect(falas(e1)).toMatch(/زينب.*الروشتة/)
    const e2 = jogo(level, ['zeinab:sabil', 'kora:omar', 'roshitta:hoda'])
    chegar(e2, NPC('zeinab').at)
    expect(e2.state.node).toBe('zeinab_kora')
    expect(falas(e2)).toMatch(/هدى.*الروشتة/)
    const e3 = jogo(level, ['hoda:kushari', 'kora:zeinab', 'roshitta:amira'])
    chegar(e3, NPC('hoda').at)
    expect(e3.state.node).toBe('hoda_kora')
    expect(falas(e3)).toMatch(/أميرة.*الروشتة/)
  })

  it('persistência no fim: salvar + resetCityVisit não reabre kora nem duplica XP mesmo forçando nó', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['kora:omar', 'kora:zeinab', 'kora:hoda']))
    expect(capituloAtual(g2.state, NPC('omar'))?.node).not.toBe('omar_kora')
    expect(capituloAtual(g2.state, NPC('zeinab'))?.node).not.toBe('zeinab_kora')
    expect(capituloAtual(g2.state, NPC('hoda'))?.node).not.toBe('hoda_kora')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
    // Reabertura forçada não duplica XP (rewardOnce)
    expect(openDialogNode(g2, 'hoda_kora', 'hoda')).toBe(true)
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp)
  })

  it('persistência no meio: etapa 1 guardada leva direto à Zeinab sem reabrir Omar nem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('omar').at)
    certa(g1)
    expect(g1.state.flags).toContain('kora:omar')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('omar'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('zeinab'))?.node).toBe('zeinab_kora')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Zeinab/)
    chegar(g2, NPC('zeinab').at)
    expect(g2.state.node).toBe('zeinab_kora')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
})

describe('kora: língua cairotina, gênero e progressão A1→A2→B1', () => {
  const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
  const FUSHA = /(?:^|[\s،.!؟])(ماذا|لماذا|هذا|هذه|أريد|ليس|الآن|جدا|أين|كيف)(?=$|[\s،.!؟])/u
  const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length

  it('A1 traz romanização cairotina entre «» (ج = g, ق = ʾ, ع/ح/ش/خ/ص/ط/ض/غ); A2/B1 sem « nem diacríticos; zero fuṣḥā; gênero estrito', () => {
    for (const [de, pt] of pares(KORA.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
      const gl = g![1].toLowerCase()
      expect(gl, `${de}: j/q proibido`).not.toMatch(/[jq]/)
      for (const [ar, lat] of Object.entries({ ج: 'g', ق: 'ʾ', ع: 'ʿ', ح: 'ḥ', ش: 'š', خ: 'x', ص: 'ṣ', ط: 'ṭ', ض: 'ḍ', غ: 'ġ' })) {
        if (de.includes(ar)) expect(gl, `${de} → ${g![1]} (${ar}→${lat})`).toContain(lat)
      }
      expect(frases(g![1]), `${de} ↔ ${g![1]}`).toBe(frases(de))
    }
    for (const n of LEVELS) for (const [de] of pares(KORA[n])) expect(de, `${n}: fuṣḥā`).not.toMatch(FUSHA)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(KORA[n])) {
      expect(pt, `${n} ${de}`).not.toContain('«')
      expect(semNomes(pt), `${n} ${de}: diacrítico vazou`).not.toMatch(ROM)
    }
    for (const n of LEVELS) {
      for (const l of [...KORA[n].omar_kora.lines, ...KORA[n].omar_kora.choices.flatMap(c => c.reply ?? [])]) {
        expect(l.pt, `${n} omar_kora: ${l.de}`).not.toMatch(/\bobrigada\b/i)
        if (l.de.includes('شكرا')) expect(l.pt, `${n} omar_kora`).toMatch(/\bobrigado\b/i)
      }
      for (const id of ['zeinab_kora', 'hoda_kora']) {
        const no = KORA[n][id]
        for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
          expect(l.pt, `${n} ${id}: ${l.de}`).not.toMatch(/\bobrigado\b/i)
          if (l.de.includes('شكرا')) expect(l.pt, `${n} ${id}`).toMatch(/\bobrigada\b/i)
        }
      }
    }
  })

  it('progressão A1 → A2 → B1: toda fala de cena e resposta muda entre níveis (exceto modelo قول:/اسأل:)', () => {
    const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u
    for (const id of Object.keys(KORA.A1)) {
      const falasNivel = (n: Level) => {
        const no = KORA[n][id]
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
    expect(md.desafios).toBe(cairo.challenges?.length ?? 0)
    const fila = faltas('cairo', cairo.name, md)
    expect(fila.some(f => f.id === 'cairo-missoes-4')).toBe(false)
  })
})
