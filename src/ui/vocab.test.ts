import { describe, expect, it, vi } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { newGame, consultWord, saveWordInGame, step, sayFree } from '../core/game.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { savedWords } from './pedagogia-bridge.ts'
import {
  computeVocabPlacement, createVocabController, opcoesDePalpite, renderVocabPanel,
  renderVocabText, termoHtml, type VocabPanelView,
} from './vocab.ts'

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
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 })
    const store = g.state.vocab
    const first = saveWordInGame(g, 'die Tüte', 'desafio', 'Möchten Sie eine Tüte?')
    expect(first.saved).toBe(true)
    expect(savedWords(store, 'de')).toHaveLength(1)
    const second = saveWordInGame(g, '  TÜTE  ', 'desafio', 'Möchten Sie eine Tüte?')
    expect(second).toBe(first)
    expect(savedWords(store, 'de')).toHaveLength(1)
    const html = renderVocabPanel({
      term: second.termo,
      pt: second.pt,
      context: second.encontros.at(-1)!.contexto,
      lang: 'de',
      gloss: 'toque',
      translationRevealed: true,
      hasAudio: false,
      saved: second.saved,
      duplicateNotice: true,
      assistedLookups: 1,
      retrievals: 0,
    })
    expect(html).toContain('Já está na sua lista')
    expect(html).toContain('role="status"')
  })

  it('abrir o painel registra reconhecimento assistido, nunca recuperação genuína', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 })
    g.state.player = { ...freiburgMapa.anchors.hug }
    step(g, 0.1)
    const entry = consultWord(g, 'Laugenstange', 'desafio', 'Laugenstangen')
    expect(entry.recuperacoes).toBe(0)
    expect(entry.reconhecimentos).toBe(1)
    expect(entry.saved).toBe(false)
    expect(g.state.profile.de.vocabulario.demonstrado).toBe(0)
    expect(g.state.profile.de.vocabulario.exposicao).toBe(1)
    sayFree(g, 'Ich möchte eine Laugenstange.')
    expect(g.state.profile.de.escrita.demonstrado).toBe(0)
    expect(entry.recuperacoes).toBe(0)
    expect(entry.intervaloDias).toBe(0)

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

