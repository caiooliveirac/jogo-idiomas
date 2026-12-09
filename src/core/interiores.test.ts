import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ORDERS, orderById } from '../content/encomendas/index.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { antiquarioWeberInterior, freiburgInteriors, padariaHugInterior } from '../content/interiores.ts'
import { ahwaSayyidInterior, cairoInteriors } from '../content/cairo-interiores.ts'
import { CAIRO_NOMES } from '../content/cairo-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { world } from '../content/world.ts'
import { QUESTS } from '../content/desafios.ts'
import { casasComuns } from './casario.ts'
import { nearbyOrderPoint } from './encomendas.ts'
import { escala } from './escala.ts'
import {
  capituloAtual, catchable, choose, has, hint, newGame, npcPos, nudge, objectivePos,
  openDialogNode, setTarget, step, visibleChoices, walkTo,
} from './game.ts'
import {
  MIN_INTERIOR_CORRIDOR,
  activeInterior,
  captureCityInteriors,
  enterInterior,
  executeInteriorAction,
  exitApproachPoint,
  exitInterior,
  fixtureInspectKey,
  interiorBounds,
  isInteriorBlocked,
  interiorCameraSolids,
  interiorMapData,
  interiorNpcPosition,
  interiorWalkSolids,
  interiorWallSolids,
  markFixtureInspected,
  nearbyInteriorAction,
  nearbyPortal,
  normalizeInteriorsMap,
  resolveInspectPayload,
  restoreInteriorSession,
  sanitizeCityInteriors,
  validateInteriorDef,
  type InteriorDef,
  type InteriorHost,
} from './interiores.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { migrate, SAVE_VERSION, saveV } from './pedagogia.ts'
import { findPaidApiReferences, validateContentPurity, validateWorldContent } from './validar-conteudo.ts'

describe('validação estrutural dos interiores de Freiburg', () => {
  it('registra os 6 interiores de Freiburg (padaria, antiquário, Weinstube, oficina, arquivo, quarto) e a Boulangerie Roux em Strasbourg, preservando o casario pintado', () => {
    expect(freiburgMapa.escala).toBe(1.5)
    expect(freiburgMapa.interiors).toBe(freiburgInteriors)
    expect(freiburgInteriors.map(i => i.id)).toEqual(['padaria-hug', 'antiquario-weber', 'weinstube-seidel', 'werkstatt-sommer', 'stadtarchiv', 'quarto-heroi'])
    expect(strasbourgMapa.interiors?.map(i => i.id)).toEqual(['boulangerie-roux'])
    expect(kyotoMapa.interiors?.map(i => i.id)).toEqual(['chaya-tanaka'])

    // Bäckerei Hug (escala ×1,5) mantém o portal dentro do vestíbulo norte e returnAt livre diante da fachada
    const bakery = freiburgMapa.boxes.find(b => b.name === 'Bäckerei Hug')!
    const bakeryFront = bakery.z - bakery.d / 2
    expect(bakeryFront).toBe(22.5)
    expect(padariaHugInterior.portal.at.x).toBeCloseTo(bakery.x, 2)
    expect(padariaHugInterior.portal.at.z).toBeGreaterThan(bakeryFront)
    expect(padariaHugInterior.portal.at.z).toBeLessThan(bakeryFront + escala.porta.vestibulo)
    expect(padariaHugInterior.portal.returnAt.z).toBeLessThan(bakeryFront)
    const hugOrder = orderById('hug-padaria')!
    expect(dist(padariaHugInterior.portal.at, hugOrder.cluePoint.at)).toBeGreaterThan(3.5)

    // Prédio leste { x: 52.5, z: -1.5 } (metade sul do quarteirão leste após #146, ao lado da Uhrmacherwerkstatt Sommer)
    // permanece intacto no casario pintado e o portal encosta no centro da sua fachada oeste (x = 48), longe da Sommer
    const eastHouse = casasComuns(freiburgMapa).find(b => b.x === 52.5 && b.z === -1.5)
    expect(eastHouse).toBeDefined()
    expect(eastHouse!.x - eastHouse!.w / 2).toBe(48)
    expect(antiquarioWeberInterior.portal.at.x).toBeCloseTo(eastHouse!.x - eastHouse!.w / 2 - 0.8, 2)
    expect(antiquarioWeberInterior.portal.at.z).toBeCloseTo(eastHouse!.z, 2)
    const sommer = freiburg.npcs.find(n => n.id === 'sommer')!
    expect(dist(antiquarioWeberInterior.portal.at, sommer.at)).toBeGreaterThan(5)

    // Portal do Antiquariat Weber fica a > 2,6 m do ponto externo da encomenda weber-alsacia
    const weberOrder = orderById('weber-alsacia')!
    expect(weberOrder.cluePoint.at).toEqual({ x: 36, z: -6 })
    expect(dist(antiquarioWeberInterior.portal.at, weberOrder.cluePoint.at)).toBeGreaterThan(2.6)
  })

  it('aprova todos os interiores em escala, porta, balcão, corredores, spawn, retorno e alcançabilidade', () => {
    for (const def of freiburgInteriors) {
      const res = validateInteriorDef(def, freiburgMapa, freiburg)
      expect(res.errors, def.id).toEqual([])
      expect(res.ok, def.id).toBe(true)

      // Portal e retorno caminháveis na rua
      expect(isBlocked(freiburgMapa, def.portal.at), `${def.id} portal`).toBe(false)
      expect(isBlocked(freiburgMapa, def.portal.returnAt), `${def.id} returnAt`).toBe(false)

      // Spawn e aproximação da saída caminháveis e conectados no interior
      const iMap = interiorMapData(def)
      expect(isBlocked(iMap, def.exit.spawnAt), `${def.id} spawn`).toBe(false)
      const approach = exitApproachPoint(def)
      expect(isBlocked(iMap, approach), `${def.id} exit approach`).toBe(false)
      const exitRoute = walkingRoute(iMap, def.exit.spawnAt, approach)
      expect(exitRoute.length).toBeGreaterThan(0)
      expect(dist(exitRoute[exitRoute.length - 1], approach)).toBeLessThanOrEqual(0.25)

      // Balcões em escala.limites.balcaoM e teto sólido nos sólidos de parede/câmera (mas fora dos sólidos de caminhada)
      const counters = def.fixtures.filter(f => f.kind === 'balcao')
      // loja com atendente tem balcão; o quarto do herói não
      if (def.npcs.length) expect(counters.length).toBeGreaterThanOrEqual(1)
      for (const c of counters) {
        expect(c.top).toBeGreaterThanOrEqual(escala.limites.balcaoM[0])
        expect(c.top).toBeLessThanOrEqual(escala.limites.balcaoM[1])
      }
      const walls = interiorWallSolids(def)
      expect(walls.some(s => s.bottom >= def.height)).toBe(true)
      expect(interiorWalkSolids(def).some(s => s.bottom >= def.height)).toBe(false)
      expect(interiorCameraSolids(def).length).toBeGreaterThan(interiorWalkSolids(def).length)

      // Todas as fixtures interativas são alcançáveis via walkingRoute a partir de spawnAt
      for (const f of def.fixtures.filter(x => x.interaction)) {
        const target = f.interactAt ?? { x: f.x, z: f.z }
        expect(isBlocked(iMap, target), `${def.id}/${f.id}`).toBe(false)
        const route = walkingRoute(iMap, def.exit.spawnAt, target)
        expect(route.length, `${def.id}/${f.id} route`).toBeGreaterThan(0)
        expect(dist(route[route.length - 1], target), `${def.id}/${f.id} end`).toBeLessThanOrEqual(0.25)
      }
    }

    // Padaria possui área livre de clientes ampla (>= 2,2 m de profundidade)
    const bounds = interiorBounds(padariaHugInterior)
    const counter = padariaHugInterior.fixtures.find(f => f.id === 'balcao-paes')!
    const customerDepth = (counter.z - counter.d / 2) - bounds.minZ
    expect(customerDepth).toBeGreaterThanOrEqual(2.2)

    // validateWorldContent integra validateInteriorDef sem erros
    const worldRes = validateWorldContent(world, QUESTS, rpg, { orders: ORDERS })
    expect(worldRes.errors).toEqual([])
    expect(worldRes.ok).toBe(true)
  })

  it('ciclo completo de trabalho da Frau Hug dentro da padaria nunca colide com móveis nem paredes', () => {
    const hug = padariaHugInterior.npcs.find(n => n.id === 'hug')!
    expect(hug.work).toBeDefined()
    const iMap = interiorMapData(padariaHugInterior)
    const places = new Set<string>()
    let prev = interiorNpcPosition(hug, 0).pos

    for (let t = 0; t <= 30; t += 0.05) {
      const pose = interiorNpcPosition(hug, t)
      expect(isBlocked(iMap, pose.pos), `t=${t.toFixed(2)}`).toBe(false)
      if (t > 0) expect(dist(pose.pos, prev)).toBeLessThan(0.15)
      if (pose.place) places.add(pose.place)
      prev = pose.pos
    }
    expect(places.has('estante')).toBe(true)
    expect(places.has('balcao')).toBe(true)
  })

  it('rejeita interior inválido (portal bloqueado, corredor estreito, balcão fora de escala, trabalho em colisão, fixture inalcançável)', () => {
    const broken: InteriorDef = structuredClone(padariaHugInterior)
    broken.portal.at = { x: 3, z: -12 } // dentro do Münster
    broken.fixtures.find(f => f.id === 'balcao-paes')!.top = 1.45 // acima de balcaoM
    // Fresta estreita (< MIN_INTERIOR_CORRIDOR) entre um obstáculo extra e a parede leste
    broken.fixtures.push({
      id: 'caixa-estreita',
      label: 'Obstáculo estreito',
      kind: 'decor',
      x: broken.width / 2 - 0.4 - 0.3, // deixa fresta de 0.30 m com parede leste
      z: -2.0,
      w: 0.8,
      d: 0.8,
      bottom: 0,
      top: 1.2,
      solid: true,
    })
    // Barreira atravessando toda a largura isolando o forno (cujo interactAt continua livre) do spawnAt
    broken.fixtures.push({
      id: 'muro-teste',
      label: 'Muro teste',
      kind: 'decor',
      x: 0,
      z: 0.35,
      w: broken.width,
      d: 0.4,
      bottom: 0,
      top: 2.0,
      solid: true,
    })
    // Move Frau Hug para encostar na parede sul durante o trabalho
    broken.npcs[0].at = { x: 0, z: broken.depth / 2 - 0.2 }

    const res = validateInteriorDef(broken, freiburgMapa, freiburg)
    expect(res.ok).toBe(false)
    const codes = res.errors.map(e => e.code)
    expect(codes).toContain('portal-blocked')
    expect(codes).toContain('counter-height')
    expect(codes).toContain('narrow-corridor')
    expect(codes).toContain('fixture-unreachable')
    expect(codes.some(c => c === 'npc-blocked' || c === 'npc-work-collision')).toBe(true)
    expect(MIN_INTERIOR_CORRIDOR).toBeCloseTo(escala.adulto.raioColisao * 2 + 0.12, 6)
  })
})

