// Painel da estação: destinos, idioma, motivo narrativo/pista ativa (sem bloqueio por CEFR)
// e pistas de encomendas e descobertas ativas (Regra 4).
// Viagem gratuita e instantânea, todos-para-todos (issue #597): sem preço, sem cortesia, sem passagem.
// Viajar recarrega a página na cidade nova com o mesmo herói e o mesmo progresso salvo v3.
import { esc } from './vocab.ts'
import { langDisplayName } from './direcao-texto.ts'
import { activeDiscoveryTravelPrompts, type DiscoveryDef } from '../core/descobertas.ts'
import { activeOrderTravelPrompts, type OrderDef } from '../core/encomendas.ts'
import type { Game } from '../core/game.ts'
import { addDiaryEntry } from '../core/diario.ts'
import { fmtMoney } from '../core/rpg.ts'
import { travel, travelMotives, type TravelMotiveView, type WorldDef } from '../core/world.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T
let shownFor = ''

/** Legado (#597): a viagem é gratuita para todos; mantido só para a assinatura pública usada por testes antigos. */
export function hasPracticeFare(
  g: Game,
  orders: readonly OrderDef[],
  to: string,
  discoveries: readonly DiscoveryDef[] = [],
): boolean {
  const fromCity = g.state.hero.city
  const fromOrder = activeOrderTravelPrompts(orders, g.state.orders, fromCity).some(p =>
    p.toCity === to && p.replayFareIfBroke && g.state.orders[p.orderId]?.completedVariants.length > 0)
  if (fromOrder) return true
  return activeDiscoveryTravelPrompts(discoveries, g.state.discoveries, fromCity).some(p =>
    p.toCity === to && p.replayFareIfBroke && g.state.discoveries[p.discoveryId]?.completedVariants.length > 0)
}

/** Renderização pura do painel da estação (testável sem navegador). */
export function renderStationHtml(
  g: Game,
  world: WorldDef,
  motivesOrOrders?: readonly TravelMotiveView[] | readonly OrderDef[],
  errorOrDiscoveries?: string | readonly DiscoveryDef[],
): string {
  const errorMsg = typeof errorOrDiscoveries === 'string' ? errorOrDiscoveries : undefined
  const discoveries = typeof errorOrDiscoveries === 'string' ? [] : errorOrDiscoveries ?? []
  const orders = motivesOrOrders?.length && 'variants' in motivesOrOrders[0] ? motivesOrOrders as readonly OrderDef[] : []
  const motives = orders.length || !motivesOrOrders?.length ? undefined : motivesOrOrders as readonly TravelMotiveView[]
  const list = motives ?? travelMotives(world, g.city.id, g.state.flags, g.state.diary)
  const prompts = activeOrderTravelPrompts(orders, g.state.orders, g.city.id)
  const discoveryPrompts = activeDiscoveryTravelPrompts(discoveries, g.state.discoveries, g.city.id)
  const rendered = list.map(m => {
    const city = world.cities[m.to]
    const cityName = city?.content.name ?? m.cityName
    const country = city?.country ?? m.country
    const langText = `${langDisplayName(m.lang)} (${m.lang})`
    const orderPrompts = prompts.filter(p => p.toCity === m.to)
    const cityDiscoveryPrompts = discoveryPrompts.filter(p => p.toCity === m.to)
    const comPista = Boolean(m.temPista || orderPrompts.length || cityDiscoveryPrompts.length)
    const orderHtml = [
      ...orderPrompts.map(p => `<small class="destino-pista ativa estacao-pista">📜 <b>${esc(p.title)}:</b> ${esc(p.summary)}</small>`),
      ...cityDiscoveryPrompts.map(p => `<small class="destino-pista ativa estacao-pista descoberta">🗺️ <b>${esc(p.title)}:</b> ${esc(p.summary)}</small>`),
    ].join('')
    const pistaBadge = m.temPista
      ? `<small class="destino-pista ativa" data-pista-ativa="true"><span class="ev-tag ok">Pista ativa</span> ${esc(m.motivo)}${m.destinoLocal ? ` · ${esc(m.destinoLocal)}` : ''}</small>`
      : `<small class="destino-pista livre" data-pista-ativa="false"><span class="ev-tag">Exploração livre</span> ${esc(m.motivo)}</small>`
    const html = `<button type="button" class="destino${comPista ? ' com-pista' : ''}" data-to="${esc(m.to)}" data-bloqueada-por-nivel="false">` +
      `<strong>🚆 ${esc(cityName)}</strong>` +
      `<small class="destino-meta">${esc(country)} · ${esc(langText)} · grátis · instantâneo</small>` +
      pistaBadge + orderHtml +
      `<small class="destino-nivel">${esc(m.avisoNivel)}</small>` +
      `</button>`
    return { comPista, html }
  })
  // Pista ativa (flags/diário, encomenda ou descoberta) sempre primeiro; ordem estável para o resto.
  const opts = [...rendered].sort((a, b) => Number(b.comPista) - Number(a.comPista)).map(r => r.html).join('')

  const emptyNote = list.length === 0 ? '<p class="estacao-vazia"><small>Nenhum trem disponível nesta estação.</small></p>' : ''
  const errHtml = errorMsg
    ? `<p class="erro" role="alert">${esc(errorMsg)}</p>`
    : '<p class="erro" role="alert" hidden></p>'

  return `<b>Estação</b> <small>você tem ${esc(fmtMoney(g.state.hero.money))} · nível ${esc(g.state.level)}</small>` +
    `<p class="estacao-livre"><small>Viagem gratuita e instantânea para todas as cidades — sem saldo, sem nível, sem passagem. Viagem livre em qualquer nível (A1, A2 ou B1) — sem bloqueio por CEFR.</small></p>` +
    `<div class="destinos">${opts}</div>${emptyNote}${errHtml}`
}

