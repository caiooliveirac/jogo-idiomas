import { readFileSync } from 'node:fs'
import { clipId } from './clip.ts'
import { pacoteDe, validarPacoteCidade } from './pacote-cidade.ts'
import { describe, expect, it } from 'vitest'
import { FICHAS_XIAN } from '../content/conversa/xian.ts'
import { rpg } from '../content/rpg.ts'
import { LIANGPI } from '../content/xian-liangpi.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { QINGZHENSI } from '../content/xian-qingzhensi.ts'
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
// Para isolar cada nó, todas as etapas dos seis fios anteriores estão feitas.
const FIOS = ['jiaren', 'meitian', 'zhonglou', 'bangmang', 'lazi', 'ditu', 'liangpi', 'qingzhensi']
const ORIGINAIS = xian.fios!.filter(f => FIOS.slice(0, 6).includes(f.id)).flatMap(f => f.etapas.map(e => String(e.feito)))
const NOS = [LIANGPI, QINGZHENSI].flatMap(d => Object.keys(d.A1).map(node => {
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

describe('revisão #861: sayFree nos 6 nós × 3 níveis', () => {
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
        expect(r0?.de, `${level} ${node} direto "${p}"`).toBe(ok.de)
        expect(a.state.evidence.at(-1)?.producaoPropria, p).toBe(true)
        direto++
        const b = abrir(level, npc, node, antes)
        expect(sayFree(b, erradaDe(b).de)?.ok).toBe(false); passos(b)
        expect(b.state.node).toBe(node)
        const r = sayFree(b, p)
        expect(r?.de, `${level} ${node} depois da errada "${p}"`).toBe(ok.de)
        expect(b.state.evidence.at(-1)?.producaoPropria, p).toBe(true)
        depois++
        expect(b.state.flags).toEqual(expect.arrayContaining(ok.set!))
      }
      expect(direto, `${level} ${node}`).toBe(ok.producoes!.length)
      expect(depois, `${level} ${node}`).toBe(ok.producoes!.length)
    })
  }

})

