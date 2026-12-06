import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { describe, expect, it } from 'vitest'
import { ORDERS } from '../content/encomendas/index.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { FREIBURG_INTERIORS } from '../content/interiores.ts'
import { rpg } from '../content/rpg.ts'
import type { OrderDef, OrderPoint, OrderViewMode } from '../core/encomendas.ts'
import { catchable, hint, newGame, nudge, objectivePos, setTarget, step } from '../core/game.ts'
import {
  activeInterior,
  enterInterior,
  executeInteriorAction,
  exitInterior,
  interiorById,
  interiorLabels,
  isFixtureInspected,
  isInteriorBlocked,
  nearbyInteriorAction,
  nearbyPortal,
  resolveInspectContent,
} from '../core/interiores.ts'
import { dist, isBlocked } from '../core/map.ts'
import { SAVE_VERSION } from '../core/pedagogia.ts'
import { createMinimap } from './minimapa.ts'
import {
  createInteriorHost,
  renderInteriorBannerHtml,
  renderInteriorInspectHtml,
  type OpenInteriorInspectRequest,
} from './interior.ts'
import { nearbyOrderPoint } from '../core/encomendas.ts'
import {
  captureMemory,
  loadSavedMemory,
  resetCityVisit,
  serializeSavedMemory,
} from './pedagogia-bridge.ts'

