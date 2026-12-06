// Espuma fina onde a água encosta na pedra (Bächle e canal da Fischerau): uma malha só para todas as
// bordas, com uma textura de riscos que corre no sentido da água. Sem isso a lâmina parece vidro colado.
import * as THREE from 'three'
import type { Vec } from '../core/types.ts'

export interface Borda { a: Vec; b: Vec; meiaLargura: number; y: number; largura?: number }

function texturaEspuma() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 32
  const x = c.getContext('2d')
  if (!x) return new THREE.Texture()
  x.clearRect(0, 0, 256, 32)
  // riscos irregulares, mais densos junto à pedra (v = 0)
  for (let i = 0; i < 150; i++) {
    const px = (i * 97) % 256, py = Math.pow(((i * 53) % 100) / 100, 2) * 30, comp = 6 + (i * 31) % 22
    x.fillStyle = `rgba(255,255,255,${0.35 + ((i * 17) % 50) / 100})`
    x.fillRect(px, py, comp, 1.5 + (i % 3))
    if (px + comp > 256) x.fillRect(px - 256, py, comp, 1.5 + (i % 3))
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping
  return t
}

/** Uma faixa de cada lado de cada trecho; devolve a malha e o passo da correnteza. */
export function espumaBordas(bordas: Borda[]) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (const s of bordas) {
    const dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, len = Math.hypot(dx, dz)
    if (len < 0.01) continue
    const tx = dx / len, tz = dz / len, nx = -tz, nz = tx
    const larg = s.largura ?? 0.08
    for (const lado of [-1, 1]) {
      const fora = s.meiaLargura * lado, dentro = (s.meiaLargura - larg) * lado
      const base = pos.length / 3
      for (const [p, d, u, v] of [[s.a, fora, 0, 0], [s.b, fora, len, 0], [s.a, dentro, 0, 1], [s.b, dentro, len, 1]] as const) {
        pos.push(p.x + nx * d, s.y, p.z + nz * d); uv.push(u / 1.5, v)
      }
      idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  const map = texturaEspuma()
  const m = new THREE.MeshBasicMaterial({ map, color: '#f4f8f6', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })
  const malha = new THREE.Mesh(g, m); malha.name = 'espuma'; malha.renderOrder = 2
  return {
    malha,
    correr(dt: number, velocidade = 0.6) { map.offset.x -= dt * velocidade },
  }
}

/** Bordas do Bächle (canaleta de 46 cm) e dos canais retangulares. */
export function bordasDaAgua(linhas: Vec[][], canais: { x: number; z: number; w: number; d: number }[]): Borda[] {
  const out: Borda[] = []
  for (const pts of linhas) for (let i = 1; i < pts.length; i++) {
    // o trecho de água do waterStrip passa 25 cm de cada ponta; a espuma acompanha
    const a = pts[i - 1], b = pts[i], len = Math.hypot(b.x - a.x, b.z - a.z) || 1
    const ex = (b.x - a.x) / len * 0.25, ez = (b.z - a.z) / len * 0.25
    out.push({ a: { x: a.x - ex, z: a.z - ez }, b: { x: b.x + ex, z: b.z + ez }, meiaLargura: 0.23, y: 0.052, largura: 0.07 })
  }
  for (const c of canais) {
    const longoZ = c.d >= c.w
    const a = longoZ ? { x: c.x, z: c.z - c.d / 2 } : { x: c.x - c.w / 2, z: c.z }
    const b = longoZ ? { x: c.x, z: c.z + c.d / 2 } : { x: c.x + c.w / 2, z: c.z }
    out.push({ a, b, meiaLargura: (longoZ ? c.w : c.d) / 2, y: 0.125, largura: 0.16 })
  }
  return out
}
