// Guia/FAQ flutuante + Diário de pistas (issue #7, regras 5 e 12).
// Consulta a MESMA base canônica determinística usada pelos NPCs (`src/core/conhecimento.ts`), sem IA paga.
import type { Game } from '../core/game.ts'
import { askGuide, canonicalIntents, type GuideAnswer, type KnowledgeDiaryClue } from '../core/conhecimento.ts'
import { diaryEntriesForCity, type DiaryEntryKind, type DiaryStore } from '../core/diario.ts'
import { esc } from './vocab.ts'

export type GuideTab = 'faq' | 'diario'

export interface GuideViewOpts {
  cityId: string
  cityName: string
  tab: GuideTab
  diary: DiaryStore
  query?: string
  answer?: GuideAnswer | null
  localNpcIds?: readonly string[]
  npcNames?: Record<string, string>
}

const KIND_LABEL: Record<DiaryEntryKind, string> = {
  pista: 'Pista',
  encaminhamento: 'Encaminhamento',
  profissao: 'Profissão',
  viagem: 'Viagem',
  descoberta: 'Descoberta',
}

const CITY_LABEL: Record<string, string> = {
  freiburg: 'Freiburg',
  strasbourg: 'Strasbourg',
}

/** Função pura: renderiza o painel de Guia/FAQ e Diário de pistas (testável sem navegador). */
export function renderGuideHtml(opts: GuideViewOpts): string {
  const { cityId, cityName, tab, diary, query = '', answer = null, localNpcIds = [], npcNames = {} } = opts
  const intents = canonicalIntents(cityId)
  const entries = diaryEntriesForCity(diary)
  const localSet = new Set(localNpcIds)
  const npcLabel = (id: string) => npcNames[id] ?? id

  const faqBody = (() => {
    const answerHtml = answer
      ? `<div class="guia-resposta ${answer.matched ? 'ok' : 'desconhecido'}" role="status">
          <p class="guia-resposta-kicker">${answer.matched ? 'Resposta canônica do Guia' : 'Fora da base canônica · sem invenção'}</p>
          <p>${esc(answer.answer)}</p>
          <div class="guia-resposta-acoes">
            ${answer.ownerNpcId && localSet.has(answer.ownerNpcId)
              ? `<button type="button" class="guia-ir alvo-toque" data-guia-goto-npc="${esc(answer.ownerNpcId)}">Ir até ${esc(answer.ownerNpcName ?? npcLabel(answer.ownerNpcId))}</button>`
              : ''}
            ${answer.diaryClue
              ? `<button type="button" class="guia-anotar alvo-toque" data-guia-save-clue="${esc(answer.diaryClue.id)}">Anotar no Diário</button>`
              : ''}
          </div>
        </div>`
      : ''

    const quickList = intents.map(i => `<button type="button" class="guia-faq-btn alvo-toque" data-guia-q="${esc(i.question)}">
        <span>${esc(i.question)}</span>
        ${i.targetPhrase ? `<small>${esc(i.targetPhrase)}</small>` : ''}
      </button>`).join('')

    return `<section class="guia-painel-faq" aria-label="Guia e perguntas frequentes">
      <p class="hint">Base canônica local (sem IA paga). O Guia e todos os moradores compartilham os mesmos fatos.</p>
      <form class="guia-form">
        <input name="q" value="${esc(query)}" placeholder="Pergunte sobre lugares, NPCs, trem ou idioma…" autocomplete="off" aria-label="Perguntar ao Guia">
        <button type="submit" class="alvo-toque">Buscar</button>
      </form>
      ${answerHtml}
      <h3>Perguntas frequentes em ${esc(cityName.split('·')[0].trim())}</h3>
      <div class="guia-faq-lista">${quickList}</div>
    </section>`
  })()

  const diaryBody = (() => {
    if (!entries.length) {
      return `<section class="guia-painel-diario" aria-label="Diário de pistas">
        <p class="hint">Seu Diário ainda está vazio. Pergunte fora de missão aos moradores, execute ações de profissão ou converse com o Herr Weber para anotar pistas e encaminhamentos aqui.</p>
      </section>`
    }
    const items = entries.map(e => {
      const targetNpc = e.referToNpcId && localSet.has(e.referToNpcId)
        ? e.referToNpcId
        : e.npcId && localSet.has(e.npcId)
          ? e.npcId
          : undefined
      return `<li class="diario-item kind-${esc(e.kind)}">
        <div class="diario-topo">
          <span class="diario-tag">${esc(KIND_LABEL[e.kind])}</span>
          <strong>${esc(e.title)}</strong>
          <small>${esc(CITY_LABEL[e.city] ?? e.city)}</small>
        </div>
        <p>${esc(e.summary)}</p>
        <div class="diario-acoes">
          ${targetNpc ? `<button type="button" class="guia-ir alvo-toque" data-guia-goto-npc="${esc(targetNpc)}">Ir até ${esc(npcLabel(targetNpc))}</button>` : ''}
          ${e.travelTo ? `<span class="diario-viagem">🚆 Motivo de viagem → ${esc(CITY_LABEL[e.travelTo] ?? e.travelTo)}</span>` : ''}
        </div>
      </li>`
    }).join('')

    return `<section class="guia-painel-diario" aria-label="Diário de pistas">
      <p class="hint">Pistas, encaminhamentos entre NPCs e motivos de viagem ficam salvos entre visitas.</p>
      <ul class="diario-lista">${items}</ul>
    </section>`
  })()

  return `<div class="card guia-card" role="dialog" aria-modal="false" aria-label="Guia e Diário de pistas">
    <button type="button" class="fechar alvo-toque" data-guia-action="close" aria-label="Fechar Guia e Diário">✕</button>
    <p class="missao-kicker">Guia flutuante · ${esc(cityName)}</p>
    <h2>Guia &amp; Diário</h2>
    <div class="guia-tabs" role="tablist" aria-label="Abas do Guia">
      <button type="button" role="tab" class="guia-tab alvo-toque${tab === 'faq' ? ' on' : ''}" data-guia-tab="faq" aria-selected="${tab === 'faq'}">Guia / FAQ</button>
      <button type="button" role="tab" class="guia-tab alvo-toque${tab === 'diario' ? ' on' : ''}" data-guia-tab="diario" aria-selected="${tab === 'diario'}">Diário (${entries.length})</button>
    </div>
    ${tab === 'faq' ? faqBody : diaryBody}
  </div>`
}

