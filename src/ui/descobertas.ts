// Interface HTML/SVG local das descobertas de informação orientadas a dados
// (sem hardcoding de personagem, cidade ou ID).
// Renderizadores puros testáveis sem navegador + controlador DOM leve para #descoberta.
import { ic } from './icones.ts'
import {
  activeDiscoveryDestination,
  activeDiscoveryPointInCity,
  ALLOWED_DISCOVERY_ARTWORK_KINDS,
  ALLOWED_DISCOVERY_SVG_ATTRS,
  confirmDiscoveryArrival,
  consultDiscoveryWord,
  discoveryChallengeId,
  discoveryEvidenceChallenge,
  discoveryLexiconForLang,
  discoveryPointPosition,
  discoveryTargetPosition,
  getActiveDiscoveryVariant,
  inspectDiscoverySource,
  inspectDiscoveryTarget,
  openDiscovery as openDiscoveryInGame,
  recordDiscoveryTextPresented,
  requestDiscoveryHint,
  resetDiscoveryForNextVariant,
  resolveDiscoveryViewMode,
  revealDiscoveryGloss,
  SAFE_DISCOVERY_COLOR_RE,
  SAFE_DISCOVERY_VIEWBOX_RE,
  saveDiscoveryWord,
  submitDiscoveryChoice,
  submitDiscoveryProduction,
  type DiscoveryArtwork,
  type DiscoveryAudioContext,
  type DiscoveryDef,
  type DiscoveryLocalizedText,
  type DiscoveryPoint,
  type DiscoveryProgress,
  type DiscoveryTarget,
  type DiscoveryViewMode,
} from '../core/descobertas.ts'
import { TALK_RADIUS, type Game } from '../core/game.ts'
import { dist } from '../core/map.ts'
import type { Evidence } from '../core/pedagogia.ts'
import type { Level, LevelTuning, Word } from '../core/types.ts'
import { renderEvidenceCard } from './missao.ts'
import { langDisplayName } from './pedagogia-bridge.ts'
import { esc, renderVocabText, type OpenVocabRequest, type VocabControllerDeps } from './vocab.ts'

const SAFE_SVG_ATTR_SET = new Set<string>(ALLOWED_DISCOVERY_SVG_ATTRS)
const SAFE_SVG_PATH_RE = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+-]+$/
const SAFE_SVG_POINTS_RE = /^[0-9.,\s+-]+$/
const SAFE_LINECAP_SET = new Set(['butt', 'round', 'square'])
const SAFE_LINEJOIN_SET = new Set(['miter', 'round', 'bevel'])

function isSafeSvgAttrValue(key: string, value: string | number): boolean {
  if (typeof value === 'number') return Number.isFinite(value)
  const trimmed = value.trim()
  if (!trimmed) return false
  if (key === 'fill' || key === 'stroke') return SAFE_DISCOVERY_COLOR_RE.test(trimmed)
  if (key === 'stroke-linecap') return SAFE_LINECAP_SET.has(trimmed)
  if (key === 'stroke-linejoin') return SAFE_LINEJOIN_SET.has(trimmed)
  if (key === 'd') return SAFE_SVG_PATH_RE.test(trimmed)
  if (key === 'points') return SAFE_SVG_POINTS_RE.test(trimmed)
  return Number.isFinite(Number(trimmed))
}

/**
 * Função pura: renderiza ilustração vetorial SVG local a partir dos dados de `DiscoveryArtwork`.
 * Aplica whitelist estrita de tags/atributos, apenas cores sólidas (sem URLs externas) e escapa todo texto.
 */
export function renderDiscoveryArtworkSvg(artwork: DiscoveryArtwork): string {
  const viewBox = SAFE_DISCOVERY_VIEWBOX_RE.test(artwork.viewBox) ? artwork.viewBox.trim() : '0 0 180 120'
  const bgColor = artwork.background?.trim()
  const bgLayer = bgColor && SAFE_DISCOVERY_COLOR_RE.test(bgColor)
    ? `<rect x="0" y="0" width="100%" height="100%" fill="${esc(bgColor)}" />`
    : ''
  const layersHtml = artwork.layers
    .filter(layer => ALLOWED_DISCOVERY_ARTWORK_KINDS.includes(layer.kind))
    .map(layer => {
      const attrs = Object.entries(layer.attrs)
        .filter(([k, v]) => SAFE_SVG_ATTR_SET.has(k) && isSafeSvgAttrValue(k, v))
        .map(([k, v]) => `${k}="${esc(String(v).trim())}"`)
        .join(' ')
      return `<${layer.kind}${attrs ? ` ${attrs}` : ''} />`
    })
    .join('')
  return `<svg class="descoberta-svg" viewBox="${esc(viewBox)}" role="img" aria-label="${esc(artwork.alt)}" xmlns="http://www.w3.org/2000/svg">${bgLayer}${layersHtml}</svg>`
}

function renderLocalizedLine(
  line: DiscoveryLocalizedText,
  lang: string,
  lexicon: readonly Word[],
  gloss: LevelTuning['gloss'],
  glossId: string,
  revealedGlossIds: ReadonlySet<string>,
  source: string,
  allowGlossButton = true,
): string {
  const showPt = gloss === 'sempre' || revealedGlossIds.has(glossId)
  const textHtml = renderVocabText(line.text, lexicon, {
    context: line.text,
    contextPt: showPt ? line.pt : undefined,
    source,
  })
  const ptHtml = showPt
    ? `<span class="pt">${esc(line.pt)}</span>`
    : allowGlossButton
      ? `<button type="button" class="glosa alvo-toque" data-discovery-action="reveal-gloss" data-gloss-id="${esc(glossId)}" aria-label="${esc('Ver tradução desta frase')}">ver tradução</button>`
      : ''
  return `<p class="descoberta-linha" data-vocab-lang="${esc(lang)}"><span class="de" lang="${esc(lang)}">${textHtml}</span>${ptHtml}</p>`
}

function stageStepIndex(stage: DiscoveryProgress['stage'] | undefined, mode: DiscoveryViewMode): number {
  if (stage === 'concluida' || mode === 'done') return 3
  if (stage === 'destino-descoberto') return mode === 'arrival' ? 2 : 1
  return 0
}

