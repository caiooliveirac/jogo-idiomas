// Flags virtuais de memória (sem DOM, nada é gravado como flag), para retenção sem punição:
//   `n:<prefixo>:<k>`  vale quando há pelo menos k flags começando com o prefixo (ex.: `n:hug:dia@:8`,
//                      oito manhãs no balcão: o cartão de carimbos);
//   `ausente:<dias>`   vale quando a sessão anterior foi há pelo menos tantos dias REAIS (boas-vindas, nunca
//                      cobrança); o relógio do mundo não anda fora do jogo, então a ausência é do calendário real;
//   `tem:<item>`       vale quando o herói carrega o item (presente lembrado, entrega).
import type { Hero } from './rpg.ts'

const N_RX = /^n:(.+):(\d+)$/
const AUSENTE_RX = /^ausente:(\d+)$/

export const ehContagem = (f: string) => N_RX.test(f) || AUSENTE_RX.test(f) || f.startsWith('tem:')

export function flagDeContagem(flags: readonly string[], hero: Pick<Hero, 'items'> | undefined, ausenciaDias: number | undefined, f: string): boolean | undefined {
  const n = N_RX.exec(f)
  if (n) return flags.filter(x => x.startsWith(n[1])).length >= Number(n[2])
  const a = AUSENTE_RX.exec(f)
  if (a) return (ausenciaDias ?? 0) >= Number(a[1])
  if (f.startsWith('tem:')) return (hero?.items[f.slice(4)] ?? 0) > 0
  return undefined
}
