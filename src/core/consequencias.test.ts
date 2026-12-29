import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import type { CityContent } from './types.ts'
import { LEVELS } from './types.ts'
import { mapaConsequencias, semConsequencia, semOrigem, soQuemGravou } from './consequencias.ts'

const cidades = Object.values(world.cities).map(c => c.content)

/** Fixture sintética com uma flag explicitamente gravada e nunca lida, e outra lida sem origem. */
function cidadeComOrfa(): CityContent {
  const base = structuredClone(world.cities.freiburg.content)
  base.dialog.A1.teste_orfa = {
    lines: [{ who: 'passant', de: 'Hallo.', pt: 'Olá.', if: 'condicao:sem-origem' }],
    choices: [{ de: 'Okay.', pt: 'Certo.', ok: true, set: ['escolha:orfa'] }],
  }
  return base
}

describe('mapa de consequências', () => {
  it('acha escolha gravada que ninguém lembra depois (fixture explícita órfã)', () => {
    const mapa = mapaConsequencias([cidadeComOrfa()])
    expect(semConsequencia(mapa).map(f => f.flag)).toContain('escolha:orfa')
    expect(semOrigem(mapa).map(f => f.flag)).toContain('condicao:sem-origem')
  })
  it('a pista do Jonas tem consequência: o Herr Hoffmann reage (enredo de 06/12)', () => {
    const mapa = mapaConsequencias(cidades)
    expect(semConsequencia(mapa).map(f => f.flag)).not.toContain('pista:jonas')
    expect(mapa.find(f => f.flag === 'pista:jonas')?.reage.some(u => u.quem === 'hoffmann')).toBe(true)
  })
  it('fios cruzados: o que um morador grava, outro lembra', () => {
    const mapa = mapaConsequencias(cidades)
    const quem = (flag: string) => new Set(mapa.find(f => f.flag === flag)?.reage.map(u => u.quem))
    expect(quem('wanderbuch')).toEqual(new Set(['meier', 'mia', 'opa'])) // o Opa vê o Wanderbuch e abre o roteiro (#1071)
    expect(quem('joris:sucht').has('yilmaz')).toBe(true)
    expect(quem('pao:boato').size).toBeGreaterThan(0)
    expect(quem('pista:schieber').has('mia')).toBe(true)
    expect(quem('mia:holz').has('joris')).toBe(true)
  })
  it('verifica consequência real de pista:jonas no mundo combinado (lena grava → kind reage em A1/A2/B1)', () => {
    const mapa = mapaConsequencias(cidades)
    const entry = mapa.find(f => f.flag === 'pista:jonas')
    expect(entry).toBeDefined()
    expect(entry!.grava.some(u => u.cidade === 'freiburg' && u.quem === 'lena')).toBe(true)
    for (const nivel of LEVELS) {
      expect(entry!.reage.some(u => u.cidade === 'freiburg' && u.nivel === nivel && u.quem === 'kind')).toBe(true)
    }
    expect(semConsequencia(mapa).map(f => f.flag)).not.toContain('pista:jonas')
    expect(soQuemGravou(mapa).map(f => f.flag)).not.toContain('pista:jonas')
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

  it('enxerga gravação via consequences.setFlags/clues e reações em storylets e travelLeads', () => {
    const mapa = mapaConsequencias(cidades)
    const lukasClue = mapa.find(f => f.flag === 'pista:kornhaus-lukas')
    expect(lukasClue?.grava.some(u => u.cidade === 'freiburg' && u.quem === 'klara')).toBe(true)
    expect(lukasClue?.reage.some(u => u.cidade === 'freiburg' && u.quem === 'lukas')).toBe(true)
    expect(semOrigem(mapa).map(f => f.flag)).not.toContain('pista:kornhaus-lukas')
    expect(semOrigem(mapa).map(f => f.flag)).not.toContain('camille')
    expect(semOrigem(mapa).map(f => f.flag)).not.toContain('henri')
  })

  it('flag do motor não conta como órfã nem como condição sem origem', () => {
    const mapa = mapaConsequencias([cidadeComOrfa()], new Set(['escolha:orfa', 'condicao:sem-origem', 'devolvido']))
    expect(semConsequencia(mapa).map(f => f.flag)).not.toContain('escolha:orfa')
    expect(semOrigem(mapa).map(f => f.flag)).not.toContain('condicao:sem-origem')
    expect(semOrigem(mapa).map(f => f.flag)).not.toContain('devolvido')
  })
})
