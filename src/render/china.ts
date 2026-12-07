// Arquitetura chinesa em greybox (Xi'an, 07/12): telhado chinês de beiral largo com pontas levantadas,
// Torre do Tambor (鼓楼) sobre base de tijolo cinza com pavilhão vermelho e telhado duplo, Grande Mesquita
// de Huajuexiang com o pavilhão octogonal Xingxinlou (化觉巷 省心楼, sino-islâmico: sem cúpula), arco paifang
// (牌坊) passável por baixo, casas-loja de Xi'an em tijolo cinza/madeira vermelha com lanternas e quiosque
// de rua coberto. Formas simples e instanciadas; a arte pintada troca estas funções depois (T-05).
// Não é kit de Freiburg nem de Kyoto: nada de enxaimel, duas águas europeias, treliça koshi ou torii.
import * as THREE from 'three'
import { escala, wallHeight } from '../core/escala.ts'
import { streetSide, sideAngle } from '../core/entrada.ts'
import type { Box } from '../core/map.ts'
import { marcarCompartilhado } from './descarte.ts'

const unit = marcarCompartilhado(new THREE.BoxGeometry())
const TIJOLO = '#7d807d', TIJOLO_ESCURO = '#585c5e', PEDRA = '#9b9a94'
const VERMELHO = '#a92c24', MADEIRA_ESCURA = '#47251d', MADEIRA = '#7b4d2f'
const TELHA = '#343a40', CUME = '#22262b', DOURADO = '#c99a3b', PAPEL = '#efe5cf'
const LANTERNA = '#d63327'

/** Lado da fachada (0 = +z, 1 = +x, 2 = −z, 3 = −x): a `frente` explícita do mapa manda;
 * senão, o lado da rua (entrada.ts). Sem isto, a fileira contínua da Beiyuanmen (w > d) cairia no
 * palpite norte/sul de `streetSide` e esconderia placa, treliça e lanternas entre os vizinhos. */
function ladoDaFrente(b: Box): number {
  if (b.frente) return { '+z': 0, '+x': 1, '-z': 2, '-x': 3 }[b.frente]
  return (4 + Math.round(sideAngle[streetSide(b)] / (Math.PI / 2))) % 4
}

function instanciar(group: THREE.Group, partes: { m: THREE.Matrix4; c: string }[]) {
  if (!partes.length) return
  const mesh = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ roughness: 0.85 }), partes.length)
  partes.forEach((p, i) => { mesh.setMatrixAt(i, p.m); mesh.setColorAt(i, new THREE.Color(p.c)) })
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
}

function lanterna(x: number, y: number, z: number, r = 0.2): THREE.Group {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  const corpo = new THREE.Mesh(
    new THREE.SphereGeometry(r, 10, 8),
    new THREE.MeshStandardMaterial({ color: LANTERNA, emissive: '#ff7a33', emissiveIntensity: 0.45, roughness: 0.55 }),
  )
  corpo.scale.set(1, 1.2, 1)
  g.add(corpo)
  const aroMat = new THREE.MeshStandardMaterial({ color: DOURADO, roughness: 0.5 })
  for (const s of [-1, 1]) {
    const aro = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, 0.05, 8), aroMat)
    aro.position.y = s * r * 1.15
    g.add(aro)
  }
  const borla = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, r * 0.8, 6), new THREE.MeshStandardMaterial({ color: LANTERNA, roughness: 0.8 }))
  borla.position.y = -r * 1.55
  g.add(borla)
  return g
}

/**
 * Telhado chinês (歇山 / beiral largo): faixa de vigas sob o beiral, dois lances de água para sugerir
 * a curva côncava, pontas de canto levantadas (飞檐) e cumeeira com ornamentos nas extremidades.
 */
