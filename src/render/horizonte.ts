// Horizonte portável: a cidade não acaba na borda do mapa.
// - Telhados ao longe: casario baixo (uma malha só, cores do Art Bible) num anel logo fora dos limites,
//   sumindo na névoa. Não ocupa nada que o mapa já desenha (caixas, água, canais). Só em estilo europeu.
// - Campo: chão de prado sob tudo, para o paralelepípedo não terminar no vazio.
// - Morros pintados: as cristas que o pacote da cidade declara (`map.horizonte`, core/map.ts), da mais
//   perto à mais longe, cada uma com sua cor; o `marco` no alto (ex.: o Schlossberg com a torre) sobe
//   como destaque na crista da frente. Sem declaração: morros verdes genéricos pelo estilo.
//   Acompanham a câmera como um cenário de fundo (sem paralaxe).
// - Estrelas à noite.
// Tudo é desenhado com poucas chamadas: casario 1, árvores 1, campo 1, cristas N, estrelas 1.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { HorizonteMapa, MapData } from '../core/map.ts'
import { horizonteDoMapa } from './pacote.ts'

type Ret = { minX: number; maxX: number; minZ: number; maxZ: number }

/** Azimute do pacote (graus, 0 = +x, anti-horário) → ângulo do render (rad, 0 = leste/+x, π/2 = sul/+z). */
export function anguloDeAzimute(azimute: number): number {
  return -azimute * Math.PI / 180
}

/** Pseudoaleatório fixo (o horizonte é sempre o mesmo). */
function sorteio(semente: number) {
  let s = semente >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}

/** Retângulos e pontos que o mapa já ocupa: o casario de fundo não pode cair em cima. */
export function ocupado(map: MapData): (x: number, z: number, folga: number) => boolean {
  const caixas: Ret[] = map.boxes.map(b => ({ minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2 }))
  for (const c of map.canais ?? []) caixas.push({ minX: c.x - c.w / 2, maxX: c.x + c.w / 2, minZ: c.z - c.d / 2, maxZ: c.z + c.d / 2 })
  const linhas = [map.water, map.branchOk, map.branchWrong].filter((l): l is NonNullable<typeof l> => Boolean(l))
  const pertoDaLinha = (x: number, z: number, r: number) => linhas.some(pts => pts.some((a, i) => {
    if (i === 0) return false
    const b = pts[i - 1], dx = a.x - b.x, dz = a.z - b.z, l2 = dx * dx + dz * dz || 1
    const t = Math.max(0, Math.min(1, ((x - b.x) * dx + (z - b.z) * dz) / l2))
    return Math.hypot(x - (b.x + t * dx), z - (b.z + t * dz)) < r
  }))
  return (x, z, folga) => caixas.some(r => x > r.minX - folga && x < r.maxX + folga && z > r.minZ - folga && z < r.maxZ + folga) || pertoDaLinha(x, z, folga + 1)
}

const PAREDES = ['#e6d3b3', '#e2c49c', '#d6bb96', '#ead9bf', '#d9a98a', '#dcc3a6', '#c9cdb8', '#e4c9b0']
const TELHAS = ['#9a4a35', '#8e3b2c', '#a8573d', '#7d3a2e']
const VENEZIANAS = ['#3f6b52', '#2f5370', '#7a3b2e', '#5a5048', '#6d7f4a']

// Atlas pintado (2048 × 512): 8 fachadas de 8 × 12 m (256 × 384 px, 32 px/m) em cima, 4 telhados embaixo.
// Cada casa de fundo sorteia uma fachada por parede e um telhado; janelas centradas para caber em 6–8 m.
const ATLAS_W = 2048, ATLAS_H = 512, FACH_H = 384, PX = 32
const V0 = (ATLAS_H - FACH_H) / ATLAS_H // v onde começa a fachada (térreo)
export const ALTURAS_FUNDO = [7, 10] as const // térreo 3,5 m + 1 ou 2 andares de 3 m + 0,5 de cornija

function pintarAtlas(): THREE.Texture {
  // canvas incompleto (testes com DOM simulado): sem pintura, a geometria continua igual
  try { return pintarAtlasCanvas() } catch { return new THREE.Texture() }
}

