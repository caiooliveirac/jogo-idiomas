// Controles do cliente 2D (/jogo/2d/):
// - Teclado: Setas / WASD (movimento em grade), Enter / Espaço (falar/interagir), Esc (fechar), C (Caderno)
// - Toque/ponteiro no Canvas: projeção tela→tile + busca em largura (BFS) até tile caminhável, portal ou adjacente a NPC/mala/placa (inclusive através de balcão)
// - D-pad virtual compacto + botão A (Interagir) para polegar no celular, ocultado automaticamente durante diálogo/Caderno.

import {
  DELTA_DIRECAO,
  MAPA_2D,
  type AlvoInterativo,
  type Direcao,
  type Mapa2D,
  type MapaId,
  type ModuloMapa2D,
} from './ponte2d.ts'

const DIRECOES_ORDENADAS: readonly Direcao[] = ['norte', 'sul', 'leste', 'oeste']

const TECLA_PARA_DIRECAO: Readonly<Record<string, Direcao>> = {
  ArrowUp: 'norte',
  ArrowDown: 'sul',
  ArrowLeft: 'oeste',
  ArrowRight: 'leste',
  w: 'norte',
  W: 'norte',
  s: 'sul',
  S: 'sul',
  a: 'oeste',
  A: 'oeste',
  d: 'leste',
  D: 'leste',
}

export interface PassoCaminho {
  readonly x: number
  readonly y: number
  readonly direcao: Direcao
}

export interface PlanoToque2D {
  readonly passos: readonly Direcao[]
  readonly destinoTile: { readonly x: number; readonly y: number }
  readonly destinoVisual: { readonly x: number; readonly y: number }
  readonly virarAoChegar: Direcao | null
  readonly interagirAoChegar: boolean
  readonly alvo: AlvoInterativo | null
}

function chaveTile(x: number, y: number): string {
  return `${x},${y}`
}

/**
 * Calcula o menor caminho em grade por BFS de `(origemX, origemY)` até qualquer um dos `alvos`.
 * Evita pisar acidentalmente em portais intermediários que não sejam o próprio destino.
 */
export function calcularCaminhoBFS(
  mapa: Mapa2D | MapaId,
  origemX: number,
  origemY: number,
  alvos: readonly { readonly x: number; readonly y: number }[],
  mapaMod: ModuloMapa2D = MAPA_2D,
): readonly Direcao[] | null {
  const m = typeof mapa === 'string' ? mapaMod.obterMapa(mapa) : mapa
  if (alvos.length === 0) return null

  const alvoSet = new Set(alvos.map(a => chaveTile(a.x, a.y)))
  const chaveInicio = chaveTile(origemX, origemY)
  if (alvoSet.has(chaveInicio)) return []

  const visitados = new Set<string>([chaveInicio])
  const anterior = new Map<string, { de: string; dir: Direcao }>()
  const fila: { x: number; y: number }[] = [{ x: origemX, y: origemY }]

  let encontrado: string | null = null
  let cabeca = 0

  while (cabeca < fila.length) {
    const atual = fila[cabeca++]
    const kAtual = chaveTile(atual.x, atual.y)

    for (const dir of DIRECOES_ORDENADAS) {
      const { dx, dy } = DELTA_DIRECAO[dir]
      const nx = atual.x + dx
      const ny = atual.y + dy
      const kProx = chaveTile(nx, ny)
      if (visitados.has(kProx)) continue
      if (!mapaMod.ehCaminhavel(m, nx, ny)) continue

      const ehDestino = alvoSet.has(kProx)
      // Não atravessa um portal no meio do trajeto se ele não for o destino pretendido.
      if (!ehDestino && mapaMod.obterPortalNoTile(m, nx, ny)) continue

      visitados.add(kProx)
      anterior.set(kProx, { de: kAtual, dir })

      if (ehDestino) {
        encontrado = kProx
        break
      }
      fila.push({ x: nx, y: ny })
    }
    if (encontrado) break
  }

  if (!encontrado) return null

  const passos: Direcao[] = []
  let cursor = encontrado
  while (cursor !== chaveInicio) {
    const passo = anterior.get(cursor)
    if (!passo) break
    passos.push(passo.dir)
    cursor = passo.de
  }
  passos.reverse()
  return passos
}

interface CandidatoInteracao {
  readonly x: number
  readonly y: number
  readonly virarPara: Direcao
  readonly alvo: AlvoInterativo
}

