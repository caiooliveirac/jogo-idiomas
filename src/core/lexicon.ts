// Registro de aprendizado por palavra (ouvida / entendida / dita), separado como pedido.
// Persistido entre sessões pela página; revisão espaçada usa `due` (intervalo dobra a cada uso próprio).
import type { Line, Word } from './types.ts'

export interface WordLog { heard: number; understood: number; said: number; last: number }
export type Lex = Record<string, WordLog>

const rx = new Map<string, RegExp>()
const re = (w: Word) => { let r = rx.get(w.re); if (!r) { r = new RegExp(w.re, 'i'); rx.set(w.re, r) } return r }
const entry = (lex: Lex, w: Word) => (lex[w.de] ??= { heard: 0, understood: 0, said: 0, last: 0 })

export function noteHeard(lex: Lex, words: Word[], lines: Line[], t: number) {
  for (const w of words) if (lines.some(l => re(w).test(l.de))) { const e = entry(lex, w); e.heard++; e.last = t }
}

/** Agiu certo na primeira tentativa depois de ouvir a palavra: conta como entendida. */
export function noteChoice(lex: Lex, words: Word[], lines: Line[], t: number) {
  for (const w of words) if (lines.some(l => re(w).test(l.de))) { const e = entry(lex, w); e.understood++; e.last = t }
}

export function noteSaid(lex: Lex, words: Word[], text: string, t: number) {
  for (const w of words) if (re(w).test(text)) { const e = entry(lex, w); e.said++; e.last = t }
}

export function mergeLex(base: Lex, add: Lex): Lex {
  const out: Lex = { ...base }
  for (const [k, v] of Object.entries(add)) {
    const b = out[k] ?? { heard: 0, understood: 0, said: 0, last: 0 }
    out[k] = { heard: b.heard + v.heard, understood: b.understood + v.understood, said: b.said + v.said, last: Date.now() }
  }
  return out
}

/** Palavras para trazer de volta numa cena nova: ouvidas ou entendidas, mas ainda pouco ditas. */
export function toReview(lex: Lex, n = 5) {
  return Object.entries(lex)
    .filter(([, v]) => v.said < 2 && (v.heard > 0 || v.understood > 0))
    .sort((a, b) => (b[1].understood - b[1].said) - (a[1].understood - a[1].said))
    .slice(0, n).map(([k]) => k)
}
