// Prova sem navegador da multidão na cena (#592): figurantes vizinhos com paletas/silhuetas/modelos
// distintos, fase de entrada pelo relógio do mundo, giro suave para o lugar e para o herói, paradas
// que alternam gestos, materiais clonados descartados na troca de hora e orçamento mobile preservado
// (carregamento escalonado, alcance.animar/mostrar, teto). O `ator` é dublê (vi.mock): a prova é
// numérica, sobre posições, rotações, materiais e chamadas de clipe — sem WebGL nem captura de tela.
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import * as THREE from 'three'

const fake = vi.hoisted(() => ({ atores: [] as { root: THREE.Group; chamadas: string[]; semente?: number }[] }))
vi.mock('./modelo.ts', async () => {
  const THREE = await import('three')
  return {
    ator: async (nome: string, altura: number, _mao?: unknown, _clipes?: unknown, _so?: unknown, semente?: number) => {
      const root = new THREE.Group()
      root.name = `fake:${nome}`
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.4, altura, 0.3), new THREE.MeshStandardMaterial({ color: '#ffffff' }))
      corpo.name = 'corpo'
      corpo.position.y = altura / 2
      root.add(corpo)
      const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#2a2030' }))
      sombra.name = 'sombra-contato'
      root.add(sombra)
      const chamadas: string[] = []
      const a = {
        root, chamadas, semente,
        gesto: (c: string) => { chamadas.push(c) },
        atual: () => 'Idle', tem: () => true, clipes: () => ['Idle'],
        duracao: () => 4, passo: () => 1.3, update: () => {},
      }
      fake.atores.push(a)
      return a
    },
  }
})

// O GLTFLoader do `ator` de verdade (importActual abaixo) lê do disco, sem navegador: mesmas
// texturas puladas dos scripts/elenco.mjs e scripts/postura.mjs (a prova é de osso/clipe, não de pixel).
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async () => {
  const real = await vi.importActual<typeof import('three/examples/jsm/loaders/GLTFLoader.js')>('three/examples/jsm/loaders/GLTFLoader.js')
  const THREE = await import('three')
  const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js')
  const { readFileSync } = await import('node:fs')
  const L = new real.GLTFLoader()
  L.setMeshoptDecoder(MeshoptDecoder)
  L.register(() => ({ name: 'semTextura', loadTexture: () => Promise.resolve(new THREE.Texture()) }))
  L.register(() => ({ name: 'EXT_texture_webp', loadTexture: () => Promise.resolve(new THREE.Texture()) }))
  class GLTFLoaderSemNavegador {
    setMeshoptDecoder() {}
    loadAsync(url: string) {
      const nome = url.replace(/^.*modelos\//, '').replace(/\.glb$/, '')
      const b = readFileSync(`public/modelos/${nome}.glb`)
      return new Promise((ok, e) => L.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, e))
    }
  }
  return { ...real, GLTFLoader: GLTFLoaderSemNavegador }
})

import { cenaMultidao, paletas, tingir, alcance } from './multidao.ts'
import { animador } from './animador.ts'
import { multidao, ondeEsta, PALETAS_N, type Heroi } from '../core/multidao.ts'
import { sementeDe } from '../core/comportamento.ts'
import { multidaoFreiburg } from '../content/multidao-freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import type { MapData } from '../core/map.ts'

const conteudo = { ...multidaoFreiburg, ciclistas: 0 }
const mapa = freiburgMapa as MapData
// segunda-feira 10:20, feira aberta (o teste não depende do relógio real: ms fixo)
const ms = new Date(2026, 11, 7, 10, 20).getTime()
const baseFase = (ms % 3_600_000) / 1000
const heroi: Heroi = { pos: { x: 0, z: 8 }, bicicleta: false, v: 0, rumo: 0, campainhaEm: -99 }
const dt = 1 / 30

const raizes = (scene: THREE.Object3D) => scene.children.filter(c => c.name.startsWith('fake:')) as THREE.Group[]
const materialDoCorpo = (r: THREE.Object3D) => (r.getObjectByName('corpo') as THREE.Mesh).material as THREE.MeshStandardMaterial

