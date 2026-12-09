// Testes sem navegador da integração completa das 5 fases (#924):
// Gancho → Mentor (6–10 expressões, 3 rotas, áudio degradando limpo, ensaio) → Fazer nas 3 rotas em modo local e via API
// (server/app.ts) → Fechamento ("você disse / um nativo diria / também dá para dizer" + vocab.ts + aba Caderno)
// → Reencontro automático em PedidoTurno.tarefa nas próximas 3 missões → save/reload retrocompatível → validador negativo.
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { FICHAS, PERCURSOS } from '../content/conversa/index.ts'
import { curriculoDe } from '../content/curriculo/index.ts'
import { STRASBOURG_PADARIA_TROCO_A1 } from '../content/strasbourg-tarefas.ts'
import { CANONICAL_KNOWLEDGE } from '../core/conhecimento.ts'
import { fichasDaCidade } from '../core/conversa/ficha-derivada.ts'
import { aplicarConclusaoTarefa } from '../core/conversa/ponte.ts'
import { fecharCenaPelaConversa } from '../core/conversa/cena.ts'
import {
  progressoTarefasVazio,
  tarefasDaCidade,
  validarInstanciaTarefa,
  type ConclusaoTarefa,
  type TarefaTurno,
} from '../core/conversa/tarefa-estado.ts'
import { renderTarefasPracaHtml } from './conversa-tarefa.ts'
import type { Contexto, PedidoTurno, RespostaNpc } from '../core/conversa/tipos.ts'
import { newGame, type Game } from '../core/game.ts'
import type { ListaAlvo } from '../core/lista-alvo.ts'
import { migrate, scoreEvidence } from '../core/pedagogia.ts'
import { mesclarSaveConta, normalizarSaveConta } from '../core/save-conta.ts'
import { cleanTerm, dueWords, emptyVocabStore } from '../core/vocab.ts'
import { lerPedido } from '../../server/app.ts'
import { subir } from '../../server/teste-api.ts'
import { criarConta } from './conta.ts'
import { criarConversaLivre, rotaConversaDaUrl, type PedidoTurnoVoz } from './conversa-livre.ts'
import { captureMemory, serializeSavedMemory } from './pedagogia-bridge.ts'

const listaFrA1 = JSON.parse(readFileSync(new URL('../content/lista-alvo/fr-a1.json', import.meta.url), 'utf8')) as ListaAlvo

// ── DOM mínimo sem navegador (mesmo padrão de conversa-livre.test.ts) ──

const VOID_TAGS = new Set(['input', 'br', 'hr', 'img', 'meta', 'link'])
const decodeHtml = (s: string) => s
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

class FakeEl {
  tagName: string
  id = ''
  attrs: Record<string, string> = {}
  dataset: Record<string, string> = {}
  children: FakeEl[] = []
  parent: FakeEl | null = null
  hidden = false
  disabled = false
  value = ''
  scrollTop = 0
  scrollHeight = 100
  onclick: ((ev?: unknown) => void) | null = null
  onsubmit: ((ev?: unknown) => void) | null = null
  listeners: Record<string, ((ev?: unknown) => void)[]> = {}
  style: { setProperty(k: string, v: string): void; props: Record<string, string> }
  private _classes = new Set<string>()
  private _text = ''

  constructor(tag: string) {
    this.tagName = tag.toUpperCase()
    const props: Record<string, string> = {}
    this.style = { props, setProperty(k: string, v: string) { props[k] = v } }
  }

  get className() { return [...this._classes].join(' ') }
  set className(v: string) { this._classes = new Set(v.split(/\s+/).filter(Boolean)) }
  classList = {
    add: (...c: string[]) => { for (const x of c) this._classes.add(x) },
    remove: (...c: string[]) => { for (const x of c) this._classes.delete(x) },
    toggle: (c: string, force?: boolean) => {
      const on = force === undefined ? !this._classes.has(c) : force
      if (on) this._classes.add(c); else this._classes.delete(c)
      return on
    },
    contains: (c: string) => this._classes.has(c),
  }

