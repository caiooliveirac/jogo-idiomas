// Auditoria visual, geométrica, de integração de GLBs e orçamento mobile de Dublin sem navegador (#674 / #802 · t2):
// kit procedural irlandês/georgiano (fallback explícito dos 8 marcos + casario + Connolly Station),
// contagem real de triângulos (<= 10.000/marco), LOD, textura de chão <= 1024 px com sha256,
// manifesto mobile `public/perfis-assets.json` (<= 1024 px), rastreabilidade SHA256 em CREDITOS.md,
// montagem simulada (loader mockado) via `createView`/`montarEstacoes` ocultando cascas procedurais preservando apoio/lanternas
// e `dispose()` limpo.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { dublin } from '../content/dublin.ts'
import { elencoDublin } from '../content/dublin-elenco.ts'
import { dublinInteriors } from '../content/dublin-interiores.ts'
import { dublinMapa, ESTACAO_VISUAL_DUBLIN, MARCOS_DUBLIN, PAVILHAO_DUBLIN } from '../content/dublin-mapa.ts'
import { ESTACOES_VISUAIS } from '../content/estacoes.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { FIGURANTES_DUBLIN } from '../content/multidao-dublin.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { casasComuns } from '../core/casario.ts'
import { buildingSolids } from '../core/entrada.ts'
import { escala, wallHeight } from '../core/escala.ts'
import { PAVILHOES } from '../core/estacoes.ts'
import { newGame } from '../core/game.ts'
import type { Box, MapData } from '../core/map.ts'
import { AMBIENTE_PADRAO } from './ambiente.ts'
import { montarEstacao } from './estacao.ts'
import { anguloDeAzimute, montarHorizonte, perfilCrista } from './horizonte.ts'
import { buildInteriorScene, extractMapInteriors } from './interior.ts'
import {
  casaGeorgiana,
  contarTriangulos,
  corPortaGeorgiana,
  galeriaDublin,
  ponteDublin,
  PORTAS_GEORGIANAS,
  porticoDublin,
  pubDublin,
  torreDublin,
} from './irlanda.ts'
import { createView } from './scene.ts'
// @ts-expect-error script .mjs sem declaração .d.ts
import { inspecionarGeometriaGlbArquivo } from '../../scripts/assets-mobile.mjs'

const MAX_TRIS_MARCO = 10_000
const IDS_EXISTENTES = ['freiburg', 'strasbourg', 'kyoto', 'cairo', 'xian'] as const

const regs = vi.hoisted(() => ({
  lampioes: 0,
  disposeAmbiente: 0,
  scene: null as THREE.Scene | null,
  marcosPedidos: [] as { nome: string; x: number; z: number; w: number; d: number; giro?: number }[],
  casasPedidas: [] as { modelo: string; x: number; z: number; frente: string }[],
  falharMarcos: new Set<string>(),
}))

vi.mock('three', async importOriginal => {
  const three = await importOriginal<typeof THREE>()
  return {
    ...three,
    TextureLoader: class { load() { return new three.Texture() } },
    WebGLRenderer: class {
      shadowMap = {}
      info = { memory: { geometries: 0, textures: 0 }, programs: [] as unknown[], render: {}, autoReset: true, reset() {} }
      capabilities = { getMaxAnisotropy: () => 4 }
      setPixelRatio() {}
      setSize() {}
      getPixelRatio() { return 1 }
      render(scene: THREE.Scene) { scene.updateMatrixWorld(true); regs.scene = scene }
      dispose() {}
    },
  }
})
vi.mock('./ambiente.ts', async importOriginal => {
  const real = await importOriginal<typeof import('./ambiente.ts')>()
  const three = await vi.importActual<typeof THREE>('three')
  return {
    ...real,
    montarAmbiente: (renderer: { render: (s: THREE.Scene, c: THREE.Camera) => void }, scene: THREE.Scene, _rua: THREE.Object3D, camera: THREE.Camera) => ({
      seguirSol() {},
      resize() {},
      tempo() {},
      animar() {},
      registrarLampiao() { regs.lampioes++ },
      aoMudarLuz() {},
      render() { renderer.render(scene, camera) },
      dispose() { regs.disposeAmbiente++ },
    }),
    texturaChao: () => new three.Texture(),
    materialAgua: () => new three.MeshPhysicalMaterial({ normalMap: new three.Texture(), clearcoatNormalMap: new three.Texture() }),
    correnteza() {},
  }
})
vi.mock('./modelo.ts', async () => {
  const three = await vi.importActual<typeof THREE>('three')
  return {
    ator: async () => null,
    objeto: async () => null,
    marco: async (nome: string, x: number, z: number, w: number, d: number, giro?: number) => {
      regs.marcosPedidos.push({ nome, x, z, w, d, giro })
      if (regs.falharMarcos.has(nome)) return null
      const g = new three.Group()
      const m = new three.Mesh(new three.BoxGeometry(1, 1, 1), new three.MeshStandardMaterial())
      m.name = `malha-glb:${nome}`
      g.add(m)
      g.position.set(x, 0, z)
      return g
    },
    casaNaVaga: async (v: { modelo: string; x: number; z: number; frente: string }) => {
      regs.casasPedidas.push({ modelo: v.modelo, x: v.x, z: v.z, frente: v.frente })
      if (regs.falharMarcos.has(v.modelo)) return null
      const g = new three.Group()
      const m = new three.Mesh(new three.BoxGeometry(1, 1, 1), new three.MeshStandardMaterial())
      m.name = `malha-casario:${v.modelo}`
      g.add(m)
      g.position.set(v.x, 0, v.z)
      return g
    },
    ajustarMateriais() {},
    usarPreparoGpu() {},
    usarRecorte() {},
  }
})

