// UI do Guia/FAQ flutuante, Diário estruturado e bloco de perguntas fora de missão a NPCs (regras 5 e 12 — issue #26).
// Funções puras de render HTML testáveis sem navegador + controlador pronto para montagem em src/main.ts (t5).
import type { Level } from '../core/types.ts'
import {
  askGuide,
  cityLangOf,
  suggestedInterfaceQuestions as coreSuggestedInterfaceQuestions,
  suggestedQuestions,
  type GuideAnswer,
  type KnowledgeBase,
  type KnowledgeReferral,
  type KnowledgeTopic,
  type NpcAnswer,
  type SuggestedQuestion,
  type WorldFlags,
} from '../core/conhecimento.ts'
import {
  addDiaryEntry,
  diaryForCity,
  resolveDiaryEntry,
  travelCluesFromDiary,
  type DiaryEntry,
  type DiaryEntryInput,
  type DiaryKind,
  type DiaryStore,
} from '../core/diario.ts'
import { esc } from './vocab.ts'
import { langDisplayName, rtlAttr } from './direcao-texto.ts'
import { fabricaDoNavegador, ligarVozEm, renderVozHtml, type FabricaReconhecedor, type IdiomaVoz } from './voz-entrada.ts'
import {
  highlightButtonLabel,
  highlightOf,
  interfaceAnswer,
  isInterfaceAnswer,
  isOutOfUniverse,
  matchInterfaceFaq,
  suggestedInterfaceQuestions,
  type GuideHighlight,
  type GuideHighlightOpts,
} from './guia-destaque.ts'

export type GuideTab = 'guia' | 'diario'
export type DiaryScope = 'city' | 'all'

const TOPIC_LABEL: Record<KnowledgeTopic, string> = {
  lugar: 'Lugar',
  preco: 'Preço',
  pessoa: 'Morador',
  profissao: 'Profissão',
  pista: 'Pista',
  viagem: 'Viagem',
  costume: 'Costume',
  interface: 'Ajuda do jogo',
}

const DIARY_KIND_LABEL: Record<DiaryKind, string> = {
  pista: 'Pista',
  encaminhamento: 'Encaminhamento',
  npc: 'Morador',
  viagem: 'Viagem',
  fato: 'Fato',
}

export interface GuidePanelView {
  cityId: string
  cityName: string
  lang: string
  level: Level
  tab: GuideTab
  diaryScope?: DiaryScope
  query?: string
  suggestions: readonly SuggestedQuestion[]
  lastAnswer?: GuideAnswer | null
  diary: DiaryStore
  /** atalhos "Ajuda / Interface" (perguntas sobre botões, teclas e painéis) */
  interfaceSuggestions?: readonly SuggestedQuestion[]
  /** entrada por voz: sem a chave, o 🎤 aparece como suportado (o controlador decide de verdade) */
  voz?: { suportado: boolean; idioma: IdiomaVoz }
}

export interface NpcAskView {
  npcId: string
  npcName: string
  npcTone: string
  lang: string
  level: Level
  query?: string
  suggestions: readonly SuggestedQuestion[]
  answer?: NpcAnswer | null
  /** profissão/ofício do morador (o que ele faz no mundo) */
  npcProfession?: string
  /** do que ele sabe falar e onde para (limites próprios) */
  npcLimits?: string
  voz?: { suportado: boolean; idioma: IdiomaVoz }
}

/** Placeholder do campo de busca: português ou o idioma da cidade. */
export const guidePlaceholder = (lang: string) => `Pergunte em português ou em ${langDisplayName(lang)}…`

/** Botão de destaque (mapa, missão, objeto, controle do HUD) de uma resposta. */
export function renderHighlightButton(h: GuideHighlight, prefix: 'guia' | 'npc' = 'guia'): string {
  const label = highlightButtonLabel(h)
  const aria = h.label ? `${label.replace(/^\S+\s/, '')}: ${h.label}` : label.replace(/^\S+\s/, '')
  return `<button type="button" class="${prefix}-destacar alvo-toque" data-${prefix}-highlight="${esc(h.kind)}"${h.label ? ` data-highlight-label="${esc(h.label)}"` : ''} aria-label="${esc(aria)}">${esc(label)}</button>`
}