describe('entrada, navegação interna, colisões, isolamento da rua e saída segura', () => {
  it('detecta portais na rua, entra, colide com paredes/móveis e navega via walkTo/nudge', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)

    // Na posição inicial não há portal por perto
    expect(nearbyPortal(g)).toBeNull()

    // No vestíbulo da Bäckerei Hug detecta o portal padaria-hug
    g.state.player = { ...padariaHugInterior.portal.at }
    const portal = nearbyPortal(g)
    expect(portal?.interior.id).toBe('padaria-hug')
    expect(portal?.label).toBe('Entrar na Bäckerei Hug')

    // Entra na padaria
    const revBefore = g.state.memoryRevision
    const entered = enterInterior(g, 'padaria-hug')
    expect(entered?.id).toBe('padaria-hug')
    expect(activeInterior(g)?.id).toBe('padaria-hug')
    expect(g.state.player).toEqual(padariaHugInterior.exit.spawnAt)
    expect(g.state.interiorHistory.visited).toEqual(['padaria-hug'])
    expect(g.state.memoryRevision).toBeGreaterThan(revBefore)
    expect(nearbyPortal(g)).toBeNull()

    // Colisão com a parede norte e com o vão da porta (não atravessa para fora do cômodo)
    for (let i = 0; i < 60; i++) nudge(g, { x: 0, z: -1 }, 0.1)
    expect(g.state.player.z).toBeGreaterThanOrEqual(-padariaHugInterior.depth / 2 + escala.adulto.raioColisao - 1e-4)

    // Colisão com o balcão principal (não atravessa o balcão pelo meio)
    g.state.player = { x: 0.2, z: -1.2 }
    for (let i = 0; i < 60; i++) nudge(g, { x: 0, z: 1 }, 0.1)
    const counter = padariaHugInterior.fixtures.find(f => f.id === 'balcao-paes')!
    expect(g.state.player.z).toBeLessThanOrEqual(counter.z - counter.d / 2 - escala.adulto.raioColisao + 1e-4)

    // walkTo contorna o balcão e alcança o forno no fundo leste
    const forno = padariaHugInterior.fixtures.find(f => f.id === 'forno-padaria')!
    walkTo(g, forno.interactAt!)
    for (let i = 0; i < 200 && g.state.target; i++) step(g, 0.05)
    expect(dist(g.state.player, forno.interactAt!)).toBeLessThan(0.25)

    // npcPos devolve a posição interna da Frau Hug (e acompanha hugWork), não a da rua
    const posA = npcPos(g, 'hug')
    expect(Math.abs(posA.x)).toBeLessThan(padariaHugInterior.width / 2)
    expect(Math.abs(posA.z)).toBeLessThan(padariaHugInterior.depth / 2)
    for (let i = 0; i < 100; i++) step(g, 0.05)
    const posB = npcPos(g, 'hug')
    expect(dist(posA, posB)).toBeGreaterThan(0.1)
  })

  it('isola totalmente triggers da rua (Bächle, Lena, estação, NPCs da rua, nearbyOrderPoint e catchable)', () => {
    // Mapa de teste com água, estação, NPC de rua e Lena propositalmente nas coordenadas locais (0, 0)
    const hotMap = structuredClone(freiburgMapa)
    hotMap.water = [{ x: -3, z: -1.6 }, { x: 3, z: -1.6 }]
    hotMap.stations = [{ id: 'freiburg', at: { x: 0, z: -1.6 }, label: 'Estação teste' }]
    const hotCity = structuredClone(freiburg)
    hotCity.npcs[0].at = { x: 0, z: -1.6 }
    hotMap.anchors.lena = { x: 0, z: -1.6 }

    const g = newGame(hotCity, hotMap, 'A1', { now: 1000 }, rpg)
    expect(enterInterior(g, 'padaria-hug')).not.toBeNull()

    // Mesmo com barco fugindo colado às coordenadas locais, dentro do interior nada da rua dispara
    g.state.boat = 'fugindo'
    g.state.boats = [{ id: 0, s: 1, pos: { ...g.state.player }, dir: { x: 1, z: 0 }, moving: true, decoy: false, owner: 'lena' }]
    const boatBefore = { ...g.state.boats[0].pos }
    const lenaBefore = { ...g.state.posAtividade.lena }

    for (let i = 0; i < 30; i++) step(g, 0.1)

    expect(g.state.flags).not.toContain('lenda')
    expect(g.state.atStation).toBeNull()
    expect(g.state.phase).toBe('explorar')
    expect(g.state.node).toBeNull()
    expect(g.state.boats[0].pos).toEqual(boatBefore)
    expect(g.state.posAtividade.lena).toEqual(lenaBefore)
    expect(catchable(g)).toBeNull()
    expect(nearbyOrderPoint(g, ORDERS)).toBeNull()

    // objectivePos e hint permanecem no contexto interno (sem vazar coordenadas da rua)
    const obj = objectivePos(g)
    expect(obj).not.toBeNull()
    expect(Math.abs(obj!.x)).toBeLessThanOrEqual(padariaHugInterior.width / 2)
    expect(Math.abs(obj!.z)).toBeLessThanOrEqual(padariaHugInterior.depth / 2)
    expect(hint(g)).toContain('Bäckerei Hug')
  })

  it('ao sair para a rua, retorna a returnAt seguro e marca closedNear para evitar diálogo acidental na saída', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    enterInterior(g, 'padaria-hug')

    const exited = exitInterior(g)
    expect(exited?.id).toBe('padaria-hug')
    expect(g.state.interior).toBeNull()
    expect(g.state.player).toEqual(padariaHugInterior.portal.returnAt)
    expect(g.state.closedNear).toBe('hug')

    // Simular vários quadros logo após sair não dispara hug_oi automaticamente
    for (let i = 0; i < 20; i++) step(g, 0.1)
    expect(g.state.phase).toBe('explorar')
    expect(g.state.node).toBeNull()

    // Afastar-se da Frau Hug limpa closedNear normalmente
    setTarget(g, { x: -6, z: 12 })
    for (let i = 0; i < 120 && g.state.target; i++) step(g, 0.1)
    expect(g.state.closedNear).toBeNull()

    // Fallback seguro caso session.returnAt tenha sido corrompido para ponto bloqueado
    enterInterior(g, 'antiquario-weber')
    g.state.interior!.returnAt = { x: 3, z: -12 } // dentro do Münster
    const exitedWeber = exitInterior(g)
    expect(exitedWeber?.returnAt).toEqual(antiquarioWeberInterior.portal.returnAt)
    expect(isBlocked(freiburgMapa, g.state.player)).toBe(false)
  })
})

