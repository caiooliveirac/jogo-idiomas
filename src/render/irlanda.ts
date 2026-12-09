// Arquitetura procedural irlandesa/georgiana de Dublin (missão #674, t2): mesma família diorama
// pintado de Freiburg/Strasbourg, com geometria instanciada/compartilhada, LOD leve para adornos
// menores, chão sempre em y = 0 e orçamento rígido <= 10.000 triângulos por marco.
import * as THREE from 'three'
import { escala, wallHeight } from '../core/escala.ts'
import { GUARDA_CORPO_PONTE, sideAngle, streetSide } from '../core/entrada.ts'
import type { Box } from '../core/map.ts'
import { marcarCompartilhado } from './descarte.ts'

const unitBox = marcarCompartilhado(new THREE.BoxGeometry(1, 1, 1))
const unitCyl8 = marcarCompartilhado(new THREE.CylinderGeometry(1, 1, 1, 8))
const unitCyl12 = marcarCompartilhado(new THREE.CylinderGeometry(1, 1, 1, 12))
const unitSphere8 = marcarCompartilhado(new THREE.SphereGeometry(1, 8, 6))

/** Paleta clássica das portas georgianas de Dublin (vermelho georgiano, verde-garrafa, azul-marinho, ocre-mostarda, bordô). */
export const PORTAS_GEORGIANAS = ['#9e2a2b', '#1b4d3e', '#1d3557', '#c9972c', '#6a1b31'] as const

export const PALETA_IRLANDA = {
  tijoloVermelho: '#9e4736',
  tijoloOcre: '#b56343',
  granito: '#8b8d8e',
  granitoClaro: '#bab7ae',
  calcario: '#dcd5c4',
  ardosia: '#3c434a',
  ferroFundido: '#252a2e',
  ferroBranco: '#f2efe8',
  brancoSash: '#f4f0e6',
  vidroEscuro: '#344750',
  vidroPub: '#ffcf86',
  vidroArco: '#a9c7d6',
  madeiraPubVermelha: '#8f1d21',
  madeiraPubVerde: '#164233',
  ouroLetreiro: '#e8c468',
  terracota: '#b85c38',
  folhagem: '#3a6b41',
  geranio: '#d63e38',
  aguaLiffey: '#2c464d',
} as const

/** Cor determinística da porta georgiana a partir da posição do prédio (varia a cada lote de ~9 m sem repetir vizinhos). */
export function corPortaGeorgiana(x: number, z: number): string {
  const lx = Math.floor((x + 1000) / 9)
  const lz = Math.floor((z + 1000) / 9)
  const idx = ((lx + lz * 3) % PORTAS_GEORGIANAS.length + PORTAS_GEORGIANAS.length) % PORTAS_GEORGIANAS.length
  return PORTAS_GEORGIANAS[idx]
}

/** Conta todos os triângulos de um Object3D (incluindo InstancedMesh e níveis de LOD). */
export function contarTriangulos(raiz: THREE.Object3D): number {
  let total = 0
  raiz.traverse(o => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || !mesh.geometry) return
    const geo = mesh.geometry
    const base = geo.index
      ? geo.index.count / 3
      : (geo.attributes.position ? geo.attributes.position.count / 3 : 0)
    const mult = (mesh as THREE.InstancedMesh).isInstancedMesh ? (mesh as THREE.InstancedMesh).count : 1
    total += Math.round(base * mult)
  })
  return total
}

type Parte = { m: THREE.Matrix4; c: string }

function instanciar(
  parent: THREE.Object3D,
  partes: Parte[],
  nome: string,
  extra: THREE.MeshStandardMaterialParameters = {},
): THREE.InstancedMesh | null {
  if (!partes.length) return null
  const mesh = new THREE.InstancedMesh(
    unitBox,
    new THREE.MeshStandardMaterial({ roughness: 0.86, ...extra }),
    partes.length,
  )
  const cor = new THREE.Color()
  for (let i = 0; i < partes.length; i++) {
    mesh.setMatrixAt(i, partes[i].m)
    mesh.setColorAt(i, cor.set(partes[i].c))
  }
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.name = nome
  parent.add(mesh)
  return mesh
}

function ladoDaFrente(b: Box): number {
  if (b.frente) return { '+z': 0, '+x': 1, '-z': 2, '-x': 3 }[b.frente]
  return (4 + Math.round(sideAngle[streetSide(b)] / (Math.PI / 2))) % 4
}

/** Referencial local da fachada principal (`x` ao longo da rua, `fora` saindo da parede). */
function criarFachada(b: Box) {
  const pose = new THREE.Object3D()
  const lado = ladoDaFrente(b)
  const angulo = (lado * Math.PI) / 2
  const nx = Math.sin(angulo)
  const nz = Math.cos(angulo)
  const largura = lado % 2 ? b.d : b.w
  const fundo = lado % 2 ? b.w : b.d

  const add = (dest: Parte[], x: number, y: number, fora: number, w: number, h: number, d: number, c: string, rx = 0, rz = 0) => {
    pose.rotation.set(rx, angulo, rz, 'YXZ')
    pose.position.set(b.x + x * nz + (fundo / 2 + fora) * nx, y, b.z - x * nx + (fundo / 2 + fora) * nz)
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    dest.push({ m: pose.matrix.clone(), c })
  }

  const ponto = (x: number, y: number, fora: number) =>
    new THREE.Vector3(b.x + x * nz + (fundo / 2 + fora) * nx, y, b.z - x * nx + (fundo / 2 + fora) * nz)

  return { add, ponto, angulo, nx, nz, largura, fundo }
}

/** Placa pintada em canvas (fallback liso sem DOM nos testes Vitest). */
function letreiroFachada(texto: string, w: number, h: number, bg: string, fg: string, nome: string): THREE.Mesh {
  let mat = new THREE.MeshStandardMaterial({ color: bg, roughness: 0.65 })
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = Math.max(48, Math.round((512 * h) / w))
    const ctx = c.getContext('2d')
    if (ctx) {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.strokeStyle = fg
      ctx.lineWidth = Math.max(2, Math.round(c.height * 0.06))
      ctx.strokeRect(6, 6, c.width - 12, c.height - 12)
      ctx.fillStyle = fg
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `bold ${Math.round(c.height * 0.52)}px Georgia, "Times New Roman", serif`
      ctx.fillText(texto, c.width / 2, c.height / 2 + 1, c.width * 0.9)
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })
    }
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
  m.name = nome
  m.userData = { texto }
  return m
}

/** Cria grupo LOD para adornos menores (visível perto, omitido ao longe). */
function criarLodAdornos(centro: THREE.Vector3, distancia = 38): { lod: THREE.LOD; detalhe: THREE.Group } {
  const lod = new THREE.LOD()
  lod.name = 'lod-adornos'
  lod.position.copy(centro)
  const detalhe = new THREE.Group()
  detalhe.name = 'lod-detalhe'
  const distante = new THREE.Group()
  distante.name = 'lod-distante'
  lod.addLevel(detalhe, 0)
  lod.addLevel(distante, distancia)
  return { lod, detalhe }
}

/** Lanterna de fachada/ponte cujo bulbo se chama `entrance-lantern` para acender à noite.
 * Marcada com `preservarComModelo: true` para sobreviver quando um GLB substitui a casca procedural. */
function criarLanterna(corLuz = '#ffcf7d', escalaGlobo = 0.13): THREE.Group {
  const g = new THREE.Group()
  g.name = 'lanterna-dublin'
  g.userData = { preservarComModelo: true }
  const ferro = new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.ferroFundido, roughness: 0.5, metalness: 0.6 })
  const chapeu = new THREE.Mesh(unitCyl8, ferro)
  chapeu.scale.set(escalaGlobo * 1.1, 0.08, escalaGlobo * 1.1)
  chapeu.position.y = escalaGlobo + 0.04
  g.add(chapeu)
  const base = new THREE.Mesh(unitCyl8, ferro)
  base.scale.set(escalaGlobo * 0.75, 0.06, escalaGlobo * 0.75)
  base.position.y = -escalaGlobo - 0.02
  g.add(base)
  const globo = new THREE.Mesh(
    unitSphere8,
    new THREE.MeshStandardMaterial({
      color: '#fff4d4',
      emissive: corLuz,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    }),
  )
  globo.name = 'entrance-lantern'
  globo.scale.set(escalaGlobo, escalaGlobo * 1.18, escalaGlobo)
  g.add(globo)
  return g
}

