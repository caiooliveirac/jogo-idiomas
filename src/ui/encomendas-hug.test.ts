import { describe, expect, it } from 'vitest'
import { ORDERS, orderById } from '../content/encomendas/index.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourg } from '../content/strasbourg.ts'
import {
  chooseOption,
  confirmReturn,
  inspectOption,
  startOrder,
} from '../core/encomendas.ts'
import { newGame } from '../core/game.ts'
import {
  renderOrderArtworkSvg,
  renderOrderPanelHtml,
  renderOrdersListHtml,
} from './encomendas.ts'

const hugOrder = orderById('hug-padaria')!
const cityNames = { freiburg: freiburg.name, strasbourg: strasbourg.name }

describe('UI da encomenda na padaria da Frau Hug (HTML/SVG puro sem navegador)', () => {
  it('renderiza ilustrações SVG locais distintas para levar vs. servir ali', () => {
    const svgLevar = renderOrderArtworkSvg(hugOrder.options[0].artwork)
    const svgServir = renderOrderArtworkSvg(hugOrder.options[1].artwork)

    expect(svgLevar).toContain('<svg class="encomenda-svg"')
    expect(svgLevar).toContain('role="img"')
    expect(svgLevar).toContain('saquinho de papel')
    expect(svgServir).toContain('<svg class="encomenda-svg"')
    expect(svgServir).toContain('pratinho de porcelana')
    expect(svgLevar).not.toBe(svgServir)
  })

  it('oferece avanço direto da pista ao balcão no mesmo ponto e lista ambas as encomendas em Freiburg', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    startOrder(g, hugOrder, { variantId: 'pedido-levar' })

    const clueHtml = renderOrderPanelHtml({
      order: hugOrder,
      progress: g.state.orders['hug-padaria'],
      level: 'A2',
      gloss: 'toque',
      mode: 'clue',
      currentCityId: 'freiburg',
      cityLexicon: freiburg.lexicon,
      cityLang: 'de',
      cityNames,
    })
    expect(clueHtml).toContain('Frau Hug')
    expect(clueHtml).toContain('Bestellzettel')
    expect(clueHtml).toContain('data-order-action="open-counter"')
    expect(clueHtml).toContain('Escolher no balcão')

    const listHtml = renderOrdersListHtml({
      orders: ORDERS,
      progressMap: g.state.orders,
      currentCityId: 'freiburg',
      cityNames,
      standalone: true,
    })
    expect(listHtml).toContain('A edição errada')
    expect(listHtml).toContain('Encomenda na Bäckerei Hug')
    expect(listHtml).toContain('Bäckerei Hug · Encomenda')
  })

  it('diferencia A1 (SVG + tradução visível), A2 (legenda curta) e B1 (descrição sob inspeção sem SVG/tradução aberta)', () => {
    // A1: desenho SVG + tradução sempre visível, posições fixas [0, 1]
    const gA1 = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    startOrder(gA1, hugOrder, { variantId: 'pedido-levar' })
    const htmlA1 = renderOrderPanelHtml({
      order: hugOrder,
      progress: gA1.state.orders['hug-padaria'],
      level: 'A1',
      gloss: 'sempre',
      mode: 'counter',
      currentCityId: 'freiburg',
      cityLexicon: freiburg.lexicon,
      cityLang: 'de',
      cityNames,
    })
    expect(htmlA1).toContain('<svg class="encomenda-svg"')
    expect(htmlA1).toContain('Bestellung · Bäckerei Hug')
    expect(htmlA1).toContain('saquinho de papel dobrado e lacrado')
    expect(htmlA1).toContain('pratinho com guardanapo')
    expect(htmlA1).not.toContain('data-order-action="reveal-gloss"')
    expect(htmlA1.indexOf('data-option-id="embrulho-levar"')).toBeLessThan(htmlA1.indexOf('data-option-id="embrulho-servir"'))
    expect(htmlA1).toContain('class="vocab-alvo alvo-toque"')

    // A2: sem SVG, legenda curta em alemão, tradução sob toque
    const gA2 = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    startOrder(gA2, hugOrder, { variantId: 'pedido-levar' })
    const htmlA2 = renderOrderPanelHtml({
      order: hugOrder,
      progress: gA2.state.orders['hug-padaria'],
      level: 'A2',
      gloss: 'toque',
      mode: 'counter',
      currentCityId: 'freiburg',
      cityLexicon: freiburg.lexicon,
      cityLang: 'de',
      cityNames,
    })
    expect(htmlA2).not.toContain('<svg')
    expect(htmlA2).toContain('zum Mitnehmen')
    expect(htmlA2).toContain('zum Hieressen')
    expect(htmlA2).toContain('data-order-action="reveal-gloss"')
    expect(htmlA2).not.toContain('saquinho de papel dobrado e lacrado')

    // B1 antes de inspecionar: sem SVG e sem descrição reveladora
    const gB1 = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(gB1, hugOrder, { variantId: 'pedido-servir' })
    const htmlB1Before = renderOrderPanelHtml({
      order: hugOrder,
      progress: gB1.state.orders['hug-padaria'],
      level: 'B1',
      gloss: 'ajuda',
      mode: 'counter',
      currentCityId: 'freiburg',
      cityLexicon: freiburg.lexicon,
      cityLang: 'de',
      cityNames,
    })
    expect(htmlB1Before).not.toContain('<svg')
    expect(htmlB1Before).not.toContain('Porzellanteller')
    expect(htmlB1Before).not.toContain('roten Siegel')
    expect(htmlB1Before).toContain('Mesmo título por fora')

    // B1 após inspecionar embrulho-servir: descrição textual em alemão sem SVG e sem tradução aberta
    inspectOption(gB1, hugOrder, 'embrulho-servir')
    const htmlB1After = renderOrderPanelHtml({
      order: hugOrder,
      progress: gB1.state.orders['hug-padaria'],
      level: 'B1',
      gloss: 'ajuda',
      mode: 'counter',
      currentCityId: 'freiburg',
      cityLexicon: freiburg.lexicon,
      cityLang: 'de',
      cityNames,
    })
    expect(htmlB1After).not.toContain('<svg')
    expect(htmlB1After).toContain('Porzellanteller')
    expect(htmlB1After).toContain('Serviette')
    expect(htmlB1After).not.toContain('pratinho de porcelana branco')
    expect(htmlB1After).toContain('data-order-action="reveal-gloss"')
  })

  it('exibe consulta ao bilhete inline, banner de engano recuperável em alemão, evidência única em de e botão de testar outro pedido', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(g, hugOrder, { variantId: 'pedido-servir' })
    chooseOption(g, hugOrder, 'embrulho-levar', { audio: { muted: true } }) // engano proposital

    const htmlWrong = renderOrderPanelHtml({
      order: hugOrder,
      progress: g.state.orders['hug-padaria'],
      level: 'B1',
      gloss: 'ajuda',
      mode: 'counter',
      currentCityId: 'freiburg',
      cityLexicon: freiburg.lexicon,
      cityLang: 'de',
      cityNames,
      showClueDrawer: true,
    })
    expect(htmlWrong).toContain('Engano recuperável')
    expect(htmlWrong).toContain('Bestellzettel')
    expect(htmlWrong).toContain('Papiertüte')
    expect(htmlWrong).toContain('Porzellanteller')

    // Troca, entrega e conclui
    chooseOption(g, hugOrder, 'embrulho-servir', { audio: { muted: true } })
    confirmReturn(g, hugOrder)

    const htmlDone = renderOrderPanelHtml({
      order: hugOrder,
      progress: g.state.orders['hug-padaria'],
      level: 'B1',
      gloss: 'ajuda',
      mode: 'done',
      currentCityId: 'freiburg',
      cityLexicon: freiburg.lexicon,
      cityLang: 'de',
      cityNames,
      gameForEvidence: g,
    })
    expect(htmlDone).toContain('Corrigido após troca no balcão')
    expect(htmlDone).toContain('data-order-action="next-variant"')
    expect(htmlDone).toContain('Testar outro pedido')
    // Apenas 1 cartão de evidência (clueLang === counterLang === 'de')
    expect(htmlDone.match(/class="evidencia-card/g)?.length).toBe(1)
  })
})
