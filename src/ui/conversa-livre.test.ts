// Interface da conversa livre (sem navegador): camadas por idioma, folha de baixo mobile, barra única,
// sub-painel exclusivo, resposta em 1–2 toques como apoio e palavras tocáveis nos 6 idiomas.
import { ic } from './icones.ts'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  alternarSubpainel,
  MARCA_INTERROMPIDA,
  placeholderDe,
  renderBalaoHtml,
  renderBarraVozHtml,
  renderClFormHtml,
  renderFala,
  renderPerguntarCidadeHtml,
  renderSugestoesHtml,
  rotaConversaDaUrl,
  rotuloEstadoVoz,
  temRomanizacao,
  vozDe,
  TIMEOUT_CONVERSA_MS,
  type DepsConversaLivre,
} from './conversa-livre.ts'
import { criarTelemetria, moradoresParaTeste, normalizarVozes, renderPainelTesteHtml, type MetricaTurnoVoz } from './voz-metricas.ts'
import type { OpenVocabRequest } from './vocab.ts'
import type { Fala, PedidoTurno, RespostaNpc, ResultadoTurno } from '../core/conversa/tipos.ts'
import { world } from '../content/world.ts'
import { FICHAS, PERCURSOS } from '../content/conversa/index.ts'
import { curriculoDe } from '../content/curriculo/index.ts'
import { caderno } from '../core/conversa/caderno.ts'
import { emptyVocabStore } from '../core/vocab.ts'
import { askNpc, CANONICAL_KNOWLEDGE } from '../core/conhecimento.ts'
import { criarConta } from './conta.ts'

const tudo = { orig: true, rom: true, pt: true }
describe('conversa livre: camadas por idioma', () => {
  it('renderFala omite .cl-rom quando a romanização é vazia (alemão)', () => {
    const h = renderFala({ orig: 'Eine Brezel, bitte!', rom: '', pt: 'Um pretzel, por favor!' }, tudo, 'de')
    expect(h).not.toContain('cl-rom')
    expect(h).toContain('<span class="cl-orig" lang="de">Eine Brezel, bitte!</span>')
    expect(h).toContain('cl-pt')
  })
  it('japonês segue com as três camadas', () => {
    expect(renderFala({ orig: 'こんにちは', rom: 'Konnichiwa', pt: 'Olá' }, tudo, 'ja')).toContain('<span class="cl-rom">Konnichiwa</span>')
  })
  it('francês (#555): sem romanização, placeholder e voz fr-FR; renderFala sem .cl-rom', () => {
    expect(temRomanizacao('fr')).toBe(false)
    expect(vozDe('fr')).toBe('fr-FR')
    expect(placeholderDe('fr')).toBe('Escreva em francês ou português…')
    const h = renderFala({ orig: 'Un croissant, s’il vous plaît !', rom: '', pt: 'Um croissant, por favor!' }, tudo, 'fr')
    expect(h).not.toContain('cl-rom')
    expect(h).toContain('<span class="cl-orig" lang="fr">Un croissant, s’il vous plaît !</span>')
    expect(h).toContain('cl-pt')
  })
  it('alemão: sem botão de romanização, placeholder e voz de-DE; ja/zh/arz como antes', () => {
    expect(temRomanizacao('de')).toBe(false)
    expect(temRomanizacao('ja')).toBe(true)
    expect(placeholderDe('de')).toBe('Escreva em alemão ou português…')
    expect(placeholderDe('ja')).toBe('Escreva em japonês, romaji ou português…')
    expect(placeholderDe('arz')).toBe('Escreva em árabe egípcio, transliteração ou português…')
    expect(vozDe('de')).toBe('de-DE')
    expect(vozDe('ja')).toBe('ja-JP')
    expect(vozDe('zh')).toBe('zh-CN')
    expect(vozDe('arz')).toBe('ar-EG')
  })
  it('placeholder sem erro de português em nenhum idioma ("em no idioma" não existe)', () => {
    for (const lang of ['de', 'ja', 'zh', 'arz', 'ar', 'fr', 'xx']) {
      expect(placeholderDe(lang), lang).not.toMatch(/em no idioma/)
      expect(placeholderDe(lang), lang).toMatch(/^Escreva em .+ ou português…$/)
    }
    expect(placeholderDe('ar')).toBe('Escreva em árabe, transliteração ou português…')
    expect(placeholderDe('xx')).toBe('Escreva em outro idioma ou português…')
  })
})

describe('conversa livre: 🎤 e "Perguntar sobre a cidade" (#612)', () => {
  it('o formulário ganha 🎤 (idioma da cidade ou PT) sem mudar placeholder nem direção', () => {
    for (const lang of ['ja', 'zh', 'arz', 'de', 'fr']) {
      const html = renderClFormHtml(lang)
      expect(html).toContain(`placeholder="${placeholderDe(lang)}"`)
      expect(html).toContain('class="cl-mic alvo-toque" data-voz-mic aria-pressed="false"')
      expect(html).toContain('/<span lang="pt">PT</span>')
      expect(html).toContain(`<button type="submit" class="alvo-toque" aria-label="enviar">${ic('enviar')}</button>`)
    }
    expect(renderClFormHtml('arz')).toContain('lang="arz" dir="rtl"')
    const sem = renderClFormHtml('de', { suportado: false, idioma: 'alvo' })
    expect(sem).toContain('Voz indisponível neste navegador')
    expect(sem).not.toContain('cl-voz-idioma')
  })

  it('bloco retrátil com perguntas canônicas, escapando o perfil', () => {
    const html = renderPerguntarCidadeHtml({ npcId: 'k', npcName: '<b>x</b>', npcTone: 'calma', npcLimits: 'chá', lang: 'ja', level: 'A1', suggestions: [] }, true)
    expect(html).toContain('<details class="cl-perguntar" open>')
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;')
    expect(html).toContain('<b>Limites</b> chá')
    expect(html).toContain('class="npc-ask-mic alvo-toque"')
  })
})