export function telhadoChines(w: number, d: number, h: number, cor = TELHA, beiral = 1.2): THREE.Group {
  const g = new THREE.Group()
  g.name = 'telhado-chines'
  const mat = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.82, flatShading: true })
  const W = w + 2 * beiral, D = d + 2 * beiral

  // faixa escura de cachorros/beiral (斗拱 simplificado) + filete dourado
  const friso = new THREE.Mesh(unit, new THREE.MeshStandardMaterial({ color: MADEIRA_ESCURA, roughness: 0.85 }))
  friso.scale.set(w + beiral * 0.6, 0.22, d + beiral * 0.6)
  friso.position.y = 0.11
  g.add(friso)

  const laje = new THREE.Mesh(unit, mat)
  laje.scale.set(W, 0.18, D)
  laje.position.y = 0.28
  laje.castShadow = true
  g.add(laje)

  // saia inferior mais aberta + corpo superior mais íngreme (silhueta côncava chinesa)
  const h1 = h * 0.42, h2 = h * 0.58
  const geoBase = new THREE.CylinderGeometry(0.46, Math.SQRT1_2, 1, 4, 1)
  geoBase.rotateY(Math.PI / 4)
  const saia = new THREE.Mesh(geoBase, mat)
  saia.scale.set(W * 0.98, h1, D * 0.98)
  saia.position.y = 0.37 + h1 / 2
  saia.castShadow = true
  g.add(saia)

  const geoTopo = new THREE.CylinderGeometry(0.16, 0.46, 1, 4, 1)
  geoTopo.rotateY(Math.PI / 4)
  const topo = new THREE.Mesh(geoTopo, mat)
  topo.scale.set(W * 0.98, h2, D * 0.98)
  topo.position.y = 0.37 + h1 + h2 / 2
  topo.castShadow = true
  g.add(topo)

  // pontas de beiral levemente voltadas para cima nos 4 cantos
  const tipMat = new THREE.MeshStandardMaterial({ color: CUME, roughness: 0.78 })
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const ponta = new THREE.Mesh(unit, tipMat)
    ponta.scale.set(0.38, 0.14, 0.38)
    ponta.position.set(sx * (W / 2 + 0.08), 0.42, sz * (D / 2 + 0.08))
    ponta.rotation.set(-sz * 0.28, 0, sx * 0.28)
    g.add(ponta)
  }

  // cumeeira central e ornamentos nas pontas (吻兽)
  const cumeMat = new THREE.MeshStandardMaterial({ color: CUME, roughness: 0.75 })
  const longoX = W >= D
  const cumeLen = (longoX ? W : D) * 0.28
  const cume = new THREE.Mesh(unit, cumeMat)
  cume.scale.set(longoX ? cumeLen : 0.32, 0.32, longoX ? 0.32 : cumeLen)
  cume.position.y = 0.37 + h + 0.08
  g.add(cume)

  const ouroMat = new THREE.MeshStandardMaterial({ color: DOURADO, roughness: 0.55 })
  for (const s of [-1, 1]) {
    const fin = new THREE.Mesh(unit, ouroMat)
    fin.scale.set(0.24, 0.42, 0.24)
    fin.position.set(longoX ? s * (cumeLen / 2) : 0, 0.37 + h + 0.28, longoX ? 0 : s * (cumeLen / 2))
    g.add(fin)
  }

  return g
}

/**
 * Torre do Tambor (鼓楼): base alta de tijolo cinza com parapeito e portal em arco,
 * encimada por pavilhão de pilares vermelhos e telhado duplo chinês.
 */
