import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { mapaConsequencias, semConsequencia, semOrigem, soQuemGravou } from './consequencias.ts'

const cidades = Object.values(world.cities).map(c => c.content)

describe('mapa de consequências', () => {
  it('acha a escolha que ninguém lembra (pista do Jonas)', () => {
    expect(semConsequencia(mapaConsequencias(cidades)).map(f => f.flag)).toContain('pista:jonas')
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