function renderReferralBox(
  referral: KnowledgeReferral,
  btnAttrPrefix: 'guia' | 'npc',
  heading: string,
): string {
  const who = referral.npcName ? `${referral.npcName} · ${referral.place}` : referral.place
  const npcAttr = referral.npcId ? ` data-${btnAttrPrefix}-goto-npc="${esc(referral.npcId)}"` : ''
  const placeAttr = ` data-${btnAttrPrefix}-goto-place="${esc(referral.place)}"`
  const cityAttr = referral.city ? ` data-${btnAttrPrefix}-goto-city="${esc(referral.city)}"` : ''
  const btnLabel = referral.npcName ? `Ir até ${referral.npcName}` : `Ir até ${referral.place}`

  return `<div class="${btnAttrPrefix}-encaminhamento" role="note">
    <span class="encaminhamento-etiqueta">${esc(heading)}</span>
    <strong>${esc(who)}</strong>
    <button type="button" class="${btnAttrPrefix}-ir alvo-toque"${npcAttr}${placeAttr}${cityAttr} aria-label="${esc(`${btnLabel} (${referral.place})`)}">→ ${esc(btnLabel)}</button>
  </div>`
}

function renderSuggestionButtons(
  suggestions: readonly SuggestedQuestion[],
  lang: string,
  attrName: 'data-guia-suggest' | 'data-npc-suggest',
  btnClass: string,
): string {
  if (!suggestions.length) return ''
  return suggestions
    .map(s => {
      const aria = `Perguntar: ${s.pt}`
      return `<button type="button" class="${btnClass} alvo-toque" ${attrName}="${esc(s.target)}" data-intent-id="${esc(s.intentId)}" aria-label="${esc(aria)}">
        <span lang="${esc(lang)}"${rtlAttr(lang)}>${esc(s.target)}</span>
        ${s.pt && s.pt !== s.target ? `<small>${esc(s.pt)}</small>` : ''}
      </button>`
    })
    .join('')
}

function renderDiaryItem(entry: DiaryEntry): string {
  const kindLabel = DIARY_KIND_LABEL[entry.kind]
  const metaParts: string[] = []
  if (entry.place) metaParts.push(entry.place)
  if (entry.targetCity && entry.targetCity !== entry.city) metaParts.push(`Destino: ${entry.targetCity}`)

  const canGo = Boolean(entry.npcId || entry.place || entry.targetCity)
  const gotoBtn = canGo
    ? `<button type="button" class="diario-ir alvo-toque"${entry.npcId ? ` data-guia-goto-npc="${esc(entry.npcId)}"` : ''}${entry.place ? ` data-guia-goto-place="${esc(entry.place)}"` : ''} data-guia-goto-city="${esc(entry.targetCity ?? entry.city)}" aria-label="${esc(`Ir para referência de ${entry.title}`)}">→ Ir até lá</button>`
    : ''
  const resolveBtn = !entry.resolved
    ? `<button type="button" class="diario-resolver alvo-toque" data-diario-resolve="${esc(entry.id)}" aria-label="${esc(`Marcar como resolvida: ${entry.title}`)}">✓ Marcar resolvida</button>`
    : '<span class="diario-resolvida">✓ Resolvida</span>'

  return `<li class="diario-item${entry.resolved ? ' resolvida' : ''}" data-entry-id="${esc(entry.id)}" data-kind="${esc(entry.kind)}">
    <div class="diario-item-topo">
      <span class="diario-tag ${esc(entry.kind)}">${esc(kindLabel)}</span>
      <strong>${esc(entry.title)}</strong>
    </div>
    <p class="diario-detalhe">${esc(entry.detail)}</p>
    ${metaParts.length ? `<p class="diario-meta">${esc(metaParts.join(' · '))}</p>` : ''}
    <div class="diario-acoes">${gotoBtn}${resolveBtn}</div>
  </li>`
}