describe('conversa por voz na tela existente (#678)', () => {
  it('barra de 1 toque: botão 🎙️ (alvo ≥ 44 px pela classe), estado vivo e instrução curta quando destacada', () => {
    const h = renderBarraVozHtml({ ativa: false, destaque: true, estado: 'parado', suportado: true })
    expect(h).toContain(`class="cl-voz-btn alvo-toque" aria-pressed="false">${ic('microfone-voz')} Conversa por voz</button>`)
    expect(h).toContain('cl-voz-destaque')
    expect(h).toContain('Toque uma vez e fale.')
    const ativa = renderBarraVozHtml({ ativa: true, destaque: false, estado: 'interrompido', suportado: true })
    expect(ativa).toContain(`aria-pressed="true">${ic('parar')} Parar voz`)
    expect(ativa).toContain('data-estado="interrompido"')
    expect(ativa).toContain('✋ interrompido')
    for (const e of ['ouvindo', 'pensando', 'falando', 'interrompido', 'texto'] as const) expect(rotuloEstadoVoz(e)).toMatch(new RegExp(e))
    expect(renderBarraVozHtml({ ativa: false, destaque: true, estado: 'parado', suportado: false })).toContain('indisponível')
  })
  it('balão endereçável por índice; a marca (interrompida) é discreta', () => {
    const h = renderBalaoHtml({ orig: 'Langsamer?', rom: '', pt: 'Mais devagar?' }, { orig: true, rom: false, pt: true }, 'de', 2)
    expect(h).toMatch(/^<p class="cl-balao" data-i="2"><button type="button" class="cl-ouvir alvo-toque" aria-label="ouvir"><svg class="ic" data-ic="som"/)
    expect(MARCA_INTERROMPIDA).toBe('<small class="cl-interrompida">(interrompida)</small>')
  })
  it('rota jogável: ?conversa=<npc> só com ficha na cidade; nível da URL ou A1; voz e teste', () => {
    const fichas = { hug: {}, lena: {} }
    expect(rotaConversaDaUrl(new URLSearchParams('cidade=freiburg&nivel=A1&conversa=lena&voz=1&teste=1'), fichas)).toEqual({ npc: 'lena', nivel: 'A1', voz: true, teste: true })
    expect(rotaConversaDaUrl(new URLSearchParams('cidade=freiburg&conversa=hug&voz=1'), fichas)).toEqual({ npc: 'hug', nivel: 'A1', voz: true, teste: false })
    expect(rotaConversaDaUrl(new URLSearchParams('conversa=hug&nivel=A2'), fichas)?.nivel).toBe('A2')
    expect(rotaConversaDaUrl(new URLSearchParams('conversa=hug&nivel=Z9'), fichas)?.nivel).toBe('A1')
    expect(rotaConversaDaUrl(new URLSearchParams('conversa=ninguem'), fichas)).toBeNull()
    expect(rotaConversaDaUrl(new URLSearchParams('conversa=toString'), fichas)).toBeNull()
    expect(rotaConversaDaUrl(new URLSearchParams('cidade=freiburg'), fichas)).toBeNull()
    // Frau Hug tem ficha em Freiburg: a URL de teste dela abre direto
    expect(rotaConversaDaUrl(new URLSearchParams('cidade=freiburg&nivel=A1&conversa=hug&voz=1&teste=1'), FICHAS.freiburg)?.npc).toBe('hug')
  })
  it('fechar a conversa (✕, Esc, troca de cidade, pagehide) encerra a sessão de voz', () => {
    const src = readFileSync(new URL('./conversa-livre.ts', import.meta.url), 'utf8')
    const corpo = src.slice(src.indexOf('function fechar() {'), src.indexOf("raiz.querySelector<HTMLButtonElement>('.cl-fechar')!.onclick = fechar"))
    expect(corpo).toContain('sessao?.encerrar()')
    expect(src).toMatch(/raiz\.addEventListener\('keydown', e => \{[\s\S]*Escape[\s\S]*else fechar\(\)/)
    const main = readFileSync(new URL('../main.ts', import.meta.url), 'utf8')
    expect(main).toMatch(/addEventListener\('pagehide'.*encerrarVoz/)
    expect(main).toMatch(/visibilitychange.*hidden.*encerrarVoz/)
  })
})

describe('painel ⏱️ Teste (#678)', () => {
  const m = (n: number, extra: Partial<MetricaTurnoVoz> = {}): MetricaTurnoVoz => ({
    turnoNumero: n, turnoId: `t${n}`, npc: 'lena', perfilAudio: 'alto-falante', interrompeuAnterior: false, origemStt: 'servidor', origemModelo: 'opus',
    origemAudio: 'tts', ancora: 'fim-fala', parteCortadaRegistradaComoOuvida: false, fimFalaParaInicioReproducaoMs: 1234.4, fimFalaParaBytesMs: 1180, ...extra,
  })
  it('telemetria: atualiza por turnoId e o relatório distingue bytes de reprodução e interrupção', () => {
    const t = criarTelemetria()
    t.registrar(m(1))
    t.registrar(m(1, { opusMs: 600 }))
    t.registrar(m(2, { inicioInterrupcaoParaCorteMs: 205, baloesCortados: 2 }))
    expect(t.lista()).toHaveLength(2)
    expect(t.lista()[0].opusMs).toBe(600)
    const r = t.relatorio('iPhone')
    expect(r).toContain('fim→som estimado 1234 ms (bytes 1180)')
    expect(r).toContain('INTERROMPIDO: início→corte 205 ms, 2 balão(ões) cortado(s)')
    expect(r).toContain('"parteCortadaRegistradaComoOuvida": false')
  })
  it('render: resumo, tabela, seletores de perfil e pausa, copiar, moradores e amostras', () => {
    const h = renderPainelTesteHtml({
      turnos: [m(1, { ancora: 'toque' }), m(2, { interrompeuAnterior: true, inicioInterrupcaoParaCorteMs: 190, baloesCortados: 2 })],
      perfil: 'fone', pausaMs: 1500, npcAtual: 'lena', cidade: 'freiburg',
      moradores: moradoresParaTeste({ nico: { id: 'nico', nome: 'Nico' }, hug: { id: 'hug', nome: 'Frau Hug' }, lena: { id: 'lena', nome: 'Lena' } }),
      vozes: normalizarVozes({ vozes: [{ npc: 'lena', nome: 'Lena', voiceId: 'b', candidatas: [{ nome: 'A', voiceId: 'a' }, { nome: 'B', voiceId: 'b' }], roteirizado: '/jogo/voz/lena-1.mp3' }] }),
    })
    expect(h).toContain('interrupção → corte <b class="vt-num">190 ms</b>')
    expect(h).toContain('data-vt-perfil="fone" aria-pressed="true"')
    expect(h).toContain('data-vt-pausa="1500" aria-pressed="true">1,5s')
    expect(h).toContain('>1,0s<')
    expect(h).toContain('>2,0s<')
    expect(h).toContain('data-vt-copiar')
    expect(h.indexOf('data-vt-npc="lena"')).toBeLessThan(h.indexOf('data-vt-npc="hug"'))
    expect(h.indexOf('data-vt-npc="hug"')).toBeLessThan(h.indexOf('data-vt-npc="nico"'))
    expect(h).toContain('vt-destaque" data-vt-npc="hug"')
    expect(h).toContain('🎧 Amostras de voz')
    expect(h).toContain('data-vt-amostra="lena" data-vt-cand="1"')
    expect(h).toContain('▶ B ✓')
    expect(h).toContain('data-vt-roteiro="/jogo/voz/lena-1.mp3"')
    expect(h).toContain('<tr class="vt-int">')
  })
  it('amostras indisponíveis não quebram o painel; vozes como mapa também são lidas', () => {
    const h = renderPainelTesteHtml({ turnos: [], perfil: 'alto-falante', pausaMs: 1000, npcAtual: 'hug', cidade: 'freiburg', moradores: [], vozes: null })
    expect(h).toContain('Amostras de voz indisponíveis agora.')
    expect(h).toContain('Toque em 🎙️ e fale.')
    expect(normalizarVozes({ vozes: { hug: { nome: 'Frau Hug', candidatas: [{ name: 'Bärbel' }] } } })).toEqual([
      { npc: 'hug', nome: 'Frau Hug', candidatas: [{ idx: 0, nome: 'Bärbel', voiceId: undefined, escolhida: false, nota: undefined }], roteirizado: undefined },
    ])
    expect(normalizarVozes(null)).toEqual([])
  })
})

describe('conversa livre offline (#657): sem rede não espera o servidor e preserva o progresso local', () => {
  const base = async (over: Partial<import('./conversa-livre.ts').DepsConversaLivre>) => {
    const { criarConversaLivre } = await import('./conversa-livre.ts')
    const { criarConta } = await import('./conta.ts')
    const { FICHAS_KYOTO, PERCURSO_JA } = await import('../content/conversa/kyoto.ts')
    const { curriculoDe } = await import('../content/curriculo/index.ts')
    const { emptyVocabStore } = await import('../core/vocab.ts')
    const mapa = new Map<string, string>()
    const armazenamento = { getItem: (k: string) => mapa.get(k) ?? null, setItem: (k: string, v: string) => { mapa.set(k, v) } }
    const conta = over.conta ?? criarConta({
      vocabLocal: () => emptyVocabStore(), aoVocabDaConta: () => {}, armazenamento,
      fetch: over.fetch, apiBase: over.apiBase, timeoutMs: over.timeoutMs, semRede: over.semRede, ponteDados: over.ponteDados ?? null,
    })
    const cl = criarConversaLivre({
      conta, fichas: FICHAS_KYOTO, percurso: PERCURSO_JA, itens: curriculoDe('ja')!.itens,
      nivel: () => 'A1', hora: () => 10, tJogo: () => Date.UTC(2026, 11, 7, 10), dinheiro: () => 1000, missao: () => '', revisar: () => [],
      aoResultado: () => {}, aoFechar: () => {},
      armazenamento, fabricaVoz: null, ponteDados: null, ...over,
    })
    return { cl, conta, mapa }
  }
  const ped = (turno: string, entrada: string) => ({ turno, cidade: 'kyoto', npc: 'haruto', entrada, nivel: 'A1' as const, hora: 10, tJogo: Date.UTC(2026, 11, 7, 10), dinheiro: 1000, missao: '', revisar: [], camadas: { rom: true, pt: true }, sugestoesMostradas: [] })

  it('navigator.onLine === false com o fetch do navegador: nenhuma chamada, turno local imediato e partida salva', async () => {
    const chamadas: string[] = []
    const original = globalThis.fetch
    globalThis.fetch = (async (u: string) => { chamadas.push(String(u)); return new Promise(() => {}) }) as typeof fetch
    const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: false, userAgent: 'teste' }, configurable: true })
    try {
      const { cl, mapa } = await base({})
      const t0 = Date.now()
      await cl.conectar()
      const r1 = await cl.turno(ped('t-off00001', ''))
      const r2 = await cl.turno(ped('t-off00002', 'konnichiwa'))
      expect(Date.now() - t0).toBeLessThan(2000)
      expect(chamadas).toEqual([])
      expect(r1.resposta.fala.length + r2.resposta.fala.length).toBeGreaterThan(0)
      const salvo = JSON.parse(mapa.get('jogo-idiomas:conversa') ?? 'null')
      expect(salvo).toBeTruthy()
      expect(JSON.stringify(salvo)).toContain('haruto')
      expect(JSON.parse(mapa.get('jogo-idiomas:conta') ?? 'null')?.partidaSuja).toBe(true)
      expect(Array.isArray(JSON.parse(mapa.get('jogo-idiomas:fila') ?? 'null'))).toBe(true)
      expect(Number(mapa.get('jogo-idiomas:dadosLocais:marca'))).toBeGreaterThan(0)
    } finally {
      globalThis.fetch = original
      if (nav) Object.defineProperty(globalThis, 'navigator', nav)
      else delete (globalThis as { navigator?: unknown }).navigator
    }
  })

  it('servidor que não responde: o tempo máximo aborta e a conversa segue local', async () => {
    let abortado = false
    const fetchPreso = ((_u: string, init?: RequestInit) => new Promise((_, rej) => {
      init?.signal?.addEventListener('abort', () => { abortado = true; rej(new Error('abort')) })
    })) as typeof fetch
    const { cl, mapa } = await base({ fetch: fetchPreso, timeoutMs: 20, apiBase: '/x/api/' })
    const r = await cl.turno(ped('t-lento0001', ''))
    expect(abortado).toBe(true)
    expect(r.resposta.fala.length).toBeGreaterThan(0)
    expect(mapa.get('jogo-idiomas:conversa')).toBeTruthy()
  })

  it('o tempo máximo padrão cobre um turno real do modelo (Opus leva 8–15 s; 5 s mandava tudo para o motor local)', () => {
    expect(TIMEOUT_CONVERSA_MS).toBeGreaterThanOrEqual(20_000)
  })

  it('fetch injetado (testes, app com rede) ignora navigator.onLine e usa a apiBase configurada', async () => {
    const urls: string[] = []
    const f = (async (u: string) => { urls.push(String(u)); return new Response('{}', { status: 500 }) }) as typeof fetch
    const { cl } = await base({ fetch: f, apiBase: '/outra/api/' })
    await cl.conectar()
    expect(urls).toEqual(['/outra/api/conta'])
  })
})

