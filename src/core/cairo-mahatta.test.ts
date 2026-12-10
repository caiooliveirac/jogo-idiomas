// Issue #1006: fio `mahatta` (Da estação Masr ao Largo do Khan) em Cairo · Shari' al-Muizz. Aceites: percurso
// completo nos 3 níveis (Zeinab → Omar → Amira), abertura paralela em `hasan:minen`, caderno (lerCaderno), errada
// plausível no índice 0 que reformula com a forma certa, curiosidade (info), produção própria real via sayFree nos
// 3 nós × 3 níveis (antes e depois de errar, sem cópia, sem transliteração literal da romanização visível do A1,
// teclado real), convivência paralela com `dawa` em ordem inversa e com os fios 1–6 + ecos cruzados exclusivos
// (`dawa:*`), persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar rewardOnce),
// romanização cairotina exata no A1 (ج = g, ق = ʾ, sem « nem diacríticos em A2/B1, sem tashkil), zero fuṣḥā,
// feminino estrito na Zeinab e na Amira e masculino no Omar, progressão A1→A2→B1, norte do currículo (Módulos 1.2,
// 5.1, 6.1, 7.1, 10.1, 8.2, 9.1, negociar-no-khan + محطة، شارع، سبيل) e metas missoes === 8 sem `cairo-missoes-8`
// em faltas().
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { rpg } from '../content/rpg.ts'
import { MAHATTA } from '../content/cairo-mahatta.ts'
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
// Base + capítulos anteriores dos fios 1–6 nos moradores de `mahatta` (prioridade dos fios 1–6 preservada)
const BASE_MAHATTA = [
  'hasan:minen', 'zeinab:sabil', 'omar:taksi', 'amira:oda',
  'fanus:amira', 'fanus:omar',
  'dikka:omar', 'dikka:amira',
  'roshitta:zeinab', 'roshitta:amira',
  'kora:omar', 'kora:zeinab',
  'balah:zeinab', 'balah:amira', 'balah:omar',
  'tilifon:omar', 'tilifon:zeinab',
]
const BASE_7_8 = [
  'tarek:saydaliyya', 'hasan:minen',
  'zeinab:sabil', 'hoda:kushari', 'omar:taksi', 'amira:oda', 'nadia:souk', 'karim:raqam',
  'fanus:amira', 'fanus:hoda', 'fanus:omar',
  'dikka:hoda', 'dikka:omar', 'dikka:amira',
  'roshitta:zeinab', 'roshitta:hoda', 'roshitta:amira',
  'kora:omar', 'kora:zeinab', 'kora:hoda',
  'balah:zeinab', 'balah:amira', 'balah:omar',
  'tilifon:omar', 'tilifon:zeinab', 'tilifon:hoda',
]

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
const fio = (g: Game) => lerCaderno(cairo.fios!, c => has(g.state, c)).find(f => f.id === 'mahatta')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }
const teclado = (t: string) => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ي/g, 'ى').replace(/ /g, '   ')
const esqueleto = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/sh/g, 's').replace(/kh/g, 'x').replace(/gh/g, 'g')
  .replace(/[aeiouʾʿh\W_]/g, '').replace(/(.)\1+/g, '$1')