describe('persistência no save v3 e retrocompatibilidade v1/v2/v3', () => {
  it('preserva SAVE_VERSION = 3, omite interiors quando vazio e mantém retrocompatibilidade v1/v2/v3', () => {
    expect(SAVE_VERSION).toBe(3)

    // v1 legado (só lex)
    const fromV1 = migrate({ lex: { 'die Brezel': { heard: 1, understood: 0, said: 0, last: 1 } } })
    expect(fromV1.v).toBe(3)
    expect('interiors' in fromV1).toBe(false)

    // v2 legado
    const fromV2 = migrate({ v: 2, visitas: 2, lenaAmiga: true, lex: {}, profile: {}, interesses: [] })
    expect(fromV2.v).toBe(3)
    expect('interiors' in fromV2).toBe(false)

    // v3 sem interiores
    const rawEmpty = saveV({ visitas: 1, lenaAmiga: false })
    const parsedEmpty = JSON.parse(rawEmpty) as Record<string, unknown>
    expect('interiors' in parsedEmpty).toBe(false)
    expect('interiors' in migrate(rawEmpty)).toBe(false)
  })

  it('salva e restaura sessão ativa dentro de um interior com posição, visited e inspected intactos', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: 1000 }, rpg)
    enterInterior(g, 'antiquario-weber')
    g.state.player = { x: -1.1, z: 1.5 }
    expect(markFixtureInspected(g, 'antiquario-weber', 'vitrine-gravuras')).toBe(true)
    expect(markFixtureInspected(g, 'antiquario-weber', 'vitrine-gravuras')).toBe(false) // idempotente

    const captured = captureCityInteriors(g)!
    expect(captured.active?.id).toBe('antiquario-weber')
    expect(captured.visited).toEqual(['antiquario-weber'])
    expect(captured.inspected).toEqual([fixtureInspectKey('antiquario-weber', 'vitrine-gravuras')])

    // Não altera perfil pedagógico nem evidências
    expect(g.state.evidence).toEqual([])
    expect(g.state.profile.de.leitura.demonstrado).toBe(0)

    const serialized = saveV({
      visitas: 1,
      level: g.state.level,
      hero: g.state.hero,
      profile: g.state.profile,
      vocab: g.state.vocab,
      interiors: { freiburg: captured },
    })
    const migrated = migrate(serialized)
    expect(migrated.interiors?.freiburg).toEqual(captured)

    // Restaura passando SavedCityInteriors direto
    const gRestored = newGame(freiburg, freiburgMapa, 'A2', {
      interiors: migrated.interiors?.freiburg,
      now: 2000,
    }, rpg)
    expect(activeInterior(gRestored)?.id).toBe('antiquario-weber')
    expect(gRestored.state.player).toEqual({ x: -1.1, z: 1.5 })
    expect(gRestored.state.interior?.returnAt).toEqual(antiquarioWeberInterior.portal.returnAt)
    expect(gRestored.state.interiorHistory.visited).toEqual(['antiquario-weber'])
    expect(gRestored.state.interiorHistory.inspected).toEqual(['antiquario-weber:vitrine-gravuras'])

    // Restaura espalhando o SavedState completo (`...migrated`)
    const gSpread = newGame(freiburg, freiburgMapa, 'A2', { ...migrated, now: 3000 }, rpg)
    expect(activeInterior(gSpread)?.id).toBe('antiquario-weber')
    expect(gSpread.state.player).toEqual({ x: -1.1, z: 1.5 })
  })

  it('aplica fallbacks seguros se ID do interior não existe ou se posição/retorno salvos estiverem bloqueados', () => {
    // 1. ID inexistente volta para a rua preservando visited e inspected
    const missing = restoreInteriorSession(freiburgMapa, {
      active: { id: 'loja-removida', player: { x: 0, z: 0 }, returnAt: { ...padariaHugInterior.portal.returnAt }, returnHeading: 0 },
      visited: ['padaria-hug'],
      inspected: ['padaria-hug:forno-padaria'],
    })
    expect(missing.interior).toBeNull()
    expect(missing.player).toBeNull()
    expect(missing.history).toEqual({ visited: ['padaria-hug'], inspected: ['padaria-hug:forno-padaria'] })

    const gMissing = newGame(freiburg, freiburgMapa, 'A1', {
      interiors: {
        active: { id: 'loja-removida', player: { x: 0, z: 0 }, returnAt: { ...padariaHugInterior.portal.returnAt }, returnHeading: 0 },
        visited: ['padaria-hug'],
        inspected: ['padaria-hug:forno-padaria'],
      },
    }, rpg)
    expect(gMissing.state.interior).toBeNull()
    expect(gMissing.state.player).toEqual(freiburgMapa.anchors.start)
    expect(gMissing.state.interiorHistory.visited).toEqual(['padaria-hug'])

    // 2. Posição salva dentro de um sólido cai no spawnAt; returnAt bloqueado cai no portal.returnAt
    const blocked = restoreInteriorSession(freiburgMapa, {
      active: {
        id: 'padaria-hug',
        player: { x: 0.2, z: 0.35 }, // dentro do balcao-paes
        returnAt: { x: 3, z: -12 }, // dentro do Münster
        returnHeading: 1.23,
      },
      visited: [],
      inspected: ['padaria-hug:quadro-dia'],
    })
    expect(blocked.interior?.id).toBe('padaria-hug')
    expect(blocked.player).toEqual(padariaHugInterior.exit.spawnAt)
    expect(blocked.interior?.returnAt).toEqual(padariaHugInterior.portal.returnAt)
    expect(blocked.interior?.returnHeading).toBe(padariaHugInterior.portal.returnHeading)
    expect(blocked.history.visited).toContain('padaria-hug')
    expect(blocked.history.inspected).toEqual(['padaria-hug:quadro-dia'])

    // 3. Sanitização tolerante a dados inválidos ou chaves de protótipo
    const dirty = sanitizeCityInteriors({
      active: { id: '__proto__', player: { x: NaN, z: 0 }, returnAt: { x: 0, z: 0 }, returnHeading: Infinity },
      visited: ['padaria-hug', '', '__proto__', 'padaria-hug', 42],
      inspected: ['padaria-hug:forno-padaria', null, 'constructor'],
    })
    expect(dirty.active).toBeUndefined()
    expect(dirty.visited).toEqual(['padaria-hug'])
    expect(dirty.inspected).toEqual(['padaria-hug:forno-padaria'])
    expect(normalizeInteriorsMap({ __proto__: dirty, freiburg: { visited: [], inspected: [] } })).toEqual({})
  })
})