// ── Dublê enxuto de DOM/visualViewport para exercitar o controlador real sem navegador ──
const decodeHtml = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const VOID_TAGS = new Set(['input', 'br', 'hr', 'img', 'meta', 'link'])

class FakeEl {
  tagName: string
  id = ''
  className = ''
  hidden = false
  disabled = false
  value = ''
  title = ''
  scrollTop = 0
  scrollHeight = 0
  parent: FakeEl | null = null
  children: FakeEl[] = []
  attrs: Record<string, string> = {}
  dataset: Record<string, string> = {}
  styleProps: Record<string, string> = {}
  onclick: ((ev?: unknown) => unknown) | null = null
  onsubmit: ((ev: { preventDefault(): void }) => unknown) | null = null
  listeners: Record<string, Array<(ev: unknown) => unknown>> = {}
  focusCalls = 0
  scrollIntoViewCalls = 0
  private _text = ''

  constructor(tag: string) {
    this.tagName = tag.toUpperCase()
  }

  style = {
    setProperty: (k: string, v: string) => { this.styleProps[k] = v },
    getPropertyValue: (k: string) => this.styleProps[k] ?? '',
  }

  classList = {
    contains: (c: string) => this.className.split(/\s+/).includes(c),
    add: (c: string) => { if (!this.classList.contains(c)) this.className = `${this.className} ${c}`.trim() },
    remove: (c: string) => { this.className = this.className.split(/\s+/).filter(x => x && x !== c).join(' ') },
    toggle: (c: string, force?: boolean) => {
      const on = force ?? !this.classList.contains(c)
      if (on) this.classList.add(c)
      else this.classList.remove(c)
      return on
    },
  }

