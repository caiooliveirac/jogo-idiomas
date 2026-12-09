// Revisão adversarial #543 (missão #534, t2) dos 2 fios novos de Xi'an (zhonglou, bangmang) que levam o caderno a 4.
// Regressões travadas aqui:
// - sayFree: a errada que só reordenava as palavras da certa (鼓楼，去师傅) ou só diferia por partícula descartada
//   no casamento aproximado (何姐怎么？ sem 了; 我喜欢周末打鼓吗 com 吗) engolia a certa digitada pelo jogador;
// - toda opção digitada casa com ela mesma; produção própria (producaoPropria) em todo nó × nível, direto e depois
//   da errada; a errada digitada nunca casa na certa;
// - Hé Jiě não "gosta de dinheiro" (我喜欢钱 = ganância): o cânone é preferir dinheiro vivo ao QR;
// - Ā Qiáng: o herói que acabou de dizer 我不会打鼓 não afirma que toca toda manhã;
// - mandarim simplificado, sandhi de 不/一 e pontuação final espelhada no A1, sem « em A2/B1;
// - os 4 fios abertos e avançados em ordem intercalada (capituloAtual, lerCaderno, proximoObjetivo, objectivePos),
//   gatilho da conversa livre do Lǎo Zhōu e da Hé Jiě (não engole capítulo pendente, volta depois), resetCityVisit
//   no meio e no fim sem reabrir nem duplicar XP, rewardOnce, runBot e metas (missoes 4, npcs 10, conversa 6).
import { describe, expect, it } from 'vitest'
import { FICHAS_XIAN } from '../content/conversa/xian.ts'
import { rpg } from '../content/rpg.ts'
import { BANGMANG } from '../content/xian-bangmang.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { ZHONGLOU } from '../content/xian-zhonglou.ts'
import { xian } from '../content/xian.ts'
import { captureMemory, loadSavedMemory, resetCityVisit, serializeSavedMemory, type SavedState } from '../ui/pedagogia-bridge.ts'
import { runBot } from './bot.ts'
import { lerCaderno, proximoObjetivo } from './caderno.ts'
import { moradorParaConversaLivre, substituiCena } from './conversa/gatilho.ts'
import { capituloAtual, choose, has, newGame, npcPos, objectivePos, sayFree, step, visibleChoices, type Game } from './game.ts'
import { medir } from './metas.ts'
import { LEVELS, type Choice, type Dialog, type Level } from './types.ts'

const NPC = (id: string) => xian.npcs.find(n => n.id === id)!
const BASE = ['sujing:kuaidi', 'fangli:shouji', 'liushifu:chuzuche', 'aqiang:dagu', 'laozhou:gulou', 'hejie:yaodian']
const INICIO = ['xiaoyun:oi', 'xiaoyun:beiyuanmen', 'laoma:pediu', 'laoma:paomo', 'laobai:roujiamo', 'yangayi:piying']
// etapas de jiaren/meitian que dividem morador com os fios novos: feitas, para o nó novo abrir direto
const ORIGINAIS = ['jiaren:recado', 'jiaren:fangli', 'jiaren:liushifu', 'meitian:aqiang', 'meitian:laozhou', 'meitian:hejie']
const NOS: { npc: string; node: string; antes: string[]; d: Record<Level, Dialog> }[] = [
  { npc: 'liushifu', node: 'liushifu_zhonglou', antes: [], d: ZHONGLOU },
  { npc: 'laozhou', node: 'laozhou_zhonglou', antes: ['zhonglou:liushifu'], d: ZHONGLOU },
  { npc: 'aqiang', node: 'aqiang_zhonglou', antes: ['zhonglou:liushifu', 'zhonglou:laozhou'], d: ZHONGLOU },
  { npc: 'fangli', node: 'fangli_bangmang', antes: [], d: BANGMANG },
  { npc: 'hejie', node: 'hejie_bangmang', antes: ['bangmang:fangli'], d: BANGMANG },
  { npc: 'sujing', node: 'sujing_bangmang', antes: ['bangmang:fangli', 'bangmang:hejie'], d: BANGMANG },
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

describe('revisão #543: sayFree nos 6 nós × 3 níveis', () => {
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
      expect(ok.producoes!.map(p => p.replace(/[，。！？\s]/g, ''))).not.toContain(errada.de.replace(/[，。！？\s]/g, ''))
      let direto = 0, depois = 0
      for (const p of ok.producoes!) {
        const a = abrir(level, npc, node, antes)
        const r0 = sayFree(a, p)
        expect(r0?.ok && !r0.info, `${level} ${node} direto "${p}"`).toBe(true)
        if (a.state.evidence.at(-1)!.producaoPropria) direto++
        const b = abrir(level, npc, node, antes)
        choose(b, erradaDe(b)); passos(b)
        expect(b.state.node).toBe(node)
        const r = sayFree(b, p)
        expect(r?.ok && !r.info, `${level} ${node} depois da errada "${p}"`).toBe(true)
        if (b.state.evidence.at(-1)!.producaoPropria) depois++
        expect(b.state.flags).toEqual(expect.arrayContaining(ok.set!))
      }
      expect(direto, `${level} ${node}`).toBeGreaterThan(0)
      expect(depois, `${level} ${node}`).toBeGreaterThan(0)
    })
  }

  // O jogador escreve do jeito dele: estas formas certas (fora de producoes) caíam na errada antes da #543.
  const LIVRES: [npc: string, node: string, antes: string[], certo: string[], errado: string[]][] = [
    ['liushifu', 'liushifu_zhonglou', [], ['师傅，去鼓楼', '师傅，去鼓楼，谢谢。'], ['师傅在鼓楼']],
    ['aqiang', 'aqiang_zhonglou', ['zhonglou:liushifu', 'zhonglou:laozhou'], ['我喜欢周末打鼓', '我周末喜欢打鼓'], ['我周末会打鼓']],
    ['fangli', 'fangli_bangmang', [], ['何姐怎么了？手机坏了吗？', '何姐怎么了'], ['你怎么了']],
  ]
  for (const level of LEVELS) for (const [npc, node, antes, certos, errados] of LIVRES) {
    it(`${level} ${node}: a forma certa escrita livremente vai para a certa; a errada, para a errada`, () => {
      for (const t of certos) {
        const g = abrir(level, npc, node, antes)
        const r = sayFree(g, t)
        expect(r?.ok && !r.info, `${level} ${node}: "${t}" → ${r?.de}`).toBe(true)
      }
      for (const t of errados) {
        const g = abrir(level, npc, node, antes)
        expect(sayFree(g, t)?.ok, `${level} ${node}: "${t}"`).toBe(false)
      }
    })
  }
})