/** Adiciona janelas de guilhotina (sash windows) georgianas em fileira. */
function adicionarSashWindow(
  dest: Parte[],
  detalhe: Parte[],
  add: ReturnType<typeof criarFachada>['add'],
  x: number,
  y: number,
  w: number,
  h: number,
) {
  // Peitoril e verga de calcário + moldura branca + vidro escuro
  add(dest, x, y - h / 2 - 0.05, 0.05, w + 0.22, 0.1, 0.14, PALETA_IRLANDA.calcario)
  add(dest, x, y + h / 2 + 0.08, 0.04, w + 0.16, 0.16, 0.1, PALETA_IRLANDA.calcario)
  add(dest, x, y, 0.025, w + 0.1, h + 0.08, 0.05, PALETA_IRLANDA.brancoSash)
  add(dest, x, y, 0.052, w, h, 0.025, PALETA_IRLANDA.vidroEscuro)
  // Travessa central horizontal (sash) e caixilhos finos no LOD
  add(dest, x, y + 0.02, 0.068, w, 0.045, 0.025, PALETA_IRLANDA.brancoSash)
  add(detalhe, x, y, 0.066, 0.035, h, 0.022, PALETA_IRLANDA.brancoSash)
  add(detalhe, x, y - h * 0.24, 0.066, w, 0.025, 0.02, PALETA_IRLANDA.brancoSash)
  add(detalhe, x, y + h * 0.26, 0.066, w, 0.025, 0.02, PALETA_IRLANDA.brancoSash)
}

/** Telhado de ardósia + platibanda de pedra + chaminés georgianas (comum a casas e pubs). */
function adicionarTopoGeorgiano(b: Box, dest: Parte[], detalhe: Parte[]) {
  const topo = wallHeight(b)
  const pose = new THREE.Object3D()
  const put = (arr: Parte[], x: number, y: number, z: number, w: number, h: number, d: number, c: string) => {
    pose.rotation.set(0, 0, 0)
    pose.position.set(x, y, z)
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    arr.push({ m: pose.matrix.clone(), c })
  }
  const e = 0.26
  const altPlat = 0.58
  // Cornija de calcário + platibanda georgiana
  put(dest, b.x, topo - 0.1, b.z, b.w + 0.2, 0.2, b.d + 0.2, PALETA_IRLANDA.calcario)
  for (const s of [-1, 1]) {
    put(dest, b.x, topo + altPlat / 2, b.z + s * (b.d / 2 - e / 2), b.w, altPlat, e, b.color || PALETA_IRLANDA.tijoloVermelho)
    put(dest, b.x + s * (b.w / 2 - e / 2), topo + altPlat / 2, b.z, e, altPlat, Math.max(0.2, b.d - 2 * e), b.color || PALETA_IRLANDA.tijoloVermelho)
  }
  // Capeamento claro sobre a platibanda
  put(dest, b.x, topo + altPlat + 0.05, b.z, b.w + 0.08, 0.1, b.d + 0.08, PALETA_IRLANDA.calcario)
  // Água de telhado de ardósia recuada atrás da platibanda
  const altTelha = Math.min(1.35, Math.min(b.w, b.d) * 0.18)
  put(dest, b.x, topo + altPlat * 0.5 + altTelha * 0.45, b.z, Math.max(0.8, b.w - 1.0), altTelha, Math.max(0.8, b.d - 1.0), b.roof ?? PALETA_IRLANDA.ardosia)
  // Chaminés de tijolo e potes de terracota
  const longoX = b.w >= b.d
  const nCham = Math.max(1, Math.min(3, Math.floor((longoX ? b.w : b.d) / 4.8)))
  for (let i = 0; i < nCham; i++) {
    const off = nCham === 1 ? 0 : -((longoX ? b.w : b.d) * 0.32) + (i * (longoX ? b.w : b.d) * 0.64) / (nCham - 1)
    const cx = b.x + (longoX ? off : 0)
    const cz = b.z + (longoX ? 0 : off)
    const yBase = topo + altPlat + 0.55
    put(dest, cx, yBase, cz, 0.9, 1.1, 0.65, PALETA_IRLANDA.tijoloVermelho)
    put(dest, cx, yBase + 0.58, cz, 1.02, 0.12, 0.78, PALETA_IRLANDA.calcario)
    for (const p of [-0.24, 0, 0.24]) {
      put(detalhe, cx + p, yBase + 0.82, cz, 0.15, 0.36, 0.15, PALETA_IRLANDA.terracota)
    }
  }
}

/** Fanlight semicircular branco acima da porta georgiana (com raios no LOD). */
function adicionarFanlight(
  parent: THREE.Object3D,
  detalhe: THREE.Object3D,
  pos: THREE.Vector3,
  angulo: number,
  raio = 0.52,
) {
  const disco = new THREE.Mesh(
    new THREE.CircleGeometry(raio, 14, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.brancoSash, roughness: 0.55, side: THREE.DoubleSide }),
  )
  disco.name = 'fanlight-georgiano'
  disco.position.copy(pos)
  disco.rotation.y = angulo
  parent.add(disco)

  // Moldura de vidro escuro e raios radiais do leque no LOD
  const aro = new THREE.Mesh(
    new THREE.RingGeometry(raio * 0.84, raio * 1.03, 14, 1, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.calcario, roughness: 0.75, side: THREE.DoubleSide }),
  )
  aro.position.copy(pos).sub(detalhe.parent!.position)
  aro.position.x += Math.sin(angulo) * 0.012
  aro.position.z += Math.cos(angulo) * 0.012
  aro.rotation.y = angulo
  detalhe.add(aro)

  const raioMat = new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.vidroEscuro, roughness: 0.4 })
  for (let i = 1; i <= 5; i++) {
    const a = (i * Math.PI) / 6
    const barra = new THREE.Mesh(unitBox, raioMat)
    barra.scale.set(0.028, raio * 0.82, 0.016)
    barra.position.copy(pos).sub(detalhe.parent!.position)
    barra.position.x += Math.sin(angulo) * 0.016 + Math.cos(angulo) * Math.cos(a) * (raio * 0.42)
    barra.position.y += Math.sin(a) * (raio * 0.42)
    barra.position.z += Math.cos(angulo) * 0.016 - Math.sin(angulo) * Math.cos(a) * (raio * 0.42)
    barra.rotation.set(0, angulo, a - Math.PI / 2, 'YXZ')
    detalhe.add(barra)
  }
}

/**
 * Casa georgiana de Dublin: tijolo vermelho/ocre, soco de granito, porta colorida com fanlight
 * semicircular branco, janelas de guilhotina em 3–4 andares, grades frontais baixas de ferro fundido
 * (dentro da pegada da caixa para não invadir a calçada) e chaminés.
 */