function targetCityIdOf(discovery: DiscoveryDef, target?: DiscoveryTarget): string {
  return target?.cityId ?? discovery.targetCityId ?? discovery.sourcePoint.cityId
}

function speechLangFor(lang: string): string {
  const norm = lang.trim().toLowerCase()
  if (norm === 'fr') return 'fr-FR'
  if (norm === 'de') return 'de-DE'
  if (norm === 'es') return 'es-ES'
  if (norm === 'en') return 'en-US'
  if (norm === 'arz' || norm === 'ar') return 'ar-EG'
  if (norm === 'ja') return 'ja-JP'
  if (norm === 'zh') return 'zh-CN'
  return norm || 'de-DE'
}

export interface RenderDiscoveryPanelOpts {
  discovery: DiscoveryDef
  progress?: DiscoveryProgress
  level: Level
  gloss: LevelTuning['gloss']
  mode: DiscoveryViewMode
  currentCityId: string
  cityLexicon?: readonly Word[]
  cityLang?: string
  cityNames?: Readonly<Record<string, string>>
  speakerOverrides?: Readonly<Record<string, string>>
  revealedGlossIds?: ReadonlySet<string>
  showHint?: boolean
  speechSupported?: boolean
  arrivalTarget?: DiscoveryTarget
  arrivalWrongFeedback?: DiscoveryLocalizedText
  productionError?: string
  feedbackNotice?: string
  gameForEvidence?: Game
  allEvidences?: readonly Evidence[]
}

/**
 * Função pura: devolve o HTML completo do painel de descoberta (`#descoberta`),
 * cobrindo as 3 etapas, suporte graduado A1/A2/B1, palavras tocáveis, ajuda graduada,
 * alvos em posições fixas `[0..N-1]`, produção própria opcional (escrita vs fala),
 * feedback recuperável, navegação até o destino descoberto, confirmação presencial e evidências.
 */
