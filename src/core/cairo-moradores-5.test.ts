// Issue #483: Cairo · Shari' al-Muizz de 2 para 5 moradores com corpo do elenco (Salma, Nadia, Karim), sem mexer
// nos dois anteriores (hasan, sayyid). Aceites: 2 antigos intactos nas posições 0..1, novas em 2..4; paridade
// A1/A2/B1 e norte do currículo (lacunas reais do arz, Módulos 2–4); errada plausível no índice 0 que reformula com
// a forma certa; curiosidade (info); saída `fechar` (nunca `fim`) com xp + amigo + cultura e sem item; produção
// própria real (sayFree) nos 3 níveis; posição caminhável ao norte da ahwa, fora da reta do runBot e longe de
// bancos, portal, multidão e dos outros; 5 corpos distintos e adultos no elenco; ciclo de memória entre as três e
// reação à flag órfã `sayyid:ahwa`; romanização cairotina exata no A1 e ausência no A2/B1; metas npcs = 5.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { AHWA } from '../content/cairo-ahwa.ts'
import { MINEN } from '../content/cairo-minen.ts'
import { elenco } from '../content/elenco.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import { ahwaSayyidInterior } from '../content/cairo-interiores.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { cairo } from '../content/cairo.ts'
import { SHANTA } from '../content/cairo-shanta.ts'
import { SOUK } from '../content/cairo-souk.ts'
import { RAQAM } from '../content/cairo-raqam.ts'
import { rpg } from '../content/rpg.ts'
import { cobertura, conferirNorte, fragmentosDoItem, textoComparavel, trechosDaCidade } from './curriculo.ts'
import { matchChoice, newGame, sayFree, step, type Game } from './game.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { medir } from './metas.ts'
import { LEVELS, type CityContent, type Choice, type Dialog, type Level, type Line, type Vec } from './types.ts'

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
    // #544: o 6º morador (tarek) vem depois dos 5 da #483; aqui conferimos só os 5 primeiros (.slice(0, 5)).
    expect(cairo.npcs.map(n => n.id).slice(0, 5)).toEqual([...ANTIGOS, ...NOVOS.map(m => m.id)])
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
    // #544: os 5 corpos da #483 seguem distintos; o 6º (tarek, base_old) é conferido em saydaliyya.test.ts.
    expect(new Set(cairo.npcs.slice(0, 5).map(n => n.modelo!)).size).toBe(5)
    for (const m of NOVOS) expect(cairo.npcs.find(x => x.id === m.id)!.modelo).toBe(m.modelo)
    for (const n of cairo.npcs.slice(0, 5)) {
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
      // o ciclo anterior segue o mesmo; #544: o Dr. Tarek também lembra hasan:minen (encontro às dez)
      expect(reagem('hasan:minen', n)).toEqual(['sayyid_ahwa_shai', 'tarek_saydaliyya'])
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

  it("metas: Cairo tem pelo menos 5 moradores com corpo do elenco (os 5 da #483 na frente)", () => {
    const r = medir(cairoMapa, cairo)
    expect(r.npcs).toBeGreaterThanOrEqual(5)
    expect((r.nomes.npcs ?? []).slice(0, 5)).toEqual([...ANTIGOS, ...NOVOS.map(m => m.id)])
  })
})

// ---------------------------------------------------------------------------------------------------------------
// Issue #500 (revisão adversarial da #483): sonda de produção livre, dicionário árabe ↔ romanização cairotina,
// invariante #335 por alcance de cena, progressão A1 → A2 → B1 e integridade de escopo (hasan/sayyid e demais eixos).
// ---------------------------------------------------------------------------------------------------------------

/** Abre o diálogo do morador e, se o nó pedido é o segundo da cena, chega lá pela escolha certa do primeiro. */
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

// Variações que o jogador produz de verdade ao digitar/falar árabe (teclado sem hamza, com tashkīl, ة/ه, ى/ي, espaços).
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