export function casaGeorgiana(b: Box, group: THREE.Group) {
  const partes: Parte[] = []
  const detalhes: Parte[] = []
  const { add, ponto, angulo, largura, fundo } = criarFachada(b)
  const altura = wallHeight(b)
  const terreo = escala.predio.terreo
  const pav = escala.predio.pavimento
  const pisos = b.floors ?? Math.max(2, 1 + Math.round((altura - terreo) / pav))
  const corPorta = corPortaGeorgiana(b.x, b.z)

  adicionarTopoGeorgiano(b, partes, detalhes)

  // Soco de granito no térreo (abre limpo no vão da porta)
  const vao = escala.porta.largura
  const altPorta = escala.porta.altura
  const altSoco = 0.62
  const ladoSoco = (largura - vao - 0.36) / 2
  if (ladoSoco > 0.15) {
    for (const s of [-1, 1]) {
      add(partes, s * (vao / 2 + 0.18 + ladoSoco / 2), altSoco / 2, 0.01, ladoSoco, altSoco, 0.02, PALETA_IRLANDA.granito)
    }
  } else {
    add(partes, 0, altSoco / 2, 0.01, largura, altSoco, 0.02, PALETA_IRLANDA.granito)
  }

  // Faixas de pedra entre pavimentos
  add(partes, 0, terreo, 0.03, largura + 0.08, 0.14, 0.06, PALETA_IRLANDA.calcario)

  // Porta georgiana colorida + pilastras de calcário + verga (se `entry`, folha no fundo do vestíbulo)
  const recuoFolha = b.entry ? -Math.min(escala.porta.vestibulo, fundo / 2) + 0.03 : 0.03
  for (const s of [-1, 1]) {
    add(partes, s * (vao / 2 + 0.11), (altPorta + 0.62) / 2, 0.04, 0.22, altPorta + 0.62, 0.1, PALETA_IRLANDA.calcario)
  }
  add(partes, 0, altPorta + 0.66, 0.05, vao + 0.54, 0.16, 0.14, PALETA_IRLANDA.calcario)
  add(partes, 0, altPorta / 2, recuoFolha, vao, altPorta, 0.05, corPorta)
  // Almofadas e aldrava de latão na porta (no LOD)
  add(detalhes, 0, altPorta * 0.62, recuoFolha + 0.03, 0.12, 0.14, 0.02, PALETA_IRLANDA.ouroLetreiro)
  add(detalhes, 0, altPorta * 0.45, recuoFolha + 0.03, 0.26, 0.06, 0.02, PALETA_IRLANDA.ouroLetreiro)

  // Grades frontais baixas de ferro fundido — estritamente na linha da pegada (sem invadir a calçada!)
  const gradePartes: Parte[] = []
  if (ladoSoco > 0.6) {
    for (const s of [-1, 1]) {
      const xCentro = s * (vao / 2 + 0.28 + (ladoSoco - 0.2) / 2)
      const compGrade = Math.max(0.4, ladoSoco - 0.28)
      // Barras horizontais superior/inferior dentro da pegada (fora = -0.015, espessura = 0.03 -> max = 0.00!)
      add(gradePartes, xCentro, 0.92, -0.015, compGrade, 0.045, 0.03, PALETA_IRLANDA.ferroFundido)
      add(gradePartes, xCentro, 0.18, -0.015, compGrade, 0.04, 0.03, PALETA_IRLANDA.ferroFundido)
      const nBarras = Math.max(3, Math.floor(compGrade / 0.28))
      for (let i = 0; i <= nBarras; i++) {
        const bx = xCentro - compGrade / 2 + (compGrade * i) / nBarras
        add(gradePartes, bx, 0.56, -0.015, 0.03, 0.82, 0.03, PALETA_IRLANDA.ferroFundido)
      }
    }
  }

  // Janelas de guilhotina (sash windows) em 3–4 andares com proporção decrescente georgiana
  const colunas = Math.max(3, Math.min(5, 2 * Math.floor(largura / 3.4) + 1))
  const passo = largura / colunas
  const meio = (colunas - 1) / 2
  for (let andar = 0; andar < pisos; andar++) {
    const baseY = andar === 0 ? 0 : terreo + (andar - 1) * pav
    const altJan = andar === 0 ? 1.48 : andar === 1 ? 1.6 : andar === 2 ? 1.38 : 1.12
    const largJan = Math.min(1.06, passo * 0.56)
    const yc = baseY + (andar === 0 ? 1.56 : pav * 0.52)
    if (yc + altJan / 2 > altura - 0.25) continue
    for (let i = 0; i < colunas; i++) {
      if (andar === 0 && i === meio) continue
      const x = (i - meio) * passo
      adicionarSashWindow(partes, detalhes, add, x, yc, largJan, altJan)
    }
  }

  const principal = instanciar(group, partes, 'casa-georgiana')
  if (principal) principal.userData = { corPorta }
  instanciar(group, gradePartes, 'grade-ferro-georgiana', {
    roughness: 0.45,
    metalness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  })

  const { lod, detalhe } = criarLodAdornos(new THREE.Vector3(b.x, altura / 2, b.z), 40)
  // Transladar matrizes de detalhe para o espaço local do LOD
  const inv = new THREE.Matrix4().makeTranslation(-b.x, -altura / 2, -b.z)
  const detalhesLocais = detalhes.map(p => ({ m: inv.clone().multiply(p.m), c: p.c }))
  instanciar(detalhe, detalhesLocais, 'casa-georgiana-detalhes')
  group.add(lod)

  // Fanlight semicircular branco acima da verga da porta (frente da fachada)
  adicionarFanlight(group, detalhe, ponto(0, altPorta + 0.06, 0.055), angulo, Math.min(0.54, vao * 0.52))
  return principal
}

/**
 * Pub icônico de Dublin estilo Temple Bar: fachada térrea de madeira envernizada vermelha/verde-escura,
 * pilares estriados, vidro fosco aquecido, letreiro clássico, floreiras e lanternas `entrance-lantern`.
 */
export function pubDublin(b: Box, group: THREE.Group) {
  const partes: Parte[] = []
  const detalhes: Parte[] = []
  const { add, ponto, angulo, largura, fundo } = criarFachada(b)
  const altura = wallHeight(b)
  const terreo = escala.predio.terreo
  const pav = escala.predio.pavimento
  const pisos = b.floors ?? Math.max(2, 1 + Math.round((altura - terreo) / pav))
  const corMadeira = Math.abs(Math.round(b.x + b.z)) % 3 === 1
    ? PALETA_IRLANDA.madeiraPubVerde
    : PALETA_IRLANDA.madeiraPubVermelha

  adicionarTopoGeorgiano(b, partes, detalhes)

  // Revestimento térreo de madeira envernizada (abre limpo no vão da porta)
  const vao = escala.porta.largura
  const altPorta = escala.porta.altura
  const flanco = (largura - vao - 0.3) / 2
  if (flanco > 0.2) {
    for (const s of [-1, 1]) {
      const fx = s * (vao / 2 + 0.15 + flanco / 2)
      // Dado inferior + moldura superior
      add(partes, fx, 0.55, 0.04, flanco, 1.1, 0.08, corMadeira)
      add(partes, fx, 2.55, 0.04, flanco, 0.6, 0.08, corMadeira)
      // Vidro fosco aquecido no pub (painel separado com emissivo sutil abaixo)
    }
  }
  // Pilares estriados (fluted pilasters) marcando o ritmo da fachada
  const nPil = Math.max(4, Math.min(6, Math.round(largura / 2.6) + 1))
  for (let i = 0; i < nPil; i++) {
    const px = -largura / 2 + 0.22 + ((largura - 0.44) * i) / (nPil - 1)
    if (Math.abs(px) < vao / 2 + 0.12) continue
    add(partes, px, terreo / 2, 0.08, 0.28, terreo, 0.16, corMadeira)
    add(detalhes, px, terreo - 0.25, 0.14, 0.34, 0.26, 0.14, PALETA_IRLANDA.ouroLetreiro)
    add(detalhes, px, 0.22, 0.11, 0.34, 0.44, 0.18, PALETA_IRLANDA.ferroFundido)
  }
  // Entablamento / faixa do letreiro acima do térreo
  add(partes, 0, terreo + 0.25, 0.1, largura + 0.24, 0.72, 0.22, corMadeira)
  add(partes, 0, terreo + 0.65, 0.16, largura + 0.34, 0.14, 0.32, PALETA_IRLANDA.ouroLetreiro)

  // Porta do pub (recuada se `entry`)
  const recuoFolha = b.entry ? -Math.min(escala.porta.vestibulo, fundo / 2) + 0.03 : 0.04
  add(partes, 0, altPorta / 2, recuoFolha, vao, altPorta, 0.05, corMadeira)
  add(partes, 0, altPorta * 0.68, recuoFolha + 0.03, vao * 0.66, altPorta * 0.42, 0.02, PALETA_IRLANDA.vidroPub)

  // Janelas dos andares superiores + floreiras coloridas
  const colunas = Math.max(3, Math.min(5, 2 * Math.floor(largura / 3.2) + 1))
  const passo = largura / colunas
  const meio = (colunas - 1) / 2
  for (let andar = 1; andar < pisos; andar++) {
    const baseY = terreo + (andar - 1) * pav + 0.45
    const yc = baseY + pav * 0.44
    if (yc + 0.7 > altura - 0.2) continue
    for (let i = 0; i < colunas; i++) {
      const x = (i - meio) * passo
      adicionarSashWindow(partes, detalhes, add, x, yc, Math.min(1.04, passo * 0.54), 1.38)
      // Floreiras sob as janelas
      add(partes, x, yc - 0.82, 0.16, Math.min(1.12, passo * 0.58), 0.2, 0.24, PALETA_IRLANDA.ferroFundido)
      for (let f = -2; f <= 2; f++) {
        add(detalhes, x + f * 0.18, yc - 0.68, 0.18, 0.16, 0.16, 0.18, f % 2 === 0 ? PALETA_IRLANDA.folhagem : PALETA_IRLANDA.geranio)
      }
    }
  }
  // Floreiras pendentes sob a cornija do letreiro
  for (let i = -2; i <= 2; i++) {
    const fx = (i * (largura - 1.6)) / 4
    add(detalhes, fx, terreo + 0.78, 0.22, 0.55, 0.22, 0.24, PALETA_IRLANDA.folhagem)
    add(detalhes, fx, terreo + 0.9, 0.24, 0.42, 0.16, 0.2, PALETA_IRLANDA.geranio)
  }

  instanciar(group, partes, 'pub-dublin', { roughness: 0.72 })

  // Vidros foscos aquecidos das vitrines do térreo
  if (flanco > 0.6) {
    const matVidro = new THREE.MeshStandardMaterial({
      color: PALETA_IRLANDA.vidroPub,
      emissive: '#ffb347',
      emissiveIntensity: 0.35,
      roughness: 0.28,
    })
    for (const s of [-1, 1]) {
      const fx = s * (vao / 2 + 0.15 + flanco / 2)
      const vidro = new THREE.Mesh(unitBox, matVidro)
      vidro.name = 'vidro-pub'
      vidro.position.copy(ponto(fx, 1.68, 0.06))
      vidro.rotation.y = angulo
      vidro.scale.set(Math.max(0.4, flanco - 0.42), 1.18, 0.04)
      group.add(vidro)
    }
  }

  // Letreiro clássico dourado do pub
  const placa = letreiroFachada(
    (b.name ?? 'THE TEMPLE BAR').toUpperCase(),
    Math.min(largura * 0.78, 7.6),
    0.58,
    corMadeira,
    PALETA_IRLANDA.ouroLetreiro,
    'placa-pub',
  )
  placa.position.copy(ponto(0, terreo + 0.25, 0.23))
  placa.rotation.y = angulo
  group.add(placa)

  // Duas lanternas de entrada (`entrance-lantern` para o relógio noturno)
  for (const s of [-1, 1]) {
    const lanterna = criarLanterna('#ffc96e', 0.14)
    lanterna.position.copy(ponto(s * (vao / 2 + 0.48), altPorta + 0.34, 0.26))
    group.add(lanterna)
  }

  // Adornos menores sob LOD
  const { lod, detalhe } = criarLodAdornos(new THREE.Vector3(b.x, altura / 2, b.z), 36)
  const inv = new THREE.Matrix4().makeTranslation(-b.x, -altura / 2, -b.z)
  instanciar(detalhe, detalhes.map(p => ({ m: inv.clone().multiply(p.m), c: p.c })), 'pub-dublin-detalhes')
  group.add(lod)
}

