// Issue #631: fio `lazi` (A pimenta de Xi'an) em Xi'an · Beiyuanmen, o 5º fio do caderno (4 → 6).
// Aceites: percurso completo nos 3 níveis (Sū Jìng → Hé Jiě → Fāng Lì), caderno (lerCaderno), errada que
// reformula com a forma certa (sem ser reordenação nem partícula), curiosidade, produção própria via sayFree
// (antes e depois de errar), convivência com os outros 5 fios em qualquer ordem + ecos cruzados (só flags de
// fios em Line.if), persistência em captureMemory + resetCityVisit no meio e no fim (sem reabrir nem duplicar
// XP), rewardOnce, mandarim simplificado, pinyin exato no A1 (sem « em A2/B1), progressão A1→A2→B1, norte do
// currículo (`zh.can.pechinchar`, `zh.lex.辣子`, `zh.lex.牛肉`, `zh.lex.感冒药`, `zh.lex.体温计`, `zh.lex.二维码`)
// e metas missoes >= 6 / npcs = 10. A Hé Jiě entra como etapa 2 (conversa livre preservada).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FICHAS_XIAN } from '../content/conversa/xian.ts'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { LAZI } from '../content/xian-lazi.ts'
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
// Base + capítulos anteriores dos 3 moradores de `lazi` já feitos (prioridade dos fios 1–4 preservada)
const BASE = [
  'laobai:roujiamo', 'sujing:kuaidi', 'hejie:yaodian', 'fangli:shouji',
  'jiaren:recado', 'jiaren:fangli', 'meitian:laozhou', 'meitian:hejie',
  'bangmang:fangli', 'bangmang:hejie', 'bangmang:sujing',
]
const ALL_BASE = [
  'laobai:roujiamo', 'yangayi:piying',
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
const fio = (g: Game) => lerCaderno(xian.fios!, c => has(g.state, c)).find(f => f.id === 'lazi')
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
  expect(g.state.node).toBe('sujing_lazi')
  dizer(g, '不贵')
  expect(g.state.node).toBe('sujing_lazi')
  expect(falas(g)).toMatch(/便宜一点儿吧/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.node).toBeNull()
  expect(g.state.flags).toContain('lazi:sujing')
  expect(fio(g)?.atual?.objetivo).toMatch(/Hé Jiě/)

  chegar(g, NPC('hejie').at)
  expect(g.state.node).toBe('hejie_lazi')
  dizer(g, '我要')
  expect(g.state.node).toBe('hejie_lazi')
  expect(falas(g)).toMatch(/不要辣的/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('lazi:hejie')
  expect(fio(g)?.atual?.objetivo).toMatch(/Fāng Lì/)

  chegar(g, NPC('fangli').at)
  expect(g.state.node).toBe('fangli_lazi')
  dizer(g, '手机坏了')
  expect(g.state.node).toBe('fangli_lazi')
  expect(falas(g)).toMatch(/买单.*打包/)
  info(g)
  info(g)
  certa(g)
  expect(g.state.flags).toContain('lazi:fangli')
  expect(fio(g)?.fechado).toBe(true)
}

describe('missão lazi: estrutura e norte', () => {
  it('não tem PREENCHER sobrando', () => {
    expect(readFileSync(new URL('../content/xian-lazi.ts', import.meta.url), 'utf8')).not.toContain('PREENCHER')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade (identidade referencial), cada um com saída certa', () => {
    const ids = Object.keys(LAZI.A1).sort()
    expect(ids).toEqual(['fangli_lazi', 'hejie_lazi', 'sujing_lazi'])
    for (const n of LEVELS) {
      expect(Object.keys(LAZI[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(xian.dialog[n][id], `${n} ${id}`).toBe(LAZI[n][id])
        expect(LAZI[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
        expect(LAZI[n][id].curriculo?.length).toBeGreaterThan(0)
      }
    }
  })
  it('capítulos nos moradores existentes, DEPOIS dos fios 1–4; os 4 com ficha de nó único seguem sem capitulos', () => {
    expect(xian.npcs.map(n => n.id)).toEqual(['xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou', 'hejie', 'liushifu', 'aqiang', 'fangli', 'sujing'])
    const caps: [string, string, string, string][] = [
      ['sujing', 'sujing_lazi', 'laobai:roujiamo', 'lazi:sujing'],
      ['hejie', 'hejie_lazi', 'lazi:sujing', 'lazi:hejie'],
      ['fangli', 'fangli_lazi', 'lazi:hejie', 'lazi:fangli'],
    ]
    for (const [id, node, iff, done] of caps) {
      const m = NPC(id)
      const list = m.capitulos ?? []
      const idx = list.findIndex(c => c.node === node && c.if === iff && c.done === done)
      expect(idx, id).toBeGreaterThanOrEqual(2)
      expect(list[0].node, id).toMatch(/_(jiaren|meitian)$/)
      expect(list[1].node, id).toMatch(/_(zhonglou|bangmang)$/)
    }
    expect(NPC('sujing').node).toBe('sujing_kuaidi')
    expect(NPC('hejie').node).toBe('hejie_yaodian')
    expect(NPC('fangli').node).toBe('fangli_shouji')
    for (const id of ['laobai', 'laoma', 'xiaoyun', 'yangayi']) expect(NPC(id).capitulos ?? [], id).toEqual([])
  })
  it('norte: conferirNorte limpo; pechinchar e os itens zh.lex.* de lazi ditos pelo jogador', () => {
    expect(conferirNorte(xian, CURRICULOS.zh)).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.zh, trechosDaCidade(xian)).map(c => [c.item, c]))
    const itens = [
      'zh.can.pechinchar', 'zh.can.perguntar-preco', 'zh.can.dizer-restricao-alimentar',
      'zh.can.pedir-a-conta', 'zh.can.pagar-com-celular',
      'zh.lex.辣子', 'zh.lex.牛肉', 'zh.lex.感冒药', 'zh.lex.体温计', 'zh.lex.二维码',
    ]
    for (const id of itens) {
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
      expect(cob.get(id)?.onde.some(o => o.includes('lazi')), id).toBe(true)
    }
  })
  it('errada no índice 0 reformula com uma das formas certas (não é reordenação/partícula); curiosidades; saída fechar com producoes', () => {
    const chave = (t: string) => [...t.replace(/[，。！？、：\s]|[的了吗呢吧啊呀哦]/g, '')].sort().join('')
    for (const n of LEVELS) for (const id of Object.keys(LAZI[n])) {
      const no = LAZI[n][id]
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
    const ANTIGAS = ['laobai:roujiamo', 'yangayi:piying', 'aqiang:dagu', 'hejie:yaodian', 'liushifu:chuzuche', 'laoma:pediu', 'xiaoyun:oi', 'fangli:shouji', 'sujing:kuaidi']
    const flagsDeFio = xian.fios!.flatMap(f => f.etapas.map(e => String(e.feito)))
    for (const n of LEVELS) for (const no of Object.values(LAZI[n])) {
      for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) {
        for (const c of ([] as string[]).concat(l.if ?? [])) {
          expect(ANTIGAS, String(c)).not.toContain(c)
          expect(flagsDeFio, String(c)).toContain(c)
        }
      }
    }
  })
  it('a conversa livre da Hé Jiě não é engolida quando lazi não está aberto e volta ao terminar', () => {
    const g = jogo('A1', ['hejie:yaodian', 'laobai:roujiamo', 'meitian:laozhou', 'meitian:hejie', 'bangmang:fangli', 'bangmang:hejie'])
    expect(cap(g, 'hejie')).toBeNull()
    expect(livre(g, 'hejie')).toBe('hejie')
    expect(substituiCena(g, 'hejie')).toBe(false)
    g.state.flags.push('lazi:sujing')
    expect(cap(g, 'hejie')).toBe('hejie_lazi')
    expect(livre(g, 'hejie')).toBeNull()
    g.state.flags.push('lazi:hejie')
    expect(cap(g, 'hejie')).toBeNull()
    expect(livre(g, 'hejie')).toBe('hejie')
  })
})

describe.each(LEVELS)('fio lazi jogado (%s)', level => {
  it('percurso completo: Sū Jìng → Hé Jiě → Fāng Lì, caderno evolui e fecha', () => {
    const g = jogo(level, BASE)
    expect(fio(g)?.atual?.objetivo).toMatch(/Sū Jìng/)
    percurso(g)
    expect(fio(g)?.fechado).toBe(true)
    expect(fio(g)?.etapas.every(e => e.feita)).toBe(true)
  })
  it('sayFree: toda opção digitada casa com ela mesma e producoes gera producaoPropria direto e depois de errar', () => {
    const abrir: Record<string, string[]> = {
      sujing_lazi: [...BASE],
      hejie_lazi: [...BASE, 'lazi:sujing'],
      fangli_lazi: [...BASE, 'lazi:sujing', 'lazi:hejie'],
    }
    const npcDe: Record<string, string> = { sujing_lazi: 'sujing', hejie_lazi: 'hejie', fangli_lazi: 'fangli' }
    for (const id of Object.keys(LAZI[level])) {
      const g0 = jogo(level, abrir[id])
      chegar(g0, NPC(npcDe[id]).at)
      expect(g0.state.node, `${level} ${id}`).toBe(id)
      const textos = visibleChoices(g0).map(x => x.de)
      for (const t of textos) {
        const gt = jogo(level, abrir[id])
        chegar(gt, NPC(npcDe[id]).at)
        expect(sayFree(gt, t)?.de, `${level} ${id} "${t}"`).toBe(t)
      }
      const c = LAZI[level][id].choices.find(x => x.ok && !x.info)!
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
  it('não disputa o começo e runBot fecha sem tocar em flag de lazi', () => {
    const g = jogo(level, [])
    expect(objectivePos(g)).toEqual(NPC('xiaoyun').at)
    for (const id of ['sujing', 'hejie', 'fangli']) expect(cap(g, id), id).not.toMatch(/lazi/)
    const bot = runBot(newGame(xian, xianMapa, level, { now: 1000 }, rpg), step)
    expect(bot.phase).toBe('fim')
    expect(bot.flags.some(f => f.startsWith('lazi:'))).toBe(false)
  })
  it('convive com os outros 5 fios; todos os 6 fecham e os ecos cruzados aparecem', () => {
    const g = jogo(level, ALL_BASE)
    fazer(g, 'sujing', 'sujing_jiaren'); fazer(g, 'fangli', 'fangli_jiaren'); fazer(g, 'liushifu', 'liushifu_jiaren')
    fazer(g, 'aqiang', 'aqiang_meitian'); fazer(g, 'laozhou', 'laozhou_meitian'); fazer(g, 'hejie', 'hejie_meitian')
    fazer(g, 'liushifu', 'liushifu_zhonglou'); fazer(g, 'laozhou', 'laozhou_zhonglou'); fazer(g, 'aqiang', 'aqiang_zhonglou')
    fazer(g, 'fangli', 'fangli_bangmang'); fazer(g, 'hejie', 'hejie_bangmang'); fazer(g, 'sujing', 'sujing_bangmang')
    fazer(g, 'sujing', 'sujing_lazi'); fazer(g, 'aqiang', 'aqiang_ditu'); fazer(g, 'hejie', 'hejie_lazi')
    fazer(g, 'laozhou', 'laozhou_ditu'); fazer(g, 'fangli', 'fangli_lazi'); fazer(g, 'liushifu', 'liushifu_ditu')
    expect(lerCaderno(xian.fios!, c => has(g.state, c)).filter(f => ['jiaren', 'meitian', 'zhonglou', 'bangmang', 'lazi', 'ditu'].includes(f.id)).every(f => f.fechado)).toBe(true)

    const e1 = jogo(level, [...BASE, 'ditu:aqiang', 'bangmang:sujing'])
    chegar(e1, NPC('sujing').at)
    expect(e1.state.node).toBe('sujing_lazi')
    expect(falas(e1)).toMatch(/地图/)
    expect(falas(e1)).toMatch(/新手机/)

    const e2 = jogo(level, [...BASE, 'lazi:sujing', 'ditu:laozhou', 'zhonglou:laozhou'])
    chegar(e2, NPC('hejie').at)
    expect(e2.state.node).toBe('hejie_lazi')
    expect(falas(e2)).toMatch(/围巾/)
    expect(falas(e2)).toMatch(/热茶/)

    const e3 = jogo(level, [...BASE, 'lazi:sujing', 'lazi:hejie', 'ditu:liushifu', 'jiaren:liushifu'])
    chegar(e3, NPC('fangli').at)
    expect(e3.state.node).toBe('fangli_lazi')
    expect(falas(e3)).toMatch(/大鼓/)
    expect(falas(e3)).toMatch(/老白/)
  })
  it('persistência no fim: salvar + visita nova não reabre cenas nem duplica XP', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g1 = jogo(level, BASE, mem)
    percurso(g1)
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(g2.state.flags).toEqual(expect.arrayContaining(['lazi:sujing', 'lazi:hejie', 'lazi:fangli']))
    for (const id of ['sujing', 'hejie', 'fangli']) {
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
    chegar(g1, NPC('sujing').at)
    certa(g1)
    expect(g1.state.flags).toContain('lazi:sujing')
    const xp = g1.state.hero.xp
    captureMemory(mem, g1, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const g2 = jogo(level, [], mem)
    expect(cap(g2, 'sujing')).toBeNull()
    expect(cap(g2, 'hejie')).toBe('hejie_lazi')
    expect(g2.state.hero.xp).toBe(xp)
    expect(fio(g2)?.atual?.objetivo).toMatch(/Hé Jiě/)
    chegar(g2, NPC('hejie').at)
    expect(g2.state.node).toBe('hejie_lazi')
    certa(g2)
    expect(g2.state.hero.xp).toBe(xp + 13)
  })
  it('rewardOnce: repetir a saída certa de um nó já feito não dá XP de novo', () => {
    const g = jogo(level, BASE)
    fazer(g, 'sujing', 'sujing_lazi')
    const xp = g.state.hero.xp
    g.state.flags = g.state.flags.filter(f => f !== 'lazi:sujing')
    fazer(g, 'sujing', 'sujing_lazi')
    expect(g.state.hero.xp).toBe(xp)
  })
})

describe('lazi: mandarim simplificado, pinyin do A1, ausência de « em A2/B1 e progressão', () => {
  const pares = (d: Dialog) => [
    ...Object.values(d).flatMap(n => n.lines.map(l => [l.de, l.pt] as const)),
    ...Object.values(d).flatMap(n => n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)])),
  ]
  const TRADICIONAL = /[們這個說話來時對學會國馬鐘樓藥頭點錢車開麼還過見問門長東廣場風熱歡碼電視機壞給讓買賣幫謝請媽記愛聽難遠兒裡邊]/u
  const DIC: Record<string, string> = {
    你好: 'nǐ hǎo', 苏静: 'sū jìng', 何姐: 'hé jiě', 方丽: 'fāng lì', 老白: 'lǎo bái', 老周: 'lǎo zhōu',
    阿强: 'ā qiáng', 辣子: 'làzi', 牛肉: 'niúròu', 二十块: 'èrshí kuài', 十块: 'shí kuài', 太贵了: 'tài guì le',
    不贵: 'bú guì', 便宜: 'piányi', 一点儿: 'yìdiǎnr', 多少钱: 'duōshao qián', 喜欢: 'xǐhuan', 药店: 'yàodiàn',
    感冒药: 'gǎnmàoyào', 体温计: 'tǐwēnjì', 少吃肉: 'shǎo chī ròu', 不要辣的: 'bú yào là de', 不吃肉: 'bù chī ròu',
    不舒服: 'bù shūfu', 围巾: 'wéijīn', 热茶: 'rèchá', 热水: 'rèshuǐ', 二维码: 'èrwéimǎ', 扫码: 'sǎo mǎ',
    微信: 'wēixìn', 买单: 'mǎidān', 打包: 'dǎbāo', 手机: 'shǒujī', 坏了: 'huài le', 星期六: 'xīngqīliù',
    大鼓: 'dàgǔ', 地图: 'dìtú', 快递: 'kuàidì', 一共: 'yígòng',
  }
  const QUARTO = /[àèìòùǜ]/
  it('só caracteres simplificados e progressão real A1 → A2 → B1', () => {
    for (const n of LEVELS) for (const [de] of pares(LAZI[n])) {
      expect(de, `${n}: ${de}`).not.toMatch(TRADICIONAL)
      expect(de, `${n}: ${de}`).toMatch(/\p{Script=Han}/u)
    }
    for (const id of Object.keys(LAZI.A1)) {
      const ok = (n: Level) => LAZI[n][id].choices.find(c => c.ok && !c.info)!.de
      expect(ok('A2'), id).not.toBe(ok('A1'))
      expect(ok('B1'), id).not.toBe(ok('A2'))
    }
  })
  it('A1 traz o pinyin exato entre «» (dicionário, sandhi de 不/一, pontuação final); A2 e B1 não', () => {
    let conferidas = 0
    for (const [de, pt] of pares(LAZI.A1)) {
      const m = /^«([^»]+)»/.exec(pt)
      expect(m, `${de} → ${pt}`).not.toBeNull()
      const py = m![1].toLowerCase()
      for (const [hz, esperado] of Object.entries(DIC)) if (de.includes(hz)) { expect(py, `${de} (${hz})`).toContain(esperado); conferidas++ }
      for (const [, prox] of py.matchAll(/\bbù\s+([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)/gu)) expect(QUARTO.test(prox), `${de}: bù ${prox}`).toBe(false)
      for (const [, prox] of py.matchAll(/\byì\s+([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)/gu)) expect(QUARTO.test(prox), `${de}: yì ${prox}`).toBe(false)
      expect(py, de).not.toMatch(/\byī\s/)
      const fim = { '。': '.', '！': '!', '？': '?' }[de.slice(-1)]
      if (fim) expect(m![1].slice(-1), `${de} → ${m![1]}`).toBe(fim)
    }
    expect(conferidas).toBeGreaterThanOrEqual(45)
    for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(LAZI[n])) expect(pt, de).not.toContain('«')
  })
})

describe("Xi'an: 6 fios no caderno (#631)", () => {
  it('preserva os 10 moradores e soma lazi e ditu aos 4 fios anteriores; metas missoes >= 6', () => {
    expect(xian.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['jiaren', 'meitian', 'zhonglou', 'bangmang', 'lazi', 'ditu']))
    expect(medir(xianMapa, xian).missoes).toBeGreaterThanOrEqual(6)
    expect(medir(xianMapa, xian).npcs).toBe(10)
  })
  it('memória da cidade guarda lazi: e ditu:', () => {
    expect(xian.memoria).toEqual(expect.arrayContaining(['jiaren:', 'meitian:', 'zhonglou:', 'bangmang:', 'lazi:', 'ditu:']))
  })
})
