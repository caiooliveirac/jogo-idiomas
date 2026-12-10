// Testes headless da interface 3D sobreposta (/jogo/3d/), retratos chibi SVG e 3d/index.html.
// Executa em DOM mínimo simulado sem navegador, verificando zero erros/avisos de console.

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  EstadoSessao2D,
  InfoMala2D,
  NpcId2D,
  PlacaNoMapa,
  ResumoCaderno2D,
  TurnoConversa2D,
} from '../cliente2d/ponte2d.ts'
import type { Level } from '../core/types.ts'
import type { Caderno } from '../core/conversa/caderno.ts'
import type { ResultadoTurno } from '../core/conversa/tipos.ts'
import {
  LICENCA_RETRATOS_3D,
  METADADOS_RETRATOS_3D,
  NPCS_RETRATOS_3D,
  criarElementoRetratoChibi,
  obterCorDestaqueNpc,
  obterMetaRetratoNpc,
  obterRetratoChibiSvg,
} from './retratos.ts'
import { calcularDeslocamentoTeclado, criarUI3D, type PainelAtivo3D } from './ui3d.ts'

// ============================================================================
// FAKE DOM LEVE (SEM NAVEGADOR) COM SUPORTE A SVG NAMESPACE E VISUALVIEWPORT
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

class FakeNode {
  readonly tagName: string
  readonly namespaceURI: string | null
  id = ''
  hidden = false
  disabled = false
  type = ''
  value = ''
  autocomplete = ''
  placeholder = ''
  dataset: Record<string, string> = {}
  classList = new FakeClassList()
  attributes = new Map<string, string>()
  children: FakeNode[] = []
  parentNode: FakeNode | null = null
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

  get childNodes(): FakeNode[] { return this.children }
  get firstChild(): FakeNode | null { return this.children[0] ?? null }

  get textContent(): string {
    if (this.children.length === 0) return this._text
    return this._text + this.children.map(c => c.textContent).join('')
  }
  set textContent(v: string) {
    this._text = v
    this.children = []
  }

  appendChild<T extends FakeNode>(child: T): T {
    child.parentNode = this
    this.children.push(child)
    return child
  }

  removeChild<T extends FakeNode>(child: T): T {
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

  findById(id: string): FakeNode | null {
    if (this.id === id) return this
    for (const c of this.children) {
      const hit = c.findById(id)
      if (hit) return hit
    }
    return null
  }

  findAllByClass(cls: string): FakeNode[] {
    const out: FakeNode[] = []
    if (this.classList.contains(cls)) out.push(this)
    for (const c of this.children) out.push(...c.findAllByClass(cls))
    return out
  }

  findAllByTag(tag: string): FakeNode[] {
    const alvo = tag.toLowerCase()
    const out: FakeNode[] = []
    if (this.tagName.toLowerCase() === alvo) out.push(this)
    for (const c of this.children) out.push(...c.findAllByTag(tag))
    return out
  }
}

class FakeWin {
  innerWidth = 390
  innerHeight = 844
  private vvListeners = new Map<string, Set<Listener>>()
  private nextTimerId = 1
  timers = new Map<number, { fn: () => void; ms: number }>()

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

  setTimeout = (fn: () => void, ms: number): ReturnType<typeof setTimeout> => {
    const id = this.nextTimerId++
    this.timers.set(id, { fn, ms })
    return id as unknown as ReturnType<typeof setTimeout>
  }

  clearTimeout = (id: ReturnType<typeof setTimeout>): void => {
    this.timers.delete(id as unknown as number)
  }

  executarTodosTimers() {
    const pendentes = [...this.timers.entries()]
    this.timers.clear()
    for (const [, t] of pendentes) t.fn()
  }
}

class FakeDoc {
  readonly body: FakeNode
  readonly defaultView: FakeWin

  constructor(win = new FakeWin()) {
    this.defaultView = win
    this.body = new FakeNode('body', this)
  }

  createElement(tag: string): FakeNode {
    return new FakeNode(tag, this, null)
  }

