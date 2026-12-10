// Issue #993: fio `balah` (As tâmaras da Nadia) em Cairo · Shari' al-Muizz. Aceites: percurso completo nos 3 níveis
// (Zeinab → Amira → Omar), abertura paralela em `nadia:souk`, caderno (lerCaderno), errada plausível no índice 0 que
// reformula com a forma certa, curiosidade (info), produção própria real via sayFree nos 3 nós × 3 níveis (antes e
// depois de errar, sem cópia, teclado real), convivência paralela com `tilifon` e com os fios 1–4 + ecos cruzados
// exclusivos (`tilifon:*`), persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar
// rewardOnce), romanização cairotina exata no A1 (ج = g, ق = ʾ, sem « nem diacríticos em A2/B1, sem tashkil), zero
// fuṣḥā, feminino estrito na Zeinab e na Amira e masculino no Omar, progressão A1→A2→B1, norte do currículo (Módulos
// 2 e 4 + بلح، موز، كيلو، جنيه، كتاب) e metas missoes === 6 sem `cairo-missoes-6` em faltas().
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { rpg } from '../content/rpg.ts'
import { BALAH } from '../content/cairo-balah.ts'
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
// Base + capítulos anteriores dos fios 1–4 nos moradores de `balah` (prioridade dos fios 1–4 preservada)
const BASE_BALAH = [
  'nadia:souk', 'zeinab:sabil', 'amira:oda', 'omar:taksi',
  'roshitta:zeinab', 'fanus:amira', 'kora:omar', 'kora:zeinab',
]
const BASE_5_6 = [
  'nadia:souk', 'karim:raqam',
  'zeinab:sabil', 'hoda:kushari', 'omar:taksi', 'amira:oda',
  'fanus:amira', 'fanus:hoda', 'fanus:omar',
  'dikka:hoda', 'dikka:omar', 'dikka:amira',
  'roshitta:zeinab', 'roshitta:hoda', 'roshitta:amira',
  'kora:omar', 'kora:zeinab', 'kora:hoda',
]
const ALL_6_BASE = ['amira:oda', 'hoda:kushari', 'zeinab:sabil', 'omar:taksi', 'nadia:souk', 'karim:raqam']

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
const fio = (g: Game) => lerCaderno(cairo.fios!, c => has(g.state, c)).find(f => f.id === 'balah')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }
const teclado = (t: string) => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ي/g, 'ى').replace(/ /g, '   ')

