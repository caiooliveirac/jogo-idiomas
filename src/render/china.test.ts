import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildingSolids, streetSide, type Side } from '../core/entrada.ts'
import { escala, wallHeight } from '../core/escala.ts'
import { isBlocked, type Box, type MapData } from '../core/map.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { lojaXian, mesquitaXian, paifang, quiosque, telhadoChines, telhadoOctogonal, torreTambor } from './china.ts'

const montar = (fn: (b: Box, g: THREE.Group) => void, b: Box) => { const g = new THREE.Group(); fn(b, g); g.updateMatrixWorld(true); return g }
const caixa = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g)
const porNome = (g: THREE.Object3D, nome: string) => { const r: THREE.Object3D[] = []; g.traverse(o => { if (o.name === nome) r.push(o) }); return r }

/** Caixas (mundo) de cada malha e de cada instância, para medir vãos livres. */
function pecas(g: THREE.Object3D): THREE.Box3[] {
  const r: THREE.Box3[] = [], m = new THREE.Matrix4()
  g.updateMatrixWorld(true)
  g.traverse(o => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    const inst = o as THREE.InstancedMesh
    if (inst.isInstancedMesh) {
      for (let i = 0; i < inst.count; i++) {
        inst.getMatrixAt(i, m)
        r.push(mesh.geometry.boundingBox!.clone().applyMatrix4(m.premultiply(inst.matrixWorld)))
      }
    } else r.push(mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld))
  })
  return r
}