function pintarAtlasCanvas(): THREE.Texture {
  if (typeof document === 'undefined') return new THREE.Texture()
  const c = document.createElement('canvas'); c.width = ATLAS_W; c.height = ATLAS_H
  const x = c.getContext('2d')
  if (!x) return new THREE.Texture()
  const rnd = sorteio(9091)
  for (let i = 0; i < 8; i++) {
    const ox = i * 256, chao = FACH_H // y do chão no canvas
    const Y = (m: number) => chao - m * PX // metro → pixel
    const reboco = PAREDES[i % PAREDES.length], venez = VENEZIANAS[i % VENEZIANAS.length]
    const enxaimel = i === 3 || i === 6
    x.fillStyle = reboco; x.fillRect(ox, 0, 256, FACH_H)
    // manchas leves de reboco (pintado à mão, não liso)
    for (let k = 0; k < 90; k++) {
      x.fillStyle = `rgba(${rnd() < 0.5 ? '255,250,235' : '90,70,50'},${0.03 + rnd() * 0.05})`
      x.fillRect(ox + rnd() * 256, rnd() * FACH_H, 8 + rnd() * 30, 6 + rnd() * 24)
    }
    // térreo: soco de arenito, porta em arco e vitrine ou janelas gradeadas
    x.fillStyle = i % 2 ? '#b0563f' : '#a99a83'; x.fillRect(ox, Y(0.6), 256, 0.6 * PX)
    if (i % 3 === 0) { x.fillStyle = '#c9b48f'; x.fillRect(ox, Y(3.4), 256, 2.8 * PX) } // térreo de pedra clara
    const porta = 128 + (i % 2 ? -64 : 64)
    x.fillStyle = '#4a3324'; x.fillRect(ox + porta - 14, Y(2.4), 28, 2.4 * PX)
    x.beginPath(); x.arc(ox + porta, Y(2.4), 14, Math.PI, 0); x.fill()
    const vit = 256 - porta
    x.fillStyle = '#3d4f55'; x.fillRect(ox + vit - 34, Y(2.5), 68, 1.6 * PX)
    x.fillStyle = 'rgba(255,240,200,0.25)'; x.fillRect(ox + vit - 30, Y(2.4), 20, 1.4 * PX)
    if (i % 2 === 0) { x.fillStyle = ['#8e3b2c', '#3f6b52', '#2f5370'][i % 3]; x.fillRect(ox + vit - 40, Y(2.9), 80, 10) } // toldo
    // cornija entre térreo e andares
    x.fillStyle = 'rgba(80,60,40,0.35)'; x.fillRect(ox, Y(3.5), 256, 4)
    // andares: três janelas centradas (−2, 0, +2 m do meio), venezianas e floreira
    for (let a = 0; a < 3; a++) {
      const base = 3.5 + a * 3
      if (enxaimel) {
        x.strokeStyle = '#5a3d2a'; x.lineWidth = 6
        x.strokeRect(ox + 3, Y(base + 3), 250, 3 * PX)
        for (const m of [0.6, 2.9, 5.1, 7.4]) { x.beginPath(); x.moveTo(ox + m * PX, Y(base)); x.lineTo(ox + m * PX, Y(base + 3)); x.stroke() }
        x.beginPath(); x.moveTo(ox + 0.6 * PX, Y(base)); x.lineTo(ox + 2.9 * PX, Y(base + 3)); x.moveTo(ox + 7.4 * PX, Y(base)); x.lineTo(ox + 5.1 * PX, Y(base + 3)); x.stroke()
      }
      for (const dm of [-2, 0, 2]) {
        const cx = ox + 128 + dm * PX, wy = Y(base + 2.3), ww = 0.9 * PX, wh = 1.4 * PX
        x.fillStyle = '#efe6d2'; x.fillRect(cx - ww / 2 - 3, wy - 3, ww + 6, wh + 6) // moldura
        x.fillStyle = '#41545a'; x.fillRect(cx - ww / 2, wy, ww, wh)
        x.fillStyle = 'rgba(200,225,235,0.35)'; x.fillRect(cx - ww / 2 + 2, wy + 2, ww / 2 - 3, wh / 2 - 2) // reflexo
        x.fillStyle = '#efe6d2'; x.fillRect(cx - 1, wy, 2, wh); x.fillRect(cx - ww / 2, wy + wh / 2 - 1, ww, 2)
        if (!enxaimel) { x.fillStyle = venez; x.fillRect(cx - ww / 2 - 14, wy, 11, wh); x.fillRect(cx + ww / 2 + 3, wy, 11, wh) }
        if ((a + i + dm) % 3 === 0) { // floreira com gerânio
          x.fillStyle = '#6b4a35'; x.fillRect(cx - ww / 2, wy + wh + 2, ww, 6)
          for (let f = 0; f < 6; f++) { x.fillStyle = f % 2 ? '#c8382c' : '#4e7a3a'; x.beginPath(); x.arc(cx - ww / 2 + 3 + f * 4.6, wy + wh, 3.2, 0, Math.PI * 2); x.fill() }
        }
      }
      x.fillStyle = 'rgba(80,60,40,0.25)'; x.fillRect(ox, Y(base + 3), 256, 3)
    }
    // sombra leve no pé da parede
    const g = x.createLinearGradient(0, Y(0.8), 0, chao); g.addColorStop(0, 'rgba(40,30,20,0)'); g.addColorStop(1, 'rgba(40,30,20,0.3)')
    x.fillStyle = g; x.fillRect(ox, Y(0.8), 256, 0.8 * PX)
  }
  // telhados: fiadas de telha (4 cores) em 512 × 128 cada
  for (let i = 0; i < 4; i++) {
    const ox = i * 512, oy = FACH_H
    x.fillStyle = TELHAS[i]; x.fillRect(ox, oy, 512, 128)
    for (let fila = 0; fila < 12; fila++) {
      const y = oy + fila * 10.7
      x.fillStyle = 'rgba(40,20,15,0.35)'; x.fillRect(ox, y + 8, 512, 2.5)
      for (let k = 0; k < 40; k++) {
        x.fillStyle = `rgba(${rnd() < 0.5 ? '255,200,170' : '60,30,20'},${0.08 + rnd() * 0.1})`
        x.fillRect(ox + ((k * 13 + fila * 7) % 64) * 8, y, 7, 8)
      }
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

/** Uma casa com fachada do atlas: 4 paredes (quads), 2 águas e 2 oitões; uv + cor por vértice. */
function casa(w: number, d: number, h: number, fachadas: number[], telha: number, tom: number) {
  const pos: number[] = [], uv: number[] = [], cor: number[] = []
  const tri = (p: number[][], q: number[][]) => { for (const v of p) pos.push(...v); for (const v of q) uv.push(...v); for (let k = 0; k < p.length; k++) cor.push(tom, tom, tom) }
  const vH = (y: number) => V0 + (y / 12) * (1 - V0)
  // paredes: frente/fundo (largura w, normal ±z) e lados (largura d, normal ±x); fachada centrada no meio do ladrilho
  const paredes: [number[], number[], number, number][] = [
    [[-w / 2, 0, d / 2], [w / 2, 0, d / 2], w, 0], [[w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], w, 1],
    [[w / 2, 0, d / 2], [w / 2, 0, -d / 2], d, 2], [[-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], d, 3],
  ]
  for (const [a, b, larg, k] of paredes) {
    const t = fachadas[k], mid = (t + 0.5) / 8, meia = Math.min(larg, 8) / 16 / 8
    const u0 = mid - meia, u1 = mid + meia
    const A = a, B = b, C = [b[0], h, b[2]], D = [a[0], h, a[2]]
    tri([A, B, C, A, C, D], [[u0, vH(0)], [u1, vH(0)], [u1, vH(h)], [u0, vH(0)], [u1, vH(h)], [u0, vH(h)]])
  }
  // telhado de duas águas ao longo de z (cume em x = 0), beiral de 0,3 m
  const cume = Math.min(w, 9) * 0.5, bx = w / 2 + 0.3, bz = d / 2 + 0.3
  const r0 = telha / 4, r1 = r0 + 0.25, vr = (y: number) => y * V0
  for (const s of [-1, 1]) {
    const E1 = [s * bx, h - 0.15, bz], E2 = [s * bx, h - 0.15, -bz], T1 = [0, h + cume, bz], T2 = [0, h + cume, -bz]
    const q = s > 0 ? [E1, E2, T2, E1, T2, T1] : [E2, E1, T1, E2, T1, T2]
    tri(q, [[r0, vr(0)], [r1, vr(0)], [r1, vr(1)], [r0, vr(0)], [r1, vr(1)], [r0, vr(1)]])
  }
  // oitões (triângulo de reboco): faixa lisa do alto da fachada
  for (const z of [d / 2, -d / 2]) {
    const t = fachadas[z > 0 ? 0 : 1], mid = t / 8 + 10 / ATLAS_W, vt = vH(4.6) // reboco liso entre a cornija e as janelas
    const p = z > 0 ? [[-w / 2, h, z], [w / 2, h, z], [0, h + cume - 0.1, z]] : [[w / 2, h, z], [-w / 2, h, z], [0, h + cume - 0.1, z]]
    tri(p, [[mid - 2 / ATLAS_W, vt - 0.004], [mid + 2 / ATLAS_W, vt - 0.004], [mid, vt]])
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3))
  g.computeVertexNormals()
  return g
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
          const ax = px + (rnd() - 0.5) * 4, az = pz + (rnd() - 0.5) * 4
          copa.translate(ax, 3 + r, az)
          // tronco (a copa não flutua)
          const tronco = new THREE.CylinderGeometry(0.22, 0.32, 3.6, 6).toNonIndexed()
          tronco.translate(ax, 1.5, az); tronco.deleteAttribute('uv')
          tronco.setAttribute('color', new THREE.Float32BufferAttribute(new Array(tronco.attributes.position.count).fill([0.29, 0.22, 0.16]).flat(), 3))
          arvores.push(tronco)
          const c = new THREE.Color(['#3f5a3a', '#4a6640', '#566e45'][k % 3])
          const n = copa.attributes.position.count, cor = new Float32Array(n * 3)
          for (let i = 0; i < n; i++) { const t = 0.8 + 0.25 * Math.max(0, copa.attributes.position.getY(i) - 3 - r) / (2 * r); cor.set([c.r * t, c.g * t, c.b * t], i * 3) }
          copa.setAttribute('color', new THREE.BufferAttribute(cor, 3)); copa.deleteAttribute('uv')
          arvores.push(copa)
        }
        continue
      }
      const w = 6 + rnd() * 2, d = 6 + rnd() * 2.5
      // dois andares perto da cidade, um na periferia
      const h = ALTURAS_FUNDO[rnd() < 0.75 - 0.5 * fora / largura ? 1 : 0]
      const f = () => Math.floor(rnd() * 8)
      const g = casa(w, d, h, [f(), f(), f(), f()], Math.floor(rnd() * 4), 0.9 + rnd() * 0.1)
      tmp.compose(new THREE.Vector3(px, -0.3, pz), q.setFromEuler(e.set(0, giro, 0)), new THREE.Vector3(1, 1, 1))
      g.applyMatrix4(tmp)
      casas.push(g)
    }
  }
  const grupo = new THREE.Group(); grupo.name = 'casario-de-fundo'
  if (casas.length) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: pintarAtlas() })
    const m = new THREE.Mesh(mergeGeometries(casas), mat); m.name = 'telhados-ao-longe'; m.receiveShadow = true; grupo.add(m)
    for (const g of casas) g.dispose()
  }
  if (arvores.length) {
    const m = new THREE.Mesh(mergeGeometries(arvores), new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'arvores-ao-longe'; grupo.add(m)
    for (const g of arvores) g.dispose()
  }
  return { grupo, casas: casas.length, arvores: arvores.length }
}

