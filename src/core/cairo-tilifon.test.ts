// Issue #993: fio `tilifon` (O celular do Karim) em Cairo · Shari' al-Muizz. Aceites: percurso completo nos 3 níveis
// (Omar → Zeinab → Hoda), abertura paralela em `karim:raqam`, caderno (lerCaderno), errada plausível no índice 0 que
// reformula com a forma certa, curiosidade (info), produção própria real via sayFree nos 3 nós × 3 níveis (antes e
// depois de errar, sem cópia, teclado real), convivência paralela com `balah` e com os fios 1–4 + ecos cruzados
// exclusivos (`balah:*`), persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar
// rewardOnce), romanização cairotina exata no A1 (ج = g, ق = ʾ, sem « nem diacríticos em A2/B1, sem tashkil), zero
// fuṣḥā, masculino estrito no Omar e feminino na Zeinab e na Hoda, progressão A1→A2→B1, norte do currículo (Módulos
// 2 e 3 + تليفون، ساعة، كراسة) e metas missoes === 6 sem `cairo-missoes-6` em faltas().
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { rpg } from '../content/rpg.ts'
import { TILIFON } from '../content/cairo-tilifon.ts'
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
// Base + capítulos anteriores dos fios 1–4 nos moradores de `tilifon` (prioridade dos fios 1–4 preservada)
const BASE_TILIFON = [
  'karim:raqam', 'omar:taksi', 'zeinab:sabil', 'hoda:kushari',
  'kora:omar', 'kora:zeinab', 'kora:hoda',
  'roshitta:zeinab', 'roshitta:hoda',
  'dikka:hoda', 'dikka:omar',
]
const BASE_5_6 = [
  'nadia:souk', 'karim:raqam',
  'zeinab:sabil', 'hoda:kushari', 'omar:taksi', 'amira:oda',
  'fanus:amira', 'fanus:hoda', 'fanus:omar',
  'dikka:hoda', 'dikka:omar', 'dikka:amira',
  'roshitta:zeinab', 'roshitta:hoda', 'roshitta:amira',
  'kora:omar', 'kora:zeinab', 'kora:hoda',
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
const fio = (g: Game) => lerCaderno(cairo.fios!, c => has(g.state, c)).find(f => f.id === 'tilifon')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }
const teclado = (t: string) => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ي/g, 'ى').replace(/ /g, '   ')

