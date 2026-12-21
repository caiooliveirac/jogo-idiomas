// Interface HTML por cima do canvas (T-03 + issues #3, #4, #7, #25 e #28). Português na UI, idioma alvo no conteúdo.
import { ic } from './icones.ts'
import { aplicarRotuloDir, rtlAttr } from './direcao-texto.ts'
import type { Game } from '../core/game.ts'
import {
  CANONICAL_KNOWLEDGE, aceitarConvite, encerrarConversa, activeChallenge, askHelp, askNpcOutOfQuest, barraAtividade,
  bubbleLines, catchable, choose, glossAgora, grab, has, hint, interacaoAtividade, lockedChoices, navigateToReference,
  npcHasKnowledge, npcPos, npcStatusAtividade, sayFree, subtituloFim, triggerProfessionAction,
  useGloss, visibleChoices, visibleMotifs,
} from '../core/game.ts'
import { npcProfileFor } from '../core/conhecimento.ts'
import { cityOrderProps, nearbyOrderPoint, type NearbyOrderMatch, type OrderDef } from '../core/encomendas.ts'
import {
  activeDiscoveryDestination,
  discoveryPointPosition,
  discoveryTargetPosition,
  nearbyDiscoveryArrival,
  nearbyDiscoveryPoint,
  type DiscoveryDef,
  type NearbyDiscoveryArrivalMatch,
  type NearbyDiscoveryPointMatch,
} from '../core/descobertas.ts'
import {
  activeInterior, interiorLabels, nearbyInteriorAction, nearbyPortal,
  type NearbyInteriorAction, type NearbyPortalMatch,
} from '../core/interiores.ts'
import { contaProxima, type ContaPalavraDef, type ContaProximaMatch } from '../core/conta-palavra.ts'
import { renderInteriorBannerHtml } from './interior.ts'
import type { CityContent, LevelTuning, Level, Line } from '../core/types.ts'
import { LEVELS } from '../core/types.ts'
import { type Lex } from '../core/lexicon.ts'
import { fmtMoney } from '../core/rpg.ts'
import { effectiveChoiceCost, npcIsInteractive } from '../core/storylets.ts'
import { availableProfessionActions, type ProfessionActionKind } from '../core/profissoes.ts'
import { suggestedQuestions } from '../core/conhecimento.ts'
import { hasAudio, muted as audioMuted, onAudioMute, speak, stop as stopAudio } from '../audio.ts'
import { currentMotifState, getMotif, onMotifChange, playMotif, stopMotif, type MotifId, type MotifPlaybackState } from '../audio-motivos.ts'
import type { View } from '../render/scene.ts'
import { cityChallenges, isChallengeDone, langDisplayName, speechLang, questEvidence, savedWords, type ChallengeDef, type ChoiceReason } from './pedagogia-bridge.ts'
import { dueWords } from '../core/vocab.ts'
import { esc, renderVocabText, type OpenVocabRequest } from './vocab.ts'
import { renderSessionEvidenceSummary } from './missao.ts'
import { npcLimitsOf, npcProfessionOf, renderNpcAskHtml } from './guia.ts'
import { highlightOf, type GuideHighlight, type GuideHighlightOpts } from './guia-destaque.ts'
import { fabricaDoNavegador, ligarVozEm, type EntradaVoz, type IdiomaVoz } from './voz-entrada.ts'
import { montarTeste, pontuar, type ItemNivelamento, type ResultadoNivelamento } from '../core/nivelamento.ts'
import { NIVELAMENTO } from '../content/nivelamento.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T
/** Distância (m) em que aparece o rótulo da coisa ou pessoa mais próxima; além disso, nenhum nome flutua. */
export const ROTULO_PERTO_M = 2.5
/** Elemento mínimo de um rótulo do mundo (o `<div>` real ou um duplo de teste). */
export interface RotuloEl {
  className: string
  textContent: string | null
  dataset: { lang?: string; rtl?: string }
  setAttribute(n: string, v: string): void
  removeAttribute(n: string): void
}

/**
 * Monta/atualiza um rótulo/placa do mundo (`#rotulos .rotulo`): classe, texto e, quando o texto é árabe,
 * `dir="rtl"` + `lang`; placas LTR (Freiburg, Strasbourg, Kyoto) ficam sem `dir`. Só reescreve quando muda.
 */
export function atualizarRotulo(el: RotuloEl, text: string, className: string, cityLang: string): void {
  if (el.className !== className) el.className = className
  if (el.textContent === text && el.dataset.lang === cityLang) return
  el.textContent = text
  el.dataset.lang = cityLang
  aplicarRotuloDir(el, text, cityLang)
}

/** O único rótulo do mundo: o mais próximo a até ROTULO_PERTO_M, nenhum em conversa. */
export function rotuloVisivel<T extends [string, string, { x: number; z: number }, ...unknown[]]>(candidatos: T[], jogador: { x: number; z: number }, emConversa: boolean): T[] {
  if (emConversa) return []
  const d = (c: T) => Math.hypot(c[2].x - jogador.x, c[2].z - jogador.z)
  const perto = candidatos.filter(c => d(c) <= ROTULO_PERTO_M).sort((a, b) => d(a) - d(b))[0]
  return perto ? [perto] : []
}

const LEVEL_HINT: Record<Level, string> = {
  A1: 'Gestos, duas palavras e tradução sempre visível.',
  A2: 'Tradução só ao tocar. Reconheça as coisas pela descrição.',
  B1: 'Sem seta e sem tradução fácil: o que dizem fora da tela guia você.',
}

const PROF_KIND_LABEL: Record<ProfessionActionKind, string> = {
  avaliar: 'Avaliar',
  negociar: 'Negociar',
  investigar: 'Investigar',
  fabricar: 'Fabricar',
}

export interface StartScreenOpts {
  cityName: string
  lang: string
  visits: number
  /** Subtítulo de primeira visita vindo do pacote da cidade (pacote.idioma.subtituloInicio). */
  subtituloInicio?: string
  /** A cidade lembra das escolhas do jogador (memória genérica, não um booleano por personagem). */
  hasMemory?: boolean
  savedLevel?: Level
  completedTitles?: readonly string[]
  nextTitle?: string
  allDone?: boolean
  hasProgress?: boolean
  nextDestinationName?: string
}

/** Função pura: renderiza a tela inicial com nome/idioma da cidade, progresso salvo, Continuar e Nova visita. */
export function renderStartScreenHtml(opts: StartScreenOpts): string {
  const [mainTitle, subTitle] = opts.cityName.split('·').map(s => s.trim())
  const langName = langDisplayName(opts.lang)
  const completed = opts.completedTitles ?? []
  const continueLevel: Level = opts.savedLevel ?? 'A1'
  const showContinue = Boolean(opts.hasProgress || opts.savedLevel)

  let progressHtml = ''
  if (opts.hasProgress) {
    const doneLine = completed.length
      ? `<p><b>Concluído:</b> ${completed.map(t => `✓ ${esc(t)}`).join(' · ')}</p>`
      : ''
    const nextLine = opts.allDone
      ? `<p><b>Todas as missões concluídas!</b>${opts.nextDestinationName ? ` Próximo destino: ${esc(opts.nextDestinationName)}.` : ' Explore livremente ou comece uma nova visita.'}</p>`
      : opts.nextTitle
        ? `<p><b>Próximo passo:</b> ${esc(opts.nextTitle)}</p>`
        : ''
    progressHtml = `<div class="inicio-progresso" aria-label="Progresso salvo">${doneLine}${nextLine}</div>`
  }

  const hasMemory = opts.hasMemory ?? false
  const visitLine = opts.visits
    ? `Visita nº ${opts.visits + 1}.${hasMemory ? ' A praça lembra das suas escolhas.' : ''}`
    : opts.subtituloInicio ?? `Uma praça viva com vários moradores disponíveis em ${langName}.`

  const continueLabel = opts.hasProgress
    ? opts.allDone
      ? `Continuar em ${continueLevel} · Escolher próximo passo`
      : opts.nextTitle
        ? `Continuar em ${continueLevel} · ${opts.nextTitle}`
        : `Continuar em ${continueLevel}`
    : `Continuar em ${continueLevel}`

  const levelPrompt = opts.hasProgress
    ? `Ou escolha outro nível de ${esc(langName)} (mantém seu progresso):`
    : `Escolha o nível do seu ${esc(langName)}:`

  return `<div class="card">
    <h1>${esc(mainTitle)}${subTitle ? ` <span>· ${esc(subTitle)}</span>` : ''}</h1>
    <p class="sub">${esc(visitLine)}</p>
    ${progressHtml}
    ${showContinue ? `<button type="button" class="inicio-continuar alvo-toque" data-start-action="continue" data-l="${continueLevel}">${esc(continueLabel)}</button>` : ''}
    <p class="sub">${levelPrompt}</p>
    <div class="levels">${LEVELS.map(l => `<button type="button" class="${opts.savedLevel === l ? 'on' : ''}" data-l="${l}"><b>${l}</b><small>${LEVEL_HINT[l]}${opts.savedLevel === l ? ' (nível salvo)' : ''}</small></button>`).join('')}</div>
    ${NIVELAMENTO[opts.lang] ? `<button type="button" class="inicio-nivelar alvo-toque" data-start-action="nivelar">Não sei meu nível · teste rápido de palavras (2 min)</button>` : ''}
    ${opts.hasProgress ? `<button type="button" class="inicio-novavisita alvo-toque" data-start-action="new-visit" data-l="${continueLevel}">Nova visita (rejogar ${esc(mainTitle)} mantendo perfil e vocabulário)</button>` : ''}
    <p class="hint">Toque no chão para andar. Arraste para olhar ao redor. No teclado, ande com WASD ou as setas e use espaço para pegar ou empurrar.</p>
  </div>`
}

