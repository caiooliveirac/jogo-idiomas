// Vocabulário tocável (issue #3): transforma palavras/expressões do lexicon em botões acessíveis
// e exibe painel com significado, contexto, áudio (só quando há mp3) e salvamento sem duplicatas.
import { rtlAttr } from './direcao-texto.ts'
import type { LevelTuning, Line, Word } from '../core/types.ts'
import type { VocabEntry, VocabSource } from '../core/vocab.ts'


export function esc(s: string): string {
  return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
}

const LETTER_RE = /[\p{L}\p{M}]/u

export interface VocabSegment {
  text: string
  word?: Word
}

/**
 * Quebra um texto em trechos simples e palavras/expressões casadas pelo lexicon,
 * sem sobreposição e expandindo para a palavra inteira quando o regex casa um radical (ex.: Brezel -> Brezeln).
 */
export function tokenizeVocabText(text: string, lexicon: readonly Word[]): VocabSegment[] {
  if (!text || !lexicon.length) return text ? [{ text }] : []

  interface Match { start: number; end: number; word: Word }
  const raw: Match[] = []

  for (const word of lexicon) {
    let re: RegExp
    try {
      re = new RegExp(word.re, 'giu')
    } catch {
      continue
    }
    let m: RegExpExecArray | null
    while ((m = re.exec(text)) !== null) {
      if (!m[0]) { re.lastIndex++; continue }
      let start = m.index
      let end = start + m[0].length
      while (start > 0 && LETTER_RE.test(text[start - 1])) start--
      while (end < text.length && LETTER_RE.test(text[end])) end++
      raw.push({ start, end, word })
    }
  }

  if (!raw.length) return [{ text }]

  // Mais cedo primeiro; em empate, a expressão mais longa vence (ex.: "noch einmal").
  raw.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start))

  const chosen: Match[] = []
  let cursor = 0
  for (const m of raw) {
    if (m.start < cursor) continue
    chosen.push(m)
    cursor = m.end
  }

  const out: VocabSegment[] = []
  let pos = 0
  for (const m of chosen) {
    if (m.start > pos) out.push({ text: text.slice(pos, m.start) })
    out.push({ text: text.slice(m.start, m.end), word: m.word })
    pos = m.end
  }
  if (pos < text.length) out.push({ text: text.slice(pos) })
  return out
}

export interface VocabTextOpts {
  lineIdx?: number
  context?: string
  contextPt?: string
  source?: string
}

/**
 * Função pura: devolve HTML seguro com cada palavra/expressão do lexicon como botão acessível
 * (classe `alvo-toque` para alvo mínimo >= 44px no celular e `aria-label`).
 */
export function renderVocabText(
  text: string,
  lexicon: readonly Word[],
  opts: VocabTextOpts = {},
): string {
  const segs = tokenizeVocabText(text, lexicon)
  const lineAttr = opts.lineIdx !== undefined ? ` data-line="${opts.lineIdx}"` : ''
  const srcAttr = opts.source ? ` data-source="${esc(opts.source)}"` : ''
  const ctxAttr = opts.context ? ` data-ctx="${esc(opts.context)}"` : ''
  const ctxPtAttr = opts.contextPt ? ` data-ctx-pt="${esc(opts.contextPt)}"` : ''

  return segs.map(seg => {
    if (!seg.word) return esc(seg.text)
    const display = seg.text
    const aria = display.toLowerCase() === seg.word.de.toLowerCase()
      ? `Consultar vocabulário: ${seg.word.de}`
      : `Consultar vocabulário: ${display} (${seg.word.de})`
    return `<button type="button" class="vocab-alvo alvo-toque" data-vocab="${esc(seg.word.de)}"${lineAttr}${srcAttr}${ctxAttr}${ctxPtAttr} aria-label="${esc(aria)}">${esc(display)}</button>`
  }).join('')
}

/** Chave da proposta P-41: em A2 e B1, um palpite entre três sentidos antes da tradução. `false` volta ao painel antigo. */
export const PALPITE_ANTES_DA_GLOSA = true

/** Palpite antes da tradução: três sentidos em português, um deles o certo. */
export interface VocabGuess { options: string[]; correct: number; chosen: number | null }

const ARTIGO_RE = /^(?:der|die|das|le|la|les|un|une)\s|^l['’]/i
function fnv(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) }
  return h >>> 0
}

/**
 * Monta as três opções do palpite com sentidos de outras palavras do mesmo `lexicon`, de preferência da mesma
 * classe (com ou sem artigo). Determinístico: muda com `semente` (ex.: quantas vezes a palavra já foi consultada).
 * Devolve null se não houver dois distratores. Acertar é reconhecimento, nunca prova de que o jogador lembra.
 */
