import { describe, expect, it } from 'vitest'
import { NIVELAMENTO } from '../content/nivelamento.ts'
import { montarTeste, pontuar } from './nivelamento.ts'
import { renderNivelamentoHtml, renderResultadoNivelamentoHtml, renderStartScreenHtml } from '../ui/hud.ts'

const reaisAte = (itens: ReturnType<typeof montarTeste>, faixa: number) => new Set(itens.filter(i => i.faixa > 0 && i.faixa <= faixa).map(i => i.palavra))

describe('nivelamento por palavras (P-42)', () => {
  it('banco de alemão e francês: 5 faixas sem repetir palavra, inventadas fora das reais', () => {
    for (const [lang, b] of Object.entries(NIVELAMENTO)) {
      expect(b.faixas, lang).toHaveLength(5)
      for (const f of b.faixas) expect(f.length, lang).toBeGreaterThanOrEqual(8)
      const reais = b.faixas.flat()
      expect(new Set(reais).size, lang).toBe(reais.length)
      expect(b.falsas.length, lang).toBeGreaterThanOrEqual(10)
      expect(b.falsas.filter(w => reais.includes(w)), lang).toEqual([])
    }
  })

  it('monta 40 reais (8 por faixa) e 10 inventadas; mesma semente, mesmo teste', () => {
    const t = montarTeste(NIVELAMENTO.de, 42)
    expect(t).toHaveLength(50)
    for (let f = 1; f <= 5; f++) expect(t.filter(i => i.faixa === f)).toHaveLength(8)
    expect(t.filter(i => i.faixa === 0)).toHaveLength(10)
    expect(montarTeste(NIVELAMENTO.de, 42)).toEqual(t)
    expect(montarTeste(NIVELAMENTO.de, 43)).not.toEqual(t)
  })

  it('pontua como o X-Lex: acertos nas reais menos alarmes nas inventadas, e sugere o nível', () => {
    const t = montarTeste(NIVELAMENTO.de, 7)
    expect(pontuar(t, new Set(), 'de')).toMatchObject({ estimativa: 0, nivel: 'A1', duvidoso: false })
    // Conhece as 1000 mais comuns: 8 de 40 = 1000.
    expect(pontuar(t, reaisAte(t, 1), 'de')).toMatchObject({ estimativa: 1000, nivel: 'A1' })
    expect(pontuar(t, reaisAte(t, 2), 'de')).toMatchObject({ estimativa: 2000, nivel: 'A2' })
    expect(pontuar(t, reaisAte(t, 3), 'de')).toMatchObject({ estimativa: 3000, nivel: 'B1' })
    // Francês tem cortes mais baixos (Milton e Alexiou 2009).
    const tf = montarTeste(NIVELAMENTO.fr, 7)
    expect(pontuar(tf, reaisAte(tf, 2), 'fr').nivel).toBe('A2')
    expect(pontuar(tf, reaisAte(tf, 3), 'fr').nivel).toBe('B1')
  })

  it('marcar tudo, inclusive as inventadas, não dá nível alto e avisa que a estimativa vale pouco', () => {
    const t = montarTeste(NIVELAMENTO.de, 9)
    const r = pontuar(t, new Set(t.map(i => i.palavra)), 'de')
    expect(r).toMatchObject({ estimativa: 0, nivel: 'A1', duvidoso: true, falsasMarcadas: 10 })
  })

  it('tela: convite só nos idiomas com banco; resultado é sugestão, não certificado', () => {
    const base = { cityName: 'Freiburg · Münsterplatz', lang: 'de', visits: 0, hasMemory: false }
    expect(renderStartScreenHtml(base)).toContain('data-start-action="nivelar"')
    expect(renderStartScreenHtml({ ...base, lang: 'ja' })).not.toContain('data-start-action="nivelar"')
    const t = montarTeste(NIVELAMENTO.de, 1)
    const html = renderNivelamentoHtml(t, new Set([t[0].palavra]), 'de')
    expect(html.match(/data-niv="/g)).toHaveLength(50)
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('Pronto (1 marcada)')
    expect(html).not.toContain('data-l=')
    const res = renderResultadoNivelamentoHtml({ estimativa: 2000, nivel: 'A2', duvidoso: false, falsasMarcadas: 0 }, 'de')
    expect(res).toContain('Sugestão: começar em A2')
    expect(res).toContain('não um certificado')
    expect(res.match(/data-l="/g)).toHaveLength(3)
    expect(res).toContain('class="on" data-l="A2"')
  })
})
