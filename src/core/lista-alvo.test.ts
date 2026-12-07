import { describe, expect, it } from 'vitest'
import lista from '../content/lista-alvo/de-a1.json'
import { confere, estadoPalavra, entradaDe, filaPratica, opcoesSentido, progressoLista, registrarPratica, type ListaAlvo, type PalavraAlvo } from './lista-alvo.ts'
import { DAY_MS, emptyVocabStore, saveWord, vocabKey } from './vocab.ts'
import { renderPraticaHtml, renderResumoListaHtml } from '../ui/pratica.ts'

const L = lista as ListaAlvo
const achar = (l: string) => L.palavras.find(p => p.l === l)!
const T0 = Date.UTC(2026, 11, 7, 9)

describe('lista-alvo A1 de alemão', () => {
  it('lista A1 de alemão: ~650 palavras únicas, todas com glosa, base gramatical e substantivos com artigo', () => {
    expect(L.palavras.length).toBeGreaterThanOrEqual(600)
    expect(L.palavras.length).toBeLessThanOrEqual(700)
    const chaves = L.palavras.map(p => vocabKey('de', p.l))
    expect(new Set(chaves).size).toBe(chaves.length)
    for (const p of L.palavras) expect(p.pt, p.l).toBeTruthy()
    for (const w of ['ich', 'haben', 'sein', 'und', 'nicht', 'Brot', 'Bahnhof', 'Montag']) expect(achar(w), w).toBeTruthy()
    expect(achar('Brot').a).toBe('das')
    expect(achar('Woche').a).toBe('die')
    expect(L.palavras.filter(p => p.r).length / L.palavras.length).toBeGreaterThan(0.9)
    expect(L.fontes.map(f => f.id)).toContain('wordfreq')
  })

  it('estado da palavra sobe de nova a retida só com recuperações espaçadas, e errar derruba', () => {
    const s = emptyVocabStore()
    const brot = achar('Brot')
    expect(estadoPalavra(entradaDe(s, 'de', brot))).toBe('nova')
    registrarPratica(s, L, brot, 'conhecer', false, T0)
    expect(estadoPalavra(entradaDe(s, 'de', brot))).toBe('vista')
    registrarPratica(s, L, brot, 'reconhecer', true, T0)
    expect(estadoPalavra(entradaDe(s, 'de', brot))).toBe('reconhece')
    registrarPratica(s, L, brot, 'lembrar', true, T0)
    expect(estadoPalavra(entradaDe(s, 'de', brot))).toBe('produz')
    registrarPratica(s, L, brot, 'lembrar', true, T0 + DAY_MS)
    registrarPratica(s, L, brot, 'lembrar', true, T0 + 3 * DAY_MS)
    expect(estadoPalavra(entradaDe(s, 'de', brot))).toBe('retida')
    expect(progressoLista(L, s).por.retida).toBe(1)
    registrarPratica(s, L, brot, 'lembrar', false, T0 + 8 * DAY_MS)
    expect(estadoPalavra(entradaDe(s, 'de', brot))).toBe('reconhece')
  })

  it('"já sei" sozinho não conta nada: só a prova de escrever registra', () => {
    const s = emptyVocabStore()
    registrarPratica(s, L, achar('Tisch'), 'conhecer', true, T0)
    expect(entradaDe(s, 'de', achar('Tisch'))).toBeUndefined()
  })

  it('fila: vencidas primeiro, vistas no jogo antes das novas, novas por frequência, e nada volta antes da hora', () => {
    const s = emptyVocabStore()
    // palavra ouvida num diálogo (game.ts grava encontro sem salvar): entra como vista e vai para "reconhecer"
    saveWord(s, { lang: 'de', termo: 'die Tüte', pt: 'a sacola', contexto: 'A1 hug_oi', fonte: 'dialogo', now: T0, saved: false })
    const haus = achar('Haus')
    registrarPratica(s, L, haus, 'lembrar', false, T0)
    const fila = filaPratica(L, s, T0, 4)
    expect(fila[0]).toEqual({ palavra: haus, tipo: 'lembrar' })
    expect(fila[1]).toEqual({ palavra: achar('Tüte'), tipo: 'reconhecer' })
    expect(fila[2].tipo).toBe('conhecer')
    expect((fila[2].palavra.r ?? 0) <= (fila[3].palavra.r ?? 0)).toBe(true)
    registrarPratica(s, L, haus, 'lembrar', true, T0)
    expect(filaPratica(L, s, T0, 50).some(i => i.palavra === haus)).toBe(false)
    expect(filaPratica(L, s, T0 + DAY_MS, 1)[0].palavra).toBe(haus)
  })

  it('confere aceita artigo, caixa, ss por ß e ae por ä; recusa outra palavra', () => {
    const p = achar('Straße'), k = achar('Käse')
    expect(confere('de', p, 'die Straße')).toBe(true)
    expect(confere('de', p, 'strasse')).toBe(true)
    expect(confere('de', k, 'Kaese')).toBe(true)
    expect(confere('de', k, 'Brot')).toBe(false)
    expect(confere('de', k, '  ')).toBe(false)
  })

  it('flexão do pacote não vale como resposta ("seine" não é "sein"); alternativa curada vale', () => {
    const sein = achar('sein')
    expect(sein.f).toContain('seine')
    expect(confere('de', sein, 'seine')).toBe(false)
    expect(confere('de', sein, 'sein')).toBe(true)
    expect(confere('de', { l: 'Handy', pt: 'celular', alt: ['Mobiltelefon'] }, 'mobiltelefon')).toBe(true)
  })

  it('opções de sentido: três, sem repetir, com a certa no índice dito', () => {
    const p: PalavraAlvo = achar('Apfel')
    const { opcoes, certa } = opcoesSentido(L, p, 42)
    expect(opcoes).toHaveLength(3)
    expect(new Set(opcoes).size).toBe(3)
    expect(opcoes[certa]).toBe(p.pt)
  })

  it('tela: caderno mostra retidas e o botão; cartão novo pergunta "Já sei" e lembrar pede para escrever', () => {
    const s = emptyVocabStore()
    const resumo = renderResumoListaHtml(L, progressoLista(L, s))
    expect(resumo).toContain(`0/${L.palavras.length} retidas`)
    expect(resumo).toContain('data-praticar')
    const novo = renderPraticaHtml(L, { kind: 'cartao', item: { palavra: achar('Brot'), tipo: 'conhecer' }, feito: 0, total: 5 })
    expect(novo).toContain('Já sei')
    expect(novo).toContain('É nova')
    expect(novo).not.toContain('pão')
    const lembrar = renderPraticaHtml(L, { kind: 'cartao', item: { palavra: achar('Brot'), tipo: 'lembrar' }, feito: 1, total: 5 })
    expect(lembrar).toContain('name="r"')
    expect(lembrar).toContain('pão')
  })
})