/** Tenta embarcar no trem a partir da estação: gratuito e instantâneo; erro legível só para destino inválido. */
export function requestStationTravel(
  g: Game,
  world: WorldDef,
  to: string,
  orders: readonly OrderDef[] = [],
  discoveries: readonly DiscoveryDef[] = [],
): { ok: true; to: string; cityName: string } | { ok: false; error: string } {
  if (g.state.hero.city !== g.city.id) return { ok: false, error: 'Viagem já iniciada.' }
  const r = travel(g.state.hero, world, to, hasPracticeFare(g, orders, to, discoveries))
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
  motivesOrOrders?: readonly TravelMotiveView[] | readonly OrderDef[],
  blocked = false,
  discoveries: readonly DiscoveryDef[] = [],
) {
  const el = $('#estacao')
  if (g.state.hero.city !== g.city.id) return
  const st = g.state.atStation
  if (blocked || g.state.interior || !st || g.state.phase === 'dialogo') { el.hidden = true; shownFor = ''; return }
  const orders = motivesOrOrders?.length && 'variants' in motivesOrOrders[0] ? motivesOrOrders as readonly OrderDef[] : []
  const motives = orders.length ? undefined : motivesOrOrders as readonly TravelMotiveView[] | undefined
  const resolvedMotives = motives ?? travelMotives(world, g.city.id, g.state.flags, g.state.diary)
  const ordersSig = Object.values(g.state.orders).map(o => `${o.orderId}:${o.stage}`).sort().join('|')
  const discoveriesSig = Object.values(g.state.discoveries).map(d => `${d.discoveryId}:${d.stage}`).sort().join('|')
  const key = `${ordersSig}|${discoveriesSig}|${st}|${g.state.hero.money}|${g.state.level}|${g.state.diary.entries.length}|${resolvedMotives.map(m => `${m.to}:${m.pistasAtivas.join(',')}`).join(';')}`
  if (shownFor === key) { el.hidden = false; return }
  shownFor = key
  el.innerHTML = renderStationHtml(g, world, orders.length ? orders : resolvedMotives, discoveries)
  el.hidden = false
  el.querySelectorAll<HTMLButtonElement>('button[data-to]').forEach(b => b.onclick = () => {
    if (g.state.interior || g.state.atStation !== st || g.state.phase === 'dialogo') return
    const res = requestStationTravel(g, world, b.dataset.to!, orders, discoveries)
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

/** Troca de cidade em página (#595): esquece o painel da cidade anterior (senão a chave igual reaproveita o "🚆 …"). */
export function resetStationPanel() {
  shownFor = ''
  const el = document.querySelector('#estacao') as HTMLElement | null
  if (el) { el.hidden = true; el.innerHTML = '' }
}
