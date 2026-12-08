import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { cairoMapa } from '../content/cairo-mapa.ts'
import { xianMapa } from '../content/xian-mapa.ts'
import { anguloDeAzimute, montarHorizonte, ocupado, PALETA_HORIZONTE, perfilCrista } from './horizonte.ts'
import { horizonteDoMapa } from './pacote.ts'

describe('horizonte de Freiburg (cristas e marco declarados no pacote)', () => {
  const rua = new THREE.Group()
  const h = montarHorizonte(freiburgMapa, rua)
  const horiz = horizonteDoMapa(freiburgMapa)!
  const angMarco = anguloDeAzimute(horiz.marco!.azimute)
  const telhados = rua.getObjectByName('telhados-ao-longe') as THREE.Mesh

  it('a cidade continua além da borda: casario e árvores ao longe, com poucas chamadas', () => {
    expect(h.casas).toBeGreaterThan(200)
    expect(h.arvores).toBeGreaterThan(30)
    let malhas = 0
    rua.traverse(o => { if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints) malhas++ })
    expect(malhas).toBeLessThanOrEqual(8)
  })

  it('nenhuma casa de fundo entra no chão da cidade nem em cima do que o mapa desenha', () => {
    const b = freiburgMapa.bounds, cheio = ocupado(freiburgMapa)
    const p = telhados.geometry.attributes.position
    for (let i = 0; i < p.count; i += 7) {
      const x = p.getX(i), z = p.getZ(i)
      const dentro = x > b.minX - 9 && x < b.maxX + 9 && z > b.minZ - 9 && z < b.maxZ + 9
      expect(dentro, `vértice em ${x.toFixed(1)},${z.toFixed(1)}`).toBe(false)
      expect(cheio(x, z, 0)).toBe(false)
    }
  })

  it('casas de fundo têm fachada pintada sorteada, não parede lisa', () => {
    const uv = telhados.geometry.attributes.uv
    expect(uv).toBeDefined()
    expect((telhados.material as THREE.MeshLambertMaterial).map).toBeTruthy()
    const fachadas = new Set<number>()
    for (let i = 0; i < uv.count; i++) if (uv.getY(i) > 0.3) fachadas.add(Math.min(7, Math.floor(uv.getX(i) * 8)))
    expect(fachadas.size).toBe(8)
  })

  it('Floresta Negra alta a leste, planície do Reno baixa a oeste, marco declarado o ponto mais alto da frente', () => {
    const leste = perfilCrista(0.3, 0, horiz), oeste = perfilCrista(Math.PI, 0, horiz)
    expect(leste).toBeGreaterThan(oeste * 2)
    const topo = perfilCrista(angMarco, 0, horiz)
    // o perfil de fundo inclina o topo do marco em centímetros; a tolerância cobre só essa inclinação
    for (let a = 0; a < Math.PI * 2; a += 0.05) expect(perfilCrista(a, 0, horiz)).toBeLessThanOrEqual(topo + 0.15)
    // crista de trás sobe acima da da frente em algum trecho (camadas visíveis)
    expect([...Array(60)].some((_, i) => perfilCrista(i / 10, 2, horiz) > perfilCrista(i / 10, 0, horiz) + 3)).toBe(true)
  })

  it('sem marco declarado a crista da frente não tem o morro colado (cidade genérica)', () => {
    const comMarco = perfilCrista(angMarco, 0, horiz)
    const semMarco = perfilCrista(angMarco, 0)
    expect(comMarco).toBeGreaterThan(semMarco + 20)
  })

  it('a torre do marco aparece só quando o pacote declara marco.torre', () => {
    expect(rua.getObjectByName('torre-horizonte')).toBeTruthy()
    // Strasbourg declara marco (Grand Ballon · Vosges) sem torre: nenhum mirante de aço nos Vosges.
    const semTorre = new THREE.Group()
    montarHorizonte(strasbourgMapa, semTorre)
    expect(semTorre.getObjectByName('torre-horizonte')).toBeUndefined()
    // Sem a declaração `torre` no marco de Freiburg, a torre some: é o pacote que manda.
    const semFlag = new THREE.Group()
    montarHorizonte({ ...freiburgMapa, horizonte: { ...horiz, marco: { ...horiz.marco!, torre: false } } }, semFlag)
    expect(semFlag.getObjectByName('torre-horizonte')).toBeUndefined()
  })

  it('à noite os morros viram silhueta e as estrelas aparecem', () => {
    h.aplicar('#e6d6bd', 0)
    const crista = rua.getObjectByName('crista-0') as THREE.Mesh
    const dia = (crista.material as THREE.MeshBasicMaterial).color.getHSL({ h: 0, s: 0, l: 0 }).l
    const estrelas = rua.getObjectByName('estrelas') as THREE.Points
    expect((estrelas.material as THREE.PointsMaterial).opacity).toBe(0)
    h.aplicar('#26304a', 1)
    const noite = (crista.material as THREE.MeshBasicMaterial).color.getHSL({ h: 0, s: 0, l: 0 }).l
    expect(noite).toBeLessThan(dia * 0.6)
    expect((estrelas.material as THREE.PointsMaterial).opacity).toBeGreaterThan(0.8)
  })
})