export interface GuideControllerDeps {
  container: HTMLElement
  getGame(): Game | null
  onGotoNpc(npcId: string): void
  onRecordClue?(clue: KnowledgeDiaryClue): void
}

export interface GuideController {
  open(tab?: GuideTab): void
  close(): void
  isOpen(): boolean
  refresh(): void
}

export function createGuideController(deps: GuideControllerDeps): GuideController {
  let openState = false
  let tab: GuideTab = 'faq'
  let query = ''
  let answer: GuideAnswer | null = null

  function npcInfo(g: Game) {
    const localNpcIds = [
      ...(g.city.lostItem ? ['lena'] : []),
      ...g.city.npcs.filter(n => n.node).map(n => n.id),
    ]
    const npcNames: Record<string, string> = {}
    if (g.city.lostItem) npcNames.lena = g.city.speakers.lena ?? 'Lena'
    for (const n of g.city.npcs) npcNames[n.id] = g.city.speakers[n.who] ?? n.id
    return { localNpcIds, npcNames }
  }

  function paint() {
    const g = deps.getGame()
    if (!openState || !g) {
      deps.container.hidden = true
      deps.container.innerHTML = ''
      return
    }
    const { localNpcIds, npcNames } = npcInfo(g)
    deps.container.innerHTML = renderGuideHtml({
      cityId: g.city.id,
      cityName: g.city.name,
      tab,
      diary: g.state.diary,
      query,
      answer,
      localNpcIds,
      npcNames,
    })
    deps.container.hidden = false

    deps.container.querySelector<HTMLButtonElement>('[data-guia-action="close"]')?.addEventListener('click', close)
    deps.container.querySelectorAll<HTMLButtonElement>('[data-guia-tab]').forEach(b => {
      b.onclick = () => {
        tab = (b.dataset.guiaTab as GuideTab) || 'faq'
        paint()
      }
    })
    deps.container.querySelector<HTMLFormElement>('.guia-form')?.addEventListener('submit', e => {
      e.preventDefault()
      const input = deps.container.querySelector<HTMLInputElement>('.guia-form input[name="q"]')
      query = input?.value.trim() ?? ''
      answer = query ? askGuide(query, g.city.id) : null
      paint()
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-guia-q]').forEach(b => {
      b.onclick = () => {
        query = b.dataset.guiaQ ?? ''
        answer = askGuide(query, g.city.id)
        paint()
      }
    })
    deps.container.querySelector<HTMLButtonElement>('[data-guia-save-clue]')?.addEventListener('click', () => {
      if (answer?.diaryClue) {
        deps.onRecordClue?.(answer.diaryClue)
        tab = 'diario'
        paint()
      }
    })
    deps.container.querySelectorAll<HTMLButtonElement>('[data-guia-goto-npc]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.guiaGotoNpc
        if (!id) return
        close()
        deps.onGotoNpc(id)
      }
    })
  }

  function open(nextTab?: GuideTab) {
    if (nextTab) tab = nextTab
    openState = true
    paint()
  }

  function close() {
    openState = false
    paint()
  }

  return {
    open,
    close,
    isOpen: () => openState && !deps.container.hidden,
    refresh: () => { if (openState) paint() },
  }
}
