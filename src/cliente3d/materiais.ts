// Paleta saturada, toon shading suave e fábrica de texturas/materiais procedurais (CC0-1.0)
// para a cena 3D estilo diorama chibi de Dublin (/jogo/3d/).
// Zero imports de src/render/, zero assets pagos, com fallback seguro para ambiente headless.

import * as THREE from 'three'

export const PALETA_DIORAMA = {
  // Terreno e água
  gramaBase: 0x52b846,
  gramaClara: 0x73ce56,
  gramaEscura: 0x3e9a37,
  terra: 0xd3ad7a,
  terraClara: 0xe2c191,
  calcada: 0xdcd4c4,
  calcadaBorda: 0xc4baaa,
  rua: 0x6f798a,
  ruaMeioFio: 0xe6dfd1,
  agua: 0x2fb7d6,
  aguaFundo: 0x1a7f9e,
  aguaEspuma: 0xbaf4ff,
  muroCais: 0xbab4a8,
  muroCaisTopo: 0xd8d2c6,
  pontePiso: 0xd9d3c6,
  ponteFerro: 0xf4f1ea,
  plataforma: 0xdad2c2,
  faixaAmarela: 0xf6c942,
  trilhoAco: 0x8690a0,
  trilhoDormente: 0x795439,
  trilhoBrita: 0x565a62,
  madeiraPiso: 0xc99050,
  madeiraEscura: 0x7c4f2f,
  tapete: 0xdf9238,
  tapeteBorda: 0xa44528,

  // Arquitetura de Dublin
  paredeEstacao: 0xc86b4a,
  paredeEstacaoPedra: 0xe2cda8,
  telhadoEstacao: 0x485e7a,
  paredePub: 0x237e54,
  telhadoPub: 0x2ea35e,
  paredeGeorgiana: 0xcf6344,
  paredeGeorgianaOcre: 0xe4be7a,
  telhadoGeorgiano: 0xb94c34,
  paredeInterior: 0xf2e7d0,
  paredeInteriorPub: 0xe8d9b8,
  rodapeMadeira: 0x754b2d,
  molduraCreme: 0xf7efe0,
  janelaLuz: 0xfff0a6,
  janelaLuzSuave: 0xffe484,
  portaMadeira: 0x7d4c2c,
  portaVerde: 0x1f6e49,

  // Toldos e feira
  toldoVermelho: 0xdc4a42,
  toldoCreme: 0xfaf3e4,
  toldoVerde: 0x2a975a,
  toldoAzul: 0x3b80c9,
  toldoAmarelo: 0xf3bf3f,

  // Natureza e props urbanos
  folhagemPinheiro1: 0x2b8b47,
  folhagemPinheiro2: 0x3fa754,
  folhagemPinheiro3: 0x5ec464,
  tronco: 0x825335,
  florAmarela: 0xffe14d,
  florBranca: 0xfffaf0,
  florRosa: 0xff7da9,
  florAzul: 0x62b7ff,
  caixaCorreio: 0x1c844c,
  caixaCorreioOuro: 0xf2c64c,
  bancoMadeira: 0xad713e,
  posteFerro: 0x2b3a4a,
  posteLuz: 0xffe68a,
  placaMadeira: 0xa66f3f,
  placaFundo: 0xf4e6c6,
  balcaoMadeira: 0x9b6236,
  painelFundo: 0x1e2c3e,
  painelTexto: 0xffcc52,
  lousaFundo: 0x273530,

  // Mala verde (objeto interativo central)
  malaCouro: 0x1d7c4c,
  malaDetalhe: 0x155d38,
  malaAlca: 0x6f4327,
  malaLatao: 0xf2c349,
  malaEtiqueta: 0xfaf0d4,

  // Atmosfera
  ceuExterior: 0x8cd0f8,
  neblinaExterior: 0xd8effc,
  fundoInterior: 0x1b2331,
  destaqueToque: 0xffe169,
  bolhaFundo: 0xfffaf0,
  bolhaMala: 0xfff0b8,
  bolhaContorno: 0x233042,
} as const