function percurso(g: Game) {
  chegar(g, NPC('zeinab').at)
  expect(g.state.node).toBe('zeinab_balah')
  dizer(g, 'شاي بالدولار')
  expect(g.state.node).toBe('zeinab_balah')
  expect(falas(g)).toMatch(/عايز كيلو بلح وموز\. بكام الكيلو؟/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('balah:zeinab')
  expect(fio(g)?.atual?.objetivo).toMatch(/Amira/)

  chegar(g, NPC('amira').at)
  expect(g.state.node).toBe('amira_balah')
  dizer(g, 'قهوة بتاعة أميرة')
  expect(g.state.node).toBe('amira_balah')
  expect(falas(g)).toMatch(/إيه ده؟ ده كتاب، والبلح ده بتاع مين؟/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('balah:amira')
  expect(fio(g)?.atual?.objetivo).toMatch(/Omar/)

  chegar(g, NPC('omar').at)
  expect(g.state.node).toBe('omar_balah')
  dizer(g, 'غالي أوي')
  expect(g.state.node).toBe('omar_balah')
  expect(falas(g)).toMatch(/عايز كيلو موز بعشرين جنيه وكيلو بلح/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('balah:omar')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão balah: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/cairo-balah.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })

  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa e currículo', () => {
    const ids = Object.keys(BALAH.A1).sort()
    expect(ids).toEqual(['amira_balah', 'omar_balah', 'zeinab_balah'])
    for (const n of LEVELS) {
      expect(Object.keys(BALAH[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(cairo.dialog[n][id], `${n} ${id}`).toBe(BALAH[n][id])
        expect(BALAH[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(BALAH[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })

  it('capítulos nos moradores derivados (zeinab, amira, omar) depois dos fios 1–4; os 6 com ficha seguem de nó único', () => {
    expect(cairo.npcs.map(n => n.id)).toEqual(['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek', 'zeinab', 'hoda', 'omar', 'amira'])
    const caps: [string, string, string, string][] = [
      ['zeinab', 'zeinab_balah', 'nadia:souk', 'balah:zeinab'],
      ['amira', 'amira_balah', 'balah:zeinab', 'balah:amira'],
      ['omar', 'omar_balah', 'balah:amira', 'balah:omar'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      const idx = m.capitulos!.findIndex(c => c.node === node && c.if === iff && c.done === done)
      expect(idx, id).toBeGreaterThan(0)
      const idxBase = m.capitulos!.findIndex(c => c.if === m.done)
      expect(idx, `${id} depois do bloco 1-4`).toBeGreaterThan(idxBase)
    }
    // Continuações dos fios 5–6 precedem inícios dos fios 5–6 no mesmo NPC
    expect(NPC('zeinab').capitulos!.findIndex(c => c.node === 'zeinab_tilifon')).toBeLessThan(NPC('zeinab').capitulos!.findIndex(c => c.node === 'zeinab_balah'))
    expect(NPC('omar').capitulos!.findIndex(c => c.node === 'omar_balah')).toBeLessThan(NPC('omar').capitulos!.findIndex(c => c.node === 'omar_tilifon'))
    for (const id of ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek']) expect(NPC(id).capitulos, id).toBeUndefined()
  })

  it('norte: conferirNorte limpo e módulos 2 e 4 + léxico de frutas/livro cobertos em balah', () => {
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    const list = cobertura(CURRICULOS.arz, trechosDaCidade(cairo))
    const cob = new Map(list.map(c => [c.item, c]))
    for (const id of [
      'arz.lex.بلح', 'arz.lex.موز', 'arz.lex.كيلو', 'arz.lex.جنيه', 'arz.lex.كتاب',
      'arz.can.fazer-compras-no-mercado', 'arz.gram.aayiz', 'arz.can.perguntar-preco', 'arz.gram.kam',
      'arz.can.nomear-objetos', 'arz.gram.da-di', 'arz.can.falar-de-pertences', 'arz.gram.bitaa',
    ]) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('balah')), `${id} em balah`).toBe(true)
    }
    const mensuraveis = list.filter(c => !c.semForma)
    expect(mensuraveis.filter(c => c.onde.length === 0)).toEqual([])
    expect(mensuraveis.filter(c => c.onde.length > 0 && !c.jogadorDiz)).toEqual([])
  })

  it('errada no índice 0 reformula com forma certa na boca do morador; curiosidade; saída fechar com producoes e rewardOnce', () => {
    for (const n of LEVELS) for (const id of Object.keys(BALAH[n])) {
      const no = BALAH[n][id]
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

  it('nenhuma Line.if usa as flags antigas protegidas (só flags próprias de tilifon)', () => {
    const ANTIGAS = ['hasan:minen', 'sayyid:ahwa', 'salma:shanta', 'nadia:souk', 'karim:raqam', 'tarek:saydaliyya', 'zeinab:sabil', 'hoda:kushari', 'omar:taksi', 'amira:oda']
    for (const n of LEVELS) for (const [id, no] of Object.entries(BALAH[n])) {
      const conds = [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].flatMap(l => ([] as string[]).concat(l.if ?? []))
      expect(conds).toHaveLength(1)
      expect(conds[0]).toMatch(/^tilifon:/)
      for (const f of ANTIGAS) expect(conds, `${n} ${id}`).not.toContain(f)
    }
  })
})

describe.each(LEVELS)('fio balah jogado (%s)', level => {
  it('percurso completo: Zeinab → Amira → Omar após nadia:souk, caderno evolui e fecha', () => {
    const g = jogo(level, BASE_BALAH)
    expect(fio(g)?.atual?.objetivo).toMatch(/Zeinab/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })

  it('produção própria de verdade: todas as producoes rendem producaoPropria antes e depois de errar, sem cópia e com teclado real', () => {
    const abrir: Record<string, string[]> = {
      zeinab_balah: [...BASE_BALAH],
      amira_balah: [...BASE_BALAH, 'balah:zeinab'],
      omar_balah: [...BASE_BALAH, 'balah:zeinab', 'balah:amira'],
    }
    const npcDe: Record<string, string> = { zeinab_balah: 'zeinab', amira_balah: 'amira', omar_balah: 'omar' }
    const semCortesia = (t: string) => answerKey(t, 'arz')
      .replace(/(?:^| )يا (?:ست )?(?:زينب|اميره|هدى|عمر|باشا)(?= |$)/gu, ' ')
      .replace(/(?:^| )لو سمحت(?:ي)?(?= |$)/gu, ' ').replace(/ +/g, ' ').trim()
    for (const id of Object.keys(BALAH[level])) {
      const d = BALAH[level][id]
      const c = d.choices.find(x => x.ok && !x.info)!
      const errada = d.choices[0]
      const infoChoice = d.choices.find(x => x.info)!
      for (const ch of [errada, infoChoice, c]) {
        for (const p of [ch.de, ...(ch.producoes ?? [])]) {
          const vars = /\p{Script=Arabic}/u.test(p) ? [p, teclado(p), p.replace(/([بت])/g, '$1َ')] : [p]
          for (const v of vars) expect(matchChoice(v, d.choices, 'arz'), v).toBe(ch)
        }
        const nomeNpc = { zeinab: 'زينب', amira: 'أميرة', omar: 'عمر' }[npcDe[id]]!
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
    for (const id of ['zeinab', 'hoda', 'omar', 'amira']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/fanus|dikka|roshitta|kora|balah|tilifon/)
  })

  it('convive em paralelo com tilifon e todos os 6 fios; ecos cruzados exclusivos de tilifon aparecem', () => {
    // Intercalado balah + tilifon sem precisar das flags dos fios 1–4
    const h = jogo(level, BASE_5_6)
    chegar(h, NPC('zeinab').at); expect(h.state.node).toBe('zeinab_balah'); certa(h)
    chegar(h, NPC('omar').at); expect(h.state.node).toBe('omar_tilifon'); certa(h)
    chegar(h, NPC('amira').at); expect(h.state.node).toBe('amira_balah'); certa(h)
    chegar(h, NPC('zeinab').at); expect(h.state.node).toBe('zeinab_tilifon'); certa(h)
    chegar(h, NPC('omar').at); expect(h.state.node).toBe('omar_balah'); certa(h)
    chegar(h, NPC('hoda').at); expect(h.state.node).toBe('hoda_tilifon'); certa(h)
    const cadH = lerCaderno(cairo.fios!, c => has(h.state, c))
    expect(cadH.find(f => f.id === 'balah')?.fechado).toBe(true)
    expect(cadH.find(f => f.id === 'tilifon')?.fechado).toBe(true)

    // Todos os 6 fios fecham quando todas as flags base estão ativas
    const g = jogo(level, ALL_6_BASE)
    for (let passo = 0; passo < 18; passo++) {
      const alvo = ['zeinab', 'hoda', 'omar', 'amira'].find(id => capituloAtual(g.state, NPC(id)))
      expect(alvo, `passo ${passo}`).toBeDefined()
      chegar(g, NPC(alvo!).at)
      certa(g)
    }
    const cad6 = lerCaderno(cairo.fios!, c => has(g.state, c))
    expect(cad6).toHaveLength(6)
    expect(cad6.every(f => f.fechado)).toBe(true)

    // Ecos cruzados exclusivos de tilifon dentro de balah (só aparecem quando a flag do eco está ativa)
    const semE1 = jogo(level, [...BASE_BALAH, 'tilifon:zeinab', 'tilifon:hoda'])
    chegar(semE1, NPC('zeinab').at)
    expect(semE1.state.shown.some(l => l.if)).toBe(false)
    const e1 = jogo(level, [...BASE_BALAH, 'tilifon:omar', 'tilifon:zeinab'])
    chegar(e1, NPC('zeinab').at)
    expect(e1.state.node).toBe('zeinab_balah')
    expect(falas(e1)).toMatch(/عمر.*كريم|تليفون/)
    const semE2 = jogo(level, [...BASE_BALAH, 'balah:zeinab', 'tilifon:omar', 'tilifon:hoda'])
    chegar(semE2, NPC('amira').at)
    expect(semE2.state.shown.some(l => l.if)).toBe(false)
    const e2 = jogo(level, [...BASE_BALAH, 'balah:zeinab', 'tilifon:zeinab'])
    chegar(e2, NPC('amira').at)
    expect(e2.state.node).toBe('amira_balah')
    expect(falas(e2)).toMatch(/زينب.*كريم|تليفون/)
    const semE3 = jogo(level, [...BASE_BALAH, 'balah:zeinab', 'balah:amira', 'tilifon:omar', 'tilifon:zeinab'])
    chegar(semE3, NPC('omar').at)
    expect(semE3.state.shown.some(l => l.if)).toBe(false)
    const e3 = jogo(level, [...BASE_BALAH, 'balah:zeinab', 'balah:amira', 'tilifon:hoda'])
    chegar(e3, NPC('omar').at)
    expect(e3.state.node).toBe('omar_balah')
    expect(falas(e3)).toMatch(/هدى.*كريم/)
  })

  it('persistência no fim: salvar + resetCityVisit não reabre balah nem duplica XP mesmo forçando nó', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE_BALAH, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['balah:zeinab', 'balah:amira', 'balah:omar']))
    expect(capituloAtual(g2.state, NPC('zeinab'))?.node).not.toBe('zeinab_balah')
    expect(capituloAtual(g2.state, NPC('amira'))?.node).not.toBe('amira_balah')
    expect(capituloAtual(g2.state, NPC('omar'))?.node).not.toBe('omar_balah')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
    expect(openDialogNode(g2, 'omar_balah', 'omar')).toBe(true)
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp)
  })

  it('persistência no meio: etapa 1 guardada leva direto à Amira sem reabrir Zeinab nem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE_BALAH, mem)
    chegar(g1, NPC('zeinab').at)
    certa(g1)
    expect(g1.state.flags).toContain('balah:zeinab')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('zeinab'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('amira'))?.node).toBe('amira_balah')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Amira/)
    chegar(g2, NPC('amira').at)
    expect(g2.state.node).toBe('amira_balah')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
})

describe('balah: língua cairotina, gênero e progressão A1→A2→B1', () => {
  const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
  const FUSHA = /(?:^|[\s،.!؟])(سوف|ليس|هذه|هذا|ذلك|أين|ماذا|لماذا|أريد|الآن|جدا|كيف|الذي|التي)(?=$|[\s،.!؟])/u
  const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length

  it('A1 traz romanização cairotina entre «» (ج = g, ق = ʾ, ع/ح/ش/خ/ص/ط/ض/غ); A2/B1 sem «, diacríticos nem tashkil; zero fuṣḥā; gênero estrito', () => {
    for (const [de, pt] of pares(BALAH.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
      const gl = g![1].toLowerCase()
      expect(gl, `${de}: j/q proibido`).not.toMatch(/[jq]/)
      for (const [ar, lat] of Object.entries({ ج: 'g', ق: 'ʾ', ع: 'ʿ', ح: 'ḥ', ش: 'š', خ: 'x', ص: 'ṣ', ط: 'ṭ', ض: 'ḍ', غ: 'ġ' })) {
        if (de.includes(ar)) expect(gl, `${de} → ${g![1]} (${ar}→${lat})`).toContain(lat)
      }
      expect(frases(g![1]), `${de} ↔ ${g![1]}`).toBe(frases(de))
    }
    for (const n of LEVELS) for (const [de] of pares(BALAH[n])) {
      expect(de, `${n}: fuṣḥā`).not.toMatch(FUSHA)
      expect(de, `${n}: tashkil`).not.toMatch(/[\u064b-\u0652\u0670]/u)
    }
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(BALAH[n])) {
      expect(pt, `${n} ${de}`).not.toContain('«')
      expect(semNomes(pt), `${n} ${de}: diacrítico vazou`).not.toMatch(ROM)
    }
    for (const n of LEVELS) {
      for (const id of ['zeinab_balah', 'amira_balah']) {
        const no = BALAH[n][id]
        for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
          expect(l.pt, `${n} ${id}: ${l.de}`).not.toMatch(/\bobrigado\b/i)
          if (l.de.includes('شكرا')) expect(l.pt, `${n} ${id}`).toMatch(/\bobrigada\b/i)
        }
      }
      for (const l of [...BALAH[n].omar_balah.lines, ...BALAH[n].omar_balah.choices.flatMap(c => c.reply ?? [])]) {
        expect(l.pt, `${n} omar_balah: ${l.de}`).not.toMatch(/\bobrigada\b/i)
        if (l.de.includes('شكرا')) expect(l.pt, `${n} omar_balah`).toMatch(/\bobrigado\b/i)
      }
    }
  })

  it('progressão A1 → A2 → B1: toda fala muda entre níveis (exceto modelo قول:/اسأل:) e extensão cresce', () => {
    const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u
    for (const id of Object.keys(BALAH.A1)) {
      const falasNivel = (n: Level) => {
        const no = BALAH[n][id]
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
      const tamanhos = LEVELS.map(n => BALAH[n][id].lines.filter(l => !l.if).reduce((s, l) => s + l.de.split(/\s+/).length, 0))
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