afterEach(() => {
  vi.unstubAllGlobals()
  regs.lampioes = 0
  regs.disposeAmbiente = 0
  regs.scene = null
  regs.marcosPedidos = []
  regs.casasPedidas = []
  regs.falharMarcos.clear()
})

function caixaDe(o: THREE.Object3D) {
  o.updateMatrixWorld(true)
  return new THREE.Box3().setFromObject(o)
}

function nomesDe(o: THREE.Object3D): Set<string> {
  const s = new Set<string>()
  o.traverse(c => { if (c.name) s.add(c.name) })
  return s
}

function contarNome(o: THREE.Object3D, nome: string): number {
  let n = 0
  o.traverse(c => { if (c.name === nome) n++ })
  return n
}

function temLod(o: THREE.Object3D): boolean {
  let achou = false
  o.traverse(c => { if (c instanceof THREE.LOD) achou = true })
  return achou
}

function dimensoesJpeg(b: Uint8Array) {
  let i = 2
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) { i++; continue }
    const m = b[i + 1]
    if (m === 0xff) { i++; continue }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return { altura: (b[i + 5] << 8) | b[i + 6], largura: (b[i + 7] << 8) | b[i + 8] }
    }
    if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue }
    i += 2 + ((b[i + 2] << 8) | b[i + 3])
  }
  throw new Error('marcador SOF não encontrado')
}

function adicionarParedesBase(b: Box, g: THREE.Group) {
  const mat = new THREE.MeshStandardMaterial({ color: b.color })
  for (const s of buildingSolids(b)) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.top - s.bottom, s.d), mat)
    m.position.set(s.x, (s.bottom + s.top) / 2, s.z)
    g.add(m)
  }
}