/**
 * Pontes pedonais de Dublin sobre o Rio Liffey (fallback procedural explícito; `agua-sob-ponte` e lanternas
 * noturnas permanecem visíveis quando o GLB substitui a casca):
 * - Ha'penny Bridge: ponte branca de ferro fundido em arco com guarda-corpos treliçados e 3 lampiões centrais;
 * - Samuel Beckett Bridge: ponte estaiada em harpa inclinada (Calatrava) rumo às Docklands.
 * Em ambas o tabuleiro central é 100% transitável a pé (y = 0).
 */
export function ponteDublin(b: Box, group: THREE.Group) {
  const aoZ = b.d >= b.w
  const comp = aoZ ? b.d : b.w
  const larg = aoZ ? b.w : b.d
  const ehSamuelBeckett = /samuel beckett|beckett/i.test(b.name ?? '')
  const raiz = new THREE.Group()
  raiz.name = 'ponte-dublin'
  raiz.position.set(b.x, 0, b.z)
  if (!aoZ) raiz.rotation.y = Math.PI / 2
  group.add(raiz)

  const partes: Parte[] = []
  const detalhes: Parte[] = []
  const pose = new THREE.Object3D()
  const put = (arr: Parte[], x: number, y: number, z: number, w: number, h: number, d: number, c: string, rx = 0, rz = 0) => {
    pose.rotation.set(rx, 0, rz, 'YXZ')
    pose.position.set(x, y, z)
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    arr.push({ m: pose.matrix.clone(), c })
  }

  // Lâmina escura do Liffey sob as bordas da ponte (conecta visualmente os canais oeste/leste; preservada com GLB)
  const agua = new THREE.Mesh(
    new THREE.PlaneGeometry(larg + 0.4, comp * 0.78),
    new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.aguaLiffey, roughness: 0.2, metalness: 0.15 }),
  )
  agua.rotation.x = -Math.PI / 2
  agua.position.y = 0.012
  agua.name = 'agua-sob-ponte'
  agua.userData = { preservarComModelo: true }
  raiz.add(agua)

  // Tabuleiro caminhável rente ao chão (y = 0.04, sem enterrar nem elevar o herói em y = 0)
  const vaoLivre = larg - GUARDA_CORPO_PONTE * 2
  put(partes, 0, 0.03, 0, vaoLivre + 0.24, 0.06, comp, PALETA_IRLANDA.granitoClaro)
  // Faixas transversais de granito ao longo do tabuleiro
  const nLajes = Math.max(6, Math.round(comp / 1.4))
  for (let i = 0; i <= nLajes; i++) {
    const z = -comp / 2 + (comp * i) / nLajes
    put(detalhes, 0, 0.062, z, vaoLivre + 0.08, 0.012, 0.08, PALETA_IRLANDA.granito)
  }

  const xLado = larg / 2 - GUARDA_CORPO_PONTE / 2

  if (ehSamuelBeckett) {
    // Samuel Beckett Bridge (Calatrava, 2009): tabuleiro limpo, guarda-corpos de aço, pilar curvo em harpa
    // apoiado na borda leste (`+xLado`, sem invadir o vão livre) e leque de cabos estaiados.
    for (const sx of [-1, 1]) {
      const x = sx * xLado
      put(partes, x, 0.14, 0, 0.2, 0.28, comp, PALETA_IRLANDA.ferroBranco)
      put(partes, x, 1.08, 0, 0.09, 0.07, comp, PALETA_IRLANDA.ferroBranco)
      put(detalhes, x, 0.62, 0, 0.04, 0.04, comp, PALETA_IRLANDA.granitoClaro)
      const nPostes = 10
      for (let i = 0; i <= nPostes; i++) {
        const zp = -comp / 2 + 0.25 + ((comp - 0.5) * i) / nPostes
        put(partes, x, 0.6, zp, 0.06, 0.96, 0.06, PALETA_IRLANDA.ferroBranco)
      }
    }

    // Mastro curvo em forma de harpa irlandesa na borda +xLado (totalmente dentro do comprimento da ponte)
    const bezier = (t: number) => {
      const u = 1 - t
      const y = u * u * 0.15 + 2 * u * t * 6.4 + t * t * 11.4
      const z = u * u * (-1.4) + 2 * u * t * (-5.6) + t * t * (-2.3)
      return { y, z }
    }
    const harpaPartes: Parte[] = []
    const estaisPartes: Parte[] = []
    const nSegHarpa = 10
    for (let i = 0; i < nSegHarpa; i++) {
      const a = bezier(i / nSegHarpa)
      const c = bezier((i + 1) / nSegHarpa)
      const dy = c.y - a.y
      const dz = c.z - a.z
      const len = Math.hypot(dy, dz)
      const esp = 0.42 - (i / nSegHarpa) * 0.2
      put(harpaPartes, xLado, (a.y + c.y) / 2, (a.z + c.z) / 2, esp * 0.72, len + 0.06, esp, PALETA_IRLANDA.ferroBranco, Math.atan2(dz, dy))
    }
    // Estais frontais (leque da harpa ao longo do tabuleiro) e contra-estais traseiros
    const nEstais = 10
    for (let i = 0; i < nEstais; i++) {
      const t = 0.28 + (i / (nEstais - 1)) * 0.7
      const topo = bezier(t)
      const zDeck = -0.3 + (i / (nEstais - 1)) * (comp / 2 - 0.6)
      const dy = topo.y - 0.24
      const dz = topo.z - zDeck
      const len = Math.hypot(dy, dz)
      const destino = i % 2 === 0 ? estaisPartes : detalhes
      put(destino, xLado, (topo.y + 0.24) / 2, (topo.z + zDeck) / 2, 0.036, len, 0.036, PALETA_IRLANDA.ferroBranco, Math.atan2(dz, dy))
    }
    for (let i = 0; i < 3; i++) {
      const t = 0.55 + i * 0.18
      const topo = bezier(t)
      const zBack = -comp / 2 + 0.45 + i * 0.75
      const dy = topo.y - 0.24
      const dz = topo.z - zBack
      const len = Math.hypot(dy, dz)
      put(estaisPartes, xLado, (topo.y + 0.24) / 2, (topo.z + zBack) / 2, 0.042, len, 0.042, PALETA_IRLANDA.ferroBranco, Math.atan2(dz, dy))
    }

    // Dois postes de iluminação noturna Docklands no guarda-corpo oposto (preservados com GLB)
    for (const zl of [-comp * 0.25, comp * 0.25]) {
      put(partes, -xLado, 1.75, zl, 0.07, 3.3, 0.07, PALETA_IRLANDA.ferroFundido)
      const lanterna = criarLanterna('#e6f2ff', 0.13)
      lanterna.position.set(-xLado, 3.45, zl)
      raiz.add(lanterna)
    }

    instanciar(raiz, partes, 'ponte-dublin-estrutura', { roughness: 0.48, metalness: 0.3 })
    instanciar(raiz, harpaPartes, 'harpa-samuel-beckett', { roughness: 0.38, metalness: 0.35 })
    instanciar(raiz, estaisPartes, 'estais-samuel-beckett', { roughness: 0.35, metalness: 0.55 })
    const { lod, detalhe } = criarLodAdornos(new THREE.Vector3(0, 3.0, 0), 46)
    const inv = new THREE.Matrix4().makeTranslation(0, -3.0, 0)
    instanciar(detalhe, detalhes.map(p => ({ m: inv.clone().multiply(p.m), c: p.c })), 'ponte-samuel-beckett-detalhes', { roughness: 0.45, metalness: 0.45 })
    raiz.add(lod)
    return
  }

  // Pilares de granito nas cabeceiras (alinhados nos dois guarda-corpos)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      put(partes, sx * xLado, 0.62, sz * (comp / 2 - 0.28), 0.34, 1.24, 0.56, PALETA_IRLANDA.granitoClaro)
      put(partes, sx * xLado, 1.28, sz * (comp / 2 - 0.28), 0.4, 0.1, 0.62, PALETA_IRLANDA.calcario)
    }
  }

  // Arco elíptico branco de ferro fundido + guarda-corpos treliçados nos dois lados
  const nSeg = 12
  const dz = (comp - 0.9) / nSeg
  const curvaY = (t: number) => 1.02 + 0.62 * Math.sin(t * Math.PI) // arco de 1,02 m nas pontas a 1,64 m no centro
  for (const sx of [-1, 1]) {
    const x = sx * xLado
    for (let i = 0; i < nSeg; i++) {
      const t0 = i / nSeg
      const t1 = (i + 1) / nSeg
      const z0 = -(comp - 0.9) / 2 + i * dz
      const z1 = z0 + dz
      const y0 = curvaY(t0)
      const y1 = curvaY(t1)
      const zm = (z0 + z1) / 2
      const ym = (y0 + y1) / 2
      const segLen = Math.hypot(dz, y1 - y0)
      const incl = -Math.atan2(y1 - y0, dz)
      // Corrimão superior em arco + corda inferior + viga do arco
      put(partes, x, ym, zm, 0.11, 0.1, segLen + 0.04, PALETA_IRLANDA.ferroBranco, incl)
      put(partes, x, ym - 0.82, zm, 0.14, 0.14, segLen + 0.04, PALETA_IRLANDA.ferroBranco, incl)
      put(partes, x, 0.12, zm, 0.16, 0.24, dz + 0.02, PALETA_IRLANDA.ferroBranco)
      // Montante vertical do guarda-corpo
      put(partes, x, y0 / 2, z0, 0.06, y0, 0.06, PALETA_IRLANDA.ferroBranco)
      // Treliça diagonal em X (no LOD)
      const altTrelica = Math.max(0.45, ym - 0.2)
      const diagLen = Math.hypot(dz * 0.82, altTrelica * 0.72)
      const angDiag = Math.atan2(altTrelica * 0.72, dz * 0.82)
      put(detalhes, x, 0.18 + altTrelica * 0.45, zm, 0.035, 0.035, diagLen, PALETA_IRLANDA.ferroBranco, angDiag)
      put(detalhes, x, 0.18 + altTrelica * 0.45, zm, 0.035, 0.035, diagLen, PALETA_IRLANDA.ferroBranco, -angDiag)
    }
    // Último montante
    put(partes, x, curvaY(1) / 2, (comp - 0.9) / 2, 0.06, curvaY(1), 0.06, PALETA_IRLANDA.ferroBranco)
  }

  // Três arcos superiores de ferro fundido com os 3 lampiões centrais (vão livre > 3,2 m acima do tabuleiro)
  const ferroPreto = new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.ferroFundido, roughness: 0.45, metalness: 0.65 })
  const zLampioes = [-comp * 0.24, 0, comp * 0.24]
  for (const zl of zLampioes) {
    const t = (zl + comp / 2) / comp
    const yBase = curvaY(t)
    const yTopoArco = 3.25
    // Colunetas laterais subindo do guarda-corpo
    for (const sx of [-1, 1]) {
      put(partes, sx * xLado, (yBase + yTopoArco) / 2, zl, 0.08, yTopoArco - yBase, 0.08, PALETA_IRLANDA.ferroFundido)
    }
    // Arco metálico alto sobre a passagem (semicírculo com folga ampla para herói e câmera)
    const arco = new THREE.Mesh(new THREE.TorusGeometry(xLado, 0.055, 6, 16, Math.PI), ferroPreto)
    arco.name = 'arco-lampiao-ponte'
    arco.position.set(0, yTopoArco, zl)
    arco.scale.y = 0.28
    arco.castShadow = true
    raiz.add(arco)

    const lampiao = criarLanterna('#ffe29c', 0.15)
    lampiao.position.set(0, yTopoArco + xLado * 0.28 + 0.16, zl)
    raiz.add(lampiao)
  }

  instanciar(raiz, partes, 'ponte-dublin-estrutura', { roughness: 0.55, metalness: 0.25 })
  const { lod, detalhe } = criarLodAdornos(new THREE.Vector3(0, 1.2, 0), 42)
  const inv = new THREE.Matrix4().makeTranslation(0, -1.2, 0)
  instanciar(detalhe, detalhes.map(p => ({ m: inv.clone().multiply(p.m), c: p.c })), 'ponte-dublin-trelica', { roughness: 0.55, metalness: 0.25 })
  raiz.add(lod)
}

