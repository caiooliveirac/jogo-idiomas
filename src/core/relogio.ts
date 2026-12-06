// Relógio da cidade (sem DOM): o dia da semana e a hora do aparelho viram condições que o conteúdo usa
// como flags virtuais, sem gravar nada: `dia:seg`…`dia:dom`, `periodo:manha|tarde|noite` e `feira`
// (Münstermarkt, seg–sáb das 7h às 14h). Faltar nunca tranca: o que é de quinta volta na quinta seguinte.
export const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'] as const
export const RELOGIO_FLAGS: readonly string[] = [...DIAS.map(d => `dia:${d}`), 'periodo:manha', 'periodo:tarde', 'periodo:noite', 'feira']
export const ehRelogio = (f: string) => RELOGIO_FLAGS.includes(f)

export function relogio(ms: number): string[] {
  const d = new Date(ms)
  const h = d.getHours(), dia = DIAS[d.getDay()]
  const periodo = h >= 5 && h < 12 ? 'manha' : h >= 12 && h < 18 ? 'tarde' : 'noite'
  const out = [`dia:${dia}`, `periodo:${periodo}`]
  if (dia !== 'dom' && h >= 7 && h < 14) out.push('feira')
  return out
}

/** Dia do aparelho como chave estável (AAAA-MM-DD), para rituais diários. */
export function diaDe(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
