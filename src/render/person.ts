// Personagens modulares em metros. O eixo +Z aponta para a frente.
import * as THREE from 'three'
import type { Vec } from '../core/types.ts'
import type { streetCamera } from './camera.ts'
import { escala } from '../core/escala.ts'
import { sorteador } from '../core/comportamento.ts'
import { marcarCompartilhado } from './descarte.ts'

const round = marcarCompartilhado(new THREE.SphereGeometry(1, 12, 9))
const taper = marcarCompartilhado(new THREE.CylinderGeometry(1, 0.82, 1, 10))
const palette = new Map<string, THREE.MeshStandardMaterial>()
function part(parent: THREE.Object3D, color: string, shape: THREE.BufferGeometry, x: number, y: number, z: number, w: number, h: number, d: number) {
  if (!palette.has(color)) palette.set(color, marcarCompartilhado(new THREE.MeshStandardMaterial({ color, roughness: 0.9 })))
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

/**
 * Boneco procedural. `estilo` (opcional, #592) é uma semente determinística que varia tom de pele,
 * cabelo (cor e volume), calça, calçado, largura do tronco e acessórios leves (chapéu, mochila,
 * lenço, bolsa) — tudo com as geometrias e materiais compartilhados (`palette`), custo mínimo no
 * celular. Sem `estilo`, o boneco é exatamente o de antes (herói e NPCs nomeados não mudam).
 */
export function person(color: string, scale = 1, apron?: string, estilo?: number) {
  const root = new THREE.Group()
  const r = estilo === undefined ? null : sorteador(estilo)
  const pick = <T,>(xs: readonly T[], padrao: T): T => r ? xs[Math.floor(r() * xs.length)] : padrao
  const skin = pick(['#f2c9a0', '#dca780', '#c68863', '#8d5a3b', '#5c3a24'], '#dca780')
  const hair = pick(['#49372d', '#2b2118', '#6b4a2f', '#8a6a3a', '#b5893f', '#7a7a7a'], '#49372d')
  const pants = pick(['#414853', '#3d405b', '#5a4632', '#2f3e46', '#6d597a'], '#414853')
  const boots = pick(['#503b31', '#2b2d42', '#3a3a3a', '#6b4329'], '#503b31')
  // largura do tronco/ombros (0,9–1,14): silhuetas distinguíveis sem mexer nas pernas (o passo é o mesmo)
  const tronco = r ? 0.9 + r() * 0.24 : 1
  // volume do cabelo: corte mais curto ou mais cheio
  const cabelo = r ? 0.8 + r() * 0.55 : 1
  const body = joint(root, 0, 0)
  part(body, pants, round, 0, 0.92, 0, 0.175, 0.145, 0.125)
  part(body, color, taper, 0, 1.20, 0, 0.215 * tronco, 0.49, 0.138 * tronco)
  part(body, color, round, 0, 1.398, 0, 0.237 * tronco, 0.089, 0.132 * tronco)
  part(body, '#584238', taper, 0, 0.981, 0, 0.185, 0.046, 0.127)
  part(body, skin, taper, 0, 1.49, 0, 0.071, 0.12, 0.072)
  part(body, skin, round, 0, 1.625, 0.012, 0.115, 0.145, 0.112)
  part(body, hair, round, 0, 1.682, -0.014, 0.12 * cabelo, 0.098 * cabelo, 0.118 * cabelo)
  part(body, skin, round, 0, 1.618, 0.115, 0.027, 0.035, 0.034)
  for (const side of [-1, 1]) part(body, hair, round, side * 0.046, 1.647, 0.112, 0.012, 0.012, 0.009)
  if (apron) part(body, apron, taper, 0, 1.00, 0.035, 0.194, 0.55, 0.13)
  if (r) {
    // acessórios leves opcionais: mesma geometria compartilhada, material da palette
    const extra = pick(['#7a2f2f', '#2f4a7a', '#c9a227', '#3a5a40', '#6d597a'], '#3a5a40')
    if (r() < 0.28) { // chapéu: aba + copa
      part(body, extra, round, 0, 1.742, 0, 0.155, 0.012, 0.155)
      part(body, extra, taper, 0, 1.79, 0, 0.098, 0.085, 0.098)
    }
    if (r() < 0.28) part(body, extra, round, 0, 1.22, -0.155 * tronco, 0.15, 0.19, 0.085) // mochila
    if (r() < 0.22) part(body, extra, round, 0, 1.445, 0.015, 0.088, 0.032, 0.088) // lenço
    if (r() < 0.22) part(body, extra, round, 0.19 * tronco, 0.95, 0.02, 0.065, 0.085, 0.045) // bolsa a tiracolo
    if (r() < 0.3) part(body, hair, round, 0, 1.66, -0.1, 0.055, 0.055, 0.05) // coque
  }
  const limbs = [-1, 1].map(side => {
    const hip = joint(body, side * 0.107, 0.90)
    const knee = joint(hip, 0, -0.405)
    part(hip, pants, taper, 0, -0.206, 0, 0.091, 0.425, 0.097)
    part(knee, pants, taper, 0, -0.20, 0, 0.075, 0.408, 0.078)
    const ankle = joint(knee, 0, -0.403)
    const foot = part(ankle, boots, round, 0, -0.028, 0.05, 0.078, 0.064, 0.137)
    const arm = joint(body, side * 0.209 * tronco, 1.417)
    arm.rotation.z = side * 0.075
    part(arm, color, taper, 0, -0.12, 0, 0.071, 0.27, 0.079)
    const elbow = joint(arm, 0, -0.26)
    elbow.rotation.x = -0.15
    part(elbow, color, taper, 0, -0.105, 0, 0.057, 0.228, 0.059)
    part(elbow, skin, round, 0, -0.265, 0.005, 0.046, 0.078, 0.045)
    if (side === 1) arm.name = 'arm'
    return { hip, knee, ankle, arm, side, foot }
  })
  root.scale.setScalar(scale * escala.adulto.altura / 1.78)
  let phase = Math.PI / 2, weight = 0
  function stride(distance: number, dt: number) {
    const travelling = distance > 0.0001 && distance < 1.3
    const running = travelling && distance / Math.max(dt, 0.001) > 2.7
    if (travelling) phase += distance / (scale * (running ? escala.movimento.cicloCorrer : escala.movimento.cicloAndar)) * Math.PI * 2
    weight = THREE.MathUtils.damp(weight, travelling ? 1 : 0, 18, dt)
    const cycle = (running ? escala.movimento.cicloCorrer : escala.movimento.cicloAndar) * scale / root.scale.y
    const stance = running ? 0.35 : 0.5
    // Na fase de apoio o tornozelo recua, no espaço do corpo, exatamente os metros andados.
    const turn = phase / (2 * Math.PI)
    const dip = running ? 0.13 : 0.10
    body.position.y = -weight * (dip + 0.021 * Math.cos(4 * Math.PI * turn))
    for (const { hip, knee, ankle, arm, side } of limbs) {
      const t = (turn + (side === 1 ? 0.5 : 0)) % 1
      const u = Math.max(0, (t - stance) / (1 - stance))
      const span = cycle * stance
      const forward = t < stance ? span / 2 - cycle * t
        : -span / 2 + span * u * u * (3 - 2 * u) - cycle * (1 - stance) * u * (1 - u) * (1 - 2 * u)
      const lift = Math.sin(Math.PI * u) ** 2 * (running ? 0.19 : 0.105)
      const z = forward * weight, down = 0.808 + body.position.y - lift * weight
      const l1 = 0.405, l2 = 0.403
      const bend = Math.acos(THREE.MathUtils.clamp((z*z + down*down - l1*l1 - l2*l2) / (2*l1*l2), -1, 1))
      hip.rotation.x = Math.atan2(-z, down) - Math.atan2(l2 * Math.sin(bend), l1 + l2 * Math.cos(bend))
      knee.rotation.x = bend
      ankle.rotation.x = -hip.rotation.x - bend
      arm.rotation.x = Math.cos(t * Math.PI * 2) * (running ? 0.66 : 0.36) * weight
    }
  }
  return { mesh: root, feet: limbs.map(limb => limb.foot), stride }
}

/** Mesmo passo visual no jogo, na sala de calibração e no ensaio sem WebGL. */
export function updatePlayer(actor: ReturnType<typeof person>, rig: ReturnType<typeof streetCamera>, pos: Vec, autoTurn: boolean, dt: number) {
  const mesh = actor.mesh
  const dx = pos.x - mesh.position.x, dz = pos.z - mesh.position.z
  const distance = Math.hypot(dx, dz)
  if (distance > 0.001) mesh.rotation.y = Math.atan2(dx, dz)
  mesh.position.set(pos.x, 0, pos.z)
  actor.stride(distance, dt)
  mesh.visible = rig.follow(pos, mesh.rotation.y, autoTurn && distance > 0.001, dt)
}