export function opcoesDePalpite(word: Word, lexicon: readonly Word[], semente = 0): VocabGuess | null {
  if (!word.pt) return null
  const nome = ARTIGO_RE.test(word.de)
  const vistos = new Set([word.pt])
  const distratores = lexicon
    .filter(w => w.de !== word.de && w.pt)
    .map(w => ({ pt: w.pt, classe: ARTIGO_RE.test(w.de) === nome ? 0 : 1, ordem: fnv(`${word.de}|${w.de}|${semente}`) }))
    .sort((a, b) => a.classe - b.classe || a.ordem - b.ordem)
    .filter(d => !vistos.has(d.pt) && Boolean(vistos.add(d.pt)))
    .slice(0, 2).map(d => d.pt)
  if (distratores.length < 2) return null
  const correct = fnv(`${word.de}|${semente}`) % 3
  const options = [...distratores]
  options.splice(correct, 0, word.pt)
  return { options, correct, chosen: null }
}

/** Termo com o artigo alemão em cor fixa (der azul, die vermelho, das verde): o gênero entra junto com a palavra (P-43). */
export function termoHtml(term: string, lang: string): string {
  if (lang !== 'de') return esc(term)
  return term.split(' / ').map(parte => {
    const m = /^(der|die|das)\s+(.+)$/i.exec(parte)
    return m ? `<span class="art art-${m[1].toLowerCase()}">${esc(m[1])}</span> ${esc(m[2])}` : esc(parte)
  }).join(' / ')
}

export interface VocabPanelView {
  term: string
  pt: string
  context: string
  contextPt?: string
  lang: string
  gloss: LevelTuning['gloss']
  translationRevealed: boolean
  hasAudio: boolean
  audioContext?: string
  saved: boolean
  duplicateNotice: boolean
  assistedLookups: number
  retrievals: number
  /** Palpite em curso ou já dado (P-41). Ausente = painel sem palpite. */
  guess?: VocabGuess | null
}

/**
 * Função pura: devolve o HTML do painel de vocabulário.
 * - A1 (`sempre`) e A2 (`toque`): tradução visível ao abrir o painel.
 * - B1 (`ajuda`): mostra primeiro o contexto no idioma alvo; tradução só com toque extra (conta como assistência).
 * - Sem áudio pré-gravado (`hasAudio === false`): botão "Ouvir" ausente (nunca quebrado).
 * - Salvar duas vezes: mostra aviso "Já está na sua lista" sem duplicar.
 * - Com `guess` ainda sem escolha: mostra a frase, três sentidos para escolher e o botão de ver a tradução (pular).
 */
