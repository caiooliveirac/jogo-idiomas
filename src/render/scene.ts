// Render greybox isométrico (T-02, T-05). Só lê o estado do jogo; não decide nada.
import * as THREE from 'three'
import type { Game } from '../core/game.ts'
import { boatVisible, objectivePos } from '../core/game.ts'
import type { Box, MapData } from '../core/map.ts'
import type { CityContent, Vec } from '../core/types.ts'

// Câmera do lado norte: as fachadas do lado sul (padaria, Kaufhaus) ficam de frente.
const ISO = new THREE.Vector3(1, 1.15, -1).normalize()
const CAM_DIST = 60

export interface View {
  renderer: THREE.WebGLRenderer
  draw(g: Game, dt: number): void
  resize(): void
  pick(clientX: number, clientY: number): Vec | null
  project(p: Vec, y: number): { x: number; y: number; visible: boolean }
}

function cobbleTexture(base: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')!
  x.fillStyle = base
  x.fillRect(0, 0, 256, 256)
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let row = 0; row < 16; row++) for (let col = 0; col < 16; col++) {
    const l = 0.86 + rnd() * 0.18
    x.fillStyle = `rgba(${Math.round(120 * l)},${Math.round(100 * l)},${Math.round(80 * l)},0.22)`
    const ox = (row % 2) * 8
    x.beginPath()
    x.roundRect(col * 16 + ox + 1, row * 16 + 1, 14, 14, 4)
    x.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function waterTexture() {
  const c = document.createElement('canvas')
  c.width = 64; c.height = 64
  const x = c.getContext('2d')!
  x.fillStyle = '#4f8fb0'
  x.fillRect(0, 0, 64, 64)
  x.strokeStyle = 'rgba(255,255,255,0.55)'
  x.lineWidth = 3
  for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(i * 22, 10 + i * 18); x.lineTo(i * 22 + 12, 14 + i * 18); x.stroke() }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function gableRoof(w: number, d: number, h: number, color: string) {
  // prisma triangular ao longo do maior lado
  const along = w >= d
  const span = along ? d : w, len = along ? w : d
  const s = new THREE.Shape()
  s.moveTo(-span / 2 - 0.3, 0); s.lineTo(span / 2 + 0.3, 0); s.lineTo(0, h); s.closePath()
  const geo = new THREE.ExtrudeGeometry(s, { depth: len + 0.4, bevelEnabled: false })
  geo.translate(0, 0, -(len + 0.4) / 2)
  if (along) geo.rotateY(Math.PI / 2)
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true }))
}

function windows(b: Box, group: THREE.Group) {
  const mat = new THREE.MeshStandardMaterial({ color: '#3b3a45', roughness: 0.6 })
  const frame = new THREE.MeshStandardMaterial({ color: '#f3ead8', roughness: 0.9 })
  const floors = Math.max(1, Math.floor((b.h - 1.5) / 2.6))
  for (const side of [1, -1]) {
    const n = Math.max(1, Math.floor(b.w / 2.4))
    for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
      const x = b.x - b.w / 2 + (i + 0.5) * (b.w / n), y = 2.2 + f * 2.6, z = b.z + side * (b.d / 2 + 0.02)
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.06), frame); fr.position.set(x, y, z); group.add(fr)
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.25, 0.08), mat); w.position.set(x, y, z); group.add(w)
    }
  }
}

function person(color: string, scale = 1, apron?: string) {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.75, 4, 10), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }))
  body.position.y = 0.72; body.castShadow = true; g.add(body)
  if (apron) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.06), new THREE.MeshStandardMaterial({ color: apron }))
    a.position.set(0, 0.7, 0.33); g.add(a)
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), new THREE.MeshStandardMaterial({ color: '#f0c9a8', roughness: 0.7 }))
  head.position.y = 1.5; head.castShadow = true; g.add(head)
  const arm = new THREE.Group()
  const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.5, 3, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }))
  limb.position.y = -0.3; arm.add(limb)
  arm.position.set(0.36, 1.15, 0); arm.name = 'arm'; g.add(arm)
  g.scale.setScalar(scale)
  return g
}

