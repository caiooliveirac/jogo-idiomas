// Arquitetura do Cairo islâmico em greybox (07/12, #272): casa de telhado plano com platibanda em arenito,
// muxarabi (mashrabiya) de madeira escura no andar de cima e moldura de pedra na porta; mesquita com parapeito
// ameado, cúpula sobre tambor e minarete esbelto num canto; arco de passagem pontudo sobre a rua.
// Formas simples e instanciadas, como japao.ts/facade.ts; a arte pintada troca estas funções depois.
// Nada de kit de Freiburg: sem telhado de duas águas, enxaimel, Bächle ou casario europeu.
import * as THREE from 'three'
import { escala, wallHeight } from '../core/escala.ts'
import { pilaresDoArco, sideAngle, streetSide } from '../core/entrada.ts'
import type { Box } from '../core/map.ts'
import { marcarCompartilhado } from './descarte.ts'

const unit = marcarCompartilhado(new THREE.BoxGeometry())
export const ARENITO = '#d8b98a', ARENITO_CLARO = '#e6d3ae', OCRE = '#c79a5b', MADEIRA_ESCURA = '#3e2a1c',
  MADEIRA = '#6b4a2e', SOMBRA = '#2a2420', CUPULA = '#cdbb98',
  /** Ablaq mameluco: fiadas alternadas de pedra clara e pedra avermelhada/escura. */
  ABLAQ_ESCURO = '#a0573c', ABLAQ_CLARO = '#efe2c4', TIRAZ = '#34383d', OURO = '#c9a24a', BRONZE = '#4c5a4a'

/** Lado menor a partir do qual a mesquita é monumental (cúpula + minarete, como Qalawun); abaixo vira
 * sabil-kuttab: fonte pública no térreo com grade de bronze e loggia de madeira (kuttab) no alto. */
export const MONUMENTAL = 7

type Parte = { m: THREE.Matrix4; c: string }

function instanciar(group: THREE.Group, partes: Parte[], nome: string) {
  const mesh = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ roughness: 0.9 }), partes.length)
  partes.forEach((p, i) => { mesh.setMatrixAt(i, p.m); mesh.setColorAt(i, new THREE.Color(p.c)) })
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = nome
  group.add(mesh)
  return mesh
}

/** Referencial da fachada voltada para a rua: `x` corre ao longo da fachada, `fora` sai dela.
 * A `frente` explícita da caixa manda (como ladoDaFrente em china.ts); sem ela, cai no streetSide. */
function fachada(b: Box, partes: Parte[]) {
  const pose = new THREE.Object3D()
  const lado = b.frente
    ? { '+z': 0, '+x': 1, '-z': 2, '-x': 3 }[b.frente]
    : (4 + Math.round(sideAngle[streetSide(b)] / (Math.PI / 2))) % 4
  const angulo = lado * Math.PI / 2, nx = Math.sin(angulo), nz = Math.cos(angulo)
  const largura = lado % 2 ? b.d : b.w, fundo = lado % 2 ? b.w : b.d
  const peca = (x: number, y: number, fora: number, w: number, h: number, d: number, c: string) => {
    pose.rotation.set(0, angulo, 0)
    pose.position.set(b.x + x * nz + (fundo / 2 + fora) * nx, y, b.z - x * nx + (fundo / 2 + fora) * nz)
    pose.scale.set(w, h, d); pose.updateMatrix(); partes.push({ m: pose.matrix.clone(), c })
  }
  const ponto = (x: number, fora: number) => ({ x: b.x + x * nz + (fundo / 2 + fora) * nx, z: b.z - x * nx + (fundo / 2 + fora) * nz })
  return { peca, ponto, largura, fundo }
}

/** Platibanda (parapeito) em volta do telhado plano; `ameias` recorta o topo em dentes, como nas mesquitas. */
function platibanda(b: Box, partes: Parte[], cor: string, alto = 0.9, ameias = false) {
  const pose = new THREE.Object3D()
  const topo = wallHeight(b), e = 0.28
  const p = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) => {
    pose.position.set(x, y, z); pose.scale.set(w, h, d); pose.updateMatrix(); partes.push({ m: pose.matrix.clone(), c })
  }
  // cornija fina (faixa um pouco saliente) e os quatro muretes
  p(b.x, topo - 0.12, b.z, b.w + 0.24, 0.24, b.d + 0.24, OCRE)
  for (const s of [-1, 1]) {
    p(b.x, topo + alto / 2, b.z + s * (b.d / 2 - e / 2), b.w, alto, e, cor)
    p(b.x + s * (b.w / 2 - e / 2), topo + alto / 2, b.z, e, alto, b.d - 2 * e, cor)
  }
  if (!ameias) return
  // dentes a cada ~1,1 m sobre os muretes
  for (const [comp, eixo] of [[b.w, 'x'], [b.d, 'z']] as const) {
    const n = Math.max(2, Math.floor(comp / 1.1))
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const t = -comp / 2 + (comp * (i + 0.5)) / n
      if (eixo === 'x') p(b.x + t, topo + alto + 0.25, b.z + s * (b.d / 2 - e / 2), 0.45, 0.5, e, cor)
      else p(b.x + s * (b.w / 2 - e / 2), topo + alto + 0.25, b.z + t, e, 0.5, 0.45, cor)
    }
  }
}