  setAttribute(name: string, val: string) {
    this.attrs[name] = val
    if (name === 'id') this.id = val
    else if (name === 'class') this.className = val
    else if (name === 'hidden') this.hidden = true
    else if (name === 'disabled') this.disabled = true
    else if (name === 'title') this.title = val
    else if (name === 'value') this.value = val
    else if (name.startsWith('data-')) {
      const key = name.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
      this.dataset[key] = val
    }
  }

  getAttribute(name: string): string | null {
    if (name === 'id') return this.id || null
    if (name === 'class') return this.className || null
    if (name === 'title') return this.title || null
    return this.attrs[name] ?? null
  }

  get textContent(): string {
    if (!this.children.length) return this._text
    return this._text + this.children.map(c => c.textContent).join('')
  }

  set textContent(v: string) {
    this.children = []
    this._text = v
  }

  set innerHTML(html: string) {
    this.children = []
    this._text = ''
    if (!html) return
    parseInto(this, html)
  }

  append(...nodes: FakeEl[]) {
    for (const n of nodes) {
      n.parent = this
      this.children.push(n)
    }
  }

  remove() {
    if (!this.parent) return
    this.parent.children = this.parent.children.filter(c => c !== this)
    this.parent = null
  }

  contains(other: unknown): boolean {
    if (other === this) return true
    return this.children.some(c => c.contains(other))
  }

  focus() {
    this.focusCalls++
  }

  scrollIntoView() {
    this.scrollIntoViewCalls++
  }

  addEventListener(type: string, fn: (ev: unknown) => unknown) {
    ;(this.listeners[type] ??= []).push(fn)
  }

  click() {
    this.onclick?.({ target: this, preventDefault() {}, stopPropagation() {} })
    for (const fn of this.listeners.click ?? []) fn({ target: this, preventDefault() {}, stopPropagation() {} })
  }

  requestSubmit() {
    const ev = { preventDefault() {}, stopPropagation() {} }
    this.onsubmit?.(ev)
    for (const fn of this.listeners.submit ?? []) fn(ev)
  }

  dispatchKey(key: string) {
    const ev = { key, preventDefault() {}, stopPropagation() {} }
    for (const fn of this.listeners.keydown ?? []) fn(ev)
  }

  matchesSimple(sel: string): boolean {
    let rest = sel.trim()
    const tagMatch = /^[a-z][a-z0-9-]*/i.exec(rest)
    if (tagMatch) {
      if (this.tagName !== tagMatch[0].toUpperCase()) return false
      rest = rest.slice(tagMatch[0].length)
    }
    const idMatch = /#([a-z0-9_-]+)/gi
    let m: RegExpExecArray | null
    while ((m = idMatch.exec(rest)) !== null) {
      if (this.id !== m[1]) return false
    }
    const clsMatch = /\.([a-z0-9_-]+)/gi
    while ((m = clsMatch.exec(rest)) !== null) {
      if (!this.classList.contains(m[1])) return false
    }
    const attrMatch = /\[([a-z0-9_-]+)(?:="([^"]*)")?\]/gi
    while ((m = attrMatch.exec(rest)) !== null) {
      const k = m[1], v = m[2]
      const actual = k === 'hidden' ? (this.hidden ? '' : undefined)
        : k.startsWith('data-') ? this.dataset[k.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())]
        : this.attrs[k]
      if (actual === undefined) return false
      if (v !== undefined && actual !== v) return false
    }
    return true
  }

  matchesChain(parts: string[]): boolean {
    if (!this.matchesSimple(parts[parts.length - 1])) return false
    if (parts.length === 1) return true
    let cur = this.parent
    let idx = parts.length - 2
    while (cur && idx >= 0) {
      if (cur.matchesSimple(parts[idx])) idx--
      cur = cur.parent
    }
    return idx < 0
  }

  querySelectorAll(selector: string): FakeEl[] {
    const groups = selector.split(',').map(s => s.trim().split(/\s+/).filter(Boolean))
    const out: FakeEl[] = []
    const walk = (n: FakeEl) => {
      for (const c of n.children) {
        if (groups.some(g => c.matchesChain(g))) out.push(c)
        walk(c)
      }
    }
    walk(this)
    return out
  }

  querySelector(selector: string): FakeEl | null {
    return this.querySelectorAll(selector)[0] ?? null
  }
}