export function renderDiscoveryPanelHtml(opts: RenderDiscoveryPanelOpts): string {
  const {
    discovery,
    progress,
    level,
    gloss,
    mode,
    currentCityId,
    cityLexicon,
    cityLang,
    cityNames = {},
    speakerOverrides = {},
    revealedGlossIds = new Set<string>(),
    showHint = false,
    speechSupported = false,
    arrivalTarget,
    arrivalWrongFeedback,
    productionError,
    feedbackNotice,
    gameForEvidence,
    allEvidences,
  } = opts

  const variant = getActiveDiscoveryVariant(discovery, progress)
  const lexicon = discoveryLexiconForLang(discovery, discovery.lang, cityLexicon, cityLang)
  const langName = langDisplayName(discovery.lang)
  const cityLabel = (id: string) => (cityNames[id] ?? id).split('·')[0].trim()
  const resolveSpeaker = (npcId: string | undefined, fallback: string) =>
    (npcId && speakerOverrides[npcId]) || fallback
  const isA1 = level === 'A1' || gloss === 'sempre'

  const stepIdx = stageStepIndex(progress?.stage, mode)
  const stepsHtml = `<ol class="descoberta-etapas" aria-label="Etapas da descoberta">
    <li class="${stepIdx >= 1 ? 'feita' : 'atual'}">1. Interpretar fonte (${esc(langName)})</li>
    <li class="${stepIdx >= 2 ? 'feita' : stepIdx === 1 ? 'atual' : ''}">2. Ir ao destino</li>
    <li class="${stepIdx >= 3 ? 'feita' : stepIdx === 2 ? 'atual' : ''}">3. Confirmação e evidências</li>
  </ol>`

  let bodyHtml = ''

  if (mode === 'need-source') {
    const sameCity = discovery.sourcePoint.cityId === currentCityId
    bodyHtml = `<section class="descoberta-bloco">
      <p class="descoberta-sub">Ainda falta consultar a fonte inicial para descobrir qual destino procurar.</p>
      <p>Procure <b>${esc(discovery.sourcePoint.label)}</b> em <b>${esc(cityLabel(discovery.sourcePoint.cityId))}</b>.</p>
      <div class="descoberta-acoes">
        ${sameCity
          ? `<button type="button" class="missao-ir alvo-toque" data-discovery-action="goto-source">Ir até ${esc(discovery.sourcePoint.label)}</button>`
          : `<button type="button" class="missao-ir alvo-toque" data-discovery-action="goto-station">Ir para a estação (${esc(cityLabel(discovery.sourcePoint.cityId))})</button>`}
        <button type="button" class="missao-sec alvo-toque" data-discovery-action="close">Fechar</button>
      </div>
    </section>`
  } else if (mode === 'source') {
    const src = variant.source[level]
    const speaker = resolveSpeaker(discovery.sourcePoint.npcId, src.speaker)
    const sourceExamined = Boolean(progress?.inspectedSource || isA1)
    const sourceLinesHtml = src.lines
      .map((l, i) => renderLocalizedLine(l, discovery.lang, lexicon, gloss, `src:${i}`, revealedGlossIds, `discovery:${discovery.id}:source`))
      .join('')

    const sourceBodyHtml = sourceExamined
      ? sourceLinesHtml
      : `<p class="hint">Examine a fonte abaixo para ler a pista no idioma alvo antes de escolher o destino (evita palpite cego).</p>
         <div class="descoberta-acoes">
           <button type="button" class="missao-ir alvo-toque" data-discovery-action="inspect-source">📜 ${esc(discovery.actions.inspectSourceLabel ?? 'Examinar fonte')}</button>
         </div>`

    const hintVisible = showHint || Boolean(progress?.hintUsed)
    const hintHtml = hintVisible
      ? `<div class="descoberta-dica" role="note">
          <strong>Dica graduada (conta como apoio):</strong>
          ${renderLocalizedLine(variant.hint[level], discovery.lang, lexicon, gloss, 'hint', revealedGlossIds, `discovery:${discovery.id}:hint`)}
        </div>`
      : ''

    const wrongFb = progress?.lastWrongTargetId
      ? (variant.wrongTargetFeedback?.[progress.lastWrongTargetId]?.[level] ?? variant.wrongFeedback[level])
      : undefined
    const wrongHtml = wrongFb
      ? `<div class="descoberta-erro" role="alert">
          <strong>Ainda não é este destino — tente novamente!</strong>
          ${renderLocalizedLine(wrongFb, discovery.lang, lexicon, gloss, `wrong:${progress?.wrongAttempts ?? 0}`, revealedGlossIds, `discovery:${discovery.id}:wrong`)}
          <p class="hint">${esc(discovery.actions.retryHint)}</p>
        </div>`
      : ''

    const prodErrHtml = productionError
      ? `<div class="descoberta-erro" role="alert">
          <strong>Resposta ainda não reconhecida — dá para tentar de novo!</strong>
          <p>${esc(productionError)}</p>
          <p class="hint">${esc(discovery.actions.retryHint)}</p>
        </div>`
      : ''

    const inspectPrompt = discovery.actions.inspectTargetPrompt[level]
    const inspected = new Set(progress?.inspectedTargets ?? [])

    const targetsHtml = discovery.targets.map((target, idx) => {
      const isInspected = inspected.has(target.id)
      const wasWrong = progress?.lastWrongTargetId === target.id
      let visualHtml = ''
      if (isA1) {
        visualHtml = `<div class="descoberta-arte">${renderDiscoveryArtworkSvg(target.artwork)}</div>
          <p class="descoberta-legenda" data-vocab-lang="${esc(discovery.lang)}">
            <span class="de" lang="${esc(discovery.lang)}">${renderVocabText(target.caption.text, lexicon, { context: target.caption.text, contextPt: target.caption.pt, source: `discovery:${discovery.id}:target` })}</span>
            <span class="pt">${esc(target.caption.pt)}</span>
          </p>`
      } else if (level === 'A2') {
        visualHtml = renderLocalizedLine(target.caption, discovery.lang, lexicon, gloss, `cap:${target.id}`, revealedGlossIds, `discovery:${discovery.id}:target`)
      } else if (!isInspected) {
        visualHtml = '<p class="hint">Sem desenho neste nível. Inspecione para ler a descrição no idioma alvo.</p>'
      }

      let inspectHtml = ''
      if (isInspected) {
        const inspectLine = renderLocalizedLine(target.inspect[level], discovery.lang, lexicon, gloss, `ins:${target.id}`, revealedGlossIds, `discovery:${discovery.id}:inspect`)
        const descLine = level === 'B1'
          ? renderLocalizedLine(target.description, discovery.lang, lexicon, gloss, `desc:${target.id}`, revealedGlossIds, `discovery:${discovery.id}:desc`)
          : ''
        inspectHtml = `<div class="descoberta-inspecao">
          <p class="descoberta-inspecao-titulo">Detalhe observado:</p>
          ${inspectLine}
          ${descLine}
        </div>`
      }

      return `<article class="descoberta-alvo${isInspected ? ' inspecionado' : ''}${wasWrong ? ' errado' : ''}" data-target-pos="${idx}" data-target-id="${esc(target.id)}">
        <div class="descoberta-alvo-topo">
          <span class="descoberta-num">Destino ${idx + 1}</span>
          <h3 lang="${esc(discovery.lang)}">${esc(target.title)}</h3>
          ${target.subtitle ? `<small class="descoberta-subtitulo">${esc(target.subtitle)}</small>` : ''}
        </div>
        ${visualHtml}
        ${inspectHtml}
        <div class="descoberta-alvo-acoes">
          <button type="button" class="missao-sec alvo-toque" data-discovery-action="inspect-target" data-target="${esc(target.id)}">
            🔍 ${esc(inspectPrompt.text)}${isA1 ? `<small>${esc(inspectPrompt.pt)}</small>` : ''}
          </button>
          <button type="button" class="missao-ir alvo-toque" data-discovery-action="choose-target" data-target="${esc(target.id)}">${esc(discovery.actions.chooseLabel)}</button>
        </div>
      </article>`
    }).join('')

    const placeholder = discovery.actions.productionPlaceholder ?? `Escreva o destino em ${langName}…`
    const productionHtml = `<section class="descoberta-producao" aria-label="Responder com suas palavras">
      <h3>Produção própria opcional <small>teclado registra escrita · microfone registra fala</small></h3>
      <form class="livre descoberta-form" data-discovery-form="production">
        <input name="t" type="text" autocomplete="off" lang="${esc(discovery.lang)}" placeholder="${esc(placeholder)}" aria-label="${esc(`Escrever resposta em ${langName}`)}">
        ${speechSupported ? `<button type="button" class="mic alvo-toque" data-discovery-action="mic" title="Falar resposta (registra fala)" aria-label="Falar resposta pelo microfone">${ic('mic')}</button>` : ''}
        <button type="submit" class="missao-ir alvo-toque" data-discovery-action="submit-writing" aria-label="Enviar resposta escrita">Enviar escrita</button>
      </form>
    </section>`

    bodyHtml = `<section class="descoberta-fonte" aria-label="${esc(src.heading)}">
      <p class="descoberta-falante"><strong>${esc(speaker)}</strong> · <span>${esc(src.heading)}</span></p>
      <p class="hint">Leitura em ${esc(langName)} · produção própria opcional (${speechSupported ? 'escrita ou fala' : 'escrita'}). Sem áudio nesta atividade; ajuda e repetição contam só como exposição.</p>
      ${sourceBodyHtml}
    </section>
    <div class="descoberta-barra-apoio">
      <button type="button" class="missao-sec alvo-toque" data-discovery-action="request-hint" aria-expanded="${hintVisible}">
        💡 ${esc(discovery.actions.hintLabel)}
      </button>
    </div>
    ${hintHtml}
    ${wrongHtml}
    ${prodErrHtml}
    <div class="descoberta-alvos">${targetsHtml}</div>
    ${productionHtml}`
  } else if (mode === 'discovered-wait-arrival') {
    const dest = activeDiscoveryDestination(discovery, progress)
    const chosen = dest?.target ?? discovery.targets.find(t => t.id === progress?.chosenTargetId)
    const destCityId = dest?.cityId ?? targetCityIdOf(discovery, chosen)
    const inOtherCity = destCityId !== currentCityId
    const rightLine = renderLocalizedLine(variant.rightFeedback[level], discovery.lang, lexicon, gloss, 'right', revealedGlossIds, `discovery:${discovery.id}:right`)

    bodyHtml = `<section class="descoberta-bloco descoberta-sucesso">
      <p class="descoberta-falante"><strong>${esc(resolveSpeaker(discovery.sourcePoint.npcId, variant.source[level].speaker))}</strong></p>
      ${rightLine}
      ${chosen ? `<p class="descoberta-destino"><strong>Destino descoberto:</strong> <b>${esc(chosen.title)}</b> (${esc(chosen.featureLabel)}) · ${esc(cityLabel(destCityId))}.</p>` : ''}
      <p class="hint">Vá até o marco no mundo para confirmar sua descoberta presencialmente.</p>
      <div class="descoberta-acoes">
        ${inOtherCity
          ? `<button type="button" class="missao-ir alvo-toque" data-discovery-action="goto-station">Ir para a estação (rumo a ${esc(cityLabel(destCityId))})</button>`
          : chosen
            ? `<button type="button" class="missao-ir alvo-toque" data-discovery-action="goto-destination">Ir até ${esc(chosen.title)}</button>`
            : ''}
        <button type="button" class="missao-sec alvo-toque" data-discovery-action="close">Continuar na praça</button>
      </div>
    </section>`
  } else if (mode === 'arrival') {
    const dest = activeDiscoveryDestination(discovery, progress)
    const expected = dest?.target
    const currentTarget = arrivalTarget ?? expected
    const isWrongLandmark = Boolean(arrivalWrongFeedback || (currentTarget && expected && currentTarget.id !== expected.id))
    const destCityId = dest?.cityId ?? targetCityIdOf(discovery, expected)
    const destInOtherCity = destCityId !== currentCityId

    if (isWrongLandmark && currentTarget) {
      const wrongLine = arrivalWrongFeedback
        ?? variant.wrongTargetFeedback?.[currentTarget.id]?.[level]
        ?? variant.wrongFeedback[level]
      const scene = currentTarget.arrivalScene[level]
      const sceneLines = scene.lines
        .map((l, i) => renderLocalizedLine(l, discovery.lang, lexicon, gloss, `arr-wrong-scene:${currentTarget.id}:${i}`, revealedGlossIds, `discovery:${discovery.id}:arrival`))
        .join('')
      bodyHtml = `<section class="descoberta-bloco">
        <p class="descoberta-falante"><strong>${esc(scene.speaker)}</strong> · <span>${esc(currentTarget.title)}</span></p>
        ${sceneLines}
        <div class="descoberta-erro" role="alert">
          <strong>Marco diferente do destino descoberto — dá para corrigir o caminho!</strong>
          ${renderLocalizedLine(wrongLine, discovery.lang, lexicon, gloss, `arr-wrong:${currentTarget.id}`, revealedGlossIds, `discovery:${discovery.id}:arrival-wrong`)}
          <p class="hint">${esc(discovery.actions.retryHint)}</p>
        </div>
        <div class="descoberta-acoes">
          ${expected
            ? destInOtherCity
              ? `<button type="button" class="missao-ir alvo-toque" data-discovery-action="goto-station">Ir para a estação (${esc(cityLabel(destCityId))})</button>`
              : `<button type="button" class="missao-ir alvo-toque" data-discovery-action="goto-destination">Ir até ${esc(expected.title)}</button>`
            : ''}
          <button type="button" class="missao-sec alvo-toque" data-discovery-action="close">Continuar na praça</button>
        </div>
      </section>`
    } else if (currentTarget) {
      const scene = currentTarget.arrivalScene[level]
      const sceneLines = scene.lines
        .map((l, i) => renderLocalizedLine(l, discovery.lang, lexicon, gloss, `arr:${currentTarget.id}:${i}`, revealedGlossIds, `discovery:${discovery.id}:arrival`))
        .join('')
      const confirmLabel = currentTarget.arrivalLabel ?? discovery.actions.arrivalActionLabel ?? `Confirmar chegada em ${currentTarget.title}`
      bodyHtml = `<section class="descoberta-bloco descoberta-sucesso">
        <p class="descoberta-falante"><strong>${esc(scene.speaker)}</strong> · <span>${esc(currentTarget.title)}</span></p>
        ${sceneLines}
        <p class="hint">Você chegou ao destino descoberto (${esc(currentTarget.featureLabel)}).</p>
        <div class="descoberta-acoes">
          <button type="button" class="missao-ir alvo-toque" data-discovery-action="confirm-arrival" data-target="${esc(currentTarget.id)}">${esc(confirmLabel)}</button>
          <button type="button" class="missao-sec alvo-toque" data-discovery-action="close">Continuar na praça</button>
        </div>
      </section>`
    }
  } else if (mode === 'done') {
    const confirmScene = variant.arrivalConfirm[level]
    const firstTry = Boolean(progress?.resolvedFirstTry && (progress?.wrongArrivals ?? 0) === 0)
    const lines = firstTry ? confirmScene.firstTry : confirmScene.afterRecovery
    const linesHtml = lines
      .map((l, i) => renderLocalizedLine(l, discovery.lang, lexicon, gloss, `done:${i}`, revealedGlossIds, `discovery:${discovery.id}:done`))
      .join('')
    const badge = firstTry
      ? '<span class="ev-tag ok">Descoberto e confirmado de primeira</span>'
      : '<span class="ev-tag ajuda">Confirmado após recuperação</span>'

    let evidenceHtml = ''
    if (gameForEvidence || allEvidences?.length) {
      const ch = discoveryEvidenceChallenge(discovery, progress?.resolvedMode ?? 'leitura')
      const sourceEvs = allEvidences ?? gameForEvidence?.state.evidence ?? []
      const evs = sourceEvs.filter(e => e.challengeId === ch.id && e.lang === ch.lang)
      const saved = (gameForEvidence?.state.savedByChallenge[ch.id] ?? []).flatMap(k => {
        const entry = gameForEvidence?.state.vocab.entries[k]
        return entry?.saved ? [{ term: entry.termo, pt: entry.pt }] : []
      })
      if (evs.length || saved.length) {
        const card = renderEvidenceCard({
          challenge: ch,
          evidence: { challengeId: ch.id, lang: ch.lang, reason: 'interesse', evidences: evs, savedWords: saved },
          lexicon,
          standalone: false,
        })
        evidenceHtml = `<div class="descoberta-evidencias"><h3>Resumo de evidências da descoberta</h3>${card}</div>`
      }
    }

    bodyHtml = `<section class="descoberta-bloco descoberta-sucesso">
      <p class="descoberta-falante"><strong>${esc(resolveSpeaker(discovery.sourcePoint.npcId, confirmScene.speaker))}</strong> ${badge}</p>
      ${linesHtml}
      <p class="hint">Descoberta concluída: ${esc(variant.summary)}</p>
      ${evidenceHtml}
      <div class="descoberta-acoes">
        <button type="button" class="missao-ir alvo-toque" data-discovery-action="next-variant">🔄 Testar outra variante</button>
        <button type="button" class="missao-sec alvo-toque" data-discovery-action="close">Continuar na praça</button>
      </div>
    </section>`
  }

  return `<div class="card descoberta-card" role="dialog" aria-modal="false" aria-label="${esc(`Descoberta: ${discovery.title}`)}">
    <button type="button" class="fechar alvo-toque" data-discovery-action="close" aria-label="Fechar painel de descoberta">✕</button>
    <p class="missao-kicker">Descoberta · ${esc(level)} · ${isA1 ? 'apoio visual e tradução' : level === 'A2' ? 'legenda curta' : 'descrição textual sem ajuda'}</p>
    <h2>${esc(discovery.title)}</h2>
    ${stepsHtml}
    ${feedbackNotice ? `<p class="descoberta-aviso" role="status">${esc(feedbackNotice)}</p>` : ''}
    ${bodyHtml}
  </div>`
}

