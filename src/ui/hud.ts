// Interface HTML por cima do canvas (T-03 + issues #3, #4, #7 e #28). Português na UI, idioma alvo no conteúdo.
import type { Game } from '../core/game.ts'
import {
  activeChallenge, askHelp, askNpcOutOfQuest, catchable, choose, focusNpc, grab, hint,
  lockedChoices, sayFree, triggerProfessionAction, useGloss, visibleChoices,
} from '../core/game.ts'
import type { Level, Line } from '../core/types.ts'
import { LEVELS } from '../core/types.ts'
import { type Lex } from '../core/lexicon.ts'
import { pathLength } from '../core/map.ts'
import { fmtMoney } from '../core/rpg.ts'
import { availableProfessionActions, type ProfessionActionKind } from '../core/profissoes.ts'
import { suggestedQuestionsForNpc } from '../core/conhecimento.ts'
import { hasAudio, speak } from '../audio.ts'
import type { View } from '../render/scene.ts'
import { cityChallenges, isChallengeDone, langDisplayName, questEvidence, savedWords, type ChoiceReason } from './pedagogia-bridge.ts'
import { dueWords } from '../core/vocab.ts'
import { esc, renderVocabText, type OpenVocabRequest } from './vocab.ts'
import { renderSessionEvidenceSummary } from './missao.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T

const LEVEL_HINT: Record<Level, string> = {
  A1: 'Gestos, duas palavras e tradução sempre visível.',
  A2: 'Tradução só ao tocar. Reconheça as coisas pela descrição.',
  B1: 'Sem seta e sem tradução fácil: o que dizem fora da tela guia você.',
}

const PROF_KIND_LABEL: Record<ProfessionActionKind, string> = {
  avaliar: 'Avaliar',
  negociar: 'Negociar',
  fabricar: 'Fabricar',
  investigar: 'Investigar',
  trocar: 'Trocar',
  transportar: 'Rota',
}

export function startScreen(onStart: (l: Level) => void, visits: number, friend: boolean, cityName = 'Freiburg · Münsterplatz', lang = 'de') {
  const el = $('#inicio')
  const [cityMain, place] = cityName.split('·').map(x => x.trim())
  const langName = langDisplayName(lang)
  el.innerHTML = `<div class="card">
    <h1>${esc(cityMain)}${place ? ` <span>· ${esc(place)}</span>` : ''}</h1>
    <p class="sub">${visits ? `Visita nº ${visits + 1}.${friend ? ' A praça lembra das suas escolhas.' : ''}` : 'Uma praça viva com vários moradores disponíveis ao mesmo tempo.'} Escolha o nível do seu ${esc(langName)}:</p>
    <div class="levels">${LEVELS.map(l => `<button data-l="${l}"><b>${l}</b><small>${LEVEL_HINT[l]}</small></button>`).join('')}</div>
    <p class="hint">Toque ou clique no chão para andar. Teclado: WASD ou setas; espaço pega ou empurra.</p>
  </div>`
  el.querySelectorAll<HTMLButtonElement>('button[data-l]').forEach(b => b.onclick = () => { el.hidden = true; onStart(b.dataset.l as Level) })
}

function activeDialogNpcId(g: Game): string | null {
  const s = g.state
  if (s.talking) return s.talking
  if (s.node?.startsWith('lena')) return 'lena'
  return null
}

/**
 * Função pura: devolve o HTML do diálogo com palavras/expressões do lexicon tocáveis,
 * respeito à regra de `gloss` (A1/A2/B1), ações reais de profissão (#4) e
 * seção retrátil "Perguntar fora de missão" (#7). Testável sem navegador.
 */
