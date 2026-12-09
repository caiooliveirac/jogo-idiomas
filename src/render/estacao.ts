// Estações de trem: kit modular comum (plataforma, bancos, relógio, quadro de partidas, pórtico,
// lampiões, letreiro) + silhueta própria de cada cidade (content/estacoes.ts). Volume e posição vêm de
// core/estacoes.ts pela chave `station.id`. Quando existe modelo pintado (.glb), só a casca do diorama
// some; letreiro, luz e mobiliário continuam no lugar.
import * as THREE from 'three'
import type { MapData } from '../core/map.ts'
import { giroEstacao, pavilhoes, type PavilhaoEstacao } from '../core/estacoes.ts'
import { escala } from '../core/escala.ts'
import { ESTACOES_VISUAIS, type EstacaoVisual, type PaletaEstacao } from '../content/estacoes.ts'
import { aplicarDirecao, direcaoDoTexto } from './rtl.ts'
import { marco, type OpcoesCarregar } from './modelo.ts'
import { criarErroAborto, descartarArvore } from './descarte.ts'

const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra })
const vidroMat = (color: string, opacity = 0.42) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.25, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })

function caixa(w: number, h: number, d: number, m: THREE.Material, x = 0, y = h / 2, z = 0, nome = '') {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true
  if (nome) o.name = nome
  return o
}

const FONTES: Record<EstacaoVisual['fonte'], string> = {
  serifa: 'Georgia, "Times New Roman", serif',
  'sem-serifa': '"Helvetica Neue", Arial, sans-serif',
  cjk: '"Noto Sans CJK JP", "Noto Sans CJK SC", "Hiragino Sans", "Yu Gothic", "Microsoft YaHei", "PingFang SC", sans-serif',
  arabe: '"Noto Naskh Arabic", "Noto Sans Arabic", "Geeza Pro", Tahoma, serif',
}

/** Letreiro pintado em canvas; árabe corre da direita para a esquerda, CJK com família que tem os ideogramas.
 * Sem DOM (testes), vira uma placa lisa; o texto e a direção ficam em `userData`. */
export function placaEstacao(texto: string, w: number, h: number, fundo: string, cor: string, fonte: EstacaoVisual['fonte'], subtitulo?: string) {
  const direcao = direcaoDoTexto(texto)
  let material: THREE.MeshStandardMaterial = mat(fundo, { roughness: 0.6 })
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas')
    c.width = 1024; c.height = Math.max(64, Math.round(1024 * h / w))
    const x = c.getContext('2d')
    if (x) {
      x.fillStyle = fundo; x.fillRect(0, 0, c.width, c.height)
      x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'
      const principal = subtitulo ? 0.56 : 0.7
      x.font = `bold ${Math.round(c.height * principal)}px ${FONTES[fonte]}`
      aplicarDirecao(x, texto)
      x.fillText(texto, c.width / 2, c.height * (subtitulo ? 0.4 : 0.52), c.width * 0.94)
      if (subtitulo) {
        x.font = `${Math.round(c.height * 0.2)}px ${FONTES['sem-serifa']}`
        aplicarDirecao(x, subtitulo)
        x.fillText(subtitulo, c.width / 2, c.height * 0.83, c.width * 0.9)
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
      material = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })
    }
  }
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material)
  placa.name = 'placa-estacao'
  placa.userData = { texto, subtitulo, direcao, fonte }
  return placa
}

// ---------- kit modular (frente local = +z, chão em y = 0) ----------