async function carregarCena(em: number) {
  const scene = new THREE.Group()
  const cm = cenaMultidao(scene, mapa, conteudo)
  cm.update(em, 0, dt, heroi)
  await vi.advanceTimersByTimeAsync(350 * (conteudo.teto + 4))
  cm.update(em, 0, dt, heroi)
  return { scene, cm }
}

beforeEach(() => { vi.useFakeTimers(); fake.atores.length = 0 })
afterEach(() => { vi.useRealTimers() })

describe('multidão na cena: variedade, fase e orçamento (#592)', () => {
  it('paletas curadas: 8 roupas e 8 calças distinguíveis, batendo com o núcleo', () => {
    expect(paletas.length).toBe(PALETAS_N)
    expect(new Set(paletas.map(p => p.roupa)).size).toBe(PALETAS_N)
    expect(new Set(paletas.map(p => p.calca)).size).toBe(PALETAS_N)
  })

  it('vizinhos têm modelos, paletas e silhuetas distintos; a sombra de contato não é tingida', async () => {
    const { scene } = await carregarCena(ms)
    const rs = raizes(scene)
    expect(rs.length).toBeGreaterThanOrEqual(10)
    const tinturas = rs.map(r => materialDoCorpo(r).userData.tintura as { roupa: string; calca: string; corte: number })
    expect(new Set(tinturas.map(t => t.roupa)).size).toBeGreaterThanOrEqual(5)
    for (let i = 1; i < rs.length; i++) {
      const mesmoModelo = rs[i].name === rs[i - 1].name
      const mesmaRoupa = tinturas[i].roupa === tinturas[i - 1].roupa
      expect(mesmoModelo && mesmaRoupa, `vizinhos ${i - 1} × ${i}`).toBe(false)
    }
    const escalas = rs.map(r => `${r.scale.x.toFixed(3)}|${r.scale.y.toFixed(3)}`)
    expect(new Set(escalas).size).toBeGreaterThanOrEqual(8)
    for (const r of rs) {
      expect(r.scale.y).toBeGreaterThanOrEqual(0.94); expect(r.scale.y).toBeLessThanOrEqual(1.06)
      expect(r.scale.x).toBeGreaterThanOrEqual(0.92); expect(r.scale.x).toBeLessThanOrEqual(1.08)
    }
    // material clonado (não o original compartilhado) e sombra intacta
    const sombra = rs[0].getObjectByName('sombra-contato') as THREE.Mesh
    expect((sombra.material as THREE.MeshBasicMaterial).isMeshBasicMaterial).toBe(true)
    expect((sombra.material as THREE.Material).userData.tintura).toBeUndefined()
  })

  it('a tintura preserva o rosto: o shader tinge só abaixo do pescoço e multiplica a textura', async () => {
    const { scene } = await carregarCena(ms)
    const m = materialDoCorpo(raizes(scene)[0])
    const sh = { uniforms: {} as Record<string, { value: unknown }>, vertexShader: 'void main() {\n#include <project_vertex>\n}', fragmentShader: 'void main() {\n#include <map_fragment>\n}' }
    m.onBeforeCompile(sh as never, null as never)
    expect(sh.vertexShader).toContain('vTintY = (modelMatrix * vec4(transformed, 1.0)).y;')
    expect(sh.fragmentShader).toContain('diffuseColor.rgb *= mix(vec3(1.0), mix(uTint, uTintPerna, perna), abaixo);')
    expect(sh.fragmentShader).toContain('smoothstep(uCorte - 0.06, uCorte + 0.06, vTintY)')
    const t = m.userData.tintura as { corte: number; cortePerna: number }
    expect(sh.uniforms.uCorte.value).toBe(t.corte)
    expect(sh.uniforms.uCortePerna.value).toBe(t.cortePerna)
    // corte abaixo do topo da cabeça (1,6–1,76 m × escala): o rosto fica de fora
    expect(t.corte).toBeLessThan(1.76 * 1.06 * 0.9)
    expect(t.cortePerna).toBeLessThan(t.corte)
    // tintura normalizada: não escurece a roupa (canal mais forte = 1)
    const tint = sh.uniforms.uTint.value as THREE.Vector3
    expect(Math.max(tint.x, tint.y, tint.z)).toBeCloseTo(1, 5)
  })

  it('materiais clonados são descartados na troca de hora (sem vazamento na GPU do celular)', async () => {
    const { scene, cm } = await carregarCena(ms)
    const rs = raizes(scene)
    const mats = rs.map(materialDoCorpo)
    for (const m of mats) m.dispose = vi.fn()
    cm.update(ms + 3_600_000, 0, dt, heroi)
    for (const m of mats) expect(m.dispose).toHaveBeenCalledTimes(1)
    for (const r of rs) expect(scene.children).not.toContain(r)
    await vi.advanceTimersByTimeAsync(350 * (conteudo.teto + 4))
    expect(raizes(scene).length).toBeGreaterThanOrEqual(8) // o elenco novo carregou
  })

  it('troca de hora no meio do carregamento: nenhum figurante órfão fica na cena (sem fantasma nem vazamento)', async () => {
    const scene = new THREE.Group()
    const cm = cenaMultidao(scene, mapa, conteudo)
    cm.update(ms, 0, dt, heroi)
    // carrega só os primeiros: a hora troca com a fila de carregamento ainda em curso
    await vi.advanceTimersByTimeAsync(350 * 4)
    const antigos = raizes(scene)
    const totalAntigo = multidao(conteudo, mapa, ms).length
    expect(antigos.length).toBeGreaterThan(0)
    expect(antigos.length).toBeLessThan(totalAntigo) // ainda faltava carregar quando a hora trocou
    const matsAntigos = antigos.map(materialDoCorpo)
    for (const m of matsAntigos) m.dispose = vi.fn()
    cm.update(ms + 3_600_000, 0, dt, heroi) // troca de hora durante o carregamento
    for (const m of matsAntigos) expect(m.dispose).toHaveBeenCalledTimes(1)
    for (const r of antigos) expect(scene.children).not.toContain(r)
    // deixa as duas filas terminarem: a antiga não pode deixar órfãos (fantasma) na cena
    await vi.advanceTimersByTimeAsync(350 * (conteudo.teto + 4) * 2)
    cm.update(ms + 3_600_000, 0, dt, heroi)
    const novos = multidao(conteudo, mapa, ms + 3_600_000)
    expect(raizes(scene).length).toBe(novos.length) // só o elenco novo; nenhum órfão da hora anterior
    for (const r of antigos) expect(scene.children).not.toContain(r)
  })

  it('entradas em instantes diferentes do relógio do mundo dão posições diferentes, sem acelerar a marcha', async () => {
    const a = await carregarCena(ms)
    const b = await carregarCena(ms + 1_500_000) // 10:45, mesma hora, outra fase de entrada
    const ra = raizes(a.scene), rb = raizes(b.scene)
    expect(ra.length).toBe(rb.length)
    let diferentes = 0
    const ultimoClipe = (i: number) => fake.atores[i]?.chamadas.at(-1)
    for (let i = 0; i < ra.length; i++) {
      // posição OU gesto diferente: ciclos que dividem o intervalo podem cair na mesma posição
      if (ra[i].position.distanceTo(rb[i].position) > 0.5 || ultimoClipe(i) !== ultimoClipe(i + ra.length)) diferentes++
    }
    expect(diferentes).toBeGreaterThanOrEqual(Math.ceil(ra.length * 0.7))
    // reentrar no mesmo instante do relógio do mundo reproduz as mesmas posições (determinismo)
    const c = await carregarCena(ms)
    const rc = raizes(c.scene)
    for (let i = 0; i < ra.length; i++) expect(rc[i].position.distanceTo(ra[i].position)).toBeLessThan(1e-6)
    // meio segundo de cena: ninguém se teletransporta (a fase é constante, não velocidade extra)
    const fs = multidao(conteudo, mapa, ms)
    const antes = ra.map(r => r.position.clone())
    a.cm.update(ms, 0.5, 0.5, heroi)
    for (let i = 0; i < ra.length; i++) {
      expect(ra[i].position.distanceTo(antes[i]), fs[i].id).toBeLessThanOrEqual(fs[i].velocidade * 0.5 + 0.05)
    }
  })

  it('parado olha para a barraca/marco e vira suave para o herói (sem estalo de 180°)', async () => {
    const fs = multidao(conteudo, mapa, ms)
    let alvo = -1, t0 = 0
    for (let i = 0; i < fs.length && alvo < 0; i++) {
      const f = fs[i]
      for (let t = 0; t < 300; t += 0.5) {
        const e = ondeEsta(f, baseFase + t)
        const ainda = ondeEsta(f, baseFase + t + 8)
        if (e.v === 0 && e.olharPara && ainda.v === 0 && ainda.pos.x === e.pos.x && ainda.pos.z === e.pos.z) { alvo = i; t0 = t; break }
      }
    }
    expect(alvo).toBeGreaterThanOrEqual(0)
    const { scene, cm } = await carregarCena(ms)
    const root = raizes(scene)[alvo]
    const e = ondeEsta(fs[alvo], baseFase + t0)
    const heroLonge: Heroi = { ...heroi, pos: { x: e.pos.x + 30, z: e.pos.z } }
    for (let k = 0; k < 90; k++) cm.update(ms, t0 + k * dt, dt, heroLonge)
    const rumoLugar = Math.atan2(e.olharPara!.x - e.pos.x, e.olharPara!.z - e.pos.z)
    const erro = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
    expect(erro(root.rotation.y, rumoLugar), 'olhar para o lugar').toBeLessThan(0.1)
    // o herói chega perto: um quadro não pode dar o estalo de 180° do código antigo
    const antes = root.rotation.y
    const heroPerto: Heroi = { ...heroi, pos: { x: e.pos.x + 1.5, z: e.pos.z } }
    cm.update(ms, t0 + 3, dt, heroPerto)
    expect(erro(root.rotation.y, antes), 'giro por quadro').toBeLessThan(0.5)
    for (let k = 0; k < 90; k++) cm.update(ms, t0 + 3 + k * dt, dt, heroPerto)
    const rumoHeroi = Math.atan2(heroPerto.pos.x - e.pos.x, heroPerto.pos.z - e.pos.z)
    expect(erro(root.rotation.y, rumoHeroi), 'olhar para o herói').toBeLessThan(0.15)
  })

  it('a parada alterna gestos (comportamento ligado) em vez de repetir um só por 20 s', async () => {
    const fs = multidao(conteudo, mapa, ms)
    let alvo = -1, t0 = 0
    for (let i = 0; i < fs.length && alvo < 0; i++) {
      const f = fs[i]
      if (f.papel !== 'pombos' && f.papel !== 'brincando') continue
      for (let t = 0; t < 300; t += 0.5) {
        const e = ondeEsta(f, baseFase + t)
        const ainda = ondeEsta(f, baseFase + t + 12)
        if (e.v === 0 && ainda.v === 0 && ainda.pos.x === e.pos.x && ainda.pos.z === e.pos.z) { alvo = i; t0 = t; break }
      }
    }
    expect(alvo).toBeGreaterThanOrEqual(0)
    const { cm } = await carregarCena(ms)
    const a = fake.atores[alvo]
    a.chamadas.length = 0
    const e = ondeEsta(fs[alvo], baseFase + t0)
    const heroLonge: Heroi = { ...heroi, pos: { x: e.pos.x + 30, z: e.pos.z } }
    for (let k = 0; k < 300; k++) cm.update(ms, t0 + k * dt, dt, heroLonge) // 10 s parado
    const clipes = new Set(a.chamadas)
    expect(clipes.size, `clipes: ${[...clipes]}`).toBeGreaterThanOrEqual(2)
    expect([...clipes].some(c => /walk|run|strut|skip/i.test(c)), 'parado não anda').toBe(false)
  })

  it('orçamento mobile: carrega um por vez, só anima perto, respeita o teto e some longe', async () => {
    const scene = new THREE.Group()
    const cm = cenaMultidao(scene, mapa, conteudo)
    cm.update(ms, 0, dt, heroi)
    expect(fake.atores.length).toBe(0) // nada carregado no mesmo quadro
    await vi.advanceTimersByTimeAsync(360)
    expect(fake.atores.length).toBe(1) // escalonado (folga de 350 ms)
    await vi.advanceTimersByTimeAsync(350 * (conteudo.teto + 4))
    cm.update(ms, 1, dt, { ...heroi, pos: { x: 500, z: 500 } })
    expect(cm.animados).toBe(0)
    for (const r of raizes(scene)) expect(r.visible).toBe(false)
    cm.update(ms, 2, dt, heroi)
    expect(cm.animados).toBeGreaterThan(0)
    expect(cm.animados).toBeLessThanOrEqual(conteudo.teto)
    // anima exatamente quem está dentro de alcance.animar (38 m), nem um a mais
    const fs = multidao(conteudo, mapa, ms)
    const esperados = fs.filter(f => {
      const e = ondeEsta(f, baseFase + 2)
      return Math.hypot(e.pos.x - heroi.pos.x, e.pos.z - heroi.pos.z) < alcance.animar
    }).length
    expect(cm.animados).toBe(esperados)
  })
})

