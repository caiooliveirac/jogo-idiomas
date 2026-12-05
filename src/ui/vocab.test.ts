import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { strasbourg } from '../content/strasbourg.ts'
import {
  createProfileStore,
  createVocabStore,
  ensureLangProfile,
  recordLookup,
  recordRetrieval,
  saveWord,
  savedWords,
} from './pedagogia-bridge.ts'
import { renderVocabPanel, renderVocabText } from './vocab.ts'

describe('vocabulário tocável (renderVocabText)', () => {
  it('transforma palavras e expressões do lexicon em botões acessíveis com classe de alvo mínimo', () => {
    const html = renderVocabText('Mein Boot! Noch einmal, bitte — das rote!', freiburg.lexicon, { lineIdx: 0 })
    expect(html).toContain('class="vocab-alvo alvo-toque"')
    expect(html).toContain('data-vocab="das Boot"')
    expect(html).toContain('data-vocab="noch einmal"')
    expect(html).toContain('data-vocab="rot"')
    expect(html).toContain('aria-label="Consultar vocabulário: Boot (das Boot)"')
    expect(html).toContain('data-line="0"')
  })

  it('expande palavras flexionadas e expressões em francês sem quebrar no meio', () => {
    const deHtml = renderVocabText('Die Brezeln sind leider schon aus.', freiburg.lexicon)
    expect(deHtml).toContain('>Brezeln</button>')
    const frHtml = renderVocabText('Un croissant, s’il vous plaît.', strasbourg.lexicon)
    expect(frHtml).toContain('>croissant</button>')
    expect(frHtml).toContain('>s’il vous plaît</button>')
  })

  it('escapa HTML perigoso no texto, no contexto e nos atributos', () => {
    const xssLex = [{ de: '<b>Boot</b>', pt: '"barco"', re: 'Boot' }]
    const html = renderVocabText('<script>alert(1)</script> Mein Boot & "teste"', xssLex, {
      context: '<img src=x onerror=1>',
    })
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('&amp; &quot;teste&quot;')
    expect(html).toContain('data-vocab="&lt;b&gt;Boot&lt;/b&gt;"')
    expect(html).toContain('data-ctx="&lt;img src=x onerror=1&gt;"')
  })
})