function parseInto(root: FakeEl, html: string) {
  const stack: FakeEl[] = [root]
  const re = /<!--[\s\S]*?-->|<\/([a-z][a-z0-9-]*)\s*>|<([a-z][a-z0-9-]*)((?:\s+[^<>]*?)?)\s*(\/?)>|([^<]+)/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html)) !== null) {
    const top = stack[stack.length - 1]
    if (m[1]) {
      const closeTag = m[1].toUpperCase()
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tagName === closeTag) { stack.length = i; break }
      }
    } else if (m[2]) {
      const tag = m[2].toLowerCase()
      const el = new FakeEl(tag)
      const attrStr = m[3] ?? ''
      const attrRe = /([a-z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/gi
      let am: RegExpExecArray | null
      while ((am = attrRe.exec(attrStr)) !== null) {
        el.setAttribute(am[1], decodeHtml(am[2] ?? am[3] ?? ''))
      }
      top.append(el)
      if (!m[4] && !VOID_TAGS.has(tag)) stack.push(el)
    } else if (m[5]) {
      const text = decodeHtml(m[5])
      if (top.children.length === 0) top.textContent = (top.textContent || '') + text
      else {
        const span = new FakeEl('#text')
        span.textContent = text
        top.append(span)
      }
    }
  }
}

function isVisivel(el: FakeEl): boolean {
  let cur: FakeEl | null = el
  while (cur) {
    if (cur.hidden) return false
    cur = cur.parent
  }
  return true
}

function comDomFalso<T>(fn: (env: {
  body: FakeEl
  vv: { height: number; offsetTop: number; fire(ev: string): void; listeners: Record<string, Set<() => void>> }
  setActive(el: FakeEl | null): void
}) => Promise<T>): Promise<T> {
  const body = new FakeEl('body')
  let activeEl: FakeEl | null = null
  const vvListeners: Record<string, Set<() => void>> = {}
  const vv = {
    height: 844,
    offsetTop: 0,
    listeners: vvListeners,
    addEventListener: (t: string, cb: () => void) => { (vvListeners[t] ??= new Set()).add(cb) },
    removeEventListener: (t: string, cb: () => void) => { vvListeners[t]?.delete(cb) },
    fire: (t: string) => { for (const cb of vvListeners[t] ?? []) cb() },
  }
  const origDoc = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const origWin = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const origVV = Object.getOwnPropertyDescriptor(globalThis, 'visualViewport')
  Object.defineProperty(globalThis, 'document', {
    value: {
      body,
      createElement: (tag: string) => new FakeEl(tag),
      get activeElement() { return activeEl },
    },
    configurable: true,
  })
  Object.defineProperty(globalThis, 'window', { value: { innerHeight: 844 }, configurable: true })
  Object.defineProperty(globalThis, 'visualViewport', { value: vv, configurable: true })
  return fn({ body, vv, setActive: el => { activeEl = el } }).finally(() => {
    if (origDoc) Object.defineProperty(globalThis, 'document', origDoc)
    else delete (globalThis as { document?: unknown }).document
    if (origWin) Object.defineProperty(globalThis, 'window', origWin)
    else delete (globalThis as { window?: unknown }).window
    if (origVV) Object.defineProperty(globalThis, 'visualViewport', origVV)
    else delete (globalThis as { visualViewport?: unknown }).visualViewport
  })
}

async function montarConversaTeste(over: Partial<DepsConversaLivre> & { cidade?: keyof typeof FICHAS; respostaServidor?: (ped: PedidoTurno) => Partial<RespostaNpc> } = {}) {
  const { criarConversaLivre } = await import('./conversa-livre.ts')
  const cidade = over.cidade ?? 'freiburg'
  const cityContent = world.cities[cidade].content
  const lang = cityContent.lang
  const fichas = FICHAS[cidade]
  const percurso = PERCURSOS[lang]
  const itens = curriculoDe(lang)!.itens
  const mapa = new Map<string, string>()
  const armazenamento = { getItem: (k: string) => mapa.get(k) ?? null, setItem: (k: string, v: string) => { mapa.set(k, v) } }
  const pedidos: PedidoTurno[] = []
  const conta = criarConta({
    vocabLocal: () => emptyVocabStore(), aoVocabDaConta: () => {}, armazenamento,
    semRede: () => true, ponteDados: null,
  })
  const fetchMock: typeof fetch | undefined = over.respostaServidor
    ? (async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).endsWith('/conversa/turno')) {
        const ped = JSON.parse(String(init?.body ?? '{}')) as PedidoTurno
        pedidos.push(ped)
        const baseResp = over.respostaServidor!(ped)
        const { processarTurno } = await import('../core/conversa/turno.ts')
        const resultado: ResultadoTurno = await processarTurno(conta.partida(), ped, {
          fichas, percurso, itens, agora: Date.now(),
          modelo: async () => ({
            r: {
              fala: [{ orig: 'Hallo! Eine Brezel, bitte?', rom: '', pt: 'Olá! Um pretzel, por favor?' }],
              sentido: 'ok', entendeu: true, reformulacao: [], correcao: [], ensino: [],
              sugestoes: [
                { orig: 'Ohne Milch, bitte.', rom: '', pt: 'Sem leite, por favor.' },
                { orig: 'Eine Brezel, bitte!', rom: '', pt: 'Um pretzel, por favor!' },
                { orig: 'Danke!', rom: '', pt: 'Obrigado!' },
              ],
              lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'pedido', acao: 'nenhuma', item: '',
              ...baseResp,
            },
            m: { modelo: 'teste', latenciaMs: 10, entrada: 10, saida: 10, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' },
          }),
        })
        return new Response(JSON.stringify({ resultado }), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      return new Response('{}', { status: 200 })
    }) as typeof fetch
    : undefined
  // Com servidor falso, a conta conta como ligada (o transporte da #765 só manda o turno com conta).
  if (fetchMock) Object.assign(conta, { contaId: () => 'conta-teste', conectar: async () => true })

  const cl = criarConversaLivre({
    conta, fichas, percurso, itens,
    nivel: () => 'A1', hora: () => 10, tJogo: () => Date.UTC(2026, 11, 8, 10), dinheiro: () => 1000, missao: () => '', revisar: () => [],
    aoResultado: () => {}, aoFechar: () => {},
    armazenamento, fabricaVoz: null, ponteDados: null,
    lexicon: cityContent.lexicon,
    ...(fetchMock ? { fetch: fetchMock, semRede: () => false } : { semRede: () => true }),
    ...over,
  })
  return { cl, conta, pedidos, cityContent, fichas, percurso, itens }
}

