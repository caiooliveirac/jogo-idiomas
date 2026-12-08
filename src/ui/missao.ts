// Quadro Não Linear da Cidade + Cartões de Missão (issues #3, #25 e #28).
// Permite escolher livremente entre todas as opções simultâneas da cidade (por interesse, habilidade ou NPC),
// mantendo previsão antes da quest e evidência real depois (XP do personagem ≠ proficiência do idioma).
import { atividadeEmAndamento, has, type Game } from '../core/game.ts'
import type { Level, Word } from '../core/types.ts'
import { npcProgress } from '../core/storylets.ts'
import {
  LANG_SKILLS,
  SKILL_SHORT,
  cityNpcStatuses,
  computePedagogicalReward,
  evidenceGroups,
  challengeForecast,
  isChallengeDone,
  langDisplayName,
  type ChallengeDef,
  type ChoiceReason,
  type LangSkill,
  type NpcChoiceStatus,
  type QuestEvidence,
} from './pedagogia-bridge.ts'
import type { Assist } from '../core/pedagogia.ts'
import { esc, renderVocabText } from './vocab.ts'

const ASSIST_LABEL: Record<Assist, string> = {
  nenhuma: '', glosa: 'tradução aberta', devagar: 'áudio mais devagar', repetir: 'pedido de repetição',
  painel: 'consulta no painel', seta: 'seta', 'escolha-guiada': 'escolha guiada',
}

const INTEREST_PT: Record<string, string> = {
  historia: 'História',
  amizade: 'Amizade',
  cidade: 'Cidade',
  gastronomia: 'Gastronomia',
  'gastronomia-local': 'Gastronomia',
  cotidiano: 'Cotidiano',
  artesanato: 'Artesanato',
  oficina: 'Oficina',
  arquitetura: 'Arquitetura',
  comercio: 'Comércio',
  feira: 'Feira',
  investigacao: 'Investigação',
  viagem: 'Viagem',
  livros: 'Livros',
  cultura: 'Cultura',
  musica: 'Música',
  orientacao: 'Orientação',
}

export type CityBoardFilterMode = 'todos' | 'interesse' | 'habilidade' | 'npc'

/** Lote inicial do Quadro da Cidade (contrato narrativa-estado: 6–7 opções simultâneas). */
export const CITY_BOARD_PAGE_SIZE = 6

/** Texto compacto do selo de novidade no botão de Missões (vazio quando não há novidades). */
export function missionBadgeText(count: number): string {
  if (count <= 0) return ''
  return count > 9 ? '9+' : String(count)
}

export interface CityBoardOpts {
  game: Game
  filterMode?: CityBoardFilterMode
  filterValue?: string
  highlightedChallengeIds?: ReadonlySet<string>
  /** Quantas opções exibir neste lote (padrão: CITY_BOARD_PAGE_SIZE). */
  visibleCount?: number
  ordersHtml?: string
  discoveriesHtml?: string
}

interface BoardOption {
  npcId: string
  npcName: string
  role?: string
  title: string
  summary: string
  challenge?: ChallengeDef
  interests: string[]
  interestLabels: Record<string, string>
  skills: LangSkill[]
  forecast: Partial<Record<LangSkill, number>>
  status: 'disponivel' | 'em-andamento' | 'concluido'
  ready: boolean
  affinity: number
  priceDelta: number
  tags: string[]
  clues: string[]
  focused: boolean
}

const BOARD_STATUS_LABEL: Record<BoardOption['status'], string> = {
  disponivel: 'Disponível',
  'em-andamento': 'Em andamento',
  concluido: 'Concluído',
}