describe('revisão #543: 师傅去鼓楼 sem vírgula (A1/A2, certa curta)', () => {
  it.each(['A1', 'A2'] as const)('%s: "师傅去鼓楼" vai para a certa', level => {
    const g = abrir(level, 'liushifu', 'liushifu_zhonglou', [])
    const r = sayFree(g, '师傅去鼓楼')
    expect(r?.ok && !r.info, r?.de).toBe(true)
  })
})

describe('revisão #543: roteiro e cânone', () => {
  it('a errada de cada nó não é a certa com as mesmas palavras em outra ordem nem só sem/com partícula', () => {
    const chave = (t: string) => [...t.replace(/[，。！？、：\s]|[了吗呢吧啊呀哦]/g, '')].sort().join('')
    for (const n of LEVELS) for (const d of [ZHONGLOU[n], BANGMANG[n]]) for (const [id, no] of Object.entries(d)) {
      const errada = no.choices.find(c => !c.ok)!
      for (const c of no.choices.filter(c => c.ok)) expect(chave(errada.de), `${n} ${id}: ${errada.de} × ${c.de}`).not.toBe(chave(c.de))
    }
  })
  it('Hé Jiě não "gosta de dinheiro" (我喜欢钱): prefere dinheiro vivo ao QR', () => {
    for (const n of LEVELS) for (const [de] of pares(BANGMANG[n])) expect(de, n).not.toMatch(/喜欢钱/)
    expect(BANGMANG.A1.hejie_bangmang.lines.map(l => l.de)).toContain('我不喜欢扫码。')
  })
  it('Ā Qiáng: o herói que ainda não sabe tocar (我不会打鼓) não diz que toca toda manhã', () => {
    for (const n of LEVELS) {
      const no = ZHONGLOU[n].aqiang_zhonglou
      expect(no.choices.some(c => c.info && /我不会打鼓/.test(c.de)), n).toBe(true)
      const ok = no.choices.find(c => c.ok && !c.info)!
      for (const t of [ok.de, ...ok.producoes!]) expect(t, `${n}: ${t}`).not.toMatch(/每天(早上)?(七点)?也打鼓/)
    }
  })
  it('Fāng Lì: na errada o herói pergunta a ela mesma (你怎么了), e ela devolve a pergunta certa sobre a Hé Jiě', () => {
    for (const n of LEVELS) {
      const errada = BANGMANG[n].fangli_bangmang.choices.find(c => !c.ok)!
      expect(errada.de, n).toMatch(/你怎么了/)
      expect(errada.reply!.map(l => l.de).join(''), n).toMatch(/何姐怎么了/)
    }
  })
  it('Liú Shīfu: a errada troca 去 por 在 e ele reformula com 师傅，去鼓楼', () => {
    for (const n of LEVELS) {
      const errada = ZHONGLOU[n].liushifu_zhonglou.choices.find(c => !c.ok)!
      expect(errada.de, n).toMatch(/在鼓楼/)
      expect(errada.de, n).not.toMatch(/去/)
      expect(errada.reply!.map(l => l.de).join(''), n).toMatch(/师傅，去鼓楼/)
    }
  })
  it('fatos: 鼓楼 (1380) quatro anos mais velha que 钟楼 (1384); 大皮院清真寺 ao lado da farmácia; 晨钟暮鼓', () => {
    const b1 = ZHONGLOU.B1.laozhou_zhonglou.lines.map(l => `${l.de} ${l.pt}`).join(' ')
    expect(b1).toMatch(/鼓楼比钟楼老四年/)
    expect(b1).toMatch(/1380.*1384/)
    expect(ZHONGLOU.A1.laozhou_zhonglou.lines.map(l => l.de)).toContain('早上听钟，晚上听鼓。')
    expect(BANGMANG.B1.hejie_bangmang.lines.map(l => l.de).join('')).toMatch(/大皮院清真寺在旁边/)
  })
})