export function renderDialogHtml(g: Game): string {
  const s = g.state
  const gloss = g.city.tuning[s.level].gloss
  const names = g.city.speakers
  const npcId = activeDialogNpcId(g)

  const lines = s.shown.map((l, i) => `<div class="fala ${esc(l.who)}">
      <b>${esc(names[l.who] ?? l.who)}</b><span class="de" lang="${esc(g.city.lang)}">${renderVocabText(l.de, g.city.lexicon, { lineIdx: i, source: 'dialogo' })}</span>
      ${gloss === 'sempre' ? `<span class="pt">${esc(l.pt)}</span>` : `<button type="button" class="glosa" data-i="${i}" aria-label="${esc(`Ver tradução da fala ${i + 1}`)}">ver tradução</button><span class="pt" hidden>${esc(l.pt)}</span>`}
    </div>`).join('')
  const showChoicePt = gloss === 'sempre' || s.nodeMistakes >= 2
  const cs = visibleChoices(g)
  const choices = cs.map((c, i) => `<button type="button" class="escolha${c.info ? ' info' : ''}" data-c="${i}">${esc(c.de)}${showChoicePt ? `<small>${esc(c.pt)}</small>` : ''}</button>`).join('')
  const wordsInChoices = g.city.lexicon.filter(w => cs.some(c => new RegExp(w.re, 'i').test(c.de)))
  const choiceVocab = wordsInChoices.length ? `<p class="choice-vocab"><small>Palavras das respostas:</small> ${wordsInChoices.map(w =>
    renderVocabText(w.de, [w], { source: 'dialogo', context: cs.find(c => new RegExp(w.re, 'i').test(c.de))?.de })).join(' ')}</p>` : ''
  const locked = lockedChoices(g).map(c => {
    const sk = g.rpg.skills.find(k => k.id === c.skill)
    return `<button type="button" class="escolha trancada" disabled>🔒 ${esc(sk?.pt ?? c.skill ?? '')} <small>skill de ${esc(g.rpg.jobs.find(j => j.id === sk?.job)?.pt ?? '?')}</small></button>`
  }).join('')

  // (b) Ações reais de profissão disponíveis para este NPC (#4)
  const profBlock = (() => {
    if (!npcId) return ''
    const actions = availableProfessionActions(s.hero, npcId, s.flags, g.city.id)
    if (!actions.length) return ''
    const unlockedBtns = actions
      .filter(a => a.unlocked)
      .map(a => `<button type="button" class="prof-btn alvo-toque${a.done ? ' feita' : ''}" data-prof-action="${esc(a.action.id)}">
          <span class="prof-tag">${esc(PROF_KIND_LABEL[a.action.kind])}</span>
          <strong>${a.done ? '✓ ' : ''}${esc(a.action.title)}</strong>
          <small>${esc(a.action.description)}</small>
        </button>`).join('')
    const lockedHints = actions
      .filter(a => !a.unlocked)
      .slice(0, 2)
      .map(a => `<span class="prof-locked">🔒 ${esc(a.action.title)} <small>(${esc(a.reason ?? 'troque a profissão na Ficha')})</small></span>`)
      .join('')
    const res = s.lastProfessionResult && s.lastProfessionResult.npcId === npcId ? s.lastProfessionResult : null
    const feedbackHtml = res
      ? `<div class="prof-feedback ${res.ok ? 'ok' : 'erro'}" role="status">
          <strong>${esc(res.feedback)}</strong>
          ${res.fairPriceCents ? `<small>Preço justo revelado: ${esc(fmtMoney(res.fairPriceCents))}</small>` : ''}
          ${res.discountCents ? `<small>Desconto aplicado: +${esc(fmtMoney(res.discountCents))}</small>` : ''}
          ${res.craftedItemId ? `<small>Item fabricado no inventário com procedência.</small>` : ''}
          ${res.diaryClue ? `<small>Pista anotada no Diário.</small>` : ''}
        </div>`
      : ''
    return `<section class="prof-acoes" aria-label="Ações de profissão">
      <p class="prof-titulo">Ações de profissão</p>
      ${unlockedBtns ? `<div class="prof-grid">${unlockedBtns}</div>` : '<p class="hint">Troque de profissão na Ficha para abrir ações especiais com este morador.</p>'}
      ${lockedHints ? `<div class="prof-locked-lista">${lockedHints}</div>` : ''}
      ${feedbackHtml}
    </section>`
  })()

  // (a) Seção retrátil "Perguntar fora de missão" ligada à base canônica (#7)
  const askBlock = (() => {
    if (!npcId) return ''
    const suggestions = suggestedQuestionsForNpc(npcId, g.city.id)
    const askRes = s.lastAskResult && s.lastAskResult.npcId === npcId ? s.lastAskResult : null
    const localNpcIds = new Set<string>([
      ...(g.city.lostItem ? ['lena'] : []),
      ...g.city.npcs.filter(n => n.node).map(n => n.id),
    ])
    const resHtml = askRes
      ? `<div class="ask-resposta kind-${esc(askRes.kind)}" role="status">
          <p class="ask-alvo" lang="${esc(g.city.lang)}"><b>${esc(askRes.npcName)}:</b> ${esc(askRes.target)}</p>
          <p class="ask-pt">${esc(askRes.pt)}</p>
          <div class="ask-meta">
            ${askRes.kind === 'referral' && askRes.referToName
              ? `<span class="ask-badge ref">Encaminhamento anotado no Diário → ${esc(askRes.referToName)}</span>`
              : askRes.diaryClue
                ? '<span class="ask-badge pista">Pista anotada no Diário</span>'
                : askRes.kind === 'unknown'
                  ? '<span class="ask-badge unk">Base canônica · sem invenção</span>'
                  : ''}
            ${askRes.referToNpcId && localNpcIds.has(askRes.referToNpcId)
              ? `<button type="button" class="guia-ir alvo-toque" data-ask-goto="${esc(askRes.referToNpcId)}">Ir até ${esc(askRes.referToName ?? askRes.referToNpcId)}</button>`
              : ''}
          </div>
        </div>`
      : ''
    return `<details class="perguntar-livre"${askRes ? ' open' : ''}>
      <summary class="alvo-toque">💬 Perguntar fora de missão</summary>
      <div class="ask-corpo">
        <div class="ask-sugestoes">${suggestions.map(q => `<button type="button" class="ask-sugestao alvo-toque" data-ask-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
        <form class="ask-form">
          <input name="ask" placeholder="Pergunte sobre lugares, moradores ou trem…" autocomplete="off" aria-label="Perguntar fora de missão ao morador">
          <button type="submit" class="alvo-toque">Perguntar</button>
        </form>
        ${resHtml}
      </div>
    </details>`
  })()

  return `<div class="falas">${lines}</div>
    <div class="apoio"><button type="button" data-h="repeat">🔁 ${esc(g.city.helpers.repeat)}</button><button type="button" data-h="slow">🐢 ${esc(g.city.helpers.slow)}</button></div>
    ${s.nodeMistakes >= 2 && gloss !== 'sempre' ? '<p class="ajuda">Dica: a tradução das respostas apareceu.</p>' : ''}
    <div class="escolhas">${choices}${locked}</div>
    ${choiceVocab}
    <form class="livre"><input name="t" placeholder="Ou responda com suas palavras…" autocomplete="off" lang="${esc(g.city.lang)}"><button type="button" class="mic" title="falar" aria-label="falar resposta">🎤</button><button type="submit" aria-label="enviar resposta">➤</button></form>
    ${profBlock}
    ${askBlock}`
}

export interface HudPedagogyHooks {
  choiceReasons: Map<string, ChoiceReason>
  bot: boolean
  isBlocked(): boolean
  onPersist(): void
  onOpenVocab(req: OpenVocabRequest): void
  onShowEvidence(challengeId: string): void
  onDiaryChanged?(): void
}

export interface Hud { update(g: Game, view: View): void }

type SR = { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start(): void }

export function createHud(ref: { current: Game | null }, onEnd: (g: Game) => Lex, ped?: HudPedagogyHooks): Hud {
  let lastShown: Line[] | null = null
  let lastPhase = ''
  let bubbleKey = ''
  const seenChallenges = new Set<string>()
  const labels = new Map<string, HTMLElement>()

  $('#acao').onclick = () => { if (ref.current && !ped?.isBlocked()) grab(ref.current) }

  function renderDialog(g: Game) {
    const s = g.state
    const gloss = g.city.tuning[s.level].gloss
    const cs = visibleChoices(g)
    const npcId = activeDialogNpcId(g)
    const box = $('#dialogo')
    box.innerHTML = renderDialogHtml(g)
    const turn = s.shown
    const currentTurn = () => !ped?.isBlocked() && s.shown === turn && s.phase === 'dialogo'

    box.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => b.onclick = () => {
      if (!ped || !currentTurn()) return
      const word = g.city.lexicon.find(w => w.de === b.dataset.vocab)
      const line = s.shown[Number(b.dataset.line)]
      if (!word) return
      ped.onOpenVocab({
        word,
        lang: g.city.lang,
        gloss,
        context: line?.de ?? b.dataset.ctx ?? word.de,
        contextPt: line?.pt,
        line,
        hasAudio: Boolean(line && hasAudio(line)),
        fonte: activeChallenge(g) ? 'desafio' : 'dialogo',
        challengeId: activeChallenge(g)?.id,
      })
    })

    box.querySelectorAll<HTMLButtonElement>('.glosa').forEach(b => b.onclick = () => {
      if (!currentTurn()) return
      b.hidden = true
      ;(b.nextElementSibling as HTMLElement).hidden = false
      useGloss(g)
    })

    box.querySelectorAll<HTMLButtonElement>('.escolha[data-c]').forEach(b => b.onclick = () => {
      const choice = cs[Number(b.dataset.c)]
      if (!choice || !currentTurn()) return
      choose(g, choice)
      ped?.onDiaryChanged?.()
    })

    box.querySelectorAll<HTMLButtonElement>('[data-h]').forEach(b => b.onclick = () => {
      if (!currentTurn()) return
      const kind = b.dataset.h as 'repeat' | 'slow'
      askHelp(g, kind)
      speak(s.shown, kind === 'slow' ? 0.72 : 1)
      if (kind === 'slow') box.querySelectorAll<HTMLElement>('.fala .pt').forEach(p => { if (s.level === 'A1' || s.level === 'A2') p.hidden = false })
    })

    // Ações reais de profissão no diálogo (#4)
    box.querySelectorAll<HTMLButtonElement>('[data-prof-action]').forEach(b => b.onclick = () => {
      if (!currentTurn() || !npcId) return
      triggerProfessionAction(g, b.dataset.profAction!, npcId)
      ped?.onPersist()
      ped?.onDiaryChanged?.()
      renderDialog(g)
    })

    // Perguntar fora de missão no diálogo (#7)
    box.querySelectorAll<HTMLButtonElement>('[data-ask-q]').forEach(b => b.onclick = () => {
      if (!currentTurn() || !npcId) return
      const q = b.dataset.askQ?.trim()
      if (!q) return
      askNpcOutOfQuest(g, npcId, q)
      ped?.onPersist()
      ped?.onDiaryChanged?.()
      renderDialog(g)
    })
    const askForm = box.querySelector<HTMLFormElement>('form.ask-form')
    if (askForm && npcId) {
      askForm.onsubmit = e => {
        e.preventDefault()
        if (!currentTurn()) return
        const input = askForm.querySelector<HTMLInputElement>('input[name="ask"]')
        const q = input?.value.trim() ?? ''
        if (!q) return
        askNpcOutOfQuest(g, npcId, q)
        ped?.onPersist()
        ped?.onDiaryChanged?.()
        renderDialog(g)
      }
    }
    box.querySelectorAll<HTMLButtonElement>('[data-ask-goto]').forEach(b => b.onclick = () => {
      if (!currentTurn()) return
      const targetId = b.dataset.askGoto
      if (!targetId) return
      s.node = null
      s.shown = []
      s.phase = 'explorar'
      s.closedNear = npcId
      focusNpc(g, targetId)
    })

    const form = box.querySelector<HTMLFormElement>('form.livre')!
    const input = form.querySelector('input')!
    form.onsubmit = e => {
      e.preventDefault()
      if (!currentTurn()) return
      const t = input.value.trim()
      if (t) {
        sayFree(g, t, 'escrita')
      }
      input.value = ''
    }
    const Rec = (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition
    const mic = form.querySelector<HTMLButtonElement>('.mic')!
    if (!Rec) mic.hidden = true
    else mic.onclick = () => {
      if (!currentTurn()) return
      const r = new Rec(); r.lang = g.city.lang === 'fr' ? 'fr-FR' : 'de-DE'; r.interimResults = false
      mic.classList.add('on')
      r.onresult = e => {
        if (!currentTurn()) return
        const t = e.results[0][0].transcript
        input.value = t
        sayFree(g, t, 'fala')
      }
      r.onend = () => mic.classList.remove('on')
      r.start()
    }
  }

  function syncWorldEvidences(g: Game) {
    if (!ped) return
    for (const ch of cityChallenges(g.city.id)) {
      if (seenChallenges.has(ch.id) || !isChallengeDone(ch, g.state.flags)) continue
      seenChallenges.add(ch.id)
      ped.onPersist()
      if (!ped.bot && g.state.phase !== 'fim' && ch.contexto.evento) ped.onShowEvidence(ch.id)
    }
  }

  function renderEnd(g: Game, lex: Lex) {
    const s = g.state
    const item = s.flags.find(f => f.startsWith('item:'))?.slice(5)
    const rows = g.city.lexicon.filter(w => lex[w.de]).map(w => {
      const v = lex[w.de], now = s.lex[w.de]
      return `<tr><td><b>${renderVocabText(w.de, [w], { source: 'evidencia' })}</b> <small>${esc(w.pt)}</small></td><td>${v.heard}${now?.heard ? ` <i>+${now.heard}</i>` : ''}</td><td>${v.understood}${now?.understood ? ` <i>+${now.understood}</i>` : ''}</td><td>${v.said}${now?.said ? ` <i>+${now.said}</i>` : ''}</td></tr>`
    }).join('')
    const review = dueWords(s.vocab, { lang: g.city.lang, limit: 4 }).map(e => e.termo)
    const changed = s.log.length ? s.log.map(l => `<li>${esc(l)}</li>`).join('') : '<li>—</li>'
    const sessionEvHtml = ped
      ? renderSessionEvidenceSummary(
        cityChallenges(g.city.id).map(ch => questEvidence(g, ch, ped.choiceReasons.get(ch.id))),
        g.city.lang,
        savedWords(s.vocab, g.city.lang).map(w => ({ term: w.termo, pt: w.pt })),
        g.city.lexicon,
      )
      : ''

    $('#fim').innerHTML = `<div class="card">
      <h2>Até amanhã, ${esc(g.city.name.split('·')[0].trim())} · ${s.level}</h2>
      <ul class="res">
        ${g.city.lostItem ? '' : '<!--'}<li>Lena: <b>${s.flags.includes('devolvido') ? (s.flags.includes('pego') ? 'barquinho salvo antes da grade' : 'barquinho resgatado da grade') : 'não ajudou'}</b>${s.flags.includes('devolvido') ? ' · agora ela lembra de você' : ''}</li>${g.city.lostItem ? '' : '-->'}
        ${s.race === null && (s.flags.includes('venceu') || s.flags.includes('perdeu')) ? `<li>Corrida de barquinhos: <b>${s.flags.includes('venceu') ? 'você ganhou' : 'a Lena ganhou'}</b></li>` : ''}
        ${s.flags.includes('rennen:nein') ? '<li>Corrida de barquinhos: <b>fica para amanhã</b></li>' : ''}
        ${item ? `<li>Padaria da Frau Hug: <b>${esc(item)}</b>${s.flags.includes('tuete:ja') ? ' numa Tüte' : ''}</li>` : ''}
        <li>Respostas que não faziam sentido: <b>${s.stats.mistakes}</b> · perguntas por curiosidade: <b>${s.stats.info}</b> · frases livres: <b>${s.stats.freeText}</b></li>
      </ul>
      ${sessionEvHtml}
      <h3>O que o seu ${g.city.lang === 'fr' ? 'francês' : 'alemão'} mudou</h3><ul>${changed}</ul>
      <h3>Palavras (total · <i>+hoje</i>)</h3>
      <table class="lex"><tr><th></th><th>falas exibidas</th><th>reconhecimento</th><th>respostas usadas</th></tr>${rows}</table>
      ${review.length ? `<p class="hint">Na próxima cena você vai precisar <b>dizer</b>: ${review.map(esc).join(', ')}.</p>` : ''}
      <button id="seguir">Continuar passeando</button> <button id="denovo" class="sec">Jogar de novo</button>
    </div>`
    const end = $('#fim')
    end.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => b.onclick = () => {
      const word = g.city.lexicon.find(w => w.de === b.dataset.vocab)
      if (word) ped?.onOpenVocab({ word, lang: g.city.lang, gloss: g.city.tuning[s.level].gloss,
        context: b.dataset.ctx ?? word.de, hasAudio: false, fonte: 'desafio', retrospectivo: true })
    })
    $('#fim').hidden = false
    $('#denovo').onclick = () => location.reload()
    $('#seguir').onclick = () => { $('#fim').hidden = true; g.state.phase = 'explorar' }
  }

  return {
    update(g, view) {
      const s = g.state
      $('#nivel').textContent = s.level
      $('#objetivo').textContent = hint(g)

      syncWorldEvidences(g)

      const box = $('#dialogo')
      box.inert = Boolean(ped?.isBlocked())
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
          bub.innerHTML = `<b>${esc(g.city.speakers[s.bubble.line.who] ?? s.bubble.line.who)}</b> ${renderVocabText(s.bubble.line.de, g.city.lexicon, { source: 'dialogo' })}${gloss === 'sempre' ? `<small>${esc(s.bubble.line.pt)}</small>` : ''}`
          const line = s.bubble.line
          bub.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => b.onclick = () => {
            const word = g.city.lexicon.find(w => w.de === b.dataset.vocab)
            if (word && !ped?.isBlocked()) ped?.onOpenVocab({ word, lang: g.city.lang, gloss, context: line.de, contextPt: line.pt,
              line, hasAudio: hasAudio(line), fonte: activeChallenge(g) ? 'desafio' : 'dialogo', challengeId: activeChallenge(g)?.id })
          })
          speak([line])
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
