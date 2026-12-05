// Interface HTML por cima do canvas (T-03). Português na UI, alemão no conteúdo.
import type { Game } from '../core/game.ts'
import { askHelp, catchable, choose, grab, hint, lockedChoices, sayFree, useGloss, visibleChoices } from '../core/game.ts'
import type { Level, Line } from '../core/types.ts'
import { LEVELS } from '../core/types.ts'
import { toReview, type Lex } from '../core/lexicon.ts'
import { pathLength } from '../core/map.ts'
import { speak } from '../audio.ts'
import type { View } from '../render/scene.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T

const LEVEL_HINT: Record<Level, string> = {
  A1: 'Gestos, duas palavras e tradução sempre visível.',
  A2: 'Tradução só ao tocar. Reconheça as coisas pela descrição.',
  B1: 'Sem seta e sem tradução fácil: o que dizem fora da tela guia você.',
}

function esc(s: string) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!)) }

export function startScreen(onStart: (l: Level) => void, visits: number, friend: boolean) {
  const el = $('#inicio')
  el.innerHTML = `<div class="card">
    <h1>Freiburg <span>· Münsterplatz</span></h1>
    <p class="sub">${visits ? `Visita nº ${visits + 1}.${friend ? ' A Lena lembra de você.' : ''}` : 'Uma manhã na praça da catedral.'} Escolha o nível do seu alemão:</p>
    <div class="levels">${LEVELS.map(l => `<button data-l="${l}"><b>${l}</b><small>${LEVEL_HINT[l]}</small></button>`).join('')}</div>
    <p class="hint">Toque ou clique no chão para andar. Teclado: WASD ou setas; espaço pega ou empurra.</p>
  </div>`
  el.querySelectorAll<HTMLButtonElement>('button[data-l]').forEach(b => b.onclick = () => { el.hidden = true; onStart(b.dataset.l as Level) })
}

export interface Hud { update(g: Game, view: View): void }

type SR = { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start(): void }

