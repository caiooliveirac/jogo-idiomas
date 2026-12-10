// Testes ponta a ponta headless (sem navegador, zero console.error/console.warn) do cliente /jogo/3d/:
// - Rota A (devolver ao Eoin): Connolly -> mala -> Ciarán -> exterior -> ponte -> Liffey Lantern -> Maeve -> Eoin -> pós-mala -> sumiço da mala na cena 3D e colisão/BFS
// - Rota B (Achados e Perdidos com Ciarán): mala -> Ciarán -> Lost and Found -> nome -> pós-mala -> sumiço imediato da mala
// - Controles e UI: teclado (WASD/Setas/Enter/Espaço/Esc/C), toque via raycast 3D + marcador 3D + BFS, D-pad oculto em painéis, níveis A1/A2/B1, Caderno, persistência isolada e Reiniciar cena.

import * as THREE from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MAPA_2D, type ArmazenamentoTexto } from '../cliente2d/ponte2d.ts'
import {
  CHAVE_STORAGE_3D,
  DURACAO_FADE_PORTAL_3D_MS,
  DURACAO_PASSO_3D_MS,
  montarCliente3D,
  type Cliente3DHandle,
} from './main.ts'
import type { Renderer3DMinimo } from './render3d.ts'

// ============================================================================
// AMBIENTE HEADLESS (DOM + RENDERER STUB + STORAGE EM MEMÓRIA)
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

class FakeEl {
  readonly tagName: string
  readonly namespaceURI: string | null
  id = ''
  hidden = false
  disabled = false
  type = ''
  value = ''
  autocomplete = ''
  placeholder = ''
  width = 800
  height = 600
  clientWidth = 800
  clientHeight = 600
  dataset: Record<string, string> = {}
  classList = new FakeClassList()
  attributes = new Map<string, string>()
  children: FakeEl[] = []
  parentNode: FakeEl | null = null
  ownerDocument: FakeDoc | null = null
  styleProps = new Map<string, string>()
  style = {
    setProperty: (k: string, v: string) => { this.styleProps.set(k, v) },
    getPropertyValue: (k: string) => this.styleProps.get(k) ?? '',
  }
  private _text = ''
  private listeners = new Map<string, Set<Listener>>()

  constructor(tag: string, doc: FakeDoc | null = null, ns: string | null = null) {
    this.tagName = ns ? tag : tag.toUpperCase()
    this.ownerDocument = doc
    this.namespaceURI = ns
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

  blur() {}

  getBoundingClientRect() {
    return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }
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
  innerWidth = 800
  innerHeight = 600
  devicePixelRatio = 2
  private listeners = new Map<string, Set<Listener>>()
  visualViewport = {
    height: 600,
    offsetTop: 0,
    addEventListener: () => {},
    removeEventListener: () => {},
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

  setTimeout(fn: () => void, ms: number) {
    return setTimeout(fn, ms)
  }

  clearTimeout(id: ReturnType<typeof setTimeout>) {
    clearTimeout(id)
  }
}

class FakeDoc {
  body: FakeEl
  defaultView: FakeWin
  hidden = false
  readyState = 'complete'
  private listeners = new Map<string, Set<Listener>>()

  constructor(win: FakeWin) {
    this.defaultView = win
    this.body = new FakeEl('body', this)
  }

  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this)
  }