describe('horizonte por estilo de cidade (sem if por cidade)', () => {
  const corCampo = (rua: THREE.Object3D) => ((rua.getObjectByName('campo') as THREE.Mesh).material as THREE.MeshLambertMaterial).color.getHexString()
  const corCrista = (rua: THREE.Object3D) => ((rua.getObjectByName('crista-0') as THREE.Mesh).material as THREE.MeshBasicMaterial).color.getHexString()

  it('estilo egito (Cairo) não recebe o casario europeu de fundo; Freiburg e Strasbourg continuam recebendo', () => {
    const cairo = new THREE.Group()
    montarHorizonte(cairoMapa, cairo)
    expect(cairo.getObjectByName('casario-de-fundo')).toBeUndefined()
    expect(cairo.getObjectByName('telhados-ao-longe')).toBeUndefined()
    expect(cairo.getObjectByName('campo')).toBeTruthy()
    for (const m of [freiburgMapa, strasbourgMapa]) {
      const rua = new THREE.Group()
      montarHorizonte(m, rua)
      expect(rua.getObjectByName('casario-de-fundo')).toBeTruthy()
    }
    const kyoto = new THREE.Group()
    montarHorizonte(kyotoMapa, kyoto)
    expect(kyoto.getObjectByName('casario-de-fundo')).toBeUndefined()
  })

  it('Cairo: campo e morros em areia/ocre; cada cidade usa a cor de crista declarada no pacote', () => {
    const cairo = new THREE.Group(), freiburg = new THREE.Group(), kyoto = new THREE.Group(), stras = new THREE.Group()
    const hc = montarHorizonte(cairoMapa, cairo)
    const hf = montarHorizonte(freiburgMapa, freiburg)
    const hk = montarHorizonte(kyotoMapa, kyoto)
    const hs = montarHorizonte(strasbourgMapa, stras)
    for (const h of [hc, hf, hk, hs]) h.aplicar('#d8e4ee', 0)
    expect(corCampo(cairo)).toBe(new THREE.Color(PALETA_HORIZONTE.egito.campo).getHexString())
    for (const rua of [freiburg, kyoto, stras]) expect(corCampo(rua)).toBe('7d8a5c')
    // areia: vermelho acima do verde acima do azul; o verde de Freiburg não
    const areia = new THREE.Color('#' + corCrista(cairo)), verde = new THREE.Color('#' + corCrista(freiburg))
    expect(areia.r).toBeGreaterThan(areia.g)
    expect(areia.g).toBeGreaterThan(areia.b)
    expect(verde.g).toBeGreaterThan(verde.r)
    // t2 (#620): todas as cidades declaram horizonte; cada crista usa a cor do próprio pacote,
    // com a névoa do dia (lerp 0.18), não a paleta padrão por estilo.
    const pares = [['freiburg', freiburg, freiburgMapa], ['kyoto', kyoto, kyotoMapa], ['strasbourg', stras, strasbourgMapa], ['cairo', cairo, cairoMapa]] as const
    for (const [nome, rua, mapa] of pares) {
      const declarada = new THREE.Color(mapa.horizonte!.cristas[0].cor).lerp(new THREE.Color('#d8e4ee'), 0.18)
      expect(corCrista(rua), nome).toBe(declarada.getHexString())
    }
    expect(corCrista(kyoto)).not.toBe(corCrista(stras))
  })

  it("estilo 'china' (Xi'an): nenhum casario europeu pintado ao fundo nem torre", () => {
    const rua = new THREE.Group()
    const h = montarHorizonte(xianMapa, rua)
    expect(h.casas).toBe(0)
    expect(rua.getObjectByName('casario-de-fundo')).toBeUndefined()
    expect(rua.getObjectByName('telhados-ao-longe')).toBeUndefined()
    expect(rua.getObjectByName('torre-horizonte')).toBeUndefined()
    expect(rua.getObjectByName('campo')).toBeDefined()
  })

  it('cor de crista declarada no pacote sobrescreve a do estilo', () => {
    const rua = new THREE.Group()
    const horiz = freiburgMapa.horizonte!
    const mapa = { ...freiburgMapa, horizonte: { ...horiz, cristas: horiz.cristas.map((c, i) => i === 0 ? { ...c, cor: '#123456' } : c) } }
    const h = montarHorizonte(mapa, rua)
    h.aplicar('#d8e4ee', 0)
    const esperada = new THREE.Color('#123456').lerp(new THREE.Color('#d8e4ee'), 0.18)
    expect(corCrista(rua)).toBe(esperada.getHexString())
    expect(corCampo(rua)).toBe('7d8a5c')
  })
})
