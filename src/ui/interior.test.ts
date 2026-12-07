import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { describe, expect, it, vi } from 'vitest'
import { ORDERS, orderById } from '../content/encomendas/index.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { freiburgInteriors } from '../content/interiores.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { chooseOption, confirmReturn, inspectOption, startOrder, orderRewardFlags, nearbyOrderPoint, type OrderDef, type OrderPoint, type OrderViewMode } from '../core/encomendas.ts'
import { activeChallenge, catchable, consultWord, hint, newGame, nudge, objectivePos, saveWordInGame, setTarget, step, useGloss } from '../core/game.ts'
import {
  activeInterior,
  enterInterior,
  executeInteriorAction,
  exitApproachPoint,
  exitInterior,
  findInterior,
  interiorBounds,
  interiorLabels,
  isFixtureInspected,
  markFixtureInspected,
  isInteriorBlocked,
  nearbyInteriorAction,
  nearbyPortal,
  resolveInspectPayload,
  type InteriorInteraction,
} from '../core/interiores.ts'
import { dist, isBlocked } from '../core/map.ts'
import { SAVE_VERSION } from '../core/pedagogia.ts'
import { createMinimap } from './minimapa.ts'
import { workClock } from './cidade-compat.ts'
import { createHud, ROTULO_PERTO_M } from './hud.ts'
import { stationPanel } from './trem.ts'
import type { View } from '../render/scene.ts'
import {
  createInteriorHost,
  createInteriorController,
  renderInteriorBannerHtml,
  renderInteriorInspectHtml,
  type OpenInteriorInspectRequest,
} from './interior.ts'
import {
  captureMemory,
  loadSavedMemory,
  resetCityVisit,
  serializeSavedMemory,
} from './pedagogia-bridge.ts'

describe('renderização pura do painel de inspeção (A1/A2/B1, XSS e variantes por história)', () => {
  const hugInterior = findInterior(freiburgMapa, 'padaria-hug')!
  const weberInterior = findInterior(freiburgMapa, 'antiquario-weber')!
  const fornoPayload = (
    hugInterior.fixtures.find(f => f.id === 'forno-padaria')!.interaction as Extract<InteriorInteraction, { kind: 'inspect' }>
  ).payload
  const gravurasPayload = (
    weberInterior.fixtures.find(f => f.id === 'vitrine-gravuras')!.interaction as Extract<InteriorInteraction, { kind: 'inspect' }>
  ).payload

  it('A1 (gloss: sempre): palavras do lexicon são botões tocáveis e tradução aparece direto', () => {
    const html = renderInteriorInspectHtml({
      inspect: fornoPayload,
      flags: [],
      interiorName: hugInterior.name,
      lang: freiburg.lang,
      gloss: freiburg.tuning.A1.gloss,
      lexicon: freiburg.lexicon,
    })
    expect(html).toContain('role="dialog"')
    expect(html).toContain('class="vocab-alvo alvo-toque"')
    expect(html).toContain('data-vocab="die Brezel"')
    expect(html).toContain('data-vocab="die Laugenstange"')
    expect(html).toContain('data-vocab="der Nusszopf"')
    expect(html).toContain('<p class="interior-pt">')
    expect(html).not.toContain('data-interior-action="reveal-gloss"')
    expect(html).toContain('Contexto e história')
    expect(html).toContain('data-interior-action="close"')
  })

  it('A2 (gloss: toque) e B1 (gloss: ajuda): ocultam tradução até revelar e mantêm vocabulário tocável', () => {
    const htmlA2 = renderInteriorInspectHtml({
      inspect: fornoPayload,
      flags: [],
      interiorName: hugInterior.name,
      lang: freiburg.lang,
      gloss: freiburg.tuning.A2.gloss,
      lexicon: freiburg.lexicon,
      translationRevealed: false,
    })
    expect(htmlA2).toContain('data-interior-action="reveal-gloss"')
    expect(htmlA2).toContain('<p class="interior-pt" hidden>')
    expect(htmlA2).toContain('data-vocab="die Brezel"')

    const htmlB1Hidden = renderInteriorInspectHtml({
      inspect: gravurasPayload,
      flags: [],
      interiorName: weberInterior.name,
      lang: freiburg.lang,
      gloss: freiburg.tuning.B1.gloss,
      lexicon: freiburg.lexicon,
      translationRevealed: false,
    })
    expect(htmlB1Hidden).toContain('Ver tradução (apoio)')
    expect(htmlB1Hidden).toContain('<p class="interior-pt" hidden>')
    expect(htmlB1Hidden).toContain('data-vocab="der Stich"')
    expect(htmlB1Hidden).toContain('data-vocab="die Rheinbrücke"')

    const htmlB1Revealed = renderInteriorInspectHtml({
      inspect: gravurasPayload,
      flags: [],
      interiorName: weberInterior.name,
      lang: freiburg.lang,
      gloss: freiburg.tuning.B1.gloss,
      lexicon: freiburg.lexicon,
      translationRevealed: true,
    })

    expect(htmlB1Hidden).toContain('aria-label="Ver tradução do texto em alemão"')
    const htmlZh = renderInteriorInspectHtml({
      inspect: gravurasPayload, flags: [], interiorName: weberInterior.name, lang: 'zh',
      gloss: freiburg.tuning.B1.gloss, lexicon: freiburg.lexicon, translationRevealed: false,
    })
    expect(htmlZh).toContain('aria-label="Ver tradução do texto em mandarim"')
    expect(htmlZh).not.toContain('texto em alemão')
    expect(htmlB1Revealed).not.toContain('data-interior-action="reveal-gloss"')
    expect(htmlB1Revealed).toContain('<p class="interior-pt">')
  })

  it('escapa HTML malicioso (XSS) em todos os campos e no banner de ambiente', () => {
    const html = renderInteriorInspectHtml({
      inspect: {
        title: '<script>alert(1)</script> Estante',
        subtitle: '<img src=x onerror=alert(2)>',
        textDe: '<b>die Brezel</b> <svg onload=alert(3)>',
        textPt: '<em>tradução</em>',
        notePt: '<a href="javascript:alert(4)">nota</a>',
      },
      interiorName: '<script>bad</script>',
      lang: 'de',
      gloss: 'sempre',
      lexicon: freiburg.lexicon,
    })
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img src=x')
    expect(html).not.toContain('<svg onload=')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).toContain('&lt;img src=x onerror=alert(2)&gt;')
    expect(html).toContain('&lt;em&gt;tradução&lt;/em&gt;')

    const banner = renderInteriorBannerHtml({
      id: 'x',
      name: '<b>Padaria</b>',
      exit: {
        at: { x: 0, z: 0 },
        facing: 'north',
        radius: 1,
        spawnAt: { x: 0, z: 0.8 },
        spawnHeading: 0,
        label: 'Sair <script>',
      },
    })
    expect(banner).not.toContain('<b>Padaria</b>')
    expect(banner).not.toContain('<script>')
    expect(banner).toContain('alvo-toque')
    expect(banner).toContain('data-interior-action="exit"')
  })

  it('resolve variantes por flags de história na padaria e no antiquário', () => {
    const baseHug = resolveInspectPayload(fornoPayload, { flags: [] })
    const posPadaria = resolveInspectPayload(fornoPayload, { flags: ['padaria'] })
    const posLenaEPadaria = resolveInspectPayload(fornoPayload, { flags: ['devolvido', 'padaria'] })
    expect(baseHug.matchedVariant).toBeUndefined()
    expect(posPadaria.matchedVariant).toBeDefined()
    expect(posPadaria.textDe).not.toBe(baseHug.textDe)
    expect(posLenaEPadaria.matchedVariant).toBeDefined()
    expect(posLenaEPadaria.textDe).toContain('Lena')

    const baseWeber = resolveInspectPayload(gravurasPayload, { flags: [] })
    const posCarta = resolveInspectPayload(gravurasPayload, { flags: ['weber:feito'] })
    const posEntrega = resolveInspectPayload(gravurasPayload, { flags: ['weber:feito', 'weber:entregue'] })
    expect(baseWeber.matchedVariant).toBeUndefined()
    expect(posCarta.matchedVariant).toBeDefined()
    expect(posCarta.textDe).toContain('Straßburg')
    expect(posEntrega.matchedVariant).toBeDefined()
    expect(posEntrega.textDe).toContain('Chronik des Elsass')
  })
})