describe('contrato de interação por interface e zero hardcoding no motor', () => {
  it('prioriza saída junto à porta e despacha dialog (com fallback pós-doneFlag), order, inspect (com variants) e exit', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    enterInterior(g, 'padaria-hug')

    const calls: string[] = []
    const inspectLog: Array<{ id: string; textPt: string; textDe?: string }> = []
    const orderIds: string[] = []
    const host: InteriorHost = {
      openDialog: req => {
        calls.push(`dialog:${req.node}:${req.speakerId}`)
        openDialogNode(g, req.node, req.speakerId)
      },
      openOrder: req => {
        calls.push(`order:${req.orderId}`)
        orderIds.push(req.orderId)
      },
      openInspect: req => {
        calls.push(`inspect:${req.id}`)
        inspectLog.push({ id: req.id, textPt: req.payload.textPt, textDe: req.payload.textDe })
      },
      exit: () => {
        calls.push('exit')
        exitInterior(g)
      },
      onChanged: () => { calls.push('changed') },
    }

    // 1. Saída priorizada junto à porta
    g.state.player = { x: 0, z: -2.6 }
    const exitAction = nearbyInteriorAction(g)!
    expect(exitAction.kind).toBe('exit')
    expect(exitAction.label).toBe('Sair para a Münsterplatz')

    // 2. Vitrine de encomendas -> order 'hug-padaria' via interface
    const vitrine = padariaHugInterior.fixtures.find(f => f.id === 'vitrine-encomendas')!
    g.state.player = { ...vitrine.interactAt! }
    const orderAction = nearbyInteriorAction(g)!
    expect(orderAction.kind).toBe('order')
    expect(executeInteriorAction(g, orderAction, host)).toBe(true)
    expect(orderIds).toEqual(['hug-padaria'])

    // 3. Quadro do dia -> inspect com variação por flag (sem flags vs. padaria + devolvido)
    const quadro = padariaHugInterior.fixtures.find(f => f.id === 'quadro-dia')!
    g.state.player = { ...quadro.interactAt! }
    const quadroAction = nearbyInteriorAction(g)!
    expect(quadroAction.kind).toBe('inspect')
    executeInteriorAction(g, quadroAction, host)
    expect(inspectLog.at(-1)?.textDe).toContain('Brezel, Laugenstange und Nusszopf')
    expect(g.state.interiorHistory.inspected).toContain('padaria-hug:quadro-dia')

    // 4. Frau Hug antes de 'padaria' abre diálogo hug_oi e conclui a quest normalmente dentro da padaria
    g.state.player = { x: 0.1, z: -0.45 }
    const hugAction = nearbyInteriorAction(g)!
    expect(hugAction.targetKind).toBe('npc')
    expect(hugAction.kind).toBe('dialog')
    executeInteriorAction(g, hugAction, host)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.node).toBe('hug_oi')
    expect(g.state.talking).toBe('hug')

    choose(g, visibleChoices(g).find(c => c.de.includes('Ja'))!)
    expect(g.state.node).toBe('hug_tuete')
    choose(g, visibleChoices(g).find(c => c.effect === 'padaria')!)
    expect(g.state.phase).toBe('explorar')
    expect(g.state.flags).toContain('padaria')
    expect(g.state.hero.items.brezel).toBe(1)

    // 5. Frau Hug depois de 'padaria' usa fallbackInspect (e reage a 'devolvido' sem duplicar recompensa)
    g.state.flags.push('devolvido')
    const brezelCount = g.state.hero.items.brezel
    const hugAfter = nearbyInteriorAction(g)!
    executeInteriorAction(g, hugAfter, host)
    expect(g.state.phase).toBe('explorar')
    expect(g.state.hero.items.brezel).toBe(brezelCount)
    expect(inspectLog.at(-1)?.id).toBe('hug')
    expect(inspectLog.at(-1)?.textDe).toContain('Lena')

    // Quadro agora seleciona a variante ['padaria', 'devolvido']
    const quadroResolved = resolveInspectPayload(
      (quadro.interaction as Extract<typeof quadro.interaction, { kind: 'inspect' }>).payload,
      g.state,
    )
    expect(quadroResolved.matchedVariant?.if).toEqual(['padaria', 'devolvido'])
    expect(quadroResolved.textPt).toContain('Lena')

    // 6. Sair pelo host
    g.state.player = { x: 0, z: -2.6 }
    executeInteriorAction(g, nearbyInteriorAction(g)!, host)
    expect(g.state.interior).toBeNull()
    expect(calls).toContain('exit')

    // 7. Antiquariat Weber: order 'weber-alsacia' e variações narrativas (weber:feito / weber:entregue)
    enterInterior(g, 'antiquario-weber')
    const desk = antiquarioWeberInterior.fixtures.find(f => f.id === 'balcao-weber')!
    g.state.player = { ...desk.interactAt! }
    executeInteriorAction(g, nearbyInteriorAction(g)!, host)
    expect(orderIds).toEqual(['hug-padaria', 'weber-alsacia'])

    const livro = antiquarioWeberInterior.fixtures.find(f => f.id === 'livro-registros')!
    const livroPayload = (livro.interaction as Extract<typeof livro.interaction, { kind: 'inspect' }>).payload
    expect(resolveInspectPayload(livroPayload, { flags: [] }).textPt).toContain('Strasbourg')
    expect(resolveInspectPayload(livroPayload, { flags: ['weber:feito'] }).textPt).toContain('Maison Kammerzell')
    expect(resolveInspectPayload(livroPayload, { flags: ['weber:feito', 'weber:entregue'] }).textPt).toContain('ponte sobre o Reno')

    const weberNpc = antiquarioWeberInterior.npcs.find(n => n.id === 'weber')!
    g.state.player = { x: 0.3, z: -0.35 }
    const weberAction = nearbyInteriorAction(g)!
    expect(weberAction.targetKind).toBe('npc')
    expect(weberAction.targetId).toBe(weberNpc.id)
    executeInteriorAction(g, weberAction, host)
    expect(inspectLog.at(-1)?.id).toBe('conversa-weber')
  })

  it('mantém pureza em src/content/interiores.ts e zero hardcoding de IDs concretos no motor', () => {
    const contentSrc = readFileSync(join(process.cwd(), 'src/content/interiores.ts'), 'utf8')
    expect(validateContentPurity('interiores.ts', contentSrc)).toEqual([])
    expect(findPaidApiReferences(contentSrc)).toEqual([])

    const coreSrc = readFileSync(join(process.cwd(), 'src/core/interiores.ts'), 'utf8')
    expect(coreSrc).not.toMatch(/from\s+['"]three['"]|document\b|window\b|localStorage\b/)

    const engineFiles = [
      'src/core/interiores.ts',
      'src/core/map.ts',
      'src/core/game.ts',
      'src/core/encomendas.ts',
      'src/core/pedagogia.ts',
      'src/core/validar-conteudo.ts',
    ]
    for (const rel of engineFiles) {
      const src = readFileSync(join(process.cwd(), rel), 'utf8')
      expect(src, rel).not.toMatch(/padaria-hug|antiquario-weber|weber-alsacia/)
      if (rel !== 'src/core/game.ts') expect(src, rel).not.toContain('hug-padaria')
    }
  })
})