describe('kit modular procedural irlandês/georgiano (src/render/irlanda.ts)', () => {
  it('casaGeorgiana: portas coloridas determinísticas, fanlight branco, grade dentro da pegada e LOD', () => {
    const merrion = dublinMapa.boxes.filter(b => b.kind === 'georgiana' && b.z === 54)
    expect(merrion).toHaveLength(4)
    const cores = new Set(merrion.map(b => corPortaGeorgiana(b.x, b.z)))
    expect(cores.size).toBeGreaterThanOrEqual(3)
    for (const c of cores) expect(PORTAS_GEORGIANAS).toContain(c)

    const b = merrion[1] // Merrion Bookshop & Tea Room (entry: 'north')
    const g = new THREE.Group()
    adicionarParedesBase(b, g)
    casaGeorgiana(b, g)
    expect(nomesDe(g).has('fanlight-georgiano')).toBe(true)
    expect(nomesDe(g).has('grade-ferro-georgiana')).toBe(true)
    expect(temLod(g)).toBe(true)

    // Grade frontal de ferro fundido NÃO invade a calçada (fica dentro da pegada da caixa)
    const grade = g.getObjectByName('grade-ferro-georgiana')!
    const bg = caixaDe(grade)
    expect(bg.min.x).toBeGreaterThanOrEqual(b.x - b.w / 2 - 0.01)
    expect(bg.max.x).toBeLessThanOrEqual(b.x + b.w / 2 + 0.01)
    expect(bg.min.z).toBeGreaterThanOrEqual(b.z - b.d / 2 - 0.01)
    expect(bg.max.z).toBeLessThanOrEqual(b.z + b.d / 2 + 0.01)
    expect(caixaDe(g).min.y).toBeGreaterThanOrEqual(-1e-4)
    expect(contarTriangulos(g)).toBeLessThanOrEqual(MAX_TRIS_MARCO)
  })

  it('pubDublin: letreiro, vidro aquecido, 2 lanternas entrance-lantern, LOD e <= 10.000 triângulos', () => {
    const pub = dublinMapa.boxes.find(b => b.kind === 'pub-dublin')!
    const g = new THREE.Group()
    adicionarParedesBase(pub, g)
    pubDublin(pub, g)
    expect(nomesDe(g).has('placa-pub')).toBe(true)
    expect(nomesDe(g).has('vidro-pub')).toBe(true)
    expect(contarNome(g, 'entrance-lantern')).toBe(2)
    expect(temLod(g)).toBe(true)
    expect(caixaDe(g).min.y).toBeGreaterThanOrEqual(-1e-4)
    expect(contarTriangulos(g)).toBeLessThanOrEqual(MAX_TRIS_MARCO)
  })

  it('ponteDublin (Ha\'penny Bridge e Samuel Beckett Bridge): silhuetas próprias, apoio preservado com GLB e <= 10.000 tris', () => {
    const hapenny = dublinMapa.boxes.find(b => b.name === "Ha'penny Bridge")!
    const g = new THREE.Group()
    ponteDublin(hapenny, g)
    expect(contarNome(g, 'entrance-lantern')).toBe(3)
    expect(contarNome(g, 'arco-lampiao-ponte')).toBe(3)
    expect(g.getObjectByName('agua-sob-ponte')?.userData?.preservarComModelo).toBe(true)
    expect(temLod(g)).toBe(true)
    const bb = caixaDe(g)
    expect(bb.min.y).toBeGreaterThanOrEqual(-1e-4)
    expect(bb.max.y).toBeGreaterThan(3.5)
    // Os 3 arcos de lampiões ficam bem acima do herói (y >= 3.2 m)
    g.traverse(o => {
      if (o.name === 'arco-lampiao-ponte') expect(caixaDe(o).min.y).toBeGreaterThanOrEqual(3.1)
    })
    expect(contarTriangulos(g)).toBeLessThanOrEqual(MAX_TRIS_MARCO)

    const beckett = dublinMapa.boxes.find(b => b.name === 'Samuel Beckett Bridge')!
    const gb = new THREE.Group()
    ponteDublin(beckett, gb)
    expect(nomesDe(gb).has('harpa-samuel-beckett')).toBe(true)
    expect(nomesDe(gb).has('estais-samuel-beckett')).toBe(true)
    expect(gb.getObjectByName('agua-sob-ponte')?.userData?.preservarComModelo).toBe(true)
    expect(contarNome(gb, 'entrance-lantern')).toBe(2)
    expect(temLod(gb)).toBe(true)
    const bbBeckett = caixaDe(gb)
    expect(bbBeckett.min.y).toBeGreaterThanOrEqual(-1e-4)
    expect(bbBeckett.max.y).toBeGreaterThan(10)
    expect(contarTriangulos(gb)).toBeLessThanOrEqual(MAX_TRIS_MARCO)
  })

  it('porticoDublin, torreDublin (Record Tower + Christ Church + Guinness Storehouse) e galeriaDublin respeitam escala, LOD e <= 10.000 triângulos', () => {
    const medidos: Record<string, number> = {}
    const builders: Record<string, (b: Box, g: THREE.Group) => void> = {
      georgiana: casaGeorgiana,
      'pub-dublin': pubDublin,
      'ponte-dublin': ponteDublin,
      'portico-dublin': porticoDublin,
      'torre-dublin': torreDublin,
      'galeria-dublin': galeriaDublin,
    }
    for (const b of dublinMapa.boxes) {
      if (!b.kind || !builders[b.kind]) continue
      const g = new THREE.Group()
      if (b.kind !== 'ponte-dublin') adicionarParedesBase(b, g)
      builders[b.kind](b, g)
      const tris = contarTriangulos(g)
      const chave = b.name ?? `${b.kind}@(${b.x},${b.z})`
      medidos[chave] = tris
      expect(tris, `${chave} excede 10.000 triângulos`).toBeGreaterThan(0)
      expect(tris, `${chave} excede 10.000 triângulos`).toBeLessThanOrEqual(MAX_TRIS_MARCO)
      expect(caixaDe(g).min.y, `${chave} abaixo de y=0`).toBeGreaterThanOrEqual(-1e-4)
      expect(temLod(g), `${chave} sem LOD`).toBe(true)
    }

    // Verificações específicas de silhueta dos marcos monumentais
    const trinity = dublinMapa.boxes.find(b => b.kind === 'portico-dublin')!
    const gTrinity = new THREE.Group(); adicionarParedesBase(trinity, gTrinity); porticoDublin(trinity, gTrinity)
    expect(nomesDe(gTrinity).has('frontao-trinity')).toBe(true)
    expect(nomesDe(gTrinity).has('campanile-trinity')).toBe(true)
    expect(caixaDe(gTrinity).max.y).toBeGreaterThan(wallHeight(trinity) + 5)

    const castelo = dublinMapa.boxes.find(b => b.name?.includes('Record Tower'))!
    const gCastelo = new THREE.Group(); adicionarParedesBase(castelo, gCastelo); torreDublin(castelo, gCastelo)
    expect(nomesDe(gCastelo).has('torre-cilindrica-dublin')).toBe(true)
    expect(nomesDe(gCastelo).has('ameias-torre')).toBe(true)

    const catedral = dublinMapa.boxes.find(b => b.name?.includes('Christ Church'))!
    const gCatedral = new THREE.Group(); adicionarParedesBase(catedral, gCatedral); torreDublin(catedral, gCatedral)
    expect(nomesDe(gCatedral).has('telhado-catedral')).toBe(true)
    expect(nomesDe(gCatedral).has('rosacea-catedral')).toBe(true)
    expect(contarNome(gCatedral, 'pinaculo-catedral')).toBe(4)

    const guinness = dublinMapa.boxes.find(b => b.name === 'Guinness Storehouse')!
    const gGuinness = new THREE.Group(); adicionarParedesBase(guinness, gGuinness); torreDublin(guinness, gGuinness)
    expect(nomesDe(gGuinness).has('guinness-storehouse')).toBe(true)
    expect(nomesDe(gGuinness).has('gravity-bar-guinness')).toBe(true)
    expect(nomesDe(gGuinness).has('placa-guinness')).toBe(true)
    expect(contarNome(gGuinness, 'entrance-lantern')).toBe(2)
    expect(caixaDe(gGuinness).max.y).toBeGreaterThan(wallHeight(guinness) + 2)

    const arcade = dublinMapa.boxes.find(b => b.kind === 'galeria-dublin')!
    const gArcade = new THREE.Group(); adicionarParedesBase(arcade, gArcade); galeriaDublin(arcade, gArcade)
    expect(nomesDe(gArcade).has('arco-envidracado-galeria')).toBe(true)
    expect(nomesDe(gArcade).has('abobada-vidro-galeria')).toBe(true)
    expect(caixaDe(gArcade.getObjectByName('abobada-vidro-galeria')!).max.y).toBeGreaterThan(wallHeight(arcade) + 1)
    expect(contarNome(gArcade, 'entrance-lantern')).toBe(2)

    expect(Object.keys(medidos).length).toBeGreaterThanOrEqual(22)
  })
})