describe('geometria, invariantes de pureza e ausência de hardcoding', () => {
  it('portais na rua e todos os pontos interativos internos de Freiburg são caminháveis', () => {
    expect(freiburgInteriors).toHaveLength(6)
    for (const def of freiburgInteriors) {
      expect(isBlocked(freiburgMapa, def.portal.at)).toBe(false)
      expect(isBlocked(freiburgMapa, def.portal.returnAt)).toBe(false)
      expect(isInteriorBlocked(def, def.exit.spawnAt)).toBe(false)
      expect(isInteriorBlocked(def, exitApproachPoint(def))).toBe(false)
      for (const fx of def.fixtures) {
        if (fx.interactAt) expect(isInteriorBlocked(def, fx.interactAt)).toBe(false)
      }
      const labels = interiorLabels(def)
      expect(labels.some(l => l.kind === 'exit')).toBe(true)
      if (def.npcs.length) expect(labels.some(l => l.kind === 'npc')).toBe(true)
      expect(labels.some(l => l.kind === 'fixture')).toBe(true)
    }
  })

  it('src/ui/hud.ts, src/ui/interior.ts, src/main.ts e src/core/interiores.ts não têm IDs hardcoded de encomenda', () => {
    for (const rel of ['src/ui/hud.ts', 'src/ui/interior.ts', 'src/main.ts', 'src/core/interiores.ts']) {
      const src = readFileSync(join(process.cwd(), rel), 'utf8')
      expect(src).not.toContain('hug-padaria')
      expect(src).not.toContain('weber-alsacia')
      expect(src).not.toMatch(/padaria-hug|antiquario-weber/)
    }
  })
})