  createElementNS(ns: string, tag: string): FakeEl {
    return new FakeEl(tag, this, ns)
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
}

interface StorageMemoria extends ArmazenamentoTexto {
  readonly dados: Map<string, string>
}

function criarStorageMemoria(): StorageMemoria {
  const dados = new Map<string, string>()
  return {
    dados,
    getItem: key => dados.get(key) ?? null,
    setItem: (key, value) => { dados.set(key, value) },
    removeItem: key => { dados.delete(key) },
  }
}

interface StubRendererControle {
  readonly renderer: Renderer3DMinimo
  chamadasRender: number
  chamadasDispose: number
  ultimaCena: THREE.Scene | null
  ultimaCamera: THREE.Camera | null
}

function criarRendererStub(): StubRendererControle {
  const controle: StubRendererControle = {
    chamadasRender: 0,
    chamadasDispose: 0,
    ultimaCena: null,
    ultimaCamera: null,
    renderer: {
      shadowMap: { enabled: false, type: THREE.BasicShadowMap },
      outputColorSpace: THREE.SRGBColorSpace,
      toneMapping: THREE.NoToneMapping,
      toneMappingExposure: 1,
      setPixelRatio() {},
      getPixelRatio: () => 2,
      setSize() {},
      setClearColor() {},
      render(scene: THREE.Scene, camera: THREE.Camera) {
        controle.chamadasRender++
        controle.ultimaCena = scene
        controle.ultimaCamera = camera
      },
      dispose() {
        controle.chamadasDispose++
      },
    },
  }
  return controle
}

interface Ambiente3DTeste {
  readonly cliente: Cliente3DHandle
  readonly doc: FakeDoc
  readonly win: FakeWin
  readonly storage: StorageMemoria
  readonly stub: StubRendererControle
  tocar: (x: number, y: number, maxPassos?: number) => Promise<void>
  falar: (texto: string) => Promise<void>
  fechar: () => void
  obterObjetoCena: (nome: string) => THREE.Object3D | null
}

async function drenarMicrotarefas(rodadas = 12): Promise<void> {
  for (let i = 0; i < rodadas; i++) {
    await Promise.resolve()
  }
}

function concluirCaminhoToque3D(cliente: Cliente3DHandle, maxPassos = 60): void {
  const mapaInicial = cliente.obterJogador().mapa
  for (let i = 0; i < maxPassos * 2; i++) {
    cliente.avancarTempo(DURACAO_PASSO_3D_MS + 10)
    if (cliente.obterJogador().mapa !== mapaInicial) break
    if (cliente.ui.estaBloqueandoMundo()) break
    if (!cliente.obterDestinoToque() && !cliente.obterJogador().andando) break
  }
  cliente.render.renderizarQuadro()
}

function criarAmbiente3D(opts: { storage?: StorageMemoria; forcarLocal?: boolean } = {}): Ambiente3DTeste {
  const win = new FakeWin()
  const doc = new FakeDoc(win)
  const storage = opts.storage ?? criarStorageMemoria()
  const stub = criarRendererStub()

  // Replica a estrutura real de 3d/index.html
  const app = doc.createElement('main')
  app.id = 'app-3d'
  app.dataset.estado = 'carregando'
  const canvas = doc.createElement('canvas')
  canvas.id = 'canvas-3d'
  canvas.clientWidth = 800
  canvas.clientHeight = 600
  const controlesEl = doc.createElement('div')
  controlesEl.id = 'controles-3d'
  controlesEl.className = 'controles-3d'
  const boot = doc.createElement('section')
  boot.id = 'boot-3d'
  const bootStatus = doc.createElement('p')
  bootStatus.id = 'boot-3d-status'
  boot.appendChild(bootStatus)
  app.appendChild(canvas)
  app.appendChild(controlesEl)
  app.appendChild(boot)
  doc.body.appendChild(app)

  const cliente = montarCliente3D({
    doc: doc as unknown as Document,
    win: win as unknown as Window,
    criarRenderer: () => stub.renderer,
    iniciarLoop: false,
    sessaoOpcoes: {
      storage,
      forcarLocal: opts.forcarLocal ?? true,
    },
  })

  const tocar = async (x: number, y: number, maxPassos = 50) => {
    const plano = cliente.tocarNoTile(x, y)
    expect(plano, `deveria haver caminho até (${x}, ${y}) em ${cliente.obterJogador().mapa}`).not.toBeNull()
    concluirCaminhoToque3D(cliente, maxPassos)
    await drenarMicrotarefas()
  }

  const falar = async (texto: string) => {
    const input = doc.getElementById('dialogo-3d-input')!
    const form = doc.getElementById('dialogo-3d-form')!
    input.value = texto
    form.dispatch('submit')
    await drenarMicrotarefas()
    cliente.render.renderizarQuadro()
  }

  const fechar = () => {
    expect(cliente.ui.fecharPainelAtivo()).toBe(true)
    cliente.render.renderizarQuadro()
  }

  const obterObjetoCena = (nome: string): THREE.Object3D | null => {
    if (!stub.ultimaCena) return null
    let achado: THREE.Object3D | null = null
    stub.ultimaCena.traverse(obj => {
      if (obj.name === nome) achado = obj
    })
    return achado
  }

  return { cliente, doc, win, storage, stub, tocar, falar, fechar, obterObjetoCena }
}

// ============================================================================
// SUÍTE PONTA A PONTA DO CLIENTE /jogo/3d/
// ============================================================================

describe('fluxo ponta a ponta do cliente /jogo/3d/ (headless)', () => {
  let errSpy: ReturnType<typeof vi.spyOn>
  let warnSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    expect(errSpy, 'zero console.error durante a cena 3D').not.toHaveBeenCalled()
    expect(warnSpy, 'zero console.warn durante a cena 3D').not.toHaveBeenCalled()
    errSpy.mockRestore()
    warnSpy.mockRestore()
  })