export function renderVocabPanel(v: VocabPanelView): string {
  const aguardaPalpite = Boolean(v.guess && v.guess.chosen === null && !v.translationRevealed)
  const showPt = !aguardaPalpite && (v.gloss !== 'ajuda' || v.translationRevealed)
  const showCtxPt = Boolean(v.contextPt) && (v.gloss === 'sempre' || v.translationRevealed)

  const veredito = v.guess && v.guess.chosen !== null
    ? (v.guess.chosen === v.guess.correct
      ? '<p class="vocab-palpite-certo" role="status">Isso mesmo!</p>'
      : '<p class="vocab-palpite-quase" role="status">Quase. Aqui quer dizer:</p>')
    : ''
  const revelar = `<button type="button" class="vocab-revelar alvo-toque" data-vocab-action="reveal" aria-label="${esc(`Mostrar tradução de ${v.term}`)}">${v.gloss === 'ajuda' ? 'Ver tradução (conta como ajuda)' : 'Ver tradução'}</button>`
  const ptBlock = showPt
    ? `${veredito}<p class="vocab-pt">${esc(v.pt)}</p>${v.gloss === 'ajuda' ? '<p class="vocab-assist-hint">Tradução revelada (conta como assistência).</p>' : ''}`
    : aguardaPalpite
      ? `<div class="vocab-palpite"><p class="vocab-palpite-pergunta">O que você acha que é?</p>${v.guess!.options.map((o, i) => `<button type="button" class="vocab-opcao alvo-toque" data-vocab-action="guess" data-idx="${i}">${esc(o)}</button>`).join('')}${revelar}</div>`
      : `<div class="vocab-b1-gate">${revelar}</div>`

  const audioBtn = v.hasAudio
    ? `<button type="button" class="vocab-ouvir alvo-toque" data-vocab-action="audio" aria-label="${esc(`Ouvir frase com ${v.term}`)}">🔊 Ouvir</button>`
    : ''

  const saveLabel = v.duplicateNotice
    ? '✓ Já está na sua lista'
    : v.saved
      ? '✓ Salvo para revisão'
      : '＋ Salvar para revisão'

  const saveAria = v.duplicateNotice
    ? `${v.term} já está na sua lista de revisão`
    : v.saved
      ? `${v.term} salvo na lista de revisão`
      : `Salvar ${v.term} para revisão`

  const statusHtml = v.duplicateNotice
    ? '<p class="vocab-status duplicado" role="status">Já está na sua lista de revisão.</p>'
    : v.saved
      ? '<p class="vocab-status salvo" role="status">Salvo para revisão espaçada.</p>'
      : ''

  const lookupsTxt = `${v.assistedLookups} consulta${v.assistedLookups === 1 ? '' : 's'} assistida${v.assistedLookups === 1 ? '' : 's'}`
  const retTxt = `${v.retrievals} recuperaç${v.retrievals === 1 ? 'ão' : 'ões'} sem ajuda`

  return `<div class="vocab-card" role="dialog" aria-modal="false" aria-label="${esc(`Vocabulário: ${v.term}`)}">
    <div class="vocab-topo">
      <strong class="vocab-termo" lang="${esc(v.lang)}"${rtlAttr(v.lang)}>${termoHtml(v.term, v.lang)}</strong>
      <button type="button" class="vocab-fechar alvo-toque" data-vocab-action="close" aria-label="Fechar painel de vocabulário">✕</button>
    </div>
    ${!showPt ? `<p class="vocab-contexto" lang="${esc(v.lang)}"${rtlAttr(v.lang)}>${esc(v.context)}</p>${ptBlock}` : `${ptBlock}<p class="vocab-contexto" lang="${esc(v.lang)}"${rtlAttr(v.lang)}>${esc(v.context)}</p>`}
    ${v.hasAudio && v.audioContext && v.audioContext !== v.context ? `<p class="hint">Áudio de outra fala: <span lang="${esc(v.lang)}"${rtlAttr(v.lang)}>${esc(v.audioContext)}</span></p>` : ''}
    ${showCtxPt && v.contextPt ? `<p class="vocab-contexto-pt">${esc(v.contextPt)}</p>` : ''}
    <div class="vocab-acoes">
      ${audioBtn}
      <button type="button" class="vocab-salvar${v.saved ? ' salvo' : ''} alvo-toque" data-vocab-action="save" aria-label="${esc(saveAria)}">${saveLabel}</button>
    </div>
    ${statusHtml}
    <p class="vocab-nota">Abrir o painel registra reconhecimento assistido, não recuperação (${esc(lookupsTxt)} · ${esc(retTxt)}).</p>
  </div>`
}

export interface VocabRect {
  top: number
  bottom: number
  left?: number
  right?: number
  height?: number
  width?: number
}

export interface VocabPlacement {
  side: 'top' | 'bottom'
  top?: number
  bottom?: number
  maxHeight: number
}

export interface ComputeVocabPlacementOpts {
  viewportHeight: number
  /** Retângulo da fala (ou botão) que o jogador está lendo e não deve ser coberta. */
  anchorRect?: VocabRect | null
  /** Retângulo do painel ativo de conversa (#dialogo ou .cl) quando visível. */
  panelRect?: VocabRect | null
  topInset?: number
  minTopInset?: number
  bottomInset?: number
  gap?: number
}

const validRect = (r?: VocabRect | null): r is VocabRect => Boolean(r && r.bottom > r.top)

/**
 * Calcula posição e altura máxima de `#vocab-painel` no hemisfério oposto à fala/painel ativo,
 * garantindo que a fala consultada permaneça visível sem sobreposição.
 */