describe('revisão #543: mandarim e pinyin', () => {
  // tradicionais frequentes que não podem escapar (as formas simplificadas usadas nos fios)
  const TRADICIONAL = /[們這個說話來時對學會國馬鐘樓藥頭點錢車開麼還過見問門長東廣場風熱歡碼電視機壞給讓買賣幫謝請媽記愛聽難遠兒裡邊]/u
  it('só caracteres simplificados nos 6 nós', () => {
    for (const n of LEVELS) for (const d of [ZHONGLOU[n], BANGMANG[n]]) for (const [de] of pares(d)) {
      expect(de, `${n}: ${de}`).not.toMatch(TRADICIONAL)
      expect(de, `${n}: ${de}`).toMatch(/\p{Script=Han}/u)
    }
  })
  it('A1: pinyin entre «» com sandhi de 不/一 e pontuação final espelhada; A2/B1 sem «', () => {
    for (const d of [ZHONGLOU.A1, BANGMANG.A1]) for (const [de, pt] of pares(d)) {
      const m = pt.match(/^«([^»]+)»/)
      expect(m, `${de} | ${pt}`).not.toBeNull()
      const py = m![1]
      // 不 antes de 4º tom vira bú; 一 antes de 4º tom vira yí, antes dos outros yì
      expect(py, de).not.toMatch(/\bbù (shì|duì|huì|yào|zài|qù|kèqi|yuǎn shì)\b/i)
      if (/不是/.test(de)) expect(py, de).toMatch(/bú shì/i)
      if (/不对/.test(de)) expect(py, de).toMatch(/bú duì/i)
      if (/不会/.test(de)) expect(py, de).toMatch(/bú huì/i)
      if (/不(能|舒服|喜欢)/.test(de)) expect(py, de).toMatch(/bù (néng|shūfu|xǐhuan)/i)
      if (/一个/.test(de)) expect(py, de).toMatch(/yí gè/i)
      if (/一天/.test(de)) expect(py, de).toMatch(/yì tiān/i)
      // tons neutros
      if (/喜欢/.test(de)) expect(py, de).toMatch(/xǐhuan/i)
      if (/师傅/.test(de)) expect(py, de).toMatch(/shīfu/i)
      if (/怎么了/.test(de)) expect(py, de).toMatch(/zěnme le/i)
      if (/告诉/.test(de)) expect(py, de).toMatch(/gàosu/i)
      // pontuação final igual
      const fim = (t: string) => t.trim().slice(-1).replace('！', '!').replace('？', '?').replace('。', '.')
      expect(fim(py), `${de} | ${py}`).toBe(fim(de))
    }
    for (const n of ['A2', 'B1'] as const) for (const d of [ZHONGLOU[n], BANGMANG[n]]) for (const [, pt] of pares(d)) expect(pt, n).not.toMatch(/«/)
  })
  it('progressão: a fala certa de cada nó muda de A1 para A2 e de A2 para B1', () => {
    for (const d of [ZHONGLOU, BANGMANG]) for (const id of Object.keys(d.A1)) {
      const ok = (n: Level) => d[n][id].choices.find(c => c.ok && !c.info)!.de
      expect(ok('A2'), id).not.toBe(ok('A1'))
      expect(ok('B1'), id).not.toBe(ok('A2'))
    }
  })
})

