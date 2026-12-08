// Issue #484: fio `meitian` (O tambor de cada dia) em Xi'an · Beiyuanmen. Aceites: percurso completo nos 3 níveis,
// caderno (lerCaderno), errada que reformula com a forma certa, curiosidade, produção própria via sayFree,
// convivência com o fio `jiaren` em qualquer ordem, ecos cruzados (flags próprias), persistência em
// captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar XP), pinyin exato no A1 (sem « em A2/B1),
// norte do currículo (lacunas contar-a-rotina / cumprimentar / dizer-as-horas / comprar-remedio ditas pelo jogador) e metas missoes = 2.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { MEITIAN } from '../content/xian-meitian.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { xian } from '../content/xian.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { lerCaderno } from './caderno.ts'
import { conferirNorte, cobertura, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { medir } from './metas.ts'
import { LEVELS, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => xian.npcs.find(n => n.id === id)!
const BASE = ['aqiang:dagu', 'laozhou:gulou', 'hejie:yaodian']
const JIAREN_BASE = ['sujing:kuaidi', 'fangli:shouji', 'liushifu:chuzuche']

const jogo = (level: Level, flags: string[], mem?: SavedState): Game => {
  const g = newGame(xian, xianMapa, level, mem
    ? { hero: mem.hero ? { ...mem.hero, city: 'xian' } : undefined, profile: mem.profile, vocab: mem.vocab, progress: mem.progresso.xian, progresso: mem.progresso, now: 30_000 }
    : { now: 1000 }, rpg)
  for (const f of flags) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}
function chegar(g: Game, p: { x: number; z: number }, dx = 1.2) {
  g.state.player = { x: p.x + 9, z: p.z - 9 }
  step(g, 0.1)
  g.state.player = { x: p.x + dx, z: p.z }
  for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
}
const passos = (g: Game) => { for (let i = 0; i < 5; i++) step(g, 1 / 30) }
function dizer(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `"${trecho}" em ${g.state.level}/${g.state.node}`).toBeDefined()
  choose(g, c!)
  passos(g)
}
const fio = (g: Game) => lerCaderno(xian.fios!, c => has(g.state, c)).find(f => f.id === 'meitian')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, NPC('aqiang').at)
  expect(g.state.node).toBe('aqiang_meitian')
  dizer(g, '我七点睡觉')
  expect(g.state.node).toBe('aqiang_meitian')
  expect(falas(g)).toMatch(/我七点起床/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('meitian:aqiang')
  expect(fio(g)?.atual?.objetivo).toMatch(/Lǎo Zhōu/)

  chegar(g, NPC('laozhou').at)
  expect(g.state.node).toBe('laozhou_meitian')
  dizer(g, '现在二十块')
  expect(g.state.node).toBe('laozhou_meitian')
  expect(falas(g)).toMatch(/现在几点/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('meitian:laozhou')
  expect(fio(g)?.atual?.objetivo).toMatch(/Hé Jiě/)

  chegar(g, NPC('hejie').at)
  expect(g.state.node).toBe('hejie_meitian')
  dizer(g, '我要热水')
  expect(g.state.node).toBe('hejie_meitian')
  expect(falas(g)).toMatch(/我头疼/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('meitian:hejie')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão meitian: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/xian-meitian.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa', () => {
    const ids = Object.keys(MEITIAN.A1).sort()
    expect(ids).toEqual(['aqiang_meitian', 'hejie_meitian', 'laozhou_meitian'])
    for (const n of LEVELS) {
      expect(Object.keys(MEITIAN[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(xian.dialog[n][id], `${n} ${id}`).toBe(MEITIAN[n][id])
        expect(MEITIAN[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(MEITIAN[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })
  it('os capítulos estão nos moradores existentes, sem mudar node/done/posição dos 10', () => {
    expect(xian.npcs.map(n => n.id)).toEqual(['xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou', 'hejie', 'liushifu', 'aqiang', 'fangli', 'sujing'])
    const caps: [string, string, string, string][] = [
      ['aqiang', 'aqiang_meitian', 'aqiang:dagu', 'meitian:aqiang'],
      ['laozhou', 'laozhou_meitian', 'meitian:aqiang', 'meitian:laozhou'],
      ['hejie', 'hejie_meitian', 'meitian:laozhou', 'meitian:hejie'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      expect(m.capitulos?.some(c => c.node === node && c.if === iff && c.done === done), id).toBe(true)
    }
    expect(NPC('aqiang').node).toBe('aqiang_dagu')
    expect(NPC('laozhou').node).toBe('laozhou_gulou')
    expect(NPC('hejie').node).toBe('hejie_yaodian')
  })
  it('norte: conferirNorte limpo e as lacunas do zh passam a ser ditas pelo jogador', () => {
    expect(conferirNorte(xian, CURRICULOS.zh)).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.zh, trechosDaCidade(xian)).map(c => [c.item, c]))
    for (const id of ['zh.can.contar-a-rotina', 'zh.can.cumprimentar', 'zh.can.dizer-as-horas', 'zh.can.comprar-remedio']) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('meitian')), id).toBe(true)
    }
  })
  it('errada no índice 0 reformula com uma das formas certas na boca do morador; curiosidade; saída fechar com producoes', () => {
    for (const n of LEVELS) for (const id of Object.keys(MEITIAN[n])) {
      const no = MEITIAN[n][id]
      expect(no.choices[0].ok, `${n} ${id}`).toBe(false)
      const c = no.choices.find(x => x.ok && !x.info)!
      expect(no.choices.some(x => x.ok && x.info), `${n} ${id}`).toBe(true)
      expect(c.effect).toBe('fechar')
      expect(c.producoes?.length).toBeGreaterThanOrEqual(2)
      expect(c.rewardOnce).toBeTruthy()
      const formas = [...(c.producoes ?? []), c.de]
      const who = id.split('_')[0]
      const boca = (no.choices[0].reply ?? []).filter(l => l.who === who).map(l => l.de).join(' ')
      expect(formas.some(f => boca.includes(f)), `${n} ${id}: ${boca}`).toBe(true)
      expect(no.choices.some(x => x.effect === 'fim')).toBe(false)
    }
  })
  it('nenhuma Line.if usa as 9 flags antigas com toEqual estrito (só flags próprias dos fios)', () => {
    const ANTIGAS = ['laobai:roujiamo', 'yangayi:piying', 'aqiang:dagu', 'hejie:yaodian', 'liushifu:chuzuche', 'laoma:pediu', 'xiaoyun:oi', 'fangli:shouji', 'sujing:kuaidi']
    const reagem = (flag: string, n: Level) => Object.entries(xian.dialog[n]).filter(([, no]) =>
      [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].some(l => ([] as string[]).concat(l.if ?? []).includes(flag))).map(([id]) => id)
    for (const n of LEVELS) for (const f of ANTIGAS) {
      const ids = reagem(f, n)
      expect(ids.some(id => id.includes('jiaren') || id.includes('meitian')), `${n} ${f} → ${ids}`).toBe(false)
    }
  })
})

describe.each(LEVELS)('fio meitian jogado (%s)', level => {
  it('percurso completo: Ā Qiáng → Lǎo Zhōu → Hé Jiě, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Ā Qiáng/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })
  it('produção própria de verdade: ao menos uma producoes rende producaoPropria via sayFree', () => {
    const abrir: Record<string, string[]> = {
      aqiang_meitian: ['aqiang:dagu'],
      laozhou_meitian: ['laozhou:gulou', 'meitian:aqiang'],
      hejie_meitian: ['hejie:yaodian', 'meitian:laozhou'],
    }
    const npcDe: Record<string, string> = { aqiang_meitian: 'aqiang', laozhou_meitian: 'laozhou', hejie_meitian: 'hejie' }
    for (const id of Object.keys(MEITIAN[level])) {
      const c = MEITIAN[level][id].choices.find(x => x.ok && !x.info)!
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
      for (const p of livres) expect(c.de.includes(p.replace(/[。！？]$/u, '')), `${level} ${id} "${p}"`).toBe(false)
    }
  })
  it('não disputa o começo: com flags vazias o objetivo é a Xiǎo Yún e nenhum capítulo novo abre', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('xiaoyun').at)
    for (const id of ['aqiang', 'laozhou', 'hejie']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/meitian/)
  })
  it('convive com o jiaren em qualquer ordem e os ecos cruzados aparecem', () => {
    const ALL = [...BASE, ...JIAREN_BASE]
    // meitian primeiro, depois jiaren
    const g = jogo(level, ALL)
    percurso(g)
    chegar(g, NPC('sujing').at); expect(g.state.node).toBe('sujing_jiaren'); certa(g)
    chegar(g, NPC('fangli').at); expect(g.state.node).toBe('fangli_jiaren'); certa(g)
    chegar(g, NPC('liushifu').at); expect(g.state.node).toBe('liushifu_jiaren'); certa(g)
    const cad = lerCaderno(xian.fios!, c => has(g.state, c))
    expect(cad.find(f => f.id === 'meitian')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'jiaren')?.fechado).toBe(true)
    // jiaren primeiro, depois meitian
    const h = jogo(level, ALL)
    chegar(h, NPC('sujing').at); certa(h)
    chegar(h, NPC('fangli').at); certa(h)
    chegar(h, NPC('liushifu').at); certa(h)
    percurso(h)
    expect(lerCaderno(xian.fios!, c => has(h.state, c)).filter(f => ['jiaren', 'meitian'].includes(f.id)).every(f => f.fechado)).toBe(true)
    // eco: aqiang lembra da encomenda do Lǎo Bái (jiaren:liushifu); hejie lembra da encomenda (jiaren:liushifu)
    const e = jogo(level, ['aqiang:dagu', 'jiaren:liushifu'])
    chegar(e, NPC('aqiang').at)
    expect(falas(e)).toMatch(/老白/)
    const f = jogo(level, ['hejie:yaodian', 'meitian:laozhou', 'jiaren:liushifu'])
    chegar(f, NPC('hejie').at)
    expect(falas(f)).toMatch(/快递/)
  })
  it('persistência no fim: salvar + visita nova não reabre cenas nem duplica XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['meitian:aqiang', 'meitian:laozhou', 'meitian:hejie']))
    for (const id of ['aqiang', 'laozhou', 'hejie']) expect(capituloAtual(g2.state, NPC(id))).toBeNull()
    chegar(g2, NPC('aqiang').at); expect(g2.state.node).toBeNull()
    chegar(g2, NPC('hejie').at); expect(g2.state.node).toBeNull()
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })
  it('persistência no meio: a rotina guardada leva direto ao Lǎo Zhōu, sem pedir de novo nem ganhar outro XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('aqiang').at)
    certa(g1)
    expect(g1.state.flags).toContain('meitian:aqiang')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('aqiang'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('laozhou'))?.node).toBe('laozhou_meitian')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Lǎo Zhōu/)
    chegar(g2, NPC('laozhou').at)
    expect(g2.state.node).toBe('laozhou_meitian')
    certa(g2)
    // fecho certo de primeira: prêmio (10) + bônus de primeira tentativa (gainXp 3)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
})