describe('auditoria #133: transições e navegação reais', () => {
  it('caminha da âncora inicial aos dois portais na praça ×1,5 e entra pelo ponto real', () => {
    for (const def of freiburgInteriors) {
      const g = newGame(freiburg, freiburgMapa, 'A1', {
        progress: { flags: ['devolvido', 'padaria', 'reencontro', 'rennen:nein'], boat: 'devolvido', evidence: [], savedByChallenge: {}, challengeAssists: {}, choiceReasons: {} },
      })
      walkTo(g, def.portal.at)
      for (let i = 0; i < 3600 && g.state.target; i++) {
        step(g, 1 / 30)
        expect(isBlocked(freiburgMapa, g.state.player)).toBe(false)
        expect(g.state.phase).toBe('explorar')
      }
      expect(dist(g.state.player, def.portal.at)).toBeLessThan(0.16)
      expect(nearbyPortal(g)?.interior).toBe(def)
      expect(enterInterior(g, def.id)).toBe(def)
      expect(g.state.player).toEqual(def.exit.spawnAt)
      expect(exitInterior(g)?.returnAt).toEqual(def.portal.returnAt)
    }
  })

  it('gate rejeita ligação de encomenda quebrada em fixture ou NPC de um interior', () => {
    const invalid = structuredClone(padariaHugInterior)
    const fixture = invalid.fixtures.find(f => f.interaction?.kind === 'order')!
    fixture.interaction = { kind: 'order', orderId: 'encomenda-ausente' }
    const brokenWorld = {
      ...world,
      cities: {
        ...world.cities,
        freiburg: { ...world.cities.freiburg, map: { ...freiburgMapa, interiors: [invalid] } },
      },
    }
    const result = validateWorldContent(brokenWorld, QUESTS, rpg, { orders: ORDERS })
    expect(result.errors.filter(e => e.code === 'interior-order-link')).toHaveLength(1)
    const wrongCity = ORDERS.map(o => ({
      ...o,
      cluePoint: { ...o.cluePoint, cityId: 'strasbourg' },
      counterPoint: { ...o.counterPoint, cityId: 'strasbourg' },
      returnPoint: { ...o.returnPoint, cityId: 'strasbourg' },
    }))
    const result2 = validateWorldContent(world, QUESTS, rpg, { orders: wrongCity })
    expect(result2.errors.filter(e => e.code === 'interior-order-link')).toHaveLength(2)
  })

  it('não aceita uma segunda entrada nem ação contextual obsoleta (distância, diálogo ou outro espaço)', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    enterInterior(g, padariaHugInterior.id)
    const fixture = padariaHugInterior.fixtures.find(f => f.interaction?.kind === 'inspect')!
    g.state.player = { ...fixture.interactAt! }
    const action = nearbyInteriorAction(g)!
    expect(action.targetId).toBe(fixture.id)
    const session = structuredClone(g.state.interior)
    const rev = g.state.memoryRevision
    expect(enterInterior(g, antiquarioWeberInterior.id)).toBeNull()
    expect(g.state.interior).toEqual(session)
    expect(g.state.memoryRevision).toBe(rev)
    const open = () => { throw new Error('ação obsoleta não pode chegar ao host') }
    const host: InteriorHost = { openDialog: open, openOrder: open, openInspect: open, exit: open }
    g.state.player = { ...padariaHugInterior.exit.spawnAt }
    expect(executeInteriorAction(g, action, host)).toBe(false)
    g.state.player = { ...fixture.interactAt! }
    g.state.phase = 'dialogo'
    expect(executeInteriorAction(g, action, host)).toBe(false)
    g.state.phase = 'explorar'
    exitInterior(g)
    expect(executeInteriorAction(g, action, host)).toBe(false)
    enterInterior(g, antiquarioWeberInterior.id)
    expect(executeInteriorAction(g, action, host)).toBe(false)
    expect(g.state.interiorHistory.inspected).toEqual([])
  })

  it('toques nos móveis e na soleira encaminham para pontos interativos reais sem prender o jogador', () => {
    for (const def of freiburgInteriors) {
      const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
      enterInterior(g, def.id)
      const go = (p: { x: number; z: number }) => {
        setTarget(g, p)
        for (let i = 0; i < 900 && g.state.target; i++) {
          step(g, 1 / 30)
          expect(isInteriorBlocked(def, g.state.player)).toBe(false)
        }
        expect(g.state.target).toBeNull()
      }
      for (const f of def.fixtures.filter(f => f.interaction && f.interactAt)) {
        go({ x: f.x, z: f.z })
        expect(dist(g.state.player, f.interactAt!), f.id).toBeLessThan(0.16)
        expect(nearbyInteriorAction(g)?.targetId, f.id).toBe(f.id)
      }
      go(def.exit.at)
      expect(nearbyInteriorAction(g)?.kind).toBe('exit')
      exitInterior(g)
      expect(g.state.player).toEqual(def.portal.returnAt)
      if (def === padariaHugInterior) expect(g.state.closedNear).toBe('hug')
      step(g, 1 / 30)
      expect(g.state.phase).toBe('explorar')
    }
  })

  it('save de preview na escala antiga restaura a sala e corrige o retorno caminhável distante da fachada', () => {
    const oldReturn = { x: -4, z: 14.3 }
    expect(isBlocked(freiburgMapa, oldReturn)).toBe(false)
    const g = newGame(freiburg, freiburgMapa, 'A1', {
      interiors: {
        active: { id: padariaHugInterior.id, player: { x: -2, z: -1 }, returnAt: oldReturn, returnHeading: 0 },
        visited: [padariaHugInterior.id], inspected: ['padaria-hug:quadro-dia'],
      },
    })
    expect(g.state.player).toEqual({ x: -2, z: -1 })
    expect(g.state.interior?.returnAt).toEqual(padariaHugInterior.portal.returnAt)
    expect(g.state.interior?.returnHeading).toBe(padariaHugInterior.portal.returnHeading)
    exitInterior(g)
    step(g, 1 / 30)
    expect(g.state.player).toEqual(padariaHugInterior.portal.returnAt)
    expect(g.state.closedNear).toBe('hug')
    expect(g.state.phase).toBe('explorar')
    expect(g.state.interiorHistory.inspected).toEqual(['padaria-hug:quadro-dia'])
  })

  it('preserva relógio da cidade, capítulos do cap. 2 e evita disparo acidental de capítulo ao sair do interior', () => {
    const quinta20h = new Date(2026, 11, 10, 20, 0).getTime()
    const segunda9h = new Date(2026, 11, 7, 9, 0).getTime()
    const gQui = newGame(freiburg, freiburgMapa, 'A2', { now: quinta20h }, rpg)
    expect(has(gQui.state, 'dia:qui')).toBe(true)
    expect(has(gQui.state, 'periodo:noite')).toBe(true)
    expect(has(gQui.state, '!feira')).toBe(true)

    const gSeg = newGame(freiburg, freiburgMapa, 'A2', { now: segunda9h }, rpg)
    expect(has(gSeg.state, 'dia:seg')).toBe(true)
    expect(has(gSeg.state, 'feira')).toBe(true)

    // Capítulo 2 (Joris): capituloAtual avança normalmente na rua e permanece isolado dentro do interior
    const joris = freiburg.npcs.find(n => n.id === 'joris')!
    expect(capituloAtual(gQui.state, joris)?.node).toBe('joris_oi')
    gQui.state.flags.push('joris:c1')
    expect(capituloAtual(gQui.state, joris)).toBeNull()
    gQui.state.flags.push('sommer:platz')
    expect(capituloAtual(gQui.state, joris)).toMatchObject({ node: 'joris_c2', done: 'joris:c2' })

    // Dentro de um interior, moradores dos caps. 1 e 2 da rua não abrem diálogo nem vazam em objectivePos/hint
    gQui.state.player = { ...padariaHugInterior.portal.at }
    enterInterior(gQui, padariaHugInterior.id)
    for (let i = 0; i < 10; i++) step(gQui, 1 / 30)
    expect(gQui.state.phase).toBe('explorar')
    expect(gQui.state.node).toBeNull()
    expect(hint(gQui)).toContain(padariaHugInterior.name)

    // Concluir diálogo de capítulo 2 na rua marca `joris:c2` (preservando capituloAtual em choose)
    exitInterior(gQui)
    gQui.state.closedNear = null
    gQui.state.player = { x: joris.at.x + 1.0, z: joris.at.z }
    step(gQui, 1 / 30)
    expect(gQui.state.node).toBe('joris_c2')
    const cap2Choice = visibleChoices(gQui).find(c => c.de.startsWith('Frau Sommer hat Platz'))!
    choose(gQui, cap2Choice)
    expect(gQui.state.flags).toContain('joris:c2')

    // Ao sair junto a um morador cujo capítulo 1 já terminou mas o capítulo 2 está ativo (mesmo com flag de relógio),
    // closedNear prioriza o morador com capítulo ativo e impede abertura acidental na rua.
    const cap2NearExitCity = {
      ...freiburg,
      npcs: [
        {
          ...freiburg.npcs.find(n => n.id === 'hug')!,
          at: { x: padariaHugInterior.portal.returnAt.x + 0.1, z: padariaHugInterior.portal.returnAt.z },
          rotinaTrabalho: undefined, // cenário sintético: morador parado na âncora deslocada
        },
        {
          ...joris,
          // parado junto à porta (sem ronda): o caso é a prioridade do closedNear, não a rotina viva
          at: { x: padariaHugInterior.portal.returnAt.x + 0.6, z: padariaHugInterior.portal.returnAt.z },
          ronda: undefined,
          capitulos: [{ node: 'joris_c2', if: ['sommer:platz', 'dia:qui'], done: 'joris:c2' }],
        },
      ],
    }
    const gExit = newGame(cap2NearExitCity, freiburgMapa, 'A2', { now: quinta20h }, rpg)
    gExit.state.flags.push('padaria', 'joris:c1', 'sommer:platz')
    gExit.state.player = { ...padariaHugInterior.portal.at }
    enterInterior(gExit, padariaHugInterior.id)
    exitInterior(gExit)
    expect(gExit.state.closedNear).toBe('joris')
    step(gExit, 1 / 30)
    expect(gExit.state.phase).toBe('explorar')
    expect(gExit.state.node).toBeNull()
  })
})

