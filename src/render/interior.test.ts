// Testes sem navegador (Node/Vitest) do kit 3D reutilizável de interiores,
// câmera interna, isolamento rua ↔ interior, carregamento sob demanda e gestos de NPCs.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { elenco } from '../content/elenco.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { antiquarioWeberInterior, padariaHugInterior } from '../content/interiores.ts'
import { rpg } from '../content/rpg.ts'
import { escala } from '../core/escala.ts'
import { newGame } from '../core/game.ts'
import { enterInterior, exitApproachPoint, exitInterior, interiorNpcPosition, isInteriorBlocked, interiorWallSolids as coreWalls } from '../core/interiores.ts'
import type { Vec } from '../core/types.ts'
import { streetCamera } from './camera.ts'
import {
  boardTexture,
  INTERIOR_THEMES,
  buildInteriorScene,
  createInteriorManager,
  extractInteriorSession,
  extractMapInteriors,
  interiorCameraSolids,
  interiorIsBlocked,
  interiorMoveToward,
  interiorWallSolids,
  resolveInteriorRoom,
  resolveInteriorTheme,
  type InteriorDef,
} from './interior.ts'
import type { Ator } from './modelo.ts'
import { person, updatePlayer } from './person.ts'
import { createSpaceBridge, interiorEntranceMarker } from './scene.ts'

const PADARIA_HUG: InteriorDef = {
  id: 'padaria-hug',
  name: 'Bäckerei Hug',
  w: 7.6,
  d: 6.0,
  h: 3.25,
  theme: 'padaria',
  spawn: { x: 0, z: 1.75 },
  spawnHeading: Math.PI,
  exit: { at: { x: 0, z: 3.0 }, side: 'south' },
  entrance: {
    at: { x: -4, z: 15.2 },
    side: 'north',
    buildingName: 'Bäckerei Hug',
    returnAt: { x: -4, z: 14.2 },
    returnHeading: Math.PI,
  },
  fixtures: [
    {
      id: 'balcao-hug',
      kind: 'balcao',
      label: 'Balcão de pães',
      solid: { x: 0.9, z: -0.95, w: 3.0, d: 0.80, bottom: 0, top: escala.mobiliario.balcao },
      stock: 'paes',
      vitrine: true,
    },
    {
      id: 'estante-paes',
      kind: 'estante',
      label: 'Estante de pães',
      solid: { x: -1.1, z: -2.68, w: 3.2, d: 0.56, bottom: 0, top: 2.10 },
      stock: 'paes',
    },
    {
      id: 'vitrine-paes',
      kind: 'vitrine',
      label: 'Vitrine de Brezeln',
      solid: { x: -3.28, z: 0.1, w: 0.85, d: 2.1, bottom: 0, top: 1.32 },
      stock: 'paes',
    },
    {
      id: 'forno-hug',
      kind: 'forno',
      label: 'Forno a lenha',
      solid: { x: 2.85, z: -2.35, w: 1.5, d: 1.15, bottom: 0, top: 2.45 },
    },
    {
      id: 'quadro-cardapio',
      kind: 'quadro',
      label: 'Cardápio',
      solid: { x: -3.74, z: -1.6, w: 0.08, d: 1.4, bottom: 1.45, top: 2.25 },
      stock: 'cardapio',
      text: 'Bäckerei Hug\nBrezel · 1,00 €\nLaugenstange · Nusszopf',
      collides: false,
    },
  ],
  npcs: [
    {
      id: 'hug',
      who: 'hug',
      at: { x: 0, z: -1.9 },
      node: 'hug_oi',
      done: 'padaria',
      color: '#7a4e7e',
      apron: '#ffffff',
      work: true,
      modelo: 'frau_hug',
    },
  ],
}

const ANTIQUARIO_WEBER: InteriorDef = {
  id: 'antiquario-weber',
  name: 'Antiquariat Weber',
  w: 6.4,
  d: 5.6,
  h: 3.15,
  theme: 'antiquario',
  spawn: { x: 0, z: 1.55 },
  spawnHeading: Math.PI,
  exit: { at: { x: 0, z: 2.8 }, side: 'south' },
  entrance: {
    at: { x: 27.6, z: -4 },
    side: 'west',
    sign: 'Antiquariat Weber',
    returnAt: { x: 26.4, z: -4 },
    returnHeading: -Math.PI / 2,
  },
  fixtures: [
    {
      id: 'balcao-weber',
      kind: 'balcao',
      label: 'Escrivaninha de Herr Weber',
      solid: { x: 1.25, z: -1.15, w: 2.1, d: 0.78, bottom: 0, top: escala.mobiliario.balcao },
      stock: 'livros',
      vitrine: false,
    },
    {
      id: 'estante-oeste',
      kind: 'estante',
      label: 'Estante de volumes raros',
      solid: { x: -2.88, z: -0.35, w: 0.56, d: 3.4, bottom: 0, top: 2.20 },
      stock: 'livros',
    },
    {
      id: 'estante-norte',
      kind: 'estante',
      label: 'Estante da Alsácia',
      solid: { x: -1.15, z: -2.48, w: 2.5, d: 0.56, bottom: 0, top: 2.20 },
      stock: 'livros',
    },
    {
      id: 'vitrine-gravuras',
      kind: 'vitrine',
      label: 'Vitrine de gravuras do Reno',
      solid: { x: 2.68, z: 0.45, w: 0.84, d: 1.9, bottom: 0, top: 1.28 },
      stock: 'gravuras',
    },
    {
      id: 'mesa-leitura',
      kind: 'mesa',
      label: 'Mesa de leitura',
      solid: { x: -1.15, z: 0.15, w: 1.25, d: 0.85, bottom: 0, top: 0.78 },
      stock: 'livros',
    },
    {
      id: 'mapa-alsacia',
      kind: 'quadro',
      label: 'Mapa do Alto Reno e Alsácia',
      solid: { x: 1.45, z: -2.74, w: 1.7, d: 0.08, bottom: 1.35, top: 2.25 },
      stock: 'mapas',
      text: 'Oberrhein · Freiburg & Elsass',
      collides: false,
    },
  ],
  npcs: [
    {
      id: 'weber',
      who: 'weber',
      at: { x: 1.25, z: -2.05 },
      color: '#4b3f72',
      work: false,
    },
  ],
}

function makeFakeDeps() {
  const modelCalls: string[] = []
  const actorCalls: string[] = []
  const playedClips: string[] = []

  const loadModel = async (nome: string, tamanho: number) => {
    modelCalls.push(nome)
    const g = new THREE.Group()
    g.name = `mock-model:${nome}`
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(tamanho, tamanho * 0.6, tamanho * 0.6),
      new THREE.MeshStandardMaterial({ color: '#c48336' }),
    )
    mesh.position.y = tamanho * 0.3
    g.add(mesh)
    return g
  }

  const loadActor = async (nome: string, _altura: number) => {
    actorCalls.push(nome)
    const root = new THREE.Group()
    root.name = `mock-actor:${nome}`
    const clipList = [
      ...new Set(Object.values(elenco.hug.gestos).flatMap(xs => xs ?? [])),
    ]
    const clipSet = new Set(clipList)
    let cur = 'Idle'
    const mock: Ator = {
      root,
      atual: () => cur,
      tem: c => clipSet.has(c),
      clipes: () => clipList, duracao: () => 1,
      passo: c => (/walk/i.test(c) ? 1.15 : /run/i.test(c) ? 2.8 : undefined),
      gesto(clipe) {
        cur = clipe
        playedClips.push(clipe)
      },
      update() {},
    }
    return mock
  }

  return { modelCalls, actorCalls, playedClips, loadModel, loadActor }
}

