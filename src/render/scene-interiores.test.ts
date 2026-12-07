// Exercita createView real: somente o backend WebGL, Canvas2D e a fronteira de carga
// de GLTF são substituídos. Sem navegador, sem rasterização e sem rede.
import { afterEach, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { elenco } from '../content/elenco.ts'
import { freiburgInteriors } from '../content/interiores.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { alternarBicicleta } from '../core/acao.ts'
import { cityOrderProps } from '../core/encomendas.ts'
import { newGame } from '../core/game.ts'
import { enterInterior, exitInterior } from '../core/interiores.ts'
import { isBlocked } from '../core/map.ts'
import { createView } from './scene.ts'
import type { Ator } from './modelo.ts'

const loads = vi.hoisted(() => ({
  actors: [] as { name: string; resolve: (actor: Ator) => void }[],
  objects: [] as string[],
  scene: null as THREE.Scene | null,
  ambiente: [] as unknown[],
  chao: [] as unknown[],
}))
vi.mock('three', async importOriginal => {
  const three = await importOriginal<typeof THREE>()
  return {
    ...three,
    TextureLoader: class { load() { return new three.Texture() } },
    WebGLRenderer: class {
      shadowMap = {}
      capabilities = { getMaxAnisotropy: () => 1 }
      setPixelRatio() {}
      setSize() {}
      render(scene: THREE.Scene) { scene.updateMatrixWorld(true); loads.scene = scene }
    },
  }
})
// Os atores são dublês sem esqueleto: o IK real é verificado em bicicleta.test.ts.
vi.mock('./bicicleta.ts', async importOriginal => {
  const mod = await importOriginal<typeof import('./bicicleta.ts')>()
  return { ...mod, medidas: () => ({ perna: 0.82, braco: 0.55 }), ciclista: () => ({ posar() {} }) }
})
// Céu/AO/água reais precisam de WebGL (PMREM, EffectComposer): aqui um dublê que só desenha a cena.
vi.mock('./ambiente.ts', async () => {
  const three = await vi.importActual<typeof THREE>('three')
  return {
    montarAmbiente: (renderer: { render: (s: THREE.Scene, c: THREE.Camera) => void }, scene: THREE.Scene, _rua: THREE.Object3D, camera: THREE.Camera,
      _nevoa?: unknown, _fundo?: unknown, ambiente?: unknown) => {
      loads.ambiente.push(ambiente)
      return { seguirSol() {}, resize() {}, tempo() {}, animar() {}, registrarLampiao() {}, aoMudarLuz() {}, render() { renderer.render(scene, camera) } }
    },
    texturaChao: (_r: unknown, _w: number, _d: number, chao?: string) => { loads.chao.push(chao); return new three.Texture() },
    materialAgua: () => new three.MeshPhysicalMaterial({ normalMap: new three.Texture(), clearcoatNormalMap: new three.Texture() }),
    correnteza() {},
  }
})
vi.mock('./modelo.ts', () => ({
  ator: (name: string) => new Promise<Ator>(resolve => { loads.actors.push({ name, resolve }) }),
  objeto: async (name: string) => { loads.objects.push(name); return null },
  marco: async () => null,
  casaNaVaga: async () => null,
}))

afterEach(() => {
  vi.unstubAllGlobals()
  loads.actors.length = 0
  loads.objects.length = 0
  loads.scene = null
  loads.ambiente.length = 0
  loads.chao.length = 0
})

function fakeActor(name: string): Ator {
  const root = new THREE.Group()
  root.name = name
  return {
    root, atual: () => 'Idle', tem: () => true, clipes: () => [], duracao: () => 1,
    passo: () => 1.45, gesto: vi.fn(), update: vi.fn(),
  }
}

it('createView mantém elenco definitivo e GLTF tardio da ronda sob streetRoot; só monta interiores ao entrar', async () => {
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })

  const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
  const view = createView(canvas, freiburgMapa, freiburg, cityOrderProps(ORDERS, freiburg, freiburgMapa))
  view.draw(g, 1 / 30)
  // céu, luz e chão próprios da cidade chegam ao ambiente (MapData.ambiente)
  expect(loads.ambiente).toHaveLength(1)
  expect(loads.ambiente[0]).toBe(freiburgMapa.ambiente)
  expect(loads.chao).toEqual(['chao_freiburg.jpg'])
  const scene = loads.scene!
  // o fundo da rua nasce do ceu.fundoDia da cidade (streetBg), não do padrão
  expect((scene.background as THREE.Color).getHexString()).toBe('c6d8da')
  const street = scene.getObjectByName('street-root')!
  const [bakery, antique] = freiburgInteriors
  // ruas nomeadas (MapData.ruas): calçamento da Konviktstraße, da Fischerau e da Salzstraße mora sob streetRoot
  const ruas = scene.getObjectByName('ruas')!
  expect(ruas.parent).toBe(street)
  expect(ruas.children.map(o => o.userData.nome)).toEqual(['Konviktstraße', 'Fischerau', 'Salzstraße'])
  const roots = () => scene.children.filter(o => o.name.startsWith('interior:'))
  expect(roots()).toEqual([])
  const residentIds = ['mia', 'hoffmann', 'yilmaz', 'meier', 'sommer', 'lenz', 'seidel', 'joris'] as const
  const models = residentIds.map(id => elenco[id].modelo)
  expect(loads.actors.filter(a => models.includes(a.name as typeof models[number])).map(a => a.name).sort()).toEqual([...models].sort())
  const actorCount = loads.actors.length
  const objectCount = loads.objects.length
  const residents = models.map(name => fakeActor(name))
  const hero = fakeActor(elenco.heroi.modelo)
  for (const req of loads.actors) {
    if (req.name !== elenco.joris.modelo) req.resolve(residents.find(a => a.root.name === req.name) ?? (req.name === elenco.heroi.modelo ? hero : fakeActor(req.name)))
  }
  await Promise.resolve()
  view.draw(g, 1 / 30)
  for (const r of residents.slice(0, -1)) {
    expect(r.root.parent).toBe(street)
    expect(r.update).toHaveBeenCalled()
  }

  // Bicicleta holandesa (#142) com física/inclinação na rua e ocultação/estacionamento sob streetRoot no interior.
  expect(alternarBicicleta(view.acaoHeroi.estado, g.state.player, 0.4)).toBe('montou')
  view.acaoHeroi.estado.pedal!.v = 1.8
  view.acaoHeroi.estado.pedal!.pedalando = 1
  view.acaoHeroi.estado.pedal!.inclinacao = 0.25
  view.draw(g, 1 / 30)
  const bike = scene.getObjectByName('bicicleta-heroi')!
  expect(bike.parent).toBe(street)
  expect(bike.visible).toBe(true)
  expect(hero.root.rotation.z).toBeCloseTo(0.25)

  g.state.player = { ...bakery.portal.at }
  enterInterior(g, bakery.id)
  view.draw(g, 1 / 30)
  expect(roots().map(o => o.name)).toEqual([`interior:${bakery.id}`])
  expect(street.visible).toBe(false)
  // a rua some junto com a cidade dentro do estabelecimento
  let ruaVisivel = true
  for (let o: THREE.Object3D | null = ruas; o; o = o.parent) ruaVisivel &&= o.visible
  expect(ruaVisivel).toBe(false)
  expect(bike.visible).toBe(false) // mesmo com input antigo entre dois quadros
  expect(bike.parent).toBe(street)
  expect(hero.root.position.y).toBe(0)
  expect(hero.root.rotation.x).toBe(0)
  expect(hero.root.rotation.z).toBe(0)
  // Simula o estacionamento que acoesHeroi realiza ao entrar: bicicleta preservada fora e oculta dentro
  view.acaoHeroi.estado.bicicleta = false
  view.acaoHeroi.estado.pedal = null
  view.acaoHeroi.estado.estacionada = { pos: { ...bakery.portal.returnAt }, rumo: 0.4 }
  view.draw(g, 1 / 30)
  expect(bike.visible).toBe(false)
  expect(loads.actors.slice(actorCount).map(a => a.name)).toEqual([elenco.hug.modelo])
  expect(loads.objects.slice(objectCount)).toEqual(['hug_brezel', 'baker_basket'])

  // O carregamento da ronda acaba quando o jogador já está em outro espaço.
  const joris = residents.at(-1)!
  loads.actors.find(a => a.name === elenco.joris.modelo)!.resolve(joris)
  loads.actors.at(-1)!.resolve(fakeActor('hug-interna'))
  await Promise.resolve()
  expect(joris.root.parent).toBe(street)

  const before = residents.map(r => ({ pos: r.root.position.clone(), updates: vi.mocked(r.update).mock.calls.length }))
  for (let i = 0; i < 90; i++) {
    g.state.t += 1 / 30
    view.draw(g, 1 / 30)
  }
  for (const [i, r] of residents.entries()) {
    expect(r.root.parent).toBe(street)
    expect(r.root.position).toEqual(before[i].pos)
    expect(r.update).toHaveBeenCalledTimes(before[i].updates)
  }
  const loadedBakery = roots()[0]
  const meshesBefore = loadedBakery.children.length
  exitInterior(g)
  view.draw(g, 1 / 30)
  expect(street.visible).toBe(true)
  expect(bike.parent).toBe(street)
  expect(bike.visible).toBe(true)
  expect(bike.position.x).toBeCloseTo(bakery.portal.returnAt.x)
  expect(bike.position.z).toBeCloseTo(bakery.portal.returnAt.z)
  expect(hero.root.rotation.z).toBe(0)
  expect(joris.update).toHaveBeenCalled()
  const oldJoris = joris.root.position.clone()
  g.state.t += 15
  view.draw(g, 1 / 30)
  expect(joris.root.position.distanceTo(oldJoris)).toBeGreaterThan(0.1)

  g.state.player = { ...antique.portal.at }
  enterInterior(g, antique.id)
  view.draw(g, 1 / 30)
  expect(roots().map(o => o.name)).toEqual([`interior:${bakery.id}`, `interior:${antique.id}`])
  expect(loadedBakery.visible).toBe(false)
  expect(street.visible).toBe(false)
  expect(loads.actors).toHaveLength(actorCount + 1)
  expect(loads.objects).toHaveLength(objectCount + 2)
  for (let i = 0; i < 8; i++) {
    exitInterior(g); view.draw(g, 1 / 30)
    g.state.player = { ...bakery.portal.at }
    enterInterior(g, bakery.id); view.draw(g, 1 / 30)
  }
  expect(roots()[0]).toBe(loadedBakery)
  expect(roots()).toHaveLength(2)
  expect(loadedBakery.children).toHaveLength(meshesBefore)
  expect(loads.actors).toHaveLength(actorCount + 1)
  expect(loads.objects).toHaveLength(objectCount + 2)
})