describe.each(LEVELS)('revisão #543: os 4 fios intercalados (%s)', level => {
  it('abrir os 4, avançar intercalado, conversa livre do Lǎo Zhōu e da Hé Jiě, reset no meio e no fim', () => {
    let mem = loadSavedMemory(null, 10_000)
    const g = jogo(level, [...INICIO, ...BASE], mem)
    // os 4 fios originais abertos na etapa 1 (outros fios posteriores podem abrir em paralelo)
    const QUATRO = ['jiaren', 'meitian', 'zhonglou', 'bangmang']
    let cad = caderno(g)
    expect([...cad.keys()]).toEqual(expect.arrayContaining(QUATRO))
    expect(QUATRO.every(id => !cad.get(id)?.fechado && cad.get(id)!.etapas.every(e => !e.feita))).toBe(true)
    expect(cap(g, 'sujing')).toBe('sujing_jiaren')
    expect(cap(g, 'aqiang')).toBe('aqiang_meitian')
    expect(cap(g, 'liushifu')).toBe('liushifu_zhonglou')
    expect(cap(g, 'fangli')).toBe('fangli_bangmang')
    expect(proximoObjetivo(xian.fios!, tem(g))).toMatch(/^A encomenda da mãe: /)
    const pendentes = (x = g) => xian.npcs.filter(n => capituloAtual(x.state, n) && n.capitulos?.length).map(n => n.at)
    expect(pendentes()).toContainEqual(objectivePos(g))
    // sem capítulo pendente, a conversa livre do Lǎo Zhōu e da Hé Jiě abre
    expect(livre(g, 'laozhou')).toBe('laozhou')
    expect(livre(g, 'hejie')).toBe('hejie')

    // zhonglou 1 → o capítulo do Lǎo Zhōu fica pendente e a conversa livre não o engole
    fazer(g, 'liushifu', 'liushifu_zhonglou')
    expect(cap(g, 'laozhou')).toBe('laozhou_zhonglou')
    expect(livre(g, 'laozhou')).toBeNull()
    // bangmang 1 → o mesmo com a Hé Jiě
    fazer(g, 'fangli', 'fangli_bangmang')
    expect(cap(g, 'hejie')).toBe('hejie_bangmang')
    expect(livre(g, 'hejie')).toBeNull()
    expect(substituiCena(g, 'laozhou')).toBe(false)
    expect(substituiCena(g, 'hejie')).toBe(false)
    for (const id of ['laoma', 'xiaoyun', 'laobai', 'yangayi']) expect(substituiCena(g, id), id).toBe(true)
    // meitian 1 → o Lǎo Zhōu atende meitian antes de zhonglou (prioridade dos fios originais)
    fazer(g, 'aqiang', 'aqiang_meitian')
    expect(cap(g, 'laozhou')).toBe('laozhou_meitian')
    expect(pendentes()).toContainEqual(objectivePos(g))

    // reset no meio: nada reabre, XP igual, capítulos pendentes iguais
    const xpMeio = g.state.hero.xp
    captureMemory(mem, g, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 20_000), 'xian')
    const h = jogo(level, [], mem)
    expect(h.state.hero.xp).toBe(xpMeio)
    expect(h.state.flags).toEqual(expect.arrayContaining(['zhonglou:liushifu', 'bangmang:fangli', 'meitian:aqiang', ...BASE]))
    for (const id of ['liushifu', 'fangli']) { chegar(h, NPC(id).at); expect(h.state.node, id).toBeNull() }
    expect(cap(h, 'laozhou')).toBe('laozhou_meitian')
    expect(cap(h, 'hejie')).toBe('hejie_bangmang')
    expect(livre(h, 'hejie')).toBeNull()

    fazer(h, 'laozhou', 'laozhou_meitian')
    fazer(h, 'laozhou', 'laozhou_zhonglou')
    expect(livre(h, 'laozhou')).toBe('laozhou') // nada pendente: volta a conversa livre
    fazer(h, 'sujing', 'sujing_jiaren')
    fazer(h, 'hejie', 'hejie_meitian')
    expect(livre(h, 'hejie')).toBeNull() // ainda falta o capítulo de bangmang
    fazer(h, 'hejie', 'hejie_bangmang')
    expect(livre(h, 'hejie')).toBe('hejie')
    fazer(h, 'aqiang', 'aqiang_zhonglou')
    cad = caderno(h)
    expect(cad.get('zhonglou')?.fechado && cad.get('meitian')?.fechado).toBe(true)
    expect(proximoObjetivo(xian.fios!, tem(h))).toMatch(/^A encomenda da mãe: .*Fāng Lì/)
    fazer(h, 'sujing', 'sujing_bangmang')
    fazer(h, 'fangli', 'fangli_jiaren')
    expect(proximoObjetivo(xian.fios!, tem(h))).toMatch(/^A encomenda da mãe: .*Liú Shīfu/)
    expect(pendentes(h)).toContainEqual(objectivePos(h))
    fazer(h, 'liushifu', 'liushifu_jiaren')
    expect(QUATRO.every(id => caderno(h).get(id)?.fechado)).toBe(true)

    // reset no fim: os 4 fios fechados, ninguém reabre capítulo dos 4, XP e amigos iguais, conversa livre aberta
    const xpFim = h.state.hero.xp
    const amigos = { ...h.state.hero.friends }
    for (const f of ['Liú Shīfu', 'Lǎo Zhōu', 'Ā Qiáng', 'Fāng Lì', 'Hé Jiě', 'Sū Jìng']) expect(Object.keys(amigos), f).toContain(f)
    captureMemory(mem, h, true)
    mem = resetCityVisit(loadSavedMemory(serializeSavedMemory(mem), 40_000), 'xian')
    const k = jogo(level, [], mem)
    expect(k.state.hero.xp).toBe(xpFim)
    expect(k.state.hero.friends).toEqual(amigos)
    expect(QUATRO.every(id => caderno(k).get(id)?.fechado)).toBe(true)
    for (const id of ['sujing', 'fangli', 'liushifu', 'aqiang', 'laozhou', 'hejie']) {
      expect(cap(k, id) ?? '', id).not.toMatch(/_(jiaren|meitian|zhonglou|bangmang)$/)
    }
    for (const id of ['fangli', 'liushifu', 'laozhou', 'hejie']) {
      expect(cap(k, id), id).toBeNull()
      chegar(k, NPC(id).at)
      expect(k.state.node, id).toBeNull()
    }
    expect(livre(k, 'laozhou')).toBe('laozhou')
    expect(livre(k, 'hejie')).toBe('hejie')
  })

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

describe('revisão #543: integridade', () => {
  it('metas: missoes >= 4, npcs 10, conversa 10 (#868)', () => {
    const m = medir(xianMapa, xian)
    expect(m.missoes).toBeGreaterThanOrEqual(4)
    expect(m.npcs).toBe(10)
    expect(Object.keys(FICHAS_XIAN)).toHaveLength(10)
    expect(xian.fios!.map(f => f.id)).toEqual(expect.arrayContaining(['jiaren', 'meitian', 'zhonglou', 'bangmang']))
    expect(xian.memoria).toEqual(expect.arrayContaining(['jiaren:', 'meitian:', 'zhonglou:', 'bangmang:']))
  })
  it('cada morador de rua dos fios tem o capítulo original antes do segundo lote; os 4 com ficha seguem de nó único', () => {
    for (const id of ['liushifu', 'laozhou', 'aqiang', 'fangli', 'hejie', 'sujing']) {
      const c = NPC(id).capitulos!.map(x => x.node)
      expect(c.length, id).toBeGreaterThanOrEqual(2)
      expect(c[0], id).toMatch(/_(jiaren|meitian)$/)
      expect(c[1], id).toMatch(/_(zhonglou|bangmang)$/)
    }
    for (const id of ['laoma', 'xiaoyun', 'laobai', 'yangayi']) expect(NPC(id).capitulos ?? [], id).toEqual([])
    expect(xianMapa.interiors?.some(i => i.npcs.some(n => n.id === 'laoma'))).toBe(true)
  })
  it.each(LEVELS)('%s: runBot fecha o começo sem tocar em flag de fio', level => {
    const s = runBot(newGame(xian, xianMapa, level, { now: 1000 }, rpg), step)
    expect(s.phase).toBe('fim')
    expect(s.flags.some(f => /^(jiaren|meitian|zhonglou|bangmang):/.test(f))).toBe(false)
  })
  it('as saídas certas fecham com flag própria, recompensa de cultura e ≥3 produções', () => {
    for (const n of LEVELS) for (const d of [ZHONGLOU[n], BANGMANG[n]]) for (const [id, no] of Object.entries(d)) {
      const ok: Choice = no.choices.find(c => c.ok && !c.info)!
      expect(ok.effect, id).toBe('fechar')
      expect(ok.set?.[0], id).toMatch(/^(zhonglou|bangmang):/)
      expect(ok.reward?.stat?.cultura, id).toBe(1)
      expect(ok.producoes!.length, id).toBeGreaterThanOrEqual(3)
      expect(no.choices.filter(c => c.info).length, id).toBeGreaterThanOrEqual(1)
    }
  })
})