function solidBox({ x, z, w, d, bottom, top }: { x: number; z: number; w: number; d: number; bottom: number; top: number }) {
  return new THREE.Box3(
    new THREE.Vector3(x - w / 2, bottom, z - d / 2),
    new THREE.Vector3(x + w / 2, top, z + d / 2),
  )
}

function visiblePoint(camera: THREE.PerspectiveCamera, p: THREE.Vector3, occluders: THREE.Box3[]) {
  const ndc = p.clone().project(camera)
  if (Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z)) > 1) return false
  const origin = camera.position
  const delta = p.clone().sub(origin)
  const distance = delta.length()
  const ray = new THREE.Ray(origin, delta.normalize())
  const hit = new THREE.Vector3()
  return !occluders.some(b => b.containsPoint(origin) || (ray.intersectBox(b, hit) && hit.distanceTo(origin) < distance - 1e-5))
}

function simulateInteriorCircuit(def: InteriorDef, waypoints: Vec[], width: number, height: number) {
  const dt = 1 / 30
  const room = resolveInteriorRoom(def)
  const solids = interiorCameraSolids(def)
  const occluders = solids.map(solidBox)
  const rig = streetCamera(null, {
    solids,
    distancia: resolveInteriorTheme(def).cameraDistance,
    distanciaRetrato: resolveInteriorTheme(def).cameraPortraitDistance,
    initialPos: waypoints[0],
    initialHeading: def.spawnHeading ?? Math.PI,
    ceilingY: room.h,
  })
  const camera = rig.camera
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  rig.snap(waypoints[0], def.spawnHeading ?? Math.PI)

  const actor = person('#386d88')
  actor.mesh.position.set(waypoints[0].x, 0, waypoints[0].z)
  actor.mesh.rotation.y = def.spawnHeading ?? Math.PI

  let pos = { ...waypoints[0] }
  let prevCam = camera.position.clone()
  let prevRot = camera.quaternion.clone()
  let maxCamStep = 0
  let maxCamTurn = 0
  let hidden = 0
  let maxHidden = 0
  let outOfBounds = false
  let hitCeiling = false
  let blocked = false
  let frames = 0

  const sample = (autoTurn: boolean) => {
    updatePlayer(actor, rig, pos, autoTurn, dt)
    const cp = camera.position
    if (
      cp.x <= room.bounds.minX || cp.x >= room.bounds.maxX ||
      cp.z <= room.bounds.minZ || cp.z >= room.bounds.maxZ ||
      cp.y <= 0.15
    ) {
      outOfBounds = true
    }
    if (cp.y >= room.h) hitCeiling = true
    if (interiorIsBlocked(def, pos)) blocked = true

    const vis = actor.mesh.visible && [0.16, 0.95, 1.65].some(h => visiblePoint(camera, new THREE.Vector3(pos.x, h, pos.z), occluders))
    hidden = vis ? 0 : hidden + dt
    maxHidden = Math.max(maxHidden, hidden)

    maxCamStep = Math.max(maxCamStep, cp.distanceTo(prevCam))
    maxCamTurn = Math.max(maxCamTurn, camera.quaternion.angleTo(prevRot))
    prevCam.copy(cp)
    prevRot.copy(camera.quaternion)
    frames++
  }

  // Repouso breve na entrada
  for (let i = 0; i < 15; i++) sample(false)

  // Circuito pelos pontos de interesse do cômodo
  for (let i = 1; i < waypoints.length; i++) {
    const target = waypoints[i]
    for (let stepIdx = 0; stepIdx < 240; stepIdx++) {
      const d = Math.hypot(target.x - pos.x, target.z - pos.z)
      if (d < 0.08) break
      pos = interiorMoveToward(def, pos, target, escala.movimento.caminhada * dt)
      sample(true)
    }
    expect(Math.hypot(target.x - pos.x, target.z - pos.z), `${def.id} ${width}×${height} wp#${i}`).toBeLessThan(0.15)
  }

  return { frames, outOfBounds, hitCeiling, blocked, maxHidden, maxCamStep, maxCamTurn, finalPos: pos }
}