it('createView não instancia bicicleta dentro de interior e só a cria sob streetRoot ao voltar para a praça', async () => {
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })

  const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
  const view = createView(canvas, freiburgMapa, freiburg, cityOrderProps(ORDERS, freiburg, freiburgMapa))
  const hero = fakeActor(elenco.heroi.modelo)
  loads.actors.find(a => a.name === elenco.heroi.modelo)!.resolve(hero)
  await Promise.resolve()

  const [bakery] = freiburgInteriors
  g.state.player = { ...bakery.portal.at }
  enterInterior(g, bakery.id)
  view.acaoHeroi.estado.estacionada = { pos: { ...bakery.portal.returnAt }, rumo: 0.3 }
  view.draw(g, 1 / 30)
  const scene = loads.scene!
  const street = scene.getObjectByName('street-root')!
  expect(scene.getObjectByName('bicicleta-heroi')).toBeUndefined()

  exitInterior(g)
  view.draw(g, 1 / 30)
  const bike = scene.getObjectByName('bicicleta-heroi')!
  expect(bike.parent).toBe(street)
  expect(bike.visible).toBe(true)
  expect(bike.position.x).toBeCloseTo(bakery.portal.returnAt.x)
  expect(bike.position.z).toBeCloseTo(bakery.portal.returnAt.z)
})