  createElementNS(ns: string, tag: string): FakeNode {
    return new FakeNode(tag, this, ns)
  }

  getElementById(id: string): FakeNode | null {
    return this.body.findById(id)
  }
}

// ============================================================================
// FIXTURES DE ESTADO, TURNO E CADERNO
// ============================================================================

function estadoExemplo(parcial: Partial<EstadoSessao2D> = {}): EstadoSessao2D {
  return {
    nivel: 'A1',
    modo: 'local',
    estadoMala: 'inicio',
    desfechoMala: null,
    turnosTotais: 0,
    custoUsdTotal: 0,
    totalPalavrasAprendidas: 0,
    npcsConversados: [],
    ...parcial,
  }
}

function turnoExemplo(parcial: Partial<TurnoConversa2D> = {}): TurnoConversa2D {
  return {
    npcId: 'ciaran',
    npcNome: 'Ciarán',
    npcPapel: 'Balcão · Achados e Perdidos',
    falas: [
      { orig: 'Good morning! Can I help you?', rom: '', pt: 'Bom dia! Posso ajudar você?' },
      { orig: 'Someone left a green bag on Platform 2.', rom: '', pt: 'Alguém deixou uma mala verde na Plataforma 2.' },
    ],
    sugestoes: [
      { orig: 'Can I help find the owner?', rom: '', pt: 'Posso ajudar a encontrar o dono?' },
      { orig: 'Where is the green bag?', rom: '', pt: 'Onde está a mala verde?' },
      { orig: 'What is on the label?', rom: '', pt: 'O que há na etiqueta?' },
    ],
    notas: [
      {
        tipo: 'ensino',
        titulo: 'Outra forma de dizer',
        orig: 'Lost and Found',
        pt: 'Achados e Perdidos',
        detalhe: 'Expressão comum em estações de trem na Irlanda.',
      },
      {
        tipo: 'reformulacao',
        titulo: 'Forma mais natural',
        orig: 'I found a green bag on Platform 2.',
        pt: 'Encontrei uma mala verde na Plataforma 2.',
        detalhe: '',
      },
      {
        tipo: 'correcao',
        titulo: 'Correção',
        orig: 'Can I help you?',
        pt: 'Posso ajudar?',
        detalhe: 'Após "can", o verbo vai sem "to".',
      },
    ],
    origem: 'local',
    custoUsd: 0,
    resolveuMalaAgora: false,
    estadoMala: 'investigando',
    resultado: {} as ResultadoTurno,
    ...parcial,
  }
}

function cadernoExemplo(parcial: Partial<ResumoCaderno2D> = {}): ResumoCaderno2D {
  return {
    estadoMala: 'investigando',
    desfechoMala: null,
    resumoCena: 'Pergunte a Maeve ou Aoife sobre a etiqueta E. D.',
    modo: 'local',
    turnosTotais: 3,
    custoUsdTotal: 0,
    totalAprendidas: 2,
    vocabulario: [
      {
        id: 'en-green-bag',
        termo: 'green bag',
        pt: 'mala verde',
        nivel: 'recuperado',
        nivelRotulo: 'Usado sem cola',
        contexto: 'I found a green bag on Platform 2.',
        daCenaMala: true,
      },
      {
        id: 'en-platform',
        termo: 'platform',
        pt: 'plataforma',
        nivel: 'visto',
        nivelRotulo: 'Visto em cena',
        contexto: 'The 10:15 Belfast train arrived at Platform 2.',
        daCenaMala: true,
      },
    ],
    dicas: [
      {
        frase: 'Excuse me, could you help me?',
        nota: 'Forma educada para abordar alguém em Dublin.',
      },
    ],
    erros: [
      {
        disse: 'I can to help',
        natural: 'I can help',
        pt: 'Eu posso ajudar',
        porque: 'Verbos modais como "can" não levam "to" antes do verbo principal.',
        tipo: 'gramatica',
      },
    ],
    cadernoBruto: {} as Caderno,
    ...parcial,
  }
}

async function drenar() {
  await Promise.resolve()
  await Promise.resolve()
}

// ============================================================================
// SUÍTE DE TESTES
// ============================================================================

describe('interface 3D (/jogo/3d/), retratos chibi e página HTML', () => {
  let spyError: ReturnType<typeof vi.spyOn>
  let spyWarn: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    spyError = vi.spyOn(console, 'error').mockImplementation(() => {})
    spyWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    expect(spyError).not.toHaveBeenCalled()
    expect(spyWarn).not.toHaveBeenCalled()
    spyError.mockRestore()
    spyWarn.mockRestore()
  })

