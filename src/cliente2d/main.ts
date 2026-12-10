// Ponto de entrada isolado do cliente 2D (/jogo/2d/).
// Integra render2d (Canvas 2D pixel-perfect), controles (teclado + toque/BFS + D-pad),
// ui2d (HUD + diálogo GBA + Caderno), mapa/sprites e sessão de conversa real de Dublin.
// Zero dependência de three.js ou src/render/.

import {
  criarControles2D,
  planejarToqueNoMapa,
  type Controlador2D,
  type PlanoToque2D,
} from './controles.ts'
import {
  criarSessao2d,
  MAPA_2D,
  SPRITES_2D,
  type AlvoInterativo,
  type Direcao,
  type MapaId,
  type ModuloMapa2D,
  type ModuloSprites2D,
  type OpcoesSessao2D,
  type ResultadoMovimento,
  type Sessao2D,
} from './ponte2d.ts'
import {
  criarRender2D,
  DURACAO_FADE_PORTAL_MS,
  DURACAO_PASSO_MS,
  type DestinoToque2D,
  type EstadoJogador2D,
  type MotorRender2D,
} from './render2d.ts'
import { criarUI2D, type ControladorUI2D } from './ui2d.ts'

export interface Boot2dHandle {
  readonly canvas: HTMLCanvasElement
  readonly redimensionar: () => void
  readonly destruir: () => void
}

export interface OpcoesCliente2D {
  readonly doc?: Document
  readonly win?: Window | null
  readonly mapaMod?: ModuloMapa2D
  readonly spritesMod?: ModuloSprites2D
  readonly sessao?: Sessao2D
  readonly sessaoOpcoes?: OpcoesSessao2D
  readonly iniciarLoop?: boolean
}

export interface Cliente2DHandle extends Boot2dHandle {
  readonly render: MotorRender2D
  readonly controles: Controlador2D
  readonly ui: ControladorUI2D
  readonly sessao: Sessao2D
  readonly obterJogador: () => EstadoJogador2D
  readonly obterOpacidadeFade: () => number
  readonly tentarPasso: (direcao: Direcao) => ResultadoMovimento
  readonly tocarNoTile: (x: number, y: number) => PlanoToque2D | null
  readonly interagir: () => Promise<AlvoInterativo | null>
  readonly avancarTempo: (dtMs: number, agoraMs?: number) => void
  readonly reiniciarCena: () => void
}

const TILE_BOOT_PX = 32
const COR_FUNDO_A = '#1e2a38'
const COR_FUNDO_B = '#233244'
const COR_BORDA_TILE = 'rgba(247, 241, 227, 0.06)'
const COR_RIO = '#2b4f6c'
const COR_RIO_BRILHO = '#3c6e91'

/** Desenha um pano de fundo limpo em grade de tiles 2D no canvas de boot (preservado para compatibilidade). */
export function desenharTelaBoot2d(
  ctx: CanvasRenderingContext2D,
  largura: number,
  altura: number,
): void {
  if (largura <= 0 || altura <= 0) return
  ctx.imageSmoothingEnabled = false

  const cols = Math.ceil(largura / TILE_BOOT_PX)
  const rows = Math.ceil(altura / TILE_BOOT_PX)
  const faixaRioInicio = Math.floor(rows * 0.65)
  const faixaRioFim = faixaRioInicio + 2

  for (let y = 0; y < rows; y++) {
    const ehRio = y >= faixaRioInicio && y < faixaRioFim
    for (let x = 0; x < cols; x++) {
      ctx.fillStyle = ehRio
        ? (x + y) % 2 === 0 ? COR_RIO : COR_RIO_BRILHO
        : (x + y) % 2 === 0 ? COR_FUNDO_A : COR_FUNDO_B
      ctx.fillRect(x * TILE_BOOT_PX, y * TILE_BOOT_PX, TILE_BOOT_PX, TILE_BOOT_PX)
      ctx.strokeStyle = COR_BORDA_TILE
      ctx.lineWidth = 1
      ctx.strokeRect(x * TILE_BOOT_PX + 0.5, y * TILE_BOOT_PX + 0.5, TILE_BOOT_PX - 1, TILE_BOOT_PX - 1)
    }
  }
}