  it('Rota A (devolver ao Eoin): Connolly -> mala -> Ciarán -> ponte -> pub -> Maeve -> Eoin -> pós-mala -> mala some da cena 3D e colisão', async () => {
    const amb = criarAmbiente3D()
    const { cliente, doc, obterObjetoCena, tocar, falar, fechar } = amb

    // Boot limpo e spawn exato em Connolly Station (6, 7) olhando norte
    expect(doc.getElementById('app-3d')!.dataset.estado).toBe('pronto')
    expect(doc.getElementById('boot-3d')!.hidden).toBe(true)
    expect(cliente.obterJogador()).toMatchObject({
      mapa: 'interior-connolly',
      x: 6,
      y: 7,
      direcao: 'norte',
    })
    expect(obterObjetoCena('objeto-mala-verde')?.visible).toBe(true)

    // 1. Inspecionar a mala verde na plataforma 2
    await tocar(10, 1)
    expect(cliente.ui.painelAtivo()).toBe('inspecao')
    expect(doc.getElementById('dialogo-3d-falas')!.textContent).toContain('E. D.')
    fechar()

    // 2. Falar com Ciarán através do balcão e escolher encontrar o dono
    await tocar(3, 5)
    expect(cliente.ui.painelAtivo()).toBe('dialogo')
    expect(cliente.ui.npcAtual()).toBe('ciaran')
    await falar('Can I help?')
    await falar('I can find the owner.')
    fechar()

    // 3. Sair pelo portal da estação para o exterior com fade e sem loop de portal
    await tocar(6, 10)
    expect(cliente.obterJogador().mapa).toBe('exterior')
    expect(cliente.obterOpacidadeFade()).toBeGreaterThan(0)
    expect(doc.getElementById('fade-3d')!.dataset.ativo).toBe('true')
    // Avança tempo além do fade: não dispara portal de volta (sem loop)
    cliente.avancarTempo(DURACAO_FADE_PORTAL_3D_MS + 40)
    expect(cliente.obterJogador().mapa).toBe('exterior')
    expect(cliente.obterOpacidadeFade()).toBe(0)
    expect(doc.getElementById('fade-3d')!.dataset.ativo).toBe('false')

    // 4. Atravessar a Ha'penny Bridge e entrar no The Liffey Lantern
    await tocar(5, 14, 70)
    expect(cliente.obterJogador().mapa).toBe('interior-lantern')
    expect(doc.getElementById('hud-3d-local')!.textContent).toContain('Liffey Lantern')

    // 5. Falar com Maeve sobre as iniciais E. D.
    await tocar(10, 2)
    expect(cliente.ui.npcAtual()).toBe('maeve')
    await falar('I found a green bag. Do you know E. D.?')
    fechar()

    // 6. Sair do pub, encontrar Eoin perto da ponte e devolver a mala
    const saidaPub = MAPA_2D.obterMapa('interior-lantern').portais[0]
    await tocar(saidaPub.x, saidaPub.y)
    expect(cliente.obterJogador().mapa).toBe('exterior')

    await tocar(8, 8, 60)
    expect(cliente.ui.npcAtual()).toBe('eoin')
    await falar('I found your green bag from Belfast at 10:15!')
    expect(cliente.sessao.obterEstado().estadoMala).toBe('resolvida')
    expect(cliente.sessao.obterEstado().desfechoMala).toBe('devolvida_eoin')

    // 7. Continuar conversando após a resolução (não encerra o diálogo)
    expect(cliente.ui.painelAtivo()).toBe('dialogo')
    await falar('Are you going to Howth on the DART too?')
    expect(cliente.sessao.obterObjetivo()).toContain('Cena concluída')
    fechar()

    // 8. Voltar a Connolly Station e confirmar sumiço físico da mala (cena 3D + colisão/BFS)
    const entradaEstacao = MAPA_2D.obterMapa('exterior').portais.find(p => p.destinoMapa === 'interior-connolly')!
    await tocar(entradaEstacao.x, entradaEstacao.y, 60)
    expect(cliente.obterJogador().mapa).toBe('interior-connolly')
    cliente.render.renderizarQuadro()
    expect(obterObjetoCena('objeto-mala-verde')?.visible).toBe(false)

    // Tile (10, 1) agora é livre na colisão/BFS e não dispara inspeção
    await tocar(10, 1)
    expect(cliente.ui.painelAtivo()).toBe('nenhum')
    expect(cliente.obterJogador()).toMatchObject({ mapa: 'interior-connolly', x: 10, y: 1 })

    cliente.destruir()
  })

