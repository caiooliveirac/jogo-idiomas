import { describe, expect, it } from 'vitest'
import { firstStrongDir, hasRtlScript, rotuloDir, rtlAttr } from './direcao-texto.ts'
import { isRtlLang, langDisplayName, speechLang } from './pedagogia-bridge.ts'
import { renderFala } from './conversa-livre.ts'
import { diaNoIdioma } from './painel.ts'

describe('metadados árabes', () => {
  it.each(['ar', 'arz', 'ar-EG', 'ar-SA', 'arz-EG'])('%s é RTL', lang => expect(isRtlLang(lang)).toBe(true))
  it.each(['de', 'fr', 'ja', 'zh', 'arbitrary'])('%s não é RTL', lang => expect(isRtlLang(lang)).toBe(false))
  it('nomes, reconhecimento de voz e dia da semana', () => {
    expect(langDisplayName('arz')).toBe('árabe egípcio')
    expect(langDisplayName('ar')).toBe('árabe')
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

describe('helpers puros de direção', () => {
  it('rtlAttr só para árabe', () => {
    expect(rtlAttr('arz')).toBe(' dir="rtl"')
    expect(rtlAttr('ar-EG')).toBe(' dir="rtl"')
    for (const l of ['de', 'fr', 'ja', 'zh', '', undefined]) expect(rtlAttr(l)).toBe('')
  })
  it('hasRtlScript e firstStrongDir em placas mistas', () => {
    expect(hasRtlScript('قهوة')).toBe(true)
    expect(hasRtlScript('Café الفيشاوي')).toBe(true)
    expect(hasRtlScript('Münsterplatz')).toBe(false)
    expect(hasRtlScript('京都')).toBe(false)
    expect(firstStrongDir('🚉 القاهرة')).toBe('rtl')
    expect(firstStrongDir('Café الفيشاوي')).toBe('ltr')
    expect(firstStrongDir('🚉 123')).toBeNull()
  })
  it('rotuloDir decide pelo texto e usa o idioma da cidade quando é RTL', () => {
    expect(rotuloDir('سبيل كتخدا', 'arz')).toEqual({ dir: 'rtl', lang: 'arz' })
    expect(rotuloDir('سبيل كتخدا', 'ja')).toEqual({ dir: 'rtl', lang: 'ar' })
    expect(rotuloDir('Qalawun', 'arz')).toEqual({})
    expect(rotuloDir('Bächle', 'de')).toEqual({})
  })
  it('speechLang e nomes coerentes para os outros idiomas', () => {
    expect(speechLang('de')).toBe('de-DE')
    expect(speechLang('ja')).toBe('ja-JP')
    expect(speechLang(' ARZ ')).toBe('ar-EG')
    expect(langDisplayName('ar')).toBe('árabe')
    expect(langDisplayName('de')).toBe('alemão')
  })
})