describe('palpite antes da tradução (P-41) e cor do artigo (P-43)', () => {
  const tuete = freiburg.lexicon.find(w => w.de === 'die Tüte')!
  const base: VocabPanelView = {
    term: 'die Tüte', pt: 'o saquinho', context: 'Möchten Sie eine Tüte?', contextPt: 'O senhor quer um saquinho?', lang: 'de',
    gloss: 'toque', translationRevealed: false, hasAudio: false, saved: false, duplicateNotice: false, assistedLookups: 1, retrievals: 0,
  }

  it('monta três sentidos com o certo entre eles, sem repetir, e muda a ordem a cada consulta', () => {
    const g = opcoesDePalpite(tuete, freiburg.lexicon, 0)!
    expect(g.options).toHaveLength(3)
    expect(new Set(g.options).size).toBe(3)
    expect(g.options[g.correct]).toBe('o saquinho')
    expect(g.chosen).toBeNull()
    // Distratores da mesma classe: outros substantivos com artigo.
    const outros = g.options.filter((_, i) => i !== g.correct)
    for (const pt of outros) expect(/^(der|die|das)\s/.test(freiburg.lexicon.find(w => w.pt === pt)!.de)).toBe(true)
    const ordens = new Set([0, 1, 2, 3, 4, 5, 6, 7].map(n => opcoesDePalpite(tuete, freiburg.lexicon, n)!.options.join('|')))
    expect(ordens.size).toBeGreaterThan(1)
    expect(opcoesDePalpite(tuete, [tuete], 0)).toBeNull()
  })

  it('com palpite pendente mostra a frase e as opções, esconde a tradução e deixa pular', () => {
    const html = renderVocabPanel({ ...base, guess: { options: ['a grade', 'o saquinho', 'a vela'], correct: 1, chosen: null } })
    expect(html).toContain('O que você acha que é?')
    expect(html.match(/data-vocab-action="guess"/g)).toHaveLength(3)
    expect(html).toContain('Möchten Sie eine Tüte?')
    expect(html).not.toContain('class="vocab-pt"')
    expect(html).not.toContain('O senhor quer um saquinho?')
    expect(html).toContain('data-vocab-action="reveal"')
    expect(html).toContain('>Ver tradução</button>')
    const b1 = renderVocabPanel({ ...base, gloss: 'ajuda', guess: { options: ['a grade', 'o saquinho', 'a vela'], correct: 1, chosen: null } })
    expect(b1).toContain('Ver tradução (conta como ajuda)')
  })

  it('depois do palpite mostra a tradução com o veredito, certo ou quase', () => {
    const certo = renderVocabPanel({ ...base, translationRevealed: true, guess: { options: ['a grade', 'o saquinho', 'a vela'], correct: 1, chosen: 1 } })
    expect(certo).toContain('Isso mesmo!')
    expect(certo).toContain('<p class="vocab-pt">o saquinho</p>')
    expect(certo).not.toContain('data-vocab-action="guess"')
    const quase = renderVocabPanel({ ...base, translationRevealed: true, guess: { options: ['a grade', 'o saquinho', 'a vela'], correct: 1, chosen: 0 } })
    expect(quase).toContain('Quase. Aqui quer dizer:')
    expect(quase).toContain('<p class="vocab-pt">o saquinho</p>')
  })

  it('sem palpite o painel de A2 continua mostrando a tradução ao abrir', () => {
    const html = renderVocabPanel({ ...base, translationRevealed: true })
    expect(html).toContain('<p class="vocab-pt">o saquinho</p>')
    expect(html).not.toContain('O que você acha que é?')
  })

  it('pinta o artigo alemão e deixa os outros idiomas como estão', () => {
    expect(termoHtml('die Tüte', 'de')).toBe('<span class="art art-die">die</span> Tüte')
    expect(termoHtml('der Papa / der Opa', 'de')).toBe('<span class="art art-der">der</span> Papa / <span class="art art-der">der</span> Opa')
    expect(termoHtml('danke', 'de')).toBe('danke')
    expect(termoHtml('la gare', 'fr')).toBe('la gare')
    expect(termoHtml('das <b>', 'de')).toBe('<span class="art art-das">das</span> &lt;b&gt;')
    expect(renderVocabPanel({ ...base, translationRevealed: true })).toContain('<span class="art art-die">die</span> Tüte')
  })
})

it('vocabulário árabe: somente termo e contexto têm RTL', () => {
  const html = renderVocabPanel({ term: 'أهلا', pt: 'Olá', context: 'أهلا بيك', contextPt: 'Bem-vindo',
    lang: 'arz', gloss: 'sempre', translationRevealed: true, hasAudio: false, saved: false,
    duplicateNotice: false, assistedLookups: 0, retrievals: 0 })
  expect(html).toContain('class="vocab-termo" lang="arz" dir="rtl">أهلا')
  expect(html).toContain('class="vocab-contexto" lang="arz" dir="rtl">أهلا بيك')
  expect(html).toContain('<p class="vocab-pt">Olá</p>')
  expect(html).toContain('<p class="vocab-contexto-pt">Bem-vindo</p>')
})

