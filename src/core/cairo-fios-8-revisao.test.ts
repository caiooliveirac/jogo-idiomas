// #1011 — revisão independente: usa apenas o registro público da cidade e o motor.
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
import { capituloAtual, choose, has, matchChoice, newGame, openDialogNode, sayFree, step, setNpcFocus, visibleChoices, type Game } from './game.ts'
import { validarPacoteCidade, preservarEmNovaVisita } from './pacote-cidade.ts'
import { faltas, medir } from './metas.ts'
import { substituiCena } from './conversa/gatilho.ts'
import { runBot } from './bot.ts'
import { gainXp } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'

const ids = ['fanus', 'dikka', 'roshitta', 'kora', 'balah', 'tilifon', 'dawa', 'mahatta']
const fios = cairo.fios!
const npc = (id: string) => cairo.npcs.find(n => n.id === id)!
const base = cairo.npcs.flatMap(n => n.done ? [n.done] : [])
const casos = [
  ['amira_dawa', 'amira', 'mahatta:zeinab'],
  ['zeinab_dawa', 'zeinab', 'mahatta:omar'],
  ['hoda_dawa', 'hoda', 'mahatta:amira'],
  ['zeinab_mahatta', 'zeinab', 'dawa:amira'],
  ['omar_mahatta', 'omar', 'dawa:zeinab'],
  ['amira_mahatta', 'amira', 'dawa:hoda'],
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
const teclado = (t: string) => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ي/g, 'ى').replace(/([بت])/g, '$1َ').replace(/ /g, '   ')
const semCortesia = (t: string) => answerKey(t, 'arz')
  .replace(/(?:^| )يا (?:ست زينب|زينب|هد[ىي]|امير[هة]|عمر|باشا|حبيبي|حبيبى)(?= |$)/gu, ' ')
  .replace(/(?:^| )لو سمحت(?:[يى])?(?= |$)/gu, ' ').replace(/ +/g, ' ').trim()
const prefixos = fios.flatMap(f => f.etapas.map(e => String(e.feito)))

