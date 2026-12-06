// Painel da estação: destinos, tempo, preço e pistas narrativas de encomendas ativas (Regra 4).
// Viajar recarrega a página na cidade nova com o mesmo herói e o mesmo progresso salvo v3.
import { activeOrderTravelPrompts, type OrderDef } from '../core/encomendas.ts'
import type { Game } from '../core/game.ts'
import { fmtMoney } from '../core/rpg.ts'
import { destinations, travel, type WorldDef } from '../core/world.ts'
import { esc } from './vocab.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T
let shownFor = ''

export function hasPracticeFare(g: Game, orders: readonly OrderDef[], to: string): boolean {
  return activeOrderTravelPrompts(orders, g.state.orders, g.state.hero.city).some(p =>
    p.toCity === to && p.replayFareIfBroke && g.state.orders[p.orderId]?.completedVariants.length > 0)
}

/** Função pura: renderiza o HTML do painel da estação com motivos narrativos de encomendas ativas. */
export function renderStationHtml(
  g: Game,
  world: WorldDef,
  orders: readonly OrderDef[] = [],
): string {
  const fromCity = g.state.hero.city
  const prompts = activeOrderTravelPrompts(orders, g.state.orders, fromCity)

  const opts = destinations(world, fromCity).map(d => {
    const c = world.cities[d.to]
    const priceLabel = g.state.hero.money < d.price
      ? d.returnIfBroke ? 'retorno de cortesia' : hasPracticeFare(g, orders, d.to) ? 'passagem de prática' : fmtMoney(d.price)
      : fmtMoney(d.price)
    const cityPrompts = prompts.filter(p => p.toCity === d.to)
    const promptHtml = cityPrompts.length
      ? cityPrompts.map(p => `<span class="estacao-pista">📜 <b>${esc(p.title)}:</b> ${esc(p.summary)}</span>`).join('')
      : ''
    return `<button type="button" class="alvo-toque${cityPrompts.length ? ' com-pista' : ''}" data-to="${esc(d.to)}">🚆 ${esc(c.content.name)}<small>${esc(c.country)} · ${d.minutes} min · ${esc(priceLabel)}</small>${promptHtml}</button>`
  }).join('')

  return `<b>Estação</b> <small>você tem ${esc(fmtMoney(g.state.hero.money))}</small><div class="destinos">${opts}</div><p class="erro" hidden></p>`
}

export function stationPanel(
  g: Game,
  world: WorldDef,
  onTravel: (to: string) => void,
  orders: readonly OrderDef[] = [],
  blocked = false,
) {
  const el = $('#estacao')
  const st = g.state.atStation
  if (blocked || g.state.interior || !st || g.state.phase === 'dialogo') { el.hidden = true; shownFor = ''; return }
  const ordersSig = Object.values(g.state.orders).map(o => `${o.orderId}:${o.stage}`).sort().join('|')
  const key = `${st}:${g.state.hero.money}:${ordersSig}`
  if (shownFor === key) { el.hidden = false; return }
  shownFor = key
  el.innerHTML = renderStationHtml(g, world, orders)
  el.hidden = false
  el.querySelectorAll<HTMLButtonElement>('button[data-to]').forEach(b => b.onclick = () => {
    if (g.state.interior || g.state.atStation !== st || g.state.phase === 'dialogo') return
    const r = travel(g.state.hero, world, b.dataset.to!, hasPracticeFare(g, orders, b.dataset.to!))
    if (!r.ok) { const e = el.querySelector<HTMLElement>('.erro')!; e.hidden = false; e.textContent = `Não dá: ${r.why}.`; return }
    for (const e of r.events) g.state.events.push({ ...e, t: g.state.t })
    el.innerHTML = `<p class="viagem">🚆 ${esc(world.cities[b.dataset.to!].content.name)}…</p>`
    onTravel(b.dataset.to!)
  })
}