describe('carregamento sob demanda, isolamento rua ↔ interior e descarte', () => {
  it('boot da rua carrega 0 interiores, ativa sob demanda, isola streetRoot, reutiliza cache e limpa no dispose()', async () => {
    const scene = new THREE.Scene()
    const streetRoot = new THREE.Group()
    streetRoot.name = 'street-root'
    scene.add(streetRoot)
    const streetBg = new THREE.Color('#b8d4dc')
    const streetFog = new THREE.Fog('#cdd9d4', 70, 130)
    scene.background = streetBg
    scene.fog = streetFog

    const streetRig = streetCamera(freiburgMapa)
    const player = person('#386d88').mesh
    const avatarRoot = new THREE.Group()
    scene.add(player)
    scene.add(avatarRoot)

    const deps = makeFakeDeps()
    const bridge = createSpaceBridge({
      scene,
      streetRoot,
      streetRig,
      streetBg,
      streetFog,
      streetBuildings: [],
      streetBounds: freiburgMapa.bounds,
      interiorDefs: [PADARIA_HUG, ANTIQUARIO_WEBER],
      initialReturnHeading: 0,
      deps: { loadModel: deps.loadModel, loadActor: deps.loadActor },
    })

    // Boot na rua: zero interiores construídos e zero loaders chamados
    expect(bridge.interiors.loadedIds()).toEqual([])
    expect(bridge.interiors.active()).toBeNull()
    expect(bridge.interiors.stats().loadedInteriors).toBe(0)
    expect(bridge.interiors.stats().meshes).toBe(0)
    expect(deps.modelCalls).toHaveLength(0)
    expect(deps.actorCalls).toHaveLength(0)
    expect(streetRoot.visible).toBe(true)

    // Entrar na padaria-hug carrega APENAS padaria-hug e oculta streetRoot
    const enterPadaria = bridge.sync(
      { interior: { id: 'padaria-hug', returnPos: { x: -4, z: 14.2 }, returnHeading: Math.PI } },
      PADARIA_HUG.spawn,
      16 / 9,
      player,
      avatarRoot,
    )
    expect(enterPadaria.switched).toBe(true)
    expect(enterPadaria.entry?.id).toBe('padaria-hug')
    expect(bridge.interiors.loadedIds()).toEqual(['padaria-hug'])
    expect(streetRoot.visible).toBe(false)
    expect(enterPadaria.entry!.scene.root.visible).toBe(true)
    expect(scene.background).not.toBe(streetBg)
    expect(scene.fog).not.toBe(streetFog)
    expect(player.parent).toBe(scene)
    expect(avatarRoot.parent).toBe(scene)

    await enterPadaria.entry!.scene.ready()
    expect(deps.modelCalls).toEqual(['hug_brezel', 'baker_basket'])
    expect(deps.actorCalls).toEqual(['frau_hug'])
    const meshesAfterFirstLoad = bridge.interiors.stats().meshes
    expect(meshesAfterFirstLoad).toBeGreaterThan(20)

    // Pick dentro da padaria respeita os limites internos do cômodo
    const picked = bridge.pick(new THREE.Vector2(0, -0.25))
    expect(picked).not.toBeNull()
    expect(picked!.x).toBeGreaterThanOrEqual(-PADARIA_HUG.w! / 2)
    expect(picked!.x).toBeLessThanOrEqual(PADARIA_HUG.w! / 2)
    expect(picked!.z).toBeGreaterThanOrEqual(-PADARIA_HUG.d! / 2)
    expect(picked!.z).toBeLessThanOrEqual(PADARIA_HUG.d! / 2)

    // Sair restaura streetRoot, céu/neblina e oculta padaria-hug (mantendo cache)
    const exitPadaria = bridge.sync(
      { interior: null },
      { x: -4, z: 14.2 },
      16 / 9,
      player,
      avatarRoot,
    )
    expect(exitPadaria.switched).toBe(true)
    expect(exitPadaria.entry).toBeNull()
    expect(streetRoot.visible).toBe(true)
    expect(enterPadaria.entry!.scene.root.visible).toBe(false)
    expect(scene.background).toBe(streetBg)
    expect(scene.fog).toBe(streetFog)
    expect(player.rotation.y).toBeCloseTo(Math.PI, 4)

    // Reentrar na padaria reutiliza cache sem duplicar meshes nem recarregar assets
    const reenter = bridge.sync(
      { interior: { id: 'padaria-hug', returnPos: { x: -4, z: 14.2 }, returnHeading: Math.PI } },
      PADARIA_HUG.spawn,
      16 / 9,
      player,
      avatarRoot,
    )
    expect(reenter.entry).toBe(enterPadaria.entry)
    expect(bridge.interiors.stats().meshes).toBe(meshesAfterFirstLoad)
    expect(deps.modelCalls).toEqual(['hug_brezel', 'baker_basket'])
    expect(deps.actorCalls).toEqual(['frau_hug'])

    // Entrar no antiquário carrega apenas o antiquário sob demanda e oculta a padaria
    const enterWeber = bridge.sync(
      { interior: { id: 'antiquario-weber', returnPos: { x: 26.4, z: -4 }, returnHeading: -Math.PI / 2 } },
      ANTIQUARIO_WEBER.spawn,
      16 / 9,
      player,
      avatarRoot,
    )
    expect(enterWeber.entry?.id).toBe('antiquario-weber')
    expect(bridge.interiors.loadedIds()).toEqual(['padaria-hug', 'antiquario-weber'])
    expect(enterPadaria.entry!.scene.root.visible).toBe(false)
    expect(enterWeber.entry!.scene.root.visible).toBe(true)
    expect(streetRoot.visible).toBe(false)
    await enterWeber.entry!.scene.ready()
    // Antiquário não chama loaders da padaria nem tenta .glb inexistente para Herr Weber
    expect(deps.modelCalls).toEqual(['hug_brezel', 'baker_basket'])
    expect(deps.actorCalls).toEqual(['frau_hug'])

    // dispose() libera todos os recursos e remove grupos da cena
    bridge.dispose()
    expect(bridge.interiors.loadedIds()).toEqual([])
    expect(bridge.interiors.active()).toBeNull()
    expect(bridge.interiors.stats().loadedInteriors).toBe(0)
    expect(bridge.interiors.stats().meshes).toBe(0)
    expect(enterPadaria.entry!.scene.root.parent).toBeNull()
    expect(enterWeber.entry!.scene.root.parent).toBeNull()
    expect(streetRoot.visible).toBe(true)
    expect(scene.background).toBe(streetBg)
    expect(scene.fog).toBe(streetFog)
    expect(bridge.sync({ interior: null }, { x: -4, z: 14.2 }, 16 / 9, player).entry).toBeNull()
  })

  it('marcadores discretos de entrada na rua diferenciam vestíbulo da padaria e fachada do casario no antiquário', () => {
    const hugMarker = interiorEntranceMarker(PADARIA_HUG, freiburgMapa)
    const weberMarker = interiorEntranceMarker(ANTIQUARIO_WEBER, freiburgMapa)
    expect(hugMarker).not.toBeNull()
    expect(weberMarker).not.toBeNull()
    // Padaria já tem vestíbulo e letreiro próprio: só ganha brilho acolhedor/tapete/lanterna
    expect(hugMarker!.getObjectByName('entrance-glow')).toBeDefined()
    expect(hugMarker!.getObjectByName('entrance-sign')).toBeUndefined()
    // Antiquário junto à fachada leste ganha placa discreta em madeira + tapete + brilho sem esconder o casario
    expect(weberMarker!.getObjectByName('entrance-glow')).toBeDefined()
    expect(weberMarker!.getObjectByName('entrance-sign')).toBeDefined()
  })
})

describe('reuso do kit 3D (padaria-hug e antiquario-weber) e comportamento de NPCs', () => {
  it('monta padaria e antiquário com o mesmo construtor, composições/paletas distintas, pães pintados e gestos da Frau Hug', async () => {
    const deps = makeFakeDeps()
    const padaria = buildInteriorScene(PADARIA_HUG, { loadModel: deps.loadModel, loadActor: deps.loadActor })
    const antiquario = buildInteriorScene(ANTIQUARIO_WEBER, { loadModel: deps.loadModel, loadActor: deps.loadActor })
    await Promise.all([padaria.ready(), antiquario.ready()])

    // Paletas e padrões de piso distintos
    expect(padaria.theme.floorPattern).toBe('ladrilho')
    expect(antiquario.theme.floorPattern).toBe('madeira')
    expect(padaria.theme.background).not.toBe(antiquario.theme.background)
    expect(padaria.theme.wallColor).not.toBe(antiquario.theme.wallColor)

    // Padaria tem balcão, estante, vitrine, forno, quadro e modelos pintados de pães carregados
    expect(padaria.root.getObjectByName('fixture:balcao:balcao-hug')).toBeDefined()
    expect(padaria.root.getObjectByName('fixture:estante:estante-paes')).toBeDefined()
    expect(padaria.root.getObjectByName('fixture:forno:forno-hug')).toBeDefined()
    expect(padaria.root.getObjectByName('fixture:quadro:quadro-cardapio')).toBeDefined()
    let mockBrezels = 0
    let mockBaskets = 0
    padaria.root.traverse(o => {
      if (o.name === 'mock-model:hug_brezel') mockBrezels++
      if (o.name === 'mock-model:baker_basket') mockBaskets++
    })
    expect(mockBrezels).toBeGreaterThanOrEqual(8)
    expect(mockBaskets).toBeGreaterThanOrEqual(2)

    // Antiquário tem estantes de livros (InstancedMesh), escrivaninha/balcão, vitrine de gravuras, mesa e mapa
    expect(antiquario.root.getObjectByName('fixture:balcao:balcao-weber')).toBeDefined()
    expect(antiquario.root.getObjectByName('fixture:estante:estante-oeste')).toBeDefined()
    expect(antiquario.root.getObjectByName('fixture:vitrine:vitrine-gravuras')).toBeDefined()
    expect(antiquario.root.getObjectByName('fixture:mesa:mesa-leitura')).toBeDefined()
    expect(antiquario.root.getObjectByName('fixture:quadro:mapa-alsacia')).toBeDefined()
    let instancedBooks = 0
    antiquario.root.traverse(o => {
      if (o.name === 'books-instanced' && (o as THREE.InstancedMesh).isInstancedMesh) {
        instancedBooks += (o as THREE.InstancedMesh).count
      }
    })
    expect(instancedBooks).toBeGreaterThanOrEqual(40)

    // Frau Hug executa rotina estante (arrumar) ↔ balcão (cobrar/ocioso/cintura), acena ao notar jogador e gesticula em diálogo
    const hug = padaria.npcs[0]
    expect(hug.ator).not.toBeNull()
    const gestosEstante = new Set<string>()
    const gestosBalcao = new Set<string>()
    const xs: number[] = []
    for (let stepIdx = 0; stepIdx < 750; stepIdx++) {
      const t = stepIdx / 10
      padaria.update({ t, workClock: t, player: { x: 0, z: 2.6 }, phase: 'explorar', talking: null }, 0.1)
      xs.push(hug.group.position.x)
      if (hug.lastLugar === 'estante' && hug.lastGesto) gestosEstante.add(hug.lastGesto)
      if (hug.lastLugar === 'balcao' && hug.lastGesto) gestosBalcao.add(hug.lastGesto)
    }
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2.0)
    expect(gestosEstante.has('arrumar')).toBe(true)
    expect([...gestosBalcao].some(g => g === 'cobrar' || g === 'ocioso' || g === 'cintura')).toBe(true)

    // Ao se aproximar no raio de notar, Frau Hug acena
    padaria.update({ t: 120, workClock: 0.5, player: { x: -0.6, z: -0.4 }, phase: 'explorar', talking: null }, 0.1)
    expect(hug.lastGesto).toBe('acenar')

    // Em diálogo, Frau Hug alterna gestos de conversa
    const gestosConversa = new Set<string>()
    for (let k = 0; k < 200; k++) {
      padaria.update({ t: 130 + k * 0.25, workClock: 0.5, player: { x: 0.6, z: 0.1 }, phase: 'dialogo', talking: 'hug' }, 0.25)
      if (hug.lastGesto) gestosConversa.add(hug.lastGesto)
    }
    expect(gestosConversa.has('falar')).toBe(true)
    expect([...gestosConversa].some(g => g === 'concordar' || g === 'ouvir' || g === 'negar')).toBe(true)

    // Herr Weber mantém person() estilizado e gira gentilmente na direção do jogador
    const weber = antiquario.npcs[0]
    expect(weber.ator).toBeNull()
    const targetPlayer: Vec = { x: -0.8, z: 0.8 }
    for (let k = 0; k < 40; k++) {
      antiquario.update({ t: k * 0.1, workClock: 0, player: targetPlayer, phase: 'explorar', talking: null }, 0.1)
    }
    const expectedYaw = Math.atan2(targetPlayer.x - weber.def.at.x, targetPlayer.z - weber.def.at.z)
    const angleErr = Math.abs(Math.atan2(Math.sin(expectedYaw - weber.group.rotation.y), Math.cos(expectedYaw - weber.group.rotation.y)))
    expect(angleErr).toBeLessThan(0.08)

    // Luzes internas não projetam sombras pesadas (orçamento mobile)
    for (const sc of [padaria, antiquario]) {
      let lights = 0
      sc.root.traverse(o => {
        if ((o as THREE.Light).isLight) {
          lights++
          expect((o as THREE.Light).castShadow).toBe(false)
        }
      })
      expect(lights).toBeGreaterThanOrEqual(3)
    }

    padaria.dispose()
    antiquario.dispose()
  })
})

