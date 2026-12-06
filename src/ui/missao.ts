// Quadro Não Linear da Cidade + Cartões de Missão (issues #3 e #28).
// Permite escolher livremente entre todas as opções simultâneas da cidade (por interesse, habilidade ou NPC),
// mantendo previsão antes da quest e evidência real depois (XP do personagem ≠ proficiência do idioma).
import type { Game } from '../core/game.ts'
import type { Level, Word } from '../core/types.ts'
import { evaluateStorylets, type EvaluatedStorylet, type NpcStatus } from '../core/storylets.ts'
import {
  LANG_SKILLS,
  SKILL_SHORT,
  computePedagogicalReward,
  evidenceGroups,
  challengeForecast,
  isChallengeDone,
  langDisplayName,
  type ChallengeDef,
  type ChoiceReason,
  type LangSkill,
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
  cotidiano: 'Cotidiano',
  artesanato: 'Artesanato',
  comercio: 'Comércio',
  investigacao: 'Investigação',
  viagem: 'Viagem',
  livros: 'Livros',
}

const STATUS_LABEL: Record<NpcStatus, string> = {
  disponivel: 'Disponível',
  'em-andamento': 'Em andamento',
  concluido: 'Concluído',
}

export type CityBoardFilterMode = 'todos' | 'interesse' | 'habilidade' | 'npc'