/** Lista todos os tiles caminháveis de onde o jogador consegue interagir com o alvo tocado em `(alvoX, alvoY)`. */
function encontrarTilesDeInteracao(
  mapa: Mapa2D,
  alvoX: number,
  alvoY: number,
  mapaMod: ModuloMapa2D,
): CandidatoInteracao[] {
  const oposto: Record<Direcao, Direcao> = {
    norte: 'sul',
    sul: 'norte',
    leste: 'oeste',
    oeste: 'leste',
  }

  // Se tocou no balcão logo à frente de um NPC, redireciona a interação para esse NPC.
  let tx = alvoX
  let ty = alvoY
  if (mapaMod.obterTile(mapa, tx, ty) === 'balcao') {
    for (const dir of DIRECOES_ORDENADAS) {
      const { dx, dy } = DELTA_DIRECAO[dir]
      const npc = mapaMod.obterNpcNoTile(mapa, tx + dx, ty + dy)
      if (npc) {
        tx = npc.x
        ty = npc.y
        break
      }
    }
  }

  const npcAlvo = mapaMod.obterNpcNoTile(mapa, tx, ty)
  const objAlvo = mapaMod.obterObjetoNoTile(mapa, tx, ty)
  const placaAlvo = mapaMod.obterPlacaNoTile(mapa, tx, ty)
  if (!npcAlvo && !objAlvo && !placaAlvo) return []

  const candidatos: CandidatoInteracao[] = []
  const vistos = new Set<string>()
  const adicionar = (cx: number, cy: number, virarPara: Direcao) => {
    if (!mapaMod.ehCaminhavel(mapa, cx, cy)) return
    const alvo = mapaMod.alvoInterativoAFrente(mapa, cx, cy, virarPara)
    if (!alvo) return
    const bate =
      (npcAlvo && alvo.tipo === 'npc' && alvo.npc.id === npcAlvo.id)
      || (objAlvo && alvo.tipo === 'objeto' && alvo.objeto.id === objAlvo.id)
      || (placaAlvo && alvo.tipo === 'placa' && alvo.placa.id === placaAlvo.id)
    if (!bate) return
    const k = `${cx},${cy}`
    if (vistos.has(k)) return
    vistos.add(k)
    candidatos.push({ x: cx, y: cy, virarPara, alvo })
  }

  for (const dir of DIRECOES_ORDENADAS) {
    const { dx, dy } = DELTA_DIRECAO[dir]
    // Tile diretamente adjacente
    adicionar(tx + dx, ty + dy, oposto[dir])
    // Se for NPC atrás de balcão, também aceita o tile do outro lado do balcão
    if (npcAlvo && mapaMod.obterTile(mapa, tx + dx, ty + dy) === 'balcao') {
      adicionar(tx + dx * 2, ty + dy * 2, oposto[dir])
    }
  }

  return candidatos
}

/**
 * Planeja o deslocamento a partir de um toque/clique no tile `(alvoX, alvoY)`:
 * - Se for NPC, mala verde, placa ou balcão de NPC: calcula BFS até o tile de interação mais próximo, vira e interage ao chegar.
 * - Se for tile caminhável (incluindo portal): calcula BFS até o tile.
 */
export function planejarToqueNoMapa(
  mapa: Mapa2D | MapaId,
  origemX: number,
  origemY: number,
  alvoX: number,
  alvoY: number,
  mapaMod: ModuloMapa2D = MAPA_2D,
): PlanoToque2D | null {
  const m = typeof mapa === 'string' ? mapaMod.obterMapa(mapa) : mapa
  if (!mapaMod.dentroDosLimites(m, alvoX, alvoY)) return null

  const candidatos = encontrarTilesDeInteracao(m, alvoX, alvoY, mapaMod)
  if (candidatos.length > 0) {
    const passos = calcularCaminhoBFS(m, origemX, origemY, candidatos, mapaMod)
    if (passos === null) return null

    // Determina qual candidato foi alcançado ao fim dos passos.
    let fx = origemX
    let fy = origemY
    for (const dir of passos) {
      fx += DELTA_DIRECAO[dir].dx
      fy += DELTA_DIRECAO[dir].dy
    }
    const escolhido = candidatos.find(c => c.x === fx && c.y === fy) ?? candidatos[0]
    const destinoVisual =
      escolhido.alvo.tipo === 'npc'
        ? { x: escolhido.alvo.npc.x, y: escolhido.alvo.npc.y }
        : escolhido.alvo.tipo === 'objeto'
          ? { x: escolhido.alvo.objeto.x, y: escolhido.alvo.objeto.y }
          : { x: escolhido.alvo.placa.x, y: escolhido.alvo.placa.y }

    return {
      passos,
      destinoTile: { x: escolhido.x, y: escolhido.y },
      destinoVisual,
      virarAoChegar: escolhido.virarPara,
      interagirAoChegar: true,
      alvo: escolhido.alvo,
    }
  }

  if (!mapaMod.ehCaminhavel(m, alvoX, alvoY)) return null
  const passos = calcularCaminhoBFS(m, origemX, origemY, [{ x: alvoX, y: alvoY }], mapaMod)
  if (passos === null) return null

  return {
    passos,
    destinoTile: { x: alvoX, y: alvoY },
    destinoVisual: { x: alvoX, y: alvoY },
    virarAoChegar: null,
    interagirAoChegar: false,
    alvo: null,
  }
}