/**
 * Função pura: devolve o HTML do painel flutuante com abas **Guia / FAQ** e **Diário**.
 * Escapa todo texto dinâmico contra XSS e aplica `alvo-toque` (>= 44px) nos controles interativos.
 */
export function renderGuidePanelHtml(view: GuidePanelView): string {
  const scope: DiaryScope = view.diaryScope ?? 'city'
  const cityEntries = diaryForCity(view.diary, view.cityId)
  const visibleEntries = scope === 'all' ? view.diary.entries : cityEntries
  const travelClues = travelCluesFromDiary(view.diary, view.cityId, { onlyUnresolved: true })
  const pendingCount = cityEntries.filter(e => !e.resolved).length

  let bodyHtml = ''

  if (view.tab === 'guia') {
    const queryVal = view.query ?? ''
    const ans = view.lastAnswer
    let answerHtml = ''

    if (ans) {
      if (ans.matched) {
        const topicHtml = ans.topic
          ? `<span class="guia-topico">${esc(TOPIC_LABEL[ans.topic])}</span>`
          : ''
        const clueHtml = ans.diaryEntry
          ? `<p class="guia-diario-aviso" role="status">✓ Anotado no Diário: <strong>${esc(ans.diaryEntry.title)}</strong></p>`
          : ''
        const refHtml = ans.referral
          ? renderReferralBox(ans.referral, 'guia', 'Onde continuar')
          : ''
        const hl = highlightOf(ans)
        const ui = isInterfaceAnswer(ans)
        const hlHtml = hl ? `<div class="guia-destaque-acoes">${renderHighlightButton(hl, 'guia')}</div>` : ''
        const ptHtml = ans.reply.pt && ans.reply.pt !== ans.reply.target ? `<p class="guia-fala-pt">${esc(ans.reply.pt)}</p>` : ''
        answerHtml = `<article class="guia-resposta encontrada${ui ? ' interface' : ''}" aria-live="polite">
          <div class="guia-resposta-topo">${ui ? '<span class="guia-topico interface">Ajuda · Interface</span>' : topicHtml}<span class="guia-nivel">${esc(ans.level)}</span></div>
          <p class="guia-fala-alvo" lang="${esc(ans.lang)}"${rtlAttr(ans.lang)}>${esc(ans.reply.target)}</p>
          ${ptHtml}
          ${clueHtml}
          ${hlHtml}
          ${refHtml}
        </article>`
      } else {
        const fallbackBtns = renderSuggestionButtons(
          ans.suggestions,
          ans.lang,
          'data-guia-suggest',
          'guia-sugestao',
        )
        answerHtml = `<article class="guia-resposta nao-entendido" aria-live="polite">
          <p class="guia-fala-alvo" lang="${esc(ans.lang)}"${rtlAttr(ans.lang)}>${esc(ans.reply.target)}</p>
          <p class="guia-fala-pt">${esc(ans.reply.pt)}</p>
          ${fallbackBtns ? `<div class="guia-sugestoes-fallback"><p class="hint">Tente uma destas perguntas da cidade:</p>${fallbackBtns}</div>` : ''}
        </article>`
      }
    }

    const suggestList = ans && !ans.matched ? [] : view.suggestions
    const suggestHtml = suggestList.length
      ? `<section class="guia-sugestoes" aria-label="Perguntas sugeridas">
          <h3>Perguntas rápidas</h3>
          <div class="guia-sugestoes-lista">${renderSuggestionButtons(suggestList, view.lang, 'data-guia-suggest', 'guia-sugestao')}</div>
        </section>`
      : ''
    const uiList = view.interfaceSuggestions ?? []
    const uiHtml = uiList.length
      ? `<section class="guia-sugestoes guia-ajuda-interface" aria-label="Ajuda sobre a interface">
          <h3>Ajuda / Interface</h3>
          <div class="guia-sugestoes-lista">${renderSuggestionButtons(uiList, 'pt', 'data-guia-suggest', 'guia-sugestao guia-sugestao-ui')}</div>
        </section>`
      : ''
    const voz = view.voz ?? { suportado: true, idioma: 'alvo' as IdiomaVoz }

    bodyHtml = `<section class="guia-painel-aba" role="tabpanel" aria-label="Guia e FAQ">
      <form class="guia-form" data-guia-form="ask">
        <label class="sr-only" for="guia-campo-pergunta">Perguntar sobre a cidade ou sobre o jogo</label>
        <input id="guia-campo-pergunta" class="guia-input" type="search" name="query" value="${esc(queryVal)}" placeholder="${esc(guidePlaceholder(view.lang))}" autocomplete="off" dir="auto" />
        ${renderVozHtml({ prefixo: 'guia', lang: view.lang, idioma: voz.idioma, suportado: voz.suportado })}
        <button type="submit" class="guia-enviar alvo-toque" data-guia-action="ask">Perguntar</button>
      </form>
      <p class="guia-voz-status" role="status" aria-live="polite"></p>
      ${answerHtml}
      ${suggestHtml}
      ${uiHtml}
    </section>`
  } else {
    const travelHtml = travelClues.length
      ? `<section class="diario-viagens" aria-label="Pistas de viagem">
          <h3>Pistas de viagem</h3>
          <ul class="diario-lista">${travelClues.map(renderDiaryItem).join('')}</ul>
        </section>`
      : ''

    const entries = visibleEntries.filter(e => !travelClues.some(t => t.id === e.id))
    const listHtml = entries.length
      ? `<ul class="diario-lista">${entries.map(renderDiaryItem).join('')}</ul>`
      : travelClues.length ? '<p class="diario-vazio">Sem outras anotações nesta seleção.</p>' : '<p class="diario-vazio">Nenhuma anotação ainda. Pergunte ao Guia ou aos moradores para descobrir pistas e encaminhamentos.</p>'

    bodyHtml = `<section class="guia-painel-aba" role="tabpanel" aria-label="Diário">
      <div class="diario-filtros" role="group" aria-label="Filtrar diário">
        <button type="button" class="diario-filtro alvo-toque${scope === 'city' ? ' on' : ''}" data-diario-scope="city" aria-pressed="${scope === 'city'}">Esta cidade (${cityEntries.length})</button>
        <button type="button" class="diario-filtro alvo-toque${scope === 'all' ? ' on' : ''}" data-diario-scope="all" aria-pressed="${scope === 'all'}">Todas (${view.diary.entries.length})</button>
      </div>
      ${travelHtml}
      <section class="diario-registros" aria-label="Anotações do diário">
        <h3>Anotações</h3>
        ${listHtml}
      </section>
    </section>`
  }

  return `<div class="card guia-card" role="dialog" aria-modal="false" aria-label="${esc(`Guia e Diário — ${view.cityName}`)}">
    <div class="guia-topo">
      <div>
        <h2>${esc(view.cityName)}</h2>
        <small>Guia local e Diário · Nível ${esc(view.level)}</small>
      </div>
      <button type="button" class="fechar alvo-toque" data-guia-action="close" aria-label="Fechar Guia e Diário">✕</button>
    </div>
    <div class="guia-abas" role="tablist" aria-label="Alternar entre Guia e Diário">
      <button type="button" role="tab" class="guia-tab alvo-toque${view.tab === 'guia' ? ' on' : ''}" data-guia-tab="guia" aria-selected="${view.tab === 'guia'}">Guia / FAQ</button>
      <button type="button" role="tab" class="guia-tab alvo-toque${view.tab === 'diario' ? ' on' : ''}" data-guia-tab="diario" aria-selected="${view.tab === 'diario'}">Diário${pendingCount > 0 ? ` (${pendingCount})` : ''}</button>
    </div>
    ${bodyHtml}
  </div>`
}