/** Função pura: o teste de nivelamento (P-42). Cada palavra é um botão que liga e desliga. */
export function renderNivelamentoHtml(itens: readonly ItemNivelamento[], marcadas: ReadonlySet<string>, lang: string): string {
  const langName = langDisplayName(lang)
  return `<div class="card nivelamento" role="dialog" aria-label="Teste rápido de palavras">
    <h2>Que palavras de ${esc(langName)} você conhece?</h2>
    <p class="sub">Toque nas que você sabe o que significam. Algumas foram inventadas: deixe essas de fora.</p>
    <div class="niv-grade">${itens.map(i => `<button type="button" class="niv-palavra alvo-toque${marcadas.has(i.palavra) ? ' on' : ''}" data-niv="${esc(i.palavra)}" aria-pressed="${marcadas.has(i.palavra)}" lang="${esc(lang)}">${esc(i.palavra)}</button>`).join('')}</div>
    <div class="niv-acoes">
      <button type="button" class="inicio-continuar alvo-toque" data-niv-action="pronto">Pronto (${marcadas.size} marcada${marcadas.size === 1 ? '' : 's'})</button>
      <button type="button" class="inicio-novavisita alvo-toque" data-niv-action="voltar">Voltar e escolher sozinho</button>
    </div>
    <p class="hint">Formato X-Lex (Meara e Milton). Frequência: wordfreq, CC BY-SA 4.0.</p>
  </div>`
}

/** Função pura: o resultado, sempre como sugestão do jogo; o jogador ainda escolhe o nível. */
export function renderResultadoNivelamentoHtml(r: ResultadoNivelamento, lang: string): string {
  const langName = langDisplayName(lang)
  return `<div class="card nivelamento" role="dialog" aria-label="Sugestão de nível">
    <h2>Sugestão: começar em ${r.nivel}</h2>
    <p>Estimativa do jogo: você reconhece cerca de <b>${r.estimativa.toLocaleString('pt-BR')}</b> das 5.000 palavras mais comuns do ${esc(langName)}.</p>
    ${r.duvidoso ? `<p class="aviso-niv">Você marcou ${r.falsasMarcadas} palavras inventadas, então a estimativa vale pouco. Se quiser, refaça marcando só as que sabe o que significam.</p>` : ''}
    <p class="sub">É uma estimativa do jogo, não um certificado. Dá para trocar de nível depois, sem perder nada.</p>
    <div class="levels">${LEVELS.map(l => `<button type="button" class="${l === r.nivel ? 'on' : ''}" data-l="${l}"><b>${l}</b><small>${LEVEL_HINT[l]}${l === r.nivel ? ' (sugerido)' : ''}</small></button>`).join('')}</div>
    <button type="button" class="inicio-novavisita alvo-toque" data-niv-action="refazer">Refazer o teste</button>
  </div>`
}

export function startScreen(
  opts: StartScreenOpts & { onStart: (l: Level) => void; onNewVisit?: (l: Level) => void },
) {
  const el = $('#inicio')
  const ligarNiveis = () => el.querySelectorAll<HTMLButtonElement>('button[data-l]').forEach(b => {
    b.onclick = () => {
      const level = (b.dataset.l as Level) || opts.savedLevel || 'A1'
      el.hidden = true
      if (b.dataset.startAction === 'new-visit' && opts.onNewVisit) opts.onNewVisit(level)
      else opts.onStart(level)
    }
  })
  const inicio = () => {
    el.innerHTML = renderStartScreenHtml(opts)
    ligarNiveis()
    el.querySelector<HTMLButtonElement>('[data-start-action="nivelar"]')?.addEventListener('click', () => nivelar())
  }
  const nivelar = () => {
    const banco = NIVELAMENTO[opts.lang]
    if (!banco) return
    const itens = montarTeste(banco, Date.now())
    const marcadas = new Set<string>()
    const pintar = () => {
      el.innerHTML = renderNivelamentoHtml(itens, marcadas, opts.lang)
      el.querySelectorAll<HTMLButtonElement>('[data-niv]').forEach(b => b.onclick = () => {
        const w = b.dataset.niv!
        if (marcadas.has(w)) marcadas.delete(w)
        else marcadas.add(w)
        b.classList.toggle('on', marcadas.has(w))
        b.setAttribute('aria-pressed', String(marcadas.has(w)))
        const pronto = el.querySelector<HTMLButtonElement>('[data-niv-action="pronto"]')
        if (pronto) pronto.textContent = `Pronto (${marcadas.size} marcada${marcadas.size === 1 ? '' : 's'})`
      })
      el.querySelector<HTMLButtonElement>('[data-niv-action="voltar"]')!.onclick = inicio
      el.querySelector<HTMLButtonElement>('[data-niv-action="pronto"]')!.onclick = () => {
        el.innerHTML = renderResultadoNivelamentoHtml(pontuar(itens, marcadas, opts.lang), opts.lang)
        ligarNiveis()
        el.querySelector<HTMLButtonElement>('[data-niv-action="refazer"]')!.onclick = nivelar
      }
    }
    pintar()
  }
  inicio()
  el.hidden = false
}

/** Função pura: devolve desafios já concluídos na cidade (para pré-popular `seenChallenges` na restauração). */
export function completedChallengeIds(cityId: string, flags: readonly string[]): string[] {
  return cityChallenges(cityId).filter(ch => isChallengeDone(ch, flags)).map(ch => ch.id)
}

/** Função pura: devolve apenas desafios concluídos ainda não vistos nesta sessão. */
export function newlyCompletedChallenges(cityId: string, flags: readonly string[], seen: ReadonlySet<string>): ChallengeDef[] {
  return cityChallenges(cityId).filter(ch => !seen.has(ch.id) && isChallengeDone(ch, flags))
}

function activeDialogNpcId(g: Game): string | null {
  const s = g.state
  if (s.talking) {
    const spot = g.city.spots?.find(sp => sp.id === s.talking)
    if (spot) return spot.speaker ?? null
    return s.talking
  }
  if (!s.node) return null
  // Resolução genérica pelo nó: morador do pacote (node/capítulos) ou desafio ancorado no nó.
  const n = g.city.npcs.find(x => x.node === s.node || x.capitulos?.some(c => c.node === s.node))
  if (n) return n.id
  const ch = (g.city.challenges ?? []).find(c => c.contexto.no === s.node || c.contexto.nos?.includes(s.node!))
  return ch?.contexto.npc ?? null
}

function motifMeterLabel(meter: string): string {
  if (meter === '3/4') return '3/4 suave'
  if (meter === '2/4') return '2/4 animado'
  return meter
}

