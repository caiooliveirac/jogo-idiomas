// UI do Guia/FAQ flutuante, Diário estruturado e bloco de perguntas fora de missão a NPCs (regras 5 e 12 — issue #26).
// Funções puras de render HTML testáveis sem navegador + controlador pronto para montagem em src/main.ts (t5).
import type { Level } from '../core/types.ts'
import {
  askGuide,
  askNpc,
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
        <span lang="${esc(lang)}">${esc(s.target)}</span>
        <small>${esc(s.pt)}</small>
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
        const clueHtml = ans.clue
          ? `<p class="guia-diario-aviso" role="status">✓ Anotado no Diário: <strong>${esc(ans.clue.title)}</strong></p>`
          : ''
        const refHtml = ans.referral
          ? renderReferralBox(ans.referral, 'guia', 'Onde continuar')
          : ''
        answerHtml = `<article class="guia-resposta encontrada" aria-live="polite">
          <div class="guia-resposta-topo">${topicHtml}<span class="guia-nivel">${esc(ans.level)}</span></div>
          <p class="guia-fala-alvo" lang="${esc(ans.lang)}">${esc(ans.reply.target)}</p>
          <p class="guia-fala-pt">${esc(ans.reply.pt)}</p>
          ${clueHtml}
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
          <p class="guia-fala-alvo" lang="${esc(ans.lang)}">${esc(ans.reply.target)}</p>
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

    bodyHtml = `<section class="guia-painel-aba" role="tabpanel" aria-label="Guia e FAQ">
      <form class="guia-form" data-guia-form="ask">
        <label class="sr-only" for="guia-campo-pergunta">Perguntar sobre a cidade</label>
        <input id="guia-campo-pergunta" class="guia-input" type="search" name="query" value="${esc(queryVal)}" placeholder="Pergunte em PT, DE ou FR (ex.: padaria, trem, livro)..." autocomplete="off" />
        <button type="submit" class="guia-enviar alvo-toque" data-guia-action="ask">Perguntar</button>
      </form>
      ${answerHtml}
      ${suggestHtml}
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
      : '<p class="diario-vazio">Nenhuma anotação ainda. Pergunte ao Guia ou aos moradores para descobrir pistas e encaminhamentos.</p>'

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

  return `<div class="guia-card" role="dialog" aria-modal="false" aria-label="${esc(`Guia e Diário — ${view.cityName}`)}">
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

  if (ans) {
    if (ans.matched && ans.known) {
      const clueHtml = ans.clue
        ? `<p class="npc-diario-aviso" role="status">✓ Pista anotada no Diário: <strong>${esc(ans.clue.title)}</strong></p>`
        : ''
      answerHtml = `<div class="npc-resposta sabe" aria-live="polite">
        <p class="npc-fala-alvo" lang="${esc(ans.lang)}">${esc(ans.reply.target)}</p>
        <p class="npc-fala-pt">${esc(ans.reply.pt)}</p>
        ${clueHtml}
      </div>`
    } else if (ans.matched && !ans.known) {
      const refHtml = ans.referral
        ? renderReferralBox(ans.referral, 'npc', 'Encaminhamento')
        : ''
      answerHtml = `<div class="npc-resposta encaminhamento" aria-live="polite">
        <span class="npc-badge nao-sabe">Não sabe · encaminha</span>
        <p class="npc-fala-alvo" lang="${esc(ans.lang)}">${esc(ans.reply.target)}</p>
        <p class="npc-fala-pt">${esc(ans.reply.pt)}</p>
        ${refHtml}
        <p class="npc-diario-aviso" role="status">✓ Encaminhamento salvo no Diário.</p>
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
        <p class="npc-fala-alvo" lang="${esc(ans.lang)}">${esc(ans.reply.target)}</p>
        <p class="npc-fala-pt">${esc(ans.reply.pt)}</p>
        ${retryBtns ? `<div class="npc-sugestoes-lista">${retryBtns}</div>` : ''}
      </div>`
    }
  }

  const showTopSuggestions = !ans || ans.matched
  const suggestHtml =
    showTopSuggestions && view.suggestions.length
      ? `<div class="npc-sugestoes-lista">${renderSuggestionButtons(view.suggestions, view.lang, 'data-npc-suggest', 'npc-sugestao')}</div>`
      : ''

  return `<section class="npc-ask" data-npc-ask="${esc(view.npcId)}" aria-label="${esc(`Perguntar fora de missão para ${view.npcName}`)}">
    <div class="npc-ask-topo">
      <strong>Perguntar fora de missão</strong>
      <small>${esc(view.npcName)} · ${esc(view.npcTone)}</small>
    </div>
    <form class="npc-ask-form" data-npc-ask-form="${esc(view.npcId)}">
      <label class="sr-only" for="npc-ask-input-${esc(view.npcId)}">Perguntar para ${esc(view.npcName)}</label>
      <input id="npc-ask-input-${esc(view.npcId)}" class="npc-ask-input" type="search" name="query" value="${esc(view.query ?? '')}" placeholder="Perguntar algo a ${esc(view.npcName)}..." autocomplete="off" />
      <button type="submit" class="npc-ask-enviar alvo-toque">Perguntar</button>
    </form>
    ${answerHtml}
    ${suggestHtml}
  </section>`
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
  onAskResult?: (result: GuideAnswer | NpcAnswer) => void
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
  askNpcQuery(npcId: string, query: string): NpcAnswer
  resolveEntry(id: string): void
  mountNpcAsk(el: HTMLElement, npcId: string): () => void
  render(): void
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
    const view: GuidePanelView = {
      cityId,
      cityName: cityMeta?.name ?? cityId,
      lang: cityMeta?.lang ?? 'de',
      level: opts.getLevel(),
      tab,
      diaryScope,
      query,
      suggestions: suggestedQuestions(opts.base, cityId, undefined, opts.getFlags(), 6),
      lastAnswer,
      diary: opts.getDiary(),
    }
    opts.container.innerHTML = renderGuidePanelHtml(view)
    opts.container.hidden = false
  }

  function askGuideQuery(rawQuery: string): GuideAnswer {
    syncCityChange()
    query = rawQuery.trim()
    const ans = askGuide(opts.base, opts.getCityId(), query, opts.getLevel(), opts.getFlags())
    lastAnswer = ans
    recordIfPresent(ans.diaryEntry)
    opts.onAskResult?.(ans)
    if (openState) render()
    return ans
  }

  function askNpcQuery(npcId: string, rawQuery: string): NpcAnswer {
    const ans = askNpc(
      opts.base,
      opts.getCityId(),
      npcId,
      rawQuery.trim(),
      opts.getLevel(),
      opts.getFlags(),
    )
    recordIfPresent(ans.diaryEntry)
    opts.onAskResult?.(ans)
    if (openState && tab === 'diario') render()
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

  function mountNpcAsk(el: HTMLElement, npcId: string): () => void {
    let npcQuery = ''
    let npcAnswer: NpcAnswer | null = null

    const paint = () => {
      const cityId = opts.getCityId()
      const cityMeta = opts.base.cities[cityId]
      const npc = opts.base.npcs[npcId]
      const view: NpcAskView = {
        npcId,
        npcName: npc?.name ?? npcId,
        npcTone: npc?.tone ?? 'local',
        lang: cityMeta?.lang ?? 'de',
        level: opts.getLevel(),
        query: npcQuery,
        suggestions: suggestedQuestions(opts.base, cityId, npcId, opts.getFlags(), 4),
        answer: npcAnswer,
      }
      el.innerHTML = renderNpcAskHtml(view)
    }

    const onClick = (ev: Event) => {
      const target = ev.target as HTMLElement | null
      const btn = target?.closest<HTMLElement>('button')
      if (!btn) return
      if (btn.dataset.npcSuggest) {
        npcQuery = btn.dataset.npcSuggest
        npcAnswer = askNpcQuery(npcId, npcQuery)
        paint()
        return
      }
      if (btn.dataset.npcGotoNpc || btn.dataset.npcGotoPlace || btn.dataset.npcGotoCity) {
        opts.onNavigate?.({
          npcId: btn.dataset.npcGotoNpc,
          place: btn.dataset.npcGotoPlace,
          city: btn.dataset.npcGotoCity,
        })
      }
    }

    const onSubmit = (ev: Event) => {
      const form = ev.target as HTMLFormElement | null
      if (!form || !form.dataset.npcAskForm) return
      ev.preventDefault()
      const input = form.querySelector<HTMLInputElement>('input[name="query"]')
      npcQuery = input?.value ?? ''
      npcAnswer = askNpcQuery(npcId, npcQuery)
      paint()
    }

    paint()
    if (typeof el.addEventListener === 'function') {
      el.addEventListener('click', onClick)
      el.addEventListener('submit', onSubmit)
    }
    return () => {
      if (typeof el.removeEventListener === 'function') {
        el.removeEventListener('click', onClick)
        el.removeEventListener('submit', onSubmit)
      }
      el.innerHTML = ''
    }
  }

  function open(nextTab?: GuideTab) {
    if (nextTab) tab = nextTab
    openState = true
    render()
  }

  function close() {
    openState = false
    render()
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
    askNpcQuery,
    resolveEntry,
    mountNpcAsk,
    render,
  }
}
