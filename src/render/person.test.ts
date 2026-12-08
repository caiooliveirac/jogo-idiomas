// Prova sem navegador da variedade procedural dos bonecos (#592): sementes diferentes dão peles,
// cabelos, calças, calçados, larguras de tronco e acessórios distinguíveis; sem semente, o boneco
// é exatamente o de antes. Tudo com as geometrias e materiais compartilhados (orçamento mobile).
import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { person } from './person.ts'

interface Assinatura { cores: string[]; tronco: number; meshes: number; geoms: number; mats: number[] }
function assinatura(p: ReturnType<typeof person>): Assinatura {
  const cores = new Set<string>(), geoms = new Set<string>(), mats = new Set<number>()
  let tronco = 0, meshes = 0
  p.mesh.traverse(o => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    meshes++
    const mat = m.material as THREE.MeshStandardMaterial
    cores.add(mat.color.getHexString())
    geoms.add(m.geometry.uuid)
    mats.add(mat.id)
    // o tronco é o cone (taper) na altura 1,20
    if (Math.abs(m.position.y - 1.2) < 1e-6 && m.geometry.type === 'CylinderGeometry') tronco = m.scale.x
  })
  return { cores: [...cores].sort(), tronco, meshes, geoms: geoms.size, mats: [...mats] }
}
const chave = (a: Assinatura) => `${a.cores.join(',')}|${a.tronco.toFixed(5)}|${a.meshes}`

describe('person(): bonecos procedurais distinguíveis por semente (#592)', () => {
  it('sem estilo, o boneco é o legado: mesmas cores fixas, sem acessórios, mesma silhueta', () => {
    const a = assinatura(person('#386d88'))
    const b = assinatura(person('#386d88', 1, undefined))
    expect(chave(a)).toBe(chave(b))
    for (const cor of ['dca780', '49372d', '414853', '503b31']) expect(a.cores).toContain(cor)
    expect(a.tronco).toBeCloseTo(0.215, 5)
    const comAvental = assinatura(person('#386d88', 1, '#efe2c4'))
    expect(comAvental.meshes).toBe(a.meshes + 1)
  })

  it('40 sementes dão ≥ 20 combinações distintas; vizinhos consecutivos diferem; mesma semente repete', () => {
    const ass = Array.from({ length: 40 }, (_, s) => assinatura(person('#386d88', 1, undefined, s + 1)))
    expect(new Set(ass.map(chave)).size).toBeGreaterThanOrEqual(20)
    for (let i = 1; i < ass.length; i++) expect(chave(ass[i]), `semente ${i} × ${i + 1}`).not.toBe(chave(ass[i - 1]))
    expect(chave(assinatura(person('#386d88', 1, undefined, 9)))).toBe(chave(ass[8]))
  })

  it('pele, cabelo, calça e calçado variam entre sementes (≥ 3 tons de cada)', () => {
    const peles = new Set<string>(), cabelos = new Set<string>(), calcas = new Set<string>(), calcados = new Set<string>()
    const peleOp = ['f2c9a0', 'dca780', 'c68863', '8d5a3b', '5c3a24']
    const cabeloOp = ['49372d', '2b2118', '6b4a2f', '8a6a3a', 'b5893f', '7a7a7a']
    const calcaOp = ['414853', '3d405b', '5a4632', '2f3e46', '6d597a']
    const bootsOp = ['503b31', '2b2d42', '3a3a3a', '6b4329']
    for (let s = 1; s <= 60; s++) {
      const p = person('#386d88', 1, undefined, s)
      const cores = new Set<string>()
      p.mesh.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) cores.add((m.material as THREE.MeshStandardMaterial).color.getHexString()) })
      for (const c of cores) {
        if (peleOp.includes(c)) peles.add(c)
        if (cabeloOp.includes(c)) cabelos.add(c)
        if (calcaOp.includes(c)) calcas.add(c)
        if (bootsOp.includes(c)) calcados.add(c)
      }
    }
    expect(peles.size).toBeGreaterThanOrEqual(4)
    expect(cabelos.size).toBeGreaterThanOrEqual(4)
    expect(calcas.size).toBeGreaterThanOrEqual(4)
    expect(calcados.size).toBeGreaterThanOrEqual(3)
  })

  it('largura do tronco varia em faixa segura e os pés continuam no chão', () => {
    const larguras = new Set<number>()
    for (let s = 1; s <= 40; s++) {
      const p = person('#386d88', 1, undefined, s)
      const a = assinatura(p)
      expect(a.tronco).toBeGreaterThanOrEqual(0.215 * 0.9 - 1e-6)
      expect(a.tronco).toBeLessThanOrEqual(0.215 * 1.14 + 1e-6)
      larguras.add(Number(a.tronco.toFixed(4)))
      // parado: a sola do pé fica em y = 0 (a escala da raiz não tira o pé do chão)
      for (let i = 0; i < 3; i++) p.stride(0, 1 / 30)
      p.mesh.updateMatrixWorld(true)
      for (const foot of p.feet) {
        const box = new THREE.Box3().setFromObject(foot)
        expect(Math.abs(box.min.y), `semente ${s}`).toBeLessThanOrEqual(0.02)
      }
    }
    expect(larguras.size).toBeGreaterThanOrEqual(10)
  })

  it('acessórios são opcionais e limitados; geometrias e materiais compartilhados (custo mobile)', () => {
    const base = assinatura(person('#386d88')).meshes
    let comExtra = 0
    const materiais = new Set<number>()
    const geometrias = new Set<string>()
    for (let s = 1; s <= 60; s++) {
      const p = person('#386d88', 1, undefined, s)
      const a = assinatura(p)
      // chapéu (2 malhas) + mochila + lenço + bolsa + coque: no máximo 6 malhas a mais
      expect(a.meshes).toBeLessThanOrEqual(base + 6)
      if (a.meshes > base) comExtra++
      expect(a.geoms).toBeLessThanOrEqual(2) // só a esfera e o cone compartilhados
      for (const id of a.mats) materiais.add(id)
      p.mesh.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) geometrias.add(m.geometry.uuid) })
    }
    expect(comExtra).toBeGreaterThanOrEqual(10) // acessórios aparecem, mas não em todo mundo
    expect(comExtra).toBeLessThan(60)
    expect(geometrias.size).toBeLessThanOrEqual(2)
    // palette compartilhada: 60 bonecos não criam 60× materiais (pele+cabelo+calça+calçado+extra+cinto+camisa)
    expect(materiais.size).toBeLessThanOrEqual(30)
  })
})