function textSign(text: string, w: number, h: number, bg: string, fg: string) {
  const c = document.createElement('canvas')
  c.width = 512; c.height = Math.round(512 * h / w)
  const x = c.getContext('2d')!
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height)
  x.fillStyle = fg; x.font = `bold ${Math.round(c.height * 0.55)}px Georgia, serif`
  x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillText(text, c.width / 2, c.height / 2 + 2)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }))
}

function boat(sail: string, hull: string) {
  const g = new THREE.Group()
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.32), new THREE.MeshStandardMaterial({ color: hull }))
  h.position.y = 0.12; h.castShadow = true; g.add(h)
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.32, 0); s.lineTo(0, 0.5); s.closePath()
  const sm = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: sail, side: THREE.DoubleSide }))
  sm.position.set(-0.12, 0.22, 0); sm.castShadow = true; g.add(sm)
  return g
}

function accordionCase(x: number, z: number) {
  const g = new THREE.Group()
  const leather = new THREE.MeshStandardMaterial({ color: '#3f2417', roughness: 0.78 })
  const lidLeather = new THREE.MeshStandardMaterial({ color: '#4d2d1d', roughness: 0.75 })
  const lining = new THREE.MeshStandardMaterial({ color: '#a6333a', roughness: 0.9 })
  const cream = new THREE.MeshStandardMaterial({ color: '#f6ecd7', roughness: 0.85 })
  const brass = new THREE.MeshStandardMaterial({ color: '#d8b048', metalness: 0.65, roughness: 0.3 })
  const darkWood = new THREE.MeshStandardMaterial({ color: '#2c1e16', roughness: 0.8 })

  // Base do estojo de couro/madeira escura
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 0.74), leather)
  base.position.y = 0.18; base.castShadow = base.receiveShadow = true; g.add(base)

  // Forro avermelhado visível na abertura + caderno de partitura claro apoiado dentro
  const inner = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.06, 0.6), lining)
  inner.position.y = 0.35; g.add(inner)
  const booklet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.32), cream)
  booklet.position.set(-0.18, 0.395, 0.02); booklet.rotation.y = 0.16; g.add(booklet)
  // Sugestão do teclado/fole do acordeão ao lado do forro
  const keys = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.14), cream)
  keys.position.set(0.24, 0.41, -0.1); g.add(keys)
  const bellows = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.22), darkWood)
  bellows.position.set(0.24, 0.42, 0.1); g.add(bellows)

  // Tampa aberta inclinada para trás expondo o forro avermelhado e a moldura clara para a câmera
  const lidPivot = new THREE.Group()
  lidPivot.position.set(0, 0.36, 0.35)
  lidPivot.rotation.x = 0.3
  const lidShell = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.7, 0.08), lidLeather)
  lidShell.position.set(0, 0.35, 0.04); lidShell.castShadow = true; lidPivot.add(lidShell)
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.6, 0.03), cream)
  lidTrim.position.set(0, 0.35, -0.005); lidPivot.add(lidTrim)
  const lidLining = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.52, 0.03), lining)
  lidLining.position.set(0, 0.35, -0.015); lidPivot.add(lidLining)
  g.add(lidPivot)

  // Fechos dourados e alça frontal (lado -z voltado para a câmera isométrica)
  for (const sx of [-0.36, 0.36]) {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.05), brass)
    clasp.position.set(sx, 0.27, -0.38); g.add(clasp)
  }
  for (const sx of [-0.57, 0.57]) {
    const corner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), brass)
    corner.position.set(sx, 0.34, -0.35); g.add(corner)
  }
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.06), darkWood)
  handle.position.set(0, 0.19, -0.39); g.add(handle)

  // Pequeno apoio musical (estante de partitura) ao lado do estojo
  const stand = new THREE.Group()
  stand.position.set(0.95, 0, 0.1)
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.06, 6), darkWood)
  foot.position.y = 0.03; foot.castShadow = true; stand.add(foot)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 1.05, 8), darkWood)
  pole.position.y = 0.54; pole.castShadow = true; stand.add(pole)
  const desk = new THREE.Group()
  desk.position.set(0, 1.06, 0)
  desk.rotation.x = -0.52
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.04), darkWood)
  board.castShadow = true; desk.add(board)
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.02), cream)
  sheet.position.z = -0.025; desk.add(sheet)
  for (const sy of [0.08, -0.04]) {
    const stave = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.01), darkWood)
    stave.position.set(0, sy, -0.038); desk.add(stave)
  }
  stand.add(desk)
  g.add(stand)

  g.position.set(x, 0, z)
  g.rotation.y = -Math.PI / 4
  return g
}

