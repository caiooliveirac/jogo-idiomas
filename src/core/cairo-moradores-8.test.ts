// Issue #561 (parte t1 da #559): Cairo · Shari' al-Muizz de 6 para 8 moradores com corpo do elenco — a Sitt Zeinab
// (زينب, fig_senhora, calçada oeste em frente ao Sabil-Kuttab) e a Hoda (هدى, keller, barraca de kushari na calçada
// leste em frente à ahwa). Aceites: meta npcs = 8 e demais eixos intactos (conversa 6, missões 0); os 6 anteriores
// inalterados; 8 corpos distintos no elenco, adultos e com .glb; posições caminháveis com folga 0,8 m, fora da reta
// do robô, longe de bancos/portal/multidão e > 7 m do Dr. Tarek; norte do currículo (#335, união exata, formas na
// cena) com perguntar-caminho e pedir-comida antes `falta` virando `ouve e diz`; errada plausível no índice 0 que
// reformula; curiosidade (info); saída `fechar` (nunca `fim`) com xp + amiga + cultura e sem item; produção própria
// real (sayFree) nos 3 níveis; sonda sayFree com variações naturais; romanização cairotina exata no A1 e ausência no
// A2/B1; progressão A1→A2→B1; consequências (tarek:saydaliyya lembrada + ciclo mútuo zeinab↔hoda); runBot inalterado.
// Sem navegador, sem API paga.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { AHWA } from '../content/cairo-ahwa.ts'
import { MINEN } from '../content/cairo-minen.ts'
import { SHANTA } from '../content/cairo-shanta.ts'
import { SOUK } from '../content/cairo-souk.ts'
import { RAQAM } from '../content/cairo-raqam.ts'
import { SAYDALIYYA } from '../content/cairo-saydaliyya.ts'
import { SABIL } from '../content/cairo-sabil.ts'
import { KUSHARI } from '../content/cairo-kushari.ts'
import { elenco } from '../content/elenco.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import { ahwaSayyidInterior } from '../content/cairo-interiores.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { rpg } from '../content/rpg.ts'
import { cobertura, conferirNorte, fragmentosDoItem, textoComparavel, trechosDaCidade } from './curriculo.ts'
import { newGame, sayFree, step, type Game } from './game.ts'
import { runBot } from './bot.ts'
import { newHero } from './rpg.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { LEVELS, type Choice, type CityContent, type Dialog, type Level, type Line, type Vec } from './types.ts'

const ANTIGOS = ['hasan', 'sayyid', 'salma', 'nadia', 'karim', 'tarek']
const NOVOS = [
  { id: 'zeinab', nome: 'زينب', node: 'zeinab_sabil', node2: 'zeinab_sabil_tariq', done: 'zeinab:sabil', arquivo: 'cairo-sabil.ts', cenas: SABIL, modelo: 'fig_senhora', at: { x: -3.2, z: -43.5 } as Vec, lembra: ['tarek:saydaliyya', 'hoda:kushari'] },
  { id: 'hoda', nome: 'هدى', node: 'hoda_kushari', node2: 'hoda_kushari_hisab', done: 'hoda:kushari', arquivo: 'cairo-kushari.ts', cenas: KUSHARI, modelo: 'keller', at: { x: 3.2, z: 3 } as Vec, lembra: ['zeinab:sabil'] },
] as const
/** Itens do arz que estavam em `falta` (zero cobertura) antes desta issue e agora as cenas novas ensinam e o jogador diz. */
const LACUNAS = ['arz.can.perguntar-caminho', 'arz.can.pedir-comida']
/** Hash dos 6 moradores anteriores (npcs, speakers, elenco e as 6 cenas) — qualquer edição neles quebra este teste. */
const HASH_ANTIGOS = 'b157f2b36e96423315ed9cea047281806688568a0628c56e19157146d5a6c1af'

const linhas = (d: Dialog): Line[] => Object.values(d).flatMap(n => [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])])
const reagem = (flag: string, n: Level) => Object.entries(cairo.dialog[n]).filter(([, no]) =>
  [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].some(l => ([] as string[]).concat(l.if ?? []).includes(flag))).map(([id]) => id)

function distSegmento(p: Vec, a: Vec, b: Vec) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
  return dist(p, { x: a.x + t * dx, z: a.z + t * dz })
}

/** Abre o diálogo do morador e, se o nó pedido é o segundo, chega lá pela escolha certa do primeiro. */
function noNo(n: Level, npcId: string, nodeId: string): Game {
  const g = newGame(cairo, cairoMapa, n, {}, rpg)
  const npc = cairo.npcs.find(x => x.id === npcId)!
  g.state.player = { ...npc.at }
  g.state.target = null
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
  if (g.state.node !== nodeId) {
    const certa = cairo.dialog[n][g.state.node!].choices.find(c => c.ok && !c.info && c.next === nodeId)!
    sayFree(g, certa.producoes![0])
  }
  expect(g.state.node, `${n} ${npcId} → ${nodeId}`).toBe(nodeId)
  return g
}

