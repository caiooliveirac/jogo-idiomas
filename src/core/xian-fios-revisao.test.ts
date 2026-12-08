// Revisão adversarial #508 (missão #482, t2) dos 2 fios de Xi'an (jiaren, meitian). Regressões e bordas:
// - coerência do recado (o herói não chama o Lǎo Bái e fala dele como 他; quem atende é a irmã);
// - pinyin do A1 por dicionário (sandhi de 不/一, tons neutros, nomes) e pontuação final igual; A2/B1 sem «;
// - produção própria (sayFree → producaoPropria) em todo nó e nível, também depois da errada;
// - os 2 fios intercalados (abrir ambos, avançar A, avançar B, fechar B, fechar A) com capituloAtual,
//   lerCaderno, proximoObjetivo e objectivePos;
// - resetCityVisit no meio e no fim com os 2 fios abertos (nada reabre, XP não duplica, rewardOnce segura);
// - integridade dos 10 moradores, do interior do Lǎo Mǎ e do runBot.
import { describe, expect, it } from 'vitest'
import { rpg } from '../content/rpg.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { JIAREN } from '../content/xian-jiaren.ts'
import { MEITIAN } from '../content/xian-meitian.ts'
import { xian } from '../content/xian.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { runBot } from './bot.ts'
import { lerCaderno, proximoObjetivo } from './caderno.ts'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { LEVELS, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => xian.npcs.find(n => n.id === id)!
const BASE = ['sujing:kuaidi', 'fangli:shouji', 'liushifu:chuzuche', 'aqiang:dagu', 'laozhou:gulou', 'hejie:yaodian']
// moradores do começo já resolvidos: assim objectivePos só pode apontar para os capítulos dos fios
const INICIO = ['xiaoyun:oi', 'xiaoyun:beiyuanmen', 'laoma:pediu', 'laoma:paomo', 'laobai:roujiamo', 'yangayi:piying']

const jogo = (level: Level, flags: string[], mem?: SavedState): Game => {
  const g = newGame(xian, xianMapa, level, mem
    ? { hero: mem.hero ? { ...mem.hero, city: 'xian' } : undefined, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.xian, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }) {
  g.state.player = { x: p.x + 9, z: p.z - 9 }
  step(g, 0.1)
  g.state.player = { x: p.x + 1.2, z: p.z }
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
const passos = (g: Game) => { for (let i = 0; i < 5; i++) step(g, 1 / 30) }
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const tem = (g: Game) => (c?: Parameters<typeof has>[1]) => has(g.state, c)
const caderno = (g: Game) => new Map(lerCaderno(xian.fios!, tem(g)).map(f => [f.id, f]))
const cap = (g: Game, id: string) => capituloAtual(g.state, NPC(id))?.node ?? null
function fazer(g: Game, npc: string, node: string) {
  chegar(g, NPC(npc).at)
  expect(g.state.node, `${g.state.level} ${npc}`).toBe(node)
  certa(g)
  expect(g.state.node).toBeNull()
}

const pares = (d: Dialog) => Object.values(d).flatMap(n => [
  ...n.lines.map(l => [l.de, l.pt] as const),
  ...n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)]),
])

describe('revisão #508: coerência do recado (jiaren)', () => {
  it('o herói não chama o Lǎo Bái e fala dele como 他 no mesmo recado; quem atende é a irmã', () => {
    for (const n of LEVELS) {
      const no = JIAREN[n].sujing_jiaren
      const doHeroi = no.choices.flatMap(c => [c.de, ...(c.producoes ?? [])])
      for (const t of doHeroi) expect(t, `${n}: ${t}`).not.toMatch(/老白[，,]\s*请他/)
      expect(no.lines.map(l => l.de).join(''), n).toMatch(/姐姐接/)
      // a Sū Jìng tem o número: o herói não pergunta "quem sabe o número do Lǎo Bái"
      for (const t of doHeroi) expect(t, `${n}: ${t}`).not.toMatch(/谁知道/)
      // ao telefone: 请等一下 / 喂 / …在吗 na boca do herói (zh.can.telefonar continua "ouve e diz")
      expect(doHeroi.join(''), n).toMatch(/请等一下.*喂.*在吗/)
    }
  })
})

