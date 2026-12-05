// Nome do mp3 de uma fala: quem fala + hash FNV-1a do texto alemão (T-07).
import type { Line } from './types.ts'

export function clipId(l: Pick<Line, 'who' | 'de'>) {
  let h = 0x811c9dc5
  const s = `${l.who}|${l.de}`
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return `${l.who}-${h.toString(36)}`
}