describe('Cairo: de 6 para 8 moradores com corpo do elenco (#561)', () => {
  it('meta npcs ≥ 8, conversa = 6 e missões = 0; os 2 novos vêm em [6] e [7], os 6 primeiros intactos', () => {
    const r = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    expect(r.npcs).toBeGreaterThanOrEqual(8)
    expect(r.conversa).toBe(6)
    expect(r.missoes).toBe(0)
    expect((r.nomes.npcs ?? []).slice(0, 8)).toEqual([...ANTIGOS, 'zeinab', 'hoda'])
    expect(cairo.npcs.slice(0, 8).map(n => n.id)).toEqual([...ANTIGOS, 'zeinab', 'hoda'])
    for (const m of NOVOS) {
      const n = cairo.npcs.find(x => x.id === m.id)!
      expect(n.node, m.id).toBe(m.node)
      expect(n.done, m.id).toBe(m.done)
      expect(n.at, m.id).toEqual(m.at)
      expect(n.modelo, m.id).toBe(m.modelo)
      expect(n.curriculo?.length, m.id).toBeGreaterThan(0)
      expect(n.capitulos, m.id).toBeUndefined()
      expect(cairo.speakers[m.id], m.id).toBeTruthy()
      expect(cairo.memoria, m.id).toContain(`${m.id}:`)
    }
  })

  it('os 6 moradores anteriores estão inalterados (hash de npcs, speakers, elenco e das 6 cenas)', () => {
    const e = elenco as Record<string, unknown>
    const obj = {
      npcs: cairo.npcs.slice(0, 6),
      speakers: ANTIGOS.map(i => cairo.speakers[i]),
      elenco: ANTIGOS.map(i => e[i]),
      cenas: [AHWA, MINEN, SHANTA, SOUK, RAQAM, SAYDALIYYA],
    }
    expect(createHash('sha256').update(JSON.stringify(obj)).digest('hex')).toBe(HASH_ANTIGOS)
    // nenhum arquivo de cena antigo menciona os novos moradores/flags
    for (const arq of ['cairo-ahwa.ts', 'cairo-minen.ts', 'cairo-shanta.ts', 'cairo-souk.ts', 'cairo-raqam.ts', 'cairo-saydaliyya.ts'])
      expect(readFileSync(new URL(`../content/${arq}`, import.meta.url), 'utf8'), arq).not.toMatch(/zeinab|hoda|زينب|هدى/)
  })

  it('só os eixos npcs e guia mudam: tirar os 2 novos devolve npcs − 2 e guia − 2 e os demais eixos idênticos', () => {
    const novos = new Set<string>(NOVOS.map(m => m.id))
    const semNovos: CityContent = { ...cairo, npcs: cairo.npcs.filter(x => !novos.has(x.id)) }
    const { nomes: n1, ...antes } = medir(cairoMapa, semNovos, Object.keys(FICHAS.cairo).length)
    const { nomes: n2, ...depois } = medir(cairoMapa, cairo, Object.keys(FICHAS.cairo).length)
    expect(antes.npcs).toBe(depois.npcs - 2)
    // #865: os 2 novos também entraram no Guia — o eixo guia acompanha npcs (mesmo idiom de cairo-moradores-5).
    expect({ ...depois, npcs: depois.npcs - 2, guia: antes.guia }).toEqual(antes)
    expect((n2.npcs ?? []).slice(0, 6)).toEqual(ANTIGOS)
    expect((n1.npcs ?? []).slice(0, 6)).toEqual(ANTIGOS)
  })

  it('sem PREENCHER; mesmos nós em A1/A2/B1, registrados na cidade; cada cena com saída certa', () => {
    for (const m of NOVOS) {
      expect(readFileSync(new URL(`../content/${m.arquivo}`, import.meta.url), 'utf8')).not.toContain('PREENCHER')
      const ids = Object.keys(m.cenas.A1).sort()
      expect(ids).toEqual([m.node, m.node2].sort())
      for (const n of LEVELS) {
        expect(Object.keys(m.cenas[n]).sort()).toEqual(ids)
        for (const id of ids) {
          expect(cairo.dialog[n][id], `${n} ${id}`).toBe(m.cenas[n][id])
          expect(m.cenas[n][id].choices.some(c => c.ok && !c.info), `${n} ${id}`).toBe(true)
        }
      }
    }
  })

  it('corpos distintos no elenco (os 8 primeiros + todos os demais), adultos (1,55–1,85 m), com .glb no acervo e zero modelo novo', () => {
    const papeis = elenco as Record<string, { modelo: string; altura: number; perfil: { ocioso: { gesto: string; dur: [number, number]; lugar?: string }[] } }>
    const modelos = cairo.npcs.map(n => n.modelo!)
    expect(new Set(modelos.slice(0, 8)).size).toBe(8)
    expect(new Set(modelos).size).toBe(cairo.npcs.length)
    expect(modelos.filter(m => m === 'fig_senhora').length).toBe(1)
    expect(modelos.filter(m => m === 'keller').length).toBe(1)
    for (const n of cairo.npcs) {
      expect(papeis[n.id], n.id).toBeDefined()
      expect(papeis[n.id].modelo, n.id).toBe(n.modelo)
      expect(papeis[n.id].altura, n.id).toBeGreaterThanOrEqual(1.55)
      expect(papeis[n.id].altura, n.id).toBeLessThanOrEqual(1.85)
      expect(readFileSync(new URL(`../../public/modelos/${n.modelo}.glb`, import.meta.url)).byteLength, n.id).toBeGreaterThan(0)
    }
    // perfil.ocioso dos novos: ≥ 3 gestos em pé (sem lugar) e dur[1] <= 10
    for (const m of NOVOS) {
      const oc = papeis[m.id].perfil.ocioso.filter(a => !a.lugar)
      expect(oc.length, m.id).toBeGreaterThanOrEqual(3)
      for (const a of oc) expect(a.dur[1], `${m.id} ${a.gesto}`).toBeLessThanOrEqual(10)
    }
  })

  it('posições caminháveis (folga 0,8 m), alcançáveis, fora da reta do robô, longe de bancos/portal/multidão e > 7 m do Dr. Tarek', () => {
    const start = cairoMapa.anchors.start
    const [hasan, sayyid] = cairo.npcs
    const tarek = cairo.npcs.find(n => n.id === 'tarek')!.at
    const returnAt = ahwaSayyidInterior.portal.returnAt
    for (const m of NOVOS) {
      const p = m.at
      expect(Math.abs(p.x), `${m.id}: calçada`).toBeGreaterThanOrEqual(3.0)
      expect(Math.abs(p.x), `${m.id}: folga da parede`).toBeLessThanOrEqual(3.4)
      expect(isBlocked(cairoMapa, p), m.id).toBe(false)
      for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) expect(isBlocked(cairoMapa, { x: p.x + dx, z: p.z + dz }), `${m.id} ${dx},${dz}`).toBe(false)
      const rota = walkingRoute(cairoMapa, start, p)
      expect(dist(rota[rota.length - 1], p), m.id).toBeLessThan(0.25)
      expect(distSegmento(p, start, hasan.at), `${m.id} start→hasan`).toBeGreaterThan(3.5)
      expect(distSegmento(p, hasan.at, sayyid.at), `${m.id} hasan→sayyid`).toBeGreaterThan(3.5)
      expect(dist(p, tarek), `${m.id} > 7 m do Dr. Tarek`).toBeGreaterThan(7)
      for (const pr of cairoMapa.props) expect(dist(p, pr), `${m.id} ${pr.kind}`).toBeGreaterThan(3)
      expect(dist(p, returnAt), `${m.id} portal`).toBeGreaterThan(2.6)
      for (const pt of multidaoCairo.pontos) expect(dist(p, pt.at), `${m.id} multidao ${pt.id}`).toBeGreaterThan(3)
      for (const o of cairo.npcs) if (o.id !== m.id) expect(dist(p, o.at), `${m.id}/${o.id}`).toBeGreaterThan(3)
    }
    expect(dist(NOVOS[0].at, NOVOS[1].at)).toBeGreaterThan(6)
  })

  it('errada plausível no índice 0 que reformula com a forma certa, e curiosidade (info) em cada nó', () => {
    for (const m of NOVOS) for (const n of LEVELS) for (const id of Object.keys(m.cenas[n])) {
      const no = m.cenas[n][id]
      expect(no.choices[0].ok, `${n} ${id}: errada no índice 0`).toBe(false)
      const certa = no.choices.find(c => c.ok && !c.info)!
      expect(certa, `${n} ${id}`).toBeDefined()
      expect(no.choices.some(c => c.ok && c.info), `${n} ${id}: curiosidade`).toBe(true)
      const formas = [...(certa.producoes ?? []), certa.de]
      for (const c of no.choices.filter(c => !c.ok)) {
        const boca = (c.reply ?? []).filter(l => l.who === m.id).map(l => l.de).join(' ')
        expect(formas.some(f => boca.includes(f)), `${n} ${id} ${c.de} → ${boca}`).toBe(true)
      }
    }
  })

  it('saída certa: ≥ 2 producoes, grava o done, `fechar` (nunca `fim`), xp + amiga + cultura e sem item', () => {
    for (const m of NOVOS) for (const n of LEVELS) {
      const escolhas = Object.values(m.cenas[n]).flatMap(no => no.choices)
      const finais = escolhas.filter(c => c.ok && !c.info && !c.next)
      expect(finais.length, `${m.id} ${n}`).toBeGreaterThan(0)
      for (const c of finais) {
        expect(c.producoes?.length, `${m.id} ${n}`).toBeGreaterThanOrEqual(2)
        expect(c.effect, `${m.id} ${n}`).toBe('fechar')
        expect(c.set, `${m.id} ${n}`).toContain(m.done)
        expect(c.reward, `${m.id} ${n}`).toEqual({ xp: 10, friend: cairo.speakers[m.id], stat: { cultura: 1 } })
        expect(c.reward?.item, `${m.id} ${n}`).toBeUndefined()
      }
      expect(escolhas.some(c => c.effect === 'fim'), `${m.id} ${n}: ninguém fecha o dia`).toBe(false)
    }
  })

  it('produção própria de verdade (#395): em cada nível, ao menos uma producoes rende producaoPropria via sayFree', () => {
    for (const m of NOVOS) for (const n of LEVELS) {
      const certa = m.cenas[n][m.node2].choices.find(c => c.ok && !c.info)!
      const livres: string[] = []
      for (const p of certa.producoes ?? []) {
        const g = noNo(n, m.id, m.node2)
        const escolha = sayFree(g, p)
        expect(escolha, `${m.id} ${n} "${p}"`).toBe(certa)
        const ev = g.state.evidence[g.state.evidence.length - 1]
        if (ev.producaoPropria) livres.push(p)
      }
      expect(livres.length, `${m.id} ${n}: nenhuma producao rende produção própria`).toBeGreaterThan(0)
      for (const p of livres) expect(certa.de.includes(p.replace(/[،.!؟]$/u, '')), `${m.id} ${n} "${p}"`).toBe(false)
    }
  })

  it('#335: a união do currículo dos nós alcançáveis bate com o do morador, e cada item tem a forma na cena', () => {
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    const porId = new Map(CURRICULOS.arz.itens.map(i => [i.id, i]))
    for (const m of NOVOS) {
      const npc = cairo.npcs.find(x => x.id === m.id)!
      const uniao = new Set<string>()
      for (const n of LEVELS) for (const id of Object.keys(m.cenas[n])) {
        const no = m.cenas[n][id]
        expect(no.curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
        for (const item of no.curriculo ?? []) {
          expect(npc.curriculo, `${m.id}: cena declara ${item} fora da lista`).toContain(item)
          uniao.add(item)
        }
        for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])]) expect(l.who, `${n} ${id}: só ${m.id} fala`).toBe(m.id)
      }
      expect([...uniao].sort(), `${m.id}: união exata`).toEqual([...(npc.curriculo ?? [])].sort())
      const so: CityContent = { ...cairo, lexicon: [], helpers: { repeat: '', slow: '' },
        dialog: Object.fromEntries(LEVELS.map(n => [n, m.cenas[n]])) as CityContent['dialog'] }
      const texto = textoComparavel(trechosDaCidade(so).map(t => t.texto).join('|'))
      for (const item of npc.curriculo ?? []) {
        const frags = fragmentosDoItem(porId.get(item)!)
        expect(frags.some(f => texto.compacto.includes(textoComparavel(f).compacto)), `${m.id}: ${item} sem forma nas cenas`).toBe(true)
      }
    }
  })

  it('norte: perguntar-caminho e pedir-comida (antes `falta`) passam a ser ditas pelo jogador (ouve e diz)', () => {
    const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
    const nosNovos = NOVOS.flatMap(m => [m.node, m.node2].map(id => `cairo/${id}`))
    for (const id of LACUNAS) {
      expect(cob.get(id)?.onde.some(o => nosNovos.includes(o)), id).toBe(true)
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
    }
    // e os demais itens declarados pelos novos também são ditos pelo jogador
    for (const id of ['arz.can.perguntar-onde-fica', 'arz.gram.fen', 'arz.gram.imperativo', 'arz.can.falar-de-gostos', 'arz.gram.negacao-ma-sh'])
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
  })

  it('consequências nos 3 níveis: a Zeinab lembra tarek:saydaliyya (sai da lista de órfãs) e o ciclo mútuo zeinab↔hoda', () => {
    for (const n of LEVELS) {
      expect(reagem('tarek:saydaliyya', n)).toContain('zeinab_sabil')
      expect(reagem('zeinab:sabil', n)).toContain('hoda_kushari')
      expect(reagem('hoda:kushari', n)).toContain('zeinab_sabil')
      // a lembrança do Dr. Tarek usa só fatos garantidos pela cena dele (farmácia/remédio), sem presumir hasan:minen
      const l = cairo.dialog[n].zeinab_sabil.lines.find(x => ([] as string[]).concat(x.if ?? []).includes('tarek:saydaliyya'))!
      expect(l, n).toBeDefined()
      expect(l.de, n).toMatch(/طارق|دوا|صيدلي/)
      expect(l.de, n).not.toMatch(/برازيلي/)
      // os ciclos antigos seguem intactos (asserts exatos de cairo-moradores-5.test.ts)
      expect(reagem('nadia:souk', n)).toEqual(['salma_shanta'])
      expect(reagem('karim:raqam', n)).toEqual(['nadia_souk'])
      expect(reagem('salma:shanta', n)).toEqual(['karim_raqam'])
      expect(reagem('sayyid:ahwa', n)).toEqual(['salma_shanta_kitab'])
      expect(reagem('hasan:minen', n)).toEqual(['sayyid_ahwa_shai', 'tarek_saydaliyya'])
    }
    for (const m of NOVOS) expect(cairo.dialog.A1[m.node2].choices.some(c => c.set?.includes(m.done)), m.id).toBe(true)
  })

  it('A1 traz a romanização cairotina exata entre «»; A2/B1 não (nem o alfabeto da romanização); ج = g e ق = ʾ', () => {
    const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
    const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
    const pares = (d: Dialog) => [
      ...linhas(d).map(l => [l.de, l.pt] as const),
      ...Object.values(d).flatMap(n => n.choices.map(c => [c.de, c.pt] as const)),
    ]
    let conferidas = 0
    const usados = new Set<string>()
    const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length
    for (const m of NOVOS) {
      for (const [de, pt] of pares(m.cenas.A1)) {
        const g = /^«([^»]+)»/.exec(pt)
        expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
        const gl = g![1].toLowerCase()
        expect(pt, de).not.toMatch(/jamīl|qahwa/i)
        for (const [ar, rom] of Object.entries(DICIONARIO)) if (de.includes(ar)) { expect(gl, `${de}: «${ar}» → ${rom}`).toContain(rom); usados.add(ar); conferidas++ }
        if (/ج/u.test(de)) expect(gl, `${de}: ج = g`).not.toMatch(/j/)
        if (/ق/u.test(de)) expect(gl, `${de}: ق = ʾ`).not.toMatch(/q/)
        expect(frases(g![1]), `${de} ↔ ${g![1]}`).toBe(frases(de))
      }
      for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(m.cenas[n])) {
        expect(pt, `${n} ${de}`).not.toContain('«')
        expect(semNomes(pt), `${n} ${de}: diacrítico vazou`).not.toMatch(ROM)
      }
    }
    expect([...Object.keys(DICIONARIO)].filter(k => !usados.has(k)), 'entrada do dicionário sem uso no A1').toEqual([])
    expect(conferidas).toBeGreaterThanOrEqual(120)
  })

  it('progressão A1 → A2 → B1: toda fala de cena e de resposta muda de nível (só a linha-modelo قول:/اسأل: fica igual)', () => {
    const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u
    for (const m of NOVOS) for (const id of Object.keys(m.cenas.A1)) {
      const falas = (n: Level) => {
        const no = m.cenas[n][id]
        return [...no.lines.map(l => l.de), ...no.choices.flatMap(c => (c.reply ?? []).map(l => l.de))]
      }
      const [a1, a2, b1] = LEVELS.map(falas)
      expect(a2.length, id).toBe(a1.length)
      expect(b1.length, id).toBe(a1.length)
      a1.forEach((t, i) => {
        if (MODELO.test(t) && MODELO.test(a2[i]) && MODELO.test(b1[i])) return
        expect(a2[i], `${id} #${i}: A2 copia o A1`).not.toBe(t)
        expect(b1[i], `${id} #${i}: B1 copia o A2`).not.toBe(a2[i])
      })
      expect(m.cenas.A2[id].choices.map(c => c.de)).toEqual(m.cenas.A1[id].choices.map(c => c.de))
      expect(m.cenas.B1[id].choices.map(c => c.de)).toEqual(m.cenas.A1[id].choices.map(c => c.de))
    }
  })

  it('sonda sayFree: variações naturais da certa avançam nos 3 níveis; erros plausíveis seguem no erro', () => {
    const HARAKAT = (t: string) => t.replace(/([ب-ي])(?=[ء-ي])/gu, '$1َ')
    const VARIANTES: Record<string, (t: string, nome: string) => string> = {
      igual: t => t,
      'com harakat': t => HARAKAT(t),
      'sem hamza': t => t.replace(/[أإآ]/gu, 'ا'),
      'ة→ه e ي→ى no fim': t => t.replace(/ة/gu, 'ه').replace(/ي(?=$|[\s،.!؟])/gu, 'ى'),
      espaçamento: t => `  ${t.replace(/ /g, '   ')}  `,
      pontuação: t => `${t.replace(/[،.!؟]/gu, '')}؟!`,
      'com يا + nome': (t, nome) => `${t.replace(/[.!؟]$/u, '')} يا ${nome}`,
      'com لو سمحت antes': t => `لو سمحت ${t}`,
      'com لو سمحت depois': t => `${t.replace(/[.!؟]$/u, '')}، لو سمحت`,
    }
    let casos = 0
    for (const n of LEVELS) for (const s of SONDAS) {
      const choices = cairo.dialog[n][s.no].choices
      const certa = choices.find(c => c.ok && !c.info)!
      const errada = choices.find(c => !c.ok)!
      const info = choices.find(c => c.ok && c.info)!
      const conferir = (base: string, esperada: Choice, tipo: string) => {
        for (const [nomeVar, f] of Object.entries(VARIANTES)) {
          const texto = f(base, s.nome)
          const g = noNo(n, s.npc, s.no)
          const r = sayFree(g, texto)
          expect(r, `${n} ${s.no} [${tipo}/${nomeVar}] "${texto}" → ${r?.de ?? 'não reconhecida'}`).toBe(esperada)
          if (tipo === 'certa') {
            expect(g.state.nodeMistakes, `${n} ${s.no} "${texto}"`).toBe(0)
            const erro = new Set((errada.reply ?? []).map(l => l.de))
            expect(g.state.shown.some(l => erro.has(l.de)), `${n} ${s.no} "${texto}": disparou o reply da errada`).toBe(false)
            if (certa.next) expect(g.state.node).toBe(certa.next)
          }
          casos++
        }
      }
      for (const t of s.certas) conferir(t, certa, 'certa')
      for (const t of s.erradas) conferir(t, errada, 'errada')
      for (const t of s.info) conferir(t, info, 'info')
    }
    expect(casos).toBeGreaterThanOrEqual(3 * 4 * 9 * 9)
  })

  it('runBot inalterado: o robô (?cidade=cairo&bot=1) segue start → hasan → sayyid e fecha o dia nos 3 níveis', () => {
    for (const level of LEVELS) for (const textoLivre of [false, true]) {
      const hero = newHero('cairo'); hero.level = 2
      const s = runBot(newGame(cairo, cairoMapa, level, { hero }, rpg), step, { textoLivre, erros: 1 })
      expect(s.phase, `${level} textoLivre=${textoLivre}`).toBe('fim')
      expect(s.hero.items.shai).toBe(1)
      expect(s.flags).toEqual(expect.arrayContaining(['hasan:minen', 'sayyid:ahwa']))
      expect(s.flags).not.toContain('zeinab:sabil')
      expect(s.flags).not.toContain('hoda:kushari')
    }
  })
})

