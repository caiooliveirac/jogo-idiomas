// Interface da conversa livre (sem navegador): camadas por idioma; alemão não tem romanização.
import { describe, expect, it } from 'vitest'
import { placeholderDe, renderClFormHtml, renderFala, renderPerguntarCidadeHtml, temRomanizacao, vozDe } from './conversa-livre.ts'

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
  it('francês (#555): sem romanização, placeholder e voz fr-FR; renderFala sem .cl-rom', () => {
    expect(temRomanizacao('fr')).toBe(false)
    expect(vozDe('fr')).toBe('fr-FR')
    expect(placeholderDe('fr')).toBe('Escreva em francês ou português…')
    const h = renderFala({ orig: 'Un croissant, s’il vous plaît !', rom: '', pt: 'Um croissant, por favor!' }, tudo, 'fr')
    expect(h).not.toContain('cl-rom')
    expect(h).toContain('<span class="cl-orig" lang="fr">Un croissant, s’il vous plaît !</span>')
    expect(h).toContain('cl-pt')
  })
  it('alemão: sem botão de romanização, placeholder e voz de-DE; ja/zh/arz como antes', () => {
    expect(temRomanizacao('de')).toBe(false)
    expect(temRomanizacao('ja')).toBe(true)
    expect(placeholderDe('de')).toBe('Escreva em alemão ou português…')
    expect(placeholderDe('ja')).toBe('Escreva em japonês, romaji ou português…')
    expect(placeholderDe('arz')).toBe('Escreva em árabe egípcio, transliteração ou português…')
    expect(vozDe('de')).toBe('de-DE')
    expect(vozDe('ja')).toBe('ja-JP')
    expect(vozDe('zh')).toBe('zh-CN')
    expect(vozDe('arz')).toBe('ar-EG')
  })
  it('placeholder sem erro de português em nenhum idioma ("em no idioma" não existe)', () => {
    for (const lang of ['de', 'ja', 'zh', 'arz', 'ar', 'fr', 'xx']) {
      expect(placeholderDe(lang), lang).not.toMatch(/em no idioma/)
      expect(placeholderDe(lang), lang).toMatch(/^Escreva em .+ ou português…$/)
    }
    expect(placeholderDe('ar')).toBe('Escreva em árabe, transliteração ou português…')
    expect(placeholderDe('xx')).toBe('Escreva em outro idioma ou português…')
  })
})

describe('conversa livre: 🎤 e "Perguntar sobre a cidade" (#612)', () => {
  it('o formulário ganha 🎤 (idioma da cidade ou PT) sem mudar placeholder nem direção', () => {
    for (const lang of ['ja', 'zh', 'arz', 'de', 'fr']) {
      const html = renderClFormHtml(lang)
      expect(html).toContain(`placeholder="${placeholderDe(lang)}"`)
      expect(html).toContain('class="cl-mic alvo-toque" data-voz-mic aria-pressed="false"')
      expect(html).toContain('/<span lang="pt">PT</span>')
      expect(html).toContain('<button type="submit" class="alvo-toque" aria-label="enviar">➤</button>')
    }
    expect(renderClFormHtml('arz')).toContain('lang="arz" dir="rtl"')
    const sem = renderClFormHtml('de', { suportado: false, idioma: 'alvo' })
    expect(sem).toContain('Voz indisponível neste navegador')
    expect(sem).not.toContain('cl-voz-idioma')
  })

  it('bloco retrátil com perguntas canônicas, escapando o perfil', () => {
    const html = renderPerguntarCidadeHtml({ npcId: 'k', npcName: '<b>x</b>', npcTone: 'calma', npcLimits: 'chá', lang: 'ja', level: 'A1', suggestions: [] }, true)
    expect(html).toContain('<details class="cl-perguntar" open>')
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;')
    expect(html).toContain('<b>Limites</b> chá')
    expect(html).toContain('class="npc-ask-mic alvo-toque"')
  })
})