function buildCityBoardOptions(g: Game): BoardOption[] {
  const s = g.state
  const statuses = cityNpcStatuses(g)
  const challenges = g.city.challenges ?? []
  const storylets = g.city.storylets ?? []

  return statuses.map(st => {
    const npcStories = storylets.filter(x => x.npcId === st.npcId)
    const prog = npcProgress(s, g.city, st.npcId)
    const primaryStory = prog.activeStorylet ?? npcStories[0]
    const ch = prog.activeStorylet
      ? challenges.find(c => c.id === prog.activeStorylet?.challengeId)
      : (st.challengeId ? challenges.find(c => c.id === st.challengeId) : undefined)
        ?? challenges.find(c => c.contexto.npc === st.npcId)

    const interestLabels: Record<string, string> = {}
    const interests: string[] = []
    const addInterest = (id: string, label?: string) => {
      const clean = id.replace(/^interesse:/, '').trim().toLowerCase()
      if (!clean) return
      if (!interests.includes(clean)) interests.push(clean)
      if (label && !interestLabels[clean]) interestLabels[clean] = label
    }
    for (const raw of primaryStory?.interests ?? []) addInterest(raw, INTEREST_PT[raw])
    if (ch?.interesse) addInterest(ch.interesse.id, ch.interesse.titulo)
    if (!interests.length) addInterest('cidade', 'Exploração')

    const fc: Partial<Record<LangSkill, number>> = ch ? challengeForecast(ch, s.level).porSkill : {}
    const skillSet = new Set<LangSkill>()
    for (const sk of primaryStory?.skills ?? []) skillSet.add(sk)
    for (const sk of LANG_SKILLS) if ((fc[sk] ?? 0) > 0) skillSet.add(sk)
    if (!skillSet.size) skillSet.add('leitura')
    const skills = LANG_SKILLS.filter(sk => skillSet.has(sk))
    const forecast: Partial<Record<LangSkill, number>> = Object.keys(fc).length
      ? fc
      : Object.fromEntries(skills.map(sk => [sk, 1]))

    const mem = s.npcMemory[st.npcId]
    const hasProgress = Boolean(
      (mem && (mem.interactions > 0 || mem.affinity > 0 || mem.tags.length > 0 || mem.clues.length > 0)) ||
      atividadeEmAndamento(g, st.npcId),
    )
    const status: BoardOption['status'] = st.done ? 'concluido' : hasProgress ? 'em-andamento' : 'disponivel'

    return {
      npcId: st.npcId,
      npcName: st.name,
      role: st.role ?? ch?.interesse?.titulo,
      title: primaryStory?.title ?? ch?.titulo ?? st.name,
      summary: primaryStory?.summary ?? st.summary ?? ch?.mecanismo ?? '',
      challenge: ch,
      interests,
      interestLabels,
      skills,
      forecast,
      status,
      ready: Boolean(st.available && (!st.done || prog.activeStorylet || (ch && !isChallengeDone(ch, s.flags)))),
      affinity: st.affinity,
      priceDelta: st.priceDelta,
      tags: prog.tags,
      clues: prog.clues,
      focused: st.focused,
    }
  })
}

function matchesBoardFilter(item: BoardOption, mode: CityBoardFilterMode, value?: string): boolean {
  if (mode === 'todos' || !value) return true
  if (mode === 'interesse') return item.interests.includes(value)
  if (mode === 'habilidade') return item.skills.includes(value as LangSkill)
  if (mode === 'npc') return item.npcId === value
  return true
}

/**
 * Função pura: renderiza o Quadro Não Linear da Cidade com filtros rápidos
 * (Todos, Por interesse, Por habilidade, Por NPC), progresso/memória por morador,
 * oportunidades por habilidade e botão "Ir até <NPC>" sem trancar nada por CEFR.
 */
