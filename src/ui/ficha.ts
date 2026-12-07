// Ficha do personagem, caderno de viagem e perfil por idioma (issues #3, #28, #152 e #173).
// Mantém RPG (nível, XP, atributos, profissões com ações reais, inventário com procedência, memória por NPC e Diário)
// explicitamente separado do perfil linguístico ("Seu alemão" / "Seu francês") e da lista "Priorizar".
import { has, type Game } from '../core/game.ts'
import { world } from '../content/world.ts'
import { lerCaderno, type FioVisto } from '../core/caderno.ts'
import { ELO_NOME, eloConfirmado, pontosDoElo, provaPendente, proximoElo } from '../core/elos.ts'
import { getLangProfile } from '../core/pedagogia.ts'
import { STATS, fmtMoney, getItemProvenance, jobLevel, setJob, statLevel, xpToNext, type ItemProvenance } from '../core/rpg.ts'
import { PROFESSION_GUIDE } from '../core/profissoes.ts'
import { diaryForCity } from '../core/diario.ts'
import { npcProgress } from '../core/storylets.ts'
import {
  LANG_SKILLS,
  SKILL_LABEL,
  cityChallenges,
  cityNpcStatuses,
  dueReviews,
  highlightedChallengeIds,
  langDisplayName,
  langProfileHeading,
  priorities,
  savedWords,
  togglePriority,
  type PriorityKind,
} from './pedagogia-bridge.ts'
import { esc } from './vocab.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T
const STAT_PT: Record<string, string> = { escuta: 'Escuta', fala: 'Fala', leitura: 'Leitura', cultura: 'Cultura', folego: 'Fôlego' }
const PRIO_KIND_PT: Record<PriorityKind, string> = {
  fraqueza: 'Fraqueza',
  revisao: 'Revisão pendente',
  interesse: 'Interesse',
}
const NPC_STATUS_PT = {
  disponivel: 'Disponível',
  'em-andamento': 'Em andamento',
  concluido: 'Concluído',
} as const

export interface SheetPedagogyState {
  activePriorities: string[]
  now?: number
}

export interface SheetCallbacks {
  onOpenChallenge?: (challengeId: string) => void
  onOpenDiary?: () => void
  onGotoNpc?: (npcId: string) => void
}

function formatCityLabel(city: string): string {
  const c = city.trim()
  if (!c) return ''
  return c[0].toUpperCase() + c.slice(1)
}

function renderItemProvenance(
  entries: readonly ItemProvenance[] | undefined,
  npcLabel: (id: string, city: string) => string,
): string {
  if (!entries?.length) return ''
  return entries.map(p => {
    const who = p.npc ? npcLabel(p.npc, p.city) : ''
    const origin = [formatCityLabel(p.city), who].filter(Boolean).join(' · ')
    return `<span class="item-provenance"><b>Origem: ${esc(p.story)}</b>${p.note ? ` — ${esc(p.note)}` : ''}${origin ? ` <small>(${esc(origin)})</small>` : ''}</span>`
  }).join('')
}

