// Motor de renderização 2D em Canvas puro para o cliente /jogo/2d/.
// Pixel art nítida (imageSmoothingEnabled = false, escala inteira em pixels físicos),
// câmera centralizada no jogador com clamp nas bordas, interpolação tile-a-tile estilo GBA,
// animação de 2 frames (passos e água do Liffey), bolha discreta de interação, destaque de toque e fade em portais.

import {
  DELTA_DIRECAO,
  MAPA_2D,
  SPRITES_2D,
  TILE_SIZE,
  type AlvoInterativo,
  type ContextoDesenho2D,
  type Direcao,
  type Mapa2D,
  type MapaId,
  type ModuloMapa2D,
  type ModuloSprites2D,
  type NpcId2D,
  type NpcNoMapa,
  type ObjetoNoMapa,
  type PlacaNoMapa,
} from './ponte2d.ts'

export const DURACAO_PASSO_MS = 145
export const DURACAO_FADE_PORTAL_MS = 220
export const INTERVALO_AGUA_MS = 520

export interface EstadoJogador2D {
  mapa: MapaId
  x: number
  y: number
  direcao: Direcao
  /** Origem do passo atual para interpolação GBA. */
  deX: number
  deY: number
  /** Progresso da interpolação do passo atual (0..1; 1 = parado no tile). */
  progressoPasso: number
  andando: boolean
  framePasso: 0 | 1
}

export interface DestinoToque2D {
  readonly mapa: MapaId
  readonly x: number
  readonly y: number
}

export interface MetricasCamera2D {
  readonly larguraBuf: number
  readonly alturaBuf: number
  readonly escala: number
  readonly tilePx: number
  /** Offset em pixels físicos do canto superior esquerdo do mapa (pode ser negativo quando centralizado). */
  readonly camX: number
  readonly camY: number
}

export interface EstadoRender2D {
  readonly jogador: EstadoJogador2D
  readonly destinoToque: DestinoToque2D | null
  readonly mostrarMala: boolean
  readonly opacidadeFade: number
  readonly tempoMs: number
}

export interface OpcoesRender2D {
  readonly canvas: HTMLCanvasElement
  readonly mapaMod?: ModuloMapa2D
  readonly spritesMod?: ModuloSprites2D
  readonly obterEstado: () => EstadoRender2D
  readonly aoAtualizar?: (dtMs: number, agoraMs: number) => void
  readonly doc?: Document
  readonly win?: Window | null
}

export interface MotorRender2D {
  readonly iniciar: () => void
  readonly pausar: () => void
  readonly retomar: () => void
  readonly destruir: () => void
  readonly redimensionar: () => void
  readonly desenharQuadro: (agoraMs?: number) => MetricasCamera2D | null
  readonly estaRodando: () => boolean
  readonly estaPausado: () => boolean
  readonly obterMetricasCamera: () => MetricasCamera2D
  readonly telaParaTile: (clientX: number, clientY: number) => { x: number; y: number } | null
}

/** Calcula a escala inteira em pixels físicos para manter cada pixel 16×16 perfeitamente quadrado. */
export function calcularEscalaInteira(larguraBuf: number, alturaBuf: number): number {
  const w = Math.max(1, Math.floor(larguraBuf))
  const h = Math.max(1, Math.floor(alturaBuf))
  // Alvo estilo GBA: ~10 tiles de largura ou ~8 de altura visíveis.
  const bruta = Math.floor(Math.min(w / (10 * TILE_SIZE), h / (8 * TILE_SIZE)))
  const minimo = w >= 320 && h >= 240 ? 2 : 1
  return Math.max(minimo, Math.min(8, bruta))
}

/** Calcula a posição visual interpolada do jogador (em coordenadas de tile). */
export function posicaoVisualJogador(jogador: EstadoJogador2D): { vx: number; vy: number } {
  const t = Math.max(0, Math.min(1, jogador.progressoPasso))
  return {
    vx: jogador.deX + (jogador.x - jogador.deX) * t,
    vy: jogador.deY + (jogador.y - jogador.deY) * t,
  }
}