export function renderCityBoardHtml(opts: CityBoardOpts): string {
  const { game: g, filterMode = 'todos', filterValue = '', highlightedChallengeIds = new Set<string>() } = opts
  const all = buildCityBoardOptions(g)
  const openNow = all.filter(x => x.ready).length
  const langName = langDisplayName(g.city.lang)
  const labelMap: Record<string, string> = { ...INTEREST_PT }
  for (const item of all) Object.assign(labelMap, item.interestLabels)
  const spots = (g.city.spots ?? []).filter(sp =>
    sp.entries.some(e => has(g.state, e.if)) || Boolean(sp.doneFlag && g.state.flags.includes(sp.doneFlag)),
  ).map(sp => {
    const challenge = g.city.challenges?.find(c => c.contexto.npc === sp.id)
    const interest = challenge?.interesse?.id.replace(/^interesse:/, '')
    if (interest && challenge?.interesse) labelMap[interest] = challenge.interesse.titulo
    const skills: Partial<Record<LangSkill, number>> = challenge ? challengeForecast(challenge, g.state.level).porSkill : {}
    return { sp, challenge, interest, skills }
  })

  const subFilterChips = (() => {
    if (filterMode === 'interesse') {
      const interests = [...new Set([...all.flatMap(x => x.interests), ...spots.flatMap(x => x.interest ? [x.interest] : [])])]
      return `<div class="quadro-subfiltros" role="group" aria-label="Filtrar por interesse">${interests.map(id =>
        `<button type="button" class="quadro-chip alvo-toque${filterValue === id ? ' on' : ''}" data-board-value="${esc(id)}" aria-pressed="${filterValue === id}">${esc(labelMap[id] ?? id)}</button>`).join('')}</div>`
    }
    if (filterMode === 'habilidade') {
      const skills = LANG_SKILLS.filter(sk => all.some(x => x.skills.includes(sk)) || spots.some(x => (x.skills[sk] ?? 0) > 0))
      return `<div class="quadro-subfiltros" role="group" aria-label="Filtrar por habilidade">${skills.map(sk =>
        `<button type="button" class="quadro-chip alvo-toque${filterValue === sk ? ' on' : ''}" data-board-value="${esc(sk)}" aria-pressed="${filterValue === sk}">${esc(SKILL_SHORT[sk])}</button>`).join('')}</div>`
    }
    if (filterMode === 'npc') {
      return `<div class="quadro-subfiltros" role="group" aria-label="Filtrar por morador">${all.map(item =>
        `<button type="button" class="quadro-chip alvo-toque${filterValue === item.npcId ? ' on' : ''}" data-board-value="${esc(item.npcId)}" aria-pressed="${filterValue === item.npcId}">${esc(item.npcName)}</button>`).join('')}</div>`
    }
    return ''
  })()

  const filtered = all.filter(item => matchesBoardFilter(item, filterMode, filterValue))
  const priorityRank = (item: BoardOption): number => {
    const highlighted = Boolean(item.challenge && highlightedChallengeIds.has(item.challenge.id))
    if (item.focused) return 0
    if (item.status === 'em-andamento') return 1
    if (highlighted && item.status !== 'concluido') return 2
    if (item.status === 'disponivel' && item.ready) return 3
    if (item.status === 'disponivel') return 4
    return 5
  }
  const ordered = [...filtered].sort((a, b) => priorityRank(a) - priorityRank(b))
  const filteredSpots = spots.filter(({ sp, interest, skills }) => !filterValue || filterMode === 'todos' ||
    (filterMode === 'npc' && sp.speaker === filterValue) ||
    (filterMode === 'interesse' && interest === filterValue) ||
    (filterMode === 'habilidade' && (skills[filterValue as LangSkill] ?? 0) > 0),
  )
  const limit = Math.max(1, Math.floor(opts.visibleCount ?? CITY_BOARD_PAGE_SIZE))
  // Reserve um lugar à exploração; os demais pontos entram na mesma paginação,
  // em vez de aparecerem todos depois dos seis moradores.
  const initialLimit = CITY_BOARD_PAGE_SIZE + (filteredSpots.length ? 1 : 0)
  const capacity = limit === CITY_BOARD_PAGE_SIZE ? initialLimit : limit
  const visible = ordered.slice(0, Math.max(0, capacity - (filteredSpots.length ? 1 : 0)))
  const visibleSpots = filteredSpots.slice(0, capacity - visible.length)
  const total = ordered.length + filteredSpots.length
  const displayed = visible.length + visibleSpots.length
  const remaining = total - displayed
  const cards = visible.map(item => {
    const highlighted = Boolean(item.challenge && highlightedChallengeIds.has(item.challenge.id))
    const dots = formatForecastDots(item.forecast)
    const affTxt = item.affinity > 0 ? ` · ♥${item.affinity}` : ''
    const discTxt = item.priceDelta < 0 ? ' · desconto ativo' : ''
    const statusText = `${BOARD_STATUS_LABEL[item.status]}${affTxt}${discTxt}`
    const memoryMeta = item.tags.length || item.clues.length
      ? `<p class="quadro-progresso"><small>${esc([
        ...item.tags.map(t => `memória: ${t}`),
        ...item.clues.map(c => `pista: ${c}`),
      ].join(' · '))}</small></p>`
      : ''

    return `<article class="quadro-opcao status-${esc(item.status)}${highlighted ? ' destaque' : ''}${item.focused ? ' foco' : ''}" data-npc="${esc(item.npcId)}">
      <div class="quadro-opcao-topo">
        <div>
          <h3>${esc(item.title)}</h3>
          <p class="quadro-npc-meta"><strong>${esc(item.npcName)}</strong>${item.role ? ` · ${esc(item.role)}` : ''}</p>
        </div>
        <span class="quadro-status ${esc(item.status)}">${esc(statusText)}</span>
      </div>
      <p class="quadro-resumo">${esc(item.summary)}</p>
      <p class="quadro-oportunidades" aria-label="${esc(dots.aria)}"><small><strong>Habilidades:</strong> ${esc(dots.text)}</small></p>
      ${memoryMeta}
      <div class="quadro-acoes">
        <button type="button" class="missao-ir alvo-toque" data-board-goto="${esc(item.npcId)}" data-missao-action="focus-npc" data-npc="${esc(item.npcId)}">${item.focused ? 'Seguindo até ' : 'Ir até '}${esc(item.npcName)}</button>
        ${item.challenge ? `<button type="button" class="missao-sec alvo-toque" data-board-preview="${esc(item.challenge.id)}">Ver previsão</button>` : ''}
      </div>
    </article>`
  }).join('')

  // Uma entrada de exploração, não um segundo morador: permite encontrar o
  // bis mesmo na exploração livre (sem objetivo dirigido pelo motor).
  const spotCards = visibleSpots.map(({ sp, challenge }) => {
    const done = sp.doneFlag && g.state.flags.includes(sp.doneFlag)
    return `<article class="quadro-opcao" data-spot="${esc(sp.id)}">
      <h3>${esc(challenge?.titulo ?? sp.label)}</h3>
      <p class="quadro-npc-meta">Ponto de exploração · ${esc(sp.label)} · ${done ? 'Concluído' : 'Disponível'}</p>
      <div class="quadro-acoes">
        <button type="button" class="missao-ir alvo-toque" data-board-goto="${esc(sp.id)}">Ir até ${esc(sp.label)}</button>
        ${challenge ? `<button type="button" class="missao-sec alvo-toque" data-board-preview="${esc(challenge.id)}">Ver previsão</button>` : ''}
      </div>
    </article>`
  }).join('')

  const paginationHtml = total > initialLimit
    ? (remaining > 0
      ? `<div class="quadro-paginacao" role="region" aria-label="Mais opções do quadro">
          <span class="quadro-contagem">Mostrando ${displayed} de ${total} opções</span>
          <button type="button" class="missao-sec alvo-toque" data-board-more="${Math.min(total, displayed + CITY_BOARD_PAGE_SIZE)}">Mostrar mais (+${Math.min(CITY_BOARD_PAGE_SIZE, remaining)})</button>
          ${remaining > CITY_BOARD_PAGE_SIZE ? `<button type="button" class="missao-sec alvo-toque" data-board-more="${total}">Ver todas (${total})</button>` : ''}
        </div>`
      : `<div class="quadro-paginacao" role="region" aria-label="Opções do quadro">
          <span class="quadro-contagem">Mostrando todas as ${total} opções</span>
          <button type="button" class="missao-sec alvo-toque" data-board-more="${CITY_BOARD_PAGE_SIZE}">Mostrar menos</button>
        </div>`)
    : ''

  return `<div class="card quadro-card" role="dialog" aria-modal="false" aria-label="${esc(`Quadro da Cidade: ${g.city.name}`)}">
    <button type="button" class="fechar alvo-toque" data-missao-action="close" aria-label="Fechar quadro da cidade">✕</button>
    <p class="missao-kicker">Quadro da Cidade · escolha livre em ${esc(langName)} (${esc(g.state.level)})</p>
    <h2>${esc(g.city.name)} <small>(${openNow} ${openNow === 1 ? 'opção aberta agora' : 'opções abertas agora'})</small></h2>
    <p class="missao-separacao"><strong>Sem história linear:</strong> escolha qualquer morador por interesse ou habilidade — nada fica trancado pelo nível.</p>
    <div class="quadro-filtros" role="tablist" aria-label="Filtros do quadro da cidade">
      <button type="button" class="quadro-chip alvo-toque${filterMode === 'todos' ? ' on' : ''}" data-board-mode="todos" aria-selected="${filterMode === 'todos'}">Todos (${all.length + spots.length})</button>
      <button type="button" class="quadro-chip alvo-toque${filterMode === 'interesse' ? ' on' : ''}" data-board-mode="interesse" aria-selected="${filterMode === 'interesse'}">Por interesse</button>
      <button type="button" class="quadro-chip alvo-toque${filterMode === 'habilidade' ? ' on' : ''}" data-board-mode="habilidade" aria-selected="${filterMode === 'habilidade'}">Por habilidade</button>
      <button type="button" class="quadro-chip alvo-toque${filterMode === 'npc' ? ' on' : ''}" data-board-mode="npc" aria-selected="${filterMode === 'npc'}">Por NPC</button>
    </div>
    ${subFilterChips}
    <div class="quadro-grid">${cards || (spotCards ? '' : '<p class="hint">Nenhuma opção corresponde a este filtro. Toque em "Todos" para ver a praça inteira.</p>')}</div>
    ${spotCards ? `<h3>Pontos de exploração</h3><div class="quadro-grid">${spotCards}</div>` : ''}
    ${paginationHtml}
    <div class="missao-acoes">
      <button type="button" class="missao-sec alvo-toque" data-missao-action="close">Explorar livremente</button>
    </div>
    ${opts.ordersHtml ? `<details><summary class="alvo-toque">Mais encomendas</summary>${opts.ordersHtml}</details>` : ''}
    ${opts.discoveriesHtml ? `<details><summary class="alvo-toque">Mais descobertas</summary>${opts.discoveriesHtml}</details>` : ''}
  </div>`
}