describe('Estação Connolly (src/render/estacao.ts + ESTACAO_VISUAL_DUBLIN)', () => {
  const existentes = IDS_EXISTENTES.map(id => ({
    id,
    vis: ESTACOES_VISUAIS[id],
    grupo: montarEstacao(PAVILHOES[id], ESTACOES_VISUAIS[id]),
  }))
  const gDublin = montarEstacao(PAVILHAO_DUBLIN, ESTACAO_VISUAL_DUBLIN)

  it('distinta das 5 estações existentes em cobertura, entrada, paleta, kit, contorno e contagem de malhas', () => {
    const todasVis = [...existentes.map(e => e.vis), ESTACAO_VISUAL_DUBLIN]
    expect(new Set(todasVis.map(e => e.cobertura)).size).toBe(6)
    expect(new Set(todasVis.map(e => e.entrada)).size).toBe(6)
    expect(new Set(todasVis.map(e => e.paleta.parede)).size).toBe(6)
    expect(new Set(todasVis.map(e => e.paleta.placaFundo + e.paleta.placaTexto)).size).toBe(6)
    expect(new Set(todasVis.map(e => e.kit.slice().sort().join())).size).toBe(6)

    const todosGrupos = [...existentes.map(e => e.grupo), gDublin]
    const contornos = todosGrupos.map(g => caixaDe(g).getSize(new THREE.Vector3()).toArray().map(n => n.toFixed(1)).join('x'))
    expect(new Set(contornos).size).toBe(6)

    const malhas = todosGrupos.map(g => {
      let n = 0
      g.traverse(c => { if ((c as THREE.Mesh).isMesh) n++ })
      return n
    })
    expect(new Set(malhas).size).toBe(6)
  })

  it('peças-assinatura de Connolly Station, chão em y = 0, pegada física, letreiro e <= 10.000 triângulos', () => {
    const nomes = nomesDe(gDublin)
    for (const p of ['estacao-torre-italianate', 'estacao-arcos-italianate', 'estacao-frontao-vitoriano', 'estacao-alpendre-ferro', 'estacao-bilheteria', 'estacao-bicicletario']) {
      expect(nomes.has(p), p).toBe(true)
    }
    const placa = gDublin.getObjectByName('placa-estacao')!
    expect(placa.userData).toMatchObject({ texto: 'Connolly Station', subtitulo: 'Iarnród Éireann', fonte: 'serifa', direcao: 'ltr' })
    expect(contarNome(gDublin, 'entrance-lantern')).toBeGreaterThanOrEqual(2)

    const bb = caixaDe(gDublin)
    expect(bb.min.y).toBeGreaterThanOrEqual(-1e-6)
    expect(bb.min.y).toBeLessThan(0.01)
    expect((bb.max.y - bb.min.y) / escala.adulto.altura).toBeGreaterThan(2.5)
    expect((bb.max.y - bb.min.y) / escala.adulto.altura).toBeLessThan(5.5)

    // Kit dentro da pegada; casca não ultrapassa a pegada abaixo de 2,2 m
    const pav = PAVILHAO_DUBLIN
    const folga = 0.05
    const kitBb = caixaDe(gDublin.getObjectByName('estacao-kit')!)
    expect(kitBb.min.x).toBeGreaterThanOrEqual(pav.centro.x - pav.w / 2 - folga)
    expect(kitBb.max.x).toBeLessThanOrEqual(pav.centro.x + pav.w / 2 + folga)
    expect(kitBb.min.z).toBeGreaterThanOrEqual(pav.centro.z - pav.d / 2 - folga)
    expect(kitBb.max.z).toBeLessThanOrEqual(pav.centro.z + pav.d / 2 + folga)

    const fora: string[] = []
    gDublin.traverse(c => {
      if (!(c as THREE.Mesh).isMesh) return
      const b = caixaDe(c)
      const saiu = b.min.x < pav.centro.x - pav.w / 2 - folga || b.max.x > pav.centro.x + pav.w / 2 + folga
        || b.min.z < pav.centro.z - pav.d / 2 - folga || b.max.z > pav.centro.z + pav.d / 2 + folga
      if (saiu && b.min.y < 2.2) fora.push(c.name || '?')
    })
    expect(fora).toEqual([])

    // Fachada (letreiro) voltada para o ponto da estação
    const st = dublinMapa.stations![0].at
    const posPlaca = placa.getWorldPosition(new THREE.Vector3())
    expect(Math.hypot(st.x - posPlaca.x, st.z - posPlaca.z)).toBeLessThan(Math.hypot(st.x - pav.centro.x, st.z - pav.centro.z))

    // Proporções contidas na pegada + alpendre (sem telhado de torre estourando a largura)
    const sz = bb.getSize(new THREE.Vector3())
    expect(sz.x).toBeLessThanOrEqual(pav.w + 0.4)
    expect(sz.z).toBeLessThanOrEqual(pav.d + pav.marquise + 0.2)

    // Orçamento de triângulos
    expect(contarTriangulos(gDublin)).toBeLessThanOrEqual(MAX_TRIS_MARCO)
  })
})

