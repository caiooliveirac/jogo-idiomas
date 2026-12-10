// Testes unitários sem navegador do motor 2D (/jogo/2d/):
// cobre movimento em grade, colisões, BFS de toque-para-andar (NPC, balcão, mala, portal),
// transições Connolly ↔ Exterior ↔ Liffey Lantern, renderização Canvas 2D pixel-perfect,
// pausa em visibilitychange, controles teclado/D-pad, diálogo GBA, continuação pós-mala e Caderno.

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calcularCaminhoBFS, planejarToqueNoMapa } from './controles.ts'
import { montarCliente2D, type Cliente2DHandle } from './main.ts'
import { criarSessao2d, MAPA_2D, SPRITES_2D, type ArmazenamentoTexto } from './ponte2d.ts'
import {
  calcularCamera2D,
  calcularEscalaInteira,
  desenharCena2D,
  DURACAO_FADE_PORTAL_MS,
  DURACAO_PASSO_MS,
  encontrarAlvoBolha,
  projetarTelaParaTile,
  type EstadoJogador2D,
} from './render2d.ts'
import { calcularDeslocamentoTeclado } from './ui2d.ts'

// ============================================================================
// DOM SIMULADO LEVE (zero Playwright / jsdom)
// ============================================================================

type Listener = (ev: unknown) => void

class FakeClassList {
  private set = new Set<string>()
  add(...tokens: string[]) { for (const t of tokens) if (t) this.set.add(t) }
  remove(...tokens: string[]) { for (const t of tokens) this.set.delete(t) }
  toggle(token: string, force?: boolean) {
    if (force === undefined) {
      if (this.set.has(token)) { this.set.delete(token); return false }
      this.set.add(token); return true
    }
    if (force) this.set.add(token)
    else this.set.delete(token)
    return force
  }
  contains(token: string) { return this.set.has(token) }
  toString() { return [...this.set].join(' ') }
}

interface FakeCtx2D {
  imageSmoothingEnabled: boolean
  fillStyle: string
  strokeStyle: string
  lineWidth: number
  fillRects: number
  clearRects: number
  drawImages: number
  setTransform: (...args: number[]) => void
  fillRect: (x: number, y: number, w: number, h: number) => void
  strokeRect: (x: number, y: number, w: number, h: number) => void
  clearRect: (x: number, y: number, w: number, h: number) => void
  drawImage: (...args: unknown[]) => void
}

function criarFakeCtx(): FakeCtx2D {
  const ctx: FakeCtx2D = {
    imageSmoothingEnabled: true,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    fillRects: 0,
    clearRects: 0,
    drawImages: 0,
    setTransform: () => {},
    fillRect: () => { ctx.fillRects += 1 },
    strokeRect: () => {},
    clearRect: () => { ctx.clearRects += 1 },
    drawImage: () => { ctx.drawImages += 1 },
  }
  return ctx
}

class FakeEl {
  readonly tagName: string
  id = ''
  hidden = false
  disabled = false
  type = ''
  value = ''
  autocomplete = ''
  placeholder = ''
  width = 320
  height = 240
  clientWidth = 390
  clientHeight = 844
  dataset: Record<string, string> = {}
  classList = new FakeClassList()
  attributes = new Map<string, string>()
  children: FakeEl[] = []
  parentNode: FakeEl | null = null
  ownerDocument: FakeDoc | null = null
  private _text = ''
  private listeners = new Map<string, Set<Listener>>()
  private ctx2d: FakeCtx2D | null = null
  styleProps = new Map<string, string>()
  style = {
    setProperty: (k: string, v: string) => { this.styleProps.set(k, v) },
    getPropertyValue: (k: string) => this.styleProps.get(k) ?? '',
  }

  constructor(tag: string, doc: FakeDoc | null = null) {
    this.tagName = tag.toUpperCase()
    this.ownerDocument = doc
  }

  get className(): string { return this.classList.toString() }
  set className(v: string) {
    this.classList = new FakeClassList()
    for (const part of v.split(/\s+/)) if (part) this.classList.add(part)
  }

  get childNodes(): FakeEl[] { return this.children }
  get firstChild(): FakeEl | null { return this.children[0] ?? null }

  get textContent(): string {
    if (this.children.length === 0) return this._text
    return this._text + this.children.map(c => c.textContent).join('')
  }
  set textContent(v: string) {
    this._text = v
    this.children = []
  }

  appendChild<T extends FakeEl>(child: T): T {
    child.parentNode = this
    this.children.push(child)
    return child
  }

  prepend<T extends FakeEl>(child: T): T {
    child.parentNode = this
    this.children.unshift(child)
    return child
  }

