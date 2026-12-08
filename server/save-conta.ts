// Envelope v1 comum à web e ao servidor. A mescla do RPG é pura em src/core/save-sinc.ts.
import { instanteDaEdicao, mesclarSaveConta, type SaveConta } from '../src/core/save-conta.ts'
export { normalizarSaveConta, type SaveConta, type PreferenciasConta } from '../src/core/save-conta.ts'

/** Assina o recebimento com o relógio do servidor sem promover uma edição offline antiga a "mais nova".
 * Pequena tolerância para relógios de aparelhos; datas arbitrariamente adiantadas não congelam a conta.
 */
export function mesclarSaves(
  atual: SaveConta | null | undefined,
  recebido: SaveConta,
  agora: number,
  aparelho?: string,
): SaveConta {
  const alteradoEm = Math.min(instanteDaEdicao(recebido) || agora, agora + 60_000)
  const m = mesclarSaveConta(atual, { ...recebido, alteradoEm })
  return {
    ...m,
    atualizadoEm: Math.max(agora, atual?.atualizadoEm ?? 0),
    ...(aparelho ? { aparelho: aparelho.trim().slice(0, 40) } : {}),
  }
}