export function torreTambor(b: Box, group: THREE.Group) {
  const partes: { m: THREE.Matrix4; c: string }[] = []
  const pose = new THREE.Object3D()
  const p = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) => {
    pose.rotation.set(0, 0, 0)
    pose.position.set(x, y, z)
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    partes.push({ m: pose.matrix.clone(), c })
  }

  const baseH = wallHeight(b)
  // soco de pedra e cornija + parapeito ameado no alto da base de tijolo cinza
  p(b.x, 0.25, b.z, b.w + 1.0, 0.5, b.d + 1.0, PEDRA)
  p(b.x, baseH - 0.12, b.z, b.w + 0.5, 0.28, b.d + 0.5, TIJOLO_ESCURO)
  // nicho em arco escuro na frente (e atrás) simulando a passagem sob a Torre do Tambor
  for (const sz of [-1, 1]) {
    p(b.x, baseH * 0.36, b.z + sz * (b.d / 2 + 0.04), Math.min(4.2, b.w * 0.28), baseH * 0.72, 0.1, '#262422')
    p(b.x, baseH * 0.74, b.z + sz * (b.d / 2 + 0.06), Math.min(4.8, b.w * 0.32), 0.32, 0.14, PEDRA)
  }

  // 1º andar de madeira sobre a base: núcleo escuro cercado por varanda de pilares vermelhos
  const pav1H = 3.2
  const pav1W = b.w * 0.82, pav1D = b.d * 0.78
  p(b.x, baseH + pav1H / 2, b.z, pav1W - 1.2, pav1H, pav1D - 1.2, MADEIRA_ESCURA)
  // portas de treliça no centro da fachada sul (voltada para a rua)
  p(b.x, baseH + pav1H * 0.45, b.z + pav1D / 2 - 0.55, pav1W * 0.42, pav1H * 0.7, 0.1, VERMELHO)
  // placa dourada central ("鼓楼") no frontão
  p(b.x, baseH + pav1H - 0.45, b.z + pav1D / 2 + 0.08, 2.6, 0.72, 0.14, '#241b16')
  p(b.x, baseH + pav1H - 0.45, b.z + pav1D / 2 + 0.14, 2.2, 0.48, 0.06, DOURADO)

  // pilares vermelhos em volta da galeria inferior
  for (const [eixo, comp, fixo] of [['x', pav1W, pav1D], ['z', pav1D, pav1W]] as const) {
    const n = Math.max(2, Math.round(comp / 2.6))
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
      const t = -comp / 2 + (comp * i) / n
      if (eixo === 'x') p(b.x + t, baseH + pav1H / 2, b.z + s * (fixo / 2), 0.32, pav1H, 0.32, VERMELHO)
      else p(b.x + s * (fixo / 2), baseH + pav1H / 2, b.z + t, 0.32, pav1H, 0.32, VERMELHO)
    }
  }
  // balaustrada baixa da galeria
  for (const s of [-1, 1]) {
    p(b.x, baseH + 0.55, b.z + s * (pav1D / 2 + 0.2), pav1W + 0.4, 0.7, 0.14, TIJOLO)
    p(b.x + s * (pav1W / 2 + 0.2), baseH + 0.55, b.z, 0.14, 0.7, pav1D + 0.4, TIJOLO)
  }

  // 2º andar recuado (telhado duplo)
  const yTelh1 = baseH + pav1H
  const pav2H = 2.1, pav2W = b.w * 0.58, pav2D = b.d * 0.54
  const yPav2 = yTelh1 + 1.2
  p(b.x, yPav2 + pav2H / 2, b.z, pav2W - 0.6, pav2H, pav2D - 0.6, MADEIRA_ESCURA)
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) {
    p(b.x + sx * (pav2W / 2), yPav2 + pav2H / 2, b.z + sz * (pav2D / 2), 0.28, pav2H, 0.28, VERMELHO)
  }

  instanciar(group, partes)

  const roofColor = b.roof ?? TELHA
  const t1 = telhadoChines(pav1W, pav1D, Math.min(pav1W, pav1D) * 0.22, roofColor, 1.5)
  t1.position.set(b.x, yTelh1, b.z)
  group.add(t1)

  const t2 = telhadoChines(pav2W, pav2D, Math.min(pav2W, pav2D) * 0.32, roofColor, 1.2)
  t2.position.set(b.x, yPav2 + pav2H, b.z)
  group.add(t2)

  // lanternas vermelhas penduradas na galeria voltada para a rua
  for (const sx of [-0.32, 0.32]) {
    group.add(lanterna(b.x + sx * pav1W, baseH + pav1H - 0.65, b.z + pav1D / 2 + 0.55, 0.24))
  }
}