/** Formata a previsão em bolinhas fáceis de ler em uma olhada (ex.: "Escuta ●●○ · Leitura ●○○"). */
export function formatForecastDots(forecast: Partial<Record<LangSkill, number>>): { text: string; aria: string } {
  const entries = LANG_SKILLS
    .filter(sk => (forecast[sk] ?? 0) > 0)
    .map(sk => [sk, Math.min(3, forecast[sk]!)] as const)
    .sort((a, b) => b[1] - a[1])

  const text = entries
    .map(([sk, n]) => `${SKILL_SHORT[sk]} ${'●'.repeat(n)}${'○'.repeat(3 - n)}`)
    .join(' · ')

  const aria = entries.length
    ? `Previsão de oportunidades: ${entries.map(([sk, n]) => `${SKILL_SHORT[sk]} ${n} de 3`).join(', ')}`
    : 'Sem previsão de oportunidades'

  return { text, aria }
}

export interface ForecastDestination {
  to: string
  name: string
  country?: string
  minutes?: number
  price?: number
}

export interface ForecastCardOpts {
  challenge: ChallengeDef
  level: Level
  lexicon: readonly Word[]
  reason: ChoiceReason
  highlighted: boolean
  priorityLabels?: readonly string[]
  allChallenges?: readonly ChallengeDef[]
  doneFlags?: readonly string[]
  /** Progresso simultâneo por NPC na cidade atual (escolha livre, sem história linear). */
  npcStatuses?: readonly NpcChoiceStatus[]
  activeNpcFocus?: string | null
  cityName?: string
  destinations?: readonly ForecastDestination[]
  ordersHtml?: string
  discoveriesHtml?: string
}

