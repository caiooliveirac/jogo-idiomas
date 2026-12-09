// Fronteira dos serviços de voz após a integração de t1 + t2. Sem catálogo ou motor paralelo.
import * as catalogo from './vozes-catalogo.ts'
import type { PedidoTurno } from '../src/core/conversa/tipos.ts'
import type { TarefaTurno } from '../src/core/conversa/tarefa-estado.ts'
import type { TurnoGuardado } from '../src/core/conversa/turno.ts'
import { precosDoModelo } from '../src/core/conversa/resposta.ts'

export type PedidoTurnoVoz = Omit<PedidoTurno, 'tarefa'> & { tarefa?: TarefaTurno | PedidoTurno['tarefa'] }
export type TurnoGuardadoServidor = TurnoGuardado & { validadoServidor?: boolean }
export type CatalogoVozes = Pick<typeof catalogo, 'MODELO_TTS_CONVERSA' | 'vozDoNpc' | 'vozesDaCidade' | 'candidataDoNpc' | 'languageCodeParaTts'>
export const CATALOGO_VOZES_PADRAO: CatalogoVozes = catalogo
export const MODELO_TTS_CONVERSA = catalogo.MODELO_TTS_CONVERSA
export const precosDoModeloCompat = precosDoModelo

/** STT também aceita português e outros hints ISO 639-1, além dos idiomas do jogo. */
export function languageCodeParaTtsFallback(lang: string): string | undefined {
  const l = lang.trim().toLowerCase()
  return l === 'arz' ? 'ar' : /^[a-z]{2}$/.test(l) ? l : undefined
}
