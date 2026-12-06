import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { mapaConsequencias, semConsequencia, semOrigem, soQuemGravou } from './consequencias.ts'

const cidades = Object.values(world.cities).map(c => c.content)

describe('mapa de consequências', () => {
  it('a pista do Jonas tem consequência: o Herr Hoffmann reage (enredo de 06/12)', () => {
    const mapa = mapaConsequencias(cidades)
    expect(semConsequencia(mapa).map(f => f.flag)).not.toContain('pista:jonas')
    expect(mapa.find(f => f.flag === 'pista:jonas')?.reage.some(u => u.quem === 'hoffmann')).toBe(true)
  })
  it('fios cruzados: o que um morador grava, outro lembra', () => {
    const mapa = mapaConsequencias(cidades)
    const quem = (flag: string) => new Set(mapa.find(f => f.flag === flag)?.reage.map(u => u.quem))
    expect(quem('wanderbuch')).toEqual(new Set(['meier', 'mia']))
    expect(quem('joris:sucht').has('yilmaz')).toBe(true)
    expect(quem('pao:boato').size).toBeGreaterThan(0)
    expect(quem('pista:schieber').has('mia')).toBe(true)
    expect(quem('mia:holz').has('joris')).toBe(true)
  })
  it('acha a dedicatória a Roux que só o Théo relê', () => {
    const f = soQuemGravou(mapaConsequencias(cidades)).find(x => x.flag === 'theo:dedicatoria:roux')
    expect(f?.reage.every(u => u.quem === 'theo')).toBe(true)
  })
  it('flag do motor não conta como órfã', () => {
    const mapa = mapaConsequencias(cidades, new Set(['pista:jonas', 'devolvido']))
    expect(semConsequencia(mapa).map(f => f.flag)).not.toContain('pista:jonas')
    expect(semOrigem(mapa).map(f => f.flag)).not.toContain('devolvido')
  })
})
