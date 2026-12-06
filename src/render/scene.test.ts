import { expect, it } from 'vitest'
import * as THREE from 'three'
import { world } from '../content/world.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { cityOrderProps } from '../core/encomendas.ts'
import { person } from './person.ts'
import { facade } from './facade.ts'
import { estimateSceneStats } from './scene.ts'

it('estimativa conta meshes, não janelas instanciadas; inclui personagens articulados e móveis', () => {
  const { content, map } = world.cities.freiburg
  const count = (obj: THREE.Object3D) => {
    let n = 0
    obj.traverseVisible(o => { if ((o as THREE.Mesh).isMesh) n++ })
    return n
  }
  const bare = { ...map, boxes: [], props: [], stations: [], water: [], branchOk: [], branchWrong: [], street: undefined }
  const city = { ...content, lostItem: undefined, npcs: [] }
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
  const props = cityOrderProps(ORDERS, content, map)
  expect(estimateSceneStats(map, content, props).meshCount).toBeGreaterThan(estimateSceneStats(map, content).meshCount)
})