/**
 * Trinity College Dublin: fachada palladiana em granito clássico + frontão triangular sobre colunas
 * + Campanile estilizado (torre sineira com cúpula e pináculo).
 */
export function porticoDublin(b: Box, group: THREE.Group) {
  const partes: Parte[] = []
  const detalhes: Parte[] = []
  const { add, ponto, angulo, largura, fundo } = criarFachada(b)
  const altura = wallHeight(b)

  // Embasamento rusticado de granito e cornija superior contínua
  add(partes, 0, 0.45, 0.04, largura + 0.12, 0.9, 0.08, PALETA_IRLANDA.granito)
  add(partes, 0, altura - 0.18, 0.12, largura + 0.34, 0.36, 0.26, PALETA_IRLANDA.calcario)
  // Balaustrada sobre a cornija
  const nBal = Math.max(8, Math.floor(largura / 1.4))
  for (let i = 0; i <= nBal; i++) {
    const x = -largura / 2 + 0.3 + ((largura - 0.6) * i) / nBal
    add(detalhes, x, altura + 0.36, -0.08, 0.12, 0.62, 0.12, PALETA_IRLANDA.granitoClaro)
  }
  add(partes, 0, altura + 0.7, -0.08, largura, 0.14, 0.24, PALETA_IRLANDA.calcario)

  // Pilastras clássicas e janelas ao longo das alas
  const altCol = Math.max(3.6, altura - 1.3)
  const nVaos = Math.max(5, Math.min(7, 2 * Math.floor(largura / 3.0) + 1))
  const passo = largura / nVaos
  const meio = (nVaos - 1) / 2
  for (let i = 0; i < nVaos; i++) {
    const x = (i - meio) * passo
    if (Math.abs(x) < 2.2) continue
    adicionarSashWindow(partes, detalhes, add, x, 2.2, Math.min(1.05, passo * 0.5), 1.6)
    if (altura > 6.5) adicionarSashWindow(partes, detalhes, add, x, 5.5, Math.min(1.0, passo * 0.48), 1.45)
  }

  // Pórtico central com 4 colunas clássicas de granito + entablamento
  const largPortico = Math.min(largura * 0.46, 6.2)
  const matGranito = new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.granitoClaro, roughness: 0.78 })
  for (let i = 0; i < 4; i++) {
    const cx = -largPortico / 2 + 0.35 + ((largPortico - 0.7) * i) / 3
    const col = new THREE.Mesh(unitCyl12, matGranito)
    col.name = 'coluna-portico-trinity'
    col.position.copy(ponto(cx, 0.6 + altCol / 2, 0.42))
    col.scale.set(0.22, altCol, 0.22)
    col.castShadow = true
    group.add(col)
    add(partes, cx, 0.3, 0.42, 0.56, 0.6, 0.56, PALETA_IRLANDA.granito)
    add(detalhes, cx, 0.6 + altCol + 0.1, 0.42, 0.58, 0.22, 0.58, PALETA_IRLANDA.calcario)
  }
  add(partes, 0, 0.6 + altCol + 0.32, 0.42, largPortico + 0.4, 0.42, 0.72, PALETA_IRLANDA.calcario)

  // Frontão triangular palladiano sobre o pórtico
  const frontaoShape = new THREE.Shape()
  const altFrontao = Math.min(1.8, largPortico * 0.28)
  frontaoShape.moveTo(-largPortico / 2 - 0.25, 0)
  frontaoShape.lineTo(0, altFrontao)
  frontaoShape.lineTo(largPortico / 2 + 0.25, 0)
  frontaoShape.closePath()
  const frontaoGeo = new THREE.ExtrudeGeometry(frontaoShape, { depth: 0.66, bevelEnabled: false })
  frontaoGeo.translate(0, 0, -0.33)
  const frontao = new THREE.Mesh(frontaoGeo, matGranito)
  frontao.name = 'frontao-trinity'
  frontao.position.copy(ponto(0, 0.6 + altCol + 0.52, 0.42))
  frontao.rotation.y = angulo
  frontao.castShadow = true
  group.add(frontao)

  // Arco de entrada central (aberto se `b.entry`)
  if (!b.entry) {
    add(partes, 0, 1.5, 0.04, 1.7, 3.0, 0.06, '#272b30')
  }

  // Campanile de Trinity College (torre sineira clássica no eixo central acima da fachada)
  const camp = new THREE.Group()
  camp.name = 'campanile-trinity'
  camp.position.set(b.x, altura, b.z)
  const baseW = Math.min(3.4, Math.min(b.w, b.d) * 0.36)
  const hPedestal = 2.4
  const hSineira = 2.6
  const ped = new THREE.Mesh(unitBox, matGranito)
  ped.scale.set(baseW, hPedestal, baseW)
  ped.position.y = hPedestal / 2
  ped.castShadow = true
  camp.add(ped)
  // 4 pilares de canto da câmara do sino (aberta) + sino de bronze no centro
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(unitBox, matGranito)
      p.scale.set(0.36, hSineira, 0.36)
      p.position.set(sx * (baseW * 0.36), hPedestal + hSineira / 2, sz * (baseW * 0.36))
      p.castShadow = true
      camp.add(p)
    }
  }
  const entab = new THREE.Mesh(unitBox, new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.calcario, roughness: 0.78 }))
  entab.scale.set(baseW * 1.06, 0.42, baseW * 1.06)
  entab.position.y = hPedestal + hSineira + 0.21
  camp.add(entab)
  const cupula = new THREE.Mesh(
    new THREE.SphereGeometry(baseW * 0.44, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.ardosia, roughness: 0.6, metalness: 0.2 }),
  )
  cupula.name = 'cupula-campanile'
  cupula.scale.y = 1.25
  cupula.position.y = hPedestal + hSineira + 0.4
  cupula.castShadow = true
  camp.add(cupula)
  const pinaculo = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 1.5, 8),
    new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.ouroLetreiro, roughness: 0.4, metalness: 0.6 }),
  )
  pinaculo.position.y = hPedestal + hSineira + 0.4 + baseW * 0.55 + 0.7
  camp.add(pinaculo)
  group.add(camp)

  // Sino de bronze + detalhes no LOD
  const { lod, detalhe } = criarLodAdornos(new THREE.Vector3(b.x, altura, b.z), 44)
  const sino = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.65, 10),
    new THREE.MeshStandardMaterial({ color: '#8a6d3b', roughness: 0.45, metalness: 0.65 }),
  )
  sino.position.set(0, hPedestal + hSineira * 0.55, 0)
  detalhe.add(sino)
  const inv = new THREE.Matrix4().makeTranslation(-b.x, -altura, -b.z)
  instanciar(detalhe, detalhes.map(p => ({ m: inv.clone().multiply(p.m), c: p.c })), 'portico-dublin-detalhes')
  group.add(lod)

  // Evita unused warning se fundo não for usado
  void fundo
  instanciar(group, partes, 'portico-dublin')
}

