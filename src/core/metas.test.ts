import { describe, expect, it } from 'vitest'
import { FICHAS } from '../content/conversa/index.ts'
import { world } from '../content/world.ts'
import { EIXOS, META_PADRAO, faltas, medir, metaDaCidade, type Medida } from './metas.ts'

const kyoto = world.cities.kyoto

describe('metas das cidades', () => {
  it('conta o que já está no jogo (Kyoto: Yasaka-no-tō, oficina e casa de chá com modelo próprio)', () => {
    const m = medir(kyoto.map, kyoto.content)
    expect(m.nomes.marcos).toEqual(expect.arrayContaining(['kyoto-yasaka-no-to', 'kyoto-chaya-tanaka']))
    expect(m.kit).toBe(6)
    expect(m.area).toBeGreaterThan(0)
  })

  it('id do lote é determinístico: a mesma medida gera os mesmos ids (a fila nunca abre duas vezes)', () => {
    const m = medir(kyoto.map, kyoto.content)
    const a = faltas('kyoto', 'Kyoto', m).map(i => i.id), b = faltas('kyoto', 'Kyoto', m).map(i => i.id)
    expect(a).toEqual(b)
    expect(new Set(a).size).toBe(a.length)
    expect(a).toContain(`kyoto-marcos-${Math.min(META_PADRAO.marcos, m.marcos + EIXOS.marcos.lote)}`)
  })

  it('meta batida não gera item (os agentes param)', () => {
    const m = medir(kyoto.map, kyoto.content)
    const igual = Object.fromEntries(Object.keys(EIXOS).map(e => [e, m[e as keyof Medida]])) as Medida
    expect(faltas('kyoto', 'Kyoto', m, igual)).toEqual([])
  })

  it('pedido leva a lista do que já existe para ninguém refazer', () => {
    const m = medir(kyoto.map, kyoto.content)
    const it = faltas('kyoto', 'Kyoto', m).find(i => i.eixo === 'marcos')!
    expect(it.corpo).toContain('kyoto-yasaka-no-to')
    expect(it.corpo).toContain('NÃO refazer')
    expect(it.grupo).toBe('kyoto:motor')
  })

  it('a fila nunca reemite lote já atingido (todas as cidades)', () => {
    for (const [id, city] of Object.entries(world.cities)) {
      const m = medir(city.map, city.content, Object.keys(FICHAS[id] ?? {}).length)
      for (const item of faltas(id, city.content.name ?? id, m)) {
        // #847: guia tem meta da cidade (= moradores com corpo, pode exceder o padrão 10).
        expect(m[item.eixo], `${id} ${item.id}`).toBeLessThan(metaDaCidade(m)[item.eixo])
        expect(item.alvo, `${id} ${item.id}`).toBeGreaterThan(m[item.eixo])
      }
    }
  })

  it("Xi'an bateu o lote de missões 4 sem reemitir xian-missoes-4 (issue #568)", () => {
    const city = world.cities.xian
    const m = medir(city.map, city.content, Object.keys(FICHAS.xian ?? {}).length)
    expect(m.missoes).toBeGreaterThanOrEqual(4)
    expect(m.nomes.missoes).toEqual(expect.arrayContaining(['jiaren', 'meitian', 'zhonglou', 'bangmang']))
    expect(faltas('xian', city.content.name ?? 'xian', m).map(i => i.id)).not.toContain('xian-missoes-4')
  })
})

// Regra do Caio (09/12): ganho de uma cidade vai para o motor e vira eixo de meta para todas.
describe('eixos levados de Dublin ao motor (guia e desafios)', () => {
  it('Dublin, a régua, já bate guia (todo morador com corpo no Guia) e desafios', () => {
    const d = world.cities.dublin
    const m = medir(d.map, d.content)
    expect(metaDaCidade(m).guia).toBe(m.npcs)
    expect(m.guia).toBe(m.npcs)
    expect(m.desafios).toBeGreaterThanOrEqual(META_PADRAO.desafios)
    expect(faltas('dublin', 'Dublin', m).map(i => i.eixo)).not.toEqual(expect.arrayContaining(['guia']))
  })
  it('cidade sem desafios nem perfis completos gera lote com id determinístico e o modelo de Dublin no corpo', () => {
    const base = medir(kyoto.map, kyoto.content)
    // Kyoto bateu guia (18/18, #971) e desafios (8/8, #985); simula uma cidade sem desafios nem perfis completos.
    const m = { ...base, guia: Math.max(0, base.guia - 3), desafios: 0 }
    const itens = faltas('kyoto', 'Kyoto', m)
    const des = itens.find(i => i.eixo === 'desafios')!
    expect(des.id).toBe(`kyoto-desafios-${Math.min(8, m.desafios + 2)}`)
    expect(des.corpo).toContain('dublin-storylets.json')
    const g = itens.find(i => i.eixo === 'guia')!
    expect(g.corpo).toContain('src/content/data/conhecimento/<cidade>.json')
    expect(g.titulo).toContain(`meta ${m.npcs}`)
  })
})