describe('conversa livre (#753): folha de baixo, zero foco automático, sub-painel exclusivo, 1–2 toques e palavras tocáveis', () => {
  it('renderClFormHtml tem barra única com 💡, campo, 🎤 e ➤ todos com .alvo-toque, incluindo inglês (en)', () => {
    expect(temRomanizacao('en')).toBe(false)
    expect(vozDe('en')).toBe('en-IE')
    expect(placeholderDe('en')).toBe('Escreva em inglês ou português…')
    const html = renderClFormHtml('en')
    expect(html).toContain('class="cl-ajuda-btn alvo-toque"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('<input class="alvo-toque"')
    expect(html).toContain('class="cl-mic alvo-toque"')
    expect(html).toContain(`<button type="submit" class="alvo-toque" aria-label="enviar">${ic('enviar')}</button>`)
    expect(alternarSubpainel('nenhum', 'ajuda')).toBe('ajuda')
    expect(alternarSubpainel('ajuda', 'ajuda')).toBe('nenhum')
    expect(alternarSubpainel('ajuda', 'cidade')).toBe('cidade')
    expect(alternarSubpainel('cidade', 'caderno')).toBe('caderno')
  })

  it('CSS: folha de baixo (~60% da altura) em <= 640px com bordas superiores, expansão e vocab acima da .cl', () => {
    const css = readFileSync(new URL('./conversa-livre.css', import.meta.url), 'utf8')
    expect(css).toMatch(/@media \(max-width: 640px\)\s*\{[\s\S]*?\.cl\s*\{[^}]*top:\s*auto[^}]*bottom:\s*var\(--cl-fundo,\s*0px\)[^}]*height:\s*min\(60dvh,\s*var\(--cl-altura,\s*60dvh\)\)[^}]*border-radius:\s*18px 18px 0 0/)
    expect(css).toMatch(/\.cl\.cl-expandida\s*\{[^}]*height:\s*var\(--cl-altura,\s*100dvh\)[^}]*border-radius:\s*0/)
    expect(css).toContain('.cl [hidden] { display: none !important }')
    expect(css).toContain('body:has(#conversaLivre) #vocab-painel { z-index: 70 }')
    // Cada chip ocupa uma fração da largura: não exige deslizar na horizontal para ver a terceira resposta.
    expect(css).toMatch(/\.cl-chips\s*\{[^}]*grid-auto-columns:\s*minmax\(0, 1fr\)/)
    expect(css).not.toMatch(/\.cl-chips\s*\{[^}]*overflow-x:\s*auto/)
  })

  it('abrir e enviar turno nunca chamam input.focus(); alternância .cl-expandir e visualViewport funcionam', async () => {
    await comDomFalso(async ({ body, vv, setActive }) => {
      const { cl } = await montarConversaTeste({ respostaServidor: () => ({}) })
      await cl.abrir('hug')
      const raiz = body.querySelector('#conversaLivre')!
      const input = raiz.querySelector('form.cl-form input')!
      expect(input.focusCalls).toBe(0)

      // Enviar turno por submit também não chama input.focus() automaticamente
      input.value = 'Hallo!'
      raiz.querySelector('form.cl-form')!.requestSubmit()
      await new Promise(r => setTimeout(r, 0))
      expect(input.focusCalls).toBe(0)

      // Alternar folha de baixo ↔ tela cheia via .cl-expandir.alvo-toque
      const btnExp = raiz.querySelector('.cl-expandir')!
      expect(btnExp.classList.contains('alvo-toque')).toBe(true)
      expect(btnExp.getAttribute('aria-expanded')).toBe('false')
      expect(raiz.classList.contains('cl-expandida')).toBe(false)
      btnExp.click()
      expect(btnExp.getAttribute('aria-expanded')).toBe('true')
      expect(raiz.classList.contains('cl-expandida')).toBe(true)
      btnExp.click()
      expect(btnExp.getAttribute('aria-expanded')).toBe('false')
      expect(raiz.classList.contains('cl-expandida')).toBe(false)

      // visualViewport acompanha o teclado virtual e desliga os listeners ao fechar
      setActive(input)
      vv.height = 480
      vv.offsetTop = 0
      vv.fire('resize')
      expect(raiz.style.getPropertyValue('--cl-altura')).toBe('480px')
      expect(raiz.style.getPropertyValue('--cl-fundo')).toBe('364px')
      expect(input.scrollIntoViewCalls).toBe(1)

      raiz.querySelector('.cl-fechar')!.click()
      expect(vv.listeners.resize?.size ?? 0).toBe(0)
      expect(vv.listeners.scroll?.size ?? 0).toBe(0)
    })
  })

  it('no máximo um sub-painel aberto por vez e nunca dois campos de texto nem dois 🎤 visíveis simultaneamente', async () => {
    await comDomFalso(async ({ body }) => {
      const fakeFabrica = () => ({ lang: '', interimResults: true, onresult: null, onerror: null, onend: null, start() {}, stop() {} })
      const { cl } = await montarConversaTeste({
        fabricaVoz: fakeFabrica,
        respostaServidor: () => ({}),
        conhecimento: () => ({
          perfil: { npcName: 'Frau Hug', npcTone: 'acolhedora', npcProfession: 'padeira', npcLimits: 'padaria' },
          sugestoes: () => [{ intentId: 'f:pao', topic: 'lugar', target: 'Wo ist die Bäckerei?', pt: 'Onde fica a padaria?' }],
          perguntar: q => askNpc(CANONICAL_KNOWLEDGE, 'freiburg', 'hug', q, 'A1'),
        }),
      })
      await cl.abrir('hug')
      const raiz = body.querySelector('#conversaLivre')!
      const contarEstado = () => {
        const subpaineis = [raiz.querySelector('.cl-painel-ajuda')!, raiz.querySelector('.cl-cidade')!, raiz.querySelector('.cl-caderno')!]
          .filter(p => !p.hidden)
        const inputsVisiveis = raiz.querySelectorAll('input').filter(isVisivel)
        const micsVisiveis = raiz.querySelectorAll('[data-voz-mic]').filter(isVisivel)
        return { subpaineis: subpaineis.length, inputs: inputsVisiveis.length, mics: micsVisiveis.length }
      }

      // Estado inicial: nenhum sub-painel, 1 campo, 1 🎤
      expect(contarEstado()).toEqual({ subpaineis: 0, inputs: 1, mics: 1 })

      // Abre ajuda (💡): só ajuda aberta, slot da #718 presente, 1 campo, 1 🎤
      raiz.querySelector('.cl-ajuda-btn')!.click()
      expect(raiz.dataset.subpainel).toBe('ajuda')
      expect(raiz.querySelector('[data-slot="ajuda-718"]')).toBeTruthy()
      expect(contarEstado()).toEqual({ subpaineis: 1, inputs: 1, mics: 1 })

      // Abre "Perguntar sobre a cidade": fecha ajuda e oculta barra principal -> só 1 sub-painel, 1 campo, 1 🎤
      raiz.querySelector('.cl-abrir-cidade')!.click()
      expect(raiz.dataset.subpainel).toBe('cidade')
      expect(raiz.querySelector('.cl-painel-ajuda')!.hidden).toBe(true)
      expect(raiz.querySelector('form.cl-form')!.hidden).toBe(true)
      expect(contarEstado()).toEqual({ subpaineis: 1, inputs: 1, mics: 1 })

      // Abre Caderno (📒): fecha cidade imediatamente -> só 1 sub-painel, 1 campo, 0 🎤
      raiz.querySelector('.cl-caderno-btn')!.click()
      expect(raiz.dataset.subpainel).toBe('caderno')
      expect(raiz.querySelector('.cl-cidade')!.hidden).toBe(true)
      expect(contarEstado()).toEqual({ subpaineis: 1, inputs: 1, mics: 0 })

      // Escape fecha o sub-painel aberto antes de fechar a conversa
      raiz.dispatchKey('Escape')
      expect(cl.aberta()).toBe(true)
      expect(raiz.dataset.subpainel).toBe('nenhum')
      expect(contarEstado()).toEqual({ subpaineis: 0, inputs: 1, mics: 1 })

      // Segundo Escape fecha a conversa
      raiz.dispatchKey('Escape')
      expect(cl.aberta()).toBe(false)
    })
  })

  it('A1 deixa 2–3 sugestões à vista e 1 toque envia direto como apoio (nunca recuperação no Caderno)', async () => {
    await comDomFalso(async ({ body }) => {
      const turnosRecebidos: { entrada: string; porSugestao?: boolean }[] = []
      const { cl, conta, pedidos, itens, percurso } = await montarConversaTeste({
        nivel: () => 'A1',
        respostaServidor: () => ({}),
        aoResultado: (_r, _f, t) => { if (t.entrada) turnosRecebidos.push({ entrada: t.entrada, porSugestao: t.porSugestao }) },
      })
      await cl.abrir('hug')
      const raiz = body.querySelector('#conversaLivre')!
      const chips = raiz.querySelector('.cl-chips')!
      const input = raiz.querySelector('form.cl-form input')!
      expect(chips.hidden).toBe(false)
      const botoes = chips.querySelectorAll('[data-s]')
      expect(botoes.length).toBeGreaterThanOrEqual(2)
      expect(botoes.length).toBeLessThanOrEqual(3)

      // 1 toque no primeiro chip envia direto sem focar o campo
      botoes[0].click()
      await new Promise(r => setTimeout(r, 0))
      expect(input.focusCalls).toBe(0)
      expect(turnosRecebidos).toEqual([{ entrada: 'Ohne Milch, bitte.', porSugestao: true }])
      const ultimoPedido = pedidos[pedidos.length - 1]
      expect(ultimoPedido.entrada).toBe('Ohne Milch, bitte.')
      expect(ultimoPedido.sugestoesMostradas.map(s => s.orig)).toContain('Ohne Milch, bitte.')

      // Evidência no Caderno: apoio (entendido), nunca recuperado/reutilizado
      const cad = caderno(conta.partida().registro, itens, 'de', percurso)
      expect(cad.porNivel.recuperado).toBe(0)
      expect(cad.porNivel.reutilizado).toBe(0)
      expect(cad.porNivel.entendido).toBeGreaterThan(0)
      const evJogador = conta.partida().registro.evidencias.filter(e => e.iniciativa === 'jogador')
      expect(evJogador.length).toBeGreaterThan(0)
      expect(evJogador.every(e => e.modo === 'assistida' && e.nivel === 'entendido' && e.apoios.includes('sugestao'))).toBe(true)

      // No próprio sub-painel 📒 Caderno da conversa aparece 0 ditos sozinho
      raiz.querySelector('.cl-caderno-btn')!.click()
      expect(raiz.querySelector('.cl-caderno')!.textContent).toContain('0 ditos sozinho')

      raiz.querySelector('.cl-fechar')!.click()
    })
  })

  it('A2+ esconde chips por padrão e envia em 2 toques (💡 + sugestão) sem abrir teclado', async () => {
    await comDomFalso(async ({ body }) => {
      const { cl, conta, pedidos } = await montarConversaTeste({
        nivel: () => 'A2',
        respostaServidor: () => ({}),
      })
      await cl.abrir('hug')
      const raiz = body.querySelector('#conversaLivre')!
      const input = raiz.querySelector('form.cl-form input')!
      expect(raiz.querySelector('.cl-chips')!.hidden).toBe(true)

      // 1º toque: botão de ajuda 💡
      raiz.querySelector('.cl-ajuda-btn')!.click()
      const painelAjuda = raiz.querySelector('.cl-painel-ajuda')!
      expect(painelAjuda.hidden).toBe(false)
      const sugs = painelAjuda.querySelectorAll('[data-s]')
      expect(sugs.length).toBe(3)

      // 2º toque: envia direto sem teclado
      sugs[0].click()
      await new Promise(r => setTimeout(r, 0))
      expect(input.focusCalls).toBe(0)
      expect(pedidos[pedidos.length - 1].entrada).toBe('Ohne Milch, bitte.')
      expect(pedidos[pedidos.length - 1].sugestoesMostradas.length).toBeGreaterThan(0)
      expect(painelAjuda.hidden).toBe(true)
      const evJogador = conta.partida().registro.evidencias.filter(e => e.iniciativa === 'jogador')
      expect(evJogador.every(e => e.modo === 'assistida' && e.nivel === 'entendido')).toBe(true)

      raiz.querySelector('.cl-fechar')!.click()
    })
  })

  it('uma sugestão do modelo é completada e sua cópia digitada continua sendo apoio no fechamento da cena', async () => {
    await comDomFalso(async ({ body }) => {
      const recebidos: boolean[] = []
      const { cl } = await montarConversaTeste({
        respostaServidor: () => ({
          sugestoes: [{ orig: 'Eine Brezel, bitte!', rom: '', pt: 'Um pretzel, por favor!' }],
        }),
        aoResultado: (_r, _f, turno) => { if (turno.entrada) recebidos.push(Boolean(turno.porSugestao)) },
      })
      await cl.abrir('hug')
      const raiz = body.querySelector('#conversaLivre')!
      const chips = raiz.querySelectorAll('.cl-chips [data-s]')
      expect(chips.length).toBeGreaterThanOrEqual(2)
      expect(chips.length).toBeLessThanOrEqual(3)
      raiz.querySelector('form.cl-form input')!.value = 'Eine Brezel, bitte!'
      raiz.querySelector('form.cl-form')!.requestSubmit()
      await new Promise(r => setTimeout(r, 0))
      expect(recebidos).toEqual([true])
      raiz.querySelector('.cl-fechar')!.click()
    })
  })

  it('palavras tocáveis em renderFala e em .cl-falas abrem onOpenVocab nos 6 idiomas (incluindo árabe RTL) e fecham ao sair', async () => {
    const casos: Array<{ cidade: keyof typeof world.cities; fala: Fala; termoEsperado: string; rtl?: boolean }> = [
      { cidade: 'freiburg', fala: { orig: 'Eine Brezel, bitte!', rom: '', pt: 'Um pretzel, por favor!' }, termoEsperado: 'die Brezel' },
      { cidade: 'strasbourg', fala: { orig: 'Un croissant, merci !', rom: '', pt: 'Um croissant, obrigado!' }, termoEsperado: 'le croissant' },
      { cidade: 'dublin', fala: { orig: 'The train is at the platform, thanks a million!', rom: '', pt: 'O trem está na plataforma!' }, termoEsperado: 'the train' },
      { cidade: 'kyoto', fala: { orig: 'おちゃ、いかがですか？', rom: 'Ocha, ikaga desu ka?', pt: 'Aceita um chá?' }, termoEsperado: 'おちゃ' },
      { cidade: 'xian', fala: { orig: '清真寺，旁边。', rom: 'Qīngzhēnsì, pángbiān.', pt: 'A mesquita, ao lado.' }, termoEsperado: '清真寺' },
      { cidade: 'cairo', fala: { orig: 'أهلا! عايز شاي؟', rom: 'ahlan! aayiz shay?', pt: 'Olá! Quer chá?' }, termoEsperado: 'أهلا', rtl: true },
    ]
    for (const c of casos) {
      const city = world.cities[c.cidade].content
      const html = renderFala(c.fala, tudo, city.lang, city.lexicon)
      expect(html, c.cidade).toContain('class="vocab-alvo alvo-toque"')
      expect(html, c.cidade).toContain(`data-vocab="${c.termoEsperado}"`)
      if (c.rtl) {
        expect(html).toContain(`<span class="cl-orig" lang="${city.lang}" dir="rtl">`)
        expect(html).toContain('<span class="cl-rom">ahlan! aayiz shay?</span>')
      }
      // Sem lexicon preserva comportamento anterior (sem botões .vocab-alvo)
      expect(renderFala(c.fala, tudo, city.lang), c.cidade).not.toContain('vocab-alvo')
    }
    // Sugestões não aninham botões .vocab-alvo dentro de <button>
    expect(renderSugestoesHtml([casos[0].fala], tudo, 'de')).not.toContain('vocab-alvo')

    // Integração ao vivo: tocar numa palavra da fala árabe (Cairo) abre onOpenVocab e fechar chama onCloseVocab
    await comDomFalso(async ({ body }) => {
      const abertos: OpenVocabRequest[] = []
      let fechouVocab = 0
      const { cl } = await montarConversaTeste({
        cidade: 'cairo',
        respostaServidor: () => ({
          fala: [{ orig: 'أهلا! عايز شاي؟', rom: 'ahlan! aayiz shay?', pt: 'Olá! Quer chá?' }],
        }),
        onOpenVocab: req => abertos.push(req),
        onCloseVocab: () => { fechouVocab++ },
      })
      await cl.abrir('sayyid')
      const raiz = body.querySelector('#conversaLivre')!
      const botoesVocab = raiz.querySelectorAll('.cl-falas .vocab-alvo')
      expect(botoesVocab.length).toBeGreaterThanOrEqual(2)
      botoesVocab[0].click()
      expect(abertos).toHaveLength(1)
      expect(abertos[0]).toMatchObject({
        lang: 'arz',
        gloss: 'sempre',
        fonte: 'dialogo',
        context: 'أهلا! عايز شاي؟',
        contextPt: 'Olá! Quer chá?',
      })
      expect(abertos[0].word.de).toBe('أهلا')
      expect(abertos[0].anchorEl).toBe(botoesVocab[0])

      raiz.querySelector('.cl-fechar')!.click()
      expect(fechouVocab).toBe(1)
    })

    // A2 offline (motor local): ainda oferece 2–3 sugestões em 2 toques (💡 + chip) sem teclado
    await comDomFalso(async ({ body }) => {
      const { cl } = await montarConversaTeste({ nivel: () => 'A2' })
      await cl.abrir('hug')
      const raiz = body.querySelector('#conversaLivre')!
      expect(raiz.querySelector('.cl-chips')!.hidden).toBe(true)
      raiz.querySelector('.cl-ajuda-btn')!.click()
      const sugs = raiz.querySelectorAll('.cl-painel-ajuda [data-s]')
      expect(sugs.length).toBeGreaterThanOrEqual(2)
      expect(sugs.length).toBeLessThanOrEqual(3)
      sugs[0].click()
      await new Promise(r => setTimeout(r, 0))
      expect(raiz.querySelector('form.cl-form input')!.focusCalls).toBe(0)
      expect(raiz.querySelectorAll('.cl-jogador').length).toBe(1)
      raiz.querySelector('.cl-fechar')!.click()
    })

    // Integração em main.ts: fornece lexicon da cidade, onOpenVocab e fecha vocab ao sair da conversa
    const mainSrc = readFileSync(new URL('../main.ts', import.meta.url), 'utf8')
    expect(mainSrc).toContain('lexicon: world.cities[id]?.content.lexicon ?? []')
    expect(mainSrc).toContain('onOpenVocab: openVocab')
    expect(mainSrc).toContain('onCloseVocab: () => vocabCtrl.close()')
  })
})
