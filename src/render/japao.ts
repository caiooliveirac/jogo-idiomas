// Arquitetura japonesa em greybox (Kyoto, 07/12): telhado de quatro águas com beiral largo, machiya
// (casa-loja de madeira com treliça koshi e beiral entre pavimentos), templo sobre base de pedra com
// varanda de pilares e dois telhados, e torii. Formas simples e instanciadas, como facade.ts; a arte
// pintada troca estas funções depois (T-05). Não é kit de Freiburg: nada de enxaimel, pedra calcária ou vitrine.
import * as THREE from 'three'
import { escala, wallHeight } from '../core/escala.ts'
import { streetSide, sideAngle } from '../core/entrada.ts'
import type { Box } from '../core/map.ts'
import { marcarCompartilhado } from './descarte.ts'

const unit = marcarCompartilhado(new THREE.BoxGeometry())
const MADEIRA_ESCURA = '#4a3426', MADEIRA = '#7a5638', PAPEL = '#efe6cf', PEDRA = '#9c9588', VERMELHAO = '#c2412d'

/** Quatro águas (yosemune) com beiral: tronco de pirâmide sobre uma laje fina que avança `beiral` m. */
export function telhadoJapones(w: number, d: number, h: number, cor: string, beiral = 1.1): THREE.Group {
  const g = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.85, flatShading: true })
  const W = w + 2 * beiral, D = d + 2 * beiral
  const laje = new THREE.Mesh(unit, mat)
  laje.scale.set(W, 0.18, D); laje.position.y = 0.09; laje.castShadow = true; g.add(laje)
  // pirâmide de 4 lados girada 45° vira um telhado retangular depois da escala
  const geo = new THREE.CylinderGeometry(0.18, Math.SQRT1_2, 1, 4, 1)
  geo.rotateY(Math.PI / 4)
  const corpo = new THREE.Mesh(geo, mat)
  corpo.scale.set(W * 0.96, h, D * 0.96); corpo.position.y = 0.18 + h / 2; corpo.castShadow = true; g.add(corpo)
  // cumeeira escura
  const cume = new THREE.Mesh(unit, new THREE.MeshStandardMaterial({ color: '#26282c', roughness: 0.8 }))
  const longo = W >= D
  cume.scale.set(longo ? W * 0.2 : 0.3, 0.3, longo ? 0.3 : D * 0.2); cume.position.y = 0.18 + h; g.add(cume)
  return g
}

function instanciar(group: THREE.Group, partes: { m: THREE.Matrix4; c: string }[]) {
  const mesh = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ roughness: 0.85 }), partes.length)
  partes.forEach((p, i) => { mesh.setMatrixAt(i, p.m); mesh.setColorAt(i, new THREE.Color(p.c)) })
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
}

/** Fachada de machiya no lado da rua: treliça koshi no térreo, beiral (hisashi) e janela mushiko no alto. */
export function machiya(b: Box, group: THREE.Group) {
  const partes: { m: THREE.Matrix4; c: string }[] = []
  const pose = new THREE.Object3D()
  const altura = wallHeight(b)
  const lado = (4 + Math.round(sideAngle[streetSide(b)] / (Math.PI / 2))) % 4
  const angulo = lado * Math.PI / 2, nx = Math.sin(angulo), nz = Math.cos(angulo)
  const largura = lado % 2 ? b.d : b.w, fundo = lado % 2 ? b.w : b.d
  const peca = (x: number, y: number, fora: number, w: number, h: number, d: number, c: string) => {
    pose.rotation.y = angulo
    pose.position.set(b.x + x * nz + (fundo / 2 + fora) * nx, y, b.z - x * nx + (fundo / 2 + fora) * nz)
    pose.scale.set(w, h, d); pose.updateMatrix(); partes.push({ m: pose.matrix.clone(), c })
  }
  const terreo = escala.predio.terreo
  // pilares de canto e viga do térreo
  for (const s of [-1, 1]) peca(s * (largura / 2 - 0.12), altura / 2, 0.05, 0.24, altura, 0.24, MADEIRA_ESCURA)
  peca(0, terreo, 0.06, largura, 0.2, 0.2, MADEIRA_ESCURA)
  // treliça koshi: ripas verticais a cada 12 cm, deixando o vão da porta (noren) no meio
  const porta = escala.porta.largura + 0.4
  for (let x = -largura / 2 + 0.3; x <= largura / 2 - 0.3; x += 0.12) {
    if (Math.abs(x) < porta / 2) continue
    peca(x, terreo / 2, 0.08, 0.04, terreo - 0.25, 0.05, MADEIRA)
  }
  peca(0, terreo - 0.45, 0.04, porta, 0.9, 0.03, '#2f4a6b') // noren azul na porta
  // beiral entre pavimentos
  pose.rotation.set(0.32, angulo, 0, 'YXZ')
  pose.position.set(b.x + (fundo / 2 + 0.5) * nx, terreo + 0.35, b.z + (fundo / 2 + 0.5) * nz)
  pose.scale.set(largura + 0.4, 0.1, 1.1); pose.updateMatrix(); partes.push({ m: pose.matrix.clone(), c: '#3c3f46' })
  pose.rotation.set(0, 0, 0)
  // janela mushiko (treliça baixa) no pavimento de cima
  if (altura > terreo + 1.5) {
    const y = terreo + (altura - terreo) / 2 + 0.2
    peca(0, y, 0.04, largura * 0.6, 0.7, 0.03, PAPEL)
    for (let x = -largura * 0.3 + 0.1; x < largura * 0.3; x += 0.18) peca(x, y, 0.07, 0.05, 0.72, 0.04, MADEIRA_ESCURA)
  }
  instanciar(group, partes)
}