type Sonda = { npc: string; nome: string; no: string; certas: string[]; erradas: string[]; info: string[] }
const SONDAS: Sonda[] = [
  { npc: 'salma', nome: 'سلمى', no: 'salma_shanta',
    certas: ['لأ، مش بتاعي. بتاعة مين؟', 'لأ، مش بتاعي', 'لا مش بتاعي', 'مش بتاعي', 'مش بتاعتي', 'دي مش بتاعتي', 'بتاعة مين؟'],
    erradas: ['آه، بتاعي.', 'آه بتاعتي', 'ايوه بتاعي', 'بتاعي'],
    info: ['إيه ده جوه؟', 'ايه ده جوه'] },
  { npc: 'salma', nome: 'سلمى', no: 'salma_shanta_kitab',
    // (#500) ده بتاع سيد / بتاع سيد caíam no "ده بتاعي!" (prefixo بتاع ~ بتاعي no matchChoice)
    certas: ['ده كتاب بتاع عم سيد.', 'الكتاب ده بتاع عم سيد', 'ده كتاب عم سيد', 'ده بتاع عم سيد', 'بتاع عم سيد', 'ده بتاع سيد', 'بتاع سيد', 'ده كتاب سيد'],
    erradas: ['ده بتاعي!', 'الكتاب ده بتاعي', 'بتاعي'],
    info: ['الكراسة دي بتاعة مين؟'] },
  { npc: 'nadia', nome: 'نادية', no: 'nadia_souk',
    certas: ['عايز كيلو موز، لو سمحت.', 'عايز كيلو موز', 'عايزة كيلو موز', 'عاوز كيلو موز', 'كيلو موز', 'عايز موز'],
    erradas: ['شاي، لو سمحت.', 'شاي', 'عايز شاي'],
    info: ['إيه ده؟ بلح؟'] },
  { npc: 'nadia', nome: 'نادية', no: 'nadia_souk_hisab',
    certas: ['بكام الكيلو؟', 'بكام', 'الكيلو بكام', 'الموز بكام'],
    erradas: ['غالي أوي!', 'غالي', 'ده غالي'],
    info: ['الموز ده مصري؟'] },
  { npc: 'karim', nome: 'كريم', no: 'karim_raqam',
    certas: ['رقمي واحد اتنين تلاتة أربعة خمسة.', 'رقمي واحد اتنين تلاتة', 'واحد اتنين تلاتة', 'واحد، اتنين، تلاتة', 'رقم تليفوني واحد اتنين تلاتة'],
    erradas: ['الساعة تلاتة ونص.', 'تلاتة ونص'],
    info: ['التليفون جاهز إمتى؟'] },
  { npc: 'karim', nome: 'كريم', no: 'karim_raqam_waqt',
    certas: ['الساعة تلاتة ونص.', 'تلاتة ونص', 'الساعة تلاتة و نص', 'حأجي الساعة تلاتة ونص', 'بكرة الساعة تلاتة ونص'],
    erradas: ['واحد اتنين تلاتة.', 'واحد اتنين تلاتة أربعة خمسة'],
    info: ['الساعة كام دلوقتي؟', 'الساعة كام'] },
]

