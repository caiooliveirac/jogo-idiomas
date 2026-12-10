// Ponto de entrada isolado do cliente 3D diorama chibi (/jogo/3d/).
// Integra render3d (Three.js diorama chibi), ui3d (HUD pílula + diálogo moderno + Caderno + fade),
// controles (teclado + toque/raycast/BFS + D-pad), mapa e sessão de conversa real de Dublin.
// Sem importar src/render/, src/cliente2d/render2d.ts nem assets pagos.

import {
  criarControles2D,
  planejarToqueNoMapa,
  type Controlador2D,
  type PlanoToque2D,
} from '../cliente2d/controles.ts'
import {
  criarSessao2d,
  MAPA_2D,
  type AlvoInterativo,
  type ArmazenamentoTexto,
  type Direcao,
  type MapaId,
  type ModuloMapa2D,
  type OpcoesSessao2D,
  type ResultadoMovimento,
  type Sessao2D,
} from '../cliente2d/ponte2d.ts'
import {
  criarRender3D,
  type DestinoToque3D,
  type EstadoJogador3D,
  type MotorRender3D,
  type Renderer3DMinimo,
} from './render3d.ts'
import { criarUI3D, type ControladorUI3D } from './ui3d.ts'

export const CHAVE_STORAGE_3D = 'jogo-idiomas-3d-dublin-v1' as const
export const DURACAO_PASSO_3D_MS = 145 as const
export const DURACAO_FADE_PORTAL_3D_MS = 220 as const

const CHAVE_STORAGE_2D_ORIGEM = 'jogo-idiomas-2d-dublin-v1'

interface EstadoJogadorMutavel3D {
  mapa: MapaId
  x: number
  y: number
  direcao: Direcao
  deX: number
  deY: number
  progressoPasso: number
  andando: boolean
  framePasso: 0 | 1
}

export interface OpcoesCliente3D {
  readonly doc?: Document
  readonly win?: Window | null
  readonly mapaMod?: ModuloMapa2D
  readonly sessao?: Sessao2D
  readonly sessaoOpcoes?: OpcoesSessao2D
  readonly criarRenderer?: (canvas: HTMLCanvasElement) => Renderer3DMinimo
  readonly iniciarLoop?: boolean
}

export interface Cliente3DHandle {
  readonly canvas: HTMLCanvasElement
  readonly render: MotorRender3D
  readonly controles: Controlador2D
  readonly ui: ControladorUI3D
  readonly sessao: Sessao2D
  readonly redimensionar: () => void
  readonly obterJogador: () => EstadoJogador3D
  readonly obterOpacidadeFade: () => number
  readonly obterDestinoToque: () => DestinoToque3D | null
  readonly tentarPasso: (direcao: Direcao) => ResultadoMovimento
  readonly tocarNoTile: (x: number, y: number) => PlanoToque2D | null
  readonly interagir: () => Promise<AlvoInterativo | null>
  readonly avancarTempo: (dtMs: number, agoraMs?: number) => void
  readonly reiniciarCena: () => void
  readonly destruir: () => void
}

/**
 * Adapta um `ArmazenamentoTexto` para isolar o save do cliente `/jogo/3d/`
 * sob a chave própria `jogo-idiomas-3d-dublin-v1`, evitando colisão com `/jogo/2d/`.
 */
export function adaptarStorage3D(
  base: ArmazenamentoTexto | null | undefined,
  chave3D: string = CHAVE_STORAGE_3D,
): ArmazenamentoTexto | undefined {
  if (!base) return undefined
  const traduzirChave = (key: string): string =>
    key === CHAVE_STORAGE_2D_ORIGEM ? chave3D : `${chave3D}:${key}`
  return {
    getItem: key => base.getItem(traduzirChave(key)),
    setItem: (key, value) => base.setItem(traduzirChave(key), value),
    removeItem: key => base.removeItem(traduzirChave(key)),
  }
}

function obterStoragePadraoNavegador(win: Window | null): ArmazenamentoTexto | null {
  try {
    const ls = win?.localStorage ?? (typeof globalThis !== 'undefined' ? (globalThis as { localStorage?: Storage }).localStorage : undefined)
    if (
      ls &&
      typeof ls.getItem === 'function' &&
      typeof ls.setItem === 'function' &&
      typeof ls.removeItem === 'function'
    ) {
      return ls
    }
  } catch {
    // Modo privado ou sandbox sem acesso a localStorage.
  }
  return null
}

