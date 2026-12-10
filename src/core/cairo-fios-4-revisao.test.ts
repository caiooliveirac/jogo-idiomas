// #981 — revisão independente: usa apenas o registro público da cidade e o motor.
import { describe, expect, it } from 'vitest'
import { cairo } from '../content/cairo.ts'
import { cairoMapa, CAIRO_NOMES } from '../content/cairo-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import conhecimento from '../content/data/conhecimento/cairo.json'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory } from '../ui/pedagogia-bridge.ts'
import { answerKey } from './casamento.ts'
import { lerCaderno } from './caderno.ts'
import { conferirNorte, cobertura, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, has, matchChoice, newGame, openDialogNode, sayFree, step, visibleChoices, type Game } from './game.ts'
import { validarPacoteCidade, preservarEmNovaVisita } from './pacote-cidade.ts'
import { faltas, medir } from './metas.ts'
import { substituiCena } from './conversa/gatilho.ts'
import { runBot } from './bot.ts'
import { gainXp } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'

const ids = ['fanus', 'dikka', 'roshitta', 'kora']
const fios = cairo.fios!.filter(f => ids.includes(f.id))
const npc = (id: string) => cairo.npcs.find(n => n.id === id)!
const base = cairo.npcs.flatMap(n => n.done ? [n.done] : [])
const casos = [
  ['zeinab_roshitta', 'zeinab', 'kora:omar'],
  ['hoda_roshitta', 'hoda', 'kora:zeinab'],
  ['amira_roshitta', 'amira', 'kora:hoda'],
  ['omar_kora', 'omar', 'roshitta:zeinab'],
  ['zeinab_kora', 'zeinab', 'roshitta:hoda'],
  ['hoda_kora', 'hoda', 'roshitta:amira'],
] as const
const jogo = (level: Level, flags: readonly string[] = []) => {
  const g = newGame(cairo, cairoMapa, level, { now: 1000 }, rpg)
  g.state.flags.push(...flags)
  return g
}
const ganhos = (g: Game) => ({ xp: g.state.hero.xp, level: g.state.hero.level, cultura: g.state.hero.stats.cultura, friends: { ...g.state.hero.friends } })
const cad = (g: Game) => lerCaderno(fios, c => has(g.state, c))
function visita(g: Game) {
  const mem = loadSavedMemory(null, 10_000)
  captureMemory(mem, g, true)
  const s = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'cairo')
  return newGame(cairo, cairoMapa, g.state.level, {
    hero: s.hero, profile: s.profile, vocab: s.vocab, progress: s.progresso.cairo, progresso: s.progresso, now: 30_000,
  }, rpg)
}
const teclado = (t: string) => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ي/g, 'ى').replace(/ /g, '   ')
const semCortesia = (t: string) => answerKey(t, 'arz')
  .replace(/(?:^| )يا (?:زينب|هدى|اميره|عمر|باشا|ست زينب)(?= |$)/gu, ' ')
  .replace(/(?:^| )لو سمحت(?:ي)?(?= |$)/gu, ' ').replace(/ +/g, ' ').trim()
const prefixos = fios.flatMap(f => f.etapas.map(e => String(e.feito)))