  setAttribute(k: string, v: string) {
    if (k === 'id') this.id = v
    else if (k === 'class') this.className = v
    else if (k === 'hidden') this.hidden = true
    else if (k === 'disabled') this.disabled = true
    else if (k === 'value') this.value = v
    else if (k.startsWith('data-')) {
      const prop = k.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
      this.dataset[prop] = v
    }
    this.attrs[k] = v
  }
  getAttribute(k: string): string | null {
    if (k === 'id') return this.id || null
    if (k === 'class') return this.className || null
    if (k === 'hidden') return this.hidden ? '' : null
    if (k.startsWith('data-')) {
      const prop = k.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
      return this.dataset[prop] ?? null
    }
    return this.attrs[k] ?? null
  }
  addEventListener(type: string, fn: (ev?: unknown) => void) { (this.listeners[type] ??= []).push(fn) }
  removeEventListener(type: string, fn: (ev?: unknown) => void) {
    const arr = this.listeners[type]
    if (arr) this.listeners[type] = arr.filter(x => x !== fn)
  }
  append(...nodes: (FakeEl | string)[]) {
    for (const n of nodes) {
      if (typeof n === 'string') this._text += n
      else { n.parent = this; this.children.push(n) }
    }
  }
  remove() {
    if (!this.parent) return
    this.parent.children = this.parent.children.filter(c => c !== this)
    this.parent = null
  }
  focus() {}
  closest(sel: string): FakeEl | null {
    let cur: FakeEl | null = this
    while (cur) {
      if (sel.split(',').some(p => cur!.matchesSimple(p.trim()))) return cur
      cur = cur.parent
    }
    return null
  }
  get textContent(): string {
    if (!this.children.length) return this._text
    return this._text + this.children.map(c => c.textContent).join('')
  }
  set textContent(v: string) { this.children = []; this._text = v }
  get innerHTML(): string { return this.textContent }
  set innerHTML(html: string) { this.children = []; this._text = ''; parseInto(this, html) }

  click() {
    if (this.disabled) return
    this.onclick?.({ target: this, preventDefault() {}, stopPropagation() {} })
    for (const fn of this.listeners.click ?? []) fn({ target: this, preventDefault() {}, stopPropagation() {} })
  }
  requestSubmit() {
    const ev = { preventDefault() {}, stopPropagation() {} }
    this.onsubmit?.(ev)
    for (const fn of this.listeners.submit ?? []) fn(ev)
  }
  matchesSimple(sel: string): boolean {
    let rest = sel.trim()
    const tagMatch = /^[a-z][a-z0-9-]*/i.exec(rest)
    if (tagMatch) {
      if (this.tagName !== tagMatch[0].toUpperCase()) return false
      rest = rest.slice(tagMatch[0].length)
    }
    let m: RegExpExecArray | null
    const idMatch = /#([a-z0-9_-]+)/gi
    while ((m = idMatch.exec(rest)) !== null) if (this.id !== m[1]) return false
    const clsMatch = /\.([a-z0-9_-]+)/gi
    while ((m = clsMatch.exec(rest)) !== null) if (!this.classList.contains(m[1])) return false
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
  querySelector(selector: string): FakeEl | null { return this.querySelectorAll(selector)[0] ?? null }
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
      while ((am = attrRe.exec(attrStr)) !== null) el.setAttribute(am[1], decodeHtml(am[2] ?? am[3] ?? ''))
      top.append(el)
      if (!m[4] && !VOID_TAGS.has(tag)) stack.push(el)
    } else if (m[5]) {
      const text = decodeHtml(m[5])
      if (top.children.length === 0) top.textContent = (top.textContent || '') + text
      else { const span = new FakeEl('#text'); span.textContent = text; top.append(span) }
    }
  }
}

async function comDom<T>(fn: (body: FakeEl) => Promise<T>): Promise<T> {
  const body = new FakeEl('body')
  const origDoc = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const origWin = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'document', {
    value: { body, createElement: (tag: string) => new FakeEl(tag), activeElement: null },
    configurable: true,
  })
  Object.defineProperty(globalThis, 'window', { value: { innerHeight: 844 }, configurable: true })
  try { return await fn(body) }
  finally {
    if (origDoc) Object.defineProperty(globalThis, 'document', origDoc)
    else delete (globalThis as { document?: unknown }).document
    if (origWin) Object.defineProperty(globalThis, 'window', origWin)
    else delete (globalThis as { window?: unknown }).window
  }
}

function criarJogoStrasbourg(agora = Date.UTC(2026, 11, 9, 10)): Game {
  const { content, map } = world.cities.strasbourg
  return newGame(content, map, 'A1', { now: agora }, rpg)
}

