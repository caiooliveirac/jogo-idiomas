import { describe, expect, it } from 'vitest'
import { FICHAS_XIAN } from '../content/conversa/xian.ts'
import { rpg } from '../content/rpg.ts'
import { LAZI } from '../content/xian-lazi.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { DITU } from '../content/xian-ditu.ts'
import { xian } from '../content/xian.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { runBot } from './bot.ts'
import { lerCaderno, proximoObjetivo } from './caderno.ts'
import { moradorParaConversaLivre, substituiCena } from './conversa/gatilho.ts'
import { capituloAtual, choose, has, newGame, npcPos, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { medir } from './metas.ts'
import { LEVELS, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => xian.npcs.find(n => n.id === id)!
const BASE = ['sujing:kuaidi', 'fangli:shouji', 'liushifu:chuzuche', 'aqiang:dagu', 'laozhou:gulou', 'hejie:yaodian']
const INICIO = ['xiaoyun:oi', 'xiaoyun:beiyuanmen', 'laoma:pediu', 'laoma:paomo', 'laobai:roujiamo', 'yangayi:piying']
// etapas de jiaren/meitian que dividem morador com os fios novos: feitas, para o nó novo abrir direto
const FIOS = ['jiaren', 'meitian', 'zhonglou', 'bangmang', 'lazi', 'ditu']
const ORIGINAIS = xian.fios!.filter(f => FIOS.slice(0, 4).includes(f.id)).flatMap(f => f.etapas.map(e => String(e.feito)))
const NOS = [LAZI, DITU].flatMap(d => Object.keys(d.A1).map(node => {
  const npc = node.split('_')[0]
  const fio = xian.fios!.find(f => f.id === node.split('_')[1])!
  const etapa = fio.etapas.findIndex(e => e.feito === fio.id + ':' + npc)
  return { npc, node, antes: fio.etapas.slice(0, etapa).map(e => String(e.feito)), d }
}))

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
const certaDe = (g: Game) => visibleChoices(g).find(c => c.ok && !c.info)!
const erradaDe = (g: Game) => visibleChoices(g).find(c => !c.ok)!
const certa = (g: Game) => { choose(g, certaDe(g)); passos(g) }
const tem = (g: Game) => (c?: Parameters<typeof has>[1]) => has(g.state, c)
const caderno = (g: Game) => new Map(lerCaderno(xian.fios!, tem(g)).map(f => [f.id, f]))
const cap = (g: Game, id: string) => capituloAtual(g.state, NPC(id))?.node ?? null
function fazer(g: Game, npc: string, node: string) {
  chegar(g, NPC(npc).at)
  expect(g.state.node, `${g.state.level} ${npc}`).toBe(node)
  certa(g)
  expect(g.state.node).toBeNull()
}
function abrir(level: Level, npc: string, node: string, antes: string[]) {
  const g = jogo(level, [...INICIO, ...BASE, ...ORIGINAIS, ...antes])
  chegar(g, NPC(npc).at)
  expect(g.state.node, `${level} ${npc}`).toBe(node)
  return g
}
/** Conversa livre com o morador parado ao lado dele (sem passo de jogo, que abriria a cena). */
function livre(g: Game, npc: string) {
  g.state.closedNear = null
  const p = npcPos(g, npc)
  g.state.player = { x: p.x + 1.2, z: p.z }
  return moradorParaConversaLivre(g, id => id in FICHAS_XIAN)
}
const pares = (d: Dialog) => Object.values(d).flatMap(n => [
  ...n.lines.map(l => [l.de, l.pt] as const),
  ...n.choices.flatMap(c => [[c.de, c.pt] as const, ...(c.reply ?? []).map(l => [l.de, l.pt] as const)]),
])

describe('revisão #772: sayFree nos 6 nós × 3 níveis', () => {
  for (const level of LEVELS) for (const { npc, node, antes } of NOS) {
    it(`${level} ${node}: toda opção digitada casa com ela mesma (a errada nunca engole a certa, nem o contrário)`, () => {
      const textos = visibleChoices(abrir(level, npc, node, antes)).map(c => c.de)
      for (const t of textos) {
        const g = abrir(level, npc, node, antes)
        expect(sayFree(g, t)?.de, `${level} ${node}: "${t}"`).toBe(t)
      }
    })
    it(`${level} ${node}: produção própria direto e depois da errada; a errada digitada não casa na certa`, () => {
      const g0 = abrir(level, npc, node, antes)
      const errada = erradaDe(g0), ok = certaDe(g0)
      expect(sayFree(g0, errada.de)).toBe(errada)
      expect(g0.state.flags.some(f => (ok.set ?? []).includes(f))).toBe(false)
      const saco = (t: string) => [...t.replace(/[，。！？、：\s的了吗呢吧啊呀哦]/g, '')].sort().join('')
      for (const c of visibleChoices(abrir(level, npc, node, antes)).filter(c => c.ok)) {
        for (const t of [c.de, ...(c.producoes ?? [])]) expect(saco(errada.de), t).not.toBe(saco(t))
      }
      let direto = 0, depois = 0
      for (const p of ok.producoes!) {
        const a = abrir(level, npc, node, antes)
        const r0 = sayFree(a, p)
        expect(r0?.ok && !r0.info, `${level} ${node} direto "${p}"`).toBe(true)
        expect(a.state.evidence.at(-1)?.producaoPropria, p).toBe(true)
        direto++
        const b = abrir(level, npc, node, antes)
        choose(b, erradaDe(b)); passos(b)
        expect(b.state.node).toBe(node)
        const r = sayFree(b, p)
        expect(r?.ok && !r.info, `${level} ${node} depois da errada "${p}"`).toBe(true)
        expect(b.state.evidence.at(-1)?.producaoPropria, p).toBe(true)
        depois++
        expect(b.state.flags).toEqual(expect.arrayContaining(ok.set!))
      }
      expect(direto, `${level} ${node}`).toBe(ok.producoes!.length)
      expect(depois, `${level} ${node}`).toBe(ok.producoes!.length)
    })
  }

  const LIVRES: Record<string, string[]> = {
    sujing_lazi: ['太贵了，便宜一点儿', '太贵了，能便宜一点儿吗'],
    hejie_lazi: ['我不吃肉，也不要辣子', '我不要辣的，也不吃肉'],
    fangli_lazi: ['请买单，我要打包', '我要打包，买单'],
    aqiang_ditu: ['我会说中文，我喜欢大鼓', '我喜欢大鼓，我会说一点儿中文'],
    laozhou_ditu: ['钟楼在对面，怎么去西安站', '西安站怎么走，钟楼在对面'],
    liushifu_ditu: ['我住在鼓楼附近，今天星期几', '我住在鼓楼附近，大鼓几月几号'],
  }
  for (const level of LEVELS) for (const { npc, node, antes } of NOS) {
    it(`${level} ${node}: variantes naturais livres`, () => {
      for (const t of LIVRES[node]) {
        const g = abrir(level, npc, node, antes)
        const r = sayFree(g, t)
        expect(r?.ok && !r.info, `${t} → ${r?.de}`).toBe(true)
      }
    })
  }
})

describe('revisão #772: pinyin', () => {
  it('A1: pinyin entre «» com sandhi de 不/一 e pontuação final espelhada; A2/B1 sem «', () => {
    for (const d of [DITU.A1, LAZI.A1]) for (const [de, pt] of pares(d)) {
      const m = pt.match(/^«([^»]+)»/)
      expect(m, `${de} | ${pt}`).not.toBeNull()
      const py = m![1]
      // 不 antes de 4º tom vira bú; 一 antes de 4º tom vira yí, antes dos outros yì
      expect(py, de).not.toMatch(/\bbù (shì|duì|huì|yào|zài|qù|kèqi|yuǎn shì)\b/i)
      if (/不是/.test(de)) expect(py, de).toMatch(/bú shì/i)
      if (/不对/.test(de)) expect(py, de).toMatch(/bú duì/i)
      if (/不会/.test(de)) expect(py, de).toMatch(/bú huì/i)
      if (/不(能|舒服|喜欢)/.test(de)) expect(py, de).toMatch(/bù (néng|shūfu|xǐhuan)/i)
      if (/不要/.test(de)) expect(py, de).toMatch(/bú yào/i)
      if (/不贵/.test(de)) expect(py, de).toMatch(/bú guì/i)
      if (/不吃/.test(de)) expect(py, de).toMatch(/bù chī/i)
      if (/一点儿/.test(de)) expect(py, de).toMatch(/yìdiǎnr/i)
      if (/一起/.test(de)) expect(py, de).toMatch(/yìqǐ/i)
      if (/一直/.test(de)) expect(py, de).toMatch(/yìzhí/i)
      if (/一共/.test(de)) expect(py, de).toMatch(/yígòng/i)
      if (/一个/.test(de)) expect(py, de).toMatch(/yí gè/i)
      if (/一天/.test(de)) expect(py, de).toMatch(/yì tiān/i)
      // tons neutros
      if (/喜欢/.test(de)) expect(py, de).toMatch(/xǐhuan/i)
      if (/师傅/.test(de)) expect(py, de).toMatch(/shīfu/i)
      if (/怎么了/.test(de)) expect(py, de).toMatch(/zěnme le/i)
      if (/告诉/.test(de)) expect(py, de).toMatch(/gàosu/i)
      // pontuação final igual
      const fim = (t: string) => t.trim().slice(-1).replace('！', '!').replace('？', '?').replace('。', '.').replace('：', ':')
      expect(fim(py), `${de} | ${py}`).toBe(fim(de))
    }
    for (const n of ['A2', 'B1'] as const) for (const d of [DITU[n], LAZI[n]]) for (const [, pt] of pares(d)) expect(pt, n).not.toMatch(/«/)
  })
})

describe.each(LEVELS)('revisão #772: persistência (%s)', level => {
  it('rewardOnce: refazer a saída certa de cada nó novo não dá XP de novo', () => {
    for (const { npc, node, antes } of NOS) {
      const g = abrir(level, npc, node, antes)
      const ok = certaDe(g)
      expect(ok.rewardOnce, node).toBe(`${ok.set![0]}:xp`)
      certa(g)
      const xp = g.state.hero.xp
      g.state.flags = g.state.flags.filter(f => !ok.set!.includes(f))
      fazer(g, npc, node)
      expect(g.state.hero.xp, node).toBe(xp)
    }
  })
})

describe.each(LEVELS)('revisão #772: seis fios intercalados (%s)', level => {
  it('caderno, prioridade, conversa livre e memória em duas novas visitas', () => {
    let mem = loadSavedMemory(null, 10_000)
    let g = jogo(level, [...INICIO, ...BASE], mem)
    const conferir = () => {
      const cad = caderno(g)
      for (const id of FIOS) {
        const fio = xian.fios!.find(f => f.id === id)!
        const etapas = fio.etapas.map(e => has(g.state, e.feito))
        expect(cad.get(id)?.etapas.map(e => e.feita), id).toEqual(etapas.slice(0, cad.get(id)!.etapas.length))
        expect(cad.get(id)?.fechado, id).toBe(etapas.every(Boolean))
      }
      const prox = lerCaderno(xian.fios!, tem(g)).find(f => !f.fechado)
      if (prox) {
        expect(proximoObjetivo(xian.fios!, tem(g))).toContain(prox.titulo)
        expect(xian.npcs.filter(n => n.capitulos?.length && capituloAtual(g.state, n)).map(n => n.at)).toContainEqual(objectivePos(g))
      }
    }
    const fazerNo = (node: string) => {
      const id = node.split('_')[0]
      expect(cap(g, id)).toBe(node)
      fazer(g, id, node)
      conferir()
    }
    const reset = () => {
      const xp = g.state.hero.xp
      const flags = g.state.flags.filter(f => FIOS.some(id => f.startsWith(id + ':')))
      const caps = xian.npcs.map(n => cap(g, n.id))
      captureMemory(mem, g, true)
      mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
      g = jogo(level, [], mem)
      expect(g.state.hero.xp).toBe(xp)
      expect(g.state.flags).toEqual(expect.arrayContaining(flags))
      expect(xian.npcs.map(n => cap(g, n.id))).toEqual(caps)
      conferir()
    }
    conferir()
    expect(livre(g, 'laozhou')).toBe('laozhou')
    expect(livre(g, 'hejie')).toBe('hejie')
    fazerNo('liushifu_zhonglou')
    fazerNo('fangli_bangmang')
    fazerNo('aqiang_meitian')
    fazerNo('sujing_jiaren')
    expect(livre(g, 'laozhou')).toBeNull()
    expect(livre(g, 'hejie')).toBeNull()
    fazerNo('laozhou_meitian')
    fazerNo('laozhou_zhonglou')
    expect(livre(g, 'laozhou')).toBe('laozhou')
    fazerNo('hejie_meitian')
    fazerNo('hejie_bangmang')
    expect(livre(g, 'hejie')).toBe('hejie')
    fazerNo('aqiang_zhonglou')
    fazerNo('sujing_bangmang')
    fazerNo('sujing_lazi')
    fazerNo('aqiang_ditu')
    expect(livre(g, 'laozhou')).toBeNull()
    expect(livre(g, 'hejie')).toBeNull()
    reset()
    expect(livre(g, 'laozhou')).toBeNull()
    expect(livre(g, 'hejie')).toBeNull()
    fazerNo('hejie_lazi')
    expect(livre(g, 'hejie')).toBe('hejie')
    fazerNo('laozhou_ditu')
    expect(livre(g, 'laozhou')).toBe('laozhou')
    fazerNo('fangli_jiaren')
    fazerNo('liushifu_jiaren')
    fazerNo('fangli_lazi')
    fazerNo('liushifu_ditu')
    reset()
    expect(FIOS.every(id => caderno(g).get(id)?.fechado)).toBe(true)
    expect(livre(g, 'laozhou')).toBe('laozhou')
    expect(livre(g, 'hejie')).toBe('hejie')
    for (const id of ['laozhou', 'hejie']) expect(substituiCena(g, id)).toBe(false)
    for (const id of ['xiaoyun', 'laoma', 'laobai', 'yangayi']) {
      expect(NPC(id).capitulos ?? []).toEqual([])
      expect(substituiCena(g, id)).toBe(true)
    }
  })
  it('runBot encerra início sem tocar nos seis fios', () => {
    const s = runBot(newGame(xian, xianMapa, level, { now: 1000 }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.flags.some(f => FIOS.some(id => f.startsWith(id + ':')))).toBe(false)
  })
})

it('metas e memória declarativas sem teto para o próximo lote', () => {
  expect(medir(xianMapa, xian).missoes).toBeGreaterThanOrEqual(6)
  expect(xian.memoria).toEqual(expect.arrayContaining(FIOS.map(id => id + ':')))
  expect(xian.fios!.map(f => f.id)).toEqual(expect.arrayContaining(FIOS))
})

// A integração #626 foi criada antes de #613/#620. A mesma suíte passa a testar
// a API real quando esse módulo chega pela main, sem duplicar o motor na cidade.
type ApiPacote = {
  pacoteDe: (city: typeof xian, map: typeof xianMapa) => {
    quests: { fios: NonNullable<typeof xian.fios> }
    cultura: { preservarEmNovaVisita: { flags: string[] } }
  }
  validarPacoteCidade: (id: string, entry: { content: typeof xian; map: typeof xianMapa }, world?: unknown, catalog?: typeof rpg) => string[]
  preservarEmNovaVisita: (city: typeof xian) => { flags: string[] }
}
const api = import.meta.glob<ApiPacote>('./pacote-cidade.ts', { eager: true })['./pacote-cidade.ts']
it.skipIf(!api)('pacote portável: os seis fios e seus prefixos são dados da cidade', () => {
  const pacote = api.pacoteDe(xian, xianMapa)
  expect(pacote.quests.fios).toEqual(xian.fios)
  expect(api.validarPacoteCidade('xian', { content: xian, map: xianMapa }, undefined, rpg)).toEqual([])
  const preservar = api.preservarEmNovaVisita(xian)
  expect(preservar.flags).toEqual(expect.arrayContaining(FIOS.map(id => id + ':')))
  expect(pacote.cultura.preservarEmNovaVisita.flags).toEqual(preservar.flags)
  expect(api.preservarEmNovaVisita({ ...xian, id: 'cidade-teste' }).flags).toEqual(preservar.flags)
})

it.each(LEVELS)('%s: cânone das fichas e continuidade dos nós', level => {
  const texto = (d: Dialog, id: string) => d[id].lines.map(l => l.de).join(' ')
  expect(FICHAS_XIAN.laozhou.fatos.join(' ')).toContain('我没有手机')
  expect(texto(DITU[level], 'laozhou_ditu')).toMatch(/地图/)
  expect(pares({ laozhou_ditu: DITU[level].laozhou_ditu }).map(([de]) => de).join(' ')).toMatch(/我没有手机/)
  expect(FICHAS_XIAN.yangayi.fatos.join(' ')).toContain('牛皮')
  expect(texto(DITU[level], 'aqiang_ditu')).toMatch(/牛皮/)
  expect(texto(DITU[level], 'aqiang_ditu')).not.toMatch(/皮影和牛皮一样老/)
  expect(FICHAS_XIAN.hejie.fatos.join(' ')).toContain('二十块')
  expect(pares({ hejie_lazi: LAZI[level].hejie_lazi }).map(([de]) => de).join(' ')).toMatch(/感冒药.*二十块/)
  expect(pares({ fangli_lazi: LAZI[level].fangli_lazi }).map(([de]) => de).join(' ')).not.toMatch(/你的手机没坏|你的手机不是已经好/)
})

describe.each(LEVELS)('formas negativas adversariais (%s)', level => {
  const erradas: Record<string, string[]> = {
    sujing_lazi: ['不贵，我给你二十块', '二十块不贵'],
    hejie_lazi: ['我要辣子和牛肉', '我喜欢牛肉，也要辣子'],
    fangli_lazi: ['手机坏了，不扫码', '我的手机坏了'],
    aqiang_ditu: ['我会用刻刀做大鼓', '我会用刻刀'],
    laozhou_ditu: ['我不要地图，用手机看', '我用手机，不要地图'],
    liushifu_ditu: ['现在七点半，我要睡觉', '七点半，我要回家睡觉'],
  }
  for (const {npc, node, antes} of NOS) it(node, () => {
    for (const t of erradas[node]) {
      const g = abrir(level, npc, node, antes)
      const r = sayFree(g, t)
      expect(r?.ok && !r.info, t + ' → ' + r?.de).not.toBe(true)
    }
  })
})