describe('fluxos completos via InteriorHost (padaria e antiquário)', () => {
  function setupHost(g: ReturnType<typeof newGame>) {
    const openedInspects: OpenInteriorInspectRequest[] = []
    const openedOrders: Array<{ order: OrderDef; point?: OrderPoint; mode?: OrderViewMode }> = []
    let closeCount = 0
    let persistCount = 0

    const host = createInteriorHost({
      getGame: () => g,
      orders: ORDERS,
      interiorCtrl: {
        open(req) { openedInspects.push(req) },
        close() { closeCount++ },
      },
      openOrder(order, point, mode) { openedOrders.push({ order, point, mode }) },
      onPersist() { persistCount++ },
    })

    return { host, openedInspects, openedOrders, getCloseCount: () => closeCount, getPersistCount: () => persistCount }
  }

  it('padaria → Frau Hug (diálogo e fallback após concluir), vitrine de encomenda por interface, forno e saída', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    const { host, openedInspects, openedOrders, getPersistCount } = setupHost(g)

    const hugDef = findInterior(freiburgMapa, 'padaria-hug')!
    g.state.player = { ...hugDef.portal.at }
    const portal = nearbyPortal(g)
    expect(portal?.interior.id).toBe('padaria-hug')
    expect(portal?.label).toBe('Entrar na Bäckerei Hug')

    expect(enterInterior(g, portal!.interior.id)?.id).toBe('padaria-hug')
    expect(activeInterior(g)?.id).toBe('padaria-hug')
    expect(g.state.interiorHistory.visited).toContain('padaria-hug')
    expect(catchable(g)).toBeNull()
    const obj = objectivePos(g)
    const b = interiorBounds(hugDef)
    expect(obj).not.toBeNull()
    expect(obj!.x).toBeGreaterThanOrEqual(b.minX)
    expect(obj!.x).toBeLessThanOrEqual(b.maxX)
    expect(obj!.z).toBeGreaterThanOrEqual(b.minZ)
    expect(obj!.z).toBeLessThanOrEqual(b.maxZ)
    expect(hint(g)).toContain('Bäckerei Hug')

    // 1. Conversar com Frau Hug (abre diálogo hug_oi quando !padaria)
    g.state.player = { x: 0.1, z: -0.45 }
    const talkAct = nearbyInteriorAction(g)
    expect(talkAct?.kind).toBe('dialog')
    expect(talkAct?.label).toBe('Falar com Frau Hug')
    expect(executeInteriorAction(g, talkAct!, host)).toBe(true)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.node).toBe('hug_oi')

    // Simula conclusão da padaria e fecha diálogo
    g.state.flags.push('padaria')
    g.state.phase = 'explorar'
    g.state.node = null
    g.state.shown = []

    // Reinteragir com Frau Hug agora abre fallbackInspect em vez de repetir hug_oi
    const talkAfterDone = nearbyInteriorAction(g)
    expect(executeInteriorAction(g, talkAfterDone!, host)).toBe(true)
    expect(g.state.phase).toBe('explorar')
    expect(openedInspects).toHaveLength(1)
    expect(openedInspects[0].inspect.title).toContain('Frau Hug')
    expect(openedInspects[0].alreadyInspected).toBe(false)

    // 2. Vitrine de encomenda via interface (sem hardcoding)
    const orderFx = hugDef.fixtures.find(f => f.interaction?.kind === 'order')!
    const orderInteraction = orderFx.interaction as Extract<InteriorInteraction, { kind: 'order' }>
    g.state.player = { ...orderFx.interactAt! }
    const orderAct = nearbyInteriorAction(g)
    expect(orderAct?.kind).toBe('order')
    expect(executeInteriorAction(g, orderAct!, host)).toBe(true)
    expect(openedOrders).toHaveLength(1)
    expect(openedOrders[0].order.id).toBe(orderInteraction.orderId)
    expect(openedOrders[0].mode).toBe('clue')

    // 3. Examinar forno da padaria (registra em interiorHistory.inspected)
    const fornoFx = hugDef.fixtures.find(f => f.id === 'forno-padaria')!
    g.state.player = { ...fornoFx.interactAt! }
    const inspectAct = nearbyInteriorAction(g)
    expect(inspectAct?.kind).toBe('inspect')
    expect(executeInteriorAction(g, inspectAct!, host)).toBe(true)
    expect(isFixtureInspected(g, hugDef.id, fornoFx.id)).toBe(true)
    expect(openedInspects).toHaveLength(2)
    expect(openedInspects[1].alreadyInspected).toBe(false)

    // Reexaminar o mesmo forno marca alreadyInspected = true
    expect(executeInteriorAction(g, inspectAct!, host)).toBe(true)
    expect(openedInspects[2].alreadyInspected).toBe(true)

    // 4. Sair para a praça
    g.state.player = exitApproachPoint(hugDef)
    const exitAct = nearbyInteriorAction(g)
    expect(exitAct?.kind).toBe('exit')
    expect(exitAct?.label).toBe('Sair para a Münsterplatz')
    expect(executeInteriorAction(g, exitAct!, host)).toBe(true)
    expect(g.state.interior).toBeNull()
    expect(dist(g.state.player, hugDef.portal.returnAt)).toBeLessThan(0.01)
    expect(getPersistCount()).toBeGreaterThanOrEqual(3)
  })

  it('antiquário Weber → examinar gravuras e registro, abrir encomenda de Weber via interface e sair', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 2000 }, rpg)
    const { host, openedInspects, openedOrders } = setupHost(g)

    const weberDef = findInterior(freiburgMapa, 'antiquario-weber')!
    g.state.player = { ...weberDef.portal.at }
    const portal = nearbyPortal(g)
    expect(portal?.interior.id).toBe('antiquario-weber')
    expect(portal?.label).toBe('Entrar no Antiquariat Weber')
    expect(enterInterior(g, portal!.interior.id)?.id).toBe('antiquario-weber')

    // Examinar gravuras
    const gravurasFx = weberDef.fixtures.find(f => f.id === 'vitrine-gravuras')!
    g.state.player = { ...gravurasFx.interactAt! }
    const actGravuras = nearbyInteriorAction(g)
    expect(actGravuras?.kind).toBe('inspect')
    expect(actGravuras?.label).toBe('Observar gravuras do Reno e da Alsácia')
    expect(executeInteriorAction(g, actGravuras!, host)).toBe(true)
    expect(isFixtureInspected(g, weberDef.id, gravurasFx.id)).toBe(true)

    // Consultar livro de registros
    const regFx = weberDef.fixtures.find(f => f.id === 'livro-registros')!
    g.state.player = { ...regFx.interactAt! }
    const actReg = nearbyInteriorAction(g)
    expect(actReg?.kind).toBe('inspect')
    expect(executeInteriorAction(g, actReg!, host)).toBe(true)
    expect(isFixtureInspected(g, weberDef.id, regFx.id)).toBe(true)
    expect(openedInspects).toHaveLength(2)

    // Abrir encomenda de Weber na escrivaninha via interface
    const deskFx = weberDef.fixtures.find(f => f.id === 'balcao-weber')!
    const deskOrder = deskFx.interaction as Extract<InteriorInteraction, { kind: 'order' }>
    g.state.player = { ...deskFx.interactAt! }
    const actOrder = nearbyInteriorAction(g)
    expect(actOrder?.kind).toBe('order')
    expect(executeInteriorAction(g, actOrder!, host)).toBe(true)
    expect(openedOrders).toHaveLength(1)
    expect(openedOrders[0].order.id).toBe(deskOrder.orderId)
    expect(openedOrders[0].mode).toBe('clue')

    // Sair para a praça
    g.state.player = exitApproachPoint(weberDef)
    const actExit = nearbyInteriorAction(g)
    expect(actExit?.kind).toBe('exit')
    expect(executeInteriorAction(g, actExit!, host)).toBe(true)
    expect(g.state.interior).toBeNull()
    expect(isBlocked(freiburgMapa, g.state.player)).toBe(false)
  })
})