export function computeVocabPlacement(opts: ComputeVocabPlacementOpts): VocabPlacement {
  const vh = Math.max(240, Math.round(opts.viewportHeight || 844))
  const topInset = opts.topInset ?? 56
  const minTopInset = opts.minTopInset ?? 12
  const bottomInset = opts.bottomInset ?? 12
  const gap = opts.gap ?? 8
  const cap = Math.max(140, Math.floor(vh * 0.48))

  const anchor = validRect(opts.anchorRect) ? opts.anchorRect : null
  const panel = validRect(opts.panelRect) ? opts.panelRect : null
  const target = anchor ?? panel

  if (!target) {
    return { side: 'top', top: topInset, maxHeight: Math.min(cap, Math.max(140, vh - topInset - bottomInset)) }
  }

  const availAboveMin = Math.floor(target.top - gap - minTopInset)
  const availAbovePref = Math.floor(target.top - gap - topInset)
  const availBelow = Math.floor(vh - target.bottom - gap - bottomInset)

  if (availAboveMin >= availBelow) {
    // Se há espaço confortável acima do painel de conversa inteiro, preserva tanto a fala quanto o topo do diálogo.
    if (panel && panel.top <= target.top) {
      const abovePanelPref = Math.floor(panel.top - gap - topInset)
      if (abovePanelPref >= 180) {
        return { side: 'top', top: topInset, maxHeight: Math.min(cap, abovePanelPref) }
      }
      const abovePanelMin = Math.floor(panel.top - gap - minTopInset)
      if (abovePanelMin >= 180) {
        return { side: 'top', top: minTopInset, maxHeight: Math.min(cap, abovePanelMin) }
      }
    }
    if (availAbovePref >= 180 || availAbovePref >= Math.min(cap, availAboveMin)) {
      return { side: 'top', top: topInset, maxHeight: Math.min(cap, Math.max(80, availAbovePref)) }
    }
    return { side: 'top', top: minTopInset, maxHeight: Math.min(cap, Math.max(80, availAboveMin)) }
  }

  return { side: 'bottom', bottom: bottomInset, maxHeight: Math.min(cap, Math.max(80, availBelow)) }
}

const SPEECH_CONTAINER_SEL = '.fala, .cl-msg, .cl-bolha, .cl-fala, #balao, .choice-vocab'
const ACTIVE_PANEL_SEL = '#dialogo:not([hidden]), #conversaLivre:not([hidden]), .cl:not([hidden])'

function rectOfElement(el: HTMLElement | null | undefined): VocabRect | null {
  const r = el?.getBoundingClientRect?.()
  if (!r || !(r.bottom > r.top || r.height > 0)) return null
  return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height, width: r.width }
}

export interface OpenVocabRequest {
  word: Word
  lang: string
  gloss: LevelTuning['gloss']
  context: string
  contextPt?: string
  line?: Line
  hasAudio: boolean
  fonte: VocabSource
  challengeId?: string
  /** Resumo de missão já concluída não contamina o próximo desafio. */
  retrospectivo?: boolean
  /** Palavras do mesmo idioma de onde saem os distratores do palpite (P-41); sem elas o painel abre como antes. */
  palpiteEntre?: readonly Word[]
  /** Elemento de origem (ex.: botão `.vocab-alvo`) para posicionar `#vocab-painel` sem cobrir a fala. */
  anchorEl?: HTMLElement | null
  /** Retângulo explícito da fala/palavra a manter visível (opcional). */
  anchorRect?: VocabRect | null
}

export interface VocabController {
  open(req: OpenVocabRequest): void
  close(): void
  isOpen(): boolean
}

export interface VocabControllerDeps {
  container: HTMLElement
  onPlayAudio(line: Line): void
  onRevealTranslation?(req: OpenVocabRequest): void
  onSave(req: OpenVocabRequest): { entry: VocabEntry; duplicate: boolean }
  onLookup(req: OpenVocabRequest): VocabEntry
}

