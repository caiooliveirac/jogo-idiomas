// Horizonte de Freiburg: a cidade não acaba na borda do mapa.
// - Telhados ao longe: casario baixo (uma malha só, cores do Art Bible) num anel logo fora dos limites,
//   sumindo na névoa. Não ocupa nada que o mapa já desenha (caixas, água, canais).
// - Campo: chão de prado sob tudo, para o paralelepípedo não terminar no vazio.
// - Morros pintados: três cristas em camadas (perto mais escura, longe mais clara e azulada),
//   Floresta Negra alta a leste/sudeste, Schlossberg colado ao centro a leste com a torre,
//   planície do Reno baixa a oeste. Acompanham a câmera como um cenário de fundo (sem paralaxe).
// - Estrelas à noite.
// Tudo é desenhado com poucas chamadas: casario 1, árvores 1, campo 1, cristas 3, estrelas 1.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { MapData } from '../core/map.ts'

type Ret = { minX: number; maxX: number; minZ: number; maxZ: number }

/** Pseudoaleatório fixo (o horizonte é sempre o mesmo). */
function sorteio(semente: number) {
  let s = semente >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}

/** Retângulos e pontos que o mapa já ocupa: o casario de fundo não pode cair em cima. */
export function ocupado(map: MapData): (x: number, z: number, folga: number) => boolean {
  const caixas: Ret[] = map.boxes.map(b => ({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2 }))
  for (const c of map.canais ?? []) caixas.push({ minX: c.x - c.w / 2, maxX: c.x + c.w / 2, minZ: c.z - c.d / 2, maxZ: c.z + c.d / 2 })
  const linhas = [map.water, map.branchOk, map.branchWrong].filter(Boolean)
  const pertoDaLinha = (x: number, z: number, r: number) => linhas.some(pts => pts.some((a, i) => {
    if (i === 0) return false
    const b = pts[i - 1], dx = a.x - b.x, dz = a.z - b.z, l2 = dx * dx + dz * dz || 1
    const t = Math.max(0, Math.min(1, ((x - b.x) * dx + (z - b.z) * dz) / l2))
    return Math.hypot(x - (b.x + t * dx), z - (b.z + t * dz)) < r
  }))
  return (x, z, folga) => caixas.some(r => x > r.minX - folga && x < r.maxX + folga && z > r.minZ - folga && z < r.maxZ + folga) || pertoDaLinha(x, z, folga + 1)
}

const PAREDES = ['#d9c6a6', '#d4b892', '#c9b08c', '#dccbb0', '#c79f7e', '#cdb398', '#b9bfae', '#d3bca2']
const TELHAS = ['#9a4a35', '#8e3b2c', '#a8573d', '#7d3a2e', '#94503c', '#6b4a3a']

/** Uma casa: caixa (sem fundo) + telhado de duas águas, com cor por vértice. */
function casa(w: number, d: number, h: number, parede: THREE.Color, telha: THREE.Color) {
  const corpo = new THREE.BoxGeometry(w, h, d).toNonIndexed()
  corpo.translate(0, h / 2, 0)
  const cume = Math.min(w, d) * 0.5
  const s = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.3, 0), new THREE.Vector2(w / 2 + 0.3, 0), new THREE.Vector2(0, cume)])
  const telhado = new THREE.ExtrudeGeometry(s, { depth: d + 0.6, bevelEnabled: false }).toNonIndexed()
  telhado.translate(0, h, -(d + 0.6) / 2)
  for (const [g, c] of [[corpo, parede], [telhado, telha]] as const) {
    const n = g.attributes.position.count, cor = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) cor.set([c.r, c.g, c.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(cor, 3))
    g.deleteAttribute('uv')
  }
  return [corpo, telhado]
}

