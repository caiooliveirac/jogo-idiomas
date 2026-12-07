// Céu, luz e chão por cidade (MapData.ambiente) sem navegador: montarAmbiente real com o backend
// WebGL substituído (PMREM, EffectComposer e passes viram dublês). Sky, luzes, névoa e cores são reais.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import type { Sky } from 'three/examples/jsm/objects/Sky.js'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { luzDaHora, type Luz } from '../core/luz.ts'
import type { AmbienteMapa } from '../core/map.ts'
import { AMBIENTE_PADRAO, montarAmbiente, resolverAmbiente, texturaChao, urlChao } from './ambiente.ts'

const reg = vi.hoisted(() => ({ texturas: [] as string[], ceusIBL: [] as unknown[], ao: [] as { configuration: Record<string, unknown> }[], blooms: [] as { strength: number }[], descartes: [] as string[] }))
vi.mock('three', async importOriginal => {
  const three = await importOriginal<typeof THREE>()
  return {
    ...three,
    TextureLoader: class { load(url: string) { reg.texturas.push(url); return new three.Texture() } },
    PMREMGenerator: class {
      fromScene(cena: THREE.Scene) { reg.ceusIBL.push(cena.children[0]); return { texture: new three.Texture() } }
      dispose() { reg.descartes.push('pmrem') }
    },
  }
})
vi.mock('three/examples/jsm/postprocessing/EffectComposer.js', () => ({
  EffectComposer: class { passes: unknown[] = []; readBuffer = { width: 1, height: 1 }; addPass(p: unknown) { this.passes.push(p) } setPixelRatio() {} setSize() {} render() {} dispose() { reg.descartes.push('composer') } },
}))
vi.mock('three/examples/jsm/postprocessing/OutputPass.js', () => ({ OutputPass: class { dispose() { reg.descartes.push('output') } } }))
vi.mock('three/examples/jsm/postprocessing/SMAAPass.js', () => ({ SMAAPass: class { dispose() { reg.descartes.push('smaa') } } }))
vi.mock('three/examples/jsm/postprocessing/UnrealBloomPass.js', () => ({ UnrealBloomPass: class { strength = 0; constructor() { reg.blooms.push(this) } dispose() { reg.descartes.push('bloom') } } }))
vi.mock('n8ao', () => ({
  N8AOPass: class { configuration: Record<string, unknown> = {}; constructor() { reg.ao.push(this) } setQualityMode() {} dispose() { reg.descartes.push('ao') } },
}))

beforeEach(() => {
  vi.stubGlobal('window', { innerWidth: 1280, innerHeight: 720 })
  reg.texturas.length = 0; reg.ceusIBL.length = 0; reg.ao.length = 0; reg.blooms.length = 0; reg.descartes.length = 0
})
afterEach(() => vi.unstubAllGlobals())

const renderer = () => ({ shadowMap: {}, info: { autoReset: true, render: {}, reset() {} }, capabilities: { getMaxAnisotropy: () => 1 }, getPixelRatio: () => 1, toneMappingExposure: 1 }) as unknown as THREE.WebGLRenderer

/** Monta uma cidade e devolve tudo o que o jogador vê do ambiente. `antesDoTempo` roda antes do primeiro tempo(). */
function montar(ambiente?: AmbienteMapa, hora?: number, antesDoTempo?: (amb: ReturnType<typeof montarAmbiente>) => void) {
  reg.texturas.length = 0; reg.ceusIBL.length = 0; reg.ao.length = 0; reg.blooms.length = 0
  vi.stubGlobal('location', { search: hora === undefined ? '' : `?hora=${hora}` }) // lido na montagem
  const r = renderer(), scene = new THREE.Scene(), rua = new THREE.Group()
  const nevoa = new THREE.FogExp2('#e6d6bd', 0.005), fundo = new THREE.Color('#b8d4dc')
  const amb = montarAmbiente(r, scene, rua, new THREE.PerspectiveCamera(), nevoa, fundo, ambiente)
  antesDoTempo?.(amb)
  const ibl = reg.ceusIBL[0] as Sky
  if (hora !== undefined) amb.tempo(0)
  const sky = rua.getObjectByName('sky') as Sky
  const sun = rua.getObjectByName('sun') as THREE.DirectionalLight
  const hemi = rua.getObjectByName('hemi') as THREE.HemisphereLight
  const u = sky.material.uniforms, ui = ibl.material.uniforms
  const ao = reg.ao[0].configuration
  const tex = texturaChao(r, 100, 100, ambiente?.chao)
  return {
    amb,
    ceu: [u.turbidity.value, u.rayleigh.value, u.mieCoefficient.value, u.mieDirectionalG.value],
    ibl: [ui.turbidity.value, ui.rayleigh.value, ui.mieCoefficient.value, ui.mieDirectionalG.value],
    solVisivel: u.sunPosition.value.clone(), solIBL: ui.sunPosition.value.clone(), remakesIBL: reg.ceusIBL.length,
    sol: [sun.color.getHexString(), sun.intensity.toFixed(3)],
    hemi: [hemi.color.getHexString(), hemi.groundColor.getHexString(), hemi.intensity.toFixed(3)],
    nevoa: [nevoa.color.getHexString(), nevoa.density.toFixed(5)],
    fundo: fundo.getHexString(),
    exposicao: r.toneMappingExposure.toFixed(3),
    ambiente: scene.environmentIntensity.toFixed(3),
    ao: [(ao.color as THREE.Color).getHexString(), ao.intensity],
    bloom: reg.blooms[0],
    chao: reg.texturas.at(-1), tex,
  }
}

