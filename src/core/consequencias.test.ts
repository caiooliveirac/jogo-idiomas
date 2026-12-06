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
  it('a dedicatória a Roux chega a ela: a Roux reage, e o que ela decide volta ao Théo', () => {
    const mapa = mapaConsequencias(cidades)
    const quem = (flag: string) => new Set(mapa.find(f => f.flag === flag)?.reage.map(u => u.quem).filter(Boolean))
    expect(soQuemGravou(mapa).map(f => f.flag)).not.toContain('theo:dedicatoria:roux')
    expect(quem('theo:dedicatoria:roux').has('roux')).toBe(true)
    // ponto de exploração conta como reação de quem fala ali (o estojo do Théo)
    expect(quem('theo:roux:mot').has('theo')).toBe(true)
    expect(quem('theo:roux:surprise').has('theo')).toBe(true)
    expect(quem('theo:roux:mot-lu').has('roux')).toBe(true)
  })
  it('fim de conversa (`done`) vale como origem para quem o lê, sem virar escolha órfã', () => {
    const mapa = mapaConsequencias(cidades)
    expect(semOrigem(mapa).map(f => f.flag)).not.toContain('theo:roux:recu')
    expect(mapa.find(f => f.flag === 'theo:roux:recu')?.fim).toBe(true)
    expect(semConsequencia(mapa).some(f => f.fim)).toBe(false)
  })
  it('flag do motor não conta como órfã', () => {
    const mapa = mapaConsequencias(cidades, new Set(['pista:jonas', 'devolvido']))
    expect(semConsequencia(mapa).map(f => f.flag)).not.toContain('pista:jonas')
    expect(semOrigem(mapa).map(f => f.flag)).not.toContain('devolvido')
  })
})
