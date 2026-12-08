// Revisão adversarial (#611) das dicas de estação da t1: naturalidade do francês e coerência com a
// diretriz de viagem gratuita e sem passagem. Cada teste falharia antes da correção.
import { describe, expect, it } from 'vitest'
import { DICAS_VIAGEM } from '../content/dicas-viagem.ts'
import { validarDicasViagem, type CidadeDica } from './dicas-viagem.ts'

const CIDADES: CidadeDica[] = [
  { cityId: 'freiburg', lang: 'de' }, { cityId: 'strasbourg', lang: 'fr' }, { cityId: 'kyoto', lang: 'ja' },
  { cityId: 'cairo', lang: 'arz' }, { cityId: 'xian', lang: 'zh' },
  { cityId: 'dublin', lang: 'en' },
]

describe('revisão das dicas de estação (#611)', () => {
  it('catálogo continua válido (cobertura, romanização, RTL) após a revisão', () => {
    expect(validarDicasViagem(DICAS_VIAGEM, CIDADES)).toEqual([])
    expect(new Set(DICAS_VIAGEM.map(d => d.id)).size).toBe(DICAS_VIAGEM.length)
  })

  it('fr: o anúncio de partida usa "pour Kyoto" (trem PARA Kyoto), não "de Kyoto" (trem DE Kyoto)', () => {
    const d = DICAS_VIAGEM.find(x => x.id === 'fr-a2-quai-deux')!
    expect(d.phrase).toContain('pour Kyoto')
    expect(d.phrase).not.toContain('de Kyoto')
    expect(d.pt).toContain('para Kyoto')
  })

  it('nenhuma dica ensina comprar bilhete/passagem: a viagem é gratuita e sem passagem', () => {
    for (const d of DICAS_VIAGEM) {
      expect(d.pt, `${d.id}: pt`).not.toMatch(/bilhete|passagem/i)
      expect(d.phrase, `${d.id}: frase`).not.toMatch(/Ticket|billet|切符をください|تذكرة|一张票/i)
    }
  })

  it('cada cidade tem uma dica A1 de viagem gratuita no idioma local (substitui o pedido de bilhete)', () => {
    const gratuito: Record<string, RegExp> = { de: /kostenlos/i, fr: /gratuit/i, ja: /無料/, arz: /ببلاش/, zh: /免费/, en: /\bfree\b/i }
    for (const c of CIDADES) {
      const achou = DICAS_VIAGEM.some(d => d.cityId === c.cityId && d.level === 'A1' && gratuito[c.lang].test(d.phrase))
      expect(achou, `${c.cityId}: dica A1 de gratuidade em ${c.lang}`).toBe(true)
    }
  })
})
