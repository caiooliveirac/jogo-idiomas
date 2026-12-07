import { describe, expect, it } from 'vitest'
import { isRtlLang, langDisplayName, speechLang } from './pedagogia-bridge.ts'
import { renderFala } from './conversa-livre.ts'
import { diaNoIdioma } from './painel.ts'

describe('metadados árabes', () => {
  it.each(['ar', 'arz', 'ar-EG', 'ar-SA', 'arz-EG'])('%s é RTL', lang => expect(isRtlLang(lang)).toBe(true))
  it.each(['de', 'fr', 'ja', 'zh', 'arbitrary'])('%s não é RTL', lang => expect(isRtlLang(lang)).toBe(false))
  it('nomes, reconhecimento de voz e dia da semana', () => {
    expect(langDisplayName('arz')).toBe('árabe egípcio')
    expect(langDisplayName('ar')).toBe('árabe padrão')
    expect(speechLang('arz')).toBe('ar-EG')
    expect(speechLang('ar')).toBe('ar-EG')
    expect(diaNoIdioma('dom', 'arz')).toBe('الأحد')
  })
  it('conversa livre: original RTL sem inverter romanização ou tradução', () => {
    const f = { orig: 'أهلا', rom: 'ahlan', pt: 'Olá' }
    const cam = { orig: true, rom: true, pt: true }
    expect(renderFala(f, cam, 'arz')).toBe('<span class="cl-orig" lang="arz" dir="rtl">أهلا</span><span class="cl-rom">ahlan</span><span class="cl-pt">Olá</span>')
    expect(renderFala(f, cam, 'ja')).not.toContain('dir="rtl"')
  })
})