export interface RenderDiscoveriesListOpts {
  discoveries: readonly DiscoveryDef[]
  progressMap: Readonly<Record<string, DiscoveryProgress>>
  currentCityId: string
  cityNames?: Readonly<Record<string, string>>
  standalone?: boolean
}

const DISCOVERY_STAGE_BADGE: Record<DiscoveryProgress['stage'], string> = {
  'nao-iniciada': 'Disponível',
  'fonte-aberta': 'Em investigação',
  'destino-descoberto': 'Ir ao destino',
  concluida: 'Concluída',
}

function isDiscoveryRelevantToCity(def: DiscoveryDef, cityId: string): boolean {
  if (def.sourcePoint.cityId === cityId) return true
  if (def.targetCityId === cityId) return true
  return def.targets.some(t => targetCityIdOf(def, t) === cityId)
}

/**
 * Função pura: renderiza a lista/seção de descobertas da cidade atual
 * (para o cartão `#missao` e visualização standalone no painel `#descoberta`).
 */
export function renderDiscoveriesListHtml(opts: RenderDiscoveriesListOpts): string {
  const { discoveries, progressMap, currentCityId, cityNames = {}, standalone = false } = opts
  const cityLabel = (id: string) => (cityNames[id] ?? id).split('·')[0].trim()
  const relevant = discoveries.filter(d => isDiscoveryRelevantToCity(d, currentCityId))

  if (!relevant.length) {
    if (!standalone) return ''
    return `<div class="card descoberta-card" role="dialog" aria-modal="false" aria-label="Descobertas">
      <button type="button" class="fechar alvo-toque" data-discovery-action="close" aria-label="Fechar lista de descobertas">✕</button>
      <p class="missao-kicker">Descobertas</p>
      <h2>Descobertas nesta cidade</h2>
      <p class="hint">Nenhuma descoberta cadastrada nesta cidade ainda.</p>
      <div class="descoberta-acoes"><button type="button" class="missao-sec alvo-toque" data-discovery-action="close">Voltar à praça</button></div>
    </div>`
  }

  const rows = relevant.map(def => {
    const prog = progressMap[def.id]
    const stage: DiscoveryProgress['stage'] = prog?.stage ?? 'nao-iniciada'
    const activePt = activeDiscoveryPointInCity(def, prog, currentCityId)
    const dest = activeDiscoveryDestination(def, prog)
    const needsTravelTo = stage === 'destino-descoberto' && dest && dest.cityId !== currentCityId
      ? dest.cityId
      : (stage === 'nao-iniciada' || stage === 'fonte-aberta') && def.sourcePoint.cityId !== currentCityId
        ? def.sourcePoint.cityId
        : null

    let actions = ''
    if (needsTravelTo) {
      actions += `<button type="button" class="missao-ir alvo-toque" data-discovery-list-action="station">Ir à estação (${esc(cityLabel(needsTravelTo))})</button>`
      if (activePt) {
        actions += `<button type="button" class="missao-sec alvo-toque" data-discovery-list-action="open" data-discovery="${esc(def.id)}">Abrir descoberta</button>`
      }
    } else if (activePt) {
      actions += `<button type="button" class="missao-ir alvo-toque" data-discovery-list-action="walk" data-discovery="${esc(def.id)}">Ir até ${esc(activePt.point.label)}</button>`
      actions += `<button type="button" class="missao-sec alvo-toque" data-discovery-list-action="open" data-discovery="${esc(def.id)}">${stage === 'concluida' ? 'Ver resumo / outra variante' : 'Abrir descoberta'}</button>`
    }

    return `<li class="descoberta-item" data-discovery-id="${esc(def.id)}">
      <div class="descoberta-item-topo">
        <strong>${esc(def.title)}</strong>
        <span class="ev-tag ${stage === 'concluida' ? 'ok' : 'ajuda'}">${esc(DISCOVERY_STAGE_BADGE[stage])}</span>
      </div>
      <p class="hint">${esc(def.summary)}</p>
      <p class="hint">Prática em ${esc(langDisplayName(def.lang))}: leitura + ação; produção própria opcional. Sem escuta nesta atividade.</p>
      <div class="descoberta-acoes">${actions}</div>
    </li>`
  }).join('')

  if (!standalone) {
    return `<section class="descobertas-secao" aria-label="Descobertas disponíveis">
      <h3>Descobertas <small>interpretar fonte e ir ao destino</small></h3>
      <ul class="descobertas-lista">${rows}</ul>
    </section>`
  }

  return `<div class="card descoberta-card" role="dialog" aria-modal="false" aria-label="Descobertas">
    <button type="button" class="fechar alvo-toque" data-discovery-action="close" aria-label="Fechar lista de descobertas">✕</button>
    <p class="missao-kicker">Descobertas</p>
    <h2>Descobertas nesta cidade</h2>
    <ul class="descobertas-lista">${rows}</ul>
    <div class="descoberta-acoes"><button type="button" class="missao-sec alvo-toque" data-discovery-action="close">Voltar à praça</button></div>
  </div>`
}

