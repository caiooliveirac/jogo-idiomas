// Ficha do personagem e perfil por idioma (issue #3).
// Mantém RPG (nível, XP, atributos do personagem, profissão, skills, inventário) separado do
// perfil linguístico ("Seu alemão" / "Seu francês") e da lista "Priorizar" (sem trancar missões).
import { has, type Game } from '../core/game.ts'
import { lerCaderno, type FioVisto } from '../core/caderno.ts'
import { ELO_NOME, eloConfirmado, pontosDoElo, provaPendente, proximoElo } from '../core/elos.ts'
import { getLangProfile } from '../core/pedagogia.ts'
import { STATS, fmtMoney, jobLevel, setJob, statLevel, xpToNext, type ItemProvenance } from '../core/rpg.ts'
import {
  LANG_SKILLS,
  SKILL_LABEL,
  cityChallenges,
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

export interface SheetPedagogyState {
  activePriorities: string[]
  now?: number
}

function formatCityLabel(city: string): string {
  const c = city.trim()
  if (!c) return ''
  return c[0].toUpperCase() + c.slice(1)
}

function renderItemProvenance(entries?: readonly ItemProvenance[]): string {
  if (!entries?.length) return ''
  return entries.map(p => {
    const origin = [formatCityLabel(p.city), p.npc].filter(Boolean).join(' · ')
    return `<span class="item-provenance"><b>${esc(p.story)}</b>${p.note ? ` — ${esc(p.note)}` : ''}${origin ? ` <small>(${esc(origin)})</small>` : ''}</span>`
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

  const name = (id: string) => cat.items.find(i => i.id === id)
  const items = Object.entries(h.items).filter(([, n]) => n > 0).map(([id, n]) => `<li>${esc(name(id)?.name ?? id)} <small>${esc(name(id)?.pt ?? '')}</small>${n > 1 ? ` ×${n}` : ''}${renderItemProvenance(h.itemProvenance?.[id])}</li>`).join('') || '<li>—</li>'
  const coll = h.collection.map(id => `<li>✦ ${esc(name(id)?.name ?? id)} <small>${esc(name(id)?.pt ?? '')}</small>${renderItemProvenance(h.itemProvenance?.[id])}</li>`).join('') || '<li>—</li>'
  const friends = Object.entries(h.friends).map(([n, v]) => `<li>${esc(n)} ${'♥'.repeat(Math.min(v, 5))}</li>`).join('') || '<li>—</li>'
  const stats = STATS.map(s => {
    const lv = statLevel(h.stats[s]), next = 8 * lv * lv, prev = 8 * (lv - 1) * (lv - 1)
    return `<li><b>${STAT_PT[s]}</b> ${lv}<i style="--p:${Math.round((h.stats[s] - prev) / (next - prev) * 100)}%"></i></li>`
  }).join('')
  const jobs = cat.jobs.map(j => `<button type="button" class="job alvo-toque${h.job === j.id ? ' on' : ''}" data-j="${esc(j.id)}">${esc(j.pt)}<small>nv. ${jobLevel(h.jobs[j.id] ?? 0)}</small></button>`).join('')
  const skills = cat.skills.map(s => `<li class="${h.skills.includes(s.id) ? 'tem' : ''}">${h.skills.includes(s.id) ? '✓' : '🔒'} ${esc(s.pt)} <small>${esc(cat.jobs.find(j => j.id === s.job)?.pt ?? '')} nv. ${s.level}</small></li>`).join('')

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
    heroi: `<h2 class="ficha-titulo">Nível ${h.level} <small>${h.xp}/${xpToNext(h.level)} XP · ${fmtMoney(h.money)}</small></h2>
    <div class="xp"><i style="width:${Math.round(h.xp / xpToNext(h.level) * 100)}%"></i></div>
    <h3>Atributos do personagem <small>não mede CEFR</small></h3>
    <ul class="stats">${stats}</ul>
    <h3>Profissão</h3><div class="jobs">${jobs}</div>
    <h3>Skills</h3><ul class="skills">${skills}</ul>
    <h3>Amizades</h3><ul class="amizades">${friends}</ul>`,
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
  onOpenChallenge?: (challengeId: string) => void,
) {
  const el = $('#ficha')
  el.innerHTML = renderSheetHtml(g, ped)
  el.hidden = false
  el.querySelector<HTMLButtonElement>('.fechar')!.onclick = () => { el.hidden = true }
  ligarFicha(el, g, onChange, () => renderSheet(g, onChange, ped, onOpenChallenge), ped,
    onOpenChallenge && (id => { el.hidden = true; onOpenChallenge(id) }))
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