describe('persistência de interiores em pedagogia-bridge.ts (roundtrip, resetCityVisit e retrocompatibilidade)', () => {
  it('salva e restaura interior ativo, posição, returnAt, visited e inspected mantendo SAVE_VERSION', () => {
    const mem = loadSavedMemory(null, 5000)
    const g1 = newGame(freiburg, freiburgMapa, 'A2', { now: 5000 }, rpg)
    const hugDef = findInterior(freiburgMapa, 'padaria-hug')!
    const weberDef = findInterior(freiburgMapa, 'antiquario-weber')!

    // Visita padaria e inspeciona forno, depois entra no antiquário e salva lá dentro
    g1.state.player = { ...hugDef.portal.returnAt }
    enterInterior(g1, hugDef.id)
    const host1 = createInteriorHost({
      getGame: () => g1,
      orders: ORDERS,
      interiorCtrl: { open() {}, close() {} },
      openOrder() {},
      onPersist() {},
    })
    const fornoFx = hugDef.fixtures.find(f => f.id === 'forno-padaria')!
    g1.state.player = { ...fornoFx.interactAt! }
    executeInteriorAction(g1, nearbyInteriorAction(g1)!, host1)
    exitInterior(g1)

    g1.state.player = { ...weberDef.portal.returnAt }
    enterInterior(g1, weberDef.id)
    const gravurasFx = weberDef.fixtures.find(f => f.id === 'vitrine-gravuras')!
    g1.state.player = { ...gravurasFx.interactAt! }
    executeInteriorAction(g1, nearbyInteriorAction(g1)!, host1)

    captureMemory(mem, g1)
    const raw = serializeSavedMemory(mem)
    const parsed = JSON.parse(raw) as { v: number; interiors?: Record<string, unknown> }
    expect(parsed.v).toBe(SAVE_VERSION)
    expect(parsed.interiors?.freiburg).toBeDefined()

    const reloaded = loadSavedMemory(raw, 6000)
    expect(reloaded.interiors?.freiburg?.active?.id).toBe('antiquario-weber')
    expect(reloaded.interiors?.freiburg?.visited).toEqual(['padaria-hug', 'antiquario-weber'])
    expect(reloaded.interiors?.freiburg?.inspected).toEqual([
      'padaria-hug:forno-padaria',
      'antiquario-weber:vitrine-gravuras',
    ])

    const g2 = newGame(freiburg, freiburgMapa, 'A2', {
      hero: reloaded.hero,
      profile: reloaded.profile,
      vocab: reloaded.vocab,
      progress: reloaded.progresso.freiburg,
      interiors: reloaded.interiors?.freiburg,
      now: 6000,
    }, rpg)
    expect(g2.state.interior?.id).toBe('antiquario-weber')
    expect(g2.state.player).toEqual(gravurasFx.interactAt)
    expect(g2.state.interior?.returnAt).toEqual(weberDef.portal.returnAt)
    expect(g2.state.interiorHistory.visited).toEqual(['padaria-hug', 'antiquario-weber'])
    expect(g2.state.interiorHistory.inspected).toEqual([
      'padaria-hug:forno-padaria',
      'antiquario-weber:vitrine-gravuras',
    ])

    // Fallback seguro quando posição salva está bloqueada dentro de um móvel
    const corrupted = structuredClone(reloaded.interiors!.freiburg!)
    const solidFixture = weberDef.fixtures.find(f => f.solid !== false)!
    corrupted.active!.player = { x: solidFixture.x, z: solidFixture.z }
    const gSafe = newGame(freiburg, freiburgMapa, 'A2', { interiors: corrupted, now: 7000 }, rpg)
    expect(gSafe.state.interior?.id).toBe('antiquario-weber')
    expect(isInteriorBlocked(weberDef, gSafe.state.player)).toBe(false)
    expect(gSafe.state.player).toEqual(weberDef.exit.spawnAt)
  })

  it('resetCityVisit limpa active da cidade reiniciada sem apagar outras cidades e devolve jogador à praça', () => {
    const mem = loadSavedMemory(null, 1000)
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    const hugDef = findInterior(freiburgMapa, 'padaria-hug')!
    g.state.player = { ...hugDef.portal.returnAt }
    enterInterior(g, hugDef.id)
    captureMemory(mem, g)
    mem.interiors!.strasbourg = {
      active: { id: 'boulangerie-demo', player: { x: 0, z: 1 }, returnAt: { x: 1, z: 1 }, returnHeading: 0 },
      visited: ['boulangerie-demo'],
      inspected: [],
    }

    const fresh = resetCityVisit(mem, 'freiburg')
    expect(mem.interiors?.freiburg?.active?.id).toBe('padaria-hug')
    expect(fresh.interiors?.freiburg?.active).toBeUndefined()
    expect(fresh.interiors?.strasbourg?.active?.id).toBe('boulangerie-demo')

    const reloaded = loadSavedMemory(serializeSavedMemory(fresh), 2000)
    const gReplay = newGame(freiburg, freiburgMapa, 'A1', {
      interiors: reloaded.interiors?.freiburg,
      now: 2000,
    }, rpg)
    expect(gReplay.state.interior).toBeNull()
    expect(gReplay.state.player).toEqual(freiburgMapa.anchors.start)
  })

  it('retrocompatibilidade: saves antigos v1, v2 e v3 sem interiors continuam idênticos e omitem chave vazia', () => {
    const v1 = JSON.stringify({
      visitas: 2,
      lenaAmiga: false,
      lex: { 'das Boot': { heard: 3, understood: 1, said: 0, last: 500 } },
    })
    const v2 = JSON.stringify({
      v: 2,
      visitas: 1,
      lenaAmiga: true,
      lex: {},
      profile: {},
      vocab: { v: 1, entries: {} },
      interesses: [],
    })
    const v3 = serializeSavedMemory(loadSavedMemory(null, 1000))

    for (const raw of [v1, v2, v3]) {
      const loaded = loadSavedMemory(raw, 2000)
      expect(loaded.interiors).toBeUndefined()
      expect(JSON.parse(serializeSavedMemory(loaded))).not.toHaveProperty('interiors')
    }
  })
})