export interface CityBoardOpts {
  game: Game
  filterMode?: CityBoardFilterMode
  filterValue?: string
  highlightedChallengeIds?: ReadonlySet<string>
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

function matchesBoardFilter(item: EvaluatedStorylet, mode: CityBoardFilterMode, value?: string): boolean {
  if (mode === 'todos' || !value) return true
  if (mode === 'interesse') return item.storylet.interesses.includes(value)
  if (mode === 'habilidade') return item.storylet.skills.includes(value as LangSkill)
  if (mode === 'npc') return item.storylet.npcId === value
  return true
}

/**
 * Função pura: renderiza o Quadro Não Linear da Cidade com filtros rápidos
 * (Todos, Por interesse, Por habilidade, Por NPC), progresso por morador e "Ir até <NPC>".
 */
export function renderCityBoardHtml(opts: CityBoardOpts): string {
  const { game: g, filterMode = 'todos', filterValue = '', highlightedChallengeIds = new Set<string>() } = opts
  const all = evaluateStorylets(g.city.storylets ?? [], g.state.flags, g.state.npcMemory)
  const openNow = all.filter(x => x.ready).length
  const langName = langDisplayName(g.city.lang)

  const subFilterChips = (() => {
    if (filterMode === 'interesse') {
      const interests = [...new Set(all.flatMap(x => x.storylet.interesses))]
      return `<div class="quadro-subfiltros" role="group" aria-label="Filtrar por interesse">${interests.map(id =>
        `<button type="button" class="quadro-chip alvo-toque${filterValue === id ? ' on' : ''}" data-board-value="${esc(id)}" aria-pressed="${filterValue === id}">${esc(INTEREST_PT[id] ?? id)}</button>`).join('')}</div>`
    }
    if (filterMode === 'habilidade') {
      const skills = LANG_SKILLS.filter(sk => all.some(x => x.storylet.skills.includes(sk)))
      return `<div class="quadro-subfiltros" role="group" aria-label="Filtrar por habilidade">${skills.map(sk =>
        `<button type="button" class="quadro-chip alvo-toque${filterValue === sk ? ' on' : ''}" data-board-value="${esc(sk)}" aria-pressed="${filterValue === sk}">${esc(SKILL_SHORT[sk])}</button>`).join('')}</div>`
    }
    if (filterMode === 'npc') {
      const seen = new Map<string, string>()
      for (const x of all) if (!seen.has(x.storylet.npcId)) seen.set(x.storylet.npcId, x.storylet.npcName)
      return `<div class="quadro-subfiltros" role="group" aria-label="Filtrar por morador">${[...seen.entries()].map(([id, name]) =>
        `<button type="button" class="quadro-chip alvo-toque${filterValue === id ? ' on' : ''}" data-board-value="${esc(id)}" aria-pressed="${filterValue === id}">${esc(name)}</button>`).join('')}</div>`
    }
    return ''
  })()

  const filtered = all.filter(x => matchesBoardFilter(x, filterMode, filterValue))

  const cards = filtered.map(item => {
    const st = item.storylet
    const mem = item.memory
    const ch = st.challengeId ? g.city.challenges?.find(c => c.id === st.challengeId) : undefined
    const fc = ch ? challengeForecast(ch, g.state.level) : null
    const dots = fc ? formatForecastDots(fc.porSkill) : null
    const highlighted = Boolean(st.challengeId && highlightedChallengeIds.has(st.challengeId))
    const friendHearts = g.state.hero.friends[st.npcName] ?? mem.affinity
    const lastNote = mem.notes.at(-1)
    const interestTags = st.interesses.map(i => `<span class="quadro-tag interesse">${esc(INTEREST_PT[i] ?? i)}</span>`).join('')
    const skillTags = st.skills.map(sk => `<span class="quadro-tag skill">${esc(SKILL_SHORT[sk])}</span>`).join('')

    return `<article class="quadro-opcao status-${esc(item.status)}${highlighted ? ' destaque' : ''}" data-storylet="${esc(st.id)}" data-npc="${esc(st.npcId)}">
      <div class="quadro-opcao-topo">
        <div>
          <h3>${highlighted ? '★ ' : ''}${esc(st.title)}</h3>
          <p class="quadro-npc-meta"><strong>${esc(st.npcName)}</strong> · ${esc(st.role)}</p>
        </div>
        <span class="quadro-status ${esc(item.status)}">${esc(STATUS_LABEL[item.status])}</span>
      </div>
      <p class="quadro-resumo">${esc(st.summary)}</p>
      <p class="quadro-progresso">
        <span>Progresso com ${esc(st.npcName)}: <b>${mem.visits}</b> visita${mem.visits === 1 ? '' : 's'}</span>
        ${friendHearts > 0 ? ` · <span class="quadro-afinidade">${'♥'.repeat(Math.min(5, friendHearts))}</span>` : ''}
        ${lastNote ? `<small class="quadro-nota">Memória: ${esc(lastNote)}</small>` : ''}
      </p>
      ${dots ? `<p class="quadro-oportunidades" aria-label="${esc(dots.aria)}"><small>Oportunidades:</small> ${esc(dots.text)}</p>` : ''}
      <div class="quadro-tags">${interestTags}${skillTags}</div>
      ${!item.ready && st.requiresConditionNote ? `<p class="hint">${esc(st.requiresConditionNote)}</p>` : ''}
      <div class="quadro-acoes">
        <button type="button" class="missao-ir alvo-toque" data-missao-action="goto-npc" data-npc="${esc(st.npcId)}"${st.challengeId ? ` data-challenge="${esc(st.challengeId)}"` : ''}>Ir até ${esc(st.npcName)}</button>
        ${st.challengeId ? `<button type="button" class="missao-sec alvo-toque" data-missao-action="select" data-challenge="${esc(st.challengeId)}">Ver previsão</button>` : ''}
      </div>
    </article>`
  }).join('')

  return `<div class="card quadro-card" role="dialog" aria-modal="false" aria-label="${esc(`Quadro da Cidade: ${g.city.name}`)}">
    <button type="button" class="fechar alvo-toque" data-missao-action="close" aria-label="Fechar Quadro da Cidade">✕</button>
    <p class="missao-kicker">Quadro da Cidade · ${esc(g.city.name)} · ${openNow} opç${openNow === 1 ? 'ão aberta' : 'ões abertas'} agora</p>
    <h2>Escolha livre na praça</h2>
    <p class="sub">Sem história linear obrigatória: escolha qualquer morador por interesse, habilidade em ${esc(langName)} ou curiosidade.</p>
    <div class="quadro-filtros" role="tablist" aria-label="Filtros do Quadro da Cidade">
      <button type="button" role="tab" class="missao-tab alvo-toque${filterMode === 'todos' ? ' on' : ''}" data-board-filter="todos" aria-selected="${filterMode === 'todos'}">Todos (${all.length})</button>
      <button type="button" role="tab" class="missao-tab alvo-toque${filterMode === 'interesse' ? ' on' : ''}" data-board-filter="interesse" aria-selected="${filterMode === 'interesse'}">Por interesse</button>
      <button type="button" role="tab" class="missao-tab alvo-toque${filterMode === 'habilidade' ? ' on' : ''}" data-board-filter="habilidade" aria-selected="${filterMode === 'habilidade'}">Por habilidade</button>
      <button type="button" role="tab" class="missao-tab alvo-toque${filterMode === 'npc' ? ' on' : ''}" data-board-filter="npc" aria-selected="${filterMode === 'npc'}">Por NPC</button>
    </div>
    ${subFilterChips}
    <div class="quadro-grid">${cards || '<p class="hint">Nenhuma opção com esse filtro. Toque em "Todos" para ver a praça inteira.</p>'}</div>
    <p class="hint">Nenhuma aventura fica trancada pelo nível CEFR (${esc(g.state.level)}). Você pode alternar entre moradores a qualquer momento.</p>
  </div>`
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
  showBackToBoard?: boolean
}

/**
 * Função pura: devolve o HTML do cartão exibido ANTES da quest com previsão por habilidade,
 * motivo de escolha (interesse ou habilidade a fortalecer) e palavras tocáveis no texto.
 */
export function renderForecastCard(opts: ForecastCardOpts): string {
  const { challenge, level, lexicon, reason, highlighted, priorityLabels = [], allChallenges = [], doneFlags = [], showBackToBoard = false } = opts
  const fc = challengeForecast(challenge, level)
  const dots = formatForecastDots(fc.porSkill)
  const modalityLabel = challenge.modalidade === 'leitura-identificar' ? 'Leitura + ação'
    : challenge.modalidade === 'fala-livre' ? 'Produção livre (texto / voz)'
      : challenge.modalidade === 'escrita-curta' ? 'Escrita curta / diálogo' : 'Diálogo guiado'
  const done = isChallengeDone(challenge, doneFlags)
  const corridaAguardando = challenge.id === 'corrida-baechle' && !doneFlags.includes('reencontro')
  const langName = langDisplayName(challenge.lang)

  const narrativeHtml = renderVocabText((challenge.contexto.cena ?? ''), lexicon, {
    context: (challenge.contexto.cena ?? ''),
    source: `missao:${challenge.id}`,
  })

  const switcher = allChallenges.length > 1
    ? `<div class="missao-lista" role="tablist" aria-label="Missões disponíveis nesta cidade">${allChallenges.map(c => {
      const done = isChallengeDone(c, doneFlags)
      const active = c.id === challenge.id
      return `<button type="button" class="missao-tab alvo-toque${active ? ' on' : ''}${done ? ' feita' : ''}" data-missao-action="select" data-challenge="${esc(c.id)}" aria-pressed="${active}">${done ? '✓ ' : ''}${esc(c.titulo)}</button>`
    }).join('')}</div>`
    : ''

  const highlightHtml = highlighted
    ? `<p class="missao-destaque">★ Combina com sua prioridade${priorityLabels.length ? `: ${esc(priorityLabels.join(', '))}` : ''}</p>`
    : ''

  return `<div class="card missao-card" role="dialog" aria-modal="false" aria-label="${esc(`Previsão da missão: ${challenge.titulo}`)}">
    <button type="button" class="fechar alvo-toque" data-missao-action="close" aria-label="Fechar cartão da missão">✕</button>
    <p class="missao-kicker">Antes da missão · ${esc(modalityLabel)}</p>
    ${showBackToBoard ? '<p><button type="button" class="missao-sec alvo-toque" data-missao-action="board">← Voltar ao Quadro da Cidade</button></p>' : ''}
    ${switcher}
    ${highlightHtml}
    <h2>${esc(challenge.titulo)}</h2>
    <p class="missao-previsao" aria-label="${esc(dots.aria)}"><strong>Oportunidades:</strong> ${esc(dots.text)}</p>
    <p class="missao-texto">${narrativeHtml}</p>
    <p class="missao-mecanismo"><small>${esc(challenge.mecanismo)} ${esc(challenge.porNivel[level].suporte + ' ' + challenge.porNivel[level].complexidade)}</small></p>
    <div class="missao-motivos" role="group" aria-label="Motivo de escolha da missão">
      <button type="button" class="motivo-btn alvo-toque${reason === 'interesse' ? ' on' : ''}" data-missao-action="reason" data-reason="interesse" aria-pressed="${reason === 'interesse'}">
        <b>Escolher por interesse</b>
        <small>${esc(challenge.interesse?.detalhe ?? '')}</small>
      </button>
      <button type="button" class="motivo-btn alvo-toque${reason === 'habilidade' ? ' on' : ''}" data-missao-action="reason" data-reason="habilidade" aria-pressed="${reason === 'habilidade'}">
        <b>Fortalecer habilidade</b>
        <small>${esc(fc.principais.map(s => SKILL_SHORT[s]).join(', '))}</small>
      </button>
    </div>
    <p class="missao-separacao"><strong>XP é do personagem · evidência é do idioma:</strong> concluir dá XP de RPG, mas o seu ${esc(langName)} só avança pelo que você demonstrar na prática.</p>
    <div class="missao-acoes">
      ${done ? '<p class="hint">Missão concluída nesta visita. Você ainda pode revisitar o morador para perguntas ou ações de profissão.</p>' : corridaAguardando
        ? '<p class="hint">A corrida acontece no reencontro, depois do barco e da padaria. Passeie para longe da fonte e volte quando a Lena chamar.</p>'
        : `<button type="button" class="missao-ir alvo-toque" data-missao-action="start" data-challenge="${esc(challenge.id)}">Ir para esta missão</button>`}
      <button type="button" class="missao-sec alvo-toque" data-missao-action="close">Explorar livremente</button>
    </div>
    <p class="hint">Todas as missões continuam abertas — nenhuma aventura fica trancada pelo nível.</p>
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
    ? unassisted.map(item => `<li><span class="ev-tag ok">${esc(SKILL_SHORT[item.skill])}</span> ${renderVocabText(item.detalhe ?? '', lexicon, { context: item.detalhe ?? '', source: `evidencia:${challenge.id}` })}</li>`).join('')
    : '<li class="ev-vazio">Nenhuma evidência sem ajuda registrada ainda (usou apoio ou não houve turno autônomo).</li>'

  const assistedRows = assisted.length
    ? assisted.map(item => `<li><span class="ev-tag ajuda">${esc(SKILL_SHORT[item.skill])}</span> ${renderVocabText(item.detalhe ?? '', lexicon, { context: item.detalhe ?? '', source: `evidencia:${challenge.id}` })}${` <small>(${esc([...item.assists.map(a => ASSIST_LABEL[a]).filter(Boolean), ...(!item.firstTry ? ['tentativa extra'] : []), ...(!item.ok ? ['resposta incorreta'] : [])].join(', ') || 'exposição')})</small>`}</li>`).join('')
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
        <button type="button" class="missao-sec alvo-toque" data-missao-action="board">Abrir Quadro da Cidade</button>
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
