// Rotina viva na cena 3D (issue #593): createView real com WebGL, Canvas2D e carga de GLTF substituídos,
// sem navegador nem capturas. Prova a sincronia núcleo ↔ cena, as fases por entrada, a parada com gesto
// seguida de caminhada (com e sem .glb), a abordagem em movimento e o recorte mobile por distância.
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { elenco } from '../content/elenco.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { cityOrderProps } from '../core/encomendas.ts'
import { encerrarConversa, newGame, npcPos, npcRotina, setNpcFocus, step, type Game } from '../core/game.ts'
import { isBlocked } from '../core/map.ts'
import type { Vec } from '../core/types.ts'
import { createView, type View } from './scene.ts'
import { alcance } from './multidao.ts'
import type { Ator } from './modelo.ts'

const loads = vi.hoisted(() => ({
  actors: [] as { name: string; resolve: (actor: Ator) => void }[],
  scene: null as THREE.Scene | null,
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
      render(scene: THREE.Scene) { loads.scene = scene }
    },
  }
})
vi.mock('./bicicleta.ts', async importOriginal => {
  const mod = await importOriginal<typeof import('./bicicleta.ts')>()
  return { ...mod, medidas: () => ({ perna: 0.82, braco: 0.55 }), ciclista: () => ({ posar() {} }) }
})
vi.mock('./ambiente.ts', async () => {
  const three = await vi.importActual<typeof THREE>('three')
  return {
    montarAmbiente: (renderer: { render: (s: THREE.Scene, c: THREE.Camera) => void }, scene: THREE.Scene, _rua: THREE.Object3D, camera: THREE.Camera) =>
      ({ seguirSol() {}, resize() {}, tempo() {}, animar() {}, registrarLampiao() {}, aoMudarLuz() {}, render() { renderer.render(scene, camera) } }),
    texturaChao: () => new three.Texture(),
    materialAgua: () => new three.MeshPhysicalMaterial({ normalMap: new three.Texture(), clearcoatNormalMap: new three.Texture() }),
    correnteza() {},
  }
})
vi.mock('./modelo.ts', () => ({
  ator: (name: string) => new Promise<Ator>(resolve => { loads.actors.push({ name, resolve }) }),
  objeto: async () => null,
  marco: async () => null,
  casaNaVaga: async () => null,
}))

const viewsCriadas: View[] = []

afterEach(() => {
  for (const v of viewsCriadas.splice(0)) v.dispose()
  vi.unstubAllGlobals()
  loads.actors.length = 0
  loads.scene = null
})

type Dubla = Ator & { gestos: string[] }
function fakeActor(name: string): Dubla {
  const root = new THREE.Group()
  root.name = `ator:${name}`
  const gestos: string[] = []
  return {
    root, gestos, atual: () => 'Idle', tem: () => true, clipes: () => [], duracao: () => 1,
    passo: () => 1.3, gesto: vi.fn((c: string) => { gestos.push(c) }), update: vi.fn(),
  }
}

const d = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z)
const angulo = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
const COM_RONDA = freiburg.npcs.filter(n => n.ronda).map(n => n.id)

function montar(semente: number) {
  const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
  const ctx = new Proxy({}, { get: () => () => {} })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  vi.stubGlobal('window', { devicePixelRatio: 1 })
  const g = newGame(freiburg, freiburgMapa, 'A1', { now: 1000 })
  g.state.rotinaFase = semente
  const view = createView(canvas, freiburgMapa, freiburg, cityOrderProps(ORDERS, freiburg, freiburgMapa))
  viewsCriadas.push(view)
  return { g, view }
}

/** Resolve todos os GLTF pedidos (onda inicial + ondas incrementais) com dublês. */
async function chegarModelos(g: Game, view: View) {
  const atores = new Map<string, Dubla>()
  const resolverPendentes = () => {
    for (const req of loads.actors.splice(0)) {
      const a = fakeActor(req.name)
      atores.set(req.name, a)
      req.resolve(a)
    }
  }
  const drenar = async (pronto: () => boolean) => {
    for (let passo = 0; passo < 500; passo++) {
      resolverPendentes()
      await Promise.resolve(); await Promise.resolve(); await Promise.resolve()
      resolverPendentes()
      if (pronto() && loads.actors.length === 0) break
    }
  }
  await drenar(() => view.estadoOndas().inicial.concluida)
  await view.ready
  view.draw(g, 1 / 30)
  await drenar(() => {
    const o = view.estadoOndas()
    return o.corredor.concluida && o.resto.concluida
  })
  return atores
}