describe('escala, câmera interna, teto, colisões e orçamento enxuto (desktop e celular)', () => {
  it('respeita escala.limites (porta, maçaneta e balcão) e orçamento enxuto de malhas/geometrias', () => {
    const noopDeps = { loadModel: async () => null, loadActor: async () => null }
    for (const def of [PADARIA_HUG, ANTIQUARIO_WEBER]) {
      const sc = buildInteriorScene(def, noopDeps)
      const walls = interiorWallSolids(def)
      const doorWallZ = def.exit.at.z + (def.wallThickness ?? 0.24) / 2
      const frontWalls = walls.filter(w => Math.abs(w.z - doorWallZ) < 0.05)
      const leftJamb = Math.max(...frontWalls.filter(w => w.bottom === 0 && w.x < def.exit.at.x).map(w => w.x + w.w / 2))
      const rightJamb = Math.min(...frontWalls.filter(w => w.bottom === 0 && w.x > def.exit.at.x).map(w => w.x - w.w / 2))
      const lintel = Math.min(...frontWalls.filter(w => w.bottom > 0).map(w => w.bottom))

      const portaLargura = rightJamb - leftJamb
      const portaAltura = lintel
      const macanetaY = sc.references.macaneta.getCenter(new THREE.Vector3()).y
      const balcaoTop = sc.references.balcao.max.y

      expect(portaLargura).toBeGreaterThanOrEqual(escala.limites.portaLarguraM[0])
      expect(portaLargura).toBeLessThanOrEqual(escala.limites.portaLarguraM[1])
      expect(portaAltura).toBeGreaterThanOrEqual(escala.limites.portaAlturaM[0])
      expect(portaAltura).toBeLessThanOrEqual(escala.limites.portaAlturaM[1])
      expect(macanetaY).toBeGreaterThanOrEqual(escala.limites.macanetaM[0])
      expect(macanetaY).toBeLessThanOrEqual(escala.limites.macanetaM[1])
      expect(balcaoTop).toBeGreaterThanOrEqual(escala.limites.balcaoM[0])
      expect(balcaoTop).toBeLessThanOrEqual(escala.limites.balcaoM[1])

      // Orçamento leve de render por interior (antes dos modelos pintados ou com instancing de livros)
      const st = sc.stats()
      expect(st.meshes, `${def.id} meshes`).toBeLessThanOrEqual(110)
      expect(st.geometries, `${def.id} geometries`).toBeLessThanOrEqual(16)
      expect(st.materials, `${def.id} materials`).toBeLessThanOrEqual(32)
      sc.dispose()
    }
  })

  it('clearReach e órbita manual nunca atravessam paredes nem teto (`ceilingY`) em ambos os interiores', () => {
    for (const def of [PADARIA_HUG, ANTIQUARIO_WEBER]) {
      const room = resolveInteriorRoom(def)
      const rig = streetCamera(null, {
        solids: interiorCameraSolids(def),
        distancia: 2.55,
        distanciaRetrato: 2.85,
        initialPos: def.spawn,
        initialHeading: Math.PI,
        ceilingY: room.h,
      })
      rig.camera.aspect = 1280 / 720
      rig.camera.updateProjectionMatrix()
      // Empurra o pitch até o máximo para cima (olhando de baixo do teto) enquanto orbita 360°
      rig.orbit(0, 500)
      for (let i = 0; i < 120; i++) {
        rig.orbit((2 * Math.PI) / (120 * escala.camera.ganhoArrasteX), 0)
        rig.follow({ x: 0, z: 0.6 }, Math.PI, false, 1 / 30)
        const p = rig.camera.position
        expect(p.x, `${def.id} x`).toBeGreaterThan(room.bounds.minX)
        expect(p.x, `${def.id} x`).toBeLessThan(room.bounds.maxX)
        expect(p.z, `${def.id} z`).toBeGreaterThan(room.bounds.minZ)
        expect(p.z, `${def.id} z`).toBeLessThan(room.bounds.maxZ)
        expect(p.y, `${def.id} ceiling`).toBeLessThan(room.h)
        expect(p.y, `${def.id} floor`).toBeGreaterThan(0.15)
      }
    }
  })

  it('circuito completo a 30 Hz em padaria-hug e antiquario-weber (1280×720 e 390×844)', () => {
    const padariaRoute: Vec[] = [
      PADARIA_HUG.spawn,
      { x: 0.9, z: 0.2 },     // frente ao balcão da Frau Hug
      { x: -1.8, z: 0.1 },    // frente à vitrine / vista da estante de pães
      { x: 0.0, z: 1.9 },     // retorno à porta de saída
    ]
    const weberRoute: Vec[] = [
      ANTIQUARIO_WEBER.spawn,
      { x: 1.0, z: -0.05 },   // frente à escrivaninha de Herr Weber
      { x: 1.55, z: 0.65 },   // frente à vitrine de gravuras do Reno
      { x: 0.0, z: 1.7 },     // retorno à porta de saída
    ]

    for (const [def, route] of [[PADARIA_HUG, padariaRoute], [ANTIQUARIO_WEBER, weberRoute]] as const) {
      for (const [w, h] of [[1280, 720], [390, 844]] as const) {
        const res = simulateInteriorCircuit(def, route, w, h)
        expect(res.outOfBounds, `${def.id} ${w}×${h} outOfBounds`).toBe(false)
        expect(res.hitCeiling, `${def.id} ${w}×${h} hitCeiling`).toBe(false)
        expect(res.blocked, `${def.id} ${w}×${h} blocked`).toBe(false)
        expect(res.maxHidden, `${def.id} ${w}×${h} maxHidden`).toBeLessThanOrEqual(escala.limites.invisivelS[1])
        expect(res.maxCamStep, `${def.id} ${w}×${h} maxCamStep`).toBeLessThanOrEqual(escala.limites.passoCameraM[1])
        expect(res.maxCamTurn, `${def.id} ${w}×${h} maxCamTurn`).toBeLessThanOrEqual(escala.limites.giroCameraRad[1])
      }
    }
  })

  it('snap() reposiciona a câmera instantaneamente sem chicoteada e respeitando paredes e teto', () => {
    const room = resolveInteriorRoom(PADARIA_HUG)
    const rig = streetCamera(null, {
      solids: interiorCameraSolids(PADARIA_HUG),
      distancia: 2.55,
      distanciaRetrato: 2.85,
      ceilingY: room.h,
    })
    rig.camera.aspect = 1280 / 720
    rig.camera.updateProjectionMatrix()

    // Transição imediata para dentro da padaria olhando para norte (-Z)
    const vis = rig.snap(PADARIA_HUG.spawn, Math.PI)
    expect(vis).toBe(true)
    const fwd = rig.movement(0, 1)
    expect(fwd.x).toBeCloseTo(0, 4)
    expect(fwd.z).toBeCloseTo(-1, 4)
    expect(rig.camera.position.z).toBeLessThan(room.bounds.maxZ)
    expect(rig.camera.position.y).toBeLessThan(room.h)

    // Sem chicoteada no quadro seguinte em repouso
    const before = rig.camera.position.clone()
    rig.follow(PADARIA_HUG.spawn, Math.PI, false, 1 / 30)
    expect(rig.camera.position.distanceTo(before)).toBeLessThan(1e-4)
  })

  it('createInteriorManager mantém contagem de recursos consistente e permite dispose seletivo', () => {
    const parent = new THREE.Scene()
    const noopDeps = { loadModel: async () => null, loadActor: async () => null }
    const mgr = createInteriorManager(parent, [PADARIA_HUG, ANTIQUARIO_WEBER], noopDeps)
    expect(mgr.loadedIds()).toEqual([])
    mgr.activate('padaria-hug', 16 / 9)
    mgr.activate('antiquario-weber', 16 / 9)
    expect(mgr.loadedIds()).toEqual(['padaria-hug', 'antiquario-weber'])
    expect(mgr.active()?.id).toBe('antiquario-weber')
    const stBoth = mgr.stats()
    expect(stBoth.loadedInteriors).toBe(2)
    expect(Object.keys(stBoth.byInterior)).toEqual(['padaria-hug', 'antiquario-weber'])

    mgr.dispose('padaria-hug')
    expect(mgr.loadedIds()).toEqual(['antiquario-weber'])
    expect(mgr.active()?.id).toBe('antiquario-weber')
    mgr.dispose()
    expect(mgr.loadedIds()).toEqual([])
    expect(mgr.active()).toBeNull()
  })

  it('dispose() antes do fim de cargas assíncronas ignora resultados tardios sem vazar malhas', async () => {
    const resolveModels: ((v: THREE.Group | null) => void)[] = []
    let resolveActor!: (v: Ator | null) => void
    const sc = buildInteriorScene(PADARIA_HUG, {
      loadModel: () => new Promise(r => { resolveModels.push(r) }),
      loadActor: () => new Promise(r => { resolveActor = r }),
    })
    sc.dispose()
    for (const r of resolveModels) r(new THREE.Group())
    const root = new THREE.Group()
    const skinned = new THREE.SkinnedMesh()
    skinned.bind(new THREE.Skeleton([new THREE.Bone()]))
    skinned.skeleton.computeBoneTexture()
    const freeSkeleton = vi.spyOn(skinned.skeleton, 'dispose')
    root.add(skinned)
    resolveActor({
      root,
      atual: () => 'Idle',
      tem: () => false,
      clipes: () => [], duracao: () => 1,
      passo: () => undefined,
      gesto() {},
      update() {},
    })
    await sc.ready()
    expect(sc.root.children).toHaveLength(0)
    expect(sc.stats().meshes).toBe(0)
    expect(freeSkeleton).toHaveBeenCalledTimes(1)
    expect(skinned.skeleton.boneTexture).toBeNull()
    expect(root.parent).toBeNull()
    expect(sc.npcs).toHaveLength(0)
  })

  it('normaliza formatos alternativos de map.interiors e g.state.interior e suporta porta em parede oeste', () => {
    const rawMap = {
      interiors: [
        {
          id: 'oficina-teste',
          name: 'Oficina Teste',
          width: 6.0,
          depth: 5.0,
          ceiling: 3.1,
          exit: { side: 'west' },
          portal: { x: 10, z: 2, side: 'east', sign: 'Oficina' },
          fixtures: [
            { id: 'b1', type: 'counter', x: 1.4, z: 0, w: 0.8, d: 2.2, bottom: 0, top: 0.95 },
          ],
          npcs: [],
        },
      ],
    }
    const defs = extractMapInteriors(rawMap)
    expect(defs).toHaveLength(1)
    expect(defs[0].exit.side).toBe('west')
    expect(defs[0].fixtures[0].kind).toBe('balcao')
    const sess = extractInteriorSession({ interior: { interiorId: 'oficina-teste', streetPos: { x: 10, z: 2 }, streetHeading: 1.2 } }, defs)
    expect(sess?.id).toBe('oficina-teste')
    expect(sess?.returnHeading).toBeCloseTo(1.2, 4)

    const sc = buildInteriorScene(defs[0], { loadModel: async () => null, loadActor: async () => null })
    const vaoSize = sc.references.portaVao.getSize(new THREE.Vector3())
    expect(vaoSize.z).toBeCloseTo(escala.porta.largura, 2)
    expect(vaoSize.y).toBeCloseTo(escala.porta.altura, 2)
    sc.dispose()
  })
})

