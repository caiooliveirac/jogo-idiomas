// Única fronteira com o armazenamento do navegador; bot nem resolve o accessor.
import { loadSavedMemory, serializeSavedMemory, type SavedState } from './pedagogia-bridge.ts'
import { descarregarEspelho, gravarDadoLocal, hidratarDadosLocais, valorValido } from './dados-locais.ts'

const KEY = 'freiburg-memoria-v1' as const
export function memoryStorage(bot: boolean, storage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  let readable = true
  return {
    load() {
      if (bot) return loadSavedMemory(null)
      try {
        const raw = storage().getItem(KEY)
        if (raw !== null && !valorValido(KEY, raw)) readable = false
        return loadSavedMemory(readable ? raw : null)
      }
      catch {
        // Não sobrescrever um save existente que não conseguimos ler nesta abertura.
        readable = false
        return loadSavedMemory(null)
      }
    },
    /** App Apple (#657): antes do `load`, devolve ao armazenamento o que o espelho nativo guardou. Bot: nada. */
    hidratar(snapshot: unknown) {
      if (bot) return
      try { hidratarDadosLocais(storage(), snapshot) } catch { /* sem armazenamento */ }
    },
    /** Manda já o espelho nativo (suspender/fechar). Web sem ponte: nada. */
    espelhar() {
      if (bot) return
      try { descarregarEspelho(storage()) } catch { /* sem armazenamento */ }
    },
    /** Expõe o armazenamento da sessão para preferências/conta sem tocar `localStorage` fora daqui. Bot: `null`. */
    armazenamento(): Pick<Storage, 'getItem' | 'setItem'> | null {
      if (bot) return null
      try { return storage() } catch { return null }
    },
    save(mem: SavedState) {
      if (bot || !readable) return
      // Grava e espelha no app nativo (#657); armazenamento indisponível: a sessão continua jogável.
      try { gravarDadoLocal(storage(), KEY, serializeSavedMemory(mem)) }
      catch { /* sem armazenamento */ }
    },
  }
}
