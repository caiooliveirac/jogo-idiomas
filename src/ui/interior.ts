// Interface HTML acessível de interiores: cartão de inspeção, banner de saída,
// controlador DOM leve (#interior-painel) e adaptador puro InteriorHost (zero hardcoding de IDs).
import { activeOrderPointInCity, type OrderDef, type OrderPoint, type OrderViewMode } from '../core/encomendas.ts'
import { openDialogNode, type Game } from '../core/game.ts'
import {
  exitInterior,
  markFixtureInspected,
  resolveInspectPayload,
  type InteriorDef,
  type InteriorHost,
  type InteriorInspectPayload,
  type ResolvedInspectPayload,
} from '../core/interiores.ts'
import type { LevelTuning, Word } from '../core/types.ts'
import { esc, renderVocabText, type OpenVocabRequest } from './vocab.ts'
import { langDisplayName, rotuloDir, rtlAttr } from './direcao-texto.ts'

/** `lang` + `dir="rtl"` quando o texto começa em escrita árabe (título/kicker/nome do interior); vazio no texto LTR. */
function dirDeTexto(text: string, lang: string): string {
  const r = rotuloDir(text, lang)
  return r.dir ? ` lang="${esc(r.lang ?? lang)}" dir="rtl"` : ''
}

export interface RenderInteriorInspectOpts {
  inspect: InteriorInspectPayload | ResolvedInspectPayload
  flags?: readonly string[]
  interiorName?: string
  lang: string
  gloss: LevelTuning['gloss']
  lexicon: readonly Word[]
  translationRevealed?: boolean
  alreadyInspected?: boolean
}

function mergeLexicon(base: readonly Word[], extra?: readonly Word[]): Word[] {
  if (!extra?.length) return [...base]
  const seen = new Set(base.map(w => w.de))
  const merged = [...base]
  for (const w of extra) {
    if (!seen.has(w.de)) {
      seen.add(w.de)
      merged.push(w)
    }
  }
  return merged
}

/**
 * Função pura: renderiza o cartão acessível de inspeção de fixture/história (`#interior-painel`),
 * com escape HTML, palavras tocáveis do `city.lexicon` + vocabulário da fixture, respeito a `gloss` (A1/A2/B1)
 * e alvos `.alvo-toque >= 44px`.
 */
export function renderInteriorInspectHtml(opts: RenderInteriorInspectOpts): string {
  const resolved: ResolvedInspectPayload = 'variants' in opts.inspect && opts.inspect.variants?.length
    ? resolveInspectPayload(opts.inspect, { flags: [...(opts.flags ?? [])] })
    : opts.inspect
  const lexicon = mergeLexicon(opts.lexicon, resolved.vocab)
  const showPt = opts.gloss === 'sempre' || Boolean(opts.translationRevealed)
  const glossLabel = opts.gloss === 'ajuda' ? 'Ver tradução (apoio)' : 'Ver tradução'

  let textBodyHtml: string
  if (resolved.textDe) {
    const deHtml = renderVocabText(resolved.textDe, lexicon, {
      context: resolved.textDe,
      contextPt: showPt ? resolved.textPt : undefined,
      source: 'interior',
    })
    const ptBlock = showPt
      ? `<p class="interior-pt">${esc(resolved.textPt)}</p>`
      : `<div class="interior-glosa-wrap"><button type="button" class="glosa alvo-toque" data-interior-action="reveal-gloss" aria-label="${esc(`Ver tradução do texto em ${langDisplayName(opts.lang)}`)}">${esc(glossLabel)}</button><p class="interior-pt" hidden>${esc(resolved.textPt)}</p></div>`
    textBodyHtml = `<p class="de" lang="${esc(opts.lang)}"${rtlAttr(opts.lang)}>${deHtml}</p>${ptBlock}`
  } else {
    textBodyHtml = `<p class="interior-pt">${esc(resolved.textPt)}</p>`
  }

  const subtitleHtml = resolved.subtitle
    ? `<p class="interior-subtitulo"${dirDeTexto(resolved.subtitle, opts.lang)}>${esc(resolved.subtitle)}</p>`
    : ''
  const kickerHtml = opts.interiorName
    ? `<p class="interior-kicker"${dirDeTexto(opts.interiorName, opts.lang)}>${esc(opts.interiorName)}${opts.alreadyInspected ? ' · ✓ examinado' : ''}</p>`
    : ''
  const noteHtml = resolved.notePt
    ? `<div class="interior-historia"><b>Contexto e história</b><p>${esc(resolved.notePt)}</p></div>`
    : ''

  return `<div class="card interior-card" role="dialog" aria-modal="false" aria-label="${esc(resolved.title)}">
    <div class="interior-topo">
      <div>
        ${kickerHtml}
        <h2${dirDeTexto(resolved.title, opts.lang)}>${esc(resolved.title)}</h2>
        ${subtitleHtml}
      </div>
      <button type="button" class="interior-fechar alvo-toque" data-interior-action="close" aria-label="Fechar painel de inspeção">✕</button>
    </div>
    <div class="interior-texto">
      ${textBodyHtml}
    </div>
    ${noteHtml}
    <div class="interior-acoes">
      <button type="button" class="missao-ir alvo-toque" data-interior-action="close">Fechar</button>
    </div>
  </div>`
}

/**
 * Função pura: renderiza o indicador de ambiente interno + botão de saída acessível,
 * garantindo que o jogador nunca fique preso dentro de um estabelecimento.
 */
export function renderInteriorBannerHtml(interior: Pick<InteriorDef, 'id' | 'name' | 'exit'>, lang = 'ar'): string {
  return `<span class="interior-badge-nome"${dirDeTexto(interior.name, lang)}>🏠 ${esc(interior.name)}</span>
    <button type="button" class="interior-sair alvo-toque" data-interior-action="exit" aria-label="${esc(`${interior.exit.label} (${interior.name})`)}" data-interior-id="${esc(interior.id)}">🚪 ${esc(interior.exit.label)}</button>`
}