  it('Rota B (Achados e Perdidos com Ciarán): inspeciona mala, registra, continua pós-mala e remove mala da plataforma', async () => {
    const amb = criarAmbiente3D()
    const { cliente, obterObjetoCena, tocar, falar, fechar } = amb

    await tocar(10, 1)
    expect(cliente.ui.painelAtivo()).toBe('inspecao')
    fechar()

    await tocar(3, 5)
    expect(cliente.ui.npcAtual()).toBe('ciaran')
    await falar('Can I help?')
    await falar('Lost and Found, please.')
    await falar('10:15')
    await falar('My name is Ana. Thank you!')

    expect(cliente.sessao.obterEstado().estadoMala).toBe('resolvida')
    expect(cliente.sessao.obterEstado().desfechoMala).toBe('registrada_ciaran')

    // Continuação pós-mala com Ciarán
    expect(cliente.ui.painelAtivo()).toBe('dialogo')
    await falar('Which platform goes to Howth?')
    expect(cliente.sessao.obterEstado().turnosTotais).toBeGreaterThanOrEqual(6)
    fechar()

    // Mala verde desapareceu tanto na cena 3D quanto na colisão/BFS
    cliente.render.renderizarQuadro()
    expect(obterObjetoCena('objeto-mala-verde')?.visible).toBe(false)
    await tocar(10, 1)
    expect(cliente.ui.painelAtivo()).toBe('nenhum')
    expect(cliente.obterJogador()).toMatchObject({ mapa: 'interior-connolly', x: 10, y: 1 })

    cliente.destruir()
  })