describe.each(LEVELS)('Cairo quatro fios — %s', level => {
  it.each(casos)('%s: produções + contrastes com teclado real', (node, id, eco) => {
    const d = cairo.dialog[level][node]
    const certa = d.choices.find(c => c.ok && !c.info)!
    const errada = d.choices.find(c => !c.ok)!
    const info = d.choices.find(c => c.info)!
    const abre = () => {
      const g = jogo(level, [eco])
      expect(openDialogNode(g, node, id)).toBe(true)
      return g
    }
    for (const c of [errada, info, certa]) {
      for (const p of [c.de, ...c.producoes ?? []]) {
        const variantes = /\p{Script=Arabic}/u.test(p) ? [p, teclado(p), p.replace(/([بت])/g, '$1َ')] : [p]
        for (const v of variantes) expect(matchChoice(v, d.choices, 'arz'), v).toBe(c)
      }
    }
    // Vocativo e cortesia não devem redirecionar para uma intenção oposta.
    for (const c of [errada, info, certa]) {
      for (const v of [`يا ${{ zeinab: 'زينب', hoda: 'هدى', amira: 'أميرة', omar: 'عمر' }[id]}، ${c.de}`, `${c.de} لو سمحت${id === "omar" ? "" : "ي"}`]) {
        const m = matchChoice(v, d.choices, 'arz')
        expect(m === null || m === c, v).toBe(true)
      }
    }
    const texto = [...d.lines, ...d.choices, ...d.choices.flatMap(c => c.reply ?? [])]
    expect(certa.producoes!.filter(p => /\p{Script=Arabic}/u.test(p)).length).toBeGreaterThanOrEqual(2)
    for (const p of certa.producoes!) {
      expect(texto.some(t => semCortesia(t.de).includes(semCortesia(p))), p).toBe(false)
      for (const depois of [false, true]) {
        const g = abre()
        const antes = ganhos(g)
        const flags = [...g.state.flags]
        if (depois) {
          expect(sayFree(g, errada.producoes!.at(-1)!)).toBe(errada)
          expect(g.state.node).toBe(node)
          expect(g.state.flags).toEqual(flags)
          expect(ganhos(g)).toEqual(antes)
          expect(g.state.evidence.at(-1)?.ok).toBe(false)
          expect(g.state.shown.some(l => l.de.includes(certa.de))).toBe(true)
        }
        expect(sayFree(g, p), p).toBe(certa)
        expect(g.state.evidence.at(-1), p).toMatchObject({ ok: true, producaoPropria: true, firstTry: !depois })
      }
    }
    for (const p of [errada.de, ...errada.producoes!]) {
      const h = abre()
      const flags = [...h.state.flags]
      const antes = ganhos(h)
      expect(sayFree(h, p)).toBe(errada)
      expect(h.state.node).toBe(node)
      expect(h.state.flags).toEqual(flags)
      expect(ganhos(h)).toEqual(antes)
      expect(h.state.shown.some(l => l.de.includes(certa.de))).toBe(true)
    }
    for (const p of certa.producoes!.filter(p => /\p{Script=Arabic}/u.test(p))) {
      const h = abre()
      expect(sayFree(h, teclado(p))).toBe(certa)
      expect(h.state.evidence.at(-1)).toMatchObject({ ok: true, producaoPropria: true })
    }
    const g = abre()
    expect(sayFree(g, certa.de)).toBe(certa)
    expect(g.state.evidence.at(-1)?.producaoPropria).toBe(false)
    for (const p of [info.de, ...info.producoes!]) {
      const h = abre()
      const flags = [...h.state.flags]
      expect(sayFree(h, p)).toBe(info)
      expect(h.state.node).toBe(node)
      expect(h.state.flags).toEqual(flags)
    }
  })

  it.each(casos)('%s: eco exclusivo, registro e romanização', (node, id, eco) => {
    const d = cairo.dialog[level][node]
    const linhas = d.lines.filter(l => l.if)
    expect(linhas.map(l => l.if)).toEqual([eco])
    for (const flags of [[], [...base, ...prefixos.filter(f => f !== eco)], [eco]]) {
      const g = jogo(level, flags)
      expect(openDialogNode(g, node, id)).toBe(true)
      expect(g.state.shown.includes(linhas[0])).toBe(flags.includes(eco))
    }
    for (const l of [...d.lines, ...d.choices, ...d.choices.flatMap(c => c.reply ?? [])]) {
      if ('who' in l) expect(l.pt).not.toMatch(id === 'omar' ? /\bobrigada\b/i : /\bobrigado\b/i)
      expect(l.de).not.toMatch(/(?:^| )(?:سوف|ليس|هذه|ذلك|أين|ماذا|الذي|التي)(?: |$)/u)
      if (level !== 'A1') {
        expect(l.pt).not.toMatch(/[«»]/)
        expect(l.de).not.toMatch(/[\u064b-\u0652\u0670]/u)
      } else {
        const rom = l.pt.match(/^«([^»]+)» /)?.[1]
        expect(rom, l.de).toBeTruthy()
        expect(rom).not.toMatch(/[jq]/i)
        for (const [ar, lat] of Object.entries({ ج: 'g', ق: 'ʾ', ع: 'ʿ', ح: 'ḥ', ش: 'š', خ: 'x', ص: 'ṣ', ط: 'ṭ', ض: 'ḍ', غ: 'ġ' })) {
          if (l.de.includes(ar)) expect(rom!.toLowerCase(), l.de).toContain(lat)
        }
      }
    }
  })

  // Exercita a prioridade real dos capítulos, não injeta flags de conclusão.
  it.each([false, true])('intercala os quatro fios (novos primeiro=%s) e salva cada etapa', novos => {
    let g = jogo(level, novos ? ['zeinab:sabil', 'omar:taksi'] : ['amira:oda', 'hoda:kushari'])
    expect(cad(g).map(f => f.id).sort()).toEqual((novos ? ['kora', 'roshitta'] : ['dikka', 'fanus']).sort())
    const feitas = new Set<string>()
    for (let i = 0; i < 12; i++) {
      if (i === 2) for (const f of base) if (!g.state.flags.includes(f)) g.state.flags.push(f)
      const ordem = novos ? ['zeinab', 'omar', 'hoda', 'amira'] : ['amira', 'hoda', 'omar', 'zeinab']
      // Não depende da ordem de declaração dos fios ou da existência de lotes futuros.
      const disponiveis = ordem.map(id => ({ id, cap: capituloAtual(g.state, npc(id)) }))
        .filter(x => x.cap && prefixos.includes(String(x.cap.done)))
      const alvo = i < 2 ? disponiveis.find(x => x.id === ordem[i])! : disponiveis[i % disponiveis.length]
      expect(alvo).toBeDefined()
      const { id, cap } = alvo
      g.state.player = { x: npc(id).at.x + 8, z: npc(id).at.z + 8 }
      step(g, .1)
      g.state.player = { ...npc(id).at }
      g.state.target = null
      for (let j = 0; j < 20 && g.state.phase !== 'dialogo'; j++) step(g, .1)
      expect(g.state.node).toBe(cap!.node)
      const c = visibleChoices(g).find(c => c.ok && !c.info)!
      expect(c.set).toContain(cap!.done)
      const antesEscolha = ganhos(g)
      const esperado = structuredClone(g.state.hero)
      gainXp(esperado, c.reward!.xp! + 3)
      choose(g, c)
      expect(g.state.hero.xp).toBe(esperado.xp)
      expect(g.state.hero.level).toBe(esperado.level)
      expect(g.state.hero.stats.cultura).toBe(antesEscolha.cultura + 1)
      expect(g.state.hero.friends[c.reward!.friend!]).toBe((antesEscolha.friends[c.reward!.friend!] ?? 0) + 1)
      expect(g.state.node).toBeNull()
      feitas.add(String(cap!.done))
      if (i === 1 && novos) expect([...feitas].sort()).toEqual(['kora:omar', 'roshitta:zeinab'])
      if (i === 1 && !novos) expect([...feitas].sort()).toEqual(['fanus:amira', 'fanus:hoda'])
      expect(g.state.flags).toContain(c.rewardOnce)
      const antes = ganhos(g)
      g = visita(g)
      expect(ganhos(g)).toEqual(antes)
      expect(g.state.flags).toContain(c.rewardOnce)
      expect(openDialogNode(g, cap!.node)).toBe(true)
      choose(g, c)
      expect(ganhos(g)).toEqual(antes)
      expect(prefixos.filter(f => g.state.flags.includes(f)).sort()).toEqual([...feitas].sort())
      expect(cad(g).map(f => f.fechado)).toEqual(fios.filter(f => has(g.state, f.abre)).map(f => f.etapas.every(e => feitas.has(String(e.feito)))))
    }
    expect(feitas.size).toBe(12)
    expect(cad(g).map(f => f.fechado)).toEqual([true, true, true, true])
    expect(cad(g).every(f => f.etapas.length === 3 && f.etapas.every(e => e.feita))).toBe(true)
  })

  it('seis fichas autorais originais, quatro promovidas (#819) e bot continuam funcionando', () => {
    const g = jogo(level)
    const originais6 = ['hasan', 'karim', 'nadia', 'salma', 'sayyid', 'tarek']
    const promovidos4 = ['amira', 'hoda', 'omar', 'zeinab']
    expect(Object.keys(FICHAS.cairo).sort()).toEqual([...originais6, ...promovidos4].sort())
    for (const id of originais6) {
      expect(npc(id).capitulos ?? []).toEqual([])
      expect(substituiCena(g, id)).toBe(true)
    }
    // promovidos pela #819: a cena (e os capítulos dos fios) vem primeiro; a ficha autoral não a engole
    for (const id of promovidos4) {
      expect(FICHAS.cairo[id].cenaPrimeiro, id).toBe(true)
      expect(substituiCena(g, id, true), id).toBe(false)
    }
    for (const textoLivre of [false, true]) expect(runBot(jogo(level), step, { textoLivre, erros: 1 }).phase).toBe('fim')
  })
})