export interface OpenInteriorInspectRequest {
  interiorName: string
  inspect: ResolvedInspectPayload
  lang: string
  gloss: LevelTuning['gloss']
  lexicon: readonly Word[]
  alreadyInspected?: boolean
}

export interface InteriorController {
  open(req: OpenInteriorInspectRequest): void
  close(): void
  isOpen(): boolean
}

export interface InteriorControllerDeps {
  container: HTMLElement
  onOpenVocab(req: OpenVocabRequest): void
  onPersist(): void
  onRevealGloss?(): void
}

export function createInteriorController(deps: InteriorControllerDeps): InteriorController {
  let active: (OpenInteriorInspectRequest & { translationRevealed: boolean }) | null = null
  let previousFocus: HTMLElement | null = null

  function paint() {
    if (!active) {
      deps.container.hidden = true
      deps.container.innerHTML = ''
      const target = previousFocus
      previousFocus = null
      if (target?.isConnected && typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => target.focus())
      }
      return
    }
    const cur = active
    const lexicon = mergeLexicon(cur.lexicon, cur.inspect.vocab)
    deps.container.innerHTML = renderInteriorInspectHtml({
      inspect: cur.inspect,
      interiorName: cur.interiorName,
      lang: cur.lang,
      gloss: cur.gloss,
      lexicon: cur.lexicon,
      translationRevealed: cur.translationRevealed,
      alreadyInspected: cur.alreadyInspected,
    })
    deps.container.hidden = false

    deps.container.querySelectorAll<HTMLButtonElement>('[data-interior-action="close"]').forEach(btn => {
      btn.onclick = () => close()
    })
    deps.container.querySelector<HTMLButtonElement>('[data-interior-action="reveal-gloss"]')?.addEventListener('click', () => {
      if (!active || active.translationRevealed) return
      active.translationRevealed = true
      deps.onRevealGloss?.()
      deps.onPersist()
      paint()
    })
    deps.container.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(btn => {
      btn.onclick = () => {
        if (!active) return
        const word = lexicon.find(w => w.de === btn.dataset.vocab)
        if (!word) return
        deps.onOpenVocab({
          word,
          lang: active.lang,
          gloss: active.gloss,
          context: active.inspect.textDe ?? active.inspect.textPt,
          contextPt: active.inspect.textPt,
          hasAudio: false,
          fonte: 'dialogo',
        })
      }
    })
    deps.container.querySelector<HTMLElement>('[data-interior-action="close"]')?.focus()
  }

  function open(req: OpenInteriorInspectRequest) {
    if (!active && typeof document !== 'undefined') {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    }
    active = {
      ...req,
      translationRevealed: req.gloss === 'sempre',
    }
    deps.onPersist()
    paint()
  }

  function close() {
    if (!active && deps.container.hidden) return
    active = null
    paint()
  }

  return {
    open,
    close,
    isOpen: () => active !== null && !deps.container.hidden,
  }
}

export interface InteriorHostDeps {
  getGame(): Game | null
  orders: readonly OrderDef[]
  interiorCtrl: Pick<InteriorController, 'open' | 'close'>
  openOrder(order: OrderDef, point?: OrderPoint, mode?: OrderViewMode): void
  onPersist(): void
  onBeforeOpen?(): void
}

/**
 * Adaptador puro por interface (`InteriorHost`): liga diálogos, encomendas (via `orderId` dos dados),
 * inspeção de fixtures (com persistência em `interiorHistory`) e saída para a praça sem hardcoding.
 */
export function createInteriorHost(deps: InteriorHostDeps): InteriorHost {
  function openInspectPanel(interior: InteriorDef, payload: ResolvedInspectPayload, alreadyInspected: boolean) {
    const g = deps.getGame()
    if (!g) return
    deps.onBeforeOpen?.()
    deps.interiorCtrl.open({
      interiorName: interior.name,
      inspect: payload,
      lang: g.city.lang,
      gloss: g.city.tuning[g.state.level].gloss,
      lexicon: g.city.lexicon,
      alreadyInspected,
    })
    deps.onPersist()
  }

  return {
    openDialog(req) {
      const g = deps.getGame()
      if (!g) return
      const alreadyDone = Boolean(req.doneFlag && g.state.flags.includes(req.doneFlag))
      if (!alreadyDone) {
        deps.onBeforeOpen?.()
        if (openDialogNode(g, req.node, req.speakerId)) {
          deps.onPersist()
          return
        }
      }
      if (req.fallbackInspect) {
        const newlyMarked = markFixtureInspected(g, req.interior.id, req.sourceId)
        openInspectPanel(req.interior, req.fallbackInspect, !newlyMarked)
      }
    },
    openOrder(req) {
      const g = deps.getGame()
      if (!g) return
      const order = deps.orders.find(o => o.id === req.orderId)
      if (!order) return
      const pt = activeOrderPointInCity(order, g.state.orders[order.id], g.city.id)
      if (!pt) return
      deps.onBeforeOpen?.()
      deps.openOrder(order, pt.point, pt.mode)
    },
    openInspect(req) {
      const g = deps.getGame()
      if (!g) return
      const alreadyInspected = req.alreadyInspected !== undefined
        ? req.alreadyInspected
        : !markFixtureInspected(g, req.interior.id, req.id)
      openInspectPanel(req.interior, req.payload, alreadyInspected)
    },
    exit() {
      const g = deps.getGame()
      if (!g) return
      deps.interiorCtrl.close()
      if (exitInterior(g)) deps.onPersist()
    },
  }
}
