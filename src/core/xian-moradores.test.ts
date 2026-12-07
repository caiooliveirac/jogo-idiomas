// Issue #349: Xi'an · Beiyuanmen de 2 para 5 moradores com corpo do elenco (Lǎo Bái, Yáng Āyí, Lǎo Zhōu), sem mexer
// na Xiǎo Yún nem no Lǎo Mǎ. Aceites: posição caminhável e fora da reta do runBot, corpo próprio no elenco, paridade
// A1/A2/B1, saída certa com producoes e `fechar`, consequências cruzadas, pinyin do A1 coerente e metas npcs = 5.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { elenco } from '../content/elenco.ts'
import { GULOU } from '../content/xian-gulou.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { PIYING } from '../content/xian-piying.ts'
import { ROUJIAMO } from '../content/xian-roujiamo.ts'
import { xian } from '../content/xian.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { LEVELS, type Dialog, type Level, type Line, type Vec } from './types.ts'

const NOVOS = [
  { id: 'laobai', node: 'laobai_roujiamo', arquivo: 'xian-roujiamo.ts', cenas: ROUJIAMO },
  { id: 'yangayi', node: 'yangayi_piying', arquivo: 'xian-piying.ts', cenas: PIYING },
  { id: 'laozhou', node: 'laozhou_gulou', arquivo: 'xian-gulou.ts', cenas: GULOU },
] as const

const linhas = (d: Dialog): Line[] => Object.values(d).flatMap(n => [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])])
const reagem = (flag: string, n: Level = 'A1') => Object.entries(xian.dialog[n]).filter(([, no]) =>
  [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].some(l => ([] as string[]).concat(l.if ?? []).includes(flag))).map(([id]) => id)

function distSegmento(p: Vec, a: Vec, b: Vec) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
  return dist(p, { x: a.x + t * dx, z: a.z + t * dz })
}

