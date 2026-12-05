// Interface HTML por cima do canvas (T-03 + issue #3). Português na UI, idioma alvo no conteúdo.
import type { Game } from '../core/game.ts'
import { askHelp, catchable, choose, grab, hint, lockedChoices, sayFree, useGloss, visibleChoices } from '../core/game.ts'
import type { Level, Line, Word } from '../core/types.ts'
import { LEVELS } from '../core/types.ts'
import { toReview, type Lex } from '../core/lexicon.ts'
import { pathLength } from '../core/map.ts'
import { hasAudio, speak } from '../audio.ts'
import type { View } from '../render/scene.ts'
import {
  addQuestEvidence,
  challengeForNode,
  createQuestEvidence,
  recordRetrieval,
  recordSkillExposure,
  savedWords,
  type AssistKind,
  type ChoiceReason,
  type LangSkill,
  type ProfileStore,
  type QuestEvidence,
  type VocabStore,
} from './pedagogia-bridge.ts'
import { esc, renderVocabText, type OpenVocabRequest } from './vocab.ts'
import { renderSessionEvidenceSummary } from './missao.ts'

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T

const LEVEL_HINT: Record<Level, string> = {
  A1: 'Gestos, duas palavras e tradução sempre visível.',
  A2: 'Tradução só ao tocar. Reconheça as coisas pela descrição.',
  B1: 'Sem seta e sem tradução fácil: o que dizem fora da tela guia você.',
}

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

/**
 * Função pura: devolve o HTML do diálogo com palavras/expressões do lexicon tocáveis
 * e respeito à regra de `gloss` (A1/A2/B1). Testável sem navegador.
 */
export function renderDialogHtml(g: Game): string {
  const s = g.state
  const gloss = g.city.tuning[s.level].gloss
  const names = g.city.speakers
  const lines = s.shown.map((l, i) => `<div class="fala ${esc(l.who)}">
      <b>${esc(names[l.who] ?? l.who)}</b><span class="de" lang="${esc(g.city.lang)}">${renderVocabText(l.de, g.city.lexicon, { lineIdx: i, source: 'dialogo' })}</span>
      ${gloss === 'sempre' ? `<span class="pt">${esc(l.pt)}</span>` : `<button type="button" class="glosa" data-i="${i}" aria-label="${esc(`Ver tradução da fala ${i + 1}`)}">ver tradução</button><span class="pt" hidden>${esc(l.pt)}</span>`}
    </div>`).join('')
  const showChoicePt = gloss === 'sempre' || s.nodeMistakes >= 2
  const cs = visibleChoices(g)
  const choices = cs.map((c, i) => `<button type="button" class="escolha${c.info ? ' info' : ''}" data-c="${i}">${esc(c.de)}${showChoicePt ? `<small>${esc(c.pt)}</small>` : ''}</button>`).join('')
  const locked = lockedChoices(g).map(c => {
    const sk = g.rpg.skills.find(k => k.id === c.skill)
    return `<button type="button" class="escolha trancada" disabled>🔒 ${esc(sk?.pt ?? c.skill ?? '')} <small>skill de ${esc(g.rpg.jobs.find(j => j.id === sk?.job)?.pt ?? '?')}</small></button>`
  }).join('')
  return `<div class="falas">${lines}</div>
    <div class="apoio"><button type="button" data-h="repeat">🔁 ${esc(g.city.helpers.repeat)}</button><button type="button" data-h="slow">🐢 ${esc(g.city.helpers.slow)}</button></div>
    ${s.nodeMistakes >= 2 && gloss !== 'sempre' ? '<p class="ajuda">Dica: a tradução das respostas apareceu.</p>' : ''}
    <div class="escolhas">${choices}${locked}</div>
    <form class="livre"><input name="t" placeholder="Ou responda com suas palavras…" autocomplete="off" lang="${esc(g.city.lang)}"><button type="button" class="mic" title="falar" aria-label="falar resposta">🎤</button><button type="submit" aria-label="enviar resposta">➤</button></form>`
}