describe('integração real entre dados de Freiburg (t1), kit 3D (t2) e bridge da cena', () => {
  it('extrai padaria-hug e antiquario-weber reais de freiburgMapa com portas, spawns, temas e rotina da Frau Hug sincronizados', async () => {
    const defs = extractMapInteriors(freiburgMapa)
    expect(defs.map(d => d.id).slice(0, 2)).toEqual(['padaria-hug', 'antiquario-weber'])
    expect(defs).toHaveLength(6)

    const [padariaDef, weberDef] = defs

    // 1. Alinhamento fiel de porta, spawn, heading, tema e entrada na rua
    expect(padariaDef.exit.side).toBe('north')
    expect(padariaDef.exit.at).toEqual(padariaHugInterior.exit.at)
    expect(padariaDef.spawn).toEqual(padariaHugInterior.exit.spawnAt)
    expect(padariaDef.spawnHeading).toBeCloseTo(padariaHugInterior.exit.spawnHeading, 5)
    expect(padariaDef.entrance?.side).toBe('north')
    expect(padariaDef.entrance?.at).toEqual(padariaHugInterior.portal.at)
    expect(padariaDef.fixtures.find(f => f.id === 'quadro-dia')?.collides).toBe(false)
    expect(padariaDef.npcs[0].work).toBeTruthy()

    expect(weberDef.exit.side).toBe('west')
    expect(weberDef.exit.at).toEqual(antiquarioWeberInterior.exit.at)
    expect(weberDef.spawn).toEqual(antiquarioWeberInterior.exit.spawnAt)
    expect(weberDef.spawnHeading).toBeCloseTo(antiquarioWeberInterior.exit.spawnHeading, 5)
    expect(weberDef.entrance?.side).toBe('west')
    expect(weberDef.entrance?.sign).toBe('Antiquariat Weber')
    expect(weberDef.entrance?.at).toEqual(antiquarioWeberInterior.portal.at)
    expect(weberDef.npcs[0].work).toBeUndefined()

    // 2. Marcadores de entrada reais na praça (vestíbulo na padaria; placa voltada a oeste no antiquário)
    const hugMarker = interiorEntranceMarker(padariaDef, freiburgMapa)!
    const weberMarker = interiorEntranceMarker(weberDef, freiburgMapa)!
    expect(hugMarker.getObjectByName('entrance-sign')).toBeUndefined()
    expect(weberMarker.getObjectByName('entrance-sign')).toBeDefined()
    expect(weberMarker.rotation.y).toBeCloseTo(-Math.PI / 2, 5)

    // 3. Construção 3D real: portas, balcões, paletas e sincronia da rotina da Frau Hug com o núcleo
    const deps = makeFakeDeps()
    const padaria = buildInteriorScene(padariaDef, { loadModel: deps.loadModel, loadActor: deps.loadActor })
    const weber = buildInteriorScene(weberDef, { loadModel: deps.loadModel, loadActor: deps.loadActor })
    await Promise.all([padaria.ready(), weber.ready()])

    expect(padaria.theme.floorPattern).toBe('ladrilho')
    expect(padaria.theme.background).toBe(padariaHugInterior.theme.backdropHex)
    expect(padaria.theme.cameraDistance).toBeCloseTo(padariaHugInterior.theme.cameraDistance, 4)
    expect(padaria.theme.cameraPortraitDistance).toBeCloseTo(padariaHugInterior.theme.cameraDistancePortrait, 4)

    expect(weber.theme.floorPattern).toBe('madeira')
    expect(weber.theme.background).toBe(antiquarioWeberInterior.theme.backdropHex)
    expect(weber.theme.cameraDistance).toBeCloseTo(antiquarioWeberInterior.theme.cameraDistance, 4)
    expect(weber.theme.cameraPortraitDistance).toBeCloseTo(antiquarioWeberInterior.theme.cameraDistancePortrait, 4)

    // Dimensões reais dos vãos das portas (parede norte na padaria, parede oeste no antiquário)
    const padariaVao = padaria.references.portaVao.getSize(new THREE.Vector3())
    expect(padariaVao.x).toBeCloseTo(escala.porta.largura, 2)
    expect(padariaVao.y).toBeCloseTo(escala.porta.altura, 2)
    expect(padaria.references.balcao.max.y).toBeCloseTo(escala.mobiliario.balcao, 2)

    const weberVao = weber.references.portaVao.getSize(new THREE.Vector3())
    expect(weberVao.z).toBeCloseTo(escala.porta.largura, 2)
    expect(weberVao.y).toBeCloseTo(escala.porta.altura, 2)
    expect(weber.references.balcao.max.y).toBeCloseTo(escala.mobiliario.balcao, 2)

    // Posição 3D e gestos da Frau Hug sincronizados com `interiorNpcPosition` do núcleo
    const hugCore = padariaHugInterior.npcs[0]
    const hugRender = padaria.npcs[0]
    expect(hugRender.ator).not.toBeNull()
    const lugares = new Set<string>()
    const gestosEstante = new Set<string>()
    const gestosBalcao = new Set<string>()
    for (let i = 0; i < 600; i++) {
      const t = i / 10
      padaria.update({ t, workClock: t, player: { x: 0, z: -2.8 }, phase: 'explorar', talking: null }, 0.1)
      const expected = interiorNpcPosition(hugCore, t)
      expect(hugRender.group.position.x).toBeCloseTo(expected.pos.x, 4)
      expect(hugRender.group.position.z).toBeCloseTo(expected.pos.z, 4)
      if (hugRender.lastLugar) lugares.add(hugRender.lastLugar)
      if (hugRender.lastLugar === 'estante' && hugRender.lastGesto) gestosEstante.add(hugRender.lastGesto)
      if (hugRender.lastLugar === 'balcao' && hugRender.lastGesto) gestosBalcao.add(hugRender.lastGesto)
    }
    expect(lugares.has('estante')).toBe(true)
    expect(lugares.has('balcao')).toBe(true)
    expect(gestosEstante.has('arrumar')).toBe(true)
    expect([...gestosBalcao].some(g => g === 'cobrar' || g === 'ocioso' || g === 'cintura')).toBe(true)

    padaria.dispose()
    weber.dispose()
  })

  it('declarações de t2 (#620) atravessam a normalização: objetoMao, texto do quadro e rótulos do mapa', () => {
    const defs = extractMapInteriors(freiburgMapa)
    const padariaDef = defs.find(d => d.id === 'padaria-hug')!
    const weberDef = defs.find(d => d.id === 'antiquario-weber')!
    const arqDef = defs.find(d => d.id === 'stadtarchiv')!
    // O Brezel na mão da Frau Hug é dado do interior (objetoMao), não suposição pelo nome do modelo.
    expect(padariaDef.npcs[0].objetoMao).toBe('hug_brezel')
    // O quadro do dia renderiza o texto declarado na fixture (sem fallback de Freiburg no render).
    expect(padariaDef.fixtures.find(f => f.id === 'quadro-dia')?.text).toBe('Bäckerei Hug\nBrezel · Laugenstange\nNusszopf · Frisch!')
    // Os pontos do mapa de parede vêm dos rótulos declarados, nas mesmas posições do desenho antigo.
    const pontosEsperados = [
      { x: 0.68, y: 0.66, label: 'Freiburg' },
      { x: 0.3, y: 0.34, label: 'Straßburg' },
    ]
    expect(weberDef.fixtures.find(f => f.id === 'vitrine-gravuras')?.mapa?.pontos).toEqual(pontosEsperados)
    expect(arqDef.fixtures.find(f => f.id === 'arq-mapa')?.mapa?.pontos).toEqual(pontosEsperados)
  })

  it('objeto na mão é genérico: qualquer morador com objetoMao declarado carrega o modelo, sem nome de cidade', async () => {
    const rawMap = {
      interiors: [{
        id: 'oficina-generica', name: 'Oficina', w: 6, d: 5, h: 3,
        exit: { side: 'south' },
        fixtures: [],
        npcs: [{ id: 'zia', who: 'zia', at: { x: 0, z: -1 }, modelo: 'base_old', objetoMao: 'cajado_teste' }],
      }],
    }
    const def = extractMapInteriors(rawMap)[0]
    expect(def.npcs[0].objetoMao).toBe('cajado_teste')
    const deps = makeFakeDeps()
    // O objeto declarado chega ao carregador do ator (que o carrega na mão); o modelo do corpo é o do pacote.
    const maos: (string | undefined)[] = []
    const sc = buildInteriorScene(def, {
      loadModel: deps.loadModel,
      loadActor: (nome, altura, mao) => { maos.push(mao?.nome); return deps.loadActor(nome, altura) },
    })
    await sc.ready()
    expect(maos).toEqual(['cajado_teste'])
    expect(deps.actorCalls).toEqual(['base_old'])
    sc.dispose()
  })

  it('circuito 30 Hz (1280×720 e 390×844) e transição Game ↔ SpaceBridge funcionam nos interiores reais de Freiburg', () => {
    const defs = extractMapInteriors(freiburgMapa)
    const [padariaDef, weberDef] = defs

    const padariaRoute: Vec[] = [
      padariaHugInterior.exit.spawnAt,
      padariaHugInterior.fixtures.find(f => f.id === 'vitrine-encomendas')!.interactAt!,
      { x: 0.2, z: -0.65 }, // frente ao balcão da Frau Hug
      padariaHugInterior.fixtures.find(f => f.id === 'quadro-dia')!.interactAt!,
      { x: 2.8, z: 0.2 }, // corredor leste contornando o balcão até o forno
      padariaHugInterior.fixtures.find(f => f.id === 'forno-padaria')!.interactAt!,
      { x: 2.8, z: -0.9 },
      exitApproachPoint(padariaHugInterior),
    ]
    const weberRoute: Vec[] = [
      antiquarioWeberInterior.exit.spawnAt,
      antiquarioWeberInterior.fixtures.find(f => f.id === 'vitrine-gravuras')!.interactAt!,
      antiquarioWeberInterior.fixtures.find(f => f.id === 'balcao-weber')!.interactAt!,
      antiquarioWeberInterior.fixtures.find(f => f.id === 'livro-registros')!.interactAt!,
      exitApproachPoint(antiquarioWeberInterior),
    ]

    for (const [def, route] of [[padariaDef, padariaRoute], [weberDef, weberRoute]] as const) {
      for (const [w, h] of [[1280, 720], [390, 844]] as const) {
        const res = simulateInteriorCircuit(def, route, w, h)
        console.info(`circuito real ${def.id} ${w}×${h}: ${JSON.stringify(res)}`)
        expect(res.outOfBounds, `real ${def.id} ${w}×${h} outOfBounds`).toBe(false)
        expect(res.hitCeiling, `real ${def.id} ${w}×${h} hitCeiling`).toBe(false)
        expect(res.blocked, `real ${def.id} ${w}×${h} blocked`).toBe(false)
        expect(res.maxHidden, `real ${def.id} ${w}×${h} maxHidden`).toBeLessThanOrEqual(escala.limites.invisivelS[1])
        expect(res.maxCamStep, `real ${def.id} ${w}×${h} maxCamStep`).toBeLessThanOrEqual(escala.limites.passoCameraM[1])
        expect(res.maxCamTurn, `real ${def.id} ${w}×${h} maxCamTurn`).toBeLessThanOrEqual(escala.limites.giroCameraRad[1])
      }
    }

    // Integração ponta a ponta com `Game` real (`enterInterior` / `exitInterior`)
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 }, rpg)
    const scene = new THREE.Scene()
    const streetRoot = new THREE.Group()
    scene.add(streetRoot)
    const streetBg = new THREE.Color('#b8d4dc')
    const streetFog = new THREE.Fog('#cdd9d4', 70, 130)
    const player = person('#386d88').mesh
    scene.add(player)
    const bridge = createSpaceBridge({
      scene,
      streetRoot,
      streetRig: streetCamera(freiburgMapa),
      streetBg,
      streetFog,
      streetBuildings: [],
      streetBounds: freiburgMapa.bounds,
      interiorDefs: defs,
      initialReturnHeading: 0,
      deps: { loadModel: async () => null, loadActor: async () => null },
    })

    expect(enterInterior(g, 'padaria-hug')).not.toBeNull()
    const inHug = bridge.sync(g.state, g.state.player, 16 / 9, player)
    expect(inHug.switched).toBe(true)
    expect(inHug.entry?.id).toBe('padaria-hug')
    expect(streetRoot.visible).toBe(false)
    expect(player.rotation.y).toBeCloseTo(padariaHugInterior.exit.spawnHeading, 5)
    expect(exitInterior(g)).not.toBeNull()
    const backFromHug = bridge.sync(g.state, g.state.player, 16 / 9, player)
    expect(backFromHug.switched).toBe(true)
    expect(backFromHug.entry).toBeNull()
    expect(streetRoot.visible).toBe(true)
    expect(player.rotation.y).toBeCloseTo(padariaHugInterior.portal.returnHeading, 5)

    expect(enterInterior(g, 'antiquario-weber')).not.toBeNull()
    const inWeber = bridge.sync(g.state, g.state.player, 16 / 9, player)
    expect(inWeber.switched).toBe(true)
    expect(inWeber.entry?.id).toBe('antiquario-weber')
    expect(player.rotation.y).toBeCloseTo(antiquarioWeberInterior.exit.spawnHeading, 5)
    expect(exitInterior(g)).not.toBeNull()
    const backFromWeber = bridge.sync(g.state, g.state.player, 16 / 9, player)
    expect(backFromWeber.entry).toBeNull()
    expect(streetRoot.visible).toBe(true)
    expect(player.rotation.y).toBeCloseTo(antiquarioWeberInterior.portal.returnHeading, 5)

    bridge.dispose()
  })

  it('mantém todos os elementos da rua (incluindo Bächle, canais, barracas, enfeites e moradores em ronda) isolados dentro de streetRoot', () => {
    const sceneSrc = readFileSync(join(process.cwd(), 'src/render/scene.ts'), 'utf8')
    const interiorSrc = readFileSync(join(process.cwd(), 'src/render/interior.ts'), 'utf8')
    const directAdds = [...sceneSrc.matchAll(/\bscene\.add\(([^)]+)\)/g)].map(m => m[1].trim())
    expect(directAdds.sort()).toEqual(['a.root', 'player', 'ring', 'streetRoot'])
    expect(sceneSrc).toContain('moradorParado(')
    // a rotina viva vem do núcleo (npcRotina → rotinaRonda), não mais de ronda() direto na cena
    expect(sceneSrc).toContain('npcRotina(')
    expect(sceneSrc.indexOf('if (entry)')).toBeGreaterThan(0)
    expect(sceneSrc.indexOf('if (!n.def.work) { moradorParado(n, dt); continue }')).toBeGreaterThan(sceneSrc.indexOf('if (entry)'))
    // Coerência do lookup de papel por n.id em rua e interior (PR #123)
    expect(sceneSrc).toContain('(elenco as Record<string, Papel>)[n.id]')
    expect(interiorSrc).toContain('(elenco as Record<string, Papel>)[n.id]')
  })
})