export const kit = {
  plataforma(w: number, d: number, cor: string) {
    const p = caixa(w, 0.16, d, mat(cor, { roughness: 0.95 }), 0, 0.08, 0, 'estacao-plataforma')
    p.castShadow = false
    return p
  },
  banco(cor: string, metal = '#3a3f44') {
    const g = new THREE.Group(); g.name = 'estacao-banco'
    const alto = escala.mobiliario.banco
    g.add(caixa(1.5, 0.07, 0.42, mat(cor), 0, alto - 0.035, 0))
    g.add(caixa(1.5, 0.36, 0.06, mat(cor), 0, alto + 0.2, -0.19))
    for (const s of [-0.62, 0.62]) g.add(caixa(0.06, alto - 0.07, 0.4, mat(metal, { metalness: 0.6 }), s, (alto - 0.07) / 2, 0))
    return g
  },
  relogio(raio: number, aro: string) {
    const g = new THREE.Group(); g.name = 'estacao-relogio'
    const face = new THREE.Mesh(new THREE.CircleGeometry(raio, 28), mat('#fbfaf5', { emissive: '#fff8e6', emissiveIntensity: 0.15 }))
    face.position.z = 0.03; g.add(face)
    const borda = new THREE.Mesh(new THREE.TorusGeometry(raio, raio * 0.09, 6, 28), mat(aro, { metalness: 0.5 }))
    borda.position.z = 0.03; g.add(borda)
    const ponteiro = (comp: number, ang: number) => {
      const p = caixa(raio * 0.07, comp, 0.01, mat('#141414'), 0, 0, 0.05)
      p.geometry.translate(0, comp / 2, 0); p.position.y = 0; p.rotation.z = ang; return p
    }
    g.add(ponteiro(raio * 0.55, -Math.PI / 3), ponteiro(raio * 0.82, Math.PI * 0.15))
    return g
  },
  quadroPartidas(w: number, fundo = '#14181c', texto = '#f3c84a') {
    const g = new THREE.Group(); g.name = 'estacao-quadro-partidas'
    g.add(caixa(0.08, 1.4, 0.08, mat('#3a3f44', { metalness: 0.5 }), 0, 0.7, 0))
    const tela = caixa(w, 0.5, 0.08, mat(fundo, { emissive: texto, emissiveIntensity: 0.12 }), 0, 1.65, 0)
    g.add(tela)
    for (let i = 0; i < 3; i++) g.add(caixa(w * 0.82, 0.05, 0.01, mat(texto, { emissive: texto, emissiveIntensity: 0.6 }), 0, 1.79 - i * 0.13, 0.045))
    return g
  },
  /** Lampião de entrada: o material emissivo se chama `entrance-lantern` para acender à noite (amb.registrarLampiao). */
  lampiao(altura: number, cor: string, haste = '#2c2f33', vermelho = false) {
    const g = new THREE.Group(); g.name = 'estacao-lampiao'
    if (!vermelho) g.add(caixa(0.07, altura, 0.07, mat(haste, { metalness: 0.5 }), 0, altura / 2, 0))
    const geo = vermelho ? new THREE.SphereGeometry(0.24, 12, 8) : new THREE.BoxGeometry(0.22, 0.3, 0.22)
    const luz = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: vermelho ? '#d8312c' : '#fff3cf', emissive: cor, emissiveIntensity: 0.95, roughness: 0.35 }))
    luz.name = 'entrance-lantern'
    if (vermelho) luz.scale.set(1, 1.25, 1)
    luz.position.y = vermelho ? altura : altura + 0.15
    g.add(luz)
    if (vermelho) { g.add(caixa(0.02, 0.3, 0.02, mat('#2a1a10'), 0, altura + 0.45, 0)); g.add(caixa(0.06, 0.12, 0.06, mat('#d9a23a'), 0, altura - 0.33, 0)) }
    return g
  },
  /** Pórtico de entrada (moldura de vão) no plano da fachada. */
  portico(w: number, h: number, cor: string, espessura = 0.22) {
    const g = new THREE.Group(); g.name = 'estacao-portico'
    const m = mat(cor)
    g.add(caixa(espessura, h, espessura, m, -w / 2, h / 2, 0), caixa(espessura, h, espessura, m, w / 2, h / 2, 0), caixa(w + espessura, espessura, espessura, m, 0, h, 0))
    return g
  },
  bilheteria(cor: string, vidro: string) {
    const g = new THREE.Group(); g.name = 'estacao-bilheteria'
    g.add(caixa(0.9, 1.1, 0.5, mat(cor, { metalness: 0.3 }), 0, 0.55, 0))
    g.add(caixa(0.8, 0.55, 0.04, vidroMat(vidro, 0.7), 0, 1.4, 0.2))
    return g
  },
  bicicletario(cor: string) {
    const g = new THREE.Group(); g.name = 'estacao-bicicletario'
    for (let i = 0; i < 3; i++) {
      const arco = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 12, Math.PI), mat(cor, { metalness: 0.7 }))
      arco.position.set(i * 0.55 - 0.55, 0.12, 0); g.add(arco)
    }
    return g
  },
  muxarabi(w: number, h: number, cor: string) {
    const g = new THREE.Group(); g.name = 'estacao-muxarabi'
    const m = mat(cor)
    const n = Math.max(3, Math.round(w / 0.16)), k = Math.max(3, Math.round(h / 0.16))
    for (let i = 0; i <= n; i++) g.add(caixa(0.035, h, 0.04, m, -w / 2 + i * w / n, h / 2, 0))
    for (let j = 0; j <= k; j++) g.add(caixa(w, 0.035, 0.04, m, 0, j * h / k, 0))
    return g
  },
}

/** Arco pontudo (ogival) como contorno, base em y = 0, para extrudar. */
function arcoPontudo(w: number, h: number) {
  const s = new THREE.Shape()
  const r = w * 0.82, ombro = h - Math.sqrt(r * r - (r - w / 2) ** 2)
  s.moveTo(-w / 2, 0); s.lineTo(-w / 2, ombro)
  s.absarc(-w / 2 + r, ombro, r, Math.PI, Math.PI - Math.acos((r - w / 2) / r), true)
  s.absarc(w / 2 - r, ombro, r, Math.acos((r - w / 2) / r), 0, true)
  s.lineTo(w / 2, 0); s.closePath()
  return s
}
function arcoRedondo(w: number, h: number) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.closePath()
  return s
}
function vao(shape: THREE.Shape, cor: string, prof = 0.06, nome = 'estacao-vao') {
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: prof, bevelEnabled: false }), mat(cor, { roughness: 0.3, metalness: 0.2 }))
  o.name = nome; return o
}

