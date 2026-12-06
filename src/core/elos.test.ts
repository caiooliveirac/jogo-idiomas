import { describe, expect, it } from 'vitest'
import { ELO_PISO, eloDe, flagDeElo, pontosDoElo, proximoElo, somarAoElo } from './elos.ts'
import { choose, has, newGame, openDialogNode, sayFree, step, visibleChoices } from './game.ts'
import { activeInterior, enterInterior, executeInteriorAction, interiorNpcPosition, nearbyInteriorAction } from './interiores.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { emptyLangProfile } from './pedagogia.ts'
import { renderCadernoHtml } from '../ui/ficha.ts'

describe('elos e medalhas (specs/elos-e-conquistas.md)', () => {
  it('elo por pontos de evidência, do Ferro ao Desafiante, com o próximo marco', () => {
    expect(eloDe(0)).toBe('ferro')
    expect(eloDe(ELO_PISO.prata)).toBe('prata')
    expect(eloDe(ELO_PISO.desafiante + 50)).toBe('desafiante')
    expect(proximoElo(9)).toEqual({ elo: 'ouro', faltam: 6 })
    expect(proximoElo(500)).toBeNull()
  })

  it('flags virtuais: elo acumulado por idioma e medalha na coleção', () => {
    const profile = { de: { ...emptyLangProfile(), leitura: { demonstrado: 5, exposicao: 9, ultimo: 0 }, fala: { demonstrado: 4, exposicao: 4, ultimo: 0 } } }
    const hero = { collection: ['medalha-du', 'elo-de-bronze'] }
    // Confirmado (troféu) manda nas flags de tier; a evidência a mais vira `pronto` (há prova esperando).
    expect(flagDeElo({ profile, hero }, 'elo:de:bronze')).toBe(true)
    expect(flagDeElo({ profile, hero }, 'elo:de:prata')).toBe(false)
    expect(flagDeElo({ profile, hero }, 'elo:de:pronto')).toBe(true)
    expect(flagDeElo({ profile, hero: { collection: ['elo-de-bronze', 'elo-de-prata'] } }, 'elo:de:pronto')).toBe(false)
    expect(flagDeElo({ profile, hero }, 'elo:fr:bronze')).toBe(false)
    expect(flagDeElo({ profile, hero }, 'medalha:du')).toBe(true)
    expect(flagDeElo({ profile, hero }, 'medalha:rhein')).toBe(false)
    expect(flagDeElo({ profile, hero }, 'pao:boato')).toBeUndefined()
  })

  it('medalha chega de surpresa quando o feito acontece, e o caderno mostra elo e medalhas', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 9, 9, 0).getTime() }, rpg)
    g.state.flags.push('joris:abschied', 'ana:c1', 'ana:weg')
    const ana = freiburg.npcs.find(n => n.id === 'ana')!
    g.state.player = { x: ana.at.x + 1, z: ana.at.z }
    for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
    expect(g.state.node).toBe('ana_c2')
    expect(g.state.hero.collection).not.toContain('medalha-gastgeber')
    choose(g, visibleChoices(g).find(c => c.de.startsWith('Wer ins Bächle'))!)
    expect(g.state.hero.collection).toContain('medalha-gastgeber')
    expect(g.state.events.some(e => e.kind === 'collect' && e.text.includes('Gastgeber'))).toBe(true)
    const html = renderCadernoHtml(g)
    expect(html).toContain('Elo de alemão: Ferro')
    expect(html).toContain('Gastgeber')
    expect(html).not.toContain('Das Du') // medalha ainda não ganha nunca aparece
  })

  it('o elo sobe só com evidência própria e avisa quando muda', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 9, 9, 0).getTime() }, rpg)
    g.state.profile.de = { ...emptyLangProfile(), leitura: { demonstrado: 2.95, exposicao: 3, ultimo: 0 } }
    const hug = freiburg.npcs.find(n => n.id === 'hug')!
    g.state.player = { x: hug.at.x + 1, z: hug.at.z }
    for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
    const antes = eloDe(2.95)
    expect(g.state.node).toBe('hug_oi') // cena com desafio: só ela gera evidência
    sayFree(g, 'Ich möchte eine Brezel.', 'escrita')
    const depois = eloDe(Object.values(g.state.profile.de).reduce((a, s) => a + s.demonstrado, 0))
    expect(antes).toBe('ferro')
    expect(depois).toBe('bronze') // dizer o pedido com as próprias palavras, sem ajuda, é evidência demonstrada
    // A evidência chegou a Bronze; a confirmação é uma cena com a Frau Hug.
    expect(g.state.events.some(e => e.kind === 'level' && e.text === 'Seu alemão chegou a Bronze: prova com Frau Hug, no balcão da padaria.')).toBe(true)
    expect(has(g.state, 'elo:de:bronze')).toBe(false)
    expect(has(g.state, 'elo:de:pronto')).toBe(true)
  })

  it('elogio dos moradores acompanha o elo: a Hug fala de acordo com o elo atual', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 9, 9, 0).getTime() }, rpg)
    g.state.profile.de = { ...emptyLangProfile(), leitura: { demonstrado: 9, exposicao: 9, ultimo: 0 } }
    g.state.hero.collection.push('elo-de-bronze', 'elo-de-prata')
    const falas = freiburg.dialog.A2.hug_dia.lines.filter(l => l.if && has(g.state, l.if) && String(l.if).includes('elo:'))
    expect(falas.map(l => l.de)).toEqual(['Sie sprechen schon richtig gut Deutsch!'])
  })

  it('prova de elo no balcão: errar dá pista e não rebaixa; acertar confirma um tier com troféu', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 9, 9, 0).getTime() }, rpg)
    g.state.flags.push('padaria')
    g.state.profile.de = { ...emptyLangProfile(), fala: { demonstrado: 9, exposicao: 9, ultimo: 0 } } // evidência de Prata
    enterInterior(g, 'padaria-hug')
    const hug = activeInterior(g)!.npcs.find(n => n.id === 'hug')!
    const p = interiorNpcPosition(hug, g.state.hugWork).pos
    g.state.player = { x: p.x, z: p.z + 0.8 }
    executeInteriorAction(g, nearbyInteriorAction(g)!, { openDialog: r => { openDialogNode(g, r.node, r.speakerId) }, openOrder: () => {}, openInspect: () => {}, exit: () => {} })
    expect(g.state.node).toBe('hug_prova')
    choose(g, visibleChoices(g).find(c => c.de === 'Zwei Euro.')!)
    expect(g.state.node).toBe('hug_prova') // errou: pista, nada perdido
    expect(g.state.hero.collection).not.toContain('elo-de-bronze')
    choose(g, visibleChoices(g).find(c => c.de === 'Ein Euro zehn.')!)
    expect(g.state.hero.collection).toContain('elo-de-bronze')
    expect(g.state.events.some(e => e.text === 'Elo de alemão: Bronze!')).toBe(true)
    expect(has(g.state, 'elo:de:pronto')).toBe(true) // Prata ainda espera: outra prova, outro dia
    expect(renderCadernoHtml(g)).toContain('prova para Prata')
  })

  it('repetir o ritual no mesmo dia real não infla o elo; outro dia, a mesma cena volta a contar', () => {
    const hero: { elo?: { pontos: Record<string, number>; dia?: string; cenas?: string[] } } = {}
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-07', 4)).toBe(true)
    expect(pontosDoElo({ hero }, 'de')).toBe(5) // começa de onde o perfil estava (4) + 1
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-07', 5)).toBe(false) // mesma cena, mesmo dia
    expect(somarAoElo(hero, 'de', 'selin_dia', 1, '2026-12-07', 5)).toBe(true) // outra cena conta
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-08', 6)).toBe(true) // dia seguinte
    expect(pontosDoElo({ hero }, 'de')).toBe(7)
    expect(pontosDoElo({ hero }, 'fr')).toBe(0)
  })
})