/** Calcula câmera centrada no jogador e limitada às bordas do mapa (ou centralizada se o mapa couber inteiro). */
export function calcularCamera2D(
  mapa: Mapa2D,
  jogador: EstadoJogador2D,
  larguraBuf: number,
  alturaBuf: number,
): MetricasCamera2D {
  const escala = calcularEscalaInteira(larguraBuf, alturaBuf)
  const tilePx = TILE_SIZE * escala
  const mundoW = mapa.largura * tilePx
  const mundoH = mapa.altura * tilePx
  const { vx, vy } = posicaoVisualJogador(jogador)

  const centroJogadorX = (vx + 0.5) * tilePx
  const centroJogadorY = (vy + 0.5) * tilePx

  let camX: number
  if (mundoW <= larguraBuf) {
    camX = -Math.floor((larguraBuf - mundoW) / 2)
  } else {
    camX = Math.round(centroJogadorX - larguraBuf / 2)
    camX = Math.max(0, Math.min(mundoW - larguraBuf, camX))
  }

  let camY: number
  if (mundoH <= alturaBuf) {
    camY = -Math.floor((alturaBuf - mundoH) / 2)
  } else {
    camY = Math.round(centroJogadorY - alturaBuf / 2)
    camY = Math.max(0, Math.min(mundoH - alturaBuf, camY))
  }

  return { larguraBuf, alturaBuf, escala, tilePx, camX, camY }
}

/** Converte um ponto na viewport CSS do canvas para coordenada de tile no mapa atual. */
export function projetarTelaParaTile(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  camera: MetricasCamera2D,
  mapa: Mapa2D,
): { x: number; y: number } | null {
  if (rect.width <= 0 || rect.height <= 0 || camera.tilePx <= 0) return null
  const px = ((clientX - rect.left) / rect.width) * camera.larguraBuf
  const py = ((clientY - rect.top) / rect.height) * camera.alturaBuf
  const tx = Math.floor((px + camera.camX) / camera.tilePx)
  const ty = Math.floor((py + camera.camY) / camera.tilePx)
  if (tx < 0 || ty < 0 || tx >= mapa.largura || ty >= mapa.altura) return null
  return { x: tx, y: ty }
}

export interface AlvoBolha2D {
  readonly x: number
  readonly y: number
  readonly tipo: 'npc' | 'objeto' | 'placa'
  readonly simbolo: '!' | '?' | '…'
}

/**
 * Encontra o alvo interativo mais próximo para exibir a bolha discreta acima dele:
 * prioriza o alvo diretamente à frente do jogador e, se não houver, verifica NPCs/mala adjacentes.
 */
export function encontrarAlvoBolha(
  mapa: Mapa2D,
  jogador: EstadoJogador2D,
  mapaMod: ModuloMapa2D = MAPA_2D,
): AlvoBolha2D | null {
  const frente: AlvoInterativo | null = mapaMod.alvoInterativoAFrente(mapa, jogador.x, jogador.y, jogador.direcao)
  if (frente) {
    if (frente.tipo === 'npc') return { x: frente.npc.x, y: frente.npc.y, tipo: 'npc', simbolo: '…' }
    if (frente.tipo === 'objeto') return { x: frente.objeto.x, y: frente.objeto.y, tipo: 'objeto', simbolo: '!' }
    return { x: frente.placa.x, y: frente.placa.y, tipo: 'placa', simbolo: '?' }
  }

  // Adjacente em qualquer direção (ou atrás de balcão) para orientar o jogador visualmente.
  const dirs: readonly Direcao[] = ['norte', 'sul', 'leste', 'oeste']
  for (const dir of dirs) {
    const { dx, dy } = DELTA_DIRECAO[dir]
    const nx = jogador.x + dx
    const ny = jogador.y + dy
    const npc: NpcNoMapa | null = mapaMod.obterNpcNoTile(mapa, nx, ny)
    if (npc) return { x: npc.x, y: npc.y, tipo: 'npc', simbolo: '…' }
    const obj: ObjetoNoMapa | null = mapaMod.obterObjetoNoTile(mapa, nx, ny)
    if (obj) return { x: obj.x, y: obj.y, tipo: 'objeto', simbolo: '!' }
    if (mapaMod.obterTile(mapa, nx, ny) === 'balcao') {
      const npcAtras = mapaMod.obterNpcNoTile(mapa, nx + dx, ny + dy)
      if (npcAtras) return { x: npcAtras.x, y: npcAtras.y, tipo: 'npc', simbolo: '…' }
    }
  }
  return null
}

