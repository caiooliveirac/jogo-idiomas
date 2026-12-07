// Issue #384: Xi'an · Beiyuanmen de 5 para 8 moradores com corpo do elenco (Hé Jiě, Liú Shīfu, Ā Qiáng), sem mexer
// nos cinco anteriores. Aceites: 5 antigos intactos nas posições 0..4, novos em 5..7; paridade A1/A2/B1 e norte do
// currículo; saída certa com producoes e `fechar`; toda errada reformula com a forma certa; posição caminhável, a pé
// da estação e fora da reta do runBot; 8 corpos distintos no elenco; ciclo de memória entre os novos e reação a flags
// dos antigos; pinyin exato no A1; metas npcs = 8.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { elenco } from '../content/elenco.ts'
import { multidaoXian } from '../content/multidao-xian.ts'
import { CHUZUCHE } from '../content/xian-chuzuche.ts'
import { DAGU } from '../content/xian-dagu.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { YAODIAN } from '../content/xian-yaodian.ts'
import { xian } from '../content/xian.ts'
import { newGame, sayFree, step, visibleChoices, type Game } from './game.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { rpg } from '../content/rpg.ts'
import { LEVELS, type Dialog, type Level, type Line, type Vec } from './types.ts'

const ANTIGOS = ['xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou']
const NOVOS = [
  { id: 'hejie', node: 'hejie_yaodian', done: 'hejie:yaodian', arquivo: 'xian-yaodian.ts', cenas: YAODIAN },
  { id: 'liushifu', node: 'liushifu_chuzuche', done: 'liushifu:chuzuche', arquivo: 'xian-chuzuche.ts', cenas: CHUZUCHE },
  { id: 'aqiang', node: 'aqiang_dagu', done: 'aqiang:dagu', arquivo: 'xian-dagu.ts', cenas: DAGU },
] as const

const linhas = (d: Dialog): Line[] => Object.values(d).flatMap(n => [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])])
const reagem = (flag: string, n: Level) => Object.entries(xian.dialog[n]).filter(([, no]) =>
  [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].some(l => ([] as string[]).concat(l.if ?? []).includes(flag))).map(([id]) => id)

function distSegmento(p: Vec, a: Vec, b: Vec) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
  return dist(p, { x: a.x + t * dx, z: a.z + t * dz })
}

