// Interface HTML/SVG local das encomendas por dados (sem hardcoding de personagem ou ID).
// Renderizadores puros testáveis sem navegador + controlador DOM leve para #encomenda.
import {
  activeOrderPointInCity,
  ALLOWED_ARTWORK_KINDS,
  chooseOption,
  confirmReturn,
  consultClue,
  consultOrderWord,
  getActiveVariant,
  inspectOption,
  orderEvidenceChallenge,
  orderLexiconForLang,
  orderPointPosition,
  resetOrderForNextVariant,
  recordOrderTextPresented,
  resolveOrderViewMode,
  revealOrderGloss,
  saveOrderWord,
  startOrder,
  type LocalizedText,
  type OrderArtwork,
  type OrderAudioContext,
  type OrderDef,
  type OrderPoint,
  type OrderProgress,
  type OrderViewMode,
} from '../core/encomendas.ts'
import type { Evidence } from '../core/pedagogia.ts'
import type { Game } from '../core/game.ts'
import type { Level, LevelTuning, Word } from '../core/types.ts'
import { langDisplayName } from './pedagogia-bridge.ts'
import { renderEvidenceCard } from './missao.ts'
import { esc, renderVocabText, type OpenVocabRequest } from './vocab.ts'

const SAFE_SVG_ATTRS = new Set([
  'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r',
  'x1', 'y1', 'x2', 'y2', 'd', 'points',
  'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity',
])

const SAFE_VIEWBOX_RE = /^\s*-?\d+(?:\.\d+)?(?:\s+-?\d+(?:\.\d+)?){3}\s*$/

/**
 * Função pura: renderiza gravura vetorial SVG local a partir dos dados de `OrderArtwork`.
 * Valida tags e atributos permitidos e escapa todo conteúdo.
 */
