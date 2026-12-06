// Flags virtuais de memória (sem DOM, nada é gravado como flag), para retenção sem punição:
//   `n:<prefixo>:<k>`  vale quando há pelo menos k flags começando com o prefixo (ex.: `n:hug:dia@:8`,
//                      oito manhãs no balcão: o cartão de carimbos);
//   `ausente:<dias>`   vale quando a última conversa encerrada foi há pelo menos tantos dias (boas-vindas,
//                      nunca cobrança); usa as marcas `@AAAA-MM-DD` que o motor já grava;
//   `tem:<item>`       vale quando o herói carrega o item (presente lembrado, entrega).
import type { Hero } from './rpg.ts'

const N_RX = /^n:(.+):(\d+)$/
const AUSENTE_RX = /^ausente:(\d+)$/
const DATA_RX = /@(\d{4})-(\d{2})-(\d{2})$/

export const ehContagem = (f: string) => N_RX.test(f) || AUSENTE_RX.test(f) || f.startsWith('tem:')

/** Dias inteiros entre a última data marcada nas flags e `hoje` (null se nunca houve conversa marcada). */
export function diasDesdeUltimaVisita(flags: readonly string[], hojeMs: number): number | null {
  let ultima = -Infinity
  for (const f of flags) {
    const m = DATA_RX.exec(f)
    if (m) ultima = Math.max(ultima, new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime())
  }
  if (ultima === -Infinity) return null
  const h = new Date(hojeMs)
  const hoje = new Date(h.getFullYear(), h.getMonth(), h.getDate()).getTime()
  return Math.round((hoje - ultima) / 86_400_000)
}

export function flagDeContagem(flags: readonly string[], hero: Pick<Hero, 'items'> | undefined, hojeMs: number, f: string): boolean | undefined {
  const n = N_RX.exec(f)
  if (n) return flags.filter(x => x.startsWith(n[1])).length >= Number(n[2])
  const a = AUSENTE_RX.exec(f)
  if (a) { const d = diasDesdeUltimaVisita(flags, hojeMs); return d !== null && d >= Number(a[1]) }
  if (f.startsWith('tem:')) return (hero?.items[f.slice(4)] ?? 0) > 0
  return undefined
}