/**
 * Função pura: devolve o HTML compacto do bloco "Perguntar fora de missão" para embutir no diálogo do NPC.
 * Exibe resposta canônica quando o morador sabe, ou admissão honesta + encaminhamento claro quando não sabe.
 */
export function renderNpcAskHtml(view: NpcAskView): string {
  const ans = view.answer
  let answerHtml = ''
  const fala = (cls: 'npc', a: NpcAnswer) => `<p class="${cls}-fala-alvo" lang="${esc(a.lang)}"${rtlAttr(a.lang)}>${esc(a.reply.target)}</p>
        <p class="${cls}-fala-pt">${esc(a.reply.pt)}</p>`

  if (ans) {
    if (isOutOfUniverse(ans)) {
      // Fronteira limpa: o morador vive no mundo e não sabe de botão nem de tecla. Nada de fato inventado nem de
      // encaminhamento falso no Diário: só a fala dele e o convite para o Guia.
      answerHtml = `<div class="npc-resposta fora-universo" aria-live="polite">
        <span class="npc-badge fora-universo">Dentro do mundo · pergunte ao Guia</span>
        ${fala('npc', ans)}
        <p class="npc-fora-nota">${esc(view.npcName)} vive na cidade e não conhece os botões do jogo. O Guia explica a interface.</p>
        <button type="button" class="npc-abrir-guia alvo-toque" data-npc-open-guide="${esc(ans.query)}" aria-label="Abrir Guia de ajuda com esta pergunta">❔ Abrir Guia de ajuda</button>
      </div>`
    } else if (ans.matched && ans.known) {
      const clueHtml = ans.diaryEntry
        ? `<p class="npc-diario-aviso" role="status">✓ ${ans.clue ? 'Pista anotada' : 'Anotado'} no Diário: <strong>${esc(ans.diaryEntry.title)}</strong></p>`
        : ''
      const hl = highlightOf(ans)
      answerHtml = `<div class="npc-resposta sabe" aria-live="polite">
        ${fala('npc', ans)}
        ${clueHtml}
        ${hl ? renderHighlightButton(hl, 'npc') : ''}
      </div>`
    } else if (ans.matched && !ans.known) {
      const refHtml = ans.referral
        ? renderReferralBox(ans.referral, 'npc', 'Encaminhamento')
        : ''
      answerHtml = `<div class="npc-resposta encaminhamento" aria-live="polite">
        <span class="npc-badge nao-sabe">Não sabe · encaminha</span>
        ${fala('npc', ans)}
        ${refHtml}
        ${ans.referralEntry || ans.diaryEntry ? '<p class="npc-diario-aviso" role="status">✓ Encaminhamento salvo no Diário.</p>' : ''}
      </div>`
    } else {
      const retryBtns = renderSuggestionButtons(
        ans.suggestions,
        ans.lang,
        'data-npc-suggest',
        'npc-sugestao',
      )
      answerHtml = `<div class="npc-resposta nao-entendido" aria-live="polite">
        <span class="npc-badge nao-entendido">Não entendeu</span>
        ${fala('npc', ans)}
        ${retryBtns ? `<div class="npc-sugestoes-lista">${retryBtns}</div>` : ''}
      </div>`
    }
  }

  const showTopSuggestions = !ans || ans.matched || isOutOfUniverse(ans)
  const suggestHtml =
    showTopSuggestions && view.suggestions.length
      ? `<div class="npc-sugestoes-lista">${renderSuggestionButtons(view.suggestions, view.lang, 'data-npc-suggest', 'npc-sugestao')}</div>`
      : ''
  const voz = view.voz ?? { suportado: true, idioma: 'alvo' as IdiomaVoz }
  const perfil = [
    view.npcProfession ? `<span class="npc-perfil-item"><b>Ofício</b> ${esc(view.npcProfession)}</span>` : '',
    view.npcTone ? `<span class="npc-perfil-item"><b>Jeito</b> ${esc(view.npcTone)}</span>` : '',
    view.npcLimits ? `<span class="npc-perfil-item npc-limites"><b>Limites</b> ${esc(view.npcLimits)}</span>` : '',
  ].join('')

  return `<section class="npc-ask" data-npc-ask="${esc(view.npcId)}" aria-label="${esc(`Perguntar fora de missão para ${view.npcName}`)}">
    <div class="npc-ask-topo">
      <strong>Perguntar fora de missão</strong>
      <small>${esc(view.npcName)} · ${esc(view.npcTone)}</small>
    </div>
    ${perfil ? `<p class="npc-perfil">${perfil}</p>` : ''}
    <form class="npc-ask-form" data-npc-ask-form="${esc(view.npcId)}">
      <label class="sr-only" for="npc-ask-input-${esc(view.npcId)}">Perguntar para ${esc(view.npcName)}</label>
      <input id="npc-ask-input-${esc(view.npcId)}" class="npc-ask-input" type="search" name="query" value="${esc(view.query ?? '')}" placeholder="Perguntar algo a ${esc(view.npcName)}..." autocomplete="off" dir="auto" />
      ${renderVozHtml({ prefixo: 'npc-ask', lang: view.lang, idioma: voz.idioma, suportado: voz.suportado })}
      <button type="submit" class="npc-ask-enviar alvo-toque">Perguntar</button>
    </form>
    <p class="npc-ask-voz-status" role="status" aria-live="polite"></p>
    ${answerHtml}
    ${suggestHtml}
  </section>`
}