/** Desenha uma pequena bolha pixelada estilo RPG portátil acima de um tile (NPC, mala ou placa). */
function desenharBolhaInteracao(
  ctx: ContextoDesenho2D,
  telaX: number,
  telaY: number,
  escala: number,
  tempoMs: number,
  alvo: AlvoBolha2D,
): void {
  const flutuar = Math.round(Math.sin(tempoMs / 240) * escala)
  const bw = 10 * escala
  const bh = 8 * escala
  const bx = Math.round(telaX + 3 * escala)
  const by = Math.round(telaY - 9 * escala + flutuar)

  // Moldura escura + fundo creme estilo GBA
  ctx.fillStyle = '#1b2430'
  ctx.fillRect(bx, by, bw, bh)
  ctx.fillRect(bx + 4 * escala, by + bh, 2 * escala, 2 * escala)

  ctx.fillStyle = alvo.tipo === 'objeto' ? '#fff3c4' : '#f7f1e3'
  ctx.fillRect(bx + escala, by + escala, bw - 2 * escala, bh - 2 * escala)

  // Ícone interno (3 pontos para conversa, exclamação para mala, interrogação para placa)
  ctx.fillStyle = alvo.tipo === 'objeto' ? '#1f6f4a' : '#1b2430'
  if (alvo.simbolo === '…') {
    ctx.fillRect(bx + 2 * escala, by + 4 * escala, escala, escala)
    ctx.fillRect(bx + 4 * escala + Math.floor(escala / 2), by + 4 * escala, escala, escala)
    ctx.fillRect(bx + 7 * escala, by + 4 * escala, escala, escala)
  } else if (alvo.simbolo === '!') {
    ctx.fillRect(bx + 4 * escala, by + 2 * escala, 2 * escala, 3 * escala)
    ctx.fillRect(bx + 4 * escala, by + 6 * escala, 2 * escala, escala)
  } else {
    ctx.fillRect(bx + 3 * escala, by + 2 * escala, 4 * escala, escala)
    ctx.fillRect(bx + 6 * escala, by + 3 * escala, escala, escala)
    ctx.fillRect(bx + 4 * escala, by + 4 * escala, 2 * escala, escala)
    ctx.fillRect(bx + 4 * escala, by + 6 * escala, 2 * escala, escala)
  }
}

