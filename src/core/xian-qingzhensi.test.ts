// Issue #832: fio `qingzhensi` (A Grande Mesquita) em Xi'an · Beiyuanmen, o 8º fio do caderno (6 → 8).
// Aceites: percurso completo nos 3 níveis (Ā Qiáng → Hé Jiě → Liú Shīfu), caderno (lerCaderno), errada que
// reformula com a forma certa (sem ser reordenação nem partícula), curiosidades, produção própria via sayFree
// (antes e depois de errar) + variantes adversariais erradas que nunca casam na certa, convivência com os outros
// 7 fios em ordem intercalada + ecos cruzados (só flags de fios em Line.if), persistência em captureMemory +
// resetCityVisit no meio e no fim (sem reabrir nem duplicar XP), rewardOnce, conversa livre da Hé Jiě
// preservada, mandarim simplificado, pinyin exato no A1 (sem « em A2/B1), progressão A1→A2→B1, norte do
// currículo (`zh.can.apresentar-se`, `zh.can.perguntar-caminho`, `zh.can.explicar-sintomas`,
// `zh.can.pegar-taxi-ou-metro`, `zh.can.agradecer-e-desculpar`, `zh.lex.清真寺`, `zh.lex.药店`, `zh.lex.热水`,
// `zh.gram.*`) e metas missoes >= 8 / npcs = 10.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FICHAS_XIAN } from '../content/conversa/xian.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { QINGZHENSI } from '../content/xian-qingzhensi.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { xian } from '../content/xian.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { runBot } from './bot.ts'
import { lerCaderno } from './caderno.ts'
import { moradorParaConversaLivre, substituiCena } from './conversa/gatilho.ts'
import { conferirNorte, cobertura, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, has, newGame, npcPos, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { medir } from './metas.ts'
import { LEVELS, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => xian.npcs.find(n => n.id === id)!
// Base + capítulos anteriores dos 3 moradores de `qingzhensi` já feitos (prioridade dos fios 1–6 preservada)
const BASE = [
  'xiaoyun:beiyuanmen', 'aqiang:dagu', 'hejie:yaodian', 'liushifu:chuzuche',
  'meitian:aqiang', 'meitian:laozhou', 'meitian:hejie',
  'zhonglou:liushifu', 'zhonglou:laozhou', 'zhonglou:aqiang',
  'bangmang:fangli', 'bangmang:hejie',
  'jiaren:recado', 'jiaren:fangli', 'jiaren:liushifu',
  'lazi:sujing', 'lazi:hejie',
  'ditu:aqiang', 'ditu:laozhou', 'ditu:liushifu',
]
const ALL_BASE = [
  'xiaoyun:oi', 'xiaoyun:beiyuanmen', 'laoma:pediu', 'laoma:paomo', 'laobai:roujiamo', 'yangayi:piying',
  'sujing:kuaidi', 'fangli:shouji', 'liushifu:chuzuche', 'aqiang:dagu', 'laozhou:gulou', 'hejie:yaodian',
]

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
const fio = (g: Game) => lerCaderno(xian.fios!, c => has(g.state, c)).find(f => f.id === 'qingzhensi')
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
function livre(g: Game, npc: string) {
  g.state.closedNear = null
  const p = npcPos(g, npc)
  g.state.player = { x: p.x + 1.2, z: p.z }
  return moradorParaConversaLivre(g, id => id in FICHAS_XIAN)
}

function percurso(g: Game) {
  chegar(g, NPC('aqiang').at)
  expect(g.state.node).toBe('aqiang_qingzhensi')
  dizer(g, '不认识小云')
  expect(g.state.node).toBe('aqiang_qingzhensi')
  expect(falas(g)).toMatch(/我是巴西人.*清真寺怎么走/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('qingzhensi:aqiang')
  expect(fio(g)?.atual?.objetivo).toMatch(/Hé Jiě/)

  chegar(g, NPC('hejie').at)
  expect(g.state.node).toBe('hejie_qingzhensi')
  dizer(g, '大鼓')
  expect(g.state.node).toBe('hejie_qingzhensi')
  expect(falas(g)).toMatch(/我头疼.*药店有热水吗/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('qingzhensi:hejie')
  expect(fio(g)?.atual?.objetivo).toMatch(/Liú Shīfu/)

  chegar(g, NPC('liushifu').at)
  expect(g.state.node).toBe('liushifu_qingzhensi')
  dizer(g, '肉夹馍')
  expect(g.state.node).toBe('liushifu_qingzhensi')
  expect(falas(g)).toMatch(/清真寺.*地铁.*几号线/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('qingzhensi:liushifu')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão qingzhensi: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/xian-qingzhensi.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa', () => {
    const ids = Object.keys(QINGZHENSI.A1).sort()
    expect(ids).toEqual(['aqiang_qingzhensi', 'hejie_qingzhensi', 'liushifu_qingzhensi'])
    for (const n of LEVELS) {
      expect(Object.keys(QINGZHENSI[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(xian.dialog[n][id], `${n} ${id}`).toBe(QINGZHENSI[n][id])
        expect(QINGZHENSI[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(QINGZHENSI[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })
  it('capítulos nos moradores existentes, DEPOIS dos fios 1–6; os 4 com ficha de nó único seguem sem capitulos', () => {
    expect(xian.npcs.map(n => n.id)).toEqual(expect.arrayContaining(['xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou', 'hejie', 'liushifu', 'aqiang', 'fangli', 'sujing']))
    const caps: [string, string, string, string][] = [
      ['aqiang', 'aqiang_qingzhensi', 'xiaoyun:beiyuanmen', 'qingzhensi:aqiang'],
      ['hejie', 'hejie_qingzhensi', 'qingzhensi:aqiang', 'qingzhensi:hejie'],
      ['liushifu', 'liushifu_qingzhensi', 'qingzhensi:hejie', 'qingzhensi:liushifu'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      const list = m.capitulos ?? []
      const idx = list.findIndex(c => c.node === node && c.if === iff && c.done === done)
      expect(idx, id).toBeGreaterThanOrEqual(3)
      expect(list[0].node, id).toMatch(/_(jiaren|meitian)$/)
      expect(list[1].node, id).toMatch(/_(zhonglou|bangmang)$/)
      expect(list[2].node, id).toMatch(/_(lazi|ditu)$/)
    }
    expect(NPC('aqiang').node).toBe('aqiang_dagu')
    expect(NPC('hejie').node).toBe('hejie_yaodian')
    expect(NPC('liushifu').node).toBe('liushifu_chuzuche')
    for (const id of ['laobai', 'laoma', 'xiaoyun', 'yangayi']) expect(NPC(id).capitulos ?? [], id).toEqual([])
  })
  it('norte: conferirNorte limpo; itens curriculares de qingzhensi ditos pelo jogador', () => {
    expect(conferirNorte(xian, CURRICULOS.zh)).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.zh, trechosDaCidade(xian)).map(c => [c.item, c]))
    const itens = [
      'zh.can.apresentar-se', 'zh.can.perguntar-caminho', 'zh.can.explicar-sintomas',
      'zh.can.pegar-taxi-ou-metro', 'zh.can.agradecer-e-desculpar',
      'zh.lex.清真寺', 'zh.lex.药店', 'zh.lex.热水',
      'zh.gram.jiao-nome', 'zh.gram.shi', 'zh.gram.zenme-le', 'zh.gram.zenme',
    ]
    for (const id of itens) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('qingzhensi')), id).toBe(true)
    }
  })
  it('errada no índice 0 reformula com uma das formas certas (não é reordenação/partícula); curiosidades; saída fechar com producoes', () => {
    const chave = (t: string) => [...t.replace(/[，。！？、：\s]|[的了吗呢吧啊呀哦]/g, '')].sort().join('')
    for (const n of LEVELS) for (const id of Object.keys(QINGZHENSI[n])) {
      const no = QINGZHENSI[n][id]
      expect(no.choices[0].ok, `${n} ${id}`).toBe(false)
      const c = no.choices.find(x => x.ok && !x.info)!
      expect(no.choices.filter(x => x.ok && x.info).length, `${n} ${id}`).toBeGreaterThanOrEqual(2)
      expect(c.effect).toBe('fechar')
      expect(c.producoes?.length).toBeGreaterThanOrEqual(3)
      expect(c.rewardOnce).toBe(`${c.set![0]}:xp`)
      expect(c.reward).toEqual({ xp: id.startsWith('liushifu') ? 20 : 10, friend: xian.speakers[id.split('_')[0]], stat: { cultura: 1 } })
      for (const okc of no.choices.filter(x => x.ok)) {
        expect(chave(no.choices[0].de), `${n} ${id}: ${no.choices[0].de} × ${okc.de}`).not.toBe(chave(okc.de))
      }
      const formas = [...(c.producoes ?? []), c.de]
      const who = id.split('_')[0]
      const boca = (no.choices[0].reply ?? []).filter(l => l.who === who).map(l => l.de).join(' ')
      expect(formas.some(f => boca.includes(f)), `${n} ${id}: ${boca}`).toBe(true)
      expect(no.choices.some(x => x.effect === 'fim')).toBe(false)
    }
  })
  it('nenhuma Line.if usa as flags base antigas; todo Line.if dos nós novos é flag de fio', () => {
    const ANTIGAS = ['laobai:roujiamo', 'yangayi:piying', 'aqiang:dagu', 'hejie:yaodian', 'liushifu:chuzuche', 'laoma:pediu', 'laoma:paomo', 'xiaoyun:oi', 'xiaoyun:beiyuanmen', 'fangli:shouji', 'sujing:kuaidi']
    const flagsDeFio = xian.fios!.flatMap(f => f.etapas.map(e => String(e.feito)))
    for (const n of LEVELS) for (const no of Object.values(QINGZHENSI[n])) {
      for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
        for (const c of ([] as string[]).concat(l.if ?? [])) {
          expect(ANTIGAS, String(c)).not.toContain(c)
          expect(flagsDeFio, String(c)).toContain(c)
        }
      }
    }
  })
  it('a conversa livre da Hé Jiě não é engolida quando qingzhensi não está aberto e volta ao terminar', () => {
    const g = jogo('A1', ['hejie:yaodian', 'xiaoyun:beiyuanmen', 'meitian:laozhou', 'meitian:hejie', 'bangmang:fangli', 'bangmang:hejie', 'lazi:sujing', 'lazi:hejie'])
    expect(cap(g, 'hejie')).toBeNull()
    expect(livre(g, 'hejie')).toBe('hejie')
    expect(substituiCena(g, 'hejie')).toBe(false)
    g.state.flags.push('qingzhensi:aqiang')
    expect(cap(g, 'hejie')).toBe('hejie_qingzhensi')
    expect(livre(g, 'hejie')).toBeNull()
    g.state.flags.push('qingzhensi:hejie')
    expect(cap(g, 'hejie')).toBeNull()
    expect(livre(g, 'hejie')).toBe('hejie')
  })
})

describe.each(LEVELS)('fio qingzhensi jogado (%s)', level => {
  it('percurso completo: Ā Qiáng → Hé Jiě → Liú Shīfu, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Ā Qiáng/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })
  it('sayFree: toda opção digitada casa com ela mesma, producoes gera producaoPropria e formas erradas não casam na certa', () => {
    const abrir: Record<string, string[]> = {
      aqiang_qingzhensi: [...BASE],
      hejie_qingzhensi: [...BASE, 'qingzhensi:aqiang'],
      liushifu_qingzhensi: [...BASE, 'qingzhensi:aqiang', 'qingzhensi:hejie'],
    }
    const npcDe: Record<string, string> = { aqiang_qingzhensi: 'aqiang', hejie_qingzhensi: 'hejie', liushifu_qingzhensi: 'liushifu' }
    const erradasAdv: Record<string, string[]> = {
      aqiang_qingzhensi: ['我不认识小云，我要睡觉', '不认识小云我要回家睡觉'],
      hejie_qingzhensi: ['我要买大鼓', '我想买一个大鼓'],
      liushifu_qingzhensi: ['我要买肉夹馍和凉皮', '买两个肉夹馍和凉皮'],
    }
    for (const id of Object.keys(QINGZHENSI[level])) {
      const g0 = jogo(level, abrir[id])
      chegar(g0, NPC(npcDe[id]).at)
      expect(g0.state.node, `${level} ${id}`).toBe(id)
      const textos = visibleChoices(g0).map(x => x.de)
      for (const t of textos) {
        const gt = jogo(level, abrir[id])
        chegar(gt, NPC(npcDe[id]).at)
        expect(sayFree(gt, t)?.de, `${level} ${id} "${t}"`).toBe(t)
      }
      for (const err of erradasAdv[id]) {
        const ge = jogo(level, abrir[id])
        chegar(ge, NPC(npcDe[id]).at)
        const r = sayFree(ge, err)
        expect(r?.ok && !r.info, `${level} ${id} err "${err}" → ${r?.de}`).not.toBe(true)
      }
      const c = QINGZHENSI[level][id].choices.find(x => x.ok && !x.info)!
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
        expect(proprias, `${level} ${id} errarAntes=${errarAntes}`).toBe(c.producoes!.length)
      }
    }
  })
  it('não disputa o começo e runBot fecha sem tocar em flag de qingzhensi', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('xiaoyun').at)
    for (const id of ['aqiang', 'hejie', 'liushifu']) expect(cap(g, id), id).not.toMatch(/qingzhensi/)
    const bot = runBot(newGame(xian, xianMapa, level, { now: 1000 }, rpg), step)
    expect(bot.phase).toBe('fim')
    expect(bot.flags.some(f => f.startsWith('qingzhensi:'))).toBe(false)
  })
  it('convive com os outros 7 fios em ordem intercalada; todos os 8 fecham e os ecos cruzados aparecem', () => {
    const g = jogo(level, ALL_BASE)
    fazer(g, 'aqiang', 'aqiang_meitian'); fazer(g, 'sujing', 'sujing_jiaren')
    fazer(g, 'liushifu', 'liushifu_zhonglou'); fazer(g, 'fangli', 'fangli_jiaren')
    fazer(g, 'laozhou', 'laozhou_meitian'); fazer(g, 'laozhou', 'laozhou_zhonglou')
    fazer(g, 'aqiang', 'aqiang_zhonglou'); fazer(g, 'aqiang', 'aqiang_ditu')
    fazer(g, 'fangli', 'fangli_bangmang'); fazer(g, 'hejie', 'hejie_meitian'); fazer(g, 'hejie', 'hejie_bangmang')
    fazer(g, 'sujing', 'sujing_bangmang'); fazer(g, 'sujing', 'sujing_lazi')
    fazer(g, 'liushifu', 'liushifu_jiaren'); fazer(g, 'laozhou', 'laozhou_ditu'); fazer(g, 'liushifu', 'liushifu_ditu')
    fazer(g, 'hejie', 'hejie_lazi'); fazer(g, 'fangli', 'fangli_lazi')
    fazer(g, 'aqiang', 'aqiang_qingzhensi'); fazer(g, 'sujing', 'sujing_liangpi')
    fazer(g, 'hejie', 'hejie_qingzhensi'); fazer(g, 'laozhou', 'laozhou_liangpi')
    fazer(g, 'liushifu', 'liushifu_qingzhensi'); fazer(g, 'fangli', 'fangli_liangpi')
    const todos = ['jiaren', 'meitian', 'zhonglou', 'bangmang', 'lazi', 'ditu', 'liangpi', 'qingzhensi']
    expect(lerCaderno(xian.fios!, c => has(g.state, c)).filter(f => todos.includes(f.id)).every(f => f.fechado)).toBe(true)

    const e1 = jogo(level, [...BASE, 'liangpi:sujing', 'meitian:aqiang'])
    chegar(e1, NPC('aqiang').at)
    expect(e1.state.node).toBe('aqiang_qingzhensi')
    expect(falas(e1)).toMatch(/肉夹馍/)
    expect(falas(e1)).toMatch(/七点起床/)

    const e2 = jogo(level, [...BASE, 'qingzhensi:aqiang', 'liangpi:laozhou', 'bangmang:sujing'])
    chegar(e2, NPC('hejie').at)
    expect(e2.state.node).toBe('hejie_qingzhensi')
    expect(falas(e2)).toMatch(/肉夹馍/)
    expect(falas(e2)).toMatch(/新手机/)

    const e3 = jogo(level, [...BASE, 'qingzhensi:aqiang', 'qingzhensi:hejie', 'liangpi:fangli', 'ditu:liushifu'])
    chegar(e3, NPC('liushifu').at)
    expect(e3.state.node).toBe('liushifu_qingzhensi')
    expect(falas(e3)).toMatch(/买单/)
    expect(falas(e3)).toMatch(/鼓楼附近/)
  })
  it('persistência no fim: salvar + visita nova não reabre cenas nem duplica XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['qingzhensi:aqiang', 'qingzhensi:hejie', 'qingzhensi:liushifu']))
    for (const id of ['aqiang', 'hejie', 'liushifu']) {
      expect(cap(g2, id), id).toBeNull()
      chegar(g2, NPC(id).at)
      expect(g2.state.node, id).toBeNull()
    }
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })
  it('persistência no meio: etapa 1 salva leva direto à Hé Jiě, sem repetir nem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('aqiang').at)
    certa(g1)
    expect(g1.state.flags).toContain('qingzhensi:aqiang')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(cap(g2, 'aqiang')).toBeNull()
    expect(cap(g2, 'hejie')).toBe('hejie_qingzhensi')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Hé Jiě/)
    chegar(g2, NPC('hejie').at)
    expect(g2.state.node).toBe('hejie_qingzhensi')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
  it('rewardOnce: repetir a saída certa de um nó já feito não dá XP de novo', () => {
    const g = jogo(level, BASE)
    fazer(g, 'aqiang', 'aqiang_qingzhensi')
    const xp = g.state.hero.xp
    g.state.flags = g.state.flags.filter(f => f !== 'qingzhensi:aqiang')
    fazer(g, 'aqiang', 'aqiang_qingzhensi')
    expect(g.state.hero.xp).toBe(xp)
  })
})

describe('qingzhensi: mandarim simplificado, pinyin do A1, ausência de « em A2/B1 e progressão', () => {
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const TRADICIONAL = /[們這個說話來時對學會國馬鐘樓藥頭點錢車開麼還過見問門長東廣場風熱歡碼電視機壞給讓買賣幫謝請媽記愛聽難遠兒裡邊]/u
  const DIC: Record<string, string> = {
    你好: 'nǐ hǎo', 阿强: 'ā qiáng', 小云: 'xiǎo yún', 何姐: 'hé jiě', 刘师傅: 'liú shīfu', 老周: 'lǎo zhōu',
    方丽: 'fāng lì', 杨阿姨: 'yáng āyí', 巴西: 'bāxī', 化觉巷: 'huàjuéxiàng', 大皮院: 'dàpíyuàn',
    清真寺: 'qīngzhēnsì', 肉夹馍: 'ròujiāmó', 凉皮: 'liángpí', 起床: 'qǐchuáng', 打鼓: 'dǎ gǔ', 不认识: 'bú rènshi',
    睡觉: 'shuìjiào', 朋友: 'péngyou', 怎么走: 'zěnme zǒu', 对面: 'duìmiàn', 旁边: 'pángbiān', 皮影: 'píyǐng',
    一直往前走: 'yìzhí wǎng qián zǒu', 不远: 'bù yuǎn', 药店: 'yàodiàn', 怎么了: 'zěnme le', 不舒服: 'bù shūfu',
    热水: 'rèshuǐ', 手机: 'shǒujī', 大鼓: 'dàgǔ', 一个: 'yí gè', 头疼: 'tóu téng', 感冒药: 'gǎnmàoyào',
    体温计: 'tǐwēnjì', 二十块: 'èrshí kuài', 一天三次: 'yì tiān sān cì', 西安站: "xī'ān zhàn", 买单: 'mǎidān',
    鼓楼附近: 'gǔlóu fùjìn', 不卖: 'bú mài', 地铁: 'dìtiě', 几号线: 'jǐ hào xiàn', 四号线: 'sì hào xiàn',
    师傅: 'shīfu', 谢谢: 'xièxie', 不客气: 'bú kèqi',
  }
  const QUARTO = /[àèìòùǜ]/
  it('só caracteres simplificados e progressão real A1 → A2 → B1', () => {
    for (const n of LEVELS) for (const [de] of pares(QINGZHENSI[n])) {
      expect(de, `${n}: ${de}`).not.toMatch(TRADICIONAL)
      expect(de, `${n}: ${de}`).toMatch(/\p{Script=Han}/u)
    }
    for (const id of Object.keys(QINGZHENSI.A1)) {
      const ok = (n: Level) => QINGZHENSI[n][id].choices.find(c => c.ok && !c.info)!.de
      expect(ok('A2'), id).not.toBe(ok('A1'))
      expect(ok('B1'), id).not.toBe(ok('A2'))
    }
  })
  it('A1 traz o pinyin exato entre «» (dicionário, sandhi de 不/一, pontuação final); A2 e B1 não', () => {
    let conferidas = 0
    for (const [de, pt] of pares(QINGZHENSI.A1)) {
      const m = /^«([^»]+)»/.exec(pt)
      expect(m, `${de} → ${pt}`).not.toBeNull()
      const py = m![1].toLowerCase()
      for (const [hz, esperado] of Object.entries(DIC)) if (de.includes(hz)) { expect(py, `${de} (${hz})`).toContain(esperado); conferidas++ }
      for (const [, prox] of py.matchAll(/\bbù\s+([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)/gu)) expect(QUARTO.test(prox), `${de}: bù ${prox}`).toBe(false)
      for (const [, prox] of py.matchAll(/\byì\s+([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)/gu)) expect(QUARTO.test(prox), `${de}: yì ${prox}`).toBe(false)
      expect(py, de).not.toMatch(/\byī\s/)
      const fim = { '。': '.', '！': '!', '？': '?', '：': ':' }[de.slice(-1)]
      if (fim) expect(m![1].slice(-1), `${de} → ${m![1]}`).toBe(fim)
    }
    expect(conferidas).toBeGreaterThanOrEqual(55)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(QINGZHENSI[n])) expect(pt, de).not.toContain('«')
  })
})

describe("Xi'an: cânone das fichas e 8 fios no caderno (#832)", () => {
  it('respeita cânone de Hé Jiě (二十块, 热水), Lǎo Zhōu (我没有手机) e Fāng Lì (三个人)', () => {
    expect(FICHAS_XIAN.hejie.fatos.join(' ')).toContain('二十块')
    expect(FICHAS_XIAN.laozhou.fatos.join(' ')).toContain('我没有手机')
    for (const level of LEVELS) {
      const hj = [
        ...QINGZHENSI[level].hejie_qingzhensi.lines.map(l => l.de),
        ...QINGZHENSI[level].hejie_qingzhensi.choices.flatMap(c => [c.de, ...(c.reply ?? []).map(l => l.de)]),
      ].join(' ')
      expect(hj, level).toMatch(/感冒药.*二十块/)
      expect(hj, level).toMatch(/多喝热水/)
    }
  })
  it('preserva os 10 moradores e soma liangpi e qingzhensi aos 6 fios anteriores; metas missoes >= 8', () => {
    expect(xian.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['jiaren', 'meitian', 'zhonglou', 'bangmang', 'lazi', 'ditu', 'liangpi', 'qingzhensi']))
    expect(medir(xianMapa, xian).missoes).toBeGreaterThanOrEqual(8)
    expect(medir(xianMapa, xian).npcs).toBeGreaterThanOrEqual(10)
  })
})