function motifStatusMessage(ms: MotifPlaybackState, isMuted: boolean): string {
  const active = ms.playing && ms.motifId ? getMotif(ms.motifId) : undefined
  if (active) {
    return `${active.titleFr} (${motifMeterLabel(active.meter)}) · Compasso ${ms.bar}/${active.bars} · Tempo ${ms.beat}${isMuted ? ' · Pista visual no mudo' : ' · Tocando'}`
  }
  return isMuted
    ? 'Modo mudo: toque em um motivo para acompanhar o compasso e o contorno rítmico.'
    : 'Toque em um motivo para ouvir o acordeão e acompanhar o compasso.'
}

function motifActionLabel(active: boolean, isMuted: boolean): string {
  if (active) return isMuted ? '◎ Visualizando no mudo' : '♪ Tocando…'
  return isMuted ? 'Visualizar no mudo' : '▶ Ouvir'
}

function renderMotifsHtml(g: Game, motifState: MotifPlaybackState): string {
  const cues = visibleMotifs(g)
  if (!cues.length) return ''
  const resolved = cues
    .map(cue => ({ cue, motif: getMotif(cue.id) }))
    .filter((entry): entry is { cue: typeof cues[number]; motif: NonNullable<ReturnType<typeof getMotif>> } => Boolean(entry.motif))
  if (!resolved.length) return ''

  const isMuted = motifState.playing ? (motifState.muted || audioMuted) : audioMuted
  const buttons = resolved.map(({ cue, motif }) => {
    const label = cue.label?.trim() || motif.labelPt
    const showSub = !label.includes(motif.titleFr)
    const active = motifState.playing && motifState.motifId === motif.id
    const meterText = motifMeterLabel(motif.meter)
    return `<button type="button" class="motivo-btn alvo-toque${active ? ' tocando' : ''}" data-motif="${esc(motif.id)}" aria-pressed="${active}" aria-label="${esc(`${label} — ${motif.titleFr} (${meterText})`)}">
      <span class="motivo-btn-topo">
        <strong>${esc(label)}</strong>
        <span class="motivo-compasso">${esc(meterText)}</span>
      </span>
      ${showSub ? `<small class="motivo-sub">${esc(motif.titleFr)}</small>` : ''}
      <span class="motivo-acao">${esc(motifActionLabel(active, isMuted))}</span>
    </button>`
  }).join('')

  const seenTracks = new Set<string>()
  const tracks = resolved
    .filter(({ motif }) => {
      if (seenTracks.has(motif.id)) return false
      seenTracks.add(motif.id)
      return true
    })
    .map(({ motif }) => {
      const trackActive = motifState.playing && motifState.motifId === motif.id
      const meterText = motifMeterLabel(motif.meter)
      const bars = motif.steps.map((st, idx) => {
        const barActive = trackActive && motifState.stepIndex === idx
        const barStart = idx === 0 || motif.steps[idx - 1].bar !== st.bar
        const pct = Math.max(18, Math.min(100, Math.round(st.height * 100)))
        return `<span class="motivo-barra${barActive ? ' ativa' : ''}${barStart ? ' compasso-inicio' : ''}" data-step="${idx}" data-bar="${st.bar}" data-beat="${st.beat}" style="--h:${pct}%" title="${esc(`Compasso ${st.bar}, tempo ${st.beat} (${st.symbol})`)}"><i aria-hidden="true"></i><small aria-hidden="true">${st.bar}.${st.beat}</small></span>`
      }).join('')
      return `<div class="motivo-pista${trackActive ? ' ativa' : ''}" data-motif-track="${esc(motif.id)}">
        <div class="motivo-pista-topo">
          <span class="motivo-pista-nome"><b>${esc(motif.labelPt)}</b> · <span class="motivo-pista-meter">${esc(meterText)}</span></span>
          <small class="motivo-pista-desc">${esc(motif.moodPt)} · ${esc(motif.patternText)}</small>
        </div>
        <div class="motivo-barras" aria-label="${esc(`Contorno rítmico ${motif.labelPt} (${motif.meter}): ${motif.patternText}`)}">${bars}</div>
      </div>`
    })
    .join('')

  return `<section class="motivos" aria-label="Motivos musicais">
    <div class="motivos-topo">
      <span class="motivos-titulo">Motivos de acordeão</span>
      <span class="motivo-modo">${isMuted ? '🔇 Modo mudo · pista visual ativa' : '🔊 Som ativo'}</span>
    </div>
    <div class="motivos-controles">${buttons}</div>
    <div class="motivo-visual" role="status" aria-live="polite">
      <p class="motivo-status">${esc(motifStatusMessage(motifState, isMuted))}</p>
      ${tracks}
    </div>
  </section>`
}

/** Balão do mundo, com glosa separada da fala (suporta uma ou várias falas em sequência). */
export function renderBubbleHtml(lineOrLines: Line | readonly Line[], city: CityContent, gloss: LevelTuning['gloss']): string {
  const lines: readonly Line[] = Array.isArray(lineOrLines) ? lineOrLines : [lineOrLines]
  if (!lines.length) return ''
  const dir = rtlAttr(city.lang)
  const renderText = (line: Line, lineIdx?: number) => {
    const fala = renderVocabText(line.de, city.lexicon, lineIdx !== undefined ? { lineIdx, source: 'dialogo' } : { source: 'dialogo' })
    return dir ? `<span lang="${esc(city.lang)}"${dir}>${fala}</span>` : fala
  }
  if (lines.length === 1) {
    const line = lines[0]
    return `<b>${esc(city.speakers[line.who] ?? line.who)}</b> ${renderText(line)}${gloss === 'sempre' ? `<small>${esc(line.pt)}</small>` : ''}`
  }
  return lines.map((line, i) => {
    const showSpeaker = i === 0 || line.who !== lines[i - 1].who
    const speaker = showSpeaker ? `<b>${esc(city.speakers[line.who] ?? line.who)}</b> ` : ''
    return `<div class="balao-fala">${speaker}${renderText(line, i)}${gloss === 'sempre' ? `<small>${esc(line.pt)}</small>` : ''}</div>`
  }).join('')
}

/**
 * Função pura: devolve o HTML do diálogo com palavras/expressões do lexicon tocáveis,
 * controles declarativos de motivos musicais (#53), respeito à regra de `gloss` (A1/A2/B1),
 * ações reais de profissão (#4) e seção retrátil "Perguntar fora de missão" (#7). Testável sem navegador.
 */
/** Idioma escolhido para a voz no bloco "Perguntar fora de missão" (lembra entre conversas). */
const vozNpc: { idioma: IdiomaVoz } = { idioma: 'alvo' }

export type DialogSubpanel = 'palavras' | 'profissao' | 'perguntar'

export interface RenderDialogOpts {
  /** Sub-painel explicitamente selecionado (`null` = todos fechados; `undefined` = automático). */
  subpainel?: DialogSubpanel | null
}

