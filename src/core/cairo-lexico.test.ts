// Régua do árabe egípcio (07/12/2026): lista CAMeL DA (dialetos misturados), normalização igual à da lista,
// clíticos retirados na busca, núcleo do currículo do Cairo e raridade só informativa até a calibragem.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { candidatosArabe, lerFreq, normalizaArabe, nucleoDeFormas, postoDe, regua, resumo, type Base } from './lexico.ts'
import { lerRegua } from '../../scripts/dados/regua.mjs'
import { world } from '../content/world.ts'

const freqArz = lerFreq(readFileSync(new URL('../../scripts/dados/freq-arz.txt', import.meta.url), 'utf8'))

describe('árabe egípcio na régua de autoria', () => {
  it('normaliza como a lista CAMeL: sem tashkil, alef, alef maqsura e tā\' marbūṭa unificados', () => {
    expect(normalizaArabe('إِزَّيَّك')).toBe('ازيك')
    expect(normalizaArabe('على')).toBe('علي')
    expect(normalizaArabe('صيدلية')).toBe('صيدليه')
  })

  it('tira clíticos comuns e fica com o menor posto (وأنا → انا, قالي → قال)', () => {
    expect(candidatosArabe('وأنا')).toContain('انا')
    expect(candidatosArabe('التليفون')).toContain('تليفون')
    expect(postoDe(freqArz, 'وأنا')).toBe(postoDe(freqArz, 'انا'))
    expect(postoDe(freqArz, 'قالي')!).toBeLessThanOrEqual(postoDe(freqArz, 'قال')!)
    expect(candidatosArabe('بص').every(c => c.length >= 2)).toBe(true)
  })

  it('a lista gerada tem 20 mil formas só em escrita árabe, posto contínuo', () => {
    expect(freqArz.size).toBe(20000)
    expect([...freqArz.keys()].every(k => /^\p{Script=Arabic}+$/u.test(k))).toBe(true)
    expect(Math.max(...freqArz.values())).toBe(20000)
  })

  it('o núcleo vem do currículo do Cairo e cobre o básico que a lista põe longe (إزيك)', () => {
    const base = lerRegua() as Base
    expect(postoDe(freqArz, 'إزيك')).toBeUndefined()            // fora das 20 mil formas da lista mista
    expect(base.nucleo?.arz).toContain('ازيك')
    expect(base.nucleo?.arz).toContain('عايز')
    expect(base.nucleo?.de ?? []).toEqual([])                   // só o árabe pediu núcleo
    expect(nucleoDeFormas(['اسمي…', 'ي'], 'arz')).toEqual(['اسمي'])
  })

  it('raridade informativa: o Cairo mede cobertura, mas rara-sem-glosa não bloqueia', () => {
    const base = lerRegua() as Base
    const cairo = Object.values(world.cities).map(c => c.content).find(c => c.lang === 'arz')!
    expect(regua([cairo], { arz: freqArz }, base, false).filter(a => a.regra === 'rara-sem-glosa')).toEqual([])
    const sem = { ...base, raridadeInformativa: {} }
    expect(regua([cairo], { arz: freqArz }, sem, false).some(a => a.regra === 'rara-sem-glosa')).toBe(true)
    const r = resumo(cairo, 'A1', freqArz, base.nomes.arz, base.nucleo?.arz)
    expect(r.cobertura).toBeGreaterThan(50)
    expect(r.cobertura).toBeLessThanOrEqual(100)
  })
})