describe('simulação de desempenho: 300 ticks nos dois interiores sem vazamento de estado', () => {
  it('executa 300 ticks de navegação, colisão, entrada, inspeção e saída abaixo do orçamento', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    const hugDef = findInterior(freiburgMapa, 'padaria-hug')!
    const weberDef = findInterior(freiburgMapa, 'antiquario-weber')!
    const host = createInteriorHost({
      getGame: () => g,
      orders: ORDERS,
      interiorCtrl: { open() {}, close() {} },
      openOrder() {},
      onPersist() {},
    })

    const t0 = performance.now()
    let ticks = 0
    const advance = (count: number) => {
      for (let i = 0; i < count; i++) {
        step(g, 1 / 30)
        ticks++
      }
    }

    // 25 ticks caminhando na rua → entra na Bäckerei Hug → 100 ticks navegando e inspecionando → sai (sem reabrir diálogo na soleira)
    setTarget(g, { x: -20, z: 4 })
    advance(25)
    g.state.player = { ...hugDef.portal.at }
    expect(enterInterior(g, hugDef.id)?.id).toBe('padaria-hug')
    const fxHug = hugDef.fixtures.find(f => f.id === 'forno-padaria')!
    setTarget(g, fxHug.interactAt!)
    advance(40)
    nudge(g, { x: 0, z: -1 }, 1 / 30)
    advance(20)
    g.state.player = { ...fxHug.interactAt! }
    executeInteriorAction(g, nearbyInteriorAction(g)!, host)
    executeInteriorAction(g, nearbyInteriorAction(g)!, host) // idempotência na lista inspected
    setTarget(g, exitApproachPoint(hugDef))
    advance(40)
    expect(isInteriorBlocked(hugDef, g.state.player)).toBe(false)
    expect(exitInterior(g)).not.toBeNull()
    // Mesmo sem a flag 'padaria', ficar 25 ticks na soleira após sair não trava reabrindo hug_oi
    advance(25)
    expect(g.state.phase).toBe('explorar')

    // Entrada no Antiquariat Weber → 125 ticks navegando, inspecionando e saindo → 25 ticks na rua
    g.state.player = { ...weberDef.portal.returnAt }
    expect(enterInterior(g, weberDef.id)?.id).toBe('antiquario-weber')
    const fxWeber = weberDef.fixtures.find(f => f.id === 'vitrine-gravuras')!
    setTarget(g, fxWeber.interactAt!)
    advance(50)
    g.state.player = { ...fxWeber.interactAt! }
    executeInteriorAction(g, nearbyInteriorAction(g)!, host)
    nudge(g, { x: -1, z: 0 }, 1 / 30)
    advance(35)
    setTarget(g, exitApproachPoint(weberDef))
    advance(40)
    expect(isInteriorBlocked(weberDef, g.state.player)).toBe(false)
    expect(exitInterior(g)).not.toBeNull()
    advance(25)

    const elapsedMs = performance.now() - t0
    expect(ticks).toBe(300)
    console.info(`núcleo 300 ticks: ${elapsedMs.toFixed(3)} ms (sem WebGL)`)
    expect(elapsedMs).toBeLessThan(250)
    expect(g.state.interior).toBeNull()
    expect(isBlocked(freiburgMapa, g.state.player)).toBe(false)
    expect(g.state.interiorHistory.visited).toEqual(['padaria-hug', 'antiquario-weber'])
    expect(g.state.interiorHistory.inspected).toEqual([
      'padaria-hug:forno-padaria',
      'antiquario-weber:vitrine-gravuras',
    ])
  })
})

describe('prioridade de ações, isolamento de rua e minimapa interno (sem navegador)', () => {
  it('portais na rua não sobrepõem os pontos de encomenda da rua e interior isola estação/Bächle', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    const hugDef = findInterior(freiburgMapa, 'padaria-hug')!
    const weberDef = findInterior(freiburgMapa, 'antiquario-weber')!

    // No ponto externo da encomenda da padaria, o portal não rouba a ação
    g.state.player = { ...orderById('hug-padaria')!.cluePoint.at }
    expect(nearbyPortal(g)).toBeNull()
    expect(nearbyOrderPoint(g, ORDERS)?.order.id).toBe('hug-padaria')

    // No ponto externo da encomenda de Weber, o portal não rouba a ação
    g.state.player = { ...orderById('weber-alsacia')!.cluePoint.at }
    expect(nearbyPortal(g)).toBeNull()
    expect(nearbyOrderPoint(g, ORDERS)?.order.id).toBe('weber-alsacia')

    // Na porta do antiquário, o portal tem prioridade
    g.state.player = { ...weberDef.portal.at }
    expect(nearbyPortal(g)?.interior.id).toBe('antiquario-weber')

    // Dentro da padaria, step() não ativa estação nem dispara eventos da rua
    g.state.player = { ...hugDef.portal.at }
    expect(enterInterior(g, hugDef.id)?.id).toBe('padaria-hug')
    g.state.atStation = 'freiburg'
    step(g, 0.1)
    expect(g.state.atStation).toBeNull()
    expect(g.state.flags).not.toContain('lenda')
  })

  it('minimapa desenha planta do interior com rotação da câmera e traduz toque para setTarget interno', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    const hugDef = findInterior(freiburgMapa, 'padaria-hug')!
    const fills: string[] = []
    const stationTexts: string[] = []
    let blockTouch = false
    let pointerHandler: ((e: { stopPropagation(): void; clientX: number; clientY: number }) => void) | null = null

    const ctxStub = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      clearRect() {},
      save() {}, restore() {}, clip() {}, translate() {}, rotate() {}, fillRect() {}, strokeText() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      fill() { fills.push(String(this.fillStyle)) },
      stroke() {},
      arc() {},
      fillText(text: string) { stationTexts.push(text) },
    }
    const canvasStub = {
      width: 300,
      height: 300,
      getContext: () => ctxStub,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 120, height: 120 }),
      addEventListener(type: string, fn: (e: { stopPropagation(): void; clientX: number; clientY: number }) => void) {
        if (type === 'pointerdown') pointerHandler = fn
      },
    }

    const draw = createMinimap(
      canvasStub as unknown as HTMLCanvasElement,
      () => blockTouch ? null : g,
      () => ({ x: 0, z: -1 }),
      ORDERS.map(o => o.cluePoint.at),
    )

    // Na rua: usa cor do chão do mapa e desenha marcadores de portal
    draw(g)
    expect(fills).toContain(freiburgMapa.ground)
    expect(fills).toContain('#b8432f')
    expect(stationTexts).toContain('🚉')
    stationTexts.length = 0

    // Dentro da Bäckerei Hug: desenha piso do interior, móveis e porta de saída verde
    fills.length = 0
    g.state.player = { ...hugDef.portal.at }
    expect(enterInterior(g, hugDef.id)?.id).toBe('padaria-hug')
    // Entre dois frames o desenho ainda é a rua: não usar sua transformação dentro da sala.
    pointerHandler!({ stopPropagation() {}, clientX: 60, clientY: 60 })
    expect(g.state.target).toBeNull()
    draw(g)
    expect(stationTexts).toEqual([])
    expect(fills).not.toContain(freiburgMapa.ground)
    expect(fills).not.toContain('#b8432f')
    blockTouch = true
    pointerHandler!({ stopPropagation() {}, clientX: 60, clientY: 60 })
    expect(g.state.target).toBeNull()
    blockTouch = false
    const firstSolid = hugDef.fixtures.find(f => f.solid !== false)!
    expect(fills).toContain(hugDef.theme.floorColor)
    expect(fills).toContain(firstSolid.color ?? hugDef.theme.woodColor)
    expect(fills).toContain('#2f7d49')

    // Toque no centro do minimapa define target dentro dos bounds do interior
    const bounds = interiorBounds(hugDef)
    expect(pointerHandler).not.toBeNull()
    pointerHandler!({ stopPropagation() {}, clientX: 60, clientY: 60 })
    expect(g.state.target).not.toBeNull()
    expect(g.state.target!.x).toBeGreaterThanOrEqual(bounds.minX)
    expect(g.state.target!.x).toBeLessThanOrEqual(bounds.maxX)
    expect(g.state.target!.z).toBeGreaterThanOrEqual(bounds.minZ)
    expect(g.state.target!.z).toBeLessThanOrEqual(bounds.maxZ)
  })
})