export function renderOrderArtworkSvg(artwork: OrderArtwork): string {
  const viewBox = SAFE_VIEWBOX_RE.test(artwork.viewBox) ? artwork.viewBox.trim() : '0 0 180 120'
  const layersHtml = artwork.layers
    .filter(layer => ALLOWED_ARTWORK_KINDS.includes(layer.kind))
    .map(layer => {
      const attrs = Object.entries(layer.attrs)
        .filter(([k, v]) => SAFE_SVG_ATTRS.has(k) &&
          (k !== 'fill' && k !== 'stroke' || /^(?:#[\da-f]{3,8}|none|[a-z]+)$/i.test(String(v))))
        .map(([k, v]) => `${k}="${esc(String(v))}"`)
        .join(' ')
      return `<${layer.kind}${attrs ? ` ${attrs}` : ''} />`
    })
    .join('')
  return `<svg class="encomenda-svg" viewBox="${esc(viewBox)}" role="img" aria-label="${esc(artwork.alt)}" xmlns="http://www.w3.org/2000/svg">${layersHtml}</svg>`
}

function renderLocalizedLine(
  line: LocalizedText,
  lang: string,
  lexicon: readonly Word[],
  gloss: LevelTuning['gloss'],
  glossId: string,
  stage: 'clue' | 'counter',
  revealedGlossIds: ReadonlySet<string>,
  source: string,
): string {
  const showPt = gloss === 'sempre' || revealedGlossIds.has(glossId)
  const textHtml = renderVocabText(line.text, lexicon, {
    context: line.text,
    contextPt: showPt ? line.pt : undefined,
    source,
  })
  const ptHtml = showPt
    ? `<span class="pt">${esc(line.pt)}</span>`
    : `<button type="button" class="glosa alvo-toque" data-order-action="reveal-gloss" data-stage="${stage}" data-gloss-id="${esc(glossId)}" aria-label="${esc('Ver tradução desta frase')}">ver tradução</button>`
  return `<p class="encomenda-linha" data-vocab-lang="${esc(lang)}" data-vocab-stage="${stage}"><span class="de" lang="${esc(lang)}">${textHtml}</span>${ptHtml}</p>`
}

function stageStepIndex(stage: OrderProgress['stage'] | undefined): number {
  if (stage === 'pista-lida') return 1
  if (stage === 'entregue') return 2
  if (stage === 'concluida') return 3
  return 0
}

export interface RenderOrderPanelOpts {
  order: OrderDef
  progress?: OrderProgress
  level: Level
  gloss: LevelTuning['gloss']
  mode: OrderViewMode
  currentCityId: string
  cityLexicon?: readonly Word[]
  cityLang?: string
  cityNames?: Readonly<Record<string, string>>
  speakerOverrides?: Readonly<Record<string, string>>
  revealedGlossIds?: ReadonlySet<string>
  showClueDrawer?: boolean
  feedbackNotice?: string
  gameForEvidence?: Game
  allEvidences?: readonly Evidence[]
}

/**
 * Função pura: devolve o HTML completo do painel de encomenda (`#encomenda`),
 * cobrindo pista, balcão com 2 opções fixas, inspeção por nível (A1 desenho / A2 legenda / B1 descrição),
 * consulta à pista, feedback recuperável de engano, retorno e troca explícita de variante.
 */
export function renderOrderPanelHtml(opts: RenderOrderPanelOpts): string {
  const {
    order, progress, level, gloss, mode, currentCityId,
    cityLexicon, cityLang, cityNames = {}, speakerOverrides = {},
    revealedGlossIds = new Set<string>(), showClueDrawer = false, feedbackNotice, gameForEvidence, allEvidences,
  } = opts
  const variant = getActiveVariant(order, progress)
  const clueLex = orderLexiconForLang(order, order.clueLang, cityLexicon, cityLang)
  const counterLex = orderLexiconForLang(order, order.counterLang, cityLexicon, cityLang)
  const cityLabel = (id: string) => (cityNames[id] ?? id).split('·')[0].trim()
  const resolveSpeaker = (npcId: string | undefined, fallback: string) =>
    (npcId && speakerOverrides[npcId]) || fallback

  const stepIdx = stageStepIndex(progress?.stage)
  const stepsHtml = `<ol class="encomenda-etapas" aria-label="Etapas da encomenda">
    <li class="${stepIdx >= 1 ? 'feita' : 'atual'}">1. Pista (${esc(langDisplayName(order.clueLang))})</li>
    <li class="${stepIdx >= 2 ? 'feita' : stepIdx === 1 ? 'atual' : ''}">2. Escolha (${esc(langDisplayName(order.counterLang))})</li>
    <li class="${stepIdx >= 3 ? 'feita' : stepIdx === 2 ? 'atual' : ''}">3. Retorno</li>
  </ol>`

  let bodyHtml = ''

  if (mode === 'need-clue') {
    const sameCity = order.cluePoint.cityId === currentCityId
    bodyHtml = `<div class="encomenda-bloco">
      <p class="encomenda-sub">Ainda falta ler a pista inicial para saber qual exemplar levar.</p>
      <p>Procure <b>${esc(order.cluePoint.label)}</b> em <b>${esc(cityLabel(order.cluePoint.cityId))}</b>.</p>
      <div class="encomenda-acoes">
        ${sameCity
          ? `<button type="button" class="missao-ir alvo-toque" data-order-action="goto-clue">Ir até ${esc(order.cluePoint.label)}</button>`
          : `<button type="button" class="missao-ir alvo-toque" data-order-action="goto-station">Ir para a estação (${esc(cityLabel(order.cluePoint.cityId))})</button>`}
        <button type="button" class="missao-sec alvo-toque" data-order-action="close">Fechar</button>
      </div>
    </div>`
  } else if (mode === 'clue') {
    const clue = variant.clue[level]
    const speaker = resolveSpeaker(order.cluePoint.npcId, clue.speaker)
    const linesHtml = clue.lines
      .map((l, i) => renderLocalizedLine(l, order.clueLang, clueLex, gloss, `clue:${variant.id}:${i}`, 'clue', revealedGlossIds, `order:${order.id}:clue`))
      .join('')
    const counterInOtherCity = order.counterPoint.cityId !== currentCityId
    const counterAtSameSpot = !counterInOtherCity
      && Math.hypot(order.counterPoint.at.x - order.cluePoint.at.x, order.counterPoint.at.z - order.cluePoint.at.z) < 0.75
    bodyHtml = `<section class="encomenda-carta" aria-label="${esc(clue.heading)}">
      <p class="encomenda-falante"><strong>${esc(speaker)}</strong> · <span>${esc(clue.heading)}</span></p>
      ${linesHtml}
    </section>
    ${progress?.stage === 'pista-lida' && currentCityId === order.cluePoint.cityId ? `<p class="encomenda-destino"><strong>Próximo passo:</strong> levar o pedido até <b>${esc(order.counterPoint.label)}</b> (${esc(cityLabel(order.counterPoint.cityId))}).</p>` : ''}
    <div class="encomenda-acoes">
      ${progress?.stage === 'pista-lida' && currentCityId === order.cluePoint.cityId ? counterInOtherCity
        ? `<button type="button" class="missao-ir alvo-toque" data-order-action="goto-station">Ir para a estação (rumo a ${esc(cityLabel(order.counterPoint.cityId))})</button>`
        : counterAtSameSpot
          ? `<button type="button" class="missao-ir alvo-toque" data-order-action="open-counter">Escolher no balcão</button>`
          : `<button type="button" class="missao-ir alvo-toque" data-order-action="goto-counter">Ir até ${esc(order.counterPoint.label)}</button>` : ''}
      <button type="button" class="missao-sec alvo-toque" data-order-action="close">Guardar e continuar</button>
    </div>`
  } else if (mode === 'counter') {
    const intro = variant.counterIntro[level]
    const speaker = resolveSpeaker(order.counterPoint.npcId, intro.speaker)
    const introHtml = intro.lines
      .map((l, i) => renderLocalizedLine(l, order.counterLang, counterLex, gloss, `intro:${variant.id}:${i}`, 'counter', revealedGlossIds, `order:${order.id}:counter`))
      .join('')

    const clue = variant.clue[level]
    const clueDrawerHtml = showClueDrawer
      ? `<section class="encomenda-carta drawer" aria-label="Pista consultada">
          <p class="encomenda-falante"><strong>${esc(resolveSpeaker(order.cluePoint.npcId, clue.speaker))}</strong> · <span>${esc(clue.heading)}</span></p>
          ${clue.lines.map((l, i) => renderLocalizedLine(l, order.clueLang, clueLex, gloss, `drawer:${variant.id}:${i}`, 'clue', revealedGlossIds, `order:${order.id}:clue`)).join('')}
        </section>`
      : ''

    const wrongHtml = progress?.lastWrongOptionId
      ? `<div class="encomenda-erro" role="alert">
          <strong>Engano recuperável — dá para trocar!</strong>
          ${renderLocalizedLine(variant.wrongFeedback[level], order.counterLang, counterLex, gloss, `wrong:${variant.id}:${progress.wrongAttempts}`, 'counter', revealedGlossIds, `order:${order.id}:wrong`)}
          <p class="hint">${esc(order.actions.swapHint)}</p>
        </div>`
      : ''

    const inspectPrompt = order.actions.inspectPrompt[level]
    const inspected = new Set(progress?.inspectedOptions ?? [])

    const cardsHtml = order.options.map((opt, idx) => {
      const isInspected = inspected.has(opt.id)
      const wasWrong = progress?.lastWrongOptionId === opt.id
      let visualHtml = ''
      if (level === 'A1') {
        visualHtml = `<div class="encomenda-arte">${renderOrderArtworkSvg(opt.artwork)}</div>
          <p class="encomenda-legenda" data-vocab-lang="${esc(order.counterLang)}" data-vocab-stage="counter">
            <span class="de" lang="${esc(order.counterLang)}">${renderVocabText(opt.caption.text, counterLex, { context: opt.caption.text, contextPt: opt.caption.pt, source: `order:${order.id}:opt` })}</span>
            <span class="pt">${esc(opt.caption.pt)}</span>
          </p>`
      } else if (level === 'A2') {
        visualHtml = renderLocalizedLine(opt.caption, order.counterLang, counterLex, gloss, `cap:${opt.id}`, 'counter', revealedGlossIds, `order:${order.id}:opt`)
      } else if (!isInspected) {
        visualHtml = '<p class="hint">Mesmo título por fora. Peça para ver o detalhe ou leve por palpite.</p>'
      }

      let inspectHtml = ''
      if (isInspected) {
        const inspectLine = renderLocalizedLine(opt.inspect[level], order.counterLang, counterLex, gloss, `ins:${opt.id}`, 'counter', revealedGlossIds, `order:${order.id}:inspect`)
        const descLine = level === 'B1'
          ? renderLocalizedLine(opt.description, order.counterLang, counterLex, gloss, `desc:${opt.id}`, 'counter', revealedGlossIds, `order:${order.id}:desc`)
          : ''
        inspectHtml = `<div class="encomenda-inspecao">
          <p class="encomenda-inspecao-titulo">Detalhe verificado:</p>
          ${inspectLine}
          ${descLine}
        </div>`
      }

      const chooseLabel = isInspected ? order.actions.confirmChooseLabel : order.actions.guessChooseLabel
      return `<article class="encomenda-opcao${isInspected ? ' inspecionada' : ''}${wasWrong ? ' errada' : ''}" data-option-pos="${idx}" data-option-id="${esc(opt.id)}">
        <div class="encomenda-opcao-topo">
          <span class="encomenda-num">Opção ${idx + 1}</span>
          <h3 lang="${esc(order.counterLang)}">${esc(opt.title)}</h3>
          ${opt.subtitle ? `<small class="encomenda-subtitulo">${esc(opt.subtitle)}</small>` : ''}
        </div>
        ${visualHtml}
        ${inspectHtml}
        <div class="encomenda-opcao-acoes">
          <button type="button" class="missao-sec alvo-toque" data-order-action="inspect" data-option="${esc(opt.id)}">
            🔍 ${esc(inspectPrompt.text)}${gloss === 'sempre' ? `<small>${esc(inspectPrompt.pt)}</small>` : ''}
          </button>
          <button type="button" class="missao-ir alvo-toque" data-order-action="choose" data-option="${esc(opt.id)}">${esc(chooseLabel)}</button>
        </div>
      </article>`
    }).join('')

    bodyHtml = `<section class="encomenda-bloco">
      <p class="encomenda-falante"><strong>${esc(speaker)}</strong></p>
      ${introHtml}
      <div class="encomenda-barra-apoio">
        <button type="button" class="missao-sec alvo-toque" data-order-action="toggle-clue" aria-expanded="${showClueDrawer}">
          📜 ${showClueDrawer ? 'Ocultar pista' : esc(order.actions.consultClueLabel)}
        </button>
      </div>
      ${clueDrawerHtml}
      ${wrongHtml}
      <div class="encomenda-opcoes">${cardsHtml}</div>
    </section>`
  } else if (mode === 'delivered-wait-return') {
    const chosen = order.options.find(o => o.id === progress?.chosenOptionId)
    const rightLine = renderLocalizedLine(variant.rightFeedback[level], order.counterLang, counterLex, gloss, `right:${variant.id}`, 'counter', revealedGlossIds, `order:${order.id}:right`)
    const returnInOtherCity = order.returnPoint.cityId !== currentCityId
    bodyHtml = `<section class="encomenda-bloco encomenda-sucesso">
      <p class="encomenda-falante"><strong>${esc(resolveSpeaker(order.counterPoint.npcId, variant.counterIntro[level].speaker))}</strong></p>
      ${rightLine}
      ${chosen ? `<p class="hint">Exemplar separado: <b>${esc(chosen.title)}</b> (${esc(chosen.featureLabel)}).</p>` : ''}
      <p class="encomenda-destino"><strong>Próximo passo:</strong> concluir o retorno em <b>${esc(order.returnPoint.label)}</b> (${esc(cityLabel(order.returnPoint.cityId))}).</p>
      <div class="encomenda-acoes">
        ${returnInOtherCity
          ? `<button type="button" class="missao-ir alvo-toque" data-order-action="goto-station">Ir para a estação (voltar a ${esc(cityLabel(order.returnPoint.cityId))})</button>`
          : Math.hypot(order.returnPoint.at.x - order.counterPoint.at.x, order.returnPoint.at.z - order.counterPoint.at.z) < 0.75
            ? `<button type="button" class="missao-ir alvo-toque" data-order-action="open-return">${esc(order.actions.returnActionLabel)}</button>`
            : `<button type="button" class="missao-ir alvo-toque" data-order-action="goto-return">Ir até ${esc(order.returnPoint.label)}</button>`}
        <button type="button" class="missao-sec alvo-toque" data-order-action="close">Continuar</button>
      </div>
    </section>`
  } else if (mode === 'return' || mode === 'done') {
    const scene = variant.returnScene[level]
    const speaker = resolveSpeaker(order.returnPoint.npcId, scene.speaker)
    const firstTry = progress?.deliveredFirstTry ?? true
    const lines = firstTry ? scene.firstTry : scene.afterSwap
    const linesHtml = lines
      .map((l, i) => renderLocalizedLine(l, order.clueLang, clueLex, gloss, `ret:${variant.id}:${i}`, 'clue', revealedGlossIds, `order:${order.id}:return`))
      .join('')
    const badge = firstTry
      ? '<span class="ev-tag ok">Entregue certo de primeira</span>'
      : '<span class="ev-tag ajuda">Corrigido após troca no balcão</span>'

    let evidenceHtml = ''
    if (mode === 'done' && (gameForEvidence || allEvidences?.length)) {
      const sameLang = order.clueLang.trim().toLowerCase() === order.counterLang.trim().toLowerCase()
      const sides: Array<'clue' | 'counter'> = sameLang ? ['counter'] : ['clue', 'counter']
      const sourceEvs = allEvidences ?? gameForEvidence?.state.evidence ?? []
      const cards = sides.map(side => {
        const ch = orderEvidenceChallenge(order, side)
        const evs = sourceEvs.filter(e => e.challengeId === ch.id && e.lang === ch.lang)
        if (!evs.length) return ''
        const saved = (gameForEvidence?.state.savedByChallenge[ch.id] ?? []).flatMap(k => {
          const entry = gameForEvidence?.state.vocab.entries[k]
          return entry?.saved ? [{ term: entry.termo, pt: entry.pt }] : []
        })
        const lex = side === 'clue' ? clueLex : counterLex
        return renderEvidenceCard({
          challenge: ch,
          evidence: { challengeId: ch.id, lang: ch.lang, reason: 'interesse', evidences: evs, savedWords: saved },
          lexicon: lex,
          standalone: false,
        })
      }).filter(Boolean)
      if (cards.length) evidenceHtml = `<div class="encomenda-evidencias"><h3>Histórico de evidências da encomenda</h3>${cards.join('')}</div>`
    }

    bodyHtml = `<section class="encomenda-bloco${mode === 'done' ? ' encomenda-sucesso' : ''}">
      <p class="encomenda-falante"><strong>${esc(speaker)}</strong> ${badge}</p>
      ${linesHtml}
      <p class="hint">Pedido atendido: ${esc(variant.summary)}</p>
      ${evidenceHtml}
      <div class="encomenda-acoes">
        ${mode === 'return'
          ? `<button type="button" class="missao-ir alvo-toque" data-order-action="confirm-return">${esc(order.actions.returnActionLabel)}</button>`
          : `<button type="button" class="missao-ir alvo-toque" data-order-action="next-variant">🔄 Testar outro pedido</button>`}
        <button type="button" class="missao-sec alvo-toque" data-order-action="close">Continuar na praça</button>
      </div>
    </section>`
  }

  return `<div class="card encomenda-card" role="dialog" aria-modal="false" aria-label="${esc(`Encomenda: ${order.title}`)}">
    <button type="button" class="fechar alvo-toque" data-order-action="close" aria-label="Fechar painel de encomenda">✕</button>
    <p class="missao-kicker">Encomenda · ${esc(level)}${gloss === 'sempre' ? ' · apoio visual e tradução' : level === 'A2' ? ' · legenda curta' : ' · descrição textual sem ajuda'}</p>
    <h2>${esc(order.title)}</h2>
    ${stepsHtml}
    ${feedbackNotice ? `<p class="encomenda-aviso" role="status">${esc(feedbackNotice)}</p>` : ''}
    ${bodyHtml}
  </div>`
}

export interface RenderOrdersListOpts {
  orders: readonly OrderDef[]
  progressMap: Readonly<Record<string, OrderProgress>>
  currentCityId: string
  cityNames?: Readonly<Record<string, string>>
  standalone?: boolean
}

const STAGE_BADGE: Record<OrderProgress['stage'], string> = {
  'nao-iniciada': 'Disponível',
  'pista-lida': 'Pista lida',
  entregue: 'Aguardando retorno',
  concluida: 'Concluída',
}

/**
 * Função pura: renderiza a lista/seção de encomendas (usada tanto no painel `#encomenda`
 * quanto como seção opcional dentro de `#missao`).
 */
export function renderOrdersListHtml(opts: RenderOrdersListOpts): string {
  const { orders, progressMap, currentCityId, cityNames = {}, standalone = false } = opts
  const cityLabel = (id: string) => (cityNames[id] ?? id).split('·')[0].trim()

  const rows = orders.map(order => {
    const prog = progressMap[order.id]
    const stage: OrderProgress['stage'] = prog?.stage ?? 'nao-iniciada'
    const activePt = activeOrderPointInCity(order, prog, currentCityId)
    const needsTravelTo = stage === 'pista-lida' && order.counterPoint.cityId !== currentCityId
      ? order.counterPoint.cityId
      : stage === 'entregue' && order.returnPoint.cityId !== currentCityId
        ? order.returnPoint.cityId
        : stage === 'nao-iniciada' && order.cluePoint.cityId !== currentCityId
          ? order.cluePoint.cityId
          : null

    let actions = ''
    if (needsTravelTo) {
      actions += `<button type="button" class="missao-ir alvo-toque" data-order-list-action="station">Ir à estação (${esc(cityLabel(needsTravelTo))})</button>`
      if (stage === 'pista-lida' || stage === 'entregue' || stage === 'concluida') {
        actions += `<button type="button" class="missao-sec alvo-toque" data-order-list-action="consult" data-order="${esc(order.id)}">Consultar carta</button>`
      }
    } else if (activePt) {
      actions += `<button type="button" class="missao-ir alvo-toque" data-order-list-action="walk" data-order="${esc(order.id)}">Ir até ${esc(activePt.point.label)}</button>`
      actions += `<button type="button" class="missao-sec alvo-toque" data-order-list-action="open" data-order="${esc(order.id)}">${stage === 'concluida' ? 'Ver resumo / testar outro' : 'Abrir encomenda'}</button>`
    }

    return `<li class="encomenda-item">
      <div class="encomenda-item-topo">
        <strong>${esc(order.title)}</strong>
        <span class="ev-tag ${stage === 'concluida' ? 'ok' : 'ajuda'}">${esc(STAGE_BADGE[stage])}</span>
      </div>
      <p class="hint">${esc(order.summary)}</p>
      <div class="encomenda-acoes">${actions}</div>
    </li>`
  }).join('')

  if (!standalone) {
    return `<section class="encomendas-secao" aria-label="Encomendas disponíveis">
      <h3>Encomendas <small>pista, escolha e retorno</small></h3>
      <ul class="encomendas-lista">${rows}</ul>
    </section>`
  }

  return `<div class="card encomenda-card" role="dialog" aria-modal="false" aria-label="Encomendas">
    <button type="button" class="fechar alvo-toque" data-order-action="close" aria-label="Fechar lista de encomendas">✕</button>
    <p class="missao-kicker">Encomendas</p>
    <h2>Encomendas em curso</h2>
    <ul class="encomendas-lista">${rows}</ul>
    <div class="encomenda-acoes"><button type="button" class="missao-sec alvo-toque" data-order-action="close">Voltar à praça</button></div>
  </div>`
}

export interface OrderControllerDeps {
  container: HTMLElement
  orders: readonly OrderDef[]
  getGame(): Game | null
  cityNames: Readonly<Record<string, string>>
  isMuted(): boolean
  availableAudioIds(): ReadonlySet<string>
  getAllEvidences?(): readonly Evidence[]
  onPersist(): void
  onWalkTo(point: { x: number; z: number }): void
  onWalkToStation(): void
  onOpenVocab(req: OpenVocabRequest & { orderStage?: 'clue' | 'counter'; order?: OrderDef }): void
  onOpen?(): void
}

export interface OrderController {
  openList(): void
  openOrder(order: OrderDef, point?: OrderPoint, forceMode?: OrderViewMode): void
  close(): void
  isOpen(): boolean
}

export function createOrderController(deps: OrderControllerDeps): OrderController {
  let active: {
    order: OrderDef
    point?: OrderPoint
    mode: OrderViewMode
    revealedGloss: Set<string>
    showClueDrawer: boolean
    notice?: string
  } | null = null
  let listOpen = false

  function audioCtx(): OrderAudioContext {
    return {
      muted: deps.isMuted(),
      availableAudioIds: deps.availableAudioIds(),
      audioOnly: false,
    }
  }

  function close() {
    active = null
    listOpen = false
    deps.container.hidden = true
    deps.container.innerHTML = ''
  }

  function paintList() {
    deps.onOpen?.()
    const g = deps.getGame()
    if (!g) return close()
    listOpen = true
    active = null
    deps.container.innerHTML = renderOrdersListHtml({
      orders: deps.orders,
      progressMap: g.state.orders,
      currentCityId: g.city.id,
      cityNames: deps.cityNames,
      standalone: true,
    })
    deps.container.hidden = false
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="close"]').forEach(b => { b.onclick = close })
    wireListButtons(deps.container, g)
  }

  function wireListButtons(root: HTMLElement, g: Game) {
    root.querySelectorAll<HTMLButtonElement>('[data-order-list-action="station"]').forEach(b => {
      b.onclick = () => { close(); deps.onWalkToStation() }
    })
    root.querySelectorAll<HTMLButtonElement>('[data-order-list-action="walk"]').forEach(b => {
      b.onclick = () => {
        const order = deps.orders.find(o => o.id === b.dataset.order)
        if (!order) return
        const pt = activeOrderPointInCity(order, g.state.orders[order.id], g.city.id)
        close()
        if (pt) deps.onWalkTo(orderPointPosition(pt.point, g.city, g.map))
      }
    })
    root.querySelectorAll<HTMLButtonElement>('[data-order-list-action="open"]').forEach(b => {
      const order = deps.orders.find(o => o.id === b.dataset.order)
      if (!order) return
      b.onclick = () => {
        const pt = activeOrderPointInCity(order, g.state.orders[order.id], g.city.id)
        openOrder(order, pt?.point, pt?.mode)
      }
    })
    root.querySelectorAll<HTMLButtonElement>('[data-order-list-action="consult"]').forEach(b => {
      const order = deps.orders.find(o => o.id === b.dataset.order)
      if (!order) return
      b.onclick = () => {
        consultClue(g, order)
        deps.onPersist()
        openOrder(order, order.cluePoint, 'clue')
      }
    })
  }

  function paintOrder() {
    const g = deps.getGame()
    if (!g || !active) return close()
    const { order, mode } = active
    if (mode === 'clue' || mode === 'counter') {
      if (recordOrderTextPresented(g, order, mode)) deps.onPersist()
    }
    const progress = g.state.orders[order.id]
    const speakerOverrides: Record<string, string> = {}
    for (const [k, v] of Object.entries(g.city.speakers)) if (v) speakerOverrides[k] = v

    deps.container.innerHTML = renderOrderPanelHtml({
      order,
      progress,
      level: g.state.level,
      gloss: g.city.tuning[g.state.level].gloss,
      mode,
      currentCityId: g.city.id,
      cityLexicon: g.city.lexicon,
      cityLang: g.city.lang,
      cityNames: deps.cityNames,
      speakerOverrides,
      revealedGlossIds: active.revealedGloss,
      showClueDrawer: active.showClueDrawer,
      feedbackNotice: active.notice,
      gameForEvidence: g,
      allEvidences: deps.getAllEvidences?.(),
    })
    deps.container.hidden = false

    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="close"]').forEach(b => { b.onclick = close })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="goto-station"]').forEach(b => {
      b.onclick = () => { close(); deps.onWalkToStation() }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="goto-clue"]').forEach(b => {
      b.onclick = () => { close(); deps.onWalkTo(orderPointPosition(order.cluePoint, g.city, g.map)) }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="open-counter"]').forEach(b => {
      b.onclick = () => {
        if (!active || g.state.orders[order.id]?.stage !== 'pista-lida' || order.counterPoint.cityId !== g.city.id) return
        active.mode = 'counter'
        active.notice = undefined
        paintOrder()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="goto-counter"]').forEach(b => {
      b.onclick = () => {
        if (order.counterPoint.cityId === g.city.id) { close(); deps.onWalkTo(orderPointPosition(order.counterPoint, g.city, g.map)) }
        else { close(); deps.onWalkToStation() }
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="open-return"]').forEach(b => {
      b.onclick = () => { if (active) { active.mode = 'return'; active.notice = undefined; paintOrder() } }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="goto-return"]').forEach(b => {
      b.onclick = () => {
        if (order.returnPoint.cityId === g.city.id) { close(); deps.onWalkTo(orderPointPosition(order.returnPoint, g.city, g.map)) }
        else { close(); deps.onWalkToStation() }
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="reveal-gloss"]').forEach(b => {
      b.onclick = () => {
        if (!active) return
        const glossId = b.dataset.glossId ?? ''
        const stage = b.dataset.stage === 'clue' ? 'clue' : 'counter'
        if (glossId) active.revealedGloss.add(glossId)
        revealOrderGloss(g, order, stage)
        deps.onPersist()
        paintOrder()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="toggle-clue"]').forEach(b => {
      b.onclick = () => {
        if (!active) return
        active.showClueDrawer = !active.showClueDrawer
        if (active.showClueDrawer) {
          consultClue(g, order)
          deps.onPersist()
        }
        paintOrder()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="inspect"]').forEach(b => {
      b.onclick = () => {
        if (!active || !b.dataset.option) return
        inspectOption(g, order, b.dataset.option)
        active.notice = undefined
        deps.onPersist()
        paintOrder()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="choose"]').forEach(b => {
      b.onclick = () => {
        if (!active || !b.dataset.option) return
        const res = chooseOption(g, order, b.dataset.option, { audio: audioCtx() })
        deps.onPersist()
        if (res.ok) {
          active.notice = res.swapped ? 'Troca confirmada!' : 'Exemplar confirmado!'
          active.mode = 'delivered-wait-return'
        } else {
          active.notice = undefined
        }
        paintOrder()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="confirm-return"]').forEach(b => {
      b.onclick = () => {
        if (!active) return
        const res = confirmReturn(g, order)
        deps.onPersist()
        if (res.ok) {
          active.mode = 'done'
          active.notice = res.rewardGranted ? 'Encomenda concluída e recompensas registradas!' : 'Encomenda concluída!'
        }
        paintOrder()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-order-action="next-variant"]').forEach(b => {
      b.onclick = () => {
        if (!active) return
        resetOrderForNextVariant(g, order)
        deps.onPersist()
        if (order.cluePoint.cityId === g.city.id) {
          startOrder(g, order)
          deps.onPersist()
          active.mode = 'clue'
          active.revealedGloss.clear()
          active.showClueDrawer = false
          active.notice = 'Novo pedido sorteado mantendo as mesmas posições no balcão!'
          paintOrder()
        } else {
          active.mode = 'need-clue'
          active.revealedGloss.clear()
          active.showClueDrawer = false
          active.notice = 'Novo pedido pronto! Volte à pista inicial para começar.'
          paintOrder()
        }
      }
    })

    // Palavras tocáveis integradas ao painel único de vocabulário
    deps.container.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => {
      b.onclick = () => {
        const lineHost = b.closest<HTMLElement>('[data-vocab-lang]')
        const lang = lineHost?.dataset.vocabLang || (active?.mode === 'counter' ? order.counterLang : order.clueLang)
        const stage: 'clue' | 'counter' = lineHost?.dataset.vocabStage === 'counter' ? 'counter' : 'clue'
        const lex = orderLexiconForLang(order, lang, g.city.lexicon, g.city.lang)
        const word = lex.find(w => w.de === b.dataset.vocab)
        if (!word) return
        const gloss = g.city.tuning[g.state.level].gloss
        const retrospectivo = g.state.orders[order.id]?.stage !== 'pista-lida'
        deps.onOpenVocab({
          word,
          lang,
          gloss,
          context: b.dataset.ctx || b.textContent || word.de,
          contextPt: b.dataset.ctxPt,
          hasAudio: false,
          fonte: 'quest',
          challengeId: stage === 'clue'
            ? (order.challengeIds?.clue ?? `encomenda:${order.id}:pista`)
            : (order.challengeIds?.counter ?? `encomenda:${order.id}:balcao`),
          retrospectivo,
          order,
          orderStage: stage,
        })
      }
    })
  }

  function openOrder(order: OrderDef, point?: OrderPoint, forceMode?: OrderViewMode) {
    deps.onOpen?.()
    const g = deps.getGame()
    if (!g) return
    listOpen = false
    const prog = g.state.orders[order.id]
    const targetPoint = point ?? activeOrderPointInCity(order, prog, g.city.id)?.point ?? order.cluePoint
    const mode = targetPoint.cityId !== g.city.id
      ? forceMode === 'clue' && prog && prog.stage !== 'nao-iniciada' ? 'clue' : 'need-clue'
      : forceMode === 'clue' && prog?.stage !== 'nao-iniciada' ? 'clue' : resolveOrderViewMode(order, prog, targetPoint)
    let notice: string | undefined

    if (mode === 'clue') {
      const res = startOrder(g, order)
      deps.onPersist()
      if (res.newlyStarted) notice = 'Nova pista registrada!'
    }

    active = {
      order,
      point: targetPoint,
      mode,
      revealedGloss: new Set<string>(),
      showClueDrawer: false,
      notice,
    }
    paintOrder()
  }

  return {
    openList: paintList,
    openOrder,
    close,
    isOpen: () => (active !== null || listOpen) && !deps.container.hidden,
  }
}

export { consultOrderWord, saveOrderWord }
