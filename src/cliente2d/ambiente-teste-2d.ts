// DOM mínimo, sem navegador, para executar o ponto de entrada real do cliente.
import { montarCliente2D, type Cliente2DHandle } from './main.ts'
import { criarSessao2d, type ArmazenamentoTexto } from './ponte2d.ts'
import { DURACAO_PASSO_MS } from './render2d.ts'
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

export function criarFakeCtx(): FakeCtx2D {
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

export function criarAmbienteTeste2D(opts: {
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
export function concluirCaminhoToque(cliente: Cliente2DHandle, maxPassos = 40) {
  for (let i = 0; i < maxPassos; i++) {
    cliente.avancarTempo(16)
    cliente.avancarTempo(DURACAO_PASSO_MS + 10)
  }
}

export async function drenarMicrotarefas() {
  await Promise.resolve()
  await Promise.resolve()
  await new Promise(resolve => setTimeout(resolve, 0))
}