export type TexturaProceduralId =
  | 'grama'
  | 'calcada'
  | 'terra'
  | 'rua'
  | 'tijolo'
  | 'madeira'
  | 'telha'
  | 'agua'
  | 'plataforma'
  | 'placa-madeira'
  | 'painel-partidas'
  | 'lousa-pub'
  | 'sombra-contato'

export interface OpcoesRostoChibi {
  readonly id: string
  readonly peleHex: string
  readonly olhosHex: string
  readonly sobrancelhaHex: string
  readonly bochechaHex?: string
  readonly sorriso?: 'alegre' | 'suave' | 'gentil'
  readonly bigodeHex?: string
  readonly oculos?: boolean
}

export interface OpcoesMaterialToon {
  readonly color?: THREE.ColorRepresentation
  readonly map?: THREE.Texture | null
  readonly emissive?: THREE.ColorRepresentation
  readonly emissiveIntensity?: number
  readonly transparent?: boolean
  readonly opacity?: number
  readonly side?: THREE.Side
  readonly vertexColors?: boolean
}

export interface OpcoesMaterialStandard {
  readonly color?: THREE.ColorRepresentation
  readonly map?: THREE.Texture | null
  readonly emissive?: THREE.ColorRepresentation
  readonly emissiveIntensity?: number
  readonly roughness?: number
  readonly metalness?: number
  readonly transparent?: boolean
  readonly opacity?: number
  readonly side?: THREE.Side
}

export interface OpcoesMaterialBasico {
  readonly color?: THREE.ColorRepresentation
  readonly map?: THREE.Texture | null
  readonly transparent?: boolean
  readonly opacity?: number
  readonly side?: THREE.Side
  readonly depthWrite?: boolean
}

const cacheMateriais = new Map<string, THREE.Material>()
const cacheTexturas = new Map<string, THREE.Texture>()
let texturaGradienteToon: THREE.DataTexture | null = null

/**
 * Cria (ou devolve em cache) o mapa de gradiente toon suave de 5 faixas.
 * Faixas luminosas (126..255) preservam saturação de diorama ensolarado sem sombras pretas duras.
 */
export function obterMapaGradienteToon(): THREE.DataTexture {
  if (texturaGradienteToon) return texturaGradienteToon

  const passos = [126, 168, 206, 236, 255]
  const dados = new Uint8Array(passos.length * 4)
  for (let i = 0; i < passos.length; i++) {
    const v = passos[i]
    dados[i * 4] = v
    dados[i * 4 + 1] = v
    dados[i * 4 + 2] = v
    dados[i * 4 + 3] = 255
  }

  const tex = new THREE.DataTexture(dados, passos.length, 1, THREE.RGBAFormat)
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.colorSpace = THREE.NoColorSpace
  tex.needsUpdate = true

  texturaGradienteToon = tex
  return tex
}

function tentarObterContexto2D(largura: number, altura: number): {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
} | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null
  }
  try {
    const canvas = document.createElement('canvas')
    canvas.width = largura
    canvas.height = altura
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    return { canvas, ctx }
  } catch {
    return null
  }
}

function hexParaRgba(hex: number, alpha = 255): [number, number, number, number] {
  return [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff, alpha]
}

function cssHexParaRgba(css: string, alpha = 255): [number, number, number, number] {
  const limpo = css.replace('#', '')
  const valor = Number.parseInt(limpo.length === 3 ? limpo.split('').map(c => c + c).join('') : limpo, 16)
  if (Number.isNaN(valor)) return [240, 210, 185, alpha]
  return hexParaRgba(valor, alpha)
}

function criarDataTextureFallback(
  largura: number,
  altura: number,
  pintor: (x: number, y: number, w: number, h: number) => [number, number, number, number],
  repetir: boolean,
): THREE.DataTexture {
  const dados = new Uint8Array(largura * altura * 4)
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const [r, g, b, a] = pintor(x, y, largura, altura)
      const idx = (y * largura + x) * 4
      dados[idx] = r
      dados[idx + 1] = g
      dados[idx + 2] = b
      dados[idx + 3] = a
    }
  }
  const tex = new THREE.DataTexture(dados, largura, altura, THREE.RGBAFormat)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = repetir ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  tex.wrapT = repetir ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  return tex
}

