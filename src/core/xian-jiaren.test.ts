// Issue #484: fio `jiaren` (A encomenda da mãe) em Xi'an · Beiyuanmen. Aceites: percurso completo nos 3 níveis,
// caderno (lerCaderno), errada que reformula com a forma certa, curiosidade, produção própria via sayFree,
// convivência com o fio `meitian` em qualquer ordem, ecos cruzados (flags próprias), persistência em
// captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar XP), pinyin exato no A1 (sem « em A2/B1),
// norte do currículo (lacunas falar-da-familia / telefonar / deixar-recado / you-ter ditas pelo jogador) e metas missoes = 2.
// O fio passa por Sū Jìng → Fāng Lì → Liú Shīfu (moradores sem ficha de conversa livre, que ficam de nó único).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { JIAREN } from '../content/xian-jiaren.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { xian } from '../content/xian.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { lerCaderno } from './caderno.ts'
import { conferirNorte, cobertura, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { medir } from './metas.ts'
import { LEVELS, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => xian.npcs.find(n => n.id === id)!
const BASE = ['sujing:kuaidi', 'fangli:shouji', 'liushifu:chuzuche']
const MEITIAN_BASE = ['aqiang:dagu', 'laozhou:gulou', 'hejie:yaodian']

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
const fio = (g: Game) => lerCaderno(xian.fios!, c => has(g.state, c)).find(f => f.id === 'jiaren')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }

function percurso(g: Game) {
  chegar(g, NPC('sujing').at)
  expect(g.state.node).toBe('sujing_jiaren')
  dizer(g, '他给我请打电话')
  expect(g.state.node).toBe('sujing_jiaren')
  expect(falas(g)).toMatch(/请他给我打电话/)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('jiaren:recado')
  expect(fio(g)?.atual?.objetivo).toMatch(/Fāng Lì/)

  chegar(g, NPC('fangli').at)
  expect(g.state.node).toBe('fangli_jiaren')
  dizer(g, '三个人')
  expect(g.state.node).toBe('fangli_jiaren')
  expect(falas(g)).toMatch(/你家有几口人/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('jiaren:fangli')
  expect(fio(g)?.atual?.objetivo).toMatch(/Liú Shīfu/)

  chegar(g, NPC('liushifu').at)
  expect(g.state.node).toBe('liushifu_jiaren')
  dizer(g, '这是我的快递')
  expect(g.state.node).toBe('liushifu_jiaren')
  expect(falas(g)).toMatch(/这是老白的快递/)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('jiaren:liushifu')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão jiaren: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/xian-jiaren.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa', () => {
    const ids = Object.keys(JIAREN.A1).sort()
    expect(ids).toEqual(['fangli_jiaren', 'liushifu_jiaren', 'sujing_jiaren'])
    for (const n of LEVELS) {
      expect(Object.keys(JIAREN[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(xian.dialog[n][id], `${n} ${id}`).toBe(JIAREN[n][id])
        expect(JIAREN[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(JIAREN[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })
  it('os capítulos estão nos moradores existentes (sem ficha), sem mudar node/done/posição dos 10', () => {
    expect(xian.npcs.map(n => n.id)).toEqual(['xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou', 'hejie', 'liushifu', 'aqiang', 'fangli', 'sujing'])
    const caps: [string, string, string, string][] = [
      ['sujing', 'sujing_jiaren', 'sujing:kuaidi', 'jiaren:recado'],
      ['fangli', 'fangli_jiaren', 'jiaren:recado', 'jiaren:fangli'],
      ['liushifu', 'liushifu_jiaren', 'jiaren:fangli', 'jiaren:liushifu'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      expect(m.capitulos?.some(c => c.node === node && c.if === iff && c.done === done), id).toBe(true)
    }
    expect(NPC('sujing').node).toBe('sujing_kuaidi')
    expect(NPC('fangli').node).toBe('fangli_shouji')
    expect(NPC('liushifu').node).toBe('liushifu_chuzuche')
    // os 4 moradores com ficha de conversa livre seguem de nó único (sem capitulos)
    for (const id of ['laobai', 'laoma', 'xiaoyun', 'yangayi']) expect(NPC(id).capitulos ?? [], id).toEqual([])
  })
  it('norte: conferirNorte limpo e as lacunas do zh passam a ser ditas pelo jogador', () => {
    expect(conferirNorte(xian, CURRICULOS.zh)).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.zh, trechosDaCidade(xian)).map(c => [c.item, c]))
    for (const id of ['zh.can.falar-da-familia', 'zh.can.telefonar', 'zh.can.deixar-recado', 'zh.gram.you-ter']) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('jiaren')), id).toBe(true)
    }
  })
  it('errada no índice 0 reformula com uma das formas certas na boca do morador; curiosidade; saída fechar com producoes', () => {
    for (const n of LEVELS) for (const id of Object.keys(JIAREN[n])) {
      const no = JIAREN[n][id]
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

describe.each(LEVELS)('fio jiaren jogado (%s)', level => {
  it('percurso completo: Sū Jìng → Fāng Lì → Liú Shīfu, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Sū Jìng/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })
  it('produção própria de verdade: ao menos uma producoes rende producaoPropria via sayFree', () => {
    const abrir: Record<string, string[]> = {
      sujing_jiaren: ['sujing:kuaidi'],
      fangli_jiaren: ['fangli:shouji', 'jiaren:recado'],
      liushifu_jiaren: ['liushifu:chuzuche', 'jiaren:fangli'],
    }
    const npcDe: Record<string, string> = { sujing_jiaren: 'sujing', fangli_jiaren: 'fangli', liushifu_jiaren: 'liushifu' }
    for (const id of Object.keys(JIAREN[level])) {
      const c = JIAREN[level][id].choices.find(x => x.ok && !x.info)!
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
    for (const id of ['sujing', 'fangli', 'liushifu']) expect(capituloAtual(g.state, NPC(id))?.node).not.toMatch(/jiaren/)
  })
  it('convive com o meitian em qualquer ordem e os ecos cruzados aparecem', () => {
    const ALL = [...BASE, ...MEITIAN_BASE]
    // jiaren primeiro, depois meitian
    const g = jogo(level, ALL)
    percurso(g)
    chegar(g, NPC('aqiang').at); expect(g.state.node).toBe('aqiang_meitian'); certa(g)
    chegar(g, NPC('laozhou').at); expect(g.state.node).toBe('laozhou_meitian'); certa(g)
    chegar(g, NPC('hejie').at); expect(g.state.node).toBe('hejie_meitian'); certa(g)
    const cad = lerCaderno(xian.fios!, c => has(g.state, c))
    expect(cad.find(f => f.id === 'jiaren')?.fechado).toBe(true)
    expect(cad.find(f => f.id === 'meitian')?.fechado).toBe(true)
    // meitian primeiro, depois jiaren
    const h = jogo(level, ALL)
    chegar(h, NPC('aqiang').at); certa(h)
    chegar(h, NPC('laozhou').at); certa(h)
    chegar(h, NPC('hejie').at); certa(h)
    percurso(h)
    expect(lerCaderno(xian.fios!, c => has(h.state, c)).filter(f => ['jiaren', 'meitian'].includes(f.id)).every(f => f.fechado)).toBe(true)
    // eco: fangli lembra do tambor (meitian:aqiang); liushifu lembra da dor de cabeça (meitian:hejie)
    const e = jogo(level, ['fangli:shouji', 'jiaren:recado', 'meitian:aqiang'])
    chegar(e, NPC('fangli').at)
    expect(falas(e)).toMatch(/阿强/)
    const f = jogo(level, ['liushifu:chuzuche', 'jiaren:fangli', 'meitian:hejie'])
    chegar(f, NPC('liushifu').at)
    expect(falas(f)).toMatch(/多喝热水/)
  })
  it('persistência no fim: salvar + visita nova não reabre cenas nem duplica XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['jiaren:recado', 'jiaren:fangli', 'jiaren:liushifu']))
    // (#536) jiaren não reabre; com as flags base, os fios novos é que estão na etapa 1
    expect(capituloAtual(g2.state, NPC('sujing'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('fangli'))?.node).toBe('fangli_bangmang')
    expect(capituloAtual(g2.state, NPC('liushifu'))?.node).toBe('liushifu_zhonglou')
    chegar(g2, NPC('sujing').at); expect(g2.state.node).toBeNull()
    chegar(g2, NPC('liushifu').at); expect(g2.state.node).toBe('liushifu_zhonglou')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })
  it('persistência no meio: o recado guardado leva direto à Fāng Lì, sem pedir de novo nem ganhar outro XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('sujing').at)
    certa(g1)
    expect(g1.state.flags).toContain('jiaren:recado')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(capituloAtual(g2.state, NPC('sujing'))).toBeNull()
    expect(capituloAtual(g2.state, NPC('fangli'))?.node).toBe('fangli_jiaren')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Fāng Lì/)
    chegar(g2, NPC('fangli').at)
    expect(g2.state.node).toBe('fangli_jiaren')
    certa(g2)
    // fecho certo de primeira: prêmio (10) + bônus de primeira tentativa (gainXp 3)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
})

describe('jiaren: pinyin do A1 e ausência de « em A2/B1', () => {
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const pinyin: Record<string, string> = {
    你好: 'nǐ hǎo', 快递: 'kuàidì', 妈妈: 'māma', 爸爸: 'bàba', 姐姐: 'jiějie', 老白: 'lǎo bái', 苏静: 'sū jìng',
    方丽: 'fāng lì', 刘师傅: 'liú shīfu', 手机: 'shǒujī', 朋友: 'péngyou', 请他给我打电话: 'qǐng tā gěi wǒ dǎ diànhuà',
    请等一下: 'qǐng děng yíxià', 你家有几口人: 'nǐ jiā yǒu jǐ kǒu rén', 没有: 'méiyǒu', 化觉巷: 'huàjuéxiàng',
    三个人: 'sān gè rén', 四个人: 'sì gè rén',
  }
  it('A1 traz o pinyin exato entre «» na glosa; A2 e B1 não', () => {
    let conferidas = 0
    for (const [de, pt] of pares(JIAREN.A1)) {
      const g = /^«([^»]+)»/.exec(pt)
      expect(g, `${de} → ${pt}`).not.toBeNull()
      for (const [hz, py] of Object.entries(pinyin)) if (de.includes(hz)) { expect(g![1].toLowerCase(), de).toContain(py); conferidas++ }
    }
    expect(conferidas).toBeGreaterThanOrEqual(20)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(JIAREN[n])) expect(pt, de).not.toContain('«')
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