/** Telhado chinês de beiral curvo: perfil em arco extrudado, com as pontas levantadas (飞檐). */
function beiralCurvo(w: number, d: number, alt: number, cor: string) {
  const g = new THREE.Group(); g.name = 'telhado-estacao-beiral'
  const s = new THREE.Shape()
  s.moveTo(-d / 2 - 0.35, 0.18)
  s.quadraticCurveTo(-d / 4, 0.05, 0, alt)
  s.quadraticCurveTo(d / 4, 0.05, d / 2 + 0.35, 0.18)
  s.lineTo(d / 2 + 0.35, 0); s.lineTo(-d / 2 - 0.35, 0); s.closePath()
  const geo = new THREE.ExtrudeGeometry(s, { depth: w + 0.5, bevelEnabled: false })
  geo.translate(0, 0, -(w + 0.5) / 2); geo.rotateY(Math.PI / 2)
  const telha = new THREE.Mesh(geo, mat(cor, { flatShading: true }))
  telha.castShadow = true; g.add(telha)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const ponta = caixa(0.12, 0.08, 0.7, mat(cor), sx * (w / 2 + 0.2), 0.32, sz * (d / 2 + 0.25), 'feiyan')
    ponta.rotation.set(sz * 0.55, sx * sz * 0.5, 0); g.add(ponta)
  }
  g.add(caixa(w * 0.95, 0.14, 0.18, mat('#2d3035'), 0, alt + 0.04, 0, 'cumeeira'))
  return g
}

// ---------- silhuetas por cidade (casca diorama; frente local +z) ----------

interface Medidas { largura: number; fundo: number; h: number; topo: number; marquise: number; recuo: number }

function cascaFreiburg(m: Medidas, p: PaletaEstacao) {
  const g = new THREE.Group()
  const zf = m.fundo / 2 - m.recuo
  const corpoFundo = m.fundo - m.recuo
  g.add(caixa(m.largura, m.h, corpoFundo, mat(p.parede), 0, m.h / 2, -m.recuo / 2, 'estacao-corpo'))
  // fachada envidraçada com montantes de aço
  g.add(caixa(m.largura * 0.7, m.h * 0.75, 0.05, vidroMat(p.vidro, 0.6), -m.largura * 0.1, m.h * 0.42, zf + 0.03, 'estacao-vidro'))
  for (let i = 0; i <= 6; i++) g.add(caixa(0.06, m.h * 0.75, 0.08, mat(p.cobertura, { metalness: 0.6 }), -m.largura * 0.45 + i * m.largura * 0.7 / 6, m.h * 0.42, zf + 0.06))
  // faixa azul-marinho
  g.add(caixa(m.largura + 0.04, 0.5, corpoFundo + 0.04, mat(p.acento), 0, m.h - 0.25, -m.recuo / 2, 'estacao-faixa'))
  // marquise fina de aço (laje sobre a calçada) com tirantes
  const laje = caixa(m.largura * 0.8, 0.12, m.marquise + m.recuo, mat(p.cobertura, { metalness: 0.55, roughness: 0.4 }), -m.largura * 0.1, 2.75, zf + (m.marquise + m.recuo) / 2 - m.recuo, 'estacao-marquise')
  g.add(laje)
  g.add(caixa(m.largura * 0.78, 0.04, m.marquise + m.recuo - 0.2, vidroMat(p.vidro, 0.5), -m.largura * 0.1, 2.84, laje.position.z))
  // torre de relógio no canto
  const tx = m.largura / 2 - 0.9
  g.add(caixa(1.5, m.topo, 1.5, mat(p.parede), tx, m.topo / 2, zf - 0.75, 'estacao-torre'))
  g.add(caixa(1.56, 0.4, 1.56, mat(p.acento), tx, m.topo - 0.2, zf - 0.75))
  return { casca: g, relogio: new THREE.Vector3(tx, m.topo - 1.1, zf + 0.02), placaY: m.h - 0.25, placaW: m.largura * 0.62, placaX: -m.largura * 0.1 }
}

function cascaStrasbourg(m: Medidas, p: PaletaEstacao) {
  const g = new THREE.Group()
  const corpoFundo = m.fundo - m.recuo
  const zf = m.fundo / 2 - m.recuo
  g.add(caixa(m.largura, m.h, corpoFundo, mat(p.parede), 0, m.h / 2, -m.recuo / 2, 'estacao-corpo'))
  // frontão central e cornija em arenito mais escuro
  g.add(caixa(m.largura * 0.42, m.topo - m.h + 0.4, corpoFundo * 0.9, mat(p.parede), 0, m.h + (m.topo - m.h) / 2 - 0.2, -m.recuo / 2, 'estacao-frontao'))
  g.add(caixa(m.largura + 0.12, 0.18, corpoFundo + 0.12, mat(p.acento), 0, m.h, -m.recuo / 2, 'estacao-cornija'))
  // arcos redondos (portas e janelas altas)
  const n = 3
  for (let i = 0; i < n; i++) {
    const a = vao(arcoRedondo(0.95, 2.6), '#3b3330')
    a.position.set(-m.largura * 0.3 + i * m.largura * 0.3 - 0, 0.16, zf + 0.005); g.add(a)
  }
  // verrière: quarto de cilindro de vidro deitado ao longo da fachada, do alto dela até a borda da pegada
  const r = m.h * 0.9, prof = m.recuo
  const bolha = new THREE.Mesh(new THREE.CylinderGeometry(r, r, m.largura - 0.1, 24, 1, true, 0, Math.PI / 2), vidroMat(p.cobertura, 0.33))
  bolha.name = 'estacao-bolha-vidro'
  bolha.rotation.z = Math.PI / 2
  bolha.scale.z = prof / r
  bolha.position.set(0, 0.16, zf)
  g.add(bolha)
  // costelas de aço da verrière
  for (let i = 0; i <= 4; i++) {
    const c = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 5, 16, Math.PI / 2), mat('#9aa6ad', { metalness: 0.7 }))
    c.scale.x = prof / r
    c.rotation.y = -Math.PI / 2
    c.position.set(-m.largura / 2 + 0.1 + i * (m.largura - 0.2) / 4, 0.16, zf)
    c.name = 'estacao-costela'
    g.add(c)
  }
  return { casca: g, relogio: new THREE.Vector3(0, m.topo - 0.55, zf + 0.02), placaY: m.h - 0.55, placaW: m.largura * 0.8, placaX: 0 }
}