function montarConversaStrasbourg(opts: {
  g: Game
  agora?: number
  temAudio?: (npc: string, orig: string) => boolean
  tocarAudio?: (npc: string, orig: string, pt?: string) => boolean
  fetch?: typeof fetch
  semRede?: boolean
  apiBase?: string
} = { g: criarJogoStrasbourg() }) {
  const { g } = opts
  const agora = opts.agora ?? Date.UTC(2026, 11, 9, 10)
  const fichas = fichasDaCidade(g.city, FICHAS.strasbourg, CANONICAL_KNOWLEDGE.npcs)
  const percurso = PERCURSOS.fr
  const itens = curriculoDe('fr')!.itens
  const instancias = tarefasDaCidade(g.city)
  const store = new Map<string, string>()
  const armazenamento = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) } }
  const conta = criarConta({
    vocabLocal: () => g.state.vocab,
    aoVocabDaConta: () => {},
    armazenamento,
    ...(opts.fetch ? { fetch: opts.fetch, apiBase: opts.apiBase, semRede: () => Boolean(opts.semRede) } : { semRede: () => true }),
    ponteDados: null,
  })
  const cl = criarConversaLivre({
    conta,
    fichas,
    percurso,
    itens,
    nivel: () => g.state.level,
    hora: () => 10,
    tJogo: () => agora,
    dinheiro: () => g.state.hero.money,
    missao: () => '',
    revisar: () => [],
    aoResultado: () => {},
    aoFechar: () => {},
    armazenamento,
    fabricaVoz: null,
    ponteDados: null,
    lexicon: g.city.lexicon,
    ...(opts.fetch ? { fetch: opts.fetch, apiBase: opts.apiBase, semRede: () => Boolean(opts.semRede) } : { semRede: () => true }),
    tarefas: {
      instancias: () => instancias,
      progresso: () => g.state.tarefas ?? progressoTarefasVazio(),
      atualizar: fn => {
        g.state.tarefas ??= progressoTarefasVazio()
        fn(g.state.tarefas)
        g.state.memoryRevision++
      },
      concluir: c => {
        fecharCenaPelaConversa(g, c.npcObstaculo, {
          texto: c.fechamento.voceDisse,
          entrada: c.canal ?? 'escrita',
          objetivosResolvidos: c.can,
          assistida: c.assistida,
        })
        return aplicarConclusaoTarefa(g, c, agora)
      },
      temAudio: opts.temAudio,
      tocarAudio: opts.tocarAudio,
      abrirNpc: alvo => { void cl.abrir(alvo) },
      vocab: () => g.state.vocab,
    },
  })
  return { cl, g, fichas, instancias, conta }
}

async function enviarPelaBarra(raiz: FakeEl, texto: string) {
  const form = raiz.querySelector('form.cl-form')!
  const input = form.querySelector('input')!
  input.value = texto
  form.requestSubmit()
  await new Promise(r => setTimeout(r, 30))
}