export interface OpcoesControles2D {
  readonly canvas: HTMLCanvasElement
  readonly containerDpad?: HTMLElement | null
  readonly telaParaTile: (clientX: number, clientY: number) => { x: number; y: number } | null
  readonly estaBloqueado: () => boolean
  readonly aoToqueNoTile: (x: number, y: number) => void
  readonly aoInteragir: () => void
  readonly aoFechar: () => void
  readonly aoAlternarCaderno: () => void
  readonly aoMudarDirecaoManual?: (dir: Direcao | null) => void
  readonly doc?: Document
  readonly win?: Window | null
}

export interface Controlador2D {
  readonly direcaoAtiva: () => Direcao | null
  readonly definirVisivel: (visivel: boolean) => void
  readonly limparTeclas: () => void
  readonly destruir: () => void
}

function elementoEhCampoTexto(el: EventTarget | null): boolean {
  if (!el || typeof el !== 'object') return false
  const tag = String((el as { tagName?: string }).tagName ?? '').toUpperCase()
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return Boolean((el as { isContentEditable?: boolean }).isContentEditable)
}

/**
 * Monta controles integrados de teclado, toque no Canvas e D-pad virtual + botão A.
 */
export function criarControles2D(opcoes: OpcoesControles2D): Controlador2D {
  const {
    canvas,
    telaParaTile,
    estaBloqueado,
    aoToqueNoTile,
    aoInteragir,
    aoFechar,
    aoAlternarCaderno,
    aoMudarDirecaoManual,
  } = opcoes
  const doc = opcoes.doc ?? (typeof document !== 'undefined' ? document : undefined)
  const win = opcoes.win !== undefined ? opcoes.win : (doc?.defaultView ?? (typeof window !== 'undefined' ? window : null))

  const pilhaDirecoesTeclado: Direcao[] = []
  let direcaoDpad: Direcao | null = null
  const desinscrever: (() => void)[] = []

  const direcaoAtiva = (): Direcao | null => {
    if (estaBloqueado()) return null
    if (direcaoDpad) return direcaoDpad
    return pilhaDirecoesTeclado.length > 0 ? pilhaDirecoesTeclado[pilhaDirecoesTeclado.length - 1] : null
  }

  const notificarDirecao = () => {
    aoMudarDirecaoManual?.(direcaoAtiva())
  }

  const limparTeclas = () => {
    pilhaDirecoesTeclado.length = 0
    direcaoDpad = null
    notificarDirecao()
  }

  // ---------- 1) Teclado ----------
  const aoKeyDown = (ev: Event) => {
    const e = ev as KeyboardEvent
    if (e.metaKey || e.ctrlKey || e.altKey) return

    if (e.key === 'Escape') {
      e.preventDefault?.()
      aoFechar()
      return
    }

    if (elementoEhCampoTexto(e.target)) return

    if (e.key === 'c' || e.key === 'C') {
      e.preventDefault?.()
      aoAlternarCaderno()
      return
    }

    if (estaBloqueado()) return

    if (e.key === 'Enter' || e.key === ' ') {
      // Preserve a ativação nativa de botões e links focados pelo teclado.
      const tag = (e.target as HTMLElement | null)?.tagName?.toUpperCase()
      if (tag === 'BUTTON' || tag === 'A') return
      e.preventDefault?.()
      if (!e.repeat) aoInteragir()
      return
    }

    const dir = TECLA_PARA_DIRECAO[e.key]
    if (dir) {
      e.preventDefault?.()
      if (!pilhaDirecoesTeclado.includes(dir)) {
        pilhaDirecoesTeclado.push(dir)
      }
      notificarDirecao()
    }
  }

  const aoKeyUp = (ev: Event) => {
    const e = ev as KeyboardEvent
    const dir = TECLA_PARA_DIRECAO[e.key]
    if (!dir) return
    const idx = pilhaDirecoesTeclado.indexOf(dir)
    if (idx !== -1) {
      pilhaDirecoesTeclado.splice(idx, 1)
      notificarDirecao()
    }
  }

  const aoBlur = () => {
    limparTeclas()
  }

  win?.addEventListener('keydown', aoKeyDown)
  win?.addEventListener('keyup', aoKeyUp)
  win?.addEventListener('blur', aoBlur)
  desinscrever.push(() => {
    win?.removeEventListener('keydown', aoKeyDown)
    win?.removeEventListener('keyup', aoKeyUp)
    win?.removeEventListener('blur', aoBlur)
  })

  // ---------- 2) Toque / ponteiro no Canvas ----------
  const aoPonteiroCanvas = (ev: Event) => {
    if (estaBloqueado()) return
    const e = ev as PointerEvent
    if (typeof e.button === 'number' && e.button !== 0) return
    const tile = telaParaTile(e.clientX, e.clientY)
    if (!tile) return
    aoToqueNoTile(tile.x, tile.y)
  }

  canvas.addEventListener('pointerdown', aoPonteiroCanvas)
  desinscrever.push(() => canvas.removeEventListener('pointerdown', aoPonteiroCanvas))

  // ---------- 3) D-pad virtual + botão A ----------
  let overlayEl: HTMLElement | null = opcoes.containerDpad ?? null

  if (!overlayEl && doc) {
    overlayEl = doc.getElementById('controles-2d')
  }

  const montarDpad = (root: HTMLElement) => {
    if (!doc) return
    // Reconstrói somente se ainda estiver vazio, mantendo marcação limpa e acessível.
    if (root.childNodes.length === 0) {
      const pad = doc.createElement('div')
      pad.className = 'dpad-2d'
      pad.setAttribute('role', 'group')
      pad.setAttribute('aria-label', 'Direcional de movimento')

      const botoesDir: { dir: Direcao; simbolo: string; rotulo: string; classe: string }[] = [
        { dir: 'norte', simbolo: '▲', rotulo: 'Andar para cima', classe: 'dpad-btn dpad-norte' },
        { dir: 'oeste', simbolo: '◀', rotulo: 'Andar para esquerda', classe: 'dpad-btn dpad-oeste' },
        { dir: 'leste', simbolo: '▶', rotulo: 'Andar para direita', classe: 'dpad-btn dpad-leste' },
        { dir: 'sul', simbolo: '▼', rotulo: 'Andar para baixo', classe: 'dpad-btn dpad-sul' },
      ]

      for (const item of botoesDir) {
        const btn = doc.createElement('button')
        btn.type = 'button'
        btn.className = item.classe
        btn.dataset.dir = item.dir
        btn.setAttribute('aria-label', item.rotulo)
        btn.textContent = item.simbolo
        pad.appendChild(btn)
      }

      const acaoWrap = doc.createElement('div')
      acaoWrap.className = 'acao-2d-wrap'

      const btnA = doc.createElement('button')
      btnA.type = 'button'
      btnA.className = 'btn-acao-2d'
      btnA.dataset.acao = 'interagir'
      btnA.setAttribute('aria-label', 'Falar ou interagir (A)')
      btnA.textContent = 'A'

      const legendaA = doc.createElement('span')
      legendaA.className = 'acao-2d-legenda'
      legendaA.textContent = 'Interagir'
      acaoWrap.appendChild(btnA)
      acaoWrap.appendChild(legendaA)

      root.appendChild(pad)
      root.appendChild(acaoWrap)
    }

    const ligarBotoes = (el: HTMLElement) => {
      const filhos = Array.from(el.children ?? []) as HTMLElement[]
      for (const filho of filhos) {
        const dir = filho.dataset?.dir as Direcao | undefined
        if (dir && DIRECOES_ORDENADAS.includes(dir)) {
          const pressionar = (ev: Event) => {
            ev.preventDefault?.()
            if (estaBloqueado()) return
            direcaoDpad = dir
            filho.classList?.add('ativo')
            notificarDirecao()
          }
          const soltar = () => {
            if (direcaoDpad === dir) {
              direcaoDpad = null
              notificarDirecao()
            }
            filho.classList?.remove('ativo')
          }
          filho.addEventListener('pointerdown', pressionar)
          filho.addEventListener('pointerup', soltar)
          filho.addEventListener('pointercancel', soltar)
          filho.addEventListener('pointerleave', soltar)
          desinscrever.push(() => {
            filho.removeEventListener('pointerdown', pressionar)
            filho.removeEventListener('pointerup', soltar)
            filho.removeEventListener('pointercancel', soltar)
            filho.removeEventListener('pointerleave', soltar)
          })
        } else if (filho.dataset?.acao === 'interagir') {
          const acionar = (ev: Event) => {
            ev.preventDefault?.()
            if (estaBloqueado()) return
            aoInteragir()
          }
          filho.addEventListener('click', acionar)
          desinscrever.push(() => filho.removeEventListener('click', acionar))
        }
        ligarBotoes(filho)
      }
    }

    ligarBotoes(root)
  }

  if (overlayEl) montarDpad(overlayEl)

  const definirVisivel = (visivel: boolean) => {
    if (!visivel) {
      limparTeclas()
    }
    if (overlayEl) {
      overlayEl.hidden = !visivel
      overlayEl.setAttribute('aria-hidden', visivel ? 'false' : 'true')
    }
  }

  return {
    direcaoAtiva,
    definirVisivel,
    limparTeclas,
    destruir: () => {
      limparTeclas()
      for (const fn of desinscrever) fn()
      desinscrever.length = 0
    },
  }
}
