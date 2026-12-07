// Issue #437: Xi'an · Beiyuanmen de 8 para 10 moradores com corpo do elenco (Fāng Lì, Sū Jìng), sem mexer nos oito
// anteriores. Aceites: 8 antigos intactos nas posições 0..7, novas em 8..9; paridade A1/A2/B1 e norte do currículo
// (lacunas reais do zh); errada no índice 0 que reformula com a forma certa; curiosidade; saída `fechar` com xp,
// amigo e cultura; produção própria real (sayFree) nos 3 níveis; posição caminhável, a pé da estação, fora da reta do
// runBot e longe de props, quiosques, multidão e dos outros 9; 10 corpos distintos e adultos no elenco; ciclo de
// memória entre as duas e reação às flags órfãs `laoma:pediu` e `xiaoyun:oi`; pinyin exato no A1; metas npcs = 10.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { elenco } from '../content/elenco.ts'
import { multidaoXian } from '../content/multidao-xian.ts'
import { KUAIDI } from '../content/xian-kuaidi.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { SHOUJI } from '../content/xian-shouji.ts'
import { xian } from '../content/xian.ts'
import { rpg } from '../content/rpg.ts'
import { cobertura, conferirNorte, trechosDaCidade } from './curriculo.ts'
import { newGame, sayFree, step, type Game } from './game.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { LEVELS, type Dialog, type Level, type Line, type Vec } from './types.ts'

const ANTIGOS = ['xiaoyun', 'laoma', 'laobai', 'yangayi', 'laozhou', 'hejie', 'liushifu', 'aqiang']
const NOVOS = [
  { id: 'fangli', node: 'fangli_shouji', done: 'fangli:shouji', arquivo: 'xian-shouji.ts', cenas: SHOUJI, modelo: 'player_f', lembra: 'laoma:pediu' },
  { id: 'sujing', node: 'sujing_kuaidi', done: 'sujing:kuaidi', arquivo: 'xian-kuaidi.ts', cenas: KUAIDI, modelo: 'base_young', lembra: 'xiaoyun:oi' },
] as const
/** Itens do zh que estavam em `falta` (zero cobertura) antes desta issue. */
const LACUNAS = ['zh.can.pedir-conserto', 'zh.can.pedir-servico', 'zh.can.telefonar', 'zh.can.deixar-recado', 'zh.can.descrever-onde-mora']

const linhas = (d: Dialog): Line[] => Object.values(d).flatMap(n => [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])])
const reagem = (flag: string, n: Level) => Object.entries(xian.dialog[n]).filter(([, no]) =>
  [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].some(l => ([] as string[]).concat(l.if ?? []).includes(flag))).map(([id]) => id)

function distSegmento(p: Vec, a: Vec, b: Vec) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
  return dist(p, { x: a.x + t * dx, z: a.z + t * dz })
}