it("createView monta Xi'an sem nada europeu e só monta o interior paomo-laoma ao entrar", async () => {
  const { xian } = await import('../content/xian.ts')
  const { xianMapa } = await import('../content/xian-mapa.ts')
  const { paomoLaomaInterior: loja } = await import('../content/xian-interiores.ts')
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })

  const g = newGame(xian, xianMapa, 'A1', { now: 1000 })
  const view = createView(canvas, xianMapa, xian)
  view.draw(g, 1 / 30)
  // céu, luz e chão próprios de Xi'an (poeira de loess, lajes 青石板): fundo do dia distinto de todas as outras e do padrão
  expect(loads.ambiente).toHaveLength(1)
  expect(loads.ambiente[0]).toBe(xianMapa.ambiente)
  expect(loads.chao).toEqual(['chao_xian.jpg'])
  const fundo = (loads.scene!.background as THREE.Color).getHexString()
  expect(fundo).toBe(xianMapa.ambiente!.ceu!.fundoDia!.slice(1))
  for (const outro of ['c6d8da', 'cdd5d9', 'c2d4d0', 'b8d4dc']) expect(fundo).not.toBe(outro) // Freiburg, Strasbourg, Kyoto, padrão
  // herói nasce no sul da rua virado para o norte (−z), rumo à Torre do Tambor; a estação 西安站 é caminhável
  const f = view.frente()
  expect(f.x).toBeCloseTo(0)
  expect(f.z).toBeCloseTo(-1)
  expect(isBlocked(xianMapa, xianMapa.stations![0].at)).toBe(false)
  const scene = loads.scene!
  const street = scene.getObjectByName('street-root')!
  const nomes = new Set<string>()
  scene.traverse(o => { if (o.name) nomes.add(o.name) })
  // arquitetura chinesa de t2 (telhados curvos, 省心楼 com pináculo) e nenhum casario/torre de Freiburg
  expect(nomes.has('telhado-chines')).toBe(true)
  expect(nomes.has('pinaculo')).toBe(true)
  for (const europeu of ['casario-de-fundo', 'telhados-ao-longe', 'schlossbergturm']) expect(nomes.has(europeu), europeu).toBe(false)
  // nenhum GLB de fachada, marco ou casa de outra cidade é pedido (só a cesta da bicicleta do herói, que viaja com ele)
  expect(loads.objects.filter(o => o !== 'baker_basket')).toEqual([])
  // moradores e figurantes reusam corpos já existentes
  expect(loads.actors.map(a => a.name)).toEqual(expect.arrayContaining([elenco.laoma.modelo, elenco.xiaoyun.modelo]))
  const corpos = new Set(Object.values(elenco).flatMap(p => ('modelos' in p ? (p as { modelos: string[] }).modelos : [(p as { modelo: string }).modelo])))
  for (const a of loads.actors) expect(corpos.has(a.name), a.name).toBe(true)

  const roots = () => scene.children.filter(o => o.name.startsWith('interior:'))
  expect(roots()).toEqual([])
  g.state.player = { ...loja.portal.at }
  enterInterior(g, loja.id)
  view.draw(g, 1 / 30)
  expect(roots().map(o => o.name)).toEqual(['interior:paomo-laoma'])
  expect(street.visible).toBe(false)
  exitInterior(g)
  view.draw(g, 1 / 30)
  expect(street.visible).toBe(true)
  expect(roots()[0].visible).toBe(false)
})