/** Dimensões pelo marcador SOF do JPEG (sem decodificar; puro). */
function dimensoesJpeg(b: Uint8Array) {
  let i = 2
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) { i++; continue }
    const m = b[i + 1]
    if (m === 0xff) { i++; continue } // byte de enchimento antes de um marcador
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { altura: (b[i + 5] << 8) | b[i + 6], largura: (b[i + 7] << 8) | b[i + 8] }
    if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue }
    i += 2 + ((b[i + 2] << 8) | b[i + 3])
  }
  throw new Error('marcador SOF não encontrado')
}

// cinco cidades reais com ambiente próprio (Freiburg, Strasbourg, Kyoto, Xi'an e Cairo) contra o padrão (cidade sem ambiente)
const FR = freiburgMapa.ambiente!
const STR = strasbourgMapa.ambiente!
const KY = kyotoMapa.ambiente!
const XI = xianMapa.ambiente!
const CA = cairoMapa.ambiente!

describe('ambiente por cidade (MapData.ambiente)', () => {
  it('Freiburg declara céu, luz e chão próprios', () => {
    const a = freiburgMapa.ambiente!
    expect(a.ceu).toBeTruthy(); expect(a.luz).toBeTruthy(); expect(a.chao).toBe('chao_freiburg.jpg')
  })

  it('Strasbourg declara céu, luz e chão próprios, distintos dos de Freiburg', () => {
    const a = strasbourgMapa.ambiente!
    expect(a.ceu).toBeTruthy(); expect(a.luz).toBeTruthy(); expect(a.chao).toBe('chao_strasbourg.jpg')
    expect(a.ceu).not.toEqual(FR.ceu); expect(a.luz).not.toEqual(FR.luz); expect(a.chao).not.toBe(FR.chao)
    expect(a.ceu!.fundoNoite).not.toBe(FR.ceu!.fundoNoite)
    expect(a.ceu!.fundoNoite).not.toBe('#1d2c4e') // nem a noite padrão
  })

  it('Kyoto declara céu, luz e chão próprios, distintos de Freiburg e Strasbourg', () => {
    expect(KY.ceu).toBeTruthy(); expect(KY.luz).toBeTruthy(); expect(KY.chao).toBe('chao_kyoto.jpg')
    for (const o of [FR, STR]) {
      expect(KY.ceu).not.toEqual(o.ceu); expect(KY.luz).not.toEqual(o.luz); expect(KY.chao).not.toBe(o.chao)
      expect(KY.ceu!.fundoNoite).not.toBe(o.ceu!.fundoNoite)
      expect(KY.luz!.azimute ?? 0).not.toBe(o.luz!.azimute ?? 0)
      expect(KY.luz!.corAO).not.toBe(o.luz!.corAO); expect(KY.luz!.intensidadeAO).not.toBe(o.luz!.intensidadeAO)
    }
    expect(KY.ceu!.fundoNoite).not.toBe('#1d2c4e') // nem a noite padrão
    expect(KY.luz!.elevacao).toBeGreaterThan(0) // ~35°N: sol mais alto que nas cidades do Reno
  })

  it("Xi'an declara céu, luz e chão próprios, distintos de Freiburg, Strasbourg, Kyoto e do padrão", () => {
    expect(XI.ceu).toBeTruthy(); expect(XI.luz).toBeTruthy(); expect(XI.chao).toBe('chao_xian.jpg')
    for (const o of [FR, STR, KY]) {
      expect(XI.ceu).not.toEqual(o.ceu); expect(XI.luz).not.toEqual(o.luz); expect(XI.chao).not.toBe(o.chao)
      for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG', 'fundoDia', 'fundoNoite', 'intensidadeAmbiente'] as const) expect(XI.ceu![k], k).not.toBe(o.ceu![k])
      expect(XI.luz!.elevacao ?? 0).not.toBe(o.luz!.elevacao ?? 0)
      expect(XI.luz!.azimute ?? 0).not.toBe(o.luz!.azimute ?? 0)
      expect(XI.luz!.corAO).not.toBe(o.luz!.corAO); expect(XI.luz!.intensidadeAO).not.toBe(o.luz!.intensidadeAO)
    }
    const p = AMBIENTE_PADRAO
    for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG', 'fundoDia', 'fundoNoite', 'intensidadeAmbiente'] as const) expect(XI.ceu![k], `${k} padrão`).not.toBe(p.ceu[k])
    expect(XI.luz!.corAO).not.toBe(p.ao.cor); expect(XI.luz!.intensidadeAO).not.toBe(p.ao.intensidade)
    expect(XI.chao).not.toBe(p.chao)
    expect(XI.luz!.elevacao).toBeGreaterThan(0) // ~34°N: sol mais alto que nas cidades do Reno
  })

  it('Cairo declara céu, luz e chão próprios, distintos de Freiburg, Strasbourg, Kyoto, Xi\'an e do padrão', () => {
    expect(CA.ceu).toBeTruthy(); expect(CA.luz).toBeTruthy(); expect(CA.chao).toBe('chao_cairo.jpg')
    for (const o of [FR, STR, KY, XI]) {
      expect(CA.ceu).not.toEqual(o.ceu); expect(CA.luz).not.toEqual(o.luz); expect(CA.chao).not.toBe(o.chao)
      for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG', 'fundoDia', 'fundoNoite', 'intensidadeAmbiente'] as const) expect(CA.ceu![k], k).not.toBe(o.ceu![k])
      for (const k of ['corSol', 'intensidadeSol', 'ceuHemi', 'chaoHemi', 'intensidadeHemi', 'corNevoa', 'densidadeNevoa', 'exposicao', 'peso', 'corAO', 'intensidadeAO'] as const) expect(CA.luz![k], k).not.toBe(o.luz![k])
      expect(CA.luz!.elevacao ?? 0).not.toBe(o.luz!.elevacao ?? 0)
      expect(CA.luz!.azimute ?? 0).not.toBe(o.luz!.azimute ?? 0)
      // ~30°N: sol mais alto que nas quatro cidades ao norte
      expect(CA.luz!.elevacao!).toBeGreaterThan(o.luz!.elevacao ?? 0)
    }
    const p = AMBIENTE_PADRAO
    for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG', 'fundoDia', 'fundoNoite', 'intensidadeAmbiente'] as const) expect(CA.ceu![k], `${k} padrão`).not.toBe(p.ceu[k])
    expect(CA.luz!.corAO).not.toBe(p.ao.cor); expect(CA.luz!.intensidadeAO).not.toBe(p.ao.intensidade)
    expect(CA.chao).not.toBe(p.chao)
    expect(CA.ceu!.fundoNoite).not.toBe('#1d2c4e') // nem a noite padrão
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

  it('Freiburg e Strasbourg (duas cidades reais) montam céu, IBL, sol, hemisfério, névoa, fundo, exposição, AO e chão diferentes', () => {
    const padrao = montar(undefined), fr = montar(freiburgMapa.ambiente), ou = montar(STR)
    for (const [a, b] of [[fr, padrao], [fr, ou], [ou, padrao]]) {
      for (const k of ['ceu', 'ibl', 'sol', 'hemi', 'nevoa', 'fundo', 'exposicao', 'ambiente', 'ao', 'chao'] as const) expect(a[k], k).not.toEqual(b[k])
    }
    expect(fr.ibl).toEqual(fr.ceu) // o reflexo usa o mesmo céu da cidade
    expect(fr.chao).toMatch(/texturas\/chao_freiburg\.jpg$/)
    expect(ou.ibl).toEqual(ou.ceu)
    expect(ou.chao).toMatch(/texturas\/chao_strasbourg\.jpg$/)
    expect(ou.chao).not.toMatch(/texturas\/\/|texturas\/texturas/)
  })

  it('Kyoto monta céu, IBL, sol, hemisfério, névoa, fundo, exposição, ambiente, AO e chão diferentes de Freiburg, Strasbourg e do padrão', () => {
    const ky = montar(KY)
    for (const outro of [montar(undefined), montar(FR), montar(STR)]) {
      for (const k of ['ceu', 'ibl', 'sol', 'hemi', 'nevoa', 'fundo', 'exposicao', 'ambiente', 'ao', 'chao'] as const) expect(ky[k], k).not.toEqual(outro[k])
    }
    expect(ky.ibl).toEqual(ky.ceu)
    expect(ky.chao).toMatch(/texturas\/chao_kyoto\.jpg$/)
  })

  it("Xi'an monta céu, IBL, sol, hemisfério, névoa, fundo, exposição, ambiente, AO e chão diferentes de Freiburg, Strasbourg, Kyoto e do padrão", () => {
    const xi = montar(XI)
    for (const outro of [montar(undefined), montar(FR), montar(STR), montar(KY)]) {
      for (const k of ['ceu', 'ibl', 'sol', 'hemi', 'nevoa', 'fundo', 'exposicao', 'ambiente', 'ao', 'chao'] as const) expect(xi[k], k).not.toEqual(outro[k])
    }
    expect(xi.ibl).toEqual(xi.ceu)
    expect(xi.fundo).toBe(XI.ceu!.fundoDia!.slice(1))
    expect(xi.chao).toMatch(/texturas\/chao_xian\.jpg$/)
  })

  it('Cairo monta céu, IBL, sol, hemisfério, névoa, fundo, exposição, ambiente, AO e chão diferentes de Freiburg, Strasbourg, Kyoto, Xi\'an e do padrão', () => {
    const ca = montar(CA)
    for (const outro of [montar(undefined), montar(FR), montar(STR), montar(KY), montar(XI)]) {
      for (const k of ['ceu', 'ibl', 'sol', 'hemi', 'nevoa', 'fundo', 'exposicao', 'ambiente', 'ao', 'chao'] as const) expect(ca[k], k).not.toEqual(outro[k])
    }
    expect(ca.ibl).toEqual(ca.ceu)
    expect(ca.fundo).toBe(CA.ceu!.fundoDia!.slice(1))
    expect(ca.chao).toMatch(/texturas\/chao_cairo\.jpg$/)
  })

  it('Cairo: às 10h e 15h o relógio mantém o perfil próprio; às 23h e 0h, noite comum com fundo noturno próprio', () => {
    for (const hora of [10, 15]) {
      const ca = montar(CA, hora)
      for (const b of [montar(undefined, hora), montar(FR, hora), montar(STR, hora), montar(KY, hora), montar(XI, hora)]) {
        for (const k of ['ceu', 'ibl', 'sol', 'hemi', 'nevoa', 'fundo', 'exposicao', 'ambiente', 'ao', 'chao'] as const) expect(ca[k], `${k} às ${hora}h`).not.toEqual(b[k])
      }
    }
    for (const hora of [23, 0]) {
      const ca = montar(CA, hora), pad = montar(undefined, hora)
      for (const k of ['sol', 'hemi', 'exposicao', 'nevoa'] as const) expect(ca[k], `Cairo ${k} às ${hora}h`).toEqual(pad[k])
      expect(ca.fundo).toBe(CA.ceu!.fundoNoite!.slice(1))
      for (const f of [pad.fundo, montar(FR, hora).fundo, montar(STR, hora).fundo, montar(KY, hora).fundo, montar(XI, hora).fundo]) expect(ca.fundo).not.toBe(f)
    }
  })

  it("Xi'an: às 10h e 15h o relógio mantém o perfil próprio; às 23h e 0h, noite comum com fundo noturno próprio", () => {
    for (const hora of [10, 15]) {
      const xi = montar(XI, hora)
      for (const b of [montar(undefined, hora), montar(FR, hora), montar(STR, hora), montar(KY, hora)]) {
        for (const k of ['ceu', 'ibl', 'sol', 'hemi', 'nevoa', 'fundo', 'exposicao', 'ambiente', 'ao', 'chao'] as const) expect(xi[k], `${k} às ${hora}h`).not.toEqual(b[k])
      }
    }
    for (const hora of [23, 0]) {
      const xi = montar(XI, hora), pad = montar(undefined, hora)
      for (const k of ['sol', 'hemi', 'exposicao', 'nevoa'] as const) expect(xi[k], `Xi'an ${k} às ${hora}h`).toEqual(pad[k])
      expect(xi.fundo).toBe(XI.ceu!.fundoNoite!.slice(1))
      for (const f of [pad.fundo, montar(FR, hora).fundo, montar(STR, hora).fundo, montar(KY, hora).fundo]) expect(xi.fundo).not.toBe(f)
    }
  })

  it('o relógio (tempo) não apaga o perfil da cidade, de dia; a noite segue o ciclo comum', () => {
    for (const hora of [10, 15]) {
      const padrao = montar(undefined, hora), fr = montar(freiburgMapa.ambiente, hora), ou = montar(STR, hora), ky = montar(KY, hora)
      for (const [a, b] of [[fr, padrao], [fr, ou], [ou, padrao], [ky, padrao], [ky, fr], [ky, ou]]) {
        for (const k of ['ceu', 'ibl', 'sol', 'hemi', 'nevoa', 'fundo', 'exposicao', 'ambiente', 'ao', 'chao'] as const) expect(a[k], `${k} às ${hora}h`).not.toEqual(b[k])
      }
    }
    const padrao = montar(undefined, 23), fr = montar(freiburgMapa.ambiente, 23)
    expect(fr.sol).toEqual(padrao.sol) // lua e lampiões iguais em toda cidade
    expect(fr.hemi).toEqual(padrao.hemi)
    expect(fr.exposicao).toEqual(padrao.exposicao)
    expect(fr.nevoa).toEqual(padrao.nevoa)
    expect(fr.fundo).toBe('1a2848'); expect(padrao.fundo).toBe('1d2c4e')
    const st = montar(STR, 23)
    for (const k of ['sol', 'hemi', 'exposicao', 'nevoa'] as const) expect(st[k], `${k} às 23h`).toEqual(padrao[k])
    expect(st.fundo).toBe(STR.ceu!.fundoNoite!.slice(1)) // noite comum, mas com o fundo noturno próprio
    expect(st.fundo).not.toBe(fr.fundo); expect(st.fundo).not.toBe(padrao.fundo)
    for (const hora of [23, 0]) {
      const ky = montar(KY, hora), pad = montar(undefined, hora)
      for (const k of ['sol', 'hemi', 'exposicao', 'nevoa'] as const) expect(ky[k], `Kyoto ${k} às ${hora}h`).toEqual(pad[k])
      expect(ky.fundo).toBe(KY.ceu!.fundoNoite!.slice(1)) // só o fundo noturno (aizome) é próprio
      for (const f of [fr.fundo, st.fundo, pad.fundo]) expect(ky.fundo).not.toBe(f)
    }
  })

  it('a montagem inicial é exatamente a luz das 15h, com e sem perfil (nada duplicado fora de luzDaHora)', () => {
    for (const amb of [undefined, freiburgMapa.ambiente, STR, KY, XI, CA]) {
      const m = montar(amb), l = luzDaHora(15, amb?.luz)
      expect(m.sol).toEqual([new THREE.Color(l.corSol).getHexString(), l.intensidadeSol.toFixed(3)])
      expect(m.hemi).toEqual([new THREE.Color(l.ceuHemi).getHexString(), new THREE.Color(l.chaoHemi).getHexString(), l.intensidadeHemi.toFixed(3)])
      expect(m.nevoa).toEqual([new THREE.Color(l.corNevoa).getHexString(), l.densidadeNevoa.toFixed(5)])
      expect(m.exposicao).toBe(l.exposicao.toFixed(3))
    }
  })

  it('o reflexo (IBL) é refeito pelo relógio e não diverge do céu visível da cidade', () => {
    const fr = montar(freiburgMapa.ambiente, 15), ou = montar(STR, 10), pad = montar(undefined, 15), ky = montar(KY, 10)
    for (const m of [fr, ou, pad, ky, montar(XI, 10), montar(XI, 15), montar(CA, 10), montar(CA, 15)]) {
      expect(m.remakesIBL).toBeGreaterThanOrEqual(2) // montagem + pelo menos uma refeita pelo tempo() (sol andou > 2°)
      expect(m.ibl).toEqual(m.ceu) // os uniforms da cidade sobrevivem ao relógio
      // o PMREM só é refeito quando o sol anda > 2°: a direção do IBL nunca fica mais de 2° atrás do Sky visível
      expect(m.solIBL.angleTo(m.solVisivel)).toBeLessThanOrEqual(THREE.MathUtils.degToRad(2.01))
    }
  })

  it('lampiões e brilho noturnos iguais em toda cidade; de dia, apagados', () => {
    const mFr = new THREE.MeshStandardMaterial(), mPad = new THREE.MeshStandardMaterial(), mDia = new THREE.MeshStandardMaterial()
    const mSt = new THREE.MeshStandardMaterial()
    const st = montar(STR, 23, amb => amb.registrarLampiao(mSt))
    expect(mSt.emissiveIntensity).toBeCloseTo(4.0, 5)
    expect(st.bloom.strength).toBeCloseTo(0.67, 5)
    const mKy = new THREE.MeshStandardMaterial(), mKyDia = new THREE.MeshStandardMaterial()
    const ky = montar(KY, 23, amb => amb.registrarLampiao(mKy)), kyDia = montar(KY, 15, amb => amb.registrarLampiao(mKyDia))
    expect(mKy.emissiveIntensity).toBeCloseTo(4.0, 5); expect(ky.bloom.strength).toBeCloseTo(0.67, 5)
    expect(mKyDia.emissiveIntensity).toBeCloseTo(0.6, 5); expect(kyDia.bloom.strength).toBeCloseTo(0.12, 5)
    const mXi = new THREE.MeshStandardMaterial(), mXiDia = new THREE.MeshStandardMaterial()
    const xi = montar(XI, 23, amb => amb.registrarLampiao(mXi)), xiDia = montar(XI, 15, amb => amb.registrarLampiao(mXiDia))
    expect(mXi.emissiveIntensity).toBeCloseTo(4.0, 5); expect(xi.bloom.strength).toBeCloseTo(0.67, 5) // lanternas acesas
    expect(mXiDia.emissiveIntensity).toBeCloseTo(0.6, 5); expect(xiDia.bloom.strength).toBeCloseTo(0.12, 5)
    const mCa = new THREE.MeshStandardMaterial(), mCaDia = new THREE.MeshStandardMaterial()
    const ca = montar(CA, 23, amb => amb.registrarLampiao(mCa)), caDia = montar(CA, 15, amb => amb.registrarLampiao(mCaDia))
    expect(mCa.emissiveIntensity).toBeCloseTo(4.0, 5); expect(ca.bloom.strength).toBeCloseTo(0.67, 5) // lampiões da al-Muizz acesos
    expect(mCaDia.emissiveIntensity).toBeCloseTo(0.6, 5); expect(caDia.bloom.strength).toBeCloseTo(0.12, 5)
    const fr = montar(freiburgMapa.ambiente, 23, amb => amb.registrarLampiao(mFr))
    const pad = montar(undefined, 23, amb => amb.registrarLampiao(mPad))
    const dia = montar(freiburgMapa.ambiente, 15, amb => amb.registrarLampiao(mDia))
    expect(mFr.emissiveIntensity).toBeCloseTo(4.0, 5) // 0.6 + 3.4 × noite(1)
    expect(mPad.emissiveIntensity).toBeCloseTo(4.0, 5)
    expect(mDia.emissiveIntensity).toBeCloseTo(0.6, 5)
    expect(fr.bloom.strength).toBeCloseTo(0.67, 5) // 0.12 + 0.55 × noite(1)
    expect(pad.bloom.strength).toBeCloseTo(0.67, 5)
    expect(dia.bloom.strength).toBeCloseTo(0.12, 5)
  })

  it('horizonte/estrelas (ouvintes de luz) recebem a luz da cidade de dia e a comum à noite', () => {
    const dia: Luz[] = [], noite: Luz[] = []
    montar(freiburgMapa.ambiente, 15, amb => amb.aoMudarLuz(l => dia.push(l)))
    montar(freiburgMapa.ambiente, 23, amb => amb.aoMudarLuz(l => noite.push(l)))
    expect(dia.at(-1)).toEqual(luzDaHora(15, freiburgMapa.ambiente!.luz))
    expect(noite.at(-1)).toEqual(luzDaHora(23))
    expect(noite.at(-1)!.noite).toBe(1) // estrelas e silhuetas do horizonte dependem só disto
    const kyDia: Luz[] = [], kyNoite: Luz[] = []
    montar(KY, 15, amb => amb.aoMudarLuz(l => kyDia.push(l)))
    montar(KY, 23, amb => amb.aoMudarLuz(l => kyNoite.push(l)))
    expect(kyDia.at(-1)).toEqual(luzDaHora(15, KY.luz))
    expect(kyDia.at(-1)).not.toEqual(dia.at(-1))
    expect(kyNoite.at(-1)).toEqual(luzDaHora(23))
    const xiDia: Luz[] = [], xiNoite: Luz[] = []
    montar(XI, 15, amb => amb.aoMudarLuz(l => xiDia.push(l)))
    montar(XI, 23, amb => amb.aoMudarLuz(l => xiNoite.push(l)))
    expect(xiDia.at(-1)).toEqual(luzDaHora(15, XI.luz))
    expect(xiDia.at(-1)).not.toEqual(dia.at(-1)); expect(xiDia.at(-1)).not.toEqual(kyDia.at(-1))
    expect(xiNoite.at(-1)).toEqual(luzDaHora(23))
    const caDia: Luz[] = [], caNoite: Luz[] = []
    montar(CA, 15, amb => amb.aoMudarLuz(l => caDia.push(l)))
    montar(CA, 23, amb => amb.aoMudarLuz(l => caNoite.push(l)))
    expect(caDia.at(-1)).toEqual(luzDaHora(15, CA.luz))
    expect(caDia.at(-1)).not.toEqual(dia.at(-1)); expect(caDia.at(-1)).not.toEqual(kyDia.at(-1)); expect(caDia.at(-1)).not.toEqual(xiDia.at(-1))
    expect(caNoite.at(-1)).toEqual(luzDaHora(23))
  })

  it('texturaChao preserva SRGB, RepeatWrapping, anisotropy e repeat; sem chao, o fallback intacto', () => {
    const r = renderer()
    const t = texturaChao(r, 100, 50, 'chao_freiburg.jpg')
    expect(t.colorSpace).toBe(THREE.SRGBColorSpace)
    expect(t.wrapS).toBe(THREE.RepeatWrapping); expect(t.wrapT).toBe(THREE.RepeatWrapping)
    expect(t.anisotropy).toBe(1) // min(8, capacidade do aparelho)
    expect(t.repeat.x).toBeCloseTo(100 / 2.4, 5); expect(t.repeat.y).toBeCloseTo(50 / 2.4, 5)
    const potente = { ...renderer(), capabilities: { getMaxAnisotropy: () => 16 } } as unknown as THREE.WebGLRenderer
    expect(texturaChao(potente, 10, 10, 'chao_freiburg.jpg').anisotropy).toBe(8) // teto 8 mesmo em GPU forte
    const f = texturaChao(r, 100, 50)
    expect(reg.texturas.at(-1)).toMatch(/texturas\/chao_paralelepipedo\.jpg$/)
    expect(f.colorSpace).toBe(THREE.SRGBColorSpace)
    expect(f.wrapS).toBe(THREE.RepeatWrapping); expect(f.wrapT).toBe(THREE.RepeatWrapping)
  })

  it('resolverAmbiente e urlChao: padrão quando falta, barra inicial normalizada', () => {
    expect(resolverAmbiente().ceu.turbidity).toBe(6)
    expect(resolverAmbiente({ ceu: { rayleigh: 2 } }).ceu).toMatchObject({ turbidity: 6, rayleigh: 2 })
    expect(urlChao('/chao_freiburg.jpg')).toBe(urlChao('chao_freiburg.jpg'))
    expect(urlChao('texturas/chao_freiburg.jpg')).toBe(urlChao('chao_freiburg.jpg'))
    expect(urlChao()).toMatch(/chao_paralelepipedo\.jpg$/)
    expect(urlChao('')).toMatch(/chao_paralelepipedo\.jpg$/) // nome vazio também cai no fallback
  })

  it.each([['Freiburg', freiburgMapa], ['Strasbourg', strasbourgMapa], ['Kyoto', kyotoMapa], ["Xi'an", xianMapa], ['Cairo', cairoMapa]])('o chão de %s existe, é JPEG e está em CREDITOS.md com CC0 e sha256 real', (_cidade, mapa) => {
    const nome = mapa.ambiente!.chao!
    const arq = new URL(`../../public/texturas/${nome}`, import.meta.url)
    expect(existsSync(arq)).toBe(true)
    expect(statSync(arq).size).toBeGreaterThan(10_000)
    expect(statSync(arq).size).toBeLessThan(400 * 1024)
    const bytes = readFileSync(arq)
    expect([...bytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff])
    expect([...bytes.subarray(-2)]).toEqual([0xff, 0xd9]) // JPEG completo (EOI), não truncado
    const dim = dimensoesJpeg(bytes)
    expect(dim.largura).toBeGreaterThan(0); expect(dim.altura).toBeGreaterThan(0)
    expect(dim.largura).toBeLessThanOrEqual(1024); expect(dim.altura).toBeLessThanOrEqual(1024) // leve para mobile
    const sha = createHash('sha256').update(bytes).digest('hex')
    const creditos = readFileSync(new URL('../../public/texturas/CREDITOS.md', import.meta.url), 'utf8')
    const linha = creditos.split('\n').find(l => l.startsWith(`| ${nome} |`))
    expect(linha).toBeTruthy()
    expect(linha).toContain('CC0 1.0')
    expect(linha).toMatch(/polyhaven\.com|ambientcg\.com/)
    expect(linha).toContain(sha)
    expect(existsSync(new URL('../../public/texturas/chao_paralelepipedo.jpg', import.meta.url))).toBe(true) // fallback intacto
  })

  it('o chão de Strasbourg é outro arquivo, não uma cópia do de Freiburg nem do fallback', () => {
    const sha = (n: string) => createHash('sha256').update(readFileSync(new URL(`../../public/texturas/${n}`, import.meta.url))).digest('hex')
    const st = sha(strasbourgMapa.ambiente!.chao!)
    expect(st).not.toBe(sha(freiburgMapa.ambiente!.chao!))
    expect(st).not.toBe(sha('chao_paralelepipedo.jpg'))
  })

  it('o chão de Kyoto é outro arquivo, não uma cópia do de Freiburg, de Strasbourg nem do fallback', () => {
    const sha = (n: string) => createHash('sha256').update(readFileSync(new URL(`../../public/texturas/${n}`, import.meta.url))).digest('hex')
    const ky = sha(kyotoMapa.ambiente!.chao!)
    for (const n of [freiburgMapa.ambiente!.chao!, strasbourgMapa.ambiente!.chao!, 'chao_paralelepipedo.jpg']) expect(ky, n).not.toBe(sha(n))
  })

  it("o chão de Xi'an é outro arquivo, não uma cópia do de Freiburg, Strasbourg, Kyoto nem do fallback", () => {
    const sha = (n: string) => createHash('sha256').update(readFileSync(new URL(`../../public/texturas/${n}`, import.meta.url))).digest('hex')
    const xi = sha(XI.chao!)
    for (const n of [FR.chao!, STR.chao!, KY.chao!, 'chao_paralelepipedo.jpg']) expect(xi, n).not.toBe(sha(n))
  })

  it("o chão de Cairo é outro arquivo, não uma cópia do de Freiburg, Strasbourg, Kyoto, Xi'an nem do fallback", () => {
    const sha = (n: string) => createHash('sha256').update(readFileSync(new URL(`../../public/texturas/${n}`, import.meta.url))).digest('hex')
    const ca = sha(CA.chao!)
    for (const n of [FR.chao!, STR.chao!, KY.chao!, XI.chao!, 'chao_paralelepipedo.jpg']) expect(ca, n).not.toBe(sha(n))
  })

  it('contrato do ambiente para toda cidade do mundo: cores hex, números finitos, peso 0–1 e chão CC0 com sha256', async () => {
    // Toda cidade entra aqui automaticamente ao declarar ambiente:
    // cor fora de #rrggbb vira NaN silencioso em luz.ts (mix), e chão sem arquivo/procedência quebra a meta.
    const { world } = await import('../content/world.ts')
    const creditos = readFileSync(new URL('../../public/texturas/CREDITOS.md', import.meta.url), 'utf8')
    let comAmbiente = 0
    for (const [id, c] of Object.entries(world.cities)) {
      const amb = c.map.ambiente
      if (!amb) continue
      comAmbiente++
      const cores = [amb.ceu?.fundoDia, amb.ceu?.fundoNoite, amb.luz?.corSol, amb.luz?.ceuHemi, amb.luz?.chaoHemi, amb.luz?.corNevoa, amb.luz?.corAO]
      for (const cor of cores) if (cor !== undefined) expect(cor, `${id}: cor ${cor}`).toMatch(/^#[0-9a-f]{6}$/i)
      const numeros = [amb.ceu?.turbidity, amb.ceu?.rayleigh, amb.ceu?.mieCoefficient, amb.ceu?.mieDirectionalG, amb.ceu?.intensidadeAmbiente,
        amb.luz?.elevacao, amb.luz?.azimute, amb.luz?.intensidadeSol, amb.luz?.intensidadeHemi, amb.luz?.densidadeNevoa, amb.luz?.exposicao, amb.luz?.peso, amb.luz?.intensidadeAO]
      for (const n of numeros) if (n !== undefined) expect(Number.isFinite(n), `${id}: número ${n}`).toBe(true)
      if (amb.luz?.peso !== undefined) { expect(amb.luz.peso).toBeGreaterThanOrEqual(0); expect(amb.luz.peso).toBeLessThanOrEqual(1) }
      if (amb.chao) {
        const nome = amb.chao.replace(/^\/+/, '').replace(/^texturas\//, '')
        const arq = new URL(`../../public/texturas/${nome}`, import.meta.url)
        expect(existsSync(arq), `${id}: chão ${nome}`).toBe(true)
        const sha = createHash('sha256').update(readFileSync(arq)).digest('hex')
        const linha = creditos.split('\n').find(l => l.startsWith(`| ${nome} |`))
        expect(linha, `${id}: ${nome} em CREDITOS.md`).toBeTruthy()
        expect(linha).toContain(sha)
        expect(linha).toContain('CC0')
        expect(linha).toMatch(/polyhaven\.com|ambientcg\.com/)
      }
    }
    expect(comAmbiente).toBeGreaterThanOrEqual(5) // Freiburg, Strasbourg, Kyoto, Xi'an e Cairo hoje; o contrato vale para as próximas
  })
})

describe('descarte do ambiente na troca de cidade em página (#595)', () => {
  it('montarAmbiente expõe dispose() que libera composer, passes e PMREM (fora do grafo da cena)', () => {
    const { amb } = montar()
    expect(typeof amb.dispose).toBe('function')
    amb.dispose()
    // o que descartarArvore(scene) NÃO alcança: alvos do composer, passes de AO/bloom/saída e o gerador PMREM
    expect(reg.descartes).toContain('composer')
    expect(reg.descartes).toContain('pmrem')
    expect(reg.descartes).toContain('ao')
    expect(reg.descartes).toContain('bloom')
    expect(reg.descartes).toContain('smaa')
    expect(reg.descartes).toContain('output')
  })
})