/**
 * Função pura: devolve o HTML do cartão exibido ANTES da quest com previsão por habilidade,
 * motivo de escolha (interesse ou habilidade a fortalecer), progresso por NPC e palavras tocáveis.
 */
export function renderForecastCard(opts: ForecastCardOpts): string {
  const {
    challenge, level, lexicon, reason, highlighted,
    priorityLabels = [], allChallenges = [], doneFlags = [],
    npcStatuses = [], activeNpcFocus = null, cityName, destinations = [], ordersHtml = '', discoveriesHtml = '',
  } = opts
  const fc = challengeForecast(challenge, level)
  const dots = formatForecastDots(fc.porSkill)
  const modalityLabel = challenge.modalidade === 'leitura-identificar' ? 'Leitura + ação'
    : challenge.modalidade === 'fala-livre' ? 'Produção livre (texto / voz)' : 'Diálogo guiado'
  const done = isChallengeDone(challenge, doneFlags)
  const allDone = allChallenges.length > 0 && allChallenges.every(c => isChallengeDone(c, doneFlags))
  const nextPending = allChallenges.find(c => !isChallengeDone(c, doneFlags))
  const aguardando = challenge.aguardando ?? null
  const missaoAguardando = aguardando && !doneFlags.includes(aguardando.flag)
  const langName = langDisplayName(challenge.lang)
  const currentNpc = npcStatuses.find(n => n.npcId === challenge.contexto.npc)
  const shortCityName = cityName ? cityName.split('·')[0].trim() : ''
  const firstDest = destinations[0]
  const firstDestShort = firstDest ? firstDest.name.split('·')[0].trim() : ''

  const narrativeHtml = renderVocabText((challenge.contexto.cena ?? ''), lexicon, {
    context: (challenge.contexto.cena ?? ''),
    source: `missao:${challenge.id}`,
  })

  const switcher = allChallenges.length > 1
    ? `<div class="missao-lista" role="tablist" aria-label="Missões disponíveis nesta cidade">${allChallenges.map(c => {
      const chDone = isChallengeDone(c, doneFlags)
      const active = c.id === challenge.id
      const npcInfo = npcStatuses.find(n => n.npcId === c.contexto.npc)
      const aff = npcInfo && npcInfo.affinity > 0 ? ` ♥${npcInfo.affinity}` : ''
      return `<button type="button" class="missao-tab alvo-toque${active ? ' on' : ''}${chDone ? ' feita' : ''}" data-missao-action="select" data-challenge="${esc(c.id)}" aria-pressed="${active}">${chDone ? '✓ ' : ''}${esc(c.titulo)}${esc(aff)}</button>`
    }).join('')}</div>`
    : ''

  const npcBoard = npcStatuses.length
    ? `<section class="missao-npcs" aria-label="Escolha livre por morador">
        <h3>Moradores disponíveis agora <small>escolha em qualquer ordem</small></h3>
        <div class="npc-grade">${npcStatuses.map(n => {
          const isFocus = n.focused || activeNpcFocus === n.npcId
          const statusTxt = n.done ? 'Concluído' : 'Em aberto'
          const affTxt = n.affinity > 0 ? ` · ♥${n.affinity}` : ''
          const discTxt = n.priceDelta < 0 ? ' · desconto ativo' : ''
          const meta = `${statusTxt}${affTxt}${discTxt}`
          return `<div class="npc-card${n.done ? ' feita' : ''}${isFocus ? ' foco' : ''}">
            <div class="npc-topo">
              <strong>${esc(n.name)}</strong>
              <span class="npc-status">${esc(meta)}</span>
            </div>
            ${n.role ? `<small class="npc-papel">${esc(n.role)}</small>` : ''}
            ${n.summary ? `<p class="npc-resumo">${esc(n.summary)}</p>` : ''}
            <button type="button" class="npc-ir alvo-toque" data-missao-action="focus-npc" data-npc="${esc(n.npcId)}"${n.challengeId ? ` data-challenge="${esc(n.challengeId)}"` : ''}>${isFocus ? 'Seguindo até ' : 'Ir até '}${esc(n.name)}</button>
          </div>`
        }).join('')}</div>
      </section>`
    : ''

  const highlightHtml = highlighted && !done
    ? `<p class="missao-destaque">★ Combina com sua prioridade${priorityLabels.length ? `: ${esc(priorityLabels.join(', '))}` : ''}</p>`
    : ''

  const cityDoneHtml = allDone
    ? `<div class="missao-concluida">
        <strong>Todas as missões${shortCityName ? ` de ${esc(shortCityName)}` : ' desta cidade'} concluídas!</strong>
        <p>Escolha qualquer aventura acima para ver evidências, siga para a estação${firstDestShort ? ` (${esc(firstDestShort)})` : ''} ou inicie uma nova visita.</p>
      </div>`
    : ''

  const kicker = allDone
    ? `Cidade concluída · ${modalityLabel}`
    : done
      ? `Missão concluída · ${modalityLabel}`
      : `Escolha livre · ${modalityLabel}`

  let actionsHtml: string
  if (allDone) {
    actionsHtml = `
      ${firstDest ? `<button type="button" class="missao-ir alvo-toque" data-missao-action="station">Seguir para a estação (${esc(firstDestShort)})</button>` : ''}
      <button type="button" class="${firstDest ? 'missao-sec' : 'missao-ir'} alvo-toque" data-missao-action="evidence" data-challenge="${esc(challenge.id)}">Ver evidências</button>
      <button type="button" class="missao-sec alvo-toque" data-missao-action="new-visit">Nova visita (rejogar)</button>
      <button type="button" class="missao-sec alvo-toque" data-missao-action="close">Explorar livremente</button>`
  } else if (done) {
    actionsHtml = `
      <button type="button" class="missao-ir alvo-toque" data-missao-action="evidence" data-challenge="${esc(challenge.id)}">Ver evidências</button>
      ${currentNpc?.available ? `<button type="button" class="missao-sec alvo-toque" data-missao-action="focus-npc" data-npc="${esc(currentNpc.npcId)}" data-challenge="${esc(challenge.id)}">Conversar novamente com ${esc(currentNpc.name)}</button>` : ''}
      ${nextPending ? `<button type="button" class="missao-sec alvo-toque" data-missao-action="select" data-challenge="${esc(nextPending.id)}">Próxima: ${esc(nextPending.titulo)}</button>` : ''}
      <button type="button" class="missao-sec alvo-toque" data-missao-action="close">Explorar livremente</button>`
  } else if (missaoAguardando) {
    actionsHtml = `
      <p class="hint">${esc(aguardando.texto)}</p>
      <button type="button" class="missao-sec alvo-toque" data-missao-action="close">Explorar livremente</button>`
  } else {
    actionsHtml = `
      <button type="button" class="missao-ir alvo-toque" data-missao-action="start" data-challenge="${esc(challenge.id)}"${challenge.contexto.npc ? ` data-npc="${esc(challenge.contexto.npc)}"` : ''}>Ir para esta missão</button>
      <button type="button" class="missao-sec alvo-toque" data-missao-action="close">Explorar livremente</button>`
  }

  return `<div class="card missao-card" role="dialog" aria-modal="false" aria-label="${esc(`Previsão da missão: ${challenge.titulo}`)}">
    <button type="button" class="fechar alvo-toque" data-missao-action="close" aria-label="Fechar cartão da missão">✕</button>
    <p class="missao-kicker">${esc(kicker)}</p>
    ${cityDoneHtml}
    ${switcher}
    ${highlightHtml}
    <h2>${done ? '✓ ' : ''}${esc(challenge.titulo)}</h2>
    <p class="missao-previsao" aria-label="${esc(dots.aria)}"><strong>Oportunidades:</strong> ${esc(dots.text)}</p>
    <p class="missao-texto">${narrativeHtml}</p>
    <div class="missao-motivos" role="group" aria-label="Motivo de escolha da missão">
      <button type="button" class="motivo-btn alvo-toque${reason === 'interesse' ? ' on' : ''}" data-missao-action="reason" data-reason="interesse" aria-pressed="${reason === 'interesse'}">
        <b>Escolher por interesse</b>
        <small>${esc(challenge.interesse?.detalhe ?? '')}</small>
      </button>
      <button type="button" class="motivo-btn alvo-toque${reason === 'habilidade' ? ' on' : ''}" data-missao-action="reason" data-reason="habilidade" aria-pressed="${reason === 'habilidade'}">
        <b>Fortalecer habilidade</b>
        <small>${esc(fc.principais.map(s => SKILL_SHORT[s]).join(", "))}</small>
      </button>
    </div>
    <div class="missao-acoes">${actionsHtml}</div>
    ${npcBoard}
    <details class="missao-mais"><summary>Como conta e encomendas</summary>
    <p class="missao-mecanismo"><small>${esc(challenge.mecanismo)} ${esc(challenge.porNivel[level].suporte + " " + challenge.porNivel[level].complexidade)}</small></p>
    <p class="missao-separacao"><strong>XP é do personagem · evidência é do idioma:</strong> concluir dá XP de RPG, mas o seu ${esc(langName)} só avança pelo que você demonstrar na prática.</p>
    ${ordersHtml}
    ${discoveriesHtml}
    <p class="hint">Todas as missões continuam abertas — nenhuma aventura fica trancada pelo nível.</p>
    </details>
  </div>`
}