/**
 * Arco paifang (牌坊): dois pilares vermelhos sobre plintos de pedra, travessas com placa central
 * dourada e cobertura escalonada de telhas. A colisão é só dos pilares (entrada.ts).
 */
export function paifang(b: Box, group: THREE.Group) {
  const altura = wallHeight(b)
  const ao = b.w >= b.d, vao = ao ? b.w : b.d
  const pillarMat = new THREE.MeshStandardMaterial({ color: b.color ?? VERMELHO, roughness: 0.68 })
  const pedraMat = new THREE.MeshStandardMaterial({ color: PEDRA, roughness: 0.9 })
  const escuroMat = new THREE.MeshStandardMaterial({ color: MADEIRA_ESCURA, roughness: 0.8 })
  const ouroMat = new THREE.MeshStandardMaterial({ color: DOURADO, roughness: 0.5 })

  for (const s of [-1, 1]) {
    const px = b.x + (ao ? s * (vao / 2 - 0.4) : 0)
    const pz = b.z + (ao ? 0 : s * (vao / 2 - 0.4))
    // base de pedra (抱鼓石 simplificado)
    const base = new THREE.Mesh(unit, pedraMat)
    base.scale.set(0.72, 0.85, 0.72)
    base.position.set(px, 0.425, pz)
    base.castShadow = base.receiveShadow = true
    group.add(base)

    const pilar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, altura, 12), pillarMat)
    pilar.position.set(px, altura / 2, pz)
    pilar.castShadow = true
    group.add(pilar)

    // mini-telhado coroando cada pilar lateral
    const aba = telhadoChines(ao ? 1.4 : 0.9, ao ? 0.9 : 1.4, 0.65, b.roof ?? TELHA, 0.35)
    aba.position.set(px, altura - 0.15, pz)
    group.add(aba)
  }

  // duas travessas horizontais (额枋) no alto, mantendo o vão inferior completamente livre
  const beamW = ao ? vao - 0.2 : 0.38, beamD = ao ? 0.38 : vao - 0.2
  const vigaBaixa = new THREE.Mesh(unit, pillarMat)
  vigaBaixa.scale.set(beamW, 0.32, beamD)
  vigaBaixa.position.set(b.x, altura - 1.15, b.z)
  vigaBaixa.castShadow = true
  group.add(vigaBaixa)

  const vigaAlta = new THREE.Mesh(unit, escuroMat)
  vigaAlta.scale.set(ao ? vao + 0.5 : 0.46, 0.34, ao ? 0.46 : vao + 0.5)
  vigaAlta.position.set(b.x, altura - 0.15, b.z)
  vigaAlta.castShadow = true
  group.add(vigaAlta)

  // placa central (匾额) entre as vigas
  const placa = new THREE.Mesh(unit, escuroMat)
  placa.scale.set(ao ? Math.min(2.6, vao * 0.42) : 0.42, 0.64, ao ? 0.42 : Math.min(2.6, vao * 0.42))
  placa.position.set(b.x, altura - 0.65, b.z)
  group.add(placa)
  const borda = new THREE.Mesh(unit, ouroMat)
  borda.scale.set(ao ? Math.min(2.2, vao * 0.35) : 0.46, 0.42, ao ? 0.46 : Math.min(2.2, vao * 0.35))
  borda.position.set(b.x, altura - 0.65, b.z)
  group.add(borda)

  // cobertura central mais alta do paifang
  const tCentral = telhadoChines(ao ? vao * 0.68 : 1.0, ao ? 1.0 : vao * 0.68, 0.95, b.roof ?? TELHA, 0.45)
  tCentral.position.set(b.x, altura + 0.15, b.z)
  group.add(tCentral)

  // duas lanternas vermelhas altas (acima de 3 m, fora da altura do jogador)
  for (const s of [-1, 1]) {
    const lx = b.x + (ao ? s * (vao * 0.28) : 0)
    const lz = b.z + (ao ? 0 : s * (vao * 0.28))
    group.add(lanterna(lx, Math.max(3.2, altura - 1.55), lz, 0.2))
  }
}