/** Ofício do morador: o do perfil canônico (quando o motor tiver) ou "trabalha em <lugar>". */
export function npcProfessionOf(profile: { profession?: unknown; place?: string } | undefined): string | undefined {
  if (!profile) return undefined
  if (typeof profile.profession === 'string' && profile.profession.trim()) return profile.profession.trim()
  return profile.place ? `trabalha em ${profile.place}` : undefined
}

/** Limites do morador: os do perfil canônico ou os assuntos que ele conhece (o resto ele encaminha). */
export function npcLimitsOf(profile: { limits?: unknown; knownTopics?: readonly KnowledgeTopic[] } | undefined): string | undefined {
  if (!profile) return undefined
  if (typeof profile.limits === 'string' && profile.limits.trim()) return profile.limits.trim()
  if (Array.isArray(profile.limits) && profile.limits.length) return profile.limits.map(String).join(' · ')
  const topics = (profile.knownTopics ?? []).map(t => TOPIC_LABEL[t]?.toLowerCase()).filter(Boolean)
  return topics.length ? `${topics.join(', ')}. Fora disso, encaminha para quem sabe.` : undefined
}

export interface NavigateTarget {
  npcId?: string
  place?: string
  city?: string
}

export interface GuideControllerOptions {
  container: HTMLElement
  base: KnowledgeBase
  getCityId: () => string
  getLevel: () => Level
  getFlags: () => WorldFlags
  getDiary: () => DiaryStore
  onDiaryChange: (next: DiaryStore, added?: DiaryEntryInput) => void
  onNavigate?: (target: NavigateTarget) => void
  onAskResult?: (result: GuideAnswer) => void
  onOpen?: () => void
  /** destaque pedido pela resposta (mapa, missão, objeto, controle do HUD) */
  onHighlight?: (highlight: GuideHighlight, opts: GuideHighlightOpts) => void
  /** fábrica do reconhecimento de voz (padrão: a do navegador; `null` desliga) */
  voiceFactory?: FabricaReconhecedor | null
  /** para o áudio do jogo antes de abrir o microfone (padrão: `onOpen`) */
  onVoiceStart?: () => void
  /** perguntas "Ajuda / Interface" (padrão: FAQ da interface) */
  interfaceSuggestions?: () => readonly SuggestedQuestion[]
  now?: () => number
}