/** Controlador DOM do painel de vocabulário, reaproveitado por falas, missões e resumos. */
export function createVocabController(deps: VocabControllerDeps): VocabController {
  let active: (OpenVocabRequest & { translationRevealed: boolean; duplicateNotice: boolean; entry: VocabEntry; guess: VocabGuess | null; resolvedAnchor: HTMLElement | null }) | null = null

  let previousFocus: HTMLElement | null = null

  function clearPlacement() {
    if (deps.container.dataset) delete deps.container.dataset.posicao
    deps.container.style.top = ''
    deps.container.style.bottom = ''
    deps.container.style.maxHeight = ''
  }

  function applyPlacement() {
    if (!active) return
    const vh = (typeof visualViewport !== 'undefined' && visualViewport?.height)
      || (typeof window !== 'undefined' ? window.innerHeight : 0)
      || 844
    const speechEl = (active.resolvedAnchor?.closest?.(SPEECH_CONTAINER_SEL) as HTMLElement | null) ?? active.resolvedAnchor
    const anchorRect = active.anchorRect ?? rectOfElement(speechEl)
    const activePanel = typeof document !== 'undefined' ? document.querySelector<HTMLElement>(ACTIVE_PANEL_SEL) : null
    const panelRect = rectOfElement(activePanel)
    const placement = computeVocabPlacement({ viewportHeight: vh, anchorRect, panelRect })
    if (deps.container.dataset) deps.container.dataset.posicao = placement.side
    if (placement.side === 'bottom') {
      deps.container.style.top = 'auto'
      deps.container.style.bottom = `${placement.bottom ?? 12}px`
    } else {
      deps.container.style.bottom = 'auto'
      deps.container.style.top = `${placement.top ?? 12}px`
    }
    deps.container.style.maxHeight = `${placement.maxHeight}px`
  }

  const vv = typeof visualViewport === 'undefined' ? null : visualViewport
  vv?.addEventListener('resize', () => { if (active && !deps.container.hidden) applyPlacement() })

  function paint() {
    const action = (typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null)?.dataset?.vocabAction : undefined)
    if (!active) {
      deps.container.hidden = true
      deps.container.innerHTML = ''
      clearPlacement()
      const target = previousFocus
      previousFocus = null
      if (target?.isConnected) requestAnimationFrame(() => target.focus())
      return
    }
    const view: VocabPanelView = {
      term: active.word.de,
      pt: active.word.pt,
      context: active.context,
      contextPt: active.contextPt,
      lang: active.lang,
      gloss: active.gloss,
      translationRevealed: active.translationRevealed,
      hasAudio: active.hasAudio && Boolean(active.line),
      audioContext: active.line?.de,
      saved: active.entry.saved,
      duplicateNotice: active.duplicateNotice,
      assistedLookups: active.entry.reconhecimentos,
      retrievals: active.entry.recuperacoes,
      guess: active.guess,
    }
    deps.container.innerHTML = renderVocabPanel(view)
    deps.container.hidden = false
    applyPlacement()
    const focus = deps.container.querySelector<HTMLElement>(`[data-vocab-action="${action ?? 'close'}"]`)
      ?? deps.container.querySelector<HTMLElement>('[data-vocab-action="close"]')
    focus?.focus()

    deps.container.querySelector<HTMLButtonElement>('[data-vocab-action="close"]')?.addEventListener('click', () => close())
    deps.container.querySelector<HTMLButtonElement>('[data-vocab-action="audio"]')?.addEventListener('click', () => {
      if (active?.line && active.hasAudio) deps.onPlayAudio(active.line)
    })
    // Em A2 a consulta já conta a glosa como apoio ao abrir; só em B1 revelar acrescenta a ajuda.
    const revelar = () => {
      if (!active || active.translationRevealed) return
      active.translationRevealed = true
      if (active.gloss === 'ajuda') deps.onRevealTranslation?.(active)
      paint()
    }
    deps.container.querySelector<HTMLButtonElement>('[data-vocab-action="reveal"]')?.addEventListener('click', revelar)
    deps.container.querySelectorAll<HTMLButtonElement>('[data-vocab-action="guess"]').forEach(b => b.addEventListener('click', () => {
      if (!active?.guess || active.guess.chosen !== null) return
      active.guess = { ...active.guess, chosen: Number(b.dataset.idx) }
      revelar()
    }))
    deps.container.querySelector<HTMLButtonElement>('[data-vocab-action="save"]')?.addEventListener('click', () => {
      if (!active) return
      const res = deps.onSave(active)
      active.entry = res.entry
      active.duplicateNotice = res.duplicate
      paint()
    })
  }

  function open(req: OpenVocabRequest) {
    const rawFocus = typeof document !== 'undefined'
      ? (typeof HTMLElement !== 'undefined'
        ? (document.activeElement instanceof HTMLElement ? document.activeElement : null)
        : (document.activeElement as HTMLElement | null))
      : null
    if (!active) previousFocus = rawFocus
    const resolvedAnchor = req.anchorEl ?? (rawFocus?.classList?.contains('vocab-alvo') ? rawFocus : null)
    const entry = deps.onLookup(req)
    const guess = PALPITE_ANTES_DA_GLOSA && req.gloss !== 'sempre' && !req.retrospectivo && req.palpiteEntre
      ? opcoesDePalpite(req.word, req.palpiteEntre, entry.reconhecimentos)
      : null
    active = {
      ...req,
      translationRevealed: guess ? false : req.gloss !== 'ajuda',
      duplicateNotice: false,
      entry,
      guess,
      resolvedAnchor,
    }
    paint()
  }

  function close() {
    active = null
    paint()
  }

  return {
    open,
    close,
    isOpen: () => active !== null && !deps.container.hidden,
  }
}
