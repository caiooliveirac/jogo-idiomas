// Relógio da cidade (sem DOM): o dia da semana e a hora do aparelho viram condições que o conteúdo usa
// como flags virtuais, sem gravar nada: `dia:seg`…`dia:dom`, `periodo:manha|tarde|noite` e `feira`
// (Münstermarkt, seg–sáb das 7h às 14h) e `semana:par|impar` / `semana:0..3` (rodízio de 4 semanas). Faltar nunca tranca: o que é de quinta volta na quinta seguinte.
export const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'] as const
export const RELOGIO_FLAGS: readonly string[] = [...DIAS.map(d => `dia:${d}`), 'periodo:manha', 'periodo:tarde', 'periodo:noite', 'feira', 'semana:par', 'semana:impar', 'semana:0', 'semana:1', 'semana:2', 'semana:3']
export const ehRelogio = (f: string) => RELOGIO_FLAGS.includes(f)

export function relogio(ms: number): string[] {
  const d = new Date(ms)
  const h = d.getHours(), dia = DIAS[d.getDay()]
  const periodo = h >= 5 && h < 12 ? 'manha' : h >= 12 && h < 18 ? 'tarde' : 'noite'
  const out = [`dia:${dia}`, `periodo:${periodo}`]
  if (dia !== 'dom' && h >= 7 && h < 14) out.push('feira')
  const sem = semanaISO(d)
  out.push(sem % 2 === 0 ? 'semana:par' : 'semana:impar', `semana:${sem % 4}`)
  return out
}

/** Número da semana ISO (segunda a domingo): alterna o assunto de eventos semanais, como o Stammtisch. */
export function semanaISO(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const dia = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - dia)
  const ano = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  return Math.ceil(((t.getTime() - ano.getTime()) / 86_400_000 + 1) / 7)
}

/** Dia do aparelho como chave estável (AAAA-MM-DD), para rituais diários. */
export function diaDe(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