describe('ambiente, textura de chão, horizonte, createView/dispose e zero 404 de Dublin', () => {
  it('chao_dublin.jpg existe, é JPEG válido <= 1024 px, < 400 KB, CC0 e com sha256 em CREDITOS.md', () => {
    const nome = dublinMapa.ambiente!.chao!
    expect(nome).toBe('chao_dublin.jpg')
    const arq = new URL(`../../public/texturas/${nome}`, import.meta.url)
    expect(existsSync(arq)).toBe(true)
    const size = statSync(arq).size
    expect(size).toBeGreaterThan(10_000)
    expect(size).toBeLessThan(400 * 1024)
    const bytes = readFileSync(arq)
    expect([...bytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff])
    expect([...bytes.subarray(-2)]).toEqual([0xff, 0xd9])
    const dim = dimensoesJpeg(bytes)
    expect(dim.largura).toBeGreaterThan(0)
    expect(dim.altura).toBeGreaterThan(0)
    expect(dim.largura).toBeLessThanOrEqual(1024)
    expect(dim.altura).toBeLessThanOrEqual(1024)

    const sha = createHash('sha256').update(bytes).digest('hex')
    const creditos = readFileSync(new URL('../../public/texturas/CREDITOS.md', import.meta.url), 'utf8')
    const linha = creditos.split('\n').find(l => l.startsWith(`| ${nome} |`))
    expect(linha).toBeTruthy()
    expect(linha).toContain(sha)
    expect(linha).toContain('CC0 1.0')
    expect(linha).toMatch(/polyhaven\.com|ambientcg\.com/)

    // Não é cópia de nenhum outro chão
    for (const outro of ['chao_freiburg.jpg', 'chao_strasbourg.jpg', 'chao_kyoto.jpg', 'chao_xian.jpg', 'chao_cairo.jpg', 'chao_paralelepipedo.jpg']) {
      const outroSha = createHash('sha256').update(readFileSync(new URL(`../../public/texturas/${outro}`, import.meta.url))).digest('hex')
      expect(sha, outro).not.toBe(outroSha)
    }
  })

  it('ambiente de Dublin (céu, luz e chão) é distinto de todas as 5 cidades existentes e do padrão', () => {
    const dub = dublinMapa.ambiente!
    const outros = [freiburgMapa.ambiente!, strasbourgMapa.ambiente!, kyotoMapa.ambiente!, xianMapa.ambiente!, cairoMapa.ambiente!]
    for (const o of outros) {
      expect(dub.ceu).not.toEqual(o.ceu)
      expect(dub.luz).not.toEqual(o.luz)
      expect(dub.chao).not.toBe(o.chao)
      for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG', 'fundoDia', 'fundoNoite', 'intensidadeAmbiente'] as const) {
        expect(dub.ceu![k], k).not.toBe(o.ceu![k])
      }
      for (const k of ['corSol', 'intensidadeSol', 'ceuHemi', 'chaoHemi', 'intensidadeHemi', 'corNevoa', 'densidadeNevoa', 'exposicao', 'peso', 'corAO', 'intensidadeAO'] as const) {
        expect(dub.luz![k], k).not.toBe(o.luz![k])
      }
    }
    expect(dub.ceu!.fundoNoite).not.toBe(AMBIENTE_PADRAO.ceu.fundoNoite)
    expect(dub.luz!.corAO).not.toBe(AMBIENTE_PADRAO.ao.cor)
    expect(dub.luz!.intensidadeAO).not.toBe(AMBIENTE_PADRAO.ao.intensidade)
  })

  it('horizonte próprio: Dublin Mountains ao sul e Howth Head a nordeste acima de Dublin Bay a leste', () => {
    const h = dublinMapa.horizonte!
    const sul = perfilCrista(anguloDeAzimute(265), 0, h)
    const howth = perfilCrista(anguloDeAzimute(45), 0, h)
    const baia = perfilCrista(anguloDeAzimute(0), 0, h)
    expect(sul).toBeGreaterThan(baia + 20)
    expect(howth).toBeGreaterThan(baia + 4)

    const rua = new THREE.Group()
    const hz = montarHorizonte(dublinMapa, rua)
    expect(rua.getObjectByName('morros-ao-longe')).toBeTruthy()
    hz.dispose()
  })

  it('rastreabilidade, zero 404, SHA256 em CREDITOS.md e manifesto mobile (<= 1024 px) para todos os ativos de Dublin', () => {
    const creditos = readFileSync('public/modelos/CREDITOS.md', 'utf8')
    expect(existsSync('public/perfis-assets.json'), 'rode npm run assets:mobile / --indice').toBe(true)
    const perfis = JSON.parse(readFileSync('public/perfis-assets.json', 'utf8')) as {
      limiteTexturaMobilePx: number
      ativos: { tipo: string; chave: string; maxPxOriginal: number; maxPxMobile: number; temVarianteMobile: boolean }[]
    }
    expect(perfis.limiteTexturaMobilePx).toBeLessThanOrEqual(1024)
    const porChave = new Map(perfis.ativos.map(a => [`${a.tipo}:${a.chave}`, a]))

    // Chão de Dublin no manifesto mobile <= 1024 px sem ampliação nem duplicação
    const chaoEntry = porChave.get(`textura:${dublinMapa.ambiente!.chao!}`)
    expect(chaoEntry, 'chao_dublin.jpg ausente em perfis-assets.json').toBeDefined()
    expect(chaoEntry!.maxPxMobile).toBeLessThanOrEqual(1024)
    expect(chaoEntry!.temVarianteMobile).toBe(false)

    // Todos os modelos referenciados por mapa, interiores, multidão, elenco e estação existem e respeitam mobile <= 1024 px
    const todosModelos = new Set<string>()
    const arquitetonicos = new Set<string>()
    for (const b of dublinMapa.boxes) if (b.modelo) { todosModelos.add(b.modelo.nome); arquitetonicos.add(b.modelo.nome) }
    for (const p of dublinMapa.props) if (p.modelo) { todosModelos.add(p.modelo.nome); arquitetonicos.add(p.modelo.nome) }
    for (const e of dublinMapa.enfeites ?? []) { todosModelos.add(e.nome); arquitetonicos.add(e.nome) }
    for (const k of dublinMapa.kitCasas ?? []) { todosModelos.add(k); arquitetonicos.add(k) }
    for (const intr of dublinInteriors) {
      for (const f of intr.fixtures) if (f.modelo) todosModelos.add(f.modelo)
      for (const n of intr.npcs) if (n.modelo) todosModelos.add(n.modelo)
    }
    for (const f of FIGURANTES_DUBLIN) todosModelos.add(f.modelo)
    for (const n of dublin.npcs) if (n.modelo) todosModelos.add(n.modelo)
    for (const papel of Object.values(elencoDublin)) {
      todosModelos.add(papel.modelo)
      for (const c of papel.clipes) todosModelos.add(c)
    }
    if (ESTACAO_VISUAL_DUBLIN.modelo) {
      todosModelos.add(ESTACAO_VISUAL_DUBLIN.modelo)
      arquitetonicos.add(ESTACAO_VISUAL_DUBLIN.modelo)
    }

    expect(todosModelos.size).toBeGreaterThanOrEqual(12)
    for (const nome of todosModelos) {
      const arq = `public/modelos/${nome}.glb`
      expect(existsSync(arq), `modelo ausente (404): ${arq}`).toBe(true)
      expect(creditos, `${nome}.glb ausente em public/modelos/CREDITOS.md`).toContain(`${nome}.glb`)
      const entry = porChave.get(`modelo:${nome}`)
      expect(entry, `${nome}.glb ausente em public/perfis-assets.json`).toBeDefined()
      expect(entry!.maxPxMobile, `${nome}.glb excede 1024 px no perfil mobile`).toBeLessThanOrEqual(1024)
      if (!nome.startsWith('anim/')) {
        const geo = inspecionarGeometriaGlbArquivo(arq) as { triangulos: number; drawCalls: number; bytes: number }
        expect(geo.triangulos, `${nome}.glb sem triângulos`).toBeGreaterThan(0)
        expect(geo.drawCalls, `${nome}.glb sem draw calls`).toBeGreaterThan(0)
        expect(geo.bytes, `${nome}.glb vazio`).toBeGreaterThan(0)
      }
    }

    // Honestidade entre disco e mapa: nenhum GLB dublin-*.glb entregue pode ficar órfão, nem modelo fantasma declarado
    const glbsDublinEmDisco = readdirSync('public/modelos')
      .filter(f => f.startsWith('dublin-') && f.endsWith('.glb'))
      .map(f => f.replace(/\.glb$/, ''))
    for (const m of MARCOS_DUBLIN) {
      const existe = existsSync(`public/modelos/${m.modeloEsperado}.glb`)
      expect(m.modeloAtivo, `marco ${m.id}: slug canônico declarado ⇔ arquivo em disco`).toBe(existe ? m.modeloEsperado : null)
    }
    for (const nome of glbsDublinEmDisco) {
      expect(arquitetonicos.has(nome), `GLB Dublin órfão: ${nome}`).toBe(true)
    }
    for (const nome of arquitetonicos) {
      const arq = `public/modelos/${nome}.glb`
      expect(existsSync(arq), `GLB arquitetônico ausente: ${arq}`).toBe(true)
      const sha = createHash('sha256').update(readFileSync(arq)).digest('hex')
      const linha = creditos.split('\n').find(l => l.startsWith(`| ${nome}.glb |`))
      expect(linha, `${nome}.glb sem linha própria e sha256 ${sha}`).toContain(sha)
      const geo = inspecionarGeometriaGlbArquivo(arq) as { triangulos: number; drawCalls: number; maxPx: number }
      expect(geo.triangulos, `${nome}.glb sem triângulos`).toBeGreaterThan(0)
      expect(geo.drawCalls, `${nome}.glb sem draw calls`).toBeGreaterThan(0)
      if (nome.startsWith('dublin-')) expect(geo.maxPx, `${nome}.glb sem textura embutida`).toBeGreaterThan(0)
      expect(geo.triangulos, `${nome}.glb acima de 10.000 triângulos`).toBeLessThanOrEqual(MAX_TRIS_MARCO)
      const entry = porChave.get(`modelo:${nome}`)
      expect(entry, `${nome}.glb ausente no manifesto mobile`).toBeDefined()
      expect(entry!.maxPxMobile, `${nome}.glb textura mobile > 1024 px`).toBeLessThanOrEqual(1024)
    }
  })

  it('createView com loader simulado monta dublinMapa, solicita apenas GLBs declarados e descarta a cena', async () => {
    const ctx = new Proxy({}, { get: () => () => {} })
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
    vi.stubGlobal('window', { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720 })
    const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement
    const view = createView(canvas, dublinMapa, dublin, [], { ondas: false, aguardarCriticos: false })
    await view.ready
    const g = newGame(dublin, dublinMapa, 'A1', { now: 1000 })
    view.resize()
    await view.prepararPrimeiroQuadro(g)
    view.draw(g, 1 / 30)

    const streetRoot = regs.scene!.getObjectByName('street-root')!
    expect(streetRoot).toBeTruthy()
    // Todos os GLBs arquitetônicos declarados em dublinMapa/ESTACAO_VISUAL_DUBLIN foram solicitados e montados
    for (const b of dublinMapa.boxes) {
      if (!b.modelo) continue
      expect(regs.marcosPedidos.some(p => p.nome === b.modelo!.nome), b.modelo.nome).toBe(true)
      expect(streetRoot.getObjectByName(`marco-modelo:${b.modelo.nome}`), b.modelo.nome).toBeTruthy()
    }
    if (ESTACAO_VISUAL_DUBLIN.modelo) {
      expect(regs.marcosPedidos.some(p => p.nome === ESTACAO_VISUAL_DUBLIN.modelo)).toBe(true)
      expect(streetRoot.getObjectByName('estacao-modelo:dublin')).toBeTruthy()
      expect(streetRoot.getObjectByName('estacao:dublin')?.getObjectByName('estacao-casca')?.visible).toBe(false)
    }
    // Lanternas: pub (2), Ha'penny (3), Samuel Beckett (2), Guinness (2), galeria (2), entradas de interior (3) e Connolly (2)
    expect(regs.lampioes).toBeGreaterThanOrEqual(11)
    expect(Number.isFinite(view.frente().x)).toBe(true)
    expect(Number.isFinite(view.frente().z)).toBe(true)
    expect(() => view.dispose()).not.toThrow()
    expect(regs.disposeAmbiente).toBe(1)
  })

  it('SIMULAÇÃO (sem GLBs reais): 8 marcos + kitCasas ocultam cascas e preservam água, lanternas e fallback', async () => {
    const ctx = new Proxy({}, { get: () => () => {} })
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
    vi.stubGlobal('window', { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720 })
    const canvas = { clientWidth: 1280, clientHeight: 720 } as HTMLCanvasElement

    const porNome = new Map(MARCOS_DUBLIN.filter(m => m.origem === 'box').map(m => [m.nome, m.modeloEsperado]))
    const mapaSimulado: MapData = {
      ...dublinMapa,
      kitCasas: ['dublin-casa1', 'dublin-casa2'],
      boxes: dublinMapa.boxes.map(box => (box.name && porNome.has(box.name)
        ? { ...box, modelo: { nome: porNome.get(box.name)!, giro: 0 } }
        : box)),
    }

    expect(porNome.size).toBe(7)
    expect(mapaSimulado.boxes.filter(b => b.modelo && porNome.has(b.name ?? ''))).toHaveLength(7)
    const modeloEstAnterior = ESTACAO_VISUAL_DUBLIN.modelo
    const frenteEstAnterior = ESTACAO_VISUAL_DUBLIN.frenteModelo
    try {
      ESTACAO_VISUAL_DUBLIN.modelo = 'dublin-estacao'
      ESTACAO_VISUAL_DUBLIN.frenteModelo = '+x'

      const view = createView(canvas, mapaSimulado, dublin, [], { ondas: false, aguardarCriticos: false })
      await view.ready
      const g = newGame(dublin, mapaSimulado, 'A1', { now: 1000 })
      view.draw(g, 1 / 30)

      const streetRoot = regs.scene!.getObjectByName('street-root')!
      // 1) Os 7 grupos sintéticos retornados pelo mock de marco ocultam a casca procedural.
      for (const [nomeBox, slugGlb] of porNome.entries()) {
        expect(regs.marcosPedidos.some(p => p.nome === slugGlb), `pedido ${slugGlb}`).toBe(true)
        expect(streetRoot.getObjectByName(`marco-modelo:${slugGlb}`), `montado ${slugGlb}`).toBeTruthy()
        const casca = streetRoot.getObjectByName(`casca:${nomeBox}`)!
        expect(casca, `casca:${nomeBox}`).toBeTruthy()
        let visiveisCasca = 0
        let preservadosVisiveis = 0
        casca.traverse(o => {
          if (o === casca || (o as THREE.Group).isGroup) return
          let preservado = false
          let cur: THREE.Object3D | null = o
          while (cur && cur !== casca) {
            if (cur.userData?.preservarComModelo === true) { preservado = true; break }
            cur = cur.parent
          }
          if (preservado) {
            if (o.visible) preservadosVisiveis++
          } else if (o.visible) {
            visiveisCasca++
          }
        })
        expect(visiveisCasca, `casca procedural ainda visível em ${nomeBox}`).toBe(0)
        if (nomeBox === "Ha'penny Bridge" || nomeBox === 'Samuel Beckett Bridge') {
          expect(casca.getObjectByName('agua-sob-ponte')?.visible, `água sob ${nomeBox}`).toBe(true)
          expect(preservadosVisiveis, `lanternas + água preservadas em ${nomeBox}`).toBeGreaterThan(1)
        }
        if (nomeBox === 'The Liffey Lantern' || nomeBox === 'Guinness Storehouse') {
          expect(preservadosVisiveis, `lanternas preservadas em ${nomeBox}`).toBeGreaterThan(0)
        }
      }

      // 2) Connolly Station: GLB montado com giro calibrado (+x → +z = -π/2), casca oculta, kit/letreiro/lanternas visíveis
      const pedEst = regs.marcosPedidos.find(p => p.nome === 'dublin-estacao')
      expect(pedEst).toBeDefined()
      expect(pedEst!.giro).toBeCloseTo(-Math.PI / 2, 6)
      expect(streetRoot.getObjectByName('estacao-modelo:dublin')).toBeTruthy()
      const estGrupo = streetRoot.getObjectByName('estacao:dublin')!
      expect(estGrupo.getObjectByName('estacao-casca')!.visible).toBe(false)
      expect(estGrupo.getObjectByName('estacao-kit')!.visible).toBe(true)
      expect(estGrupo.getObjectByName('placa-estacao')!.visible).toBe(true)

      // 3) Casario georgiano (`kitCasas`): todas as caixas georgianas sem nome receberam modelos e ocultaram a casca procedural
      const comuns = casasComuns(mapaSimulado)
      expect(regs.casasPedidas.length).toBeGreaterThanOrEqual(comuns.length)
      for (const c of comuns) {
        const cascaCasa = streetRoot.getObjectByName(`casca:${c.kind}@${c.x},${c.z}`)!
        expect(cascaCasa).toBeTruthy()
        let visiveis = 0
        cascaCasa.traverse(o => { if (o !== cascaCasa && !(o as THREE.Group).isGroup && o.visible) visiveis++ })
        expect(visiveis, `casca georgiana ainda visível em (${c.x},${c.z})`).toBe(0)
      }
      const amostra = streetRoot.getObjectByName('malha-glb:dublin-hapenny-bridge') as THREE.Mesh
      const descartarGeo = vi.spyOn(amostra.geometry, 'dispose')
      const descartarMat = vi.spyOn(amostra.material as THREE.Material, 'dispose')
      expect(() => view.dispose()).not.toThrow()
      expect(streetRoot.children).toHaveLength(0)
      expect(descartarGeo).toHaveBeenCalledTimes(1)
      expect(descartarMat).toHaveBeenCalledTimes(1)
      view.dispose()
      expect(descartarGeo).toHaveBeenCalledTimes(1)

      // 4) Fallback explícito: se um GLB falhar/retornar null, a casca procedural permanece visível (sem buraco na cena)
      regs.marcosPedidos = []
      regs.casasPedidas = []
      regs.falharMarcos.add('dublin-hapenny-bridge')
      regs.falharMarcos.add('dublin-estacao')
      const viewFallback = createView(canvas, mapaSimulado, dublin, [], { ondas: false, aguardarCriticos: false })
      await viewFallback.ready
      viewFallback.draw(g, 1 / 30)
      const rootFb = regs.scene!.getObjectByName('street-root')!
      expect(rootFb.getObjectByName('marco-modelo:dublin-hapenny-bridge')).toBeFalsy()
      expect(rootFb.getObjectByName("casca:Ha'penny Bridge")?.getObjectByName('ponte-dublin-estrutura')?.visible).toBe(true)
      expect(rootFb.getObjectByName('estacao-modelo:dublin')).toBeFalsy()
      expect(rootFb.getObjectByName('estacao:dublin')?.getObjectByName('estacao-casca')?.visible).toBe(true)
      expect(() => viewFallback.dispose()).not.toThrow()
    } finally {
      ESTACAO_VISUAL_DUBLIN.modelo = modeloEstAnterior
      ESTACAO_VISUAL_DUBLIN.frenteModelo = frenteEstAnterior
    }
  })

  it('os 3 interiores de Dublin montam pelo kit 3D (buildInteriorScene) dentro do orçamento e fazem dispose() limpo', () => {
    const defs = extractMapInteriors(dublinMapa)
    expect(defs).toHaveLength(3)
    for (const def of defs) {
      const sc = buildInteriorScene(def, { loadModel: async () => null, loadActor: async () => null })
      const tris = contarTriangulos(sc.root)
      expect(tris, def.id).toBeGreaterThan(0)
      expect(tris, def.id).toBeLessThanOrEqual(MAX_TRIS_MARCO)
      expect(() => sc.dispose()).not.toThrow()
    }
  })
})