/** Texto em árabe → romanização cairotina que a glosa «» do A1 tem de trazer (ج = g, ق = ʾ, ع = ʿ, ح = ḥ, ش = š, خ = x, ص = ṣ, ط = ṭ, ض = ḍ). */
const DICIONARIO: Record<string, string> = {
  // cumprimento, nomes e carinho
  'أهلا': 'ahlan', 'يا': 'ya', 'حبيبي': 'ḥabībi', 'أنا': 'ana', 'زينب': 'zēnab', 'هدى': 'hoda', 'عم سيد': 'ʿamm sayyid',
  // onde fica e o caminho (Módulos 5.1 / 6.1)
  'بعرف': 'baʿraf', 'الشارع': 'iš-šāriʿ', 'كله': 'kullu', 'عايز': 'ʿāyiz', 'تعرف': 'tiʿraf', 'فين': 'fēn', 'حاجة': 'ḥāga',
  'بكام': 'bikām', 'السبيل': 'is-sabīl', 'ببلاش': 'bablāš', 'فلوس': 'fulūs', 'اسأل': 'isʾal', 'اسألني': 'isʾalni',
  'قدامك': 'ʾuddāmak', 'قدام': 'ʾuddām', 'على': 'ʿala', 'يمينك': 'yimīnak', 'يمين': 'yimīn', 'جنب': 'gamb', 'القوس': 'il-ʾōs',
  'الصيدلية': 'iṣ-ṣaydaliyya', 'ورا': 'wara', 'بتاعة': 'bitāʿit', 'الدكتور': 'id-doktōr', 'طارق': 'ṭāriʾ', 'دوا': 'dawa', 'للبرد': 'lil-bard',
  'تروح': 'tirūḥ', 'طريق': 'ṭarīʾ', 'المحطة': 'il-maḥaṭṭa', 'بعيدة': 'baʿīda', 'شوية': 'šuwayya', 'بس': 'bass', 'سهلة': 'sahla',
  'إنت': 'inta', 'المكان': 'il-makān', 'أروح': 'arūḥ', 'إزاي': 'izzāy', 'امشي': 'imši', 'طول': 'ṭūl', 'وماتلفش': 'w-ma-tliffiš', 'قبل': 'ʾabl', 'بفلوس': 'bi-fulūs',
  'ولا': 'wala', 'شمال': 'šimāl', 'آخر': 'āxir', 'مع السلامة': 'maʿa s-salāma', 'السلامة': 's-salāma',
  // consequências
  'سمعت': 'simiʿt', 'إنك': 'innak', 'زرت': 'zurt', 'عنده': 'ʿandu', 'كلت': 'kalt', 'كشري': 'kušari', 'الكشري': 'il-kušari',
  'عند': 'ʿand', 'بتاعها': 'bitāʿha', 'جميل': 'gamīl', 'قالت': 'ʾālit', 'قالت لك': 'ʾālit lak', 'هي': 'hiyya', 'عارفة': 'ʿārfa',
  // pedir comida e gostos (Módulos 10.2 / 9.2 / 7.2)
  'بتاعي': 'bitāʿi', 'بتاع': 'bitāʿ', 'جاهز': 'gāhiz', 'إيه': 'ʾē', 'شاي': 'šāy', 'الشاي': 'iš-šāy', 'عندي': 'ʿandi',
  'قول': 'ʾūl', 'طبق': 'ṭabaʾ', 'لو سمحت': 'law samaḥt', 'اتفضل': 'itfaḍḍal', 'سخن': 'suxun', 'بالعافية': 'bil-ʿāfya', 'ده': 'da',
  'رز': 'ruzz', 'وعدس': 'w-ʿadas', 'ومكرونة': 'w-makrūna', 'وبصل': 'w-baṣal', 'مصري': 'maṣri',
  'بحب': 'baḥibb', 'مابحبش': 'mabaḥibbiš', 'بتحب': 'bitḥibb', 'وإنت': 'w-inta', 'الحساب': 'il-ḥisāb', 'عشرين': 'ʿišrīn',
  'جنيه': 'ginēh', 'شكرا': 'šukran', 'تعالى': 'taʿāla', 'تاني': 'tāni', 'مستنيك': 'mistannīk', 'حار': 'ḥārr', 'أوي': 'ʾawi',
}