/** Caderno de viagem: fios do enredo abertos (próximo passo), listas da praça e o que já foi fechado. */
export function renderCadernoHtml(g: Game): string {
  const fios = g.city.fios ? lerCaderno(g.city.fios, c => has(g.state, c)) : []
  const pontos = pontosDoElo(g.state, g.city.lang)
  const prox = proximoElo(pontos)
  const idioma = g.city.lang === 'fr' ? 'francês' : g.city.lang === 'de' ? 'alemão' : g.city.lang === 'ja' ? 'japonês' : g.city.lang === 'zh' ? 'mandarim' : g.city.lang
  const medalhas = (g.rpg.medalhas ?? []).filter(m => g.state.hero.collection.includes(`medalha-${m.id}`))
  const pendente = provaPendente(g.state, g.city.lang)
  const prova = pendente && g.city.provaElo ? ` · <b>prova para ${esc(ELO_NOME[pendente])}: ${esc(g.city.provaElo.npc)}, ${esc(g.city.provaElo.onde)}</b>` : ''
  const elo = `<p class="caderno-elo"><b>Elo de ${esc(idioma)}: ${esc(ELO_NOME[eloConfirmado(g.state.hero.collection, g.city.lang)])}</b> <small>${pontos.toFixed(1).replace('.', ',')} de evidência sem ajuda${!pendente && prox ? ` · ${esc(ELO_NOME[prox.elo])} em ${String(prox.faltam).replace('.', ',')}` : ''}${prova} · estimativa do jogo, não certificado; nunca cai</small></p>`
    + (medalhas.length ? `<p class="caderno-medalhas">${medalhas.map(m => `<span title="${esc(m.pt)}">🏅 ${esc(m.nome)}</span>`).join(' ')}</p>` : '')
  if (!fios.length) return `<section class="caderno" aria-label="Caderno de viagem"><h3>Caderno de viagem</h3>${elo}</section>`
  const passo = (f: FioVisto) => {
    const e = f.atual!
    const badge = e.hoje ? ' <span class="fio-hoje">hoje</span>' : e.espera ? ' <span class="fio-espera">outro dia</span>' : ''
    return `<li class="fio"><b>${esc(f.titulo)}</b>${badge}<span>${esc(e.objetivo)}${e.onde ? ` <small>· ${esc(e.onde)}</small>` : ''}</span></li>`
  }
  const lista = (f: FioVisto) => {
    const feitas = f.etapas.filter(e => e.feita).length
    const itens = f.etapas.map(e => `<li class="${e.feita ? 'feita' : ''}">${e.feita ? '✓' : '○'} ${esc(e.objetivo)}${!e.feita && e.onde ? ` <small>· ${esc(e.onde)}</small>` : ''}</li>`).join('')
    return `<details class="fio-lista"${f.fechado ? '' : ' open'}><summary><b>${esc(f.titulo)}</b> <small>${feitas}/${f.etapas.length}</small></summary><ul>${itens}</ul></details>`
  }
  const abertos = fios.filter(f => !f.fechado && !f.paralelo)
  const listas = fios.filter(f => f.paralelo)
  const fechados = fios.filter(f => f.fechado && !f.paralelo)
  return `<section class="caderno" aria-label="Caderno de viagem">
    <h3>Caderno de viagem <small>fios abertos ao mesmo tempo, nenhum obrigatório</small></h3>
    ${elo}
    ${abertos.length ? `<ul class="fios">${abertos.map(passo).join('')}</ul>` : '<p class="hint">Nenhum fio aberto agora: converse com quem está na praça.</p>'}
    ${listas.map(lista).join('')}
    ${fechados.length ? `<p class="hint">Fechados: ${fechados.map(f => `✓ ${esc(f.titulo)}`).join(' · ')}</p>` : ''}
  </section>`
}

/**
 * Função pura: o conteúdo de cada guia da ficha (Idioma, Herói, Bolsa), testável sem navegador.
 * Perfil por idioma separado dos atributos de RPG; "Priorizar" destaca sem trancar missões.
 * A guia Herói inclui memória por NPC da cidade e resumo do Diário (mundo não linear, #21).
 */