describe('auditoria #133: colisão compartilhada e câmera com dados reais', () => {
  it('paredes e colisores de caminhada do render coincidem com o núcleo em toda a planta (grade 5 cm)', () => {
    const defs = extractMapInteriors(freiburgMapa)
    for (const [i, core] of [padariaHugInterior, antiquarioWeberInterior].entries()) {
      const def = defs[i]
      const room = resolveInteriorRoom(def)
      const walls = coreWalls(core).filter(s => s.bottom < core.height)
      expect(interiorWallSolids(def)).toEqual(expect.arrayContaining(walls))
      let mismatches = 0
      for (let x = room.bounds.minX; x <= room.bounds.maxX; x += 0.05) {
        for (let z = room.bounds.minZ; z <= room.bounds.maxZ; z += 0.05) {
          if (isInteriorBlocked(core, { x, z }) !== interiorIsBlocked(def, { x, z })) mismatches++
        }
      }
      expect(mismatches, core.id).toBe(0)
    }
  })

  it('órbita a pitch máximo/mínimo contém centro e plano próximo da câmera em ambos os ambientes e aspectos', () => {
    const defs = extractMapInteriors(freiburgMapa)
    for (const [i, core] of [padariaHugInterior, antiquarioWeberInterior].entries()) {
      const def = defs[i]
      const room = resolveInteriorRoom(def)
      const theme = resolveInteriorTheme(def)
      const occluders = interiorCameraSolids(def).map(solidBox)
      const positions = [core.exit.spawnAt, exitApproachPoint(core), ...core.fixtures.flatMap(f => f.interactAt ? [f.interactAt] : [])]
      for (const aspect of [1280 / 720, 390 / 844]) {
        for (const p of positions) {
          const rig = streetCamera(null, {
            solids: interiorCameraSolids(def), distancia: theme.cameraDistance,
            distanciaRetrato: theme.cameraPortraitDistance, ceilingY: room.h,
          })
          rig.camera.aspect = aspect
          rig.camera.updateProjectionMatrix()
          for (const pitch of [-500, 500]) {
            rig.snap(p, def.spawnHeading!)
            rig.orbit(0, pitch)
            for (let j = 0; j < 120; j++) {
              rig.orbit((2 * Math.PI) / (120 * escala.camera.ganhoArrasteX), 0)
              rig.follow(p, def.spawnHeading!, false, 1 / 30)
              // Além do centro, medir os quatro cantos do near plane (NDC z = -1).
              const samples = [
                rig.camera.position,
                ...[-1, 1].flatMap(x => [-1, 1].map(y => new THREE.Vector3(x, y, -1).unproject(rig.camera))),
              ]
              for (const v of samples) {
                if (v.x < room.bounds.minX - 1e-6 || v.x > room.bounds.maxX + 1e-6 ||
                    v.z < room.bounds.minZ - 1e-6 || v.z > room.bounds.maxZ + 1e-6 ||
                    v.y <= 0 || v.y >= room.h || occluders.some(b => b.containsPoint(v))) {
                  throw new Error(`${def.id} aspecto ${aspect} pitch ${pitch}, p=${JSON.stringify(p)}, câmera ${v.toArray()}`)
                }
              }
            }
          }
        }
      }
    }
  })

  it('dispose libera buffers do esqueleto clonado sem descartar geometria e material compartilhados', async () => {
    const geometry = new THREE.BoxGeometry()
    const material = new THREE.MeshStandardMaterial()
    const skinned = new THREE.SkinnedMesh(geometry, material)
    skinned.bind(new THREE.Skeleton([new THREE.Bone()]))
    skinned.skeleton.computeBoneTexture()
    const root = new THREE.Group()
    root.add(skinned)
    const geoDispose = vi.spyOn(geometry, 'dispose')
    const matDispose = vi.spyOn(material, 'dispose')
    const skeletonDispose = vi.spyOn(skinned.skeleton, 'dispose')
    const scene = buildInteriorScene(extractMapInteriors(freiburgMapa)[0], {
      loadModel: async () => null,
      loadActor: async () => ({
        root, atual: () => 'Idle', tem: () => false, clipes: () => [], duracao: () => 1, passo: () => undefined, gesto() {}, update() {},
      }),
    })
    await scene.ready()
    expect(scene.npcs[0].ator?.root).toBe(root)
    scene.dispose()
    scene.dispose()
    expect(skeletonDispose).toHaveBeenCalledTimes(1)
    expect(skinned.skeleton.boneTexture).toBeNull()
    expect(geoDispose).not.toHaveBeenCalled()
    expect(matDispose).not.toHaveBeenCalled()
    expect(scene.npcs).toHaveLength(0)
    expect(scene.stats().meshes).toBe(0)
  })
})