describe("Xi'an: de 8 para 10 moradores com corpo do elenco (#437)", () => {
  it('os 8 antigos seguem nas posições 0..7 e as 2 novas vêm em 8..9, cada uma com nó, falante, memória e currículo', () => {
    expect(xian.npcs.map(n => n.id)).toEqual([...ANTIGOS, ...NOVOS.map(m => m.id)])
    expect(xian.npcs.slice(0, 8).map(n => n.node)).toEqual(['xiaoyun_beiyuanmen', 'laoma_paomo', 'laobai_roujiamo', 'yangayi_piying',
      'laozhou_gulou', 'hejie_yaodian', 'liushifu_chuzuche', 'aqiang_dagu'])
    for (const m of NOVOS) {
      const n = xian.npcs.find(x => x.id === m.id)!
      expect(n.node).toBe(m.node)
      expect(n.done).toBe(m.done)
      expect(n.curriculo?.length, m.id).toBeGreaterThan(0)
      expect(xian.speakers[m.id], m.id).toBeTruthy()
      expect(xian.memoria).toContain(`${m.id}:`)
    }
  })

  it('sem PREENCHER, mesmos nós em A1/A2/B1, com currículo, errada plausível no índice 0 que reformula com a forma certa, e curiosidade', () => {
    for (const m of NOVOS) {
      expect(readFileSync(new URL(`../content/${m.arquivo}`, import.meta.url), 'utf8')).not.toContain('PREENCHER')
      const ids = Object.keys(m.cenas.A1).sort()
      expect(ids).toContain(m.node)
      for (const n of LEVELS) {
        expect(Object.keys(m.cenas[n]).sort()).toEqual(ids)
        for (const id of ids) {
          const no = m.cenas[n][id]
          expect(xian.dialog[n][id], `${n} ${id}`).toBe(no)
          expect(no.curriculo, `${n} ${id}`).toEqual(xian.npcs.find(x => x.id === m.id)!.curriculo)
          expect(no.choices[0].ok, `${n} ${id}: errada plausível no índice 0`).toBe(false)
          const certa = no.choices.find(c => c.ok && !c.info)!
          expect(certa, `${n} ${id}`).toBeDefined()
          expect(no.choices.some(c => c.ok && c.info), `${n} ${id}: curiosidade`).toBe(true)
          const formas = [...(certa.producoes ?? []), certa.de]
          for (const c of no.choices.filter(c => !c.ok)) {
            const boca = (c.reply ?? []).filter(l => l.who === m.id).map(l => l.de).join(' ')
            expect(formas.some(f => boca.includes(f)), `${n} ${id} ${c.de} → ${boca}`).toBe(true)
          }
        }
      }
    }
  })

  it('norte: as cenas usam as formas declaradas, e 5 lacunas do zh (antes `falta`) passam a ter cobertura, 3 delas ditas pelo jogador', () => {
    expect(conferirNorte(xian, CURRICULOS.zh)).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.zh, trechosDaCidade(xian)).map(c => [c.item, c]))
    for (const id of LACUNAS) expect(cob.get(id)?.onde.some(o => o === 'xian/fangli_shouji' || o === 'xian/sujing_kuaidi'), id).toBe(true)
    for (const id of ['zh.can.pedir-conserto', 'zh.can.pedir-servico', 'zh.can.descrever-onde-mora']) expect(cob.get(id)?.jogadorDiz, id).toBe(true)
  })

  it('saída certa: ≥ 2 producoes, grava o done, `fechar` (nunca `fim`), xp + amiga + cultura e sem item', () => {
    for (const m of NOVOS) for (const n of LEVELS) {
      const escolhas = Object.values(m.cenas[n]).flatMap(no => no.choices)
      const finais = escolhas.filter(c => c.ok && !c.info && !c.next)
      expect(finais.length, `${m.id} ${n}`).toBeGreaterThan(0)
      for (const c of finais) {
        expect(c.producoes?.length, `${m.id} ${n}`).toBeGreaterThanOrEqual(2)
        expect(c.effect).toBe('fechar')
        expect(c.set).toContain(m.done)
        expect(c.reward).toEqual({ xp: 10, friend: xian.speakers[m.id], stat: { cultura: 1 } })
        expect(c.reward?.item).toBeUndefined()
      }
      expect(escolhas.some(c => c.effect === 'fim')).toBe(false)
    }
  })

  it('produção própria de verdade (#395): em cada nível, ao menos uma producoes rende producaoPropria via sayFree', () => {
    const abrir = (g: Game, npcId: string) => {
      const npc = xian.npcs.find(n => n.id === npcId)!
      g.state.player = { ...npc.at }
      g.state.target = null
      for (let i = 0; i < 10 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
    }
    for (const m of NOVOS) for (const n of LEVELS) {
      const certa = m.cenas[n][m.node].choices.find(c => c.ok && !c.info)!
      const livres: string[] = []
      for (const p of certa.producoes ?? []) {
        const g = newGame(xian, xianMapa, n, {}, rpg)
        abrir(g, m.id)
        expect(g.state.node, `${m.id} ${n}`).toBe(m.node)
        const escolha = sayFree(g, p)
        expect(escolha, `${m.id} ${n} "${p}"`).toBe(certa)
        const ev = g.state.evidence[g.state.evidence.length - 1]
        if (ev.producaoPropria) livres.push(p)
      }
      expect(livres.length, `${m.id} ${n}: nenhuma producao rende produção própria`).toBeGreaterThan(0)
      // a variante própria não é cópia nem pedaço da opção exibida
      for (const p of livres) expect(certa.de.includes(p.replace(/[。！？]$/u, '')), `${m.id} ${n} "${p}"`).toBe(false)
    }
  })

  it('posições caminháveis (folga 0,8 m), a pé da estação, fora da reta do runBot, longe de props, quiosques, multidão e dos outros 9', () => {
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
      for (const q of xianMapa.boxes.filter(b => b.kind === 'quiosque')) expect(dist(p, { x: q.x, z: q.z }), `${m.id} quiosque`).toBeGreaterThan(1.5)
      for (const pt of multidaoXian.pontos) expect(dist(p, pt.at), `${m.id} multidao ${pt.id}`).toBeGreaterThan(3)
      for (const o of xian.npcs) if (o.id !== m.id) expect(dist(p, o.at), `${m.id}/${o.id}`).toBeGreaterThan(3)
    }
    // regiões ainda sem morador: Fāng Lì no 北广济街 (oeste), Sū Jìng no 莲湖路 (norte, z −56…−48)
    const fl = xian.npcs.find(x => x.id === 'fangli')!.at, sj = xian.npcs.find(x => x.id === 'sujing')!.at
    expect(fl.x).toBeGreaterThan(-49.5); expect(fl.x).toBeLessThan(-41.5)
    expect(sj.z).toBeGreaterThan(-56); expect(sj.z).toBeLessThan(-48)
  })

  it('10 corpos distintos, todos no elenco sob a mesma chave, adultos (1,55–1,85 m) e com .glb no acervo', () => {
    const papeis = elenco as Record<string, { modelo: string; altura: number }>
    expect(new Set(xian.npcs.map(n => n.modelo!)).size).toBe(10)
    for (const m of NOVOS) expect(xian.npcs.find(x => x.id === m.id)!.modelo).toBe(m.modelo)
    for (const n of xian.npcs) {
      expect(papeis[n.id], n.id).toBeDefined()
      expect(papeis[n.id].modelo, n.id).toBe(n.modelo)
      expect(papeis[n.id].altura, n.id).toBeGreaterThanOrEqual(1.55)
      expect(papeis[n.id].altura, n.id).toBeLessThanOrEqual(1.85)
      expect(readFileSync(new URL(`../../public/modelos/${n.modelo}.glb`, import.meta.url)).byteLength, n.id).toBeGreaterThan(0)
    }
  })

  it('consequências nos 3 níveis: cada nova lembra uma flag órfã de um antigo, e as duas se lembram uma da outra', () => {
    for (const n of LEVELS) {
      expect(reagem('laoma:pediu', n)).toEqual(['fangli_shouji'])
      expect(reagem('xiaoyun:oi', n)).toEqual(['sujing_kuaidi'])
      expect(reagem('fangli:shouji', n)).toEqual(['sujing_kuaidi'])
      expect(reagem('sujing:kuaidi', n)).toEqual(['fangli_shouji'])
      // os ciclos anteriores seguem os mesmos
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
      你好: 'nǐ hǎo', 我是: 'wǒ shì', 方丽: 'fāng lì', 修手机: 'xiū shǒujī', 手机: 'shǒujī', 老马: 'lǎo mǎ', 泡馍: 'pàomó',
      苏静: 'sū jìng', 快递: 'kuàidì', 怎么了: 'zěnme le', 坏了: 'huài le', 能修吗: 'néng xiū ma', 能修: 'néng xiū', 好了: 'hǎo le',
      请等一下: 'qǐng děng yíxià', 你说: 'nǐ shuō', 区号: 'qūhào', 西安: "xī'ān", 是多少: 'shì duōshao', 零二九: 'líng èr jiǔ',
      喂: 'wéi', 老白: 'lǎo bái', 在吗: 'zài ma', 不在: 'bú zài', 请他给我打电话: 'qǐng tā gěi wǒ dǎ diànhuà', 送快递: 'sòng kuàidì',
      小云: 'xiǎo yún', 巴西人: 'bāxī rén', 住在: 'zhù zài', 哪儿: 'nǎr', 鼓楼附近: 'gǔlóu fùjìn', 附近: 'fùjìn', 找找: 'zhǎozhao',
      找到了: 'zhǎo dào le', 这里: 'zhèlǐ', 为什么: 'wèi shénme', 北院门: 'běiyuànmén', 以前: 'yǐqián', 大官: 'dà guān', 这是: 'zhè shì',
      // (#443) reforço: termos-alvo que faltavam, 她/你/我 + possessivos, sandhi de 一 (yíxià) e neutros (吧/的/了),
      // 北院 sem 门 (a resposta da curiosidade), o número 零二九 inteiro e o 对 da confirmação.
      我会: 'wǒ huì', 吃了: 'chī le', 他的: 'tā de', 你的: 'nǐ de', 我的: 'wǒ de', 她给你: 'tā gěi nǐ', 送了: 'sòng le',
      你是说: 'nǐ shì shuō', 坏了吧: 'huài le ba', 住吧: 'zhù ba', 是零二九: 'shì líng èr jiǔ', 打电话: 'dǎ diànhuà',
      一下: 'yíxià', 对: 'duì', 叫北院: 'jiào běiyuàn', 北院: 'běiyuàn', 鼓楼: 'gǔlóu', 我住在: 'wǒ zhù zài', 为什么叫: 'wèi shénme jiào',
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
    expect(conferidas).toBeGreaterThanOrEqual(105)
  })

  it("metas: Xi'an passa a ter exatamente 10 moradores com corpo do elenco", () => {
    const r = medir(xianMapa, xian)
    expect(r.npcs).toBe(10)
    expect(r.nomes.npcs).toEqual([...ANTIGOS, ...NOVOS.map(m => m.id)])
  })
})