function criarTexturaComCanvasOuFallback(
  chave: string,
  largura: number,
  altura: number,
  repetir: boolean,
  desenharCanvas: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  pintorFallback: (x: number, y: number, w: number, h: number) => [number, number, number, number],
  repeticaoX = 1,
  repeticaoY = 1,
): THREE.Texture {
  const existente = cacheTexturas.get(chave)
  if (existente) return existente

  const par = tentarObterContexto2D(largura, altura)
  let tex: THREE.Texture
  if (par) {
    desenharCanvas(par.ctx, largura, altura)
    const canvasTex = new THREE.CanvasTexture(par.canvas)
    canvasTex.colorSpace = THREE.SRGBColorSpace
    canvasTex.wrapS = repetir ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
    canvasTex.wrapT = repetir ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
    canvasTex.repeat.set(repeticaoX, repeticaoY)
    canvasTex.anisotropy = 4
    canvasTex.needsUpdate = true
    tex = canvasTex
  } else {
    const fw = Math.min(16, largura)
    const fh = Math.min(16, altura)
    tex = criarDataTextureFallback(fw, fh, pintorFallback, repetir)
    tex.repeat.set(repeticaoX, repeticaoY)
  }

  cacheTexturas.set(chave, tex)
  return tex
}

function pseudoAleatorio(semente: number): number {
  const s = Math.sin(semente * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

/**
 * Gera e armazena em cache texturas procedurais estilizadas (Canvas 2D no navegador,
 * DataTexture determinística em ambiente headless sem Canvas 2D).
 */
export function obterTexturaProcedural(
  id: TexturaProceduralId,
  repeticaoX = 1,
  repeticaoY = 1,
): THREE.Texture {
  const chave = `tex:${id}:${repeticaoX}x${repeticaoY}`

  switch (id) {
    case 'grama':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        128,
        true,
        (ctx, w, h) => {
          ctx.fillStyle = '#57be49'
          ctx.fillRect(0, 0, w, h)
          for (let i = 0; i < 42; i++) {
            const x = pseudoAleatorio(i * 3.1) * w
            const y = pseudoAleatorio(i * 5.7) * h
            const r = 6 + pseudoAleatorio(i * 7.3) * 14
            ctx.fillStyle = i % 2 === 0 ? 'rgba(118, 212, 86, 0.42)' : 'rgba(60, 152, 54, 0.34)'
            ctx.beginPath()
            ctx.arc(x, y, r, 0, Math.PI * 2)
            ctx.fill()
          }
          // Tufinhos sutis de lâminas
          ctx.strokeStyle = '#7be062'
          ctx.lineWidth = 2
          for (let i = 0; i < 36; i++) {
            const x = 6 + pseudoAleatorio(i * 11.3) * (w - 12)
            const y = 8 + pseudoAleatorio(i * 13.7) * (h - 12)
            ctx.beginPath()
            ctx.moveTo(x, y)
            ctx.lineTo(x - 2, y - 5)
            ctx.moveTo(x + 2, y)
            ctx.lineTo(x + 4, y - 4)
            ctx.stroke()
          }
        },
        (x, y) => hexParaRgba((x + y) % 3 === 0 ? PALETA_DIORAMA.gramaClara : PALETA_DIORAMA.gramaBase),
        repeticaoX,
        repeticaoY,
      )

    case 'calcada':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        128,
        true,
        (ctx, w, h) => {
          ctx.fillStyle = '#dcd4c4'
          ctx.fillRect(0, 0, w, h)
          const passo = 32
          for (let py = 0; py < h; py += passo) {
            const desloc = (py / passo) % 2 === 0 ? 0 : passo / 2
            for (let px = -passo; px < w + passo; px += passo) {
              const tom = pseudoAleatorio(px * 1.7 + py * 3.1)
              ctx.fillStyle = tom > 0.65 ? '#e4ddd0' : tom < 0.3 ? '#d2c9b8' : '#dcd4c4'
              ctx.fillRect(px + desloc + 2, py + 2, passo - 4, passo - 4)
              ctx.strokeStyle = '#bfb5a4'
              ctx.lineWidth = 2
              ctx.strokeRect(px + desloc + 1, py + 1, passo - 2, passo - 2)
            }
          }
        },
        (x, y) => hexParaRgba(x % 4 === 0 || y % 4 === 0 ? PALETA_DIORAMA.calcadaBorda : PALETA_DIORAMA.calcada),
        repeticaoX,
        repeticaoY,
      )

    case 'terra':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        128,
        true,
        (ctx, w, h) => {
          ctx.fillStyle = '#d3ad7a'
          ctx.fillRect(0, 0, w, h)
          for (let i = 0; i < 48; i++) {
            const x = pseudoAleatorio(i * 4.3) * w
            const y = pseudoAleatorio(i * 6.9) * h
            const r = 3 + pseudoAleatorio(i * 9.1) * 9
            ctx.fillStyle = i % 3 === 0 ? 'rgba(232, 200, 152, 0.5)' : 'rgba(176, 134, 86, 0.35)'
            ctx.beginPath()
            ctx.arc(x, y, r, 0, Math.PI * 2)
            ctx.fill()
          }
        },
        (x, y) => hexParaRgba((x * 3 + y) % 5 === 0 ? PALETA_DIORAMA.terraClara : PALETA_DIORAMA.terra),
        repeticaoX,
        repeticaoY,
      )

    case 'rua':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        128,
        true,
        (ctx, w, h) => {
          ctx.fillStyle = '#6f798a'
          ctx.fillRect(0, 0, w, h)
          const passoX = 32
          const passoY = 16
          for (let py = 0; py < h; py += passoY) {
            const desloc = (py / passoY) % 2 === 0 ? 0 : passoX / 2
            for (let px = -passoX; px < w + passoX; px += passoX) {
              const v = pseudoAleatorio(px * 2.3 + py * 5.9)
              ctx.fillStyle = v > 0.6 ? '#7b8597' : v < 0.3 ? '#626c7d' : '#6f798a'
              ctx.fillRect(px + desloc + 2, py + 2, passoX - 4, passoY - 4)
            }
          }
        },
        (x, y) => hexParaRgba((x + y) % 2 === 0 ? 0x768092 : PALETA_DIORAMA.rua),
        repeticaoX,
        repeticaoY,
      )

    case 'tijolo':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        128,
        true,
        (ctx, w, h) => {
          ctx.fillStyle = '#efe4d0'
          ctx.fillRect(0, 0, w, h)
          const bw = 32
          const bh = 16
          for (let py = 0; py < h; py += bh) {
            const desloc = (py / bh) % 2 === 0 ? 0 : bw / 2
            for (let px = -bw; px < w + bw; px += bw) {
              const v = pseudoAleatorio(px * 3.7 + py * 8.1)
              ctx.fillStyle = v > 0.66 ? '#d87050' : v < 0.33 ? '#be583c' : '#cc6345'
              ctx.fillRect(px + desloc + 2, py + 2, bw - 3, bh - 3)
            }
          }
        },
        (x, y) => hexParaRgba(y % 4 === 0 ? PALETA_DIORAMA.molduraCreme : PALETA_DIORAMA.paredeGeorgiana),
        repeticaoX,
        repeticaoY,
      )

    case 'madeira':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        128,
        true,
        (ctx, w, h) => {
          ctx.fillStyle = '#c99050'
          ctx.fillRect(0, 0, w, h)
          const tabuaH = 24
          for (let py = 0; py < h; py += tabuaH) {
            const v = pseudoAleatorio(py * 2.9)
            ctx.fillStyle = v > 0.5 ? '#d49c5a' : '#bf8647'
            ctx.fillRect(0, py + 1, w, tabuaH - 2)
            ctx.fillStyle = '#996432'
            ctx.fillRect(0, py, w, 2)
            // Junta transversal
            const juntaX = Math.floor(pseudoAleatorio(py * 11.7) * (w - 20)) + 10
            ctx.fillRect(juntaX, py, 2, tabuaH)
          }
        },
        (_x, y) => hexParaRgba(y % 4 === 0 ? PALETA_DIORAMA.madeiraEscura : PALETA_DIORAMA.madeiraPiso),
        repeticaoX,
        repeticaoY,
      )

    case 'telha':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        128,
        true,
        (ctx, w, h) => {
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, w, h)
          const th = 22
          const tw = 26
          for (let py = 0; py < h + th; py += th) {
            const desloc = (py / th) % 2 === 0 ? 0 : tw / 2
            for (let px = -tw; px < w + tw; px += tw) {
              ctx.fillStyle = '#f2f2f2'
              ctx.beginPath()
              ctx.arc(px + desloc + tw / 2, py, tw / 2, 0, Math.PI)
              ctx.fill()
              ctx.strokeStyle = '#cfcfcf'
              ctx.lineWidth = 2
              ctx.stroke()
            }
          }
        },
        (x, y) => hexParaRgba(y % 4 === 0 || (x + y) % 5 === 0 ? 0xd8d8d8 : 0xf4f4f4),
        repeticaoX,
        repeticaoY,
      )

    case 'agua':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        128,
        true,
        (ctx, w, h) => {
          ctx.fillStyle = '#2fb7d6'
          ctx.fillRect(0, 0, w, h)
          // Faixas suaves de ondulação estilo diorama
          for (let i = 0; i < 6; i++) {
            const baseY = i * 22 + 8
            ctx.strokeStyle = i % 2 === 0 ? 'rgba(186, 244, 255, 0.72)' : 'rgba(98, 222, 244, 0.55)'
            ctx.lineWidth = 4
            ctx.lineCap = 'round'
            ctx.beginPath()
            for (let x = 0; x <= w; x += 16) {
              const oy = Math.sin((x / w) * Math.PI * 2 + i * 1.4) * 3.5
              if (x === 0) ctx.moveTo(x, baseY + oy)
              else ctx.lineTo(x, baseY + oy)
            }
            ctx.stroke()
          }
        },
        (x, y) => hexParaRgba((x + y * 2) % 6 === 0 ? PALETA_DIORAMA.aguaEspuma : PALETA_DIORAMA.agua),
        repeticaoX,
        repeticaoY,
      )

    case 'plataforma':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        128,
        true,
        (ctx, w, h) => {
          ctx.fillStyle = '#dad2c2'
          ctx.fillRect(0, 0, w, h)
          ctx.strokeStyle = '#c5bcab'
          ctx.lineWidth = 2
          for (let p = 0; p < w; p += 32) {
            ctx.strokeRect(p + 1, 1, 30, 62)
            ctx.strokeRect(p + 1, 65, 30, 62)
          }
        },
        (x, y) => hexParaRgba(x % 4 === 0 || y % 8 === 0 ? PALETA_DIORAMA.calcadaBorda : PALETA_DIORAMA.plataforma),
        repeticaoX,
        repeticaoY,
      )

    case 'placa-madeira':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        64,
        false,
        (ctx, w, h) => {
          ctx.fillStyle = '#9a6335'
          ctx.fillRect(0, 0, w, h)
          ctx.fillStyle = '#f5e7c8'
          ctx.fillRect(7, 7, w - 14, h - 14)
          ctx.strokeStyle = '#734724'
          ctx.lineWidth = 3
          ctx.strokeRect(5, 5, w - 10, h - 10)
          // Linhas estilizadas de texto na placa
          ctx.fillStyle = '#4c321d'
          ctx.fillRect(16, 18, w - 32, 6)
          ctx.fillStyle = '#6f4e32'
          ctx.fillRect(22, 31, w - 44, 5)
          ctx.fillRect(28, 42, w - 56, 4)
        },
        (x, y, w, h) => {
          const borda = x === 0 || y === 0 || x === w - 1 || y === h - 1
          return hexParaRgba(borda ? PALETA_DIORAMA.placaMadeira : PALETA_DIORAMA.placaFundo)
        },
      )

    case 'painel-partidas':
      return criarTexturaComCanvasOuFallback(
        chave,
        128,
        64,
        false,
        (ctx, w, h) => {
          ctx.fillStyle = '#1b2838'
          ctx.fillRect(0, 0, w, h)
          ctx.fillStyle = '#2c425c'
          ctx.fillRect(4, 4, w - 8, 12)
          ctx.fillStyle = '#f8f2e2'
          ctx.fillRect(10, 8, 52, 4)
          ctx.fillStyle = '#ffcc4d'
          ctx.fillRect(10, 24, 24, 5)
          ctx.fillRect(40, 24, 54, 5)
          ctx.fillStyle = '#7ce29e'
          ctx.fillRect(100, 24, 18, 5)
          ctx.fillStyle = '#ffcc4d'
          ctx.fillRect(10, 38, 24, 5)
          ctx.fillRect(40, 38, 48, 5)
          ctx.fillStyle = '#8bcaff'
          ctx.fillRect(100, 38, 18, 5)
          ctx.fillStyle = '#ffb443'
          ctx.fillRect(10, 50, 74, 4)
        },
        (_x, y) => hexParaRgba(y % 4 === 2 ? PALETA_DIORAMA.painelTexto : PALETA_DIORAMA.painelFundo),
      )

    case 'lousa-pub':
      return criarTexturaComCanvasOuFallback(
        chave,
        96,
        96,
        false,
        (ctx, w, h) => {
          ctx.fillStyle = '#8b572e'
          ctx.fillRect(0, 0, w, h)
          ctx.fillStyle = '#25352f'
          ctx.fillRect(8, 8, w - 16, h - 16)
          ctx.fillStyle = '#f6eed9'
          ctx.fillRect(18, 22, w - 36, 5)
          ctx.fillStyle = '#f7d167'
          ctx.fillRect(16, 38, w - 32, 4)
          ctx.fillStyle = '#f6eed9'
          ctx.fillRect(20, 52, w - 40, 4)
          ctx.fillRect(24, 66, w - 48, 4)
        },
        (x, y, w, h) => {
          const borda = x < 2 || y < 2 || x >= w - 2 || y >= h - 2
          return hexParaRgba(borda ? PALETA_DIORAMA.placaMadeira : PALETA_DIORAMA.lousaFundo)
        },
      )

    case 'sombra-contato':
      return criarTexturaComCanvasOuFallback(
        chave,
        64,
        64,
        false,
        (ctx, w, h) => {
          ctx.clearRect(0, 0, w, h)
          const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2)
          grad.addColorStop(0, 'rgba(20, 34, 42, 0.42)')
          grad.addColorStop(0.62, 'rgba(20, 34, 42, 0.22)')
          grad.addColorStop(1, 'rgba(20, 34, 42, 0.0)')
          ctx.fillStyle = grad
          ctx.fillRect(0, 0, w, h)
        },
        (x, y, w, h) => {
          const dx = (x + 0.5) / w - 0.5
          const dy = (y + 0.5) / h - 0.5
          const dist = Math.hypot(dx, dy)
          const alpha = dist >= 0.48 ? 0 : Math.round((1 - dist / 0.48) * 110)
          return [20, 34, 42, alpha]
        },
      )
  }
}