it('tema e estoque independem do ID; falha parcial de GLTF mantém apenas os pães provisórios faltantes', async () => {
  const defs = extractMapInteriors({
    ...freiburgMapa,
    interiors: [
      { ...padariaHugInterior, id: 'loja-a' },
      { ...antiquarioWeberInterior, id: 'loja-b' },
    ],
  })
  expect(resolveInteriorTheme(defs[0]).floorPattern).toBe('ladrilho')
  expect(resolveInteriorTheme(defs[1]).id).toBe('antiquario')
  const calls: string[] = []
  const loadModel = async (name: string) => {
    calls.push(name)
    if (name === 'baker_basket') throw new Error('carga simulada indisponível')
    const g = new THREE.Group()
    g.name = 'model-brezel'
    return g
  }
  const shop = buildInteriorScene(defs[0], { loadModel, loadActor: async () => null })
  const other = buildInteriorScene(defs[1], { loadModel, loadActor: async () => null })
  await Promise.all([shop.ready(), other.ready()])
  expect(calls).toEqual(['hug_brezel', 'baker_basket'])
  const counter = shop.root.getObjectByName('fixture:balcao:balcao-paes')!
  expect(counter.getObjectByName('model-brezel')).toBeDefined()
  const torus = counter.children.find(o => (o as THREE.Mesh).geometry?.type === 'TorusGeometry')!
  const loaf = counter.children.find(o => (o as THREE.Mesh).geometry?.type === 'SphereGeometry')!
  expect(torus.visible).toBe(false)
  expect(loaf.visible).toBe(true)
  shop.dispose()
  other.dispose()
})

