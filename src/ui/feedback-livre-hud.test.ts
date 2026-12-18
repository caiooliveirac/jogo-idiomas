// O HUD mostra o feedback corretivo da resposta livre (src/core/game.ts › sayFree → state.feedbackLivre).
import { describe, expect, it } from 'vitest'
import { newGame, openDialogNode } from '../core/game.ts'
import { renderDialogHtml } from './hud.ts'
import { cidadeSintetica, mapaSintetico } from './cidade-sintetica.fixture.ts'

function dialogo() {
  const g = newGame(cidadeSintetica, mapaSintetico, 'A1', { now: 1000 })
  expect(openDialogNode(g, 'zia_oi', 'zia')).toBe(true)
  return g
}

describe('renderDialogHtml › feedback corretivo', () => {
  it('sem feedback não há parágrafo', () => {
    expect(renderDialogHtml(dialogo())).not.toContain('feedback-corretivo')
  })

  it('1ª tentativa: só a pista, sem modelo', () => {
    const g = dialogo()
    g.state.feedbackLivre = { tipo: 'ortografia-ou-acento', prompt: 'Quase: confira a grafia — uma letra difere.' }
    const html = renderDialogHtml(g)
    expect(html).toContain('<p class="ajuda feedback-corretivo" role="status" data-desvio="ortografia-ou-acento">Quase: confira a grafia — uma letra difere.</p>')
    expect(html).not.toContain('Modelo:')
  })

  it('recast: mostra o modelo e escapa o texto', () => {
    const g = dialogo()
    g.state.feedbackLivre = { tipo: 'artigo-ou-genero', prompt: 'Entendi. <b>x</b>', reformulacao: '¡Hola!', entendeu: true }
    const html = renderDialogHtml(g)
    expect(html).toContain('Entendi. &lt;b&gt;x&lt;/b&gt; Modelo: ¡Hola!</p>')
    expect(html).not.toContain('<b>x</b>')
  })

  it('a ponte em português tem prioridade: o feedback não aparece junto', () => {
    const g = dialogo()
    g.state.feedbackLivre = { tipo: 'palavra-faltante', prompt: 'Falta uma palavra importante na frase.' }
    g.state.pontePt = true
    const html = renderDialogHtml(g)
    expect(html).toContain('ponte-pt')
    expect(html).not.toContain('feedback-corretivo')
  })
})