/**
 * Cria textura de rosto chibi expressivo (olhos brilhantes com brilho especular,
 * sobrancelhas, bochechas rosadas suaves e sorriso).
 */
export function obterTexturaRostoChibi(opcoes: OpcoesRostoChibi): THREE.Texture {
  const chave = `rosto:${opcoes.id}`
  const bochecha = opcoes.bochechaHex ?? '#f39a9a'

  return criarTexturaComCanvasOuFallback(
    chave,
    128,
    128,
    false,
    (ctx, w, h) => {
      ctx.fillStyle = opcoes.peleHex
      ctx.fillRect(0, 0, w, h)

      // Bochechas rosadas suaves
      ctx.fillStyle = bochecha
      ctx.globalAlpha = 0.42
      ctx.beginPath()
      ctx.ellipse(34, 78, 12, 7, 0, 0, Math.PI * 2)
      ctx.ellipse(94, 78, 12, 7, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1

      // Olhos grandes estilo chibi expressivo
      for (const ex of [42, 86]) {
        // Íris / globo
        ctx.fillStyle = '#1b2230'
        ctx.beginPath()
        ctx.ellipse(ex, 62, 10, 14, 0, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = opcoes.olhosHex
        ctx.beginPath()
        ctx.ellipse(ex, 65, 7.5, 9.5, 0, 0, Math.PI * 2)
        ctx.fill()

        // Pupila escura
        ctx.fillStyle = '#141822'
        ctx.beginPath()
        ctx.ellipse(ex, 63, 4.5, 6, 0, 0, Math.PI * 2)
        ctx.fill()

        // Brilhos grandes e luminosos
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(ex - 3.5, 56, 3.6, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(ex + 3, 68, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }

      // Sobrancelhas expressivas
      ctx.strokeStyle = opcoes.sobrancelhaHex
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(31, 41)
      ctx.quadraticCurveTo(42, 36, 52, 41)
      ctx.moveTo(76, 41)
      ctx.quadraticCurveTo(86, 36, 97, 41)
      ctx.stroke()

      // Bigode opcional (ex.: Ciarán)
      if (opcoes.bigodeHex) {
        ctx.fillStyle = opcoes.bigodeHex
        ctx.beginPath()
        ctx.ellipse(57, 86, 8, 4, -0.15, 0, Math.PI * 2)
        ctx.ellipse(71, 86, 8, 4, 0.15, 0, Math.PI * 2)
        ctx.fill()
      }

      // Sorriso acolhedor
      ctx.strokeStyle = '#7e3c32'
      ctx.lineWidth = 3.5
      ctx.lineCap = 'round'
      ctx.beginPath()
      if (opcoes.sorriso === 'alegre') {
        ctx.arc(w / 2, 85, 9, 0.12 * Math.PI, 0.88 * Math.PI)
      } else {
        ctx.arc(w / 2, 84, 7.5, 0.18 * Math.PI, 0.82 * Math.PI)
      }
      ctx.stroke()
    },
    (x, y, w, h) => {
      // Olhos simplificados no fallback DataTexture
      const olhoEsq = Math.abs(x - Math.floor(w * 0.33)) <= 1 && Math.abs(y - Math.floor(h * 0.48)) <= 1
      const olhoDir = Math.abs(x - Math.floor(w * 0.67)) <= 1 && Math.abs(y - Math.floor(h * 0.48)) <= 1
      if (olhoEsq || olhoDir) return cssHexParaRgba(opcoes.olhosHex)
      return cssHexParaRgba(opcoes.peleHex)
    },
  )
}

/** Cria textura de bolha de interação 3D com ícone nítido ('…', '!' ou '?'). */
export function obterTexturaBolhaInteracao(simbolo: '…' | '!' | '?'): THREE.Texture {
  const chave = `bolha:${simbolo}`
  const fundo = simbolo === '!' ? '#fff0b8' : '#fffaf0'
  const corIcone = simbolo === '!' ? '#1b7a4a' : '#233042'

  return criarTexturaComCanvasOuFallback(
    chave,
    64,
    64,
    false,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      const desenharCaixa = (x: number, y: number, bw: number, bh: number, r: number) => {
        if (typeof ctx.roundRect === 'function') {
          ctx.beginPath()
          ctx.roundRect(x, y, bw, bh, r)
          ctx.fill()
        } else {
          ctx.fillRect(x, y, bw, bh)
        }
      }
      ctx.fillStyle = '#233042'
      desenharCaixa(4, 8, w - 8, h - 18, 14)

      ctx.fillStyle = fundo
      desenharCaixa(8, 12, w - 16, h - 26, 10)

      ctx.fillStyle = corIcone
      if (simbolo === '…') {
        for (const cx of [20, 32, 44]) {
          ctx.beginPath()
          ctx.arc(cx, 31, 4.2, 0, Math.PI * 2)
          ctx.fill()
        }
      } else if (simbolo === '!') {
        ctx.fillRect(28, 18, 8, 17)
        ctx.beginPath()
        ctx.arc(32, 41, 4.2, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.font = 'bold 28px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('?', 32, 32)
      }
    },
    (x, y, w, h) => {
      const borda = x < 2 || y < 2 || x >= w - 2 || y >= h - 2
      if (borda) return hexParaRgba(PALETA_DIORAMA.bolhaContorno)
      return cssHexParaRgba(fundo)
    },
  )
}

/** Fábrica de MeshToonMaterial com soft shading compartilhado e cache por chave. */
export function obterMaterialToon(chave: string, opcoes: OpcoesMaterialToon = {}): THREE.MeshToonMaterial {
  const chaveCompleta = `toon:${chave}`
  const existente = cacheMateriais.get(chaveCompleta)
  if (existente && existente instanceof THREE.MeshToonMaterial) {
    return existente
  }

  const mat = new THREE.MeshToonMaterial({
    color: opcoes.color ?? 0xffffff,
    map: opcoes.map ?? null,
    gradientMap: obterMapaGradienteToon(),
    emissive: opcoes.emissive ?? 0x000000,
    emissiveIntensity: opcoes.emissiveIntensity ?? 0,
    transparent: opcoes.transparent ?? false,
    opacity: opcoes.opacity ?? 1,
    side: opcoes.side ?? THREE.FrontSide,
    vertexColors: opcoes.vertexColors ?? false,
  })

  cacheMateriais.set(chaveCompleta, mat)
  return mat
}

/** Fábrica de MeshStandardMaterial suave (para água, latão, vidros e brilhos) com cache por chave. */
export function obterMaterialStandard(
  chave: string,
  opcoes: OpcoesMaterialStandard = {},
): THREE.MeshStandardMaterial {
  const chaveCompleta = `std:${chave}`
  const existente = cacheMateriais.get(chaveCompleta)
  if (existente && existente instanceof THREE.MeshStandardMaterial) {
    return existente
  }

  const mat = new THREE.MeshStandardMaterial({
    color: opcoes.color ?? 0xffffff,
    map: opcoes.map ?? null,
    emissive: opcoes.emissive ?? 0x000000,
    emissiveIntensity: opcoes.emissiveIntensity ?? 0,
    roughness: opcoes.roughness ?? 0.45,
    metalness: opcoes.metalness ?? 0.08,
    transparent: opcoes.transparent ?? false,
    opacity: opcoes.opacity ?? 1,
    side: opcoes.side ?? THREE.FrontSide,
  })

  cacheMateriais.set(chaveCompleta, mat)
  return mat
}

/** Fábrica de MeshBasicMaterial (para sombras de contato, anel de toque e bolhas 3D) com cache. */
export function obterMaterialBasico(
  chave: string,
  opcoes: OpcoesMaterialBasico = {},
): THREE.MeshBasicMaterial {
  const chaveCompleta = `basic:${chave}`
  const existente = cacheMateriais.get(chaveCompleta)
  if (existente && existente instanceof THREE.MeshBasicMaterial) {
    return existente
  }

  const mat = new THREE.MeshBasicMaterial({
    color: opcoes.color ?? 0xffffff,
    map: opcoes.map ?? null,
    transparent: opcoes.transparent ?? false,
    opacity: opcoes.opacity ?? 1,
    side: opcoes.side ?? THREE.FrontSide,
    depthWrite: opcoes.depthWrite ?? true,
  })

  cacheMateriais.set(chaveCompleta, mat)
  return mat
}

/** Libera recursos que não pertencem à cena ativa; o gradiente toon é compartilhado. */
export function descartarMateriaisForaDaCena(cena: THREE.Object3D): void {
  const usados = new Set<THREE.Material>()
  const texturasUsadas = new Set<THREE.Texture>()
  cena.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
      usados.add(mat)
      for (const valor of Object.values(mat)) {
        if (valor instanceof THREE.Texture) texturasUsadas.add(valor)
      }
    }
  })
  for (const [chave, mat] of cacheMateriais) {
    if (usados.has(mat)) continue
    mat.dispose()
    cacheMateriais.delete(chave)
  }
  for (const [chave, tex] of cacheTexturas) {
    if (texturasUsadas.has(tex)) continue
    tex.dispose()
    cacheTexturas.delete(chave)
  }
}

/** Descarta todos os materiais e texturas compartilhados em cache para liberar memória GPU. */
export function descartarCacheMateriais(): void {
  for (const mat of cacheMateriais.values()) {
    mat.dispose()
  }
  cacheMateriais.clear()

  for (const tex of cacheTexturas.values()) {
    tex.dispose()
  }
  cacheTexturas.clear()

  if (texturaGradienteToon) {
    texturaGradienteToon.dispose()
    texturaGradienteToon = null
  }
}

/** Retorna a contagem atual de recursos mantidos no cache compartilhado (diagnóstico e testes). */
export function contarCacheMateriais(): { readonly materiais: number; readonly texturas: number } {
  return {
    materiais: cacheMateriais.size,
    texturas: cacheTexturas.size + (texturaGradienteToon ? 1 : 0),
  }
}
