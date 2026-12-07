import { describe, expect, it } from 'vitest'
import { palavras } from './lexico.ts'
import { matchChoice } from './game.ts'
import type { Choice } from './types.ts'

describe('japonês sem espaço entre palavras', () => {
  it('a régua conta palavras em japonês pelo Intl.Segmenter', () => {
    const p = palavras('ここは、わたしのこうぼうです。')
    expect(p.length).toBeGreaterThanOrEqual(4)
    expect(p).toContain('わたし')
  })

  it('texto latino continua contado como antes', () => {
    expect(palavras('Bonjour ! Un croissant ?')).toEqual(['bonjour', 'un', 'croissant'])
  })

  it('resposta livre em japonês casa com a opção certa', () => {
    const choices: Choice[] = [
      { de: 'すごいですね！', pt: 'Que incrível!', ok: true },
      { de: 'お寺は、どこですか？', pt: 'Onde fica o templo?', ok: true, info: true },
    ]
    expect(matchChoice('お寺はどこ', choices)?.pt).toBe('Onde fica o templo?')
    expect(matchChoice('すごい', choices)?.pt).toBe('Que incrível!')
  })
})

describe('árabe com espaços', () => {
  it('conta palavras com harakat e pontuação árabe', () => {
    expect(palavras('أَهْلًا، إزيك؟')).toEqual(['أَهْلًا', 'إزيك'])
    expect(palavras('اهلا ازيك')).toEqual(['اهلا', 'ازيك'])
  })
  it('casa escrita com ou sem harakat, hamza, tatweel, maqṣūra e tāʾ marbūṭa', () => {
    const choices: Choice[] = [
      { de: 'أنا مصرية', pt: 'Sou egípcia', ok: true },
      { de: 'إلى البيت', pt: 'Para casa', ok: true },
      { de: 'آه', pt: 'Sim', ok: true },
    ]
    expect(matchChoice('أَنَا مِصْرِيَّة', choices)).toBe(choices[0])
    expect(matchChoice('انا مصريه', choices)).toBe(choices[0])
    expect(matchChoice('إلـى البيت؟', choices)).toBe(choices[1])
    expect(matchChoice('الي البيت', choices)).toBe(choices[1])
    expect(matchChoice('اه', choices)).toBe(choices[2])
    expect(matchChoice('شكرا', choices)).toBeNull()
  })
})
