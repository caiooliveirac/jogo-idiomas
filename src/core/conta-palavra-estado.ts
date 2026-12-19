// Estado persistível e normalização defensiva da mecânica "Conta da palavra" (sem DOM, áudio ou rede).
// Módulo separado para `pedagogia.ts` e `game.ts` importarem sem ciclo com `conta-palavra.ts`.
import type { Assist } from './pedagogia.ts'

export const CONTA_PALAVRA_SCHEMA = 1 as const

export type ContaStatus = 'aberta' | 'quitada'

export interface ContaPalavraEstado {
  contaId: string
  lang: string
  status: ContaStatus
  abertaEm: number
  /** Tentativas na lousa (para distinguir 1ª tentativa limpa vs tentativas seguintes). */
  tentativas: number
  /** Assistências usadas na rodada atual (ex.: ['glosa']); impede crédito pleno na mesma tentativa. */
  assistsRodada: Assist[]
  /** Último erro plausível ou texto de reformulação registrado (opcional). */
  ultimoDesvio?: string
  quitadaEm?: number
  quitadaEmNpcId?: string
  transferida?: boolean
  /** Nota curta persistida para a margem do Wanderbuch. */
  notaMargem: string
}

export type ContasPalavraMapa = Record<string, ContaPalavraEstado>

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const VALID_ASSISTS: ReadonlySet<string> = new Set([
  'glosa', 'repetir', 'devagar', 'seta', 'escolha-guiada', 'painel',
])

function safeNonNegInt(raw: unknown): number {
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0
}

function sanitizeAssists(raw: unknown): Assist[] {
  if (!Array.isArray(raw)) return []
  const out: Assist[] = []
  for (const item of raw) {
    if (typeof item === 'string' && VALID_ASSISTS.has(item) && !out.includes(item as Assist)) {
      out.push(item as Assist)
    }
  }
  return out
}

/**
 * Normaliza uma entrada de `ContaPalavraEstado` vinda de save/JSON.
 * Regra conservadora: save corrompido ou incompleto nunca é promovido a `'quitada'`.
 */
export function normalizeContaPalavra(raw: unknown, fallbackId?: string): ContaPalavraEstado | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  const rawId = typeof o.contaId === 'string' && o.contaId.trim() ? o.contaId.trim() : (fallbackId?.trim() ?? '')
  if (!rawId || UNSAFE_KEYS.has(rawId)) return null
  const lang = typeof o.lang === 'string' ? o.lang.trim().toLowerCase() : ''
  if (!lang || !/^[a-z-]{2,12}$/.test(lang)) return null

  const abertaEm = safeNonNegInt(o.abertaEm)
  const tentativas = safeNonNegInt(o.tentativas)
  const assistsRodada = sanitizeAssists(o.assistsRodada)
  const notaMargem = typeof o.notaMargem === 'string' ? o.notaMargem.trim() : ''
  const ultimoDesvio = typeof o.ultimoDesvio === 'string' && o.ultimoDesvio.trim()
    ? o.ultimoDesvio.trim()
    : undefined

  const rawQuitadaEm = typeof o.quitadaEm === 'number' && Number.isFinite(o.quitadaEm) && o.quitadaEm >= 0
    ? Math.floor(o.quitadaEm)
    : undefined
  const rawQuitadaNpc = typeof o.quitadaEmNpcId === 'string' && o.quitadaEmNpcId.trim()
    ? o.quitadaEmNpcId.trim()
    : undefined

  // Só aceita 'quitada' se houver metadados coerentes de quitação real (nunca promove payload corrompido).
  const isQuitadaValida =
    o.status === 'quitada'
    && tentativas >= 1
    && rawQuitadaEm !== undefined
    && rawQuitadaNpc !== undefined

  const status: ContaStatus = isQuitadaValida ? 'quitada' : 'aberta'

  return {
    contaId: rawId,
    lang,
    status,
    abertaEm,
    tentativas,
    assistsRodada: status === 'quitada' ? [] : assistsRodada,
    ...(ultimoDesvio ? { ultimoDesvio } : {}),
    ...(isQuitadaValida ? {
      quitadaEm: rawQuitadaEm,
      quitadaEmNpcId: rawQuitadaNpc,
      transferida: Boolean(o.transferida),
    } : {}),
    notaMargem: notaMargem || `Lousa: ${rawId}`,
  }
}

/** Normaliza um mapa de contas (`Record<string, ContaPalavraEstado>`) descartando chaves perigosas e entradas inválidas. */
export function normalizeContasPalavraMap(raw: unknown): ContasPalavraMapa {
  const out: ContasPalavraMapa = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (UNSAFE_KEYS.has(key)) continue
    const clean = normalizeContaPalavra(value, key)
    if (clean) out[clean.contaId] = clean
  }
  return out
}
