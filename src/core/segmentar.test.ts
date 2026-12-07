import { describe, expect, it } from 'vitest'
import { palavras } from './lexico.ts'
import { matchChoice } from './game.ts'
import { segmentar } from './segmentar.ts'
import type { Choice } from './types.ts'

describe('japonês e mandarim sem espaço entre palavras', () => {
  it('a régua conta palavras em japonês pelo Intl.Segmenter', () => {
    const p = palavras('ここは、わたしのこうぼうです。', 'ja')
    expect(p.length).toBeGreaterThanOrEqual(4)
    expect(p).toContain('わたし')
  })

  it('segmentar suporta locale zh e conta palavras em mandarim', () => {
    const p = segmentar('你叫什么名字？我是巴西人。', 'zh')
    expect(p).toContain('什么')
    expect(p).toContain('名字')
    expect(p).toContain('巴西')
    expect(palavras('早上好！谢谢你。', 'zh')).toContain('谢谢')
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

  it('resposta livre em mandarim ignora partículas básicas e casa com a opção certa', () => {
    const choices: Choice[] = [
      { de: '我要一个肉夹馍。', pt: 'Eu quero um ròujiāmó.', ok: true },
      { de: '可以扫码吗？', pt: 'Posso pagar por QR code?', ok: true, info: true },
      { de: '对不起！', pt: 'Desculpe!', ok: false },
    ]
    expect(matchChoice('我要肉夹馍吧', choices, 'zh')?.pt).toBe('Eu quero um ròujiāmó.')
    expect(matchChoice('可以扫码', choices, 'zh')?.pt).toBe('Posso pagar por QR code?')
    expect(matchChoice('对不起啊', choices, 'zh')?.pt).toBe('Desculpe!')
  })
})