describe('auditoria #133: save v3 integrado, vocabulário e HUD', () => {
  it('encomendas reais e histórico interior coexistem em v1/v2/v3, viagem e Nova visita sem duplicar recompensa', () => {
    const mem = loadSavedMemory(null, 1000)
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    const [bakery, antique] = freiburgInteriors
    const hug = orderById('hug-padaria')!, weber = orderById('weber-alsacia')!
    const variant = weber.variants[0]
    enterInterior(g, bakery.id)
    startOrder(g, hug, { variantId: hug.variants[0].id })
    inspectOption(g, hug, hug.variants[0].correctOptionId)
    expect(chooseOption(g, hug, hug.variants[0].correctOptionId, { audio: { muted: true } }).ok).toBe(true)
    expect(confirmReturn(g, hug).ok).toBe(true)
    markFixtureInspected(g, bakery.id, 'quadro-dia')
    exitInterior(g)
    enterInterior(g, antique.id)
    startOrder(g, weber, { variantId: variant.id })
    markFixtureInspected(g, antique.id, 'livro-registros')
    const desk = antique.fixtures.find(f => f.interaction?.kind === 'order')!
    g.state.player = { ...desk.interactAt! }
    saveWordInGame(g, 'die Rheinbrücke', 'dialogo', 'Rhein', undefined, 'a ponte sobre o Reno')
    captureMemory(mem, g)
    mem.diary = { v: 1, entries: [{ id: 'registro-anterior', city: 'freiburg', kind: 'fato', title: 'Registro anterior', detail: 'Anotação preservada', t: 1000 }] }

    const serialized = serializeSavedMemory(mem)
    for (const v of [1, 2, 3]) {
      const loaded = loadSavedMemory(JSON.stringify({ ...JSON.parse(serialized), v }), 2000)
      expect(loaded.v).toBe(3)
      expect(loaded.orders).toEqual(mem.orders)
      expect(loaded.interiors).toEqual(mem.interiors)
      expect(loaded.hero).toEqual(mem.hero)
      expect(loaded.diary).toEqual(mem.diary)
      expect(Object.keys(loaded.vocab.entries)).toContain('de:rheinbrücke')
    }

    // A cidade seguinte conserva a visita de Freiburg e as duas encomendas sem compartilhar coordenadas.
    const st = newGame(strasbourg, strasbourgMapa, 'B1', { ...mem, hero: { ...mem.hero!, city: 'strasbourg' }, now: 2000 }, rpg)
    expect(st.state.interior).toBeNull()
    inspectOption(st, weber, variant.correctOptionId)
    expect(chooseOption(st, weber, variant.correctOptionId, { audio: { muted: true } }).ok).toBe(true)
    captureMemory(mem, st)
    expect(mem.interiors?.freiburg?.active?.id).toBe(antique.id)
    const resumed = newGame(freiburg, freiburgMapa, 'B1', {
      ...loadSavedMemory(serializeSavedMemory(mem), 3000), hero: { ...mem.hero!, city: 'freiburg' }, now: 3000,
    }, rpg)
    expect(resumed.state.interior?.id).toBe(antique.id)
    expect(resumed.state.player).toEqual(desk.interactAt)
    const modes: OrderViewMode[] = []
    const inspected: OpenInteriorInspectRequest[] = []
    const host = createInteriorHost({
      getGame: () => resumed,
      orders: ORDERS,
      interiorCtrl: { open(req) { inspected.push(req) }, close() {} },
      openOrder(order, _point, mode) {
        expect(order.id).toBe(weber.id)
        modes.push(mode!)
        expect(confirmReturn(resumed, order).ok).toBe(true)
      },
      onPersist() {},
    })
    expect(executeInteriorAction(resumed, nearbyInteriorAction(resumed)!, host)).toBe(true)
    expect(modes).toEqual(['return'])
    const registry = antique.fixtures.find(f => f.id === 'livro-registros')!
    resumed.state.player = { ...registry.interactAt! }
    executeInteriorAction(resumed, nearbyInteriorAction(resumed)!, host)
    expect(inspected[0].inspect.matchedVariant?.if).toBe('weber:entregue')
    expect(inspected[0].alreadyInspected).toBe(true)
    captureMemory(mem, resumed)
    const snapshot = structuredClone(resumed.state.hero)
    const fresh = resetCityVisit(mem, 'freiburg')
    expect(fresh.orders).toEqual(mem.orders)
    expect(fresh.hero).toEqual(snapshot)
    expect(fresh.profile).toEqual(mem.profile)
    expect(fresh.vocab).toEqual(mem.vocab)
    expect(fresh.diary).toEqual(mem.diary)
    expect(fresh.interiors?.freiburg).toEqual({ visited: [bakery.id, antique.id], inspected: ['padaria-hug:quadro-dia', 'antiquario-weber:livro-registros'] })
    const replay = newGame(freiburg, freiburgMapa, 'B1', { ...fresh, now: 4000 }, rpg)
    expect(replay.state.interior).toBeNull()
    expect(replay.state.player).toEqual(freiburgMapa.anchors.start)
    for (const flag of orderRewardFlags(ORDERS, replay.state.orders, 'freiburg')) expect(replay.state.flags).toContain(flag)
    expect(confirmReturn(replay, hug).rewardGranted).toBe(false)
    expect(confirmReturn(replay, weber).rewardGranted).toBe(false)
    expect(replay.state.hero).toEqual(snapshot)
  })

  it('inspeção B1 tem glosa explícita e vocabulário único sem registrar auxílio na perseguição pausada da rua', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 1000 }, rpg)
    // Começou a perseguição na praça e entrou no antiquário.
    g.state.boat = 'fugindo'
    const streetChallenge = activeChallenge(g)!
    expect(streetChallenge).toBeDefined()
    enterInterior(g, freiburgInteriors[1].id)
    expect(activeChallenge(g)).toBeUndefined()

    const fixture = freiburgInteriors[1].fixtures.find(f => f.id === 'vitrine-gravuras')!
    if (fixture.interaction?.kind !== 'inspect') throw new Error('faltou inspeção')
    const inspect = resolveInspectPayload(fixture.interaction.payload, g.state)
    const word = inspect.vocab!.find(w => w.de === 'die Rheinbrücke')!
    let reveal: () => void = () => {}
    const vocabBtn = { dataset: { vocab: word.de }, onclick: () => {} }
    const closeBtn = { focus() {}, onclick: () => {} }
    const container = {
      hidden: true, innerHTML: '',
      querySelectorAll(sel: string) { return sel === '.vocab-alvo' ? [vocabBtn] : [closeBtn] },
      querySelector(sel: string) {
        return sel.includes('reveal-gloss') ? { addEventListener(_event: string, cb: () => void) { reveal = cb } } : closeBtn
      },
    }
    const ctrl = createInteriorController({
      container: container as unknown as HTMLElement,
      onOpenVocab(req) {
        consultWord(g, req.word.de, req.fonte, req.context, req.challengeId, true, req.word.pt)
        saveWordInGame(g, req.word.de, req.fonte, req.context, req.challengeId, req.word.pt)
      },
      onRevealGloss() { useGloss(g) },
      onPersist() {},
    })
    ctrl.open({ interiorName: 'Antiquariat Weber', inspect, lang: 'de', gloss: 'ajuda', lexicon: freiburg.lexicon })
    expect(container.innerHTML).toContain('Ver tradução (apoio)')
    expect(container.innerHTML).toContain('interior-pt" hidden')
    vocabBtn.onclick()
    const entries = Object.values(g.state.vocab.entries).filter(e => e.termo === word.de)
    expect(entries).toHaveLength(1)
    expect(entries[0].pt).toBe(word.pt)
    expect(entries[0].saved).toBe(true)
    reveal(); reveal()
    expect(g.state.stats.glossUsed).toBe(1)
    expect(container.innerHTML).not.toContain('interior-pt" hidden')
    expect(g.state.challengeAssists[streetChallenge.id]).toBeUndefined()
    expect(g.state.evidence).toHaveLength(1)
    expect(g.state.evidence[0].challengeId).toBe('vocab:de:rheinbrücke')
    expect(g.state.evidence[0].assists).toContain('painel')
    expect(g.state.profile.de.vocabulario.demonstrado).toBe(0)
    ctrl.close()
    expect(ctrl.isOpen()).toBe(false)
    expect(container.hidden).toBe(true)
  })

  it('HUD e estação reais não projetam rótulos ou permitem ações da rua dentro dos interiores', () => {
    class ElementStub {
      hidden = false
      textContent = ''
      innerHTML = ''
      className = ''
      style = {}
      children: ElementStub[] = []
      dataset: Record<string, string> = {}
      onclick: (() => void) | null = null
      appendChild(child: ElementStub) { this.children.push(child) }
      querySelector() { return null }
      querySelectorAll() { return [] }
    }
    const elements = new Map<string, ElementStub>()
    const get = (sel: string) => {
      if (!elements.has(sel)) elements.set(sel, new ElementStub())
      return elements.get(sel)!
    }
    vi.stubGlobal('document', { querySelector: get, createElement: () => new ElementStub() })
    try {
      const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
      const openedOrder = vi.fn()
      const entered = vi.fn()
      const action = vi.fn()
      const travel = vi.fn()
      const hud = createHud({ current: g }, () => ({}), {
        choiceReasons: new Map(), bot: true, isBlocked: () => false, onPersist() {},
        onOpenVocab() {}, onShowEvidence() {}, orders: ORDERS, onOpenOrder: openedOrder,
        onEnterInterior: entered, onInteriorAction: action,
      })
      const view = { project: () => ({ x: 0, y: 0, visible: true }) } as unknown as View
      const visible = () => get('#rotulos').children.filter(e => !e.hidden).map(e => e.textContent)
      g.state.player = { ...orderById('weber-alsacia')!.cluePoint.at }
      hud.update(g, view)
      const streetLabels = visible()
      // Nome de pessoa só aparece perto dela (e só o da mais próxima); longe, nenhum nome flutua.
      const pessoas = [...freiburg.npcs.filter(n => n.node).map(n => freiburg.speakers[n.who] ?? n.id), 'Lena']
      const dist = Math.hypot(g.state.lena.x - g.state.player.x, g.state.lena.z - g.state.player.z)
      if (dist > ROTULO_PERTO_M) expect(streetLabels).not.toContain('Lena')
      expect(streetLabels.length).toBeLessThanOrEqual(1) // no máximo um rótulo no mundo inteiro
      void pessoas
      const salvo = g.state.player
      g.state.player = { x: g.state.lena.x + 1, z: g.state.lena.z }
      hud.update(g, view)
      expect(visible()).toContain('Lena')
      g.state.player = salvo
      hud.update(g, view)
      expect(streetLabels.some(t => t.includes('Hauptbahnhof'))).toBe(false) // estação longe: sem rótulo
      get('#acao').onclick!()
      expect(openedOrder).toHaveBeenCalledTimes(1)
      expect(entered).not.toHaveBeenCalled()

      const def = freiburgInteriors[1]
      g.state.player = { ...def.portal.at }
      enterInterior(g, def.id)
      get('#acao').onclick!() // HUD ainda desenhava a encomenda externa
      expect(openedOrder).toHaveBeenCalledTimes(1)
      g.state.atStation = 'freiburg' // até estado antigo de estação deve ser ignorado
      stationPanel(g, world, travel, ORDERS)
      expect(get('#estacao').hidden).toBe(true)
      expect(travel).not.toHaveBeenCalled()
      hud.update(g, view)
      // dentro também: só o rótulo mais próximo (a até ROTULO_PERTO_M), e nunca um da rua
      const dentro = interiorLabels(def, workClock(g)).map(l => l.text)
      expect(visible().length).toBeLessThanOrEqual(1)
      expect(visible().every(t => dentro.includes(t))).toBe(true)
      expect(get('#corrida').hidden).toBe(true)
      expect(get('#interior-banner').hidden).toBe(false)
      exitInterior(g)
      hud.update(g, view)
      expect(visible().length).toBeLessThanOrEqual(1)
      expect(visible().some(t => dentro.includes(t))).toBe(false)
      expect(get('#interior-banner').hidden).toBe(true)
    } finally { vi.unstubAllGlobals() }
  })
})

