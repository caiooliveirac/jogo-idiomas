import * as THREE from 'three'
import type { MapData } from '../core/map.ts'
import { escala } from '../core/escala.ts'
import { cameraSolids } from '../core/ambiente.ts'
import type { Vec } from '../core/types.ts'

export function streetCamera(map: MapData) {
  const c = escala.camera
  const camera = new THREE.PerspectiveCamera(c.fovVertical, 1, c.perto, c.longe)
  const start = map.anchors.start, shop = map.anchors.hug
  let yaw = Math.atan2(shop.x - start.x, shop.z - start.z), pitch: number = c.inclinacao
  let reach: number = c.distancia, manualFor = 0
  const solids: THREE.Box3[] = []
  const volume = (x: number, z: number, w: number, d: number, bottom: number, top: number) =>
    solids.push(new THREE.Box3(new THREE.Vector3(x - w / 2 - c.margemParede, bottom, z - d / 2 - c.margemParede),
      new THREE.Vector3(x + w / 2 + c.margemParede, top, z + d / 2 + c.margemParede)))
  for (const v of cameraSolids(map)) volume(v.x, v.z, v.w, v.d, v.bottom, v.top)
  const pivot = new THREE.Vector3(), dir = new THREE.Vector3(), point = new THREE.Vector3()
  const ray = new THREE.Ray(), goal = new THREE.Vector3()
  function clearReach(angle: number) {
    const sin = Math.sin(angle), cos = Math.cos(angle)
    dir.set(-sin * Math.cos(pitch) - cos * c.ombro, Math.sin(pitch), -cos * Math.cos(pitch) + sin * c.ombro).normalize()
    ray.set(pivot, dir)
    let limit: number = camera.aspect < 0.8 ? c.distanciaRetrato : c.distancia
    if (dir.y < 0) limit = Math.min(limit, (0.19 - pivot.y) / dir.y)
    for (const solid of solids) {
      if (solid.containsPoint(pivot)) return 0
      if (ray.intersectBox(solid, point)) limit = Math.min(limit, Math.max(0, point.distanceTo(pivot) - c.folgaCamera))
    }
    return limit
  }
  let orbitTarget = yaw
  return {
    camera,
    orbit(dx: number, dy: number) {
      orbitTarget += dx * c.ganhoArrasteX
      pitch = THREE.MathUtils.clamp(pitch + dy * c.ganhoArrasteY, c.inclinacaoMin, c.inclinacaoMax)
      manualFor = c.pausaSeguimento
    },
    movement(right: number, forward: number): Vec {
      return { x: Math.sin(yaw) * forward - Math.cos(yaw) * right, z: Math.cos(yaw) * forward + Math.sin(yaw) * right }
    },
    follow(pos: Vec, heading: number, autoTurn: boolean, dt: number) {
      manualFor = Math.max(0, manualFor - dt)
      if (autoTurn && manualFor === 0) orbitTarget = heading
      pivot.set(pos.x, c.alturaAlvo, pos.z)
      const diff = orbitTarget - yaw
      const turn = Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-(manualFor ? 16 : c.ganhoGiro) * dt))
      // Nas soleiras, mantém o último ângulo livre até haver espaço para contornar o corpo.
      const oldLimit = clearReach(yaw)
      const candidate = yaw + THREE.MathUtils.clamp(turn, -c.velocidadeAngularMax * dt, c.velocidadeAngularMax * dt)
      const available = clearReach(candidate)
      if (available >= Math.min(oldLimit, reach) - dt * 3.5 || (manualFor && available >= 0.95)) yaw = candidate
      const limit = clearReach(yaw)
      const sin = Math.sin(yaw), cos = Math.cos(yaw)
      reach = Math.min(limit, THREE.MathUtils.damp(reach, limit, c.ganhoDistancia, dt))
      camera.position.copy(pivot).addScaledVector(dir, reach)
      goal.set(pos.x + sin * c.olharAdiante, c.alturaOlhar - c.olharAdiante * Math.tan(pitch), pos.z + cos * c.olharAdiante)
      camera.lookAt(goal)
      camera.updateMatrixWorld()
      return reach > c.pertoDoCorpo
    },
  }
}