it('createView em cidade sem MapData.ruas não cria o grupo de ruas', () => {
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })
  const { ruas: _semRuas, ...mapa } = freiburgMapa
  void _semRuas
  const g = newGame(freiburg, mapa, 'A1', { now: 1000 })
  const view = createView(canvas, mapa, freiburg, cityOrderProps(ORDERS, freiburg, mapa))
  view.draw(g, 1 / 30)
  const street = loads.scene!.getObjectByName('street-root')!
  expect(street).toBeTruthy()
  expect(loads.scene!.getObjectByName('ruas')).toBeUndefined()
})

it('createView repassa céu, luz e chão próprios de Strasbourg (fundo do dia distinto de Freiburg e do padrão)', async () => {
  const { strasbourg } = await import('../content/strasbourg.ts')
  const { strasbourgMapa } = await import('../content/strasbourg-mapa.ts')
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })

  const g = newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000 })
  const view = createView(canvas, strasbourgMapa, strasbourg)
  view.draw(g, 1 / 30)
  expect(loads.ambiente).toHaveLength(1)
  expect(loads.ambiente[0]).toBe(strasbourgMapa.ambiente)
  expect(loads.chao).toEqual(['chao_strasbourg.jpg'])
  const fundo = (loads.scene!.background as THREE.Color).getHexString()
  expect(fundo).toBe(strasbourgMapa.ambiente!.ceu!.fundoDia!.slice(1))
  expect(fundo).not.toBe('c6d8da') // Freiburg
  expect(fundo).not.toBe('b8d4dc') // padrão (cidade sem ambiente)
})