it('pacote, currículo, metas e memória dos quatro fios', () => {
  expect(validarPacoteCidade('cairo', world.cities.cairo, world, rpg)).toEqual([])
  expect(preservarEmNovaVisita(cairo).flags).toEqual(expect.arrayContaining(ids.map(id => id + ':')))
  expect(fios.map(f => f.id).sort()).toEqual([...ids].sort())
  expect(new Set(prefixos).size).toBe(12)
  expect(conferirNorte(cairo, CURRICULOS.arz)).toEqual([])
  const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
  for (const item of ['arz.lex.روشتة', 'arz.lex.كورة']) expect(cob.get(item)?.jogadorDiz).toBe(true)
  const m = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
  expect(m.missoes).toBeGreaterThanOrEqual(4)
  expect(faltas('cairo', cairo.name, m).map(f => f.id)).not.toContain('cairo-missoes-4')
})

it('coordenadas e cânone sustentam as direções dos recados', () => {
  const box = (name: string) => cairoMapa.boxes.find(b => b.name === name)!
  const sabil = box(CAIRO_NOMES.katkhuda), qalawun = box(CAIRO_NOMES.qalawun), ahwa = box(CAIRO_NOMES.ahwa)
  const h = npc('hoda').at, z = npc('zeinab').at, t = npc('tarek').at, a = npc('amira').at, o = npc('omar').at
  expect(qalawun.x).toBeLessThan(0)
  expect(sabil.x).toBeGreaterThan(0)
  expect(z.x).toBeLessThan(0)
  expect(Math.abs(z.z - sabil.z)).toBeLessThan(1)
  expect(t.x).toBeGreaterThan(0)
  expect(t.z).toBeGreaterThan(sabil.z)
  expect(t.z).toBeLessThan(qalawun.z)
  expect(h.x).toBeGreaterThan(0)
  expect(ahwa.x).toBeLessThan(0)
  expect(Math.abs(ahwa.z - h.z)).toBeLessThan(2)
  expect(a.z).toBeLessThan(sabil.z)
  expect(a.x).toBeGreaterThan(sabil.x)
  expect(o.z).toBeLessThan(cairoMapa.stations![0].at.z)
  expect(o.z).toBeGreaterThan(h.z)
  expect(conhecimento.npcs.tarek.profession).toContain('calçada leste')
  expect(conhecimento.npcs.omar.profession).toContain('entrada sul do Suq al-Sagha')
  expect(conhecimento.npcs.amira.profession).toContain('sem café')
  expect(conhecimento.npcs.hoda.profession).toContain('kushari')
  for (const level of LEVELS) {
    const d = cairo.dialog[level]
    expect(d.hoda_roshitta.choices[1].reply![1].de).toContain('لف يمين')
    expect(d.zeinab_kora.choices[1].reply![0].de).toContain('على شمالك')
    expect(d.zeinab_roshitta.choices[2].reply![0].de).toContain('قبل السبيل')
  }
})

it.each(casos)('%s: complexidade crescente sem aumentar a exigência mínima de resposta', (node) => {
  const tamanhos = LEVELS.map(n => cairo.dialog[n][node].lines.filter(l => !l.if)
    .reduce((total, l) => total + l.de.split(/\s+/).length, 0))
  expect(tamanhos[1]).toBeGreaterThan(tamanhos[0])
  expect(tamanhos[2]).toBeGreaterThan(tamanhos[1])
})
