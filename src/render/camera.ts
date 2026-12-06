import * as THREE from 'three'
import type { MapData } from '../core/map.ts'
import type { Vec } from '../core/types.ts'

export function streetCamera(map: MapData) {
  const camera = new THREE.PerspectiveCamera(54, 1, 0.07, 240)
  const start = map.anchors.start, shop = map.anchors.hug
  let yaw = Math.atan2(shop.x - start.x, shop.z - start.z), pitch = 0.21
  let reach = 3.85, manualFor = 0
  const solids: THREE.Box3[] = []
  const volume = (x: number, z: number, w: number, d: number, bottom: number, top: number) =>
    solids.push(new THREE.Box3(new THREE.Vector3(x - w / 2 - 0.16, bottom, z - d / 2 - 0.16),
      new THREE.Vector3(x + w / 2 + 0.16, top, z + d / 2 + 0.16)))
  for (const b of map.boxes) volume(b.x, b.z, b.w, b.d, 0, b.h + 0.3)
  for (const p of map.props) {
    if (p.kind === 'arvore') volume(p.x, p.z, 2.7, 2.7, 1.9, 4.8)
    if (p.kind === 'fonte') volume(p.x, p.z, 0.52, 0.52, 0, 2.6)
  }
  for (const s of map.stations ?? []) volume(s.at.x - 1.2, s.at.z, 2.2, 1.6, 0, 2.6)
  const pivot = new THREE.Vector3(), dir = new THREE.Vector3(), point = new THREE.Vector3()
  const ray = new THREE.Ray(), goal = new THREE.Vector3()
  return {
    camera,
    orbit(dx: number, dy: number) {
      yaw += dx * 0.006
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.005, -0.70, 0.96)
      manualFor = 2
    },
    movement(right: number, forward: number): Vec {
      return { x: Math.sin(yaw) * forward - Math.cos(yaw) * right, z: Math.cos(yaw) * forward + Math.sin(yaw) * right }
    },
    follow(pos: Vec, heading: number, autoTurn: boolean, dt: number) {
      manualFor = Math.max(0, manualFor - dt)
      if (autoTurn && manualFor === 0) {
        const angle = heading - yaw
        yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-3.5 * dt))
      }
      const sin = Math.sin(yaw), cos = Math.cos(yaw)
      pivot.set(pos.x, 1.48, pos.z)
      dir.set(-sin * Math.cos(pitch) - cos * 0.10, Math.sin(pitch), -cos * Math.cos(pitch) + sin * 0.10).normalize()
      // Encurta o braço junto à parede; recupera a distância suavemente ao sair.
      ray.set(pivot, dir)
      let limit = camera.aspect < 0.8 ? 4.25 : 3.85
      if (dir.y < 0) limit = Math.min(limit, (0.19 - pivot.y) / dir.y)
      for (const solid of solids) {
        if (solid.containsPoint(pivot)) { limit = 0; break }
        if (ray.intersectBox(solid, point)) limit = Math.min(limit, Math.max(0, point.distanceTo(pivot) - 0.12))
      }
      reach = Math.min(limit, THREE.MathUtils.damp(reach, limit, 7, dt))
      camera.position.copy(pivot).addScaledVector(dir, reach)
      goal.set(pos.x + sin * 2, 1.30 - 2 * Math.tan(pitch), pos.z + cos * 2)
      camera.lookAt(goal)
      camera.updateMatrixWorld()
      return reach > 0.68
    },
  }
}
