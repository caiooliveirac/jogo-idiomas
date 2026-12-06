// Painel da estação: destinos, tempo, preço e motivos narrativos de viagem (#8, regra 4).
// Viajar recarrega a página na cidade nova preservando herói, diário e progresso do mundo.
import type { Game } from '../core/game.ts'
import { fmtMoney } from '../core/rpg.ts'
import { travel, travelMotives, type TravelMotive, type WorldDef } from '../core/world.ts'
import { esc } from './vocab.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T
let shownFor = ''

export interface StationHtmlOpts {
  cityName: string
  moneyCents: number
  motives: readonly TravelMotive[]
  error?: string
}

/** Função pura: renderiza o painel da estação com motivos narrativos de viagem (testável sem navegador). */
export function renderStationHtml(opts: StationHtmlOpts): string {
  const { cityName, moneyCents, motives, error } = opts
  const cards = motives.map(m => `<button type="button" class="destino-btn alvo-toque${m.motivated ? ' motivado' : ''}" data-to="${esc(m.to)}">
      <div class="destino-topo">
        <strong>🚆 ${esc(m.cityName)}</strong>
        <small>${esc(m.country)} · ${m.minutes} min · ${esc(fmtMoney(m.price))}</small>
      </div>
      <div class="destino-motivo">
        <span class="motivo-badge ${m.motivated ? 'pista' : 'livre'}">${m.motivated ? '★ Motivo por pista' : 'Exploração livre'}</span>
        <b>${esc(m.headline)}</b>
        <small>${esc(m.detail)}</small>
      </div>
    </button>`).join('')

  return `<div class="estacao-topo">
      <b>Estação · ${esc(cityName.split('·')[0].trim())}</b>
      <small>você tem ${esc(fmtMoney(moneyCents))}</small>
    </div>
    <div class="destinos">${cards}</div>
    <p class="erro"${error ? '' : ' hidden'}>${error ? esc(error) : ''}</p>`
}

export function stationPanel(g: Game, world: WorldDef, onTravel: (to: string) => void) {
  const el = $('#estacao')
  const st = g.state.atStation
  if (!st || g.state.phase === 'dialogo') { el.hidden = true; shownFor = ''; return }
  const motives = travelMotives(world, g.city.id, g.state.flags, g.state.diary)
  const sig = `${st}|${g.state.hero.money}|${motives.map(m => `${m.to}:${m.motivated}:${m.clueIds.join(',')}`).join(';')}`
  if (shownFor === sig) { el.hidden = false; return }
  shownFor = sig
  el.innerHTML = renderStationHtml({
    cityName: g.city.name,
    moneyCents: g.state.hero.money,
    motives,
  })
  el.hidden = false
  el.querySelectorAll<HTMLButtonElement>('button[data-to]').forEach(b => b.onclick = () => {
    const to = b.dataset.to!
    const r = travel(g.state.hero, world, to)
    if (!r.ok) {
      const e = el.querySelector<HTMLElement>('.erro')!
      e.hidden = false
      e.textContent = `Não dá: ${r.why}.`
      return
    }
    for (const e of r.events) g.state.events.push({ ...e, t: g.state.t })
    el.innerHTML = `<p class="viagem">🚆 ${esc(world.cities[to].content.name)}…</p>`
    setTimeout(() => onTravel(to), 1600)
  })
}