  it('gera retratos chibi SVG 100% originais, válidos e distintos para os 6 moradores', () => {
    expect(LICENCA_RETRATOS_3D).toBe('CC0-1.0')
    expect(NPCS_RETRATOS_3D).toEqual(['ciaran', 'aoife', 'niamh', 'maeve', 'eoin', 'seamus'])

    const svgs = new Set<string>()
    const cores = new Set<string>()
    const doc = new FakeDoc()

    for (const id of NPCS_RETRATOS_3D) {
      const svg = obterRetratoChibiSvg(id)
      expect(svg.startsWith('<svg ')).toBe(true)
      expect(svg.endsWith('</svg>')).toBe(true)
      expect(svg).toContain('viewBox="0 0 96 96"')
      expect(svg).toContain(`data-retrato-npc="${id}"`)
      expect(svg).not.toContain('<script')
      svgs.add(svg)

      const cor = obterCorDestaqueNpc(id)
      expect(cor).toMatch(/^#[0-9a-f]{6}$/i)
      cores.add(cor)

      const meta = obterMetaRetratoNpc(id)
      expect(meta).toEqual(METADADOS_RETRATOS_3D[id])
      expect(meta.descricao.length).toBeGreaterThan(20)

      const el = criarElementoRetratoChibi(doc as unknown as Document, id) as unknown as FakeNode
      expect(el.tagName).toBe('svg')
      expect(el.namespaceURI).toBe('http://www.w3.org/2000/svg')
      expect(el.getAttribute('data-retrato-npc')).toBe(id)
      expect(el.children.length).toBeGreaterThan(10)
    }

    // Fallback seguro quando o Document headless não implementa createElementNS
    const docSemNs = { createElement: (tag: string) => new FakeNode(tag, null, null) }
    const fallbackEl = criarElementoRetratoChibi(docSemNs as unknown as Document, 'aoife') as unknown as FakeNode
    expect(fallbackEl.getAttribute('data-retrato-npc')).toBe('aoife')
    expect(fallbackEl.children.length).toBeGreaterThan(10)

    expect(svgs.size).toBe(6)
    expect(cores.size).toBe(6)
  })

  it('atualiza HUD completo (local, objetivo, A1/A2/B1, Local/Online, contador e destaque de palavra nova)', () => {
    const win = new FakeWin()
    const doc = new FakeDoc(win)
    const raiz = doc.createElement('main')
    doc.body.appendChild(raiz)

    const niveisEscolhidos: Level[] = []
    const ui = criarUI3D({
      raiz: raiz as unknown as HTMLElement,
      doc: doc as unknown as Document,
      win: win as unknown as Window,
      aoMudarNivel: nv => niveisEscolhidos.push(nv),
      aoEnviarFala: async () => turnoExemplo(),
      aoAbrirCaderno: () => cadernoExemplo({ totalAprendidas: 3 }),
      aoReiniciarCena: () => {},
    })

    ui.atualizarHud('The Liffey Lantern', 'Pergunte a Aoife sobre a mala', estadoExemplo({
      nivel: 'A2',
      modo: 'online',
      totalPalavrasAprendidas: 0,
    }))

    expect(doc.getElementById('hud-3d-local')!.textContent).toBe('The Liffey Lantern')
    expect(doc.getElementById('hud-3d-objetivo')!.textContent).toBe('Pergunte a Aoife sobre a mala')
    expect(doc.getElementById('hud-3d-modo')!.textContent).toBe('Online')
    expect(doc.getElementById('hud-3d-modo')!.dataset.modo).toBe('online')
    expect(doc.getElementById('hud-3d-caderno-cont')!.textContent).toBe('0')

    const btnCaderno = doc.getElementById('btn-caderno-3d')!
    expect(btnCaderno.dataset.novas).toBe('false')
    expect(btnCaderno.dataset.destaque).toBe('false')

    const botoesNivel = raiz.findAllByClass('hud-3d-nivel-btn')
    expect(botoesNivel.map(b => b.dataset.nivel)).toEqual(['A1', 'A2', 'B1'])
    expect(botoesNivel[1].getAttribute('aria-pressed')).toBe('true')
    expect(botoesNivel[1].classList.contains('ativo')).toBe(true)

    // Clicar em B1 dispara callback de nível
    botoesNivel[2].click()
    expect(niveisEscolhidos).toEqual(['B1'])

    // Ao surgir palavra nova, botão Caderno destaca e exibe indicador de novidade
    ui.atualizarHud('The Liffey Lantern', 'Fale com Eoin', estadoExemplo({
      nivel: 'B1',
      modo: 'local',
      totalPalavrasAprendidas: 3,
    }))
    expect(doc.getElementById('hud-3d-modo')!.textContent).toBe('Local')
    expect(doc.getElementById('hud-3d-caderno-cont')!.textContent).toBe('3')
    expect(btnCaderno.dataset.novas).toBe('true')
    expect(btnCaderno.dataset.destaque).toBe('true')
    expect(btnCaderno.classList.contains('pulsando')).toBe(true)
    expect(doc.getElementById('hud-3d-caderno-novo')!.hidden).toBe(false)

    // Ao abrir o Caderno, a novidade é considerada vista
    ui.abrirCaderno()
    expect(btnCaderno.dataset.novas).toBe('false')
    expect(doc.getElementById('hud-3d-caderno-novo')!.hidden).toBe(true)
    ui.fecharPainelAtivo()

    // Com a mala resolvida, Caderno mantém destaque
    ui.atualizarHud('Dublin', 'Cena concluída', estadoExemplo({
      estadoMala: 'resolvida',
      totalPalavrasAprendidas: 3,
    }))
    expect(btnCaderno.dataset.destaque).toBe('true')
    expect(btnCaderno.classList.contains('pulsando')).toBe(true)

    ui.destruir()
  })

  it('executa fluxo completo de diálogo: abertura, toggle PT, notas, chip, texto livre, erro, pós-mala e fechamento', async () => {
    const win = new FakeWin()
    const doc = new FakeDoc(win)
    const raiz = doc.createElement('main')
    doc.body.appendChild(raiz)

    const paineis: PainelAtivo3D[] = []
    const envios: { npcId: NpcId2D; texto: string; deSugestao: boolean }[] = []
    let modoErro = false

    const ui = criarUI3D({
      raiz: raiz as unknown as HTMLElement,
      doc: doc as unknown as Document,
      win: win as unknown as Window,
      aoMudarNivel: () => {},
      aoEnviarFala: async (npcId, texto, deSugestao) => {
        envios.push({ npcId, texto, deSugestao })
        if (modoErro) throw new Error('falha de rede simulada')
        if (texto.includes('Belfast')) {
          return turnoExemplo({
            npcId: 'eoin',
            npcNome: 'Eoin',
            npcPapel: 'Estudante · Perto do Liffey',
            falas: [{ orig: 'That is my green bag! Thank you so much!', rom: '', pt: 'Essa é a minha mala verde! Muito obrigado!' }],
            sugestoes: [{ orig: 'Are you going to Howth?', rom: '', pt: 'Você vai para Howth?' }],
            notas: [],
            resolveuMalaAgora: true,
            estadoMala: 'resolvida',
          })
        }
        return turnoExemplo({
          npcId,
          falas: [{ orig: 'Great, check the tag on Platform 2.', rom: '', pt: 'Ótimo, confira a etiqueta na Plataforma 2.' }],
        })
      },
      aoAbrirCaderno: () => cadernoExemplo({ estadoMala: 'resolvida' }),
      aoReiniciarCena: () => {},
      aoMudarEstadoPainel: p => paineis.push(p),
    })

    // 1) Abertura pendente bloqueia fechamento; falhaAbertura libera
    ui.abrirConversaNpc('ciaran', 'Ciarán', 'Balcão · Achados e Perdidos', null)
    expect(ui.painelAtivo()).toBe('dialogo')
    expect(ui.estaBloqueandoMundo()).toBe(true)
    expect(ui.npcAtual()).toBe('ciaran')
    expect(ui.fecharPainelAtivo()).toBe(false)
    ui.falhaAbertura()
    expect(ui.painelAtivo()).toBe('nenhum')
    expect(ui.estaBloqueandoMundo()).toBe(false)

    // 2) Abertura com turno: retrato chibi, cor de destaque, EN + PT e notas pedagógicas
    ui.abrirConversaNpc('ciaran', 'Ciarán', 'Balcão · Achados e Perdidos', turnoExemplo())
    const dialogo = doc.getElementById('dialogo-3d')!
    expect(dialogo.hidden).toBe(false)
    expect(dialogo.dataset.npc).toBe('ciaran')
    expect(dialogo.style.getPropertyValue('--cor-npc')).toBe(obterCorDestaqueNpc('ciaran'))
    const retratoSvg = doc.getElementById('dialogo-3d-retrato')!.firstChild!
    expect(retratoSvg.getAttribute('data-retrato-npc')).toBe('ciaran')

    expect(doc.getElementById('dialogo-3d-falas')!.textContent).toContain('Good morning! Can I help you?')
    expect(doc.getElementById('dialogo-3d-ensino')!.hidden).toBe(false)
    expect(raiz.findAllByClass('dialogo-3d-nota-ensino')).toHaveLength(1)
    expect(raiz.findAllByClass('dialogo-3d-nota-reformulacao')).toHaveLength(1)
    expect(raiz.findAllByClass('dialogo-3d-nota-correcao')).toHaveLength(1)

    // 3) Toggle de tradução PT alterna visibilidade em falas, notas e chips
    const btnPt = doc.getElementById('btn-traducao-3d')!
    expect(btnPt.textContent).toBe('Ocultar PT')
    expect(raiz.findAllByClass('dialogo-3d-pt').every(el => !el.hidden)).toBe(true)
    btnPt.click()
    expect(btnPt.textContent).toBe('Traduzir')
    expect(btnPt.getAttribute('aria-pressed')).toBe('false')
    expect(raiz.findAllByClass('dialogo-3d-pt').every(el => el.hidden)).toBe(true)
    expect(raiz.findAllByClass('dialogo-3d-nota-pt').every(el => el.hidden)).toBe(true)
    expect(raiz.findAllByClass('dialogo-3d-chip-pt').every(el => el.hidden)).toBe(true)
    btnPt.click()
    expect(raiz.findAllByClass('dialogo-3d-pt').every(el => !el.hidden)).toBe(true)

    // 4) Clique em chip de sugestão envia com deSugestao=true
    const chips = raiz.findAllByClass('dialogo-3d-chip')
    expect(chips).toHaveLength(3)
    chips[0].click()
    await drenar()
    expect(envios[0]).toEqual({ npcId: 'ciaran', texto: 'Can I help find the owner?', deSugestao: true })
    expect(doc.getElementById('dialogo-3d-falas')!.textContent).toContain('Platform 2')

    // 5) Erro no envio restaura texto no input e não trava o botão
    modoErro = true
    const input = doc.getElementById('dialogo-3d-input')!
    const form = doc.getElementById('dialogo-3d-form')!
    input.value = 'Hello there'
    form.dispatch('submit')
    await drenar()
    expect(input.value).toBe('Hello there')
    expect(doc.getElementById('btn-enviar-3d')!.disabled).toBe(false)
    expect(doc.getElementById('dialogo-3d-falas')!.textContent).toContain('Não foi possível enviar')

    // 6) Envio de texto livre que resolve a mala mantém conversa aberta e exibe faixa de sucesso
    modoErro = false
    input.value = 'I found your green bag from Belfast!'
    form.dispatch('submit')
    await drenar()
    expect(envios[2]).toEqual({
      npcId: 'ciaran',
      texto: 'I found your green bag from Belfast!',
      deSugestao: false,
    })
    expect(ui.painelAtivo()).toBe('dialogo')
    expect(ui.npcAtual()).toBe('eoin')
    expect(doc.getElementById('dialogo-3d-retrato')!.firstChild!.getAttribute('data-retrato-npc')).toBe('eoin')
    expect(doc.getElementById('dialogo-3d-selo-livre')!.hidden).toBe(false)
    expect(doc.getElementById('dialogo-3d-pos-resolucao')!.hidden).toBe(false)
    expect(doc.getElementById('dialogo-3d-pos-resolucao')!.dataset.recemResolvida).toBe('true')

    // Jogador continua praticando livremente após resolver a mala
    input.value = 'Are you going to Howth?'
    form.dispatch('submit')
    await drenar()
    expect(envios[3]).toEqual({ npcId: 'eoin', texto: 'Are you going to Howth?', deSugestao: false })
    expect(ui.painelAtivo()).toBe('dialogo')

    // Botão Abrir Caderno na faixa pós-resolução abre o Caderno direto
    doc.getElementById('btn-caderno-pos-3d')!.click()
    expect(ui.painelAtivo()).toBe('caderno')
    // Clique no backdrop do modal fecha o Caderno
    doc.getElementById('caderno-3d')!.click()
    expect(ui.painelAtivo()).toBe('nenhum')

    // Reabre e fecha via botão Fechar do diálogo
    ui.abrirConversaNpc('maeve', 'Maeve', 'Estudante · Trinity College', turnoExemplo({ npcId: 'maeve' }))
    expect(ui.painelAtivo()).toBe('dialogo')
    doc.getElementById('btn-fechar-dialogo-3d')!.click()
    expect(ui.painelAtivo()).toBe('nenhum')
    expect(dialogo.hidden).toBe(true)
    expect(paineis.at(-1)).toBe('nenhum')

    ui.destruir()
  })

  it('abre inspeção da mala verde e inspeção de placas ocultando controles de conversa', () => {
    const win = new FakeWin()
    const doc = new FakeDoc(win)
    const raiz = doc.createElement('main')
    doc.body.appendChild(raiz)

    const ui = criarUI3D({
      raiz: raiz as unknown as HTMLElement,
      doc: doc as unknown as Document,
      win: win as unknown as Window,
      aoMudarNivel: () => {},
      aoEnviarFala: async () => turnoExemplo(),
      aoAbrirCaderno: () => cadernoExemplo(),
      aoReiniciarCena: () => {},
    })

    const mala: InfoMala2D = {
      titulo: 'Mala verde',
      resumo: 'Esquecida na plataforma 2 de Connolly Station.',
      pistas: ['Etiqueta com iniciais "E. D."', 'Trem das 10:15 vindo de Belfast'],
      vocabulos: [
        { orig: 'green bag', pt: 'mala verde' },
        { orig: 'label', pt: 'etiqueta' },
      ],
      estadoMala: 'encontrada',
    }
    ui.abrirInspecaoMala(mala)

    expect(ui.painelAtivo()).toBe('inspecao')
    expect(ui.npcAtual()).toBeNull()
    expect(doc.getElementById('dialogo-3d-nome')!.textContent).toBe('Mala verde')
    expect(doc.getElementById('dialogo-3d-form')!.hidden).toBe(true)
    expect(doc.getElementById('dialogo-3d-chips')!.hidden).toBe(true)
    expect(doc.getElementById('btn-traducao-3d')!.hidden).toBe(true)
    expect(doc.getElementById('dialogo-3d-falas')!.textContent).toContain('E. D.')
    expect(doc.getElementById('dialogo-3d-ensino')!.hidden).toBe(false)
    expect(doc.getElementById('dialogo-3d-ensino')!.textContent).toContain('green bag (mala verde)')

    const placa: PlacaNoMapa = {
      id: 'placa-plataforma-2',
      x: 6,
      y: 4,
      titulo: 'Platform 2',
      texto: 'Platform 2 ↑ · Information & Lost and Found ←.',
    }
    ui.abrirInspecaoPlaca(placa)

    expect(ui.painelAtivo()).toBe('inspecao')
    expect(doc.getElementById('dialogo-3d-nome')!.textContent).toBe('Platform 2')
    expect(doc.getElementById('dialogo-3d-papel')!.textContent).toBe('Placa de Dublin')
    expect(doc.getElementById('dialogo-3d-falas')!.textContent).toContain('Lost and Found')
    expect(doc.getElementById('dialogo-3d-ensino')!.hidden).toBe(true)

    expect(ui.fecharPainelAtivo()).toBe(true)
    expect(ui.painelAtivo()).toBe('nenhum')
    ui.destruir()
  })

  it('renderiza o Caderno com resumo, vocabulário, dicas, erros e aciona Continuar e Reiniciar', () => {
    const win = new FakeWin()
    const doc = new FakeDoc(win)
    const raiz = doc.createElement('main')
    doc.body.appendChild(raiz)

    let reiniciou = 0
    const ui = criarUI3D({
      raiz: raiz as unknown as HTMLElement,
      doc: doc as unknown as Document,
      win: win as unknown as Window,
      aoMudarNivel: () => {},
      aoEnviarFala: async () => turnoExemplo(),
      aoAbrirCaderno: () => cadernoExemplo({ custoUsdTotal: 0.0025, modo: 'online' }),
      aoReiniciarCena: () => { reiniciou += 1 },
    })

    ui.abrirCaderno()
    expect(ui.painelAtivo()).toBe('caderno')
    const modal = doc.getElementById('caderno-3d')!
    expect(modal.hidden).toBe(false)

    const corpoTexto = doc.getElementById('caderno-3d-corpo')!.textContent
    expect(corpoTexto).toContain('Pergunte a Maeve ou Aoife')
    expect(corpoTexto).toContain('Custo: $0.0025')
    expect(corpoTexto).toContain('green bag')
    expect(corpoTexto).toContain('Usado sem cola')
    expect(corpoTexto).toContain('Excuse me, could you help me?')
    expect(corpoTexto).toContain('I can to help')
    expect(corpoTexto).toContain('I can help')

    // Botão Continuar explorando fecha o modal
    doc.getElementById('btn-continuar-3d')!.click()
    expect(ui.painelAtivo()).toBe('nenhum')
    expect(modal.hidden).toBe(true)

    // Sem erros corrigidos, mostra mensagem orientativa
    ui.abrirCaderno(cadernoExemplo({ erros: [] }))
    expect(doc.getElementById('caderno-3d-corpo')!.textContent).toContain('Nenhum erro corrigido ainda')

    // Botão Reiniciar cena aciona callback e fecha o modal
    doc.getElementById('btn-reiniciar-3d')!.click()
    expect(reiniciou).toBe(1)
    expect(ui.painelAtivo()).toBe('nenhum')

    ui.destruir()
  })

  it('controla fade de transição, aviso curto temporizado e deslocamento de teclado via visualViewport', () => {
    // Testes diretos de calcularDeslocamentoTeclado
    expect(calcularDeslocamentoTeclado(null)).toBe(0)
    expect(calcularDeslocamentoTeclado({} as Window)).toBe(0)
    expect(
      calcularDeslocamentoTeclado({
        innerHeight: 844,
        visualViewport: { height: 820, offsetTop: 0 },
      } as unknown as Window),
    ).toBe(0)
    expect(
      calcularDeslocamentoTeclado({
        innerHeight: 844,
        visualViewport: { height: 520, offsetTop: 20 },
      } as unknown as Window),
    ).toBe(304)

    const win = new FakeWin()
    const doc = new FakeDoc(win)
    const raiz = doc.createElement('main')
    doc.body.appendChild(raiz)

    const ui = criarUI3D({
      raiz: raiz as unknown as HTMLElement,
      doc: doc as unknown as Document,
      win: win as unknown as Window,
      aoMudarNivel: () => {},
      aoEnviarFala: async () => turnoExemplo(),
      aoAbrirCaderno: () => cadernoExemplo(),
      aoReiniciarCena: () => {},
    })

    // Fade clamp e atualização
    const fade = doc.getElementById('fade-3d')!
    ui.definirOpacidadeFade(0.65)
    expect(fade.style.getPropertyValue('opacity')).toBe('0.65')
    expect(fade.dataset.opacidade).toBe('0.650')
    expect(fade.dataset.ativo).toBe('true')

    ui.definirOpacidadeFade(2.5)
    expect(fade.style.getPropertyValue('opacity')).toBe('1')
    ui.definirOpacidadeFade(-0.4)
    expect(fade.style.getPropertyValue('opacity')).toBe('0')
    expect(fade.dataset.ativo).toBe('false')

    // Aviso curto exibido e ocultado ao fim do timer
    const aviso = doc.getElementById('aviso-3d')!
    expect(aviso.hidden).toBe(true)
    ui.mostrarAvisoCurto('Entrando em The Liffey Lantern…', 1500)
    expect(aviso.hidden).toBe(false)
    expect(aviso.textContent).toBe('Entrando em The Liffey Lantern…')
    expect(win.timers.size).toBe(1)

    win.executarTodosTimers()
    expect(aviso.hidden).toBe(true)

    // Aviso vazio limpa imediatamente um aviso ativo e cancela timer
    ui.mostrarAvisoCurto('Saindo para Dublin…', 2000)
    expect(aviso.hidden).toBe(false)
    ui.mostrarAvisoCurto('')
    expect(aviso.hidden).toBe(true)
    expect(win.timers.size).toBe(0)

    // Reação a resize do visualViewport atualiza --kb-offset-3d
    win.visualViewport.height = 510
    win.visualViewport.offsetTop = 10
    win.visualViewport.emit('resize')
    expect(raiz.style.getPropertyValue('--kb-offset-3d')).toBe('324px')

    win.visualViewport.height = 844
    win.visualViewport.offsetTop = 0
    win.visualViewport.emit('scroll')
    expect(raiz.style.getPropertyValue('--kb-offset-3d')).toBe('0px')

    // destruir() limpa nós do DOM e timers pendentes
    ui.mostrarAvisoCurto('Temporário', 2000)
    expect(win.timers.size).toBe(1)
    ui.destruir()
    expect(win.timers.size).toBe(0)
    expect(raiz.children).toHaveLength(0)
  })

  it('valida estaticamente 3d/index.html para mobile-first, canvas 3D, controles e script principal', () => {
    const htmlPath = resolve(import.meta.dirname, '../../3d/index.html')
    const html = readFileSync(htmlPath, 'utf8')

    expect(html).toContain('viewport-fit=cover')
    expect(html).toContain('100dvh')
    expect(html).toContain('touch-action: none')
    expect(html).toContain('id="app-3d"')
    expect(html).toContain('id="canvas-3d"')
    expect(html).toContain('id="controles-3d"')
    expect(html).toContain('id="boot-3d"')
    expect(html).toContain('<script type="module" src="../src/cliente3d/main.ts"></script>')

    // Compatibilidade de estilo com as classes geradas por criarControles2D (src/cliente2d/controles.ts)
    expect(html).toContain('.dpad-2d')
    expect(html).toContain('.dpad-btn')
    expect(html).toContain('.btn-acao-2d')
    expect(html).toContain('.acao-2d-wrap')
    expect(html).toContain('.acao-2d-legenda')

    // Estética moderna 3D sem pixel art nem fontes externas remotas
    expect(html).not.toContain('image-rendering: pixelated')
    expect(html).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr|unpkg\.com/i)
  })
})
