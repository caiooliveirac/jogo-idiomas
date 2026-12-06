// Tempo do jogo (sem DOM), pedido do Caio em 06/12: o relógio do mundo anda 12 vezes mais rápido que o real e
// só enquanto se joga. Uma hora jogada vale 12 horas em Freiburg; o sol nasce e se põe a cada duas horas reais.
// Continua de onde parou na próxima sessão (salvo no perfil, `SavedState.relogio`); a primeira sessão começa
// na hora do aparelho.
//
// API única para as frentes: `agoraJogo(state)` (ms de calendário do mundo). Usam o tempo do jogo: relógio da
// cidade (`dia:`, `periodo:`, `feira`, `semana:`), capítulos diários, luz e céu, multidão e o relógio do HUD.
// Ficam no calendário REAL (`clockBase + t`): revisão espaçada, "palavra que volta" e carimbos de evidência,
// porque espaçamento só funciona com intervalo real entre sessões.
export const ESCALA_TEMPO = 12

/** Instante do mundo, em ms de calendário: base salva + tempo jogado × 12. */
export function agoraJogo(s: { jogoBase?: number; clockBase?: number; t?: number }): number {
  const base = s.jogoBase ?? s.clockBase ?? 0
  return base + Math.round((s.t ?? 0) * 1000 * ESCALA_TEMPO)
}

const DIAS_URL = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'] as const

/**
 * Base do relógio para uma sessão nova: continua do salvo; sem salvo, a hora do aparelho.
 * Testes e previews podem forçar `?hora=HH[.m]` e/ou `?dia=seg…dom` (o mundo começa ali e segue andando).
 */
export function baseDoRelogio(salvo: number | undefined, agoraReal: number, busca = ''): number {
  const p = new URLSearchParams(busca)
  const d = new Date(Number.isFinite(salvo) && salvo! > 0 ? salvo! : agoraReal)
  const dia = p.get('dia') as (typeof DIAS_URL)[number] | null
  if (dia && DIAS_URL.includes(dia)) d.setDate(d.getDate() + ((DIAS_URL.indexOf(dia) - d.getDay() + 7) % 7))
  const hora = Number(p.get('hora'))
  if (p.has('hora') && Number.isFinite(hora)) d.setHours(Math.floor(hora), Math.round((hora % 1) * 60), 0, 0)
  return d.getTime()
}
