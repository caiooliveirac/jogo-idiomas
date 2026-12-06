// Painel da estação: destinos, tempo e preço; viajar recarrega a página na cidade nova com o mesmo herói.
import type { Game } from '../core/game.ts'
import { fmtMoney } from '../core/rpg.ts'
import { destinations, travel, type WorldDef } from '../core/world.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T
let shownFor = ''

export function stationPanel(g: Game, world: WorldDef, onTravel: (to: string) => void) {
  const el = $('#estacao')
  const st = g.state.atStation
  if (!st || g.state.phase === 'dialogo') { el.hidden = true; shownFor = ''; return }
  if (shownFor === st + g.state.hero.money) { el.hidden = false; return }
  shownFor = st + g.state.hero.money
  const opts = destinations(world, g.state.hero.city).map(d => {
    const c = world.cities[d.to]
    return `<button data-to="${d.to}">🚆 ${c.content.name}<small>${c.country} · ${d.minutes} min · ${d.returnIfBroke && g.state.hero.money < d.price ? 'retorno de cortesia' : fmtMoney(d.price)}</small></button>`
  }).join('')
  el.innerHTML = `<b>Estação</b> <small>você tem ${fmtMoney(g.state.hero.money)}</small><div class="destinos">${opts}</div><p class="erro" hidden></p>`
  el.hidden = false
  el.querySelectorAll<HTMLButtonElement>('button[data-to]').forEach(b => b.onclick = () => {
    const r = travel(g.state.hero, world, b.dataset.to!)
    if (!r.ok) { const e = el.querySelector<HTMLElement>('.erro')!; e.hidden = false; e.textContent = `Não dá: ${r.why}.`; return }
    for (const e of r.events) g.state.events.push({ ...e, t: g.state.t })
    el.innerHTML = `<p class="viagem">🚆 ${world.cities[b.dataset.to!].content.name}…</p>`
    onTravel(b.dataset.to!)
  })
}