/** Moldura de pedra em volta do vão da porta (o vão em si é o recuo jogável de entrada.ts). */
function moldura(peca: ReturnType<typeof fachada>['peca'], cor: string) {
  const vao = escala.porta.largura, alt = escala.porta.altura
  for (const s of [-1, 1]) peca(s * (vao / 2 + 0.15), alt / 2 + 0.1, 0.06, 0.3, alt + 0.2, 0.14, cor)
  peca(0, alt + 0.3, 0.07, vao + 0.9, 0.36, 0.16, cor)
  // arco pontudo sugerido: degrau central sobre a verga
  peca(0, alt + 0.6, 0.06, vao * 0.5, 0.26, 0.12, cor)
}

/** Casa do Cairo: telhado plano com platibanda, muxarabi de madeira no andar de cima e moldura na porta. */
export function casaCairo(b: Box, group: THREE.Group) {
  const partes: Parte[] = []
  const { peca, largura } = fachada(b, partes)
  const altura = wallHeight(b), terreo = escala.predio.terreo, pav = escala.predio.pavimento
  platibanda(b, partes, b.roof ?? ARENITO)
  if (b.entry) moldura(peca, ARENITO_CLARO)
  // janelas pequenas e fundas no térreo, longe da porta
  const jan = escala.janela
  for (const s of [-1, 1]) {
    const x = s * Math.min(largura / 2 - 0.9, escala.porta.largura / 2 + 1.4)
    if (Math.abs(x) < escala.porta.largura / 2 + 0.9) continue
    peca(x, jan.peitoril + 0.9 + jan.altura * 0.35, 0.02, jan.largura * 0.7, jan.altura * 0.7, 0.04, SOMBRA)
    peca(x, jan.peitoril + 0.9 + jan.altura * 0.35 + jan.altura * 0.38, 0.06, jan.largura * 0.8, 0.12, 0.12, OCRE)
  }
  // muxarabi: caixa saliente de madeira escura com treliça, um por pavimento acima do térreo
  const larg = Math.min(largura * 0.45, 3.2), fora = 0.55
  for (let y0 = terreo; y0 + pav * 0.75 <= altura + 0.01; y0 += pav) {
    const h = pav * 0.62, yc = y0 + pav * 0.5
    peca(0, yc - h / 2 - 0.12, fora / 2, larg + 0.3, 0.22, fora + 0.1, MADEIRA_ESCURA) // base com mísula
    peca(0, yc + h / 2 + 0.1, fora / 2, larg + 0.3, 0.18, fora + 0.15, MADEIRA_ESCURA) // cobertura
    peca(0, yc, fora - 0.02, larg, h, 0.05, SOMBRA) // fundo escuro atrás da treliça
    for (let x = -larg / 2 + 0.08; x <= larg / 2 - 0.07; x += 0.16) peca(x, yc, fora + 0.03, 0.05, h, 0.05, MADEIRA)
    for (let y = yc - h / 2 + 0.15; y < yc + h / 2 - 0.1; y += 0.22) peca(0, y, fora + 0.06, larg, 0.04, 0.04, MADEIRA)
    for (const s of [-1, 1]) peca(s * (larg / 2), yc, fora / 2, 0.06, h, fora, MADEIRA) // laterais
  }
  return instanciar(group, partes, 'casa-cairo')
}

/** Faixas mamelucas na fachada da rua: ablaq (fiadas alternadas clara/escura) até a meia altura e,
 * logo abaixo da platibanda, o tiraz (faixa escura de inscrição) com filetes dourados. As fiadas abrem
 * o vão da porta (o recuo de entrada.ts continua visível). Devolve quantas fiadas de ablaq pôs. */
