// Issue #536: fio `zhonglou` (O sino e o tambor) em Xi'an · Beiyuanmen, o 3º fio do caderno (2 → 4).
// Aceites: percurso completo nos 3 níveis (Liú Shīfu → Lǎo Zhōu → Ā Qiáng), caderno (lerCaderno), errada que
// reformula com a forma certa, curiosidade, produção própria via sayFree (antes e depois de errar), convivência
// com jiaren/meitian/bangmang em qualquer ordem + ecos cruzados (só flags de fios em Line.if), persistência em
// captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar XP), pinyin exato no A1 (sem « em
// A2/B1), norte do currículo (falar-do-tempo e zh.lex.热茶 ditas pelo jogador) e metas missoes = 4 / npcs = 10.
// O fio passa por Liú Shīfu → Lǎo Zhōu → Ā Qiáng; Lǎo Zhōu e Ā Qiáng entram como etapa 2 e 3 (depois dos
// capítulos de meitian, cuja prioridade fica intacta) e a conversa livre deles não é engolida.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { ZHONGLOU } from '../content/xian-zhonglou.ts'
import { xian } from '../content/xian.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { lerCaderno } from './caderno.ts'
import { conferirNorte, cobertura, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, has, newGame, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { medir } from './metas.ts'
import { LEVELS, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => xian.npcs.find(n => n.id === id)!
// meitian:aqiang e meitian:laozhou já feitos: os capítulos de meitian têm prioridade nos mesmos moradores
// (regra do lote #484) e o fio novo entra depois deles, sem substituí-los.
const BASE = ['liushifu:chuzuche', 'laozhou:gulou', 'aqiang:dagu', 'meitian:aqiang', 'meitian:laozhou']
const ALL = ['sujing:kuaidi', 'fangli:shouji', 'liushifu:chuzuche', 'aqiang:dagu', 'laozhou:gulou', 'hejie:yaodian']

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
function dizer(g: Game, trecho: string) {
  const c = visibleChoices(g).find(x => x.de.includes(trecho))
  expect(c, `"${trecho}" em ${g.state.level}/${g.state.node}`).toBeDefined()
  choose(g, c!)
  passos(g)
}
const fio = (g: Game) => lerCaderno(xian.fios!, c => has(g.state, c)).find(f => f.id === 'zhonglou')
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' | ')
const certa = (g: Game) => { choose(g, visibleChoices(g).find(c => c.ok && !c.info)!); passos(g) }
const info = (g: Game) => { const n = g.state.node; choose(g, visibleChoices(g).find(c => c.info)!); passos(g); expect(g.state.node).toBe(n) }
const cap = (g: Game, id: string) => capituloAtual(g.state, NPC(id))?.node ?? null
function fazer(g: Game, npc: string, node: string) {
  chegar(g, NPC(npc).at)
  expect(g.state.node, `${g.state.level} ${npc}`).toBe(node)
  certa(g)
  expect(g.state.node).toBeNull()
}

function percurso(g: Game) {
  chegar(g, NPC('liushifu').at)
  expect(g.state.node).toBe('liushifu_zhonglou')
  dizer(g, '在鼓楼') // (#543) errada nova: 在 no lugar de 去
  expect(g.state.node).toBe('liushifu_zhonglou')
  expect(falas(g)).toMatch(/师傅，去鼓楼/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('zhonglou:liushifu')
  expect(fio(g)?.atual?.objetivo).toMatch(/Lǎo Zhōu/)

  chegar(g, NPC('laozhou').at)
  expect(g.state.node).toBe('laozhou_zhonglou')
  dizer(g, '今天太热了')
  expect(g.state.node).toBe('laozhou_zhonglou')
  expect(falas(g)).toMatch(/今天很冷，多喝热茶/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('zhonglou:laozhou')
  expect(fio(g)?.atual?.objetivo).toMatch(/Ā Qiáng/)

  chegar(g, NPC('aqiang').at)
  expect(g.state.node).toBe('aqiang_zhonglou')
  dizer(g, '我周末会打鼓') // (#543) errada nova: 会 no lugar de 喜欢
  expect(g.state.node).toBe('aqiang_zhonglou')
  expect(falas(g)).toMatch(/我周末喜欢打鼓/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('zhonglou:aqiang')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão zhonglou: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/xian-zhonglou.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa', () => {
    const ids = Object.keys(ZHONGLOU.A1).sort()
    expect(ids).toEqual(['aqiang_zhonglou', 'laozhou_zhonglou', 'liushifu_zhonglou'])
    for (const n of LEVELS) {
      expect(Object.keys(ZHONGLOU[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(xian.dialog[n][id], `${n} ${id}`).toBe(ZHONGLOU[n][id])
        expect(ZHONGLOU[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(ZHONGLOU[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })
  it('capítulos nos moradores existentes, DEPOIS dos de jiaren/meitian; os 4 com ficha seguem de nó único', () => {
    expect(xian.npcs.map(n => n.id)).toEqual(['xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou', 'hejie', 'liushifu', 'aqiang', 'fangli', 'sujing'])
    const caps: [string, string, string, string][] = [
      ['liushifu', 'liushifu_zhonglou', 'liushifu:chuzuche', 'zhonglou:liushifu'],
      ['laozhou', 'laozhou_zhonglou', 'zhonglou:liushifu', 'zhonglou:laozhou'],
      ['aqiang', 'aqiang_zhonglou', 'zhonglou:laozhou', 'zhonglou:aqiang'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      expect(m.capitulos?.some(c => c.node === node && c.if === iff && c.done === done), id).toBe(true)
      // o capítulo de jiaren/meitian vem primeiro (prioridade preservada), antes de zhonglou
      expect(m.capitulos![0].node, id).toMatch(/_(jiaren|meitian)$/)
      expect(m.capitulos!.findIndex(c => c.node === node), id).toBeGreaterThan(0)
    }
    expect(NPC('liushifu').node).toBe('liushifu_chuzuche')
    expect(NPC('laozhou').node).toBe('laozhou_gulou')
    expect(NPC('aqiang').node).toBe('aqiang_dagu')
    for (const id of ['laobai', 'laoma', 'xiaoyun', 'yangayi']) expect(NPC(id).capitulos ?? [], id).toEqual([])
  })
  it('norte: conferirNorte limpo; falar-do-tempo e zh.lex.热茶 (antes só ouve) agora ditas pelo jogador', () => {
    expect(conferirNorte(xian, CURRICULOS.zh)).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.zh, trechosDaCidade(xian)).map(c => [c.item, c]))
    for (const id of ['zh.can.falar-do-tempo', 'zh.lex.热茶', 'zh.can.pegar-taxi-ou-metro', 'zh.can.dizer-as-horas', 'zh.can.falar-de-hobbies', 'zh.can.contar-a-rotina']) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
    }
    expect(cob.get('zh.can.falar-do-tempo')?.onde.some(o => o.includes('zhonglou'))).toBe(true)
    expect(cob.get('zh.lex.热茶')?.onde.some(o => o.includes('zhonglou'))).toBe(true)
  })
  it('errada no índice 0 reformula com uma das formas certas; curiosidade; saída fechar com producoes, xp, amiga e cultura', () => {
    for (const n of LEVELS) for (const id of Object.keys(ZHONGLOU[n])) {
      const no = ZHONGLOU[n][id]
      expect(no.choices[0].ok, `${n} ${id}`).toBe(false)
      const c = no.choices.find(x => x.ok && !x.info)!
      expect(no.choices.some(x => x.ok && x.info), `${n} ${id}`).toBe(true)
      expect(c.effect).toBe('fechar')
      expect(c.producoes?.length).toBeGreaterThanOrEqual(3)
      expect(c.rewardOnce).toBeTruthy()
      expect(c.reward).toEqual({ xp: id.startsWith('aqiang') ? 20 : 10, friend: xian.speakers[id.split('_')[0]], stat: { cultura: 1 } })
      const formas = [...(c.producoes ?? []), c.de]
      const who = id.split('_')[0]
      const boca = (no.choices[0].reply ?? []).filter(l => l.who === who).map(l => l.de).join(' ')
      expect(formas.some(f => boca.includes(f)), `${n} ${id}: ${boca}`).toBe(true)
      expect(no.choices.some(x => x.effect === 'fim')).toBe(false)
    }
  })
  it('nenhuma Line.if usa as 9 flags base antigas; todo Line.if dos nós novos é flag de fio', () => {
    const ANTIGAS = ['laobai:roujiamo', 'yangayi:piying', 'aqiang:dagu', 'hejie:yaodian', 'liushifu:chuzuche', 'laoma:pediu', 'xiaoyun:oi', 'fangli:shouji', 'sujing:kuaidi']
    const flagsDeFio = xian.fios!.flatMap(f => f.etapas.map(e => String(e.feito)))
    for (const n of LEVELS) for (const no of Object.values(ZHONGLOU[n])) {
      for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
        for (const c of ([] as string[]).concat(l.if ?? [])) {
          expect(ANTIGAS, String(c)).not.toContain(c)
          expect(flagsDeFio, String(c)).toContain(c)
        }
      }
    }
  })
  it('a conversa livre do Lǎo Zhōu não é engolida: com base + meitian feitos, nenhum capítulo pendente', () => {
    const g = jogo('A1', ['laozhou:gulou', 'meitian:aqiang', 'meitian:laozhou'])
    expect(cap(g, 'laozhou')).toBeNull()
    const h = jogo('A1', ['hejie:yaodian', 'meitian:laozhou', 'meitian:hejie'])
    expect(cap(h, 'hejie')).toBeNull()
  })
})

describe.each(LEVELS)('fio zhonglou jogado (%s)', level => {
  it('percurso completo: Liú Shīfu → Lǎo Zhōu → Ā Qiáng, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Liú Shīfu/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })
  it('produção própria de verdade: ao menos uma producoes rende producaoPropria via sayFree, também depois de errar', () => {
    const abrir: Record<string, string[]> = {
      liushifu_zhonglou: ['liushifu:chuzuche'],
      laozhou_zhonglou: ['laozhou:gulou', 'meitian:aqiang', 'meitian:laozhou', 'zhonglou:liushifu'],
      aqiang_zhonglou: ['aqiang:dagu', 'meitian:aqiang', 'zhonglou:laozhou'],
    }
    const npcDe: Record<string, string> = { liushifu_zhonglou: 'liushifu', laozhou_zhonglou: 'laozhou', aqiang_zhonglou: 'aqiang' }
    for (const id of Object.keys(ZHONGLOU[level])) {
      const c = ZHONGLOU[level][id].choices.find(x => x.ok && !x.info)!
      for (const errarAntes of [false, true]) {
        let proprias = 0
        for (const p of c.producoes ?? []) {
          const g = jogo(level, abrir[id])
          chegar(g, NPC(npcDe[id]).at)
          expect(g.state.node, `${level} ${id}`).toBe(id)
          if (errarAntes) { choose(g, visibleChoices(g)[0]); passos(g); expect(g.state.node).toBe(id) }
          expect(sayFree(g, p), `${level} ${id} "${p}"`).toBe(c)
          if (g.state.evidence.at(-1)!.producaoPropria) proprias++
        }
        expect(proprias, `${level} ${id} errarAntes=${errarAntes}`).toBeGreaterThan(0)
      }
    }
  })
  it('não disputa o começo: com flags vazias o objetivo é a Xiǎo Yún e nenhum capítulo novo abre', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('xiaoyun').at)
    for (const id of ['liushifu', 'laozhou', 'aqiang']) expect(cap(g, id), id).not.toMatch(/zhonglou/)
  })
  it('convive com jiaren, meitian e bangmang em qualquer ordem; os 4 fios fecham e os ecos cruzados aparecem', () => {
    // ordem 1: jiaren → meitian → zhonglou → bangmang
    const g = jogo(level, ALL)
    fazer(g, 'sujing', 'sujing_jiaren'); fazer(g, 'fangli', 'fangli_jiaren'); fazer(g, 'liushifu', 'liushifu_jiaren')
    fazer(g, 'aqiang', 'aqiang_meitian'); fazer(g, 'laozhou', 'laozhou_meitian'); fazer(g, 'hejie', 'hejie_meitian')
    fazer(g, 'liushifu', 'liushifu_zhonglou'); fazer(g, 'laozhou', 'laozhou_zhonglou'); fazer(g, 'aqiang', 'aqiang_zhonglou')
    fazer(g, 'fangli', 'fangli_bangmang'); fazer(g, 'hejie', 'hejie_bangmang'); fazer(g, 'sujing', 'sujing_bangmang')
    expect(lerCaderno(xian.fios!, c => has(g.state, c)).filter(f => ['jiaren', 'meitian', 'zhonglou', 'bangmang'].includes(f.id)).every(f => f.fechado)).toBe(true)
    // ordem 2: meitian → zhonglou → jiaren → bangmang
    const h = jogo(level, ALL)
    fazer(h, 'aqiang', 'aqiang_meitian'); fazer(h, 'laozhou', 'laozhou_meitian'); fazer(h, 'hejie', 'hejie_meitian')
    fazer(h, 'liushifu', 'liushifu_zhonglou'); fazer(h, 'laozhou', 'laozhou_zhonglou'); fazer(h, 'aqiang', 'aqiang_zhonglou')
    fazer(h, 'sujing', 'sujing_jiaren'); fazer(h, 'fangli', 'fangli_jiaren'); fazer(h, 'liushifu', 'liushifu_jiaren')
    fazer(h, 'fangli', 'fangli_bangmang'); fazer(h, 'hejie', 'hejie_bangmang'); fazer(h, 'sujing', 'sujing_bangmang')
    expect(lerCaderno(xian.fios!, c => has(h.state, c)).filter(f => ['jiaren', 'meitian', 'zhonglou', 'bangmang'].includes(f.id)).every(f => f.fechado)).toBe(true)
    // ecos cruzados: liushifu lembra do celular da Hé Jiě (bangmang:hejie); laozhou também; aqiang lembra da encomenda (jiaren:liushifu)
    const e = jogo(level, ['liushifu:chuzuche', 'bangmang:hejie'])
    chegar(e, NPC('liushifu').at)
    expect(falas(e)).toMatch(/手机坏了/)
    const f = jogo(level, ['laozhou:gulou', 'zhonglou:liushifu', 'bangmang:hejie'])
    chegar(f, NPC('laozhou').at)
    expect(falas(f)).toMatch(/不是医生/)
    const a = jogo(level, ['aqiang:dagu', 'meitian:aqiang', 'zhonglou:laozhou', 'jiaren:liushifu'])
    chegar(a, NPC('aqiang').at)
    expect(falas(a)).toMatch(/快递/)
  })
  it('persistência no fim: salvar + visita nova não reabre cenas nem duplica XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['zhonglou:liushifu', 'zhonglou:laozhou', 'zhonglou:aqiang']))
    for (const id of ['liushifu', 'laozhou', 'aqiang']) {
      expect(cap(g2, id), id).toBeNull()
      chegar(g2, NPC(id).at)
      expect(g2.state.node, id).toBeNull()
    }
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })
  it('persistência no meio: o destino guardado leva direto ao Lǎo Zhōu, sem pedir de novo nem ganhar outro XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('liushifu').at)
    certa(g1)
    expect(g1.state.flags).toContain('zhonglou:liushifu')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(cap(g2, 'liushifu')).toBeNull()
    expect(cap(g2, 'laozhou')).toBe('laozhou_zhonglou')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Lǎo Zhōu/)
    chegar(g2, NPC('laozhou').at)
    expect(g2.state.node).toBe('laozhou_zhonglou')
    certa(g2)
    // fecho certo de primeira: prêmio (10) + bônus de primeira tentativa (gainXp 3)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
  it('rewardOnce: repetir a saída certa de um nó já feito não dá XP de novo', () => {
    const g = jogo(level, BASE)
    fazer(g, 'liushifu', 'liushifu_zhonglou')
    const xp = g.state.hero.xp
    g.state.flags = g.state.flags.filter(f => f !== 'zhonglou:liushifu')
    fazer(g, 'liushifu', 'liushifu_zhonglou')
    expect(g.state.hero.xp).toBe(xp)
  })
})

describe('zhonglou: pinyin do A1 e ausência de « em A2/B1', () => {
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const DIC: Record<string, string> = {
    你好: 'nǐ hǎo', 今天很冷: 'jīntiān hěn lěng', 太热了: 'tài rè le', 钟楼: 'zhōnglóu', 鼓楼: 'gǔlóu', 旁边: 'pángbiān',
    老周: 'lǎo zhōu', 刘师傅: 'liú shīfu', 阿强: 'ā qiáng', 师傅: 'shīfu', 哪儿: 'nǎr', 告诉: 'gàosu',
    多喝热茶: 'duō hē rèchá', 热茶: 'rèchá', 我七点起床: 'wǒ qī diǎn qǐchuáng', 起床: 'qǐchuáng', 每天: 'měitiān',
    早上: 'zǎoshang', 晚上: 'wǎnshang', 打鼓: 'dǎ gǔ', 周末: 'zhōumò', 喜欢: 'xǐhuan', 现在几点: 'xiànzài jǐ diǎn',
    现在七点: 'xiànzài qī diǎn', 几点: 'jǐ diǎn', 七点: 'qī diǎn', 不对: 'bú duì', 我不会: 'wǒ bú huì',
    手机: 'shǒujī', 坏了: 'huài le', 何姐: 'hé jiě', 方丽: 'fāng lì', 快递: 'kuàidì', 不是医生: 'bú shì yīshēng',
    医生: 'yīshēng', 药店: 'yàodiàn', 不舒服: 'bù shūfu', 一个: 'yí gè', 地铁: 'dìtiě', 老白: 'lǎo bái',
  }
  const QUARTO = /[àèìòùǜ]/
  it('A1 traz o pinyin exato entre «» (dicionário, sandhi de 不/一, pontuação final); A2 e B1 não', () => {
    let conferidas = 0
    for (const [de, pt] of pares(ZHONGLOU.A1)) {
      const m = /^«([^»]+)»/.exec(pt)
      expect(m, `${de} → ${pt}`).not.toBeNull()
      const py = m![1].toLowerCase()
      for (const [hz, esperado] of Object.entries(DIC)) if (de.includes(hz)) { expect(py, `${de} (${hz})`).toContain(esperado); conferidas++ }
      // 不 antes de 4º tom vira bú; 一 antes de 4º tom vira yí, antes dos outros vira yì
      for (const [, prox] of py.matchAll(/\bbù\s+([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)/gu)) expect(QUARTO.test(prox), `${de}: bù ${prox}`).toBe(false)
      for (const [, prox] of py.matchAll(/\byì\s+([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)/gu)) expect(QUARTO.test(prox), `${de}: yì ${prox}`).toBe(false)
      expect(py, de).not.toMatch(/\byī\s/)
      const fim = { '。': '.', '！': '!', '？': '?' }[de.slice(-1)]
      if (fim) expect(m![1].slice(-1), `${de} → ${m![1]}`).toBe(fim)
    }
    expect(conferidas).toBeGreaterThanOrEqual(40)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(ZHONGLOU[n])) expect(pt, de).not.toContain('«')
  })
})

describe("Xi'an: fios no caderno (#536, #631)", () => {
  it('preserva os 10 moradores e inclui jiaren, meitian, zhonglou e bangmang; metas missoes >= 4', () => {
    expect(xian.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['jiaren', 'meitian', 'zhonglou', 'bangmang']))
    expect(medir(xianMapa, xian).missoes).toBeGreaterThanOrEqual(4)
    expect(medir(xianMapa, xian).npcs).toBe(10)
  })
  it('memória da cidade guarda zhonglou: e bangmang:', () => {
    expect(xian.memoria).toEqual(expect.arrayContaining(['jiaren:', 'meitian:', 'zhonglou:', 'bangmang:']))
  })
})
