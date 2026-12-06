// A raiz pertence ao app antigo: somente escopos do jogo podem ser desregistrados.
export function isGameWorkerScope(scope: string): boolean {
  try {
    const path = new URL(scope).pathname
    return path === '/jogo' || path.startsWith('/jogo/')
  } catch { return false }
}
