// O HUD mostra o feedback corretivo da resposta livre (src/core/game.ts › sayFree → state.feedbackLivre).
import { describe, expect, it } from 'vitest'
import { newGame, openDialogNode, sayFree } from '../core/game.ts'
import { avisoConfiancaFala } from '../core/pedagogia.ts'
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

describe('renderDialogHtml › aviso de microfone hesitante (#1125)', () => {
  it('sem aviso não há parágrafo; com aviso, mostra escapado e sem nota de pronúncia', () => {
    const g = dialogo()
    expect(renderDialogHtml(g)).not.toContain('aviso-fala')
    sayFree(g, 'Blorf quax', 'fala', { confiancaFala: 0.4 })
    const html = renderDialogHtml(g)
    expect(html).toContain(`<p class="ajuda aviso-fala" role="status">${avisoConfiancaFala(0.4)}</p>`)
    g.state.avisoFala = '<i>x</i>'
    expect(renderDialogHtml(g)).toContain('&lt;i&gt;x&lt;/i&gt;')
  })

  it('confiança alta ou resposta digitada não mostram o aviso', () => {
    const g = dialogo()
    sayFree(g, 'Blorf quax', 'fala', { confiancaFala: 0.95 })
    expect(renderDialogHtml(g)).not.toContain('aviso-fala')
    sayFree(g, 'Blorf quax', 'escrita', { confiancaFala: 0.2 })
    expect(renderDialogHtml(g)).not.toContain('aviso-fala')
  })
})