  removeChild<T extends FakeEl>(child: T): T {
    const idx = this.children.indexOf(child)
    if (idx !== -1) this.children.splice(idx, 1)
    child.parentNode = null
    return child
  }

  remove() {
    this.parentNode?.removeChild(this)
  }

  setAttribute(k: string, v: string) {
    this.attributes.set(k, v)
    if (k === 'id') this.id = v
  }

  getAttribute(k: string): string | null {
    return this.attributes.get(k) ?? null
  }

  addEventListener(type: string, fn: Listener) {
    let set = this.listeners.get(type)
    if (!set) { set = new Set(); this.listeners.set(type, set) }
    set.add(fn)
  }

  removeEventListener(type: string, fn: Listener) {
    this.listeners.get(type)?.delete(fn)
  }

  dispatch(type: string, ev: Record<string, unknown> = {}) {
    const evento = { target: this, preventDefault: () => {}, ...ev }
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn(evento)
  }

  click() {
    if (!this.disabled) this.dispatch('click')
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }
  }

  getContext(kind: string): FakeCtx2D | null {
    if (kind !== '2d') return null
    if (!this.ctx2d) this.ctx2d = criarFakeCtx()
    return this.ctx2d
  }

  findById(id: string): FakeEl | null {
    if (this.id === id) return this
    for (const c of this.children) {
      const hit = c.findById(id)
      if (hit) return hit
    }
    return null
  }

  findAllByClass(cls: string): FakeEl[] {
    const out: FakeEl[] = []
    if (this.classList.contains(cls)) out.push(this)
    for (const c of this.children) out.push(...c.findAllByClass(cls))
    return out
  }
}

class FakeWin {
  innerWidth = 390
  innerHeight = 844
  devicePixelRatio = 2
  private listeners = new Map<string, Set<Listener>>()
  private vvListeners = new Map<string, Set<Listener>>()
  private nextRafId = 1
  rafQueue = new Map<number, (ts: number) => void>()

  visualViewport = {
    height: 844,
    offsetTop: 0,
    addEventListener: (t: string, fn: Listener) => {
      let s = this.vvListeners.get(t)
      if (!s) { s = new Set(); this.vvListeners.set(t, s) }
      s.add(fn)
    },
    removeEventListener: (t: string, fn: Listener) => {
      this.vvListeners.get(t)?.delete(fn)
    },
    emit: (t: string) => {
      for (const fn of [...(this.vvListeners.get(t) ?? [])]) fn({})
    },
  }

  addEventListener(type: string, fn: Listener) {
    let set = this.listeners.get(type)
    if (!set) { set = new Set(); this.listeners.set(type, set) }
    set.add(fn)
  }

  removeEventListener(type: string, fn: Listener) {
    this.listeners.get(type)?.delete(fn)
  }

  dispatch(type: string, ev: Record<string, unknown> = {}) {
    const evento = { preventDefault: () => {}, ...ev }
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn(evento)
  }

  requestAnimationFrame = (cb: (ts: number) => void): number => {
    const id = this.nextRafId++
    this.rafQueue.set(id, cb)
    return id
  }

  cancelAnimationFrame = (id: number): void => {
    this.rafQueue.delete(id)
  }

  rodarUmFrame(ts: number) {
    const entradas = [...this.rafQueue.entries()]
    this.rafQueue.clear()
    for (const [, cb] of entradas) cb(ts)
  }
}

class FakeDoc {
  hidden = false
  readyState = 'complete'
  readonly body: FakeEl
  readonly defaultView: FakeWin
  private listeners = new Map<string, Set<Listener>>()

  constructor(win = new FakeWin()) {
    this.defaultView = win
    this.body = new FakeEl('body', this)
  }

  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this)
  }

  getElementById(id: string): FakeEl | null {
    return this.body.findById(id)
  }

  addEventListener(type: string, fn: Listener) {
    let set = this.listeners.get(type)
    if (!set) { set = new Set(); this.listeners.set(type, set) }
    set.add(fn)
  }

  removeEventListener(type: string, fn: Listener) {
    this.listeners.get(type)?.delete(fn)
  }

  dispatch(type: string, ev: Record<string, unknown> = {}) {
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn(ev)
  }
}

function criarStorageMemoria(): ArmazenamentoTexto {
  const dados = new Map<string, string>()
  return {
    getItem: k => dados.get(k) ?? null,
    setItem: (k, v) => { dados.set(k, v) },
    removeItem: k => { dados.delete(k) },
  }
}