/** Casario e arvoredo no anel logo fora dos limites. */
function casarioDeFundo(map: MapData) {
  const b = map.bounds, rnd = sorteio(1457)
  const cheio = ocupado(map)
  const borda = 15, largura = 60, passo = 9.5
  const casas: THREE.BufferGeometry[] = [], arvores: THREE.BufferGeometry[] = []
  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
  for (let x = b.minX - borda - largura; x <= b.maxX + borda + largura; x += passo) {
    for (let z = b.minZ - borda - largura; z <= b.maxZ + borda + largura; z += passo) {
      const px = x + (rnd() - 0.5) * 3, pz = z + (rnd() - 0.5) * 3
      // distância até a borda do mapa (0 = encostado); dentro do chão da cidade não entra
      const fora = Math.max(b.minX - borda - px, px - (b.maxX + borda), b.minZ - borda - pz, pz - (b.maxZ + borda))
      if (fora < 0 || fora > largura) continue
      if (cheio(px, pz, 5)) continue
      const giro = (rnd() < 0.5 ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.25
      if (rnd() < 0.16) { // tufo de árvores entre os telhados
        for (let k = 0; k < 3; k++) {
          const r = 2.2 + rnd() * 1.8
          const copa = new THREE.IcosahedronGeometry(r, 1)
          copa.scale(1, 1.15, 1)
          copa.translate(px + (rnd() - 0.5) * 4, 3 + r, pz + (rnd() - 0.5) * 4)
          const c = new THREE.Color(['#3f5a3a', '#4a6640', '#566e45'][k % 3])
          const n = copa.attributes.position.count, cor = new Float32Array(n * 3)
          for (let i = 0; i < n; i++) { const t = 0.8 + 0.25 * Math.max(0, copa.attributes.position.getY(i) - 3 - r) / (2 * r); cor.set([c.r * t, c.g * t, c.b * t], i * 3) }
          copa.setAttribute('color', new THREE.BufferAttribute(cor, 3)); copa.deleteAttribute('uv')
          arvores.push(copa)
        }
        continue
      }
      const w = 6 + rnd() * 3, d = 6 + rnd() * 3
      // mais alto perto da cidade, baixando para a periferia
      const h = (7 + rnd() * 6) * (1 - 0.3 * fora / largura)
      const [corpo, telhado] = casa(w, d, h, new THREE.Color(PAREDES[Math.floor(rnd() * PAREDES.length)]), new THREE.Color(TELHAS[Math.floor(rnd() * TELHAS.length)]))
      tmp.compose(new THREE.Vector3(px, -0.3, pz), q.setFromEuler(e.set(0, giro, 0)), new THREE.Vector3(1, 1, 1))
      corpo.applyMatrix4(tmp); telhado.applyMatrix4(tmp)
      casas.push(corpo, telhado)
    }
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  const grupo = new THREE.Group(); grupo.name = 'casario-de-fundo'
  if (casas.length) { const m = new THREE.Mesh(mergeGeometries(casas), mat); m.name = 'telhados-ao-longe'; m.receiveShadow = true; grupo.add(m) }
  if (arvores.length) { const m = new THREE.Mesh(mergeGeometries(arvores), new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'arvores-ao-longe'; grupo.add(m) }
  return { grupo, casas: casas.length / 2, arvores: arvores.length }
}

/** Perfil (altura em m a 200 m) da crista pela direção: leste = +x, sul = +z. */
export function perfilCrista(angulo: number, camada: number, schlossberg = true) {
  // ângulo 0 = leste, π/2 = sul, π = oeste, 3π/2 = norte
  const a = ((angulo % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
  const leste = Math.cos(a), sul = Math.sin(a)
  // Floresta Negra a leste e sudeste (Schauinsland), baixa a oeste (planície do Reno, Vosges ao fundo)
  const serra = Math.max(0, 0.55 * leste + 0.45 * sul + 0.25)
  const vosges = Math.max(0, -leste) * (camada === 2 ? 0.35 : 0.08)
  const ondas = Math.sin(a * 5 + camada * 1.7) * 0.5 + Math.sin(a * 11 + camada) * 0.3 + Math.sin(a * 23 + camada * 3) * 0.15
  let h = 6 + (22 + camada * 8) * serra + 10 * vosges + ondas * (2 + 4 * serra)
  // Schlossberg: morro colado à cidade, a leste/nordeste (só na crista da frente)
  if (camada === 0 && schlossberg) {
    const dif = Math.atan2(Math.sin(a - 5.95), Math.cos(a - 5.95))
    h += 38 * Math.exp(-(dif * dif) / (2 * 0.16 * 0.16))
  }
  return Math.max(1.5, h)
}

/** Três cristas em anel; cada uma com sua cor de névoa (ar entre o olho e o morro). */
function cristas(schlossberg: boolean) {
  const grupo = new THREE.Group(); grupo.name = 'morros-ao-longe'
  const RAIOS = [196, 212, 226], N = 360
  const mats: THREE.MeshBasicMaterial[] = []
  for (let camada = 0; camada < 3; camada++) {
    const r = RAIOS[camada]
    const pos: number[] = [], cor: number[] = [], idx: number[] = []
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2
      // copas de pinheiro recortando o alto da crista da frente
      const pinheiros = camada === 0 ? Math.abs(Math.sin(i * 2.7)) * 0.9 : camada === 1 ? Math.abs(Math.sin(i * 1.9)) * 0.5 : 0
      const h = perfilCrista(a, camada, schlossberg) + pinheiros
      const x = Math.cos(a) * r, z = Math.sin(a) * r
      pos.push(x, -6, z, x, h, z)
      // pé do morro clareia (névoa no vale), o alto escurece um pouco: pintado, não fotográfico
      cor.push(1, 1, 1, 0.78, 0.8, 0.86)
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3))
    g.setIndex(idx)
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })
    mats.push(m)
    const malha = new THREE.Mesh(g, m); malha.name = `crista-${camada}`
    malha.renderOrder = -3 + camada // a de trás primeiro não importa (profundidade), mas ajuda o fundo
    malha.frustumCulled = false
    grupo.add(malha)
  }
  // Torre do Schlossberg (mirante de aço) sobre o morro: um risco fino, como no desenho
  if (!schlossberg) return { grupo, mats }
  const cone = new THREE.ConeGeometry(1.1, 9, 4)
  cone.setAttribute('color', new THREE.Float32BufferAttribute(new Array(cone.attributes.position.count * 3).fill(0.7), 3))
  const torre = new THREE.Mesh(cone, mats[0])
  const ang = 5.95
  torre.position.set(Math.cos(ang) * 195, perfilCrista(ang, 0) + 3.5, Math.sin(ang) * 195)
  torre.name = 'schlossbergturm'
  grupo.add(torre)
  return { grupo, mats }
}

function estrelas() {
  const rnd = sorteio(77), N = 700, pos = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    const az = rnd() * Math.PI * 2, el = 0.12 + Math.asin(rnd()) * 0.95
    pos.set([Math.cos(az) * Math.cos(el) * 220, Math.sin(el) * 220, Math.sin(az) * Math.cos(el) * 220], i * 3)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const m = new THREE.PointsMaterial({ color: '#f4f1ff', size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })
  const p = new THREE.Points(g, m); p.name = 'estrelas'; p.frustumCulled = false; p.renderOrder = -5
  return p
}

// cores de dia (crista da frente → de trás); à noite tudo vira silhueta azul
const DIA = ['#46664a', '#6f8a78', '#9aaeb0']
const NOITE = ['#141c30', '#1a2440', '#22304f']

export function montarHorizonte(map: MapData, rua: THREE.Object3D, freiburg = true) {
  const { grupo: casario, casas, arvores } = casarioDeFundo(map)
  rua.add(casario)
  // campo sob tudo (abaixo do chão da cidade, que o cobre): segue a câmera
  const campo = new THREE.Mesh(new THREE.CircleGeometry(240, 48), new THREE.MeshLambertMaterial({ color: '#7d8a5c' }))
  campo.rotation.x = -Math.PI / 2; campo.position.y = -0.3; campo.name = 'campo'; campo.receiveShadow = true
  rua.add(campo)
  const { grupo: morros, mats } = cristas(freiburg)
  rua.add(morros)
  const ceuEstrelado = estrelas()
  rua.add(ceuEstrelado)
  const tmp = new THREE.Color(), tmp2 = new THREE.Color()
  return {
    casas, arvores,
    /** Cor da hora: névoa = ar entre o olho e o morro; noite 0..1. */
    aplicar(corNevoa: string, noite: number) {
      const nevoa = new THREE.Color(corNevoa)
      mats.forEach((m, i) => {
        tmp.set(DIA[i]).lerp(nevoa, 0.18 + i * 0.22)
        tmp2.set(NOITE[i])
        m.color.copy(tmp).lerp(tmp2, noite)
      })
      ;(ceuEstrelado.material as THREE.PointsMaterial).opacity = Math.max(0, (noite - 0.5) * 1.8)
      ;(campo.material as THREE.MeshLambertMaterial).color.set('#7d8a5c').lerp(tmp2.set('#2a3040'), noite * 0.6)
    },
    /** A cada quadro: o fundo acompanha a câmera (o casario fica parado no mundo). */
    seguir(cam: THREE.Camera) {
      morros.position.set(cam.position.x, 0, cam.position.z)
      ceuEstrelado.position.copy(cam.position)
      campo.position.set(cam.position.x, -0.3, cam.position.z)
    },
  }
}
