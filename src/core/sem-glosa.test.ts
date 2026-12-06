import { describe, expect, it } from 'vitest'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { pontosDemonstrados } from './elos.ts'
import { choose, glossAgora, newGame, openDialogNode, sayFree, visibleChoices } from './game.ts'
import { renderDialogHtml } from '../ui/hud.ts'
import { DAY_MS, emptyVocabStore, saveWord } from './vocab.ts'

const agora = new Date(2026, 11, 7, 10, 0).getTime()
const entrar = (nivel: 'A1' | 'A2' | 'B1') => {
  const g = newGame(freiburg, freiburgMapa, nivel, { now: agora })
  expect(openDialogNode(g, 'hug_dia', 'hug')).toBe(true)
  const convite = visibleChoices(g).find(c => c.next === 'hug_ohne')!
  choose(g, convite)
  expect(g.state.node).toBe('hug_ohne')
  return g
}

describe('cena sem tradução (semGlosa)', () => {
  it('no A1 o ritual mostra a tradução; a cena sem ajuda esconde e passa a valer o regime do A2', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: agora })
    openDialogNode(g, 'hug_dia', 'hug')
    expect(glossAgora(g)).toBe('sempre')
    expect(renderDialogHtml(g)).toContain('<span class="pt">')
    choose(g, visibleChoices(g).find(c => c.next === 'hug_ohne')!)
    expect(glossAgora(g)).toBe('toque')
    const html = renderDialogHtml(g)
    expect(html).not.toContain('<span class="pt">')
    expect(html).toContain('class="glosa"')
    // A pergunta não entrega a palavra, e nenhuma resposta na tela a mostra.
    expect(g.state.shown.some(l => /Tüte/.test(l.de))).toBe(false)
    expect(visibleChoices(g).some(c => /Tüte/.test(c.de))).toBe(false)
  })

  it('no A1, dizer a frase inteira sem ajuda conta para o elo: fala e a palavra lembrada', () => {
    const g = entrar('A1')
    expect(pontosDemonstrados(g.state.profile, 'de')).toBe(0)
    sayFree(g, 'Eine Tüte, bitte.', 'fala')
    const p = g.state.profile.de
    expect(p.fala.demonstrado).toBe(1)
    expect(p.vocabulario.demonstrado).toBe(1)
    expect(g.state.vocab.entries['de:tüte'].recuperacoes).toBe(1)
    expect(g.state.phase).toBe('explorar')
  })

  it('tocar na resposta com lacuna ou dizer que esqueceu fecha a compra sem contar como demonstração', () => {
    for (const texto of ['Eine …, bitte.', 'Ich weiß es nicht mehr.']) {
      const g = entrar('A1')
      choose(g, visibleChoices(g).find(c => c.de === texto)!)
      expect(pontosDemonstrados(g.state.profile, 'de')).toBe(0)
      expect(g.state.phase).toBe('explorar')
      expect(JSON.stringify(g.state.hero)).toContain('brezel')
    }
  })

  it('errar antes tira o crédito da primeira tentativa, sem travar', () => {
    const g = entrar('A2')
    choose(g, visibleChoices(g).find(c => !c.ok)!)
    sayFree(g, 'Ich brauche eine Tüte.')
    expect(g.state.profile.de.escrita.demonstrado).toBe(0)
    expect(g.state.phase).toBe('explorar')
  })

  it('o convite some no dia em que a Tüte acabou de voltar na fala da Frau Hug', () => {
    const vocab = emptyVocabStore()
    saveWord(vocab, { lang: 'de', termo: 'die Tüte', pt: 'o saquinho', contexto: 'A1 hug_tuete', fonte: 'dialogo', now: agora - 2 * DAY_MS, saved: false })
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: agora, vocab })
    openDialogNode(g, 'hug_dia', 'hug')
    expect(g.state.shown.some(l => /Tüte/.test(l.de))).toBe(true)
    expect(visibleChoices(g).some(c => c.next === 'hug_ohne')).toBe(false)
  })
})