describe('meitian: pinyin do A1 e ausência de « em A2/B1', () => {
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const pinyin: Record<string, string> = {
    你好: 'nǐ hǎo', 每天: 'měitiān', 打鼓: 'dǎ gǔ', 以前: 'yǐqián', 周末: 'zhōumò', 起床: 'qǐchuáng',
    我七点起床: 'wǒ qī diǎn qǐchuáng', 早上好: 'zǎoshang hǎo', 老周: 'lǎo zhōu', 鼓楼: 'gǔlóu', 这里: 'zhèlǐ',
    晚上: 'wǎnshang', 头疼: 'tóu téng', 大皮院: 'dàpíyuàn', 药店: 'yàodiàn', 告诉: 'gàosu', 多喝热水: 'duō hē rè shuǐ',
    现在几点: 'xiànzài jǐ diǎn', 二十块: 'èrshí kuài', 七点半: 'qī diǎn bàn', 往前走: 'wǎng qián zǒu', 怎么了: 'zěnme le',
    阿强: 'ā qiáng', 一天三次: 'yì tiān sān cì', 地铁: 'dìtiě',
  }
  it('A1 traz o pinyin exato entre «» na glosa; A2 e B1 não', () => {
    let conferidas = 0
    for (const [de, pt] of pares(MEITIAN.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `${de} → ${pt}`).not.toBeNull()
      for (const [hz, py] of Object.entries(pinyin)) if (de.includes(hz)) { expect(g![1].toLowerCase(), de).toContain(py); conferidas++ }
    }
    expect(conferidas).toBeGreaterThanOrEqual(25)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(MEITIAN[n])) expect(pt, de).not.toContain('«')
  })
})

describe("Xi'an: fios no caderno (#484, #536, #631)", () => {
  it('preserva os 10 moradores e inclui jiaren, meitian, zhonglou e bangmang; metas missoes >= 4', () => {
    expect(xian.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['jiaren', 'meitian', 'zhonglou', 'bangmang']))
    expect(medir(xianMapa, xian).missoes).toBeGreaterThanOrEqual(4)
    expect(medir(xianMapa, xian).npcs).toBe(10)
  })
  it('memória da cidade guarda jiaren: e meitian:', () => {
    expect(xian.memoria).toEqual(expect.arrayContaining(['jiaren:', 'meitian:']))
  })
})
