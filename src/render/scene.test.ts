import { expect, it } from 'vitest'
import * as THREE from 'three'
import { world } from '../content/world.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { cityOrderProps } from '../core/encomendas.ts'
import { person } from './person.ts'
import { facade } from './facade.ts'
import { accordionCase, accordionCasePositions, estimateSceneStats } from './scene.ts'

it('estimativa conta meshes, não janelas instanciadas; inclui personagens articulados, móveis, mosaicos, canais e estojo', () => {
  const { content, map } = world.cities.freiburg
  const count = (obj: THREE.Object3D) => {
    let n = 0
    obj.traverseVisible(o => { if ((o as THREE.Mesh).isMesh) n++ })
    return n
  }
  const bare = {
    ...map,
    boxes: [], props: [], stations: [], water: [], branchOk: [], branchWrong: [],
    street: undefined, mosaicos: undefined, canais: undefined, enfeites: undefined,
  }
  const city = { ...content, lostItem: undefined, npcs: [], spots: undefined }
  const base = estimateSceneStats(bare, city).meshCount
  expect(base).toBe(1 + count(person('#fff').mesh) + 2)
  const npc = content.npcs[0]
  expect(estimateSceneStats(bare, { ...city, npcs: [npc] }).meshCount - base)
    .toBe(count(person(npc.color, npc.scale, npc.apron).mesh) + (npc.work ? 1 : 0))
  for (const box of [{ x: 0, z: 0, w: 8, d: 8, color: '#fff', kind: 'casa' as const, floors: 3 },
    { x: 0, z: 0, w: 8, d: 8, color: '#fff', kind: 'casa' as const, h: 9 }]) {
    const group = new THREE.Group()
    facade(box, group, false)
    expect(estimateSceneStats({ ...bare, boxes: [box] }, city).meshCount - base).toBe(2 + count(group))
  }
  expect(estimateSceneStats({ ...bare, mosaicos: map.mosaicos }, city).meshCount - base).toBe(map.mosaicos?.length ?? 0)
  expect(estimateSceneStats({ ...bare, props: [{ x: 12.5, z: 19.6, kind: 'estojo' }] }, city).meshCount - base)
    .toBe(count(accordionCase(12.5, 19.6)))
  const props = cityOrderProps(ORDERS, content, map)
  expect(estimateSceneStats(map, content, props).meshCount).toBeGreaterThan(estimateSceneStats(map, content).meshCount)
})

it('instancia um único estojo mesmo com prop e spot e não sobrepõe fachadas, Ill ou balcão', () => {
  const positions = accordionCasePositions(strasbourgMapa, strasbourg)
  expect(positions).toEqual([{ x: 12.5, z: 19.6 }])
  const prop = strasbourgMapa.props.find(p => p.kind === 'estojo')!
  expect(accordionCasePositions({ ...strasbourgMapa, props: [...strasbourgMapa.props, prop] }, strasbourg)).toEqual(positions)
  expect(accordionCasePositions({ ...strasbourgMapa, props: [] }, strasbourg)).toEqual(positions)
  const bounds = new THREE.Box3().setFromObject(accordionCase(positions[0].x, positions[0].z))
  expect(bounds.min.y).toBeCloseTo(0)
  expect(bounds.max.y).toBeLessThan(1.3)
  // A canaleta renderizada inclui borda de 0,75 m de largura.
  expect(bounds.max.z).toBeLessThan(21 - 0.75 / 2)
  for (const b of strasbourgMapa.boxes) {
    const footprint = new THREE.Box3(new THREE.Vector3(b.x - b.w / 2, 0, b.z - b.d / 2), new THREE.Vector3(b.x + b.w / 2, 30, b.z + b.d / 2))
    expect(bounds.intersectsBox(footprint)).toBe(false)
  }
  for (const p of cityOrderProps(ORDERS, strasbourg, strasbourgMapa)) {
    const counter = new THREE.Box3(new THREE.Vector3(p.renderAt.x - 1.1, 0, p.renderAt.z - 1.1), new THREE.Vector3(p.renderAt.x + 1.1, 2.2, p.renderAt.z + 1.1))
    expect(bounds.intersectsBox(counter)).toBe(false)
  }
})