export interface EvidenceCardOpts {
  challenge: ChallengeDef
  evidence: QuestEvidence
  lexicon: readonly Word[]
  nextChallenge?: ChallengeDef
  standalone?: boolean
}

/**
 * Função pura: devolve o HTML do resumo de evidências AO FIM de uma missão/desafio.
 * Separa explicitamente: demonstrado sem ajuda, feito com ajuda, palavras salvas,
 * recompensa pedagógica baseada em evidência real e a distinção entre XP (personagem) e evidência (idioma).
 */
export function renderEvidenceCard(opts: EvidenceCardOpts): string {
  const { challenge, evidence, lexicon, nextChallenge, standalone = true } = opts
  const reward = computePedagogicalReward(evidence)
  const { unassisted, assisted } = evidenceGroups(evidence)
  const langName = langDisplayName(evidence.lang)

  const unassistedRows = unassisted.length
    ? unassisted.map(item => `<li><span class="ev-tag ok">${esc(SKILL_SHORT[item.skill])}</span> ${renderVocabText(item.detalhe ?? "", lexicon, { context: item.detalhe ?? "", source: `evidencia:${challenge.id}` })}</li>`).join('')
    : '<li class="ev-vazio">Nenhuma evidência sem ajuda registrada ainda (usou apoio ou não houve turno autônomo).</li>'

  const assistedRows = assisted.length
    ? assisted.map(item => `<li><span class="ev-tag ajuda">${esc(SKILL_SHORT[item.skill])}</span> ${renderVocabText(item.detalhe ?? "", lexicon, { context: item.detalhe ?? "", source: `evidencia:${challenge.id}` })}${` <small>(${esc([...item.assists.map(a => ASSIST_LABEL[a]).filter(Boolean), ...(!item.firstTry ? ['tentativa extra'] : []), ...(!item.ok ? ['resposta incorreta'] : [])].join(', ') || 'exposição')})</small>`}</li>`).join('')
    : '<li class="ev-vazio">Nenhuma resposta com apoio ou tentativa extra registrada.</li>'

  const savedRows = evidence.savedWords.length
    ? evidence.savedWords.map(w => `<li><b>${renderVocabText(w.term, lexicon, { source: `evidencia:${challenge.id}` })}</b></li>`).join('')
    : '<li class="ev-vazio">Nenhuma palavra salva neste desafio. Toque em qualquer palavra das falas para salvar.</li>'

  const reasonTxt = evidence.reason === 'habilidade'
    ? 'Escolhida para fortalecer habilidade'
    : 'Escolhida por interesse na história'

  const footer = standalone
    ? `<div class="missao-acoes">
        ${nextChallenge ? `<button type="button" class="missao-ir alvo-toque" data-missao-action="preview" data-challenge="${esc(nextChallenge.id)}">Ver previsão: ${esc(nextChallenge.titulo)}</button>` : ''}
        <button type="button" class="missao-sec alvo-toque" data-missao-action="board">Ver missões</button>
        <button type="button" class="missao-sec alvo-toque" data-missao-action="close">Continuar na praça</button>
      </div>`
    : ''

  return `<div class="${standalone ? 'card ' : ''}evidencia-card"${standalone ? ` role="dialog" aria-modal="false" aria-label="${esc(`Resumo de evidências: ${challenge.titulo}`)}"` : ''}>
    ${standalone ? '<button type="button" class="fechar alvo-toque" data-missao-action="close" aria-label="Fechar resumo de evidências">✕</button>' : ''}
    <p class="missao-kicker">Evidências do desafio · ${esc(reasonTxt)}</p>
    <h2>${esc(challenge.titulo)}</h2>
    <div class="ev-recompensa">
      <strong>${esc(reward.headline)}</strong>
      <p>${esc(reward.detail)}</p>
    </div>
    <p class="missao-separacao"><strong>XP é do personagem · evidência é do idioma:</strong> o XP ganho sobe seu nível de RPG; o resumo abaixo mede o que foi observado no seu ${esc(langName)}.</p>
    <div class="ev-blocos">
      <section aria-label="Demonstrado sem ajuda">
        <h3>Demonstrado sem ajuda <small>(${unassisted.length})</small></h3>
        <ul class="ev-lista">${unassistedRows}</ul>
      </section>
      <section aria-label="Com ajuda">
        <h3>Com ajuda ou tentativa extra <small>(${assisted.length} · conta como exposição)</small></h3>
        <ul class="ev-lista">${assistedRows}</ul>
      </section>
      <section aria-label="Palavras salvas">
        <h3>Palavras salvas <small>(${evidence.savedWords.length})</small></h3>
        <ul class="ev-lista ev-salvas">${savedRows}</ul>
      </section>
    </div>
    ${footer}
  </div>`
}

