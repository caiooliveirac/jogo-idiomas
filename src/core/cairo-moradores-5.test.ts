// Issue #483: Cairo · Shari' al-Muizz de 2 para 5 moradores com corpo do elenco (Salma, Nadia, Karim), sem mexer
// nos dois anteriores (hasan, sayyid). Aceites: 2 antigos intactos nas posições 0..1, novas em 2..4; paridade
// A1/A2/B1 e norte do currículo (lacunas reais do arz, Módulos 2–4); errada plausível no índice 0 que reformula com
// a forma certa; curiosidade (info); saída `fechar` (nunca `fim`) com xp + amigo + cultura e sem item; produção
// própria real (sayFree) nos 3 níveis; posição caminhável ao norte da ahwa, fora da reta do runBot e longe de
// bancos, portal, multidão e dos outros; 5 corpos distintos e adultos no elenco; ciclo de memória entre as três e
// reação à flag órfã `sayyid:ahwa`; romanização cairotina exata no A1 e ausência no A2/B1; metas npcs = 5.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { elenco } from '../content/elenco.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import { ahwaSayyidInterior } from '../content/cairo-interiores.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { SHANTA } from '../content/cairo-shanta.ts'
import { SOUK } from '../content/cairo-souk.ts'
import { RAQAM } from '../content/cairo-raqam.ts'
import { rpg } from '../content/rpg.ts'
import { cobertura, conferirNorte, trechosDaCidade } from './curriculo.ts'
import { newGame, sayFree, step, type Game } from './game.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { LEVELS, type Dialog, type Level, type Line, type Vec } from './types.ts'

const ANTIGOS = ['hasan', 'sayyid']
const NOVOS = [
  { id: 'salma', node: 'salma_shanta', done: 'salma:shanta', arquivo: 'cairo-shanta.ts', cenas: SHANTA, modelo: 'base_young', lembra: 'nadia:souk' },
  { id: 'nadia', node: 'nadia_souk', done: 'nadia:souk', arquivo: 'cairo-souk.ts', cenas: SOUK, modelo: 'player_f', lembra: 'karim:raqam' },
  { id: 'karim', node: 'karim_raqam', done: 'karim:raqam', arquivo: 'cairo-raqam.ts', cenas: RAQAM, modelo: 'player_m', lembra: 'salma:shanta' },
] as const
/** Itens do arz que estavam em `falta` (zero cobertura) antes desta issue e agora as cenas novas ensinam. */
const LACUNAS = ['arz.can.nomear-objetos', 'arz.can.falar-de-pertences', 'arz.gram.bitaa', 'arz.can.dar-numeros',
  'arz.can.marcar-horario', 'arz.gram.kam', 'arz.can.perguntar-preco']

const linhas = (d: Dialog): Line[] => Object.values(d).flatMap(n => [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])])
const reagem = (flag: string, n: Level) => Object.entries(cairo.dialog[n]).filter(([, no]) =>
  [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])].some(l => ([] as string[]).concat(l.if ?? []).includes(flag))).map(([id]) => id)

function distSegmento(p: Vec, a: Vec, b: Vec) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
  return dist(p, { x: a.x + t * dx, z: a.z + t * dz })
}

