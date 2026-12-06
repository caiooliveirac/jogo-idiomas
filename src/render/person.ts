// Personagens modulares em metros. O eixo +Z aponta para a frente.
import * as THREE from 'three'

const round = new THREE.SphereGeometry(1, 12, 9)
const taper = new THREE.CylinderGeometry(1, 0.82, 1, 10)
const palette = new Map<string, THREE.MeshStandardMaterial>()
function part(parent: THREE.Object3D, color: string, shape: THREE.BufferGeometry, x: number, y: number, z: number, w: number, h: number, d: number) {
  if (!palette.has(color)) palette.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }))
  const mesh = new THREE.Mesh(shape, palette.get(color))
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  mesh.castShadow = true
  parent.add(mesh)
  return mesh
}
function joint(parent: THREE.Object3D, x: number, y: number) {
  const pivot = new THREE.Group()
  pivot.position.set(x, y, 0)
  parent.add(pivot)
  return pivot
}

export function person(color: string, scale = 1, apron?: string) {
  const root = new THREE.Group()
  const skin = '#dca780', hair = '#49372d', pants = '#414853', boots = '#503b31'
  const body = joint(root, 0, 0)
  part(body, pants, round, 0, 0.92, 0, 0.175, 0.145, 0.125)
  part(body, color, taper, 0, 1.20, 0, 0.215, 0.49, 0.138)
  part(body, color, round, 0, 1.398, 0, 0.237, 0.089, 0.132)
  part(body, '#584238', taper, 0, 0.981, 0, 0.185, 0.046, 0.127)
  part(body, skin, taper, 0, 1.49, 0, 0.071, 0.12, 0.072)
  part(body, skin, round, 0, 1.625, 0.012, 0.115, 0.145, 0.112)
  part(body, hair, round, 0, 1.682, -0.014, 0.12, 0.098, 0.118)
  part(body, skin, round, 0, 1.618, 0.115, 0.027, 0.035, 0.034)
  for (const side of [-1, 1]) part(body, hair, round, side * 0.046, 1.647, 0.112, 0.012, 0.012, 0.009)
  if (apron) part(body, apron, taper, 0, 1.00, 0.035, 0.194, 0.55, 0.13)
  const limbs = [-1, 1].map(side => {
    const hip = joint(body, side * 0.107, 0.90)
    const knee = joint(hip, 0, -0.405)
    part(hip, pants, taper, 0, -0.206, 0, 0.091, 0.425, 0.097)
    part(knee, pants, taper, 0, -0.20, 0, 0.075, 0.408, 0.078)
    const ankle = joint(knee, 0, -0.403)
    part(ankle, boots, round, 0, -0.028, 0.05, 0.078, 0.064, 0.137)
    const arm = joint(body, side * 0.209, 1.417)
    arm.rotation.z = side * 0.075
    part(arm, color, taper, 0, -0.12, 0, 0.071, 0.27, 0.079)
    const elbow = joint(arm, 0, -0.26)
    elbow.rotation.x = -0.15
    part(elbow, color, taper, 0, -0.105, 0, 0.057, 0.228, 0.059)
    part(elbow, skin, round, 0, -0.265, 0.005, 0.046, 0.078, 0.045)
    if (side === 1) arm.name = 'arm'
    return { hip, knee, ankle, arm, side }
  })
  root.scale.setScalar(scale)
  let phase = 0, weight = 0
  function stride(distance: number, dt: number) {
    const travelling = distance > 0.0001 && distance < 1.3
    const running = travelling && distance / Math.max(dt, 0.001) > 2.7
    if (travelling) phase += distance / (scale * (running ? 2.55 : 1.5)) * Math.PI * 2
    weight = THREE.MathUtils.damp(weight, travelling ? 1 : 0, 18, dt)
    let plant = 0
    for (const { hip, knee, ankle, arm, side } of limbs) {
      const t = phase + (side === 1 ? Math.PI : 0)
      hip.rotation.x = -Math.cos(t) * (running ? 0.76 : 0.46) * weight
      knee.rotation.x = (0.06 + Math.max(0, -Math.sin(t)) * (running ? 1.05 : 0.64)) * weight
      ankle.rotation.x = -hip.rotation.x - knee.rotation.x
      arm.rotation.x = Math.cos(t) * (running ? 0.66 : 0.36) * weight
      plant = Math.max(plant, 0.405 * Math.cos(hip.rotation.x) + 0.403 * Math.cos(hip.rotation.x + knee.rotation.x))
    }
    body.position.y = plant - 0.808
  }
  return { mesh: root, stride }
}
