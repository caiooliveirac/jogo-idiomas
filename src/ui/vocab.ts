// Vocabulário tocável (issue #3): transforma palavras/expressões do lexicon em botões acessíveis
// e exibe painel com significado, contexto, áudio (só quando há mp3) e salvamento sem duplicatas.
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
      re = new RegExp(word.re, 'gi')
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
}

/**
 * Função pura: devolve o HTML do painel de vocabulário.
 * - A1 (`sempre`) e A2 (`toque`): tradução visível ao abrir o painel.
 * - B1 (`ajuda`): mostra primeiro o contexto no idioma alvo; tradução só com toque extra (conta como assistência).
 * - Sem áudio pré-gravado (`hasAudio === false`): botão "Ouvir" ausente (nunca quebrado).
 * - Salvar duas vezes: mostra aviso "Já está na sua lista" sem duplicar.
 */
export function renderVocabPanel(v: VocabPanelView): string {
  const showPt = v.gloss !== 'ajuda' || v.translationRevealed
  const showCtxPt = Boolean(v.contextPt) && (v.gloss === 'sempre' || v.translationRevealed)

  const ptBlock = showPt
    ? `<p class="vocab-pt">${esc(v.pt)}</p>${v.gloss === 'ajuda' ? '<p class="vocab-assist-hint">Tradução revelada (conta como assistência).</p>' : ''}`
    : `<div class="vocab-b1-gate"><button type="button" class="vocab-revelar alvo-toque" data-vocab-action="reveal" aria-label="${esc(`Mostrar tradução de ${v.term}`)}">Ver tradução (conta como ajuda)</button></div>`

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
      <strong class="vocab-termo" lang="${esc(v.lang)}">${esc(v.term)}</strong>
      <button type="button" class="vocab-fechar alvo-toque" data-vocab-action="close" aria-label="Fechar painel de vocabulário">✕</button>
    </div>
    ${v.gloss === 'ajuda' && !showPt ? `<p class="vocab-contexto" lang="${esc(v.lang)}">${esc(v.context)}</p>${ptBlock}` : `${ptBlock}<p class="vocab-contexto" lang="${esc(v.lang)}">${esc(v.context)}</p>`}
    ${v.hasAudio && v.audioContext && v.audioContext !== v.context ? `<p class="hint">Áudio de outra fala: <span lang="${esc(v.lang)}">${esc(v.audioContext)}</span></p>` : ''}
    ${showCtxPt && v.contextPt ? `<p class="vocab-contexto-pt">${esc(v.contextPt)}</p>` : ''}
    <div class="vocab-acoes">
      ${audioBtn}
      <button type="button" class="vocab-salvar${v.saved ? ' salvo' : ''} alvo-toque" data-vocab-action="save" aria-label="${esc(saveAria)}">${saveLabel}</button>
    </div>
    ${statusHtml}
    <p class="vocab-nota">Abrir o painel registra reconhecimento assistido, não recuperação (${esc(lookupsTxt)} · ${esc(retTxt)}).</p>
  </div>`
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
  let active: (OpenVocabRequest & { translationRevealed: boolean; duplicateNotice: boolean; entry: VocabEntry }) | null = null

  let previousFocus: HTMLElement | null = null
  function paint() {
    const action = (document.activeElement as HTMLElement | null)?.dataset.vocabAction
    if (!active) {
      deps.container.hidden = true
      deps.container.innerHTML = ''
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
    }
    deps.container.innerHTML = renderVocabPanel(view)
    deps.container.hidden = false
    const focus = deps.container.querySelector<HTMLElement>(`[data-vocab-action="${action ?? 'close'}"]`)
      ?? deps.container.querySelector<HTMLElement>('[data-vocab-action="close"]')
    focus?.focus()

    deps.container.querySelector<HTMLButtonElement>('[data-vocab-action="close"]')?.addEventListener('click', () => close())
    deps.container.querySelector<HTMLButtonElement>('[data-vocab-action="audio"]')?.addEventListener('click', () => {
      if (active?.line && active.hasAudio) deps.onPlayAudio(active.line)
    })
    deps.container.querySelector<HTMLButtonElement>('[data-vocab-action="reveal"]')?.addEventListener('click', () => {
      if (!active || active.translationRevealed) return
      active.translationRevealed = true
      deps.onRevealTranslation?.(active)
      paint()
    })
    deps.container.querySelector<HTMLButtonElement>('[data-vocab-action="save"]')?.addEventListener('click', () => {
      if (!active) return
      const res = deps.onSave(active)
      active.entry = res.entry
      active.duplicateNotice = res.duplicate
      paint()
    })
  }

  function open(req: OpenVocabRequest) {
    if (!active) previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const entry = deps.onLookup(req)
    active = {
      ...req,
      translationRevealed: req.gloss !== 'ajuda',
      duplicateNotice: false,
      entry,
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