/**
 * Casa-loja tradicional de Xi'an: paredes de tijolo cinza, pilares e treliças em madeira vermelha,
 * placa de loja com filete dourado, beiral entre pavimentos e lanternas junto à porta.
 */
export function lojaXian(b: Box, group: THREE.Group) {
  const partes: { m: THREE.Matrix4; c: string }[] = []
  const pose = new THREE.Object3D()
  const altura = wallHeight(b)
  const lado = ladoDaFrente(b)
  const angulo = lado * Math.PI / 2, nx = Math.sin(angulo), nz = Math.cos(angulo)
  const largura = lado % 2 ? b.d : b.w, fundo = lado % 2 ? b.w : b.d
  const posMundo = (x: number, y: number, fora: number) =>
    new THREE.Vector3(b.x + x * nz + (fundo / 2 + fora) * nx, y, b.z - x * nx + (fundo / 2 + fora) * nz)
  const peca = (x: number, y: number, fora: number, w: number, h: number, d: number, c: string) => {
    pose.rotation.set(0, angulo, 0)
    pose.position.copy(posMundo(x, y, fora))
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    partes.push({ m: pose.matrix.clone(), c })
  }

  const terreo = escala.predio.terreo
  // pilares vermelhos de canto + soco escuro + viga do térreo
  for (const s of [-1, 1]) peca(s * (largura / 2 - 0.14), altura / 2, 0.06, 0.28, altura, 0.26, VERMELHO)
  peca(0, 0.25, 0.04, largura, 0.5, 0.12, TIJOLO_ESCURO)
  peca(0, terreo, 0.08, largura, 0.24, 0.24, VERMELHO)

  // treliça chinesa de madeira vermelha no térreo, deixando o vão da porta livre no centro
  const porta = escala.porta.largura + 0.5
  for (const s of [-1, 1]) {
    peca(s * (porta / 2 + 0.08), terreo / 2, 0.07, 0.18, terreo - 0.1, 0.18, VERMELHO)
  }
  const larguraPainel = (largura - porta) / 2 - 0.4
  if (larguraPainel > 0.6) {
    for (const s of [-1, 1]) {
      const cx = s * (porta / 2 + 0.2 + larguraPainel / 2)
      peca(cx, terreo * 0.52, 0.04, larguraPainel, terreo * 0.62, 0.04, PAPEL)
      peca(cx, terreo * 0.52, 0.07, larguraPainel, 0.06, 0.06, MADEIRA_ESCURA)
      peca(cx, terreo * 0.52, 0.07, 0.06, terreo * 0.64, 0.06, MADEIRA_ESCURA)
    }
  }
  // placa tradicional (牌匾) escura com filete dourado acima da porta
  peca(0, terreo - 0.32, 0.12, Math.min(2.6, largura * 0.45), 0.52, 0.1, '#261c17')
  peca(0, terreo - 0.32, 0.16, Math.min(2.2, largura * 0.38), 0.32, 0.04, DOURADO)

  // beiral inclinado entre pavimentos
  pose.rotation.set(0.32, angulo, 0, 'YXZ')
  pose.position.copy(posMundo(0, terreo + 0.32, 0.55))
  pose.scale.set(largura + 0.5, 0.12, 1.15)
  pose.updateMatrix()
  partes.push({ m: pose.matrix.clone(), c: b.roof ?? TELHA })
  pose.rotation.set(0, 0, 0)

  // janelas com moldura vermelha no andar superior
  if (altura > terreo + 1.5) {
    const y = terreo + (altura - terreo) / 2 + 0.25
    const nJan = largura >= 9 ? 2 : 1
    for (let i = 0; i < nJan; i++) {
      const cx = nJan === 1 ? 0 : (i === 0 ? -largura * 0.22 : largura * 0.22)
      peca(cx, y, 0.04, 1.4, 1.1, 0.04, PAPEL)
      peca(cx, y, 0.07, 1.5, 0.08, 0.06, VERMELHO)
      peca(cx, y, 0.07, 0.08, 1.16, 0.06, VERMELHO)
    }
  }

  instanciar(group, partes)

  // duas lanternas vermelhas flanqueando a porta
  for (const s of [-1, 1]) {
    const pos = posMundo(s * (porta / 2 + 0.3), terreo - 0.55, 0.52)
    group.add(lanterna(pos.x, pos.y, pos.z, 0.17))
  }
}