describe('modelo e animador: ninguém começa em uníssono (#592)', () => {
  it('cada figurante recebe semente própria e determinística no ator', async () => {
    await carregarCena(ms)
    const fs = multidao(conteudo, mapa, ms)
    expect(fake.atores.length).toBe(fs.length)
    const sementes = fake.atores.map(a => a.semente)
    expect(sementes).toEqual(fs.map(f => sementeDe(f.id)))
    expect(new Set(sementes).size).toBe(sementes.length)
  })

  it('ator com sementes diferentes: Idle e andar começam em fases diferentes; mesma semente reproduz a pose', async () => {
    vi.useRealTimers()
    const { ator } = await vi.importActual<typeof import('./modelo.ts')>('./modelo.ts')
    const pacotes = ['anim/heroi', 'anim/homem']
    const so = ['Idle', 'Casual_Walk']
    const a = await ator('base_m', 1.76, undefined, pacotes, so, 101)
    const b = await ator('base_m', 1.76, undefined, pacotes, so, 202)
    const c = await ator('base_m', 1.76, undefined, pacotes, so, 101)
    expect(a && b && c).toBeTruthy()
    const mao = (x: NonNullable<typeof a>) => {
      const p = new THREE.Vector3()
      x.root.updateMatrixWorld(true)
      x.root.traverse(o => { if (o.name.replace(/[:_]/g, '').toLowerCase().endsWith('lefthand')) o.getWorldPosition(p) })
      return p.clone()
    }
    // Idle inicial: o clipe não começa em time = 0 para todo mundo
    for (const x of [a!, b!, c!]) x.update(1 / 30)
    expect(mao(a!).distanceTo(mao(b!)), 'Idle: sementes diferentes').toBeGreaterThan(0.005)
    expect(mao(a!).distanceTo(mao(c!)), 'Idle: mesma semente').toBeLessThan(1e-6)
    // andar: a fase do clipe de locomoção também é defasada (antes começava sempre em 0)
    a!.gesto('Casual_Walk', 1); b!.gesto('Casual_Walk', 1); c!.gesto('Casual_Walk', 1)
    for (const x of [a!, b!, c!]) x.update(1 / 30)
    expect(mao(a!).distanceTo(mao(b!)), 'andar: sementes diferentes').toBeGreaterThan(0.005)
    expect(mao(a!).distanceTo(mao(c!)), 'andar: mesma semente').toBeLessThan(1e-6)
  }, 60_000)

  it('animador: sementes diferentes escolhem variantes em ordens diferentes', () => {
    const gestos = { ocioso: ['Idle_02', 'Idle_3', 'Idle_7'], falar: ['Talk_with_Hands_Open', 'Stand_and_Chat'], andar: ['walking_2', 'Casual_Walk'] }
    const seqA: string[] = [], seqB: string[] = []
    const duble = (seq: string[]) => ({ tem: () => true, passo: () => 1.3, gesto: (c: string) => { seq.push(c) } })
    const ma = animador(duble(seqA) as never, gestos, 1)
    const mb = animador(duble(seqB) as never, gestos, 2)
    for (let i = 0; i < 6; i++) { ma('ocioso', 0); mb('ocioso', 0); ma('falar', 0); mb('falar', 0) }
    expect(seqA).not.toEqual(seqB)
    // o primeiro clipe de andar também difere com a semente
    const seqC: string[] = [], seqD: string[] = []
    const mc = animador(duble(seqC) as never, gestos, 1)
    const md = animador(duble(seqD) as never, gestos, 2)
    mc('andar', 1.2); md('andar', 1.2)
    expect(seqC[0]).not.toBe(seqD[0])
  })
})
