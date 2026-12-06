// Interface HTML acessível de interiores: cartão de inspeção, banner de saída,
// controlador DOM leve (#interior-painel) e adaptador puro InteriorHost (zero hardcoding de IDs).
import { activeOrderPointInCity, type OrderDef, type OrderPoint, type OrderViewMode } from '../core/encomendas.ts'
import { openDialogNode, type Game } from '../core/game.ts'
import {
  exitInterior,
  markFixtureInspected,
  resolveInspectContent,
  type InteriorDef,
  type InteriorHost,
  type InteriorInspectDef,
  type ResolvedInspect,
} from '../core/interiores.ts'
import type { LevelTuning, Word } from '../core/types.ts'
import { esc, renderVocabText, type OpenVocabRequest } from './vocab.ts'

export interface RenderInteriorInspectOpts {
  inspect: InteriorInspectDef | ResolvedInspect
  flags?: readonly string[]
  interiorName?: string
  lang: string
  gloss: LevelTuning['gloss']
  lexicon: readonly Word[]
  translationRevealed?: boolean
  alreadyInspected?: boolean
}

function isResolvedInspect(v: InteriorInspectDef | ResolvedInspect): v is ResolvedInspect {
  return 'variantMatched' in v
}

/**
 * Função pura: renderiza o cartão acessível de inspeção de fixture/história (`#interior-painel`),
 * com escape HTML, palavras tocáveis do `city.lexicon`, respeito a `gloss` (A1/A2/B1) e alvos `.alvo-toque >= 44px`.
 */
export function renderInteriorInspectHtml(opts: RenderInteriorInspectOpts): string {
  const resolved = isResolvedInspect(opts.inspect)
    ? opts.inspect
    : resolveInspectContent(opts.inspect, opts.flags ?? [])
  const showPt = opts.gloss === 'sempre' || Boolean(opts.translationRevealed)
  const deHtml = renderVocabText(resolved.de, opts.lexicon, {
    context: resolved.de,
    contextPt: showPt ? resolved.pt : undefined,
    source: 'interior',
  })
  const glossLabel = opts.gloss === 'ajuda' ? 'Ver tradução (apoio)' : 'Ver tradução'
  const ptBlock = showPt
    ? `<p class="interior-pt">${esc(resolved.pt)}</p>`
    : `<div class="interior-glosa-wrap"><button type="button" class="glosa alvo-toque" data-interior-action="reveal-gloss" aria-label="Ver tradução do texto em alemão">${esc(glossLabel)}</button><p class="interior-pt" hidden>${esc(resolved.pt)}</p></div>`

  const subtitleHtml = resolved.subtitle
    ? `<p class="interior-subtitulo">${esc(resolved.subtitle)}</p>`
    : ''
  const kickerHtml = opts.interiorName
    ? `<p class="interior-kicker">${esc(opts.interiorName)}${opts.alreadyInspected ? ' · ✓ examinado' : ''}</p>`
    : ''
  const noteHtml = resolved.historyNote
    ? `<div class="interior-historia"><b>Contexto e história</b><p>${esc(resolved.historyNote)}</p></div>`
    : ''

  return `<div class="card interior-card" role="dialog" aria-modal="false" aria-label="${esc(resolved.title)}">
    <div class="interior-topo">
      <div>
        ${kickerHtml}
        <h2>${esc(resolved.title)}</h2>
        ${subtitleHtml}
      </div>
      <button type="button" class="interior-fechar alvo-toque" data-interior-action="close" aria-label="Fechar painel de inspeção">✕</button>
    </div>
    <div class="interior-texto">
      <p class="de" lang="${esc(opts.lang)}">${deHtml}</p>
      ${ptBlock}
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
export function renderInteriorBannerHtml(interior: Pick<InteriorDef, 'id' | 'name' | 'exit'>): string {
  return `<span class="interior-badge-nome">🏠 ${esc(interior.name)}</span>
    <button type="button" class="interior-sair alvo-toque" data-interior-action="exit" aria-label="${esc(`${interior.exit.actionLabel} (${interior.name})`)}" data-interior-id="${esc(interior.id)}">🚪 ${esc(interior.exit.actionLabel)}</button>`
}

export interface OpenInteriorInspectRequest {
  interiorName: string
  inspect: ResolvedInspect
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
        const word = active.lexicon.find(w => w.de === btn.dataset.vocab)
        if (!word) return
        deps.onOpenVocab({
          word,
          lang: active.lang,
          gloss: active.gloss,
          context: active.inspect.de,
          contextPt: active.inspect.pt,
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
  function openInspectInternal(interior: InteriorDef, fixtureId: string, inspect: InteriorInspectDef) {
    const g = deps.getGame()
    if (!g) return
    deps.onBeforeOpen?.()
    const newlyMarked = markFixtureInspected(g, interior.id, fixtureId)
    const resolved = resolveInspectContent(inspect, g.state.flags)
    deps.interiorCtrl.open({
      interiorName: interior.name,
      inspect: resolved,
      lang: g.city.lang,
      gloss: g.city.tuning[g.state.level].gloss,
      lexicon: g.city.lexicon,
      alreadyInspected: !newlyMarked,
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
        if (openDialogNode(g, req.nodeId, req.npcId)) {
          deps.onPersist()
          return
        }
      }
      if (req.fallbackInspect) {
        openInspectInternal(req.interior, req.id, req.fallbackInspect)
      }
    },
    openOrder(req) {
      const g = deps.getGame()
      if (!g) return
      const order = deps.orders.find(o => o.id === req.orderId)
      if (!order) return
      deps.onBeforeOpen?.()
      const pt = activeOrderPointInCity(order, g.state.orders[order.id], g.city.id)
      deps.openOrder(order, pt?.point, pt?.mode)
    },
    openInspect(req) {
      openInspectInternal(req.interior, req.id, req.inspect)
    },
    exit() {
      const g = deps.getGame()
      if (!g) return
      deps.interiorCtrl.close()
      if (exitInterior(g)) deps.onPersist()
    },
  }
}