// Encenação do fundo (constantes do render, não do conteúdo): os anéis comprimem as distâncias
// declaradas (cenário sem paralaxe); as alturas relativas do perfil viram metros por camada.
const RAIOS = [196, 212, 226]
const ESCALA_ALTURA = [34, 40, 52]
/** Altura (m) por unidade de `marco.altura` e largura (rad) do morro de destaque. */
const MARCO_ESCALA = 42, MARCO_LARGURA = 0.16

/** Interpolação periódica do perfil declarado (azimute → altura relativa), no ângulo do render. */
function alturaPerfil(a: number, perfil: { azimute: number; altura: number }[]): number {
  const pontos = perfil.map(p => ({ a: ((anguloDeAzimute(p.azimute) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), h: p.altura }))
    .sort((p, q) => p.a - q.a)
  if (!pontos.length) return 0
  const ang = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
  let i = pontos.findIndex(p => p.a >= ang)
  if (i < 0) i = pontos.length // depois do último: volta ao primeiro (anel fechado)
  const prox = pontos[i % pontos.length], ant = pontos[(i - 1 + pontos.length) % pontos.length]
  const faixa = ((prox.a - ant.a) + Math.PI * 2) % (Math.PI * 2) || Math.PI * 2
  const t = (((ang - ant.a) + Math.PI * 2) % (Math.PI * 2)) / faixa
  return ant.h + (prox.h - ant.h) * t
}

/** Perfil (altura em m) da crista pela direção: leste = +x, sul = +z.
 * Com `map.horizonte` declarado, o perfil e o marco de destaque vêm dos dados da cidade;
 * sem declaração, morros verdes genéricos (serra a leste/sudeste, planície a oeste). */
export function perfilCrista(angulo: number, camada: number, horizonte?: HorizonteMapa) {
  // ângulo 0 = leste, π/2 = sul, π = oeste, 3π/2 = norte
  const a = ((angulo % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
  const ondas = Math.sin(a * 5 + camada * 1.7) * 0.5 + Math.sin(a * 11 + camada) * 0.3 + Math.sin(a * 23 + camada * 3) * 0.15
  const crista = horizonte?.cristas?.[camada]
  let h: number
  if (crista) {
    h = alturaPerfil(a, crista.perfil) * (ESCALA_ALTURA[camada] ?? ESCALA_ALTURA[ESCALA_ALTURA.length - 1])
    // Marco no alto (ex.: Schlossberg): morro de destaque colado à cidade, na crista da frente.
    // A textura de ondas some no topo do marco para ele ser sempre o ponto mais alto da camada.
    let destaque = 0
    const marco = horizonte?.marco
    if (marco && camada === 0) {
      const ang = anguloDeAzimute(marco.azimute)
      const dif = Math.atan2(Math.sin(a - ang), Math.cos(a - ang))
      destaque = Math.exp(-(dif * dif) / (2 * MARCO_LARGURA * MARCO_LARGURA))
      h += marco.altura * MARCO_ESCALA * destaque
    }
    h += ondas * 2 * (1 - destaque)
  } else {
    const leste = Math.cos(a), sul = Math.sin(a)
    const serra = Math.max(0, 0.55 * leste + 0.45 * sul + 0.25)
    const vosges = Math.max(0, -leste) * (camada === 2 ? 0.35 : 0.08)
    h = 6 + (22 + camada * 8) * serra + 10 * vosges + ondas * (2 + 4 * serra)
  }
  return Math.max(1.5, h)
}

/** Cristas em anel (uma por camada declarada; 3 genéricas sem declaração); cada uma com sua cor de névoa. */
function cristas(h?: HorizonteMapa) {
  const grupo = new THREE.Group(); grupo.name = 'morros-ao-longe'
  const camadas = h?.cristas?.length || 3, N = 360
  const mats: THREE.MeshBasicMaterial[] = []
  for (let camada = 0; camada < camadas; camada++) {
    const r = RAIOS[camada] ?? RAIOS[RAIOS.length - 1] + 14 * (camada - RAIOS.length + 1)
    const pos: number[] = [], cor: number[] = [], idx: number[] = []
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2
      // copas de pinheiro recortando o alto da crista da frente
      const pinheiros = camada === 0 ? Math.abs(Math.sin(i * 2.7)) * 0.9 : camada === 1 ? Math.abs(Math.sin(i * 1.9)) * 0.5 : 0
      const altura = perfilCrista(a, camada, h) + pinheiros
      const x = Math.cos(a) * r, z = Math.sin(a) * r
      pos.push(x, -6, z, x, altura, z)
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
  // Torre sobre o marco (mirante de aço): um risco fino, como no desenho; só se o pacote declarar
  // `torre: true` no marco (ex.: Schlossberg). Marco sem torre (Vosges, Higashiyama…) é só o morro.
  const marco = h?.marco
  if (!marco?.torre) return { grupo, mats }
  const cone = new THREE.ConeGeometry(1.1, 9, 4)
  cone.setAttribute('color', new THREE.Float32BufferAttribute(new Array(cone.attributes.position.count * 3).fill(0.7), 3))
  const malhaTorre = new THREE.Mesh(cone, mats[0])
  const ang = anguloDeAzimute(marco.azimute)
  malhaTorre.position.set(Math.cos(ang) * 195, perfilCrista(ang, 0, h) + 3.5, Math.sin(ang) * 195)
  malhaTorre.name = 'torre-horizonte'
  grupo.add(malhaTorre)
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
const CAMPO = '#7d8a5c'
/** Paleta do fundo por estilo de cidade. Europa/Japão: morros verdes da Floresta Negra/Higashiyama (como sempre).
 * Egito: Muqattam e deserto em ocre e areia, campo de terra batida, que casam com o arenito do Cairo. */
export const PALETA_HORIZONTE: Record<'padrao' | 'egito', { dia: string[]; campo: string }> = {
  padrao: { dia: DIA, campo: CAMPO },
  egito: { dia: ['#a8875c', '#c2a57c', '#d9c7a4'], campo: '#c4a777' },
}

export function montarHorizonte(map: MapData, rua: THREE.Object3D) {
  const h = horizonteDoMapa(map)
  let casas = 0, arvores = 0
  let grupoFundo: THREE.Group | null = null
  // o casario de fundo é pintado com fachadas europeias: só em cidade de estilo europeu (Kyoto, Xi'an, Cairo: nada)
  const comCasario = !map.estilo || map.estilo === 'europa'
  if (comCasario) {
    const fundo = casarioDeFundo(map)
    casas = fundo.casas; arvores = fundo.arvores
    grupoFundo = fundo.grupo
    rua.add(grupoFundo)
  }
  const base = PALETA_HORIZONTE[map.estilo === 'egito' ? 'egito' : 'padrao']
  // cada crista declarada traz a sua cor; sem declaração, a paleta do estilo
  const corDia = (i: number) => h?.cristas?.[i]?.cor ?? base.dia[i % base.dia.length]
  const campoCor = base.campo
  // campo sob tudo (abaixo do chão da cidade, que o cobre): segue a câmera
  const campo = new THREE.Mesh(new THREE.CircleGeometry(240, 48), new THREE.MeshLambertMaterial({ color: campoCor }))
  campo.rotation.x = -Math.PI / 2; campo.position.y = -0.3; campo.name = 'campo'; campo.receiveShadow = true
  rua.add(campo)
  const { grupo: morros, mats } = cristas(h)
  rua.add(morros)
  const ceuEstrelado = estrelas()
  rua.add(ceuEstrelado)
  const tmp = new THREE.Color(), tmp2 = new THREE.Color()
  let descartado = false
  return {
    casas, arvores,
    /** Cor da hora: névoa = ar entre o olho e o morro; noite 0..1. */
    aplicar(corNevoa: string, noite: number) {
      if (descartado) return
      const nevoa = new THREE.Color(corNevoa)
      mats.forEach((m, i) => {
        tmp.set(corDia(i)).lerp(nevoa, 0.18 + i * 0.22)
        tmp2.set(NOITE[i % NOITE.length])
        m.color.copy(tmp).lerp(tmp2, noite)
      })
      ;(ceuEstrelado.material as THREE.PointsMaterial).opacity = Math.max(0, (noite - 0.5) * 1.8)
      ;(campo.material as THREE.MeshLambertMaterial).color.set(campoCor).lerp(tmp2.set('#2a3040'), noite * 0.6)
    },
    /** A cada quadro: o fundo acompanha a câmera (o casario fica parado no mundo). */
    seguir(cam: THREE.Camera) {
      if (descartado) return
      morros.position.set(cam.position.x, 0, cam.position.z)
      ceuEstrelado.position.copy(cam.position)
      campo.position.set(cam.position.x, -0.3, cam.position.z)
    },
    /** Libera geometrias, materiais e CanvasTexture do atlas do horizonte. */
    dispose() {
      if (descartado) return
      descartado = true
      const descartarObj = (raiz: THREE.Object3D | null) => {
        if (!raiz) return
        const geos = new Set<THREE.BufferGeometry>()
        const materiais = new Set<THREE.Material>()
        const texturas = new Set<THREE.Texture>()
        raiz.traverse(o => {
          const g = (o as THREE.Mesh).geometry
          if (g) geos.add(g)
          const raw = (o as { material?: THREE.Material | THREE.Material[] }).material
          if (!raw) return
          for (const mt of Array.isArray(raw) ? raw : [raw]) {
            if (!mt) continue
            materiais.add(mt)
            const mapTex = (mt as THREE.MeshLambertMaterial).map
            if (mapTex) texturas.add(mapTex)
          }
        })
        raiz.removeFromParent()
        raiz.clear()
        for (const t of texturas) t.dispose?.()
        for (const mt of materiais) mt.dispose?.()
        for (const g of geos) g.dispose?.()
      }
      descartarObj(grupoFundo)
      descartarObj(campo)
      descartarObj(morros)
      descartarObj(ceuEstrelado)
      mats.length = 0
    },
  }
}