function faixasMamelucas(b: Box, peca: ReturnType<typeof fachada>['peca'], largura: number): number {
  const altura = wallHeight(b), vao = escala.porta.largura + 0.9, alturaPorta = escala.porta.altura + 0.8
  const faixa = (y: number, h: number, fora: number, c: string) => {
    if (!b.entry || y - h / 2 > alturaPorta) { peca(0, y, fora, largura, h, 0.04, c); return }
    const lado = (largura - vao) / 2
    if (lado <= 0.05) return
    for (const s of [-1, 1]) peca(s * (vao / 2 + lado / 2), y, fora, lado, h, 0.04, c)
  }
  const fiada = 0.32, topoAblaq = Math.min(altura * 0.55, altura - 2)
  let n = 0
  for (let y = 0.5 + fiada / 2; y + fiada / 2 <= topoAblaq; y += fiada, n++) faixa(y, fiada, 0.02, n % 2 ? ABLAQ_CLARO : ABLAQ_ESCURO)
  const yTiraz = altura - 0.75
  faixa(yTiraz, 0.6, 0.03, TIRAZ)
  for (const d of [-1, 1]) faixa(yTiraz + d * 0.34, 0.06, 0.05, OURO)
  return n
}

/** Mesquita/marco mameluco: volume de arenito com parapeito ameado e faixas ablaq/tiraz na rua.
 * Monumental (lado menor ≥ MONUMENTAL, ex.: complexo de Qalawun): cúpula sobre tambor e minarete esbelto num canto.
 * Menor (ex.: sabil-kuttab de Katkhuda): grade de bronze do sabil no térreo e loggia de madeira do kuttab no alto. */
export function mesquita(b: Box, group: THREE.Group) {
  const partes: Parte[] = []
  const { peca, ponto, largura } = fachada(b, partes)
  const altura = wallHeight(b)
  const monumental = Math.min(b.w, b.d) >= MONUMENTAL
  platibanda(b, partes, b.roof ?? ARENITO_CLARO, 0.7, monumental)
  if (b.entry) moldura(peca, OCRE)
  faixasMamelucas(b, peca, largura)
  if (!monumental) {
    kuttab(b, peca, largura, partes)
    return instanciar(group, partes, 'sabil-kuttab')
  }
  const corpo = instanciar(group, partes, 'mesquita')
  const pedra = new THREE.MeshStandardMaterial({ color: b.color ?? ARENITO_CLARO, roughness: 0.9 })
  const cupulaMat = new THREE.MeshStandardMaterial({ color: CUPULA, roughness: 0.75 })
  // cúpula sobre tambor octogonal, no centro do telhado
  const r = Math.min(b.w, b.d) * 0.3
  const tambor = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.05, r * 0.5, 8), pedra)
  tambor.position.set(b.x, altura + r * 0.25, b.z); tambor.castShadow = true; group.add(tambor)
  const cupula = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), cupulaMat)
  cupula.scale.y = 1.15
  cupula.position.set(b.x, altura + r * 0.5, b.z); cupula.castShadow = true; group.add(cupula)
  // minarete num canto da frente (visível da rua): fuste quadrado, fuste octogonal com sacada, lanterna e remate
  const canto = ponto(-(largura / 2 - 1.2), -1.2)
  const minarete = new THREE.Group(); minarete.name = 'minarete'
  minarete.position.set(canto.x, 0, canto.z)
  const base = altura + 1.2, fuste = Math.max(8, altura * 1.1)
  const quadrado = new THREE.Mesh(unit, pedra)
  quadrado.scale.set(2, base, 2); quadrado.position.y = base / 2; minarete.add(quadrado)
  const oct = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, fuste, 8), pedra)
  oct.position.y = base + fuste / 2; minarete.add(oct)
  const sacada = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.8, 0.45, 8), cupulaMat)
  sacada.position.y = base + fuste * 0.62; minarete.add(sacada)
  const lanterna = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 2.2, 8), pedra)
  lanterna.position.y = base + fuste + 1.1; minarete.add(lanterna)
  const topo = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.6, 8), cupulaMat)
  topo.position.y = base + fuste + 3; minarete.add(topo)
  minarete.traverse(o => { o.castShadow = true })
  group.add(minarete)
  return corpo
}

/** Sabil-kuttab: janelas do sabil (fonte) com grade de bronze no térreo e, no alto, a loggia aberta do kuttab
 * (escola corânica) com pilares de madeira e beiral de madeira saliente. Tudo entra na mesma instanciada. */