export function createHud(ref: { current: Game | null }, onEnd: (g: Game) => Lex): Hud {
  let lastShown: Line[] | null = null
  let lastPhase = ''
  let bubbleKey = ''
  const labels = new Map<string, HTMLElement>()

  $('#acao').onclick = () => { if (ref.current) grab(ref.current) }

  function renderDialog(g: Game) {
    const s = g.state
    const gloss = g.city.tuning[s.level].gloss
    const names = g.city.speakers
    const lines = s.shown.map((l, i) => `<div class="fala ${l.who}">
        <b>${esc(names[l.who] ?? l.who)}</b><span class="de">${esc(l.de)}</span>
        ${gloss === 'sempre' ? `<span class="pt">${esc(l.pt)}</span>` : `<button class="glosa" data-i="${i}">ver tradução</button><span class="pt" hidden>${esc(l.pt)}</span>`}
      </div>`).join('')
    const showChoicePt = gloss === 'sempre' || s.nodeMistakes >= 2
    const cs = visibleChoices(g)
    const choices = cs.map((c, i) => `<button class="escolha${c.info ? ' info' : ''}" data-c="${i}">${esc(c.de)}${showChoicePt ? `<small>${esc(c.pt)}</small>` : ''}</button>`).join('')
    const locked = lockedChoices(g).map(c => {
      const sk = g.rpg.skills.find(k => k.id === c.skill)
      return `<button class="escolha trancada" disabled>🔒 ${esc(sk?.pt ?? c.skill ?? '')} <small>skill de ${esc(g.rpg.jobs.find(j => j.id === sk?.job)?.pt ?? '?')}</small></button>`
    }).join('')
    const box = $('#dialogo')
    box.innerHTML = `<div class="falas">${lines}</div>
      <div class="apoio"><button data-h="repeat">🔁 ${esc(g.city.helpers.repeat)}</button><button data-h="slow">🐢 ${esc(g.city.helpers.slow)}</button></div>
      ${s.nodeMistakes >= 2 && gloss !== 'sempre' ? '<p class="ajuda">Dica: a tradução das respostas apareceu.</p>' : ''}
      <div class="escolhas">${choices}${locked}</div>
      <form class="livre"><input name="t" placeholder="Ou responda com suas palavras…" autocomplete="off" lang="de"><button type="button" class="mic" title="falar">🎤</button><button>➤</button></form>`
    box.querySelectorAll<HTMLButtonElement>('.glosa').forEach(b => b.onclick = () => {
      b.hidden = true
      ;(b.nextElementSibling as HTMLElement).hidden = false
      if (gloss === 'ajuda') useGloss(g)
    })
    box.querySelectorAll<HTMLButtonElement>('.escolha').forEach(b => b.onclick = () => choose(g, cs[Number(b.dataset.c)]))
    box.querySelectorAll<HTMLButtonElement>('[data-h]').forEach(b => b.onclick = () => {
      const kind = b.dataset.h as 'repeat' | 'slow'
      askHelp(g, kind)
      speak(s.shown, kind === 'slow' ? 0.72 : 1)
      if (kind === 'slow') box.querySelectorAll<HTMLElement>('.fala .pt').forEach(p => { if (s.level === 'A1' || s.level === 'A2') p.hidden = false })
    })
    const form = box.querySelector('form')!
    const input = form.querySelector('input')!
    form.onsubmit = e => { e.preventDefault(); const t = input.value.trim(); if (t) sayFree(g, t); input.value = '' }
    const Rec = (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition
    const mic = form.querySelector<HTMLButtonElement>('.mic')!
    if (!Rec) mic.hidden = true
    else mic.onclick = () => {
      const r = new Rec(); r.lang = 'de-DE'; r.interimResults = false
      mic.classList.add('on')
      r.onresult = e => { const t = e.results[0][0].transcript; input.value = t; sayFree(g, t) }
      r.onend = () => mic.classList.remove('on')
      r.start()
    }
  }

  function renderEnd(g: Game, lex: Lex) {
    const s = g.state
    const item = s.flags.find(f => f.startsWith('item:'))?.slice(5)
    const rows = g.city.lexicon.filter(w => lex[w.de]).map(w => {
      const v = lex[w.de], now = s.lex[w.de]
      return `<tr><td><b>${esc(w.de)}</b> <small>${esc(w.pt)}</small></td><td>${v.heard}${now?.heard ? ` <i>+${now.heard}</i>` : ''}</td><td>${v.understood}${now?.understood ? ` <i>+${now.understood}</i>` : ''}</td><td>${v.said}${now?.said ? ` <i>+${now.said}</i>` : ''}</td></tr>`
    }).join('')
    const review = toReview(lex, 4)
    const changed = s.log.length ? s.log.map(l => `<li>${esc(l)}</li>`).join('') : '<li>—</li>'
    $('#fim').innerHTML = `<div class="card">
      <h2>Até amanhã, Freiburg · ${s.level}</h2>
      <ul class="res">
        ${g.city.lostItem ? '' : '<!--'}<li>Lena: <b>${s.flags.includes('devolvido') ? (s.flags.includes('pego') ? 'barquinho salvo antes da grade' : 'barquinho resgatado da grade') : 'não ajudou'}</b>${s.flags.includes('devolvido') ? ' · agora ela lembra de você' : ''}</li>${g.city.lostItem ? '' : '-->'}
        ${s.race === null && (s.flags.includes('venceu') || s.flags.includes('perdeu')) ? `<li>Corrida de barquinhos: <b>${s.flags.includes('venceu') ? 'você ganhou' : 'a Lena ganhou'}</b></li>` : ''}
        ${s.flags.includes('rennen:nein') ? '<li>Corrida de barquinhos: <b>fica para amanhã</b></li>' : ''}
        ${item ? `<li>Padaria da Frau Hug: <b>${esc(item)}</b>${s.flags.includes('tuete:ja') ? ' numa Tüte' : ''}</li>` : ''}
        <li>Respostas que não faziam sentido: <b>${s.stats.mistakes}</b> · perguntas por curiosidade: <b>${s.stats.info}</b> · frases livres: <b>${s.stats.freeText}</b></li>
      </ul>
      <h3>O que o seu alemão mudou</h3><ul>${changed}</ul>
      <h3>Palavras (total · <i>+hoje</i>)</h3>
      <table class="lex"><tr><th></th><th>ouviu</th><th>entendeu</th><th>disse</th></tr>${rows}</table>
      ${review.length ? `<p class="hint">Na próxima cena você vai precisar <b>dizer</b>: ${review.map(esc).join(', ')}. Ex.: pedir uma Tüte na feira de amanhã.</p>` : ''}
      <button id="seguir">Continuar passeando</button> <button id="denovo" class="sec">Jogar de novo</button>
    </div>`
    $('#fim').hidden = false
    $('#denovo').onclick = () => location.reload()
    $('#seguir').onclick = () => { $('#fim').hidden = true; g.state.phase = 'explorar' }
  }

  return {
    update(g, view) {
      const s = g.state
      $('#nivel').textContent = s.level
      $('#objetivo').textContent = hint(g)

      const box = $('#dialogo')
      if (s.phase === 'dialogo') {
        if (s.shown !== lastShown) { lastShown = s.shown; renderDialog(g); speak(s.shown) }
        box.hidden = false
      } else { box.hidden = true; lastShown = null }

      const c = catchable(g)
      const btn = $('#acao')
      btn.hidden = !c
      if (c) btn.textContent = s.phase === 'regata' ? 'Empurrar o barco' : 'Pegar este barco'

      const bar = $('#corrida')
      const real = s.phase === 'regata' ? s.race?.mine : s.boat === 'fugindo' && s.flags.includes('ajudando') ? s.boats.find(b => !b.decoy) : undefined
      bar.hidden = !real
      if (real) {
        const path = s.phase === 'regata' ? g.racePath : g.path
        const L = pathLength(path)
        ;($('#corrida i')).style.width = `${Math.min(100, real.s / L * 100)}%`
        const her = $('#corrida b')
        her.hidden = s.phase !== 'regata'
        if (s.race) her.style.left = `${Math.min(100, s.race.hers.s / L * 100)}%`
        bar.dataset.fim = s.phase === 'regata' ? 'Kaufhaus' : 'grade'
      }

      const bub = $('#balao')
      if (s.bubble) {
        const p = view.project(s.bubble.at, 2.6)
        bub.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`
        const key = s.bubble.line.de + s.bubble.until
        if (key !== bubbleKey) {
          bubbleKey = key
          const gloss = g.city.tuning[s.level].gloss
          bub.innerHTML = `<b>${esc(g.city.speakers[s.bubble.line.who] ?? s.bubble.line.who)}</b> ${esc(s.bubble.line.de)}${gloss === 'sempre' ? `<small>${esc(s.bubble.line.pt)}</small>` : ''}`
          speak([s.bubble.line])
        }
        bub.hidden = false
      } else { bub.hidden = true; bubbleKey = '' }

      const tags: [string, { x: number; z: number }, number][] = [
        ...g.map.labels.map(l => [l.text, l.at, 0.3] as [string, { x: number; z: number }, number]),
        ...g.city.npcs.filter(n => n.node).map(n => [g.city.speakers[n.who] ?? n.id, n.at, 2.3] as [string, { x: number; z: number }, number]),
        ...(g.map.stations ?? []).map(st => [`🚉 ${st.label}`, st.at, 0.3] as [string, { x: number; z: number }, number]),
      ]
      if (g.city.lostItem) tags.push([s.flags.includes('devolvido') || s.flags.includes('amiga') ? 'Lena ♥' : 'Lena', s.lena, 1.6])
      for (const [text, at, y] of tags) {
        const key = text.startsWith('Lena') ? 'Lena' : text
        let el = labels.get(key)
        if (!el) { el = document.createElement('div'); el.className = 'rotulo' + (y > 1 ? ' npc' : ''); $('#rotulos').appendChild(el); labels.set(key, el) }
        el.textContent = text
        const p = view.project(at, y)
        el.hidden = !p.visible
        el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`
      }

      if (s.phase === 'fim' && lastPhase !== 'fim') renderEnd(g, onEnd(g))
      lastPhase = s.phase
    },
  }
}