function cascaKyoto(m: Medidas, p: PaletaEstacao) {
  const g = new THREE.Group()
  const corpoFundo = m.fundo - m.recuo
  const zf = m.fundo / 2 - m.recuo
  // corpo cinza com átrio envidraçado ocupando quase toda a frente
  g.add(caixa(m.largura, m.h, corpoFundo, mat(p.parede, { metalness: 0.2 }), 0, m.h / 2, -m.recuo / 2, 'estacao-corpo'))
  g.add(caixa(m.largura * 0.86, m.h * 0.86, 0.05, vidroMat(p.vidro, 0.55), 0, m.h * 0.45, zf + 0.03, 'estacao-vidro'))
  // grelha espacial (matrix): montantes e travessas finos sobre o vidro, mais um balanço reticulado
  const aco = mat(p.acento, { metalness: 0.7, roughness: 0.35 })
  const nx = 8, ny = 6
  for (let i = 0; i <= nx; i++) g.add(caixa(0.05, m.h * 0.86, 0.06, aco, -m.largura * 0.43 + i * m.largura * 0.86 / nx, m.h * 0.45, zf + 0.08, 'estacao-trelica'))
  for (let j = 0; j <= ny; j++) g.add(caixa(m.largura * 0.86, 0.05, 0.06, aco, 0, 0.2 + j * (m.h * 0.86 - 0.2) / ny, zf + 0.08, 'estacao-trelica'))
  // pórtico geométrico: moldura recortada que sai da fachada e cobre a calçada
  const prof = m.recuo + m.marquise
  g.add(caixa(m.largura + 0.3, 0.3, prof, mat(p.cobertura, { metalness: 0.4 }), 0, m.h + 0.15, zf + prof / 2 - m.recuo, 'estacao-portico-geometrico'))
  for (let k = 0; k < 4; k++) g.add(caixa(0.05, 0.05, prof, aco, -m.largura / 2 + (k + 0.5) * m.largura / 4, m.h - 0.05, zf + prof / 2 - m.recuo, 'estacao-trelica'))
  // degrau de volume recortado no topo (silhueta escalonada)
  g.add(caixa(m.largura * 0.45, m.topo - m.h, corpoFundo * 0.6, mat(p.parede), -m.largura * 0.25, m.h + (m.topo - m.h) / 2, -m.recuo / 2 - corpoFundo * 0.2))
  return { casca: g, relogio: new THREE.Vector3(m.largura * 0.3, m.h - 0.75, zf + 0.12), placaY: m.h - 0.6, placaW: m.largura * 0.5, placaX: -m.largura * 0.12 }
}