export function renderDialogHtml(
  g: Game,
  motifState: MotifPlaybackState = currentMotifState(),
  opts: RenderDialogOpts = {},
): string {
  const s = g.state
  const gloss = glossAgora(g)
  const ponteAtiva = Boolean(s.pontePt)
  const dir = rtlAttr(g.city.lang)
  const alvo = (text: string) => dir ? `<span lang="${esc(g.city.lang)}"${dir}>${esc(text)}</span>` : esc(text)
  const names = g.city.speakers
  const npcId = activeDialogNpcId(g)

  const lines = s.shown.map((l, i) => `<div class="fala ${esc(l.who)}${ponteAtiva ? ' ponte' : ''}">
      <b>${esc(names[l.who] ?? l.who)}</b><span class="de" lang="${esc(g.city.lang)}"${dir}>${renderVocabText(l.de, g.city.lexicon, { lineIdx: i, source: 'dialogo' })}</span>
      ${gloss === 'sempre' || ponteAtiva ? `<span class="pt">${esc(l.pt)}</span>` : `<button type="button" class="glosa alvo-toque" data-i="${i}" aria-label="${esc(`Ver tradução da fala ${i + 1}`)}">ver tradução</button><span class="pt" hidden>${esc(l.pt)}</span>`}
    </div>`).join('')
  const motifsHtml = renderMotifsHtml(g, motifState)
  const showChoicePt = gloss === 'sempre' || s.nodeMistakes >= 2 || ponteAtiva
  const cs = visibleChoices(g)
  const choices = cs.map((c, i) => {
    const effCost = effectiveChoiceCost(s, c, npcId)
    const discountNote = c.cost ? ` (${fmtMoney(effCost)}${effCost < c.cost ? ' com desconto' : ''})` : ''
    return `<button type="button" class="escolha alvo-toque${c.info ? ' info' : ''}" data-c="${i}">${alvo(c.de)}${discountNote ? ` <small>${esc(discountNote)}</small>` : ''}${showChoicePt ? `<small>${esc(c.pt)}</small>` : ''}</button>`
  }).join('')
  const wordsInChoices = g.city.lexicon.filter(w => cs.some(c => new RegExp(w.re, 'iu').test(c.de)))
  const choiceVocab = wordsInChoices.length ? `<p class="choice-vocab"><small>Palavras das respostas:</small> ${wordsInChoices.map(w =>
    renderVocabText(w.de, [w], { source: 'dialogo', context: cs.find(c => new RegExp(w.re, 'iu').test(c.de))?.de })).join(' ')}</p>` : ''
  const locked = lockedChoices(g).map(c => {
    const sk = g.rpg.skills.find(k => k.id === c.skill)
    return `<button type="button" class="escolha trancada alvo-toque" disabled>${ic('cadeado')} ${esc(sk?.pt ?? c.skill ?? '')} <small>skill de ${esc(g.rpg.jobs.find(j => j.id === sk?.job)?.pt ?? '')}</small></button>`
  }).join('')
  const bye = g.city.helpers.bye
  const sair = bye
    ? `<button type="button" class="escolha despedida alvo-toque" data-sair aria-label="${esc(`Despedir-se e sair: ${bye}`)}">${ic('tchau')} <span lang="${esc(g.city.lang)}"${dir}>${esc(bye)}</span><small>sair da conversa</small></button>`
    : ''

  // (b) Ações reais de profissão disponíveis para este NPC (#4)
  const profActions = npcId ? availableProfessionActions(s.hero, npcId, s.flags) : []
  const profRes = s.lastProfessionResult && s.lastProfessionResult.npcId === npcId ? s.lastProfessionResult : null
  const profFeedbackHtml = (() => {
    if (!profRes) return ''
    if (!profRes.ok) {
      return `<div class="prof-feedback erro" role="status"><strong>${esc(profRes.reason ?? 'Ação de profissão indisponível.')}</strong></div>`
    }
    const details: string[] = []
    if (profRes.appraisal) details.push(profRes.appraisal.verdict)
    if (typeof profRes.effectivePrice === 'number' && typeof profRes.consequences.priceDelta === 'number') {
      details.push(`Desconto aplicado: −${fmtMoney(Math.abs(profRes.consequences.priceDelta))} · preço efetivo: ${fmtMoney(profRes.effectivePrice)}`)
    }
    if (profRes.verifiedClue) details.push(`Pista no Diário: ${profRes.verifiedClue.finding}`)
    if (profRes.crafted) {
      const itemLabel = g.rpg.items.find(i => i.id === profRes.crafted!.itemId)?.name ?? profRes.crafted.itemId
      details.push(`Item fabricado com procedência: ${itemLabel}`)
    }
    return `<div class="prof-feedback ok" role="status">
      <strong>${esc(profRes.npcReaction)}</strong>
      ${details.map(d => `<small>${esc(d)}</small>`).join('')}
    </div>`
  })()
  const profBlock = profActions.length || profRes
    ? `<section class="prof-acoes" aria-label="Ações de profissão">
        <p class="prof-acoes-topo"><strong>Ações de profissão</strong> <small>efeitos reais no mundo e no Diário</small></p>
        ${profActions.length ? `<div class="prof-lista">${profActions.map(({ action, unlocked, lockedReason }) => {
          const kindLabel = PROF_KIND_LABEL[action.kind]
          if (unlocked) {
            return `<button type="button" class="prof-btn alvo-toque" data-prof-action="${esc(action.id)}">
              <span class="prof-tag">${esc(kindLabel)}</span>
              <b>${esc(action.title)}</b>
              <small>${esc(action.summary)}</small>
            </button>`
          }
          return `<div class="prof-trancada">
            <span class="prof-tag">${esc(kindLabel)}</span>
            <b>🔒 ${esc(action.title)}</b>
            <small>${esc(lockedReason ?? action.nonBlockingNote)}</small>
          </div>`
        }).join('')}</div>` : ''}
        ${profFeedbackHtml}
      </section>`
    : ''

  const askRes = npcId && s.lastNpcAsk && s.lastNpcAsk.npcId === npcId ? s.lastNpcAsk : null
  const availableSubpanels: DialogSubpanel[] = [
    ...(choiceVocab ? ['palavras' as const] : []),
    ...(profBlock ? ['profissao' as const] : []),
    ...(npcId ? ['perguntar' as const] : []),
  ]
  const activeSubpanel: DialogSubpanel | null = (() => {
    if (opts.subpainel !== undefined) {
      return opts.subpainel && availableSubpanels.includes(opts.subpainel) ? opts.subpainel : null
    }
    if (askRes && availableSubpanels.includes('perguntar')) return 'perguntar'
    if (profRes && availableSubpanels.includes('profissao')) return 'profissao'
    if (!s.node && availableSubpanels.includes('perguntar')) return 'perguntar'
    return null
  })()

  // (a) Bloco "Perguntar fora de missão" só monta seu campo/🎤 quando está ativo (evita 2 inputs / 2 🎤 simultâneos).
  const askInnerHtml = (() => {
    if (!npcId || activeSubpanel !== 'perguntar') return ''
    const npcProfile = npcProfileFor(CANONICAL_KNOWLEDGE, g.city.id, npcId)
    const npcName = npcProfile?.name ?? names[npcId] ?? npcId
    const npcTone = npcProfile?.tone ?? 'morador local'
    const suggestions = suggestedQuestions(CANONICAL_KNOWLEDGE, g.city.id, npcId, s.flags, 4)
    return renderNpcAskHtml({
      npcId,
      npcName,
      npcTone,
      npcProfession: npcProfessionOf(npcProfile),
      npcLimits: npcLimitsOf(npcProfile),
      voz: { suportado: Boolean(fabricaDoNavegador()), idioma: vozNpc.idioma },
      lang: g.city.lang,
      level: s.level,
      query: askRes?.query ?? '',
      suggestions,
      answer: askRes,
    })
  })()

  const tabLabels: Record<DialogSubpanel, string> = {
    palavras: `${ic('livro')} Palavras`,
    profissao: `${ic('ferramentas')} Profissão`,
    perguntar: `${ic('conversa')} Perguntar fora de missão`,
  }
  const drawerHtml = availableSubpanels.length
    ? `<div id="dialogo-drawer" class="dialogo-drawer"${activeSubpanel ? '' : ' hidden'}>
        <div class="dialogo-abas" role="tablist" aria-label="Ajuda e mais opções">
          ${availableSubpanels.map(id => `<button type="button" class="dialogo-aba alvo-toque" role="tab" aria-selected="${activeSubpanel === id}" data-abrir-subpainel="${id}">${tabLabels[id]}</button>`).join('')}
        </div>
        ${choiceVocab ? `<div class="dialogo-gaveta" data-subpainel="palavras"${activeSubpanel === 'palavras' ? '' : ' hidden'}>${choiceVocab}</div>` : ''}
        ${profBlock ? `<div class="dialogo-gaveta" data-subpainel="profissao"${activeSubpanel === 'profissao' ? '' : ' hidden'}>${profBlock}</div>` : ''}
        ${npcId ? `<div class="dialogo-gaveta ask-livre" data-subpainel="perguntar"${activeSubpanel === 'perguntar' ? '' : ' hidden'}>${askInnerHtml}</div>` : ''}
      </div>`
    : ''

  const apoioHtml = s.node
    ? `<div class="apoio"><button type="button" class="alvo-toque" data-h="repeat">${ic('repetir')} ${alvo(g.city.helpers.repeat)}</button><button type="button" class="alvo-toque" data-h="slow">${ic('devagar')} ${alvo(g.city.helpers.slow)}</button></div>`
    : ''

  const barraPrincipal = s.node && activeSubpanel !== 'perguntar'
    ? `<form class="livre"><input name="t" placeholder="Ou responda com suas palavras…" autocomplete="off" lang="${esc(g.city.lang)}"${dir}><button type="button" class="mic alvo-toque" title="falar" aria-label="falar resposta">${ic('mic')}</button><button type="submit" class="enviar alvo-toque" aria-label="enviar resposta">${ic('enviar')}</button></form>`
    : s.node && activeSubpanel === 'perguntar'
      ? `<button type="button" class="dialogo-voltar alvo-toque" data-fechar-subpainel aria-label="Voltar para a barra de resposta">${ic('voltar')} Voltar à resposta</button>`
      : ''

  const maisBtn = availableSubpanels.length
    ? `<button type="button" class="dialogo-mais alvo-toque" data-dialogo-mais aria-expanded="${activeSubpanel !== null}" aria-controls="dialogo-drawer" aria-label="${activeSubpanel !== null ? 'Fechar ajuda e mais opções' : 'Abrir ajuda e mais opções'}" title="Ajuda e mais opções">${ic('ideia')}</button>`
    : ''

  const barraHtml = barraPrincipal || maisBtn
    ? `<div class="dialogo-barra">${barraPrincipal}${maisBtn}</div>`
    : ''

  const ponteAviso = ponteAtiva
    ? `<p class="ajuda ponte-pt" role="status">Ponte em português: veja como dizer em ${esc(langDisplayName(g.city.lang))} acima ou toque numa resposta abaixo.</p>`
    : ''
  // Feedback corretivo da resposta livre (src/core/feedback-corretivo.ts): a pista vem antes; o modelo, só na 2ª tentativa.
  const fb = !ponteAtiva ? s.feedbackLivre : null
  const feedbackAviso = fb
    ? `<p class="ajuda feedback-corretivo" role="status" data-desvio="${esc(fb.tipo)}">${esc(fb.prompt)}${fb.reformulacao ? ` Modelo: ${alvo(fb.reformulacao)}` : ''}</p>`
    : ''
  // Microfone hesitante (pedagogia.ts › avisoConfiancaFala): aviso honesto, sem nota de pronúncia nem crédito.
  const avisoFala = s.avisoFala
    ? `<p class="ajuda aviso-fala" role="status">${esc(s.avisoFala)}</p>`
    : ''

  return `<div class="dialogo-topo">
      ${apoioHtml}
      <button type="button" class="dialogo-fechar alvo-toque" data-sair aria-label="Sair da conversa (Esc)">${ic('fechar')}</button>
    </div>
    <div class="dialogo-corpo">
      <div class="falas">${lines}</div>
      ${motifsHtml}
      ${s.purchaseError ? `<p role="alert">${esc(s.purchaseError)}</p>` : ''}
      ${ponteAviso}
      ${feedbackAviso}
      ${avisoFala}
      ${s.nodeMistakes >= 2 && gloss !== 'sempre' && !ponteAtiva ? '<p class="ajuda">Dica: a tradução das respostas apareceu.</p>' : ''}
      ${s.node ? `<div class="escolhas">${choices}${locked}${sair}</div>` : ''}
    </div>
    ${drawerHtml}
    ${barraHtml}`
}