function criarJogadorInicial(mapaMod: ModuloMapa2D): EstadoJogadorMutavel3D {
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
 * Monta o cliente 3D jogável completo em `#app-3d` e `#canvas-3d`, conectando
 * render3d (Three.js diorama chibi), ui3d (HUD/diálogo moderno/Caderno/fade),
 * controles (teclado/toque+raycast+BFS/D-pad) e sessão real de Dublin.
 */
export function montarCliente3D(opcoes: OpcoesCliente3D = {}): Cliente3DHandle {
  const doc = opcoes.doc ?? document
  const win = opcoes.win !== undefined ? opcoes.win : (doc.defaultView ?? (typeof window !== 'undefined' ? window : null))
  const mapaBase = opcoes.mapaMod ?? MAPA_2D

  const sessao = opcoes.sessao ?? (() => {
    const baseStorage = opcoes.sessaoOpcoes?.storage !== undefined
      ? opcoes.sessaoOpcoes.storage
      : obterStoragePadraoNavegador(win)
    const storageIsolado = adaptarStorage3D(baseStorage)
    return criarSessao2d({
      ...opcoes.sessaoOpcoes,
      ...(storageIsolado ? { storage: storageIsolado } : {}),
    })
  })()

  // Depois da resolução, a mala verde sai fisicamente da plataforma 2:
  // colisão, BFS e interação consultam a projeção sem objetos em Connolly (sem mutar MAPA_2D),
  // enquanto o render3d recebe o mapa base e alterna `mostrarMala` para suportar Reiniciar cena.
  let malaResolvida = sessao.obterEstado().estadoMala === 'resolvida'
  const connollySemMala = { ...mapaBase.obterMapa('interior-connolly'), objetos: [] }
  const obterMapaLogico: ModuloMapa2D['obterMapa'] = id =>
    id === 'interior-connolly' && malaResolvida
      ? connollySemMala
      : mapaBase.obterMapa(id)
  const mapaMod: ModuloMapa2D = {
    ...mapaBase,
    obterMapa: obterMapaLogico,
    tentarMover: (m, x, y, dir) => mapaBase.tentarMover(typeof m === 'string' ? obterMapaLogico(m) : m, x, y, dir),
    alvoInterativoAFrente: (m, x, y, dir) => mapaBase.alvoInterativoAFrente(typeof m === 'string' ? obterMapaLogico(m) : m, x, y, dir),
  }

  let app = doc.getElementById('app-3d')
  if (!app) {
    app = doc.createElement('main')
    app.id = 'app-3d'
    doc.body.appendChild(app)
  }

  let canvas = doc.getElementById('canvas-3d') as HTMLCanvasElement | null
  if (!canvas) {
    canvas = doc.createElement('canvas')
    canvas.id = 'canvas-3d'
    canvas.setAttribute('aria-label', 'Cena 3D de Dublin · A mala perdida')
    app.prepend(canvas)
  }

  let controlesEl = doc.getElementById('controles-3d')
  if (!controlesEl) {
    controlesEl = doc.createElement('div')
    controlesEl.id = 'controles-3d'
    controlesEl.className = 'controles-3d'
    app.appendChild(controlesEl)
  }

  const canvasEl = canvas
  let jogador = criarJogadorInicial(mapaMod)
  let planoToque: PlanoToque2D | null = null
  let filaToque: Direcao[] = []
  let destinoToque: DestinoToque3D | null = null
  let opacidadeFade = 0
  let tempoMs = 0

  const limparCaminhoToque = () => {
    planoToque = null
    filaToque = []
    destinoToque = null
  }

  const aplicarFade = (valor: number) => {
    opacidadeFade = Math.max(0, Math.min(1, valor))
    ui.definirOpacidadeFade(opacidadeFade)
  }

  const sincronizarHud = () => {
    const estado = sessao.obterEstado()
    malaResolvida = estado.estadoMala === 'resolvida'
    const mapaAtual = mapaMod.obterMapa(jogador.mapa)
    ui.atualizarHud(mapaAtual.nome, sessao.obterObjetivo(), estado)
  }

  const ui = criarUI3D({
    raiz: app,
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
      aplicarFade(1)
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
      aplicarFade(opacidadeFade - dtMs / DURACAO_FADE_PORTAL_3D_MS)
    }

    if (ui.estaBloqueandoMundo()) {
      jogador.progressoPasso = 1
      jogador.deX = jogador.x
      jogador.deY = jogador.y
      jogador.andando = false
      return
    }

    if (jogador.progressoPasso < 1) {
      jogador.progressoPasso = Math.min(1, jogador.progressoPasso + dtMs / DURACAO_PASSO_3D_MS)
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

  const render = criarRender3D({
    canvas: canvasEl,
    obterMapa: id => mapaBase.obterMapa(id),
    criarRenderer: opcoes.criarRenderer,
    doc,
    win,
    obterEstado: () => ({
      jogador,
      destinoToque,
      mostrarMala: !malaResolvida,
      opacidadeFade,
      emDialogo: ui.painelAtivo() === 'dialogo',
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
    aplicarFade(0.75)
    sincronizarHud()
    render.renderizarQuadro(tempoMs)
  }

  const cancelarAssinatura = sessao.assinar(() => sincronizarHud())

  aplicarFade(0)
  sincronizarHud()
  if (opcoes.iniciarLoop !== false) {
    render.iniciar()
  } else {
    render.redimensionar()
    render.renderizarQuadro(tempoMs)
  }

  // Oculta o cartão de boot e marca o app como pronto.
  app.dataset.estado = 'pronto'
  const bootCard = doc.getElementById('boot-3d')
  if (bootCard) bootCard.hidden = true
  const statusEl = doc.getElementById('boot-3d-status')
  if (statusEl) statusEl.textContent = 'Motor 3D pronto (Three.js · Diorama chibi).'

  return {
    canvas: canvasEl,
    render,
    controles,
    ui,
    sessao,
    redimensionar: () => render.redimensionar(),
    obterJogador: () => ({ ...jogador }),
    obterOpacidadeFade: () => opacidadeFade,
    obterDestinoToque: () => (destinoToque ? { ...destinoToque } : null),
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

if (typeof document !== 'undefined') {
  const iniciar = () => {
    const app = document.getElementById('app-3d')
    if (!app) return
    try {
      montarCliente3D({ doc: document })
    } catch (erro) {
      app.dataset.estado = 'erro'
      const statusEl = document.getElementById('boot-3d-status')
      if (statusEl) {
        statusEl.textContent = erro instanceof Error
          ? `Não foi possível iniciar o WebGL 3D: ${erro.message}`
          : 'Não foi possível iniciar o WebGL 3D neste dispositivo.'
      }
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true })
  } else {
    iniciar()
  }
}

export type { MapaId }