function percurso(g: Game) {
  chegar(g, NPC('zeinab').at)
  expect(g.state.node).toBe('zeinab_mahatta')
  dizer(g, 'أنا مصري')
  expect(g.state.node).toBe('zeinab_mahatta')
  expect(falas(g)).toMatch(/أنا من البرازيل\. عمر فين وأروح له إزاي؟/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('mahatta:zeinab')
  expect(fio(g)?.atual?.objetivo).toMatch(/Omar/)

  chegar(g, NPC('omar').at)
  expect(g.state.node).toBe('omar_mahatta')
  dizer(g, 'طبق كشري من القطر')
  expect(g.state.node).toBe('omar_mahatta')
  expect(falas(g)).toMatch(/عايز أروح المحطة بالتاكسي وتذكرة قطر\. حروح بدري!/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('mahatta:omar')
  expect(fio(g)?.atual?.objetivo).toMatch(/Amira/)

  chegar(g, NPC('amira').at)
  expect(g.state.node).toBe('amira_mahatta')
  dizer(g, 'الفانوس ببلاش')
  expect(g.state.node).toBe('amira_mahatta')
  expect(falas(g)).toMatch(/غالي أوي! آخر كلام كام؟ مفيش مشكلة، نورتي!/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('mahatta:amira')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão mahatta: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-mahatta.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa e currículo', () => {
    const ids = Object.keys(MAHATTA.A1).sort()
    expect(ids).toEqual(['amira_mahatta', 'omar_mahatta', 'zeinab_mahatta'])
    for (const n of LEVELS) {
      expect(Object.keys(MAHATTA[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id], `${n} ${id}`).toBe(MAHATTA[n][id])
        expect(MAHATTA[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(MAHATTA[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })

  it('capítulos nos moradores derivados (zeinab, omar, amira) depois dos fios 1–6; os 6 com ficha seguem de nó único', () => {
    const caps: [string, string, string, string][] = [
      ['zeinab', 'zeinab_mahatta', 'hasan:minen', 'mahatta:zeinab'],
      ['omar', 'omar_mahatta', 'mahatta:zeinab', 'mahatta:omar'],
      ['amira', 'amira_mahatta', 'mahatta:omar', 'mahatta:amira'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      const idx = m.capitulos!.findIndex(c => c.node === node && c.if === iff && c.done === done)
      expect(idx, id).toBeGreaterThan(0)
      const idxAntigo = m.capitulos!.findIndex(c => /balah|tilifon/.test(c.node))
      expect(idx, `${id} depois do bloco 1-6`).toBeGreaterThan(idxAntigo)
    }
    for (const id of ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek']) expect(NPC(id).capitulos, id).toBeUndefined()
  })

  it('norte: conferirNorte limpo e módulos 1.2/5.1/6.1/7.1/10.1/8.2/9.1 + negociar-no-khan + léxico de estação/rua/sabil cobertos em mahatta', () => {
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
    for (const id of [
      'arz.lex.محطة', 'arz.lex.شارع', 'arz.lex.سبيل',
      'arz.can.apresentar-se', 'arz.gram.nisba', 'arz.gram.pronomes',
      'arz.can.perguntar-onde-fica', 'arz.gram.fen', 'arz.gram.preposicoes-de-lugar',
      'arz.can.perguntar-caminho', 'arz.gram.imperativo',
      'arz.can.falar-de-habitos', 'arz.gram.bi-presente',
      'arz.can.pedir-servico', 'arz.gram.futuro-ha',
      'arz.can.visitar-e-convidar', 'arz.can.oferecer-e-aceitar', 'arz.can.negociar-no-khan',
    ]) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('mahatta')), `${id} em mahatta`).toBe(true)
    }
  })

  it('errada no índice 0 reformula com forma certa na boca do morador; curiosidade; saída fechar com producoes e rewardOnce', () => {
    for (const n of LEVELS) for (const id of Object.keys(MAHATTA[n])) {
      const no = MAHATTA[n][id]
      expect(no.choices[0].ok, `${n} ${id}`).toBe(false)
      const c = no.choices.find(x => x.ok && !x.info)!
      expect(no.choices.some(x => x.ok && x.info), `${n} ${id}`).toBe(true)
      expect(c.effect).toBe('fechar')
      expect(c.producoes?.length).toBeGreaterThanOrEqual(4)
      expect(c.producoes!.filter(p => /\p{Script=Arabic}/u.test(p)).length).toBeGreaterThanOrEqual(3)
      expect(c.producoes!.filter(p => !/\p{Script=Arabic}/u.test(p)).length).toBeGreaterThanOrEqual(1)
      expect(c.rewardOnce).toBeTruthy()
      expect(c.reward?.item).toBeUndefined()
      const formas = [...(c.producoes ?? []), c.de]
      const who = id.split('_')[0]
      const boca = (no.choices[0].reply ?? []).filter(l => l.who === who).map(l => l.de).join(' ')
      expect(formas.some(f => boca.includes(f)), `${n} ${id}: ${boca}`).toBe(true)
      expect(no.choices.some(x => x.effect === 'fim')).toBe(false)
    }
  })

  it('nenhuma Line.if usa as flags antigas protegidas (só flags próprias de dawa)', () => {
    const ANTIGAS = ['hasan:minen', 'sayyid:ahwa', 'salma:shanta', 'nadia:souk', 'karim:raqam', 'tarek:saydaliyya', 'zeinab:sabil', 'hoda:kushari', 'omar:taksi', 'amira:oda']
    for (const n of LEVELS) for (const [id, no] of Object.entries(MAHATTA[n])) {
      const conds = [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].flatMap(l => ([] as string[]).concat(l.if ?? []))
      expect(conds).toHaveLength(1)
      expect(conds[0]).toMatch(/^dawa:/)
      for (const f of ANTIGAS) expect(conds, `${n} ${id}`).not.toContain(f)
    }
  })
})

describe.each(LEVELS)('fio mahatta jogado (%s)', level => {
  it('percurso completo: Zeinab → Omar → Amira após hasan:minen, caderno evolui e fecha', () => {
    const g = jogo(level, BASE_MAHATTA)
    expect(fio(g)?.atual?.objetivo).toMatch(/Zeinab/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })

  it('produção própria de verdade: todas as producoes rendem producaoPropria antes e depois de errar, sem cópia e com teclado real', () => {
    const abrir: Record<string, string[]> = {
      zeinab_mahatta: [...BASE_MAHATTA],
      omar_mahatta: [...BASE_MAHATTA, 'mahatta:zeinab'],
      amira_mahatta: [...BASE_MAHATTA, 'mahatta:zeinab', 'mahatta:omar'],
    }
    const npcDe: Record<string, string> = { zeinab_mahatta: 'zeinab', omar_mahatta: 'omar', amira_mahatta: 'amira' }
    const semCortesia = (t: string) => answerKey(t, 'arz')
      .replace(/(?:^| )يا (?:ست )?(?:زينب|اميره|هدى|عمر|باشا)(?= |$)/gu, ' ')
      .replace(/(?:^| )لو سمحت(?:ي)?(?= |$)/gu, ' ').replace(/ +/g, ' ').trim()
    for (const id of Object.keys(MAHATTA[level])) {
      const d = MAHATTA[level][id]
      const c = d.choices.find(x => x.ok && !x.info)!
      const errada = d.choices[0]
      const infoChoice = d.choices.find(x => x.info)!
      for (const ch of [errada, infoChoice, c]) {
        for (const p of [ch.de, ...(ch.producoes ?? [])]) {
          const vars = /\p{Script=Arabic}/u.test(p) ? [p, teclado(p), p.replace(/([بت])/g, '$1َ')] : [p]
          for (const v of vars) expect(matchChoice(v, d.choices, 'arz'), v).toBe(ch)
        }
        const nomeNpc = { zeinab: 'زينب', omar: 'عمر', amira: 'أميرة' }[npcDe[id]]!
        for (const v of [`يا ${nomeNpc}، ${ch.de}`, `${ch.de} لو سمحت${npcDe[id] === 'omar' ? '' : 'ي'}`]) {
          const m = matchChoice(v, d.choices, 'arz')
          expect(m === null || m === ch, v).toBe(true)
        }
      }
      const visiveisA1 = MAHATTA.A1[id]
      const romanizadas = [...visiveisA1.lines, ...visiveisA1.choices, ...visiveisA1.choices.flatMap(ch => ch.reply ?? [])]
        .map(l => esqueleto(l.pt.match(/«([^»]+)»/)![1]))
      for (const p of c.producoes!.filter(p => !/\p{Script=Arabic}/u.test(p))) {
        expect(romanizadas.some(t => t.includes(esqueleto(p))), p).toBe(false)
      }
      const gCopia = jogo(level, abrir[id])
      chegar(gCopia, NPC(npcDe[id]).at)
      expect(sayFree(gCopia, c.de)).toBe(c)
      expect(gCopia.state.evidence.at(-1)?.producaoPropria).toBe(false)
      const texto = [...d.lines, ...d.choices, ...d.choices.flatMap(ch => ch.reply ?? [])]
      for (const p of c.producoes ?? []) {
        expect(texto.some(t => answerKey(t.de, 'arz').includes(answerKey(p, 'arz'))), p).toBe(false)
        if (/\p{Script=Arabic}/u.test(p)) {
          const frase = semCortesia(p)
          expect(texto.some(t => semCortesia(t.de).includes(frase)), p).toBe(false)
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
    for (const id of ['zeinab', 'hoda', 'omar', 'amira']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/fanus|dikka|roshitta|kora|balah|tilifon|dawa|mahatta/)
  })

  it('convive em paralelo com dawa em ordem inversa (mahatta → dawa) e ecos cruzados exclusivos de dawa aparecem', () => {
    const g = jogo(level, BASE_7_8)
    percurso(g)
    chegar(g, NPC('amira').at); expect(g.state.node).toBe('amira_dawa'); certa(g)
    chegar(g, NPC('zeinab').at); expect(g.state.node).toBe('zeinab_dawa'); certa(g)
    chegar(g, NPC('hoda').at); expect(g.state.node).toBe('hoda_dawa'); certa(g)
    const cad = lerCaderno(cairo.fios!, c => has(g.state, c)).filter(f => f.id === 'dawa' || f.id === 'mahatta')
    expect(cad.every(f => f.fechado)).toBe(true)

    // Ecos cruzados exclusivos de dawa dentro de mahatta
    const semE1 = jogo(level, [...BASE_MAHATTA, 'dawa:zeinab', 'dawa:hoda'])
    chegar(semE1, NPC('zeinab').at)
    expect(semE1.state.shown.some(l => l.if)).toBe(false)
    const e1 = jogo(level, [...BASE_MAHATTA, 'dawa:amira', 'dawa:zeinab'])
    chegar(e1, NPC('zeinab').at)
    expect(e1.state.node).toBe('zeinab_mahatta')
    expect(falas(e1)).toMatch(/أميرة.*دوا/)
    const semE2 = jogo(level, [...BASE_MAHATTA, 'mahatta:zeinab', 'dawa:amira', 'dawa:hoda'])
    chegar(semE2, NPC('omar').at)
    expect(semE2.state.shown.some(l => l.if)).toBe(false)
    const e2 = jogo(level, [...BASE_MAHATTA, 'mahatta:zeinab', 'dawa:zeinab'])
    chegar(e2, NPC('omar').at)
    expect(e2.state.node).toBe('omar_mahatta')
    expect(falas(e2)).toMatch(/زينب.*هدى/)
    const semE3 = jogo(level, [...BASE_MAHATTA, 'mahatta:zeinab', 'mahatta:omar', 'dawa:amira', 'dawa:zeinab'])
    chegar(semE3, NPC('amira').at)
    expect(semE3.state.shown.some(l => l.if)).toBe(false)
    const e3 = jogo(level, [...BASE_MAHATTA, 'mahatta:zeinab', 'mahatta:omar', 'dawa:hoda'])
    chegar(e3, NPC('amira').at)
    expect(e3.state.node).toBe('amira_mahatta')
    expect(falas(e3)).toMatch(/هدى.*كشري/)
  })

  it('persistência no fim: salvar + resetCityVisit não reabre mahatta nem duplica XP mesmo forçando nó', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE_MAHATTA, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['mahatta:zeinab', 'mahatta:omar', 'mahatta:amira']))
    expect(capituloAtual(g2.state, NPC('zeinab'))?.node).not.toBe('zeinab_mahatta')
    expect(capituloAtual(g2.state, NPC('omar'))?.node).not.toBe('omar_mahatta')
    expect(capituloAtual(g2.state, NPC('amira'))?.node).not.toBe('amira_mahatta')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
    expect(openDialogNode(g2, 'amira_mahatta', 'amira')).toBe(true)
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp)
  })

  it('persistência no meio: etapa 1 guardada leva direto ao Omar sem reabrir Zeinab nem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE_MAHATTA, mem)
    chegar(g1, NPC('zeinab').at)
    certa(g1)
    expect(g1.state.flags).toContain('mahatta:zeinab')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('zeinab'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('omar'))?.node).toBe('omar_mahatta')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Omar/)
    chegar(g2, NPC('omar').at)
    expect(g2.state.node).toBe('omar_mahatta')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
})

describe('mahatta: língua cairotina, gênero e progressão A1→A2→B1', () => {
  const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
  const FUSHA = /(?:^|[\s،.!؟])(سوف|ليس|هذه|هذا|ذلك|أين|ماذا|لماذا|أريد|الآن|جدا|كيف|الذي|التي)(?=$|[\s،.!؟])/u
  const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length

  it('A1 traz romanização cairotina entre «» (ج = g, ق = ʾ, ع/ح/ش/خ/ص/ط/ض/غ); A2/B1 sem «, diacríticos nem tashkil; zero fuṣḥā; gênero estrito', () => {
    for (const [de, pt] of pares(MAHATTA.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
      const gl = g![1].toLowerCase()
      expect(gl, `${de}: j/q proibido`).not.toMatch(/[jq]/)
      for (const [ar, lat] of Object.entries({ ج: 'g', ق: 'ʾ', ع: 'ʿ', ح: 'ḥ', ش: 'š', خ: 'x', ص: 'ṣ', ط: 'ṭ', ض: 'ḍ', غ: 'ġ' })) {
        if (de.includes(ar)) expect(gl, `${de} → ${g![1]} (${ar}→${lat})`).toContain(lat)
      }
      expect(frases(g![1]), `${de} ↔ ${g![1]}`).toBe(frases(de))
    }
    for (const n of LEVELS) for (const [de] of pares(MAHATTA[n])) {
      expect(de, `${n}: fuṣḥā`).not.toMatch(FUSHA)
      expect(de, `${n}: tashkil`).not.toMatch(/[\u064b-\u0652\u0670]/u)
    }
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(MAHATTA[n])) {
      expect(pt, `${n} ${de}`).not.toContain('«')
      expect(semNomes(pt), `${n} ${de}: diacrítico vazou`).not.toMatch(ROM)
    }
    for (const n of LEVELS) {
      for (const id of ['zeinab_mahatta', 'amira_mahatta']) {
        const no = MAHATTA[n][id]
        for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
          expect(l.pt, `${n} ${id}: ${l.de}`).not.toMatch(/\bobrigado\b/i)
          if (l.de.includes('شكرا')) expect(l.pt, `${n} ${id}`).toMatch(/\bobrigada\b/i)
          expect(l.de, `${n} ${id}`).not.toMatch(/أنا (?:عايز|مستني|واثق)(?: |$)/u)
        }
      }
      for (const l of [...MAHATTA[n].omar_mahatta.lines, ...MAHATTA[n].omar_mahatta.choices.flatMap(c => c.reply ?? [])]) {
        expect(l.pt, `${n} omar_mahatta: ${l.de}`).not.toMatch(/\bobrigada\b/i)
        if (l.de.includes('شكرا')) expect(l.pt, `${n} omar_mahatta`).toMatch(/\bobrigado\b/i)
        expect(l.de, `${n} omar_mahatta`).not.toMatch(/أنا (?:عايزة|مستنية|واثقة)/u)
      }
    }
  })

  it('progressão A1 → A2 → B1: toda fala muda entre níveis (exceto modelo قول:/اسأل:) e extensão cresce', () => {
    const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u
    for (const id of Object.keys(MAHATTA.A1)) {
      const falasNivel = (n: Level) => {
        const no = MAHATTA[n][id]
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
      const tamanhos = LEVELS.map(n => MAHATTA[n][id].lines.filter(l => !l.if).reduce((s, l) => s + l.de.split(/\s+/).length, 0))
      expect(tamanhos[1], `${id} A2 > A1`).toBeGreaterThan(tamanhos[0])
      expect(tamanhos[2], `${id} B1 > A2`).toBeGreaterThan(tamanhos[1])
    }
  })

  it('metas: Cairo chega a exatamente 8 missões sem cairo-missoes-8 em faltas(), preservando os demais eixos', () => {
    const md = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    expect(md.missoes).toBe(8)
    expect(md.npcs).toBe(10)
    expect(md.conversa).toBe(10) // #819: amira, hoda, omar e zeinab ganharam ficha autoral (cenaPrimeiro)
    expect(md.desafios).toBe(cairo.challenges?.length ?? 0)
    expect(cairo.fios!.map(f => f.id)).toEqual(['fanus', 'dikka', 'roshitta', 'kora', 'balah', 'tilifon', 'dawa', 'mahatta'])
    expect(cairo.memoria).toEqual(expect.arrayContaining(['dawa:', 'mahatta:']))
    const fila = faltas('cairo', cairo.name, md)
    expect(fila.some(f => f.id.startsWith('cairo-missoes-'))).toBe(false)
  })
})