describe('renderização pura do painel de inspeção (A1/A2/B1, XSS e variantes por história)', () => {
  const hugInterior = interiorById('baeckerei-hug')!
  const weberInterior = interiorById('antiquariat-weber')!
  const estantePaes = hugInterior.fixtures.find(f => f.id === 'hug-estante-paes')!.inspect!
  const gravuras = weberInterior.fixtures.find(f => f.id === 'weber-gravuras')!.inspect!

  it('A1 (gloss: sempre): palavras do lexicon são botões tocáveis e tradução aparece direto', () => {
    const html = renderInteriorInspectHtml({
      inspect: estantePaes,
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
      inspect: estantePaes,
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
      inspect: gravuras,
      flags: [],
      interiorName: weberInterior.name,
      lang: freiburg.lang,
      gloss: freiburg.tuning.B1.gloss,
      lexicon: freiburg.lexicon,
      translationRevealed: false,
    })
    expect(htmlB1Hidden).toContain('Ver tradução (apoio)')
    expect(htmlB1Hidden).toContain('<p class="interior-pt" hidden>')
    expect(htmlB1Hidden).toContain('data-vocab="das Boot"')
    expect(htmlB1Hidden).toContain('data-vocab="links"')

    const htmlB1Revealed = renderInteriorInspectHtml({
      inspect: gravuras,
      flags: [],
      interiorName: weberInterior.name,
      lang: freiburg.lang,
      gloss: freiburg.tuning.B1.gloss,
      lexicon: freiburg.lexicon,
      translationRevealed: true,
    })
    expect(htmlB1Revealed).not.toContain('data-interior-action="reveal-gloss"')
    expect(htmlB1Revealed).toContain('<p class="interior-pt">')
  })

  it('escapa HTML malicioso (XSS) em todos os campos e no banner de ambiente', () => {
    const html = renderInteriorInspectHtml({
      inspect: {
        title: '<script>alert(1)</script> Estante',
        subtitle: '<img src=x onerror=alert(2)>',
        de: '<b>die Brezel</b> <svg onload=alert(3)>',
        pt: '<em>tradução</em>',
        historyNote: '<a href="javascript:alert(4)">nota</a>',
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
      exit: { at: { x: 0, z: 0 }, radius: 1, label: 'Saída', actionLabel: 'Sair <script>' },
    })
    expect(banner).not.toContain('<b>Padaria</b>')
    expect(banner).not.toContain('<script>')
    expect(banner).toContain('alvo-toque')
    expect(banner).toContain('data-interior-action="exit"')
  })

  it('resolve variantes por flags de história na padaria e no antiquário', () => {
    const baseHug = resolveInspectContent(estantePaes, [])
    const posPadaria = resolveInspectContent(estantePaes, ['padaria'])
    const posLenaEPadaria = resolveInspectContent(estantePaes, ['devolvido', 'padaria'])
    expect(baseHug.variantMatched).toBe(false)
    expect(posPadaria.variantMatched).toBe(true)
    expect(posPadaria.de).not.toBe(baseHug.de)
    expect(posLenaEPadaria.variantMatched).toBe(true)
    expect(posLenaEPadaria.de).toContain('Enkelin')

    const baseWeber = resolveInspectContent(gravuras, [])
    const posCarta = resolveInspectContent(gravuras, ['weber:feito'])
    const posEntrega = resolveInspectContent(gravuras, ['weber:feito', 'weber:entregue'])
    expect(baseWeber.variantMatched).toBe(false)
    expect(posCarta.variantMatched).toBe(true)
    expect(posCarta.de).toContain('Strasbourg')
    expect(posEntrega.variantMatched).toBe(true)
    expect(posEntrega.de).toContain('Ausstellung')
  })
})

describe('geometria, invariantes de pureza e ausência de hardcoding', () => {
  it('portais na rua e todos os pontos interativos internos de Freiburg são caminháveis', () => {
    expect(FREIBURG_INTERIORS).toHaveLength(2)
    for (const def of FREIBURG_INTERIORS) {
      expect(isBlocked(freiburgMapa, def.portal.at)).toBe(false)
      expect(isBlocked(freiburgMapa, def.portal.returnAt)).toBe(false)
      expect(isInteriorBlocked(def, def.entry)).toBe(false)
      expect(isInteriorBlocked(def, def.exit.at)).toBe(false)
      for (const npc of def.npcs) expect(isInteriorBlocked(def, npc.interactAt)).toBe(false)
      for (const fx of def.fixtures) expect(isInteriorBlocked(def, fx.interactAt)).toBe(false)
      const labels = interiorLabels(def)
      expect(labels.some(l => l.kind === 'exit')).toBe(true)
      expect(labels.some(l => l.kind === 'npc')).toBe(true)
      expect(labels.some(l => l.kind === 'fixture')).toBe(true)
    }
  })

  it('src/ui/hud.ts, src/ui/interior.ts, src/main.ts e src/core/interiores.ts não têm IDs hardcoded de encomenda', () => {
    for (const rel of ['src/ui/hud.ts', 'src/ui/interior.ts', 'src/main.ts', 'src/core/interiores.ts']) {
      const src = readFileSync(join(process.cwd(), rel), 'utf8')
      expect(src).not.toContain('hug-padaria')
      expect(src).not.toContain('weber-alsacia')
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

  it('padaria → Frau Hug (diálogo e fallback após concluir), vitrine de encomenda por interface, estante e saída', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    const { host, openedInspects, openedOrders, getPersistCount } = setupHost(g)

    const hugDef = interiorById('baeckerei-hug')!
    g.state.player = { ...hugDef.portal.at }
    const portal = nearbyPortal(g)
    expect(portal?.interior.id).toBe('baeckerei-hug')
    expect(portal?.actionLabel).toBe('Entrar na Bäckerei Hug')

    expect(enterInterior(g, portal!.interior.id)).toBe(true)
    expect(activeInterior(g)?.id).toBe('baeckerei-hug')
    expect(g.state.interiorHistory.visited).toContain('baeckerei-hug')
    expect(catchable(g)).toBeNull()
    expect(objectivePos(g)).toBeNull()
    expect(hint(g)).toContain('Bäckerei Hug')

    // 1. Conversar com Frau Hug (abre diálogo hug_oi quando !padaria)
    const hugNpc = hugDef.npcs[0]
    g.state.player = { ...hugNpc.interactAt }
    const talkAct = nearbyInteriorAction(g)
    expect(talkAct?.kind).toBe('dialog')
    expect(talkAct?.actionLabel).toBe('Conversar com Frau Hug')
    expect(executeInteriorAction(talkAct!, host)).toBe(true)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.node).toBe('hug_oi')

    // Simula conclusão da padaria e fecha diálogo
    g.state.flags.push('padaria')
    g.state.phase = 'explorar'
    g.state.node = null
    g.state.shown = []

    // Reinteragir com Frau Hug agora abre fallbackInspect em vez de repetir hug_oi
    const talkAfterDone = nearbyInteriorAction(g)
    expect(executeInteriorAction(talkAfterDone!, host)).toBe(true)
    expect(g.state.phase).toBe('explorar')
    expect(openedInspects).toHaveLength(1)
    expect(openedInspects[0].inspect.title).toContain('Frau Hug')

    // 2. Vitrine de encomenda via interface (sem hardcoding)
    const orderFx = hugDef.fixtures.find(f => f.kind === 'order')!
    g.state.player = { ...orderFx.interactAt }
    const orderAct = nearbyInteriorAction(g)
    expect(orderAct?.kind).toBe('order')
    expect(executeInteriorAction(orderAct!, host)).toBe(true)
    expect(openedOrders).toHaveLength(1)
    expect(openedOrders[0].order.id).toBe(orderFx.orderId)
    expect(openedOrders[0].mode).toBe('clue')

    // 3. Examinar estante de pães (registra em interiorHistory.inspected)
    const shelfFx = hugDef.fixtures.find(f => f.id === 'hug-estante-paes')!
    g.state.player = { ...shelfFx.interactAt }
    const inspectAct = nearbyInteriorAction(g)
    expect(inspectAct?.kind).toBe('inspect')
    expect(executeInteriorAction(inspectAct!, host)).toBe(true)
    expect(isFixtureInspected(g, hugDef.id, shelfFx.id)).toBe(true)
    expect(openedInspects).toHaveLength(2)

    // 4. Sair para a praça
    g.state.player = { ...hugDef.exit.at }
    const exitAct = nearbyInteriorAction(g)
    expect(exitAct?.kind).toBe('exit')
    expect(exitAct?.actionLabel).toBe('Sair para a praça')
    expect(executeInteriorAction(exitAct!, host)).toBe(true)
    expect(g.state.interior).toBeNull()
    expect(dist(g.state.player, hugDef.portal.at)).toBeLessThan(0.5)
    expect(getPersistCount()).toBeGreaterThanOrEqual(3)
  })

  it('antiquário Weber → examinar gravuras e registro, abrir encomenda de Weber via interface e sair', () => {
    const g = newGame(freiburg, freiburgMapa, 'B1', { now: 2000 }, rpg)
    const { host, openedInspects, openedOrders } = setupHost(g)

    const weberDef = interiorById('antiquariat-weber')!
    g.state.player = { ...weberDef.portal.at }
    const portal = nearbyPortal(g)
    expect(portal?.interior.id).toBe('antiquariat-weber')
    expect(portal?.actionLabel).toBe('Entrar no Antiquariat Weber')
    expect(enterInterior(g, portal!.interior.id)).toBe(true)

    // Examinar gravuras
    const gravurasFx = weberDef.fixtures.find(f => f.id === 'weber-gravuras')!
    g.state.player = { ...gravurasFx.interactAt }
    const actGravuras = nearbyInteriorAction(g)
    expect(actGravuras?.kind).toBe('inspect')
    expect(actGravuras?.actionLabel).toBe('Examinar gravuras')
    expect(executeInteriorAction(actGravuras!, host)).toBe(true)
    expect(isFixtureInspected(g, weberDef.id, gravurasFx.id)).toBe(true)

    // Consultar livro de registro
    const regFx = weberDef.fixtures.find(f => f.id === 'weber-registro')!
    g.state.player = { ...regFx.interactAt }
    const actReg = nearbyInteriorAction(g)
    expect(actReg?.kind).toBe('inspect')
    expect(executeInteriorAction(actReg!, host)).toBe(true)
    expect(isFixtureInspected(g, weberDef.id, regFx.id)).toBe(true)
    expect(openedInspects).toHaveLength(2)

    // Abrir encomenda de Weber via interface
    const weberNpc = weberDef.npcs[0]
    g.state.player = { ...weberNpc.interactAt }
    const actOrder = nearbyInteriorAction(g)
    expect(actOrder?.kind).toBe('order')
    expect(executeInteriorAction(actOrder!, host)).toBe(true)
    expect(openedOrders).toHaveLength(1)
    expect(openedOrders[0].order.id).toBe(weberNpc.orderId)
    expect(openedOrders[0].mode).toBe('clue')

    // Sair para a praça
    g.state.player = { ...weberDef.exit.at }
    const actExit = nearbyInteriorAction(g)
    expect(actExit?.kind).toBe('exit')
    expect(executeInteriorAction(actExit!, host)).toBe(true)
    expect(g.state.interior).toBeNull()
    expect(isBlocked(freiburgMapa, g.state.player)).toBe(false)
  })
})

describe('persistência de interiores em pedagogia-bridge.ts (roundtrip, resetCityVisit e retrocompatibilidade)', () => {
  it('salva e restaura interior ativo, posição, returnAt, visited e inspected mantendo SAVE_VERSION', () => {
    const mem = loadSavedMemory(null, 5000)
    const g1 = newGame(freiburg, freiburgMapa, 'A2', { now: 5000 }, rpg)
    const hugDef = interiorById('baeckerei-hug')!
    const weberDef = interiorById('antiquariat-weber')!

    // Visita padaria e inspeciona estante, depois entra no antiquário e salva lá dentro
    g1.state.player = { ...hugDef.portal.returnAt }
    enterInterior(g1, hugDef.id)
    const host1 = createInteriorHost({
      getGame: () => g1,
      orders: ORDERS,
      interiorCtrl: { open() {}, close() {} },
      openOrder() {},
      onPersist() {},
    })
    const shelfFx = hugDef.fixtures.find(f => f.id === 'hug-estante-paes')!
    g1.state.player = { ...shelfFx.interactAt }
    executeInteriorAction(nearbyInteriorAction(g1)!, host1)
    exitInterior(g1)

    g1.state.player = { ...weberDef.portal.returnAt }
    enterInterior(g1, weberDef.id)
    const gravurasFx = weberDef.fixtures.find(f => f.id === 'weber-gravuras')!
    g1.state.player = { ...gravurasFx.interactAt }
    executeInteriorAction(nearbyInteriorAction(g1)!, host1)

    captureMemory(mem, g1)
    const raw = serializeSavedMemory(mem)
    const parsed = JSON.parse(raw) as { v: number; interiors?: Record<string, unknown> }
    expect(parsed.v).toBe(SAVE_VERSION)
    expect(parsed.interiors?.freiburg).toBeDefined()

    const reloaded = loadSavedMemory(raw, 6000)
    expect(reloaded.interiors?.freiburg?.active?.id).toBe('antiquariat-weber')
    expect(reloaded.interiors?.freiburg?.visited).toEqual(['baeckerei-hug', 'antiquariat-weber'])
    expect(reloaded.interiors?.freiburg?.inspected).toEqual([
      'baeckerei-hug:hug-estante-paes',
      'antiquariat-weber:weber-gravuras',
    ])

    const g2 = newGame(freiburg, freiburgMapa, 'A2', {
      hero: reloaded.hero,
      profile: reloaded.profile,
      vocab: reloaded.vocab,
      progress: reloaded.progresso.freiburg,
      interiors: reloaded.interiors?.freiburg,
      now: 6000,
    }, rpg)
    expect(g2.state.interior?.id).toBe('antiquariat-weber')
    expect(g2.state.player).toEqual(gravurasFx.interactAt)
    expect(g2.state.interior?.returnAt).toEqual(weberDef.portal.returnAt)
    expect(g2.state.interiorHistory.visited).toEqual(['baeckerei-hug', 'antiquariat-weber'])
    expect(g2.state.interiorHistory.inspected).toEqual([
      'baeckerei-hug:hug-estante-paes',
      'antiquariat-weber:weber-gravuras',
    ])

    // Fallback seguro quando posição salva está bloqueada dentro de um móvel
    const corrupted = structuredClone(reloaded.interiors!.freiburg!)
    corrupted.active!.at = { x: weberDef.solids[0].x, z: weberDef.solids[0].z }
    const gSafe = newGame(freiburg, freiburgMapa, 'A2', { interiors: corrupted, now: 7000 }, rpg)
    expect(gSafe.state.interior?.id).toBe('antiquariat-weber')
    expect(isInteriorBlocked(weberDef, gSafe.state.player)).toBe(false)
    expect(gSafe.state.player).toEqual(weberDef.entry)
  })

  it('resetCityVisit limpa active da cidade reiniciada sem apagar outras cidades e devolve jogador à praça', () => {
    const mem = loadSavedMemory(null, 1000)
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    const hugDef = interiorById('baeckerei-hug')!
    g.state.player = { ...hugDef.portal.returnAt }
    enterInterior(g, hugDef.id)
    captureMemory(mem, g)
    mem.interiors!.strasbourg = {
      active: { id: 'boulangerie-demo', at: { x: 0, z: 1 }, returnAt: { x: 1, z: 1 } },
      visited: ['boulangerie-demo'],
      inspected: [],
    }

    const fresh = resetCityVisit(mem, 'freiburg')
    expect(mem.interiors?.freiburg?.active?.id).toBe('baeckerei-hug')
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
    const hugDef = interiorById('baeckerei-hug')!
    const weberDef = interiorById('antiquariat-weber')!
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
    expect(enterInterior(g, hugDef.id)).toBe(true)
    setTarget(g, hugDef.fixtures[0].interactAt)
    advance(40)
    nudge(g, { x: 0, z: -1 }, 1 / 30)
    advance(20)
    const fxHug = hugDef.fixtures.find(f => f.id === 'hug-estante-paes')!
    g.state.player = { ...fxHug.interactAt }
    executeInteriorAction(nearbyInteriorAction(g)!, host)
    executeInteriorAction(nearbyInteriorAction(g)!, host) // idempotência na lista inspected
    setTarget(g, hugDef.exit.at)
    advance(40)
    expect(isInteriorBlocked(hugDef, g.state.player)).toBe(false)
    expect(exitInterior(g)).toBe(true)
    // Mesmo sem a flag 'padaria', ficar 25 ticks na soleira após sair não trava reabrindo hug_oi
    advance(25)
    expect(g.state.phase).toBe('explorar')

    // Entrada no Antiquariat Weber → 125 ticks navegando, inspecionando e saindo → 25 ticks na rua
    g.state.player = { ...weberDef.portal.returnAt }
    expect(enterInterior(g, weberDef.id)).toBe(true)
    setTarget(g, weberDef.fixtures[0].interactAt)
    advance(50)
    const fxWeber = weberDef.fixtures.find(f => f.id === 'weber-gravuras')!
    g.state.player = { ...fxWeber.interactAt }
    executeInteriorAction(nearbyInteriorAction(g)!, host)
    nudge(g, { x: -1, z: 0 }, 1 / 30)
    advance(35)
    setTarget(g, weberDef.exit.at)
    advance(40)
    expect(isInteriorBlocked(weberDef, g.state.player)).toBe(false)
    expect(exitInterior(g)).toBe(true)
    advance(25)

    const elapsedMs = performance.now() - t0
    expect(ticks).toBe(300)
    expect(elapsedMs).toBeLessThan(250)
    expect(g.state.interior).toBeNull()
    expect(isBlocked(freiburgMapa, g.state.player)).toBe(false)
    expect(g.state.interiorHistory.visited).toEqual(['baeckerei-hug', 'antiquariat-weber'])
    expect(g.state.interiorHistory.inspected).toEqual([
      'baeckerei-hug:hug-estante-paes',
      'antiquariat-weber:weber-gravuras',
    ])
  })
})

describe('prioridade de ações, isolamento de rua e minimapa interno (sem navegador)', () => {
  it('portais na rua não sobrepõem os pontos de encomenda da rua e interior isola estação/Bächle', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    const hugDef = interiorById('baeckerei-hug')!
    const weberDef = interiorById('antiquariat-weber')!

    // No ponto externo da encomenda da padaria, o portal não rouba a ação
    g.state.player = { x: -8.2, z: 13.4 }
    expect(nearbyPortal(g)).toBeNull()
    expect(nearbyOrderPoint(g, ORDERS)?.order.id).toBe('hug-padaria')

    // No ponto externo da encomenda de Weber, o portal não rouba a ação
    g.state.player = { x: 24, z: -4 }
    expect(nearbyPortal(g)).toBeNull()
    expect(nearbyOrderPoint(g, ORDERS)?.order.id).toBe('weber-alsacia')

    // Na porta do antiquário, o portal tem prioridade
    g.state.player = { ...weberDef.portal.at }
    expect(nearbyPortal(g)?.interior.id).toBe('antiquariat-weber')

    // Dentro da padaria, step() não ativa estação nem dispara eventos da rua
    g.state.player = { ...hugDef.portal.at }
    expect(enterInterior(g, hugDef.id)).toBe(true)
    g.state.atStation = 'freiburg'
    step(g, 0.1)
    expect(g.state.atStation).toBeNull()
    expect(g.state.flags).not.toContain('lenda')
  })

  it('minimapa desenha planta do interior com rotação da câmera e traduz toque para setTarget interno', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    const hugDef = interiorById('baeckerei-hug')!
    const fills: string[] = []
    let pointerHandler: ((e: { stopPropagation(): void; clientX: number; clientY: number }) => void) | null = null

    const ctxStub = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      clearRect() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      fill() { fills.push(String(this.fillStyle)) },
      stroke() {},
      arc() {},
      fillText() {},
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
      () => g,
      () => ({ x: 0, z: -1 }),
    )

    // Na rua: usa cor do chão do mapa e desenha marcadores de portal
    draw(g)
    expect(fills).toContain(freiburgMapa.ground)
    expect(fills).toContain('#b8432f')

    // Dentro da Bäckerei Hug: desenha piso do interior, móveis e porta de saída verde
    fills.length = 0
    g.state.player = { ...hugDef.portal.at }
    expect(enterInterior(g, hugDef.id)).toBe(true)
    draw(g)
    expect(fills).toContain(hugDef.floorColor)
    expect(fills).toContain(hugDef.solids[0].color)
    expect(fills).toContain('#2f7d49')

    // Toque no centro do minimapa define target dentro dos bounds do interior
    expect(pointerHandler).not.toBeNull()
    pointerHandler!({ stopPropagation() {}, clientX: 60, clientY: 60 })
    expect(g.state.target).not.toBeNull()
    expect(g.state.target!.x).toBeGreaterThanOrEqual(hugDef.bounds.minX)
    expect(g.state.target!.x).toBeLessThanOrEqual(hugDef.bounds.maxX)
    expect(g.state.target!.z).toBeGreaterThanOrEqual(hugDef.bounds.minZ)
    expect(g.state.target!.z).toBeLessThanOrEqual(hugDef.bounds.maxZ)
  })
})