describe('posicionamento de #vocab-painel sem cobrir a fala sendo lida (#752)', () => {
  it('390×844 e 1440×900 com #dialogo na base: abre no topo acima da fala sem sobreposição', () => {
    for (const [vh, panelTop, speechTop, speechBottom] of [
      [844, 390, 440, 500],
      [900, 420, 470, 530],
    ] as const) {
      const pos = computeVocabPlacement({
        viewportHeight: vh,
        anchorRect: { top: speechTop, bottom: speechBottom },
        panelRect: { top: panelTop, bottom: vh - 12 },
      })
      expect(pos.side).toBe('top')
      expect((pos.top ?? 0) + pos.maxHeight).toBeLessThanOrEqual(speechTop - 8)
      expect((pos.top ?? 0) + pos.maxHeight).toBeLessThanOrEqual(panelTop - 8)
    }
  })

  it('fala na metade superior da tela (ex.: conversa livre expandida): abre na base sem cobrir a fala', () => {
    const pos = computeVocabPlacement({
      viewportHeight: 844,
      anchorRect: { top: 84, bottom: 150 },
      panelRect: { top: 20, bottom: 832 },
    })
    expect(pos.side).toBe('bottom')
    const panelTopEdge = 844 - (pos.bottom ?? 12) - pos.maxHeight
    expect(panelTopEdge).toBeGreaterThanOrEqual(150 + 8)
  })

  it('sem anchorRect explícito, posiciona no hemisfério oposto ao painel ativo (#dialogo ou .cl)', () => {
    const dialogoBase = computeVocabPlacement({
      viewportHeight: 844,
      panelRect: { top: 410, bottom: 832 },
    })
    expect(dialogoBase.side).toBe('top')
    expect((dialogoBase.top ?? 0) + dialogoBase.maxHeight).toBeLessThanOrEqual(410 - 8)

    const painelTopo = computeVocabPlacement({
      viewportHeight: 844,
      panelRect: { top: 20, bottom: 300 },
    })
    expect(painelTopo.side).toBe('bottom')
    expect(844 - (painelTopo.bottom ?? 12) - painelTopo.maxHeight).toBeGreaterThanOrEqual(300 + 8)
  })

  it('createVocabController aplica posicionamento sem sobrepor a fala e limpa estilos ao fechar', () => {
    const container = {
      hidden: true,
      innerHTML: '',
      dataset: {} as Record<string, string>,
      style: { top: '', bottom: '', maxHeight: '' },
      querySelector: () => null,
      querySelectorAll: () => [],
    } as unknown as HTMLElement

    const speechEl = {
      getBoundingClientRect: () => ({ top: 80, bottom: 145, left: 16, right: 360, height: 65, width: 344 }),
    } as unknown as HTMLElement
    const btnEl = {
      closest: () => speechEl,
      getBoundingClientRect: () => ({ top: 90, bottom: 120, left: 40, right: 110, height: 30, width: 70 }),
    } as unknown as HTMLElement

    vi.stubGlobal('window', { innerHeight: 844 })
    vi.stubGlobal('document', { activeElement: null, querySelector: () => null })
    try {
      const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
      const word = freiburg.lexicon[0]
      const ctrl = createVocabController({
        container,
        onPlayAudio() {},
        onLookup: () => consultWord(g, word.de, 'dialogo', 'Mein Boot!'),
        onSave: () => ({ entry: saveWordInGame(g, word.de, 'dialogo', 'Mein Boot!'), duplicate: false }),
      })
      ctrl.open({
        word, lang: 'de', gloss: 'sempre', context: 'Mein Boot!', hasAudio: false, fonte: 'dialogo', anchorEl: btnEl,
      })
      expect(ctrl.isOpen()).toBe(true)
      expect(container.dataset.posicao).toBe('bottom')
      expect(container.style.top).toBe('auto')
      expect(Number.parseInt(container.style.maxHeight, 10)).toBeGreaterThan(100)
      const topDoPainel = 844 - Number.parseInt(container.style.bottom, 10) - Number.parseInt(container.style.maxHeight, 10)
      expect(topDoPainel).toBeGreaterThanOrEqual(145 + 8)

      ctrl.close()
      expect(ctrl.isOpen()).toBe(false)
      expect(container.dataset.posicao).toBeUndefined()
      expect(container.style.maxHeight).toBe('')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