describe('revisão #508: pinyin do A1 nos 2 fios', () => {
  const DIC: Record<string, string> = {
    你好: 'nǐ hǎo', 快递: 'kuàidì', 妈妈: 'māma', 爸爸: 'bàba', 姐姐: 'jiějie', 哥哥: 'gēge', 老白: 'lǎo bái',
    方丽: 'fāng lì', 刘师傅: 'liú shīfu', 手机: 'shǒujī', 朋友: 'péngyou', 请他给我打电话: 'qǐng tā gěi wǒ dǎ diànhuà',
    请等一下: 'qǐng děng yíxià', 你家有几口人: 'nǐ jiā yǒu jǐ kǒu rén', 没有: 'méiyǒu', 喂: 'wéi', 不在: 'bú zài',
    不接电话: 'bù jiē diànhuà', 又一个: 'yòu yí gè', 三个人: 'sān gè rén', 四个人: 'sì gè rén', 阿强: 'ā qiáng',
    老周: 'lǎo zhōu', 何姐: 'hé jiě', 鼓楼: 'gǔlóu', 大皮院: 'dàpíyuàn', 起床: 'qǐchuáng', 睡觉: 'shuìjiào',
    每天: 'měitiān', 早上好: 'zǎoshang hǎo', 几点: 'jǐ diǎn', 七点半: 'qī diǎn bàn', 头疼: 'tóu téng',
    一天三次: 'yì tiān sān cì', 多喝热水: 'duō hē rè shuǐ', 药店: 'yàodiàn', 不远: 'bù yuǎn', 现在: 'xiànzài',
    以前: 'yǐqián', 周末: 'zhōumò', 打鼓: 'dǎ gǔ', 告诉: 'gàosu', 怎么了: 'zěnme le', 这个药: 'zhège yào',
    往前走: 'wǎng qián zǒu', 二十块: 'èrshí kuài', 晚上: 'wǎnshang', 可是: 'kěshì',
  }
  const QUARTO = /[àèìòùǜ]/
  for (const [nome, d] of [['jiaren', JIAREN], ['meitian', MEITIAN]] as const) {
    it(`${nome}: dicionário, sandhi de 不/一 e pontuação final; A2/B1 sem «`, () => {
      let conferidas = 0
      for (const [de, pt] of pares(d.A1)) {
        const m = /^«([^»]+)»/.exec(pt)
        expect(m, `${de} → ${pt}`).not.toBeNull()
        const py = m![1].toLowerCase()
        for (const [hz, esperado] of Object.entries(DIC)) if (de.includes(hz)) { expect(py, `${de} (${hz})`).toContain(esperado); conferidas++ }
        // 不 antes de 4º tom vira bú; 一 antes de 4º tom vira yí, antes dos outros vira yì
        for (const [, prox] of py.matchAll(/\bbù\s+([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)/gu)) expect(QUARTO.test(prox), `${de}: bù ${prox}`).toBe(false)
        for (const [, prox] of py.matchAll(/\byì\s+([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)/gu)) expect(QUARTO.test(prox), `${de}: yì ${prox}`).toBe(false)
        expect(py, de).not.toMatch(/\byī\s/)
        // pontuação final do hanzi e do pinyin iguais (。→. ！→! ？→?)
        const fim = { '。': '.', '！': '!', '？': '?' }[de.slice(-1)]
        if (fim) expect(m![1].slice(-1), `${de} → ${m![1]}`).toBe(fim)
      }
      expect(conferidas).toBeGreaterThanOrEqual(40)
      for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(d[n])) expect(pt, de).not.toContain('«')
    })
  }
})

describe('revisão #508: produção própria (sayFree) nos 6 nós, nos 3 níveis, também depois da errada', () => {
  const NOS: [Record<Level, Dialog>, string, string, string[]][] = [
    [JIAREN, 'sujing_jiaren', 'sujing', ['sujing:kuaidi']],
    [JIAREN, 'fangli_jiaren', 'fangli', ['fangli:shouji', 'jiaren:recado']],
    [JIAREN, 'liushifu_jiaren', 'liushifu', ['liushifu:chuzuche', 'jiaren:fangli']],
    [MEITIAN, 'aqiang_meitian', 'aqiang', ['aqiang:dagu']],
    [MEITIAN, 'laozhou_meitian', 'laozhou', ['laozhou:gulou', 'meitian:aqiang']],
    [MEITIAN, 'hejie_meitian', 'hejie', ['hejie:yaodian', 'meitian:laozhou']],
  ]
  for (const level of LEVELS) it(level, () => {
    for (const [d, id, npc, flags] of NOS) {
      const c = d[level][id].choices.find(x => x.ok && !x.info)!
      for (const errarAntes of [false, true]) {
        let proprias = 0
        for (const p of c.producoes ?? []) {
          const g = jogo(level, flags)
          chegar(g, NPC(npc).at)
          expect(g.state.node, `${level} ${id}`).toBe(id)
          if (errarAntes) { choose(g, visibleChoices(g)[0]); passos(g); expect(g.state.node).toBe(id) }
          expect(sayFree(g, p), `${level} ${id} "${p}"`).toBe(c)
          if (g.state.evidence.at(-1)!.producaoPropria) proprias++
        }
        expect(proprias, `${level} ${id} errarAntes=${errarAntes}`).toBeGreaterThan(0)
      }
      // a errada (índice 0) reformula com uma das formas certas na boca do morador
      const boca = (d[level][id].choices[0].reply ?? []).filter(l => l.who === npc).map(l => l.de).join(' ')
      expect([c.de, ...(c.producoes ?? [])].some(f => boca.includes(f.replace(/[。！？]$/u, ''))), `${level} ${id}: ${boca}`).toBe(true)
    }
  })
})

describe.each(LEVELS)('revisão #508: os 2 fios intercalados (%s)', level => {
  it('abrir ambos, avançar A, avançar B, fechar B, fechar A: capítulo, caderno, próximo objetivo e seta', () => {
    const g = jogo(level, [...INICIO, ...BASE])
    let cad = caderno(g)
    expect(cad.get('jiaren')?.atual?.objetivo).toMatch(/Sū Jìng/)
    expect(cad.get('meitian')?.atual?.objetivo).toMatch(/Ā Qiáng/)
    expect(proximoObjetivo(xian.fios!, tem(g))).toMatch(/^A encomenda da mãe: .*Sū Jìng/)
    expect(cap(g, 'sujing')).toBe('sujing_jiaren')
    expect(cap(g, 'aqiang')).toBe('aqiang_meitian')
    // (#536) os fios novos também abrem na etapa 1; laozhou/hejie seguem livres (etapa 2 dos fios novos)
    expect(cap(g, 'fangli')).toBe('fangli_bangmang')
    expect(cap(g, 'liushifu')).toBe('liushifu_zhonglou')
    for (const id of ['laozhou', 'hejie']) expect(cap(g, id), id).toBeNull()
    // (#536) a seta aponta para o 1º morador com capítulo pendente na ordem do elenco: agora também liushifu (zhonglou 1)
    expect([NPC('sujing').at, NPC('aqiang').at, NPC('liushifu').at]).toContainEqual(objectivePos(g))

    // avançar A (jiaren 1)
    fazer(g, 'sujing', 'sujing_jiaren')
    expect(cap(g, 'sujing')).not.toBe('sujing_jiaren')
    expect(cap(g, 'fangli')).toBe('fangli_jiaren')
    expect(caderno(g).get('meitian')?.atual?.objetivo).toMatch(/Ā Qiáng/)
    // avançar B (meitian 1 e 2)
    fazer(g, 'aqiang', 'aqiang_meitian')
    fazer(g, 'laozhou', 'laozhou_meitian')
    expect(cap(g, 'hejie')).toBe('hejie_meitian')
    expect(cap(g, 'fangli')).toBe('fangli_jiaren')
    expect([NPC('hejie').at, NPC('fangli').at, NPC('liushifu').at, NPC('aqiang').at, NPC('sujing').at]).toContainEqual(objectivePos(g))
    // fechar B
    fazer(g, 'hejie', 'hejie_meitian')
    cad = caderno(g)
    expect(cad.get('meitian')?.fechado).toBe(true)
    expect(cad.get('jiaren')?.atual?.objetivo).toMatch(/Fāng Lì/)
    expect(proximoObjetivo(xian.fios!, tem(g))).toMatch(/^A encomenda da mãe: .*Fāng Lì/)
    // (#536, #631) com outros fios abertos, a seta aponta para um morador com capítulo pendente
    expect([NPC('fangli').at, NPC('liushifu').at, NPC('aqiang').at, NPC('sujing').at]).toContainEqual(objectivePos(g))
    // fechar A (com os ecos do outro fio já fechado)
    chegar(g, NPC('fangli').at)
    expect(g.state.shown.map(l => l.de).join('')).toMatch(/阿强/)
    certa(g)
    chegar(g, NPC('liushifu').at)
    expect(g.state.node).toBe('liushifu_jiaren')
    expect(g.state.shown.map(l => l.de).join('')).toMatch(/多喝热水/)
    certa(g)
    cad = caderno(g)
    expect(cad.get('jiaren')?.fechado && cad.get('meitian')?.fechado).toBe(true)
    // (#536, #631) jiaren e meitian fechados; os fios novos seguem na etapa 1 (prioridade dos originais intacta)
    expect(proximoObjetivo(xian.fios!, tem(g))).toMatch(/^O sino e o tambor: .*Liú Shīfu/)
    for (const id of ['laozhou', 'hejie']) expect(cap(g, id), id).toBeNull()
    expect(cap(g, 'sujing')).not.toBe('sujing_jiaren')
    expect(cap(g, 'aqiang')).not.toBe('aqiang_meitian')
    expect(cap(g, 'fangli')).toBe('fangli_bangmang')
    expect(cap(g, 'liushifu')).toBe('liushifu_zhonglou')
  })

  it('resetCityVisit no meio (um passo de cada) e no fim (tudo fechado): nada reabre e o XP não duplica', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, [...INICIO, ...BASE], mem)
    fazer(g1, 'sujing', 'sujing_jiaren')
    fazer(g1, 'aqiang', 'aqiang_meitian')
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['jiaren:recado', 'meitian:aqiang', ...BASE]))
    expect(g2.state.hero.xp).toBe(g1.state.hero.xp)
    expect(cap(g2, 'sujing')).not.toBe('sujing_jiaren')
    expect(cap(g2, 'aqiang')).not.toBe('aqiang_meitian')
    expect(cap(g2, 'fangli')).toBe('fangli_jiaren')
    expect(cap(g2, 'laozhou')).toBe('laozhou_meitian')
    chegar(g2, NPC('sujing').at); expect(g2.state.node).not.toBe('sujing_jiaren')
    g2.state.node = null; g2.state.phase = 'explorar'
    chegar(g2, NPC('aqiang').at); expect(g2.state.node).not.toBe('aqiang_meitian')
    g2.state.node = null; g2.state.phase = 'explorar'

    fazer(g2, 'laozhou', 'laozhou_meitian')
    fazer(g2, 'fangli', 'fangli_jiaren')
    fazer(g2, 'hejie', 'hejie_meitian')
    fazer(g2, 'liushifu', 'liushifu_jiaren')
    const xpFim = g2.state.hero.xp
    const amigos = { ...g2.state.hero.friends }
    captureMemory(mem, g2, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 40_000), 'xian')
    const g3 = jogo(level, [], mem)
    expect(g3.state.hero.xp).toBe(xpFim)
    expect(g3.state.hero.friends).toEqual(amigos)
    expect([...caderno(g3).values()].filter(f => ['jiaren', 'meitian'].includes(f.id)).every(f => f.fechado)).toBe(true)
    for (const id of ['laozhou', 'hejie']) {
      expect(cap(g3, id), id).toBeNull()
      chegar(g3, NPC(id).at)
      expect(g3.state.node, id).toBeNull()
    }
    expect(cap(g3, 'sujing')).not.toBe('sujing_jiaren')
    expect(cap(g3, 'aqiang')).not.toBe('aqiang_meitian')
    // (#536) os fios novos seguem abertos na etapa 1 depois do reset
    expect(cap(g3, 'fangli')).toBe('fangli_bangmang')
    expect(cap(g3, 'liushifu')).toBe('liushifu_zhonglou')
    chegar(g3, NPC('fangli').at); expect(g3.state.node).toBe('fangli_bangmang')
    certa(g3)
    chegar(g3, NPC('liushifu').at); expect(g3.state.node).toBe('liushifu_zhonglou')
  })

  it('rewardOnce: repetir a saída certa de um nó já feito não dá XP de novo', () => {
    const g = jogo(level, [...INICIO, ...BASE])
    fazer(g, 'sujing', 'sujing_jiaren')
    const xp = g.state.hero.xp
    g.state.flags = g.state.flags.filter(f => f !== 'jiaren:recado')
    fazer(g, 'sujing', 'sujing_jiaren')
    expect(g.state.hero.xp).toBe(xp)
  })
})