describe('UI das 5 fases da tarefa comunicativa (#924)', () => {
  it('fluxo completo em modo local (Gancho → Mentor com 3 rotas/ensaio → Fazer rota completa → Fechamento no Caderno → Reencontro) com zero erros de console', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      await comDom(async body => {
        const agora = Date.UTC(2026, 11, 9, 10)
        const g = criarJogoStrasbourg(agora)
        const saldoInicial = g.state.hero.money
        const tocados: string[] = []
        const { cl } = montarConversaStrasbourg({
          g,
          agora,
          // Testa presença condicional de áudio (só primeira frase tem clipe; o resto degrada limpo sem áudio).
          temAudio: (_npc, orig) => orig === STRASBOURG_PADARIA_TROCO_A1.rotas.completa.fala.orig,
          tocarAudio: (_npc, orig) => { tocados.push(orig); return true },
        })

        // ── FASE 1: Gancho (Bastien) ──
        expect(await cl.abrir('bastien')).toBe(true)
        let raiz = body.querySelector('#conversaLivre')!
        const cardGancho = raiz.querySelector('[data-tarefa-fase="gancho"]')!
        expect(cardGancho).toBeTruthy()
        expect(cardGancho.textContent).toContain('Bastien')
        expect(cardGancho.textContent).toContain('2 croissants')
        const btnIniciar = cardGancho.querySelector('[data-tarefa-acao="iniciar"]')!
        btnIniciar.click()
        expect(g.state.tarefas?.porId['strasbourg-padaria-troco-a1']?.fase).toBe('mentor')
        expect(raiz.querySelector('.cl-tarefa')!.textContent).toContain('Tarefa iniciada')
        cl.fechar()

        // ── FASE 2: Mentor ensina (Lucie) ──
        expect(await cl.abrir('lucie')).toBe(true)
        raiz = body.querySelector('#conversaLivre')!
        const cardMentor = raiz.querySelector('[data-tarefa-fase="mentor"]')!
        expect(cardMentor).toBeTruthy()
        // 6–10 expressões
        const exprs = cardMentor.querySelectorAll('.cl-tarefa-expr')
        expect(exprs.length).toBeGreaterThanOrEqual(6)
        expect(exprs.length).toBeLessThanOrEqual(10)
        // Áudio só aparece onde existe no manifesto (degrada limpo nas demais)
        const botoesAudio = cardMentor.querySelectorAll('[data-tarefa-ouvir]')
        expect(botoesAudio.length).toBe(1)
        botoesAudio[0].click()
        expect(tocados).toEqual([STRASBOURG_PADARIA_TROCO_A1.rotas.completa.fala.orig])
        // Abas das 3 rotas (Completa, Curta, Mínima · apontar + palavra)
        const abas = cardMentor.querySelectorAll('[data-tarefa-rota]')
        expect(abas.map(a => a.textContent)).toEqual(['Completa', 'Curta', 'Mínima · apontar + palavra'])
        abas[2].click()
        expect(raiz.querySelector('[data-rota-ativa="minima"]')).toBeTruthy()
        expect(raiz.querySelector('[data-rota-ativa="minima"]')!.textContent).toContain('Deux, s’il vous plaît.')
        // Botão de ensaio
        raiz.querySelector('[data-tarefa-acao="ensaiar"]')!.click()
        expect(raiz.querySelector('[data-tarefa-ensaio]')).toBeTruthy()
        raiz.querySelector('[data-tarefa-acao="confirmar-ensaio"]')!.click()
        expect(g.state.tarefas?.porId['strasbourg-padaria-troco-a1']?.ensaiou).toBe(true)
        expect(g.state.tarefas?.porId['strasbourg-padaria-troco-a1']?.fase).toBe('fazer')
        cl.fechar()

        // ── FASE 3: Fazer de verdade (Madame Roux — rota completa sozinho, modo local) ──
        expect(await cl.abrir('roux')).toBe(true)
        raiz = body.querySelector('#conversaLivre')!
        expect(raiz.querySelector('[data-tarefa-fase="fazer"]')).toBeTruthy()
        expect(raiz.querySelector('[data-tarefa-acao="apontar"]')).toBeTruthy()
        expect(raiz.querySelector('.cl-tarefa-obj')!.textContent).toContain('1,10 €')

        // Passo 1: faz o pedido completo sem ajuda
        await enviarPelaBarra(raiz, STRASBOURG_PADARIA_TROCO_A1.rotas.completa.fala.orig)
        expect(g.state.tarefas?.porId['strasbourg-padaria-troco-a1']?.etapaFazer).toBe('troco')
        expect(raiz.querySelector('[data-tarefa-etapa="troco"]')).toBeTruthy()
        expect(raiz.querySelector('.cl-falas')!.textContent).toContain('0,60 €')

        // Passo 2: nota o troco errado e reclama sozinho
        await enviarPelaBarra(raiz, 'Ce n’est pas juste.')

        // ── FASE 4: Fechamento + Caderno (vocab.ts) ──
        const cardFech = raiz.querySelector('[data-tarefa-fase="fechamento"]')!
        expect(cardFech).toBeTruthy()
        expect(cardFech.textContent).toContain('Você disse:')
        expect(cardFech.textContent).toContain('Um nativo diria:')
        expect(cardFech.textContent).toContain('Também dá para dizer:')
        expect(cardFech.textContent).toContain('Expressões usadas')
        expect(cardFech.textContent).toContain('Expressões faltantes')
        expect(cardFech.textContent).toContain('Gravado no Caderno')

        // Prêmio da rota sozinho aplicado via applyReward
        expect(g.state.hero.money).toBe(saldoInicial + 110)
        expect(g.state.hero.items['bredele-roux']).toBe(1)
        expect(g.state.hero.xp).toBeGreaterThan(0)

        // Evidência honesta: recuperação plena (demonstrado = 1)
        const ev = g.state.evidence.find(e => e.challengeId === 'tarefa:strasbourg-padaria-troco-a1')!
        expect(ev).toBeTruthy()
        expect(scoreEvidence(ev).nivel).toBe('recuperacao-plena')
        expect(scoreEvidence(ev).demonstrado).toBe(1)

        // vocab.ts recebeu expressões usadas (recuperou) e faltantes (para praticar, sem SRS paralelo)
        const termosVocab = Object.values(g.state.vocab.entries).map(e => e.termo)
        expect(termosVocab).toContain(cleanTerm(STRASBOURG_PADARIA_TROCO_A1.rotas.completa.fala.orig))
        expect(termosVocab).toContain(cleanTerm('Combien ça coûte ?'))
        const usada = Object.values(g.state.vocab.entries).find(e => e.termo === cleanTerm(STRASBOURG_PADARIA_TROCO_A1.rotas.completa.fala.orig))!
        const faltante = Object.values(g.state.vocab.entries).find(e => e.termo === cleanTerm('Combien ça coûte ?'))!
        expect(usada.recuperacoes).toBeGreaterThan(0)
        expect(usada.intervaloDias).toBeGreaterThanOrEqual(1)
        expect(faltante.saved).toBe(true)
        expect(faltante.intervaloDias).toBe(0)
        expect(dueWords(g.state.vocab, { lang: 'fr', now: agora }).some(e => e.key === faltante.key)).toBe(true)

        // Abrir aba Caderno diretamente do cartão de fechamento
        cardFech.querySelector('[data-tarefa-acao="abrir-caderno"]')!.click()
        const cadernoEl = raiz.querySelector('.cl-caderno')!
        expect(cadernoEl.hidden).toBe(false)
        expect(cadernoEl.textContent).toContain('Tarefas concluídas')
        expect(cadernoEl.textContent).toContain('Expressões no Caderno (vocab.ts)')
        expect(cadernoEl.textContent).toContain('Próximos reencontros')
        expect(cadernoEl.textContent).toContain('lucie')
        cl.fechar()

        // ── FASE 5: Reencontro (Lucie e Colette nas próximas 3 missões) ──
        expect(g.state.tarefas?.reencontros.length).toBe(3)
        expect(await cl.abrir('colette')).toBe(true)
        raiz = body.querySelector('#conversaLivre')!
        const cardRe = raiz.querySelector('[data-tarefa-fase="reencontro"]')!
        expect(cardRe).toBeTruthy()
        expect(cardRe.textContent).toContain('restam 3 missões')
        await enviarPelaBarra(raiz, 'Ce n’est pas juste.')
        expect(g.state.tarefas?.reencontros.find(r => r.npc === 'colette')?.cumprido).toBe(true)
        cl.fechar()
      })
      expect(errSpy).not.toHaveBeenCalled()
      expect(warnSpy).not.toHaveBeenCalled()
    } finally {
      errSpy.mockRestore()
      warnSpy.mockRestore()
    }
  })

  it('rota curta (com ajuda) e rota mínima (apontar + palavra) concluem com prêmios distintos e evidência assistida (ajuda ≠ domínio)', async () => {
    await comDom(async body => {
      // Rota 2: curta
      const gCurta = criarJogoStrasbourg()
      const saldoCurta = gCurta.state.hero.money
      const { cl: clCurta } = montarConversaStrasbourg({ g: gCurta })
      await clCurta.abrir('roux')
      const raizCurta = body.querySelector('#conversaLivre')!
      await enviarPelaBarra(raizCurta, STRASBOURG_PADARIA_TROCO_A1.rotas.curta.fala.orig)
      await enviarPelaBarra(raizCurta, 'Ce n’est pas juste.')
      expect(raizCurta.querySelector('[data-tarefa-fase="fechamento"]')).toBeTruthy()
      expect(gCurta.state.hero.money).toBe(saldoCurta + 110)
      expect(gCurta.state.hero.items['bredele-roux']).toBeUndefined()
      const evCurta = gCurta.state.evidence.find(e => e.challengeId === 'tarefa:strasbourg-padaria-troco-a1')!
      expect(scoreEvidence(evCurta).nivel).toBe('reconhecimento-assistido')
      expect(scoreEvidence(evCurta).demonstrado).toBe(0)
      clCurta.fechar()

      // Rota 3: mínima (apontar + palavra + aceitar troco sem notar)
      const gMin = criarJogoStrasbourg()
      const saldoMin = gMin.state.hero.money
      const { cl: clMin } = montarConversaStrasbourg({ g: gMin })
      await clMin.abrir('roux')
      const raizMin = body.querySelector('#conversaLivre')!
      // Ativa gesto "Apontar" → aparece botão de 1 toque da rota mínima (ninguém trava)
      raizMin.querySelector('[data-tarefa-acao="apontar"]')!.click()
      expect(gMin.state.tarefas?.porId['strasbourg-padaria-troco-a1']?.apontou).toBe(true)
      raizMin.querySelector('[data-tarefa-acao="usar-minima"]')!.click()
      await new Promise(r => setTimeout(r, 30))
      expect(gMin.state.tarefas?.porId['strasbourg-padaria-troco-a1']?.etapaFazer).toBe('troco')
      // Aceita o troco sem notar → qualidade semNotar
      raizMin.querySelector('[data-tarefa-acao="aceitar-troco"]')!.click()
      const fechMin = raizMin.querySelector('[data-tarefa-fase="fechamento"]')!
      expect(fechMin).toBeTruthy()
      expect(fechMin.textContent).toContain('Você disse:')
      expect(fechMin.textContent).toContain('Um nativo diria:')
      expect(gMin.state.hero.money).toBe(saldoMin + 60)
      expect(gMin.state.hero.items['bredele-roux']).toBeUndefined()
      const evMin = gMin.state.evidence.find(e => e.challengeId === 'tarefa:strasbourg-padaria-troco-a1')!
      expect(scoreEvidence(evMin).nivel).toBe('reconhecimento-assistido')
      expect(scoreEvidence(evMin).demonstrado).toBe(0)
      expect(evMin.assists).toContain('seta')
      clMin.fechar()

      // Retorno ao Bastien mostra o comentário sobre o troco errado
      await clMin.abrir('bastien')
      const raizBastien = body.querySelector('#conversaLivre')!
      expect(raizBastien.querySelector('[data-tarefa-fase="comenta"]')!.textContent).toContain('1,10')
      clMin.fechar()
    })
  })

  it('funciona via API (server/app.ts): sanitiza PedidoTurno.tarefa e envia Fase 5 (Reencontro) automaticamente ao servidor', async () => {
    const contextosRecebidos: (Contexto & { tarefa?: TarefaTurno })[] = []
    const srv = await subir(async c => {
      contextosRecebidos.push(c.contexto as Contexto & { tarefa?: TarefaTurno })
      const resp: RespostaNpc = {
        fala: [{ orig: 'Bonjour ! Ça fait combien ?', rom: '', pt: 'Bom dia! Quanto dá?' }],
        sentido: 'ok',
        entendeu: true,
        reformulacao: [],
        correcao: [],
        ensino: [],
        sugestoes: [
          { orig: 'Combien ça coûte ?', rom: '', pt: 'Quanto custa?' },
          { orig: 'Ce n’est pas juste.', rom: '', pt: 'Não está certo.' },
        ],
        lembrar: [],
        mencionadas: [],
        cumpridas: [],
        apelido: '',
        improvisos: [],
        assunto: 'padaria',
        acao: 'nenhuma',
        item: '',
      }
      return { r: resp, m: { modelo: 'teste-api', latenciaMs: 5, entrada: 10, saida: 10, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } }
    })
    const ap = srv()

    // Validação/sanitização direta de lerPedido em server/app.ts
    const pedLimpo = lerPedido({
      turno: 't-tarefa-001',
      cidade: 'strasbourg',
      npc: 'lucie',
      entrada: 'Bonjour',
      nivel: 'A1',
      tarefa: {
        id: 'strasbourg-padaria-troco-a1',
        fase: 'reencontro',
        papel: 'reencontro',
        reencontro: { tarefaId: 'strasbourg-padaria-troco-a1', npc: 'lucie', situacao: 'Pergunta o preço do pão', expressao: 'fr.can.preco' },
      },
    }) as PedidoTurnoVoz
    expect(pedLimpo.tarefa?.id).toBe('strasbourg-padaria-troco-a1')
    expect(pedLimpo.tarefa?.fase).toBe('reencontro')
    expect(pedLimpo.tarefa?.reencontro?.npc).toBe('lucie')

    // Payload inválido de tarefa é descartado sem quebrar o turno
    const pedInvalido = lerPedido({
      turno: 't-tarefa-002',
      cidade: 'strasbourg',
      npc: 'lucie',
      entrada: 'Bonjour',
      nivel: 'A1',
      tarefa: { id: '$$$invalido$$$', fase: 'fase-inventada' },
    }) as PedidoTurnoVoz
    expect(pedInvalido.tarefa).toBeUndefined()

    // Fluxo UI → servidor HTTP real em memória (Fase 3 → Fase 4 → Fase 5 enviando PedidoTurno.tarefa)
    await comDom(async body => {
      const g = criarJogoStrasbourg()
      const { cl } = montarConversaStrasbourg({ g, fetch: ap.fetch, apiBase: srv.base, semRede: false })
      await cl.abrir('roux')
      const raiz = body.querySelector('#conversaLivre')!
      // Abertura já enviou contexto de fase 'fazer' ao servidor
      expect(contextosRecebidos.at(-1)?.tarefa?.id).toBe('strasbourg-padaria-troco-a1')
      expect(contextosRecebidos.at(-1)?.tarefa?.fase).toBe('fazer')

      await enviarPelaBarra(raiz, STRASBOURG_PADARIA_TROCO_A1.rotas.completa.fala.orig)
      await enviarPelaBarra(raiz, 'Ce n’est pas juste.')
      expect(raiz.querySelector('[data-tarefa-fase="fechamento"]')).toBeTruthy()
      cl.fechar()

      // Fase 5: abrir Lucie envia automaticamente o reencontro pendente em PedidoTurno.tarefa
      await cl.abrir('lucie')
      const ctxReencontro = contextosRecebidos.at(-1)
      expect(ctxReencontro?.tarefa?.fase).toBe('reencontro')
      expect(ctxReencontro?.tarefa?.reencontro?.tarefaId).toBe('strasbourg-padaria-troco-a1')
      expect(ctxReencontro?.tarefa?.reencontro?.npc).toBe('lucie')
      expect(ctxReencontro?.tarefa?.reencontro?.expressao).toBe('fr.can.preco')
      cl.fechar()
    })
  })

  it('save/reload retrocompatível em game.ts, pedagogia.ts, save-conta.ts e expiração dos reencontros após 3 missões', () => {
    const agora = Date.UTC(2026, 11, 9, 10)
    // Save antigo sem campo `tarefas` carrega e normaliza sem erro
    const legado = migrate({ v: 3, visitas: 1, lenaAmiga: false, lex: {}, profile: {}, vocab: emptyVocabStore(), interesses: [], progresso: {} })
    expect(legado.tarefas).toBeUndefined()
    const gLegado = newGame(world.cities.strasbourg.content, world.cities.strasbourg.map, 'A1', legado, rpg)
    expect(gLegado.state.tarefas).toBeUndefined()

    // Conclusão grava em g.state.tarefas e sobrevive a save/reload e mescla de conta
    const g1 = criarJogoStrasbourg(agora)
    const conclusao: ConclusaoTarefa = {
      tarefaId: 'strasbourg-padaria-troco-a1',
      lang: 'fr',
      cidade: 'strasbourg',
      npcObstaculo: 'roux',
      npcObstaculoNome: 'Madame Roux',
      rota: 'completa',
      qualidade: 'sozinho',
      premio: STRASBOURG_PADARIA_TROCO_A1.premios.sozinho,
      fechamento: {
        voceDisse: STRASBOURG_PADARIA_TROCO_A1.rotas.completa.fala.orig,
        nativoDiria: STRASBOURG_PADARIA_TROCO_A1.rotas.completa.fechamento.nativo,
        tambemDaParaDizer: STRASBOURG_PADARIA_TROCO_A1.rotas.completa.fechamento.tambem,
        expressoesUsadas: [{ termo: STRASBOURG_PADARIA_TROCO_A1.rotas.completa.fala.orig, pt: 'Eu queria dois croissants e um pão, por favor.' }],
        expressoesFaltantes: [{ termo: 'Combien ça coûte ?', pt: 'Quanto custa?' }],
      },
      reencontros: STRASBOURG_PADARIA_TROCO_A1.reencontro,
    }
    const r1 = aplicarConclusaoTarefa(g1, conclusao, agora)
    expect(r1.aplicada).toBe(true)
    // Idempotente: segunda chamada não duplica prêmio nem evidência
    const r2 = aplicarConclusaoTarefa(g1, conclusao, agora + 1000)
    expect(r2.aplicada).toBe(false)

    const mem = migrate({})
    captureMemory(mem, g1)
    const json = serializeSavedMemory(mem)
    const recarregado = migrate(json)
    expect(recarregado.tarefas?.porId['strasbourg-padaria-troco-a1']?.premioAplicado).toBe(true)
    expect(recarregado.tarefas?.reencontros.length).toBe(3)

    const g2 = newGame(world.cities.strasbourg.content, world.cities.strasbourg.map, 'A1', recarregado, rpg)
    expect(g2.state.tarefas?.porId['strasbourg-padaria-troco-a1']?.fechamento?.voceDisse).toBe(conclusao.fechamento.voceDisse)

    // Mescla de save da conta preserva tarefas
    const envA = normalizarSaveConta({ v: 1, atualizadoEm: agora, memoria: recarregado, preferencias: {} })!
    const envB = normalizarSaveConta({ v: 1, atualizadoEm: agora + 500, memoria: legado, preferencias: {} })!
    const mesclado = mesclarSaveConta(envA, envB)
    expect(mesclado.memoria.tarefas?.porId['strasbourg-padaria-troco-a1']?.premioAplicado).toBe(true)

    // Após 3 outras missões concluídas, os reencontros pendentes da tarefa original expiram
    for (let i = 1; i <= 3; i++) {
      aplicarConclusaoTarefa(g2, { ...conclusao, tarefaId: `outra-missao-${i}`, reencontros: [] }, agora + i * 1000)
    }
    expect(g2.state.tarefas?.reencontros.filter(r => r.tarefaId === 'strasbourg-padaria-troco-a1')).toEqual([])
  })

  it('rotaConversaDaUrl e quadro da praça abrem a tarefa diretamente pela URL ou pela praça', () => {
    const fichas = fichasDaCidade(world.cities.strasbourg.content, FICHAS.strasbourg, CANONICAL_KNOWLEDGE.npcs)
    const tarefas = tarefasDaCidade(world.cities.strasbourg.content)
    const r = rotaConversaDaUrl(new URLSearchParams('cidade=strasbourg&nivel=A1&tarefa=strasbourg-padaria-troco-a1'), fichas, tarefas)
    expect(r).toEqual({ npc: 'bastien', nivel: 'A1', voz: false, teste: false, tarefa: 'strasbourg-padaria-troco-a1' })
    const htmlPraca = renderTarefasPracaHtml({ instancias: tarefas, nomeNpc: id => fichas[id]?.nome ?? id })
    expect(htmlPraca).toContain('Tarefas comunicativas (5 fases)')
    expect(htmlPraca).toContain('data-tarefa-praca-abrir="strasbourg-padaria-troco-a1"')
    expect(htmlPraca).toContain('data-npc="bastien"')
  })

  it('validador de entrega rejeita instância sem 3 rotas, sem reencontro, fora da lista-alvo ou com NPC/item/currículo inválido', () => {
    const city = world.cities.strasbourg.content
    const fichas = fichasDaCidade(city, FICHAS.strasbourg, CANONICAL_KNOWLEDGE.npcs)
    const curriculo = curriculoDe('fr')!
    const ctx = { city, fichas, curriculo, listaAlvo: listaFrA1, rpg }

    // Válida
    expect(validarInstanciaTarefa(STRASBOURG_PADARIA_TROCO_A1, ctx)).toEqual([])

    // Sem 3 rotas (falta rota mínima)
    const semMinima = { ...STRASBOURG_PADARIA_TROCO_A1, rotas: { completa: STRASBOURG_PADARIA_TROCO_A1.rotas.completa, curta: STRASBOURG_PADARIA_TROCO_A1.rotas.curta } }
    expect(validarInstanciaTarefa(semMinima, ctx).some(e => e.includes('rota obrigatória ausente: minima'))).toBe(true)

    // Sem reencontro
    const semReencontro = { ...STRASBOURG_PADARIA_TROCO_A1, reencontro: [] }
    expect(validarInstanciaTarefa(semReencontro, ctx).some(e => e.includes('reencontro ausente'))).toBe(true)

    // Expressão fora da lista-alvo A1
    const foraDaLista = {
      ...STRASBOURG_PADARIA_TROCO_A1,
      mentorEnsina: {
        ...STRASBOURG_PADARIA_TROCO_A1.mentorEnsina,
        expressoes: [
          ...STRASBOURG_PADARIA_TROCO_A1.mentorEnsina.expressoes.slice(0, -1),
          { papel: 'extra' as const, itens: [], fala: { orig: 'C’est extraordinaire, monsieur le professeur !', rom: '', pt: 'É extraordinário!' } },
        ],
      },
    }
    expect(validarInstanciaTarefa(foraDaLista, ctx).some(e => e.includes('fora da lista-alvo'))).toBe(true)

    // NPC, item e currículo inválidos
    const invalido = {
      ...STRASBOURG_PADARIA_TROCO_A1,
      ganchoNpc: 'fantasma',
      can: ['fr.can.inexistente'],
      premios: {
        ...STRASBOURG_PADARIA_TROCO_A1.premios,
        sozinho: { ...STRASBOURG_PADARIA_TROCO_A1.premios.sozinho, item: 'espada-magica' },
      },
    }
    const erros = validarInstanciaTarefa(invalido, ctx)
    expect(erros.some(e => e.includes('ganchoNpc inválido'))).toBe(true)
    expect(erros.some(e => e.includes('can inexistente'))).toBe(true)
    expect(erros.some(e => e.includes('item de prêmio inexistente'))).toBe(true)
  })
})
