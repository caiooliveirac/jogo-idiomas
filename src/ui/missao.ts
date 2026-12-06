// Cartões de missão (issue #3): previsão de oportunidades antes da quest e resumo de evidências
// reais depois (separando claramente XP do personagem e evidências do idioma).
import type { Level, Word } from '../core/types.ts'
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
  type NpcChoiceStatus,
  type QuestEvidence,
} from './pedagogia-bridge.ts'
import type { Assist } from '../core/pedagogia.ts'
import { esc, renderVocabText } from './vocab.ts'

const ASSIST_LABEL: Record<Assist, string> = {
  nenhuma: '', glosa: 'tradução aberta', devagar: 'áudio mais devagar', repetir: 'pedido de repetição',
  painel: 'consulta no painel', seta: 'seta', 'escolha-guiada': 'escolha guiada',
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
}

/**
 * Função pura: devolve o HTML do cartão exibido ANTES da quest com previsão por habilidade,
 * motivo de escolha (interesse ou habilidade a fortalecer), progresso por NPC e palavras tocáveis.
 */
export function renderForecastCard(opts: ForecastCardOpts): string {
  const {
    challenge, level, lexicon, reason, highlighted,
    priorityLabels = [], allChallenges = [], doneFlags = [],
    npcStatuses = [], activeNpcFocus = null,
  } = opts
  const fc = challengeForecast(challenge, level)
  const dots = formatForecastDots(fc.porSkill)
  const modalityLabel = challenge.modalidade === 'leitura-identificar' ? 'Leitura + ação'
    : challenge.modalidade === 'fala-livre' ? 'Produção livre (texto / voz)' : 'Diálogo guiado'
  const done = isChallengeDone(challenge, doneFlags)
  const corridaAguardando = challenge.id === 'corrida-baechle' && !doneFlags.includes('reencontro')
  const langName = langDisplayName(challenge.lang)
  const currentNpc = npcStatuses.find(n => n.npcId === challenge.contexto.npc)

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

  const highlightHtml = highlighted
    ? `<p class="missao-destaque">★ Combina com sua prioridade${priorityLabels.length ? `: ${esc(priorityLabels.join(', '))}` : ''}</p>`
    : ''

  return `<div class="card missao-card" role="dialog" aria-modal="false" aria-label="${esc(`Previsão da missão: ${challenge.titulo}`)}">
    <button type="button" class="fechar alvo-toque" data-missao-action="close" aria-label="Fechar cartão da missão">✕</button>
    <p class="missao-kicker">Escolha livre · ${esc(modalityLabel)}</p>
    ${switcher}
    ${highlightHtml}
    <h2>${esc(challenge.titulo)}</h2>
    <p class="missao-previsao" aria-label="${esc(dots.aria)}"><strong>Oportunidades:</strong> ${esc(dots.text)}</p>
    <p class="missao-texto">${narrativeHtml}</p>
    <p class="missao-mecanismo"><small>${esc(challenge.mecanismo)} ${esc(challenge.porNivel[level].suporte + " " + challenge.porNivel[level].complexidade)}</small></p>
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
    <p class="missao-separacao"><strong>XP é do personagem · evidência é do idioma:</strong> concluir dá XP de RPG, mas o seu ${esc(langName)} só avança pelo que você demonstrar na prática.</p>
    <div class="missao-acoes">
      ${done
        ? (currentNpc?.available
          ? `<button type="button" class="missao-ir alvo-toque" data-missao-action="focus-npc" data-npc="${esc(currentNpc.npcId)}" data-challenge="${esc(challenge.id)}">Conversar novamente com ${esc(currentNpc.name)}</button>`
          : '<p class="hint">Missão concluída. Escolha outro morador abaixo ou explore livremente.</p>')
        : corridaAguardando
          ? '<p class="hint">A corrida acontece no reencontro, depois do barco e da padaria. Passeie para longe da fonte e volte quando a Lena chamar.</p>'
          : `<button type="button" class="missao-ir alvo-toque" data-missao-action="start" data-challenge="${esc(challenge.id)}"${challenge.contexto.npc ? ` data-npc="${esc(challenge.contexto.npc)}"` : ''}>Ir para esta missão</button>`}
      <button type="button" class="missao-sec alvo-toque" data-missao-action="close">Explorar livremente</button>
    </div>
    ${npcBoard}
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
