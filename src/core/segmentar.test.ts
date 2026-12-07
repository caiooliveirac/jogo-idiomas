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
