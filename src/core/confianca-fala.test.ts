// Confiança do microfone (#1125): a régua do aviso honesto (src/core/pedagogia.ts › avisoConfiancaFala),
// o repasse de Evidence.confiancaFala na conversa livre (src/core/conversa/ponte.ts › aplicarEvidencias)
// e o aviso no diálogo determinístico (src/core/game.ts › sayFree → state.avisoFala). Nada disso muda crédito.
import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { aplicarEvidencias } from './conversa/ponte.ts'
import type { Evidencia } from './conversa/tipos.ts'
import { newGame, openDialogNode, sayFree, visibleChoices } from './game.ts'
import { avisoConfiancaFala, CONFIANCA_FALA_BAIXA, scoreEvidence } from './pedagogia.ts'

const T0 = Date.UTC(2026, 11, 18, 9)
const OHNE = 'de.gram.preposicao-ohne-acusativo'
const ITENS = CURRICULOS.de.itens

describe('avisoConfiancaFala › régua única do aviso de microfone hesitante', () => {
  it('avisa só entre 0 (exclusivo) e o limiar, sem dar nota de pronúncia', () => {
    const aviso = avisoConfiancaFala(0.42)
    expect(aviso).toMatch(/pouca certeza/)
    expect(aviso).toMatch(/não mede pronúncia/)
    expect(aviso).not.toMatch(/errad|nota|\d/)
    expect(avisoConfiancaFala(CONFIANCA_FALA_BAIXA - 0.01)).toBe(aviso)
  })

  it('sem aviso quando a confiança é alta, ausente, inválida ou 0 (navegador que não informa)', () => {
    for (const v of [CONFIANCA_FALA_BAIXA, 0.9, 1, 1.7, 0, -0.3, undefined, null, Number.NaN, Infinity, '0.3']) {
      expect(avisoConfiancaFala(v)).toBeNull()
    }
  })
})

function evidencia(canal: 'fala' | 'escrita', trecho: string): Evidencia {
  return {
    item: OHNE, nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: T0, onde: 'nico',
    modo: 'autonoma', npc: 'nico', trecho, conversa: 'c-confianca', canal,
  }
}

describe('aplicarEvidencias › confiança do 🎤 na conversa livre', () => {
  const daConversa = (g: ReturnType<typeof newGame>) => g.state.evidence.filter(e => e.challengeId === `conversa:${OHNE}`)

  it('turno falado leva a confiança saneada para a Evidence de fala, sem mudar o crédito', () => {
    const comConfianca = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    aplicarEvidencias(comConfianca, [evidencia('fala', 'Ohne Milch, bitte')], ITENS, T0, { confiancaFala: 0.42 })
    const [ev] = daConversa(comConfianca)
    expect(ev).toMatchObject({ skill: 'fala', modalidade: 'fala-livre', producaoPropria: true, confiancaFala: 0.42 })

    const semConfianca = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    aplicarEvidencias(semConfianca, [evidencia('fala', 'Ohne Milch, bitte')], ITENS, T0)
    const [base] = daConversa(semConfianca)
    expect('confiancaFala' in base).toBe(false)
    // Metadado de diagnóstico: o crédito e o perfil ficam idênticos com ou sem a confiança.
    expect(scoreEvidence(ev)).toEqual(scoreEvidence(base))
    expect(comConfianca.state.profile.de.fala).toEqual(semConfianca.state.profile.de.fala)

    const acima = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    aplicarEvidencias(acima, [evidencia('fala', 'Ohne Milch, bitte')], ITENS, T0, { confiancaFala: 1.7 })
    expect(daConversa(acima)[0].confiancaFala).toBe(1)
  })

  it('turno digitado nunca recebe confiança de voz; valor inválido é omitido', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    aplicarEvidencias(g, [evidencia('escrita', 'Ohne Milch, bitte')], ITENS, T0, { confiancaFala: 0.9 })
    const [escrita] = daConversa(g)
    expect(escrita).toMatchObject({ skill: 'escrita', modalidade: 'escrita-curta' })
    expect('confiancaFala' in escrita).toBe(false)

    const g2 = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    aplicarEvidencias(g2, [evidencia('fala', 'Ohne Milch, bitte')], ITENS, T0, { confiancaFala: Number.NaN })
    expect('confiancaFala' in daConversa(g2)[0]).toBe(false)
  })
})

describe('sayFree › aviso honesto de microfone hesitante no diálogo', () => {
  function balcao() {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: T0 }, rpg)
    const npc = freiburg.npcs.find(n => n.node && n.who && (freiburg.dialog.A1[n.node]?.choices?.length ?? 0) > 0)!
    expect(openDialogNode(g, npc.node!, npc.who!)).toBe(true)
    return g
  }

  it('fala não reconhecida com confiança baixa mostra o aviso; escrita e confiança alta não', () => {
    const g = balcao()
    sayFree(g, 'Blorf quax', 'fala', { confiancaFala: 0.31 })
    expect(g.state.avisoFala).toBe(avisoConfiancaFala(0.31))
    sayFree(g, 'Blorf quax', 'fala', { confiancaFala: 0.93 })
    expect(g.state.avisoFala).toBeNull()
    sayFree(g, 'Blorf quax', 'escrita', { confiancaFala: 0.31 })
    expect(g.state.avisoFala).toBeNull()
  })

  it('resposta aceita com confiança baixa avança e ainda avisa; o próximo nó limpa o aviso', () => {
    const g = balcao()
    const certa = visibleChoices(g).find(c => c.ok && c.next)!
    sayFree(g, certa.de, 'fala', { confiancaFala: 0.5 })
    expect(g.state.node).toBe(certa.next)
    expect(g.state.avisoFala).toBe(avisoConfiancaFala(0.5))
    const seguinte = visibleChoices(g).find(c => c.ok)
    if (seguinte) {
      sayFree(g, seguinte.de, 'escrita')
      expect(g.state.avisoFala ?? null).toBeNull()
    }
  })
})