/** Texto em árabe → romanização cairotina que a glosa «» do A1 tem de trazer (ج = g, ق = ʾ, ع = ʿ, خ = x). */
const DICIONARIO: Record<string, string> = {
  // termos-alvo e posse
  'بتاع': 'bitāʿ', 'بتاعي': 'bitāʿi', 'بتاعة': 'bitāʿit', 'بتاعتك': 'bitāʿtak', 'مين': 'mīn', 'إيه ده': 'ʾē da', 'ده كتاب': 'da kitāb',
  'كتاب': 'kitāb', 'كراسة': 'karrāsa', 'الشنطة': 'iš-šanṭa', 'برضه': 'barḍu', 'عايز': 'ʿāyiz', 'كيلو': 'kīlu', 'موز': 'mōz',
  'بلح': 'balaḥ', 'مصري': 'maṣri', 'بكام': 'bikām', 'جنيه': 'ginēh', 'غالي': 'ġāli', 'رقم': 'raʾam', 'رقمي': 'raʾami', 'كام': 'kām',
  'تليفون': 'tilifōn', 'الساعة': 'issāʿa',
  // nomes
  'سلمى': 'salma', 'نادية': 'nadia', 'كريم': 'karīm', 'عم سيد': 'ʿamm sayyid',
  // números, preço e hora
  'واحد': 'wāḥid', 'اتنين': 'itnēn', 'تلاتة': 'talāta', 'أربعة': 'arbaʿa', 'خمسة': 'xamsa', 'عشرين': 'ʿišrīn', 'ونص': 'w nuṣṣ',
  // lugar, direção e tempo
  'جنب': 'gamb', 'جوه': 'guwwa', 'هنا': 'hina', 'القهوة': 'il-ʾahwa', 'بكرة': 'bukra', 'الظهر': 'iḍ-ḍuhr', 'دلوقتي': 'dilwaʾti',
  // ج = g e ق = ʾ em verbos e falas
  'جميل': 'gamīl', 'جاهز': 'gāhiz', 'لقيتها': 'laʾētha', 'قول': 'ʾūl', 'قالت': 'ʾālit', 'قالي': 'ʾalli', 'وقت': 'waʾt',
  'ساعدتها': 'sāʿidtaha', 'شكرا': 'šukran', 'حبيبي': 'ḥabībi', 'لو سمحت': 'law samaḥt', 'أهلا': 'ahlan', 'لأ': 'laʾ',
}

const glosaA1 = (pt: string) => /^«([^»]+)»/.exec(pt)?.[1].toLowerCase() ?? null
const paresNivel = (d: Dialog) => [
  ...linhas(d).map(l => [l.de, l.pt] as const),
  ...Object.values(d).flatMap(no => no.choices.map(c => [c.de, c.pt] as const)),
]
/** Nós alcançáveis a partir do nó do morador pelas escolhas `next`. */
function alcance(n: Level, inicio: string): string[] {
  const vistos: string[] = [], fila = [inicio]
  while (fila.length) {
    const id = fila.shift()!
    if (vistos.includes(id)) continue
    vistos.push(id)
    for (const c of cairo.dialog[n][id].choices) if (c.next) fila.push(c.next)
  }
  return vistos
}
/** Linha que dá o modelo da forma certa ("قول: …" / "اسأل: …"): por desenho, é a mesma em todos os níveis. */
const MODELO = /(^|[\s.!؟،])(قول|اسأل):/u