describe('Cairo (#309): interior da ahwa do ʿAmm Sayyid', () => {
  const { content: cairo, map: cairoMapa } = world.cities.cairo!
  const ahwa = ahwaSayyidInterior
  const caixa = cairoMapa.boxes.find(b => b.name === CAIRO_NOMES.ahwa)!

  it('é registrado no mapa do Cairo e passa em validateInteriorDef (pé-direito, porta, balcão, corredores, alcance)', () => {
    expect(cairoMapa.interiors).toEqual(cairoInteriors)
    expect(cairoInteriors.map(i => i.id)).toEqual(['ahwa-sayyid'])
    expect(ahwa.cityId).toBe('cairo')
    const res = validateInteriorDef(ahwa, cairoMapa, cairo)
    expect(res.errors).toEqual([])
    expect(res.ok).toBe(true)
    // tema próprio: só peças pintadas do Cairo (ahwa_*), nada emprestado de Freiburg/Strasbourg/Kyoto
    for (const f of ahwa.fixtures) expect(f.modelo === undefined || f.modelo.startsWith('interior/ahwa_'), f.id).toBe(true)
    expect(ahwa.fixtures.find(f => f.kind === 'balcao')!.top).toBe(escala.mobiliario.balcao)
  })

  it('portal dentro do vestíbulo da caixa da ahwa (entry east) e returnAt livre na calçada, longe dos moradores', () => {
    expect(caixa.entry).toBe('east')
    expect(ahwa.portal.facing).toBe('east')
    const fachada = caixa.x + caixa.w / 2
    // no vestíbulo: entre a fachada e o fundo do recuo, alinhado ao vão da porta
    expect(ahwa.portal.at.x).toBeLessThan(fachada)
    expect(ahwa.portal.at.x).toBeGreaterThan(fachada - escala.porta.vestibulo)
    expect(Math.abs(ahwa.portal.at.z - caixa.z)).toBeLessThan(escala.porta.largura / 2)
    expect(isBlocked(cairoMapa, ahwa.portal.at)).toBe(false)
    // retorno na rua, fora da caixa
    expect(ahwa.portal.returnAt.x).toBeGreaterThan(fachada)
    expect(isBlocked(cairoMapa, ahwa.portal.returnAt)).toBe(false)
    for (const n of cairo.npcs) expect(dist(ahwa.portal.returnAt, n.at), n.id).toBeGreaterThan(2.6)
    // da calçada até o portal anda-se sem bater no batente
    const rota = walkingRoute(cairoMapa, ahwa.portal.returnAt, ahwa.portal.at)
    expect(dist(rota[rota.length - 1], ahwa.portal.at)).toBeLessThan(0.25)
  })

  it('enterInterior → inspecionar o cardápio em árabe → exitInterior sem bloqueio nem diálogo acidental', () => {
    const g = newGame(cairo, cairoMapa, 'A1', { now: 1000 }, rpg)
    g.state.player = { ...ahwa.portal.at }
    expect(nearbyPortal(g)?.interior.id).toBe('ahwa-sayyid')
    expect(enterInterior(g, 'ahwa-sayyid')?.id).toBe('ahwa-sayyid')
    expect(activeInterior(g)?.id).toBe('ahwa-sayyid')
    expect(g.state.player).toEqual(ahwa.exit.spawnAt)
    expect(hint(g)).toContain('ahwa')

    const inspecoes: { id: string; textDe?: string; textPt: string }[] = []
    const host: InteriorHost = {
      openDialog: req => { openDialogNode(g, req.node, req.speakerId) },
      openOrder: () => { throw new Error('a ahwa não tem encomenda') },
      openInspect: req => { inspecoes.push({ id: req.id, textDe: req.payload.textDe, textPt: req.payload.textPt }) },
      exit: () => { exitInterior(g) },
    }
    // anda até o cardápio pela rota interna
    const cardapio = ahwa.fixtures.find(f => f.id === 'ahwa-cardapio')!
    walkTo(g, cardapio.interactAt!)
    for (let i = 0; i < 300 && g.state.target; i++) step(g, 0.05)
    expect(dist(g.state.player, cardapio.interactAt!)).toBeLessThan(0.25)
    const acao = nearbyInteriorAction(g)!
    expect(acao.targetId).toBe('ahwa-cardapio')
    expect(executeInteriorAction(g, acao, host)).toBe(true)
    expect(inspecoes[0].id).toBe('ahwa-cardapio')
    expect(inspecoes[0].textDe).toMatch(/شاي/)
    expect(inspecoes[0].textDe).toMatch(/قهوة/)
    expect(inspecoes[0].textPt).toMatch(/^«/)
    expect(g.state.interiorHistory.inspected).toContain(fixtureInspectKey('ahwa-sayyid', 'ahwa-cardapio'))
    const vocab = (cardapio.interaction as { payload: { vocab: { de: string }[] } }).payload.vocab.map(w => w.de)
    expect(vocab).toEqual(expect.arrayContaining(['شاي', 'قهوة']))

    // o Sayyid lá dentro abre a mesma cena da calçada
    const sayyid = ahwa.npcs.find(n => n.id === 'sayyid')!
    expect(sayyid.interaction).toMatchObject({ kind: 'dialog', node: 'sayyid_ahwa', doneFlag: 'sayyid:ahwa' })

    // volta à porta e sai para a calçada
    walkTo(g, exitApproachPoint(ahwa))
    for (let i = 0; i < 300 && g.state.target; i++) step(g, 0.05)
    const sair = nearbyInteriorAction(g)!
    expect(sair.kind).toBe('exit')
    expect(executeInteriorAction(g, sair, host)).toBe(true)
    expect(g.state.interior).toBeNull()
    expect(g.state.player).toEqual(ahwa.portal.returnAt)
    expect(isBlocked(cairoMapa, g.state.player)).toBe(false)
    for (let i = 0; i < 20; i++) step(g, 0.1)
    expect(g.state.phase).toBe('explorar')
    expect(g.state.node).toBeNull()
  })

  it('toda fixture interativa e o Sayyid são alcançáveis por walkingRoute a partir de spawnAt', () => {
    const iMap = interiorMapData(ahwa)
    for (const f of ahwa.fixtures.filter(f => f.interaction)) {
      const rota = walkingRoute(iMap, ahwa.exit.spawnAt, f.interactAt!)
      expect(dist(rota[rota.length - 1], f.interactAt!), f.id).toBeLessThan(0.25)
      const p = f.interaction as { kind: string; payload?: { textDe?: string } }
      expect(p.kind).toBe('inspect')
      expect(p.payload?.textDe, f.id).toMatch(/[؀-ۿ]/)
    }
    expect(isInteriorBlocked(ahwa, ahwa.npcs[0].at)).toBe(false)
  })
})

