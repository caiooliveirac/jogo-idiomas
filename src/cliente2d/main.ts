// Ponto de entrada isolado do cliente 2D (/jogo/2d/).
// Sem dependência de three.js ou src/render/: usa apenas Canvas 2D nativo.

export interface Boot2dHandle {
  readonly canvas: HTMLCanvasElement
  readonly redimensionar: () => void
  readonly destruir: () => void
}

const TILE_PX = 32
const COR_FUNDO_A = '#1e2a38'
const COR_FUNDO_B = '#233244'
const COR_BORDA_TILE = 'rgba(247, 241, 227, 0.06)'
const COR_RIO = '#2b4f6c'
const COR_RIO_BRILHO = '#3c6e91'

/** Desenha um pano de fundo limpo em grade de tiles 2D no canvas de boot. */
export function desenharTelaBoot2d(
  ctx: CanvasRenderingContext2D,
  largura: number,
  altura: number,
): void {
  if (largura <= 0 || altura <= 0) return
  ctx.imageSmoothingEnabled = false

  const cols = Math.ceil(largura / TILE_PX)
  const rows = Math.ceil(altura / TILE_PX)
  const faixaRioInicio = Math.floor(rows * 0.65)
  const faixaRioFim = faixaRioInicio + 2

  for (let y = 0; y < rows; y++) {
    const ehRio = y >= faixaRioInicio && y < faixaRioFim
    for (let x = 0; x < cols; x++) {
      if (ehRio) {
        ctx.fillStyle = (x + y) % 2 === 0 ? COR_RIO : COR_RIO_BRILHO
      } else {
        ctx.fillStyle = (x + y) % 2 === 0 ? COR_FUNDO_A : COR_FUNDO_B
      }
      ctx.fillRect(x * TILE_PX, y * TILE_PX, TILE_PX, TILE_PX)
      ctx.strokeStyle = COR_BORDA_TILE
      ctx.lineWidth = 1
      ctx.strokeRect(x * TILE_PX + 0.5, y * TILE_PX + 0.5, TILE_PX - 1, TILE_PX - 1)
    }
  }
}

/** Monta a tela de boot 2D em #canvas-2d e sincroniza dimensões com a viewport mobile/desktop. */
export function montarBoot2d(doc: Document = document): Boot2dHandle {
  const app = doc.getElementById('app-2d')
  let canvas = doc.getElementById('canvas-2d') as HTMLCanvasElement | null
  if (!canvas) {
    canvas = doc.createElement('canvas')
    canvas.id = 'canvas-2d'
    canvas.setAttribute('aria-label', 'Cena 2D de Dublin')
    ;(app ?? doc.body).prepend(canvas)
  }

  const canvasEl = canvas
  const win = doc.defaultView

  const redimensionar = () => {
    const dpr = Math.min(win?.devicePixelRatio ?? 1, 2)
    const larguraCss = Math.max(1, Math.floor(canvasEl.clientWidth || win?.innerWidth || 320))
    const alturaCss = Math.max(1, Math.floor(canvasEl.clientHeight || win?.innerHeight || 240))
    canvasEl.width = Math.floor(larguraCss * dpr)
    canvasEl.height = Math.floor(alturaCss * dpr)

    const ctx = canvasEl.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    desenharTelaBoot2d(ctx, larguraCss, alturaCss)
  }

  redimensionar()
  win?.addEventListener('resize', redimensionar)

  if (app) app.dataset.estado = 'pronto'
  const status = doc.getElementById('boot-2d-status')
  if (status) status.textContent = 'Motor 2D pronto (Canvas 2D · sem Three.js).'

  return {
    canvas: canvasEl,
    redimensionar,
    destruir: () => {
      win?.removeEventListener('resize', redimensionar)
    },
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => montarBoot2d(document), { once: true })
  } else {
    montarBoot2d(document)
  }
}