/**
 * Quiosque de rua típico de Xi'an (ex.: barraca de 面 / 肉夹馍): balcão de tijolo cinza e madeira,
 * 4 pilares vermelhos, teto curvo chinês e lanternas penduradas no beiral.
 */
export function quiosque(b: Box, group: THREE.Group) {
  const altura = wallHeight(b)
  const partes: { m: THREE.Matrix4; c: string }[] = []
  const pose = new THREE.Object3D()
  const p = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) => {
    pose.rotation.set(0, 0, 0)
    pose.position.set(x, y, z)
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    partes.push({ m: pose.matrix.clone(), c })
  }

  // base/balcão em tijolo cinza + tampo de madeira quente
  p(b.x, 0.45, b.z, b.w - 0.16, 0.9, b.d - 0.16, TIJOLO)
  p(b.x, 0.94, b.z, b.w + 0.12, 0.1, b.d + 0.12, MADEIRA)
  // caldeirão de macarrão / chapa de 肉夹馍 sobre o balcão
  p(b.x - b.w * 0.22, 1.1, b.z, 0.65, 0.24, 0.65, '#3b3c3e')
  p(b.x + b.w * 0.22, 1.04, b.z, 0.72, 0.12, 0.52, '#c89e5a')

  // 4 pilares vermelhos + vigas superiores + placa de fachada
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    p(b.x + sx * (b.w / 2 - 0.12), altura / 2, b.z + sz * (b.d / 2 - 0.12), 0.18, altura, 0.18, VERMELHO)
  }
  p(b.x, altura - 0.18, b.z, b.w, 0.22, b.d, MADEIRA_ESCURA)

  const lado = ladoDaFrente(b)
  const angulo = lado * Math.PI / 2, nx = Math.sin(angulo), nz = Math.cos(angulo)
  const largura = lado % 2 ? b.d : b.w, fundo = lado % 2 ? b.w : b.d
  pose.rotation.set(0, angulo, 0)
  pose.position.set(b.x + (fundo / 2 + 0.08) * nx, altura - 0.48, b.z + (fundo / 2 + 0.08) * nz)
  pose.scale.set(Math.min(2.4, largura * 0.65), 0.42, 0.08)
  pose.updateMatrix()
  partes.push({ m: pose.matrix.clone(), c: '#261c17' })
  pose.position.set(b.x + (fundo / 2 + 0.12) * nx, altura - 0.48, b.z + (fundo / 2 + 0.12) * nz)
  pose.scale.set(Math.min(2.0, largura * 0.55), 0.24, 0.04)
  pose.updateMatrix()
  partes.push({ m: pose.matrix.clone(), c: DOURADO })

  instanciar(group, partes)

  const cobertura = telhadoChines(b.w, b.d, Math.min(b.w, b.d) * 0.32, b.roof ?? TELHA, 0.75)
  cobertura.position.set(b.x, altura, b.z)
  group.add(cobertura)

  for (const s of [-1, 1]) {
    const lx = b.x + s * (largura * 0.34) * nz + (fundo / 2 + 0.42) * nx
    const lz = b.z - s * (largura * 0.34) * nx + (fundo / 2 + 0.42) * nz
    group.add(lanterna(lx, altura - 0.55, lz, 0.16))
  }
}