describe.each(LEVELS)('Cairo oito fios — %s', level => {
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
        for (const v of variantes) {
          expect(matchChoice(v, d.choices, 'arz'), v).toBe(c)
          if (/\p{Script=Arabic}/u.test(v)) {
            const nome = { zeinab: 'زينب', hoda: 'هدى', amira: 'أميرة', omar: 'عمر' }[id]
            for (const t of [`يا ${nome}، ${v}`, `${v} لو سمحت`, `${v} لو سمحتي`, teclado(`يا ${nome}، ${v} لو سمحت${id === 'omar' ? '' : 'ي'}`)]) {
              const m = matchChoice(t, d.choices, 'arz')
              expect(m === null || m === c, t).toBe(true)
            }
          }
        }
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
    // A romanização de A1 está visível: uma transliteração literal não é paráfrase.
    const esqueleto = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
      .replace(/sh/g, 's').replace(/kh|5/g, 'x').replace(/gh/g, 'g').replace(/2|3|7/g, '').replace(/9/g, 's').replace(/8/g, 'g')
      .replace(/[aeiouʾʿh\W_]/g, '').replace(/(.)\1+/g, '$1')
    const visiveisA1 = cairo.dialog.A1[node]
    const romanizadas = [...visiveisA1.lines, ...visiveisA1.choices, ...visiveisA1.choices.flatMap(c => c.reply ?? [])]
      .map(l => esqueleto(l.pt.match(/«([^»]+)»/)![1]))
    for (const p of certa.producoes!.filter(p => !/\p{Script=Arabic}/u.test(p))) {
      expect(romanizadas.some(t => t.includes(esqueleto(p))), p).toBe(false)
    }
    expect(certa.producoes!.filter(p => /\p{Script=Arabic}/u.test(p)).length).toBeGreaterThanOrEqual(3)
    for (const p of certa.producoes!) {
      if (/\p{Script=Arabic}/u.test(p)) {
        const forma = semCortesia(p)
        expect(forma.length).toBeGreaterThan(0)
        expect(texto.some(t => semCortesia(t.de).includes(forma)), p).toBe(false)
      }
      for (const depois of [false, true]) {
        const g = abre()
        const antes = ganhos(g)
        const flags = [...g.state.flags]
        if (depois) {
          expect(sayFree(g, errada.producoes!.at(-1)!)).toBe(errada)
          expect(g.state.node).toBe(node)
          expect(g.state.flags).toEqual(flags)
          expect(ganhos(g)).toEqual(antes)
          expect(g.state.evidence.at(-1)).toMatchObject({ ok: false, firstTry: true })
          expect(g.state.shown.some(l => l.de.includes(certa.de))).toBe(true)
        }
        expect(sayFree(g, depois ? teclado(p) : p), p).toBe(certa)
        expect(g.state.evidence.at(-1), p).toMatchObject({ ok: true, producaoPropria: true, firstTry: !depois })
      }
    }
    for (const depois of [false, true]) {
      const g = abre()
      if (depois) expect(sayFree(g, errada.de)).toBe(errada)
      expect(sayFree(g, teclado(certa.de))).toBe(certa)
      expect(g.state.evidence.at(-1)).toMatchObject({ ok: true, producaoPropria: false, firstTry: !depois })
    }
    for (const p of [errada.de, ...errada.producoes!]) {
      const h = abre()
      const flags = [...h.state.flags]
      const antes = ganhos(h)
      expect(sayFree(h, p)).toBe(errada)
      if (p === errada.de) expect(h.state.evidence.at(-1)).toMatchObject({ ok: false, producaoPropria: false, firstTry: true })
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
    for (const depois of [false, true]) {
      const g = abre()
      if (depois) expect(sayFree(g, errada.de)).toBe(errada)
      expect(sayFree(g, certa.de)).toBe(certa)
      expect(g.state.evidence.at(-1)).toMatchObject({ producaoPropria: false, firstTry: !depois })
    }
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
      if ('who' in l) {
        expect(l.who).toBe(id)
        expect(l.pt).not.toMatch(id === 'omar' ? /\bobrigada\b/i : /\bobrigado\b/i)
        expect(l.de).not.toMatch(id === 'omar' ? /أنا (?:عايزة|مستنية|واثقة)/u : /أنا (?:عايز|مستني|واثق)(?: |$)/u)
      }
      expect(l.de).not.toMatch(/(?:^| )(?:سوف|ليس|هذه|ذلك|أين|ماذا|الذي|التي)(?: |$)/u)
      expect(l.de).not.toMatch(/[\u064b-\u065f\u0670]/u)
      if (level !== 'A1') {
        expect(l.pt).not.toMatch(/[«»ʾʿāīūēōḥšṣṭḍġ]/u)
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
  it.each([false, true])('intercala os oito fios (novos primeiro=%s) e salva cada etapa', novos => {
    let g = jogo(level)
    const andar = (id: string) => {
      setNpcFocus(g, id)
      for (let j = 0; j < 2500 && g.state.phase !== 'dialogo'; j++) step(g, .1)
      expect(g.state.talking).toBe(id)
    }
    const abrirBase = (id: string) => {
      andar(id)
      expect(g.state.node).toBe(npc(id).node)
      for (let j = 0; j < 10 && g.state.node; j++) {
        const c = visibleChoices(g).find(c => c.ok && !c.info)!
        choose(g, c)
      }
      expect(g.state.flags).toContain(npc(id).done)
    }
    const antigos = ['amira', 'hoda', 'zeinab', 'omar', 'nadia', 'karim', 'salma']
    const recentes = ['tarek', 'hasan']
    // A abertura é realmente nova primeiro ou antiga primeiro, sem injetar flags.
    for (const id of novos ? recentes : antigos) abrirBase(id)
    expect(cad(g).map(f => f.id).sort()).toEqual(novos ? ['dawa', 'mahatta'] : ['balah', 'dikka', 'fanus', 'kora', 'roshitta', 'tilifon'])
    for (const id of novos ? antigos : recentes) abrirBase(id)
    const feitas = new Set<string>()
    for (let i = 0; i < 24; i++) {
      const ordem = novos ? ['zeinab', 'omar', 'hoda', 'amira'] : ['amira', 'hoda', 'omar', 'zeinab']
      const disponiveis = ordem.map(id => ({ id, cap: capituloAtual(g.state, npc(id)) }))
        .filter(x => x.cap && prefixos.includes(String(x.cap.done)))
      // Prioridade antiga é parte do contrato; escolha a etapa nova assim que estiver disponível.
      const preferidos = disponiveis.filter(x => /^(dawa|mahatta):/.test(String(x.cap!.done)) === novos)
      const elegiveis = preferidos.length ? preferidos : disponiveis
      const alvo = elegiveis[i % elegiveis.length]
      expect(alvo).toBeDefined()
      const { id, cap } = alvo
      andar(id)
      expect(g.state.node).toBe(cap!.node)
      const c = visibleChoices(g).find(c => c.ok && !c.info)!
      expect(c.set).toContain(cap!.done)
      const caps = npc(id).capitulos!
      const primeiro = caps.find(c => has(g.state, c.if) && !has(g.state, c.done))
      expect(cap!.node).toBe(primeiro?.node)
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
    expect(feitas.size).toBe(24)
    const ordem = [...feitas].map(f => /^(dawa|mahatta):/.test(f))
    if (novos) expect(ordem.indexOf(true)).toBeLessThan(ordem.lastIndexOf(false))
    else expect(ordem).toEqual([...Array(18).fill(false), ...Array(6).fill(true)])
    expect(cad(g).map(f => f.fechado)).toEqual(Array(8).fill(true))
    expect(cad(g).every(f => f.etapas.length === 3 && f.etapas.every(e => e.feita))).toBe(true)
    // Sayyid encerra o dia: visitar por último permite percorrer todos os capítulos.
    abrirBase('sayyid')
    expect(base.every(f => has(g.state, f))).toBe(true)
  })

  it('seis fichas autorais originais, quatro promovidas (#819) e bot continuam funcionando', () => {
    const g = jogo(level)
    const originais6 = ['hasan', 'karim', 'nadia', 'salma', 'sayyid', 'tarek']
    const promovidos4 = ['amira', 'hoda', 'omar', 'zeinab']
    expect(Object.keys(FICHAS.cairo).sort()).toEqual([...originais6, ...promovidos4].sort())
    for (const id of originais6) {
      expect(npc(id).capitulos).toBeUndefined()
      expect(substituiCena(g, id)).toBe(true)
    }
    // Promovidos pela #819 carregam os capítulos dos fios (inclusive dawa e mahatta): a cena vem primeiro e a ficha
    // autoral não a engole.
    for (const id of promovidos4) {
      expect(FICHAS.cairo[id].cenaPrimeiro, id).toBe(true)
      expect(npc(id).capitulos?.length, id).toBeGreaterThan(0)
      expect(substituiCena(g, id, true), id).toBe(false)
    }
    for (const textoLivre of [false, true]) expect(runBot(jogo(level), step, { textoLivre, erros: 1 }).phase).toBe('fim')
  })
})

it('pacote, currículo, metas e memória dos oito fios', () => {
  expect(validarPacoteCidade('cairo', world.cities.cairo, world, rpg)).toEqual([])
  expect(preservarEmNovaVisita(cairo).flags).toEqual(expect.arrayContaining(ids.map(id => id + ':')))
  expect(fios.map(f => f.id).sort()).toEqual([...ids].sort())
  expect(new Set(prefixos).size).toBe(24)
  expect(conferirNorte(cairo, CURRICULOS.arz)).toEqual([])
  expect(base.sort()).toEqual(['hasan:minen', 'sayyid:ahwa', 'salma:shanta', 'nadia:souk', 'karim:raqam', 'tarek:saydaliyya', 'zeinab:sabil', 'hoda:kushari', 'omar:taksi', 'amira:oda'].sort())
  expect(fios.map(f => f.abre)).toEqual(['amira:oda', 'hoda:kushari', 'zeinab:sabil', 'omar:taksi', 'nadia:souk', 'karim:raqam', 'tarek:saydaliyya', 'hasan:minen'])
  const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
  expect([...cob.values()].filter(c => !c.semForma)).toHaveLength(55)
  expect([...cob.values()].filter(c => !c.semForma && (!c.onde.length || !c.jogadorDiz))).toEqual([])
  expect(cairo.challenges?.map(c => c.id)).toEqual(expect.arrayContaining(['cairo-fanus', 'cairo-dikka']))
  expect(cairo.storylets?.map(c => c.id)).toEqual(expect.arrayContaining(['amira-fanus', 'hoda-dikka']))
  const m = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
  expect(m.missoes).toBe(8)
  expect(faltas('cairo', cairo.name, m).filter(f => f.id.startsWith('cairo-missoes-'))).toEqual([])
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
  expect(npc('nadia').at.x).toBeGreaterThan(0)
  expect(Math.abs(npc('nadia').at.z - qalawun.z)).toBeLessThan(2)
  expect(npc('karim').at.x).toBe(z.x)
  expect(npc('karim').at.z).toBeGreaterThan(z.z)
  // O acesso leste a partir da al-Muizz é pela faixa sul (27–32),
  // não na altura da ahwa: há fachadas a leste da rua nessa altura.
  const entrada = cairoMapa.boxes.find(b => b.kind === 'arco' && b.x === 22 && b.z > o.z)!
  expect(entrada.z).toBeGreaterThan(27)
  expect(entrada.x).toBeGreaterThan(z.x)
  const atravessa = (b: typeof entrada, x: number, zz: number) =>
    Math.abs(b.x - x) < b.w / 2 && Math.abs(b.z - zz) < b.d / 2
  expect(cairoMapa.boxes.some(b => atravessa(b, 8.5, h.z))).toBe(true)
  for (let x = 0; x <= entrada.x; x++) {
    expect(cairoMapa.boxes.some(b => atravessa(b, x, 31))).toBe(false)
  }
  expect(o.x).toBeLessThan(entrada.x)
  expect(o.x).toBeGreaterThan(z.x)
  expect(npc('nadia').at.z).toBeGreaterThan(t.z)
  expect(h.z).toBeGreaterThan(t.z)
  expect(a.z).toBeLessThan(o.z)
  expect(conhecimento.intents.find(i => i.intentId === 'cairo:taksi-omar')!.fact?.data).toMatchObject({ ticketLibras: 50, npcId: 'omar' })
  const fruta = conhecimento.intents.find(i => i.intentId === 'cairo:frutas-nadia')!.fact
  expect(fruta?.data).toMatchObject({ bananaKiloLibras: 20, place: 'Complexo de Qalawun', npcId: 'nadia' })
  const celular = conhecimento.intents.find(i => i.intentId === 'cairo:celular-karim')!.fact
  expect(celular?.data).toMatchObject({ place: 'Sabil-Kuttab de Katkhuda', npcId: 'karim' })
  expect(celular?.text.A1.target).toContain('بكرة')
  expect(conhecimento.npcs.nadia.profession).toContain('calçada leste')
  expect(conhecimento.npcs.karim.profession).toContain('calçada oeste')
  expect(conhecimento.npcs.hoda.profession).toContain('não gosta de chá')
  expect(conhecimento.npcs.tarek.profession).toContain('calçada leste')
  expect(conhecimento.npcs.omar.profession).toContain('entrada sul do Suq al-Sagha')
  expect(conhecimento.npcs.amira.profession).toContain('sem café')
  expect(conhecimento.npcs.hoda.profession).toContain('kushari')
  for (const level of LEVELS) {
    const d = cairo.dialog[level]
    expect(d.zeinab_dawa.choices[1].reply![0].de).toContain(level === 'A1' ? 'ورا الصيدلية' : 'ورا صيدلية')
    const caminho = d.zeinab_mahatta.choices[1].reply![1].de
    expect(caminho).toMatch(/المحطة.*لف شمال/)
    expect(caminho).toContain(level === 'A1' ? 'سوق الصاغة' : 'أول قوس على شمالك')
    expect(d.hoda_dawa.choices[1].de).toContain('لو سمحتي')
    expect(d.zeinab_mahatta.choices[1].producoes!.join(' ')).not.toContain('برازيلية')
    expect(d.omar_mahatta.choices[1].reply![0].de).toContain('بخمسين جنيه')
    expect(d.hoda_dawa.choices[1].reply![0].de).toContain('عشرين جنيه')
    expect(d.zeinab_balah.choices[2].reply![0].de).toContain('عشرين جنيه')
    expect(d.omar_tilifon.lines[1].de).toContain('بكرة')
    expect(d.hoda_tilifon.lines[1].de).toContain('بكرة')
    expect(d.omar_tilifon.choices[1].de).toContain('بيبدأ بواحد اتنين تلاتة')
    expect(d.hoda_tilifon.choices[1].de).toContain('الساعة تلاتة ونص')
    expect(d.zeinab_tilifon.choices[2].reply![0].de).toContain('الرصيف الغربي')
  }
})

it.each(casos)('%s: complexidade crescente sem aumentar a exigência mínima de resposta', (node) => {
  const tamanhos = LEVELS.map(n => cairo.dialog[n][node].lines.filter(l => !l.if)
    .reduce((total, l) => total + l.de.split(/\s+/).length, 0))
  expect(tamanhos[1]).toBeGreaterThan(tamanhos[0])
  expect(tamanhos[2]).toBeGreaterThan(tamanhos[1])
})