function waterStrip(pts: Vec[], tex: THREE.Texture, scene: THREE.Scene) {
  const mats: THREE.MeshStandardMaterial[] = []
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]
    const len = Math.hypot(b.x - a.x, b.z - a.z)
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(len / 1.2, 1)
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.1 })
    mats.push(m)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len + 0.5, 0.06, 0.55), m)
    mesh.position.set((a.x + b.x) / 2, 0.02, (a.z + b.z) / 2)
    mesh.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    mesh.receiveShadow = true
    scene.add(mesh)
    const edge = new THREE.Mesh(new THREE.BoxGeometry(len + 0.7, 0.05, 0.75), new THREE.MeshStandardMaterial({ color: '#9d8f7c' }))
    edge.position.copy(mesh.position); edge.position.y = 0.0; edge.rotation.copy(mesh.rotation); scene.add(edge)
  }
  return mats
}

export function createView(canvas: HTMLCanvasElement, map: MapData, city: CityContent): View {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#e8d9c0')
  scene.fog = new THREE.Fog('#e8d9c0', 70, 130)
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 300)

  scene.add(new THREE.HemisphereLight('#fff4e0', '#8a7560', 1.4))
  const sun = new THREE.DirectionalLight('#ffe2b8', 2.2)
  sun.position.set(-30, 50, 20)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 140 })
  sun.shadow.bias = -0.0005
  scene.add(sun)

  const b = map.bounds
  const gw = b.maxX - b.minX + 30, gd = b.maxZ - b.minZ + 30
  const tex = cobbleTexture(map.ground); tex.repeat.set(gw / 8, gd / 8)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.set((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2)
  ground.receiveShadow = true
  scene.add(ground)

  const occluders: THREE.Group[] = []
  for (const o of map.boxes) {
    const g = new THREE.Group()
    if (o.kind === 'barraca') {
      const table = new THREE.Mesh(new THREE.BoxGeometry(o.w, 0.9, o.d * 0.7), new THREE.MeshStandardMaterial({ color: '#8b6a4a' }))
      table.position.set(o.x, 0.45, o.z); table.castShadow = true; g.add(table)
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.4, 0.15, o.d + 0.4), new THREE.MeshStandardMaterial({ color: o.color }))
      canopy.position.set(o.x, o.h, o.z); canopy.castShadow = true; g.add(canopy)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, o.h), new THREE.MeshStandardMaterial({ color: '#5a4632' }))
        pole.position.set(o.x + sx * o.w / 2, o.h / 2, o.z + sz * o.d / 2); g.add(pole)
      }
    } else {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.95 }))
      wall.position.set(o.x, o.h / 2, o.z); wall.castShadow = wall.receiveShadow = true; g.add(wall)
      if (o.kind === 'muenster' && o.h > 20) {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(o.w * 0.55, 14, 8), new THREE.MeshStandardMaterial({ color: o.color, flatShading: true }))
        spire.position.set(o.x, o.h + 7, o.z); spire.castShadow = true; g.add(spire)
      } else {
        const roof = gableRoof(o.w, o.d, Math.min(o.w, o.d) * 0.55, o.roof ?? '#8e3b2c')
        roof.position.set(o.x, o.h, o.z); roof.castShadow = true; g.add(roof)
      }
      if (o.kind === 'casa') windows(o, g)
      if (o.name === 'Bäckerei Hug') {
        const front = o.z - o.d / 2
        const awning = new THREE.Mesh(new THREE.BoxGeometry(o.w - 1, 0.12, 1.8), new THREE.MeshStandardMaterial({ color: '#c94f3d' }))
        awning.position.set(o.x, 3.1, front - 0.85); awning.rotation.x = 0.28; awning.castShadow = true; g.add(awning)
        for (let i = 0; i < 6; i++) {
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.13, 1.82), new THREE.MeshStandardMaterial({ color: '#f6efe2' }))
          stripe.position.set(o.x - (o.w - 1) / 2 + 0.75 + i * 1.5, 3.105, front - 0.85); stripe.rotation.x = 0.28; g.add(stripe)
        }
        const sign = textSign('Bäckerei Hug', 6, 0.9, '#3b2a1e', '#f3d27a')
        sign.position.set(o.x, 4.4, front - 0.03); sign.rotation.y = Math.PI; g.add(sign)
        // vitrine iluminada com pães
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.6), new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb860', emissiveIntensity: 0.6, roughness: 0.3 }))
        glass.position.set(o.x - 2.6, 1.6, front - 0.02); glass.rotation.y = Math.PI; g.add(glass)
        const glass2 = glass.clone(); glass2.position.x = o.x + 2.6; g.add(glass2)
        const breadMat = new THREE.MeshStandardMaterial({ color: '#b5702f', roughness: 0.7 })
        for (let i = 0; i < 8; i++) {
          const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), breadMat)
          loaf.scale.set(1.5, 0.8, 1)
          loaf.position.set(o.x + (i < 4 ? -3.8 : 1.4) + (i % 4) * 0.8, 1.05 + (i % 2) * 0.55, front - 0.15)
          g.add(loaf)
        }
        const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1, 0.8), new THREE.MeshStandardMaterial({ color: '#d8b98a' }))
        counter.position.set(o.x, 0.5, front - 1.25); counter.castShadow = true; g.add(counter)
        for (let i = 0; i < 4; i++) {
          const b = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 6, 12), breadMat)
          b.rotation.x = -Math.PI / 2; b.position.set(o.x - 1.1 + i * 0.7, 1.05, front - 1.25); g.add(b)
        }
        const pretzel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.12, 8, 20), new THREE.MeshStandardMaterial({ color: '#c08a2a', metalness: 0.4 }))
        pretzel.position.set(o.x + o.w / 2 - 0.3, 3.9, front - 0.6); pretzel.rotation.y = Math.PI / 2; g.add(pretzel)
        const door = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2), new THREE.MeshStandardMaterial({ color: '#6b4226' }))
        door.position.set(o.x, 1.1, front - 0.02); door.rotation.y = Math.PI; g.add(door)
      }
      if (o.name === 'Historisches Kaufhaus') {
        for (let i = 0; i < 4; i++) {
          const arch = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.18, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: '#8f2f20' }))
          arch.position.set(o.x - 4.5 + i * 3, 2.1, o.z - o.d / 2 - 0.05); g.add(arch)
        }
      }
    }
    if (o.kind !== 'barraca') {
      g.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh) { m.material = (m.material as THREE.Material).clone(); (m.material as THREE.Material).transparent = true } })
      g.userData.fade = 1
      occluders.push(g)
    }
    scene.add(g)
  }

  const renderedCases: Vec[] = []
  for (const p of map.props) {
    if (p.kind === 'arvore') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 2), new THREE.MeshStandardMaterial({ color: '#6b4a2f' }))
      trunk.position.set(p.x, 1, p.z); trunk.castShadow = true; scene.add(trunk)
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), new THREE.MeshStandardMaterial({ color: '#6f9a4e', flatShading: true }))
      crown.position.set(p.x, 3.2, p.z); crown.castShadow = true; scene.add(crown)
    } else if (p.kind === 'fonte') {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(p.r ?? 1, (p.r ?? 1) + 0.1, 0.7, 8), new THREE.MeshStandardMaterial({ color: '#b9a98f', flatShading: true }))
      basin.position.set(p.x, 0.35, p.z); basin.castShadow = true; scene.add(basin)
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 2.6, 8), new THREE.MeshStandardMaterial({ color: '#a89676' }))
      col.position.set(p.x, 1.3, p.z); col.castShadow = true; scene.add(col)
    } else if (p.kind === 'grade') {
      const gr = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.8), new THREE.MeshStandardMaterial({ color: '#333333', metalness: 0.6 }))
      gr.position.set(p.x, 0.08, p.z); scene.add(gr)
    } else if (p.kind === 'estojo') {
      scene.add(accordionCase(p.x, p.z))
      renderedCases.push({ x: p.x, z: p.z })
    }
  }
  for (const sp of city.spots ?? []) {
    if (sp.kind !== 'estojo-acordeao') continue
    if (renderedCases.some(c => Math.hypot(c.x - sp.at.x, c.z - sp.at.z) < 0.6)) continue
    scene.add(accordionCase(sp.at.x, sp.at.z))
    renderedCases.push({ x: sp.at.x, z: sp.at.z })
  }

  for (const st of map.stations ?? []) {
    const booth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 1.6), new THREE.MeshStandardMaterial({ color: '#2f5d8a' }))
    booth.position.set(st.at.x - 1.2, 1.2, st.at.z); booth.castShadow = true; scene.add(booth)
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.2, 2.2), new THREE.MeshStandardMaterial({ color: '#f2f2f2' }))
    roof.position.set(st.at.x - 1.2, 2.5, st.at.z); scene.add(roof)
    const sign = textSign(st.label, 2.6, 0.5, '#ffffff', '#2f5d8a'); sign.position.set(st.at.x - 1.2, 2.9, st.at.z); sign.rotation.y = Math.PI * 0.75; scene.add(sign)
  }

  const wtex = waterTexture()
  const waterMats = [...waterStrip(map.water, wtex, scene), ...waterStrip(map.branchOk, wtex, scene), ...waterStrip(map.branchWrong, wtex, scene)]

  const player = person('#3d6fb0'); scene.add(player)
  // Moradores genéricos vindos do conteúdo; quem tem `work` anda trabalhando com um pão na mão.
  const npcs = city.npcs.map(n => {
    const p = person(n.color, n.scale ?? 1, n.apron)
    p.position.set(n.at.x, 0, n.at.z)
    p.rotation.y = Math.PI
    let bread: THREE.Mesh | null = null
    if (n.work) {
      bread = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshStandardMaterial({ color: '#b5702f' }))
      bread.scale.set(1.6, 0.8, 1); bread.position.set(0.3, 1.05, 0.35); p.add(bread)
    }
    scene.add(p)
    return { def: n, mesh: p, bread }
  })
  if (city.lostItem) {
    const clumpMat = new THREE.MeshStandardMaterial({ color: '#7b8f3a', flatShading: true })
    for (const c of map.anchors.clumps) {
      const x = map.anchors.lena.x + 4 - c
      for (let i = 0; i < 4; i++) {
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), clumpMat)
        leaf.position.set(x + (i - 1.5) * 0.18, 0.08, map.water[0].z + ((i % 2) - 0.5) * 0.25); scene.add(leaf)
      }
    }
  }
  const lena = person('#f2c14e', 0.68); lena.visible = !!city.lostItem; scene.add(lena)

  const boats = new Map<number, THREE.Group>()
  const boatLook = [['#ffffff', '#c8372d'], ['#ffffff', '#3a6fc0'], ['#ffffff', '#e0b030'], ['#ffffff', '#3f9a4a'], ['#ffffff', '#c8372d']]

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }))
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; scene.add(ring)
  const carried = boat('#ffffff', '#c8372d'); carried.visible = false; scene.add(carried)
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 4), new THREE.MeshBasicMaterial({ color: '#ffcc33' }))
  marker.rotation.x = Math.PI; scene.add(marker)

  const target = new THREE.Vector3()
  const ray = new THREE.Raycaster()
  const dist2 = (a: Vec, b: Vec) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
  const zoom = 1

  const view: View = {
    renderer,
    resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight
      renderer.setSize(w, h, false)
      const aspect = w / h
      // paisagem: 24 m de altura visível; retrato: 19 m de largura visível
      const halfW = h > w ? 9.5 * zoom : 12 * zoom * aspect
      camera.left = -halfW; camera.right = halfW
      camera.top = halfW / aspect; camera.bottom = -camera.top
      camera.updateProjectionMatrix()
    },
    pick(cx, cy) {
      const r = canvas.getBoundingClientRect()
      const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1)
      const ray = new THREE.Raycaster()
      ray.setFromCamera(ndc, camera)
      const hit = new THREE.Vector3()
      return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit) ? { x: hit.x, z: hit.z } : null
    },
    project(p, y) {
      const v = new THREE.Vector3(p.x, y, p.z).project(camera)
      return { x: (v.x + 1) / 2 * canvas.clientWidth, y: (1 - v.y) / 2 * canvas.clientHeight, visible: Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 }
    },
    draw(g, dt) {
      const s = g.state
      const tune = g.city.tuning[s.level]
      for (const m of waterMats) if (m.map) m.map.offset.x -= dt * tune.boatSpeed * 0.6
      // jogador
      const prev = player.position.clone()
      player.position.set(s.player.x, 0, s.player.z)
      const mv = player.position.clone().sub(prev)
      if (mv.lengthSq() > 1e-6) player.rotation.y = Math.atan2(mv.x, mv.z)
      player.position.y = mv.lengthSq() > 1e-6 ? Math.abs(Math.sin(s.t * 12)) * 0.08 : 0
      // Lena: brinca, aponta o barco que foge, acena no reencontro
      const lp = lena.position.clone()
      lena.position.set(s.lena.x, 0, s.lena.z)
      const lm = lena.position.clone().sub(lp)
      const lArm = lena.getObjectByName('arm')!
      const fleeing = s.boat === 'fugindo' && s.boats.find(b => !b.decoy)
      if (fleeing && lm.lengthSq() < 1e-6) {
        lena.rotation.y = Math.atan2(fleeing.pos.x - s.lena.x, fleeing.pos.z - s.lena.z)
        lArm.rotation.x = -Math.PI / 2 + Math.sin(s.t * 6) * 0.1
      } else if (s.flags.includes('reencontro') && s.phase === 'explorar') {
        lena.rotation.y = Math.atan2(s.player.x - s.lena.x, s.player.z - s.lena.z)
        lArm.rotation.x = Math.PI + Math.sin(s.t * 8) * 0.5
      } else {
        if (lm.lengthSq() > 1e-6) lena.rotation.y = Math.atan2(lm.x, lm.z)
        lArm.rotation.x = Math.sin(s.t * 10) * (lm.lengthSq() > 1e-6 ? 0.6 : 0)
      }
      lena.position.y = lm.lengthSq() > 1e-6 ? Math.abs(Math.sin(s.t * 14)) * 0.1 : (fleeing ? Math.abs(Math.sin(s.t * 7)) * 0.12 : 0)
      // Frau Hug continua arrumando os pães, inclusive durante a conversa
      for (const n of npcs) {
        if (!n.def.work) continue
        const talking = s.phase === 'dialogo' && s.talking === n.def.id
        const work = talking ? Math.sin(s.t * 0.9) * 0.6 : Math.sin(s.hugWork * 0.8) * 1.8
        n.mesh.position.set(n.def.at.x + work, 0, n.def.at.z)
        n.mesh.getObjectByName('arm')!.rotation.x = -0.9 + Math.sin(s.t * 3) * 0.4
        if (n.bread) n.bread.visible = Math.cos(s.hugWork * 0.8) > 0
      }
      // carregando o barco
      carried.visible = s.carrying
      if (s.carrying) carried.position.set(s.player.x + 0.3, 1.1 + player.position.y, s.player.z + 0.2)
      // barcos
      const alive = new Set<number>()
      for (const bt of s.boats) {
        alive.add(bt.id)
        let m = boats.get(bt.id)
        if (!m) { const [sail, hull] = boatLook[bt.id] ?? boatLook[2]; m = boat(sail, hull); scene.add(m); boats.set(bt.id, m) }
        m.position.set(bt.pos.x, 0.02 + Math.sin(s.t * 4 + bt.id) * 0.02, bt.pos.z)
        m.rotation.y = -Math.atan2(bt.dir.z, bt.dir.x || 1e-6)
        m.visible = boatVisible(g, bt)
      }
      for (const [id, m] of boats) if (!alive.has(id)) { scene.remove(m); boats.delete(id) }
      // marcador do alvo de toque e seta do objetivo (A1)
      ring.visible = !!s.target
      if (s.target) ring.position.set(s.target.x, 0.05, s.target.z)
      const op = objectivePos(g)
      const onBoat = (s.boat === 'fugindo' && s.flags.includes('ajudando')) || s.phase === 'regata'
      const showMarker = !!op && (!onBoat || tune.marker) && s.phase !== 'dialogo' && s.phase !== 'fim'
      marker.visible = showMarker
      if (op && showMarker) marker.position.set(op.x, (onBoat ? 1.4 : 2.6) + Math.sin(s.t * 4) * 0.15, op.z)
      // prédios entre a câmera e o jogador (ou quem fala) ficam translúcidos
      const focus = [new THREE.Vector3(s.player.x, 1, s.player.z), new THREE.Vector3(s.lena.x, 0.8, s.lena.z)]
      for (const n of city.npcs) if (n.node && (s.talking === n.id || dist2(s.player, n.at) < 100)) focus.push(new THREE.Vector3(n.at.x, 1, n.at.z))
      for (const sp of city.spots ?? []) if (s.talking === sp.id || dist2(s.player, sp.at) < 100) focus.push(new THREE.Vector3(sp.at.x, 0.9, sp.at.z))
      const hit = new Set<THREE.Object3D>()
      for (const f of focus) {
        ray.set(f.clone().addScaledVector(ISO, CAM_DIST), ISO.clone().negate())
        for (const h of ray.intersectObjects(occluders, true)) {
          if (h.distance > CAM_DIST - 0.5) break
          let o: THREE.Object3D | null = h.object
          while (o && !occluders.includes(o as THREE.Group)) o = o.parent
          if (o) hit.add(o)
        }
      }
      for (const o of occluders) {
        const want = hit.has(o) ? 0.18 : 1
        const cur = o.userData.fade as number
        if (Math.abs(cur - want) < 0.01) continue
        const v = cur + (want - cur) * Math.min(1, dt * 8)
        o.userData.fade = v
        o.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh) { const mat = m.material as THREE.Material; mat.opacity = v; mat.depthWrite = v > 0.9; m.castShadow = true } })
      }
      // câmera segue o jogador
      target.lerp(new THREE.Vector3(s.player.x, 0, s.player.z), Math.min(1, dt * 4))
      camera.position.copy(target).addScaledVector(ISO, CAM_DIST)
      camera.lookAt(target)
      renderer.render(scene, camera)
    },
  }
  target.set(map.anchors.start.x, 0, map.anchors.start.z)
  view.resize()
  return view
}