/**
 * Beiral octogonal (攒尖/八角): saia aberta com beiral, corpo íngreme e 8 pontas levantadas nos vértices.
 * `fechado` termina em ponta (último andar, recebe o pináculo); senão, corta no tronco do andar de cima.
 */
export function telhadoOctogonal(r: number, h: number, cor = TELHA, beiral = 0.9, fechado = false): THREE.Group {
  const g = new THREE.Group()
  g.name = 'beiral-octogonal'
  const mat = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.82, flatShading: true })
  const R = r + beiral
  const friso = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.24, 8), new THREE.MeshStandardMaterial({ color: MADEIRA_ESCURA, roughness: 0.85 }))
  friso.position.y = 0.12
  g.add(friso)
  // saia rasa e larga + corpo mais íngreme = curva côncava
  const h1 = h * 0.35, h2 = h * 0.65
  const saia = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.62, R, h1, 8), mat)
  saia.position.y = 0.24 + h1 / 2
  saia.castShadow = true
  g.add(saia)
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(fechado ? 0.04 : r * 0.42, R * 0.62, h2, 8), mat)
  corpo.position.y = 0.24 + h1 + h2 / 2
  corpo.castShadow = true
  g.add(corpo)
  const tipMat = new THREE.MeshStandardMaterial({ color: CUME, roughness: 0.78 })
  for (let i = 0; i < 8; i++) {
    // vértices do CylinderGeometry de 8 lados ficam em ângulo i·45° a partir de +z
    const a = (i / 8) * Math.PI * 2
    const ponta = new THREE.Mesh(unit, tipMat)
    ponta.scale.set(0.2, 0.12, 0.5)
    ponta.position.set(Math.sin(a) * (R + 0.1), 0.32, Math.cos(a) * (R + 0.1))
    ponta.rotation.set(-0.35, a, 0, 'YXZ')
    g.add(ponta)
  }
  return g
}

/**
 * Grande Mesquita de Huajuexiang (化觉巷清真大寺): muro de tijolo cinza com telhas no topo, portal chinês
 * voltado para a rua (placa escura com filete dourado, pilares vermelhos, telhado curvo) e, ao centro, o
 * Xingxinlou (省心楼): pavilhão octogonal de três beirais, pilares vermelhos, núcleo de madeira escura e
 * pináculo dourado. Arquitetura sino-islâmica de Xi'an: nada de cúpula nem minarete de lápis.
 */