export interface DiscoverySpeechRecognition {
  lang: string
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror?: (() => void) | null
  start(): void
  abort?(): void
}

type SpeechCtor = new () => DiscoverySpeechRecognition

function defaultSpeechRecognitionFactory(): DiscoverySpeechRecognition | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }
  const Rec = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return Rec ? new Rec() : null
}

function hasDefaultSpeechRecognition(): boolean {
  if (typeof window === 'undefined') return false
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }
  return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition)
}

export interface DiscoveryControllerDeps {
  container: HTMLElement
  discoveries: readonly DiscoveryDef[]
  getGame(): Game | null
  cityNames: Readonly<Record<string, string>>
  isMuted(): boolean
  availableAudioIds(): ReadonlySet<string>
  getAllEvidences?(): readonly Evidence[]
  createSpeechRecognition?(): DiscoverySpeechRecognition | null
  onPersist(): void
  onWalkTo(point: { x: number; z: number }): void
  onWalkToStation(): void
  onOpenVocab(req: OpenVocabRequest & { discovery?: DiscoveryDef }): void
  onOpen?(): void
}

export interface DiscoveryController {
  openList(): void
  openDiscovery(discovery: DiscoveryDef, point?: DiscoveryPoint | DiscoveryTarget, forceMode?: DiscoveryViewMode): void
  openArrival(discovery: DiscoveryDef, target: DiscoveryTarget): void
  close(): void
  isOpen(): boolean
}