describe("Cairo: de 2 para 5 moradores com corpo do elenco (#483)", () => {
  it('os 2 antigos seguem nas posições 0..1 e as 3 novas vêm em 2..4, cada uma com nó, falante, memória e currículo', () => {
    expect(cairo.npcs.map(n => n.id)).toEqual([...ANTIGOS, ...NOVOS.map(m => m.id)])
    expect(cairo.npcs.slice(0, 2).map(n => n.node)).toEqual(['hasan_minen', 'sayyid_ahwa'])
    expect(cairo.npcs[0].at).toEqual({ x: 2, z: 13 })
    expect(cairo.npcs[1].at).toEqual({ x: -3.4, z: 7.4 })
    for (const m of NOVOS) {
      const n = cairo.npcs.find(x => x.id === m.id)!
      expect(n.node).toBe(m.node)
      expect(n.done).toBe(m.done)
      expect(n.curriculo?.length, m.id).toBeGreaterThan(0)
      expect(cairo.speakers[m.id], m.id).toBeTruthy()
      expect(cairo.memoria).toContain(`${m.id}:`)
    }
  })

  it('sem PREENCHER, mesmos nós em A1/A2/B1; cada cena declara só o que o morador ensina (#335) e o conjunto bate', () => {
    for (const m of NOVOS) {
      expect(readFileSync(new URL(`../content/${m.arquivo}`, import.meta.url), 'utf8')).not.toContain('PREENCHER')
      const ids = Object.keys(m.cenas.A1).sort()
      expect(ids).toContain(m.node)
      const npc = cairo.npcs.find(x => x.id === m.id)!
      const uniao = new Set<string>()
      for (const n of LEVELS) {
        expect(Object.keys(m.cenas[n]).sort()).toEqual(ids)
        for (const id of ids) {
          const no = m.cenas[n][id]
          expect(cairo.dialog[n][id], `${n} ${id}`).toBe(no)
          expect(no.curriculo?.length, `${n} ${id}`).toBeGreaterThan(0)
          for (const item of no.curriculo ?? []) {
            expect(npc.curriculo, `${m.id}: cena declara ${item} fora da lista do morador`).toContain(item)
            uniao.add(item)
          }
        }
      }
      expect([...uniao].sort(), `${m.id}: morador lista item que nenhuma cena ensina`).toEqual([...(npc.curriculo ?? [])].sort())
    }
  })

  it('errada plausível no índice 0 que reformula com a forma certa, e curiosidade (info) em toda cena', () => {
    for (const m of NOVOS) for (const n of LEVELS) for (const id of Object.keys(m.cenas[n])) {
      const no = m.cenas[n][id]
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
  })

  it('norte: as cenas usam as formas declaradas, e 7 lacunas do arz (antes `falta`) passam a ser ditas pelo jogador', () => {
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    const cob = new Map(cobertura(CURRICULOS.arz, trechosDaCidade(cairo)).map(c => [c.item, c]))
    const nosNovos = NOVOS.flatMap(m => Object.keys(m.cenas.A1).map(id => `cairo/${id}`))
    for (const id of LACUNAS) {
      expect(cob.get(id)?.onde.some(o => nosNovos.includes(o)), id).toBe(true)
      expect(cob.get(id)?.jogadorDiz, id).toBe(true)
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
        expect(c.reward).toEqual({ xp: 10, friend: cairo.speakers[m.id], stat: { cultura: 1 } })
        expect(c.reward?.item).toBeUndefined()
      }
      expect(escolhas.some(c => c.effect === 'fim'), `${m.id} ${n}: ninguém fecha o dia`).toBe(false)
    }
  })

  it('produção própria de verdade (#395): em cada nível, ao menos uma producoes rende producaoPropria via sayFree', () => {
    const abrir = (g: Game, npcId: string) => {
      const npc = cairo.npcs.find(n => n.id === npcId)!
      g.state.player = { ...npc.at }
      g.state.target = null
      for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
    }
    for (const m of NOVOS) for (const n of LEVELS) {
      const certa = m.cenas[n][m.node].choices.find(c => c.ok && !c.info)!
      const livres: string[] = []
      for (const p of certa.producoes ?? []) {
        const g = newGame(cairo, cairoMapa, n, {}, rpg)
        abrir(g, m.id)
        expect(g.state.node, `${m.id} ${n}`).toBe(m.node)
        const escolha = sayFree(g, p)
        expect(escolha, `${m.id} ${n} "${p}"`).toBe(certa)
        const ev = g.state.evidence[g.state.evidence.length - 1]
        if (ev.producaoPropria) livres.push(p)
      }
      expect(livres.length, `${m.id} ${n}: nenhuma producao rende produção própria`).toBeGreaterThan(0)
      for (const p of livres) expect(certa.de.includes(p.replace(/[،.!؟]$/u, '')), `${m.id} ${n} "${p}"`).toBe(false)
    }
  })

  it('posições caminháveis ao norte da ahwa (folga 0,8 m), fora da reta do runBot, longe de bancos, portal, multidão e dos outros', () => {
    const start = cairoMapa.anchors.start
    const [hasan, sayyid] = cairo.npcs
    const returnAt = ahwaSayyidInterior.portal.returnAt
    for (const m of NOVOS) {
      const p = cairo.npcs.find(x => x.id === m.id)!.at
      expect(p.z, `${m.id}: ao norte da ahwa`).toBeLessThan(-4)
      expect(Math.abs(p.x), `${m.id}: fora do eixo central`).toBeGreaterThanOrEqual(3.0)
      expect(Math.abs(p.x), `${m.id}: folga da parede`).toBeLessThanOrEqual(3.4)
      expect(isBlocked(cairoMapa, p), m.id).toBe(false)
      for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) expect(isBlocked(cairoMapa, { x: p.x + dx, z: p.z + dz }), `${m.id} ${dx},${dz}`).toBe(false)
      const rota = walkingRoute(cairoMapa, start, p)
      expect(dist(rota[rota.length - 1], p), m.id).toBeLessThan(0.25)
      expect(distSegmento(p, start, hasan.at), m.id).toBeGreaterThan(3.5)
      expect(distSegmento(p, hasan.at, sayyid.at), m.id).toBeGreaterThan(3.5)
      for (const pr of cairoMapa.props) expect(dist(p, pr), `${m.id} ${pr.kind}`).toBeGreaterThan(3)
      expect(dist(p, returnAt), `${m.id} portal`).toBeGreaterThan(2.6)
      for (const pt of multidaoCairo.pontos) expect(dist(p, pt.at), `${m.id} multidao ${pt.id}`).toBeGreaterThan(3)
      for (const o of cairo.npcs) if (o.id !== m.id) expect(dist(p, o.at), `${m.id}/${o.id}`).toBeGreaterThan(3)
    }
  })

  it('5 corpos distintos, todos no elenco sob a mesma chave, adultos (1,55–1,85 m) e com .glb no acervo', () => {
    const papeis = elenco as Record<string, { modelo: string; altura: number }>
    expect(new Set(cairo.npcs.map(n => n.modelo!)).size).toBe(5)
    for (const m of NOVOS) expect(cairo.npcs.find(x => x.id === m.id)!.modelo).toBe(m.modelo)
    for (const n of cairo.npcs) {
      expect(papeis[n.id], n.id).toBeDefined()
      expect(papeis[n.id].modelo, n.id).toBe(n.modelo)
      expect(papeis[n.id].altura, n.id).toBeGreaterThanOrEqual(1.55)
      expect(papeis[n.id].altura, n.id).toBeLessThanOrEqual(1.85)
      expect(readFileSync(new URL(`../../public/modelos/${n.modelo}.glb`, import.meta.url)).byteLength, n.id).toBeGreaterThan(0)
    }
  })

  it('consequências nos 3 níveis: ciclo entre as três novas, e a Salma lembra a flag órfã sayyid:ahwa', () => {
    for (const n of LEVELS) {
      expect(reagem('nadia:souk', n)).toEqual(['salma_shanta'])
      expect(reagem('karim:raqam', n)).toEqual(['nadia_souk'])
      expect(reagem('salma:shanta', n)).toEqual(['karim_raqam'])
      expect(reagem('sayyid:ahwa', n)).toEqual(['salma_shanta_kitab'])
      // o ciclo anterior segue o mesmo
      expect(reagem('hasan:minen', n)).toEqual(['sayyid_ahwa_shai'])
    }
  })

  it('A1 traz a romanização cairotina exata entre «» na glosa; A2 e B1 não (nem o alfabeto da romanização)', () => {
    const ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
    const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
    const pares = (d: Dialog) => [
      ...linhas(d).map(l => [l.de, l.pt] as const),
      ...Object.values(d).flatMap(n => n.choices.map(c => [c.de, c.pt] as const)),
    ]
    // ج = g e ق = ʾ: nada de jamīl/qahwa; a romanização cairotina aparece na glosa do A1.
    const rom: Record<string, string> = {
      'بتاع': 'bitāʿ', 'إيه ده': 'ʾē da', 'ده كتاب': 'da kitāb', 'عايز': 'ʿāyiz', 'كيلو': 'kīlu',
      'بكام': 'bikām', 'جنيه': 'ginēh', 'غالي': 'ġāli', 'رقم': 'raʾam', 'كام': 'kām',
      'واحد اتنين تلاتة': 'wāḥid itnēn talāta', 'الساعة': 'issāʿa', 'تلاتة ونص': 'talāta w nuṣṣ',
      'جميل': 'gamīl', 'شكرا': 'šukran', 'حبيبي': 'ḥabībi', 'لو سمحت': 'law samaḥt', 'قهوة': 'ʾahwa',
    }
    let conferidas = 0
    for (const m of NOVOS) {
      for (const [de, pt] of pares(m.cenas.A1)) {
        const g = /^«([^»]+)»/.exec(pt)
        expect(g, `${de} → ${pt}`).not.toBeNull()
        expect(pt, de).not.toMatch(/jamīl|qahwa/i)
        for (const [ar, r] of Object.entries(rom)) if (de.includes(ar)) { expect(g![1].toLowerCase(), de).toContain(r); conferidas++ }
      }
      for (const n of ['A2', 'B1'] as const) for (const [de, pt] of pares(m.cenas[n])) {
        expect(pt, de).not.toContain('«')
        expect(semNomes(pt), `${n} ${de}`).not.toMatch(ROM)
      }
    }
    expect(conferidas).toBeGreaterThanOrEqual(60)
  })

  it("metas: Cairo passa a ter exatamente 5 moradores com corpo do elenco", () => {
    const r = medir(cairoMapa, cairo)
    expect(r.npcs).toBe(5)
    expect(r.nomes.npcs).toEqual([...ANTIGOS, ...NOVOS.map(m => m.id)])
  })
})