export function mesquitaXian(b: Box, group: THREE.Group) {
  const partes: { m: THREE.Matrix4; c: string }[] = []
  const pose = new THREE.Object3D()
  const p = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, giro = 0) => {
    pose.rotation.set(0, giro, 0)
    pose.position.set(x, y, z)
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    partes.push({ m: pose.matrix.clone(), c })
  }
  const muroH = wallHeight(b)
  // coroamento do muro: telhas escuras sobre o tijolo cinza e soco de pedra
  p(b.x, muroH + 0.12, b.z, b.w + 0.5, 0.24, b.d + 0.5, TELHA)
  p(b.x, 0.3, b.z, b.w + 0.3, 0.6, b.d + 0.3, PEDRA)

  // portal na fachada da rua
  const lado = ladoDaFrente(b)
  const angulo = lado * Math.PI / 2, nx = Math.sin(angulo), nz = Math.cos(angulo)
  const largura = lado % 2 ? b.d : b.w, fundo = lado % 2 ? b.w : b.d
  const naFrente = (x: number, fora: number) => ({ x: b.x + x * nz + (fundo / 2 + fora) * nx, z: b.z - x * nx + (fundo / 2 + fora) * nz })
  const vao = Math.min(largura * 0.4, escala.porta.largura + 1.6)
  for (const s of [-1, 1]) {
    const c = naFrente(s * (vao / 2 + 0.2), 0.2)
    p(c.x, muroH / 2 + 0.4, c.z, 0.36, muroH + 0.8, 0.36, VERMELHO, angulo)
  }
  const placa = naFrente(0, 0.12)
  p(placa.x, Math.min(muroH, escala.porta.altura + 0.9), placa.z, Math.min(2.6, vao * 0.8), 0.6, 0.1, '#261c17', angulo)
  const ouro = naFrente(0, 0.18)
  p(ouro.x, Math.min(muroH, escala.porta.altura + 0.9), ouro.z, Math.min(2.2, vao * 0.66), 0.36, 0.04, DOURADO, angulo)

  // Xingxinlou: três andares octogonais, cada um mais estreito, sobre o centro do recinto
  const R0 = Math.max(1.6, Math.min(b.w, b.d) * 0.2)
  const andares = [
    { r: R0, h: 3.0 },
    { r: R0 * 0.8, h: 2.4 },
    { r: R0 * 0.62, h: 2.0 },
  ]
  let y = muroH + 0.24
  // plataforma de pedra com balaustrada
  p(b.x, y + 0.25, b.z, R0 * 2 + 1.2, 0.5, R0 * 2 + 1.2, PEDRA)
  y += 0.5
  const madeira = new THREE.MeshStandardMaterial({ color: MADEIRA_ESCURA, roughness: 0.85 })
  const cor = b.roof ?? '#2f5a4a' // telhas esmaltadas verde-escuras do 省心楼; cinza se o mapa pedir
  andares.forEach((a, i) => {
    const nucleo = new THREE.Mesh(new THREE.CylinderGeometry(a.r * 0.78, a.r * 0.78, a.h, 8), madeira)
    nucleo.position.set(b.x, y + a.h / 2, b.z)
    nucleo.castShadow = true
    group.add(nucleo)
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2
      p(b.x + Math.sin(ang) * a.r, y + a.h / 2, b.z + Math.cos(ang) * a.r, 0.26, a.h, 0.26, VERMELHO)
    }
    // treliça vermelha na face da rua
    p(b.x + nx * a.r * 0.8, y + a.h * 0.45, b.z + nz * a.r * 0.8, a.r * 0.7, a.h * 0.6, 0.08, VERMELHO, angulo)
    const ultimo = i === andares.length - 1
    const t = telhadoOctogonal(a.r, ultimo ? a.r * 1.3 : a.r * 0.45, cor, 0.9 - i * 0.15, ultimo)
    t.position.set(b.x, y + a.h, b.z)
    group.add(t)
    y += a.h + (ultimo ? 0.24 + a.r * 1.3 : 0.24 + a.r * 0.45 * 0.6)
  })

  instanciar(group, partes)

  // pináculo dourado (宝顶): esferas e haste sobre a ponta do telhado
  const pin = new THREE.Group()
  pin.name = 'pinaculo'
  const ouroMat = new THREE.MeshStandardMaterial({ color: DOURADO, roughness: 0.4, metalness: 0.3 })
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), ouroMat)
  bola.position.y = 0.32
  const bola2 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), ouroMat)
  bola2.position.y = 0.86
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.4, 6), ouroMat)
  haste.position.y = 0.9
  pin.add(bola, bola2, haste)
  pin.position.set(b.x, y - 0.1, b.z)
  group.add(pin)

  // telhado do portal e lanternas
  const tp = telhadoChines(lado % 2 ? 1.2 : vao + 0.8, lado % 2 ? vao + 0.8 : 1.2, 0.9, b.roof ?? TELHA, 0.5)
  const c = naFrente(0, 0.2)
  tp.position.set(c.x, muroH + 0.8, c.z)
  group.add(tp)
  for (const s of [-1, 1]) {
    const l = naFrente(s * (vao / 2 + 0.75), 0.5)
    group.add(lanterna(l.x, escala.porta.altura + 0.3, l.z, 0.18))
  }
}