  it('controles de teclado (WASD/Setas/Enter/Esc/C), toque com raycast 3D + marcador, D-pad oculto, níveis, Caderno, persistência isolada e Reiniciar cena', async () => {
    const storage = criarStorageMemoria()
    const amb = criarAmbiente3D({ storage })
    const { cliente, doc, win, obterObjetoCena, tocar, falar } = amb

    // 1. Movimento por teclado (WASD e Setas) com interpolação suave
    const posInicial = cliente.obterJogador()
    win.dispatch('keydown', { key: 'ArrowUp' })
    cliente.avancarTempo(20)
    expect(cliente.obterJogador()).toMatchObject({ x: posInicial.x, y: posInicial.y - 1, andando: true })
    expect(cliente.obterJogador().progressoPasso).toBeLessThan(1)
    cliente.avancarTempo(DURACAO_PASSO_3D_MS)
    win.dispatch('keyup', { key: 'ArrowUp' })
    expect(cliente.obterJogador().andando).toBe(false)

    win.dispatch('keydown', { key: 'd' })
    cliente.avancarTempo(20)
    cliente.avancarTempo(DURACAO_PASSO_3D_MS)
    win.dispatch('keyup', { key: 'd' })
    expect(cliente.obterJogador()).toMatchObject({ x: posInicial.x + 1, y: posInicial.y - 1, direcao: 'leste' })

    // 2. Toque no canvas via raycast 3D real (`telaParaTile`) e marcador 3D visível durante caminhada
    const planoToque = cliente.tocarNoTile(10, 1)
    expect(planoToque).not.toBeNull()
    expect(cliente.obterDestinoToque()).toEqual({ mapa: 'interior-connolly', x: 10, y: 1 })
    cliente.render.renderizarQuadro()
    expect(obterObjetoCena('indicador-destino-toque')?.visible).toBe(true)

    // Dispara também pointerdown direto no canvas (centro projeta para o tile atual do jogador via raycaster)
    const canvasFake = doc.getElementById('canvas-3d')!
    const tileCentro = cliente.render.telaParaTile(400, 300)
    expect(tileCentro).toEqual({ x: cliente.obterJogador().x, y: cliente.obterJogador().y })
    canvasFake.dispatch('pointerdown', { button: 0, clientX: 400, clientY: 300 })

    // 3. Aproxima da mala e usa Enter para interagir; D-pad fica oculto durante inspeção e reaparece no Esc
    await tocar(10, 1)
    expect(cliente.ui.painelAtivo()).toBe('inspecao')
    const controlesEl = doc.getElementById('controles-3d')!
    expect(controlesEl.hidden).toBe(true)
    win.dispatch('keydown', { key: 'Escape' })
    expect(cliente.ui.painelAtivo()).toBe('nenhum')
    expect(controlesEl.hidden).toBe(false)

    // Interação por tecla Enter ao lado da mala
    win.dispatch('keydown', { key: 'Enter' })
    await drenarMicrotarefas()
    expect(cliente.ui.painelAtivo()).toBe('inspecao')
    win.dispatch('keydown', { key: 'Escape' })
    expect(cliente.ui.painelAtivo()).toBe('nenhum')

    // 4. Troca de nível A1 -> A2 -> B1 na HUD
    const botoesNivel = doc.body.findAllByClass('hud-3d-nivel-btn')
    const btnA2 = botoesNivel.find(b => b.dataset.nivel === 'A2')!
    const btnB1 = botoesNivel.find(b => b.dataset.nivel === 'B1')!
    btnA2.click()
    expect(cliente.sessao.obterEstado().nivel).toBe('A2')
    expect(btnA2.getAttribute('aria-pressed')).toBe('true')
    btnB1.click()
    expect(cliente.sessao.obterEstado().nivel).toBe('B1')
    expect(btnB1.getAttribute('aria-pressed')).toBe('true')

    // 5. Fala com Ciarán, conclui Rota B para testar Caderno, persistência e reinício
    await tocar(3, 5)
    expect(controlesEl.hidden).toBe(true)
    await falar('Can I help?')
    await falar('Lost and Found, please.')
    await falar('10:15')
    await falar('My name is Caio. Thank you!')
    expect(cliente.sessao.obterEstado().estadoMala).toBe('resolvida')
    win.dispatch('keydown', { key: 'Escape' })
    expect(cliente.ui.painelAtivo()).toBe('nenhum')
    expect(controlesEl.hidden).toBe(false)

    // 6. Tecla C abre o Caderno (oculta D-pad), lista vocabulário aprendido e Esc fecha
    win.dispatch('keydown', { key: 'c' })
    expect(cliente.ui.painelAtivo()).toBe('caderno')
    expect(controlesEl.hidden).toBe(true)
    const corpoCaderno = doc.getElementById('caderno-3d-corpo')!.textContent
    expect(corpoCaderno).toContain('green bag')
    expect(corpoCaderno).toContain('luggage tag')
    win.dispatch('keydown', { key: 'Escape' })
    expect(cliente.ui.painelAtivo()).toBe('nenhum')
    expect(controlesEl.hidden).toBe(false)

    // 7. Persistência isolada sob `jogo-idiomas-3d-dublin-v1` (zero colisão com 2D)
    expect(storage.getItem(CHAVE_STORAGE_3D)).toBeTruthy()
    expect(storage.getItem('jogo-idiomas-2d-dublin-v1')).toBeNull()

    cliente.destruir()

    // Nova instância com o mesmo storage restaura estado resolvido, nível B1 e vocabulário
    const ambRestaurado = criarAmbiente3D({ storage })
    expect(ambRestaurado.cliente.sessao.obterEstado().nivel).toBe('B1')
    expect(ambRestaurado.cliente.sessao.obterEstado().estadoMala).toBe('resolvida')
    expect(ambRestaurado.obterObjetoCena('objeto-mala-verde')?.visible).toBe(false)

    // 8. Reiniciar cena pelo botão do Caderno restaura mala (3D + colisão) e spawn inicial
    ambRestaurado.doc.getElementById('btn-caderno-3d')!.click()
    expect(ambRestaurado.cliente.ui.painelAtivo()).toBe('caderno')
    ambRestaurado.doc.getElementById('btn-reiniciar-3d')!.click()
    expect(ambRestaurado.cliente.ui.painelAtivo()).toBe('nenhum')
    expect(ambRestaurado.cliente.sessao.obterEstado().estadoMala).toBe('inicio')
    expect(ambRestaurado.cliente.obterJogador()).toMatchObject({
      mapa: 'interior-connolly',
      x: 6,
      y: 7,
      direcao: 'norte',
    })
    expect(ambRestaurado.obterObjetoCena('objeto-mala-verde')?.visible).toBe(true)

    ambRestaurado.cliente.destruir()
  })
})
