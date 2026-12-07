import { describe, expect, it } from 'vitest'
import { FICHAS } from '../content/conversa/index.ts'
import { world } from '../content/world.ts'
import { EIXOS, META_PADRAO, faltas, medir, type Medida } from './metas.ts'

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
    expect(it.grupo).toBe('kyoto')
  })

  it('uma missão por cidade por vez: todo lote da cidade cai no mesmo grupo e o pedido diz a zona', () => {
    const m = medir(kyoto.map, kyoto.content)
    const itens = faltas('kyoto', 'Kyoto', m)
    expect(itens.length).toBeGreaterThan(0)
    for (const i of itens) {
      expect(i.grupo).toBe('kyoto')
      expect(i.corpo).toContain('docs/zonas.md')
      expect(i.corpo).toContain('src/content/contagens/kyoto.ts')
    }
  })

  it('a fila nunca reemite lote já atingido (todas as cidades)', () => {
    for (const [id, city] of Object.entries(world.cities)) {
      const m = medir(city.map, city.content, Object.keys(FICHAS[id] ?? {}).length)
      for (const item of faltas(id, city.content.name ?? id, m)) {
        expect(m[item.eixo], `${id} ${item.id}`).toBeLessThan(META_PADRAO[item.eixo])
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