export interface HudPedagogyHooks {
  profile: ProfileStore
  vocab: VocabStore
  evidences: Map<string, QuestEvidence>
  choiceReasons: Map<string, ChoiceReason>
  bot: boolean
  onPersist(): void
  onOpenVocab(req: OpenVocabRequest): void
  onShowEvidence(challengeId: string): void
}

export interface Hud {
  update(g: Game, view: View): void
  markTurnAssisted(g: Game, kind: AssistKind, detail: string, skill?: LangSkill): void
}

type SR = { lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start(): void }

function matchedWords(text: string, lexicon: readonly Word[]): Word[] {
  const out: Word[] = []
  for (const w of lexicon) {
    try {
      if (new RegExp(w.re, 'i').test(text)) out.push(w)
    } catch { /* ignora regex malformada */ }
  }
  return out
}

export function createHud(ref: { current: Game | null }, onEnd: (g: Game) => Lex, ped?: HudPedagogyHooks): Hud {
  let lastShown: Line[] | null = null
  let lastNode: string | null = null
  let lastPhase = ''
  let bubbleKey = ''
  let turnAssisted: AssistKind | null = null
  const seenFlags = new Set<string>()
  const labels = new Map<string, HTMLElement>()

  $('#acao').onclick = () => { if (ref.current) grab(ref.current) }

  function ensureEvidence(g: Game, challengeId: string): QuestEvidence | null {
    if (!ped) return null
    let ev = ped.evidences.get(challengeId)
    if (!ev) {
      ev = createQuestEvidence(challengeId, g.city.lang, ped.choiceReasons.get(challengeId) ?? 'interesse')
      ped.evidences.set(challengeId, ev)
    }
    return ev
  }

  function activeChallengeId(g: Game): string | null {
    const ch = challengeForNode(g.city.id, g.state.node)
    if (ch) return ch.id
    if (g.city.id === 'freiburg') {
      if (g.state.flags.includes('devolvido') && !g.state.flags.includes('padaria')) return 'padaria-hug'
      return 'barco-lena'
    }
    return g.city.id === 'strasbourg' ? 'banca-roux' : null
  }

  function markTurnAssisted(g: Game, kind: AssistKind, detail: string, skill: LangSkill = 'leitura') {
    turnAssisted = kind
    if (!ped) return
    const cid = activeChallengeId(g)
    if (!cid) return
    const ev = ensureEvidence(g, cid)
    if (ev) addQuestEvidence(ev, { skill, detail, assisted: true, assistKind: kind }, ped.profile)
    ped.onPersist()
  }

  function recordDialogueOutcome(g: Game, text: string, ok: boolean, isFree: boolean, isVoice = false) {
    if (!ped) return
    const cid = activeChallengeId(g)
    if (!cid) return
    const ev = ensureEvidence(g, cid)
    if (!ev) return
    const usedHelp = turnAssisted !== null || g.state.nodeMistakes > 0
    if (!ok) {
      turnAssisted = 'erro'
      addQuestEvidence(ev, { skill: 'escuta', detail: `Resposta fora de contexto: "${text}"`, assisted: true, assistKind: 'erro' }, ped.profile)
      ped.onPersist()
      return
    }
    const skill: LangSkill = isFree
      ? (isVoice ? 'fala' : 'escrita')
      : cid === 'padaria-hug' ? 'leitura' : 'escuta'
    addQuestEvidence(ev, {
      skill,
      detail: isFree
        ? `Respondeu com as próprias palavras: "${text}"`
        : usedHelp
          ? `Respondeu com apoio: "${text}"`
          : `Respondeu sem ajuda: "${text}"`,
      assisted: usedHelp,
      assistKind: usedHelp ? (turnAssisted ?? 'erro') : undefined,
    }, ped.profile)

    if (!usedHelp) {
      // Uso próprio sem ajuda em palavras do lexicon conta como recuperação genuína.
      for (const w of matchedWords(text, g.city.lexicon)) {
        recordRetrieval(ped.vocab, g.city.lang, w, Date.now(), ped.profile)
      }
      if (cid === 'padaria-hug') {
        addQuestEvidence(ev, { skill: 'gramatica', detail: `Estruturou pedido no balcão: "${text}"`, assisted: false }, ped.profile)
      }
    }
    ped.onPersist()
  }

  function renderDialog(g: Game) {
    const s = g.state
    const gloss = g.city.tuning[s.level].gloss
    const cs = visibleChoices(g)
    const box = $('#dialogo')
    box.innerHTML = renderDialogHtml(g)

    box.querySelectorAll<HTMLButtonElement>('.vocab-alvo').forEach(b => b.onclick = () => {
      if (!ped) return
      const word = g.city.lexicon.find(w => w.de === b.dataset.vocab)
      const line = s.shown[Number(b.dataset.line)]
      if (!word || !line) return
      ped.onOpenVocab({
        word,
        lang: g.city.lang,
        gloss,
        context: line.de,
        contextPt: line.pt,
        line,
        hasAudio: hasAudio(line),
      })
    })

    box.querySelectorAll<HTMLButtonElement>('.glosa').forEach(b => b.onclick = () => {
      b.hidden = true
      ;(b.nextElementSibling as HTMLElement).hidden = false
      if (gloss === 'ajuda') useGloss(g)
      markTurnAssisted(g, 'glosa', 'Abriu a tradução da fala', 'leitura')
    })

    box.querySelectorAll<HTMLButtonElement>('.escolha[data-c]').forEach(b => b.onclick = () => {
      const choice = cs[Number(b.dataset.c)]
      if (!choice) return
      const ok = choice.ok
      recordDialogueOutcome(g, choice.de, ok, false)
      choose(g, choice)
    })

    box.querySelectorAll<HTMLButtonElement>('[data-h]').forEach(b => b.onclick = () => {
      const kind = b.dataset.h as 'repeat' | 'slow'
      askHelp(g, kind)
      speak(s.shown, kind === 'slow' ? 0.72 : 1)
      if (kind === 'slow') box.querySelectorAll<HTMLElement>('.fala .pt').forEach(p => { if (s.level === 'A1' || s.level === 'A2') p.hidden = false })
      markTurnAssisted(g, kind === 'slow' ? 'lento' : 'repetir', kind === 'slow' ? 'Pediu para falarem mais devagar' : 'Pediu para repetirem', 'escuta')
    })

    const form = box.querySelector('form')!
    const input = form.querySelector('input')!
    form.onsubmit = e => {
      e.preventDefault()
      const t = input.value.trim()
      if (t) {
        const res = sayFree(g, t)
        if (res) recordDialogueOutcome(g, t, res.ok, true, false)
        else if (ped) { recordSkillExposure(ped.profile, g.city.lang, 'escrita', 1); ped.onPersist() }
      }
      input.value = ''
    }
    const Rec = (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition
    const mic = form.querySelector<HTMLButtonElement>('.mic')!
    if (!Rec) mic.hidden = true
    else mic.onclick = () => {
      const r = new Rec(); r.lang = g.city.lang === 'fr' ? 'fr-FR' : 'de-DE'; r.interimResults = false
      mic.classList.add('on')
      r.onresult = e => {
        const t = e.results[0][0].transcript
        input.value = t
        const res = sayFree(g, t)
        if (res) recordDialogueOutcome(g, t, res.ok, true, true)
      }
      r.onend = () => mic.classList.remove('on')
      r.start()
    }
  }

  function syncWorldEvidences(g: Game) {
    if (!ped) return
    const s = g.state
    for (const f of s.flags) {
      if (seenFlags.has(f)) continue
      seenFlags.add(f)

      if (f === 'pego' && g.city.id === 'freiburg') {
        const ev = ensureEvidence(g, 'barco-lena')
        if (ev) {
          const hadErr = s.stats.wrongBoat > 0 || s.stats.wrongBranch
          addQuestEvidence(ev, {
            skill: 'escuta',
            detail: hadErr ? 'Pegou das Boot certo após correção de rota' : 'Identificou e pegou das Boot certo sem erro',
            assisted: hadErr,
            assistKind: hadErr ? 'erro' : undefined,
          }, ped.profile)
        }
      }

      if (f === 'preso' && g.city.id === 'freiburg') {
        const ev = ensureEvidence(g, 'barco-lena')
        if (ev) {
          addQuestEvidence(ev, {
            skill: 'escuta',
            detail: 'Resgatou das Boot em das Gitter após desvio',
            assisted: true,
            assistKind: 'erro',
          }, ped.profile)
        }
      }

      if (f === 'devolvido' && g.city.id === 'freiburg') {
        const ev = ensureEvidence(g, 'barco-lena')
        if (ev) ev.completed = true
        ped.onPersist()
        if (!ped.bot) ped.onShowEvidence('barco-lena')
      }

      if (f === 'padaria' && g.city.id === 'freiburg') {
        const ev = ensureEvidence(g, 'padaria-hug')
        if (ev) {
          ev.completed = true
          if (s.flags.includes('item:Nusszopf') || s.flags.includes('item:Laugenstange')) {
            addQuestEvidence(ev, { skill: 'leitura', detail: 'Entendeu que die Brezel acabou e ajustou o pedido', assisted: false }, ped.profile)
          }
        }
        ped.onPersist()
        if (!ped.bot) ped.onShowEvidence('padaria-hug')
      }

      if ((f === 'venceu' || f === 'perdeu' || f === 'rennen:nein') && g.city.id === 'freiburg') {
        const ev = ensureEvidence(g, 'corrida-baechle')
        if (ev) ev.completed = true
        ped.onPersist()
      }

      if (f === 'roux' && g.city.id === 'strasbourg') {
        const ev = ensureEvidence(g, 'banca-roux')
        if (ev) ev.completed = true
        ped.onPersist()
      }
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
    const sessionEvHtml = ped
      ? renderSessionEvidenceSummary(
        [...ped.evidences.values()],
        g.city.lang,
        savedWords(ped.vocab, g.city.lang).map(w => ({ term: w.term, pt: w.pt })),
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
      <table class="lex"><tr><th></th><th>ouviu</th><th>entendeu</th><th>disse</th></tr>${rows}</table>
      ${review.length ? `<p class="hint">Na próxima cena você vai precisar <b>dizer</b>: ${review.map(esc).join(', ')}. Ex.: pedir uma Tüte na feira de amanhã.</p>` : ''}
      <button id="seguir">Continuar passeando</button> <button id="denovo" class="sec">Jogar de novo</button>
    </div>`
    $('#fim').hidden = false
    $('#denovo').onclick = () => location.reload()
    $('#seguir').onclick = () => { $('#fim').hidden = true; g.state.phase = 'explorar' }
  }

  return {
    markTurnAssisted,
    update(g, view) {
      const s = g.state
      $('#nivel').textContent = s.level
      $('#objetivo').textContent = hint(g)

      syncWorldEvidences(g)

      const box = $('#dialogo')
      if (s.phase === 'dialogo') {
        if (s.node !== lastNode) {
          lastNode = s.node
          turnAssisted = null
          if (ped && s.node) {
            recordSkillExposure(ped.profile, g.city.lang, 'escuta', 1)
            recordSkillExposure(ped.profile, g.city.lang, 'leitura', 1)
            const ch = challengeForNode(g.city.id, s.node)
            if (ch) ensureEvidence(g, ch.id)
          }
        }
        if (s.shown !== lastShown) { lastShown = s.shown; renderDialog(g); speak(s.shown) }
        box.hidden = false
      } else { box.hidden = true; lastShown = null; lastNode = null; turnAssisted = null }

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
