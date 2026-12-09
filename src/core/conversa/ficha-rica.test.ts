// Régua de ficha rica (motor base, 09/12): igual para todas as cidades; Dublin é o modelo.
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../../content/conversa/index.ts'
import { world } from '../../content/world.ts'
import { medir, metaDaCidade, reguaRicaAtiva } from '../metas.ts'
import { faltasFichaRica, fichaRica } from './ficha-rica.ts'
import type { Ficha } from './tipos.ts'

const ciaran = FICHAS.dublin.ciaran

describe('ficha rica', () => {
  it('ficha derivada nunca é rica', () => {
    expect(faltasFichaRica({ ...ciaran, derivada: true })).toEqual(['ficha derivada (sem autoria)'])
  })
  it('aponta cada lacuna com contagem, e passa quando tudo está lá', () => {
    const rasa = { ...ciaran, opinioes: ['a'], oportunidades: [], genero: undefined } as Ficha
    const f = faltasFichaRica(rasa)
    expect(f).toEqual(expect.arrayContaining(['opinioes 1/3', 'oportunidades 0/1', 'genero ausente']))
    const cheia = { ...ciaran, genero: 'm', jeitoDeEnsinar: ciaran.jeitoDeEnsinar || 'mostra no quadro de horários',
      opinioes: ['a', 'b', 'c'], gostos: ['a', 'b', 'c', 'd'], relacoes: ['a', 'b', 'c'], fatos: ['1', '2', '3', '4', '5'],
      improvisavel: ['a', 'b'], desconhece: ['a', 'b'], curiosidades: ['a', 'b'],
      objetos: [...ciaran.objetos, ...ciaran.objetos, ...ciaran.objetos].slice(0, 3), oportunidades: ciaran.oportunidades?.length ? ciaran.oportunidades : [{} as never] } as Ficha
    expect(faltasFichaRica(cheia)).toEqual([])
    expect(fichaRica(cheia)).toBe(true)
  })
  it('o eixo conversa só passa a exigir ficha rica de todos quando o contrato novo (genero) está nas fichas', () => {
    const d = world.cities.dublin
    const antes = medir(d.map, d.content, FICHAS.dublin)
    expect(antes.conversaRica).toBe(reguaRicaAtiva(FICHAS.dublin))
    const comGenero = Object.fromEntries(Object.entries(FICHAS.dublin).map(([k, f]) => [k, { ...f, genero: 'f' }])) as Record<string, Ficha>
    const depois = medir(d.map, d.content, comGenero)
    expect(depois.conversaRica).toBe(true)
    expect(metaDaCidade(depois).conversa).toBe(depois.npcs)
    expect(depois.conversa).toBe(depois.nomes.conversa!.length)
  })
})