describe("Xi'an: três moradores novos (#349)", () => {
  it('Xiǎo Yún e Lǎo Mǎ continuam nas duas primeiras posições; os novos vêm depois, cada um com o próprio nó', () => {
    // (#384) mais três depois destes cinco: as cinco primeiras posições não mudam
    expect(xian.npcs.slice(0, 5).map(n => n.id)).toEqual(['xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou'])
    for (const m of NOVOS) {
      const n = xian.npcs.find(x => x.id === m.id)!
      expect(n.node).toBe(m.node)
      expect(n.curriculo?.length, m.id).toBeGreaterThan(0)
      expect(xian.speakers[m.id], m.id).toBeTruthy()
      expect(xian.memoria).toContain(`${m.id}:`)
    }
  })

  it('sem PREENCHER, mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    for (const m of NOVOS) {
      expect(readFileSync(new URL(`../content/${m.arquivo}`, import.meta.url), 'utf8')).not.toContain('PREENCHER')
      const ids = Object.keys(m.cenas.A1).sort()
      expect(ids).toContain(m.node)
      for (const n of LEVELS) {
        expect(Object.keys(m.cenas[n]).sort()).toEqual(ids)
        for (const id of ids) {
          expect(xian.dialog[n][id], `${n} ${id}`).toBe(m.cenas[n][id])
          expect(m.cenas[n][id].curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
          expect(m.cenas[n][id].choices.some(c => c.ok && !c.info), `${n} ${id}`).toBe(true)
          // toda errada reformula na boca do morador com a forma certa (nunca só "errado"):
          // a fala do reply tem de conter uma das formas que o jogador pode dizer na escolha certa
          const no = m.cenas[n][id]
          const certa = no.choices.find(c => c.ok && !c.info)
          for (const c of no.choices.filter(c => !c.ok)) {
            expect(c.reply?.length, `${n} ${id} ${c.de}`).toBeGreaterThan(0)
            const boca = (c.reply ?? []).map(l => l.de).join(' ')
            const formas = [...(certa?.producoes ?? []), ...(certa ? [certa.de] : [])]
            expect(formas.some(f => boca.includes(f)), `${n} ${id} ${c.de} → ${boca}`).toBe(true)
          }
        }
      }
    }
  })

  it('a saída certa final pede fala própria (producoes) e fecha com `fechar`, nunca `fim`; recompensa com xp, amigo e cultura', () => {
    for (const m of NOVOS) for (const n of LEVELS) {
      const finais = Object.values(m.cenas[n]).flatMap(no => no.choices).filter(c => c.ok && !c.info && !c.next)
      expect(finais.length, `${m.id} ${n}`).toBeGreaterThan(0)
      for (const c of finais) {
        expect(c.effect).toBe('fechar')
        expect(c.set).toContain(xian.npcs.find(x => x.id === m.id)!.done)
        expect(c.reward?.xp).toBeGreaterThan(0)
        expect(c.reward?.friend).toBeTruthy()
        expect(c.reward?.item).toBeUndefined()
      }
      for (const c of Object.values(m.cenas[n]).flatMap(no => no.choices).filter(c => c.ok && !c.info)) expect(c.producoes?.length, `${m.id} ${n} ${c.de}`).toBeGreaterThanOrEqual(2)
      expect(Object.values(m.cenas[n]).flatMap(no => no.choices).some(c => c.effect === 'fim')).toBe(false)
    }
    // o jogador passa a DIZER 往前走 (antes só ouvia)
    expect(PIYING.A1.yangayi_piying.choices.some(c => c.ok && !c.info && (c.producoes ?? []).some(p => p.includes('往前走')))).toBe(true)
  })

  it('posições caminháveis, alcançáveis a pé da estação e longe da reta estação → Xiǎo Yún → Lǎo Mǎ do runBot', () => {
    const start = xianMapa.anchors.start
    const [xy, lm] = xian.npcs
    for (const m of NOVOS) {
      const p = xian.npcs.find(x => x.id === m.id)!.at
      expect(isBlocked(xianMapa, p), m.id).toBe(false)
      for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) expect(isBlocked(xianMapa, { x: p.x + dx, z: p.z + dz }), `${m.id} ${dx},${dz}`).toBe(false)
      const rota = walkingRoute(xianMapa, start, p)
      expect(dist(rota[rota.length - 1], p), m.id).toBeLessThan(0.01)
      expect(distSegmento(p, start, xy.at), m.id).toBeGreaterThan(3.5)
      expect(distSegmento(p, xy.at, lm.at), m.id).toBeGreaterThan(3.5)
      // e longe das árvores e do banco
      for (const pr of xianMapa.props) expect(dist(p, pr), `${m.id} ${pr.kind}`).toBeGreaterThan(1.5)
    }
    // ninguém em cima de outro morador
    for (const a of xian.npcs) for (const b of xian.npcs) if (a !== b) expect(dist(a.at, b.at), `${a.id}/${b.id}`).toBeGreaterThan(3)
  })

  it('cada um tem corpo no elenco: mesma chave e modelo, adulto, 3 modelos distintos entre si e da Xiǎo Yún e do Lǎo Mǎ', () => {
    const papeis = elenco as Record<string, { modelo: string; altura: number }>
    const modelos = NOVOS.map(m => {
      const n = xian.npcs.find(x => x.id === m.id)!
      expect(papeis[m.id], m.id).toBeDefined()
      expect(papeis[m.id].modelo).toBe(n.modelo)
      expect(papeis[m.id].altura).toBeGreaterThanOrEqual(1.55)
      expect(papeis[m.id].altura).toBeLessThanOrEqual(1.85)
      return n.modelo!
    })
    expect(new Set(modelos).size).toBe(3)
    for (const mo of modelos) expect([elenco.xiaoyun.modelo, elenco.laoma.modelo]).not.toContain(mo)
    for (const mo of modelos) expect(readFileSync(new URL(`../../public/modelos/${mo}.glb`, import.meta.url)).byteLength).toBeGreaterThan(0)
  })

  it('consequências: lembram Lǎo Mǎ e Xiǎo Yún, e as flags novas são lembradas por outro morador', () => {
    for (const n of LEVELS) {
      expect(reagem('laoma:paomo', n)).toEqual(expect.arrayContaining(['laobai_roujiamo', 'laozhou_gulou']))
      // (#384) os moradores novos também lembram flags destes; aqui só se exige que os de #349 continuem reagindo
      expect(reagem('!laoma:paomo', n)).toContain('laobai_roujiamo')
      // xiaoyun:beiyuanmen e laozhou:gulou ganharam reatores novos (#384): toContain é necessário
      expect(reagem('xiaoyun:beiyuanmen', n)).toContain('yangayi_piying')
      expect(reagem('laozhou:gulou', n)).toContain('laobai_roujiamo')
      // (#395) laobai:roujiamo e yangayi:piying NÃO ganharam reatores novos: manter a checagem estrita de #349
      expect(reagem('laobai:roujiamo', n)).toEqual(['yangayi_piying'])
      expect(reagem('yangayi:piying', n)).toEqual(['laozhou_gulou'])
    }
  })

  it('A1 traz o pinyin exato entre «» na glosa; A2 e B1 não', () => {
    const pares = (d: Dialog) => [
      ...linhas(d).map(l => [l.de, l.pt] as const),
      ...Object.values(d).flatMap(n => n.choices.map(c => [c.de, c.pt] as const)),
    ]
    const pinyin: Record<string, string> = {
      二十块: 'èrshí kuài', 多少钱: 'duōshao qián', 几点: 'jǐ diǎn', 三点半: 'sān diǎn bàn', 不要辣的: 'bú yào là de',
      旁边: 'pángbiān', 清真寺: 'qīngzhēnsì', 肉夹馍: 'ròujiāmó', 凉皮: 'liángpí', 皮影: 'píyǐng', 打包: 'dǎbāo',
      扫码: 'sǎo mǎ', 往前走: 'wǎng qián zǒu', 很冷: 'hěn lěng', 打鼓: 'dǎ gǔ', 不吃肉: 'bù chī ròu', 学生: 'xuésheng',
      做什么工作: 'zuò shénme gōngzuò', 喜欢: 'xǐhuan', 不客气: 'bú kèqi', 杨阿姨: 'yáng āyí', 老白: 'lǎo bái', 老周: 'lǎo zhōu',
      // (#359) pontos sensíveis que faltavam: horas/números, nomes próprios, lugares e tempo
      六点: 'liù diǎn', 老马: 'lǎo mǎ', 小云: 'xiǎo yún', 鼓楼: 'gǔlóu', 化觉巷: 'huàjuéxiàng', 西安: "xī'ān",
      现在: 'xiànzài', 明天: 'míngtiān', 今天: 'jīntiān', 泡馍: 'pàomó', 手机: 'shǒujī', 谢谢: 'xièxie',
      朋友: 'péngyou', 工作: 'gōngzuò', 后面: 'hòumian', 上面: 'shàngmian', 店里: 'diàn lǐ', 好吃: 'hǎochī',
      什么: 'shénme', 去: 'qù',
    }
    let conferidas = 0
    for (const m of NOVOS) {
      for (const [de, pt] of pares(m.cenas.A1)) {
        const g = /^«([^»]+)»/.exec(pt)
        expect(g, `${de} → ${pt}`).not.toBeNull()
        for (const [hz, py] of Object.entries(pinyin)) if (de.includes(hz)) { expect(g![1].toLowerCase(), de).toContain(py); conferidas++ }
      }
      for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(m.cenas[n])) expect(pt, de).not.toContain('«')
    }
    expect(conferidas).toBeGreaterThan(20)
  })

  it('metas: os 5 moradores de #349 seguem contados (a partir de #384 são 8)', () => {
    const r = medir(xianMapa, xian)
    expect(r.npcs).toBeGreaterThanOrEqual(5)
    expect(r.nomes.npcs?.slice(0, 5)).toEqual(['xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou'])
  })
})
