import { describe, expect, it } from 'vitest'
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
    expect(it.grupo).toBe('kyoto:motor')
  })
})
