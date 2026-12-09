// Issue #832: fio `liangpi` (O lanche de Xi'an) em Xi'an · Beiyuanmen, o 7º fio do caderno (6 → 8).
// Aceites: percurso completo nos 3 níveis (Sū Jìng → Lǎo Zhōu → Fāng Lì), caderno (lerCaderno), errada que
// reformula com a forma certa (sem ser reordenação nem partícula), curiosidades, produção própria via sayFree
// (antes e depois de errar) + variantes adversariais erradas que nunca casam na certa, convivência com os outros
// 7 fios em ordem intercalada + ecos cruzados (só flags de fios em Line.if), persistência em captureMemory +
// resetCityVisit no meio e no fim (sem reabrir nem duplicar XP), rewardOnce, conversa livre do Lǎo Zhōu
// preservada, mandarim simplificado, pinyin exato no A1 (sem « em A2/B1), progressão A1→A2→B1, norte do
// currículo (`zh.can.pedir-comida`, `zh.can.comer-comida-de-xian`, `zh.can.agradecer-e-desculpar`,
// `zh.can.pedir-a-conta`, `zh.lex.肉夹馍`, `zh.lex.凉皮`, `zh.lex.鼓楼`, `zh.lex.钟楼`, `zh.lex.皮影`,
// `zh.lex.手机`, `zh.gram.*`) e metas missoes >= 8 / npcs = 10.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FICHAS_XIAN } from '../content/conversa/xian.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { LIANGPI } from '../content/xian-liangpi.ts'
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
// Base + capítulos anteriores dos 3 moradores de `liangpi` já feitos (prioridade dos fios 1–6 preservada)
const BASE = [
  'laoma:paomo', 'sujing:kuaidi', 'laozhou:gulou', 'fangli:shouji',
  'jiaren:recado', 'jiaren:fangli', 'bangmang:fangli', 'bangmang:hejie', 'bangmang:sujing',
  'lazi:sujing', 'lazi:hejie', 'lazi:fangli',
  'meitian:aqiang', 'meitian:laozhou', 'zhonglou:liushifu', 'zhonglou:laozhou',
  'ditu:aqiang', 'ditu:laozhou',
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
const fio = (g: Game) => lerCaderno(xian.fios!, c => has(g.state, c)).find(f => f.id === 'liangpi')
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
  chegar(g, NPC('sujing').at)
  expect(g.state.node).toBe('sujing_liangpi')
  dizer(g, '羊肉泡馍')
  expect(g.state.node).toBe('sujing_liangpi')
  expect(falas(g)).toMatch(/肉夹馍.*凉皮/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('liangpi:sujing')
  expect(fio(g)?.atual?.objetivo).toMatch(/Lǎo Zhōu/)

  chegar(g, NPC('laozhou').at)
  expect(g.state.node).toBe('laozhou_liangpi')
  dizer(g, '扫码')
  expect(g.state.node).toBe('laozhou_liangpi')
  expect(falas(g)).toMatch(/钟楼.*对面/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('liangpi:laozhou')
  expect(fio(g)?.atual?.objetivo).toMatch(/Fāng Lì/)

  chegar(g, NPC('fangli').at)
  expect(g.state.node).toBe('fangli_liangpi')
  dizer(g, '太贵了')
  expect(g.state.node).toBe('fangli_liangpi')
  expect(falas(g)).toMatch(/对不起.*买单.*谢谢/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('liangpi:fangli')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão liangpi: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/xian-liangpi.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa', () => {
    const ids = Object.keys(LIANGPI.A1).sort()
    expect(ids).toEqual(['fangli_liangpi', 'laozhou_liangpi', 'sujing_liangpi'])
    for (const n of LEVELS) {
      expect(Object.keys(LIANGPI[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(xian.dialog[n][id], `${n} ${id}`).toBe(LIANGPI[n][id])
        expect(LIANGPI[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(LIANGPI[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })
  it('capítulos nos moradores existentes, DEPOIS dos fios 1–6; os 4 com ficha de nó único seguem sem capitulos', () => {
    expect(xian.npcs.map(n => n.id)).toEqual(expect.arrayContaining(['xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou', 'hejie', 'liushifu', 'aqiang', 'fangli', 'sujing']))
    const caps: [string, string, string, string][] = [
      ['sujing', 'sujing_liangpi', 'laoma:paomo', 'liangpi:sujing'],
      ['laozhou', 'laozhou_liangpi', 'liangpi:sujing', 'liangpi:laozhou'],
      ['fangli', 'fangli_liangpi', 'liangpi:laozhou', 'liangpi:fangli'],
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
    expect(NPC('sujing').node).toBe('sujing_kuaidi')
    expect(NPC('laozhou').node).toBe('laozhou_gulou')
    expect(NPC('fangli').node).toBe('fangli_shouji')
    for (const id of ['laobai', 'laoma', 'xiaoyun', 'yangayi']) expect(NPC(id).capitulos ?? [], id).toEqual([])
  })
  it('norte: conferirNorte limpo; itens curriculares de liangpi ditos pelo jogador', () => {
    expect(conferirNorte(xian, CURRICULOS.zh)).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.zh, trechosDaCidade(xian)).map(c => [c.item, c]))
    const itens = [
      'zh.can.pedir-comida', 'zh.can.comer-comida-de-xian', 'zh.can.agradecer-e-desculpar', 'zh.can.pedir-a-conta',
      'zh.lex.肉夹馍', 'zh.lex.凉皮', 'zh.lex.鼓楼', 'zh.lex.钟楼', 'zh.lex.皮影', 'zh.lex.手机',
      'zh.gram.classificadores-basicos', 'zh.gram.zhe-na', 'zh.gram.hen-adjetivo', 'zh.gram.tai-le',
      'zh.gram.zai-estar', 'zh.gram.qing', 'zh.gram.le-mudanca',
    ]
    for (const id of itens) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('liangpi')), id).toBe(true)
    }
  })
  it('errada no índice 0 reformula com uma das formas certas (não é reordenação/partícula); curiosidades; saída fechar com producoes', () => {
    const chave = (t: string) => [...t.replace(/[，。！？、：\s]|[的了吗呢吧啊呀哦]/g, '')].sort().join('')
    for (const n of LEVELS) for (const id of Object.keys(LIANGPI[n])) {
      const no = LIANGPI[n][id]
      expect(no.choices[0].ok, `${n} ${id}`).toBe(false)
      const c = no.choices.find(x => x.ok && !x.info)!
      expect(no.choices.filter(x => x.ok && x.info).length, `${n} ${id}`).toBeGreaterThanOrEqual(2)
      expect(c.effect).toBe('fechar')
      expect(c.producoes?.length).toBeGreaterThanOrEqual(3)
      expect(c.rewardOnce).toBe(`${c.set![0]}:xp`)
      expect(c.reward).toEqual({ xp: id.startsWith('fangli') ? 20 : 10, friend: xian.speakers[id.split('_')[0]], stat: { cultura: 1 } })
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
  it('nenhuma Line.if usa as 9 flags base antigas; todo Line.if dos nós novos é flag de fio', () => {
    const ANTIGAS = ['laobai:roujiamo', 'yangayi:piying', 'aqiang:dagu', 'hejie:yaodian', 'liushifu:chuzuche', 'laoma:pediu', 'laoma:paomo', 'xiaoyun:oi', 'xiaoyun:beiyuanmen', 'fangli:shouji', 'sujing:kuaidi']
    const flagsDeFio = xian.fios!.flatMap(f => f.etapas.map(e => String(e.feito)))
    for (const n of LEVELS) for (const no of Object.values(LIANGPI[n])) {
      for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
        for (const c of ([] as string[]).concat(l.if ?? [])) {
          expect(ANTIGAS, String(c)).not.toContain(c)
          expect(flagsDeFio, String(c)).toContain(c)
        }
      }
    }
  })
  it('a conversa livre do Lǎo Zhōu não é engolida quando liangpi não está aberto e volta ao terminar', () => {
    const g = jogo('A1', ['laozhou:gulou', 'laoma:paomo', 'meitian:aqiang', 'meitian:laozhou', 'zhonglou:liushifu', 'zhonglou:laozhou', 'ditu:aqiang', 'ditu:laozhou'])
    expect(cap(g, 'laozhou')).toBeNull()
    expect(livre(g, 'laozhou')).toBe('laozhou')
    expect(substituiCena(g, 'laozhou')).toBe(false)
    g.state.flags.push('liangpi:sujing')
    expect(cap(g, 'laozhou')).toBe('laozhou_liangpi')
    expect(livre(g, 'laozhou')).toBeNull()
    g.state.flags.push('liangpi:laozhou')
    expect(cap(g, 'laozhou')).toBeNull()
    expect(livre(g, 'laozhou')).toBe('laozhou')
  })
})

describe.each(LEVELS)('fio liangpi jogado (%s)', level => {
  it('percurso completo: Sū Jìng → Lǎo Zhōu → Fāng Lì, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Sū Jìng/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })
  it('sayFree: toda opção digitada casa com ela mesma, producoes gera producaoPropria e formas erradas não casam na certa', () => {
    const abrir: Record<string, string[]> = {
      sujing_liangpi: [...BASE],
      laozhou_liangpi: [...BASE, 'liangpi:sujing'],
      fangli_liangpi: [...BASE, 'liangpi:sujing', 'liangpi:laozhou'],
    }
    const npcDe: Record<string, string> = { sujing_liangpi: 'sujing', laozhou_liangpi: 'laozhou', fangli_liangpi: 'fangli' }
    const erradasAdv: Record<string, string[]> = {
      sujing_liangpi: ['老白卖羊肉泡馍', '老白做羊肉泡馍吗'],
      laozhou_liangpi: ['老周你用手机扫码', '用手机扫码吧'],
      fangli_liangpi: ['太贵了我不买', '二十块太贵了不买了'],
    }
    for (const id of Object.keys(LIANGPI[level])) {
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
      const c = LIANGPI[level][id].choices.find(x => x.ok && !x.info)!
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
  it('não disputa o começo e runBot fecha sem tocar em flag de liangpi', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('xiaoyun').at)
    for (const id of ['sujing', 'laozhou', 'fangli']) expect(cap(g, id), id).not.toMatch(/liangpi/)
    const bot = runBot(newGame(xian, xianMapa, level, { now: 1000 }, rpg), step)
    expect(bot.phase).toBe('fim')
    expect(bot.flags.some(f => f.startsWith('liangpi:'))).toBe(false)
  })
  it('convive com os outros 7 fios; todos os 8 fecham e os ecos cruzados aparecem', () => {
    const g = jogo(level, ALL_BASE)
    fazer(g, 'sujing', 'sujing_jiaren'); fazer(g, 'fangli', 'fangli_jiaren'); fazer(g, 'liushifu', 'liushifu_jiaren')
    fazer(g, 'aqiang', 'aqiang_meitian'); fazer(g, 'laozhou', 'laozhou_meitian'); fazer(g, 'hejie', 'hejie_meitian')
    fazer(g, 'liushifu', 'liushifu_zhonglou'); fazer(g, 'laozhou', 'laozhou_zhonglou'); fazer(g, 'aqiang', 'aqiang_zhonglou')
    fazer(g, 'fangli', 'fangli_bangmang'); fazer(g, 'hejie', 'hejie_bangmang'); fazer(g, 'sujing', 'sujing_bangmang')
    fazer(g, 'sujing', 'sujing_lazi'); fazer(g, 'aqiang', 'aqiang_ditu'); fazer(g, 'hejie', 'hejie_lazi')
    fazer(g, 'laozhou', 'laozhou_ditu'); fazer(g, 'fangli', 'fangli_lazi'); fazer(g, 'liushifu', 'liushifu_ditu')
    fazer(g, 'sujing', 'sujing_liangpi'); fazer(g, 'aqiang', 'aqiang_qingzhensi')
    fazer(g, 'laozhou', 'laozhou_liangpi'); fazer(g, 'hejie', 'hejie_qingzhensi')
    fazer(g, 'fangli', 'fangli_liangpi'); fazer(g, 'liushifu', 'liushifu_qingzhensi')
    const todos = ['jiaren', 'meitian', 'zhonglou', 'bangmang', 'lazi', 'ditu', 'liangpi', 'qingzhensi']
    expect(lerCaderno(xian.fios!, c => has(g.state, c)).filter(f => todos.includes(f.id)).every(f => f.fechado)).toBe(true)

    const e1 = jogo(level, [...BASE, 'ditu:laozhou', 'lazi:sujing'])
    chegar(e1, NPC('sujing').at)
    expect(e1.state.node).toBe('sujing_liangpi')
    expect(falas(e1)).toMatch(/地图/)
    expect(falas(e1)).toMatch(/辣子/)

    const e2 = jogo(level, [...BASE, 'liangpi:sujing', 'zhonglou:laozhou', 'qingzhensi:aqiang'])
    chegar(e2, NPC('laozhou').at)
    expect(e2.state.node).toBe('laozhou_liangpi')
    expect(falas(e2)).toMatch(/钟楼/)
    expect(falas(e2)).toMatch(/清真寺/)

    const e3 = jogo(level, [...BASE, 'liangpi:sujing', 'liangpi:laozhou', 'lazi:fangli', 'qingzhensi:hejie'])
    chegar(e3, NPC('fangli').at)
    expect(e3.state.node).toBe('fangli_liangpi')
    expect(falas(e3)).toMatch(/辣子/)
    expect(falas(e3)).toMatch(/热水/)
  })
  it('persistência no fim: salvar + visita nova não reabre cenas nem duplica XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['liangpi:sujing', 'liangpi:laozhou', 'liangpi:fangli']))
    for (const id of ['sujing', 'laozhou', 'fangli']) {
      expect(cap(g2, id), id).toBeNull()
      chegar(g2, NPC(id).at)
      expect(g2.state.node, id).toBeNull()
    }
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.fechado).toBe(true)
  })
  it('persistência no meio: etapa 1 salva leva direto ao Lǎo Zhōu, sem repetir nem duplicar XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    chegar(g1, NPC('sujing').at)
    certa(g1)
    expect(g1.state.flags).toContain('liangpi:sujing')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(cap(g2, 'sujing')).toBeNull()
    expect(cap(g2, 'laozhou')).toBe('laozhou_liangpi')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Lǎo Zhōu/)
    chegar(g2, NPC('laozhou').at)
    expect(g2.state.node).toBe('laozhou_liangpi')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
  it('rewardOnce: repetir a saída certa de um nó já feito não dá XP de novo', () => {
    const g = jogo(level, BASE)
    fazer(g, 'sujing', 'sujing_liangpi')
    const xp = g.state.hero.xp
    g.state.flags = g.state.flags.filter(f => f !== 'liangpi:sujing')
    fazer(g, 'sujing', 'sujing_liangpi')
    expect(g.state.hero.xp).toBe(xp)
  })
})

describe('liangpi: mandarim simplificado, pinyin do A1, ausência de « em A2/B1 e progressão', () => {
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const TRADICIONAL = /[們這個說話來時對學會國馬鐘樓藥頭點錢車開麼還過見問門長東廣場風熱歡碼電視機壞給讓買賣幫謝請媽記愛聽難遠兒裡邊]/u
  const DIC: Record<string, string> = {
    你好: 'nǐ hǎo', 羊肉泡馍: 'yángròu pàomó', 肉夹馍: 'ròujiāmó', 凉皮: 'liángpí', 老马: 'lǎo mǎ', 老白: 'lǎo bái',
    老周: 'lǎo zhōu', 方丽: 'fāng lì', 杨阿姨: 'yáng āyí', 阿强: 'ā qiáng', 何姐: 'hé jiě', 鼓楼: 'gǔlóu',
    钟楼: 'zhōnglóu', 对面: 'duìmiàn', 旁边: 'pángbiān', 地图: 'dìtú', 辣子: 'làzi', 牛肉: 'niúròu',
    太贵了: 'tài guì le', 不贵: 'bú guì', 一共: 'yígòng', 二十块: 'èrshí kuài', 一个: 'yí gè', 手机: 'shǒujī',
    没有: 'méiyǒu', 扫码: 'sǎo mǎ', 买单: 'mǎidān', 打包: 'dǎbāo', 皮影: 'píyǐng', 刻刀: 'kèdāo',
    牛皮: 'niúpí', 清真寺: 'qīngzhēnsì', 热水: 'rèshuǐ', 对不起: 'duìbuqǐ', 没关系: 'méi guānxi',
    不客气: 'bú kèqi', 谢谢: 'xièxie', 不是: 'bú shì', 不远: 'bù yuǎn', 不买: 'bù mǎi', 三个人: 'sān gè rén',
  }
  const QUARTO = /[àèìòùǜ]/
  it('só caracteres simplificados e progressão real A1 → A2 → B1', () => {
    for (const n of LEVELS) for (const [de] of pares(LIANGPI[n])) {
      expect(de, `${n}: ${de}`).not.toMatch(TRADICIONAL)
      expect(de, `${n}: ${de}`).toMatch(/\p{Script=Han}/u)
    }
    for (const id of Object.keys(LIANGPI.A1)) {
      const ok = (n: Level) => LIANGPI[n][id].choices.find(c => c.ok && !c.info)!.de
      expect(ok('A2'), id).not.toBe(ok('A1'))
      expect(ok('B1'), id).not.toBe(ok('A2'))
    }
  })
  it('A1 traz o pinyin exato entre «» (dicionário, sandhi de 不/一, pontuação final); A2 e B1 não', () => {
    let conferidas = 0
    for (const [de, pt] of pares(LIANGPI.A1)) {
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
    expect(conferidas).toBeGreaterThanOrEqual(50)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(LIANGPI[n])) expect(pt, de).not.toContain('«')
  })
})

describe("Xi'an: 8 fios no caderno (#832)", () => {
  it('preserva os 10 moradores e soma liangpi e qingzhensi aos 6 fios anteriores; metas missoes >= 8', () => {
    expect(xian.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['jiaren', 'meitian', 'zhonglou', 'bangmang', 'lazi', 'ditu', 'liangpi', 'qingzhensi']))
    expect(medir(xianMapa, xian).missoes).toBeGreaterThanOrEqual(8)
    expect(medir(xianMapa, xian).npcs).toBeGreaterThanOrEqual(10)
  })
  it('memória da cidade guarda liangpi: e qingzhensi:', () => {
    expect(xian.memoria).toEqual(expect.arrayContaining(['jiaren:', 'meitian:', 'zhonglou:', 'bangmang:', 'lazi:', 'ditu:', 'liangpi:', 'qingzhensi:']))
  })
})
