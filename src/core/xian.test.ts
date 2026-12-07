// Xi'an (revisão #297): regressões de conteúdo, mapa e conversa livre que o check genérico não pega.
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { isBlocked } from './map.ts'
import { matchChoice } from './game.ts'
import { LEVELS, type Choice, type Line } from './types.ts'

const { content: xian, map } = world.cities.xian!
const HAN = /\p{Script=Han}/u
const TOM = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/
const falas = (n: (typeof LEVELS)[number]) => Object.entries(xian.dialog[n]).flatMap(([id, no]) => [
  ...no.lines.map(l => ({ id, l })),
  ...(no.choices ?? []).flatMap(c => [{ id, l: { who: 'jogador', de: c.de, pt: c.pt } as Line }, ...(c.reply ?? []).map(l => ({ id, l }))]),
])
/** Pedir para repetir ou falar devagar é estratégia certa: marcar como erro grava 对不起/慢慢 como falha do jogador. */
const REPARO = /请.*(慢|再说)|慢慢说/

describe("Xi'an: mandarim e pedagogia", () => {
  it('A1: toda fala, resposta e escolha em mandarim traz pinyin com marca de tom entre «»; A2/B1 nunca', () => {
    for (const { id, l } of falas('A1')) {
      if (!HAN.test(l.de)) continue
      const m = /^«([^»]+)»\s+\S/.exec(l.pt)
      expect(m, `A1 ${id}: ${l.de}`).not.toBeNull()
      expect(TOM.test(m![1]), `A1 ${id} sem tom: ${l.pt}`).toBe(true)
    }
    for (const n of ['A2', 'B1'] as const) for (const { id, l } of falas(n)) expect(l.pt.includes('«'), `${n} ${id}: ${l.pt}`).toBe(false)
  })

  it('estratégia de reparo (pedir devagar/de novo) nunca é ok: false', () => {
    for (const n of LEVELS) for (const [id, no] of Object.entries(xian.dialog[n]))
      for (const c of no.choices ?? []) if (REPARO.test(c.de)) expect(c.ok, `${n} ${id}: ${c.de}`).toBe(true)
  })

  it('o erro reformula com a forma certa: a resposta ao ok: false repete um pedaço da escolha certa', () => {
    for (const n of LEVELS) for (const [id, no] of Object.entries(xian.dialog[n])) {
      const cs = no.choices ?? []
      const certas = cs.filter(c => c.ok && !c.info)
      for (const errada of cs.filter(c => !c.ok)) {
        const resposta = (errada.reply ?? []).map(l => l.de).join('')
        const pedacos = certas.flatMap(c => [...c.de.matchAll(/\p{Script=Han}{2,}/gu)].flatMap(m => [...m[0]].slice(0, -1).map((_, i) => m[0].slice(i, i + 2))))
        expect(pedacos.some(p => resposta.includes(p)), `${n} ${id}: "${errada.de}" → "${resposta}"`).toBe(true)
      }
    }
  })

  it('escolhas certas que avançam têm produções variadas, diferentes do texto da escolha', () => {
    for (const n of LEVELS) for (const [id, no] of Object.entries(xian.dialog[n])) for (const c of (no.choices ?? []) as Choice[]) {
      if (!c.ok || c.info) continue
      expect(c.producoes?.length ?? 0, `${n} ${id}`).toBeGreaterThanOrEqual(2)
      expect(new Set(c.producoes).size, `${n} ${id}`).toBe(c.producoes!.length)
      expect(c.producoes, `${n} ${id}`).not.toContain(c.de)
    }
  })

  it('o pedido no quiosque é sempre o 肉夹馍 que a cena entrega (variantes não pedem outro prato)', () => {
    for (const n of LEVELS) {
      const pedir = xian.dialog[n].laoma_oi.choices!.find(c => c.next === 'laoma_pago')!
      for (const p of [pedir.de, ...pedir.producoes!]) expect(p, n).toContain('肉夹馍')
    }
  })
})

describe("Xi'an: resposta livre em mandarim", () => {
  it('digitar o tom escolhe a opção certa (e o tom de dicionário cai no erro da mudança de tom)', () => {
    const cs = (no: string) => xian.dialog.A1[no].choices!
    expect(matchChoice('第三声', cs('chen_oi'), 'zh')?.ok).toBe(true)
    expect(matchChoice('第一声吧', cs('chen_oi'), 'zh')?.ok).toBe(false)
    expect(matchChoice('是第二声吧', cs('chen_tons'), 'zh')?.de).toBe('第二声！')
    expect(matchChoice('第三声', cs('chen_tons'), 'zh')?.ok).toBe(false)
    expect(matchChoice('谢谢你，小云', cs('xiaoyun_cortesia'), 'zh')?.de).toBe('谢谢小云！再见！')
  })
  it('em japonês, 了 continua contando na resposta (partículas do mandarim só valem em zh)', () => {
    const cs: Choice[] = [{ de: '了！', pt: 'entendido', ok: true }]
    expect(matchChoice('了', cs, 'ja')).not.toBeNull()
    expect(matchChoice('了', cs, 'zh')).toBeNull()
  })
})

describe("Xi'an: mapa e conversa livre", () => {
  it('estilo próprio, sem água e sem prédios europeus', () => {
    expect(map.estilo).toBe('china')
    expect(map.water).toEqual([])
    expect(map.branchOk).toEqual([])
    for (const b of map.boxes) expect(['torre-tambor', 'paifang', 'loja-xian', 'quiosque'], b.name).toContain(b.kind)
  })

  it('moradores, âncoras e estação ficam em chão caminhável', () => {
    const pontos = [
      ...xian.npcs.map(n => ({ nome: n.id, at: n.at })),
      ...(['start', 'hug', 'lena', 'lenaWait'] as const).map(k => ({ nome: k, at: map.anchors[k] })),
      ...(map.stations ?? []).map(s => ({ nome: `estação ${s.id}`, at: s.at })),
    ]
    for (const { nome, at } of pontos) expect(isBlocked(map, at), nome).toBe(false)
  })

  it('toda ficha de conversa livre de Xi\'an é de um morador que existe na cidade, no mesmo idioma', () => {
    const ids = new Set(xian.npcs.map(n => n.id))
    for (const [id, f] of Object.entries(FICHAS.xian)) {
      expect(ids.has(id), id).toBe(true)
      expect(f.id).toBe(id)
      expect(f.cidade).toBe('xian')
      expect(f.lang).toBe(xian.lang)
    }
    expect(FICHAS.xian.laoma).toBeDefined()
  })
})