describe('cartão de inspeção: direção do texto-alvo (árabe RTL × alemão LTR)', () => {
  const cartaz = { title: 'Lousa da ahwa', textDe: 'شاي بِالنَّعناع، قهوة تركي', textPt: 'Chá com hortelã, café turco', notePt: 'Preços a giz.' }

  it('árabe: só o texto-alvo ganha dir="rtl"; a glosa em português fica LTR', () => {
    for (const lang of ['arz', 'ar']) {
      const aberto = renderInteriorInspectHtml({ inspect: cartaz, lang, gloss: 'sempre', lexicon: [] })
      expect(aberto).toContain(`<p class="de" lang="${lang}" dir="rtl">شاي بِالنَّعناع، قهوة تركي</p>`)
      expect(aberto).toContain('<p class="interior-pt">Chá com hortelã, café turco</p>')
      expect(aberto.match(/dir="rtl"/g)).toHaveLength(1)
      const fechado = renderInteriorInspectHtml({ inspect: cartaz, lang, gloss: 'ajuda', lexicon: [] })
      expect(fechado).toContain(`aria-label="Ver tradução do texto em ${lang === 'arz' ? 'árabe egípcio' : 'árabe'}"`)
      expect(fechado).toContain('<p class="interior-pt" hidden>')
      expect(fechado).not.toContain('alemão')
    }
  })

  it('Freiburg e Strasbourg continuam LTR, com o rótulo do idioma certo', () => {
    const forno = (findInterior(freiburgMapa, 'padaria-hug')!.fixtures.find(f => f.id === 'forno-padaria')!.interaction as Extract<InteriorInteraction, { kind: 'inspect' }>).payload
    const de = renderInteriorInspectHtml({ inspect: forno, lang: 'de', gloss: 'ajuda', lexicon: freiburg.lexicon })
    expect(de).not.toContain('dir="rtl"')
    expect(de).toContain('<p class="de" lang="de">')
    expect(de).toContain('aria-label="Ver tradução do texto em alemão"')
    const fr = renderInteriorInspectHtml({ inspect: cartaz, lang: 'fr', gloss: 'toque', lexicon: [] })
    expect(fr).not.toContain('dir="rtl"')
    expect(fr).toContain('aria-label="Ver tradução do texto em francês"')
  })
})

