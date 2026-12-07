import * as THREE from 'three'
import { escala, wallHeight } from '../core/escala.ts'
import { sideAngle, streetSide } from '../core/entrada.ts'
import type { Box } from '../core/map.ts'
import { marcarCompartilhado } from './descarte.ts'

const unit = marcarCompartilhado(new THREE.BoxGeometry())
const finish = marcarCompartilhado(new THREE.MeshStandardMaterial({ roughness: 0.82 }))
const { terreo: groundFloor, pavimento: upperFloor } = escala.predio
const limestone = '#e2cfaa', timber = '#604733', glass = '#536b71'

// As medidas de vãos e pavimentos estão em metros.
export function facade(b: Box, group: THREE.Group, bakery: boolean) {
  const matrices: THREE.Matrix4[] = [], colors: THREE.Color[] = []
  const references: Record<string, number> = {}
  const pose = new THREE.Object3D()
  const height = wallHeight(b)
  const floors = b.floors ?? (1 + Math.round((height - groundFloor) / upperFloor))
  // A entrada abre para o lado da praça, inclusive nas casas orientadas leste/oeste.
  const entranceSide = (4 + Math.round(sideAngle[streetSide(b)] / (Math.PI / 2))) % 4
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
      return matrices.length - 1
    }
    const opening = escala.porta
    const hasEntry = side === entranceSide && !!b.entry
    if (side === entranceSide) {
      references.calcada = box(0, 0.001, escala.rua.calcada / 2, width, 0.004, escala.rua.calcada, '#bdad94')
    }
    if (hasEntry) {
      const flank = (width - opening.largura) / 2
      for (const sign of [-1, 1]) box(sign * (width - flank) / 2, 0.18, 0.025, flank, 0.36, 0.05, '#af997d')
    } else box(0, 0.18, 0.025, width, 0.36, 0.05, '#af997d')
    box(0, height - 0.12, 0.06, width + 0.12, 0.24, 0.16, limestone)
    const bays = Math.max(1, 2 * Math.floor(width / 4.5) + 1)
    const spacing = width / bays
    for (let floor = 0; floor < floors; floor++) {
      const level = floor === 0 ? 0 : groundFloor + (floor - 1) * upperFloor
      if (floor > 0) references['piso' + floor] = box(0, level, 0.045, width, 0.13, 0.11, limestone)
      if (floor === 1) references.pisoSuperior = references.piso1
      for (let i = 0; i < bays; i++) {
        const x = (i - (bays - 1) / 2) * spacing
        if (floor === 0 && side === entranceSide) {
          if (i === (bays - 1) / 2) {
            const w = opening.largura, h = opening.altura
            for (const sign of [-1, 1]) box(x + sign * (w / 2 + 0.06), h / 2, 0.06, 0.12, h, 0.14, limestone)
            box(x, h + 0.065, 0.06, w + 0.24, 0.13, 0.14, limestone)
            // Na entrada transitável a folha fica no fundo do vestíbulo.
            const face = hasEntry ? -Math.min(opening.vestibulo, depth / 2) + 0.025 : 0.06
            box(x, h / 2, face, w, h, 0.04, timber)
            box(x, h * 0.74, face + 0.025, 0.74, 0.76, 0.02, glass)
            box(x, 0.52, face + 0.025, 0.70, 0.61, 0.02, '#76563d')
            references.macaneta = box(x + 0.35, opening.macaneta, face + 0.07, 0.13, 0.035, 0.09, '#cca05c')
            continue
          }
          if (bakery) continue // a padaria tem vitrines próprias
        }
        const sill = level + escala.janela.peitoril, height = escala.janela.altura
        const y = sill + height / 2, w = Math.min(escala.janela.largura, spacing * 0.59)
        box(x, y, 0.06, w + 0.16, height + 0.16, 0.14, limestone)
        const pane = box(x, y, 0.139, w, height, 0.032, glass)
        if (floor === 0) references.janela = pane
        box(x, y, 0.168, 0.05, height, 0.04, timber)
        box(x, y + 0.14, 0.168, w, 0.05, 0.04, timber)
        box(x, sill - 0.06, 0.105, w + 0.28, 0.11, 0.27, limestone)
      }
    }
  }
  const trim = new THREE.InstancedMesh(unit, finish, matrices.length)
  matrices.forEach((matrix, i) => { trim.setMatrixAt(i, matrix); trim.setColorAt(i, colors[i]) })
  trim.userData.references = references
  trim.castShadow = trim.receiveShadow = true
  group.add(trim)
}