export function fichaAbas(g: Game, ped?: SheetPedagogyState): Record<AbaFicha, string> {
  const h = g.state.hero
  const cat = g.rpg
  const profile = g.state.profile
  const vocab = g.state.vocab
  const now = ped?.now ?? Date.now()
  const lang = g.city.lang
  const lp = getLangProfile(profile, lang)
  const challenges = cityChallenges(g.city.id)
  const prioItems = priorities(g, ped?.activePriorities ?? [], now)
  const highlighted = highlightedChallengeIds(prioItems)
  const saved = savedWords(vocab, lang)
  const due = dueReviews(vocab, lang, now)
  const heading = langProfileHeading(lang)
  const langName = langDisplayName(lang)
  const cityShort = g.city.name.split('·')[0].trim()

  const itemDef = (id: string) => cat.items.find(i => i.id === id)
  const npcLabel = (id: string, cityId: string) => {
    const city = cityId === g.city.id ? g.city : world.cities[cityId]?.content
    const npc = city?.npcs.find(n => n.id === id)
    return city?.speakers[npc?.who ?? id] ?? id
  }
  const items = Object.entries(h.items)
    .filter(([, n]) => n > 0)
    .map(([id, n]) => {
      const def = itemDef(id)
      const provs = getItemProvenance(h, id)
      const firstCity = provs[0]?.city
      const provHtml = renderItemProvenance(provs, npcLabel)
      const utility = def?.utility
      return `<li class="inv-item">
        <div class="inv-topo">
          <b>${esc(def?.name ?? id)}</b> <small>${esc(def?.pt ?? '')}${n > 1 ? ` ×${esc(String(n))}` : ''}</small>
          ${firstCity ? `<span class="inv-metodo">${esc(firstCity)}</span>` : ''}
        </div>
        ${provHtml}
        ${utility ? `<small class="inv-utilidade">Utilidade: ${esc(utility)}</small>` : ''}
      </li>`
    }).join('') || '<li>—</li>'

  const coll = h.collection.map(id => `<li>✦ ${esc(itemDef(id)?.name ?? id)} <small>${esc(itemDef(id)?.pt ?? '')}</small>${renderItemProvenance(getItemProvenance(h, id), npcLabel)}</li>`).join('') || '<li>—</li>'
  const friends = Object.entries(h.friends).map(([n, v]) => `<li>${esc(n)} ${'♥'.repeat(Math.max(0, Math.min(v, 5)))}</li>`).join('') || '<li>—</li>'
  const stats = STATS.map(s => {
    const lv = statLevel(h.stats[s]), next = 8 * lv * lv, prev = 8 * (lv - 1) * (lv - 1)
    return `<li><b>${STAT_PT[s]}</b> ${lv}<i style="--p:${Math.round((h.stats[s] - prev) / (next - prev) * 100)}%"></i></li>`
  }).join('')

  const jobs = cat.jobs.map(j => {
    const desc = PROFESSION_GUIDE[j.id]?.actionsSummary ?? j.resumo ?? ''
    return `<button type="button" class="job alvo-toque${h.job === j.id ? ' on' : ''}" data-j="${esc(j.id)}">
      <strong>${esc(j.pt)}</strong>
      <small>nv. ${jobLevel(h.jobs[j.id] ?? 0)}</small>
      ${desc ? `<span class="job-desc">${esc(desc)}</span>` : ''}
    </button>`
  }).join('')

  const skills = cat.skills.map(s => `<li class="${h.skills.includes(s.id) ? 'tem' : ''}">${h.skills.includes(s.id) ? '✓' : '🔒'} ${esc(s.pt)} <small>${esc(cat.jobs.find(j => j.id === s.job)?.pt ?? '')} nv. ${esc(String(s.level))}</small></li>`).join('')

  const maxExp = Math.max(4, ...LANG_SKILLS.map(sk => lp[sk].exposicao))
  const langRows = LANG_SKILLS.map(sk => {
    const m = lp[sk]
    const expPct = Math.min(100, Math.round((m.exposicao / maxExp) * 100))
    const demPct = Math.min(100, Math.round((m.demonstrado / maxExp) * 100))
    return `<li data-skill="${sk}">
      <div class="idioma-skill-topo">
        <b>${esc(SKILL_LABEL[sk])}</b>
        <span class="idioma-contagem"><strong>${m.demonstrado}</strong> demonstrado × <strong>${m.exposicao}</strong> exposição</span>
      </div>
      <div class="idioma-barra" aria-hidden="true">
        <span class="exp" style="width:${expPct}%"></span>
        <span class="dem" style="width:${demPct}%"></span>
      </div>
    </li>`
  }).join('')

  const prioHtml = prioItems.map(item => {
    const matchNames = item.matchingChallengeIds
      .map(id => challenges.find(c => c.id === id)?.titulo)
      .filter((t): t is string => Boolean(t))
    return `<button type="button" class="prio-btn alvo-toque${item.active ? ' on' : ''}" data-prio="${esc(item.id)}" aria-pressed="${item.active}" aria-label="${esc(`Priorizar: ${item.label}`)}">
      <span class="prio-tag ${item.kind}">${esc(PRIO_KIND_PT[item.kind])}</span>
      <strong>${esc(item.label)}</strong>
      <small>${esc(item.reason)}${matchNames.length ? ` · Destaca: ${esc(matchNames.join(', '))}` : ''}</small>
    </button>`
  }).join('')

  const questChips = challenges.map(c => {
    const isHi = highlighted.has(c.id)
    return `<button type="button" class="ficha-missao alvo-toque${isHi ? ' destaque' : ''}" data-open-mission="${esc(c.id)}" aria-label="${esc(`Abrir previsão de ${c.titulo}`)}">${isHi ? '★ ' : ''}${esc(c.titulo)}</button>`
  }).join('')

  // (a) Progresso e memória por NPC da cidade atual
  const npcRows = cityNpcStatuses(g).map(st => {
    const prog = npcProgress(g.state, g.city, st.npcId)
    const mem = g.state.npcMemory[st.npcId]
    const interactions = mem?.interactions ?? (st.done ? 1 : 0)
    const hearts = Math.max(h.friends[st.name] ?? 0, st.affinity)
    const statusKey: keyof typeof NPC_STATUS_PT = st.done
      ? 'concluido'
      : (interactions > 0 || hearts > 0 || prog.tags.length > 0 || prog.clues.length > 0)
        ? 'em-andamento'
        : 'disponivel'
    const noteParts = [
      ...prog.tags.map(t => `lembra: ${t}`),
      ...prog.clues.map(c => `pista: ${c}`),
      ...(st.priceDelta < 0 ? [`desconto: ${fmtMoney(Math.abs(st.priceDelta))}`] : []),
    ]
    const metaParts = [
      ...(st.role ? [st.role] : []),
      `${interactions} ${interactions === 1 ? 'interação' : 'interações'}`,
      ...(hearts > 0 ? ['♥'.repeat(Math.min(5, hearts))] : []),
    ]
    return `<li class="ficha-npc-item">
      <div class="ficha-npc-topo">
        <strong>${esc(st.name)}</strong>
        <span class="quadro-status ${esc(statusKey)}">${esc(NPC_STATUS_PT[statusKey])}</span>
      </div>
      <small>${esc(metaParts.join(' · '))}</small>
      ${noteParts.length ? `<p class="ficha-npc-nota">${esc(noteParts.join(' · '))}</p>` : ''}
      <button type="button" class="ficha-ir-npc alvo-toque" data-sheet-goto-npc="${esc(st.npcId)}">Ir até ${esc(st.name)}</button>
    </li>`
  }).join('')

  // (d) Resumo rápido do Diário de pistas
  const cityDiary = diaryForCity(g.state.diary, g.city.id, { includeIncoming: true })
  const diaryEntries = cityDiary.length ? cityDiary : g.state.diary.entries
  const diaryPreview = diaryEntries.length
    ? diaryEntries.slice(-3).reverse().map(e => `<li><strong>${esc(e.title)}</strong> <small>${esc(e.detail)}</small></li>`).join('')
    : '<li class="ev-vazio">Nenhuma pista registrada ainda. Pergunte fora de missão ou use ações de profissão.</li>'

  const abas: Record<AbaFicha, string> = {
    idioma: `<section class="idioma-perfil" aria-label="${esc(heading)}">
      <h3>${esc(heading)} <small>sem ajuda × exposição</small></h3>
      <ul class="idioma-skills">${langRows}</ul>
      <p class="hint">Salvas: <b>${saved.length}</b> · para rever: <b>${due.length}</b></p>
    </section>
    <details class="priorizar" aria-label="Priorizar"${prioItems.some(p => p.active) ? ' open' : ''}>
      <summary><h3>Priorizar <small>destaca, nunca tranca</small></h3></summary>
      <div class="prio-lista">${prioHtml}</div>
      ${challenges.length ? `<div class="ficha-missoes" aria-label="Missões desta cidade">${questChips}</div>` : ''}
    </details>`,
    heroi: `<section class="ficha-rpg-bloco" aria-label="Progresso do personagem e do mundo"><h2 class="ficha-titulo">Nível ${h.level} <small>${h.xp}/${xpToNext(h.level)} XP · ${fmtMoney(h.money)}</small></h2>
    <div class="xp"><i style="width:${Math.round(h.xp / xpToNext(h.level) * 100)}%"></i></div>
    <h3>Atributos do personagem <small>não mede CEFR</small></h3>
    <ul class="stats">${stats}</ul>
    <h3>Profissão</h3><div class="jobs">${jobs}</div>
    <h3>Skills</h3><ul class="skills">${skills}</ul>
    <h3>Amizades</h3><ul class="amizades">${friends}</ul>
    <section class="ficha-npcs" aria-label="Progresso e memória por morador">
      <h3>Moradores em ${esc(cityShort)} <small>progresso e memória por NPC</small></h3>
      <ul class="ficha-npc-lista">${npcRows || '<li>—</li>'}</ul>
    </section>
    <section class="ficha-diario" aria-label="Resumo do Diário de pistas">
      <div class="ficha-diario-topo">
        <h3>Diário de pistas <small>(${diaryEntries.length})</small></h3>
        <button type="button" class="missao-sec alvo-toque" data-open-diary="1">Abrir Diário</button>
      </div>
      <ul class="ficha-diario-lista">${diaryPreview}</ul>
    </section></section>`,
    bolsa: `<div class="cols"><div><h3>Inventário</h3><ul>${items}</ul></div><div><h3>Coleção</h3><ul>${coll}</ul></div></div>`,
  }
  return abas
}