export interface GuideController {
  open(tab?: GuideTab): void
  close(): void
  toggle(tab?: GuideTab): void
  isOpen(): boolean
  getTab(): GuideTab
  setTab(tab: GuideTab): void
  setDiaryScope(scope: DiaryScope): void
  askGuideQuery(query: string): GuideAnswer
  /** abre o Guia já com a pergunta respondida (ex.: vinda de um morador) */
  openWithQuery(query: string): GuideAnswer
  /** destaque da última resposta, se houver */
  lastHighlight(): GuideHighlight | null
  /** pistas e encaminhamentos ainda pendentes na cidade (badge do botão flutuante) */
  pendingCount(): number
  resolveEntry(id: string): void
  render(): void
}

/** Pendências do Diário na cidade (o número do badge do #guiaFab). */
export function pendingDiaryCount(diary: DiaryStore, cityId: string): number {
  return diaryForCity(diary, cityId).filter(e => !e.resolved).length
}

/** Badge do botão flutuante: '' quando não há pendência, '9+' acima de nove. */
export const fabBadgeText = (n: number): string => (n <= 0 ? '' : n > 9 ? '9+' : String(n))

/**
 * Motor + FAQ da interface: o motor responde primeiro (cidade, e interface quando ele souber);
 * se ele não entender e a pergunta for sobre botões/teclas/painéis, a UI responde com um destaque.
 */