type Sonda = { npc: string; nome: string; no: string; certas: string[]; erradas: string[]; info: string[] }
const SONDAS: Sonda[] = [
  { npc: 'zeinab', nome: 'زينب', no: 'zeinab_sabil',
    certas: ['السبيل فين؟', 'السبيل فين', 'فين السبيل', 'لو سمحت، السبيل فين', 'السبيل فين يا ست زينب'],
    erradas: ['بكام السبيل؟', 'بكام السبيل', 'بكام السبيل يا ست زينب'],
    info: ['الصيدلية فين؟', 'الصيدلية فين', 'فين الصيدلية'] },
  { npc: 'zeinab', nome: 'زينب', no: 'zeinab_sabil_tariq',
    certas: ['أروح المحطة إزاي؟', 'أروح المحطة إزاي', 'إزاي أروح المحطة', 'لو سمحت، أروح المحطة إزاي', 'أروح المحطة إزاي يا ست زينب'],
    erradas: ['المحطة فين؟', 'المحطة فين', 'المحطة فين يا ست زينب'],
    info: ['المحطة بعيدة؟', 'المحطة بعيدة', 'هي المحطة بعيدة'] },
  { npc: 'hoda', nome: 'هدى', no: 'hoda_kushari',
    certas: ['عايز طبق كشري، لو سمحت.', 'عايز طبق كشري', 'عايزة طبق كشري', 'طبق كشري لو سمحت', 'عايز طبق كشري يا هدى'],
    erradas: ['عايز شاي، لو سمحت.', 'عايز شاي', 'عايز شاي يا هدى'],
    info: ['الكشري ده إيه؟', 'الكشري ده إيه', 'إيه الكشري ده'] },
  { npc: 'hoda', nome: 'هدى', no: 'hoda_kushari_hisab',
    certas: ['بحب الكشري. الحساب لو سمحت.', 'بحب الكشري', 'الحساب لو سمحت', 'أنا بحب الكشري. الحساب لو سمحت', 'بحب الكشري يا هدى. الحساب لو سمحت'],
    erradas: ['بحب شاي.', 'بحب شاي', 'بحب شاي يا هدى'],
    info: ['الكشري ده حار؟', 'الكشري ده حار', 'الكشري حار'] },
]

