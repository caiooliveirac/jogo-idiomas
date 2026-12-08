// Adaptador do envelope v1 usado na conta desde a integração #736.
// A mescla e a higienização do jogo têm UMA fonte de verdade: save-sinc.ts.
// O vocabulário constitui uma trilha separada; `memoria.vocab` continua legível por clientes legados.
import {
  mesclarSaves, normalizarSaveConta as normalizarNucleo,
  type PreferenciasConta as PreferenciasNucleo, type SaveConta as SaveNucleo,
} from './save-sinc.ts'
import { migrate, type SavedState } from './pedagogia.ts'
import { mergeVocab, normalizeVocabStore } from './vocab.ts'

export type PreferenciasConta = Omit<PreferenciasNucleo, 'carimbosVistos'> & { carimbosVistos?: Record<string, number> }

export interface SaveConta {
  v: 1
  /** Carimbo do servidor (recebimento da mescla), ou do aparelho para um save ainda local. */
  atualizadoEm: number
  /** Instante da edição vencedora dos escalares; independente do tempo que o upload demorou. */
  alteradoEm?: number
  aparelho?: string
  memoria: SavedState
  preferencias: PreferenciasConta
}

const objeto = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const carimbo = (x: unknown): number | undefined =>
  typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 ? x : undefined
const prefs = ({ carimbosVistos, ...resto }: PreferenciasNucleo): PreferenciasConta =>
  ({ ...resto, ...(Object.keys(carimbosVistos).length ? { carimbosVistos } : {}) })

export const instanteDaEdicao = (save: SaveConta): number => save.alteradoEm ?? (save.atualizadoEm || save.memoria.ultimaSessao || 0)

function paraNucleo(s: SaveConta): SaveNucleo {
  return normalizarNucleo({ v: 1, atualizadoEm: instanteDaEdicao(s), origem: s.aparelho, jogo: s.memoria, preferencias: s.preferencias })
}

export function normalizarSaveConta(raw: unknown): SaveConta | null {
  if (!objeto(raw) || (raw.v !== undefined && raw.v !== 1)) return null
  const recebido = raw.memoria ?? raw.jogo
  if (recebido === undefined && raw.preferencias === undefined) return null
  let jogo: unknown = recebido
  if (typeof jogo === 'string') {
    try { jogo = JSON.parse(jogo) } catch { return null }
  }
  if (jogo !== undefined && !objeto(jogo)) return null
  if (raw.preferencias !== undefined && !objeto(raw.preferencias)) return null
  const nucleo = normalizarNucleo({ jogo, preferencias: raw.preferencias })
  // Migração de léxico apenas quando o envelope realmente não contém vocab legado.
  const vocab = objeto(jogo) && jogo.vocab !== undefined
    ? normalizeVocabStore(jogo.vocab)
    : migrate({ v: 3, lex: nucleo.jogo.lex }).vocab
  const aparelho = raw.aparelho ?? raw.origem
  const alteradoEm = carimbo(raw.alteradoEm)
  return {
    v: 1,
    atualizadoEm: carimbo(raw.atualizadoEm) ?? 0,
    ...(alteradoEm !== undefined ? { alteradoEm } : {}),
    ...(typeof aparelho === 'string' && aparelho.trim() ? { aparelho: aparelho.trim().slice(0, 40) } : {}),
    memoria: { ...nucleo.jogo, vocab },
    preferencias: prefs(nucleo.preferencias),
  }
}

/** Mescla o mesmo envelope na web e no servidor, sem duas implementações alternativas das regras. */
export function mesclarSaveConta(
  atual: SaveConta | null | undefined,
  recebido: SaveConta,
  recebidoMaisNovo = !atual || instanteDaEdicao(recebido) >= instanteDaEdicao(atual),
): SaveConta {
  const a = atual ? paraNucleo(atual) : null
  const b = paraNucleo(recebido)
  const m = mesclarSaves(a, b, { agora: 0, recebidoMaisNovo })
  const vocab = atual ? mergeVocab(atual.memoria.vocab, recebido.memoria.vocab) : normalizeVocabStore(recebido.memoria.vocab)
  return {
    v: 1,
    atualizadoEm: Math.max(atual?.atualizadoEm ?? 0, recebido.atualizadoEm),
    alteradoEm: recebidoMaisNovo || !atual ? instanteDaEdicao(recebido) : instanteDaEdicao(atual),
    ...(m.origem ? { aparelho: m.origem } : {}),
    memoria: { ...m.jogo, vocab },
    preferencias: prefs(m.preferencias),
  }
}