function cascaCairo(m: Medidas, p: PaletaEstacao) {
  const g = new THREE.Group()
  const corpoFundo = m.fundo - m.recuo
  const zf = m.fundo / 2 - m.recuo
  g.add(caixa(m.largura, m.h, corpoFundo, mat(p.parede), 0, m.h / 2, -m.recuo / 2, 'estacao-corpo'))
  // faixas ablaq (creme e terracota alternadas) na fachada
  for (let i = 0; i < 6; i++) g.add(caixa(m.largura + 0.02, 0.2, 0.04, mat(i % 2 ? p.parede : p.acento), 0, 0.6 + i * 0.55, zf + 0.02, 'estacao-ablaq'))
  // ameias/merlões mamelucos no topo
  for (let i = 0; i < 9; i++) g.add(caixa(0.3, 0.32, 0.3, mat(p.parede), -m.largura / 2 + 0.25 + i * (m.largura - 0.5) / 8, m.h + 0.16, zf - 0.15, 'estacao-ameia'))
  // três arcos pontudos de entrada, com moldura terracota
  const passo = Math.min(1.75, m.largura / 3.1)
  for (let i = -1; i <= 1; i++) {
    const moldura = vao(arcoPontudo(passo * 0.74, 2.85), p.acento, 0.05, 'estacao-arco-moldura')
    moldura.position.set(i * passo, 0.16, zf + 0.04); g.add(moldura)
    const a = vao(arcoPontudo(passo * 0.58, 2.6), '#2e2620', 0.06, 'estacao-arco-pontudo')
    a.position.set(i * passo, 0.16, zf + 0.06); g.add(a)
  }
  // torreão de relógio com cúpula
  const tw = 1.3, ty = m.topo - 1.1
  g.add(caixa(tw, ty - m.h + 0.2, tw, mat(p.parede), 0, m.h + (ty - m.h + 0.2) / 2 - 0.1, zf - tw / 2 - 0.05, 'estacao-torre'))
  const cupula = new THREE.Mesh(new THREE.SphereGeometry(tw * 0.55, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(p.cobertura))
  cupula.name = 'estacao-cupula'; cupula.position.set(0, ty, zf - tw / 2 - 0.05); cupula.scale.y = 1.35; g.add(cupula)
  g.add(caixa(0.05, 0.4, 0.05, mat('#c9a24a', { metalness: 0.7 }), 0, ty + tw * 0.75 + 0.2, zf - tw / 2 - 0.05, 'estacao-hilal'))
  return { casca: g, relogio: new THREE.Vector3(0, ty - 0.55, zf + 0.0), placaY: m.h - 0.42, placaW: m.largura * 0.58, placaX: 0 }
}

function cascaXian(m: Medidas, p: PaletaEstacao) {
  const g = new THREE.Group()
  const corpoFundo = m.fundo - m.recuo
  const zf = m.fundo / 2 - m.recuo
  // embasamento e paredes de tijolo cinza-escuro
  g.add(caixa(m.largura, m.h * 0.62, corpoFundo, mat(p.parede, { roughness: 0.95 }), 0, m.h * 0.31, -m.recuo / 2, 'estacao-corpo'))
  // fiadas de tijolo (linhas finas) dão a textura de alvenaria
  for (let i = 1; i < 8; i++) g.add(caixa(m.largura + 0.01, 0.025, 0.02, mat('#4a4c50'), 0, i * m.h * 0.62 / 8, zf + 0.01, 'estacao-tijolo'))
  // três arcos simétricos
  for (let i = -1; i <= 1; i++) {
    const a = vao(arcoRedondo(i === 0 ? 1.3 : 1.0, i === 0 ? 2.55 : 2.2), '#2a1b16', 0.05, 'estacao-arco')
    a.position.set(i * 2.2, 0.16, zf + 0.02); g.add(a)
  }
  // colunas vermelhas sob o primeiro beiral
  const nivel1 = m.h * 0.62
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, nivel1, 10), mat(p.acento))
    c.position.set(-m.largura / 2 + 0.3 + i * (m.largura - 0.6) / 5, nivel1 / 2 + 0.16, zf + m.recuo * 0.55)
    c.name = 'estacao-coluna'; c.castShadow = true; g.add(c)
  }
  // telhado duplo de beiral curvo
  const t1 = beiralCurvo(m.largura + 0.6, m.fundo + m.marquise, 0.75, p.cobertura); t1.position.y = nivel1 + 0.16; g.add(t1)
  g.add(caixa(m.largura * 0.66, 0.9, corpoFundo * 0.7, mat(p.acento), 0, nivel1 + 1.05, -m.recuo / 2, 'estacao-andar-superior'))
  const t2 = beiralCurvo(m.largura * 0.74, corpoFundo + 0.4, 0.65, p.cobertura); t2.position.y = m.topo - 0.75; t2.position.z = -m.recuo / 2; g.add(t2)
  return { casca: g, relogio: new THREE.Vector3(m.largura * 0.24, nivel1 + 1.05, -m.recuo / 2 + corpoFundo * 0.35 + 0.02), placaY: nivel1 + 1.05, placaW: m.largura * 0.36, placaX: -m.largura * 0.08 }
}

