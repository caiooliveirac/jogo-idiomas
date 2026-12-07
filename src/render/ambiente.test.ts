// Céu, luz e chão por cidade (MapData.ambiente) sem navegador: montarAmbiente real com o backend
// WebGL substituído (PMREM, EffectComposer e passes viram dublês). Sky, luzes, névoa e cores são reais.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import type { Sky } from 'three/examples/jsm/objects/Sky.js'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import type { AmbienteMapa } from '../core/map.ts'
import { montarAmbiente, resolverAmbiente, texturaChao, urlChao } from './ambiente.ts'

const reg = vi.hoisted(() => ({ texturas: [] as string[], ceusIBL: [] as unknown[], ao: [] as { configuration: Record<string, unknown> }[] }))
vi.mock('three', async importOriginal => {
  const three = await importOriginal<typeof THREE>()
  return {
    ...three,
    TextureLoader: class { load(url: string) { reg.texturas.push(url); return new three.Texture() } },
    PMREMGenerator: class {
      fromScene(cena: THREE.Scene) { reg.ceusIBL.push(cena.children[0]); return { texture: new three.Texture() } }
    },
  }
})
vi.mock('three/examples/jsm/postprocessing/EffectComposer.js', () => ({
  EffectComposer: class { passes: unknown[] = []; readBuffer = { width: 1, height: 1 }; addPass(p: unknown) { this.passes.push(p) } setPixelRatio() {} setSize() {} render() {} },
}))
vi.mock('three/examples/jsm/postprocessing/OutputPass.js', () => ({ OutputPass: class {} }))
vi.mock('three/examples/jsm/postprocessing/SMAAPass.js', () => ({ SMAAPass: class {} }))
vi.mock('three/examples/jsm/postprocessing/UnrealBloomPass.js', () => ({ UnrealBloomPass: class { strength = 0 } }))
vi.mock('n8ao', () => ({
  N8AOPass: class { configuration: Record<string, unknown> = {}; constructor() { reg.ao.push(this) } setQualityMode() {} },
}))

beforeEach(() => {
  vi.stubGlobal('window', { innerWidth: 1280, innerHeight: 720 })
  reg.texturas.length = 0; reg.ceusIBL.length = 0; reg.ao.length = 0
})
afterEach(() => vi.unstubAllGlobals())

const renderer = () => ({ shadowMap: {}, info: { autoReset: true, render: {}, reset() {} }, capabilities: { getMaxAnisotropy: () => 1 }, getPixelRatio: () => 1, toneMappingExposure: 1 }) as unknown as THREE.WebGLRenderer

/** Monta uma cidade e devolve tudo o que o jogador vê do ambiente. */
function montar(ambiente?: AmbienteMapa, hora?: number) {
  reg.texturas.length = 0; reg.ceusIBL.length = 0; reg.ao.length = 0
  vi.stubGlobal('location', { search: hora === undefined ? '' : `?hora=${hora}` }) // lido na montagem
  const r = renderer(), scene = new THREE.Scene(), rua = new THREE.Group()
  const nevoa = new THREE.FogExp2('#e6d6bd', 0.005), fundo = new THREE.Color('#b8d4dc')
  const amb = montarAmbiente(r, scene, rua, new THREE.PerspectiveCamera(), nevoa, fundo, ambiente)
  const ibl = reg.ceusIBL[0] as Sky
  if (hora !== undefined) amb.tempo(0)
  const sky = rua.getObjectByName('sky') as Sky
  const sun = rua.getObjectByName('sun') as THREE.DirectionalLight
  const hemi = rua.getObjectByName('hemi') as THREE.HemisphereLight
  const u = sky.material.uniforms, ui = ibl.material.uniforms
  const ao = reg.ao[0].configuration
  const tex = texturaChao(r, 100, 100, ambiente?.chao)
  return {
    ceu: [u.turbidity.value, u.rayleigh.value, u.mieCoefficient.value, u.mieDirectionalG.value],
    ibl: [ui.turbidity.value, ui.rayleigh.value, ui.mieCoefficient.value, ui.mieDirectionalG.value],
    sol: [sun.color.getHexString(), sun.intensity.toFixed(3)],
    hemi: [hemi.color.getHexString(), hemi.groundColor.getHexString(), hemi.intensity.toFixed(3)],
    nevoa: [nevoa.color.getHexString(), nevoa.density.toFixed(5)],
    fundo: fundo.getHexString(),
    exposicao: r.toneMappingExposure.toFixed(3),
    ambiente: scene.environmentIntensity.toFixed(3),
    ao: [(ao.color as THREE.Color).getHexString(), ao.intensity],
    chao: reg.texturas.at(-1), tex,
  }
}

// uma segunda cidade com ambiente próprio diferente (fictícia: os outros mapas não mudam neste lote)
const outra: AmbienteMapa = {
  ceu: { turbidity: 9, rayleigh: 1.1, mieCoefficient: 0.004, mieDirectionalG: 0.7, fundoDia: '#d0d8e4', fundoNoite: '#141c30', intensidadeAmbiente: 0.25 },
  luz: { corSol: '#fff4e6', intensidadeSol: 0.9, ceuHemi: '#d6e2f0', chaoHemi: '#7a7a7a', corNevoa: '#d8dde4', densidadeNevoa: 1.2, exposicao: 0.95, corAO: '#303848', intensidadeAO: 2 },
  chao: '/texturas/chao_outra.jpg',
}

