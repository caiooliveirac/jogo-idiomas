// Única fronteira com o armazenamento do navegador; bot nem resolve o accessor.
import { loadSavedMemory, serializeSavedMemory, type SavedState } from './pedagogia-bridge.ts'
import { gravarDadoLocal } from './dados-locais.ts'

const KEY = 'freiburg-memoria-v1' as const
export function memoryStorage(bot: boolean, storage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  let readable = true
  return {
    load() {
      if (bot) return loadSavedMemory(null)
      try { return loadSavedMemory(storage().getItem(KEY)) }
      catch {
        // Não sobrescrever um save existente que não conseguimos ler nesta abertura.
        readable = false
        return loadSavedMemory(null)
      }
    },
    save(mem: SavedState) {
      if (bot || !readable) return
      // Grava e espelha no app nativo (#657); armazenamento indisponível: a sessão continua jogável.
      try { gravarDadoLocal(storage(), KEY, serializeSavedMemory(mem)) }
      catch { /* sem armazenamento */ }
    },
  }
}
