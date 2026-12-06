// Painel da estação: destinos, idioma, tempo, preço e motivo narrativo/pista ativa (sem bloqueio por CEFR).
// Viajar recarrega a página na cidade nova com o mesmo herói.
import { esc } from './vocab.ts'
import type { Game } from '../core/game.ts'
import { addDiaryEntry } from '../core/diario.ts'
import { fmtMoney } from '../core/rpg.ts'
import { travel, travelMotives, type TravelMotiveView, type WorldDef } from '../core/world.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T
let shownFor = ''

const LANG_NAMES: Record<string, string> = {
  de: 'alemão',
  fr: 'francês',
  en: 'inglês',
  es: 'espanhol',
}

function langLabel(lang: string): string {
  return LANG_NAMES[lang.trim().toLowerCase()] ?? lang
}

/** Renderização pura do painel da estação (testável sem navegador). */
export function renderStationHtml(
  g: Game,
  world: WorldDef,
  motives?: TravelMotiveView[],
  errorMsg?: string,
): string {
  const list = motives ?? travelMotives(world, g.city.id, g.state.flags, g.state.diary)
  const opts = list.map(m => {
    const city = world.cities[m.to]
    const cityName = city?.content.name ?? m.cityName
    const country = city?.country ?? m.country
    const langText = `${langLabel(m.lang)} (${m.lang})`
    const priceLabel = m.returnIfBroke && g.state.hero.money < m.price ? 'retorno de cortesia' : fmtMoney(m.price)
    const pistaBadge = m.temPista
      ? `<small class="destino-pista ativa" data-pista-ativa="true"><span class="ev-tag ok">Pista ativa</span> ${esc(m.motivo)}${m.destinoLocal ? ` · ${esc(m.destinoLocal)}` : ''}</small>`
      : `<small class="destino-pista livre" data-pista-ativa="false"><span class="ev-tag">Exploração livre</span> ${esc(m.motivo)}</small>`
    return `<button type="button" class="destino${m.temPista ? ' com-pista' : ''}" data-to="${esc(m.to)}" data-bloqueada-por-nivel="false">` +
      `<strong>🚆 ${esc(cityName)}</strong>` +
      `<small class="destino-meta">${esc(country)} · ${esc(langText)} · ${esc(String(m.minutes))} min · ${esc(priceLabel)}</small>` +
      pistaBadge +
      `<small class="destino-nivel">${esc(m.avisoNivel)}</small>` +
      `</button>`
  }).join('')

  const emptyNote = list.length === 0 ? '<p class="estacao-vazia"><small>Nenhum trem disponível nesta estação.</small></p>' : ''
  const errHtml = errorMsg
    ? `<p class="erro" role="alert">${esc(errorMsg)}</p>`
    : '<p class="erro" role="alert" hidden></p>'

  return `<b>Estação</b> <small>você tem ${esc(fmtMoney(g.state.hero.money))} · nível ${esc(g.state.level)}</small>` +
    `<p class="estacao-livre"><small>Viagem livre em qualquer nível (A1, A2 ou B1) — sem bloqueio por CEFR.</small></p>` +
    `<div class="destinos">${opts}</div>${emptyNote}${errHtml}`
}

/** Tenta embarcar no trem a partir da estação, retornando erro legível quando falta dinheiro. */
export function requestStationTravel(
  g: Game,
  world: WorldDef,
  to: string,
): { ok: true; to: string; cityName: string } | { ok: false; error: string } {
  if (g.state.hero.city !== g.city.id) return { ok: false, error: 'Viagem já iniciada.' }
  const r = travel(g.state.hero, world, to)
  if (!r.ok) return { ok: false, error: `Não dá: ${r.why}.` }
  const from = g.city.id
  g.state.diary = addDiaryEntry(g.state.diary, {
    id: `viagem:realizada:${from}:${to}`, city: from, targetCity: to, kind: 'viagem',
    title: `Viagem para ${world.cities[to].content.name}`,
    detail: 'Embarque realizado de trem.', resolved: true,
    place: world.cities[to].map.stations?.[0]?.label,
  }, g.state.clockBase + Math.round(g.state.t * 1000))
  g.state.memoryRevision++
  for (const e of r.events) g.state.events.push({ ...e, t: g.state.t })
  return { ok: true, to, cityName: world.cities[to].content.name }
}

export function stationPanel(
  g: Game,
  world: WorldDef,
  onTravel: (to: string) => void,
  motives?: TravelMotiveView[],
) {
  const el = $('#estacao')
  if (g.state.hero.city !== g.city.id) return
  const st = g.state.atStation
  if (!st || g.state.phase !== 'explorar') { el.hidden = true; shownFor = ''; return }
  const resolvedMotives = motives ?? travelMotives(world, g.city.id, g.state.flags, g.state.diary)
  const key = `${st}|${g.state.hero.money}|${g.state.level}|${g.state.diary.entries.length}|${resolvedMotives.map(m => `${m.to}:${m.pistasAtivas.join(',')}`).join(';')}`
  if (shownFor === key) { el.hidden = false; return }
  shownFor = key
  el.innerHTML = renderStationHtml(g, world, resolvedMotives)
  el.hidden = false
  el.querySelectorAll<HTMLButtonElement>('button[data-to]').forEach(b => b.onclick = () => {
    const res = requestStationTravel(g, world, b.dataset.to!)
    if (!res.ok) {
      const e = el.querySelector<HTMLElement>('.erro')!
      e.hidden = false
      e.textContent = res.error
      return
    }
    el.innerHTML = `<p class="viagem">🚆 ${esc(res.cityName)}…</p>`
    onTravel(res.to)
  })
}