function percurso(g: Game) {
  chegar(g, NPC('omar').at)
  expect(g.state.node).toBe('omar_tilifon')
  dizer(g, 'بتصلح التليفون')
  expect(g.state.node).toBe('omar_tilifon')
  expect(falas(g)).toMatch(/الرقم بيبدأ بواحد اتنين تلاتة، والساعة تلاتة ونص/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('tilifon:omar')
  expect(fio(g)?.atual?.objetivo).toMatch(/Zeinab/)

  chegar(g, NPC('zeinab').at)
  expect(g.state.node).toBe('zeinab_tilifon')
  dizer(g, 'شنطة بتاعة كريم')
  expect(g.state.node).toBe('zeinab_tilifon')
  expect(falas(g)).toMatch(/إيه ده؟ دي كراسة كريم، والتليفون بتاع مين؟/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('tilifon:zeinab')
  expect(fio(g)?.atual?.objetivo).toMatch(/Hoda/)

  chegar(g, NPC('hoda').at)
  expect(g.state.node).toBe('hoda_tilifon')
  dizer(g, 'عايز شاي')
  expect(g.state.node).toBe('hoda_tilifon')
  expect(falas(g)).toMatch(/التليفون بتاعك جاهز عند كريم الساعة تلاتة ونص/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('tilifon:hoda')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão tilifon: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-tilifon.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa e currículo', () => {
    const ids = Object.keys(TILIFON.A1).sort()
    expect(ids).toEqual(['hoda_tilifon', 'omar_tilifon', 'zeinab_tilifon'])
    for (const n of LEVELS) {
      expect(Object.keys(TILIFON[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id], `${n} ${id}`).toBe(TILIFON[n][id])
        expect(TILIFON[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(TILIFON[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })

  it('capítulos nos moradores derivados (omar, zeinab, hoda) depois dos fios 1–4; os 6 com ficha seguem de nó único', () => {
    const caps: [string, string, string, string][] = [
      ['omar', 'omar_tilifon', 'karim:raqam', 'tilifon:omar'],
      ['zeinab', 'zeinab_tilifon', 'tilifon:omar', 'tilifon:zeinab'],
      ['hoda', 'hoda_tilifon', 'tilifon:zeinab', 'tilifon:hoda'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      const idx = m.capitulos!.findIndex(c => c.node === node && c.if === iff && c.done === done)
      expect(idx, id).toBeGreaterThan(0)
      const idxBase = m.capitulos!.findIndex(c => c.if === m.done)
      expect(idx, `${id} depois do bloco 1-4`).toBeGreaterThan(idxBase)
    }
    for (const id of ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek']) expect(NPC(id).capitulos, id).toBeUndefined()
  })

  it('norte: conferirNorte limpo e módulos 2 e 3 + léxico de celular/hora/caderno cobertos em tilifon', () => {
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
    for (const id of [
      'arz.lex.تليفون', 'arz.lex.ساعة', 'arz.lex.كراسة',
      'arz.can.dar-numeros', 'arz.can.marcar-horario', 'arz.gram.kam',
      'arz.can.nomear-objetos', 'arz.gram.da-di', 'arz.can.falar-de-pertences', 'arz.gram.bitaa',
    ]) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('tilifon')), `${id} em tilifon`).toBe(true)
    }
  })

  it('errada no índice 0 reformula com forma certa na boca do morador; curiosidade; saída fechar com producoes e rewardOnce', () => {
    for (const n of LEVELS) for (const id of Object.keys(TILIFON[n])) {
      const no = TILIFON[n][id]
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

  it('nenhuma Line.if usa as flags antigas protegidas (só flags próprias de balah)', () => {
    const ANTIGAS = ['hasan:minen', 'sayyid:ahwa', 'salma:shanta', 'nadia:souk', 'karim:raqam', 'tarek:saydaliyya', 'zeinab:sabil', 'hoda:kushari', 'omar:taksi', 'amira:oda']
    for (const n of LEVELS) for (const [id, no] of Object.entries(TILIFON[n])) {
      const conds = [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].flatMap(l => ([] as string[]).concat(l.if ?? []))
      expect(conds).toHaveLength(1)
      expect(conds[0]).toMatch(/^balah:/)
      for (const f of ANTIGAS) expect(conds, `${n} ${id}`).not.toContain(f)
    }
  })
})

describe.each(LEVELS)('fio tilifon jogado (%s)', level => {
  it('percurso completo: Omar → Zeinab → Hoda após karim:raqam, caderno evolui e fecha', () => {
    const g = jogo(level, BASE_TILIFON)
    expect(fio(g)?.atual?.objetivo).toMatch(/Omar/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })

  it('produção própria de verdade: todas as producoes rendem producaoPropria antes e depois de errar, sem cópia e com teclado real', () => {
    const abrir: Record<string, string[]> = {
      omar_tilifon: [...BASE_TILIFON],
      zeinab_tilifon: [...BASE_TILIFON, 'tilifon:omar'],
      hoda_tilifon: [...BASE_TILIFON, 'tilifon:omar', 'tilifon:zeinab'],
    }
    const npcDe: Record<string, string> = { omar_tilifon: 'omar', zeinab_tilifon: 'zeinab', hoda_tilifon: 'hoda' }
    const semCortesia = (t: string) => answerKey(t, 'arz')
      .replace(/(?:^| )يا (?:ست )?(?:زينب|اميره|هدى|عمر|باشا)(?= |$)/gu, ' ')
      .replace(/(?:^| )لو سمحت(?:ي)?(?= |$)/gu, ' ').replace(/ +/g, ' ').trim()
    for (const id of Object.keys(TILIFON[level])) {
      const d = TILIFON[level][id]
      const c = d.choices.find(x => x.ok && !x.info)!
      const errada = d.choices[0]
      const infoChoice = d.choices.find(x => x.info)!
      for (const ch of [errada, infoChoice, c]) {
        for (const p of [ch.de, ...(ch.producoes ?? [])]) {
          const vars = /\p{Script=Arabic}/u.test(p) ? [p, teclado(p), p.replace(/([بت])/g, '$1َ')] : [p]
          for (const v of vars) expect(matchChoice(v, d.choices, 'arz'), v).toBe(ch)
        }
        const nomeNpc = { omar: 'عمر', zeinab: 'زينب', hoda: 'هدى' }[npcDe[id]]!
        for (const v of [`يا ${nomeNpc}، ${ch.de}`, `${ch.de} لو سمحت${npcDe[id] === 'omar' ? '' : 'ي'}`]) {
          const m = matchChoice(v, d.choices, 'arz')
          expect(m === null || m === ch, v).toBe(true)
        }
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
    for (const id of ['omar', 'zeinab', 'hoda', 'amira']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/fanus|dikka|roshitta|kora|balah|tilifon/)
  })

  it('convive em paralelo com balah em ordem inversa (tilifon → balah) e ecos cruzados exclusivos de balah aparecem', () => {
    const g = jogo(level, BASE_5_6)
    percurso(g)
    chegar(g, NPC('zeinab').at); expect(g.state.node).toBe('zeinab_balah'); certa(g)
    chegar(g, NPC('amira').at); expect(g.state.node).toBe('amira_balah'); certa(g)
    chegar(g, NPC('omar').at); expect(g.state.node).toBe('omar_balah'); certa(g)
    const cad = lerCaderno(cairo.fios!, c => has(g.state, c)).filter(f => f.id === 'balah' || f.id === 'tilifon')
    expect(cad.every(f => f.fechado)).toBe(true)

    // Ecos cruzados exclusivos de balah dentro de tilifon (só aparecem quando a flag do eco está ativa)
    const semE1 = jogo(level, [...BASE_TILIFON, 'balah:amira', 'balah:omar'])
    chegar(semE1, NPC('omar').at)
    expect(semE1.state.shown.some(l => l.if)).toBe(false)
    const e1 = jogo(level, [...BASE_TILIFON, 'balah:zeinab'])
    chegar(e1, NPC('omar').at)
    expect(e1.state.node).toBe('omar_tilifon')
    expect(falas(e1)).toMatch(/زينب.*بلح/)
    const semE2 = jogo(level, [...BASE_TILIFON, 'tilifon:omar', 'balah:zeinab', 'balah:omar'])
    chegar(semE2, NPC('zeinab').at)
    expect(semE2.state.shown.some(l => l.if)).toBe(false)
    const e2 = jogo(level, [...BASE_TILIFON, 'tilifon:omar', 'balah:amira'])
    chegar(e2, NPC('zeinab').at)
    expect(e2.state.node).toBe('zeinab_tilifon')
    expect(falas(e2)).toMatch(/أميرة.*بلح|الترابيزة/)
    const semE3 = jogo(level, [...BASE_TILIFON, 'tilifon:omar', 'tilifon:zeinab', 'balah:zeinab', 'balah:amira'])
    chegar(semE3, NPC('hoda').at)
    expect(semE3.state.shown.some(l => l.if)).toBe(false)
    const e3 = jogo(level, [...BASE_TILIFON, 'tilifon:omar', 'tilifon:zeinab', 'balah:omar'])
    chegar(e3, NPC('hoda').at)
    expect(e3.state.node).toBe('hoda_tilifon')
    expect(falas(e3)).toMatch(/عمر.*نادية/)
  })

  it('persistência no fim: salvar + resetCityVisit não reabre tilifon nem duplica XP mesmo forçando nó', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE_TILIFON, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['tilifon:omar', 'tilifon:zeinab', 'tilifon:hoda']))
    expect(capituloAtual(g2.state, NPC('omar'))?.node).not.toBe('omar_tilifon')
    expect(capituloAtual(g2.state, NPC('zeinab'))?.node).not.toBe('zeinab_tilifon')
    expect(capituloAtual(g2.state, NPC('hoda'))?.node).not.toBe('hoda_tilifon')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
    expect(openDialogNode(g2, 'hoda_tilifon', 'hoda')).toBe(true)
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp)
  })

  it('persistência no meio: etapa 1 guardada leva direto à Zeinab sem reabrir Omar nem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE_TILIFON, mem)
    chegar(g1, NPC('omar').at)
    certa(g1)
    expect(g1.state.flags).toContain('tilifon:omar')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('omar'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('zeinab'))?.node).toBe('zeinab_tilifon')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Zeinab/)
    chegar(g2, NPC('zeinab').at)
    expect(g2.state.node).toBe('zeinab_tilifon')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
})

describe('tilifon: língua cairotina, gênero e progressão A1→A2→B1', () => {
  const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
  const FUSHA = /(?:^|[\s،.!؟])(سوف|ليس|هذه|هذا|ذلك|أين|ماذا|لماذا|أريد|الآن|جدا|كيف|الذي|التي)(?=$|[\s،.!؟])/u
  const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length

  it('A1 traz romanização cairotina entre «» (ج = g, ق = ʾ, ع/ح/ش/خ/ص/ط/ض/غ); A2/B1 sem «, diacríticos nem tashkil; zero fuṣḥā; gênero estrito', () => {
    for (const [de, pt] of pares(TILIFON.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
      const gl = g![1].toLowerCase()
      expect(gl, `${de}: j/q proibido`).not.toMatch(/[jq]/)
      for (const [ar, lat] of Object.entries({ ج: 'g', ق: 'ʾ', ع: 'ʿ', ح: 'ḥ', ش: 'š', خ: 'x', ص: 'ṣ', ط: 'ṭ', ض: 'ḍ', غ: 'ġ' })) {
        if (de.includes(ar)) expect(gl, `${de} → ${g![1]} (${ar}→${lat})`).toContain(lat)
      }
      expect(frases(g![1]), `${de} ↔ ${g![1]}`).toBe(frases(de))
    }
    for (const n of LEVELS) for (const [de] of pares(TILIFON[n])) {
      expect(de, `${n}: fuṣḥā`).not.toMatch(FUSHA)
      expect(de, `${n}: tashkil`).not.toMatch(/[\u064b-\u0652\u0670]/u)
    }
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(TILIFON[n])) {
      expect(pt, `${n} ${de}`).not.toContain('«')
      expect(semNomes(pt), `${n} ${de}: diacrítico vazou`).not.toMatch(ROM)
    }
    for (const n of LEVELS) {
      for (const l of [...TILIFON[n].omar_tilifon.lines, ...TILIFON[n].omar_tilifon.choices.flatMap(c => c.reply ?? [])]) {
        expect(l.pt, `${n} omar_tilifon: ${l.de}`).not.toMatch(/\bobrigada\b/i)
        if (l.de.includes('شكرا')) expect(l.pt, `${n} omar_tilifon`).toMatch(/\bobrigado\b/i)
      }
      for (const id of ['zeinab_tilifon', 'hoda_tilifon']) {
        const no = TILIFON[n][id]
        for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
          expect(l.pt, `${n} ${id}: ${l.de}`).not.toMatch(/\bobrigado\b/i)
          if (l.de.includes('شكرا')) expect(l.pt, `${n} ${id}`).toMatch(/\bobrigada\b/i)
        }
      }
    }
  })

  it('progressão A1 → A2 → B1: toda fala muda entre níveis (exceto modelo قول:/اسأل:) e extensão cresce', () => {
    const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u
    for (const id of Object.keys(TILIFON.A1)) {
      const falasNivel = (n: Level) => {
        const no = TILIFON[n][id]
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
      const tamanhos = LEVELS.map(n => TILIFON[n][id].lines.filter(l => !l.if).reduce((s, l) => s + l.de.split(/\s+/).length, 0))
      expect(tamanhos[1], `${id} A2 > A1`).toBeGreaterThan(tamanhos[0])
      expect(tamanhos[2], `${id} B1 > A2`).toBeGreaterThan(tamanhos[1])
    }
  })

  it('metas: Cairo chega a >= 6 missões sem cairo-missoes-6 em faltas(), preservando os demais eixos', () => {
    const md = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    expect(md.missoes).toBeGreaterThanOrEqual(6)
    expect(md.npcs).toBe(10)
    expect(md.conversa).toBe(10) // #819: amira, hoda, omar e zeinab ganharam ficha autoral (cenaPrimeiro)
    expect(md.desafios).toBe(cairo.challenges?.length ?? 0)
    expect(cairo.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['fanus', 'dikka', 'roshitta', 'kora', 'balah', 'tilifon']))
    expect(cairo.memoria).toEqual(expect.arrayContaining(['balah:', 'tilifon:']))
    const fila = faltas('cairo', cairo.name, md)
    expect(fila.some(f => f.id === 'cairo-missoes-6')).toBe(false)
  })
})
