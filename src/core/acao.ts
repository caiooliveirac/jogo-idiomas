// Ações do herói fora do caminhar: correr, pular, rolar, gesto e bicicleta (física em pedal.ts).
// Puro e determinístico (sem three.js nem DOM): a cena só lê `passoAcao` para pose e altura,
// e o núcleo só lê `ritmoAcao` para a velocidade. Regras na skill `jogo-movimento`.

import { novoPedal, type EstadoPedal } from './pedal.ts'
import type { Vec } from './types.ts'

export type Acao = 'pular' | 'rolar' | 'gesto'

export interface EstadoAcao {
  atual: Acao | null
  desde: number
  gesto?: string
  correndo: boolean
  bicicleta: boolean
  /** índice do jeito de andar escolhido pelo jogador */
  estiloAndar: number
  /** fim do último pulo/rolagem, para o intervalo mínimo */
  livreEm: number
  /** duração da ação em curso (a do clipe, quando houver) */
  dur: number
  /** física da bicicleta enquanto pedala */
  pedal: EstadoPedal | null
  /** onde a bicicleta ficou estacionada (ela não some: fica no descanso até o herói voltar) */
  estacionada: { pos: Vec; rumo: number } | null
  /** sentado num banco (src/core/assentos.ts): onde, para onde olha e onde fica de pé ao levantar */
  sentado: { pos: Vec; altura: number; rumo: number; pes: Vec; levantar: Vec } | null
}

export const acoes = {
  /** o clipe já levanta o corpo; `altura` só vale sem clipe */
  pular: { dur: 0.9, altura: 0.42, intervalo: 0.15 },
  rolar: { dur: 1.1, avanco: 3.2, intervalo: 0.35 },
  gesto: { dur: 3.2 },
  /** multiplicadores da velocidade de caminhada (1,45 m/s) */
  correr: 2.2,
  bicicleta: 2.9,
} as const

export function novaAcao(): EstadoAcao {
  return { atual: null, desde: 0, correndo: false, bicicleta: false, estiloAndar: 0, livreEm: 0, dur: 0, pedal: null, estacionada: null, sentado: null }
}

/** Tenta começar uma ação; devolve false se outra estiver em curso ou se não cabe (ex.: rolar de bicicleta). */
export function iniciarAcao(e: EstadoAcao, acao: Acao, t: number, gesto?: string, dur?: number): boolean {
  if (e.atual && e.atual !== 'gesto') return false
  if (e.sentado && acao !== 'gesto') return false
  if (t < e.livreEm) return false
  if (e.bicicleta && acao !== 'gesto') return false
  if (acao === 'gesto' && e.bicicleta) return false
  e.atual = acao; e.desde = t; e.gesto = acao === 'gesto' ? gesto : undefined
  e.dur = dur && dur > 0.2 ? dur : acoes[acao].dur
  return true
}

/** Andar interrompe gesto (o jogador quer sair); pulo e rolagem vão até o fim. Sentado, levanta (devolve onde ficar). */
export function moveu(e: EstadoAcao): Vec | null {
  if (e.atual === 'gesto') { e.atual = null; e.gesto = undefined }
  if (e.sentado) { const p = e.sentado.levantar; e.sentado = null; return p }
  return null
}

/** Sentar: só a pé e sem outra ação. */
export function sentar(e: EstadoAcao, lugar: NonNullable<EstadoAcao['sentado']>): boolean {
  if (e.bicicleta || e.atual || e.sentado) return false
  e.sentado = lugar
  return true
}

/** Distância (m) até onde dá para montar na bicicleta estacionada. */
export const ALCANCE_BICICLETA = 2.2

/**
 * Tecla B: montado e devagar, desce e estaciona ali; a pé perto da bicicleta (ou sem nenhuma ainda),
 * monta; longe dela, devolve 'longe' para o jogo levar o herói até lá. Rápido demais não desce.
 */
export function alternarBicicleta(e: EstadoAcao, onde: Vec, rumo: number): 'montou' | 'desceu' | 'longe' | 'rapido' | 'ocupado' {
  if (e.atual) return 'ocupado'
  if (e.bicicleta) {
    if ((e.pedal?.v ?? 0) > 2) return 'rapido'
    e.estacionada = { pos: { ...onde }, rumo: e.pedal?.rumo ?? rumo }
    e.bicicleta = false; e.pedal = null
    return 'desceu'
  }
  const b = e.estacionada
  if (b && Math.hypot(b.pos.x - onde.x, b.pos.z - onde.z) > ALCANCE_BICICLETA) return 'longe'
  e.bicicleta = true; e.correndo = false
  e.pedal = novoPedal(b ? b.rumo : rumo)
  e.estacionada = null
  return 'montou'
}

/**
 * Situação da ação no instante t: altura do corpo (pulo em parábola), avanço extra (rolagem, m/s)
 * e se terminou. Chamar a cada quadro; ao terminar, libera o estado.
 */
export function passoAcao(e: EstadoAcao, t: number): { altura: number; avanco: number; progresso: number } {
  if (!e.atual) return { altura: 0, avanco: 0, progresso: 0 }
  const dur = e.dur || acoes[e.atual].dur
  const k = Math.min(1, (t - e.desde) / dur)
  let altura = 0, avanco = 0
  if (e.atual === 'pular') altura = 4 * acoes.pular.altura * k * (1 - k)
  // rolagem: avanço com pico no meio, área = avanco total em metros
  if (e.atual === 'rolar') avanco = (acoes.rolar.avanco / dur) * 1.5 * (1 - Math.pow(2 * k - 1, 2))
  if (k >= 1) {
    if (e.atual !== 'gesto') e.livreEm = t + acoes[e.atual].intervalo
    e.atual = null; e.gesto = undefined
  }
  return { altura, avanco, progresso: k }
}

/** Velocidade relativa à caminhada: bicicleta > correr > andar; rolagem não soma (avanço é à parte). */
export function ritmoAcao(e: EstadoAcao): number {
  if (e.bicicleta) return acoes.bicicleta
  if (e.correndo) return acoes.correr
  return 1
}
