// Ensaio dos callbacks reais do painel e do save, sem DOM/browser, via um
// pequeno dublê de elementos. O feedback linguístico é conferido contra o
// texto, não resolvido lendo correctOptionId do catálogo.
import { describe, expect, it } from 'vitest'
import { ORDERS } from '../content/encomendas/index.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import {
  chooseOption, confirmReturn, consultClue, consultOrderWord, inspectOption,
  nearbyOrderPoint, orderPointPosition, orderRewardFlags, recordOrderAudioPlayed, recordOrderTextPresented,
  resetOrderForNextVariant, revealOrderGloss, startOrder,
} from '../core/encomendas.ts'
import { newGame, step, walkTo, type Game } from '../core/game.ts'
import { dist, isBlocked } from '../core/map.ts'
import { getLangProfile, type SavedState } from '../core/pedagogia.ts'
import type { Level, Vec } from '../core/types.ts'
import { travel } from '../core/world.ts'
import { createOrderController, renderOrderArtworkSvg, renderOrderPanelHtml } from './encomendas.ts'
import { renderSheetHtml } from './ficha.ts'
import { memoryStorage } from './memoria.ts'
import { captureMemory, loadSavedMemory } from './pedagogia-bridge.ts'
import { hasPracticeFare, renderStationHtml } from './trem.ts'
import { existsSync, statSync } from 'node:fs'

// Dublê estrito: o controlador só precisa de innerHTML, hidden e seletores
// dos botões que acabou de gerar; não simula layout nem eventos do navegador.
class Panel {
  innerHTML = ''
  hidden = true
  buttons: { dataset: Record<string, string>; onclick?: () => void }[] = []
  querySelectorAll(selector: string) {
    const match = /^\[(data-[\w-]+)="([^"]+)"\]$/.exec(selector)
    if (!match) return [] // vocabulário testado pelo serviço compartilhado
    const [, attr, val] = match
    const result = [...this.innerHTML.matchAll(/<button\b[^>]*>/g)].filter(m => m[0].includes(`${attr}="${val}"`))
      .map(m => ({
        dataset: Object.fromEntries([...m[0].matchAll(/data-([\w-]+)="([^"]*)"/g)]
          .map(([, k, v]) => [k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), v])),
        onclick: undefined as (() => void) | undefined,
      }))
    this.buttons = this.buttons.filter(b => b.dataset[attr.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] !== val)
    this.buttons.push(...result)
    return result
  }
  click(action: string, option?: string) {
    const b = this.buttons.find(b => b.dataset.orderAction === action && (!option || b.dataset.option === option))
    expect(this.innerHTML).toContain(`data-order-action="${action}"`)
    expect(b?.onclick).toBeTypeOf('function')
    b!.onclick!()
  }
}

function game(cityId: string, level: Level, mem: SavedState) {
  const c = world.cities[cityId]
  const g = newGame(c.content, c.map, level, {
    ...mem, progresso: mem.progresso, progress: mem.progresso[cityId],
    hero: mem.hero ? { ...mem.hero, city: cityId } : undefined,
    now: 1000,
  }, rpg)
  for (const f of orderRewardFlags(ORDERS, g.state.orders, cityId)) if (!g.state.flags.includes(f)) g.state.flags.push(f)
  return g
}

function walk(g: Game, to: Vec) {
  walkTo(g, to)
  for (let i = 0; i < 2400 && g.state.target && g.state.phase === 'explorar'; i++) step(g, .05)
  expect(g.state.phase).toBe('explorar')
  expect(dist(g.state.player, to)).toBeLessThan(.2)
}

const scenarios = [
  {
    order: ORDERS.find(o => o.id === 'weber-alsacia')!,
    clue: ['den Band mit dem Stich der alten Rheinbrücke', 'den Band mit dem Stich des Münsters'],
    detail: [/arches de pierre.*Rhin/i, /flèche/i], correction: /pont.*cathédrale/i,
  },
  {
    order: ORDERS.find(o => o.id === 'hug-padaria')!,
    clue: ['ausdrücklich zum Mitnehmen', 'eindeutig zum Hieressen'],
    detail: [/roten Siegel verschlossen/i, /Porzellanteller/i], correction: /Mitnehmen.*Hieressen/i,
  },
]