export interface HudPedagogyHooks {
  choiceReasons: Map<string, ChoiceReason>
  bot: boolean
  isBlocked(): boolean
  onPersist(): void
  onOpenVocab(req: OpenVocabRequest): void
  onShowEvidence?(challengeId: string): void
  /** Aviso não bloqueante de desafio concluído (selo de novidade no botão de Missões, sem abrir painel). */
  onMissionNotice?(challengeId: string): void
  onDiaryChanged?(): void
  onNewVisit?: (g: Game) => void
  orders?: readonly OrderDef[]
  onOpenOrder?: (match: NearbyOrderMatch) => void
  discoveries?: readonly DiscoveryDef[]
  onOpenDiscovery?: (match: NearbyDiscoveryPointMatch | NearbyDiscoveryArrivalMatch) => void
  contas?: readonly ContaPalavraDef[]
  onOpenConta?: (match: ContaProximaMatch) => void
  /** jogador saiu da conversa (✕, despedida) */
  onSairConversa?: () => void
  onEnterInterior?: (portal: NearbyPortalMatch) => void
  onInteriorAction?: (action: NearbyInteriorAction) => void
  onExitInterior?: () => void
  /** morador recebeu pergunta sobre a interface: abre o Guia já com ela (#612) */
  onOpenGuide?: (query: string) => void
  /** destaque vindo de uma resposta de morador (mapa, missão, objeto) */
  onHighlight?: (h: GuideHighlight, opts: GuideHighlightOpts) => void
}

export interface Hud {
  update(g: Game, view: View): void
  /** tecla durante a conversa (1–9 resposta, R repetir, V devagar, T tradução, Enter escrever): true se usou */
  teclaDialogo(key: string): boolean
  syncInitialChallenges(g: Game): void
}

type SR = { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence?: number }>> }) => void; onend: () => void; start(): void }