/**
 * Marcos monumentais de Dublin (fallback procedural explícito até GLB aprovado):
 * - Record Tower (Dublin Castle): torre cilíndrica medieval com ameias e torreta lateral;
 * - Christ Church Cathedral (retangular ou nome Cathedral/Christ Church): nave gótica com arcobotantes,
 *   rosácea frontal e torre sineira quadrada ameada;
 * - Guinness Storehouse (nome Guinness/Storehouse): armazém industrial vitoriano de tijolo e ferro
 *   de St James's Gate coroado pela rotunda envidraçada do Gravity Bar.
 */
export function torreDublin(b: Box, group: THREE.Group) {
  const altura = wallHeight(b)
  const ehGuinness = /guinness|storehouse/i.test(b.name ?? '')
  const ehCatedral = !ehGuinness && (/cathedral|christ church/i.test(b.name ?? '') || Math.max(b.w, b.d) / Math.min(b.w, b.d) >= 1.35)
  const matPedra = new THREE.MeshStandardMaterial({ color: b.color || PALETA_IRLANDA.granito, roughness: 0.92 })
  const matEscuro = new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.ardosia, roughness: 0.82 })

  if (ehGuinness) {
    // Guinness Storehouse (St James's Gate, 1904): tijolo escuro, pilastras de ferro, portal St James's Gate e Gravity Bar
    const partes: Parte[] = []
    const detalhes: Parte[] = []
    const { add, ponto, angulo, largura, fundo } = criarFachada(b)

    // Soco de granito + cornijas industriais de pedra e ferro
    add(partes, 0, 0.5, 0.03, largura + 0.1, 1.0, 0.08, PALETA_IRLANDA.granito)
    for (const yFaixa of [3.3, 6.8, 10.2, altura - 0.16]) {
      if (yFaixa < altura) add(partes, 0, yFaixa, 0.05, largura + 0.18, 0.22, 0.12, PALETA_IRLANDA.calcario)
    }
    // Pilastras verticais de tijolo/ferro marcando o ritmo da fachada estilo Chicago-school
    const nPil = Math.max(4, Math.min(6, Math.round(largura / 2.2) + 1))
    for (let i = 0; i < nPil; i++) {
      const px = -largura / 2 + 0.25 + ((largura - 0.5) * i) / (nPil - 1)
      add(partes, px, altura / 2, 0.06, 0.34, altura, 0.14, PALETA_IRLANDA.ferroFundido)
    }
    // Portal escuro de St James's Gate + janelas industriais nos andares superiores
    add(partes, 0, 1.45, 0.06, 2.3, 2.9, 0.12, PALETA_IRLANDA.ferroFundido)
    add(partes, 0, 1.4, 0.12, 1.75, 2.55, 0.04, '#1b1d20')
    add(detalhes, 0, 2.96, 0.12, 2.45, 0.14, 0.1, PALETA_IRLANDA.ouroLetreiro)
    const colunas = Math.max(3, Math.min(5, Math.floor(largura / 2.3)))
    const passo = largura / colunas
    const meio = (colunas - 1) / 2
    for (const yJan of [5.0, 8.5, 11.7]) {
      if (yJan + 0.9 > altura - 0.25) continue
      for (let i = 0; i < colunas; i++) {
        const x = (i - meio) * passo
        adicionarSashWindow(partes, detalhes, add, x, yJan, Math.min(1.18, passo * 0.56), 1.65)
      }
    }

    // Platibanda industrial + rotunda panorâmica envidraçada do Gravity Bar no topo
    const raioBar = Math.min(b.w, b.d) * 0.35
    const baseBar = new THREE.Mesh(
      new THREE.CylinderGeometry(raioBar * 1.04, raioBar * 1.04, 0.38, 16),
      new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.ferroFundido, roughness: 0.55, metalness: 0.45 }),
    )
    baseBar.position.set(b.x, altura + 0.19, b.z)
    group.add(baseBar)

    const gravityBar = new THREE.Mesh(
      new THREE.CylinderGeometry(raioBar, raioBar, 2.1, 16),
      new THREE.MeshStandardMaterial({
        color: PALETA_IRLANDA.vidroArco,
        emissive: '#ffdf9e',
        emissiveIntensity: 0.28,
        roughness: 0.18,
        metalness: 0.22,
        transparent: true,
        opacity: 0.78,
      }),
    )
    gravityBar.name = 'gravity-bar-guinness'
    gravityBar.position.set(b.x, altura + 1.42, b.z)
    gravityBar.castShadow = true
    group.add(gravityBar)

    const coberturaBar = new THREE.Mesh(
      new THREE.CylinderGeometry(raioBar * 1.14, raioBar * 1.1, 0.28, 16),
      matEscuro,
    )
    coberturaBar.name = 'teto-gravity-bar'
    coberturaBar.position.set(b.x, altura + 2.6, b.z)
    coberturaBar.castShadow = true
    group.add(coberturaBar)

    // Letreiro clássico preto e dourado + 2 lanternas noturnas de entrada (preservadas com GLB)
    const placa = letreiroFachada(
      'GUINNESS STOREHOUSE',
      Math.min(largura * 0.82, 7.2),
      0.56,
      '#14171a',
      PALETA_IRLANDA.ouroLetreiro,
      'placa-guinness',
    )
    placa.position.copy(ponto(0, 3.65, 0.14))
    placa.rotation.y = angulo
    group.add(placa)

    for (const s of [-1, 1]) {
      const lanterna = criarLanterna('#ffcf7d', 0.14)
      lanterna.position.copy(ponto(s * 1.5, 2.75, 0.24))
      group.add(lanterna)
    }

    // Montantes metálicos do Gravity Bar e detalhes finos sob LOD
    const pose = new THREE.Object3D()
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12
      pose.rotation.set(0, -a, 0)
      pose.position.set(b.x + Math.cos(a) * (raioBar + 0.03), altura + 1.42, b.z + Math.sin(a) * (raioBar + 0.03))
      pose.scale.set(0.08, 2.1, 0.08)
      pose.updateMatrix()
      detalhes.push({ m: pose.matrix.clone(), c: PALETA_IRLANDA.ferroFundido })
    }

    void fundo
    instanciar(group, partes, 'guinness-storehouse', { roughness: 0.84 })
    const { lod, detalhe } = criarLodAdornos(new THREE.Vector3(b.x, altura / 2, b.z), 46)
    const inv = new THREE.Matrix4().makeTranslation(-b.x, -altura / 2, -b.z)
    instanciar(detalhe, detalhes.map(p => ({ m: inv.clone().multiply(p.m), c: p.c })), 'guinness-storehouse-detalhes')
    group.add(lod)
    return
  }

  if (ehCatedral) {
    // Variação gótica: Christ Church Cathedral
    const partes: Parte[] = []
    const detalhes: Parte[] = []
    const { add, ponto, angulo, largura, fundo } = criarFachada(b)

    // Telhado íngreme de duas águas sobre a nave
    const alongX = b.w >= b.d
    const span = alongX ? b.d : b.w
    const length = alongX ? b.w : b.d
    const altTelha = Math.min(5.2, span * 0.46)
    const forma = new THREE.Shape()
    forma.moveTo(-span / 2 - 0.15, 0)
    forma.lineTo(0, altTelha)
    forma.lineTo(span / 2 + 0.15, 0)
    forma.closePath()
    const geo = new THREE.ExtrudeGeometry(forma, { depth: length, bevelEnabled: false })
    geo.translate(0, 0, -length / 2)
    if (alongX) geo.rotateY(Math.PI / 2)
    const naveTelha = new THREE.Mesh(geo, matEscuro)
    naveTelha.name = 'telhado-catedral'
    naveTelha.position.set(b.x, altura, b.z)
    naveTelha.castShadow = true
    group.add(naveTelha)

    // Contrafortes / arcobotantes nas laterais e janelas ogivais
    const pose = new THREE.Object3D()
    const put = (arr: Parte[], x: number, y: number, z: number, w: number, h: number, d: number, c: string) => {
      pose.rotation.set(0, 0, 0)
      pose.position.set(x, y, z)
      pose.scale.set(w, h, d)
      pose.updateMatrix()
      arr.push({ m: pose.matrix.clone(), c })
    }
    const nButt = Math.max(3, Math.floor(length / 3.4))
    for (let i = 0; i < nButt; i++) {
      const t = -length * 0.38 + (length * 0.76 * i) / Math.max(1, nButt - 1)
      for (const s of [-1, 1]) {
        if (alongX) {
          put(partes, b.x + t, altura * 0.46, b.z + s * (b.d / 2 + 0.18), 0.55, altura * 0.92, 0.45, PALETA_IRLANDA.granitoClaro)
          put(detalhes, b.x + t, altura * 0.56, b.z + s * (b.d / 2 + 0.04), 0.75, 2.6, 0.06, '#262b30')
        } else {
          put(partes, b.x + s * (b.w / 2 + 0.18), altura * 0.46, b.z + t, 0.45, altura * 0.92, 0.55, PALETA_IRLANDA.granitoClaro)
          put(detalhes, b.x + s * (b.w / 2 + 0.04), altura * 0.56, b.z + t, 0.06, 2.6, 0.75, '#262b30')
        }
      }
    }

    // Portal gótico + rosácea na fachada frontal
    add(partes, 0, 1.8, 0.08, 2.2, 3.6, 0.18, PALETA_IRLANDA.calcario)
    add(partes, 0, 1.55, 0.16, 1.55, 3.1, 0.06, '#23201e')
    const rosacea = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: '#394c5c', roughness: 0.4 }),
    )
    rosacea.name = 'rosacea-catedral'
    rosacea.rotation.set(Math.PI / 2, angulo, 0, 'YXZ')
    rosacea.position.copy(ponto(0, Math.min(altura - 1.8, 6.8), 0.12))
    group.add(rosacea)

    // Torre sineira central quadrada com ameias e 4 pináculos de canto
    const tw = Math.min(4.8, span * 0.52)
    const th = 7.4
    put(partes, b.x, altura + th / 2, b.z, tw, th, tw, b.color || PALETA_IRLANDA.granito)
    put(partes, b.x, altura + th + 0.12, b.z, tw + 0.35, 0.24, tw + 0.35, PALETA_IRLANDA.calcario)
    // Ameias no topo da torre
    for (let i = -2; i <= 2; i++) {
      for (const s of [-1, 1]) {
        put(detalhes, b.x + i * (tw / 5), altura + th + 0.55, b.z + s * (tw / 2 - 0.16), 0.45, 0.65, 0.32, PALETA_IRLANDA.granitoClaro)
        put(detalhes, b.x + s * (tw / 2 - 0.16), altura + th + 0.55, b.z + i * (tw / 5), 0.32, 0.65, 0.45, PALETA_IRLANDA.granitoClaro)
      }
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pin = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.8, 6), matPedra)
        pin.name = 'pinaculo-catedral'
        pin.position.set(b.x + sx * (tw / 2 - 0.15), altura + th + 1.15, b.z + sz * (tw / 2 - 0.15))
        group.add(pin)
      }
    }

    void largura
    void fundo
    instanciar(group, partes, 'catedral-dublin')
    const { lod, detalhe } = criarLodAdornos(new THREE.Vector3(b.x, altura + 2, b.z), 46)
    const inv = new THREE.Matrix4().makeTranslation(-b.x, -(altura + 2), -b.z)
    instanciar(detalhe, detalhes.map(p => ({ m: inv.clone().multiply(p.m), c: p.c })), 'catedral-dublin-detalhes')
    group.add(lod)
    return
  }

  // Record Tower (Dublin Castle, c. 1228): torre cilíndrica medieval de pedra com ameias
  const raio = Math.min(b.w, b.d) * 0.46
  const altTorre = altura + 3.4
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.94, raio * 1.04, altTorre, 16), matPedra)
  corpo.name = 'torre-cilindrica-dublin'
  corpo.position.set(b.x, altTorre / 2, b.z)
  corpo.castShadow = true
  corpo.receiveShadow = true
  group.add(corpo)

  // Faixas de pedra (stringcourses) e moldura do parapeito saliente
  const colar = new THREE.Mesh(new THREE.CylinderGeometry(raio * 1.04, raio * 0.96, 0.5, 16), matPedra)
  colar.position.set(b.x, altTorre - 0.25, b.z)
  group.add(colar)
  const cobertura = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.88, raio * 0.88, 0.24, 16), matEscuro)
  cobertura.position.set(b.x, altTorre + 0.12, b.z)
  group.add(cobertura)

  // Torreta de escada lateral mais alta
  const torreta = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.28, raio * 0.3, 2.4, 10), matPedra)
  torreta.name = 'torreta-dublin'
  torreta.position.set(b.x - raio * 0.52, altTorre + 1.0, b.z - raio * 0.42)
  torreta.castShadow = true
  group.add(torreta)

  // Ameias ao redor da coroa + seteiras estreitas (instanciadas)
  const partes: Parte[] = []
  const detalhes: Parte[] = []
  const pose = new THREE.Object3D()
  const nAmeias = 12
  for (let i = 0; i < nAmeias; i++) {
    const a = (i * Math.PI * 2) / nAmeias
    pose.rotation.set(0, -a, 0)
    pose.position.set(b.x + Math.cos(a) * (raio * 0.96), altTorre + 0.48, b.z + Math.sin(a) * (raio * 0.96))
    pose.scale.set(0.42, 0.86, 0.68)
    pose.updateMatrix()
    partes.push({ m: pose.matrix.clone(), c: PALETA_IRLANDA.granitoClaro })
  }
  // Seteiras medievais em 3 níveis
  for (const y of [3.2, 6.6, 10.0]) {
    if (y > altTorre - 1.4) continue
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + (y * 0.15)
      pose.rotation.set(0, -a, 0)
      pose.position.set(b.x + Math.cos(a) * (raio * 0.98), y, b.z + Math.sin(a) * (raio * 0.98))
      pose.scale.set(0.14, 1.05, 0.28)
      pose.updateMatrix()
      detalhes.push({ m: pose.matrix.clone(), c: '#212529' })
    }
  }
  instanciar(group, partes, 'ameias-torre')
  const { lod, detalhe } = criarLodAdornos(new THREE.Vector3(b.x, altTorre / 2, b.z), 46)
  const inv = new THREE.Matrix4().makeTranslation(-b.x, -altTorre / 2, -b.z)
  instanciar(detalhe, detalhes.map(p => ({ m: inv.clone().multiply(p.m), c: p.c })), 'torre-dublin-seteiras')
  group.add(lod)
}

