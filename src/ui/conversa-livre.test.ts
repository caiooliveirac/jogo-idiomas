// Interface da conversa livre (sem navegador): camadas por idioma; alemão não tem romanização.
import { describe, expect, it } from 'vitest'
import { placeholderDe, renderFala, temRomanizacao, vozDe } from './conversa-livre.ts'

const tudo = { orig: true, rom: true, pt: true }
describe('conversa livre: camadas por idioma', () => {
  it('renderFala omite .cl-rom quando a romanização é vazia (alemão)', () => {
    const h = renderFala({ orig: 'Eine Brezel, bitte!', rom: '', pt: 'Um pretzel, por favor!' }, tudo, 'de')
    expect(h).not.toContain('cl-rom')
    expect(h).toContain('<span class="cl-orig" lang="de">Eine Brezel, bitte!</span>')
    expect(h).toContain('cl-pt')
  })
  it('japonês segue com as três camadas', () => {
    expect(renderFala({ orig: 'こんにちは', rom: 'Konnichiwa', pt: 'Olá' }, tudo, 'ja')).toContain('<span class="cl-rom">Konnichiwa</span>')
  })
  it('alemão: sem botão de romanização, placeholder e voz de-DE; ja/zh/arz como antes', () => {
    expect(temRomanizacao('de')).toBe(false)
    expect(temRomanizacao('ja')).toBe(true)
    expect(placeholderDe('de')).toBe('Escreva em alemão ou português…')
    expect(placeholderDe('ja')).toBe('Escreva em japonês, romaji ou português…')
    expect(placeholderDe('arz')).toBe('Escreva em no idioma, romanização ou português…')
    expect(vozDe('de')).toBe('de-DE')
    expect(vozDe('ja')).toBe('ja-JP')
    expect(vozDe('zh')).toBe('zh-CN')
    expect(vozDe('arz')).toBe('ar-EG')
  })
})