describe.each(scenarios)('revisão adversarial: $order.id', ({ order, clue, detail, correction }) => {
  it('percorre as duas variantes pela praça, callbacks, trem e save; fixa posições e recompensa única', () => {
    const dados = new Map<string, string>()
    const storage = memoryStorage(false, () => ({ getItem: k => dados.get(k) ?? null, setItem: (k, value) => { dados.set(k, value) } }))
    let mem = storage.load()
    let g = game(order.cluePoint.cityId, 'B1', mem)
    let panel = new Panel()
    const persist = () => { captureMemory(mem, g); storage.save(mem) }
    const reopen = (cityId: string, level: Level = 'B1') => {
      persist()
      mem = storage.load()
      g = game(cityId, level, mem)
    }
    const controller = () => {
      panel = new Panel()
      return createOrderController({
        container: panel as unknown as HTMLElement,
        orders: ORDERS, getGame: () => g, cityNames: {}, isMuted: () => true,
        availableAudioIds: () => new Set(), onPersist: persist,
        onWalkTo: p => walk(g, p), onWalkToStation: () => walk(g, g.map.stations![0].at),
        onOpenVocab: () => { throw new Error('Vocabulário não acionado neste percurso') },
      })
    }
    const openAt = (stage: 'clue' | 'counter' | 'return') => {
      const point = order[`${stage}Point`]
      const at = orderPointPosition(point, g.city, g.map)
      expect(isBlocked(g.map, at)).toBe(false)
      walk(g, at)
      const match = nearbyOrderPoint(g, ORDERS)
      expect(match?.order.id).toBe(order.id)
      const ctrl = controller()
      ctrl.openOrder(match!.order, match!.point, match!.mode)
      return ctrl
    }
    const go = (dest: string) => {
      expect(g.state.atStation).toBeTruthy()
      expect(renderStationHtml(g, world, ORDERS)).toContain('com-pista')
      expect(travel(g.state.hero, world, dest, hasPracticeFare(g, ORDERS, dest)).ok).toBe(true)
      reopen(dest)
    }
    const toCounter = () => {
      if (order.cluePoint.cityId !== order.counterPoint.cityId) {
        panel.click('goto-station'); go(order.counterPoint.cityId)
        openAt('counter')
      } else {
        panel.click('open-counter')
      }
    }
    const finish = () => {
      if (order.returnPoint.cityId !== g.city.id) {
        panel.click('goto-station'); go(order.returnPoint.cityId)
        openAt('return')
      } else {
        panel.click('open-return')
      }
      panel.click('confirm-return')
      expect(g.state.orders[order.id].stage).toBe('concluida')
      expect(panel.innerHTML).toContain('Testar outro pedido')
    }
    openAt('clue')
    for (const i of [0, 1]) {
      expect(g.state.orders[order.id].variantId).toBe(order.variants[i].id)
      expect(order.variants[i].clue.B1.lines.map(l => l.text).join(' ')).toContain(clue[i])
      toCounter()
      expect([...panel.innerHTML.matchAll(/data-option-pos="(\d)" data-option-id="([^"]+)"/g)].map(m => [m[1], m[2]]))
        .toEqual([['0', order.options[0].id], ['1', order.options[1].id]])
      expect(panel.innerHTML).not.toContain('<svg')
      panel.click('inspect', order.options[0].id)
      panel.click('inspect', order.options[1].id)
      for (const [idx, op] of order.options.entries()) expect(op.description.text).toMatch(detail[idx])
      // Fechar/reabrir entre inspeção e entrega, com consulta em idioma original.
      panel.click('toggle-clue')
      const snapshot = structuredClone(g.state.orders[order.id])
      reopen(g.city.id)
      expect(g.state.orders[order.id]).toEqual(snapshot)
      openAt('counter')
      panel.click('choose', order.options[0].id)
      if (i === 1) {
        expect(panel.innerHTML).toContain('Engano recuperável')
        expect(order.variants[1].wrongFeedback.B1.text).toMatch(correction)
        const wrong = structuredClone(g.state.orders[order.id])
        reopen(g.city.id)
        expect(g.state.orders[order.id]).toEqual(wrong)
        openAt('counter')
        expect(panel.innerHTML).toContain('Engano recuperável')
        panel.click('choose', order.options[1].id)
      }
      expect(g.state.orders[order.id].chosenOptionId).toBe(order.options[i].id)
      finish()
      if (i === 0) {
        // Nova variante tem de ser realizável pelo mesmo herói, não por um
        // seed forçado. A recompensa do primeiro pedido já foi paga.
        expect(renderSheetHtml(g)).toContain('Seu alemão')
        panel.click('next-variant')
      }
    }
    const snapshot = structuredClone(g.state.hero)
    const profile = structuredClone(g.state.profile)
    reopen(g.city.id)
    openAt('return')
    expect(g.state.orders[order.id].completedVariants).toEqual(order.variants.map(v => v.id))
    expect(panel.innerHTML).toContain('Corrigido após troca')
    for (let i = 0; i < 3; i++) {
      expect(chooseOption(g, order, order.options[0].id).rewardGranted).toBe(false)
      expect(confirmReturn(g, order).rewardGranted).toBe(false)
      expect(startOrder(g, order).rewardGranted).toBe(false)
    }
    expect(g.state.hero).toEqual(snapshot)
    expect(g.state.profile).toEqual(profile)
    for (const lang of new Set([order.clueLang, order.counterLang])) {
      expect(getLangProfile(profile, lang).leitura.demonstrado).toBe(1)
      expect(getLangProfile(profile, lang).escuta.demonstrado).toBe(0)
    }
    if (order.clueLang !== order.counterLang) {
      expect(renderSheetHtml(game(order.counterPoint.cityId, 'B1', mem))).toContain('Seu francês')
    }
    const rewardItems = [order.clueReward, order.counterReward, order.returnReward].flatMap(e => e?.reward?.item ? [e.reward.item] : [])
    for (const item of rewardItems) expect(g.state.hero.items[item]).toBe(1)
    const collection = order.counterReward?.reward?.collect
    if (collection) expect(g.state.hero.collection.filter(id => id === collection)).toHaveLength(1)
  })

  it('as duas pistas determinam acerto limpo antes da consequência, sem ler correctOptionId', () => {
    for (const i of [0, 1]) {
      const g = game(order.cluePoint.cityId, 'B1', loadSavedMemory(null))
      const started = startOrder(g, order, { variantId: order.variants[i].id })
      const text = started.clue.lines.map(l => l.text).join(' ')
      const inferred = clue.findIndex(c => text.includes(c))
      expect(inferred).toBe(i)
      const choice = order.options.find(o => detail[inferred].test(o.description.text))!
      expect(choice).toBeDefined()
      expect(order.options.filter(o => detail[inferred].test(o.description.text))).toHaveLength(1)
      inspectOption(g, order, choice.id)
      expect(g.state.orders[order.id].stage).toBe('pista-lida')
      expect(chooseOption(g, order, choice.id).ok).toBe(true)
      expect(confirmReturn(g, order).firstTry).toBe(true)
      for (const lang of new Set([order.clueLang, order.counterLang])) {
        expect(getLangProfile(g.state.profile, lang).leitura.demonstrado).toBe(1)
        expect(getLangProfile(g.state.profile, lang).escuta.demonstrado).toBe(0)
      }
      const hero = structuredClone(g.state.hero)
      resetOrderForNextVariant(g, order, started.variant.id)
      startOrder(g, order)
      inspectOption(g, order, choice.id)
      chooseOption(g, order, choice.id)
      confirmReturn(g, order)
      expect(g.state.hero).toEqual(hero)
      for (const lang of new Set([order.clueLang, order.counterLang])) expect(getLangProfile(g.state.profile, lang).leitura.demonstrado).toBe(1)
    }
  })

  it('preserva pista e assistência em save parcial, recupera engano e não repaga ledger ausente', () => {
    const mem = loadSavedMemory(null)
    let g = game(order.cluePoint.cityId, 'B1', mem)
    startOrder(g, order, { variantId: order.variants[1].id })
    consultClue(g, order, { revealGloss: true })
    if (order.counterPoint.cityId !== g.city.id) expect(travel(g.state.hero, world, order.counterPoint.cityId).ok).toBe(true)
    captureMemory(mem, g)
    g = game(order.counterPoint.cityId, 'B1', loadSavedMemory(JSON.stringify(mem)))
    inspectOption(g, order, order.options[0].id)
    chooseOption(g, order, order.options[0].id)
    captureMemory(mem, g)
    const broken = JSON.parse(JSON.stringify(mem))
    const p = broken.orders[order.id]
    delete p.rewarded
    delete p.wrongAttempts
    delete p.firstTry
    p.clueAssists.push('glosa', 'invalido')
    p.audioVerified = { clue: true, counter: true }
    p.updatedAt = 'Infinity'
    let restored = loadSavedMemory(JSON.stringify(broken))
    g = game(order.counterPoint.cityId, 'B1', restored)
    expect(g.state.orders[order.id]).toMatchObject({
      stage: 'pista-lida', variantId: order.variants[1].id, wrongAttempts: 1, firstTry: false,
      rewarded: { clue: true }, audioVerified: {}, updatedAt: 0,
    })
    expect(g.state.orders[order.id].clueAssists).toContain('glosa')
    expect(g.state.orders[order.id].clueAssists).toContain('escolha-guiada')
    expect(chooseOption(g, order, order.options[1].id).swapped).toBe(true)
    if (order.returnPoint.cityId !== g.city.id) expect(travel(g.state.hero, world, order.returnPoint.cityId).ok).toBe(true)
    captureMemory(restored, g)
    g = game(order.returnPoint.cityId, 'B1', restored)
    expect(confirmReturn(g, order).ok).toBe(true)
    captureMemory(restored, g)
    const hero = structuredClone(g.state.hero)
    const corruptDone = JSON.parse(JSON.stringify(restored))
    delete corruptDone.orders[order.id].rewarded
    delete corruptDone.orders[order.id].chosenOptionId
    restored = loadSavedMemory(JSON.stringify(corruptDone))
    g = game(order.returnPoint.cityId, 'B1', restored)
    const done = confirmReturn(g, order)
    expect(done.firstTry).toBe(false)
    expect(done.lines).toEqual(order.variants[1].returnScene.B1.afterSwap)
    expect(done.rewardGranted).toBe(false)
    expect(g.state.orders[order.id].chosenOptionId).toBe(order.options[1].id)
    resetOrderForNextVariant(g, order)
    expect(startOrder(g, order).rewardGranted).toBe(false)
    expect(chooseOption(g, order, order.options[0].id).rewardGranted).toBe(false)
    expect(confirmReturn(g, order).rewardGranted).toBe(false)
    expect(g.state.hero).toEqual(hero)
  })

  it.each(['glosa-pista', 'glosa-balcao', 'painel', 'consulta-assistida', 'A1-aberto', 'palpite'] as const)('B1 após %s não demonstra em nenhum idioma', help => {
    const mem = loadSavedMemory(null)
    let g = game(order.cluePoint.cityId, 'B1', mem)
    startOrder(g, order)
    if (help === 'glosa-pista') revealOrderGloss(g, order, 'clue')
    if (help === 'consulta-assistida') consultClue(g, order, { revealGloss: true })
    captureMemory(mem, g)
    g = game(order.counterPoint.cityId, help === 'A1-aberto' ? 'A1' : 'B1', mem)
    if (help === 'A1-aberto') {
      // A1 mostra desenhos e glosas só ao pintar; fechar sem inspecionar
      // nem escolher não pode lavar a ajuda numa reabertura em B1.
      const panel = new Panel()
      const ctrl = createOrderController({
        container: panel as unknown as HTMLElement, orders: ORDERS, getGame: () => g,
        cityNames: {}, isMuted: () => true, availableAudioIds: () => new Set(),
        onPersist: () => captureMemory(mem, g), onWalkTo: () => {}, onWalkToStation: () => {}, onOpenVocab: () => {},
      })
      ctrl.openOrder(order, order.counterPoint)
      expect(panel.innerHTML).toContain('<svg')
      ctrl.close()
      g = game(order.counterPoint.cityId, 'B1', loadSavedMemory(JSON.stringify(mem)))
    }
    if (help === 'glosa-balcao') revealOrderGloss(g, order, 'counter')
    if (help === 'painel') consultOrderWord(g, order, order.counterLang, order.lexicon![order.counterLang][0], 'consulta', 'counter', false)
    if (help !== 'palpite') inspectOption(g, order, order.options[0].id)
    expect(chooseOption(g, order, order.options[0].id).ok).toBe(true)
    for (const lang of new Set([order.clueLang, order.counterLang])) {
      expect(getLangProfile(g.state.profile, lang).leitura).toMatchObject({ demonstrado: 0, exposicao: 1 })
      expect(getLangProfile(g.state.profile, lang).escuta.demonstrado).toBe(0)
    }
  })

  it('A1 mudo exibe desenho/tradução e só soma exposição, não escuta', () => {
    const g = game(order.cluePoint.cityId, 'A1', loadSavedMemory(null))
    startOrder(g, order)
    const html = renderOrderPanelHtml({ order, progress: g.state.orders[order.id], level: 'A1', gloss: 'sempre', mode: 'counter', currentCityId: order.counterPoint.cityId })
    expect(html.match(/<svg /g)).toHaveLength(2)
    expect(html).toContain(order.options[0].caption.pt)
    expect(chooseOption(g, order, order.options[0].id).ok).toBe(true)
    for (const lang of new Set([order.clueLang, order.counterLang])) {
      expect(getLangProfile(g.state.profile, lang).leitura).toMatchObject({ demonstrado: 0, exposicao: 1 })
      expect(getLangProfile(g.state.profile, lang).escuta.demonstrado).toBe(0)
    }
  })

  it('texto apresentado antes ou depois do recibo impede escuta; estágio ausente não prova autonomia', () => {
    const fixture = structuredClone(order)
    fixture.variants[0].clue.B1.lines[1].audioClipId = 'fixture-pista'
    fixture.options[0].inspect.B1.audioClipId = 'fixture-detalhe'
    const audio = { muted: false, audioOnly: true, availableAudioIds: new Set(['fixture-pista', 'fixture-detalhe']) }
    const mem = loadSavedMemory(null)
    let g = game(order.cluePoint.cityId, 'B1', mem)
    startOrder(g, fixture)
    recordOrderTextPresented(g, fixture, 'clue')
    expect(recordOrderAudioPlayed(g, fixture, 'clue', 'fixture-pista', audio)).toBe(false)
    expect(recordOrderAudioPlayed(g, fixture, 'counter', 'fixture-detalhe', audio)).toBe(true)
    inspectOption(g, fixture, fixture.options[0].id)
    expect(recordOrderAudioPlayed(g, fixture, 'counter', 'fixture-detalhe', audio)).toBe(false)
    captureMemory(mem, g)
    const broken = JSON.parse(JSON.stringify(mem))
    delete broken.orders[order.id].stage
    g = game(order.counterPoint.cityId, 'B1', loadSavedMemory(JSON.stringify(broken)))
    expect(g.state.orders[order.id].writtenSeen).toEqual({ clue: true, counter: true })
    expect(g.state.orders[order.id].variantId).toBe(order.variants[0].id)
    expect(chooseOption(g, fixture, fixture.options[0].id, { audio }).evidences.every(ev => ev.skill === 'leitura' && !ev.firstTry)).toBe(true)
    for (const lang of new Set([order.clueLang, order.counterLang])) {
      expect(getLangProfile(g.state.profile, lang).leitura.demonstrado).toBe(0)
      expect(getLangProfile(g.state.profile, lang).escuta.demonstrado).toBe(0)
    }
  })

  it('não atribui escuta a MP3 não relacionado nem a recibo antigo/sem modalidade somente áudio', () => {
    expect(existsSync('public/voz/hug-zjgggl.mp3')).toBe(true)
    expect(statSync('public/voz/hug-zjgggl.mp3').size).toBeGreaterThan(0)
    const g = game(order.cluePoint.cityId, 'B1', loadSavedMemory(null))
    startOrder(g, order)
    const audio = { muted: false, audioOnly: true, availableAudioIds: new Set(['hug-zjgggl']) }
    expect(recordOrderAudioPlayed(g, order, 'clue', 'hug-zjgggl', audio)).toBe(false)
    expect(recordOrderAudioPlayed(g, order, 'counter', 'hug-zjgggl', audio)).toBe(false)
    inspectOption(g, order, order.options[0].id)
    expect(chooseOption(g, order, order.options[0].id, { audio }).evidences.every(e => e.skill === 'leitura')).toBe(true)
  })
})

it('limita SVG a arte local e dá alvos de toque a todas as ações da encomenda', () => {
  const art = structuredClone(ORDERS[0].options[0].artwork)
  art.layers.push({ kind: 'rect', attrs: { fill: 'url(https://example.invalid/paint.svg#fill)', stroke: 'none' } })
  const svg = renderOrderArtworkSvg(art)
  expect(svg).not.toContain('url(')
  expect(svg).toContain('stroke="none"')
  for (const order of ORDERS) for (const mode of ['clue', 'counter', 'return', 'done', 'need-clue', 'delivered-wait-return'] as const) {
    const g = game(order.cluePoint.cityId, 'B1', loadSavedMemory(null))
    startOrder(g, order)
    const html = renderOrderPanelHtml({ order, progress: g.state.orders[order.id], level: 'B1', gloss: 'ajuda', mode, currentCityId: g.city.id, showClueDrawer: true })
    for (const [button] of html.matchAll(/<button\b[^>]*>/g)) expect(button).toContain('alvo-toque')
  }
})