/** Templo: base de pedra, varanda com pilares em volta e um segundo telhado menor no alto. */
export function templo(b: Box, group: THREE.Group) {
  const partes: { m: THREE.Matrix4; c: string }[] = []
  const pose = new THREE.Object3D()
  const p = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) => {
    pose.position.set(x, y, z); pose.scale.set(w, h, d); pose.updateMatrix(); partes.push({ m: pose.matrix.clone(), c })
  }
  const altura = wallHeight(b)
  p(b.x, 0.2, b.z, b.w + 1.6, 0.4, b.d + 1.6, PEDRA)
  // pilares da varanda (engawa) a cada ~2,4 m em volta
  for (const [eixo, comp, fixo] of [['x', b.w, b.d], ['z', b.d, b.w]] as const) {
    const n = Math.max(2, Math.round(comp / 2.4))
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
      const t = -comp / 2 + (comp * i) / n
      if (eixo === 'x') p(b.x + t, altura * 0.42, b.z + s * (fixo / 2 + 0.6), 0.32, altura * 0.84, 0.32, VERMELHAO)
      else p(b.x + s * (fixo / 2 + 0.6), altura * 0.42, b.z + t, 0.32, altura * 0.84, 0.32, VERMELHAO)
    }
  }
  // portas corrediças de papel na frente
  p(b.x, altura * 0.35, b.z - b.d / 2 - 0.02, b.w * 0.7, altura * 0.55, 0.05, PAPEL)
  instanciar(group, partes)
  const alto = telhadoJapones(b.w * 0.55, b.d * 0.55, Math.min(b.w, b.d) * 0.25, b.roof ?? '#3c3f46', 0.8)
  alto.position.set(b.x, altura + Math.min(b.w, b.d) * 0.32, b.z)
  group.add(alto)
}

/** Torii: dois pilares, viga nuki e a trave kasagi escura por cima. A colisão é só dos pilares (entrada.ts). */
export function torii(b: Box, group: THREE.Group) {
  const altura = wallHeight(b)
  const ao = b.w >= b.d, vao = ao ? b.w : b.d
  const mat = new THREE.MeshStandardMaterial({ color: b.color ?? VERMELHAO, roughness: 0.7 })
  for (const s of [-1, 1]) {
    const pilar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, altura, 12), mat)
    pilar.position.set(b.x + (ao ? s * (vao / 2 - 0.4) : 0), altura / 2, b.z + (ao ? 0 : s * (vao / 2 - 0.4)))
    pilar.castShadow = true; group.add(pilar)
  }
  const nuki = new THREE.Mesh(unit, mat)
  nuki.scale.set(ao ? vao : 0.25, 0.3, ao ? 0.25 : vao); nuki.position.set(b.x, altura - 1.1, b.z); group.add(nuki)
  const kasagi = new THREE.Mesh(unit, new THREE.MeshStandardMaterial({ color: '#23201e', roughness: 0.7 }))
  kasagi.scale.set(ao ? vao + 1.4 : 0.5, 0.4, ao ? 0.5 : vao + 1.4); kasagi.position.set(b.x, altura + 0.1, b.z); kasagi.castShadow = true
  group.add(kasagi)
  const shimaki = new THREE.Mesh(unit, mat)
  shimaki.scale.set(ao ? vao + 0.8 : 0.4, 0.25, ao ? 0.4 : vao + 0.8); shimaki.position.set(b.x, altura - 0.2, b.z); group.add(shimaki)
}