function criarAmbienteTeste2D(opts: {
  forcarLocal?: boolean
  fetchImpl?: typeof fetch
  iniciarLoop?: boolean
} = {}) {
  const win = new FakeWin()
  const doc = new FakeDoc(win)
  const app = doc.createElement('main')
  app.id = 'app-2d'
  const canvas = doc.createElement('canvas')
  canvas.id = 'canvas-2d'
  const controles = doc.createElement('div')
  controles.id = 'controles-2d'
  const boot = doc.createElement('section')
  boot.id = 'boot-2d'
  app.appendChild(canvas)
  app.appendChild(controles)
  app.appendChild(boot)
  doc.body.appendChild(app)

  const storage = criarStorageMemoria()
  const sessao = criarSessao2d({
    storage,
    forcarLocal: opts.forcarLocal ?? true,
    fetchImpl: opts.fetchImpl,
    agora: () => 1_765_320_000_000,
  })

  const cliente = montarCliente2D({
    doc: doc as unknown as Document,
    win: win as unknown as Window,
    sessao,
    iniciarLoop: opts.iniciarLoop ?? false,
  })

  return { doc, win, app, canvas, controles, boot, sessao, cliente, storage }
}

/** Avança o cliente passo-a-passo até esvaziar a fila de toque ou atingir o teto de passos. */
function concluirCaminhoToque(cliente: Cliente2DHandle, maxPassos = 40) {
  for (let i = 0; i < maxPassos; i++) {
    cliente.avancarTempo(16)
    cliente.avancarTempo(DURACAO_PASSO_MS + 10)
  }
}

async function drenarMicrotarefas() {
  await Promise.resolve()
  await Promise.resolve()
  await new Promise(resolve => setTimeout(resolve, 0))
}

// ============================================================================
// SUÍTE DE TESTES
// ============================================================================