/**
 * George's Street Arcade: fachada vitoriana de tijolo vermelho policromático, arco de entrada
 * envidraçado sobre o vão transitável, abóbada de vidro no telhado e torretas de canto.
 */
export function galeriaDublin(b: Box, group: THREE.Group) {
  const partes: Parte[] = []
  const detalhes: Parte[] = []
  const { add, ponto, angulo, largura, fundo } = criarFachada(b)
  const altura = wallHeight(b)
  const vao = escala.porta.largura
  const altPorta = escala.porta.altura

  // Faixas horizontais policromáticas vitorianas (tijolo vermelho + pedra creme)
  for (const y of [0.35, 3.1, altura - 0.2]) {
    if (y <= altPorta && b.entry) {
      const flanco = (largura - vao - 0.4) / 2
      if (flanco > 0.2) {
        for (const s of [-1, 1]) add(partes, s * (vao / 2 + 0.2 + flanco / 2), y, 0.04, flanco, 0.26, 0.08, PALETA_IRLANDA.calcario)
      }
    } else {
      add(partes, 0, y, 0.05, largura + 0.16, 0.24, 0.1, PALETA_IRLANDA.calcario)
    }
  }

  // Pilastras de tijolo escuro e vitrines vitorianas nas laterais do arco central
  const flanco = (largura - 3.6) / 2
  if (flanco > 0.5) {
    for (const s of [-1, 1]) {
      const x = s * (1.8 + flanco / 2)
      add(partes, x, 1.65, 0.04, Math.min(2.1, flanco - 0.35), 2.2, 0.06, PALETA_IRLANDA.madeiraPubVerde)
      add(partes, x, 1.72, 0.08, Math.min(1.8, flanco - 0.65), 1.65, 0.04, PALETA_IRLANDA.vidroPub)
      if (altura > 5.5) adicionarSashWindow(partes, detalhes, add, x, 5.1, Math.min(1.15, flanco * 0.48), 1.55)
    }
  }

  // Grande arco vitoriano envidraçado acima da entrada transitável (y = altPorta .. altPorta + 1.9)
  const raioArco = Math.min(1.65, largura * 0.22)
  const yArco = altPorta + 0.12
  for (const s of [-1, 1]) {
    add(partes, s * (raioArco + 0.14), (yArco + raioArco * 0.3) / 2, 0.08, 0.28, yArco + raioArco * 0.3, 0.16, PALETA_IRLANDA.calcario)
  }
  const vidroArco = new THREE.Mesh(
    new THREE.CircleGeometry(raioArco, 16, 0, Math.PI),
    new THREE.MeshStandardMaterial({
      color: PALETA_IRLANDA.vidroArco,
      emissive: '#ffdf9e',
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.15,
      side: THREE.DoubleSide,
    }),
  )
  vidroArco.name = 'arco-envidracado-galeria'
  vidroArco.position.copy(ponto(0, yArco, 0.08))
  vidroArco.rotation.y = angulo
  group.add(vidroArco)

  const molduraArco = new THREE.Mesh(
    new THREE.RingGeometry(raioArco - 0.04, raioArco + 0.22, 16, 1, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.calcario, roughness: 0.78, side: THREE.DoubleSide }),
  )
  molduraArco.position.copy(ponto(0, yArco, 0.1))
  molduraArco.rotation.y = angulo
  group.add(molduraArco)

  // Frontão escalonado vitoriano + 2 torretas de canto + abóbada envidraçada no telhado
  add(partes, 0, altura + 0.75, -0.05, Math.min(4.8, largura * 0.55), 1.5, 0.34, b.color || PALETA_IRLANDA.tijoloVermelho)
  add(partes, 0, altura + 1.55, -0.05, Math.min(2.6, largura * 0.32), 0.42, 0.4, PALETA_IRLANDA.calcario)
  for (const s of [-1, 1]) {
    add(partes, s * (largura / 2 - 0.45), altura + 0.9, -0.25, 0.9, 1.8, 0.9, b.color || PALETA_IRLANDA.tijoloVermelho)
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 1.4, 8),
      new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.ardosia, roughness: 0.75 }),
    )
    cone.position.copy(ponto(s * (largura / 2 - 0.45), altura + 2.5, -0.25))
    cone.castShadow = true
    group.add(cone)
  }

  // Abóbada de vidro (barrel vault skylight) sobre o mercado coberto
  const raioVault = Math.min(2.1, largura * 0.24)
  const compVault = Math.max(2.4, fundo - 1.2)
  const abobada = new THREE.Mesh(
    new THREE.CylinderGeometry(raioVault, raioVault, compVault, 14, 1, true, -Math.PI / 2, Math.PI),
    new THREE.MeshStandardMaterial({
      color: PALETA_IRLANDA.vidroArco,
      roughness: 0.18,
      metalness: 0.2,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    }),
  )
  abobada.name = 'abobada-vidro-galeria'
  abobada.rotation.set(-Math.PI / 2, angulo, 0, 'YXZ')
  abobada.position.set(b.x, altura, b.z)
  group.add(abobada)

  // Letreiro vitoriano + 2 lanternas `entrance-lantern`
  const placa = letreiroFachada(
    (b.name ?? "GEORGE'S STREET ARCADE").toUpperCase(),
    Math.min(largura * 0.64, 6.2),
    0.52,
    PALETA_IRLANDA.madeiraPubVerde,
    PALETA_IRLANDA.ouroLetreiro,
    'placa-galeria',
  )
  placa.position.copy(ponto(0, altura - 0.92, 0.14))
  placa.rotation.y = angulo
  group.add(placa)

  for (const s of [-1, 1]) {
    const l = criarLanterna('#ffd17a', 0.13)
    l.position.copy(ponto(s * (raioArco + 0.2), altPorta + 0.35, 0.24))
    group.add(l)
  }

  // Raios do arco envidraçado no LOD
  const { lod, detalhe } = criarLodAdornos(new THREE.Vector3(b.x, altura / 2, b.z), 40)
  const ferroMat = new THREE.MeshStandardMaterial({ color: PALETA_IRLANDA.madeiraPubVerde, roughness: 0.5, metalness: 0.45 })
  const origemArco = ponto(0, yArco, 0.11).sub(lod.position)
  for (let i = 1; i <= 5; i++) {
    const a = (i * Math.PI) / 6
    const raioBarra = new THREE.Mesh(unitBox, ferroMat)
    raioBarra.scale.set(0.04, raioArco * 0.96, 0.03)
    raioBarra.position.set(
      origemArco.x + Math.cos(angulo) * Math.cos(a) * (raioArco * 0.48),
      origemArco.y + Math.sin(a) * (raioArco * 0.48),
      origemArco.z - Math.sin(angulo) * Math.cos(a) * (raioArco * 0.48),
    )
    raioBarra.rotation.set(0, angulo, a - Math.PI / 2, 'YXZ')
    detalhe.add(raioBarra)
  }
  const inv = new THREE.Matrix4().makeTranslation(-b.x, -altura / 2, -b.z)
  instanciar(detalhe, detalhes.map(p => ({ m: inv.clone().multiply(p.m), c: p.c })), 'galeria-dublin-detalhes')
  group.add(lod)

  instanciar(group, partes, 'galeria-dublin')
}