function cascaDublin(m: Medidas, p: PaletaEstacao) {
  const g = new THREE.Group()
  const corpoFundo = m.fundo - m.recuo
  const zf = m.fundo / 2 - m.recuo
  const torreW = Math.min(1.9, m.largura * 0.22)
  const centroW = Math.max(2.6, m.largura - torreW * 2 + 0.1)
  // Pavilhão central em granito irlandês (Connolly Station, 1844) + fundo de tijolo quente
  g.add(caixa(centroW, m.h, corpoFundo, mat(p.parede), 0, m.h / 2, -m.recuo / 2, 'estacao-corpo'))
  g.add(caixa(centroW - 0.3, m.h * 0.72, 0.04, mat('#9e4c3b'), 0, m.h * 0.36 + 0.16, zf + 0.01, 'estacao-painel-tijolo'))
  // Cornija contínua de granito e faixa intermediária
  g.add(caixa(m.largura + 0.14, 0.24, corpoFundo + 0.14, mat('#ddd5c6'), 0, m.h, -m.recuo / 2, 'estacao-cornija-granito'))
  g.add(caixa(centroW + 0.06, 0.14, 0.08, mat('#ddd5c6'), 0, m.h * 0.62, zf + 0.03, 'estacao-faixa-granito'))
  // Duas torres laterais italianate simétricas com telhados piramidais de ardósia
  const altTorre = Math.max(m.h + 1.1, m.topo - 1.15)
  const altTelhaTorre = Math.max(0.9, m.topo - altTorre)
  for (const s of [-1, 1]) {
    const tx = s * (m.largura / 2 - torreW / 2)
    g.add(caixa(torreW, altTorre, corpoFundo, mat(p.parede), tx, altTorre / 2, -m.recuo / 2, 'estacao-torre-italianate'))
    g.add(caixa(torreW + 0.12, 0.18, corpoFundo + 0.12, mat('#ddd5c6'), tx, altTorre, -m.recuo / 2, 'estacao-cornija-torre'))
    // Janela arqueada em cada torre
    const jan = vao(arcoRedondo(torreW * 0.44, 1.35), '#2c363e', 0.05, 'estacao-janela-torre')
    jan.position.set(tx, m.h * 0.68, zf + 0.01); g.add(jan)
    const pirGeo = new THREE.ConeGeometry(Math.SQRT1_2, altTelhaTorre, 4)
    pirGeo.rotateY(Math.PI / 4)
    const pir = new THREE.Mesh(pirGeo, mat(p.cobertura, { flatShading: true }))
    pir.name = 'estacao-telhado-torre'
    pir.scale.set(torreW + 0.12, 1, corpoFundo + 0.12)
    pir.position.set(tx, altTorre + altTelhaTorre / 2, -m.recuo / 2)
    pir.castShadow = true; g.add(pir)
  }
  // Três arcos redondos italianate na arcada central de entrada
  const passoArco = Math.min(1.55, (centroW - 0.5) / 3)
  for (let i = -1; i <= 1; i++) {
    const mold = vao(arcoRedondo(passoArco * 0.86, 2.75), '#ddd5c6', 0.05, 'estacao-moldura-italianate')
    mold.position.set(i * passoArco, 0.16, zf + 0.02); g.add(mold)
    const a = vao(arcoRedondo(passoArco * 0.68, 2.52), '#23282e', 0.06, 'estacao-arcos-italianate')
    a.position.set(i * passoArco, 0.16, zf + 0.04); g.add(a)
  }
  // Frontão triangular vitoriano central coroando o pavilhão (abriga o relógio central)
  const frontaoW = centroW * 0.78
  const frontaoH = Math.min(1.85, Math.max(1.2, m.topo - m.h - 1.2))
  const sFrontao = new THREE.Shape()
  sFrontao.moveTo(-frontaoW / 2, 0); sFrontao.lineTo(0, frontaoH); sFrontao.lineTo(frontaoW / 2, 0); sFrontao.closePath()
  const geoFrontao = new THREE.ExtrudeGeometry(sFrontao, { depth: 0.42, bevelEnabled: false })
  geoFrontao.translate(0, 0, -0.42)
  const frontao = new THREE.Mesh(geoFrontao, mat(p.parede))
  frontao.name = 'estacao-frontao-vitoriano'
  frontao.position.set(0, m.h + 0.1, zf + 0.04)
  frontao.castShadow = true; g.add(frontao)
  // Alpendre vitoriano de ferro fundido e vidro acima da cabeça (y >= 2,82 m, nunca invade abaixo de 2,2 m)
  const profAlpendre = m.marquise + m.recuo
  const zAlpendre = zf + profAlpendre / 2 - m.recuo
  g.add(caixa(centroW * 0.92, 0.12, profAlpendre, mat(p.acento, { metalness: 0.5, roughness: 0.45 }), 0, 2.9, zAlpendre, 'estacao-alpendre-ferro'))
  g.add(caixa(centroW * 0.86, 0.05, profAlpendre - 0.16, vidroMat(p.vidro, 0.48), 0, 2.98, zAlpendre, 'estacao-vidro-alpendre'))
  return { casca: g, relogio: new THREE.Vector3(0, m.h + 0.1 + frontaoH * 0.42, zf + 0.04), placaY: m.h - 0.52, placaW: centroW * 0.84, placaX: 0 }
}

const CASCAS = {
  'marquise-aco-vidro': cascaFreiburg,
  'bolha-vidro-curva': cascaStrasbourg,
  'trelica-vidro': cascaKyoto,
  'arcos-cupula': cascaCairo,
  'beiral-duplo': cascaXian,
  'frontao-vitoriano': cascaDublin,
} as const

/** Medidas locais (frente = +z): largura é a fachada, fundo a profundidade. */
export function medidasLocais(pav: PavilhaoEstacao, cobertura?: EstacaoVisual['cobertura']): Medidas {
  const deLado = pav.frente === '+x' || pav.frente === '-x'
  const largura = deLado ? pav.d : pav.w, fundo = deLado ? pav.w : pav.d
  // a verrière de Strasbourg cabe inteira na pegada: o corpo de arenito recua mais
  const recuo = cobertura === 'bolha-vidro-curva' ? fundo * 0.4 : Math.min(0.75, fundo * 0.28)
  return { largura, fundo, h: pav.h, topo: pav.topo, marquise: pav.marquise, recuo }
}