describe('placas 3D e quadros com escrita árabe (RTL)', () => {
  /** Canvas falso que registra a direção vigente em cada fillText. */
  function canvasEspiao(comSetter = true) {
    const escritos: { texto: string; dir: string }[] = []
    const estado: Record<string, unknown> = { direction: 'ltr' }
    const ctx = new Proxy(estado, {
      get: (alvo, k) => k === 'fillText' ? (t: string) => { escritos.push({ texto: t, dir: String(alvo.direction) }) } : k in alvo ? alvo[k as string] : () => {},
      set: (alvo, k, v) => {
        if (k === 'direction' && !comSetter) throw new TypeError('sem setter')
        alvo[k as string] = v; return true
      },
    })
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
    return escritos
  }
  const tema = INTERIOR_THEMES.padaria

  it('quadro de cardápio: linha em árabe sai RTL, linha latina continua LTR', () => {
    const escritos = canvasEspiao()
    boardTexture('قهوة · شاي\nKaffee · Tee\nقهوة مظبوط', false, tema)
    expect(escritos).toEqual([
      { texto: 'قهوة · شاي', dir: 'rtl' },
      { texto: 'Kaffee · Tee', dir: 'ltr' },
      { texto: 'قهوة مظبوط', dir: 'rtl' },
    ])
    vi.unstubAllGlobals()
  })

  it('quadro-mapa: pontos e legenda vêm da fixture; árabe RTL, latino LTR; sem declaração, neutro', () => {
    const mapa = { pontos: [{ x: 0.68, y: 0.66, label: 'Freiburg' }, { x: 0.30, y: 0.34, label: 'Straßburg' }], legenda: 'Oberrhein · Elsass' }
    let escritos = canvasEspiao()
    boardTexture('القاهرة', true, tema, mapa)
    expect(escritos.at(-1)).toEqual({ texto: 'القاهرة', dir: 'rtl' })
    expect(escritos.filter(e => e.texto === 'Freiburg').map(e => e.dir)).toEqual(['ltr'])
    escritos = canvasEspiao()
    boardTexture('Oberrhein', true, tema, mapa)
    expect(escritos.every(e => e.dir === 'ltr')).toBe(true)
    // sem mapa declarado: nenhum nome de cidade hardcoded, só a legenda informada
    escritos = canvasEspiao()
    boardTexture('Rhein', true, tema)
    expect(escritos.map(e => e.texto)).toEqual(['Rhein'])
    vi.unstubAllGlobals()
  })

  it('quadro de giz sem texto declarado fica vazio (fallback neutro, sem cidade)', () => {
    const escritos = canvasEspiao()
    boardTexture('', false, tema)
    expect(escritos).toEqual([])
    vi.unstubAllGlobals()
  })

  it('placa de fachada/entrada (textSign) com árabe sai RTL; latina LTR; mock sem setter não quebra', async () => {
    const { textSign } = await import('./scene.ts')
    let escritos = canvasEspiao()
    textSign('قهوة الفيشاوي', 2, 0.4, '#3b2a1e', '#f5dca0')
    textSign('Bäckerei Hug', 2, 0.4, '#3b2a1e', '#f5dca0')
    expect(escritos).toEqual([{ texto: 'قهوة الفيشاوي', dir: 'rtl' }, { texto: 'Bäckerei Hug', dir: 'ltr' }])
    escritos = canvasEspiao(false)
    expect(() => textSign('قهوة', 2, 0.4, '#000', '#fff')).not.toThrow()
    expect(() => boardTexture('قهوة', false, tema)).not.toThrow()
    expect(escritos.map(e => e.texto)).toEqual(['قهوة', 'قهوة'])
    vi.unstubAllGlobals()
  })
})