describe('painel de vocabulário (renderVocabPanel e serviço)', () => {
  it('em A1 mostra tradução direto; em B1 esconde a tradução até toque extra', () => {
    const a1 = renderVocabPanel({
      term: 'das Boot',
      pt: 'o barco',
      context: 'Mein Boot! Mein Boot!',
      contextPt: 'Meu barco! Meu barco!',
      lang: 'de',
      gloss: 'sempre',
      translationRevealed: true,
      hasAudio: false,
      saved: false,
      duplicateNotice: false,
      assistedLookups: 1,
      retrievals: 0,
    })
    expect(a1).toContain('<p class="vocab-pt">o barco</p>')
    expect(a1).toContain('Meu barco! Meu barco!')
    expect(a1).not.toContain('data-vocab-action="reveal"')

    const b1Closed = renderVocabPanel({
      term: 'das Boot',
      pt: 'o barco',
      context: 'Mein Schiffle ist weggeschwommen!',
      contextPt: 'Meu Schiffle foi embora boiando!',
      lang: 'de',
      gloss: 'ajuda',
      translationRevealed: false,
      hasAudio: false,
      saved: false,
      duplicateNotice: false,
      assistedLookups: 1,
      retrievals: 0,
    })
    expect(b1Closed).toContain('Mein Schiffle ist weggeschwommen!')
    expect(b1Closed).not.toContain('o barco')
    expect(b1Closed).toContain('data-vocab-action="reveal"')
    expect(b1Closed).toContain('conta como ajuda')

    const b1Open = renderVocabPanel({
      term: 'das Boot',
      pt: 'o barco',
      context: 'Mein Schiffle ist weggeschwommen!',
      contextPt: 'Meu Schiffle foi embora boiando!',
      lang: 'de',
      gloss: 'ajuda',
      translationRevealed: true,
      hasAudio: false,
      saved: false,
      duplicateNotice: false,
      assistedLookups: 1,
      retrievals: 0,
    })
    expect(b1Open).toContain('<p class="vocab-pt">o barco</p>')
    expect(b1Open).toContain('conta como assistência')
  })

  it('omite completamente o botão de áudio quando não há mp3 e exibe quando há', () => {
    const noAudio = renderVocabPanel({
      term: 'das Boot',
      pt: 'o barco',
      context: 'Mein Boot!',
      lang: 'de',
      gloss: 'sempre',
      translationRevealed: true,
      hasAudio: false,
      saved: false,
      duplicateNotice: false,
      assistedLookups: 1,
      retrievals: 0,
    })
    expect(noAudio).not.toContain('data-vocab-action="audio"')
    expect(noAudio).not.toContain('vocab-ouvir')

    const withAudio = renderVocabPanel({
      term: 'die Brezel',
      pt: 'o pretzel',
      context: 'Hallo! Ich bin Frau Hug. Eine Brezel?',
      lang: 'de',
      gloss: 'sempre',
      translationRevealed: true,
      hasAudio: true,
      saved: false,
      duplicateNotice: false,
      assistedLookups: 1,
      retrievals: 0,
    })
    expect(withAudio).toContain('data-vocab-action="audio"')
    expect(withAudio).toContain('class="vocab-ouvir alvo-toque"')
    expect(withAudio).toContain('aria-label="Ouvir frase com die Brezel"')
  })

  it('deduplica ao salvar duas vezes e mostra "Já está na sua lista"', () => {
    const store = createVocabStore()
    const word = { de: 'die Tüte', pt: 'o saquinho' }
    const ctx = { context: 'Möchten Sie eine Tüte?' }

    const first = saveWord(store, 'de', word, ctx, 1000)
    expect(first.added).toBe(true)
    expect(first.duplicate).toBe(false)
    expect(savedWords(store, 'de')).toHaveLength(1)

    const second = saveWord(store, 'de', { de: '  DIE TÜTE  ', pt: 'o saquinho' }, ctx, 2000)
    expect(second.added).toBe(false)
    expect(second.duplicate).toBe(true)
    expect(savedWords(store, 'de')).toHaveLength(1)

    const html = renderVocabPanel({
      term: second.entry.term,
      pt: second.entry.pt,
      context: second.entry.context,
      lang: 'de',
      gloss: 'toque',
      translationRevealed: true,
      hasAudio: false,
      saved: second.entry.saved,
      duplicateNotice: second.duplicate,
      assistedLookups: 1,
      retrievals: 0,
    })
    expect(html).toContain('Já está na sua lista')
    expect(html).toContain('role="status"')
  })

  it('abrir o painel registra reconhecimento assistido, nunca recuperação genuína', () => {
    const store = createVocabStore()
    const profile = createProfileStore()
    const word = { de: 'das Boot', pt: 'o barco' }

    const entry = recordLookup(store, 'de', word, { context: 'Mein Boot!' }, profile)
    expect(entry.assistedLookups).toBe(1)
    expect(entry.retrievals).toBe(0)
    expect(ensureLangProfile(profile, 'de').skills.vocabulario.demonstrado).toBe(0)
    expect(ensureLangProfile(profile, 'de').skills.vocabulario.exposicao).toBe(1)

    recordRetrieval(store, 'de', word, 5000, profile)
    expect(entry.retrievals).toBe(1)
    expect(ensureLangProfile(profile, 'de').skills.vocabulario.demonstrado).toBe(1)
  })

  it('escapa conteúdo malicioso dentro do painel e mantém aria-label + alvo-toque', () => {
    const html = renderVocabPanel({
      term: '<script>x</script>',
      pt: '"><img src=x>',
      context: '<b>contexto</b>',
      lang: 'de',
      gloss: 'sempre',
      translationRevealed: true,
      hasAudio: true,
      saved: false,
      duplicateNotice: false,
      assistedLookups: 1,
      retrievals: 0,
    })
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img')
    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-label="Fechar painel de vocabulário"')
    expect(html).toContain('alvo-toque')
  })
})
