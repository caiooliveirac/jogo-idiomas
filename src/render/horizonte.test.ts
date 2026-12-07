import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { montarHorizonte, ocupado, perfilCrista } from './horizonte.ts'

describe('horizonte de Freiburg', () => {
  const rua = new THREE.Group()
  const h = montarHorizonte(freiburgMapa, rua)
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

  it('Floresta Negra alta a leste, planície do Reno baixa a oeste, Schlossberg o ponto mais alto da frente', () => {
    const leste = perfilCrista(0.3, 0), oeste = perfilCrista(Math.PI, 0)
    expect(leste).toBeGreaterThan(oeste * 2)
    const pico = perfilCrista(5.95, 0)
    for (let a = 0; a < Math.PI * 2; a += 0.05) expect(perfilCrista(a, 0)).toBeLessThanOrEqual(pico + 0.01)
    // crista de trás sobe acima da da frente em algum trecho (camadas visíveis)
    expect([...Array(60)].some((_, i) => perfilCrista(i / 10, 2) > perfilCrista(i / 10, 0) + 3)).toBe(true)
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

describe('horizonte fora da Europa', () => {
  it("estilo 'china' (Xi'an): nenhum casario europeu pintado ao fundo", () => {
    const rua = new THREE.Group()
    const h = montarHorizonte({ ...freiburgMapa, estilo: 'china' }, rua, false)
    expect(h.casas).toBe(0)
    expect(rua.getObjectByName('casario-de-fundo')).toBeUndefined()
    expect(rua.getObjectByName('telhados-ao-longe')).toBeUndefined()
    expect(rua.getObjectByName('schlossbergturm')).toBeUndefined()
    expect(rua.getObjectByName('campo')).toBeDefined()
  })
  it("estilo 'europa' explícito continua com o casario", () => {
    const rua = new THREE.Group()
    expect(montarHorizonte({ ...freiburgMapa, estilo: 'europa' }, rua, false).casas).toBeGreaterThan(200)
    expect(rua.getObjectByName('casario-de-fundo')).toBeDefined()
  })
})
