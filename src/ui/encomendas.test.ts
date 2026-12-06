import { describe, expect, it } from 'vitest'
import { ORDERS, orderById } from '../content/encomendas/index.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { world } from '../content/world.ts'
import {
  chooseOption,
  confirmReturn,
  inspectOption,
  startOrder,
  type OrderArtwork,
} from '../core/encomendas.ts'
import { newGame } from '../core/game.ts'
import {
  renderOrderArtworkSvg,
  renderOrderPanelHtml,
  renderOrdersListHtml,
} from './encomendas.ts'
import { renderStationHtml } from './trem.ts'

const weberOrder = orderById('weber-alsacia')!
const cityNames = { freiburg: freiburg.name, strasbourg: strasbourg.name }

describe('UI de encomendas (renderizadores puros HTML/SVG sem navegador)', () => {
  it('renderiza gravuras SVG locais seguras e escapa payloads XSS em arte e textos', () => {
    const svgBridge = renderOrderArtworkSvg(weberOrder.options[0].artwork)
    const svgCathedral = renderOrderArtworkSvg(weberOrder.options[1].artwork)
    expect(svgBridge).toContain('<svg')
    expect(svgBridge).toContain('role="img"')
    expect(svgBridge).toContain('ponte')
    expect(svgCathedral).toContain('catedral')

    // Valida whitelist de tags/atributos e escape contra XSS
    const malicious: OrderArtwork = {
      viewBox: '0 0 100 100" onload="alert(1)',
      alt: '<script>alert(1)</script>',
      layers: [
        { kind: 'rect', attrs: { x: 0, y: 0, width: 10, height: 10, fill: 'red" onclick="boom()', onclick: 'bad()' } },
        { kind: 'script' as unknown as 'rect', attrs: { x: 1 } },
      ],
    }
    const safeSvg = renderOrderArtworkSvg(malicious)
    expect(safeSvg).not.toContain('<script>')
    expect(safeSvg).not.toContain('onclick="bad()"')
    expect(safeSvg).not.toContain('onload="alert(1)"')
    expect(safeSvg).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(safeSvg).toContain('viewBox="0 0 180 120"')
  })

  it('diferencia visual e pedagogicamente A1 (SVG + glosa), A2 (legenda curta) e B1 (descrição sob inspeção)', () => {
    const gA1 = newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000 }, rpg)
    startOrder(gA1, weberOrder, { variantId: 'pedido-ponte' })
    const htmlA1 = renderOrderPanelHtml({
      order: weberOrder,
      progress: gA1.state.orders['weber-alsacia'],
      level: 'A1',
      gloss: 'sempre',
      mode: 'counter',
      currentCityId: 'strasbourg',
      cityLexicon: strasbourg.lexicon,
      cityLang: 'fr',
      cityNames,
    })
    // A1: exibe gravura SVG local + tradução sempre visível (sem botão ver tradução)
    expect(htmlA1).toContain('<svg class="encomenda-svg"')
    expect(htmlA1).toContain('Gravura: a ponte sobre o Reno.')
    expect(htmlA1).toContain('Gravura: a catedral e sua torre pontuda.')
    expect(htmlA1).not.toContain('data-order-action="reveal-gloss"')
    // Mesmas posições fixas 0 e 1
    expect(htmlA1.indexOf('data-option-id="edicao-ponte"')).toBeLessThan(htmlA1.indexOf('data-option-id="edicao-catedral"'))
    expect(htmlA1).toContain('class="vocab-alvo alvo-toque"')

    // A2: sem SVG, com legenda curta em francês e tradução sob toque
    const gA2 = newGame(strasbourg, strasbourgMapa, 'A2', { now: 1000 }, rpg)
    startOrder(gA2, weberOrder, { variantId: 'pedido-ponte' })
    const htmlA2 = renderOrderPanelHtml({
      order: weberOrder,
      progress: gA2.state.orders['weber-alsacia'],
      level: 'A2',
      gloss: 'toque',
      mode: 'counter',
      currentCityId: 'strasbourg',
      cityLexicon: strasbourg.lexicon,
      cityLang: 'fr',
      cityNames,
    })
    expect(htmlA2).not.toContain('<svg')
    expect(htmlA2).toContain('le')
    expect(htmlA2).toContain('pont')
    expect(htmlA2).toContain('data-order-action="reveal-gloss"')
    expect(htmlA2).not.toContain('Gravura: a ponte sobre o Reno.')

    // B1 antes de inspecionar: sem SVG e sem legenda/descrição diferenciadora
    const gB1 = newGame(strasbourg, strasbourgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(gB1, weberOrder, { variantId: 'pedido-catedral' })
    const htmlB1Before = renderOrderPanelHtml({
      order: weberOrder,
      progress: gB1.state.orders['weber-alsacia'],
      level: 'B1',
      gloss: 'ajuda',
      mode: 'counter',
      currentCityId: 'strasbourg',
      cityLexicon: strasbourg.lexicon,
      cityLang: 'fr',
      cityNames,
    })
    expect(htmlB1Before).not.toContain('<svg')
    expect(htmlB1Before).not.toContain('trois arches')
    expect(htmlB1Before).not.toContain('rosace centrale')
    expect(htmlB1Before).toContain('Mesmo título por fora')

    // B1 após inspecionar opção 1: revela descrição textual em francês sem SVG e sem tradução aberta
    inspectOption(gB1, weberOrder, 'edicao-catedral')
    const htmlB1After = renderOrderPanelHtml({
      order: weberOrder,
      progress: gB1.state.orders['weber-alsacia'],
      level: 'B1',
      gloss: 'ajuda',
      mode: 'counter',
      currentCityId: 'strasbourg',
      cityLexicon: strasbourg.lexicon,
      cityLang: 'fr',
      cityNames,
    })
    expect(htmlB1After).not.toContain('<svg')
    expect(htmlB1After).toContain('rosace')
    expect(htmlB1After).not.toContain('portal gótico') // tradução ainda oculta
    expect(htmlB1After).toContain('data-order-action="reveal-gloss"')
  })

  it('exibe consulta à carta inline, feedback recuperável de engano, evidências na conclusão e botão de testar outro pedido', () => {
    const g = newGame(strasbourg, strasbourgMapa, 'B1', { now: 1000 }, rpg)
    startOrder(g, weberOrder, { variantId: 'pedido-catedral' })
    chooseOption(g, weberOrder, 'edicao-ponte', { audio: { muted: true } }) // engano proposital

    const htmlWrong = renderOrderPanelHtml({
      order: weberOrder,
      progress: g.state.orders['weber-alsacia'],
      level: 'B1',
      gloss: 'ajuda',
      mode: 'counter',
      currentCityId: 'strasbourg',
      cityNames,
      showClueDrawer: true,
    })
    expect(htmlWrong).toContain('Engano recuperável')
    expect(htmlWrong).toContain('Münster') // carta consultada inline em alemão
    expect(htmlWrong).toContain('cathédrale') // feedback concreto em francês

    // Troca, entrega e conclui
    chooseOption(g, weberOrder, 'edicao-catedral', { audio: { muted: true } })
    confirmReturn(g, weberOrder)

    const htmlDone = renderOrderPanelHtml({
      order: weberOrder,
      progress: g.state.orders['weber-alsacia'],
      level: 'B1',
      gloss: 'ajuda',
      mode: 'done',
      currentCityId: 'freiburg',
      cityNames,
      gameForEvidence: g,
    })
    expect(htmlDone).toContain('Corrigido após troca no balcão')
    expect(htmlDone).toContain('data-order-action="next-variant"')
    expect(htmlDone).toContain('Testar outro pedido')
    expect(htmlDone).toContain('evidencia-card')
  })

  it('escapa HTML dinâmico em falantes, avisos e nomes de cidade', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    startOrder(g, weberOrder, { variantId: 'pedido-ponte' })
    const xss = '<img src=x onerror=alert(1)>'
    const html = renderOrderPanelHtml({
      order: weberOrder,
      progress: g.state.orders['weber-alsacia'],
      level: 'A1',
      gloss: 'sempre',
      mode: 'clue',
      currentCityId: 'freiburg',
      cityNames: { freiburg: xss, strasbourg: xss },
      speakerOverrides: { weber: xss },
      feedbackNotice: xss,
    })
    expect(html).not.toContain(xss)
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })

  it('destaca a pista narrativa da encomenda ativa no painel da estação (#estacao) e na lista de encomendas', () => {
    // Em Freiburg após ler a carta -> estação destaca Strasbourg
    const gFr = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    startOrder(gFr, weberOrder, { variantId: 'pedido-ponte' })
    const stFrHtml = renderStationHtml(gFr, world, ORDERS)
    expect(stFrHtml).toContain('com-pista')
    expect(stFrHtml).toContain('Encomenda literária de Herr Weber')
    expect(stFrHtml).toContain('Maison Kammerzell')

    const listFrHtml = renderOrdersListHtml({
      orders: ORDERS,
      progressMap: gFr.state.orders,
      currentCityId: 'freiburg',
      cityNames,
      standalone: true,
    })
    expect(listFrHtml).toContain('Pista lida')
    expect(listFrHtml).toContain('Ir à estação (Strasbourg)')
    expect(listFrHtml).toContain('Consultar carta')

    // Em Strasbourg após escolher a capa certa -> estação destaca retorno a Freiburg
    const gSt = newGame(strasbourg, strasbourgMapa, 'A2', {
      hero: { ...gFr.state.hero, city: 'strasbourg' },
      orders: gFr.state.orders,
      now: 2000,
    }, rpg)
    chooseOption(gSt, weberOrder, 'edicao-ponte', { audio: { muted: true } })
    const stStHtml = renderStationHtml(gSt, world, ORDERS)
    expect(stStHtml).toContain('com-pista')
    expect(stStHtml).toContain('Retorno para a Buchhandlung Weber')
  })

  it('cobre modos auxiliares (need-clue, delivered-wait-return e encomenda no mesmo ponto)', () => {
    const gSt = newGame(strasbourg, strasbourgMapa, 'A2', { now: 1000 }, rpg)
    const needClueHtml = renderOrderPanelHtml({
      order: weberOrder,
      progress: undefined,
      level: 'A2',
      gloss: 'toque',
      mode: 'need-clue',
      currentCityId: 'strasbourg',
      cityNames,
    })
    expect(needClueHtml).toContain('Ainda falta ler a pista inicial')
    expect(needClueHtml).toContain('data-order-action="goto-station"')

    startOrder(gSt, weberOrder, { variantId: 'pedido-ponte' })
    chooseOption(gSt, weberOrder, 'edicao-ponte', { audio: { muted: true } })
    const waitRetHtml = renderOrderPanelHtml({
      order: weberOrder,
      progress: gSt.state.orders['weber-alsacia'],
      level: 'A2',
      gloss: 'toque',
      mode: 'delivered-wait-return',
      currentCityId: 'strasbourg',
      cityNames,
    })
    expect(waitRetHtml).toContain('voltar a Freiburg')
    expect(waitRetHtml).toContain('data-order-action="goto-station"')

    // Quando cluePoint e counterPoint ficam na mesma coordenada (caso da padaria em t2), oferece avanço direto
    const sameSpot = structuredClone(weberOrder)
    sameSpot.counterPoint = { ...sameSpot.cluePoint }
    const sameSpotHtml = renderOrderPanelHtml({
      order: sameSpot,
      progress: { ...gSt.state.orders['weber-alsacia'], stage: 'pista-lida' },
      level: 'A2',
      gloss: 'toque',
      mode: 'clue',
      currentCityId: 'freiburg',
      cityNames,
    })
    expect(sameSpotHtml).toContain('data-order-action="open-counter"')
    expect(sameSpotHtml).toContain('Escolher no balcão')
  })
})