describe('motor 2D em Canvas, controles, diálogo GBA e Caderno (/jogo/2d/)', () => {
  let errSpy: ReturnType<typeof vi.spyOn>
  let warnSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    expect(errSpy).not.toHaveBeenCalled()
    expect(warnSpy).not.toHaveBeenCalled()
    errSpy.mockRestore()
    warnSpy.mockRestore()
  })

  describe('movimento em grade, colisões e BFS de toque-para-andar', () => {
    it('move em grade e bloqueia colisão com paredes, balcão, NPC, mala e água do Liffey', () => {
      const { cliente } = criarAmbienteTeste2D()
      expect(cliente.obterJogador()).toMatchObject({ mapa: 'interior-connolly', x: 6, y: 7, direcao: 'norte' })

      // Anda até ficar de frente ao balcão do Ciarán em (3, 6)
      expect(cliente.tentarPasso('oeste').moveu).toBe(true)
      expect(cliente.tentarPasso('oeste').moveu).toBe(true)
      expect(cliente.tentarPasso('oeste').moveu).toBe(true)
      expect(cliente.obterJogador()).toMatchObject({ x: 3, y: 7 })

      // Colisão com o balcão (3, 6) bloqueia o avanço mas vira para o norte
      const batidaBalcao = cliente.tentarPasso('norte')
      expect(batidaBalcao.moveu).toBe(false)
      expect(cliente.obterJogador()).toMatchObject({ x: 3, y: 7, direcao: 'norte' })

      // Colisão com banco (3, 8) ao sul
      const batidaBanco = cliente.tentarPasso('sul')
      expect(batidaBanco.moveu).toBe(false)

      // No exterior, rio Liffey (y=10) é sólido fora da Ha'penny Bridge, mas a ponte (x=10..12) é caminhável
      const movAgua = MAPA_2D.tentarMover('exterior', 5, 9, 'sul')
      expect(movAgua.moveu).toBe(false)
      const movPonte = MAPA_2D.tentarMover('exterior', 11, 9, 'sul')
      expect(movPonte.moveu).toBe(true)
      expect(movPonte).toMatchObject({ x: 11, y: 10 })

      cliente.destruir()
    })

    it('calcula BFS de toque-para-andar até Ciarán (através do balcão), até a mala verde e até portais', async () => {
      const { cliente } = criarAmbienteTeste2D()

      // 1) Tocar diretamente em Ciarán (3, 5) leva ao tile (3, 7) diante do balcão e abre o diálogo GBA
      const planoCiaran = cliente.tocarNoTile(3, 5)
      expect(planoCiaran).not.toBeNull()
      expect(planoCiaran!.interagirAoChegar).toBe(true)
      expect(planoCiaran!.passos.length).toBeGreaterThan(0)

      concluirCaminhoToque(cliente, 12)
      await drenarMicrotarefas()

      expect(cliente.ui.painelAtivo()).toBe('dialogo')
      expect(cliente.ui.npcAtual()).toBe('ciaran')
      cliente.ui.fecharPainelAtivo()

      // 2) Tocar na mala verde (10, 1) traça BFS até tile adjacente, vira e abre inspeção da mala
      const planoMala = cliente.tocarNoTile(10, 1)
      expect(planoMala).not.toBeNull()
      expect(planoMala!.interagirAoChegar).toBe(true)
      expect(planoMala!.alvo?.tipo).toBe('objeto')

      concluirCaminhoToque(cliente, 25)
      await drenarMicrotarefas()

      expect(cliente.ui.painelAtivo()).toBe('inspecao')
      expect(cliente.sessao.obterEstado().estadoMala).toBe('encontrada')
      cliente.ui.fecharPainelAtivo()

      // 3) Tocar no portal de saída (6, 10) leva até a porta e atravessa para o exterior
      const planoPortal = cliente.tocarNoTile(6, 10)
      expect(planoPortal).not.toBeNull()
      expect(planoPortal!.interagirAoChegar).toBe(false)

      concluirCaminhoToque(cliente, 25)
      expect(cliente.obterJogador().mapa).toBe('exterior')
      expect(cliente.obterJogador()).toMatchObject({ x: 4, y: 4, direcao: 'sul' })

      cliente.destruir()
    })

    it('BFS nunca cruza um portal intermediário indesejado e contorna obstáculos sólidos', () => {
      // Em exterior, (6, 4) é um poste sólido; de (4, 4) até (7, 4) o BFS contorna o poste sem entrar na porta (4, 3)
      const passos = calcularCaminhoBFS('exterior', 4, 4, [{ x: 7, y: 4 }])
      expect(passos).not.toBeNull()
      expect(passos!.length).toBeGreaterThanOrEqual(5)
      // Confirma que nenhum passo intermediário pisa no portal (4, 3)
      let cx = 4
      let cy = 4
      for (const dir of passos!) {
        cx += MAPA_2D.DELTA_DIRECAO[dir].dx
        cy += MAPA_2D.DELTA_DIRECAO[dir].dy
        expect(cx === 4 && cy === 3).toBe(false)
      }
      expect({ cx, cy }).toEqual({ cx: 7, cy: 4 })
      // Plano para tile sólido sem interação retorna null
      expect(planejarToqueNoMapa('interior-connolly', 6, 7, 0, 0)).toBeNull()
    })
  })

  describe('transições entre interior-connolly ↔ exterior ↔ interior-lantern', () => {
    it('atravessa todos os portais nos dois sentidos com fade rápido e atualização do HUD', () => {
      const { doc, cliente } = criarAmbienteTeste2D()
      const hudLocal = doc.getElementById('hud-2d-local')!
      expect(hudLocal.textContent).toBe('Connolly Station')

      // Connolly (6,7) -> desce até tapete (6,10) -> exterior (4,4)
      cliente.tentarPasso('sul') // (6,8)
      cliente.tentarPasso('sul') // (6,9)
      const saidaConnolly = cliente.tentarPasso('sul') // (6,10) portal
      expect(saidaConnolly.portal?.destinoMapa).toBe('exterior')
      expect(cliente.obterJogador()).toMatchObject({ mapa: 'exterior', x: 4, y: 4, direcao: 'sul' })
      expect(cliente.obterOpacidadeFade()).toBe(1)
      expect(hudLocal.textContent).toBe('Dublin · Cais do Liffey')

      // Fade decai até zero após DURACAO_FADE_PORTAL_MS
      cliente.avancarTempo(DURACAO_FADE_PORTAL_MS + 10)
      expect(cliente.obterOpacidadeFade()).toBe(0)

      // Volta para Connolly entrando em (4,3)
      const voltaConnolly = cliente.tentarPasso('norte')
      expect(voltaConnolly.portal?.destinoMapa).toBe('interior-connolly')
      expect(cliente.obterJogador()).toMatchObject({ mapa: 'interior-connolly', x: 6, y: 9, direcao: 'norte' })
      expect(hudLocal.textContent).toBe('Connolly Station')

      // Sai novamente para o exterior e caminha por BFS até a porta da The Liffey Lantern (5, 14)
      cliente.tentarPasso('sul') // (6,10) -> exterior (4,4)
      const planoLantern = cliente.tocarNoTile(5, 14)
      expect(planoLantern).not.toBeNull()
      concluirCaminhoToque(cliente, 35)

      expect(cliente.obterJogador()).toMatchObject({ mapa: 'interior-lantern', x: 6, y: 9, direcao: 'norte' })
      expect(hudLocal.textContent).toBe('The Liffey Lantern')

      // Sai da The Liffey Lantern pelo tapete (6, 10) de volta ao cais sul (5, 15)
      const saidaLantern = cliente.tentarPasso('sul')
      expect(saidaLantern.portal?.destinoMapa).toBe('exterior')
      expect(cliente.obterJogador()).toMatchObject({ mapa: 'exterior', x: 5, y: 15, direcao: 'sul' })
      expect(hudLocal.textContent).toBe('Dublin · Cais do Liffey')

      cliente.destruir()
    })
  })

  describe('renderização Canvas 2D pixel-perfect, câmera, pausa e controles', () => {
    it('usa imageSmoothingEnabled=false, escala inteira, projeção tela→tile e pausa ao ocultar aba', () => {
      expect(calcularEscalaInteira(780, 1688)).toBe(4) // 390×844 @ DPR 2
      expect(calcularEscalaInteira(1280, 720)).toBe(5) // Desktop 1280×720 @ DPR 1

      const ctx = criarFakeCtx()
      const jogador: EstadoJogador2D = {
        mapa: 'exterior',
        x: 0,
        y: 0,
        direcao: 'sul',
        deX: 0,
        deY: 0,
        progressoPasso: 1,
        andando: false,
        framePasso: 0,
      }
      const cam = desenharCena2D(
        ctx as unknown as CanvasRenderingContext2D,
        { jogador, destinoToque: { mapa: 'exterior', x: 4, y: 4 }, mostrarMala: true, opacidadeFade: 0.25, tempoMs: 600 },
        640,
        480,
      )
      expect(ctx.imageSmoothingEnabled).toBe(false)
      expect(Number.isInteger(cam.escala)).toBe(true)
      expect(cam.camX).toBe(0) // clamp na borda esquerda do exterior
      expect(cam.camY).toBe(0)
      expect(ctx.fillRects + ctx.drawImages).toBeGreaterThan(20)

      // Projeção tela→tile recupera o tile exato (4, 4)
      const mapaExt = MAPA_2D.obterMapa('exterior')
      const cam2 = calcularCamera2D(mapaExt, jogador, 640, 480)
      const pxCentro = (4.5 * cam2.tilePx - cam2.camX)
      const pyCentro = (4.5 * cam2.tilePx - cam2.camY)
      const tileProjetado = projetarTelaParaTile(pxCentro, pyCentro, { left: 0, top: 0, width: 640, height: 480 }, cam2, mapaExt)
      expect(tileProjetado).toEqual({ x: 4, y: 4 })

      // Bolha de interação detecta Ciarán através do balcão e a mala verde adjacente
      const bolhaCiaran = encontrarAlvoBolha(MAPA_2D.obterMapa('interior-connolly'), { ...jogador, mapa: 'interior-connolly', x: 3, y: 7, direcao: 'norte' })
      expect(bolhaCiaran).toMatchObject({ x: 3, y: 5, tipo: 'npc' })
      const bolhaMala = encontrarAlvoBolha(MAPA_2D.obterMapa('interior-connolly'), { ...jogador, mapa: 'interior-connolly', x: 10, y: 2, direcao: 'norte' })
      expect(bolhaMala).toMatchObject({ x: 10, y: 1, tipo: 'objeto' })

      // Loop pausa quando document.hidden muda para true e retoma ao voltar para false
      const { doc, win, cliente } = criarAmbienteTeste2D({ iniciarLoop: true })
      expect(cliente.render.estaRodando()).toBe(true)
      expect(cliente.render.estaPausado()).toBe(false)
      expect(win.rafQueue.size).toBe(1)

      doc.hidden = true
      doc.dispatch('visibilitychange')
      expect(cliente.render.estaPausado()).toBe(true)
      expect(win.rafQueue.size).toBe(0)

      doc.hidden = false
      doc.dispatch('visibilitychange')
      expect(cliente.render.estaPausado()).toBe(false)
      expect(win.rafQueue.size).toBe(1)

      // Executa um quadro do loop sem erros
      win.rodarUmFrame(120)
      expect(SPRITES_2D.obterRetratoNpc('ciaran').largura).toBe(16)
      cliente.destruir()
    })

    it('oculta D-pad durante diálogo/Caderno, responde a teclado/Esc/C e ajusta teclado via visualViewport', async () => {
      const { doc, win, app, controles, cliente } = criarAmbienteTeste2D()

      // D-pad começa visível com 4 direções + botão A
      expect(controles.hidden).toBe(false)
      expect(controles.findAllByClass('dpad-btn').length).toBe(4)
      expect(controles.findAllByClass('btn-acao-2d').length).toBe(1)

      // Teclado WASD/Setas anda para oeste
      win.dispatch('keydown', { key: 'ArrowLeft' })
      cliente.avancarTempo(16)
      cliente.avancarTempo(DURACAO_PASSO_MS + 10)
      win.dispatch('keyup', { key: 'ArrowLeft' })
      expect(cliente.obterJogador().x).toBe(5)

      // Tecla C abre o Caderno e oculta o D-pad
      win.dispatch('keydown', { key: 'c' })
      expect(cliente.ui.painelAtivo()).toBe('caderno')
      expect(controles.hidden).toBe(true)

      // Esc fecha o Caderno e reexibe o D-pad
      win.dispatch('keydown', { key: 'Escape' })
      expect(cliente.ui.painelAtivo()).toBe('nenhum')
      expect(controles.hidden).toBe(false)

      // Digitar "c" ou "w" dentro do input não fecha/abre Caderno nem move o jogador
      const input = doc.getElementById('dialogo-2d-input')!
      win.dispatch('keydown', { key: 'c', target: input })
      expect(cliente.ui.painelAtivo()).toBe('nenhum')

      // visualViewport atualiza --kb-offset-2d quando teclado virtual sobe no celular
      win.visualViewport.height = 520
      win.visualViewport.offsetTop = 0
      expect(calcularDeslocamentoTeclado(win as unknown as Window)).toBe(324)
      win.visualViewport.emit('resize')
      expect(app.styleProps.get('--kb-offset-2d')).toBe('324px')

      cliente.destruir()
    })
  })

  describe('diálogo GBA, nota pedagógica, resolução da mala, pós-resolução e Caderno', () => {
    it('executa o arco completo da mala (Ciarán → mala → Eoin → conversa pós-mala → Caderno) sem erros', async () => {
      const { doc, cliente } = criarAmbienteTeste2D()

      // 1) Anda até Ciarán e abre diálogo GBA
      cliente.tocarNoTile(3, 5)
      concluirCaminhoToque(cliente, 12)
      await drenarMicrotarefas()

      expect(cliente.ui.painelAtivo()).toBe('dialogo')
      expect(doc.getElementById('dialogo-2d-nome')!.textContent).toContain('Ciarán')

      // Retrato pixel art 16×16 foi desenhado no canvas de retrato
      const retratoCanvas = doc.getElementById('dialogo-2d-retrato')!
      const retratoCtx = retratoCanvas.getContext('2d')!
      expect(retratoCtx.imageSmoothingEnabled).toBe(false)
      expect(retratoCtx.fillRects + retratoCtx.drawImages).toBeGreaterThan(0)

      // Toggle de tradução em português funciona
      const btnTrad = doc.getElementById('btn-traducao-2d')!
      expect(btnTrad.textContent).toBe('Ocultar PT')
      btnTrad.click()
      expect(btnTrad.textContent).toBe('Traduzir')
      btnTrad.click()
      expect(btnTrad.textContent).toBe('Ocultar PT')

      // Envia fala livre com erro de passado simples para acionar nota gramatical e registro de erro
      const input = doc.getElementById('dialogo-2d-input')!
      const form = doc.getElementById('dialogo-2d-form')!
      input.value = 'I find a green bag on platform two.'
      form.dispatch('submit')
      await drenarMicrotarefas()

      const blocoEnsino = doc.getElementById('dialogo-2d-ensino')!
      expect(blocoEnsino.hidden).toBe(false)
      expect(blocoEnsino.textContent).toContain('I found a green bag on platform two.')
      expect(blocoEnsino.textContent).toContain('found')

      // Fecha diálogo de Ciarán
      doc.getElementById('btn-fechar-dialogo-2d')!.click()
      expect(cliente.ui.painelAtivo()).toBe('nenhum')

      // 2) Inspeciona a mala verde na plataforma 2
      cliente.tocarNoTile(10, 1)
      concluirCaminhoToque(cliente, 25)
      await drenarMicrotarefas()
      expect(cliente.ui.painelAtivo()).toBe('inspecao')
      expect(doc.getElementById('dialogo-2d-falas')!.textContent).toContain('E. D.')
      expect(doc.getElementById('hud-2d-objetivo')!.textContent).toContain('Eoin')
      doc.getElementById('btn-fechar-dialogo-2d')!.click()

      // 3) Sai para o exterior e vai até Eoin (8, 8)
      cliente.tocarNoTile(6, 10)
      concluirCaminhoToque(cliente, 25)
      expect(cliente.obterJogador().mapa).toBe('exterior')

      cliente.tocarNoTile(8, 8)
      concluirCaminhoToque(cliente, 25)
      await drenarMicrotarefas()
      expect(cliente.ui.painelAtivo()).toBe('dialogo')
      expect(cliente.ui.npcAtual()).toBe('eoin')

      // Entrega/descreve a mala verde para Eoin
      input.value = 'I found a green suitcase on platform two with luggage tag E. D.'
      form.dispatch('submit')
      await drenarMicrotarefas()

      expect(cliente.sessao.obterEstado().estadoMala).toBe('resolvida')
      expect(cliente.sessao.obterEstado().desfechoMala).toBe('devolvida_eoin')
      expect(doc.getElementById('hud-2d-objetivo')!.textContent).toContain('Mala resolvida')
      expect(doc.getElementById('btn-caderno-2d')!.classList.contains('pulsando')).toBe(true)
      expect(doc.getElementById('dialogo-2d-pos-resolucao')!.hidden).toBe(false)

      // 4) Continua conversando livremente com Eoin DEPOIS da mala resolvida
      const turnosAntes = cliente.sessao.obterEstado().turnosTotais
      input.value = 'How are your history classes at Trinity?'
      form.dispatch('submit')
      await drenarMicrotarefas()

      expect(cliente.ui.painelAtivo()).toBe('dialogo')
      expect(cliente.sessao.obterEstado().turnosTotais).toBe(turnosAntes + 1)

      // 5) Abre o Caderno e valida vocabulário aprendido, dicas e erro corrigido
      doc.getElementById('btn-caderno-2d')!.click()
      expect(cliente.ui.painelAtivo()).toBe('caderno')

      const cadernoCorpo = doc.getElementById('caderno-2d-corpo')!
      expect(cadernoCorpo.textContent).toContain('Eoin Duffy')
      expect(cadernoCorpo.textContent).toContain('green bag')
      expect(cadernoCorpo.textContent).toContain('luggage tag')
      expect(cadernoCorpo.textContent).toContain('I find a green bag on platform two.')
      expect(cadernoCorpo.textContent).toContain('I found a green bag on platform two.')

      // Seletor de nível e Reiniciar cena funcionam de ponta a ponta
      const botoesNivel = doc.body.findAllByClass('hud-2d-nivel-btn')
      const btnA2 = botoesNivel.find(b => b.dataset.nivel === 'A2')!
      btnA2.click()
      expect(cliente.sessao.obterEstado().nivel).toBe('A2')

      doc.getElementById('btn-reiniciar-2d')!.click()
      expect(cliente.ui.painelAtivo()).toBe('nenhum')
      expect(cliente.sessao.obterEstado().estadoMala).toBe('inicio')
      expect(cliente.obterJogador()).toMatchObject({ mapa: 'interior-connolly', x: 6, y: 7 })

      cliente.destruir()
    })

    it('suporta transporte online (/jogo/api/conversa/turno), exibe modo Online e renderiza ensino do servidor', async () => {
      const fetchMock = vi.fn(async (url: string | URL) => {
        const s = String(url)
        if (s.endsWith('/conta')) {
          return new Response(JSON.stringify({ conta: 'conta-teste-2d' }), { status: 200 })
        }
        if (s.endsWith('/conversa/turno')) {
          return new Response(JSON.stringify({
            ok: true,
            resultado: {
              turno: 't-online-1',
              resposta: {
                fala: [{ orig: 'Grand, so! Was it a green suitcase on platform two?', rom: '', pt: 'Ótimo, então! Era uma mala verde na plataforma dois?' }],
                sentido: 'O viajante falou sobre a mala.',
                entendeu: true,
                reformulacao: [],
                ensino: [{
                  orig: 'Could I help you find the owner?',
                  rom: '',
                  pt: 'Eu poderia ajudar a encontrar o dono?',
                  nota: 'Usar "Could I..." soa ainda mais gentil no balcão de Dublin.',
                }],
                correcao: [],
                sugestoes: [{ orig: 'Yes, it has a luggage tag E. D.', rom: '', pt: 'Sim, tem uma etiqueta E. D.' }],
                lembrar: [],
                mencionadas: [],
                cumpridas: [],
                apelido: '',
                improvisos: [],
                assunto: 'mala',
                acao: 'nenhuma',
                item: '',
              },
              evidencias: [{
                item: 'en.lex.green-bag',
                nivel: 'recuperado',
                iniciativa: 'jogador',
                apoios: [],
                t: 1_765_320_000_000,
                onde: 'interior-connolly',
                modo: 'autonoma',
                npc: 'ciaran',
                trecho: 'green suitcase',
                conversa: 'conv-1',
                lang: 'en',
              }],
              venda: null,
              metricas: {
                modelo: 'claude-haiku-test',
                latenciaMs: 180,
                entrada: 400,
                saida: 120,
                cacheLeitura: 200,
                cacheEscrita: 0,
                custoUsd: 0.0014,
                origem: 'api',
              },
              erros: { novos: [], acertou: [] },
              repetido: false,
            },
          }), { status: 200 })
        }
        return new Response('{}', { status: 404 })
      }) as unknown as typeof fetch

      const { doc, cliente } = criarAmbienteTeste2D({ forcarLocal: false, fetchImpl: fetchMock })
      cliente.tocarNoTile(3, 5)
      concluirCaminhoToque(cliente, 12)
      await drenarMicrotarefas()

      expect(doc.getElementById('hud-2d-modo')!.textContent).toBe('Online')
      expect(doc.getElementById('dialogo-2d-ensino')!.textContent).toContain('Could I help you find the owner?')
      expect(cliente.sessao.obterEstado().custoUsdTotal).toBeCloseTo(0.0014, 5)
      expect(Number(doc.getElementById('hud-2d-caderno-cont')!.textContent)).toBeGreaterThanOrEqual(1)

      cliente.destruir()
    })

    it('controla movimento pelo D-pad virtual, interage pelo botão A, lê placa, conversa com Aoife pelo balcão e envia chip', async () => {
      const { doc, controles, cliente } = criarAmbienteTeste2D()

      // Pressiona D-pad oeste e avança tempo para mover 1 tile
      const btnOeste = controles.findAllByClass('dpad-oeste')[0]
      expect(btnOeste).toBeDefined()
      btnOeste.dispatch('pointerdown')
      cliente.avancarTempo(16)
      cliente.avancarTempo(DURACAO_PASSO_MS + 10)
      btnOeste.dispatch('pointerup')
      expect(cliente.obterJogador().x).toBe(5)

      // Vai até a placa Platform 2 em (6, 4) e lê via botão A
      cliente.tocarNoTile(6, 5)
      concluirCaminhoToque(cliente, 12)
      cliente.tentarPasso('norte') // vira para a placa sólida em (6, 4)
      const btnA = controles.findAllByClass('btn-acao-2d')[0]
      btnA.click()
      await drenarMicrotarefas()
      expect(cliente.ui.painelAtivo()).toBe('inspecao')
      expect(doc.getElementById('dialogo-2d-nome')!.textContent).toBe('Platform 2')
      cliente.ui.fecharPainelAtivo()

      // Vai para o exterior e entra na The Liffey Lantern, depois toca no balcão da Aoife (3, 3)
      cliente.tocarNoTile(6, 10)
      concluirCaminhoToque(cliente, 20)
      cliente.tocarNoTile(5, 14)
      concluirCaminhoToque(cliente, 35)
      expect(cliente.obterJogador().mapa).toBe('interior-lantern')

      cliente.tocarNoTile(3, 3) // balcão diante da Aoife (3, 2)
      concluirCaminhoToque(cliente, 20)
      await drenarMicrotarefas()
      expect(cliente.ui.painelAtivo()).toBe('dialogo')
      expect(cliente.ui.npcAtual()).toBe('aoife')

      // Clica no primeiro chip de sugestão e confirma que envia o turno sem erro
      const chips = doc.getElementById('dialogo-2d-chips')!.findAllByClass('dialogo-gba-chip')
      expect(chips.length).toBeGreaterThanOrEqual(2)
      expect(chips.length).toBeLessThanOrEqual(3)
      const turnosAntes = cliente.sessao.obterEstado().turnosTotais
      chips[0].click()
      await drenarMicrotarefas()
      expect(cliente.sessao.obterEstado().turnosTotais).toBe(turnosAntes + 1)

      cliente.destruir()
    })

    it('permite resolver a mala registrando com Ciarán, persiste progresso no storage e cumpre requisitos mobile no HTML/CSS', async () => {
      const { cliente, storage } = criarAmbienteTeste2D()

      // Examina a mala primeiro
      cliente.sessao.inspecionarMala()
      expect(cliente.sessao.obterEstado().estadoMala).toBe('encontrada')

      // Registra com Ciarán
      const turno = await cliente.sessao.enviarFala('ciaran', 'Could I register the green suitcase at lost and found?')
      expect(turno.resolveuMalaAgora).toBe(true)
      expect(cliente.sessao.obterEstado().desfechoMala).toBe('registrada_ciaran')

      // Nova sessão sobre o mesmo storage restaura estado resolvido
      const restaurada = criarSessao2d({ storage, forcarLocal: true })
      expect(restaurada.obterEstado().estadoMala).toBe('resolvida')
      expect(restaurada.obterEstado().desfechoMala).toBe('registrada_ciaran')

      // Auditoria estática do CSS mobile-first em 2d/index.html
      const html2d = readFileSync(resolve(import.meta.dirname, '../../2d/index.html'), 'utf8')
      expect(html2d).toContain('viewport-fit=cover')
      expect(html2d).toContain('100dvh')
      expect(html2d).toContain('min-height: 44px')
      expect(html2d).toContain('min-width: 44px')
      expect(html2d).toContain('--kb-offset-2d')
      expect(html2d).toContain('image-rendering: pixelated')

      cliente.destruir()
    })
  })
})