// Missão #200: Wanderbuch, mural e as placas/lousas/cardápios dos interiores repetem palavras-alvo da cidade.
describe('interiores repetem palavras-alvo de Freiburg (missão #200)', () => {
  const alvo = new Set(freiburg.lexicon.map(w => w.de))
  const tocaveis = (html: string) => [...html.matchAll(/class="vocab-alvo alvo-toque"[^>]*data-vocab="([^"]+)"/g)].map(m => m[1]).filter(w => alvo.has(w))
  type Insp = Parameters<typeof renderInteriorInspectHtml>[0]['inspect']
  const leituras = (insp: Insp): { flags: string[]; textDe?: string }[] =>
    [{ flags: [], textDe: insp.textDe }, ...('variants' in insp ? insp.variants ?? [] : []).map(v => ({ flags: typeof v.if === 'string' ? [v.if] : [...v.if], textDe: v.textDe ?? insp.textDe }))]
  const render = (insp: Insp, flags: string[], nivel: 'A1' | 'A2' | 'B1') => renderInteriorInspectHtml({
    inspect: insp, flags, lang: freiburg.lang, gloss: freiburg.tuning[nivel].gloss, lexicon: freiburg.lexicon,
  })

  it('quarto-wanderbuch e quarto-mural: texto-base e toda variante viram botões .vocab-alvo em A1/A2/B1', () => {
    const quarto = findInterior(freiburgMapa, 'quarto-heroi')!
    for (const id of ['quarto-wanderbuch', 'quarto-mural']) {
      const f = quarto.fixtures.find(x => x.interaction?.kind === 'inspect' && x.interaction.id === id)!
      expect(f, id).toBeDefined()
      const insp = (f.interaction as { payload: Insp }).payload
      expect(insp.textDe, id).toBeTruthy()
      const vs = leituras(insp)
      expect(vs.length, id).toBeGreaterThanOrEqual(9)
      for (const v of vs) for (const nivel of ['A1', 'A2', 'B1'] as const) {
        expect(tocaveis(render(insp, v.flags, nivel)).length, `${id} [${v.flags}] ${nivel}`).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('cada um dos 6 interiores funcionais lê palavras-alvo em placas, lousas e cardápios', () => {
    for (const id of ['padaria-hug', 'antiquario-weber', 'weinstube-seidel', 'werkstatt-sommer', 'stadtarchiv', 'quarto-heroi']) {
      const int = findInterior(freiburgMapa, id)
      expect(int, id).toBeTruthy()
      const vistas = new Set<string>()
      for (const f of int!.fixtures) {
        if (f.interaction?.kind !== 'inspect') continue
        const insp = (f.interaction as { payload: Insp }).payload
        for (const v of leituras(insp)) if (v.textDe) tocaveis(render(insp, v.flags, 'A1')).forEach(w => vistas.add(w))
      }
      expect(vistas.size, id).toBeGreaterThanOrEqual(10)
    }
  })
})