describe("Xi'an: loja de paomo do Lǎo Mǎ (paomo-laoma)", () => {
  const xianCity = world.cities.xian!
  it('valida estrutura: escala, portal/returnAt na Beiyuanmen, spawn ligado à saída, balcão, corredores e alcance de fixtures e NPC', async () => {
    const { paomoLaomaInterior, xianInteriors } = await import('../content/xian-interiores.ts')
    expect(xianCity.map.interiors).toBe(xianInteriors)
    expect(xianInteriors.map(i => i.id)).toEqual(['paomo-laoma'])
    const def = paomoLaomaInterior
    expect(def.cityId).toBe('xian')
    const res = validateInteriorDef(def, xianCity.map, xianCity.content)
    expect(res.errors).toEqual([])

    // portal no vestíbulo da caixa nomeada da loja; returnAt livre na rua
    const loja = xianCity.map.boxes.find(b => b.name?.includes('泡馍'))!
    expect(loja.entry).toBe('west')
    expect(def.portal.at.x).toBeGreaterThan(loja.x - loja.w / 2)
    expect(def.portal.at.x).toBeLessThan(loja.x - loja.w / 2 + escala.porta.vestibulo)
    expect(def.portal.returnAt.x).toBeLessThan(loja.x - loja.w / 2)
    expect(isBlocked(xianCity.map, def.portal.returnAt)).toBe(false)

    // tema próprio, só peças pintadas próprias (paomo_*), sem GLB nem mosaico de Freiburg
    expect(def.portal.mosaic).toBeUndefined()
    for (const f of def.fixtures) { expect(f.modelo === undefined || f.modelo.startsWith('interior/paomo_'), f.id).toBe(true); expect(f.stock ?? 'nenhum', f.id).toBe('nenhum') }
    const kinds = new Set(def.fixtures.map(f => f.kind))
    for (const k of ['balcao', 'forno', 'quadro', 'mesa'] as const) expect(kinds).toContain(k)
    expect(def.fixtures.find(f => f.kind === 'quadro')!.solid).toBe(false)
    const balcao = def.fixtures.find(f => f.kind === 'balcao')!
    expect(balcao.top).toBeGreaterThanOrEqual(escala.limites.balcaoM[0])
    expect(balcao.top).toBeLessThanOrEqual(escala.limites.balcaoM[1])

    const iMap = interiorMapData(def)
    const route = walkingRoute(iMap, def.exit.spawnAt, exitApproachPoint(def))
    expect(dist(route[route.length - 1], exitApproachPoint(def))).toBeLessThanOrEqual(0.25)
    for (const f of def.fixtures.filter(x => x.interaction)) {
      const alvo = f.interactAt!
      const r = walkingRoute(iMap, def.exit.spawnAt, alvo)
      expect(dist(r[r.length - 1], alvo), f.id).toBeLessThanOrEqual(0.25)
    }
    // o Lǎo Mǎ fica atrás do balcão e é alcançável da frente dele
    const laoma = def.npcs.find(n => n.id === 'laoma')!
    expect(laoma.modelo).toBe('fig_trabalhador')
    expect(laoma.at.z).toBeGreaterThan(balcao.z + balcao.d / 2)
    const frente = { x: laoma.at.x, z: balcao.z - balcao.d / 2 - escala.adulto.raioColisao - 0.05 }
    const r = walkingRoute(iMap, def.exit.spawnAt, frente)
    expect(dist(r[r.length - 1], frente)).toBeLessThanOrEqual(0.25)
    expect(dist(frente, laoma.at)).toBeLessThanOrEqual(laoma.interactRadius!)
  })

  it('entra pela Beiyuanmen, inspeciona o cardápio, pede e paga o paomo com o Lǎo Mǎ, cai no fallback e sai para a rua', async () => {
    const { paomoLaomaInterior: def } = await import('../content/xian-interiores.ts')
    const g = newGame(xianCity.content, xianCity.map, 'A1', { now: 1000 }, rpg)
    g.state.flags.push('xiaoyun:beiyuanmen')
    g.state.player = { ...def.portal.at }
    expect(nearbyPortal(g)?.interior.id).toBe('paomo-laoma')
    expect(enterInterior(g, 'paomo-laoma')?.id).toBe('paomo-laoma')
    expect(g.state.player).toEqual(def.exit.spawnAt)

    const inspectLog: Array<{ id: string; textPt: string }> = []
    const host: InteriorHost = {
      openDialog: req => openDialogNode(g, req.node, req.speakerId),
      openOrder: () => {},
      openInspect: req => { inspectLog.push({ id: req.id, textPt: req.payload.textPt }) },
      exit: () => exitInterior(g),
      onChanged: () => {},
    }
    const cardapio = def.fixtures.find(f => f.id === 'paomo-cardapio')!
    g.state.player = { ...cardapio.interactAt! }
    executeInteriorAction(g, nearbyInteriorAction(g)!, host)
    expect(inspectLog.at(-1)?.textPt).toContain('Xiǎo Yún') // variante: a Xiǎo Yún mandou o herói
    expect(g.state.interiorHistory.inspected).toContain('paomo-laoma:paomo-cardapio')

    const balcao = def.fixtures.find(f => f.kind === 'balcao')!
    g.state.player = { x: 1.95, z: balcao.z - balcao.d / 2 - 0.45 }
    const fala = nearbyInteriorAction(g)!
    expect(fala.targetKind).toBe('npc')
    executeInteriorAction(g, fala, host)
    expect(g.state.node).toBe('laoma_paomo')
    expect(g.state.talking).toBe('laoma')
    expect(visibleChoices(g)[0].ok).toBe(false)
    choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
    expect(g.state.node).toBe('laoma_pago')
    choose(g, visibleChoices(g).find(c => c.ok && !c.info)!)
    expect(g.state.flags).toContain('laoma:paomo')
    expect(g.state.hero.items.paomo).toBe(1)

    g.state.phase = 'explorar'
    executeInteriorAction(g, nearbyInteriorAction(g)!, host)
    expect(inspectLog.at(-1)?.id).toBe('laoma')

    g.state.player = { x: 0, z: def.exit.at.z + 0.6 }
    const saida = nearbyInteriorAction(g)!
    expect(saida.kind).toBe('exit')
    expect(saida.label).toBe('Sair para a Beiyuanmen')
    executeInteriorAction(g, saida, host)
    expect(g.state.interior).toBeNull()
    expect(g.state.player).toEqual(def.portal.returnAt)
  })
})