export type AbaFicha = 'idioma' | 'heroi' | 'bolsa'

/** Ficha completa (cartão próprio, para quem ainda abre #ficha): as mesmas guias do livro do menu. */
export function renderSheetHtml(g: Game, ped?: SheetPedagogyState): string {
  const abas = fichaAbas(g, ped)
  return `<div class="card livro">
    <button type="button" class="fechar alvo-toque" aria-label="Fechar ficha">✕</button>
    <h2>Personagem · Nível ${g.state.hero.level}</h2>
    <section class="aba" data-aba="caderno">${renderCadernoHtml(g)}</section>
    ${(Object.keys(abas) as AbaFicha[]).map(k => `<section class="aba" data-aba="${k}">${abas[k]}</section>`).join('')}
  </div>`
}

/** Liga os botões da ficha (profissão, prioridade, missão) dentro de `el`; `redesenhar` refaz o conteúdo. */
export function ligarFicha(
  el: HTMLElement,
  g: Game,
  onChange: () => void,
  redesenhar: () => void,
  ped?: SheetPedagogyState,
  onOpenChallenge?: (challengeId: string) => void,
) {
  el.querySelectorAll<HTMLButtonElement>('.job').forEach(b => b.onclick = () => {
    for (const e of setJob(g.state.hero, b.dataset.j!, g.rpg)) g.state.events.push({ ...e, t: g.state.t })
    onChange()
    redesenhar()
  })
  if (ped) {
    el.querySelectorAll<HTMLButtonElement>('.prio-btn').forEach(b => b.onclick = () => {
      togglePriority(ped.activePriorities, b.dataset.prio!)
      onChange()
      redesenhar()
    })
  }
  if (onOpenChallenge) {
    el.querySelectorAll<HTMLButtonElement>('[data-open-mission]').forEach(b => b.onclick = () => onOpenChallenge(b.dataset.openMission!))
  }
}