function criarJogadorInicial(mapaMod: ModuloMapa2D): EstadoJogador2D {
  const sp = mapaMod.SPAWN_INICIAL
  return {
    mapa: sp.mapa,
    x: sp.x,
    y: sp.y,
    direcao: sp.direcao,
    deX: sp.x,
    deY: sp.y,
    progressoPasso: 1,
    andando: false,
    framePasso: 0,
  }
}

/**
 * Monta o cliente 2D jogável completo em `#app-2d` e `#canvas-2d`, conectando
 * mapa, sprites, render2d, controles (teclado/toque/D-pad), ui2d (HUD/GBA/Caderno) e sessão Dublin.
 */
export function montarCliente2D(opcoes: OpcoesCliente2D = {}): Cliente2DHandle {
  const doc = opcoes.doc ?? document
  const win = opcoes.win !== undefined ? opcoes.win : (doc.defaultView ?? (typeof window !== 'undefined' ? window : null))
  const mapaBase = opcoes.mapaMod ?? MAPA_2D
  const spritesMod = opcoes.spritesMod ?? SPRITES_2D
  const sessao = opcoes.sessao ?? criarSessao2d(opcoes.sessaoOpcoes)
  // Depois da entrega, a mala sai fisicamente da plataforma: render, BFS e colisão
  // consultam a mesma projeção, sem mutar os dados compartilhados do mapa.
  let malaResolvida = sessao.obterEstado().estadoMala === 'resolvida'
  const connollySemMala = { ...mapaBase.obterMapa('interior-connolly'), objetos: [] }
  const obterMapa: ModuloMapa2D['obterMapa'] = id =>
    id === 'interior-connolly' && malaResolvida
      ? connollySemMala : mapaBase.obterMapa(id)
  const mapaMod: ModuloMapa2D = {
    ...mapaBase,
    obterMapa,
    tentarMover: (m, x, y, dir) => mapaBase.tentarMover(typeof m === 'string' ? obterMapa(m) : m, x, y, dir),
    alvoInterativoAFrente: (m, x, y, dir) => mapaBase.alvoInterativoAFrente(typeof m === 'string' ? obterMapa(m) : m, x, y, dir),
  }

  let app = doc.getElementById('app-2d')
  if (!app) {
    app = doc.createElement('main')
    app.id = 'app-2d'
    doc.body.appendChild(app)
  }

  let canvas = doc.getElementById('canvas-2d') as HTMLCanvasElement | null
  if (!canvas) {
    canvas = doc.createElement('canvas')
    canvas.id = 'canvas-2d'
    canvas.setAttribute('aria-label', 'Cena 2D de Dublin · A mala perdida')
    app.prepend(canvas)
  }

  let controlesEl = doc.getElementById('controles-2d')
  if (!controlesEl) {
    controlesEl = doc.createElement('div')
    controlesEl.id = 'controles-2d'
    controlesEl.className = 'controles-2d'
    app.appendChild(controlesEl)
  }

  const canvasEl = canvas
  let jogador = criarJogadorInicial(mapaMod)
  let planoToque: PlanoToque2D | null = null
  let filaToque: Direcao[] = []
  let destinoToque: DestinoToque2D | null = null
  let opacidadeFade = 0
  let tempoMs = 0

  const limparCaminhoToque = () => {
    planoToque = null
    filaToque = []
    destinoToque = null
  }

  const sincronizarHud = () => {
    const estado = sessao.obterEstado()
    malaResolvida = estado.estadoMala === 'resolvida'
    const mapaAtual = mapaMod.obterMapa(jogador.mapa)
    ui.atualizarHud(mapaAtual.nome, sessao.obterObjetivo(), estado)
  }

  const ui = criarUI2D({
    raiz: app,
    spritesMod,
    doc,
    win,
    aoMudarNivel: nivel => {
      sessao.definirNivel(nivel)
      sincronizarHud()
    },
    aoEnviarFala: async (npcId, texto, deSugestao) => {
      const turno = await sessao.enviarFala(npcId, texto, { deSugestao })
      sincronizarHud()
      return turno
    },
    aoAbrirCaderno: () => sessao.gerarCaderno(),
    aoReiniciarCena: () => reiniciarCena(),
    aoMudarEstadoPainel: painel => {
      const livre = painel === 'nenhum'
      controles.definirVisivel(livre)
      if (!livre) limparCaminhoToque()
    },
  })

  const buscarAlvoInteracao = (): AlvoInterativo | null => {
    const direto = mapaMod.alvoInterativoAFrente(jogador.mapa, jogador.x, jogador.y, jogador.direcao)
    if (direto) return direto

    // Facilita no celular: se estiver ao lado de um NPC ou da mala mas virado para outro lado, vira automaticamente.
    const dirs: readonly Direcao[] = ['norte', 'sul', 'leste', 'oeste']
    for (const dir of dirs) {
      const candidato = mapaMod.alvoInterativoAFrente(jogador.mapa, jogador.x, jogador.y, dir)
      if (candidato && (candidato.tipo === 'npc' || candidato.tipo === 'objeto')) {
        jogador.direcao = dir
        return candidato
      }
    }
    return null
  }

  const interagir = async (): Promise<AlvoInterativo | null> => {
    if (ui.estaBloqueandoMundo()) return null
    const alvo = buscarAlvoInteracao()
    if (!alvo) return null

    limparCaminhoToque()

    if (alvo.tipo === 'npc') {
      ui.abrirConversaNpc(alvo.npc.id, alvo.npc.rotulo, alvo.npc.papel, null)
      try {
        const turno = await sessao.abrirConversa(alvo.npc.id)
        if (ui.painelAtivo() === 'dialogo' && ui.npcAtual() === alvo.npc.id) ui.exibirTurnoNpc(turno)
      } catch {
        ui.falhaAbertura()
      }
      sincronizarHud()
      return alvo
    }

    if (alvo.tipo === 'objeto') {
      const info = sessao.inspecionarMala()
      ui.abrirInspecaoMala(info)
      sincronizarHud()
      return alvo
    }

    ui.abrirInspecaoPlaca(alvo.placa)
    return alvo
  }

  const tentarPasso = (direcao: Direcao): ResultadoMovimento => {
    const res = mapaMod.tentarMover(jogador.mapa, jogador.x, jogador.y, direcao)
    if (!res.moveu) {
      jogador.direcao = direcao
      jogador.andando = false
      return res
    }

    if (res.portal) {
      jogador.mapa = res.mapa
      jogador.x = res.x
      jogador.y = res.y
      jogador.deX = res.x
      jogador.deY = res.y
      jogador.direcao = res.direcao
      jogador.progressoPasso = 1
      jogador.andando = false
      opacidadeFade = 1
      limparCaminhoToque()
      sincronizarHud()
      return res
    }

    jogador.deX = jogador.x
    jogador.deY = jogador.y
    jogador.x = res.x
    jogador.y = res.y
    jogador.direcao = direcao
    jogador.progressoPasso = 0
    jogador.andando = true
    jogador.framePasso = jogador.framePasso === 0 ? 1 : 0
    return res
  }

  const tocarNoTile = (tx: number, ty: number): PlanoToque2D | null => {
    if (ui.estaBloqueandoMundo()) return null
    const plano = planejarToqueNoMapa(jogador.mapa, jogador.x, jogador.y, tx, ty, mapaMod)
    if (!plano) return null

    if (plano.passos.length === 0) {
      limparCaminhoToque()
      if (plano.virarAoChegar) jogador.direcao = plano.virarAoChegar
      if (plano.interagirAoChegar) void interagir()
      return plano
    }

    planoToque = plano
    filaToque = [...plano.passos]
    destinoToque = { mapa: jogador.mapa, x: plano.destinoVisual.x, y: plano.destinoVisual.y }
    return plano
  }

  const avancarTempo = (dtMs: number, agoraMs?: number) => {
    tempoMs = agoraMs !== undefined ? agoraMs : tempoMs + dtMs

    if (opacidadeFade > 0) {
      opacidadeFade = Math.max(0, opacidadeFade - dtMs / DURACAO_FADE_PORTAL_MS)
    }

    if (ui.estaBloqueandoMundo()) {
      jogador.progressoPasso = 1
      jogador.deX = jogador.x
      jogador.deY = jogador.y
      jogador.andando = false
      return
    }

    if (jogador.progressoPasso < 1) {
      jogador.progressoPasso = Math.min(1, jogador.progressoPasso + dtMs / DURACAO_PASSO_MS)
      if (jogador.progressoPasso >= 1) {
        jogador.deX = jogador.x
        jogador.deY = jogador.y
        jogador.andando = false
        if (filaToque.length === 0 && planoToque) {
          const concluido = planoToque
          limparCaminhoToque()
          if (concluido.virarAoChegar) jogador.direcao = concluido.virarAoChegar
          if (concluido.interagirAoChegar) void interagir()
        }
      }
      return
    }

    // Jogador parado no tile: prioriza direção manual (teclado/D-pad) sobre toque-para-andar.
    const dirManual = controles.direcaoAtiva()
    if (dirManual) {
      limparCaminhoToque()
      tentarPasso(dirManual)
      return
    }

    if (filaToque.length > 0) {
      const prox = filaToque.shift()!
      const res = tentarPasso(prox)
      if (!res.moveu) {
        limparCaminhoToque()
      }
    }
  }

  const render = criarRender2D({
    canvas: canvasEl,
    mapaMod,
    spritesMod,
    doc,
    win,
    obterEstado: () => ({
      jogador,
      destinoToque,
      mostrarMala: !malaResolvida,
      opacidadeFade,
      tempoMs,
    }),
    aoAtualizar: (dt, ts) => avancarTempo(dt, ts),
  })

  const controles = criarControles2D({
    canvas: canvasEl,
    containerDpad: controlesEl,
    doc,
    win,
    telaParaTile: (cx, cy) => render.telaParaTile(cx, cy),
    estaBloqueado: () => ui.estaBloqueandoMundo(),
    aoToqueNoTile: (tx, ty) => {
      tocarNoTile(tx, ty)
    },
    aoInteragir: () => {
      void interagir()
    },
    aoFechar: () => {
      ui.fecharPainelAtivo()
    },
    aoAlternarCaderno: () => {
      if (ui.painelAtivo() === 'caderno') {
        ui.fecharPainelAtivo()
      } else {
        ui.abrirCaderno(sessao.gerarCaderno())
      }
    },
    aoMudarDirecaoManual: dir => {
      if (dir) limparCaminhoToque()
    },
  })

  const reiniciarCena = () => {
    sessao.reiniciarCena()
    jogador = criarJogadorInicial(mapaMod)
    limparCaminhoToque()
    opacidadeFade = 0.75
    sincronizarHud()
    render.desenharQuadro(tempoMs)
  }

  const cancelarAssinatura = sessao.assinar(() => sincronizarHud())

  sincronizarHud()
  if (opcoes.iniciarLoop !== false) {
    render.iniciar()
  } else {
    render.redimensionar()
    render.desenharQuadro(tempoMs)
  }

  // Oculta o cartão de boot e marca o app como pronto.
  app.dataset.estado = 'pronto'
  const bootCard = doc.getElementById('boot-2d')
  if (bootCard) bootCard.hidden = true
  const statusEl = doc.getElementById('boot-2d-status')
  if (statusEl) statusEl.textContent = 'Motor 2D pronto (Canvas 2D · Canvas puro).'

  return {
    canvas: canvasEl,
    render,
    controles,
    ui,
    sessao,
    redimensionar: () => render.redimensionar(),
    obterJogador: () => ({ ...jogador }),
    obterOpacidadeFade: () => opacidadeFade,
    tentarPasso,
    tocarNoTile,
    interagir,
    avancarTempo,
    reiniciarCena,
    destruir: () => {
      cancelarAssinatura()
      controles.destruir()
      render.destruir()
      ui.destruir()
    },
  }
}

/** Alias preservado da etapa r2t1 para compatibilidade com testes de boot. */
export function montarBoot2d(doc: Document = document): Boot2dHandle {
  return montarCliente2D({ doc })
}

if (typeof document !== 'undefined') {
  const iniciar = () => {
    montarCliente2D({ doc: document })
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true })
  } else {
    iniciar()
  }
}

export type { MapaId }
