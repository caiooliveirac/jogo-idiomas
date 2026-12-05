// Ficha do personagem e avisos de RPG (XP, nível, item…). Só lê o herói; trocar profissão chama o núcleo.
import type { Game } from '../core/game.ts'
import { STATS, fmtMoney, jobLevel, setJob, statLevel, xpToNext } from '../core/rpg.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
const STAT_PT: Record<string, string> = { escuta: 'Escuta', fala: 'Fala', leitura: 'Leitura', cultura: 'Cultura', folego: 'Fôlego' }

export function renderSheet(g: Game, onChange: () => void) {
  const h = g.state.hero, cat = g.rpg
  const name = (id: string) => cat.items.find(i => i.id === id)
  const items = Object.entries(h.items).filter(([, n]) => n > 0).map(([id, n]) => `<li>${esc(name(id)?.name ?? id)} <small>${esc(name(id)?.pt ?? '')}</small>${n > 1 ? ` ×${n}` : ''}</li>`).join('') || '<li>—</li>'
  const coll = h.collection.map(id => `<li>✦ ${esc(name(id)?.name ?? id)} <small>${esc(name(id)?.pt ?? '')}</small></li>`).join('') || '<li>—</li>'
  const friends = Object.entries(h.friends).map(([n, v]) => `<li>${esc(n)} ${'♥'.repeat(Math.min(v, 5))}</li>`).join('') || '<li>—</li>'
  const stats = STATS.map(s => {
    const lv = statLevel(h.stats[s]), next = 8 * lv * lv, prev = 8 * (lv - 1) * (lv - 1)
    return `<li><b>${STAT_PT[s]}</b> ${lv}<i style="--p:${Math.round((h.stats[s] - prev) / (next - prev) * 100)}%"></i></li>`
  }).join('')
  const jobs = cat.jobs.map(j => `<button class="job${h.job === j.id ? ' on' : ''}" data-j="${j.id}">${esc(j.pt)}<small>nv. ${jobLevel(h.jobs[j.id] ?? 0)}</small></button>`).join('')
  const skills = cat.skills.map(s => `<li class="${h.skills.includes(s.id) ? 'tem' : ''}">${h.skills.includes(s.id) ? '✓' : '🔒'} ${esc(s.pt)} <small>${esc(cat.jobs.find(j => j.id === s.job)?.pt ?? '')} nv. ${s.level}</small></li>`).join('')
  const el = $('#ficha')
  el.innerHTML = `<div class="card">
    <button class="fechar" aria-label="fechar">✕</button>
    <h2>Nível ${h.level} <small>${h.xp}/${xpToNext(h.level)} XP · ${fmtMoney(h.money)}</small></h2>
    <div class="xp"><i style="width:${Math.round(h.xp / xpToNext(h.level) * 100)}%"></i></div>
    <h3>Atributos <small>crescem com o uso do idioma</small></h3><ul class="stats">${stats}</ul>
    <h3>Profissão</h3><div class="jobs">${jobs}</div>
    <h3>Skills</h3><ul class="skills">${skills}</ul>
    <div class="cols"><div><h3>Inventário</h3><ul>${items}</ul></div><div><h3>Coleção</h3><ul>${coll}</ul></div><div><h3>Amizades</h3><ul>${friends}</ul></div></div>
  </div>`
  el.hidden = false
  el.querySelector<HTMLButtonElement>('.fechar')!.onclick = () => { el.hidden = true }
  el.querySelectorAll<HTMLButtonElement>('.job').forEach(b => b.onclick = () => {
    for (const e of setJob(h, b.dataset.j!, cat)) g.state.events.push({ ...e, t: g.state.t })
    onChange()
    renderSheet(g, onChange)
  })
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