describe('revisão #861: pinyin', () => {
  it('A1: pinyin entre «» com sandhi de 不/一 e pontuação final espelhada; A2/B1 sem «', () => {
    for (const d of [QINGZHENSI.A1, LIANGPI.A1]) for (const [de, pt] of pares(d)) {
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
      if (/一碗/.test(de)) expect(py, de).toMatch(/yì wǎn/i)
      if (/不卖/.test(de)) expect(py, de).toMatch(/bú mài/i)
      if (/不买/.test(de)) expect(py, de).toMatch(/bù mǎi/i)
      if (/不认识/.test(de)) expect(py, de).toMatch(/bú rènshi/i)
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
    for (const n of ['A2', 'B1'] as const) for (const d of [QINGZHENSI[n], LIANGPI[n]]) for (const [, pt] of pares(d)) expect(pt, n).not.toMatch(/«/)
  })
})

describe.each(LEVELS)('revisão #861: persistência (%s)', level => {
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

describe.each(LEVELS)('revisão #861: oito fios intercalados (%s)', level => {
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
      const flags = g.state.flags.filter(f => FIOS.some(id => f.startsWith(id + ':'))).sort()
      const caps = xian.npcs.map(n => cap(g, n.id))
      captureMemory(mem, g, true)
      mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
      g = jogo(level, [], mem)
      expect(g.state.hero.xp).toBe(xp)
      expect(g.state.flags.filter(f => FIOS.some(id => f.startsWith(id + ':'))).sort()).toEqual(flags)
      expect(xian.npcs.map(n => cap(g, n.id))).toEqual(caps)
      conferir()
    }
    conferir()
    expect([...caderno(g).keys()]).toEqual(expect.arrayContaining(FIOS))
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
    fazerNo('sujing_liangpi')
    fazerNo('aqiang_qingzhensi')
    expect(livre(g, 'laozhou')).toBeNull()
    expect(livre(g, 'hejie')).toBeNull()
    reset()
    expect(livre(g, 'laozhou')).toBeNull()
    expect(livre(g, 'hejie')).toBeNull()
    fazerNo('hejie_lazi')
    expect(livre(g, 'hejie')).toBeNull()
    fazerNo('hejie_qingzhensi')
    expect(livre(g, 'hejie')).toBe('hejie')
    fazerNo('laozhou_ditu')
    expect(livre(g, 'laozhou')).toBeNull()
    fazerNo('laozhou_liangpi')
    expect(livre(g, 'laozhou')).toBe('laozhou')
    fazerNo('fangli_jiaren')
    fazerNo('liushifu_jiaren')
    fazerNo('fangli_lazi')
    fazerNo('liushifu_ditu')
    fazerNo('fangli_liangpi')
    fazerNo('liushifu_qingzhensi')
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
  it('runBot encerra início sem tocar nos oito fios', () => {
    const s = runBot(newGame(xian, xianMapa, level, { now: 1000 }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.flags.some(f => FIOS.some(id => f.startsWith(id + ':')))).toBe(false)
  })
})

it('metas e memória declarativas sem teto para o próximo lote', () => {
  expect(medir(xianMapa, xian).missoes).toBeGreaterThanOrEqual(8)
  expect(xian.memoria).toEqual(expect.arrayContaining(FIOS.map(id => id + ':')))
  expect(xian.fios!.map(f => f.id)).toEqual(expect.arrayContaining(FIOS))
})

it('pacote portável: oito fios e prefixos são dados da cidade', () => {
  const pacote = pacoteDe(xian, xianMapa)
  expect(pacote.quests.fios).toEqual(xian.fios)
  expect(validarPacoteCidade('xian', { content: xian, map: xianMapa }, undefined, rpg)).toEqual([])
  expect(pacote.cultura.preservarEmNovaVisita.flags).toEqual(expect.arrayContaining(FIOS.map(id => id + ':')))
})

const NEGATIVAS: Record<string, string[]> = {
  sujing_liangpi: ['我不要肉夹馍和凉皮', '我要羊肉泡馍，不要凉皮'],
  laozhou_liangpi: ['今天不冷，钟楼不在对面', '钟楼不在对面，今天很热'],
  fangli_liangpi: ['对不起，我不买单，谢谢', '今天不买单，我没有钱'],
  aqiang_qingzhensi: ['我不是巴西人，不去清真寺', '我是巴西人，我要去西安站'],
  hejie_qingzhensi: ['我不头疼，不要热水', '我肚子疼，不要热水'],
  liushifu_qingzhensi: ['师傅，我不去清真寺，不坐地铁', '师傅，去西安站坐地铁几号线'],
}
describe.each(LEVELS)('recusa e confusão de intenção (%s)', level => {
  for (const { npc, node, antes } of NOS) it(node, () => {
    for (const t of NEGATIVAS[node]) {
      const g = abrir(level, npc, node, antes)
      const ok = certaDe(g)
      const xp = g.state.hero.xp
      const r = sayFree(g, t)
      passos(g)
      expect(g.state.hero.xp).toBe(xp)
      expect(g.state.node).toBe(node)
      expect(r?.ok && !r.info, t + ' → ' + r?.de).not.toBe(true)
      expect(g.state.flags).not.toContain(ok.set![0])
    }
  })
})

it.each(LEVELS)('%s: cânone, condições e voz', level => {
  const flags = xian.fios!.flatMap(f => f.etapas.map(e => e.feito))
  const manifest = JSON.parse(readFileSync(new URL('../../public/voz/manifest/xian.json', import.meta.url), 'utf8'))
  const clips = new Map<string, unknown>(manifest.clips.map((c: { id: string }) => [c.id, c]))
  for (const { node, d } of NOS) {
    const n = d[level][node]
    const lines = [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])]
    for (const l of lines) {
      if (l.if) expect(flags, l.de).toContain(l.if)
      expect(clips.get(clipId(l)), l.de).toMatchObject({ de: l.de, voice: l.who, city: 'xian', lang: 'zh' })
    }
    for (const [de] of pares({ [node]: n })) {
      expect(de).not.toMatch(/[們這個說話來時對學會國馬鐘藥頭點錢車開麼還過見問門長東廣場風熱歡碼電視機壞給讓買賣幫謝請媽記愛聽難遠兒裡邊夾餅麵]/u)
    }
    const texto = pares({ [node]: n }).map(([de]) => de).join(' ')
    if (node === 'laozhou_liangpi') {
      expect(FICHAS_XIAN.laozhou.fatos.join(' ')).toContain('我没有手机')
      expect(texto).toContain('我没有手机')
      expect(texto).toContain('牛皮')
    }
    if (node === 'hejie_qingzhensi') {
      expect(FICHAS_XIAN.hejie.fatos.join(' ')).toContain('二十块')
      expect(texto).toMatch(/感冒药.*二十块/)
    }
  }
})

it.each(LEVELS)('%s: eco do celular depende da entrega, não do pedido', level => {
  const antes = ['qingzhensi:aqiang']
  const g = abrir(level, 'hejie', 'hejie_qingzhensi', antes)
  expect(g.state.shown.some(l => l.de.includes('新手机'))).toBe(true)
  // O quarto fio só prometeu a entrega: a farmácia ainda não recebeu o aparelho.
  g.state.flags = g.state.flags.filter(f => f !== 'bangmang:sujing')
  choose(g, certaDe(g)); passos(g)
  g.state.flags = g.state.flags.filter(f => f !== 'qingzhensi:hejie')
  chegar(g, NPC('hejie').at)
  expect(g.state.node).toBe('hejie_qingzhensi')
  expect(g.state.shown.some(l => l.de.includes('新手机'))).toBe(false)
})

it('progressão das intenções: A2 conecta ideias; B1 acrescenta contexto ou pedido mais elaborado', () => {
  for (const { node, d } of NOS) {
    const resposta = (level: Level) => d[level][node].choices.find(c => c.ok && !c.info)!.de
    expect(resposta('A2'), node).not.toBe(resposta('A1'))
    expect(resposta('B1'), node).not.toBe(resposta('A2'))
    const tamanho = (level: Level) => resposta(level).match(/\p{Script=Han}/gu)!.length
    expect(tamanho('A2'), node).toBeGreaterThanOrEqual(tamanho('A1'))
    expect(tamanho('B1'), node).toBeGreaterThanOrEqual(tamanho('A2'))
  }
})