/** Desenha um destaque pulsante nítido no tile escolhido pelo jogador em "tocar para andar". */
function desenharDestaqueToque(
  ctx: ContextoDesenho2D,
  telaX: number,
  telaY: number,
  tilePx: number,
  escala: number,
  tempoMs: number,
): void {
  const pulso = (Math.floor(tempoMs / 220) % 2) === 0
  const margem = pulso ? escala : 2 * escala
  const espessura = Math.max(1, escala)
  const tam = tilePx - margem * 2
  if (tam <= espessura * 2) return

  ctx.fillStyle = 'rgba(247, 241, 227, 0.24)'
  ctx.fillRect(telaX + margem, telaY + margem, tam, tam)

  ctx.fillStyle = pulso ? '#f5d76e' : '#f7f1e3'
  // Cantos pixelados estilo cursor de tile GBA
  const canto = Math.min(4 * escala, Math.floor(tam / 3))
  ctx.fillRect(telaX + margem, telaY + margem, canto, espessura)
  ctx.fillRect(telaX + margem, telaY + margem, espessura, canto)
  ctx.fillRect(telaX + margem + tam - canto, telaY + margem, canto, espessura)
  ctx.fillRect(telaX + margem + tam - espessura, telaY + margem, espessura, canto)
  ctx.fillRect(telaX + margem, telaY + margem + tam - espessura, canto, espessura)
  ctx.fillRect(telaX + margem, telaY + margem + tam - canto, espessura, canto)
  ctx.fillRect(telaX + margem + tam - canto, telaY + margem + tam - espessura, canto, espessura)
  ctx.fillRect(telaX + margem + tam - espessura, telaY + margem + tam - canto, espessura, canto)
}

/** Renderiza um quadro completo da cena 2D em um contexto Canvas 2D (também testável sem navegador). */
export function desenharCena2D(
  ctx: ContextoDesenho2D & Partial<CanvasRenderingContext2D>,
  estado: EstadoRender2D,
  larguraBuf: number,
  alturaBuf: number,
  mapaMod: ModuloMapa2D = MAPA_2D,
  spritesMod: ModuloSprites2D = SPRITES_2D,
): MetricasCamera2D {
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false
  if (typeof ctx.setTransform === 'function') ctx.setTransform(1, 0, 0, 1, 0, 0)

  const mapa = mapaMod.obterMapa(estado.jogador.mapa)
  const camera = calcularCamera2D(mapa, estado.jogador, larguraBuf, alturaBuf)
  const { escala, tilePx, camX, camY } = camera

  // Fundo escuro ao redor de interiores menores que a tela
  ctx.fillStyle = mapa.externo ? '#1b2b38' : '#161b24'
  ctx.fillRect(0, 0, larguraBuf, alturaBuf)

  const frameAgua = Math.floor(estado.tempoMs / INTERVALO_AGUA_MS) % 2
  const inicioX = Math.max(0, Math.floor(camX / tilePx))
  const fimX = Math.min(mapa.largura - 1, Math.ceil((camX + larguraBuf) / tilePx))
  const inicioY = Math.max(0, Math.floor(camY / tilePx))
  const fimY = Math.min(mapa.altura - 1, Math.ceil((camY + alturaBuf) / tilePx))

  // 1) Camada de tiles
  for (let ty = inicioY; ty <= fimY; ty++) {
    const linha = mapa.grade[ty]
    const sy = ty * tilePx - camY
    for (let tx = inicioX; tx <= fimX; tx++) {
      const tileId = linha[tx]
      const sx = tx * tilePx - camX
      const sprite = spritesMod.obterSpriteTile(tileId, frameAgua)
      spritesMod.desenharSprite(ctx, sprite, sx, sy, escala)
    }
  }

  // 2) Destaque do tile de destino (tocar para andar)
  if (estado.destinoToque && estado.destinoToque.mapa === mapa.id) {
    const dx = estado.destinoToque.x * tilePx - camX
    const dy = estado.destinoToque.y * tilePx - camY
    desenharDestaqueToque(ctx, dx, dy, tilePx, escala, estado.tempoMs)
  }

  // 3) Objetos (ex.: mala verde na plataforma 2)
  if (estado.mostrarMala) {
    for (const obj of mapa.objetos) {
      const ox = obj.x * tilePx - camX
      const oy = obj.y * tilePx - camY
      const sprite = spritesMod.obterSpriteObjeto(obj.sprite)
      spritesMod.desenharSprite(ctx, sprite, ox, oy, escala)
    }
  }

  // 4) Entidades ordenadas por Y (NPCs + jogador) para profundidade natural vista de cima
  const { vx, vy } = posicaoVisualJogador(estado.jogador)
  interface EntidadeDesenho {
    readonly y: number
    readonly desenhar: () => void
  }
  const entidades: EntidadeDesenho[] = []

  for (const npc of mapa.npcs) {
    entidades.push({
      y: npc.y,
      desenhar: () => {
        const nx = npc.x * tilePx - camX
        const ny = npc.y * tilePx - camY
        // Sombra suave nos pés
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)'
        ctx.fillRect(nx + 3 * escala, ny + 13 * escala, 10 * escala, 2 * escala)
        spritesMod.desenharSprite(ctx, spritesMod.obterSpriteNpc(npc.id), nx, ny, escala)
      },
    })
  }

  entidades.push({
    y: vy,
    desenhar: () => {
      const px = Math.round(vx * tilePx - camX)
      const py = Math.round(vy * tilePx - camY)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)'
      ctx.fillRect(px + 3 * escala, py + 13 * escala, 10 * escala, 2 * escala)
      const frame = estado.jogador.andando ? estado.jogador.framePasso : 0
      const sp = spritesMod.obterSpriteJogador(estado.jogador.direcao, frame)
      spritesMod.desenharSprite(ctx, sp, px, py, escala)
    },
  })

  entidades.sort((a, b) => a.y - b.y)
  for (const ent of entidades) ent.desenhar()

  // 5) Bolha discreta de interação sobre NPC/mala/placa adjacente
  const alvoBolha = encontrarAlvoBolha(mapa, estado.jogador, mapaMod)
  if (alvoBolha && (alvoBolha.tipo !== 'objeto' || estado.mostrarMala)) {
    const bx = alvoBolha.x * tilePx - camX
    const by = alvoBolha.y * tilePx - camY
    desenharBolhaInteracao(ctx, bx, by, escala, estado.tempoMs, alvoBolha)
  }

  // 6) Fade rápido ao atravessar portas
  if (estado.opacidadeFade > 0.005) {
    const alpha = Math.max(0, Math.min(1, estado.opacidadeFade))
    ctx.fillStyle = `rgba(18, 24, 34, ${alpha.toFixed(3)})`
    ctx.fillRect(0, 0, larguraBuf, alturaBuf)
  }

  return camera
}

