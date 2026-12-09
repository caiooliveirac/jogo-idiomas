// Integração da cena-aula na UI e rede de segurança para árvore roteirizada (#846/#912), sem navegador.
// Prova: (1) sem pauta nada muda; (2) com pauta e API ok abre como aula, avança beats sem fechar antes da fase 5,
// mantém o canal de aparte do professor (#819) visível e salva recapitulação no caderno; (3) com pauta e sem rede,
// erro HTTP/timeout ou `origem: 'local'` (API falhando ou teto diário esgotado), fecha a folha e volta à árvore
// exatamente no `beatAtual`.
import { readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../content/conversa/index.ts'
import { curriculoDe } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { beatsDaPauta, estadoBeatDaPauta, fecharCenaPelaConversa } from '../core/conversa/cena.ts'
import { arvoreSegurancaAtiva, substituiCena, voltarParaArvoreDeAula } from '../core/conversa/gatilho.ts'
import { aplicarRecapitulacaoAula } from '../core/conversa/ponte.ts'
import { PRECO_HAIKU_55 } from '../core/conversa/resposta.ts'
import type { EstadoAula, PautaAula, PedidoTurno, RespostaNpc, ResultadoTurno } from '../core/conversa/tipos.ts'
import { newGame, type Game } from '../core/game.ts'
import { dueWords, emptyVocabStore } from '../core/vocab.ts'
import { criarApp } from '../../server/app.ts'
import { criarArmazem } from '../../server/armazem.ts'
import { criarModelo, somarCustoPorCenaNoLog } from '../../server/modelo.ts'
import { MUNDO } from '../../server/teste-api.ts'
import { criarConta } from './conta.ts'
import {
  criarConversaLivre,
  renderEnsinoHtml,
  renderProgressoAulaHtml,
  renderRecapitulacaoAulaHtml,
  type DepsConversaLivre,
} from './conversa-livre.ts'

// ── Dublê enxuto de DOM para testar a folha da conversa livre sem navegador ──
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
  onclick: ((ev?: unknown) => unknown) | null = null
  onsubmit: ((ev: { preventDefault(): void }) => unknown) | null = null
  listeners: Record<string, Array<(ev: unknown) => unknown>> = {}
  private _text = ''

  constructor(tag: string) { this.tagName = tag.toUpperCase() }

  style = {
    setProperty: () => {},
    getPropertyValue: () => '',
  }

  classList = {
    contains: (c: string) => this.className.split(/\s+/).includes(c),
    add: (c: string) => { if (!this.classList.contains(c)) this.className = `${this.className} ${c}`.trim() },
    remove: (c: string) => { this.className = this.className.split(/\s+/).filter(x => x && x !== c).join(' ') },
    toggle: (c: string, force?: boolean) => {
      const on = force ?? !this.classList.contains(c)
      if (on) this.classList.add(c); else this.classList.remove(c)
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
      this.dataset[name.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = val
    }
  }

  getAttribute(name: string): string | null {
    if (name === 'id') return this.id || null
    if (name === 'class') return this.className || null
    return this.attrs[name] ?? null
  }

  get textContent(): string {
    return this.children.length ? this._text + this.children.map(c => c.textContent).join('') : this._text
  }

  set textContent(v: string) { this.children = []; this._text = v }

  set innerHTML(html: string) {
    this.children = []; this._text = ''
    if (html) parseInto(this, html)
  }

  append(...nodes: FakeEl[]) { for (const n of nodes) { n.parent = this; this.children.push(n) } }
  remove() { if (this.parent) { this.parent.children = this.parent.children.filter(c => c !== this); this.parent = null } }
  contains(other: unknown): boolean { return other === this || this.children.some(c => c.contains(other)) }
  focus() {}
  scrollIntoView() {}
  addEventListener(type: string, fn: (ev: unknown) => unknown) { (this.listeners[type] ??= []).push(fn) }
  click() {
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
    if (tagMatch) { if (this.tagName !== tagMatch[0].toUpperCase()) return false; rest = rest.slice(tagMatch[0].length) }
    const idMatch = /#([a-z0-9_-]+)/gi
    let m: RegExpExecArray | null
    while ((m = idMatch.exec(rest)) !== null) if (this.id !== m[1]) return false
    const clsMatch = /\.([a-z0-9_-]+)/gi
    while ((m = clsMatch.exec(rest)) !== null) if (!this.classList.contains(m[1])) return false
    const attrMatch = /\[([a-z0-9_-]+)(?:="([^"]*)")?\]/gi
    while ((m = attrMatch.exec(rest)) !== null) {
      const k = m[1], v = m[2]
      const actual = k === 'hidden' ? (this.hidden ? '' : undefined)
        : k.startsWith('data-') ? this.dataset[k.slice(5).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())]
        : this.attrs[k]
      if (actual === undefined || (v !== undefined && actual !== v)) return false
    }
    return true
  }

  matchesChain(parts: string[]): boolean {
    if (!this.matchesSimple(parts[parts.length - 1])) return false
    if (parts.length === 1) return true
    let cur = this.parent, idx = parts.length - 2
    while (cur && idx >= 0) { if (cur.matchesSimple(parts[idx])) idx--; cur = cur.parent }
    return idx < 0
  }

  querySelectorAll(selector: string): FakeEl[] {
    const groups = selector.split(',').map(s => s.trim().split(/\s+/).filter(Boolean))
    const out: FakeEl[] = []
    const walk = (n: FakeEl) => {
      for (const c of n.children) { if (groups.some(g => c.matchesChain(g))) out.push(c); walk(c) }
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
      for (let i = stack.length - 1; i > 0; i--) if (stack[i].tagName === closeTag) { stack.length = i; break }
    } else if (m[2]) {
      const tag = m[2].toLowerCase()
      const el = new FakeEl(tag)
      const attrRe = /([a-z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/gi
      let am: RegExpExecArray | null
      while ((am = attrRe.exec(m[3] ?? '')) !== null) el.setAttribute(am[1], decodeHtml(am[2] ?? am[3] ?? ''))
      top.append(el)
      if (!m[4] && !VOID_TAGS.has(tag)) stack.push(el)
    } else if (m[5]) {
      const text = decodeHtml(m[5])
      if (!top.children.length) top.textContent = (top.textContent || '') + text
      else { const span = new FakeEl('#text'); span.textContent = text; top.append(span) }
    }
  }
}

function comDomFalso<T>(fn: (body: FakeEl) => Promise<T>): Promise<T> {
  const body = new FakeEl('body')
  const origDoc = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const origWin = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'document', { value: { body, createElement: (t: string) => new FakeEl(t), activeElement: null }, configurable: true })
  Object.defineProperty(globalThis, 'window', { value: { innerHeight: 844 }, configurable: true })
  return fn(body).finally(() => {
    if (origDoc) Object.defineProperty(globalThis, 'document', origDoc); else delete (globalThis as { document?: unknown }).document
    if (origWin) Object.defineProperty(globalThis, 'window', origWin); else delete (globalThis as { window?: unknown }).window
  })
}

const T0 = Date.UTC(2026, 11, 9, 10)
const PAUTA_MALA: PautaAula = {
  id: 'dublin-mala-ciaran',
  npc: 'ciaran',
  node: 'ciaran_mala',
  beats: ['ciaran_mala', 'ciaran_etiqueta', 'ciaran_achados'],
  done: 'ciaran:mala',
  funcao: 'oferecer ajuda e lidar com mala esquecida',
  itensCaderno: [
    { orig: 'Can I help?', pt: 'Posso ajudar?', nota: 'oferta direta' },
    { orig: 'a green bag', pt: 'uma mala verde', nota: 'cor antes do substantivo' },
    { orig: 'I can find the owner.', pt: 'Eu posso achar o dono.', nota: 'rota de busca' },
  ],
}

const respostaBase = (extra: Partial<RespostaNpc> = {}): RespostaNpc => ({
  fala: [{ orig: 'Look, a green bag on platform two.', rom: '', pt: 'Olha, uma mala verde na plataforma dois.' }],
  sentido: 'ok', entendeu: true, reformulacao: [], correcao: [],
  ensino: [{ orig: 'Can I help?', rom: '', pt: 'Posso ajudar?', nota: 'Use Can I help? para oferecer ajuda de forma direta; Could I help you? é mais polido.' }],
  sugestoes: [
    { orig: 'Can I help?', rom: '', pt: 'Posso ajudar?' },
    { orig: 'Is it a green bag?', rom: '', pt: 'É uma mala verde?' },
  ],
  lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'mala', acao: 'nenhuma', item: '',
  ...extra,
})

function criarJogoDublinComPauta(): Game {
  return newGame(
    { ...world.cities.dublin.content, pautas: [PAUTA_MALA] },
    world.cities.dublin.map,
    'A1',
    { now: T0, freeExplore: true },
    rpg,
  )
}

function criarContaTeste(online = true) {
  const mapa = new Map<string, string>()
  const armazenamento = { getItem: (k: string) => mapa.get(k) ?? null, setItem: (k: string, v: string) => { mapa.set(k, v) } }
  const conta = criarConta({
    vocabLocal: () => emptyVocabStore(), aoVocabDaConta: () => {}, armazenamento,
    semRede: () => !online, ponteDados: null,
  })
  if (online) Object.assign(conta, { contaId: () => 'conta-aula-1', conectar: async () => true })
  return { conta, armazenamento }
}

describe('cena-aula na UI (#846/#912): renderização, pauta, aparte do professor e rede de segurança', () => {
  let srv: Server | null = null
  afterEach(() => { srv?.close(); srv = null })

  it('funções puras de UI: progresso em 5 tempos, recapitulação no caderno e aparte do professor (#819)', () => {
    expect(renderProgressoAulaHtml(null)).toBe('')
    const barra = renderProgressoAulaHtml({ pautaId: 'dublin-mala-ciaran', fase: 2, numeroFase: 2 })
    expect(barra).toContain('cl-aula-progresso')
    expect(barra).toContain('Aula · 2/5 · Modelo')
    expect(barra).toContain('data-pauta="dublin-mala-ciaran"')

    const aparte = renderEnsinoHtml(
      [{ orig: 'Could I help you?', rom: '', pt: 'Posso te ajudar?', nota: 'Mais polido que Can I help?' }],
      { orig: true, rom: false, pt: true },
      'en',
    )
    expect(aparte).toContain('cl-ensino-grupo')
    expect(aparte).toContain('Aparte do professor')
    expect(aparte).toContain('Could I help you?')
    expect(aparte).toContain('Mais polido que Can I help?')

    const recap = renderRecapitulacaoAulaHtml(
      { pautaId: 'dublin-mala-ciaran', fase: 5, concluida: true, recapitulacao: 'Você praticou ajuda e descrição da mala.', itensCaderno: [...PAUTA_MALA.itensCaderno!] },
      { orig: true, rom: false, pt: true },
      'en',
    )
    expect(recap).toContain('cl-aula-recap')
    expect(recap).toContain('Recapitulação no caderno (3)')
    expect(recap).toContain('a green bag')
  })

  it('sem pauta: não envia campos de pauta, não exibe barra de aula e sem rede cai no motor local sem voltar para árvore', async () => {
    await comDomFalso(async body => {
      const { conta, armazenamento } = criarContaTeste(false)
      const fallbacks: Array<{ npc: string; beat: string; motivo: string }> = []
      const cl = criarConversaLivre({
        conta,
        fichas: FICHAS.dublin,
        percurso: PERCURSOS.en,
        itens: curriculoDe('en')!.itens,
        nivel: () => 'A1', hora: () => 10, tJogo: () => T0, dinheiro: () => 1000, missao: () => '', revisar: () => [],
        aoResultado: () => {}, aoFechar: () => {},
        voltarParaArvore: (npc, beat, motivo) => { fallbacks.push({ npc, beat, motivo }) },
        armazenamento, fabricaVoz: null, ponteDados: null, semRede: () => true,
      })
      const abriu = await cl.abrir('ciaran')
      expect(abriu).toBe(true)
      expect(cl.aberta()).toBe(true)
      expect(fallbacks).toEqual([])
      const raiz = body.querySelector('#conversaLivre')!
      expect(raiz.querySelector('.cl-aula-barra')!.hidden).toBe(true)
      expect(raiz.querySelector('.cl-status')!.textContent).toContain('conversa local')
      cl.fechar()
    })
  })

  it('com pauta e API ok: envia pautaId/beatAtual/beatResolvido, avança beats sem fechar antes da fase 5, mantém aparte visível e salva caderno', async () => {
    await comDomFalso(async body => {
      const g = criarJogoDublinComPauta()
      const beats = beatsDaPauta(g, PAUTA_MALA)
      let estado = { pautaId: PAUTA_MALA.id, beatAtual: 'ciaran_mala', beatResolvido: false }
      const pedidos: PedidoTurno[] = []
      const { conta, armazenamento } = criarContaTeste(true)

      let turnoNum = 0
      const fetchOk: typeof fetch = (async (url, init) => {
        if (!String(url).endsWith('/conversa/turno')) return new Response('{}', { status: 200 })
        const ped = JSON.parse(String(init?.body ?? '{}')) as PedidoTurno
        pedidos.push(ped)
        turnoNum++
        const faseNum = Math.min(5, turnoNum) as 1 | 2 | 3 | 4 | 5
        const aula: EstadoAula = {
          pautaId: ped.pautaId!,
          fase: faseNum,
          numeroFase: faseNum,
          beatAtual: ped.beatAtual,
          beatResolvido: ped.beatResolvido,
          concluida: faseNum === 5,
          ...(faseNum === 5 ? { recapitulacao: 'Ótimo treino na plataforma 2!', itensCaderno: [...PAUTA_MALA.itensCaderno!] } : {}),
        }
        const resultado: ResultadoTurno = {
          turno: ped.turno,
          resposta: respostaBase({ acao: faseNum === 5 ? 'despedir' : 'nenhuma' }),
          evidencias: [],
          venda: null,
          metricas: { modelo: 'claude-teste', latenciaMs: 120, entrada: 200, saida: 90, cacheLeitura: 1000, cacheEscrita: 0, custoUsd: 0.0012, origem: 'api' },
          erros: { novos: [], acertou: [] },
          repetido: false,
          aula,
        }
        return new Response(JSON.stringify({ resultado }), { status: 200, headers: { 'content-type': 'application/json' } })
      }) as typeof fetch

      const cl = criarConversaLivre({
        conta,
        fichas: FICHAS.dublin,
        percurso: PERCURSOS.en,
        itens: curriculoDe('en')!.itens,
        nivel: () => 'A1', hora: () => 10, tJogo: () => T0, dinheiro: () => 1000, missao: () => 'ciaran_mala', revisar: () => [],
        pautaPara: npc => (npc === 'ciaran' ? estadoBeatDaPauta(g, npc, PAUTA_MALA, estado) : null),
        aoResultado: (r, ficha, turno) => {
          if (turno.entrada && !estado.beatResolvido) {
            const cena = fecharCenaPelaConversa(g, ficha.id, { texto: turno.entrada, entrada: turno.canal, somenteNos: beats })
            if (cena) estado = { pautaId: PAUTA_MALA.id, beatAtual: cena.beatAtual, beatResolvido: cena.beatResolvido }
          }
          if (r.aula?.itensCaderno?.length) {
            aplicarRecapitulacaoAula(g, r.aula.itensCaderno, { lang: ficha.lang, npc: ficha.id, pautaId: r.aula.pautaId, agora: T0 })
          }
        },
        aoFechar: () => {},
        armazenamento, fabricaVoz: null, ponteDados: null, fetch: fetchOk, semRede: () => false,
      })

      // Turno 1 (abertura): fase 1
      await cl.abrir('ciaran')
      expect(cl.aberta()).toBe(true)
      const raiz = body.querySelector('#conversaLivre')!
      expect(pedidos[0]).toMatchObject({ pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_mala', beatResolvido: false })
      expect(raiz.querySelector('.cl-aula-barra')!.hidden).toBe(false)
      expect(raiz.querySelector('.cl-aula-progresso')!.textContent).toContain('1/5')
      // Canal de aparte do professor (#819) visível na mesma tela
      expect(raiz.querySelector('.cl-ensino-grupo')!.textContent).toContain('Aparte do professor')

      const enviarTexto = async (txt: string) => {
        raiz.querySelector('form.cl-form input')!.value = txt
        raiz.querySelector('form.cl-form')!.requestSubmit()
        await new Promise(r => setTimeout(r, 0))
      }

      // Turno 2: resolve beat 1 (ciaran_mala → ciaran_etiqueta) sem fechar a conversa
      await enviarTexto('Can I help?')
      expect(g.state.flags).toContain('mala:aberta')
      expect(estado).toEqual({ pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_etiqueta', beatResolvido: false })
      expect(cl.aberta()).toBe(true)

      // Turno 3: resolve beat 2 (Rota A) sem fechar antes da fase 5
      await enviarTexto('I can find the owner.')
      expect(pedidos[2]).toMatchObject({ pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_etiqueta', beatResolvido: false })
      expect(g.state.flags).toEqual(expect.arrayContaining(['mala:investigar', 'mala:decidiu', 'ciaran:mala']))
      expect(estado).toEqual({ pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_etiqueta', beatResolvido: true })
      expect(cl.aberta()).toBe(true)

      // Turno 4 (variação): envia beatResolvido: true
      await enviarTexto('It is a red bag.')
      expect(pedidos[3]).toMatchObject({ pautaId: 'dublin-mala-ciaran', beatAtual: 'ciaran_etiqueta', beatResolvido: true })
      expect(cl.aberta()).toBe(true)

      // Turno 5 (fase 5 - recapitulação): renderiza bloco e salva itens no Caderno
      await enviarTexto('Thanks a million!')
      expect(raiz.querySelector('.cl-aula-progresso')!.textContent).toContain('5/5')
      expect(raiz.querySelector('.cl-aula-recap')!.textContent).toContain('Recapitulação no caderno (3)')
      const vencidas = dueWords(g.state.vocab, { lang: 'en', now: T0, limit: 10 }).map(e => e.termo)
      expect(vencidas).toEqual(expect.arrayContaining(['Can I help', 'a green bag', 'I can find the owner']))
      cl.fechar()
    })
  })

  it('rede de segurança (timeout): fecha conversa livre e volta para a árvore com motivo timeout', async () => {
    await comDomFalso(async body => {
      const g = criarJogoDublinComPauta()
      const { conta, armazenamento } = criarContaTeste(true)
      const fallbacks: Array<{ npc: string; beat: string; motivo: string }> = []
      const fetchLento: typeof fetch = ((_url, init) => new Promise((_res, rej) => {
        init?.signal?.addEventListener('abort', () => rej(new Error('tempo esgotado')), { once: true })
      })) as typeof fetch
      const cl = criarConversaLivre({
        conta, fichas: FICHAS.dublin, percurso: PERCURSOS.en, itens: curriculoDe('en')!.itens,
        nivel: () => 'A1', hora: () => 10, tJogo: () => T0, dinheiro: () => 1000, missao: () => 'ciaran_mala', revisar: () => [],
        pautaPara: () => ({ pautaId: PAUTA_MALA.id, beatAtual: 'ciaran_mala', beatResolvido: false }),
        voltarParaArvore: (npc, beat, motivo) => {
          fallbacks.push({ npc, beat, motivo })
          voltarParaArvoreDeAula(g, npc, beat, motivo)
        },
        aoResultado: () => {}, aoFechar: () => {},
        armazenamento, fabricaVoz: null, ponteDados: null, fetch: fetchLento, timeoutMs: 25, semRede: () => false,
      })
      const abriu = await cl.abrir('ciaran')
      expect(abriu).toBe(false)
      expect(cl.aberta()).toBe(false)
      expect(body.querySelector('#conversaLivre')).toBeNull()
      expect(fallbacks).toEqual([{ npc: 'ciaran', beat: 'ciaran_mala', motivo: 'timeout' }])
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.node).toBe('ciaran_mala')
    })
  })

  it('rede de segurança (1) sem rede na abertura: fecha conversa livre e aciona voltarParaArvore no beatAtual', async () => {
    await comDomFalso(async body => {
      const g = criarJogoDublinComPauta()
      const { conta, armazenamento } = criarContaTeste(false)
      const fallbacks: Array<{ npc: string; beat: string; motivo: string }> = []
      const cl = criarConversaLivre({
        conta, fichas: FICHAS.dublin, percurso: PERCURSOS.en, itens: curriculoDe('en')!.itens,
        nivel: () => 'A1', hora: () => 10, tJogo: () => T0, dinheiro: () => 1000, missao: () => 'ciaran_mala', revisar: () => [],
        pautaPara: () => ({ pautaId: PAUTA_MALA.id, beatAtual: 'ciaran_mala', beatResolvido: false }),
        voltarParaArvore: (npc, beat, motivo) => {
          fallbacks.push({ npc, beat, motivo })
          voltarParaArvoreDeAula(g, npc, beat, motivo)
        },
        aoResultado: () => {}, aoFechar: () => {},
        armazenamento, fabricaVoz: null, ponteDados: null, semRede: () => true,
      })

      const abriu = await cl.abrir('ciaran')
      expect(abriu).toBe(false)
      expect(cl.aberta()).toBe(false)
      expect(body.querySelector('#conversaLivre')).toBeNull()
      expect(fallbacks).toEqual([{ npc: 'ciaran', beat: 'ciaran_mala', motivo: 'sem-rede' }])
      // Jogo abriu exatamente o beatAtual na árvore roteirizada e bloqueou reabertura da conversa livre
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.talking).toBe('ciaran')
      expect(g.state.node).toBe('ciaran_mala')
      expect(arvoreSegurancaAtiva(g, 'ciaran', 'ciaran_mala')).toBe(true)
      expect(substituiCena(g, 'ciaran', false)).toBe(false)
      // Não poluiu a partida local da conta com turno local descartado
      expect(conta.partida().conversas).toHaveLength(0)
    })
  })

  it('rede de segurança (2) erro HTTP durante turno no meio da aula: volta para a árvore exatamente no beatAtual (ciaran_etiqueta)', async () => {
    await comDomFalso(async body => {
      const g = criarJogoDublinComPauta()
      const beats = beatsDaPauta(g, PAUTA_MALA)
      let estado = { pautaId: PAUTA_MALA.id, beatAtual: 'ciaran_mala', beatResolvido: false }
      const { conta, armazenamento } = criarContaTeste(true)
      const fallbacks: Array<{ npc: string; beat: string; motivo: string }> = []
      let chamadas = 0

      const fetchFalhaNoSegundo: typeof fetch = (async (url, init) => {
        if (!String(url).endsWith('/conversa/turno')) return new Response('{}', { status: 200 })
        chamadas++
        const ped = JSON.parse(String(init?.body ?? '{}')) as PedidoTurno
        if (chamadas <= 2) {
          const resultado: ResultadoTurno = {
            turno: ped.turno, resposta: respostaBase(), evidencias: [], venda: null,
            metricas: { modelo: 'claude-teste', latenciaMs: 80, entrada: 100, saida: 50, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0.001, origem: 'api' },
            erros: { novos: [], acertou: [] }, repetido: false,
            aula: { pautaId: PAUTA_MALA.id, fase: chamadas as 1 | 2, numeroFase: chamadas as 1 | 2 },
          }
          return new Response(JSON.stringify({ resultado }), { status: 200, headers: { 'content-type': 'application/json' } })
        }
        return new Response(JSON.stringify({ erro: 'serviço indisponível' }), { status: 503 })
      }) as typeof fetch

      const cl = criarConversaLivre({
        conta, fichas: FICHAS.dublin, percurso: PERCURSOS.en, itens: curriculoDe('en')!.itens,
        nivel: () => 'A1', hora: () => 10, tJogo: () => T0, dinheiro: () => 1000, missao: () => '', revisar: () => [],
        pautaPara: () => estado,
        voltarParaArvore: (npc, beat, motivo) => {
          fallbacks.push({ npc, beat, motivo })
          voltarParaArvoreDeAula(g, npc, beat, motivo)
        },
        aoResultado: (_r, ficha, turno) => {
          if (turno.entrada) {
            const cena = fecharCenaPelaConversa(g, ficha.id, { texto: turno.entrada, entrada: turno.canal, somenteNos: beats })
            if (cena) estado = { pautaId: PAUTA_MALA.id, beatAtual: cena.beatAtual, beatResolvido: cena.beatResolvido }
          }
        },
        aoFechar: () => {},
        armazenamento, fabricaVoz: null, ponteDados: null, fetch: fetchFalhaNoSegundo, semRede: () => false,
      })

      await cl.abrir('ciaran')
      const raiz = body.querySelector('#conversaLivre')!
      // Turno 1 avança ciaran_mala → ciaran_etiqueta
      raiz.querySelector('form.cl-form input')!.value = 'Can I help?'
      raiz.querySelector('form.cl-form')!.requestSubmit()
      await new Promise(r => setTimeout(r, 0))
      expect(estado.beatAtual).toBe('ciaran_etiqueta')

      // Turno 2 sofre HTTP 503 → fecha conversa livre e reabre árvore exatamente em ciaran_etiqueta
      raiz.querySelector('form.cl-form input')!.value = 'What colour is it?'
      raiz.querySelector('form.cl-form')!.requestSubmit()
      await new Promise(r => setTimeout(r, 0))

      expect(cl.aberta()).toBe(false)
      expect(body.querySelector('#conversaLivre')).toBeNull()
      expect(fallbacks).toEqual([{ npc: 'ciaran', beat: 'ciaran_etiqueta', motivo: 'erro-http' }])
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.node).toBe('ciaran_etiqueta')
      expect(substituiCena(g, 'ciaran', false)).toBe(false)
    })
  })

  it('rede de segurança (3) API falhando e teto diário esgotado (origem: local no servidor real): volta para árvore e registra log', async () => {
    await comDomFalso(async body => {
      const logs: string[] = []
      let podeGastar = false // simula teto diário esgotado; depois testamos erro da API também
      const clienteFalhando = {
        messages: { create: async () => { throw new Error('500 upstream down') } },
      } as unknown as Parameters<typeof criarModelo>[1]
      const modelo = criarModelo({
        modelo: 'claude-opus-5-5', raciocinio: false, pensamento: 'omitir', maxTokens: 1200, precos: PRECO_HAIKU_55,
        registrar: l => { logs.push(JSON.stringify(l)) },
        podeGastar: () => podeGastar,
        gastou: () => {},
      }, clienteFalhando)

      let t = T0
      srv = createServer(criarApp({
        armazem: criarArmazem('/tmp/nao-usado', { memoria: true, agora: () => t }),
        modelo,
        mundo: { ...MUNDO, pautas: { dublin: [PAUTA_MALA] } },
        agora: () => (t += 1000),
        info: {},
        cookieSeguro: false,
      }))
      await new Promise<void>(r => srv!.listen(0, '127.0.0.1', r))
      const apiBase = `http://127.0.0.1:${(srv!.address() as AddressInfo).port}/jogo/api`
      let cookieAtual = ''
      const fetchSrv: typeof fetch = (async (url, init) => {
        const headers = new Headers(init?.headers)
        if (cookieAtual && !headers.has('cookie')) headers.set('cookie', cookieAtual)
        const r = await fetch(url, { ...init, headers })
        const sc = r.headers.get('set-cookie')
        if (sc) cookieAtual = sc.split(';')[0]
        return r
      }) as typeof fetch

      for (const caso of ['teto-diario', 'api-falhou'] as const) {
        podeGastar = caso === 'api-falhou'
        const g = criarJogoDublinComPauta()
        const mapa = new Map<string, string>()
        const armazenamento = { getItem: (k: string) => mapa.get(k) ?? null, setItem: (k: string, v: string) => { mapa.set(k, v) } }
        const conta = criarConta({
          vocabLocal: () => emptyVocabStore(), aoVocabDaConta: () => {}, armazenamento,
          fetch: fetchSrv, apiBase, semRede: () => false, ponteDados: null,
        })
        await conta.conectar()
        const fallbacks: Array<{ npc: string; beat: string; motivo: string }> = []
        const cl = criarConversaLivre({
          conta, fichas: FICHAS.dublin, percurso: PERCURSOS.en, itens: curriculoDe('en')!.itens,
          nivel: () => 'A1', hora: () => 10, tJogo: () => T0, dinheiro: () => 1000, missao: () => 'ciaran_mala', revisar: () => [],
          pautaPara: () => ({ pautaId: PAUTA_MALA.id, beatAtual: 'ciaran_mala', beatResolvido: false }),
          voltarParaArvore: (npc, beat, motivo) => {
            fallbacks.push({ npc, beat, motivo })
            voltarParaArvoreDeAula(g, npc, beat, motivo)
          },
          aoResultado: () => {}, aoFechar: () => {},
          armazenamento, fabricaVoz: null, ponteDados: null, fetch: fetchSrv, apiBase, semRede: () => false,
        })

        const abriu = await cl.abrir('ciaran')
        expect(abriu, caso).toBe(false)
        expect(cl.aberta(), caso).toBe(false)
        expect(body.querySelector('#conversaLivre'), caso).toBeNull()
        expect(fallbacks, caso).toEqual([{ npc: 'ciaran', beat: 'ciaran_mala', motivo: 'local' }])
        expect(g.state.phase, caso).toBe('dialogo')
        expect(g.state.node, caso).toBe('ciaran_mala')
        expect(substituiCena(g, 'ciaran', false), caso).toBe(false)
      }

      // Log do servidor registrou pauta e fase em ambos os cenários sem cobrança indevida
      expect(logs.some(l => l.includes('"erro":"teto-diario"') && l.includes('"pauta":"dublin-mala-ciaran"'))).toBe(true)
      expect(logs.some(l => l.includes('500 upstream down') && l.includes('"pauta":"dublin-mala-ciaran"'))).toBe(true)
      expect(somarCustoPorCenaNoLog(logs).totalUsd).toBe(0)
    })
  })

  it('integração em src/main.ts: liga pautaPara, voltarParaArvore, pautaAtivaParaCena e aplicarRecapitulacaoAula', () => {
    const mainSrc = readFileSync(new URL('../main.ts', import.meta.url), 'utf8')
    expect(mainSrc).toContain('pautaPara:')
    expect(mainSrc).toContain('voltarParaArvore:')
    expect(mainSrc).toContain('voltarParaArvoreDeAula')
    expect(mainSrc).toContain('pautaAtivaParaCena')
    expect(mainSrc).toContain('aplicarRecapitulacaoAula')
  })
})