describe('revisão #508: integridade de Xi\'an', () => {
  it('os 10 moradores base seguem iguais; só os 6 dos fios ganharam um capítulo', () => {
    expect(xian.npcs.map(n => [n.id, n.node, n.done, n.at.x, n.at.z, n.modelo])).toEqual([
      ['xiaoyun', 'xiaoyun_beiyuanmen', 'xiaoyun:beiyuanmen', -2.2, 21, 'fig_turista'],
      ['laoma', 'laoma_paomo', 'laoma:paomo', 2.9, 6.2, 'fig_trabalhador'],
      ['laobai', 'laobai_roujiamo', 'laobai:roujiamo', -2.8, -2.5, 'base_m'],
      ['yangayi', 'yangayi_piying', 'yangayi:piying', -13, -7.4, 'fig_senhora'],
      ['laozhou', 'laozhou_gulou', 'laozhou:gulou', 2.4, -19.5, 'base_old'],
      ['hejie', 'hejie_yaodian', 'hejie:yaodian', 44.5, 14, 'keller'],
      ['liushifu', 'liushifu_chuzuche', 'liushifu:chuzuche', 12, 33.5, 'player_m'],
      ['aqiang', 'aqiang_dagu', 'aqiang:dagu', 24, -29, 'fig_estudante'],
      ['fangli', 'fangli_shouji', 'fangli:shouji', -45.5, 4, 'player_f'],
      ['sujing', 'sujing_kuaidi', 'sujing:kuaidi', -20, -52, 'base_young'],
    ])
    // o interior do Lǎo Mǎ segue com ele e sem capítulo novo
    expect((xianMapa.interiors ?? []).map(i => i.id)).toEqual(['paomo-laoma'])
    const ESPERADO: Record<string, string> = {
      laozhou: 'laozhou_gulou', hejie: 'hejie_yaodian', liushifu: 'liushifu_chuzuche',
      aqiang: 'aqiang_dagu', fangli: 'fangli_shouji', sujing: 'sujing_kuaidi',
    }
    for (const n of xian.npcs) {
      if (ESPERADO[n.id]) {
        expect(n.node).toBe(ESPERADO[n.id])
        expect(n.capitulos?.length, n.id).toBeGreaterThanOrEqual(2)
        expect(n.capitulos![0].node).toMatch(/_(jiaren|meitian)$/)
        expect(n.capitulos![1].node).toMatch(/_(zhonglou|bangmang)$/)
      } else expect(n.capitulos ?? [], n.id).toEqual([])
    }
    expect(xian.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['jiaren', 'meitian', 'zhonglou', 'bangmang']))
  })

  it('nenhum morador com capítulo novo mora num interior (game.ts pula capítulo seguinte de NPC de interior)', () => {
    const doInterior = new Set((xianMapa.interiors ?? []).flatMap(i => i.npcs.map(n => n.id)))
    for (const n of xian.npcs) if (n.capitulos?.length) expect(doInterior.has(n.id), n.id).toBe(false)
  })

  it.each(LEVELS)('%s: o runBot fecha o começo sem tropeçar em capítulo dos fios', level => {
    const s = runBot(newGame(xian, xianMapa, level, { now: 1000 }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.flags.some(f => ['jiaren:', 'meitian:', 'zhonglou:', 'bangmang:'].some(p => f.startsWith(p)))).toBe(false)
  })

  it('toda flag dos fios fica na memória da cidade e todo Line.if dos nós novos é flag dos fios', () => {
    const flags = xian.fios!.flatMap(f => f.etapas.map(e => String(e.feito)))
    for (const f of flags) expect(xian.memoria!.some(p => f.startsWith(p)), f).toBe(true)
    for (const n of LEVELS) for (const d of [JIAREN[n], MEITIAN[n]]) for (const no of Object.values(d)) {
      for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
        for (const c of ([] as unknown[]).concat(l.if ?? [])) expect(flags, String(c)).toContain(c)
      }
    }
  })
})