/** Renderiza o retrato 16×16 de um morador em um canvas pequeno da caixa de diálogo GBA. */
export function desenharRetratoNpc(
  canvas: HTMLCanvasElement,
  npcId: NpcId2D,
  spritesMod: ModuloSprites2D = SPRITES_2D,
  escala = 4,
): void {
  const tamanho = TILE_SIZE * escala
  if (canvas.width !== tamanho) canvas.width = tamanho
  if (canvas.height !== tamanho) canvas.height = tamanho
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.imageSmoothingEnabled = false
  ctx.clearRect(0, 0, tamanho, tamanho)
  const retrato = spritesMod.obterRetratoNpc(npcId)
  spritesMod.desenharSprite(ctx, retrato, 0, 0, escala)
}

/** Cria o loop Canvas 2D pausável com redimensionamento responsivo e projeção tela→tile. */
export function criarRender2D(opcoes: OpcoesRender2D): MotorRender2D {
  const { canvas, obterEstado, aoAtualizar } = opcoes
  const mapaMod = opcoes.mapaMod ?? MAPA_2D
  const spritesMod = opcoes.spritesMod ?? SPRITES_2D
  const doc = opcoes.doc ?? (typeof document !== 'undefined' ? document : undefined)
  const win = opcoes.win !== undefined ? opcoes.win : (doc?.defaultView ?? (typeof window !== 'undefined' ? window : null))

  let rodando = false
  let pausado = false
  let rafId: number | null = null
  let ultimoTs = 0
  let ultimaCamera: MetricasCamera2D = {
    larguraBuf: 320,
    alturaBuf: 240,
    escala: 2,
    tilePx: 32,
    camX: 0,
    camY: 0,
  }

  const redimensionar = () => {
    const dpr = Math.min(win?.devicePixelRatio ?? 1, 2)
    const larguraCss = Math.max(1, Math.floor(canvas.clientWidth || win?.innerWidth || 320))
    const alturaCss = Math.max(1, Math.floor(canvas.clientHeight || win?.innerHeight || 240))
    const larguraBuf = Math.max(1, Math.floor(larguraCss * dpr))
    const alturaBuf = Math.max(1, Math.floor(alturaCss * dpr))
    if (canvas.width !== larguraBuf) canvas.width = larguraBuf
    if (canvas.height !== alturaBuf) canvas.height = alturaBuf
  }

  const desenharQuadro = (agoraMs?: number): MetricasCamera2D | null => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const estado = obterEstado()
    const estadoComTempo: EstadoRender2D = agoraMs !== undefined ? { ...estado, tempoMs: agoraMs } : estado
    ultimaCamera = desenharCena2D(ctx, estadoComTempo, canvas.width || 320, canvas.height || 240, mapaMod, spritesMod)
    return ultimaCamera
  }

  const agendarProximo = () => {
    if (!rodando || pausado) return
    const raf = win?.requestAnimationFrame ?? globalThis.requestAnimationFrame
    if (typeof raf !== 'function') return
    rafId = raf(ts => {
      rafId = null
      if (!rodando || pausado) return
      const dt = ultimoTs > 0 ? Math.min(64, Math.max(0, ts - ultimoTs)) : 16
      ultimoTs = ts
      aoAtualizar?.(dt, ts)
      desenharQuadro(ts)
      agendarProximo()
    })
  }

  const cancelarRaf = () => {
    if (rafId === null) return
    const caf = win?.cancelAnimationFrame ?? globalThis.cancelAnimationFrame
    if (typeof caf === 'function') caf(rafId)
    rafId = null
  }

  const aoVisibilidade = () => {
    if (doc?.hidden) {
      pausar()
    } else if (rodando) {
      retomar()
    }
  }

  const aoResize = () => {
    redimensionar()
    desenharQuadro()
  }

  const iniciar = () => {
    if (rodando) return
    rodando = true
    pausado = Boolean(doc?.hidden)
    ultimoTs = 0
    redimensionar()
    desenharQuadro()
    win?.addEventListener('resize', aoResize)
    doc?.addEventListener('visibilitychange', aoVisibilidade)
    if (!pausado) agendarProximo()
  }

  const pausar = () => {
    pausado = true
    ultimoTs = 0
    cancelarRaf()
  }

  const retomar = () => {
    if (!rodando) return
    if (!pausado && rafId !== null) return
    pausado = false
    ultimoTs = 0
    desenharQuadro()
    agendarProximo()
  }

  const destruir = () => {
    rodando = false
    pausado = true
    cancelarRaf()
    win?.removeEventListener('resize', aoResize)
    doc?.removeEventListener('visibilitychange', aoVisibilidade)
  }

  const telaParaTile = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const rect = canvas.getBoundingClientRect?.() ?? {
      left: 0,
      top: 0,
      width: canvas.clientWidth || canvas.width || 320,
      height: canvas.clientHeight || canvas.height || 240,
    }
    const estado = obterEstado()
    const mapa = mapaMod.obterMapa(estado.jogador.mapa)
    return projetarTelaParaTile(clientX, clientY, rect, ultimaCamera, mapa)
  }

  return {
    iniciar,
    pausar,
    retomar,
    destruir,
    redimensionar,
    desenharQuadro,
    estaRodando: () => rodando,
    estaPausado: () => pausado,
    obterMetricasCamera: () => ultimaCamera,
    telaParaTile,
  }
}

export type { PlacaNoMapa }
