// Registro de aprendizado por palavra (ouvida / entendida / dita), evoluído para o motor unificado de vocabulário.
// Persistido entre sessões; revisão espaçada usa `due` e `interval` (só a recuperação própria avança o intervalo).
import type { Line, Word } from './types.ts'
import type { VocabStore } from './vocab.ts'

export interface WordLog {
  heard: number
  understood: number
  said: number
  last: number
  /** Timestamp (ms) da próxima revisão agendada. */
  due?: number
  /** Intervalo atual em dias (0 = ainda não recuperado; avança só em uso próprio). */
  interval?: number
}
export type Lex = Record<string, WordLog>

const rx = new Map<string, RegExp>()
const re = (w: Word) => { let r = rx.get(w.re); if (!r) { r = new RegExp(w.re, 'i'); rx.set(w.re, r) } return r }
const entry = (lex: Lex, w: Word): WordLog => (lex[w.de] ??= { heard: 0, understood: 0, said: 0, last: 0, interval: 0, due: 0 })

export function noteHeard(lex: Lex, words: Word[], lines: Line[], t: number) {
  for (const w of words) if (lines.some(l => re(w).test(l.de))) { const e = entry(lex, w); e.heard++; e.last = t; e.interval ??= 0; e.due ??= 0 }
}

/** Agiu certo na primeira tentativa depois de ouvir a palavra: conta como entendida (não avança intervalo). */
export function noteChoice(lex: Lex, words: Word[], lines: Line[], t: number) {
  for (const w of words) if (lines.some(l => re(w).test(l.de))) { const e = entry(lex, w); e.understood++; e.last = t; e.interval ??= 0; e.due ??= 0 }
}

export function noteSaid(lex: Lex, words: Word[], text: string, t: number) {
  for (const w of words) if (re(w).test(text)) { const e = entry(lex, w); e.said++; e.last = t; e.interval ??= 0; e.due ??= 0 }
}

export function mergeLex(base: Lex, add: Lex): Lex {
  const out: Lex = { ...base }
  for (const [k, v] of Object.entries(add)) {
    const b = out[k] ?? { heard: 0, understood: 0, said: 0, last: 0, interval: 0, due: 0 }
    const interval = Math.max(b.interval ?? 0, v.interval ?? 0)
    const due = b.due !== undefined && v.due !== undefined ? Math.min(b.due, v.due) : (v.due ?? b.due ?? 0)
    out[k] = { heard: b.heard + v.heard, understood: b.understood + v.understood, said: b.said + v.said, last: Date.now(), interval, due }
  }
  return out
}

function isVocabStore(x: Lex | VocabStore): x is VocabStore {
  return typeof x === 'object' && x !== null && 'entries' in x && typeof (x as VocabStore).v === 'number'
}

/** Palavras para trazer de volta numa cena nova: vencidas para revisão (`due <= now`) e ainda pouco recuperadas. */
export function toReview(lex: Lex | VocabStore, n = 5, now = Date.now()): string[] {
  if (isVocabStore(lex)) {
    return Object.values(lex.entries)
      .filter(e => e.due <= now)
      .sort((a, b) => {
        const aGap = (a.understood + a.reconhecimentos) - a.recuperacoes
        const bGap = (b.understood + b.reconhecimentos) - b.recuperacoes
        if (a.recuperacoes === 0 !== (b.recuperacoes === 0)) return a.recuperacoes === 0 ? -1 : 1
        if (bGap !== aGap) return bGap - aGap
        if (a.due !== b.due) return a.due - b.due
        return a.key.localeCompare(b.key)
      })
      .slice(0, n)
      .map(e => e.termo)
  }
  return Object.entries(lex)
    .filter(([, v]) => {
      if (v.due !== undefined && v.due > now) return false
      if (v.due !== undefined && v.interval !== undefined && v.interval > 0 && v.due <= now) return true
      return v.said < 2 && (v.heard > 0 || v.understood > 0)
    })
    .sort((a, b) => (b[1].understood - b[1].said) - (a[1].understood - a[1].said))
    .slice(0, n).map(([k]) => k)
}