describe("Xi'an: de 5 para 8 moradores com corpo do elenco (#384)", () => {
  it('os 5 antigos seguem nas posições 0..4 e os 3 novos vêm em 5..7, cada um com nó, falante, memória e currículo', () => {
    // (#437) Fāng Lì e Sū Jìng vêm depois, em 8..9: aqui só os 8 primeiros (xian-moradores-10.test.ts cobre o resto)
    expect(xian.npcs.slice(0, 8).map(n => n.id)).toEqual([...ANTIGOS, ...NOVOS.map(m => m.id)])
    expect(xian.npcs.slice(0, 5).map(n => n.node)).toEqual(['xiaoyun_beiyuanmen', 'laoma_paomo', 'laobai_roujiamo', 'yangayi_piying', 'laozhou_gulou'])
    for (const m of NOVOS) {
      const n = xian.npcs.find(x => x.id === m.id)!
      expect(n.node).toBe(m.node)
      expect(n.done).toBe(m.done)
      expect(n.curriculo?.length, m.id).toBeGreaterThan(0)
      expect(xian.speakers[m.id], m.id).toBeTruthy()
      expect(xian.memoria).toContain(`${m.id}:`)
    }
  })

  it('sem PREENCHER, mesmos nós em A1/A2/B1, com currículo, e toda errada (que vem primeiro) reformula com a forma certa', () => {
    for (const m of NOVOS) {
      expect(readFileSync(new URL(`../content/${m.arquivo}`, import.meta.url), 'utf8')).not.toContain('PREENCHER')
      const ids = Object.keys(m.cenas.A1).sort()
      expect(ids).toContain(m.node)
      for (const n of LEVELS) {
        expect(Object.keys(m.cenas[n]).sort()).toEqual(ids)
        for (const id of ids) {
          const no = m.cenas[n][id]
          expect(xian.dialog[n][id], `${n} ${id}`).toBe(no)
          expect(no.curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
          expect(no.choices[0].ok, `${n} ${id}: errada plausível no índice 0`).toBe(false)
          const certa = no.choices.find(c => c.ok && !c.info)!
          expect(certa, `${n} ${id}`).toBeDefined()
          expect(no.choices.some(c => c.ok && c.info), `${n} ${id}: curiosidade`).toBe(true)
          const formas = [...(certa.producoes ?? []), certa.de]
          for (const c of no.choices.filter(c => !c.ok)) {
            const boca = (c.reply ?? []).map(l => l.de).join(' ')
            expect(formas.some(f => boca.includes(f)), `${n} ${id} ${c.de} → ${boca}`).toBe(true)
          }
        }
      }
    }
  })

  it('saída certa: ≥ 2 producoes, grava o done, `fechar` (nunca `fim`), xp + amigo + cultura e sem item', () => {
    for (const m of NOVOS) for (const n of LEVELS) {
      const escolhas = Object.values(m.cenas[n]).flatMap(no => no.choices)
      const finais = escolhas.filter(c => c.ok && !c.info && !c.next)
      expect(finais.length, `${m.id} ${n}`).toBeGreaterThan(0)
      for (const c of finais) {
        expect(c.producoes?.length, `${m.id} ${n}`).toBeGreaterThanOrEqual(2)
        expect(c.effect).toBe('fechar')
        expect(c.set).toContain(m.done)
        expect(c.reward).toMatchObject({ xp: 10, friend: xian.speakers[m.id], stat: { cultura: 1 } })
        expect(c.reward?.item).toBeUndefined()
      }
      expect(escolhas.some(c => c.effect === 'fim')).toBe(false)
    }
  })

  it('produção própria de verdade: em cada nível, ao menos uma producoes listada rende producaoPropria (não é cópia nem substring do que já se viu)', () => {
    // Regressão (#395): no A2 de yaodian e dagu, todas as producoes eram cópia da escolha exibida ou substring
    // dela; o motor (game.ts escolher) nega produção nesses casos e o jogador nunca demonstrava a habilidade.
    const abrir = (g: Game, npcId: string) => {
      const npc = xian.npcs.find(n => n.id === npcId)!
      g.state.player = { ...npc.at }
      g.state.target = null
      for (let i = 0; i < 10 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
    }
    for (const m of NOVOS) for (const n of LEVELS) {
      const no = m.cenas[n][m.node]
      const certa = no.choices.find(c => c.ok && !c.info)!
      const livres: string[] = []
      for (const p of certa.producoes ?? []) {
        const g = newGame(xian, xianMapa, n, {}, rpg)
        abrir(g, m.id)
        expect(g.state.node, `${m.id} ${n}`).toBe(m.node)
        const escolha = sayFree(g, p)
        expect(escolha, `${m.id} ${n} "${p}"`).not.toBeNull()
        expect(escolha!.ok, `${m.id} ${n} "${p}"`).toBe(true)
        const ev = g.state.evidence[g.state.evidence.length - 1]
        if (ev.producaoPropria) livres.push(p)
      }
      expect(livres.length, `${m.id} ${n}: nenhuma producao rende produção própria`).toBeGreaterThan(0)
    }
  })

  it('posições caminháveis (folga 0,8 m), a pé da estação, fora da reta do runBot, longe dos props e dos outros 7', () => {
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
      for (const pr of xianMapa.props) expect(dist(p, pr), `${m.id} ${pr.kind}`).toBeGreaterThan(1.5)
      // (#395) quiosques são boxes (kind 'quiosque'), não props: conferir a folga de 1,5 m também
      for (const q of xianMapa.boxes.filter(b => b.kind === 'quiosque')) expect(dist(p, { x: q.x, z: q.z }), `${m.id} quiosque`).toBeGreaterThan(1.5)
      // (#395) sem sobrepor os pontos da multidão (figurantes que andam sem falar com o jogador)
      for (const pt of multidaoXian.pontos) expect(dist(p, pt.at), `${m.id} multidao ${pt.id}`).toBeGreaterThan(3)
    }
    for (const a of xian.npcs) for (const b of xian.npcs) if (a !== b) expect(dist(a.at, b.at), `${a.id}/${b.id}`).toBeGreaterThan(3)
  })

  it('8 corpos distintos, todos no elenco sob a mesma chave, adultos (1,55–1,85 m) e com .glb no acervo', () => {
    const papeis = elenco as Record<string, { modelo: string; altura: number }>
    const modelos = xian.npcs.slice(0, 8).map(n => n.modelo!)
    expect(new Set(modelos).size).toBe(8)
    for (const n of xian.npcs) {
      expect(papeis[n.id], n.id).toBeDefined()
      expect(papeis[n.id].modelo, n.id).toBe(n.modelo)
      expect(papeis[n.id].altura, n.id).toBeGreaterThanOrEqual(1.55)
      expect(papeis[n.id].altura, n.id).toBeLessThanOrEqual(1.85)
      expect(readFileSync(new URL(`../../public/modelos/${n.modelo}.glb`, import.meta.url)).byteLength, n.id).toBeGreaterThan(0)
    }
  })

  it('consequências nos 3 níveis: cada novo lembra um antigo, e os novos formam ciclo (Hé Jiě ← Ā Qiáng ← Liú Shīfu ← Hé Jiě)', () => {
    for (const n of LEVELS) {
      expect(reagem('laozhou:gulou', n)).toEqual(expect.arrayContaining(['hejie_yaodian', 'aqiang_dagu']))
      expect(reagem('xiaoyun:beiyuanmen', n)).toContain('liushifu_chuzuche')
      expect(reagem('aqiang:dagu', n)).toEqual(['hejie_yaodian'])
      expect(reagem('hejie:yaodian', n)).toEqual(['liushifu_chuzuche'])
      expect(reagem('liushifu:chuzuche', n)).toEqual(['aqiang_dagu'])
    }
  })

  it('A1 traz o pinyin exato entre «» na glosa; A2 e B1 não', () => {
    const pares = (d: Dialog) => [
      ...linhas(d).map(l => [l.de, l.pt] as const),
      ...Object.values(d).flatMap(n => n.choices.map(c => [c.de, c.pt] as const)),
    ]
    const pinyin: Record<string, string> = {
      药店: 'yàodiàn', 怎么了: 'zěnme le', 不舒服: 'bù shūfu', 头疼: 'tóu téng', 一天三次: 'yì tiān sān cì', 少吃肉: 'shǎo chī ròu',
      多喝热水: 'duō hē rè shuǐ', 清真寺: 'qīngzhēnsì', 往前走: 'wǎng qián zǒu', 旁边: 'pángbiān', 大皮院: 'dàpíyuàn', 何姐: 'hé jiě',
      师傅: 'shīfu', 大雁塔: 'dàyàntǎ', 地铁: 'dìtiě', 四号线: 'sì hào xiàn', 星期几: 'xīngqī jǐ', 周末: 'zhōumò', 上车: 'shàng chē',
      巴西人: 'bāxī rén', 小云: 'xiǎo yún', 刘师傅: 'liú shīfu', 哈哈: 'hāha',
      阿强: 'ā qiáng', 打鼓: 'dǎ gǔ', 不会: 'bú huì', 不能: 'bù néng', 会打鼓: 'huì dǎ gǔ', 爷爷: 'yéye', 没关系: 'méi guānxi',
      几点: 'jǐ diǎn', 六点: 'liù diǎn', 老周: 'lǎo zhōu', 鼓楼: 'gǔlóu', 告诉: 'gàosu', 教你: 'jiāo nǐ', 你们: 'nǐmen',
      // (#395) reforço: datas/horas, clima, números, sandhi e termos-alvo que faltavam no dicionário
      今天: 'jīntiān', 很冷: 'hěn lěng', 你好: 'nǐ hǎo', 这是: 'zhè shì', 哪儿: 'nǎr', 什么: 'shénme',
      吃这个药: 'chī zhège yào', 很快: 'hěn kuài', 人很多: 'rén hěn duō', 坐地铁: 'zuò dìtiě', 有: 'yǒu',
      你呢: 'nǐ ne', 我是: 'wǒ shì', 我去: 'wǒ qù', 你说: 'nǐ shuō', 你来听吧: 'nǐ lái tīng ba',
      也是这样教我的: 'yě shì zhèyàng jiāo wǒ de', 周末来鼓楼: 'zhōumò lái gǔlóu',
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
    expect(conferidas).toBeGreaterThan(40)
  })

  it('metas: Xi\'an passa a ter exatamente 8 moradores com corpo do elenco', () => {
    const r = medir(xianMapa, xian)
    expect(r.npcs).toBeGreaterThanOrEqual(8)
    expect(r.nomes.npcs?.slice(0, 8)).toEqual([...ANTIGOS, ...NOVOS.map(m => m.id)])
  })
})
