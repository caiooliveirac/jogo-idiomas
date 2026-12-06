import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { addDiaryEntry, emptyDiary } from '../core/diario.ts'
import { cityDensityMetrics, travelMotives } from '../core/world.ts'
import { renderStationHtml } from './trem.ts'

describe('estação de trem motivada por pista e métricas de densidade (#8)', () => {
  it('mostra exploração livre antes da pista e destaca motivo narrativo após falar com Herr Weber ou anotar no Diário', () => {
    const before = travelMotives(world, 'freiburg', [], emptyDiary())
    expect(before).toHaveLength(1)
    expect(before[0].to).toBe('strasbourg')
    expect(before[0].motivated).toBe(false)
    expect(before[0].detail).toContain('Herr Weber')

    const htmlBefore = renderStationHtml({
      cityName: world.cities.freiburg.content.name,
      moneyCents: 3000,
      motives: before,
    })
    expect(htmlBefore).toContain('Exploração livre')
    expect(htmlBefore).toContain('Strasbourg')
    expect(htmlBefore).toContain('19,90 €')

    const diary = emptyDiary()
    addDiaryEntry(diary, {
      id: 'clue:viagem-weber',
      kind: 'viagem',
      city: 'freiburg',
      title: 'Pista do Herr Weber rumo a Strasbourg',
      summary: 'Procurar Monsieur Henri na Maison Kammerzell.',
      npcId: 'weber',
      travelTo: 'strasbourg',
      createdAt: 100,
    })
    const after = travelMotives(world, 'freiburg', ['pista:strasbourg-weber'], diary)
    expect(after[0].motivated).toBe(true)
    expect(after[0].headline).toContain('Herr Weber')

    const htmlAfter = renderStationHtml({
      cityName: world.cities.freiburg.content.name,
      moneyCents: 3000,
      motives: after,
    })
    expect(htmlAfter).toContain('Motivo por pista')
    expect(htmlAfter).toContain('Pista do Herr Weber rumo a Strasbourg')
    expect(htmlAfter).toContain('destino-btn alvo-toque motivado')
  })

  it('cityDensityMetrics reporta >= 7 opções simultâneas em Freiburg e 4 em Strasbourg', () => {
    const metrics = cityDensityMetrics(world)
    const fr = metrics.find(m => m.cityId === 'freiburg')!
    const st = metrics.find(m => m.cityId === 'strasbourg')!
    expect(fr.simultaneousOptions).toBeGreaterThanOrEqual(7)
    expect(fr.interactiveNpcCount).toBeGreaterThanOrEqual(7)
    expect(st.simultaneousOptions).toBe(4)
    expect(st.interactiveNpcCount).toBe(4)
  })
})