/** Resumo consolidado das evidências da sessão para o cartão final (`#fim`). */
export function renderSessionEvidenceSummary(
  evidences: readonly QuestEvidence[],
  lang: string,
  allSaved: readonly { term: string; pt: string }[],
  lexicon: readonly Word[] = [],
): string {
  const unassisted = evidences.filter(e => e.lang === lang).flatMap(e => evidenceGroups(e).unassisted)
  const assisted = evidences.filter(e => e.lang === lang).flatMap(e => evidenceGroups(e).assisted)
  const langName = langDisplayName(lang)
  const skills = [...new Set(unassisted.map(x => SKILL_SHORT[x.skill]))]

  return `<section class="ev-sessao" aria-label="Resumo de evidências da sessão">
    <h3>Evidências no seu ${esc(langName)} <small>separado do XP do personagem</small></h3>
    <p class="ev-resumo-linha">
      <b>${unassisted.length}</b> demonstrado(s) sem ajuda${skills.length ? ` (${esc(skills.join(', '))})` : ''} ·
      <b>${assisted.length}</b> com ajuda (exposição) ·
      <b>${allSaved.length}</b> palavra(s) salva(s) para revisão.
    </p>
    ${allSaved.length ? `<p class="hint">Salvas para revisão: ${allSaved.slice(0, 6).map(w => `<b>${renderVocabText(w.term, lexicon, { source: 'evidencia' })}</b>`).join(', ')}${allSaved.length > 6 ? '…' : ''}.</p>` : ''}
  </section>`
}