/** Monta a estação de uma cidade: grupo no mundo com `estacao-casca` (some quando o .glb chega) e `estacao-kit`. */
export function montarEstacao(pav: PavilhaoEstacao, vis: EstacaoVisual) {
  const m = medidasLocais(pav, vis.cobertura), p = vis.paleta
  const raiz = new THREE.Group(); raiz.name = `estacao:${vis.id}`
  raiz.position.set(pav.centro.x, 0, pav.centro.z); raiz.rotation.y = giroEstacao(pav.frente)
  raiz.userData = { cobertura: vis.cobertura, entrada: vis.entrada, paleta: p }

  const { casca, relogio, placaY, placaW, placaX } = CASCAS[vis.cobertura](m, p)
  casca.name = 'estacao-casca'
  const kitG = new THREE.Group(); kitG.name = 'estacao-kit'
  kitG.add(kit.plataforma(m.largura, m.fundo, p.piso))

  const zf = m.fundo / 2 - m.recuo
  const zCalcada = m.fundo / 2 - m.recuo / 2 // faixa de frente, dentro da pegada (não se atravessa mobiliário)
  const placa = placaEstacao(vis.letreiro, placaW, Math.min(0.9, placaW * 0.22), p.placaFundo, p.placaTexto, vis.fonte, vis.subtitulo)
  placa.position.set(placaX, placaY, zf + (vis.cobertura === 'trelica-vidro' ? 0.14 : 0.09))
  kitG.add(placa)

  if (vis.kit.includes('relogio')) {
    const r = kit.relogio(vis.cobertura === 'marquise-aco-vidro' ? 0.5 : 0.36, p.acento)
    r.position.copy(relogio); r.position.z += 0.06; kitG.add(r)
  }
  // pórtico da entrada principal, no eixo da fachada
  if (vis.entrada === 'portico-largo' || vis.entrada === 'portico-vidro') {
    const port = kit.portico(vis.entrada === 'portico-largo' ? 2.4 : 1.8, escala.porta.altura + 0.3, p.acento)
    port.position.set(vis.entrada === 'portico-largo' ? -m.largura * 0.1 : 0, 0.16, zf + 0.12); kitG.add(port)
  }
  // bancos de espera na faixa da frente, encostados nos cantos
  const lados = [-1, 1, 0]
  for (let i = 0; i < vis.bancos; i++) {
    const b = kit.banco(vis.cobertura === 'arcos-cupula' ? '#7a5634' : vis.cobertura === 'beiral-duplo' ? '#6e2a22' : vis.cobertura === 'trelica-vidro' ? '#b9b3a6' : '#6b4a34')
    const lado = lados[i % 3]
    b.position.set(lado * (m.largura / 2 - 0.95) + (lado === 0 ? m.largura * 0.18 : 0), 0.16, zCalcada); b.rotation.y = 0
    kitG.add(b)
  }
  if (vis.kit.includes('quadro-partidas')) {
    const q = kit.quadroPartidas(0.9, '#14181c', vis.id === 'xian' ? '#ff5a3c' : '#f3c84a')
    q.position.set(-(m.largura / 2 - 0.65), 0.16, zCalcada - 0.15); q.rotation.y = Math.PI / 5; kitG.add(q)
  }
  if (vis.kit.includes('lampiao')) for (const s of [-1, 1]) {
    const l = kit.lampiao(2.4, p.luz, p.acento)
    l.position.set(s * (m.largura / 2 - 0.25), 0.16, m.fundo / 2 - 0.18); kitG.add(l)
  }
  if (vis.kit.includes('lanterna-vermelha')) for (let i = 0; i < 4; i++) {
    const l = kit.lampiao(m.h * 0.62 - 0.5, p.luz, p.acento, true)
    l.position.set(-m.largura / 2 + 0.85 + i * (m.largura - 1.7) / 3, 0.16, zf + m.recuo * 0.45); kitG.add(l)
  }
  if (vis.kit.includes('muxarabi')) for (const s of [-1, 1]) {
    const mx = kit.muxarabi(0.8, 1.0, '#5b3a22')
    mx.position.set(s * (m.largura / 2 - 0.55), m.h - 1.55, zf + 0.1); kitG.add(mx)
  }
  if (vis.kit.includes('bilheteria')) {
    const bi = kit.bilheteria(p.acento, p.vidro); bi.position.set(m.largura / 2 - 0.7, 0.16, zf - 0.05 + 0.0); kitG.add(bi)
  }
  if (vis.kit.includes('bicicletario')) {
    const bc = kit.bicicletario('#9aa1a6'); bc.position.set(m.largura * 0.18, 0.16, zCalcada + 0.12); kitG.add(bc)
  }
  raiz.add(casca, kitG)
  return raiz
}

export interface OpcoesMontarEstacoes {
  signal?: AbortSignal
  /** Quando true, falha de rede/aborto no .glb da estação rejeita a promessa em `carregamentos`. */
  obrigatorio?: boolean
  /** Decide quais estações têm o `.glb` carregado imediatamente na onda inicial (padrão: todas). */
  filtrarModelo?: (id: string) => boolean
  aoProgresso?: (item: { tipo: 'modelo' | 'placa'; id: string; nome: string; ok: boolean }) => void
}

export interface EstacoesMontadas {
  grupos: THREE.Group[]
  /** Uma promessa por modelo pintado pedido na onda inicial (true = chegou e trocou a casca). */
  carregamentos: Promise<boolean>[]
  /** Nomes dos modelos .glb declarados para as estações deste mapa. */
  modelos: string[]
  /** Texturas de placa (CanvasTexture) geradas para upload antecipado na GPU e descarte limpo. */
  texturasPlaca: THREE.Texture[]
  /** Promessas de preparo das placas (resolvem com o canvas pronto ou rejeitam se abortado em modo obrigatório). */
  placasProntas: Promise<void>[]
  /** Carrega sob demanda o `.glb` de uma estação adiada para onda incremental. */
  carregarModeloAdiado(id: string, opcoesAdiado?: OpcoesCarregar): Promise<boolean>
  /** Cancela acoplamentos pendentes e libera geometrias, materiais e CanvasTextures das estações. */
  dispose(): void
}

