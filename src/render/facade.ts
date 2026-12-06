import * as THREE from 'three'
import type { Box } from '../core/map.ts'

const unit = new THREE.BoxGeometry()
const finish = new THREE.MeshStandardMaterial({ roughness: 0.82 })
const groundFloor = 3.4, upperFloor = 3.05
const limestone = '#e2cfaa', timber = '#604733', glass = '#536b71'

// As medidas de vãos e pavimentos estão em metros.
export function facade(b: Box, group: THREE.Group, bakery: boolean) {
  const matrices: THREE.Matrix4[] = [], colors: THREE.Color[] = []
  const pose = new THREE.Object3D()
  const floors = 1 + Math.round((b.h - groundFloor) / upperFloor)
  // A entrada abre para o lado da praça, inclusive nas casas orientadas leste/oeste.
  const entranceSide = b.w >= b.d ? (b.z > 0 ? 2 : 0) : (b.x > 0 ? 3 : 1)
  for (let side = 0; side < 4; side++) {
    const angle = side * Math.PI / 2, nx = Math.sin(angle), nz = Math.cos(angle)
    const width = side % 2 ? b.d : b.w, depth = side % 2 ? b.w : b.d
    function box(x: number, y: number, outset: number, w: number, h: number, d: number, color: string) {
      pose.rotation.y = angle
      pose.position.set(b.x + x * nz + (depth / 2 + outset) * nx, y, b.z - x * nx + (depth / 2 + outset) * nz)
      pose.scale.set(w, h, d)
      pose.updateMatrix()
      matrices.push(pose.matrix.clone())
      colors.push(new THREE.Color(color))
    }
    box(0, 0.18, 0.025, width, 0.36, 0.05, '#af997d')
    box(0, b.h - 0.12, 0.06, width + 0.12, 0.24, 0.16, limestone)
    const bays = Math.max(1, 2 * Math.floor(width / 4.5) + 1)
    const spacing = width / bays
    for (let floor = 0; floor < floors; floor++) {
      const level = floor === 0 ? 0 : groundFloor + (floor - 1) * upperFloor
      if (floor > 0) box(0, level, 0.045, width, 0.13, 0.11, limestone)
      for (let i = 0; i < bays; i++) {
        const x = (i - (bays - 1) / 2) * spacing
        if (floor === 0 && side === entranceSide) {
          if (i === (bays - 1) / 2) {
            // Folha de 1,02 × 2,10 m, com batente em relevo e maçaneta a 1,03 m.
            box(x, 1.11, 0.055, 1.25, 2.22, 0.15, limestone)
            box(x, 1.05, 0.132, 1.02, 2.10, 0.045, timber)
            box(x, 1.56, 0.16, 0.74, 0.76, 0.035, glass)
            box(x, 0.52, 0.16, 0.70, 0.61, 0.035, '#76563d')
            box(x + 0.35, 1.03, 0.21, 0.13, 0.035, 0.09, '#cca05c')
            continue
          }
          if (bakery) continue // a padaria tem vitrines próprias
        }
        const sill = level + (floor === 0 ? 0.85 : 0.86), height = 1.42
        const y = sill + height / 2, w = Math.min(1.10, spacing * 0.59)
        box(x, y, 0.06, w + 0.16, height + 0.16, 0.14, limestone)
        box(x, y, 0.139, w, height, 0.032, glass)
        box(x, y, 0.168, 0.05, height, 0.04, timber)
        box(x, y + 0.14, 0.168, w, 0.05, 0.04, timber)
        box(x, sill - 0.06, 0.105, w + 0.28, 0.11, 0.27, limestone)
      }
    }
  }
  const trim = new THREE.InstancedMesh(unit, finish, matrices.length)
  matrices.forEach((matrix, i) => { trim.setMatrixAt(i, matrix); trim.setColorAt(i, colors[i]) })
  trim.castShadow = trim.receiveShadow = true
  group.add(trim)
}