function kuttab(b: Box, peca: ReturnType<typeof fachada>['peca'], largura: number, partes: Parte[]) {
  const altura = wallHeight(b), vao = escala.porta.largura + 0.9
  // grades do sabil, dos dois lados da porta (ou centrada, se não houver porta)
  const xs = b.entry ? [-1, 1].map(s => s * (vao / 2 + Math.max(0.6, (largura - vao) / 4))) : [0]
  for (const x of xs) {
    if (Math.abs(x) + 0.6 > largura / 2) continue
    peca(x, 1.6, 0.02, 1.1, 1.5, 0.04, SOMBRA)
    for (let i = -2; i <= 2; i++) peca(x + i * 0.22, 1.6, 0.06, 0.05, 1.5, 0.05, BRONZE)
    for (const y of [1.1, 1.6, 2.1]) peca(x, y, 0.07, 1.1, 0.05, 0.05, BRONZE)
  }
  // loggia: pilares de madeira sobre a platibanda e beiral (rafraf) que avança sobre a rua
  const base = altura + 0.7, alto = 2.2, n = Math.max(2, Math.round(largura / 1.6))
  for (let i = 0; i <= n; i++) peca(-largura / 2 + 0.15 + (i * (largura - 0.3)) / n, base + alto / 2, -0.4, 0.18, alto, 0.18, MADEIRA_ESCURA)
  peca(0, base + 0.5, -0.4, largura - 0.2, 0.08, 0.06, MADEIRA) // guarda-corpo
  peca(0, base + alto + 0.08, 0.2, largura + 0.6, 0.16, 1.9, MADEIRA_ESCURA) // beiral
}

/** Arco de passagem: dois pilares (os mesmos sólidos de entrada.ts) e um painel com arco pontudo de dois centros.
 * Devolve os pilares, para o render contá-los entre os prédios (picking/oclusão). */
export function arcoCairo(b: Box, group: THREE.Group): THREE.Mesh[] {
  const altura = wallHeight(b)
  const ao = b.w >= b.d, vao = ao ? b.w : b.d, fundo = Math.min(ao ? b.d : b.w, 1.6)
  const pedra = new THREE.MeshStandardMaterial({ color: b.color ?? ARENITO, roughness: 0.9 })
  const pilares = pilaresDoArco(b)
  // arco pontudo: dois arcos de raio R > meia-luz r, com centros em ±(R − r)
  const pilar = pilares[0], larguraPilar = ao ? pilar.w : pilar.d
  const r = vao / 2 - larguraPilar, R = r * 1.5
  const flecha = Math.sqrt(R * R - (R - r) * (R - r))
  const coroa = 0.6
  const nascente = Math.max(escala.porta.altura + 0.5, altura - flecha - coroa)
  const topo = nascente + flecha + coroa
  const out: THREE.Mesh[] = []
  for (const p of pilares) {
    const m = new THREE.Mesh(unit, pedra)
    m.scale.set(p.w, nascente, p.d); m.position.set(p.x, nascente / 2, p.z)
    m.castShadow = m.receiveShadow = true; m.name = 'pilar-arco'
    group.add(m); out.push(m)
  }
  const forma = new THREE.Shape()
  forma.moveTo(-vao / 2, 0); forma.lineTo(-vao / 2, topo - nascente); forma.lineTo(vao / 2, topo - nascente)
  forma.lineTo(vao / 2, 0); forma.lineTo(r, 0)
  const a0 = Math.acos((R - r) / R), passos = 8
  for (let i = 1; i <= passos; i++) { // arco da direita (centro em r − R), de (r,0) até a ponta
    const t = (a0 * i) / passos
    forma.lineTo(r - R + R * Math.cos(t), R * Math.sin(t))
  }
  for (let i = passos - 1; i >= 0; i--) { // arco da esquerda (centro em R − r), da ponta até (−r,0)
    const t = (a0 * i) / passos
    forma.lineTo(R - r - R * Math.cos(t), R * Math.sin(t))
  }
  forma.closePath()
  const geo = new THREE.ExtrudeGeometry(forma, { depth: fundo, bevelEnabled: false })
  geo.translate(0, 0, -fundo / 2)
  const painel = new THREE.Mesh(geo, pedra)
  painel.name = 'arco-pontudo'
  painel.position.set(b.x, nascente, b.z)
  if (!ao) painel.rotation.y = Math.PI / 2
  painel.castShadow = true
  group.add(painel)
  // cornija de cima, um pouco saliente
  const cornija = new THREE.Mesh(unit, new THREE.MeshStandardMaterial({ color: OCRE, roughness: 0.9 }))
  cornija.scale.set(ao ? vao + 0.4 : fundo + 0.3, 0.3, ao ? fundo + 0.3 : vao + 0.4)
  cornija.position.set(b.x, topo + 0.15, b.z); group.add(cornija)
  return out
}