export function renderSheet(
  g: Game,
  onChange: () => void,
  ped?: SheetPedagogyState,
  onOpenChallenge?: ((challengeId: string) => void) | SheetCallbacks,
) {
  const cb: SheetCallbacks = typeof onOpenChallenge === 'function'
    ? { onOpenChallenge }
    : (onOpenChallenge ?? {})
  const el = $('#ficha')
  el.innerHTML = renderSheetHtml(g, ped)
  el.hidden = false
  el.querySelector<HTMLButtonElement>('.fechar')!.onclick = () => { el.hidden = true }
  ligarFicha(el, g, onChange, () => renderSheet(g, onChange, ped, cb), ped,
    cb.onOpenChallenge && (id => { el.hidden = true; cb.onOpenChallenge!(id) }))
  if (cb.onOpenDiary) {
    el.querySelector<HTMLButtonElement>('[data-open-diary]')?.addEventListener('click', () => {
      el.hidden = true
      cb.onOpenDiary!()
    })
  }
  if (cb.onGotoNpc) {
    el.querySelectorAll<HTMLButtonElement>('[data-sheet-goto-npc]').forEach(b => b.onclick = () => {
      el.hidden = true
      cb.onGotoNpc!(b.dataset.sheetGotoNpc!)
    })
  }
}

let seen = 0
/** Mostra os eventos novos como avisos que somem sozinhos. */
export function toasts(g: Game) {
  const ev = g.state.events
  if (ev.length < seen) seen = 0
  const box = $('#avisos')
  for (; seen < ev.length; seen++) {
    const e = ev[seen]
    if (e.kind === 'xp' && ev.slice(seen + 1).some(x => x.kind === 'xp')) continue
    const d = document.createElement('div')
    d.className = `aviso ${e.kind}`
    d.textContent = e.text
    box.appendChild(d)
    setTimeout(() => d.remove(), e.kind === 'level' || e.kind === 'skill' ? 4000 : 2500)
  }
  $('#nivelHeroi').textContent = `Nv ${g.state.hero.level}`
}