function comAbortoEstacao<T>(promessa: Promise<T>, nome: string, signal?: AbortSignal): Promise<T> {
  if (!signal) return promessa
  if (signal.aborted) return Promise.reject(criarErroAborto(nome, signal.reason))
  return new Promise<T>((resolve, reject) => {
    const aoAbortar = () => reject(criarErroAborto(nome, signal.reason))
    signal.addEventListener('abort', aoAbortar, { once: true })
    promessa.then(
      val => { signal.removeEventListener('abort', aoAbortar); resolve(val) },
      err => { signal.removeEventListener('abort', aoAbortar); reject(err) },
    )
  })
}

/** Substitui a cabine genérica: monta cada estação do mapa (kit + silhueta da cidade) e pede o .glb quando houver. */
export function montarEstacoes(
  map: MapData,
  root: THREE.Object3D,
  carregarModelo: (nome: string, x: number, z: number, w: number, d: number, giro?: number, opcoes?: OpcoesCarregar) => Promise<THREE.Group | null> = marco,
  opcoes: OpcoesMontarEstacoes = {},
): EstacoesMontadas {
  const grupos: THREE.Group[] = []
  const carregamentos: Promise<boolean>[] = []
  const modelos: string[] = []
  const texturasPlaca: THREE.Texture[] = []
  const placasProntas: Promise<void>[] = []
  const acoplados: THREE.Object3D[] = []
  const adiadas = new Map<string, () => (opcoesAdiado?: OpcoesCarregar) => Promise<boolean>>()
  let descartado = false

  for (const { id, pav } of pavilhoes(map)) {
    const vis = ESTACOES_VISUAIS[id]
    if (!vis) continue
    const g = montarEstacao(pav, vis)
    root.add(g); grupos.push(g)
    const placa = g.getObjectByName('placa-estacao') as THREE.Mesh | undefined
    const placaMat = placa?.material as THREE.MeshStandardMaterial | undefined
    if (placaMat?.map) texturasPlaca.push(placaMat.map)
    placasProntas.push(
      opcoes.signal?.aborted && opcoes.obrigatorio
        ? Promise.reject(criarErroAborto(`placa:${id}`, opcoes.signal.reason))
        : Promise.resolve().then(() => {
            if (descartado || opcoes.signal?.aborted) {
              if (opcoes.obrigatorio && opcoes.signal?.aborted) throw criarErroAborto(`placa:${id}`, opcoes.signal.reason)
              return
            }
            opcoes.aoProgresso?.({ tipo: 'placa', id, nome: vis.letreiro, ok: true })
          }),
    )
    if (vis.modelo) {
      const modeloNome = vis.modelo
      modelos.push(modeloNome)
      const casca = g.getObjectByName('estacao-casca')!
      const giro = giroEstacao(pav.frente) - giroEstacao(vis.frenteModelo ?? '+z')
      const iniciarCarga = (cfg: OpcoesCarregar = {}): Promise<boolean> => {
        const sig = cfg.signal ?? opcoes.signal
        const obg = cfg.obrigatorio ?? false
        const req = comAbortoEstacao(
          Promise.resolve().then(() => carregarModelo(modeloNome, pav.centro.x, pav.centro.z, pav.w, pav.d, giro, {
            obrigatorio: obg,
            signal: sig,
          })),
          modeloNome,
          sig,
        )
        return req.then(o => {
          if (descartado || sig?.aborted) {
            if (o) descartarArvore(o, { ignorarCompartilhados: true })
            if (obg && sig?.aborted) throw criarErroAborto(modeloNome, sig.reason)
            return false
          }
          if (!o) {
            opcoes.aoProgresso?.({ tipo: 'modelo', id, nome: modeloNome, ok: false })
            return false
          }
          casca.visible = false
          o.name = `estacao-modelo:${id}`
          o.userData = { ...o.userData, modelo: modeloNome, estacao: id }
          root.add(o)
          acoplados.push(o)
          opcoes.aoProgresso?.({ tipo: 'modelo', id, nome: modeloNome, ok: true })
          return true
        }, err => {
          opcoes.aoProgresso?.({ tipo: 'modelo', id, nome: modeloNome, ok: false })
          if (obg) throw err
          return false
        })
      }
      if (!opcoes.filtrarModelo || opcoes.filtrarModelo(id)) {
        carregamentos.push(iniciarCarga({ obrigatorio: opcoes.obrigatorio, signal: opcoes.signal }))
      } else {
        adiadas.set(id, () => iniciarCarga)
      }
    }
  }
  return {
    grupos,
    carregamentos,
    modelos,
    texturasPlaca,
    placasProntas,
    carregarModeloAdiado(id, opcoesAdiado = {}) {
      const fab = adiadas.get(id)
      if (!fab || descartado) return Promise.resolve(false)
      adiadas.delete(id)
      return fab()(opcoesAdiado)
    },
    dispose() {
      if (descartado) return
      descartado = true
      adiadas.clear()
      for (const g of grupos) {
        g.removeFromParent()
        descartarArvore(g, { ignorarCompartilhados: true })
        g.clear()
      }
      for (const o of acoplados) {
        o.removeFromParent()
        descartarArvore(o, { ignorarCompartilhados: true })
        o.clear()
      }
      grupos.length = 0
      acoplados.length = 0
      texturasPlaca.length = 0
    },
  }
}
