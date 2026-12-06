import { describe, expect, it } from 'vitest'
import { newGame } from '../core/game.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { renderCadernoHtml, renderSheetHtml } from './ficha.ts'

describe('caderno de viagem na ficha', () => {
  it('mostra o próximo passo dos fios abertos, a lista da praça e os fios fechados', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 10, 20, 0).getTime() }, rpg)
    g.state.flags.push('padaria', 'stammtisch:convite', 'pista:jonas', 'pista:schieber', 'lena:verdade')
    const html = renderCadernoHtml(g)
    expect(html).toContain('Caderno de viagem')
    expect(html).toContain('Vá ao Stammtisch na Weinstube')
    expect(html).toContain('fio-hoje') // quinta à noite
    expect(html).toContain('✓ Quem empurrou o barco?')
    expect(html).toContain('Gente da praça')
    expect(renderSheetHtml(g)).toContain('Caderno de viagem')
  })
})