export function answerGuideQuestion(
  base: KnowledgeBase,
  cityId: string,
  query: string,
  level: Level,
  flags: WorldFlags,
): GuideAnswer {
  const ans = askGuide(base, cityId, query, level, flags)
  if (ans.matched) return ans
  const faq = matchInterfaceFaq(query)
  return faq ? interfaceAnswer(faq, cityId, level, query.trim()) : ans
}

/**
 * Controlador UI pronto para montagem em `src/main.ts` (tarefa t5).
 * Gerencia estado do painel Guia/Diário, grava automaticamente pistas/encaminhamentos no diário
 * e despacha callbacks de navegação até o NPC ou local encaminhado.
 */
export function createGuideController(opts: GuideControllerOptions): GuideController {
  let openState = false
  let tab: GuideTab = 'guia'
  let diaryScope: DiaryScope = 'city'
  let query = ''
  let lastAnswer: GuideAnswer | null = null
  let lastCity = opts.getCityId()

  const now = () => (opts.now ? opts.now() : Date.now())
  const voiceFactory = opts.voiceFactory === undefined ? fabricaDoNavegador() : opts.voiceFactory
  const voiceState: { idioma: IdiomaVoz } = { idioma: 'alvo' }
  let voice: ReturnType<typeof ligarVozEm> = null

  function recordIfPresent(entry?: DiaryEntryInput) {
    if (!entry) return
    const next = addDiaryEntry(opts.getDiary(), entry, now())
    opts.onDiaryChange(next, entry)
  }

  function syncCityChange() {
    const current = opts.getCityId()
    if (current !== lastCity) {
      lastCity = current
      lastAnswer = null
      query = ''
    }
  }

  function render() {
    if (!openState) {
      opts.container.hidden = true
      opts.container.innerHTML = ''
      return
    }
    syncCityChange()
    const cityId = opts.getCityId()
    const cityMeta = opts.base.cities[cityId]
    const coreUi = coreSuggestedInterfaceQuestions(opts.base, 6, opts.getFlags())
    const view: GuidePanelView = {
      cityId,
      cityName: cityMeta?.name ?? cityId,
      lang: cityLangOf(opts.base, cityId),
      level: opts.getLevel(),
      tab,
      diaryScope,
      query,
      suggestions: suggestedQuestions(opts.base, cityId, undefined, opts.getFlags(), 6),
      lastAnswer,
      diary: opts.getDiary(),
      interfaceSuggestions: opts.interfaceSuggestions ? opts.interfaceSuggestions() : (coreUi.length ? coreUi : suggestedInterfaceQuestions(4)),
      voz: { suportado: Boolean(voiceFactory), idioma: voiceState.idioma },
    }
    voice?.parar()
    opts.container.innerHTML = renderGuidePanelHtml(view)
    opts.container.hidden = false
    wireVoice(view.lang)
  }

  function wireVoice(lang: string) {
    voice = null
    if (typeof opts.container.querySelector !== 'function') return
    const status = opts.container.querySelector<HTMLElement>('.guia-voz-status')
    voice = ligarVozEm(opts.container, 'guia', {
      fabrica: voiceFactory,
      lang: () => lang,
      estado: voiceState,
      pararAudio: opts.onVoiceStart ?? opts.onOpen,
      aoTexto: texto => {
        const input = opts.container.querySelector<HTMLInputElement>('input[name="query"]')
        if (input) input.value = texto
        askGuideQuery(texto)
      },
      aoEstado: ouvindo => {
        if (!status) return
        if (ouvindo) status.textContent = '🎤 Ouvindo…'
        else if (status.textContent === '🎤 Ouvindo…') status.textContent = ''
      },
      aoErro: msg => { if (status) status.textContent = msg },
    })
  }

  function askGuideQuery(rawQuery: string): GuideAnswer {
    syncCityChange()
    query = rawQuery.trim()
    const ans = answerGuideQuestion(opts.base, opts.getCityId(), query, opts.getLevel(), opts.getFlags())
    lastAnswer = ans
    recordIfPresent(ans.diaryEntry)
    opts.onAskResult?.(ans)
    if (openState) render()
    return ans
  }

  function resolveEntry(id: string) {
    const next = resolveDiaryEntry(opts.getDiary(), id)
    opts.onDiaryChange(next)
    if (openState) render()
  }

  function handleContainerClick(ev: Event) {
    const target = ev.target as HTMLElement | null
    const btn = target?.closest<HTMLElement>('button')
    if (!btn) return

    if (btn.dataset.guiaAction === 'close') {
      close()
      return
    }
    if (btn.dataset.guiaTab === 'guia' || btn.dataset.guiaTab === 'diario') {
      tab = btn.dataset.guiaTab
      render()
      return
    }
    if (btn.dataset.diarioScope === 'city' || btn.dataset.diarioScope === 'all') {
      diaryScope = btn.dataset.diarioScope
      render()
      return
    }
    if (btn.dataset.guiaSuggest) {
      askGuideQuery(btn.dataset.guiaSuggest)
      return
    }
    if (btn.dataset.guiaHighlight) {
      const hl = highlightOf(lastAnswer)
      if (hl) opts.onHighlight?.(hl, { abrirMapa: hl.kind === 'mapa', andar: false })
      return
    }
    if (btn.dataset.diarioResolve) {
      resolveEntry(btn.dataset.diarioResolve)
      return
    }
    if (btn.dataset.guiaGotoNpc || btn.dataset.guiaGotoPlace || btn.dataset.guiaGotoCity) {
      opts.onNavigate?.({
        npcId: btn.dataset.guiaGotoNpc,
        place: btn.dataset.guiaGotoPlace,
        city: btn.dataset.guiaGotoCity,
      })
    }
  }

  function handleContainerSubmit(ev: Event) {
    const form = ev.target as HTMLFormElement | null
    if (!form || form.dataset.guiaForm !== 'ask') return
    ev.preventDefault()
    const input = form.querySelector<HTMLInputElement>('input[name="query"]')
    askGuideQuery(input?.value ?? '')
  }

  if (typeof opts.container.addEventListener === 'function') {
    opts.container.addEventListener('click', handleContainerClick)
    opts.container.addEventListener('submit', handleContainerSubmit)
  }

  function open(nextTab?: GuideTab) {
    opts.onOpen?.()
    if (nextTab) tab = nextTab
    openState = true
    render()
  }

  function close() {
    voice?.parar()
    openState = false
    render()
  }

  function openWithQuery(q: string): GuideAnswer {
    tab = 'guia'
    if (!openState) {
      opts.onOpen?.()
      openState = true
    }
    return askGuideQuery(q)
  }

  function toggle(nextTab?: GuideTab) {
    if (openState && (!nextTab || nextTab === tab)) close()
    else open(nextTab)
  }

  return {
    open,
    close,
    toggle,
    isOpen: () => openState,
    getTab: () => tab,
    setTab(nextTab: GuideTab) {
      tab = nextTab
      if (openState) render()
    },
    setDiaryScope(scope: DiaryScope) {
      diaryScope = scope
      if (openState) render()
    },
    askGuideQuery,
    openWithQuery,
    lastHighlight: () => highlightOf(lastAnswer),
    pendingCount: () => pendingDiaryCount(opts.getDiary(), opts.getCityId()),
    resolveEntry,
    render,
  }
}