it('createView repassa céu, luz e chão próprios de Kyoto (fundo do dia distinto de Freiburg, Strasbourg e do padrão)', async () => {
  const { kyoto } = await import('../content/kyoto.ts')
  const { kyotoMapa } = await import('../content/kyoto-mapa.ts')
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })

  const g = newGame(kyoto, kyotoMapa, 'A1', { now: 1000 })
  const view = createView(canvas, kyotoMapa, kyoto)
  view.draw(g, 1 / 30)
  expect(loads.ambiente).toHaveLength(1)
  expect(loads.ambiente[0]).toBe(kyotoMapa.ambiente)
  expect(loads.chao).toEqual(['chao_kyoto.jpg'])
  const fundo = (loads.scene!.background as THREE.Color).getHexString()
  expect(fundo).toBe(kyotoMapa.ambiente!.ceu!.fundoDia!.slice(1))
  expect(fundo).not.toBe('c6d8da') // Freiburg
  expect(fundo).not.toBe('cdd5d9') // Strasbourg
  expect(fundo).not.toBe('b8d4dc') // padrão (cidade sem ambiente)
})

it('createView repassa céu, luz e chão próprios do Cairo e o plano liso da rua não esconde o chão texturizado', async () => {
  const { cairo } = await import('../content/cairo.ts')
  const { cairoMapa } = await import('../content/cairo-mapa.ts')
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })

  const g = newGame(cairo, cairoMapa, 'A1', { now: 1000 })
  const view = createView(canvas, cairoMapa, cairo)
  view.draw(g, 1 / 30)
  // céu, luz e chão próprios do Cairo (poeira fina do Nilo, lajes de arenito claro): fundo do dia distinto de todas as outras e do padrão
  expect(loads.ambiente).toHaveLength(1)
  expect(loads.ambiente[0]).toBe(cairoMapa.ambiente)
  expect(loads.chao).toEqual(['chao_cairo.jpg'])
  const fundo = (loads.scene!.background as THREE.Color).getHexString()
  expect(fundo).toBe(cairoMapa.ambiente!.ceu!.fundoDia!.slice(1))
  for (const outro of ['c6d8da', 'cdd5d9', 'c2d4d0', 'd8cfb8', 'b8d4dc']) expect(fundo).not.toBe(outro) // Freiburg, Strasbourg, Kyoto, Xi'an, padrão
  // #481: o corredor da Shari' al-Muizz (map.street) não recebe o plano liso #a99a83 em y = 0,002,
  // que cobriria 100% da textura do chão; o ground texturizado em y = 0 é a rua.
  const street = loads.scene!.getObjectByName('street-root')!
  const planos = street.children.filter(o => o instanceof THREE.Mesh && (o as THREE.Mesh).geometry instanceof THREE.PlaneGeometry) as THREE.Mesh[]
  expect(planos.filter(m => Math.abs(m.position.y - 0.002) < 1e-9)).toEqual([])
  const ground = planos.find(m => m.position.y === 0 && (m.material as THREE.MeshStandardMaterial).map)
  expect(ground).toBeTruthy()
  expect((ground!.material as THREE.MeshStandardMaterial).map).toBeTruthy()
  expect(cairoMapa.street).toBeTruthy() // o street continua declarado (minimapa e calibração de escala)
})