describe('ambiente por cidade (MapData.ambiente)', () => {
  it('Freiburg declara céu, luz e chão próprios', () => {
    const a = freiburgMapa.ambiente!
    expect(a.ceu).toBeTruthy(); expect(a.luz).toBeTruthy(); expect(a.chao).toBe('chao_freiburg.jpg')
    expect(strasbourgMapa.ambiente).toBeUndefined()
  })

  it('sem ambiente, monta exatamente o padrão de sempre', () => {
    const p = montar(undefined)
    expect(p.ceu).toEqual([6, 1.6, 0.006, 0.82])
    expect(p.ibl).toEqual(p.ceu)
    expect(p.sol).toEqual(['ffd9a0', '2.300'])
    expect(p.hemi).toEqual(['bfd8e8', '8a6a50', '0.550'])
    expect(p.nevoa).toEqual(['e6d6bd', '0.00500'])
    expect(p.fundo).toBe('b8d4dc')
    expect(p.exposicao).toBe('0.880')
    expect(p.ambiente).toBe('0.300')
    expect(p.ao).toEqual(['3b2e40', 2.4])
    expect(p.chao).toMatch(/texturas\/chao_paralelepipedo\.jpg$/)
  })

  it('duas cidades montam céu, IBL, sol, hemisfério, névoa, fundo, exposição, AO e chão diferentes', () => {
    const padrao = montar(undefined), fr = montar(freiburgMapa.ambiente), ou = montar(outra)
    for (const [a, b] of [[fr, padrao], [fr, ou], [ou, padrao]]) {
      for (const k of ['ceu', 'ibl', 'sol', 'hemi', 'nevoa', 'fundo', 'exposicao', 'ambiente', 'ao', 'chao'] as const) expect(a[k], k).not.toEqual(b[k])
    }
    expect(fr.ibl).toEqual(fr.ceu) // o reflexo usa o mesmo céu da cidade
    expect(fr.chao).toMatch(/texturas\/chao_freiburg\.jpg$/)
    expect(ou.chao).toMatch(/texturas\/chao_outra\.jpg$/)
    expect(ou.chao).not.toMatch(/texturas\/\/|texturas\/texturas/)
  })

  it('o relógio (tempo) não apaga o perfil da cidade, de dia; a noite segue o ciclo comum', () => {
    for (const hora of [10, 15]) {
      const padrao = montar(undefined, hora), fr = montar(freiburgMapa.ambiente, hora), ou = montar(outra, hora)
      for (const [a, b] of [[fr, padrao], [fr, ou]]) {
        for (const k of ['ceu', 'ibl', 'sol', 'hemi', 'nevoa', 'fundo', 'exposicao', 'ambiente'] as const) expect(a[k], `${k} às ${hora}h`).not.toEqual(b[k])
      }
    }
    const padrao = montar(undefined, 23), fr = montar(freiburgMapa.ambiente, 23)
    expect(fr.sol).toEqual(padrao.sol) // lua e lampiões iguais em toda cidade
    expect(fr.nevoa).toEqual(padrao.nevoa)
    expect(fr.fundo).toBe('1a2848'); expect(padrao.fundo).toBe('1d2c4e')
  })

  it('resolverAmbiente e urlChao: padrão quando falta, barra inicial normalizada', () => {
    expect(resolverAmbiente().ceu.turbidity).toBe(6)
    expect(resolverAmbiente({ ceu: { rayleigh: 2 } }).ceu).toMatchObject({ turbidity: 6, rayleigh: 2 })
    expect(urlChao('/chao_freiburg.jpg')).toBe(urlChao('chao_freiburg.jpg'))
    expect(urlChao('texturas/chao_freiburg.jpg')).toBe(urlChao('chao_freiburg.jpg'))
    expect(urlChao()).toMatch(/chao_paralelepipedo\.jpg$/)
  })

  it('o chão de Freiburg existe, é JPEG e está em CREDITOS.md com CC0 e sha256 real', () => {
    const nome = freiburgMapa.ambiente!.chao!
    const arq = new URL(`../../public/texturas/${nome}`, import.meta.url)
    expect(existsSync(arq)).toBe(true)
    expect(statSync(arq).size).toBeGreaterThan(10_000)
    expect(statSync(arq).size).toBeLessThan(400 * 1024)
    const bytes = readFileSync(arq)
    expect([...bytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff])
    const sha = createHash('sha256').update(bytes).digest('hex')
    const creditos = readFileSync(new URL('../../public/texturas/CREDITOS.md', import.meta.url), 'utf8')
    const linha = creditos.split('\n').find(l => l.startsWith(`| ${nome} |`))
    expect(linha).toBeTruthy()
    expect(linha).toContain('CC0 1.0')
    expect(linha).toMatch(/polyhaven\.com|ambientcg\.com/)
    expect(linha).toContain(sha)
    expect(existsSync(new URL('../../public/texturas/chao_paralelepipedo.jpg', import.meta.url))).toBe(true) // fallback intacto
  })
})