/** Relógio corre sem o jogador se mexer (sem `step`: nada de diálogo disparando por proximidade). */
function observar(g: Game, view: View, dt: number) {
  g.state.t += dt
  g.state.workClock += dt
  view.draw(g, dt)
}

function sincronizado(g: Game, view: View) {
  const pior = Math.max(...view.moradores().map(m => d(m.pos, npcPos(g, m.id))))
  expect(pior).toBeLessThan(0.05)
  return pior
}

describe('rotina viva dos moradores na cena (#593)', () => {
  it('entradas distintas mostram moradores em pontos e fases diferentes, inclusive andando; cena = núcleo (< 5 cm)', () => {
    const fotos = [11, 29, 47, 83, 101].map(sem => {
      const { g, view } = montar(sem)
      view.draw(g, 1 / 30)
      sincronizado(g, view)
      return {
        pos: Object.fromEntries(view.moradores().map(m => [m.id, m.pos])) as Record<string, Vec>,
        andando: COM_RONDA.filter(id => npcRotina(g, id)!.andando),
      }
    })
    const [a, b] = fotos
    const mudaram = COM_RONDA.filter(id => d(a.pos[id], b.pos[id]) > 1)
    expect(mudaram.length).toBeGreaterThanOrEqual(3)
    // em alguma das entradas já há morador no meio do caminho
    expect(fotos.some(f => f.andando.length > 0)).toBe(true)
    // e não é sempre o mesmo conjunto parado/andando
    expect(new Set(fotos.map(f => f.andando.join(','))).size).toBeGreaterThan(1)
    // quem não tem ronda nem atividade fica no seu lugar de sempre (personagens reconhecíveis no mesmo ponto)
    for (const n of freiburg.npcs.filter(x => !x.ronda && !x.work && !x.atividade)) expect(a.pos[n.id]).toEqual(n.at)
  })

  it('prepararPrimeiroQuadro sincroniza os moradores com npcRotina já antes de revelar a cena (sem salto no 1º draw)', async () => {
    const { g, view } = montar(47)
    await view.prepararPrimeiroQuadro(g)
    sincronizado(g, view)
    const antes = Object.fromEntries(view.moradores().map(m => [m.id, { ...m.pos }])) as Record<string, Vec>
    view.draw(g, 1 / 30)
    sincronizado(g, view)
    // como g.state.t não avançou, nenhum morador salta entre o 1º quadro preparado e o 1º draw
    for (const m of view.moradores()) {
      expect(d(m.pos, antes[m.id]), m.id).toBeLessThan(1e-6)
    }
    view.dispose()
  })

  it('sem mover o jogador: um morador para, troca de gesto, caminha e para noutro ponto; o boneco sem .glb também anda e vira', async () => {
    const { g, view } = montar(5)
    // jogador parado no meio da praça, perto o bastante para o recorte mobile não cortar ninguém da observação
    g.state.player = { x: -18, z: 6.5 }
    expect(isBlocked(freiburgMapa, g.state.player)).toBe(false)
    view.draw(g, 1 / 30)
    const atores = await chegarModelos(g, view)
    const joris = atores.get('joris')!
    const passant = loads.scene!.getObjectByName('morador:passant')!
    expect(passant).toBeTruthy()
    const dt = 0.1
    const quadros: { andando: boolean; ponto: number; pos: Vec; gestos: number }[] = []
    const passantPos: Vec[] = [], passantRumo: number[] = [], passantBraco: number[] = []
    let pior = 0
    for (let i = 0; i < 1800; i++) {
      observar(g, view, dt)
      const r = npcRotina(g, 'joris')!
      quadros.push({ andando: r.andando, ponto: r.ponto, pos: r.pos, gestos: joris.gestos.length })
      passantPos.push({ x: passant.position.x, z: passant.position.z })
      passantRumo.push(passant.rotation.y)
      passantBraco.push(passant.getObjectByName('arm')!.rotation.x)
      if (i % 50 === 0) pior = Math.max(pior, sincronizado(g, view))
    }
    // uma parada completa (início e fim observados) com mais de um gesto, seguida de caminhada até outro ponto
    let achou: { parada: number; gestos: Set<string>; depois: number } | null = null
    for (let i = 1; i < quadros.length && !achou; i++) {
      if (quadros[i].andando || !quadros[i - 1].andando) continue
      let j = i
      while (j < quadros.length && !quadros[j].andando) j++
      if (j >= quadros.length) break
      const gestos = new Set(joris.gestos.slice(quadros[i].gestos, quadros[j].gestos))
      let k = j
      while (k < quadros.length && quadros[k].andando) k++
      if (k < quadros.length && gestos.size >= 2 && d(quadros[k].pos, quadros[i].pos) > 5) achou = { parada: (j - i) * dt, gestos, depois: d(quadros[k].pos, quadros[i].pos) }
      i = j
    }
    expect(achou, 'Joris: parada com troca de gesto e caminhada até outro ponto').not.toBeNull()
    expect(achou!.parada).toBeGreaterThan(3)
    // o passante não tem .glb: anda (circuito curto Rathaus/praça/banco do t1: mais de 4 m percorridos e
    // mais de 2,5 m entre pontos), vira e mexe o braço em vez de ficar estátua
    const percorrido = passantPos.slice(1).reduce((s, p, i) => s + d(p, passantPos[i]), 0)
    const xs = passantPos.map(p => p.x)
    expect(percorrido).toBeGreaterThan(4)
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2.5)
    expect(Math.max(...passantRumo) - Math.min(...passantRumo)).toBeGreaterThan(1)
    expect(Math.max(...passantBraco) - Math.min(...passantBraco)).toBeGreaterThan(0.1)
    expect(pior).toBeLessThan(0.05)
    console.info(`[rotina-cena] parada do Joris ${achou!.parada.toFixed(1)} s com gestos ${[...achou!.gestos].join('/')}, depois andou ${achou!.depois.toFixed(1)} m; pior dessincronia ${pior.toFixed(4)} m`)
  })

  it('abordar um morador andando: congela na conversa, vira para o jogador e retoma sem salto', async () => {
    const { g, view } = montar(5)
    view.draw(g, 1 / 30)
    await chegarModelos(g, view)
    const dt = 1 / 30
    // espera o Joris estar no meio de um trecho, andando depressa
    let guarda = 0
    while (!(npcRotina(g, 'joris')!.andando && npcRotina(g, 'joris')!.velocidade > 0.8) && guarda++ < 20000) observar(g, view, dt)
    const r = npcRotina(g, 'joris')!
    expect(r.andando).toBe(true)
    // o jogador chega ao lado dele (1,5 m, perpendicular ao trecho) e o núcleo abre a conversa onde ele está
    const lado = { x: r.pos.x - r.dir.z * 1.5, z: r.pos.z + r.dir.x * 1.5 }
    g.state.player = lado
    // o jogador escolhe o Joris (toque nele / quadro de moradores) e o núcleo abre a conversa onde ele está
    setNpcFocus(g, 'joris', false)
    step(g, dt); view.draw(g, dt)
    expect(g.state.phase).toBe('dialogo')
    expect(g.state.talking).toBe('joris')
    const parado = npcPos(g, 'joris')
    const malha = () => loads.scene!.getObjectByName('ator:joris')!
    for (let i = 0; i < 90; i++) {
      step(g, dt); view.draw(g, dt)
      expect(d(npcPos(g, 'joris'), parado)).toBeLessThan(1e-9)
      expect(d({ x: malha().position.x, z: malha().position.z }, parado)).toBeLessThan(0.05)
    }
    const paraJogador = Math.atan2(g.state.player.x - parado.x, g.state.player.z - parado.z)
    expect(angulo(malha().rotation.y, paraJogador)).toBeLessThan(0.15)
    // fecha e retoma do mesmo ponto: o primeiro passo é do tamanho de um passo, não um salto
    encerrarConversa(g)
    g.state.player = { x: lado.x - r.dir.z * 4, z: lado.z + r.dir.x * 4 }
    let antes = parado, maior = 0
    for (let i = 0; i < 90; i++) {
      step(g, dt); view.draw(g, dt)
      const agora = npcPos(g, 'joris')
      maior = Math.max(maior, d(agora, antes))
      antes = agora
    }
    expect(maior).toBeLessThan(freiburg.npcs.find(n => n.id === 'joris')!.ronda!.velocidade * 1.6 * dt + 1e-6)
    expect(d(antes, parado)).toBeGreaterThan(0.5)
    sincronizado(g, view)

    // conversa livre (main.ts → conversaCom): o Nico para e se vira para o jogador; ao fechar, retoma
    while (!npcRotina(g, 'nico')!.andando) observar(g, view, dt)
    const nico = npcPos(g, 'nico')
    g.state.player = { x: nico.x + 1.2, z: nico.z + 1.2 }
    g.state.conversaCom = 'nico'
    const t0 = g.state.t
    for (let i = 0; i < 60; i++) { g.state.t += dt; (g.state.npcPausa ??= {}).nico = (g.state.npcPausa.nico ?? 0) + dt; view.draw(g, dt) }
    expect(g.state.t - t0).toBeGreaterThan(1.9)
    expect(d(npcPos(g, 'nico'), nico)).toBeLessThan(1e-9)
    sincronizado(g, view)
    g.state.conversaCom = null
    observar(g, view, dt)
    expect(d(npcPos(g, 'nico'), nico)).toBeLessThan(3.4 * 1.6 * dt)
  })

  it('orçamento mobile: depois da pose inicial, moradores distantes não rodam ator.update; nada vaza de streetRoot', async () => {
    const { g, view } = montar(5)
    view.draw(g, 1 / 30)
    const atores = await chegarModelos(g, view)
    const scene = loads.scene!
    const street = scene.getObjectByName('street-root')!
    const filhosAntes = scene.children.length
    // 1ª pose de todos assim que chegam (nenhum em T-pose ao longe)
    view.draw(g, 1 / 30)
    const moradores = freiburg.npcs.filter(n => n.modelo && atores.has(n.modelo))
    const doMorador = (id: string) => atores.get(freiburg.npcs.find(n => n.id === id)!.modelo!)!
    for (const n of moradores) expect(doMorador(n.id).update, n.id).toHaveBeenCalled()
    for (const a of atores.values()) (a.update as ReturnType<typeof vi.fn>).mockClear()
    // 10 s observando parado no start
    const longeSempre = new Set(moradores.map(n => n.id)), pertoSempre = new Set(moradores.map(n => n.id))
    let maxAnimando = 0, somaAnimando = 0
    const quadros = 300
    for (let i = 0; i < quadros; i++) {
      observar(g, view, 1 / 30)
      for (const m of view.moradores()) {
        const dj = d(m.pos, g.state.player)
        if (dj < alcance.animar + 1) longeSempre.delete(m.id)
        if (dj > alcance.animar - 1) pertoSempre.delete(m.id)
      }
      const a = view.animando()
      expect(a.total).toBe(a.moradores + a.figurantes)
      maxAnimando = Math.max(maxAnimando, a.moradores)
      somaAnimando += a.total
    }
    // hug e joris podem dividir o mesmo modelo com outros? cada modelo é de um morador só aqui
    const longe = [...longeSempre].filter(id => moradores.filter(n => n.modelo === freiburg.npcs.find(x => x.id === id)!.modelo).length === 1)
    expect(longe.length).toBeGreaterThanOrEqual(3)
    for (const id of longe) expect(doMorador(id).update, `${id} longe`).not.toHaveBeenCalled()
    for (const id of pertoSempre) expect(doMorador(id).update, `${id} perto`).toHaveBeenCalled()
    expect(maxAnimando).toBeLessThan(freiburg.npcs.length)
    // sem vazamento: a cena só ganha o avatar do herói; o resto (bicicletas inclusive) mora em streetRoot
    expect(scene.children.length).toBeLessThanOrEqual(filhosAntes + 1)
    const soltos = scene.children.filter(o => o.name.startsWith('morador:') || (o.name.startsWith('ator:') && o.name !== `ator:${elenco.heroi.modelo}`))
    expect(soltos.map(o => o.name)).toEqual([])
    for (const n of freiburg.npcs) {
      const o = street.getObjectByName(`morador:${n.id}`)
      if (o) expect(o.parent).toBe(street)
    }
    const chamadasLonge = longe.reduce((s, id) => s + (doMorador(id).update as ReturnType<typeof vi.fn>).mock.calls.length, 0)
    console.info(`[rotina-cena] orçamento: ${quadros} quadros, moradores animando no máximo ${maxAnimando}/${freiburg.npcs.length}, média total (moradores+figurantes) ${(somaAnimando / quadros).toFixed(1)}; ator.update nos ${longe.length} distantes = ${chamadasLonge} (antes do recorte seriam ${longe.length * quadros})`)
  })
})
