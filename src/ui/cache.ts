// O escopo da raiz era do app antigo (hoje em /antigo; ver deploy/raiz-sw.js): somente escopos do jogo podem ser desregistrados.
export function isGameWorkerScope(scope: string): boolean {
  try {
    const path = new URL(scope).pathname
    return path === '/jogo' || path.startsWith('/jogo/')
  } catch { return false }
}