/** Mesmos callbacks do painel único usados por main e pelos testes sem navegador. */
export function discoveryVocabCallbacks(
  g: Game, discovery: DiscoveryDef, persist: () => void,
): Pick<VocabControllerDeps, 'onLookup' | 'onSave' | 'onRevealTranslation'> {
  return {
    onLookup(req) {
      const entry = consultDiscoveryWord(g, discovery, req.word, req.context, req.gloss !== 'ajuda', Boolean(req.retrospectivo))
      persist()
      return entry
    },
    onSave(req) {
      const result = saveDiscoveryWord(g, discovery, req.word, req.context)
      persist()
      return result
    },
    onRevealTranslation(req) {
      if (!req.retrospectivo) revealDiscoveryGloss(g, discovery)
      persist()
    },
  }
}

export function createDiscoveryController(deps: DiscoveryControllerDeps): DiscoveryController {
  let active: {
    discovery: DiscoveryDef
    mode: DiscoveryViewMode
    revealedGloss: Set<string>
    showHint: boolean
    arrivalTarget?: DiscoveryTarget
    arrivalWrongFeedback?: DiscoveryLocalizedText
    productionError?: string
    notice?: string
  } | null = null
  let listOpen = false
  let recognition: DiscoverySpeechRecognition | null = null

  function stopRecognition() {
    const rec = recognition
    recognition = null
    if (!rec) return
    rec.onend?.()
    rec.onresult = null
    rec.onend = null
    rec.onerror = null
    try { rec.abort?.() } catch { /* reconhecimento já encerrado */ }
  }

  function audioCtx(): DiscoveryAudioContext {
    return {
      muted: deps.isMuted(),
      availableAudioIds: deps.availableAudioIds(),
      audioOnly: false,
    }
  }

  function isSpeechSupported(): boolean {
    if (deps.createSpeechRecognition) return true
    return hasDefaultSpeechRecognition()
  }

  function close() {
    stopRecognition()
    active = null
    listOpen = false
    deps.container.hidden = true
    deps.container.innerHTML = ''
  }

  function wireListButtons(root: HTMLElement, g: Game) {
    root.querySelectorAll<HTMLButtonElement>('[data-discovery-list-action="station"]').forEach(b => {
      b.onclick = () => { close(); deps.onWalkToStation() }
    })
    root.querySelectorAll<HTMLButtonElement>('[data-discovery-list-action="walk"]').forEach(b => {
      b.onclick = () => {
        const def = deps.discoveries.find(d => d.id === b.dataset.discovery)
        if (!def) return
        const pt = activeDiscoveryPointInCity(def, g.state.discoveries[def.id], g.city.id)
        close()
        if (!pt) return
        const pos = pt.target ? discoveryTargetPosition(pt.target, g.map) : discoveryPointPosition(pt.point, g.city, g.map)
        deps.onWalkTo(pos)
      }
    })
    root.querySelectorAll<HTMLButtonElement>('[data-discovery-list-action="open"]').forEach(b => {
      const def = deps.discoveries.find(d => d.id === b.dataset.discovery)
      if (!def) return
      b.onclick = () => {
        const pt = activeDiscoveryPointInCity(def, g.state.discoveries[def.id], g.city.id)
        if (pt?.mode === 'arrival' && pt.target) {
          if (dist(g.state.player, discoveryTargetPosition(pt.target, g.map)) <= TALK_RADIUS) openArrival(def, pt.target)
          else openDiscovery(def, def.sourcePoint, 'discovered-wait-arrival')
        } else {
          openDiscovery(def, pt?.point, pt?.mode)
        }
      }
    })
  }

  function paintList() {
    stopRecognition()
    deps.onOpen?.()
    const g = deps.getGame()
    if (!g) return close()
    listOpen = true
    active = null
    deps.container.innerHTML = renderDiscoveriesListHtml({
      discoveries: deps.discoveries,
      progressMap: g.state.discoveries,
      currentCityId: g.city.id,
      cityNames: deps.cityNames,
      standalone: true,
    })
    deps.container.hidden = false
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="close"]').forEach(b => { b.onclick = close })
    wireListButtons(deps.container, g)
  }

  function handleProductionSubmit(g: Game, discovery: DiscoveryDef, text: string, input: 'escrita' | 'fala') {
    if (!active) return
    const trimmed = text.trim()
    if (!trimmed) return
    const res = submitDiscoveryProduction(g, discovery, trimmed, input)
    deps.onPersist()
    if (res.ok) {
      active.productionError = undefined
      active.notice = res.recovered ? 'Destino formulado após recuperação!' : 'Destino formulado com suas palavras!'
      active.mode = 'discovered-wait-arrival'
    } else {
      active.notice = undefined
      active.productionError = res.rejectedAsCopy
        ? 'Evite copiar exatamente o texto exibido na tela; formule o destino com suas próprias palavras.'
        : (res.feedback?.text ?? 'Resposta ainda não corresponde ao destino esperado.')
    }
    paintDiscovery()
  }

  function paintDiscovery() {
    stopRecognition()
    const g = deps.getGame()
    if (!g || !active) return close()
    const { discovery, mode } = active
    if (mode === 'source') {
      if (recordDiscoveryTextPresented(g, discovery)) deps.onPersist()
    }
    const progress = g.state.discoveries[discovery.id]
    const speakerOverrides: Record<string, string> = {}
    for (const [k, v] of Object.entries(g.city.speakers)) if (v) speakerOverrides[k] = v

    deps.container.innerHTML = renderDiscoveryPanelHtml({
      discovery,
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
      showHint: active.showHint,
      speechSupported: isSpeechSupported(),
      arrivalTarget: active.arrivalTarget,
      arrivalWrongFeedback: active.arrivalWrongFeedback,
      productionError: active.productionError,
      feedbackNotice: active.notice,
      gameForEvidence: g,
      allEvidences: deps.getAllEvidences?.(),
    })
    deps.container.hidden = false

    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="close"]').forEach(b => { b.onclick = close })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="goto-station"]').forEach(b => {
      b.onclick = () => { close(); deps.onWalkToStation() }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="goto-source"]').forEach(b => {
      b.onclick = () => {
        close()
        if (discovery.sourcePoint.cityId === g.city.id) {
          deps.onWalkTo(discoveryPointPosition(discovery.sourcePoint, g.city, g.map))
        } else {
          deps.onWalkToStation()
        }
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="goto-destination"]').forEach(b => {
      b.onclick = () => {
        const dest = activeDiscoveryDestination(discovery, g.state.discoveries[discovery.id])
        close()
        if (!dest) return
        if (dest.cityId === g.city.id) deps.onWalkTo(discoveryTargetPosition(dest.target, g.map))
        else deps.onWalkToStation()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="inspect-source"]').forEach(b => {
      b.onclick = () => {
        if (!active) return
        inspectDiscoverySource(g, discovery)
        active.notice = undefined
        deps.onPersist()
        paintDiscovery()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="inspect-target"]').forEach(b => {
      b.onclick = () => {
        if (!active || !b.dataset.target) return
        inspectDiscoveryTarget(g, discovery, b.dataset.target)
        active.notice = undefined
        deps.onPersist()
        paintDiscovery()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="reveal-gloss"]').forEach(b => {
      b.onclick = () => {
        if (!active) return
        const glossId = b.dataset.glossId ?? ''
        if (glossId) active.revealedGloss.add(glossId)
        revealDiscoveryGloss(g, discovery)
        deps.onPersist()
        paintDiscovery()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="request-hint"]').forEach(b => {
      b.onclick = () => {
        if (!active) return
        active.showHint = true
        requestDiscoveryHint(g, discovery)
        deps.onPersist()
        paintDiscovery()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="choose-target"]').forEach(b => {
      b.onclick = () => {
        if (!active || !b.dataset.target) return
        const res = submitDiscoveryChoice(g, discovery, b.dataset.target, { audio: audioCtx() })
        deps.onPersist()
        if (res.ok) {
          active.productionError = undefined
          active.notice = res.recovered ? 'Destino corrigido e descoberto!' : 'Destino descoberto!'
          active.mode = 'discovered-wait-arrival'
        } else {
          active.notice = undefined
        }
        paintDiscovery()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="confirm-arrival"]').forEach(b => {
      b.onclick = () => {
        if (!active) return
        const targetId = b.dataset.target ?? active.arrivalTarget?.id
        const res = confirmDiscoveryArrival(g, discovery, targetId)
        deps.onPersist()
        if (res.ok) {
          active.arrivalTarget = res.target
          active.arrivalWrongFeedback = undefined
          active.mode = 'done'
          active.notice = res.rewardGranted ? 'Chegada confirmada e recompensas registradas!' : 'Descoberta concluída!'
        } else if (res.wrongLandmark) {
          active.arrivalTarget = res.target
          active.arrivalWrongFeedback = res.feedback
          active.notice = undefined
        } else if (res.tooFar) {
          active.mode = 'discovered-wait-arrival'
          active.notice = 'Aproxime-se do marco na praça para confirmar a chegada.'
        }
        paintDiscovery()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="next-variant"]').forEach(b => {
      b.onclick = () => {
        if (!active) return
        resetDiscoveryForNextVariant(g, discovery)
        deps.onPersist()
        // Outra variante começa na fonte, não no marco que acabamos de visitar.
        openDiscovery(discovery, discovery.sourcePoint)
      }
    })

    // Produção própria: escrita (form submit) e fala (microfone), nunca intercambiáveis.
    const form = deps.container.querySelector<HTMLFormElement>('[data-discovery-form="production"]')
    if (form) {
      const input = form.querySelector<HTMLInputElement>('input[name="t"]')
      form.onsubmit = e => {
        e.preventDefault()
        if (!active || !input) return
        const text = input.value.trim()
        input.value = ''
        if (!text) return
        deps.onOpen?.()
        handleProductionSubmit(g, discovery, text, 'escrita')
      }
    }

    deps.container.querySelectorAll<HTMLButtonElement>('[data-discovery-action="mic"]').forEach(mic => {
      mic.onclick = () => {
        if (!active || recognition) return
        const session = active
        const variantId = g.state.discoveries[discovery.id]?.variantId
        const level = g.state.level
        const current = () => active === session && active.mode === 'source' && deps.getGame() === g &&
          g.state.level === level && g.state.discoveries[discovery.id]?.variantId === variantId &&
          g.state.discoveries[discovery.id]?.stage === 'fonte-aberta'
        const failed = () => {
          if (!current()) return
          session.notice = 'Microfone indisponível. Tente novamente ou envie sua resposta escrita.'
          paintDiscovery()
        }
        let rec: DiscoverySpeechRecognition | null
        try {
          rec = deps.createSpeechRecognition ? deps.createSpeechRecognition() : defaultSpeechRecognitionFactory()
        } catch { failed(); return }
        if (!rec) { failed(); return }
        recognition = rec
        deps.onOpen?.()
        rec.lang = speechLangFor(discovery.lang)
        rec.interimResults = false
        mic.classList?.add('on')
        rec.onresult = e => {
          if (recognition !== rec || !current()) return
          const transcript = e.results?.[0]?.[0]?.transcript ?? ''
          if (transcript.trim()) {
            deps.onOpen?.()
            handleProductionSubmit(g, discovery, transcript, 'fala')
          }
        }
        rec.onend = () => {
          if (recognition === rec) recognition = null
          mic.classList?.remove('on')
        }
        rec.onerror = () => { if (recognition === rec) failed() }
        try { rec.start() } catch { failed() }
      }
    })

    // Palavras tocáveis integradas ao painel único de vocabulário (#vocab-painel)
    deps.container.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => {
      b.onclick = () => {
        // Não aceitar resultado tardio de fala por cima do painel de ajuda.
        stopRecognition()
        const lineHost = b.closest?.<HTMLElement>('[data-vocab-lang]')
        const lang = lineHost?.dataset.vocabLang || discovery.lang
        const lex = discoveryLexiconForLang(discovery, lang, g.city.lexicon, g.city.lang)
        const word = lex.find(w => w.de === b.dataset.vocab)
        if (!word) return
        const gloss = g.city.tuning[g.state.level].gloss
        const retrospectivo = g.state.discoveries[discovery.id]?.stage !== 'fonte-aberta'
        deps.onOpenVocab({
          word,
          lang,
          gloss,
          context: b.dataset.ctx || b.textContent || word.de,
          contextPt: b.dataset.ctxPt,
          hasAudio: false,
          fonte: 'desafio',
          challengeId: discoveryChallengeId(discovery),
          retrospectivo,
          discovery,
        })
      }
    })
  }

  function openDiscovery(
    discovery: DiscoveryDef,
    point?: DiscoveryPoint | DiscoveryTarget,
    forceMode?: DiscoveryViewMode,
  ) {
    deps.onOpen?.()
    const g = deps.getGame()
    if (!g) return
    listOpen = false
    const prog = g.state.discoveries[discovery.id]
    const targetPoint = point ?? activeDiscoveryPointInCity(discovery, prog, g.city.id)?.point ?? discovery.sourcePoint
    const resolvedMode = forceMode ?? resolveDiscoveryViewMode(discovery, prog, targetPoint)
    const nearSource = discovery.sourcePoint.cityId === g.city.id &&
      dist(g.state.player, discoveryPointPosition(discovery.sourcePoint, g.city, g.map)) <= TALK_RADIUS
    const mode: DiscoveryViewMode = resolvedMode === 'source' && !nearSource ? 'need-source' : resolvedMode
    let notice: string | undefined

    if (mode === 'source') {
      const res = openDiscoveryInGame(g, discovery)
      deps.onPersist()
      if (res.newlyStarted) notice = 'Nova fonte aberta!'
    }

    const arrivalTarget = mode === 'arrival' && targetPoint && 'arrivalScene' in targetPoint
      ? targetPoint
      : mode === 'arrival'
        ? activeDiscoveryDestination(discovery, g.state.discoveries[discovery.id])?.target
        : undefined

    if (mode === 'arrival' && arrivalTarget) {
      openArrival(discovery, arrivalTarget)
      return
    }

    active = {
      discovery,
      mode,
      revealedGloss: new Set<string>(),
      showHint: Boolean(g.state.discoveries[discovery.id]?.hintUsed),
      arrivalTarget,
      arrivalWrongFeedback: undefined,
      productionError: undefined,
      notice,
    }
    paintDiscovery()
  }

  function openArrival(discovery: DiscoveryDef, target: DiscoveryTarget) {
    deps.onOpen?.()
    const g = deps.getGame()
    if (!g) return
    listOpen = false
    const prog = g.state.discoveries[discovery.id]
    if (!prog || prog.stage === 'nao-iniciada' || prog.stage === 'fonte-aberta') {
      openDiscovery(discovery, target, 'need-source')
      return
    }
    if (prog.stage === 'concluida') {
      active = {
        discovery,
        mode: 'done',
        revealedGloss: new Set<string>(),
        showHint: Boolean(prog.hintUsed),
        arrivalTarget: target,
        arrivalWrongFeedback: undefined,
        productionError: undefined,
      }
      paintDiscovery()
      return
    }

    if (!discovery.targets.some(t => t.id === target.id) ||
        targetCityIdOf(discovery, target) !== g.city.id || dist(g.state.player, discoveryTargetPosition(target, g.map)) > TALK_RADIUS) {
      openDiscovery(discovery, discovery.sourcePoint, 'discovered-wait-arrival')
      return
    }

    const dest = activeDiscoveryDestination(discovery, prog)
    if (dest && target.id !== dest.target.id) {
      const res = confirmDiscoveryArrival(g, discovery, target.id)
      deps.onPersist()
      active = {
        discovery,
        mode: 'arrival',
        revealedGloss: new Set<string>(),
        showHint: Boolean(prog.hintUsed),
        arrivalTarget: target,
        arrivalWrongFeedback: res.feedback,
        productionError: undefined,
      }
      paintDiscovery()
      return
    }

    active = {
      discovery,
      mode: 'arrival',
      revealedGloss: new Set<string>(),
      showHint: Boolean(prog.hintUsed),
      arrivalTarget: target,
      arrivalWrongFeedback: undefined,
      productionError: undefined,
    }
    paintDiscovery()
  }

  return {
    openList: paintList,
    openDiscovery,
    openArrival,
    close,
    isOpen: () => (active !== null || listOpen) && !deps.container.hidden,
  }
}

export { consultDiscoveryWord, saveDiscoveryWord }