it('createView: entrar e sair da ahwa do ʿAmm Sayyid restaura céu, luz e chão próprios do Cairo', async () => {
  const { cairo } = await import('../content/cairo.ts')
  const { cairoMapa } = await import('../content/cairo-mapa.ts')
  const { ahwaSayyidInterior } = await import('../content/cairo-interiores.ts')
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })

  const g = newGame(cairo, cairoMapa, 'A1', { now: 1000 })
  const view = createView(canvas, cairoMapa, cairo)
  view.draw(g, 1 / 30)
  const scene = loads.scene!
  const street = scene.getObjectByName('street-root')!
  // rua: céu do Cairo (fundoDia) com névoa exponencial
  const fundoRua = cairoMapa.ambiente!.ceu!.fundoDia!.slice(1)
  expect((scene.background as THREE.Color).getHexString()).toBe(fundoRua)
  expect(scene.fog).toBeInstanceOf(THREE.FogExp2)
  const nevoaRua = scene.fog

  g.state.player = { ...ahwaSayyidInterior.portal.at }
  enterInterior(g, ahwaSayyidInterior.id)
  view.draw(g, 1 / 30)
  expect(street.visible).toBe(false)
  expect((scene.background as THREE.Color).getHexString()).toBe(ahwaSayyidInterior.theme.backdropHex.slice(1))
  expect(scene.fog).toBeInstanceOf(THREE.Fog)
  expect(scene.fog).not.toBeInstanceOf(THREE.FogExp2)
  expect((scene.fog as THREE.Fog).color.getHexString()).toBe(ahwaSayyidInterior.theme.backdropHex.slice(1))

  exitInterior(g)
  view.draw(g, 1 / 30)
  expect(street.visible).toBe(true)
  expect((scene.background as THREE.Color).getHexString()).toBe(fundoRua)
  expect(scene.fog).toBe(nevoaRua)
  expect(scene.fog).toBeInstanceOf(THREE.FogExp2)
})

it('createView com street e sem ambiente.chao continua montando o plano liso da rua em y = 0,002', async () => {
  const { cairo } = await import('../content/cairo.ts')
  const { cairoMapa } = await import('../content/cairo-mapa.ts')
  const mapa = { ...cairoMapa, ambiente: undefined }
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })

  const g = newGame(cairo, mapa, 'A1', { now: 1000 })
  const view = createView(canvas, mapa, cairo)
  view.draw(g, 1 / 30)
  expect(loads.ambiente).toHaveLength(1)
  expect(loads.ambiente[0]).toBeUndefined()
  expect(loads.chao).toEqual([undefined])
  const street = loads.scene!.getObjectByName('street-root')!
  const liso = street.children.filter(o => o instanceof THREE.Mesh && Math.abs(o.position.y - 0.002) < 1e-9) as THREE.Mesh[]
  expect(liso).toHaveLength(1)
  expect((liso[0].material as THREE.MeshStandardMaterial).color.getHexString()).toBe('a99a83')
  const geo = liso[0].geometry as THREE.PlaneGeometry
  expect(geo.parameters.width).toBe(cairoMapa.street!.w)
  expect(geo.parameters.height).toBe(cairoMapa.street!.d)
  expect(cairoMapa.ambiente).toBeTruthy() // o mapa real não foi tocado pela cópia
})

it('createView em cidade sem MapData.ambiente repassa undefined e mantém fundo e chão padrão (fallback)', async () => {
  const { xian } = await import('../content/xian.ts')
  const { xianMapa } = await import('../content/xian-mapa.ts')
  const mapa = { ...xianMapa, ambiente: undefined }
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })

  const g = newGame(xian, mapa, 'A1', { now: 1000 })
  const view = createView(canvas, mapa, xian)
  view.draw(g, 1 / 30)
  expect(loads.ambiente).toHaveLength(1)
  expect(loads.ambiente[0]).toBeUndefined()
  expect(loads.chao).toEqual([undefined])
  expect((loads.scene!.background as THREE.Color).getHexString()).toBe('b8d4dc')
  expect(xianMapa.ambiente).toBeTruthy() // o mapa real não foi tocado pela cópia
})