describe('Cairo: revisão adversarial dos 3 moradores novos (#500)', () => {
  it('sonda sayFree: variações naturais da certa avançam nos 3 níveis sem reply de erro; erros plausíveis seguem no erro', () => {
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
    expect(casos).toBeGreaterThanOrEqual(3 * 9 * 50)
  })

  it('sayFree e matchChoice: يا / لو سمحت em volta da resposta casam com a certa sem confundir بتاع com بتاعي', () => {
    for (const n of LEVELS) {
      const g = noNo(n, 'salma', 'salma_shanta_kitab')
      const certa = cairo.dialog[n].salma_shanta_kitab.choices.find(c => c.ok && !c.info)!
      // (#793) Com a correção do prefixo árabe em casamento.ts, o próprio matchChoice já acerta (antes confundia بتاع com بتاعي).
      expect(matchChoice('بتاع سيد لو سمحت', cairo.dialog[n].salma_shanta_kitab.choices, 'arz')).toBe(certa)
      expect(sayFree(g, 'بتاع سيد لو سمحت')).toBe(certa)
      expect(sayFree(noNo(n, 'salma', 'salma_shanta_kitab'), 'لو سمحت')).toBeNull()
    }
  })

  it('dicionário árabe ↔ romanização cairotina no A1 (termos, nomes, números, preço, hora, lugar; ج = g, ق = ʾ) e zero vazamento no A2/B1', () => {
    let conferidas = 0
    const usados = new Set<string>()
    for (const m of NOVOS) {
      for (const [de, pt] of paresNivel(m.cenas.A1)) {
        const g = glosaA1(pt)
        expect(g, `A1 sem «»: ${de} → ${pt}`).not.toBeNull()
        for (const [ar, rom] of Object.entries(DICIONARIO)) if (de.includes(ar)) {
          expect(g, `${de}: «${ar}» devia aparecer como ${rom}`).toContain(rom)
          usados.add(ar); conferidas++
        }
        // ج do Cairo é g e ق é hamza: nada de j/dj nem q na romanização
        if (/ج/u.test(de)) expect(g, `${de}: ج = g`).not.toMatch(/j/)
        if (/ق/u.test(de)) expect(g, `${de}: ق = ʾ`).not.toMatch(/q/)
        // romanização é do texto árabe: o número de frases (. ! ؟) não diverge
        const frases = (t: string) => t.split(/[.!?؟]+/u).filter(x => x.trim()).length
        expect(frases(g!), `${de} ↔ ${g}`).toBe(frases(de))
      }
      for (const n of ['A2', 'B1'] as const) for (const [de, pt] of paresNivel(m.cenas[n])) {
        expect(pt, `${n} ${de}`).not.toContain('«')
        expect(pt.replace(/ʿAmm Sayyid|Ḥasan/g, ''), `${n} ${de}: diacrítico da romanização vazou`).not.toMatch(/[šāēīūōṣḥṭḍġʾʿ]/iu)
      }
    }
    expect([...Object.keys(DICIONARIO)].filter(k => !usados.has(k)), 'entrada do dicionário sem uso no A1').toEqual([])
    expect(conferidas).toBeGreaterThanOrEqual(150)
  })

  it('a fala da Salma é dela: glosas no feminino (obrigada) e a Nadia também', () => {
    for (const n of LEVELS) for (const [id, cenas] of [['salma', SHANTA], ['nadia', SOUK]] as const)
      for (const l of linhas(cenas[n]).filter(l => l.who === id)) expect(l.pt, `${n} ${id}: ${l.de}`).not.toMatch(/\bObrigado\b/)
  })

  it('#335: morador sem ficha de conversa livre só declara o que as cenas dele (alcançáveis do nó) ensinam, com a forma na cena', () => {
    const porId = new Map(CURRICULOS.arz.itens.map(i => [i.id, i]))
    for (const m of NOVOS) {
      // #517: os 3 agora têm ficha de conversa livre; a verificação #335 de cena × npc.curriculo segue intacta.
      expect(FICHAS.cairo?.[m.id], `${m.id} tem ficha de conversa livre`).toBeTruthy()
      const npc = cairo.npcs.find(x => x.id === m.id)!
      for (const n of LEVELS) {
        const nos = alcance(n, m.node)
        expect(nos.sort(), `${n} ${m.id}`).toEqual(Object.keys(m.cenas[n]).sort())
        for (const id of nos) for (const l of [...cairo.dialog[n][id].lines, ...cairo.dialog[n][id].choices.flatMap(c => c.reply ?? [])])
          expect(l.who, `${n} ${id}: só o próprio morador fala na cena`).toBe(m.id)
        const ensinados = new Set(nos.flatMap(id => cairo.dialog[n][id].curriculo ?? []))
        expect([...ensinados].sort(), `${n} ${m.id}`).toEqual([...(npc.curriculo ?? [])].sort())
      }
      const so: CityContent = { ...cairo, lexicon: [], helpers: { repeat: '', slow: '' },
        dialog: Object.fromEntries(LEVELS.map(n => [n, m.cenas[n]])) as CityContent['dialog'] }
      const texto = textoComparavel(trechosDaCidade(so).map(t => t.texto).join('|'))
      for (const item of npc.curriculo ?? []) {
        const frags = fragmentosDoItem(porId.get(item)!)
        expect(frags.some(f => texto.compacto.includes(textoComparavel(f).compacto)), `${m.id}: ${item} sem forma nas cenas dele`).toBe(true)
      }
    }
  })

  it('progressão A1 → A2 → B1: toda fala de cena e de resposta muda de nível (só a linha-modelo "قول:" fica igual)', () => {
    for (const m of NOVOS) for (const id of Object.keys(m.cenas.A1)) {
      const falas = (n: Level) => {
        const no = m.cenas[n][id]
        return [...no.lines.map(l => l.de), ...no.choices.flatMap(c => (c.reply ?? []).map(l => l.de))]
      }
      const [a1, a2, b1] = LEVELS.map(falas)
      expect(a2.length, `${id}`).toBe(a1.length)
      expect(b1.length, `${id}`).toBe(a1.length)
      a1.forEach((t, i) => {
        if (MODELO.test(t) && MODELO.test(a2[i]) && MODELO.test(b1[i])) return
        expect(a2[i], `${id} #${i}: A2 copia o A1`).not.toBe(t)
        expect(b1[i], `${id} #${i}: B1 copia o A2`).not.toBe(a2[i])
      })
      // o que o jogador diz (choices.de) é a mesma forma-alvo nos 3 níveis; só a glosa perde a romanização
      expect(m.cenas.A2[id].choices.map(c => c.de)).toEqual(m.cenas.A1[id].choices.map(c => c.de))
    }
  })

  it('cânone: o que a Salma lembra de sayyid:ahwa vale para chá OU café e sem hasan:minen (nada de "brasileiro"/"chá")', () => {
    for (const n of LEVELS) {
      const l = cairo.dialog[n].salma_shanta_kitab.lines.find(x => ([] as string[]).concat(x.if ?? []).includes('sayyid:ahwa'))!
      expect(l.de, n).not.toMatch(/برازيلي|شاي|قهوة،? قهوة/u)
      // a cena do Sayyid aceita شاي e قهوة como certas: a lembrança não pode escolher uma
      expect(AHWA[n].sayyid_ahwa_talab.choices.filter(c => c.ok).map(c => c.de)).toEqual(['شاي، لو سمحت.', 'قهوة، لو سمحت.'])
      // o "amanhã" que a Nadia lembra (karim:raqam) está na boca do Karim em todo nível
      expect(RAQAM[n].karim_raqam_waqt.lines.some(x => x.de.includes('بكرة')), n).toBe(true)
    }
  })

  it('escopo: hasan e sayyid idênticos ao que eram antes da #483, e os 3 novos só mexem no eixo npcs', () => {
    const e = elenco as Record<string, unknown>
    const antigos = { npcs: cairo.npcs.slice(0, 2), AHWA, MINEN, elenco: [e.hasan, e.sayyid], speakers: [cairo.speakers.hasan, cairo.speakers.sayyid] }
    // hash do mesmo objeto no commit anterior à #483 (1bc9e5e). Se uma missão futura mudar hasan/sayyid DE PROPÓSITO, atualize.
    expect(createHash('sha256').update(JSON.stringify(antigos)).digest('hex')).toBe('b9ec7cbdcc213cda8fdea176b33ed8fabe70bce2a07ae3d7dbca37a8069cc1da')
    const novos = new Set<string>(NOVOS.map(m => m.id))
    const semNovos: CityContent = { ...cairo, npcs: cairo.npcs.filter(x => !novos.has(x.id)) }
    const { nomes: n1, ...antes } = medir(cairoMapa, semNovos)
    const { nomes: n2, ...depois } = medir(cairoMapa, cairo)
    // guia (09/12) acompanha os moradores com corpo: conta à parte, como npcs.
    expect({ ...depois, npcs: depois.npcs - 3, guia: antes.guia }).toEqual(antes)
    // #544: o 6º morador (tarek) vem depois dos 5 da #483; conferimos só os 5 primeiros.
    expect((n2.npcs ?? []).slice(0, 5)).toEqual([...ANTIGOS, ...NOVOS.map(m => m.id)])
    // a reta do runBot segue start → hasan → sayyid; nenhum morador novo é passo do robô
    expect(cairo.npcs.slice(0, 2).map(x => x.id)).toEqual(ANTIGOS)
  })
})