describe("arquitetura chinesa de Xi'an (greybox)", () => {
  it('telhado chinês: beiral largo além da parede, pontas de canto e cumeeira acima da altura pedida', () => {
    const t = telhadoChines(10, 6, 2.2, undefined, 1.2)
    const bb = caixa(t)
    expect(bb.max.x - bb.min.x).toBeGreaterThan(10 + 2)
    expect(bb.max.z - bb.min.z).toBeGreaterThan(6 + 2)
    expect(bb.max.y).toBeGreaterThan(2.2)
    // silhueta côncava: saia aberta embaixo e corpo mais íngreme em cima (dois troncos)
    const troncos = t.children.filter(o => (o as THREE.Mesh).geometry instanceof THREE.CylinderGeometry)
    expect(troncos).toHaveLength(2)
    const [saia, topo] = troncos.map(o => (o as THREE.Mesh).geometry as THREE.CylinderGeometry)
    expect(saia.parameters.radiusTop).toBeCloseTo(topo.parameters.radiusBottom)
    expect(topo.parameters.radiusTop).toBeLessThan(saia.parameters.radiusTop)
  })

  it('Torre do Tambor (鼓楼): pavilhão de dois telhados bem acima da base de tijolo', () => {
    const b: Box = { x: 0, z: -60, w: 18, d: 14, h: 8, color: '#7d807d', kind: 'torre-tambor', name: 'Gulou' }
    const g = montar(torreTambor, b)
    expect(porNome(g, 'telhado-chines')).toHaveLength(2)
    expect(caixa(g).max.y).toBeGreaterThan(wallHeight(b) + 7)
    // os dois telhados escalonados: o de cima mais alto e mais estreito
    const [t1, t2] = porNome(g, 'telhado-chines').map(caixa).sort((a, c) => a.min.y - c.min.y)
    expect(t1.min.y).toBeGreaterThanOrEqual(wallHeight(b))
    expect(t2.min.y).toBeGreaterThan(t1.min.y)
    expect(t2.max.x - t2.min.x).toBeLessThan(t1.max.x - t1.min.x)
  })

  it('Mesquita 省心楼: pavilhão octogonal de três beirais e pináculo dourado, sem cúpula', () => {
    const b: Box = { x: 12, z: -20, w: 16, d: 20, h: 4.5, color: '#7d807d', kind: 'mesquita', name: 'Huajuexiang', entry: 'west' }
    const g = montar(mesquitaXian, b)
    const beirais = porNome(g, 'beiral-octogonal')
    expect(beirais).toHaveLength(3)
    const ys = beirais.map(o => caixa(o).min.y)
    expect([...ys].sort((a, c) => a - c)).toEqual(ys) // empilhados de baixo para cima
    expect(Math.min(...ys)).toBeGreaterThan(wallHeight(b))
    const larguras = beirais.map(o => { const c = caixa(o); return c.max.x - c.min.x })
    expect(larguras[1]).toBeLessThan(larguras[0])
    expect(larguras[2]).toBeLessThan(larguras[1])
    const [pin] = porNome(g, 'pinaculo')
    expect(pin).toBeDefined()
    expect(caixa(pin).max.y).toBeCloseTo(caixa(g).max.y, 3) // o ponto mais alto é o pináculo
    expect(caixa(g).max.y).toBeGreaterThan(wallHeight(b) + 8)
    // nada de cúpula árabe: nenhuma esfera maior que o ornamento do pináculo
    g.traverse(o => {
      const geo = (o as THREE.Mesh).geometry
      if (geo instanceof THREE.SphereGeometry) expect(geo.parameters.radius).toBeLessThan(0.5)
    })
    // portal na fachada da rua (oeste): telhado chinês do lado de fora do muro
    const portal = porNome(g, 'telhado-chines').map(caixa)
    expect(portal).toHaveLength(1)
    expect(portal[0].min.x).toBeLessThan(b.x - b.w / 2)
  })

  it('paifang (牌坊): dois pilares transitáveis, vão central livre até acima da cabeça', () => {
    const b: Box = { x: 0, z: 30, w: 7, d: 0.9, h: 5.5, color: '#a92c24', kind: 'paifang' }
    const solidos = buildingSolids(b)
    expect(solidos).toHaveLength(2)
    const mapa: MapData = { ...freiburgMapa, estilo: 'china', boxes: [b], props: [], water: [], canais: undefined }
    expect(isBlocked(mapa, { x: 0, z: 30 })).toBe(false)
    expect(isBlocked(mapa, { x: 1.4, z: 30 })).toBe(false)
    for (const s of solidos) expect(isBlocked(mapa, { x: s.x, z: s.z })).toBe(true)
    const g = montar(paifang, b)
    expect(caixa(g).max.y).toBeGreaterThan(wallHeight(b))
    const passagem = new THREE.Box3(new THREE.Vector3(-1.2, 0, 29.6), new THREE.Vector3(1.2, 2.6, 30.4))
    expect(pecas(g).filter(p => p.intersectsBox(passagem))).toEqual([])
    // também no eixo z
    const bz: Box = { x: 0, z: 0, w: 0.9, d: 7, h: 5.5, color: '#a92c24', kind: 'paifang' }
    expect(buildingSolids(bz).every(s => s.x === 0 && Math.abs(s.z) > 2)).toBe(true)
  })

  it.each<Side>(['north', 'south', 'east', 'west'])('casa-loja de Beiyuanmen com entrada %s: fachada na rua e porta livre', lado => {
    const b: Box = { x: 3, z: -4, w: 10, d: 7, floors: 2, color: '#7d807d', kind: 'loja-xian', entry: lado }
    const g = montar(lojaXian, b)
    expect(g.children.length).toBeGreaterThanOrEqual(3) // fachada instanciada + 2 lanternas
    const s = streetSide(b)
    expect(s).toBe(lado)
    const n = { south: [0, 1], north: [0, -1], east: [1, 0], west: [-1, 0] }[s]
    const meiaFundo = n[0] ? b.w / 2 : b.d / 2
    // vão da porta (largura de porta, até a altura de porta) logo diante da fachada fica livre
    const cx = b.x + n[0] * (meiaFundo + 0.1), cz = b.z + n[1] * (meiaFundo + 0.1)
    const meia = escala.porta.largura / 2
    const vao = new THREE.Box3(
      new THREE.Vector3(cx - (n[0] ? 0.08 : meia), 0.6, cz - (n[1] ? 0.08 : meia)),
      new THREE.Vector3(cx + (n[0] ? 0.08 : meia), escala.porta.altura, cz + (n[1] ? 0.08 : meia)))
    expect(pecas(g).filter(p => p.intersectsBox(vao))).toEqual([])
    // e a fachada está mesmo desse lado: há peças coladas na face da rua
    const face = new THREE.Box3(
      new THREE.Vector3(cx - (n[0] ? 0.3 : b.w), 0, cz - (n[1] ? 0.3 : b.d)),
      new THREE.Vector3(cx + (n[0] ? 0.3 : b.w), wallHeight(b), cz + (n[1] ? 0.3 : b.d)))
    expect(pecas(g).filter(p => p.intersectsBox(face)).length).toBeGreaterThan(5)
  })

  it('quiosque: balcão, pilares e telhado chinês acima da altura da caixa', () => {
    const b: Box = { x: -5, z: 8, w: 3, d: 2.2, h: 2.8, color: '#7d807d', kind: 'quiosque' }
    const g = montar(quiosque, b)
    expect(porNome(g, 'telhado-chines')).toHaveLength(1)
    expect(caixa(g).max.y).toBeGreaterThan(b.h!)
  })

  it('beiral octogonal fechado termina em ponta', () => {
    const t = telhadoOctogonal(2, 2, undefined, 0.8, true)
    const geos = t.children.map(o => (o as THREE.Mesh).geometry).filter((g): g is THREE.CylinderGeometry => g instanceof THREE.CylinderGeometry)
    expect(Math.min(...geos.map(g => g.parameters.radiusTop))).toBeLessThan(0.1)
    expect(geos.every(g => g.parameters.radialSegments === 8)).toBe(true)
  })

  it('frente explícita manda na fachada: fileira oeste da Beiyuanmen olha para a rua (+x), não para o vizinho', () => {
    // w > d e z > 0 fariam streetSide palpitar 'north'; a frente '+x' do mapa é que vale
    const b: Box = { x: -8.5, z: 25.5, w: 8, d: 7, floors: 2, color: '#7d807d', kind: 'loja-xian', frente: '+x' }
    expect(streetSide(b)).toBe('north') // o palpite que escondia a fachada entre os vizinhos
    const g = montar(lojaXian, b)
    const lanternas = g.children.filter(o => o.type === 'Group')
    expect(lanternas).toHaveLength(2)
    for (const l of lanternas) {
      expect(l.position.x).toBeGreaterThan(b.x + b.w / 2) // além da face leste, que dá para a rua
      expect(Math.abs(l.position.z - b.z)).toBeLessThan(b.d / 2)
    }
  })

  it('casario e bocas da viela em xian-mapa: toda frente explícita tem lanternas desse lado', async () => {
    const { xianMapa } = await import('../content/xian-mapa.ts')
    const comFrente = xianMapa.boxes.filter(b => b.kind === 'loja-xian' && !b.name && b.frente)
    expect(comFrente.length).toBeGreaterThanOrEqual(15) // 7 oeste + 6 leste + 2 bocas da viela
    const n = { '+x': [1, 0], '-x': [-1, 0], '+z': [0, 1], '-z': [0, -1] } as const
    for (const b of comFrente) {
      const [nx, nz] = n[b.frente!]
      const g = montar(lojaXian, b)
      const lanternas = g.children.filter(o => o.type === 'Group')
      expect(lanternas, JSON.stringify(b)).toHaveLength(2)
      for (const l of lanternas) {
        const proj = (l.position.x - b.x) * nx + (l.position.z - b.z) * nz
        expect(proj, `${b.frente} em (${b.x}, ${b.z})`).toBeGreaterThan(0)
      }
    }
  })
})