// ── #572 (parte t2 da #559): revisão adversarial da entrega da t1. Cada teste abaixo falhava antes da correção. ──
describe('Cairo: revisão adversarial dos 2 novos moradores (#572)', () => {
  const tipo = (c: Choice | null) => (!c ? 'nada' : !c.ok ? 'errada' : c.info ? 'info' : 'certa')

  it('gênero: a Hoda e a Zeinab são mulheres, a glosa PT agradece no feminino (Obrigada), nunca "Obrigado"', () => {
    for (const m of NOVOS) for (const n of LEVELS) for (const l of linhas(m.cenas[n])) {
      expect(l.pt, `${n} ${m.id}: ${l.de}`).not.toMatch(/\bObrigado\b/)
    }
    for (const n of LEVELS) {
      const fim = KUSHARI[n].hoda_kushari_hisab.choices.find(c => c.ok && !c.info)!.reply![0]
      expect(fim.de, n).toContain('شكرا')
      expect(fim.pt, n).toMatch(/\bObrigada\b/)
    }
  })

  it('romanização cairotina: ماتلفش = ma-tliffiš (negação curta, vogal epentética), sem «mā-tliff-š»', () => {
    const l = linhas(SABIL.A1).find(x => x.de.includes('ماتلفش'))!
    expect(l.pt).toContain('w-ma-tliffiš')
    expect(l.pt).not.toMatch(/mā-tliff|tliff-š/)
    // e a errada do sabil diz «مش بفلوس» (não é pago), não o truncado «مش فلوس» (não é dinheiro)
    for (const n of LEVELS) for (const x of linhas(SABIL[n])) expect(x.de, n).not.toMatch(/مش فلوس/)
  })

  it('geografia: a farmácia do Dr. Tarek fica ao sul do sabil, na mesma calçada; a Zeinab diz «ورا، قبل السبيل», não «ورا السبيل»', () => {
    const tarek = cairo.npcs.find(n => n.id === 'tarek')!.at
    const sabil = cairoMapa.boxes.find(b => b.name?.includes('Katkhuda'))!
    expect(tarek.z, 'Dr. Tarek ao sul (z maior) do sabil').toBeGreaterThan(sabil.z + sabil.d / 2)
    expect(Math.sign(tarek.x), 'mesma calçada (leste) do sabil').toBe(Math.sign(sabil.x))
    for (const n of LEVELS) {
      const info = SABIL[n].zeinab_sabil.choices.find(c => c.ok && c.info)!
      const fala = info.reply!.map(l => l.de).join(' ')
      expect(fala, n).not.toMatch(/ورا السبيل/)
      expect(fala, n).toMatch(/ورا، قبل السبيل/)
    }
  })

  it('sayFree adversarial nos 3 níveis: respostas naturais caem na certa; erradas/info não sequestram a certa', () => {
    const CASOS: { npc: string; no: string; frases: [string, 'certa' | 'errada' | 'info'][] }[] = [
      { npc: 'zeinab', no: 'zeinab_sabil', frases: [
        ['السبيل فين يا حاجة', 'certa'], ['هو السبيل فين', 'certa'], ['يا ست زينب فين السبيل', 'certa'], ['فين السبيل يا ستي', 'certa'],
        ['السبيل بكام', 'errada'], ['بكم السبيل', 'errada'], ['السبيل ده بكام', 'errada'],
        ['الصيدليه فين', 'info'], ['فين الصيدلية يا ست زينب', 'info'],
        // a forma que o Dr. Tarek ensina (فيه صيدلية هنا؟) caía em "não entendi"
        ['فيه صيدلية هنا؟', 'info'], ['فيه صيدليه هنا', 'info'],
      ] },
      { npc: 'zeinab', no: 'zeinab_sabil_tariq', frases: [
        ['ازاي اروح المحطه', 'certa'], ['إزاي أروح للمحطة', 'certa'], ['عايزة أروح المحطة', 'certa'], ['الطريق للمحطة إزاي', 'certa'],
        ['فين المحطة', 'errada'], ['هي المحطة فين', 'errada'], ['المحطه فين لو سمحت', 'errada'],
        // "é perto?" é a mesma curiosidade que "é longe?" — caía na errada
        ['المحطة قريبة؟', 'info'], ['المحطه قريبه', 'info'], ['المحطة بعيدة ولا قريبة', 'info'],
      ] },
      { npc: 'hoda', no: 'hoda_kushari', frases: [
        ['عايز كشري', 'certa'], ['عاوز طبق كشري', 'certa'], ['عايزة كشري', 'certa'],
        // pedir só o prato (كشري، لو سمحت / واحد كشري) era "não entendi"
        ['كشري، لو سمحت', 'certa'], ['كشري', 'certa'], ['واحد كشري لو سمحت', 'certa'], ['عايز كشري لو سمحت يا هدى', 'certa'],
        ['عاوز شاي', 'errada'], ['شاي لو سمحت', 'errada'], ['عايزة شاي', 'errada'], ['عايز قهوة', 'errada'],
        ['إيه هو الكشري', 'info'], ['يعني إيه كشري؟', 'info'],
      ] },
      { npc: 'hoda', no: 'hoda_kushari_hisab', frases: [
        // «بتحب الكشري؟» → «أيوه، بحبه» caía na errada do chá ("o chá é com o ʿAmm Sayyid!")
        ['أيوه، بحبه', 'certa'], ['بحبه', 'certa'], ['آه بحبه أوي', 'certa'], ['أيوه بحب', 'certa'], ['آه، بحب الكشري', 'certa'],
        ['الكشري حلو', 'certa'], ['الحساب كام؟', 'certa'], ['كام الحساب', 'certa'], ['بحب الكشري يا هدى', 'certa'],
        // a errada com a conta no fim sequestrava a certa (2 de 3 palavras); «أنا بحب الشاي» não casava com nada
        ['بحب الشاي', 'errada'], ['أنا بحب الشاي', 'errada'], ['بحب الشاي. الحساب لو سمحت', 'errada'], ['بحب شاي، الحساب لو سمحت', 'errada'],
        ['الكشري ده حار أوي؟', 'info'], ['الكشري حار', 'info'],
      ] },
    ]
    let casos = 0
    for (const n of LEVELS) for (const c of CASOS) for (const [frase, esperado] of c.frases) {
      const g = noNo(n, c.npc, c.no)
      const r = sayFree(g, frase)
      expect(tipo(r), `${n} ${c.no} "${frase}"`).toBe(esperado)
      if (esperado === 'certa') expect(g.state.nodeMistakes, `${n} ${c.no} "${frase}"`).toBe(0)
      casos++
    }
    expect(casos).toBeGreaterThanOrEqual(3 * 49)
  })

  it('produção própria real em cada cena (os 4 nós, 3 níveis): uma producoes não exibida rende producaoPropria', () => {
    for (const m of NOVOS) for (const id of [m.node, m.node2]) for (const n of LEVELS) {
      const certa = m.cenas[n][id].choices.find(c => c.ok && !c.info)!
      const propria = (certa.producoes ?? []).some(p => {
        const g = noNo(n, m.id, id)
        return sayFree(g, p) === certa && g.state.evidence.at(-1)!.producaoPropria === true
      })
      expect(propria, `${n} ${id}`).toBe(true)
    }
  })

  it('caminhabilidade ida e volta entre vizinhos (walkingRoute) sem atravessar parede', () => {
    const at = (id: string) => cairo.npcs.find(n => n.id === id)!.at
    const pares: [string, string][] = [['zeinab', 'tarek'], ['zeinab', 'hoda'], ['hoda', 'sayyid'], ['hoda', 'hasan'], ['zeinab', 'karim'], ['hoda', 'salma']]
    for (const [a, b] of pares) for (const [de, para] of [[a, b], [b, a]]) {
      const rota = walkingRoute(cairoMapa, at(de), at(para))
      expect(dist(rota[rota.length - 1], at(para)), `${de} → ${para}`).toBeLessThan(0.25)
      for (const p of rota) expect(isBlocked(cairoMapa, p), `${de} → ${para} passa em ${p.x},${p.z}`).toBe(false)
    }
  })
})