export function createHud(ref: { current: Game | null }, onEnd: (g: Game) => Lex, ped?: HudPedagogyHooks): Hud {
  let lastShown: Line[] | null = null
  let dialogRevision = 0
  let lastPhase = ''
  let bubbleKey = ''
  let initializedChallenges = false
  let unsubMotif: (() => void) | null = null
  let unsubMute: (() => void) | null = null
  let vozNpcCtrl: EntradaVoz | null = null
  let activeSubpanel: DialogSubpanel | null | undefined = undefined
  const seenChallenges = new Set<string>()
  const labels = new Map<string, HTMLElement>()

  // Teclado virtual no celular: ajusta --vv-altura em #dialogo e mantém o campo visível sem roubar foco ao abrir.
  const vv = typeof visualViewport === 'undefined' ? null : visualViewport
  const syncDialogViewport = () => {
    const box = document.querySelector<HTMLElement>('#dialogo')
    if (!box) return
    if (vv) {
      box.style.setProperty?.('--vv-altura', `${Math.round(vv.height)}px`)
      const fundo = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
      box.style.setProperty?.('--vv-fundo', `${fundo}px`)
    }
    const ativo = document.activeElement as HTMLElement | null
    if (!box.hidden && ativo && box.contains?.(ativo)) ativo.scrollIntoView?.({ block: 'nearest' })
  }
  vv?.addEventListener('resize', syncDialogViewport)
  vv?.addEventListener('scroll', syncDialogViewport)

  function stopNpcVoice() {
    vozNpcCtrl?.parar()
    vozNpcCtrl = null
  }

  function cleanupMotifUi() {
    stopNpcVoice()
    unsubMotif?.()
    unsubMotif = null
    unsubMute?.()
    unsubMute = null
  }

  let activeNearbyOrder: NearbyOrderMatch | null = null
  let activeNearbyDiscovery: NearbyDiscoveryPointMatch | NearbyDiscoveryArrivalMatch | null = null
  let activeNearbyConta: ContaProximaMatch | null = null
  let activeNearbyPortal: NearbyPortalMatch | null = null
  let activeInteriorAct: NearbyInteriorAction | null = null
  let lastBannerInteriorId = ''

  $('#acao').onclick = () => {
    if (!ref.current || ped?.isBlocked()) return
    if (catchable(ref.current)) { grab(ref.current); return }
    const g = ref.current
    if (g.state.phase !== 'explorar') return
    if (aceitarConvite(g)) return
    if (activeInterior(g)) {
      if (activeInteriorAct) ped?.onInteriorAction?.(activeInteriorAct)
      return
    }
    const portal = nearbyPortal(g)
    if (portal) {
      if (activeNearbyPortal?.interior.id === portal.interior.id) ped?.onEnterInterior?.(portal)
      return
    }
    const order = ped?.orders?.length ? nearbyOrderPoint(g, ped.orders) : null
    if (order) {
      if (activeNearbyOrder?.order.id === order.order.id) ped?.onOpenOrder?.(order)
      return
    }
    const discovery = ped?.discoveries?.length
      ? (nearbyDiscoveryArrival(g, ped.discoveries) ?? nearbyDiscoveryPoint(g, ped.discoveries))
      : null
    if (
      discovery
      && activeNearbyDiscovery?.discovery.id === discovery.discovery.id
      && ('target' in discovery
        ? 'target' in activeNearbyDiscovery && activeNearbyDiscovery.target.id === discovery.target.id
        : !('target' in activeNearbyDiscovery))
    ) {
      ped?.onOpenDiscovery?.(discovery)
      return
    }
    const contaMatch = ped?.contas?.length ? contaProxima(g, ped.contas) : null
    if (contaMatch && activeNearbyConta?.def.id === contaMatch.def.id && activeNearbyConta.npcId === contaMatch.npcId) {
      ped?.onOpenConta?.(contaMatch)
    }
  }

  function renderDialog(g: Game, forcedSubpanel?: DialogSubpanel | null) {
    cleanupMotifUi()
    if (forcedSubpanel !== undefined) activeSubpanel = forcedSubpanel
    const s = g.state
    const gloss = glossAgora(g)
    const cs = visibleChoices(g)
    const npcId = activeDialogNpcId(g)
    const box = $('#dialogo')
    box.innerHTML = renderDialogHtml(g, currentMotifState(), { subpainel: activeSubpanel })
    syncDialogViewport()
    const turn = s.shown
    const revision = ++dialogRevision
    const currentTurn = () => revision === dialogRevision && ref.current === g && !ped?.isBlocked() && s.shown === turn && s.phase === 'dialogo'

    const motifButtons = box.querySelectorAll<HTMLButtonElement>('[data-motif]')
    if (motifButtons.length > 0) {
      const syncMotifUi = (ms: MotifPlaybackState) => {
        if (ref.current !== g || s.shown !== turn || s.phase !== 'dialogo') {
          cleanupMotifUi()
          return
        }
        const isMuted = ms.playing ? (ms.muted || audioMuted) : audioMuted
        const modeEl = box.querySelector<HTMLElement>('.motivo-modo')
        if (modeEl) modeEl.textContent = isMuted ? '🔇 Modo mudo · pista visual ativa' : '🔊 Som ativo'
        const statusEl = box.querySelector<HTMLElement>('.motivo-status')
        if (statusEl) statusEl.textContent = motifStatusMessage(ms, isMuted)
        motifButtons.forEach(btn => {
          const active = ms.playing && ms.motifId === btn.dataset.motif
          btn.classList.toggle('tocando', active)
          btn.setAttribute('aria-pressed', String(active))
          const actionEl = btn.querySelector<HTMLElement>('.motivo-acao')
          if (actionEl) actionEl.textContent = motifActionLabel(active, isMuted)
        })
        box.querySelectorAll<HTMLElement>('[data-motif-track]').forEach(track => {
          const trackId = track.dataset.motifTrack
          const activeTrack = ms.playing && ms.motifId === trackId
          track.classList.toggle('ativa', activeTrack)
          track.querySelectorAll<HTMLElement>('.motivo-barra').forEach(bar => {
            const idx = Number(bar.dataset.step)
            bar.classList.toggle('ativa', activeTrack && idx === ms.stepIndex)
          })
        })
      }
      unsubMotif = onMotifChange(syncMotifUi)
      unsubMute = onAudioMute(() => syncMotifUi(currentMotifState()))
      motifButtons.forEach(btn => {
        btn.onclick = () => {
          if (!currentTurn()) return
          const id = btn.dataset.motif as MotifId | undefined
          if (!id || !getMotif(id)) return
          playMotif(id)
        }
      })
    }

    box.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => b.onclick = () => {
      if (!ped || !currentTurn()) return
      const word = g.city.lexicon.find(w => w.de === b.dataset.vocab)
      const line = s.shown[Number(b.dataset.line)]
      if (!word) return
      ped.onOpenVocab({
        word,
        lang: g.city.lang,
        gloss,
        context: line?.de ?? b.dataset.ctx ?? word.de,
        contextPt: line?.pt,
        line,
        hasAudio: Boolean(line && hasAudio(line)),
        fonte: activeChallenge(g) ? 'desafio' : 'dialogo',
        challengeId: activeChallenge(g)?.id,
        anchorEl: b,
      })
    })

    box.querySelectorAll<HTMLButtonElement>('.glosa').forEach(b => b.onclick = () => {
      if (!currentTurn()) return
      b.hidden = true
      ;(b.nextElementSibling as HTMLElement).hidden = false
      useGloss(g)
    })

    box.querySelectorAll<HTMLButtonElement>('[data-sair]').forEach(b => b.onclick = () => {
      if (ref.current !== g || s.phase !== 'dialogo') return
      stopAudio()
      encerrarConversa(g)
      ped?.onSairConversa?.()
    })

    box.querySelectorAll<HTMLButtonElement>('.escolha[data-c]').forEach(b => b.onclick = () => {
      const choice = cs[Number(b.dataset.c)]
      if (!choice || !currentTurn()) return
      stopAudio()
      choose(g, choice)
      if (s.purchaseError) renderDialog(g)
      ped?.onDiaryChanged?.()
    })

    box.querySelectorAll<HTMLButtonElement>('[data-h]').forEach(b => b.onclick = () => {
      if (!currentTurn()) return
      const kind = b.dataset.h as 'repeat' | 'slow'
      askHelp(g, kind)
      speak(s.shown, kind === 'slow' ? 0.72 : 1)
      if (kind === 'slow') box.querySelectorAll<HTMLElement>('.fala .pt').forEach(p => { if (s.level === 'A1' || s.level === 'A2') p.hidden = false })
    })

    // Ações reais de profissão no diálogo (#4)
    box.querySelectorAll<HTMLButtonElement>('[data-prof-action]').forEach(b => b.onclick = () => {
      if (!currentTurn() || !npcId) return
      stopAudio()
      triggerProfessionAction(g, b.dataset.profAction!, npcId)
      ped?.onPersist()
      ped?.onDiaryChanged?.()
      renderDialog(g, 'profissao')
    })

    // Revelação progressiva (máximo 1 sub-painel aberto por vez)
    const maisBtn = box.querySelector<HTMLButtonElement>('[data-dialogo-mais]')
    if (maisBtn) {
      maisBtn.onclick = () => {
        if (!currentTurn()) return
        const aberto = box.querySelector<HTMLElement>('[data-subpainel]:not([hidden])')
        if (aberto) {
          renderDialog(g, null)
          return
        }
        const primeiro = box.querySelector<HTMLButtonElement>('[data-abrir-subpainel]')?.dataset.abrirSubpainel as DialogSubpanel | undefined
        if (primeiro) renderDialog(g, primeiro)
      }
    }
    box.querySelectorAll<HTMLButtonElement>('[data-abrir-subpainel]').forEach(b => b.onclick = () => {
      if (!currentTurn()) return
      const alvo = b.dataset.abrirSubpainel as DialogSubpanel | undefined
      if (alvo) renderDialog(g, alvo)
    })
    box.querySelectorAll<HTMLButtonElement>('[data-fechar-subpainel]').forEach(b => b.onclick = () => {
      if (!currentTurn()) return
      renderDialog(g, null)
    })

    // Perguntar fora de missão no diálogo (#7 — usa a mesma base canônica do Guia)
    box.querySelectorAll<HTMLButtonElement>('[data-npc-suggest]').forEach(b => b.onclick = () => {
      if (!currentTurn() || !npcId) return
      const q = b.dataset.npcSuggest?.trim()
      if (!q) return
      stopAudio()
      askNpcOutOfQuest(g, npcId, q)
      ped?.onPersist()
      ped?.onDiaryChanged?.()
      renderDialog(g, 'perguntar')
    })
    const askForm = box.querySelector<HTMLFormElement>('form[data-npc-ask-form]')
    if (askForm && npcId) {
      const askInput = askForm.querySelector<HTMLInputElement>('input[name="query"]')
      askInput?.addEventListener?.('focus', () => { askInput.scrollIntoView?.({ block: 'nearest' }) })
      askForm.onsubmit = e => {
        e.preventDefault()
        if (!currentTurn()) return
        const q = askInput?.value.trim() ?? ''
        if (!q) return
        stopAudio()
        askNpcOutOfQuest(g, npcId, q)
        ped?.onPersist()
        ped?.onDiaryChanged?.()
        renderDialog(g, 'perguntar')
      }
    }
    box.querySelectorAll<HTMLButtonElement>('[data-npc-goto-npc], [data-npc-goto-place], [data-npc-goto-city]').forEach(b => b.onclick = () => {
      if (!currentTurn()) return
      stopAudio()
      navigateToReference(g, { npcId: b.dataset.npcGotoNpc, place: b.dataset.npcGotoPlace, city: b.dataset.npcGotoCity })
    })
    // Fronteira mundo × interface: o morador não sabe de botões; o Guia abre já com a pergunta
    box.querySelectorAll<HTMLButtonElement>('[data-npc-open-guide]').forEach(b => b.onclick = () => {
      stopNpcVoice()
      stopAudio()
      ped?.onOpenGuide?.(b.dataset.npcOpenGuide ?? '')
    })
    box.querySelectorAll<HTMLButtonElement>('[data-npc-highlight]').forEach(b => b.onclick = () => {
      stopNpcVoice()
      const hl = highlightOf(s.lastNpcAsk)
      if (hl) ped?.onHighlight?.(hl, { abrirMapa: hl.kind === 'mapa', andar: false })
    })
    // 🎤 no bloco do morador: idioma da cidade ou português, mesmo motor determinístico
    if (askForm && npcId) {
      const status = box.querySelector<HTMLElement>('.npc-ask-voz-status')
      vozNpcCtrl = ligarVozEm(askForm, 'npc-ask', {
        fabrica: fabricaDoNavegador(),
        lang: () => g.city.lang,
        estado: vozNpc,
        pararAudio: stopAudio,
        aoTexto: texto => {
          if (!currentTurn()) return
          stopAudio()
          askNpcOutOfQuest(g, npcId, texto)
          ped?.onPersist()
          ped?.onDiaryChanged?.()
          renderDialog(g, 'perguntar')
        },
        aoEstado: ouvindo => {
          if (!status) return
          if (ouvindo) status.textContent = '🎤 Ouvindo…'
          else if (status.textContent === '🎤 Ouvindo…') status.textContent = ''
        },
        aoErro: msg => { if (status) status.textContent = msg },
      })
    }

    const form = box.querySelector<HTMLFormElement>('form.livre')
    if (!form) return
    const input = form.querySelector<HTMLInputElement>('input')!
    input.addEventListener?.('focus', () => { input.scrollIntoView?.({ block: 'nearest' }) })
    form.onsubmit = e => {
      e.preventDefault()
      if (!currentTurn()) return
      const t = input.value.trim()
      if (!t) return
      input.value = ''
      stopAudio()
      sayFree(g, t, 'escrita')
      if (s.purchaseError) renderDialog(g)
      ped?.onDiaryChanged?.()
    }

    const mic = form.querySelector<HTMLButtonElement>('.mic')!
    const SRClass = (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition
    if (!SRClass) mic.hidden = true
    else mic.onclick = () => {
      if (!currentTurn()) return
      stopAudio()
      const r = new SRClass(); r.lang = speechLang(g.city.lang); r.interimResults = false
      mic.classList.add('on')
      r.onresult = ev => {
        if (!currentTurn()) return
        const alt = ev.results[0][0]
        const text = alt.transcript
        input.value = text
        stopAudio()
        // A confiança do reconhecedor vai para a evidência como metadado (não muda o crédito).
        sayFree(g, text, 'fala', { confiancaFala: alt.confidence })
        if (s.purchaseError) renderDialog(g)
        ped?.onDiaryChanged?.()
      }
      r.onend = () => mic.classList.remove('on')
      r.start()
    }
  }

  function syncWorldEvidences(g: Game) {
    if (!ped) return
    if (!initializedChallenges) {
      initializedChallenges = true
      for (const id of completedChallengeIds(g.city.id, g.state.flags)) seenChallenges.add(id)
      return
    }
    const newlyDone: string[] = []
    for (const ch of newlyCompletedChallenges(g.city.id, g.state.flags, seenChallenges)) {
      seenChallenges.add(ch.id)
      newlyDone.push(ch.id)
    }
    if (newlyDone.length) {
      ped.onPersist()
      if (!ped.bot) for (const id of newlyDone) ped.onMissionNotice?.(id)
    }
  }

  function renderEnd(g: Game, totalLex: Lex) {
    const s = g.state
    const rows = g.city.lexicon.map(w => {
      const m = totalLex[w.de] ?? { heard: 0, understood: 0, said: 0, last: 0 }
      const cls = m.said ? 'dita' : m.understood ? 'entendida' : m.heard ? 'ouvida' : ''
      return `<tr class="${cls}"><td>${renderVocabText(w.de, [w], { source: 'evidencia' })}</td><td>${esc(w.pt)}</td><td>${m.heard}</td><td>${m.understood}</td><td>${m.said}</td></tr>`
    }).join('')
    const review = dueWords(s.vocab, { lang: g.city.lang, now: Date.now() }).map(w => w.termo)
    const chs = cityChallenges(g.city.id)
    const sessionEv = chs.map(c => questEvidence(g, c, ped?.choiceReasons.get(c.id) ?? 'interesse'))
    const allSaved = savedWords(s.vocab, g.city.lang).map(w => ({ term: w.termo, pt: w.pt }))
    const evidenceBlock = renderSessionEvidenceSummary(sessionEv, g.city.lang, allSaved, g.city.lexicon)

    $('#fim').innerHTML = `<div class="card">
      <h2>Fim da visita · ${esc(s.level)}</h2>
      <p class="sub">${esc(subtituloFim(g))}</p>
      <p class="hint">Personagem: Nível ${esc(String(s.hero.level))} (${esc(String(s.hero.xp))} XP · progressão de RPG, separada do perfil do idioma).</p>
      ${evidenceBlock}
      <ul class="log">${s.log.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Passeio tranquilo pela praça.</li>'}</ul>
      <h3>Vocabulário da sessão <small>atividade histórica · toque numa palavra para salvar ou revisar</small></h3>
      <table><tr><th>Palavra</th><th>PT</th><th>falas exibidas</th><th>reconhecimento</th><th>respostas usadas</th></tr>${rows}</table>
      ${review.length ? `<p class="hint">Na próxima cena você vai precisar <b>dizer</b>: ${review.map(esc).join(', ')}.</p>` : ''}
      <button id="seguir">Continuar passeando</button> <button id="denovo" class="sec">Jogar de novo</button>
    </div>`
    const end = $('#fim')
    end.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => b.onclick = () => {
      const word = g.city.lexicon.find(w => w.de === b.dataset.vocab)
      if (word) ped?.onOpenVocab({ word, lang: g.city.lang, gloss: g.city.tuning[s.level].gloss,
        context: b.dataset.ctx ?? word.de, hasAudio: false, fonte: 'desafio', retrospectivo: true, anchorEl: b })
    })
    $('#fim').hidden = false
    $('#denovo').onclick = () => {
      if (ped?.onNewVisit) ped.onNewVisit(g)
      else location.reload()
    }
    $('#seguir').onclick = () => { $('#fim').hidden = true; g.state.phase = 'explorar' }
  }

  return {
    teclaDialogo(key) {
      const box = $('#dialogo')
      if (box.hidden) return false
      const k = key.toLowerCase()
      const clicar = (sel: string) => { const b = box.querySelector<HTMLButtonElement>(sel); if (!b || b.disabled) return false; b.click(); return true }
      if (/^[1-9]$/.test(k)) return clicar(`.escolha[data-c="${Number(k) - 1}"]`)
      if (k === 'r') return clicar('[data-h="repeat"]')
      if (k === 'v') return clicar('[data-h="slow"]')
      if (k === 't') {
        const gl = [...box.querySelectorAll<HTMLButtonElement>('.glosa')].filter(b => !b.hidden)
        gl.forEach(b => b.click())
        return gl.length > 0
      }
      if (k === 'escape' || k === '0') return clicar('.dialogo-fechar')
      if (k === 'enter') { const i = box.querySelector<HTMLInputElement>('.livre input, .npc-ask-input'); i?.focus(); return Boolean(i) }
      return false
    },
    syncInitialChallenges(g) {
      initializedChallenges = true
      dialogRevision++
      lastShown = null
      lastPhase = ''
      seenChallenges.clear()
      for (const id of completedChallengeIds(g.city.id, g.state.flags)) seenChallenges.add(id)
    },
    update(g, view) {
      const s = g.state
      $('#nivel').textContent = s.level
      $('#objetivo').textContent = hint(g)

      syncWorldEvidences(g)

      const box = $('#dialogo')
      box.inert = Boolean(ped?.isBlocked())
      if (s.phase === 'dialogo') {
        if (s.shown !== lastShown) { stopMotif(); lastShown = s.shown; activeSubpanel = undefined; renderDialog(g); if (!ped?.isBlocked()) speak(s.shown) }
        box.hidden = false
        if (vv) box.style.setProperty?.('--vv-altura', `${Math.round(vv.height)}px`)
      } else {
        if (lastShown !== null || unsubMotif || unsubMute || vozNpcCtrl) { stopAudio(); cleanupMotifUi() }
        box.hidden = true
        lastShown = null
        activeSubpanel = undefined
      }

      const inside = activeInterior(g)
      const c = catchable(g)
      const nearAct = inside && s.phase === 'explorar' ? nearbyInteriorAction(g) : null
      const nearPortal = !inside && !c && s.phase === 'explorar' ? nearbyPortal(g) : null
      const nearOrder = !inside && !c && !nearPortal && s.phase === 'explorar' && ped?.orders?.length
        ? nearbyOrderPoint(g, ped.orders)
        : null
      const nearDiscovery = !inside && !c && !nearPortal && !nearOrder && s.phase === 'explorar' && ped?.discoveries?.length
        ? (nearbyDiscoveryArrival(g, ped.discoveries) ?? nearbyDiscoveryPoint(g, ped.discoveries))
        : null
      const convite = !c && s.phase === 'explorar' ? s.convite : null
      const nearConta = !inside && !c && !convite && !nearPortal && !nearOrder && !nearDiscovery && s.phase === 'explorar' && ped?.contas?.length
        ? contaProxima(g, ped.contas)
        : null
      activeInteriorAct = nearAct
      activeNearbyPortal = nearPortal
      activeNearbyOrder = nearOrder
      activeNearbyDiscovery = nearDiscovery
      activeNearbyConta = nearConta
      const btn = $('#acao')
      btn.hidden = !c && !convite && !nearAct && !nearPortal && !nearOrder && !nearDiscovery && !nearConta
      btn.classList?.toggle('falar', Boolean(convite))
      // convite ganha o ícone de conversa; o HTML só é refeito quando o rótulo muda (isto roda a cada quadro)
      const rotuloAcao = c ? interacaoAtividade(g)?.rotulo ?? 'Pegar'
        : convite ? g.city.speakers[convite.quem] ?? g.city.spots?.find(x => x.id === convite.quem)?.label ?? 'Falar'
        : nearAct ? nearAct.label : nearPortal ? nearPortal.label : nearOrder ? nearOrder.actionLabel : nearDiscovery ? nearDiscovery.actionLabel : nearConta ? nearConta.label : null
      const chaveAcao = rotuloAcao === null ? null : `${convite ? 'c' : 't'}:${rotuloAcao}`
      if (chaveAcao !== null && btn.dataset.rotulo !== chaveAcao) {
        btn.dataset.rotulo = chaveAcao
        if (convite) btn.innerHTML = `${ic('conversa')} ${esc(rotuloAcao!)}`
        else btn.textContent = rotuloAcao
      }

      const banner = document.querySelector<HTMLElement>('#interior-banner')
      if (banner) {
        if (inside && s.phase !== 'dialogo') {
          if (lastBannerInteriorId !== inside.id) {
            lastBannerInteriorId = inside.id
            banner.innerHTML = renderInteriorBannerHtml(inside, g.city.lang)
            banner.querySelector<HTMLButtonElement>('[data-interior-action="exit"]')?.addEventListener('click', () => {
              if (!ref.current || ped?.isBlocked()) return
              ped?.onExitInterior?.()
            })
          }
          banner.hidden = false
        } else {
          banner.hidden = true
          if (!inside) lastBannerInteriorId = ''
        }
      }

      const bar = $('#corrida')
      const prog = inside ? null : barraAtividade(g)
      bar.hidden = !prog
      if (prog) {
        ;($('#corrida i')).style.width = `${Math.min(100, prog.progresso * 100)}%`
        const her = $('#corrida b')
        her.hidden = prog.secundario == null
        if (prog.secundario != null) her.style.left = `${Math.min(100, prog.secundario * 100)}%`
        bar.dataset.fim = prog.fim
      }

      const bub = $('#balao')
      if (s.bubble) {
        const p = view.project(s.bubble.at, 2.6)
        bub.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`
        const lines = bubbleLines(s.bubble)
        const key = `${lines.map(l => `${l.who}:${l.de}`).join('\n')}|${s.bubble.until}`
        if (key !== bubbleKey) {
          bubbleKey = key
          const gloss = g.city.tuning[s.level].gloss
          bub.innerHTML = renderBubbleHtml(lines, g.city, gloss)
          bub.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => b.onclick = () => {
            const word = g.city.lexicon.find(w => w.de === b.dataset.vocab)
            const idx = Number(b.dataset.line ?? 0)
            const line = lines[Number.isInteger(idx) && idx >= 0 && idx < lines.length ? idx : 0]
            if (word && line && !ped?.isBlocked()) ped?.onOpenVocab({ word, lang: g.city.lang, gloss, context: line.de, contextPt: line.pt,
              line, hasAudio: hasAudio(line), fonte: activeChallenge(g) ? 'desafio' : 'dialogo', challengeId: activeChallenge(g)?.id, anchorEl: b })
          })
          if (!ped?.isBlocked() && lines.length) speak(lines)
        }
        bub.hidden = !p.visible
      } else { bub.hidden = true; bubbleKey = '' }

      // Nada de nomes espalhados pelo mundo (Caio, 06/12): no máximo UM rótulo, o da coisa ou pessoa
      // mais próxima com que dá para interagir, a até ROTULO_PERTO_M, e nenhum durante a conversa.
      // Nomes de rua e setas de direção ficam só no minimapa.
      const candidatos: [string, string, { x: number; z: number }, number, boolean, string?][] = []
      if (inside) {
        for (const lbl of interiorLabels(inside, s.workClock)) {
          candidatos.push([lbl.key, lbl.text, lbl.at, lbl.y, lbl.kind !== 'exit'])
        }
      } else {
        const orderProps = ped?.orders?.length ? cityOrderProps(ped.orders, g.city, g.map) : []
        const rotuloMorador = (id: string, nome: string, y: number) => {
          const aff = npcStatusAtividade(g, id)?.afinidade ?? s.npcMemory[id]?.affinity ?? 0
          candidatos.push([nome, aff > 0 ? `${nome} ♥` : nome, npcPos(g, id), y, true])
        }
        for (const n of g.city.npcs) {
          if (n.if && !has(s, n.if)) continue
          rotuloMorador(n.id, g.city.speakers[n.who] ?? n.id, 2.3)
        }
        for (const sp of g.city.spots ?? []) candidatos.push([sp.label, sp.label, sp.at, 1.6, true])
        for (const p of orderProps) candidatos.push([`📜 ${p.label}`, `📜 ${p.label}`, p.renderAt, 2.1, true])
        for (const def of ped?.discoveries ?? []) {
          if (def.sourcePoint.cityId === g.city.id) {
            candidatos.push([`disc:src:${def.id}`, `🗺️ ${def.sourcePoint.label}`, discoveryPointPosition(def.sourcePoint, g.city, g.map), 2.1, true, 'rotulo npc descoberta-ponto'])
          }
          const dest = activeDiscoveryDestination(def, s.discoveries[def.id])
          if (dest && dest.cityId === g.city.id) {
            candidatos.push([`disc:dest:${def.id}`, `★ ${dest.target.title}`, discoveryTargetPosition(dest.target, g.map), 2.3, true, 'rotulo npc descoberta-destino'])
          }
        }
        for (const st of g.map.stations ?? []) candidatos.push([`🚉 ${st.label}`, `🚉 ${st.label}`, st.at, 0.3, false])
      }
      const tags = rotuloVisivel(candidatos, s.player, !!s.node)
      const activeKeys = new Set<string>()
      for (const [key, text, at, y, isNpc, explicitClass] of tags) {
        activeKeys.add(key)
        let el = labels.get(key)
        if (!el) { el = document.createElement('div'); $('#rotulos').appendChild(el); labels.set(key, el) }
        atualizarRotulo(el, text, explicitClass ?? ('rotulo' + (isNpc ? ' npc' : '')), g.city.lang)
        const p = view.project(at, y)
        el.hidden = !p.visible
        el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`
      }
      for (const [key, el] of labels) {
        if (!activeKeys.has(key)) el.hidden = true
      }

      if (s.phase === 'fim' && lastPhase !== 'fim') renderEnd(g, onEnd(g))
      lastPhase = s.phase
    },
  }
}
